<?php

return [
    // Identifiant du prix Stripe du plan Pro (price_...). Le prix n'est jamais envoyé par le navigateur.
    'price_id' => env('STRIPE_PRICE_PRO'),
    // Tarif attendu, comparé au prix réel chez Stripe avant chaque paiement (montant en centimes).
    'display' => ['amount' => 900, 'currency' => 'eur', 'interval' => 'month'],
    // Adresse du frontend, pour les pages de retour après paiement.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
