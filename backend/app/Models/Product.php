<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Product extends Model {
 protected $fillable=['category_id','sku','barcode','name','description','unit','cost_price','selling_price','stock_quantity','low_stock_level','is_active'];
 protected function casts(): array { return ['cost_price'=>'decimal:2','selling_price'=>'decimal:2','stock_quantity'=>'decimal:3','low_stock_level'=>'decimal:3','is_active'=>'boolean']; }
 public function category(){ return $this->belongsTo(Category::class); }
}