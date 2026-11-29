<?php

namespace App\Support;

use Illuminate\Support\Facades\Log;
use Laravel\Cashier\Cashier;
use Throwable;

/**
 * Règles de paiement côté serveur.
 * - Le navigateur n'envoie jamais de prix : l'identifiant du prix Stripe vient de la configuration serveur.
 * - Avant chaque paiement, le prix réel est relu chez Stripe et comparé au tarif attendu.
 * - Sans secret de webhook en production, les paiements sont désactivés.
 */
class Billing
{
    public static function configured(): bool
    {
        if (blank(config('cashier.secret')) || blank(config('billing.price_id'))) {
            return false;
        }

        // En production, un statut d'abonnement n'est fiable que si les webhooks sont signés.
        return ! app()->environment('production') || filled(config('cashier.webhook.secret'));
    }

    public static function frontendUrl(string $path): string
    {
        return rtrim((string) config('billing.frontend_url'), '/').$path;
    }

    /** Relit le prix chez Stripe et bloque le paiement s'il ne correspond pas au tarif attendu. */
    public static function assertPriceMatches(): void
    {
        $expected = config('billing.display');

        try {
            $price = Cashier::stripe()->prices->retrieve(config('billing.price_id'));
        } catch (Throwable $e) {
            Log::error('Stripe : prix introuvable', ['error' => get_class($e)]);
            abort(503, 'Paiement momentanément indisponible.');
        }

        $matches = $price->active
            && (int) $price->unit_amount === (int) $expected['amount']
            && strtolower($price->currency) === strtolower($expected['currency'])
            && ($price->recurring?->interval ?? null) === $expected['interval'];

        if (! $matches) {
            Log::critical('Stripe : le prix configuré ne correspond pas au tarif attendu', ['price_id' => $price->id]);
            ActivityLog::record('billing.price_mismatch', null, ['price_id' => $price->id]);
            abort(503, 'Paiement bloqué : tarif incohérent. Contactez le support.');
        }
    }
}
