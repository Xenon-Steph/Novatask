<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Journal des activités sensibles (connexions, actions admin, paiements).
 * Ne jamais y mettre de mot de passe, de jeton ou de donnée bancaire.
 */
class ActivityLog
{
    public static function record(string $action, ?int $userId = null, array $context = []): void
    {
        $request = request();
        $userId ??= $request?->user()?->getAuthIdentifier();

        try {
            DB::table('activity_logs')->insert([
                'user_id' => $userId,
                'action' => mb_substr($action, 0, 80),
                'ip' => $request?->ip(),
                'user_agent' => mb_substr((string) $request?->userAgent(), 0, 255),
                'context' => $context ? json_encode($context, JSON_UNESCAPED_UNICODE) : null,
                'created_at' => now(),
            ]);
        } catch (Throwable $e) {
            Log::warning('Échec du journal d\'activité', ['action' => $action, 'error' => get_class($e)]);
        }

        Log::info('activity', ['action' => $action, 'user_id' => $userId, 'ip' => $request?->ip()]);
    }
}
