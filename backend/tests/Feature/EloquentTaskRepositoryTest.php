<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Repositories\EloquentTaskRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EloquentTaskRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private EloquentTaskRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new EloquentTaskRepository();
    }

    public function test_recent_incomplete_respects_the_limit_and_order(): void
    {
        foreach (range(1, 4) as $i) {
            Task::factory()->create(['title' => "T$i", 'created_at' => now()->subMinutes(10 - $i)]);
        }

        $titles = $this->repository->recentIncomplete(2)->pluck('title')->all();

        $this->assertSame(['T4', 'T3'], $titles);
    }

    public function test_recent_incomplete_skips_completed_tasks(): void
    {
        Task::factory()->completed()->create();
        $open = Task::factory()->create();

        $this->assertSame([$open->id], $this->repository->recentIncomplete(5)->pluck('id')->all());
    }

    public function test_create_persists_a_task(): void
    {
        $task = $this->repository->create(['title' => 'A', 'description' => 'B']);

        $this->assertDatabaseHas('task', ['id' => $task->id, 'title' => 'A', 'is_completed' => false]);
    }

    public function test_update_persists_changes(): void
    {
        $task = Task::factory()->create();

        $this->repository->update($task, ['title' => 'Changed']);

        $this->assertDatabaseHas('task', ['id' => $task->id, 'title' => 'Changed']);
    }

    public function test_mark_completed_sets_flag_and_timestamp(): void
    {
        $task = Task::factory()->create();

        $done = $this->repository->markCompleted($task);

        $this->assertTrue($done->is_completed);
        $this->assertNotNull($done->completed_at);
    }

    public function test_delete_removes_the_row(): void
    {
        $task = Task::factory()->create();

        $this->repository->delete($task);

        $this->assertDatabaseMissing('task', ['id' => $task->id]);
    }
}
