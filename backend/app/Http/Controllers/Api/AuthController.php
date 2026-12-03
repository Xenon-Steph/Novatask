<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ActivityLog;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** Données du compte renvoyées au frontend (jamais le mot de passe ni les jetons). */
    private function payload(User $user): array
    {
        return $user->only('id', 'name', 'email') + ['email_verified' => $user->hasVerifiedEmail()];
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);
        $user = User::create(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password']]);

        // Envoie l'e-mail de vérification (lien signé qui expire au bout de 60 minutes).
        event(new Registered($user));
        ActivityLog::record('auth.registered', $user->id);

        Auth::login($user);
        $request->session()->regenerate();

        return response()->json(['user' => $this->payload($user)], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email|max:255', 'password' => 'required|string|max:255']);
        if (! Auth::attempt($data)) {
            return response()->json(['message' => 'Identifiants invalides.'], 422);
        }
        $request->session()->regenerate();

        return response()->json(['user' => $this->payload($request->user())]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $this->payload($request->user())]);
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Déconnecté.']);
    }

    /** Lien reçu par e-mail : signé, limité dans le temps, utilisable sans être connecté. */
    public function verifyEmail(Request $request, string $id, string $hash)
    {
        $user = User::find($id);
        $front = rtrim((string) config('billing.frontend_url'), '/');

        if (! $user || ! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return redirect()->away($front.'/?verified=invalid');
        }
        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
            ActivityLog::record('auth.email_verified', $user->id);
        }

        return redirect()->away($front.'/?verified=1');
    }

    public function resendVerification(Request $request)
    {
        $user = $request->user();
        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Votre adresse e-mail est déjà vérifiée.']);
        }
        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'Nouveau lien de vérification envoyé.']);
    }

    /** Toujours la même réponse, que l'adresse existe ou non : on ne révèle pas qui est inscrit. */
    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email|max:255']);
        $status = PasswordBroker::sendResetLink($request->only('email'));
        ActivityLog::record('auth.password_reset_requested', null, ['sent' => $status === PasswordBroker::RESET_LINK_SENT]);

        return response()->json(['message' => 'Si un compte existe pour cette adresse, un e-mail de réinitialisation vient d’être envoyé.']);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()],
        ]);

        $status = PasswordBroker::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            event(new PasswordReset($user));
            ActivityLog::record('auth.password_reset', $user->id);
        });

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => ['Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau.']]);
        }

        return response()->json(['message' => 'Mot de passe modifié. Vous pouvez vous connecter.']);
    }
}
