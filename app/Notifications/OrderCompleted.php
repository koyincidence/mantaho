<?php

namespace App\Notifications;

use App\Models\Order;
use Illuminate\Notifications\Notification;

class OrderCompleted extends Notification
{
    public function __construct(public Order $order)
    {
    }

    public function via(object $notifiable): array
    {
        // In-app (database). Pwedeng idagdag ang 'mail' kung naka-setup na ang email mo.
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $code = sprintf('MT-%04d', $this->order->id);
        $delivery = $this->order->fulfillment_type === 'delivery';

        return [
            'order_id' => $this->order->id,
            'code' => $code,
            'message' => $delivery
                ? "Order #{$code} is complete. Salamat po!"
                : "Order #{$code} is ready for pickup. Salamat po!",
        ];
    }
}