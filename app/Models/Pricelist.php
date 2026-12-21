<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'created_by'])]
class Pricelist extends Model
{
    /** @return HasMany<PricelistItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(PricelistItem::class);
    }

    /** @return HasMany<PromotionPeriod, $this> */
    public function periods(): HasMany
    {
        return $this->hasMany(PromotionPeriod::class);
    }
}
