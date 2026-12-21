<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('validation messages and field names are in Indonesian', function () {
    $this->actingAs(User::factory()->create());

    $this->post('/admin/links', [])->assertSessionHasErrors(['label' => 'Judul wajib diisi.', 'url' => 'URL wajib diisi.']);
    $this->post('/admin/links', ['label' => str_repeat('a', 151), 'url' => 'http://example.com'])
        ->assertSessionHasErrors(['label' => 'Judul tidak boleh lebih dari 150 karakter.']);
    $this->post('/admin/gallery/preview', ['rows' => [['category' => 'Sitemap', 'url' => 'x']]])
        ->assertSessionHasErrors(['rows.0.name' => 'Nama wajib diisi.']);
    $this->post('/admin/products', ['code' => 'a', 'name' => 'x', 'capacity' => 'banyak', 'dimensions' => 'x', 'cash_only' => false])
        ->assertSessionHasErrors(['capacity' => 'Kapasitas harus berupa bilangan bulat.']);
});
