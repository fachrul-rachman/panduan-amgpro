<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'is_monthly_promo', 'role', 'position'])]
class GalleryCategory extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['is_monthly_promo' => 'boolean'];
    }

    /** @return HasMany<GalleryItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(GalleryItem::class);
    }
}
