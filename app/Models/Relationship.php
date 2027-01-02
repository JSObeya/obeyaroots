<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Relationship extends Model
{
    use HasFactory;

    public const TYPE_PARENT_CHILD = 'parent_child';
    public const TYPE_SPOUSE = 'spouse';

    public const STATUS_MARRIED = 'married';
    public const STATUS_SEPARATED = 'separated';
    public const STATUS_DIVORCED = 'divorced';
    public const STATUS_WIDOWED = 'widowed';

    public const SPOUSE_STATUSES = [
        self::STATUS_MARRIED,
        self::STATUS_SEPARATED,
        self::STATUS_DIVORCED,
        self::STATUS_WIDOWED,
    ];

    protected $fillable = [
        'family_tree_id',
        'created_by',
        'person_id',
        'related_person_id',
        'type',
        'status',
        'marriage_date',
        'marriage_date_approx',
        'marriage_place',
        'end_date',
        'end_date_approx',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'marriage_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
        ];
    }

    public function familyTree(): BelongsTo
    {
        return $this->belongsTo(FamilyTree::class);
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'person_id');
    }

    public function relatedPerson(): BelongsTo
    {
        return $this->belongsTo(Person::class, 'related_person_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
