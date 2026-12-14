<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Category extends Model {
 protected $fillable=['name','description','is_active','type','parent_id','color','image_path'];
 protected function casts(): array { return ['is_active'=>'boolean']; }
 public function products(){ return $this->hasMany(Product::class); }
 public function parent(){ return $this->belongsTo(self::class, 'parent_id'); }
 public function children(){ return $this->hasMany(self::class, 'parent_id'); }
}
