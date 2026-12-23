<?php

namespace App\Services;

use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/** Validates gallery rows (category, name, Google Drive link) and upserts them by category and name. */
class GalleryRows
{
    public static function key(string $text): string
    {
        return mb_strtolower(trim($text));
    }

    /** The file id of a shared Google Drive file link, or null when the link is not a file link. */
    public static function driveId(string $url): ?string
    {
        $parts = parse_url(trim($url));
        $path = $parts['path'] ?? '';
        if (($parts['scheme'] ?? '') !== 'https' || ($parts['host'] ?? '') !== 'drive.google.com' || str_contains($path, '/folders/')) {
            return null;
        }
        parse_str($parts['query'] ?? '', $query);
        $id = preg_match('#/file/d/([\w-]+)#', $path, $match) ? $match[1] : ($query['id'] ?? null);

        return is_string($id) && preg_match('/^[\w-]{15,100}$/', $id) ? $id : null;
    }

    /**
     * Validates rows and classifies each as new, update or same. With $replace the monthly
     * promo collection is rebuilt from the rows, so its current images are ignored.
     *
     * @param  array<string, mixed>  $input
     * @return list<array{category_id: int|null, category: string, name: string, drive_id: string, action: string, new_category: bool}>
     */
    public function plan(array $input, bool $replace = false, bool $lock = false): array
    {
        $rows = Validator::make($input, [
            'rows' => ['required', 'array', 'min:1', 'max:2000', 'list'],
            'rows.*.category' => ['required', 'string', 'max:60'],
            'rows.*.name' => ['required', 'string', 'max:120'],
            'rows.*.url' => ['required', 'string', 'max:2048'],
        ])->validate()['rows'];

        $categories = GalleryCategory::query()->get()->keyBy(fn (GalleryCategory $category) => self::key($category->name));
        $promoId = $categories->first(fn (GalleryCategory $category) => $category->is_monthly_promo)?->id;
        $kept = GalleryItem::query()->when($lock, fn ($query) => $query->lockForUpdate())->get()
            ->reject(fn (GalleryItem $item) => $replace && $item->gallery_category_id === $promoId);
        $byName = $kept->keyBy(fn (GalleryItem $item) => $item->gallery_category_id.'|'.self::key($item->name));
        $byDrive = $kept->keyBy(fn (GalleryItem $item) => $item->gallery_category_id.'|'.$item->drive_id);

        $errors = [];
        $seen = [];
        $plan = [];
        foreach ($rows as $index => $row) {
            $categoryKey = self::key($row['category']);
            $category = $categories->get($categoryKey);
            $scope = $category === null ? 'new:'.$categoryKey : (string) $category->id;
            $driveId = self::driveId($row['url']);
            if ($categoryKey === 'semua' || ($replace && ! $category?->is_monthly_promo)) {
                $errors["rows.$index.category"] = $replace ? 'Ganti koleksi hanya berlaku untuk kategori promo bulanan.' : 'Nama kategori ini tidak dapat digunakan.';
            }
            if ($driveId === null) {
                $errors["rows.$index.url"] = 'Gunakan link file gambar Google Drive (https).';
            }
            $nameKey = $scope.'|'.self::key($row['name']);
            if (isset($seen['name'][$nameKey])) {
                $errors["rows.$index.name"] = 'Nama foto muncul lebih dari sekali pada kategori ini.';
            }
            $seen['name'][$nameKey] = true;
            $old = $byName->get($nameKey);
            if ($driveId !== null) {
                $sameDrive = $byDrive->get($scope.'|'.$driveId);
                if (isset($seen['drive'][$scope.'|'.$driveId]) || ($sameDrive !== null && $sameDrive->id !== $old?->id)) {
                    $errors["rows.$index.url"] = 'Foto ini sudah ada pada kategori yang sama.';
                }
                $seen['drive'][$scope.'|'.$driveId] = true;
            }
            $plan[] = [
                'category_id' => $category?->id,
                'category' => $category->name ?? trim($row['category']),
                'name' => trim($row['name']),
                'drive_id' => $driveId ?? '',
                'action' => $old === null ? 'new' : ($old->drive_id === $driveId ? 'same' : 'update'),
                'new_category' => $category === null,
            ];
        }
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return $plan;
    }

    /** @param list<array{category: string, name: string, drive_id: string, action: string}> $plan */
    public function apply(array $plan, bool $replace): void
    {
        $categories = GalleryCategory::query()->get()->keyBy(fn (GalleryCategory $category) => self::key($category->name));
        if ($replace) {
            $promo = $categories->first(fn (GalleryCategory $category) => $category->is_monthly_promo);
            GalleryItem::query()->where('gallery_category_id', $promo?->id)->delete();
        }
        $existing = GalleryItem::query()->get()->keyBy(fn (GalleryItem $item) => $item->gallery_category_id.'|'.self::key($item->name));
        $positions = GalleryItem::query()->selectRaw('gallery_category_id, max(position) as last')->groupBy('gallery_category_id')->pluck('last', 'gallery_category_id');
        $nextCategory = (int) GalleryCategory::query()->max('position');
        $tagger = new ProductTagger;

        foreach ($plan as $row) {
            $category = $categories->get(self::key($row['category']));
            if ($category === null) {
                $category = GalleryCategory::query()->create(['name' => $row['category'], 'position' => ++$nextCategory]);
                $categories->put(self::key($row['category']), $category);
            }
            $old = $existing->get($category->id.'|'.self::key($row['name']));
            if ($old === null) {
                $position = (int) ($positions[$category->id] ?? 0) + 1;
                $positions[$category->id] = $position;
                $item = GalleryItem::query()->create(['gallery_category_id' => $category->id, 'name' => $row['name'], 'drive_id' => $row['drive_id'], 'position' => $position]);
                $tagger->tag($item->setRelation('category', $category));
            } elseif ($old->drive_id !== $row['drive_id']) {
                $old->update(['drive_id' => $row['drive_id']]);
            }
        }
    }
}
