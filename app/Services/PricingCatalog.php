<?php

namespace App\Services;

use App\Models\AdditionalService;
use App\Models\PromotionPeriod;

/**
 * @phpstan-type Catalog array{period: array{name: string, starts_at: string, ends_at: string, expired: bool}|null, items: array<int, array<string, mixed>>, services: array<int, array<string, mixed>>}
 */
class PricingCatalog
{
    /** @return Catalog */
    public function current(): array
    {
        $today = now()->toDateString();
        $period = PromotionPeriod::query()
            ->whereDate('starts_at', '<=', $today)
            ->orderByDesc('starts_at')
            ->with(['pricelist.items' => fn ($query) => $query->orderBy('product_id'), 'pricelist.items.product'])
            ->first();

        return [
            'period' => $period === null ? null : [
                'name' => $period->name,
                'starts_at' => $period->starts_at,
                'ends_at' => $period->ends_at,
                'expired' => $period->ends_at < $today,
            ],
            'items' => $period?->pricelist?->items->map(fn ($item) => [
                ...$item->only(['booking_fee', 'cash_normal_price', 'cash_promo_price', 'cash_early_price', 'installment_normal_price', 'installment_promo_price', 'down_payment', 'monthly_installment', 'area_service_price', 'discount_rate', 'early_discount_rate']),
                'product' => $item->product?->only(['id', 'code', 'name', 'capacity', 'dimensions', 'cash_only', 'area_service_type']),
            ])->all() ?? [],
            'services' => AdditionalService::query()->orderBy('id')->get(['id', 'code', 'name', 'price', 'kind'])->map(fn (AdditionalService $service) => $service->only(['id', 'code', 'name', 'price', 'kind']))->all(),
        ];
    }
}
