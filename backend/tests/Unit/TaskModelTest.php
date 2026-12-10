<?php

namespace Tests\Unit;

use App\Models\Task;
use Tests\TestCase;

class TaskModelTest extends TestCase
{
    public function test_uses_the_task_table(): void
    {
        $this->assertSame('task', (new Task())->getTable());
    }

    public function test_only_title_and_description_are_mass_assignable(): void
    {
        $task = new Task(['title' => 'T', 'description' => 'D', 'is_completed' => true]);

        $this->assertSame('T', $task->title);
        $this->assertFalse($task->is_completed);
    }

    public function test_new_tasks_default_to_not_completed(): void
    {
        $this->assertFalse((new Task())->is_completed);
    }

    public function test_is_completed_is_cast_to_boolean(): void
    {
        $task = new Task();
        $task->is_completed = 1;

        $this->assertTrue($task->is_completed);
    }
}
