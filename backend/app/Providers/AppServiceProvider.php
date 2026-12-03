<?php

namespace App\Providers;

use App\Support\ActivityLog;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Laravel\Cashier\Events\WebhookHandled;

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

        // E-mail de vérification (lien signé, valable 60 minutes : config auth.verification.expire).
        VerifyEmail::toMailUsing(fn ($user, string $url) => (new MailMessage)
            ->subject('Confirmez votre adresse e-mail NovaTask')
            ->greeting('Bonjour '.$user->name.',')
            ->line('Merci pour votre inscription. Confirmez votre adresse pour accéder à vos tâches.')
            ->action('Confirmer mon adresse', $url)
            ->line('Ce lien expire dans 60 minutes. Si vous n’êtes pas à l’origine de cette inscription, ignorez cet e-mail.')
            ->salutation('L’équipe NovaTask'));

        // E-mail de réinitialisation : le lien ouvre la page du frontend, le jeton expire après 60 minutes.
        ResetPassword::toMailUsing(function ($user, string $token) {
            $url = rtrim((string) config('billing.frontend_url'), '/').'/reset-password?token='.urlencode($token).'&email='.urlencode($user->getEmailForPasswordReset());

            return (new MailMessage)
                ->subject('Réinitialisez votre mot de passe NovaTask')
                ->greeting('Bonjour '.$user->name.',')
                ->line('Vous avez demandé à changer votre mot de passe.')
                ->action('Choisir un nouveau mot de passe', $url)
                ->line('Ce lien expire dans 60 minutes et ne peut servir qu’une fois. Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe reste inchangé.')
                ->salutation('L’équipe NovaTask');
        });

        // Journal des connexions.
        Event::listen(Login::class, fn (Login $e) => ActivityLog::record('auth.login', $e->user->getAuthIdentifier()));
        Event::listen(Logout::class, fn (Logout $e) => ActivityLog::record('auth.logout', $e->user?->getAuthIdentifier()));
        // Journal des webhooks Stripe (déjà vérifiés par leur signature).
        Event::listen(WebhookHandled::class, fn (WebhookHandled $e) => ActivityLog::record('stripe.'.mb_substr((string) ($e->payload['type'] ?? 'unknown'), 0, 60), null, [
            'event_id' => $e->payload['id'] ?? null,
        ]));
        Event::listen(Failed::class, fn (Failed $e) => ActivityLog::record('auth.failed', $e->user?->getAuthIdentifier(), [
            'email' => mb_substr((string) ($e->credentials['email'] ?? ''), 0, 120),
        ]));
    }
}
