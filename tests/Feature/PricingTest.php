<?php

use App\Models\Pricelist;
use App\Models\PricelistItem;
use App\Models\Product;
use App\Models\PromotionPeriod;
use App\Models\User;
use App\Services\PricingCatalog;
use Carbon\CarbonImmutable;
use Database\Seeders\PricingSampleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(PricingSampleSeeder::class);
});

test('sample data uses exact nominal prices and the active period', function () {
    $this->travelTo(now()->setDate(2026, 12, 18));
    $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('calculator')
        ->where('catalog.period.name', 'Desember 2026')
        ->where('catalog.period.expired', false)
        ->has('catalog.items', 6)
        ->where('catalog.items.0.cash_normal_price', 10000000)
        ->where('catalog.items.0.cash_promo_price', 8000000)
        ->where('catalog.items.0.cash_early_price', 7840000)
        ->where('catalog.items.0.booking_fee', 500000)
        ->has('catalog.services', 4)
        ->etc());
});

test('the last expired period is displayed with a warning and future prices are not selected', function () {
    $list = Pricelist::query()->firstOrFail();
    PromotionPeriod::query()->create(['name' => 'Februari 2027', 'pricelist_id' => $list->id, 'starts_at' => '2027-02-01', 'ends_at' => '2027-02-28']);
    $this->travelTo(now()->setDate(2027, 1, 5));
    $catalog = app(PricingCatalog::class)->current();
    expect($catalog['period']['name'])->toBe('Desember 2026')
        ->and($catalog['period']['expired'])->toBeTrue();
    $this->travelTo(now()->setDate(2027, 2, 1));
    expect(app(PricingCatalog::class)->current()['period']['name'])->toBe('Februari 2027');
    $this->travelTo(now()->setDate(2026, 11, 1));
    expect(app(PricingCatalog::class)->current()['period'])->toBeNull();
});

test('overlapping periods are rejected, including shared boundary dates, and adjacent periods may reuse a pricelist', function () {
    $this->actingAs(User::factory()->create());
    $list = Pricelist::query()->firstOrFail();
    $this->post('/admin/periods', ['name' => 'Overlap', 'pricelist_id' => $list->id, 'starts_at' => '2026-12-31', 'ends_at' => '2027-01-10'])
        ->assertSessionHasErrors('starts_at');
    $this->post('/admin/periods', ['name' => 'Januari 2027', 'pricelist_id' => $list->id, 'starts_at' => '2027-01-01', 'ends_at' => '2027-01-31'])
        ->assertSessionHasNoErrors();
    expect($list->periods()->count())->toBe(2);
    $period = $list->periods()->where('name', 'Januari 2027')->firstOrFail();
    $this->put('/admin/periods/'.$period->id, ['name' => 'Januari 2027', 'pricelist_id' => $list->id, 'starts_at' => '2027-01-01', 'ends_at' => '2027-01-31'])
        ->assertSessionHasNoErrors();
});

test('import preview does not save and valid price updates apply to all periods using the pricelist', function () {
    $this->actingAs(User::factory()->create());
    $list = Pricelist::query()->firstOrFail();
    $single = $list->items()->whereHas('product', fn ($query) => $query->where('code', 'single'))->firstOrFail();
    $row = $single->only(['product_id', ...PricelistItem::MONEY_FIELDS, 'discount_rate', 'early_discount_rate']);
    $row['cash_promo_price'] = 8500000;
    $this->postJson("/admin/pricelists/{$list->id}/preview", ['rows' => [$row]])
        ->assertOk()->assertJsonPath('rows.0.cash_promo_price', 8500000);
    expect($single->fresh()->cash_promo_price)->toBe(8000000);
    $this->post("/admin/pricelists/{$list->id}/items", ['rows' => [$row]])->assertSessionHasNoErrors();
    expect($single->fresh()->cash_promo_price)->toBe(8500000);
    $this->travelTo(now()->setDate(2026, 12, 20));
    expect(app(PricingCatalog::class)->current()['items'][0]['cash_promo_price'])->toBe(8500000);
});

test('invalid rows reject the complete import and prevent unauthenticated pricing changes', function () {
    $list = Pricelist::query()->firstOrFail();
    $first = $list->items()->orderBy('product_id')->firstOrFail();
    $second = $list->items()->orderBy('product_id')->skip(1)->firstOrFail();
    $a = $first->only(['product_id', ...PricelistItem::MONEY_FIELDS, 'discount_rate', 'early_discount_rate']);
    $b = $second->only(['product_id', ...PricelistItem::MONEY_FIELDS, 'discount_rate', 'early_discount_rate']);
    $a['cash_promo_price'] = 8500000;
    $b['cash_promo_price'] = 1;
    $this->postJson("/admin/pricelists/{$list->id}/items", ['rows' => [$a]])->assertUnauthorized();
    $this->actingAs(User::factory()->create());
    $this->postJson("/admin/pricelists/{$list->id}/preview", ['rows' => [$a, $b]])->assertUnprocessable()->assertJsonValidationErrors('rows.1.cash_promo_price');
    $this->postJson("/admin/pricelists/{$list->id}/items", ['rows' => [$a, $b]])->assertUnprocessable();
    expect($first->fresh()->cash_promo_price)->toBe(8000000);
});

test('new pricelists can copy prices without modifying the original and referenced records cannot be deleted', function () {
    $this->actingAs(User::factory()->create());
    $list = Pricelist::query()->firstOrFail();
    $this->post('/admin/pricelists', ['name' => 'Harga baru', 'copy_from' => $list->id])->assertSessionHasNoErrors();
    $copy = Pricelist::query()->where('name', 'Harga baru')->firstOrFail();
    expect($copy->items()->count())->toBe(6)
        ->and($list->items()->count())->toBe(6);
    $this->delete("/admin/pricelists/{$list->id}")->assertSessionHasErrors('delete');
    $product = Product::query()->where('code', 'single')->firstOrFail();
    $this->delete("/admin/products/{$product->id}")->assertSessionHasErrors('delete');
});

test('promotion dates are inclusive in the Jakarta business timezone', function () {
    $at = fn (string $time) => $this->travelTo(CarbonImmutable::parse($time, 'Asia/Jakarta'));
    $period = fn () => app(PricingCatalog::class)->current()['period'];

    $at('2026-11-30 23:59:59');
    expect($period())->toBeNull();
    $at('2026-12-01 00:00:00');
    expect($period()['name'])->toBe('Desember 2026')->and($period()['expired'])->toBeFalse();
    $at('2026-12-31 23:59:59');
    expect($period()['expired'])->toBeFalse();
    $at('2027-01-01 00:00:00');
    expect($period()['name'])->toBe('Desember 2026')->and($period()['expired'])->toBeTrue();
});
