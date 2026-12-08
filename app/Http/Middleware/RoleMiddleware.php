<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        if (! in_array($user->role, $roles, true)) {
            // Customers go back to the menu instead of seeing a 403
            if ($user->isCustomer()) {
                return redirect()->route('orders.create');
            }

            abort(403);
        }

        return $next($request);
    }
}