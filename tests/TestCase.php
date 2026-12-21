<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function createApplication(): Application
    {
        // PHPUnit updates the environment, while Docker may retain the original
        // values in $_SERVER. Align both before Laravel loads its configuration.
        foreach (['APP_ENV', 'DB_CONNECTION', 'DB_DATABASE', 'DB_URL', 'CACHE_STORE', 'SESSION_DRIVER', 'QUEUE_CONNECTION', 'MAIL_MAILER'] as $key) {
            if (isset($_ENV[$key])) {
                $_SERVER[$key] = $_ENV[$key];
            }
        }

        $app = parent::createApplication();

        if (! $app->environment('testing') ||
            $app['config']->get('database.default') !== 'sqlite' ||
            $app['config']->get('database.connections.sqlite.database') !== ':memory:') {
            throw new RuntimeException('Tests require the isolated in-memory SQLite database.');
        }

        return $app;
    }
}
