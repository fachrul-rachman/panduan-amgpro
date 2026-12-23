<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use App\Models\Product;
use App\Services\GalleryRows;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController extends Controller
{
    public function index(string $tab = 'foto'): Response
    {
        return Inertia::render('admin/gallery', [
            'categories' => GalleryCategory::query()->withCount('items')->orderBy('position')->orderBy('id')->get(),
            'items' => GalleryItem::query()->with('products:id')->orderBy('position')->orderBy('id')->get()->map(fn (GalleryItem $item) => [
                ...$item->only(['id', 'gallery_category_id', 'name', 'drive_id', 'position']),
                'product_ids' => $item->products->pluck('id')->all(),
            ]),
            'products' => Product::query()->orderBy('id')->get(['id', 'name']),
            'tab' => $tab,
        ]);
    }

    public function preview(Request $request, GalleryRows $rows): JsonResponse
    {
        return response()->json(['rows' => $rows->plan($request->all(), $request->boolean('replace'))]);
    }

    public function import(Request $request, GalleryRows $rows): RedirectResponse
    {
        $replace = $request->boolean('replace');
        $plan = DB::transaction(function () use ($request, $rows, $replace): array {
            $plan = $rows->plan($request->all(), $replace, lock: true);
            $rows->apply($plan, $replace);

            return $plan;
        });
        $count = fn (string $action) => count(array_filter($plan, fn (array $row) => $row['action'] === $action));

        return back()->with('success', "Gallery diperbarui: {$count('new')} baru, {$count('update')} diperbarui, {$count('same')} tidak berubah.");
    }
}
