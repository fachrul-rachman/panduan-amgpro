<?php

namespace App\Console\Commands;

use App\Models\CatalogEntry;
use App\Models\CatalogSetting;
use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use App\Models\Product;
use App\Services\GalleryRows;
use App\Services\ProductTagger;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use RuntimeException;

/**
 * Loads the initial WA Business content from a private JSON file (kept out of git).
 * It only fills what is empty, so running it again never overwrites later edits.
 */
class ImportCatalog extends Command
{
    protected $signature = 'amg:import-catalog {file : JSON file, or php://stdin}';

    protected $description = 'Import the initial WhatsApp Business catalog texts and tag the product photos';

    /** @var array<string, string> category name => role */
    private const ROLES = ['Cover Product' => 'cover', 'Photo Product' => 'photo', 'Foto Sampul' => 'sampul'];

    public function handle(): int
    {
        $json = @file_get_contents((string) $this->argument('file'));
        $data = json_decode($json ?: '', true);
        if (! is_array($data)) {
            $this->error('File tidak dapat dibaca atau bukan JSON yang benar.');

            return self::FAILURE;
        }
        $validator = Validator::make($data, [
            'template' => ['required', 'string'],
            'entries' => ['required', 'array'],
            'entries.*.product' => ['required', 'string'],
            'photo_aliases' => ['sometimes', 'array'],
        ]);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        try {
            $report = DB::transaction(fn (): array => $this->import($data));
        } catch (RuntimeException $exception) {
            $this->error($exception->getMessage().' Tidak ada yang diubah.');

            return self::FAILURE;
        }
        foreach ($report as $line) {
            $this->info($line);
        }

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return list<string>
     */
    private function import(array $data): array
    {
        $report = [];
        $this->assignRoles();

        $setting = CatalogSetting::current();
        if ($setting->template === '') {
            $setting->fill(['template' => $data['template']])->save();
            $report[] = 'Template deskripsi diisi.';
        } else {
            $report[] = 'Template sudah ada, tidak diubah.';
        }

        $products = Product::query()->get()->keyBy(fn (Product $product) => GalleryRows::key($product->name));
        $added = 0;
        foreach ($data['entries'] as $row) {
            $product = $products->get(GalleryRows::key($row['product'])) ?? throw new RuntimeException("Produk \"{$row['product']}\" tidak ditemukan.");
            $entry = CatalogEntry::query()->firstOrCreate(['product_id' => $product->id], [
                'intro' => $row['intro'] ?? '',
                'walkway' => $row['walkway'] ?? '',
                'specification' => $row['specification'] ?? '',
                'extra_info' => $row['extra_info'] ?? '',
            ]);
            $added += (int) $entry->wasRecentlyCreated;
        }
        $report[] = "Deskripsi produk: $added ditambahkan, ".(count($data['entries']) - $added).' sudah ada.';

        $tagger = new ProductTagger;
        $items = GalleryItem::query()->with('category')
            ->whereHas('category', fn ($query) => $query->whereIn('role', ['cover', 'photo']))
            ->get();
        $tagged = $items->filter(fn (GalleryItem $item) => $tagger->tag($item, $data['photo_aliases'] ?? []))->count();
        $untagged = GalleryItem::query()->whereIn('id', $items->modelKeys())->doesntHave('products')->pluck('name');
        $report[] = "Foto diberi tag produk: $tagged. Tanpa tag: {$untagged->count()}".($untagged->isEmpty() ? '.' : ' ('.$untagged->implode(', ').').');

        return $report;
    }

    private function assignRoles(): void
    {
        foreach (self::ROLES as $name => $role) {
            if (GalleryCategory::query()->where('role', $role)->exists()) {
                continue;
            }
            $category = GalleryCategory::query()->whereRaw('lower(name) = ?', [GalleryRows::key($name)])->first()
                ?? GalleryCategory::query()->create(['name' => $name, 'position' => (int) GalleryCategory::query()->max('position') + 1]);
            $category->update(['role' => $role]);
        }
    }
}
