<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class MediaItem extends Model
{
    use HasFactory;

    public const TYPES = ['photo', 'document', 'certificate'];

    protected $fillable = [
        'family_tree_id',
        'created_by',
        'title',
        'caption',
        'file_path',
        'thumbnail_path',
        'mime_type',
        'file_size',
        'original_filename',
        'media_type',
        'year',
        'location',
        'album',
    ];

    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'year' => 'integer',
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

    public function people(): BelongsToMany
    {
        return $this->belongsToMany(Person::class, 'media_person')->withTimestamps();
    }
}
