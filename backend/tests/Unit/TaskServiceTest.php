<?php

namespace Tests\Unit;

use App\Models\Task;
use App\Repositories\TaskRepositoryInterface;
use App\Services\TaskService;
use Illuminate\Support\Collection;
use Mockery;
use Mockery\Adapter\Phpunit\MockeryPHPUnitIntegration;
use Tests\TestCase;

/** Pure unit tests: the repository is mocked, so no database is touched. */
class TaskServiceTest extends TestCase
{
    use MockeryPHPUnitIntegration;

    public function test_display_limit_is_five(): void
    {
        $this->assertSame(5, TaskService::DISPLAY_LIMIT);
    }

    public function test_list_visible_asks_the_repository_for_the_display_limit(): void
    {
        $expected = new Collection([new Task()]);
        $repo = Mockery::mock(TaskRepositoryInterface::class);
        $repo->shouldReceive('recentIncomplete')->once()->with(5)->andReturn($expected);

        $this->assertSame($expected, (new TaskService($repo))->listVisible());
    }

    public function test_create_delegates_to_the_repository(): void
    {
        $data = ['title' => 'A', 'description' => 'B'];
        $task = new Task($data);
        $repo = Mockery::mock(TaskRepositoryInterface::class);
        $repo->shouldReceive('create')->once()->with($data)->andReturn($task);

        $this->assertSame($task, (new TaskService($repo))->create($data));
    }

    public function test_update_delegates_to_the_repository(): void
    {
        $task = new Task();
        $data = ['title' => 'New'];
        $repo = Mockery::mock(TaskRepositoryInterface::class);
        $repo->shouldReceive('update')->once()->with($task, $data)->andReturn($task);

        $this->assertSame($task, (new TaskService($repo))->update($task, $data));
    }

    public function test_complete_delegates_to_the_repository(): void
    {
        $task = new Task();
        $repo = Mockery::mock(TaskRepositoryInterface::class);
        $repo->shouldReceive('markCompleted')->once()->with($task)->andReturn($task);

        $this->assertSame($task, (new TaskService($repo))->complete($task));
    }

    public function test_delete_delegates_to_the_repository(): void
    {
        $task = new Task();
        $repo = Mockery::mock(TaskRepositoryInterface::class);
        $repo->shouldReceive('delete')->once()->with($task);

        (new TaskService($repo))->delete($task);
    }
}
