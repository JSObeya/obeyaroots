<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'phone', 'password', 'is_superadmin', 'suspended_at', 'approved_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_superadmin' => 'boolean',
            'suspended_at' => 'datetime',
            'approved_at' => 'datetime',
        ];
    }

    public function isSuperadmin(): bool
    {
        return (bool) $this->is_superadmin;
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    public function isApproved(): bool
    {
        return $this->isSuperadmin() || $this->approved_at !== null;
    }

    public function ownedTrees(): HasMany
    {
        return $this->hasMany(FamilyTree::class, 'owner_id');
    }

    public function trees(): BelongsToMany
    {
        return $this->belongsToMany(FamilyTree::class, 'family_tree_user')
            ->withPivot(['role', 'invited_by'])
            ->withTimestamps();
    }

    public function sharedTrees(): BelongsToMany
    {
        return $this->trees()->where('family_trees.owner_id', '!=', $this->id);
    }
}
