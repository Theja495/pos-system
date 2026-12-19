<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CatalogImageController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:category,product'],
            'image' => ['required', 'image', 'max:2048'],
        ]);

        $path = $request->file('image')->storePublicly('catalog/'.$data['type'], 'public');

        return response()->json(['image_path' => $path], 201);
    }
}
