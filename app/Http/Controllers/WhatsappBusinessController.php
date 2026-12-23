<?php

namespace App\Http\Controllers;

use App\Models\CatalogEntry;
use App\Models\CatalogSetting;
use App\Models\GalleryItem;
use App\Models\Product;
use App\Services\CatalogDescription;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/** The agents' WhatsApp Business guide: profile setup and the product catalog. */
class WhatsappBusinessController extends Controller
{
    public function profile(): Response
    {
        return Inertia::render('wa-profile', [
            'covers' => $this->photos(['sampul'])->map(fn (GalleryItem $item) => $item->only(['id', 'name', 'drive_id']))->values(),
        ]);
    }

    public function catalog(CatalogDescription $description): Response
    {
        $template = CatalogSetting::current()->template;
        $entries = CatalogEntry::query()->get()->keyBy('product_id');
        // The cover goes first: WhatsApp shows the first upload as the main picture.
        $photos = $this->photos(['cover', 'photo'])->sortBy(fn (GalleryItem $item) => $item->category?->role === 'cover' ? 0 : 1);

        return Inertia::render('wa-catalog', [
            'products' => Product::query()->orderBy('id')->get()->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'description' => $description->render($template, $product, $entries->get($product->id)),
                'photos' => $photos->filter(fn (GalleryItem $item) => $item->products->contains('id', $product->id))
                    ->map(fn (GalleryItem $item) => $item->only(['id', 'name', 'drive_id']))->values(),
            ]),
        ]);
    }

    /**
     * @param  list<string>  $roles
     * @return Collection<int, GalleryItem>
     */
    private function photos(array $roles): Collection
    {
        return GalleryItem::query()
            ->whereHas('category', fn ($query) => $query->whereIn('role', $roles))
            ->with(['category', 'products:id'])
            ->orderBy('position')->orderBy('id')
            ->get();
    }
}
