<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Shop extends Model
{
    protected $fillable = ['name', 'code', 'phone', 'email', 'address', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }
}
