<?php

use App\Http\Controllers\Admin\AdditionalServiceController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\FaqCategoryController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\FaqImportController;
use App\Http\Controllers\Admin\GalleryCategoryController;
use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\Admin\GalleryItemController;
use App\Http\Controllers\Admin\LinkController;
use App\Http\Controllers\Admin\PricelistController;
use App\Http\Controllers\Admin\PricingController;
use App\Http\Controllers\Admin\ProductController;
use App\Http\Controllers\Admin\PromotionPeriodController;
use App\Http\Controllers\Admin\QuickReplyController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\WhatsappBusinessController as AdminWhatsappBusinessController;
use App\Http\Controllers\CalculatorController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\WhatsappBusinessController;
use Illuminate\Support\Facades\Route;

Route::get('/', CalculatorController::class)->name('home');
Route::get('/balas-cepat', [ContentController::class, 'quickReplies'])->name('portal.quick-replies');
Route::get('/faq', [ContentController::class, 'faq'])->name('portal.faq');
Route::get('/link-penting', [ContentController::class, 'links'])->name('portal.links');
Route::get('/gallery', [ContentController::class, 'gallery'])->name('portal.gallery');
Route::get('/wa-business', [WhatsappBusinessController::class, 'profile'])->name('portal.wa-profile');
Route::get('/wa-business/katalog', [WhatsappBusinessController::class, 'catalog'])->name('portal.wa-catalog');

Route::prefix('admin')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('login', [AuthController::class, 'create'])->name('login');
        Route::post('login', [AuthController::class, 'store'])->name('admin.login');
    });

    Route::middleware(['auth', 'can:manage-content'])->group(function () {
        Route::post('logout', [AuthController::class, 'destroy'])->name('admin.logout');
        Route::get('/', PricingController::class)->name('admin.dashboard');
        Route::get('/harga/{tab}', PricingController::class)->whereIn('tab', ['pricelist', 'periode', 'layanan'])->name('admin.pricing');
        Route::redirect('/konten/kalkulator', '/admin');
        Route::resource('products', ProductController::class)->only(['store', 'update', 'destroy']);
        Route::resource('pricelists', PricelistController::class)->only(['store', 'update', 'destroy']);
        Route::post('pricelists/{pricelist}/preview', [PricelistController::class, 'preview']);
        Route::post('pricelists/{pricelist}/items', [PricelistController::class, 'saveItems']);
        Route::delete('pricelists/{pricelist}/items', [PricelistController::class, 'destroyItems']);
        Route::delete('pricelists/{pricelist}/items/{item}', [PricelistController::class, 'destroyItem']);
        Route::resource('periods', PromotionPeriodController::class)->parameters(['periods' => 'period'])->only(['store', 'update', 'destroy']);
        Route::resource('services', AdditionalServiceController::class)->only(['store', 'update', 'destroy']);
        Route::get('/konten/balas-cepat', [QuickReplyController::class, 'index'])->name('admin.replies');
        Route::delete('replies', [QuickReplyController::class, 'bulkDestroy']);
        Route::post('replies/preview', [QuickReplyController::class, 'preview']);
        Route::resource('replies', QuickReplyController::class)->parameters(['replies' => 'topic'])->only(['store', 'update', 'destroy']);
        Route::get('/konten/faq', [FaqController::class, 'index'])->name('admin.faq');
        Route::get('/konten/faq/{tab}', [FaqController::class, 'index'])->whereIn('tab', ['kategori'])->name('admin.faq.categories');
        Route::post('faqs/import/preview', [FaqImportController::class, 'preview']);
        Route::post('faqs/import', [FaqImportController::class, 'store']);
        Route::delete('faqs', [FaqController::class, 'bulkDestroy']);
        Route::resource('faqs', FaqController::class)->only(['store', 'update', 'destroy']);
        Route::resource('faq-categories', FaqCategoryController::class)->parameters(['faq-categories' => 'category'])->only(['store', 'update', 'destroy']);
        Route::get('/konten/link-penting', [LinkController::class, 'index'])->name('admin.links');
        Route::delete('links', [LinkController::class, 'bulkDestroy']);
        Route::resource('links', LinkController::class)->only(['store', 'update', 'destroy']);
        Route::get('/konten/gallery', [GalleryController::class, 'index'])->name('admin.gallery');
        Route::get('/konten/gallery/{tab}', [GalleryController::class, 'index'])->whereIn('tab', ['kategori'])->name('admin.gallery.categories');
        Route::post('gallery/preview', [GalleryController::class, 'preview']);
        Route::post('gallery/import', [GalleryController::class, 'import']);
        Route::delete('gallery-items', [GalleryItemController::class, 'bulkDestroy']);
        Route::resource('gallery-items', GalleryItemController::class)->parameters(['gallery-items' => 'item'])->only(['update', 'destroy']);
        Route::resource('gallery-categories', GalleryCategoryController::class)->parameters(['gallery-categories' => 'category'])->only(['store', 'update', 'destroy']);
        Route::get('/konten/wa-business', [AdminWhatsappBusinessController::class, 'index'])->name('admin.wa-business');
        Route::put('wa-business', [AdminWhatsappBusinessController::class, 'updateSettings']);
        Route::put('wa-business/products/{product}', [AdminWhatsappBusinessController::class, 'updateEntry']);
        Route::middleware('can:manage-users')->group(function () {
            Route::get('users', [UserController::class, 'index'])->name('admin.users.index');
            Route::post('users', [UserController::class, 'store'])->name('admin.users.store');
            Route::put('users/{user}', [UserController::class, 'update'])->name('admin.users.update');
            Route::delete('users/{user}', [UserController::class, 'destroy'])->name('admin.users.destroy');
        });
    });
});
