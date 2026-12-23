<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CatalogEntry;
use App\Models\CatalogSetting;
use App\Models\GalleryItem;
use App\Models\Product;
use App\Services\CatalogDescription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WhatsappBusinessController extends Controller
{
    public function index(CatalogDescription $description): Response
    {
        $setting = CatalogSetting::current();
        $entries = CatalogEntry::query()->get()->keyBy('product_id');
        // How many photos the agents' catalog shows for each product.
        $photoCounts = GalleryItem::query()
            ->whereHas('category', fn ($query) => $query->whereIn('role', ['cover', 'photo']))
            ->with('products:id')->get()
            ->flatMap(fn (GalleryItem $item) => $item->products->modelKeys())
            ->countBy();

        return Inertia::render('admin/wa-business', [
            'template' => $setting->template !== '' ? $setting->template : CatalogDescription::DEFAULT_TEMPLATE,
            'variables' => CatalogDescription::VARIABLES,
            'products' => Product::query()->orderBy('id')->get()->map(function (Product $product) use ($entries, $photoCounts, $description, $setting): array {
                $entry = $entries->get($product->id);

                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'photo_count' => $photoCounts->get($product->id, 0),
                    'intro' => $entry->intro ?? '',
                    'walkway' => $entry->walkway ?? '',
                    'specification' => $entry->specification ?? '',
                    'extra_info' => $entry->extra_info ?? '',
                    'preview' => $description->render($setting->template, $product, $entry),
                ];
            }),
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'template' => ['required', 'string', 'max:5000', function (string $attribute, mixed $value, \Closure $fail): void {
                if ($unknown = CatalogDescription::unknownVariables((string) $value)) {
                    $fail('Variabel tidak dikenal: {'.implode('}, {', $unknown).'}.');
                }
            }],
        ]);
        CatalogSetting::current()->fill($data)->save();

        return back()->with('success', 'Pengaturan WA Business berhasil disimpan.');
    }

    public function updateEntry(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate([
            'intro' => ['nullable', 'string', 'max:1000'],
            'walkway' => ['nullable', 'string', 'max:20'],
            'specification' => ['nullable', 'string', 'max:1000'],
            'extra_info' => ['nullable', 'string', 'max:1000'],
        ]);
        CatalogEntry::query()->updateOrCreate(['product_id' => $product->id], array_map(fn (?string $value) => $value ?? '', $data));

        return back()->with('success', "Deskripsi {$product->name} berhasil disimpan.");
    }
}
