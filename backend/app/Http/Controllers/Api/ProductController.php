<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
class ProductController extends Controller {
 public function index(Request $r){$q=Product::with('category')->orderBy('name');if($s=$r->query('search'))$q->where(fn($x)=>$x->where('name','ilike',"%$s%")->orWhere('sku','ilike',"%$s%")->orWhere('barcode','ilike',"%$s%"));if($r->boolean('low_stock'))$q->whereColumn('stock_quantity','<=','low_stock_level');return $q->paginate(min((int)$r->query('per_page',50),100));}
 public function store(Request $r){$d=$r->validate(['category_id'=>'nullable|exists:categories,id','sku'=>'required|string|max:80|unique:products','barcode'=>'nullable|string|max:100|unique:products','name'=>'required|string|max:200','description'=>'nullable|string','unit'=>'required|string|max:30','cost_price'=>'required|numeric|min:0','selling_price'=>'required|numeric|min:0','stock_quantity'=>'sometimes|numeric|min:0','low_stock_level'=>'sometimes|numeric|min:0','is_active'=>'sometimes|boolean']);return response()->json(Product::create($d)->load('category'),201);}
 public function show(Product $product){return $product->load('category');}
 public function update(Request $r,Product $product){$d=$r->validate(['category_id'=>'nullable|exists:categories,id','sku'=>['sometimes','required','string','max:80',Rule::unique('products')->ignore($product->id)],'barcode'=>['nullable','string','max:100',Rule::unique('products')->ignore($product->id)],'name'=>'sometimes|required|string|max:200','description'=>'nullable|string','unit'=>'sometimes|required|string|max:30','cost_price'=>'sometimes|required|numeric|min:0','selling_price'=>'sometimes|required|numeric|min:0','stock_quantity'=>'sometimes|numeric|min:0','low_stock_level'=>'sometimes|numeric|min:0','is_active'=>'sometimes|boolean']);$product->update($d);return $product->load('category');}
 public function destroy(Product $product){$product->delete();return response()->noContent();}
}