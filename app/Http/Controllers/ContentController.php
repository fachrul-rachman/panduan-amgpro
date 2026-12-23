<?php

namespace App\Http\Controllers;

use App\Models\Faq;
use App\Models\FaqCategory;
use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use App\Models\ImportantLink;
use App\Models\Product;
use App\Models\QuickReplyTopic;
use App\Services\PricingCatalog;
use App\Services\ReplyTemplate;
use Inertia\Inertia;
use Inertia\Response;

class ContentController extends Controller
{
    public function quickReplies(PricingCatalog $pricing, ReplyTemplate $templates): Response
    {
        $catalog = $pricing->current();

        return Inertia::render('quick-replies', [
            'topics' => QuickReplyTopic::query()->orderBy('position')->orderBy('id')->get()->map(fn (QuickReplyTopic $topic) => [
                'id' => $topic->id,
                'name' => $topic->name,
                'prompt' => $topic->prompt,
                // null: the message cannot be resolved from the current pricing data.
                'messages' => array_map(function (string $template) use ($templates, $catalog): ?string {
                    $result = $templates->render($template, $catalog);

                    return $result['errors'] === [] ? $result['text'] : null;
                }, [$topic->message_1, $topic->message_2]),
            ]),
        ]);
    }

    public function faq(): Response
    {
        return Inertia::render('faq', [
            'categories' => FaqCategory::query()->orderBy('position')->orderBy('id')->get(['id', 'name']),
            'faqs' => Faq::query()->orderBy('position')->orderBy('id')->get(['id', 'faq_category_id', 'question', 'answer']),
        ]);
    }

    public function gallery(): Response
    {
        return Inertia::render('gallery', [
            'categories' => GalleryCategory::query()->orderBy('position')->orderBy('id')->get(['id', 'name']),
            'items' => GalleryItem::query()
                ->join('gallery_categories', 'gallery_categories.id', '=', 'gallery_items.gallery_category_id')
                ->orderBy('gallery_categories.position')->orderBy('gallery_items.position')->orderBy('gallery_items.id')
                ->with('products:id')
                ->get(['gallery_items.id', 'gallery_items.gallery_category_id', 'gallery_items.name', 'gallery_items.drive_id'])
                ->map(fn (GalleryItem $item) => [
                    ...$item->only(['id', 'gallery_category_id', 'name', 'drive_id']),
                    'product_ids' => $item->products->pluck('id')->all(),
                ]),
            'products' => Product::query()->orderBy('id')->get(['id', 'name']),
        ]);
    }

    public function links(): Response
    {
        return Inertia::render('links', [
            'links' => ImportantLink::query()->orderBy('position')->orderBy('id')->get(['id', 'label', 'url']),
        ]);
    }
}
