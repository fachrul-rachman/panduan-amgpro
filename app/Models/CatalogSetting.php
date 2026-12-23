<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['template'])]
class CatalogSetting extends Model
{
    public static function current(): self
    {
        return self::query()->first() ?? new self(['template' => '']);
    }
}
