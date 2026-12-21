<?php

namespace Database\Seeders;

use App\Models\AdditionalService;
use App\Models\Pricelist;
use App\Models\Product;
use App\Models\PromotionPeriod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PricingSampleSeeder extends Seeder
{
    public function run(): void
    {
        $reference = json_decode(file_get_contents(__DIR__.'/data/pricing-sample.json') ?: '', true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($reference): void {
            if (Pricelist::query()->exists()) {
                return;
            }

            $pricelist = Pricelist::query()->create(['name' => $reference['pricelist']]);
            foreach ($reference['products'] as $entry) {
                $product = Product::query()->firstOrCreate(['code' => $entry['product']['code']], $entry['product']);
                $pricelist->items()->create(['product_id' => $product->id, ...$entry['price']]);
            }
            foreach ($reference['services'] as $service) {
                AdditionalService::query()->firstOrCreate(['code' => $service['code']], $service);
            }
            PromotionPeriod::query()->create(['pricelist_id' => $pricelist->id, ...$reference['period']]);
        });
    }
}
