<?php

namespace App\Services;

use App\Models\Task;
use App\Repositories\TaskRepositoryInterface;
use Illuminate\Support\Collection;

/**
 * Application/business rules for tasks. Controllers stay thin and the
 * persistence details stay behind the repository.
 */
class TaskService
{
    /** Business rule: only the N most recent incomplete tasks are visible. */
    public const DISPLAY_LIMIT = 5;

    public function __construct(private readonly TaskRepositoryInterface $tasks)
    {
    }

    /** @return Collection<int, Task> */
    public function listVisible(): Collection
    {
        return $this->tasks->recentIncomplete(self::DISPLAY_LIMIT);
    }

    /** @param array{title: string, description: string} $data */
    public function create(array $data): Task
    {
        return $this->tasks->create($data);
    }

    /** @param array{title?: string, description?: string} $data */
    public function update(Task $task, array $data): Task
    {
        return $this->tasks->update($task, $data);
    }

    public function complete(Task $task): Task
    {
        return $this->tasks->markCompleted($task);
    }

    public function delete(Task $task): void
    {
        $this->tasks->delete($task);
    }
}
