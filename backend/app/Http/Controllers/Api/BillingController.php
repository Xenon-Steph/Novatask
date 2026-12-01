<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ActivityLog;
use App\Support\Billing;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    /** État de l'abonnement, toujours lu en base (jamais depuis l'URL de retour de Stripe). */
    public function show(Request $request)
    {
        $user = $request->user();
        $subscription = $user->subscription('default');

        return response()->json([
            'plan' => $user->subscribed('default') ? 'pro' : 'free',
            'status' => $subscription?->stripe_status,
            'ends_at' => $subscription?->ends_at,
            'on_grace_period' => (bool) $subscription?->onGracePeriod(),
            'price' => config('billing.display'),
            'payments_enabled' => Billing::configured(),
            'can_manage' => $user->hasStripeId(),
        ]);
    }

    public function checkout(Request $request)
    {
        abort_unless(Billing::configured(), 503, 'Paiements non configurés.');
        $user = $request->user();

        if ($user->subscribed('default')) {
            return response()->json(['message' => 'Votre abonnement Pro est déjà actif.'], 409);
        }

        Billing::assertPriceMatches();

        $checkout = $user->newSubscription('default', config('billing.price_id'))->checkout([
            'success_url' => Billing::frontendUrl('/billing?checkout=success'),
            'cancel_url' => Billing::frontendUrl('/billing?checkout=cancel'),
            'locale' => 'fr',
            // Checkout classique (Cashier) : Managed Payments est activé par défaut sur les nouveaux comptes Stripe.
            'managed_payments' => ['enabled' => false],
        ]);

        ActivityLog::record('billing.checkout_started');

        return response()->json(['url' => $checkout->asStripeCheckoutSession()->url]);
    }

    public function portal(Request $request)
    {
        abort_unless(Billing::configured(), 503, 'Paiements non configurés.');
        abort_unless($request->user()->hasStripeId(), 404, 'Aucun abonnement à gérer.');

        return response()->json(['url' => $request->user()->billingPortalUrl(Billing::frontendUrl('/billing'))]);
    }
}
