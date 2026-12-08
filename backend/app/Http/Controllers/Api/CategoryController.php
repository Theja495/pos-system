<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
class CategoryController extends Controller {
 public function index(){return Category::withCount('products')->orderBy('name')->paginate(50);}
 public function store(Request $r){return response()->json(Category::create($r->validate(['name'=>'required|string|max:150|unique:categories','description'=>'nullable|string','is_active'=>'sometimes|boolean'])),201);}
 public function show(Category $category){return $category->loadCount('products');}
 public function update(Request $r,Category $category){$category->update($r->validate(['name'=>'sometimes|required|string|max:150|unique:categories,name,'.$category->id,'description'=>'nullable|string','is_active'=>'sometimes|boolean']));return $category;}
 public function destroy(Category $category){if($category->products()->exists())return response()->json(['message'=>'Category has products and cannot be deleted.'],422);$category->delete();return response()->noContent();}
}