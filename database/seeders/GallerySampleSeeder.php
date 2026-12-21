<?php

namespace Database\Seeders;

use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Loads the sample gallery: 4 categories (one is the monthly promo) and fake Google Drive file ids. */
class GallerySampleSeeder extends Seeder
{
    public function run(): void
    {
        $reference = json_decode(file_get_contents(__DIR__.'/data/gallery-sample.json') ?: '', true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($reference): void {
            if (GalleryCategory::query()->exists()) {
                return;
            }

            $categories = [];
            foreach ($reference['categories'] as $position => $category) {
                $categories[$category['name']] = GalleryCategory::query()->create([
                    'name' => $category['name'],
                    'is_monthly_promo' => $category['promo'],
                    'position' => $position + 1,
                ])->id;
            }
            $positions = [];
            foreach ($reference['items'] as $item) {
                $positions[$item['category']] = ($positions[$item['category']] ?? 0) + 1;
                GalleryItem::query()->create([
                    'gallery_category_id' => $categories[$item['category']],
                    'name' => $item['name'],
                    'drive_id' => $item['drive_id'],
                    'position' => $positions[$item['category']],
                ]);
            }
        });
    }
}
