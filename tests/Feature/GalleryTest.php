<?php

use App\Models\GalleryCategory;
use App\Models\GalleryItem;
use App\Models\User;
use App\Services\GalleryRows;
use Database\Seeders\GallerySampleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(GallerySampleSeeder::class);
});

function drive(string $suffix): string
{
    return 'https://drive.google.com/file/d/'.str_pad($suffix, 20, 'x').'/view?usp=sharing';
}

function galleryAdmin(): User
{
    $user = new User(['name' => 'Admin', 'email' => 'g@example.test', 'password' => 'a-very-long-password']);
    $user->role = User::ROLE_ADMIN;
    $user->save();

    return $user;
}

test('sample gallery has four categories, one monthly promo, and 11 images', function () {
    expect(GalleryCategory::count())->toBe(4)
        ->and(GalleryCategory::where('is_monthly_promo', true)->value('name'))->toBe('Promo Bulanan')
        ->and(GalleryItem::count())->toBe(11)
        ->and(GalleryItem::whereHas('category', fn ($query) => $query->where('is_monthly_promo', true))->count())->toBe(3);

    $this->get('/gallery')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('gallery')->has('categories', 4)->has('items', 11)
        ->where('items.0.name', 'Masterplan Contoh')->etc());
});

test('only Google Drive file links over https are accepted', function () {
    $id = 'SampleDriveIdForTests0000000A';
    expect(GalleryRows::driveId("https://drive.google.com/file/d/$id/view?usp=sharing"))->toBe($id)
        ->and(GalleryRows::driveId("https://drive.google.com/open?id=$id"))->toBe($id)
        ->and(GalleryRows::driveId("http://drive.google.com/file/d/$id/view"))->toBeNull()
        ->and(GalleryRows::driveId("https://docs.google.com/file/d/$id/view"))->toBeNull()
        ->and(GalleryRows::driveId("https://drive.google.com/drive/folders/$id"))->toBeNull()
        ->and(GalleryRows::driveId('https://drive.google.com/file/d/pendek/view'))->toBeNull()
        ->and(GalleryRows::driveId('bukan url'))->toBeNull();
});

test('gallery administration requires an administrator', function () {
    $row = ['rows' => [['category' => 'Sitemap', 'name' => 'Baru', 'url' => drive('a')]]];
    $this->post('/admin/gallery/preview', $row)->assertRedirect('/admin/login');
    $this->post('/admin/gallery/import', $row)->assertRedirect('/admin/login');
    $this->get('/admin/konten/gallery')->assertRedirect('/admin/login');
    $this->delete('/admin/gallery-items/1')->assertRedirect('/admin/login');
});

test('bulk import previews without saving, then adds, updates, and creates categories', function () {
    $this->actingAs(galleryAdmin());
    $existing = GalleryItem::query()->whereHas('category', fn ($q) => $q->where('name', 'Sitemap'))->firstOrFail();
    $rows = [
        ['category' => ' photo product ', 'name' => 'Foto baru', 'url' => drive('a')],
        ['category' => 'Sitemap', 'name' => '  '.mb_strtoupper($existing->name), 'url' => drive('b')],
        ['category' => 'Kategori Baru', 'name' => 'Pertama', 'url' => drive('c')],
        ['category' => 'Kategori Baru', 'name' => 'Kedua', 'url' => drive('d')],
        ['category' => 'Sitemap', 'name' => 'Sitemap Contoh A4', 'url' => 'https://drive.google.com/file/d/'.GalleryItem::where('name', 'Sitemap Contoh A4')->value('drive_id').'/view'],
    ];

    $preview = $this->post('/admin/gallery/preview', ['rows' => $rows])->assertOk();
    expect(collect($preview->json('rows'))->pluck('action')->all())->toBe(['new', 'update', 'new', 'new', 'same'])
        ->and(collect($preview->json('rows'))->pluck('new_category')->all())->toBe([false, false, true, true, false])
        ->and(GalleryItem::count())->toBe(11)->and(GalleryCategory::count())->toBe(4);

    $this->post('/admin/gallery/import', ['rows' => $rows])->assertSessionHasNoErrors()->assertSessionHas('success');
    expect(GalleryItem::count())->toBe(14)
        ->and(GalleryCategory::count())->toBe(5)
        ->and($existing->fresh()->drive_id)->toBe(GalleryRows::driveId(drive('b')))
        ->and(GalleryItem::where('name', 'Kedua')->value('position'))->toBe(2)
        ->and(GalleryCategory::where('name', 'Kategori Baru')->value('position'))->toBe(5)
        ->and(GalleryItem::where('name', 'Foto baru')->first()->category->name)->toBe('Photo Product');
});

test('a bad row, duplicate, or reserved category rejects the whole import', function () {
    $this->actingAs(galleryAdmin());
    $ok = ['category' => 'Sitemap', 'name' => 'Valid', 'url' => drive('a')];
    $taken = GalleryItem::query()->whereHas('category', fn ($q) => $q->where('name', 'Photo Product'))->firstOrFail();
    $cases = [
        'rows.1.url' => [$ok, ['category' => 'Sitemap', 'name' => 'Folder', 'url' => 'https://drive.google.com/drive/folders/SampleDriveIdForTests0000000A']],
        'rows.1.name' => [$ok, [...$ok, 'url' => drive('b')]],
        'rows.1.url ' => [$ok, ['category' => 'Sitemap', 'name' => 'Lain', 'url' => drive('a')]],
        'rows.0.url' => [['category' => 'Photo Product', 'name' => 'Nama lain', 'url' => 'https://drive.google.com/file/d/'.$taken->drive_id.'/view']],
        'rows.0.category' => [['category' => 'Semua', 'name' => 'x', 'url' => drive('a')]],
    ];
    foreach ($cases as $key => $rows) {
        $this->post('/admin/gallery/import', ['rows' => $rows])->assertSessionHasErrors(trim($key));
    }
    expect(GalleryItem::count())->toBe(11)->and(GalleryCategory::count())->toBe(4);

    // The same image may appear in different categories.
    $this->post('/admin/gallery/import', ['rows' => [['category' => 'Sitemap', 'name' => 'A', 'url' => drive('z')], ['category' => 'Cover Product', 'name' => 'A', 'url' => drive('z')]]])->assertSessionHasNoErrors();
    expect(GalleryItem::count())->toBe(13);
});

test('the monthly promo collection can be replaced atomically and only that category', function () {
    $this->actingAs(galleryAdmin());
    $promoName = 'Promo Bulanan';
    $rows = [
        ['category' => $promoName, 'name' => 'Single', 'url' => drive('p1')],
        ['category' => $promoName, 'name' => 'Double', 'url' => drive('p2')],
    ];
    $this->post('/admin/gallery/import', ['rows' => [['category' => 'Sitemap', 'name' => 'x', 'url' => drive('p3')]], 'replace' => true])->assertSessionHasErrors('rows.0.category');
    $this->post('/admin/gallery/import', ['rows' => [...$rows, ['category' => $promoName, 'name' => 'Rusak', 'url' => 'bukan link']], 'replace' => true])->assertSessionHasErrors('rows.2.url');
    expect(GalleryItem::whereHas('category', fn ($q) => $q->where('is_monthly_promo', true))->count())->toBe(3);

    $preview = $this->post('/admin/gallery/preview', ['rows' => $rows, 'replace' => true])->assertOk();
    expect(collect($preview->json('rows'))->pluck('action')->unique()->all())->toBe(['new']);

    $this->post('/admin/gallery/import', ['rows' => $rows, 'replace' => true])->assertSessionHasNoErrors();
    $promo = GalleryCategory::where('is_monthly_promo', true)->firstOrFail();
    expect($promo->items()->orderBy('position')->pluck('name')->all())->toBe(['Single', 'Double'])
        ->and(GalleryItem::count())->toBe(11 - 3 + 2);
});

test('categories keep the promo, stay unique, and are only deleted when empty', function () {
    $this->actingAs(galleryAdmin());
    $promo = GalleryCategory::where('is_monthly_promo', true)->firstOrFail();
    $filled = GalleryCategory::where('name', 'Sitemap')->firstOrFail();

    $this->delete("/admin/gallery-categories/{$promo->id}")->assertSessionHasErrors('delete');
    $this->delete("/admin/gallery-categories/{$filled->id}")->assertSessionHasErrors('delete');
    $this->post('/admin/gallery-categories', ['name' => 'sitemap'])->assertSessionHasNoErrors();   // unique is exact; case is only matched during import
    $this->post('/admin/gallery-categories', ['name' => 'Semua'])->assertSessionHasErrors('name');
    $this->post('/admin/gallery-categories', ['name' => 'Sitemap'])->assertSessionHasErrors('name');
    $empty = GalleryCategory::where('name', 'sitemap')->firstOrFail();
    $this->put("/admin/gallery-categories/{$empty->id}", ['name' => 'Kosong', 'position' => 9])->assertSessionHasNoErrors();
    $this->delete("/admin/gallery-categories/{$empty->id}")->assertSessionHasNoErrors();
    expect(GalleryCategory::count())->toBe(4);
});

test('an image can be renamed, moved, relinked, and deleted without creating duplicates', function () {
    $this->actingAs(galleryAdmin());
    [$a, $b] = GalleryItem::query()->whereHas('category', fn ($q) => $q->where('name', 'Photo Product'))->take(2)->get();
    $payload = fn (GalleryItem $item, array $extra = []) => [
        'gallery_category_id' => $item->gallery_category_id, 'name' => $item->name, 'url' => 'https://drive.google.com/file/d/'.$item->drive_id.'/view', 'position' => $item->position, ...$extra,
    ];

    $this->put("/admin/gallery-items/{$a->id}", $payload($a, ['name' => mb_strtoupper($b->name)]))->assertSessionHasErrors('name');
    $this->put("/admin/gallery-items/{$a->id}", $payload($a, ['url' => 'https://drive.google.com/file/d/'.$b->drive_id.'/view']))->assertSessionHasErrors('url');
    $this->put("/admin/gallery-items/{$a->id}", $payload($a, ['url' => 'http://drive.google.com/file/d/'.$a->drive_id.'/view']))->assertSessionHasErrors('url');

    $cover = GalleryCategory::where('name', 'Cover Product')->firstOrFail();
    $this->put("/admin/gallery-items/{$a->id}", $payload($a, ['name' => 'Baru', 'gallery_category_id' => $cover->id, 'url' => drive('n'), 'position' => 50]))->assertSessionHasNoErrors();
    expect($a->fresh()->only(['name', 'gallery_category_id', 'drive_id', 'position']))->toBe(['name' => 'Baru', 'gallery_category_id' => $cover->id, 'drive_id' => GalleryRows::driveId(drive('n')), 'position' => 50]);

    $this->delete("/admin/gallery-items/{$a->id}")->assertSessionHasNoErrors();
    expect(GalleryItem::count())->toBe(10);
    $this->get('/admin/konten/gallery')->assertOk()->assertInertia(fn (Assert $page) => $page->component('admin/gallery')->has('categories', 4)->has('items', 10));
});
