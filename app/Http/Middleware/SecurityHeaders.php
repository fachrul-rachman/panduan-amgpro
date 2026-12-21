<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Adds clickjacking, content-type, referrer, transport, and content-source protections to every web response. */
class SecurityHeaders
{
    /** What the pages may load: own assets, Google Drive pictures, and YouTube's privacy-enhanced player. */
    private const POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        ."img-src 'self' data: https://*.googleusercontent.com https://drive.google.com https://drive.usercontent.google.com; "
        ."frame-src https://www.youtube-nocookie.com; connect-src 'self'; font-src 'self'; object-src 'none'; "
        ."base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'X-Frame-Options' => 'DENY',
            'Referrer-Policy' => 'strict-origin-when-cross-origin',
            'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=()',
        ];
        // The Vite dev server (public/hot) loads scripts from another origin, so it runs without the policy.
        if (! file_exists(public_path('hot'))) {
            $headers['Content-Security-Policy'] = self::POLICY;
        }
        if ($request->isSecure()) {
            $headers['Strict-Transport-Security'] = 'max-age=31536000';
        }
        foreach ($headers as $name => $value) {
            $response->headers->set($name, $value);
        }

        return $response;
    }
}
