<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSuperadmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isSuperadmin() || $user->isSuspended()) {
            abort(403, 'Superadmin privileges are required to access this area.');
        }

        return $next($request);
    }
}
