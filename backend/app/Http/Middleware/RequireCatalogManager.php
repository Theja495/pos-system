<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireCatalogManager
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! in_array($request->user()?->role, ['owner', 'admin'], true)) {
            return response()->json(['message' => 'You are not allowed to change catalogue records.'], 403);
        }

        return $next($request);
    }
}
