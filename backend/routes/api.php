<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CustomerController;
Route::get('/health', fn () => response()->json(['status'=>'ok','service'=>'pos-api','timestamp'=>now()->toISOString()]));
Route::post('/auth/login', [AuthController::class,'login'])->middleware('throttle:5,1');
Route::middleware('auth:sanctum')->group(function () {
 Route::get('/auth/me',[AuthController::class,'me']);
 Route::post('/auth/logout',[AuthController::class,'logout']);
 Route::apiResource('categories',CategoryController::class);
 Route::apiResource('products',ProductController::class);
 Route::apiResource('customers',CustomerController::class);
});
