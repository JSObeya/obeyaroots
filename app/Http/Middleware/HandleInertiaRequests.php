<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'is_superadmin' => $user->isSuperadmin(),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'status' => fn () => $request->session()->get('status'),
                'created_person_id' => fn () => $request->session()->get('created_person_id'),
                'generated_share_url' => fn () => $request->session()->get('generated_share_url'),
                'import_preview' => fn () => $request->session()->get('import_preview'),
            ],
            'mapConfig' => [
                'lightUrl' => env('VITE_MAP_TILE_LIGHT_URL', 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'),
                'darkUrl' => env('VITE_MAP_TILE_DARK_URL', 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'),
                'attribution' => env('VITE_MAP_TILE_ATTRIBUTION', '&copy; OpenStreetMap contributors &copy; CARTO'),
            ],
        ];
    }
}
