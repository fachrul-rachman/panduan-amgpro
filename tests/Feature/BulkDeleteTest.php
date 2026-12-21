<?php

use App\Models\Faq;
use App\Models\GalleryItem;
use App\Models\ImportantLink;
use App\Models\Pricelist;
use App\Models\PricelistItem;
use App\Models\QuickReplyTopic;
use App\Models\User;
use Database\Seeders\ContentSampleSeeder;
use Database\Seeders\GallerySampleSeeder;
use Database\Seeders\PricingSampleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PricingSampleSeeder::class, ContentSampleSeeder::class, GallerySampleSeeder::class]);
});

function bulkAdmin(): User
{
    $user = new User(['name' => 'Admin', 'email' => 'b@example.test', 'password' => 'a-very-long-password']);
    $user->role = User::ROLE_ADMIN;
    $user->save();

    return $user;
}

test('bulk deletion needs an administrator and a list of ids', function () {
    foreach (['/admin/gallery-items', '/admin/faqs', '/admin/links', '/admin/replies', '/admin/pricelists/1/items'] as $url) {
        $this->delete($url, ['ids' => [1]])->assertRedirect('/admin/login');
    }
    expect(GalleryItem::count())->toBe(11);

    $this->actingAs(bulkAdmin());
    $this->delete('/admin/gallery-items', ['ids' => []])->assertSessionHasErrors('ids');
    $this->delete('/admin/gallery-items', ['ids' => ['x']])->assertSessionHasErrors('ids.0');
    $this->delete('/admin/gallery-items')->assertSessionHasErrors('ids');
    expect(GalleryItem::count())->toBe(11);
});

test('selected photos, FAQs, links, and topics are deleted together', function () {
    $this->actingAs(bulkAdmin());

    $photos = GalleryItem::query()->orderBy('id')->take(3)->pluck('id')->all();
    $this->delete('/admin/gallery-items', ['ids' => $photos])->assertSessionHas('success', '3 foto berhasil dihapus.');
    expect(GalleryItem::count())->toBe(8);

    $this->delete('/admin/faqs', ['ids' => Faq::query()->take(5)->pluck('id')->all()])->assertSessionHas('success', '5 FAQ berhasil dihapus.');
    $this->delete('/admin/links', ['ids' => [ImportantLink::query()->value('id'), 99999]])->assertSessionHas('success', '1 link berhasil dihapus.');
    $this->delete('/admin/replies', ['ids' => QuickReplyTopic::query()->take(2)->pluck('id')->all()])->assertSessionHasNoErrors();
    expect(Faq::count())->toBe(1)->and(ImportantLink::count())->toBe(3)->and(QuickReplyTopic::count())->toBe(4);
});

test('a pricelist used by a promotion keeps at least one price', function () {
    $this->actingAs(bulkAdmin());
    $list = Pricelist::query()->firstOrFail();
    $all = $list->items()->pluck('id')->all();

    $this->delete("/admin/pricelists/{$list->id}/items", ['ids' => $all])->assertSessionHasErrors('delete');
    expect(PricelistItem::count())->toBe(6);

    $this->delete("/admin/pricelists/{$list->id}/items", ['ids' => array_slice($all, 1)])->assertSessionHasNoErrors();
    expect(PricelistItem::count())->toBe(1);
});

test('the pricing pages open on a tab chosen by the address', function () {
    $this->actingAs(bulkAdmin());
    $this->get('/admin')->assertInertia(fn (Assert $page) => $page->component('admin/pricing')->where('tab', 'produk')->etc());
    foreach (['pricelist', 'periode', 'layanan'] as $tab) {
        $this->get("/admin/harga/$tab")->assertOk()->assertInertia(fn (Assert $page) => $page->where('tab', $tab)->etc());
    }
    $this->get('/admin/harga/lain')->assertNotFound();
});

test('FAQ and gallery open on a sub-page chosen by the address', function () {
    $this->actingAs(bulkAdmin());
    $this->get('/admin/konten/faq')->assertInertia(fn (Assert $page) => $page->component('admin/faq')->where('tab', 'faq')->etc());
    $this->get('/admin/konten/faq/kategori')->assertOk()->assertInertia(fn (Assert $page) => $page->where('tab', 'kategori')->etc());
    $this->get('/admin/konten/gallery')->assertInertia(fn (Assert $page) => $page->component('admin/gallery')->where('tab', 'foto')->etc());
    $this->get('/admin/konten/gallery/kategori')->assertOk()->assertInertia(fn (Assert $page) => $page->where('tab', 'kategori')->etc());
    $this->get('/admin/konten/faq/lain')->assertNotFound();
});
