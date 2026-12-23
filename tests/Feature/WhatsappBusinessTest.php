<?php

use App\Models\CatalogEntry;
use App\Models\CatalogSetting;
use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use App\Models\Product;
use App\Models\User;
use App\Services\CatalogDescription;
use App\Services\GalleryRows;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function waProduct(string $name, bool $cashOnly = false): Product
{
    return Product::query()->create(['code' => str($name)->slug()->value(), 'name' => $name, 'capacity' => 2, 'dimensions' => '3,5 x 3,9 (13,65)', 'cash_only' => $cashOnly, 'area_service_type' => '']);
}

function waCategory(string $name, ?string $role = null): GalleryCategory
{
    return GalleryCategory::query()->create(['name' => $name, 'role' => $role, 'position' => GalleryCategory::count() + 1]);
}

function waPhoto(GalleryCategory $category, string $name): GalleryItem
{
    return $category->items()->create(['name' => $name, 'drive_id' => str_pad(md5($category->id.$name), 33, 'x'), 'position' => 1]);
}

function waAdmin(): User
{
    $user = new User(['name' => 'Admin', 'email' => 'wa@example.test', 'password' => 'a-very-long-password']);
    $user->role = User::ROLE_ADMIN;
    $user->save();

    return $user;
}

/** @param array<string, mixed> $data */
function waImportFile(array $data): string
{
    $path = tempnam(sys_get_temp_dir(), 'wa');
    file_put_contents($path, json_encode($data));

    return $path;
}

test('a description takes its specification and payment from the product and never a price', function () {
    $entry = new CatalogEntry(['intro' => 'Pembuka.', 'walkway' => '1,2', 'extra_info' => 'Terpisah.', 'specification' => '']);
    $text = (new CatalogDescription)->render('', waProduct('Double'), $entry);

    expect($text)->toStartWith('Pembuka.')
        ->toContain('Kapasitas maksimal: 2 orang (2 lubang makam)')
        ->toContain('Dimensi: 3,5 × 3,9 meter')
        ->toContain('Luas kavling: 13,65 m²')
        ->toContain('Lebar walkway: 1,2 meter')
        ->toContain('Cicilan Syariah')
        ->toContain('cicilan, dan jadwal')
        ->not->toContain('Rp');

    $entry->specification = '▪ Khusus';
    expect((new CatalogDescription)->render('', waProduct('Paket', cashOnly: true), $entry))
        ->toContain('▪ Khusus')->not->toContain('Lebar walkway')->not->toContain('icilan');
});

test('the catalog shows only the photos tagged with the product, cover first', function () {
    $product = waProduct('Single');
    $other = waProduct('Double');
    $photo = waPhoto(waCategory('Foto', 'photo'), 'Single (1)');
    $cover = waPhoto(waCategory('Sampul produk', 'cover'), 'Single');
    $promo = waPhoto(waCategory('Promo'), 'Single promo');
    foreach ([$photo, $cover, $promo] as $item) {
        $item->products()->attach($product);
    }
    $sampul = waPhoto(waCategory('Foto Sampul', 'sampul'), 'Gerbang');

    $this->get('/wa-business/katalog')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('wa-catalog')
        ->where('products.0.photos.0.id', $cover->id)
        ->where('products.0.photos.1.id', $photo->id)
        ->has('products.0.photos', 2)
        ->has('products.1.photos', 0)
        ->where('products.1.name', $other->name));

    $this->get('/wa-business')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('wa-profile')->has('covers', 1)->where('covers.0.id', $sampul->id));
});

test('a new product photo is tagged from its name and tags can be changed', function () {
    $single = waProduct('Single');
    $category = waCategory('Photo Product', 'photo');
    $rows = app(GalleryRows::class);
    $rows->apply($rows->plan(['rows' => [['category' => 'Photo Product', 'name' => 'single (3)', 'url' => 'https://drive.google.com/file/d/'.str_repeat('a', 20).'/view']]]), false);
    $item = GalleryItem::query()->sole();
    expect($item->products->pluck('id')->all())->toBe([$single->id]);

    $data = ['gallery_category_id' => $category->id, 'name' => $item->name, 'url' => 'https://drive.google.com/file/d/'.$item->drive_id.'/view', 'position' => 1, 'product_ids' => []];
    $this->actingAs(waAdmin());
    $this->put("/admin/gallery-items/{$item->id}", $data)->assertSessionHasNoErrors();
    expect($item->products()->count())->toBe(0);

    $this->delete("/admin/gallery-categories/{$category->id}")->assertSessionHasErrors('delete');
});

test('administrators edit the template and product texts, others cannot', function () {
    $product = waProduct('Single');
    $this->get('/admin/konten/wa-business')->assertRedirect('/admin/login');
    $this->put('/admin/wa-business', ['template' => 'x'])->assertRedirect('/admin/login');
    $this->put("/admin/wa-business/products/{$product->id}", ['intro' => 'x'])->assertRedirect('/admin/login');

    waPhoto(waCategory('Photo Product', 'photo'), 'Contoh')->products()->attach($product->id);
    $this->actingAs(waAdmin());
    $this->put('/admin/wa-business', ['template' => 'Halo {harga}'])->assertSessionHasErrors('template');
    $this->put('/admin/wa-business', ['template' => '{nama}: {pembuka}'])->assertSessionHasNoErrors();
    $this->put("/admin/wa-business/products/{$product->id}", ['intro' => 'Halo', 'walkway' => null])->assertSessionHasNoErrors();

    $this->get('/admin/konten/wa-business')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('admin/wa-business')->where('products.0.preview', 'Single: Halo')->where('products.0.photo_count', 1));
});

test('the import fills only what is empty and can be run again', function () {
    $family = waProduct('Family (A)');
    $single = waProduct('Single');
    $photos = waCategory('Photo Product');
    waPhoto($photos, 'Family (2)');
    waPhoto($photos, 'Tanpa Produk');
    $file = waImportFile([
        'template' => '{pembuka}',
        'entries' => [['product' => 'Single', 'intro' => 'Awal', 'walkway' => '0,9']],
        'photo_aliases' => ['Family' => ['Family (A)']],
    ]);

    $this->artisan('amg:import-catalog', ['file' => $file])->assertSuccessful();

    expect($photos->refresh()->role)->toBe('photo')
        ->and(GalleryCategory::where('role', 'sampul')->value('name'))->toBe('Foto Sampul')
        ->and(GalleryItem::where('name', 'Family (2)')->sole()->products->pluck('id')->all())->toBe([$family->id]);

    CatalogSetting::query()->sole()->update(['template' => 'Diubah admin {pembuka}']);
    CatalogEntry::query()->sole()->update(['intro' => 'Diubah admin']);
    $this->artisan('amg:import-catalog', ['file' => $file])->assertSuccessful();

    expect(CatalogSetting::current()->template)->toBe('Diubah admin {pembuka}')
        ->and(CatalogEntry::query()->where('product_id', $single->id)->sole()->intro)->toBe('Diubah admin')
        ->and(GalleryCategory::count())->toBe(3);
});

test('the import changes nothing when a product is unknown', function () {
    $file = waImportFile(['template' => 'x', 'entries' => [['product' => 'Tidak Ada']]]);

    $this->artisan('amg:import-catalog', ['file' => $file])->assertFailed();

    expect(CatalogSetting::query()->count())->toBe(0)->and(GalleryCategory::count())->toBe(0);
});
