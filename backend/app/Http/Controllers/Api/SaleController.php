<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\Sale;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $query = Sale::with(['customer:id,name', 'cashier:id,name'])
            ->withCount('items')
            ->latest();

        if ($search = $request->query('search')) {
            $query->where(fn (Builder $builder) => $builder
                ->where('receipt_number', 'ilike', "%{$search}%")
                ->orWhereHas('customer', fn (Builder $customer) => $customer->where('name', 'ilike', "%{$search}%")));
        }

        return $query->paginate(min(max((int) $request->query('per_page', 50), 1), 100));
    }

    public function show(Sale $sale)
    {
        return $sale->load(['customer', 'cashier:id,name', 'items']);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'payment_method' => ['required', 'in:cash,card,transfer'],
            'amount_tendered' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:999999999.999'],
        ]);

        $sale = DB::transaction(function () use ($data, $request) {
            $lines = [];
            $subtotal = 0.0;

            foreach ($data['items'] as $line) {
                $product = Product::query()->whereKey($line['product_id'])->lockForUpdate()->firstOrFail();
                if (! $product->is_active) {
                    throw ValidationException::withMessages(['items' => ["{$product->name} is inactive and cannot be sold."]]);
                }

                $variant = null;
                if ($product->is_variant) {
                    if (empty($line['variant_id'])) {
                        throw ValidationException::withMessages(['items' => ["Choose a variant for {$product->name}."]]);
                    }
                    $variant = $product->variants()->whereKey($line['variant_id'])->lockForUpdate()->first();
                    if (! $variant || ! $variant->is_active) {
                        throw ValidationException::withMessages(['items' => ["The selected variant for {$product->name} is unavailable."]]);
                    }
                } elseif (! empty($line['variant_id'])) {
                    throw ValidationException::withMessages(['items' => ["{$product->name} does not have variants."]]);
                }

                $quantity = round((float) $line['quantity'], 3);
                $stock = $variant ? (float) $variant->stock_quantity : (float) $product->stock_quantity;
                $price = (float) ($variant?->selling_price ?? $product->selling_price);
                $cost = (float) ($variant?->cost_price ?? $product->cost_price);
                if ($product->track_stock && $stock < $quantity) {
                    $label = $variant ? implode(', ', $variant->option_values ?? []) : $product->name;
                    throw ValidationException::withMessages(['items' => ["Not enough stock for {$product->name} ({$label}). Available: {$stock}."]]);
                }

                $lineTotal = round($quantity * $price, 2);
                $subtotal = round($subtotal + $lineTotal, 2);
                $lines[] = [
                    'product_id' => $product->id,
                    'variant_id' => $variant?->id,
                    'product_name' => $product->name,
                    'sku' => $variant?->sku ?? $product->sku,
                    'option_values' => $variant?->option_values,
                    'quantity' => $quantity,
                    'unit_price' => $price,
                    'unit_cost' => $cost,
                    'line_total' => $lineTotal,
                    'stock_tracked' => $product->track_stock,
                    'quantity_before' => $stock,
                    'quantity_after' => $product->track_stock ? round($stock - $quantity, 3) : $stock,
                ];

                if ($product->track_stock) {
                    if ($variant) {
                        $variant->decrement('stock_quantity', $quantity);
                    } else {
                        $product->decrement('stock_quantity', $quantity);
                    }
                }
            }

            $paymentMethod = $data['payment_method'];
            $tendered = $paymentMethod === 'cash'
                ? round((float) ($data['amount_tendered'] ?? $subtotal), 2)
                : $subtotal;
            if ($tendered < $subtotal) {
                throw ValidationException::withMessages(['amount_tendered' => ['Cash received must cover the sale total.']]);
            }

            $sale = Sale::create([
                'receipt_number' => 'POS-' . now()->format('Ymd') . '-' . Str::upper(Str::random(6)),
                'user_id' => $request->user()->id,
                'customer_id' => $data['customer_id'] ?? null,
                'subtotal' => $subtotal,
                'total' => $subtotal,
                'payment_method' => $paymentMethod,
                'amount_tendered' => $tendered,
                'change_due' => round($tendered - $subtotal, 2),
            ]);

            $sale->items()->createMany(array_map(function (array $line) {
                unset($line['stock_tracked']);
                return $line;
            }, $lines));

            foreach ($lines as $line) {
                if (! $line['stock_tracked']) {
                    continue;
                }
                InventoryMovement::create([
                    'product_id' => $line['product_id'],
                    'variant_id' => $line['variant_id'],
                    'sale_id' => $sale->id,
                    'user_id' => $request->user()->id,
                    'quantity_delta' => -$line['quantity'],
                    'quantity_before' => $line['quantity_before'],
                    'quantity_after' => $line['quantity_after'],
                    'reason' => "Sale {$sale->receipt_number}",
                ]);
            }

            return $sale;
        });

        return response()->json($sale->load(['customer', 'cashier:id,name', 'items']), 201);
    }
}
