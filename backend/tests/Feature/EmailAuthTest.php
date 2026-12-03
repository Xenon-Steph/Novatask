<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class EmailAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_sends_a_verification_email(): void
    {
        Notification::fake();
        $this->postJson('/register', ['name' => 'Awa', 'email' => 'awa@example.test', 'password' => 'MotDePasse123', 'password_confirmation' => 'MotDePasse123']) // gitleaks:allow
            ->assertCreated()->assertJsonPath('user.email_verified', false);
        Notification::assertSentTo(User::where('email', 'awa@example.test')->first(), VerifyEmail::class);
    }

    public function test_unverified_user_cannot_use_the_app_but_can_see_account(): void
    {
        $user = User::factory()->unverified()->create();
        $this->actingAs($user)->getJson('/api/me')->assertOk()->assertJsonPath('user.email_verified', false);
        $this->actingAs($user)->getJson('/api/tasks')->assertStatus(403);
    }

    public function test_signed_link_verifies_the_email(): void
    {
        $user = User::factory()->unverified()->create();
        $url = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($url)->assertRedirect();
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_tampered_or_expired_link_is_rejected(): void
    {
        $user = User::factory()->unverified()->create();
        $this->get('/api/email/verify/'.$user->id.'/'.sha1($user->email))->assertForbidden();
        $expired = URL::temporarySignedRoute('verification.verify', now()->subMinute(), ['id' => $user->id, 'hash' => sha1($user->email)]);
        $this->get($expired)->assertForbidden();
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_forgot_password_never_reveals_if_the_email_exists(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $known = $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk()->json('message');
        $unknown = $this->postJson('/api/forgot-password', ['email' => 'inconnu@example.test'])->assertOk()->json('message');
        $this->assertSame($known, $unknown);
        Notification::assertSentTo($user, ResetPassword::class);
    }

    public function test_password_can_be_reset_with_the_emailed_token_only_once(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $this->postJson('/api/forgot-password', ['email' => $user->email]);
        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$token) { $token = $n->token; return true; });

        $body = ['token' => $token, 'email' => $user->email, 'password' => 'NouveauMotDePasse1', 'password_confirmation' => 'NouveauMotDePasse1']; // gitleaks:allow
        $this->postJson('/api/reset-password', $body)->assertOk();
        $this->assertTrue(Hash::check('NouveauMotDePasse1', $user->fresh()->password)); // gitleaks:allow
        $this->postJson('/api/reset-password', $body)->assertUnprocessable();
    }

    public function test_reset_with_a_fake_token_fails(): void
    {
        $user = User::factory()->create();
        $this->postJson('/api/reset-password', ['token' => 'faux', 'email' => $user->email, 'password' => 'NouveauMotDePasse1', 'password_confirmation' => 'NouveauMotDePasse1'])->assertUnprocessable(); // gitleaks:allow
    }
}
