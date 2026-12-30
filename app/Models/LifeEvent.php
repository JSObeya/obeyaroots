<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LifeEvent extends Model
{
    use HasFactory;

    public const TYPES = [
        'birth',
        'education',
        'marriage',
        'migration',
        'career',
        'military',
        'death',
        'milestone',
    ];

    protected $fillable = [
        'family_tree_id',
        'created_by',
        'person_id',
        'title',
        'event_type',
        'event_date',
        'event_year',
        'date_approx',
        'location',
        'latitude',
        'longitude',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date:Y-m-d',
            'event_year' => 'integer',
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    public function familyTree(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function resolvedYear(): ?int
    {
        if ($this->event_date) {
            return $this->event_date->year;
        }

        if ($this->event_year) {
            return $this->event_year;
        }

        if ($this->date_approx && preg_match('/\b(1\d{3}|20\d{2})\b/', $this->date_approx, $m)) {
            return (int) $m[1];
        }

        return null;
    }

    public function displayDate(): string
    {
        if ($this->date_approx) {
            return $this->date_approx;
        }

        if ($this->event_date) {
            return $this->event_date->format('j M Y');
        }

        if ($this->event_year) {
            return (string) $this->event_year;
        }

        return 'Undated';
    }
}
