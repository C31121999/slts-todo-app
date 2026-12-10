<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $title
 * @property string $description
 * @property bool $is_completed
 * @property \Illuminate\Support\Carbon|null $completed_at
 */
class Task extends Model
{
    use HasFactory;

    /** The assessment requires the table to be named `task` (singular). */
    protected $table = 'task';

    protected $fillable = ['title', 'description'];

    /** Mirror the column default so a freshly created model is complete without a re-fetch. */
    protected $attributes = [
        'is_completed' => false,
    ];

    protected function casts(): array
    {
        return [
            'is_completed' => 'boolean',
            'completed_at' => 'datetime',
        ];
    }

    public function scopeIncomplete(Builder $query): Builder
    {
        return $query->where('is_completed', false);
    }

    /** Newest first; `id` breaks ties between rows created in the same second. */
    public function scopeMostRecentFirst(Builder $query): Builder
    {
        return $query->orderByDesc('created_at')->orderByDesc('id');
    }
}
