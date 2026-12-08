<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function onlineOrdering(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        Setting::setOnlineOrdering((bool) $data['enabled']);

        return back()->with(
            'success',
            $data['enabled'] ? 'Online ordering is now ON.' : 'Online ordering is now OFF.',
        );
    }
}