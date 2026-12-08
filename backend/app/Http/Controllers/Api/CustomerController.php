<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;
class CustomerController extends Controller {
 public function index(Request $r){$q=Customer::orderBy('name');if($s=$r->query('search'))$q->where(fn($x)=>$x->where('name','ilike',"%$s%")->orWhere('phone','ilike',"%$s%")->orWhere('email','ilike',"%$s%"));return $q->paginate(50);}
 public function store(Request $r){return response()->json(Customer::create($r->validate(['name'=>'required|string|max:180','phone'=>'nullable|string|max:40','email'=>'nullable|email|max:180','address'=>'nullable|string','notes'=>'nullable|string'])),201);}
 public function show(Customer $customer){return $customer;}
 public function update(Request $r,Customer $customer){$customer->update($r->validate(['name'=>'sometimes|required|string|max:180','phone'=>'nullable|string|max:40','email'=>'nullable|email|max:180','address'=>'nullable|string','notes'=>'nullable|string']));return $customer;}
 public function destroy(Customer $customer){$customer->delete();return response()->noContent();}
}