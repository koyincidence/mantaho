<?php

namespace App\Http\Middleware;

use App\Models\Ingredient;
use App\Models\Order;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            // ON/OFF ng online ordering (kinokontrol ng admin sa Online Orders page)
            'onlineOrdering' => fn () => Setting::onlineOrderingEnabled(),
            // Notif badges sa sidebar (admin at staff lang). Lazy closure, kaya
            // tumatakbo lang ang queries kapag kailangan ng page ang `badges`.
            'badges' => fn () => ($request->user() && $request->user()->role !== 'customer')
                ? [
                    // Mga online order na hindi pa naaasikaso
                    'orders' => Order::where('status', 'pending')->count(),
                    // Mga ingredient na low stock (kapareho ng nasa Dashboard)
                    'inventory' => Ingredient::whereColumn('current_stock', '<=', 'low_stock_threshold')->count(),
                ]
                : ['orders' => 0, 'inventory' => 0],
        ];
    }
}