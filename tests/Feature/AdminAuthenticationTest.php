<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

test('agents can view the public modules without logging in', function () {
    foreach (['/', '/balas-cepat', '/faq', '/link-penting', '/gallery'] as $url) {
        $this->get($url)->assertOk();
    }

    $this->assertGuest();
});

test('administrator routes require authentication', function () {
    $this->get('/admin')->assertRedirect('/admin/login');
    $this->get('/admin/users')->assertRedirect('/admin/login');
});

test('an admin can log in and out', function () {
    $user = User::factory()->create(['email' => 'admin@example.test']);

    $this->post('/admin/login', [
        'email' => 'admin@example.test',
        'password' => 'password',
    ])->assertRedirect('/admin');
    $this->assertAuthenticatedAs($user);
    $this->get('/admin')->assertOk();
    $this->post('/admin/logout')->assertRedirect('/admin/login');
    $this->assertGuest();
});

test('invalid credentials are rejected and repeated failures are throttled', function () {
    for ($attempt = 0; $attempt < 8; $attempt++) {
        $this->from('/admin/login')->post('/admin/login', [
            'email' => 'admin@example.test',
            'password' => 'wrong-password',
        ])->assertSessionHasErrors('email');
    }

    $this->from('/admin/login')->post('/admin/login', [
        'email' => 'admin@example.test',
        'password' => 'wrong-password',
    ])->assertSessionHasErrors(['email' => 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit.']);
    $this->assertGuest();
});

test('both roles can access all content modules but only super admin manages users', function () {
    $admin = User::factory()->create();
    $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);

    foreach ([$admin, $superAdmin] as $user) {
        $this->actingAs($user)->get('/admin')->assertOk();
        $this->get('/admin/konten/faq')->assertOk();
    }

    $this->actingAs($admin)->get('/admin/users')->assertForbidden();
    $this->post('/admin/users', [])->assertForbidden();
    $this->actingAs($superAdmin)->get('/admin/users')->assertOk();
});

test('super admin can manage users but cannot remove their own privileges', function () {
    $superAdmin = User::factory()->create(['role' => User::ROLE_SUPER_ADMIN]);
    $this->actingAs($superAdmin)->from('/admin/users')->post('/admin/users', [
        'name' => 'Administrator',
        'email' => 'new@example.test',
        'role' => User::ROLE_ADMIN,
        'password' => 'StrongPassword123',
        'password_confirmation' => 'StrongPassword123',
    ])->assertSessionHasNoErrors();

    $user = User::query()->where('email', 'new@example.test')->firstOrFail();
    expect($user->role)->toBe(User::ROLE_ADMIN);
    expect(Hash::check('StrongPassword123', $user->password))->toBeTrue();

    $this->put("/admin/users/{$user->id}", [
        'name' => 'Updated Admin',
        'email' => $user->email,
        'role' => User::ROLE_ADMIN,
        'password' => '',
    ])->assertSessionHasNoErrors();
    expect($user->fresh()->name)->toBe('Updated Admin');

    $this->put("/admin/users/{$superAdmin->id}", [
        'name' => $superAdmin->name,
        'email' => $superAdmin->email,
        'role' => User::ROLE_ADMIN,
    ])->assertSessionHasErrors('role');
    $this->delete("/admin/users/{$superAdmin->id}")->assertSessionHasErrors('delete');
    $this->delete("/admin/users/{$user->id}")->assertSessionHasNoErrors();
    $this->assertModelMissing($user);
});
