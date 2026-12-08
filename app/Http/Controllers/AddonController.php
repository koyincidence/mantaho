<?php

namespace App\Http\Controllers;

use App\Models\Addon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AddonController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Addons/Index', [
            'addons' => Addon::orderBy('name')->get(['id', 'name', 'price', 'is_active']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999'],
        ]);

        Addon::create($data + ['is_active' => true]);

        return back()->with('success', 'Add-on added.');
    }

    public function update(Request $request, Addon $addon): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999'],
            'is_active' => ['required', 'boolean'],
        ]);

        $addon->update($data);

        return back()->with('success', 'Add-on updated.');
    }

    public function destroy(Addon $addon): RedirectResponse
    {
        // Safe ito: naka-snapshot ang name/price sa order_addons, kaya hindi magbabago ang lumang orders.
        $addon->delete();

        return back()->with('success', 'Add-on deleted.');
    }
}