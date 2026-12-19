<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Product extends Model {
 protected $fillable=['category_id','sku','barcode','name','description','unit','cost_price','selling_price','stock_quantity','low_stock_level','is_active','price_change_enabled','quantity_change_enabled','track_stock','is_composite','is_combo','is_variant','is_ingredient','color','image_path','variant_options'];
 protected function casts(): array { return ['cost_price'=>'decimal:2','selling_price'=>'decimal:2','stock_quantity'=>'decimal:3','low_stock_level'=>'decimal:3','is_active'=>'boolean','price_change_enabled'=>'boolean','quantity_change_enabled'=>'boolean','track_stock'=>'boolean','is_composite'=>'boolean','is_combo'=>'boolean','is_variant'=>'boolean','is_ingredient'=>'boolean','variant_options'=>'array']; }
 public function category(){ return $this->belongsTo(Category::class); }
 public function variants(){ return $this->hasMany(ProductVariant::class); }
}
