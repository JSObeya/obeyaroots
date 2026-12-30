<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class FamilyTree extends Model
{
    use HasFactory;

    public const VISIBILITY_PRIVATE = 'private';
    public const VISIBILITY_LINK_ONLY = 'link_only';

    public const ROLE_OWNER = 'owner';
    public const ROLE_EDITOR = 'editor';
    public const ROLE_VIEWER = 'viewer';

    protected $fillable = [
        'owner_id',
        'name',
        'description',
        'slug',
        'root_person_id',
        'visibility',
        'share_token_hash',
        'allow_ancestor_matching',
        'allow_registered_view',
    ];

    protected function casts(): array
    {
        return [
            'allow_ancestor_matching' => 'boolean',
            'allow_registered_view' => 'boolean',
        ];
    }

    protected $hidden = [
        'share_token_hash',
    ];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'family_tree_user')
            ->withPivot(['role', 'invited_by'])
            ->withTimestamps();
    }

    public function rootPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'root_person_id');
    }

    public function people(): HasMany
    {
        return $this->hasMany(Person::class);
    }

    public function relationships(): HasMany
    {
        return $this->hasMany(Relationship::class);
    }

    public function lifeEvents(): HasMany
    {
        return $this->hasMany(LifeEvent::class);
    }

    public function stories(): HasMany
    {
        return $this->hasMany(Story::class);
    }

    public function mediaItems(): HasMany
    {
        return $this->hasMany(MediaItem::class);
    }

    /**
     * Authoritative role resolution: owner_id always takes precedence.
     */
    public function roleForUser(?User $user): ?string
    {
        if (! $user) {
            return null;
        }

        if ((int) $this->owner_id === (int) $user->id) {
            return self::ROLE_OWNER;
        }

        if ($user->isSuperadmin() && ! $user->isSuspended()) {
            return self::ROLE_EDITOR;
        }

        $member = $this->members()
            ->where('users.id', $user->id)
            ->first();

        if (! $member) {
            if ($this->allow_registered_view && ! $user->isSuspended()) {
                return self::ROLE_VIEWER;
            }

            return null;
        }

        $role = $member->pivot->role;

        // Prevent role drift: non-owners can never assume owner role via pivot
        if ($role === self::ROLE_OWNER) {
            return self::ROLE_VIEWER;
        }

        return in_array($role, [self::ROLE_EDITOR, self::ROLE_VIEWER], true) ? $role : null;
    }

    public static function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'family-tree';
        $slug = $base;
        $counter = 2;

        while (static::query()
            ->where('slug', $slug)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    public static function hashShareToken(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }

    public static function findByShareToken(string $plainToken): ?self
    {
        if (strlen($plainToken) < 20) {
            return null;
        }

        $hash = self::hashShareToken($plainToken);

        return static::query()
            ->where('visibility', self::VISIBILITY_LINK_ONLY)
            ->where('share_token_hash', $hash)
            ->first();
    }
}
