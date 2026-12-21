<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('every page carries the protective headers and a content policy for Drive and YouTube', function () {
    foreach (['/', '/admin/login'] as $url) {
        $response = $this->get($url);
        $response->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    $policy = $this->get('/gallery')->headers->get('Content-Security-Policy');
    expect($policy)->toContain("frame-ancestors 'none'")
        ->toContain("script-src 'self'")
        ->toContain('https://www.youtube-nocookie.com')
        ->toContain('https://*.googleusercontent.com')
        ->toContain("object-src 'none'")
        ->not->toContain('unsafe-eval');
});

test('transport security is sent only over https', function () {
    $this->get('/')->assertHeaderMissing('Strict-Transport-Security');
    $this->get('https://localhost/')->assertHeader('Strict-Transport-Security', 'max-age=31536000');
});
