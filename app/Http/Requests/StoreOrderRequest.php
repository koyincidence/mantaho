<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    // Approximate bounding box ng Pangasinan. Dapat kapareho ng lib/serviceArea.ts
    private const MIN_LAT = 15.5;
    private const MAX_LAT = 16.5;
    private const MIN_LNG = 119.7;
    private const MAX_LNG = 120.9;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isDelivery = $this->input('fulfillment_type') === 'delivery';

        return [
            'pickup_name'      => ['required', 'string', 'max:100'],
            'fulfillment_type' => ['required', Rule::in(['pickup', 'delivery'])],
            'payment_method'   => ['required', Rule::in(['cash', 'gcash'])],

            'delivery_address' => [Rule::requiredIf($isDelivery), 'nullable', 'string', 'max:500'],
            'delivery_lat'     => [
                Rule::requiredIf($isDelivery), 'nullable', 'numeric',
                'between:' . self::MIN_LAT . ',' . self::MAX_LAT,
            ],
            'delivery_lng'     => [
                Rule::requiredIf($isDelivery), 'nullable', 'numeric',
                'between:' . self::MIN_LNG . ',' . self::MAX_LNG,
            ],

            // ...ilagay dito ang existing rules mo para sa items
            'items'                    => ['required', 'array', 'min:1'],
            'items.*.product_size_id'  => ['required', 'integer'],
            'items.*.flavor_id'        => ['nullable', 'integer'],
            'items.*.quantity'         => ['required', 'integer', 'min:1', 'max:99'],
        ];
    }

    public function messages(): array
    {
        return [
            'delivery_lat.required' => 'Please pin your location on the map.',
            'delivery_lng.required' => 'Please pin your location on the map.',
            'delivery_lat.between'  => 'Sorry, we only deliver within Pangasinan.',
            'delivery_lng.between'  => 'Sorry, we only deliver within Pangasinan.',
        ];
    }

    /**
     * Para sa pickup orders, huwag mag-save ng delivery data.
     */
    protected function prepareForValidation(): void
    {
        if ($this->input('fulfillment_type') !== 'delivery') {
            $this->merge([
                'delivery_address' => null,
                'delivery_lat'     => null,
                'delivery_lng'     => null,
            ]);
        }
    }
}