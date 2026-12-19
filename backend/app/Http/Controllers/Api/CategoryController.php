<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
class CategoryController extends Controller {
 public function index(){return Category::with(['parent'])->withCount('products')->orderBy('name')->paginate(50);}
 public function store(Request $r){return response()->json(Category::create($r->validate(['name'=>'required|string|max:150|unique:categories','description'=>'nullable|string','is_active'=>'sometimes|boolean','type'=>'required|in:main,sub','parent_id'=>['required_if:type,sub','nullable',Rule::exists('categories','id')->where('type','main')],'color'=>'nullable|regex:/^#[0-9A-Fa-f]{6}$/','image_path'=>'nullable|string|max:255'])),201);}
 public function show(Category $category){return $category->load(['parent'])->loadCount('products');}
 public function update(Request $r,Category $category){$category->update($r->validate(['name'=>'sometimes|required|string|max:150|unique:categories,name,'.$category->id,'description'=>'nullable|string','is_active'=>'sometimes|boolean','type'=>'sometimes|required|in:main,sub','parent_id'=>['required_if:type,sub','nullable',Rule::exists('categories','id')->where('type','main'),'not_in:'.$category->id],'color'=>'nullable|regex:/^#[0-9A-Fa-f]{6}$/','image_path'=>'nullable|string|max:255']));return $category->load('parent');}
 public function destroy(Category $category){if($category->products()->exists())return response()->json(['message'=>'Category has products and cannot be deleted.'],422);$category->delete();return response()->noContent();}
}
