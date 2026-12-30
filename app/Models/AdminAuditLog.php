<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class AdminAuditLog extends Model
{
    public const CATEGORY_ADMIN = 'admin';
    public const CATEGORY_AUTH = 'auth';
    public const CATEGORY_ACCOUNT = 'account';
    public const CATEGORY_TREE = 'tree';
    public const CATEGORY_GENEALOGY = 'genealogy';
    public const CATEGORY_CONTENT = 'content';

    public $timestamps = false;

    protected $fillable = [
        'admin_id',
        'category',
        'actor_email',
        'action',
        'target_type',
        'target_id',
        'summary',
        'ip_address',
        'user_agent',
        'metadata',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id')->withTrashed();
    }

    public static function inferCategory(string $action): string
    {
        return match (true) {
            str_starts_with($action, 'auth.') => self::CATEGORY_AUTH,
            str_starts_with($action, 'account.') => self::CATEGORY_ACCOUNT,
            str_starts_with($action, 'person.'),
            str_starts_with($action, 'relationship.'),
            str_starts_with($action, 'event.'),
            str_starts_with($action, 'story.'),
            str_starts_with($action, 'media.') => self::CATEGORY_GENEALOGY,
            str_starts_with($action, 'tree.') => self::CATEGORY_TREE,
            str_starts_with($action, 'blog.'),
            str_starts_with($action, 'announcement.'),
            str_starts_with($action, 'page.') => self::CATEGORY_CONTENT,
            default => self::CATEGORY_ADMIN,
        };
    }

    public static function record(
        User $admin,
        string $action,
        string $summary,
        ?string $targetType = null,
        ?int $targetId = null,
        ?string $ipAddress = null,
        ?string $category = null,
        ?array $metadata = null
    ): self {
        return self::recordSystem(
            action: $action,
            summary: $summary,
            actor: $admin,
            category: $category ?? self::inferCategory($action),
            targetType: $targetType,
            targetId: $targetId,
            ipAddress: $ipAddress,
            metadata: $metadata,
        );
    }

    public static function recordSystem(
        string $action,
        string $summary,
        ?User $actor = null,
        ?string $category = null,
        ?string $targetType = null,
        ?int $targetId = null,
        ?string $actorEmail = null,
        ?string $ipAddress = null,
        ?array $metadata = null
    ): self {
        $req = request();
        $resolvedIp = $ipAddress ?? ($req ? $req->ip() : null);
        $userAgent = $req ? Str::limit((string) $req->userAgent(), 250, '') : null;

        return self::create([
            'admin_id' => $actor?->id,
            'category' => $category ?? self::inferCategory($action),
            'actor_email' => $actorEmail ?? $actor?->email,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'summary' => Str::limit($summary, 495, '…'),
            'ip_address' => $resolvedIp,
            'user_agent' => $userAgent !== '' ? $userAgent : null,
            'metadata' => ! empty($metadata) ? $metadata : null,
            'created_at' => now(),
        ]);
    }
}
