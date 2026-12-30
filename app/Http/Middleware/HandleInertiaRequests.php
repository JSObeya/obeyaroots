<?php

namespace App\Http\Middleware;

use App\Models\Announcement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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

        $activeAnnouncements = [];
        $unreadAnnouncementsCount = 0;

        if (Schema::hasTable('announcements')) {
            $announcements = Announcement::query()
                ->activeNow()
                ->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'celebration' THEN 1 ELSE 2 END")
                ->latest()
                ->limit(5)
                ->get();

            $readIds = $user && Schema::hasTable('announcement_reads')
                ? DB::table('announcement_reads')
                    ->where('user_id', $user->id)
                    ->whereIn('announcement_id', $announcements->pluck('id'))
                    ->pluck('announcement_id')
                    ->all()
                : [];

            $activeAnnouncements = $announcements->map(fn (Announcement $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'message' => $a->message,
                'priority' => $a->priority,
                'is_read' => in_array($a->id, $readIds, true),
                'created_at' => $a->created_at?->toIso8601String(),
            ])->values()->all();

            if ($user) {
                $unreadAnnouncementsCount = collect($activeAnnouncements)->where('is_read', false)->count();
            }
        }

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
            'announcements' => [
                'active' => $activeAnnouncements,
                'unread_count' => $unreadAnnouncementsCount,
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
