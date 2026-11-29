<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BillingSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function proUser(): User
    {
        $user = User::factory()->create();
        $user->subscriptions()->create(['type' => 'default', 'stripe_id' => 'sub_test_'.$user->id, 'stripe_status' => 'active', 'stripe_price' => 'price_test', 'quantity' => 1]);

        return $user;
    }

    public function test_anonymous_cannot_see_billing(): void
    {
        $this->getJson('/api/billing')->assertUnauthorized();
        $this->postJson('/api/billing/checkout')->assertUnauthorized();
    }

    public function test_new_user_is_on_free_plan(): void
    {
        $this->actingAs(User::factory()->create())->getJson('/api/billing')->assertOk()->assertJsonPath('plan', 'free');
    }

    public function test_pro_features_are_blocked_for_free_users(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->postJson('/api/ai/plan', ['goal' => 'Préparer un examen de maths'])->assertStatus(402);
        $this->actingAs($user)->postJson('/api/workspaces', ['name' => 'Équipe'])->assertStatus(402);
    }

    public function test_pro_user_can_create_workspace(): void
    {
        $this->actingAs($this->proUser())->postJson('/api/workspaces', ['name' => 'Équipe'])->assertCreated();
        $this->actingAs($this->proUser())->getJson('/api/billing')->assertJsonPath('plan', 'pro');
    }

    public function test_client_cannot_choose_the_price(): void
    {
        // Sans configuration Stripe, aucun paiement n'est possible, quel que soit le prix envoyé.
        config()->set('cashier.secret', null);
        $this->actingAs(User::factory()->create())->postJson('/api/billing/checkout', ['price' => 'price_gratuit', 'amount' => 1])->assertStatus(503);
    }

    public function test_unsigned_stripe_webhook_is_rejected(): void
    {
        // Valeur factice, pas un vrai secret.
        config()->set('cashier.webhook.secret', 'fake-signing-value'); // gitleaks:allow
        $this->postJson('/stripe/webhook', ['type' => 'customer.subscription.created', 'data' => ['object' => []]])->assertForbidden();
        $this->postJson('/stripe/webhook', ['type' => 'customer.subscription.created'], ['Stripe-Signature' => 't=1,v1=fausse'])->assertForbidden();
    }
}
