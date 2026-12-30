<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Person extends Model
{
    use HasFactory;

    public const BRANCHES = ['root', 'paternal', 'maternal', 'other'];

    protected $fillable = [
        'family_tree_id',
        'created_by',
        'first_name',
        'middle_name',
        'last_name',
        'maiden_name',
        'preferred_name',
        'gender',
        'birth_date',
        'birth_date_approx',
        'birth_place',
        'birth_lat',
        'birth_lng',
        'death_date',
        'death_date_approx',
        'death_place',
        'death_lat',
        'death_lng',
        'is_living',
        'occupation',
        'biography',
        'portrait_path',
        'portrait_thumb_path',
        'generation',
        'branch',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date:Y-m-d',
            'death_date' => 'date:Y-m-d',
            'birth_lat' => 'float',
            'birth_lng' => 'float',
            'death_lat' => 'float',
            'death_lng' => 'float',
            'is_living' => 'boolean',
            'generation' => 'integer',
        ];
    }

    public function familyTree(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function lifeEvents(): HasMany
    {
        return $this->hasMany(LifeEvent::class)->orderByRaw('COALESCE(event_date, CONCAT(event_year, "-01-01")) ASC');
    }

    public function stories(): HasMany
    {
        return $this->hasMany(Story::class)->latest();
    }

    public function mediaItems(): BelongsToMany
    {
        return $this->belongsToMany(MediaItem::class, 'media_person')->withTimestamps();
    }

    public function fullName(): string
    {
        $parts = array_filter([
            $this->first_name,
            $this->middle_name,
            $this->last_name,
        ]);

        return implode(' ', $parts);
    }

    public function displayName(): string
    {
        $first = $this->preferred_name ?: $this->first_name;
        $parts = array_filter([$first, $this->last_name]);

        return implode(' ', $parts);
    }

    public function initials(): string
    {
        $first = mb_substr(trim((string) $this->first_name), 0, 1);
        $last = mb_substr(trim((string) ($this->last_name ?: $this->maiden_name)), 0, 1);

        return mb_strtoupper($first.$last) ?: '?';
    }

    public function birthYear(): ?int
    {
        if ($this->birth_date) {
            return $this->birth_date->year;
        }

        if ($this->birth_date_approx && preg_match('/\b(1\d{3}|20\d{2})\b/', $this->birth_date_approx, $m)) {
            return (int) $m[1];
        }

        return null;
    }

    public function deathYear(): ?int
    {
        if ($this->death_date) {
            return $this->death_date->year;
        }

        if ($this->death_date_approx && preg_match('/\b(1\d{3}|20\d{2})\b/', $this->death_date_approx, $m)) {
            return (int) $m[1];
        }

        return null;
    }

    public function birthDisplay(): ?string
    {
        if ($this->birth_date_approx) {
            return $this->birth_date_approx;
        }

        return $this->birth_date?->format('Y');
    }

    public function deathDisplay(): ?string
    {
        if ($this->death_date_approx) {
            return $this->death_date_approx;
        }

        return $this->death_date?->format('Y');
    }

    public function lifespanLabel(): string
    {
        $birth = $this->birthDisplay();
        $death = $this->deathDisplay();

        if ($birth && $death) {
            return "{$birth} – {$death}";
        }

        if ($birth && $this->is_living === true) {
            return "b. {$birth}";
        }

        if ($birth && $this->is_living === false) {
            return "{$birth} – ?";
        }

        if ($birth) {
            return "b. {$birth}";
        }

        if ($death) {
            return "d. {$death}";
        }

        return 'Dates unknown';
    }

    public function calculatedAge(): ?int
    {
        if (! $this->birth_date) {
            return null;
        }

        if ($this->death_date) {
            return (int) $this->birth_date->diffInYears($this->death_date);
        }

        if ($this->is_living === true) {
            return (int) $this->birth_date->diffInYears(Carbon::now());
        }

        return null;
    }

    /**
     * Masked summary for guest share links when person is living or living status is not confirmed deceased.
     * Living people's identifying details are masked; deceased people show historical facts.
     */
    public function isMaskedForGuest(): bool
    {
        if ($this->is_living === true) {
            return true;
        }

        // If living status is unknown and no death date is recorded, err on privacy if born within last 110 years
        if ($this->is_living === null && ! $this->death_date && ! $this->death_date_approx) {
            $birthYear = $this->birthYear();
            if ($birthYear === null || $birthYear >= (now()->year - 110)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<string, mixed>
     */
    public function toGraphNode(int $treeId, bool $guestMode = false): array
    {
        if ($guestMode && $this->isMaskedForGuest()) {
            return [
                'id' => $this->id,
                'first_name' => 'Living',
                'middle_name' => null,
                'last_name' => 'Relative',
                'maiden_name' => null,
                'preferred_name' => null,
                'full_name' => 'Living Relative',
                'display_name' => 'Living Relative',
                'initials' => 'LR',
                'gender' => null,
                'birth_date' => null,
                'birth_date_approx' => null,
                'birth_year' => null,
                'birth_place' => null,
                'birth_lat' => null,
                'birth_lng' => null,
                'death_date' => null,
                'death_date_approx' => null,
                'death_year' => null,
                'death_place' => null,
                'is_living' => true,
                'is_masked' => true,
                'lifespan' => 'Living',
                'occupation' => null,
                'portrait_url' => null,
                'generation' => $this->generation,
                'branch' => $this->branch,
            ];
        }

        return [
            'id' => $this->id,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'maiden_name' => $this->maiden_name,
            'preferred_name' => $this->preferred_name,
            'full_name' => $this->fullName(),
            'display_name' => $this->displayName(),
            'initials' => $this->initials(),
            'gender' => $this->gender,
            'birth_date' => $this->birth_date?->format('Y-m-d'),
            'birth_date_approx' => $this->birth_date_approx,
            'birth_year' => $this->birthYear(),
            'birth_place' => $this->birth_place,
            'birth_lat' => $this->birth_lat,
            'birth_lng' => $this->birth_lng,
            'death_date' => $this->death_date?->format('Y-m-d'),
            'death_date_approx' => $this->death_date_approx,
            'death_year' => $this->deathYear(),
            'death_place' => $this->death_place,
            'is_living' => $this->is_living,
            'is_masked' => false,
            'lifespan' => $this->lifespanLabel(),
            'occupation' => $this->occupation,
            'portrait_url' => (! $guestMode && $this->portrait_thumb_path)
                ? route('trees.people.avatar', ['tree' => $treeId, 'person' => $this->id, 'v' => $this->updated_at?->timestamp])
                : null,
            'generation' => $this->generation,
            'branch' => $this->branch,
        ];
    }
}
