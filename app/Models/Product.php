<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['code', 'name', 'capacity', 'dimensions', 'cash_only', 'area_service_type'])]
class Product extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['capacity' => 'integer', 'cash_only' => 'boolean'];
    }

    /** @return HasMany<PricelistItem, $this> */
    public function prices(): HasMany
    {
        return $this->hasMany(PricelistItem::class);
    }
}
