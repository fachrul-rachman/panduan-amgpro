<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** The per-product parts of a WhatsApp catalog description. */
#[Fillable(['product_id', 'intro', 'walkway', 'specification', 'extra_info'])]
class CatalogEntry extends Model {}
