<?php

namespace App\Providers;

use App\Support\ActivityLog;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Tout en HTTPS en production (Render termine le TLS devant l'app).
        if ($this->app->environment('production')) {
            URL::forceScheme('https');
        }

        // Plafond global de l'API : 120 requêtes par minute par utilisateur, ou par IP si anonyme.
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));

        // Règle de mot de passe commune.
        Password::defaults(fn () => Password::min(12)->mixedCase()->numbers());

        // Journal des connexions.
        Event::listen(Login::class, fn (Login $e) => ActivityLog::record('auth.login', $e->user->getAuthIdentifier()));
        Event::listen(Logout::class, fn (Logout $e) => ActivityLog::record('auth.logout', $e->user?->getAuthIdentifier()));
        Event::listen(Failed::class, fn (Failed $e) => ActivityLog::record('auth.failed', $e->user?->getAuthIdentifier(), [
            'email' => mb_substr((string) ($e->credentials['email'] ?? ''), 0, 120),
        ]));
    }
}
