<?php

namespace App\Http\Controllers;

use App\Services\PricingCatalog;
use Inertia\Inertia;
use Inertia\Response;

class CalculatorController extends Controller
{
    public function __invoke(PricingCatalog $catalog): Response
    {
        return Inertia::render('calculator', ['catalog' => $catalog->current()]);
    }
}
