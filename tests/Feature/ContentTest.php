<?php

use App\Models\Faq;
use App\Models\FaqCategory;
use App\Models\ImportantLink;
use App\Models\PricelistItem;
use App\Models\Product;
use App\Models\PromotionPeriod;
use App\Models\QuickReplyTopic;
use App\Models\User;
use App\Services\PricingCatalog;
use App\Services\ReplyTemplate;
use Database\Seeders\ContentSampleSeeder;
use Database\Seeders\PricingSampleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([PricingSampleSeeder::class, ContentSampleSeeder::class]);
    $this->travelTo(now()->setDate(2026, 12, 18));
});

function admin(): User
{
    $user = new User(['name' => 'Admin', 'email' => 'a@example.test', 'password' => 'a-very-long-password']);
    $user->role = User::ROLE_ADMIN;
    $user->save();

    return $user;
}

/** @param list<array{string, string, string}> $rows */
function docx(array $rows, array $header = ['Kategori', 'Pertanyaan', 'Jawaban']): UploadedFile
{
    $cell = fn (string $text) => '<w:tc>'.implode('', array_map(fn ($line) => '<w:p><w:r><w:t>'.htmlspecialchars($line, ENT_XML1).'</w:t></w:r></w:p>', explode("\n", $text))).'</w:tc>';
    $body = implode('', array_map(fn (array $row) => '<w:tr>'.implode('', array_map($cell, $row)).'</w:tr>', [$header, ...$rows]));
    $path = tempnam(sys_get_temp_dir(), 'faq').'.docx';
    $zip = new ZipArchive;
    $zip->open($path, ZipArchive::CREATE);
    $zip->addFromString('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:tbl>'.$body.'</w:tbl></w:body></w:document>');
    $zip->close();

    return new UploadedFile($path, 'faq.docx', null, null, true);
}

test('sample content has the expected coverage and every alternative resolves from pricing data', function () {
    expect(QuickReplyTopic::count())->toBe(6)
        ->and(FaqCategory::count())->toBe(3)
        ->and(Faq::count())->toBe(6)
        ->and(ImportantLink::count())->toBe(4);

    $catalog = app(PricingCatalog::class)->current();
    foreach (QuickReplyTopic::all() as $topic) {
        foreach ([$topic->message_1, $topic->message_2] as $message) {
            expect(app(ReplyTemplate::class)->render($message, $catalog)['errors'])->toBe([], $topic->name);
        }
    }
});

test('agents see quick replies, FAQs and links without logging in', function () {
    $this->get('/balas-cepat')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('quick-replies')
        ->has('topics', 6)
        ->where('topics.1.name', 'Kavling Single')
        ->where('topics.1.messages.0', fn ($text) => str_contains($text, 'Rp 8.000.000') && str_contains($text, 'Rp 10.000.000') && str_contains($text, 'Rp 7.840.000'))
        ->etc());
    $this->get('/faq')->assertOk()->assertInertia(fn (Assert $page) => $page->component('faq')->has('categories', 3)->has('faqs', 6));
    $this->get('/link-penting')->assertOk()->assertInertia(fn (Assert $page) => $page->component('links')->has('links', 4));
});

test('a saved price change flows into both the calculator and the quick replies', function () {
    $single = Product::query()->where('code', 'single')->firstOrFail();
    PricelistItem::query()->where('product_id', $single->id)->update(['cash_promo_price' => 9000000, 'cash_early_price' => 8820000]);

    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('catalog.items.0.cash_promo_price', 9000000)->etc());
    $this->get('/balas-cepat')->assertInertia(fn (Assert $page) => $page
        ->where('topics.1.messages.0', fn ($text) => str_contains($text, 'Rp 9.000.000') && ! str_contains($text, 'Rp 8.000.000'))
        ->etc());
});

test('multiplier, percent, size and period variables resolve and an expired period is flagged', function () {
    $templates = app(ReplyTemplate::class);
    $catalog = app(PricingCatalog::class)->current();

    $result = $templates->render('{single.harga_normal*4} {single.diskon} {single.diskon_tambahan} {single.kapasitas} {single.ukuran} {periode.nama} {layanan.relocation}', $catalog);
    expect($result['errors'])->toBe([])
        ->and($result['text'])->toBe('Rp 40.000.000 20% 2% 1 1 x 2 m (2 m²) Desember 2026 Rp 4.000.000');

    $this->travelTo(now()->setDate(2027, 1, 5));
    $expired = app(PricingCatalog::class)->current();
    expect($templates->render('Harga {single.harga_promo}', $expired)['text'])->toStartWith('PERHATIAN: Periode promo Desember 2026 sudah berakhir')
        ->and($templates->render('Assalamualaikum', $expired)['text'])->toBe('Assalamualaikum');
});

test('templates with unsupported or unavailable variables are reported', function () {
    $catalog = app(PricingCatalog::class)->current();
    $templates = app(ReplyTemplate::class);
    $errors = fn (string $text) => $templates->render($text, $catalog)['errors'];

    expect($errors('{single.harga_gratis}'))->toHaveCount(1)
        ->and($errors('{hantu.harga_promo}'))->toHaveCount(1)
        ->and($errors('{layanan.tidak-ada}'))->toHaveCount(1)
        ->and($errors('{paket-single-10.dp}'))->toHaveCount(1)
        ->and($errors('{single.diskon*2}'))->toHaveCount(1)
        ->and($errors('{ salah }'))->toHaveCount(1)
        ->and($errors('{single.biaya_area}'))->toHaveCount(1)
        ->and($errors('[Nama Agen] AZHR-XXXXXX {single.harga_promo}'))->toBe([]);

    PromotionPeriod::query()->delete();
    expect($templates->render('{periode.nama} {single.harga_promo}', app(PricingCatalog::class)->current())['errors'])->toHaveCount(2);
});

test('only administrators manage quick replies and a template with unresolved variables is rejected', function () {
    $topic = ['name' => 'Baru', 'prompt' => 'Pertanyaan', 'message_1' => 'Harga {single.harga_promo}', 'message_2' => 'Booking {single.booking_fee}'];
    $this->post('/admin/replies', $topic)->assertRedirect('/admin/login');
    $this->post('/admin/replies/preview', $topic)->assertRedirect('/admin/login');

    $this->actingAs(admin());
    $this->post('/admin/replies', [...$topic, 'message_2' => 'Salah {single.harga_gratis}'])->assertSessionHasErrors('message_2');
    expect(QuickReplyTopic::count())->toBe(6);

    $this->post('/admin/replies/preview', [...$topic, 'message_2' => 'Salah {single.harga_gratis}'])->assertOk()
        ->assertJsonPath('messages.0.text', 'Harga Rp 8.000.000')
        ->assertJsonPath('messages.1.errors.0', 'Variabel {single.harga_gratis} tidak dikenal.');

    $this->post('/admin/replies', $topic)->assertSessionHasNoErrors();
    $created = QuickReplyTopic::query()->where('name', 'Baru')->firstOrFail();
    expect($created->position)->toBe(7);
    $this->put("/admin/replies/{$created->id}", [...$topic, 'name' => 'Baru 2', 'position' => 1])->assertSessionHasNoErrors();
    expect($created->refresh()->name)->toBe('Baru 2')->and($created->position)->toBe(1);
    $this->post('/admin/replies', [...$topic, 'name' => 'Baru 2'])->assertSessionHasErrors('name');
    $this->delete("/admin/replies/{$created->id}");
    expect(QuickReplyTopic::count())->toBe(6);
    $this->get('/admin/konten/balas-cepat')->assertOk()->assertInertia(fn (Assert $page) => $page->component('admin/quick-replies')->has('topics', 6)->where('topics.0.problems', []));
});

test('administrators list templates that no longer resolve', function () {
    $this->actingAs(admin());
    QuickReplyTopic::query()->where('name', 'Kavling Single')->update(['message_1' => 'Harga {paket-single-10.dp}']);
    $this->get('/admin/konten/balas-cepat')->assertInertia(fn (Assert $page) => $page->where('topics.1.problems.0', fn ($text) => str_contains($text, 'paket-single-10.dp'))->etc());
    $this->get('/balas-cepat')->assertInertia(fn (Assert $page) => $page->where('topics.1.messages.0', null)->where('topics.1.messages.1', fn ($text) => $text !== null)->etc());
});

test('product codes cannot shadow the reserved template scopes', function () {
    $this->actingAs(admin());
    $product = ['name' => 'X', 'capacity' => 1, 'dimensions' => '1 x 1 (1)', 'cash_only' => false, 'area_service_type' => null];
    $this->post('/admin/products', [...$product, 'code' => 'layanan'])->assertSessionHasErrors('code');
    $this->post('/admin/products', [...$product, 'code' => 'periode'])->assertSessionHasErrors('code');
});

test('FAQs reject duplicate questions regardless of case and categories with FAQs cannot be deleted', function () {
    $this->actingAs(admin());
    $faq = Faq::query()->firstOrFail();
    $this->post('/admin/faqs', ['faq_category_id' => $faq->faq_category_id, 'question' => '  '.mb_strtoupper($faq->question), 'answer' => 'x'])->assertSessionHasErrors('question');
    $this->post('/admin/faqs', ['faq_category_id' => $faq->faq_category_id, 'question' => 'Pertanyaan baru?', 'answer' => 'Jawaban'])->assertSessionHasNoErrors();
    expect(Faq::count())->toBe(7);
    $this->put("/admin/faqs/{$faq->id}", ['faq_category_id' => $faq->faq_category_id, 'question' => $faq->question, 'answer' => 'Diubah', 'position' => 3])->assertSessionHasNoErrors();
    expect($faq->refresh()->answer)->toBe('Diubah');
    $this->delete("/admin/faq-categories/{$faq->faq_category_id}")->assertSessionHasErrors('delete');
    $empty = FaqCategory::query()->create(['name' => 'Kosong', 'position' => 99]);
    $this->delete("/admin/faq-categories/{$empty->id}")->assertSessionHasNoErrors();
    expect(FaqCategory::count())->toBe(3);
});

test('FAQ import previews without saving, then updates matching questions and inserts new ones', function () {
    $this->actingAs(admin());
    $existing = Faq::query()->with('category')->firstOrFail();
    $same = Faq::query()->orderByDesc('id')->firstOrFail();
    $file = docx([
        ['B', '  '.mb_strtoupper($existing->question).' ', "Jawaban baru\nbaris dua"],
        ['C. Pembayaran dan Promo', 'Apakah ada layanan baru?', 'Ada.'],
        [$same->category->name, $same->question, $same->answer],
    ]);

    $preview = $this->post('/admin/faqs/import/preview', ['file' => $file])->assertOk();
    expect(collect($preview->json('rows'))->pluck('action')->all())->toBe(['update', 'new', 'same']);
    expect(Faq::count())->toBe(6)->and($existing->fresh()->answer)->toBe($existing->answer);

    $this->post('/admin/faqs/import', ['rows' => $preview->json('rows')])->assertSessionHasNoErrors()->assertSessionHas('success');
    expect(Faq::count())->toBe(7)
        ->and($existing->fresh()->answer)->toBe("Jawaban baru\nbaris dua")
        ->and($existing->fresh()->category->name)->toBe('B. Lokasi dan Akses')
        ->and($existing->fresh()->question)->toBe($existing->question)
        ->and(Faq::query()->where('question', 'Apakah ada layanan baru?')->value('position'))->toBe(7);
});

test('invalid FAQ imports change nothing', function () {
    $this->actingAs(admin());
    $this->post('/admin/faqs/import/preview', ['file' => docx([['A', 'Q', 'A']], ['Kategori', 'Pertanyaan'])])->assertSessionHasErrors('file');
    $this->post('/admin/faqs/import/preview', ['file' => docx([['A', '', 'Jawaban']])])->assertSessionHasErrors('file');
    $this->post('/admin/faqs/import/preview', ['file' => UploadedFile::fake()->createWithContent('x.docx', 'bukan zip')])->assertSessionHasErrors('file');
    $this->post('/admin/faqs/import/preview', ['file' => UploadedFile::fake()->create('x.pdf', 5)])->assertSessionHasErrors('file');
    $this->post('/admin/faqs/import/preview', ['file' => docx([['Z', 'Q baru', 'A']])])->assertSessionHasErrors('rows.0.category');
    $this->post('/admin/faqs/import/preview', ['file' => docx([['A', 'Q baru', 'A'], ['A', 'q baru', 'B']])])->assertSessionHasErrors('rows.1.question');

    $rows = [['category' => 'A', 'question' => 'Valid baru', 'answer' => 'ok'], ['category' => 'Z', 'question' => 'Tidak valid', 'answer' => 'x']];
    $this->post('/admin/faqs/import', ['rows' => $rows])->assertSessionHasErrors('rows.1.category');
    expect(Faq::count())->toBe(6);
});

test('links must use https without embedded credentials', function () {
    $this->post('/admin/links', ['label' => 'x', 'url' => 'https://example.com'])->assertRedirect('/admin/login');
    $this->actingAs(admin());
    foreach (['http://example.com', 'javascript:alert(1)', 'https://user:pw@example.com', 'ftp://example.com', 'bukan url'] as $url) {
        $this->post('/admin/links', ['label' => 'x', 'url' => $url])->assertSessionHasErrors('url');
    }
    $this->post('/admin/links', ['label' => 'Video', 'url' => 'https://youtu.be/aqz-KE-bpKQ'])->assertSessionHasNoErrors();
    expect(ImportantLink::count())->toBe(5)->and(ImportantLink::query()->latest('id')->value('position'))->toBe(5);
    $this->get('/admin/konten/link-penting')->assertOk()->assertInertia(fn (Assert $page) => $page->component('admin/links')->has('links', 5));
});
