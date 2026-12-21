<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdditionalService;
use App\Models\Pricelist;
use App\Models\Product;
use App\Models\PromotionPeriod;
use Inertia\Inertia;
use Inertia\Response;

class PricingController extends Controller
{
    public function __invoke(string $tab = 'produk'): Response
    {
        return Inertia::render('admin/pricing', [
            'products' => Product::query()->orderBy('id')->get(),
            'pricelists' => Pricelist::query()->with(['items' => fn ($query) => $query->orderBy('product_id')])->withCount('periods')->orderByDesc('id')->get(),
            'periods' => PromotionPeriod::query()->orderByDesc('starts_at')->get(),
            'services' => AdditionalService::query()->orderBy('id')->get(),
            'today' => now()->toDateString(),
            'tab' => $tab,
        ]);
    }
}
