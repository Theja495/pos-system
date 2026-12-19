<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryMovement;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryController extends Controller
{
    public function index()
    {
        return InventoryMovement::with(['product:id,name,sku', 'variant:id,sku,option_values', 'cashier:id,name', 'sale:id,receipt_number'])
            ->latest('created_at')
            ->paginate(50);
    }

    public function adjust(Request $request)
    {
        abort_unless(in_array($request->user()->role, ['owner', 'admin', 'manager'], true), 403, 'Only an owner, admin or manager can adjust stock.');

        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'quantity_delta' => ['required', 'numeric', 'not_in:0', 'between:-999999999.999,999999999.999'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $movement = DB::transaction(function () use ($data, $request) {
            $product = Product::query()->whereKey($data['product_id'])->lockForUpdate()->firstOrFail();
            if (! $product->track_stock) {
                throw ValidationException::withMessages(['product_id' => ['Enable stock control for this product before adjusting inventory.']]);
            }

            $variant = null;
            if ($product->is_variant) {
                if (empty($data['variant_id'])) {
                    throw ValidationException::withMessages(['variant_id' => ['Choose a product variant.']]);
                }
                $variant = $product->variants()->whereKey($data['variant_id'])->lockForUpdate()->first();
                if (! $variant) {
                    throw ValidationException::withMessages(['variant_id' => ['The selected variant does not belong to this product.']]);
                }
            } elseif (! empty($data['variant_id'])) {
                throw ValidationException::withMessages(['variant_id' => ['This product does not have variants.']]);
            }

            $before = (float) ($variant?->stock_quantity ?? $product->stock_quantity);
            $delta = round((float) $data['quantity_delta'], 3);
            $after = round($before + $delta, 3);
            if ($after < 0) {
                throw ValidationException::withMessages(['quantity_delta' => ["This adjustment would make stock negative. Current quantity: {$before}."]]);
            }

            if ($variant) {
                $variant->update(['stock_quantity' => $after]);
            } else {
                $product->update(['stock_quantity' => $after]);
            }

            return InventoryMovement::create([
                'product_id' => $product->id,
                'variant_id' => $variant?->id,
                'user_id' => $request->user()->id,
                'quantity_delta' => $delta,
                'quantity_before' => $before,
                'quantity_after' => $after,
                'reason' => trim($data['reason']),
            ]);
        });

        return response()->json($movement->load(['product:id,name,sku', 'variant:id,sku,option_values', 'cashier:id,name']), 201);
    }
}
