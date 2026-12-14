<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $query = Product::with(['category', 'variants'])->orderBy('name');
        if ($search = $request->query('search')) {
            $query->where(fn (Builder $builder) => $builder
                ->where('name', 'ilike', "%{$search}%")
                ->orWhere('sku', 'ilike', "%{$search}%")
                ->orWhere('barcode', 'ilike', "%{$search}%"));
        }
        if ($request->boolean('low_stock')) {
            $query->whereColumn('stock_quantity', '<=', 'low_stock_level');
        }

        return $query->paginate(min((int) $request->query('per_page', 50), 100));
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $variants = $data['variants'] ?? [];
        unset($data['variants']);
        $this->requireVariantRows($data, $variants);

        $product = DB::transaction(function () use ($data, $variants) {
            $product = Product::create($data);
            if ($product->is_variant) {
                $product->variants()->createMany($variants);
            }

            return $product;
        });

        return response()->json($product->load(['category', 'variants']), 201);
    }

    public function show(Product $product)
    {
        return $product->load(['category', 'variants']);
    }

    public function update(Request $request, Product $product)
    {
        $data = $this->validated($request, $product);
        $variants = $data['variants'] ?? null;
        unset($data['variants']);
        if (array_key_exists('is_variant', $data) && ! $data['is_variant']) {
            $variants = [];
            $data['variant_options'] = [];
        }
        $this->requireVariantRows($data, $variants ?? $product->variants->toArray(), $product->variant_options ?? []);

        DB::transaction(function () use ($product, $data, $variants) {
            $product->update($data);
            if ($variants === null) {
                return;
            }

            $keptIds = [];
            foreach ($variants as $attributes) {
                $id = $attributes['id'] ?? null;
                unset($attributes['id']);
                if ($id) {
                    $variant = $product->variants()->findOrFail($id);
                    $variant->update($attributes);
                } else {
                    $variant = $product->variants()->create($attributes);
                }
                $keptIds[] = $variant->id;
            }

            $product->variants()->whereNotIn('id', $keptIds)->delete();
        });

        return $product->fresh()->load(['category', 'variants']);
    }

    public function destroy(Product $product)
    {
        $product->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Product $product = null): array
    {
        $skuRule = Rule::unique('products', 'sku');
        $barcodeRule = Rule::unique('products', 'barcode');
        if ($product) {
            $skuRule->ignore($product->id);
            $barcodeRule->ignore($product->id);
        }
        $rules = [
            'category_id' => ['nullable', 'exists:categories,id'],
            'sku' => [$product ? 'sometimes' : 'required', 'required', 'string', 'max:80', $skuRule],
            'barcode' => ['nullable', 'string', 'max:100', $barcodeRule],
            'name' => [$product ? 'sometimes' : 'required', 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'unit' => [$product ? 'sometimes' : 'required', 'required', 'string', 'max:30'],
            'cost_price' => [$product ? 'sometimes' : 'required', 'required', 'numeric', 'min:0'],
            'selling_price' => [$product ? 'sometimes' : 'required', 'required', 'numeric', 'min:0'],
            'stock_quantity' => ['sometimes', 'numeric', 'min:0'],
            'low_stock_level' => ['sometimes', 'numeric', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
            'price_change_enabled' => ['sometimes', 'boolean'],
            'quantity_change_enabled' => ['sometimes', 'boolean'],
            'track_stock' => ['sometimes', 'boolean'],
            'is_composite' => ['sometimes', 'boolean'],
            'is_combo' => ['sometimes', 'boolean'],
            'is_variant' => ['sometimes', 'boolean'],
            'is_ingredient' => ['sometimes', 'boolean'],
            'color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'image_path' => ['nullable', 'string', 'max:255'],
            'variant_options' => ['sometimes', 'array'],
            'variant_options.*.name' => ['required', 'string', 'max:60'],
            'variant_options.*.values' => ['required', 'array', 'min:1'],
            'variant_options.*.values.*' => ['required', 'string', 'max:80'],
            'variants' => ['sometimes', 'array'],
            'variants.*.id' => ['sometimes', 'nullable', 'integer', Rule::exists('product_variants', 'id')->where('product_id', $product?->id ?? 0)],
            'variants.*.sku' => ['required', 'string', 'max:80', 'distinct'],
            'variants.*.option_values' => ['required', 'array', 'min:1'],
            'variants.*.selling_price' => ['required', 'numeric', 'min:0'],
            'variants.*.cost_price' => ['required', 'numeric', 'min:0'],
            'variants.*.stock_quantity' => ['sometimes', 'numeric', 'min:0'],
            'variants.*.is_active' => ['sometimes', 'boolean'],
        ];

        foreach ($request->input('variants', []) as $index => $row) {
            $variantSkuRule = Rule::unique('product_variants', 'sku');
            if (! empty($row['id'])) {
                $variantSkuRule->ignore($row['id']);
            }
            $rules["variants.{$index}.sku"][] = $variantSkuRule;
        }

        return Validator::make($request->all(), $rules)->validate();
    }

    private function requireVariantRows(array $data, array $variants, array $savedOptions = []): void
    {
        if (! ($data['is_variant'] ?? false)) {
            return;
        }

        $options = $data['variant_options'] ?? $savedOptions;
        if (empty($options) || empty($variants)) {
            throw ValidationException::withMessages([
                'variants' => ['Add at least one variant option and value before saving this product.'],
            ]);
        }

        $allowed = [];
        foreach ($options as $option) {
            $allowed[$option['name']] = $option['values'];
        }
        foreach ($variants as $variant) {
            $values = $variant['option_values'] ?? [];
            if (array_keys($values) !== array_keys($allowed)) {
                throw ValidationException::withMessages(['variants' => ['Each variant must include a value for every option.']]);
            }
            foreach ($values as $name => $value) {
                if (! in_array($value, $allowed[$name], true)) {
                    throw ValidationException::withMessages(['variants' => ['Variant values must match the configured product options.']]);
                }
            }
        }
    }
}
