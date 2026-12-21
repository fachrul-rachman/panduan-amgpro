<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['pricelist_id', 'product_id', 'booking_fee', 'cash_normal_price', 'cash_promo_price', 'cash_early_price', 'installment_normal_price', 'installment_promo_price', 'down_payment', 'monthly_installment', 'area_service_price', 'discount_rate', 'early_discount_rate'])]
class PricelistItem extends Model
{
    public const MONEY_FIELDS = [
        'booking_fee', 'cash_normal_price', 'cash_promo_price', 'cash_early_price',
        'installment_normal_price', 'installment_promo_price', 'down_payment',
        'monthly_installment', 'area_service_price',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return array_fill_keys(self::MONEY_FIELDS, 'integer') + [
            'discount_rate' => 'float',
            'early_discount_rate' => 'float',
        ];
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
