<?php

namespace App\Repositories;

use App\Models\Task;
use Illuminate\Support\Collection;

class EloquentTaskRepository implements TaskRepositoryInterface
{
    public function recentIncomplete(int $limit): Collection
    {
        return Task::query()
            ->incomplete()
            ->mostRecentFirst()
            ->limit($limit)
            ->get();
    }

    public function create(array $attributes): Task
    {
        return Task::create($attributes);
    }

    public function update(Task $task, array $attributes): Task
    {
        $task->update($attributes);

        return $task;
    }

    public function markCompleted(Task $task): Task
    {
        // Idempotent: completing an already-completed task keeps the original timestamp.
        if (! $task->is_completed) {
            $task->forceFill([
                'is_completed' => true,
                'completed_at' => now(),
            ])->save();
        }

        return $task;
    }

    public function delete(Task $task): void
    {
        $task->delete();
    }
}
