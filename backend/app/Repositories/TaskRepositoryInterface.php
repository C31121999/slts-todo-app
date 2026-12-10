<?php

namespace App\Repositories;

use App\Models\Task;
use Illuminate\Support\Collection;

/**
 * Persistence boundary for tasks. The service layer depends on this
 * abstraction, not on Eloquent (Dependency Inversion).
 */
interface TaskRepositoryInterface
{
    /** @return Collection<int, Task> */
    public function recentIncomplete(int $limit): Collection;

    /** @param array{title: string, description: string} $attributes */
    public function create(array $attributes): Task;

    /** @param array{title?: string, description?: string} $attributes */
    public function update(Task $task, array $attributes): Task;

    public function markCompleted(Task $task): Task;

    public function delete(Task $task): void;
}
