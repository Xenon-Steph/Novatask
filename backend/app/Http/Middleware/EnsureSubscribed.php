<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Réserve une route aux abonnés Pro. Le statut vient de la base, mise à jour par les webhooks Stripe signés. */
class EnsureSubscribed
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()?->subscribed('default')) {
            return response()->json(['message' => 'Fonction réservée au plan Pro.', 'upgrade' => true], 402);
        }

        return $next($request);
    }
}
