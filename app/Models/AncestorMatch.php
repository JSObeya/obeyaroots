<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AncestorMatch extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_CONNECTED = 'connected';
    public const STATUS_DISMISSED = 'dismissed';

    protected $fillable = [
        'tree_a_id',
        'person_a_id',
        'tree_b_id',
        'person_b_id',
        'confidence_score',
        'match_reasons',
        'tree_a_status',
        'tree_b_status',
        'status',
        'connected_at',
    ];

    protected function casts(): array
    {
        return [
            'confidence_score' => 'integer',
            'match_reasons' => 'array',
            'connected_at' => 'datetime',
        ];
    }

    public function treeA(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class, 'tree_a_id');
    }

    public function treeB(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class, 'tree_b_id');
    }

    public function personA(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_a_id');
    }

    public function personB(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_b_id');
    }

    public function involvesTree(int $treeId): bool
    {
        return (int) $this->tree_a_id === $treeId || (int) $this->tree_b_id === $treeId;
    }
}
