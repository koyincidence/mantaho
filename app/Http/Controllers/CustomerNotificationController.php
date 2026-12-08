<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class CustomerNotificationController extends Controller
{
    public function read(Request $request, string $id): RedirectResponse
    {
        $request->user()->unreadNotifications()->where('id', $id)->first()?->markAsRead();

        return back();
    }

    public function readAll(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return back();
    }
}