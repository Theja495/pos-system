<?php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Shop;
use Illuminate\\Http\\Request;
use Illuminate\\Validation\\Rule;

class ShopController extends Controller
{
    public function index()
    {
        return Shop::query()->orderBy('name')->paginate(100);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'code' => ['required', 'string', 'max:30', 'alpha_dash', 'unique:shops,code'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['name'] = trim($data['name']);
        $data['code'] = strtoupper(trim($data['code']));
        $data['is_active'] = $data['is_active'] ?? true;

        return response()->json(Shop::create($data), 201);
    }

    public function update(Request $request, Shop $shop)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'code' => ['sometimes', 'required', 'string', 'max:30', 'alpha_dash', Rule::unique('shops', 'code')->ignore($shop->id)],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if (array_key_exists('name', $data)) $data['name'] = trim($data['name']);
        if (array_key_exists('code', $data)) $data['code'] = strtoupper(trim($data['code']));
        $shop->update($data);

        return $shop->fresh();
    }

    public function destroy(Shop $shop)
    {
        $shop->update(['is_active' => false]);

        return response()->json(['message' => 'Shop deactivated.', 'shop' => $shop->fresh()]);
    }
}
