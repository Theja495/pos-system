<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\CatalogImageController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ShopController;

Route::get('/health', fn () => response()->json(['status'=>'ok','service'=>'pos-api','timestamp'=>now()->toISOString()]));
Route::post('/auth/login', [AuthController::class,'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me',[AuthController::class,'me']);
    Route::post('/auth/logout',[AuthController::class,'logout']);

    Route::get('categories',[CategoryController::class,'index']);
    Route::get('categories/{category}',[CategoryController::class,'show']);
    Route::get('products',[ProductController::class,'index']);
    Route::get('products/{product}',[ProductController::class,'show']);
    Route::get('customers',[CustomerController::class,'index']);
    Route::get('customers/{customer}',[CustomerController::class,'show']);

    // Cashiers may register customers during checkout; only catalogue managers may edit/delete them.
    Route::post('customers',[CustomerController::class,'store'])->middleware('throttle:20,1');

    Route::get('sales',[SaleController::class,'index']);
    Route::get('sales/{sale}',[SaleController::class,'show']);
    Route::post('sales',[SaleController::class,'store'])->middleware('throttle:30,1');
    Route::get('inventory/movements',[InventoryController::class,'index']);
    Route::post('inventory/adjustments',[InventoryController::class,'adjust'])->middleware('throttle:30,1');

    Route::middleware('catalog.manager')->group(function () {
        Route::apiResource('shops', ShopController::class);
        Route::get('users',[UserController::class,'index']);
        Route::post('users',[UserController::class,'store']);
        Route::put('users/{user}',[UserController::class,'update']);
        Route::delete('users/{user}',[UserController::class,'destroy']);
        Route::post('media/image',[CatalogImageController::class,'store']);
        Route::apiResource('categories',CategoryController::class)->except(['index','show']);
        Route::apiResource('products',ProductController::class)->except(['index','show']);
        Route::put('customers/{customer}',[CustomerController::class,'update']);
        Route::delete('customers/{customer}',[CustomerController::class,'destroy']);
    });
});
