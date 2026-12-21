<?php

namespace App\Services;

use App\Models\Faq;
use App\Models\FaqCategory;
use DOMDocument;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use ZipArchive;

/** Reads the Word template (Kategori | Pertanyaan | Jawaban) and upserts FAQs by question. */
class FaqImport
{
    private const NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

    /** @return list<array{category: string, question: string, answer: string}> */
    public function readDocx(string $path): array
    {
        $fail = fn () => ValidationException::withMessages(['file' => 'Gunakan template .docx dan lengkapi ketiga kolom.']);
        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            throw $fail();
        }
        $size = $zip->statName('word/document.xml')['size'] ?? 0;
        $xml = $size > 0 && $size <= 15_000_000 ? $zip->getFromName('word/document.xml') : false;
        $zip->close();
        $dom = new DOMDocument;
        if ($xml === false || ! $dom->loadXML($xml, LIBXML_NONET)) {
            throw $fail();
        }

        $rows = [];
        foreach ($dom->getElementsByTagNameNS(self::NS, 'tr') as $tr) {
            $row = [];
            foreach ($tr->getElementsByTagNameNS(self::NS, 'tc') as $tc) {
                $paragraphs = [];
                foreach ($tc->getElementsByTagNameNS(self::NS, 'p') as $p) {
                    $text = '';
                    foreach ($p->getElementsByTagNameNS(self::NS, 't') as $t) {
                        $text .= $t->textContent;
                    }
                    $paragraphs[] = $text;
                }
                $row[] = trim(implode("\n", $paragraphs));
            }
            if (array_filter($row) !== []) {
                $rows[] = $row;
            }
        }
        $header = array_shift($rows);
        if ($header === null || mb_strtolower(implode('|', $header)) !== 'kategori|pertanyaan|jawaban' || $rows === []) {
            throw $fail();
        }
        foreach ($rows as $row) {
            if (count($row) !== 3 || in_array('', $row, true)) {
                throw $fail();
            }
        }

        return array_map(fn (array $row) => ['category' => $row[0], 'question' => $row[1], 'answer' => $row[2]], $rows);
    }

    /**
     * Validates rows and classifies each as new, update or same.
     *
     * @param  array<string, mixed>  $input
     * @return list<array{category_id: int, category: string, question: string, answer: string, action: string}>
     */
    public function plan(array $input, bool $lock = false): array
    {
        $rows = Validator::make($input, [
            'rows' => ['required', 'array', 'min:1', 'max:500', 'list'],
            'rows.*.category' => ['required', 'string', 'max:120'],
            'rows.*.question' => ['required', 'string', 'max:500'],
            'rows.*.answer' => ['required', 'string', 'max:20000'],
        ])->validate()['rows'];

        $categories = FaqCategory::query()->orderBy('position')->orderBy('id')->get();
        $existing = Faq::query()->when($lock, fn ($query) => $query->lockForUpdate())->get()->keyBy(fn (Faq $faq) => self::key($faq->question));
        $errors = [];
        $seen = [];
        $plan = [];
        foreach ($rows as $index => $row) {
            $category = $categories->first(fn (FaqCategory $category) => in_array(self::key($row['category']), self::aliases($category->name), true));
            $key = self::key($row['question']);
            if ($category === null) {
                $errors["rows.$index.category"] = 'Kategori tidak dikenal.';
            }
            if (isset($seen[$key])) {
                $errors["rows.$index.question"] = 'Pertanyaan muncul lebih dari sekali dalam file.';
            }
            $seen[$key] = true;
            $old = $existing->get($key);
            $answer = trim($row['answer']);
            $plan[] = [
                'category_id' => $category->id ?? 0,
                'category' => $category->name ?? $row['category'],
                'question' => trim($row['question']),
                'answer' => $answer,
                'action' => $old === null ? 'new' : ($old->faq_category_id === ($category->id ?? 0) && $old->answer === $answer ? 'same' : 'update'),
            ];
        }
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return $plan;
    }

    /** @param list<array{category_id: int, question: string, answer: string, action: string}> $plan */
    public function apply(array $plan): void
    {
        $existing = Faq::query()->get()->keyBy(fn (Faq $faq) => self::key($faq->question));
        $position = (int) Faq::query()->max('position');
        foreach ($plan as $row) {
            $faq = $existing->get(self::key($row['question']));
            if ($faq === null) {
                Faq::query()->create(['faq_category_id' => $row['category_id'], 'question' => $row['question'], 'answer' => $row['answer'], 'position' => ++$position]);
            } elseif ($row['action'] !== 'same') {
                $faq->update(['faq_category_id' => $row['category_id'], 'answer' => $row['answer']]);
            }
        }
    }

    public static function key(string $text): string
    {
        return mb_strtolower(trim($text));
    }

    /**
     * "A. Produk" is also known as "a", "a." and "produk".
     *
     * @return list<string>
     */
    private static function aliases(string $name): array
    {
        $aliases = [self::key($name)];
        if (preg_match('/^([A-Za-z])\.\s*(.+)$/u', $name, $match)) {
            array_push($aliases, self::key($match[1]), self::key($match[1].'.'), self::key($match[2]));
        }

        return $aliases;
    }
}
