<?php

namespace App\Services;

use App\Models\GalleryItem;
use App\Models\Product;

/** Tags a product photo with the product its name starts with: "Single (3)" belongs to "Single". */
class ProductTagger
{
    /** @var array<string, int>|null normalised product name => id */
    private ?array $products = null;

    /**
     * Only untagged photos of a cover or photo category are touched, so manual tags stay.
     *
     * @param  array<string, list<string>>  $aliases  photo name => product names
     */
    public function tag(GalleryItem $item, array $aliases = []): bool
    {
        if (! in_array($item->category?->role, ['cover', 'photo'], true) || $item->products()->exists()) {
            return false;
        }
        $this->products ??= Product::query()->pluck('id', 'name')->mapWithKeys(fn (int $id, string $name) => [GalleryRows::key($name) => $id])->all();
        $name = GalleryRows::key(preg_replace('/\s*\(\d+\)$/', '', $item->name) ?? $item->name);
        $aliases = array_change_key_case($aliases);
        $names = $aliases[$name] ?? [$name];
        $ids = array_values(array_filter(array_map(fn (string $product) => $this->products[GalleryRows::key($product)] ?? null, $names)));
        if ($ids !== []) {
            $item->products()->sync($ids);
        }

        return $ids !== [];
    }
}
