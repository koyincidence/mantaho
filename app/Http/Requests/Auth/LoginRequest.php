<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            // Which tab was used on the login page: customer or shop (owner / staff)
            'login_as' => ['nullable', 'in:customer,shop'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials, then make sure the
     * account type matches the tab that was used.
     *
     * @throws ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        if (! Auth::attempt($this->only('email', 'password'), $this->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'email' => trans('auth.failed'),
            ]);
        }

        $role = Auth::user()->role;
        $isShopAccount = in_array($role, ['admin', 'staff'], true);

        // The password was correct, but the account belongs to the other side.
        // Log it out again so no session is left behind.
        $mismatch = match ($this->input('login_as')) {
            'shop' => $isShopAccount ? null : 'This is a customer account. Please use the Customer tab to log in.',
            'customer' => $isShopAccount ? 'This is a shop account. Please use the Shop tab to log in.' : null,
            default => null,
        };

        if ($mismatch !== null) {
            Auth::logout();

            throw ValidationException::withMessages([
                'email' => $mismatch,
            ]);
        }

        RateLimiter::clear($this->throttleKey());
    }

    /**
     * @throws ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    public function throttleKey(): string
    {
        return Str::transliterate(Str::lower($this->string('email')).'|'.$this->ip());
    }
}