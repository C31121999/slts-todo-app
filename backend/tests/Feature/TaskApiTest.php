<?php

namespace Tests\Feature;

use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    // ---------- list ----------

    public function test_index_returns_empty_list_when_there_are_no_tasks(): void
    {
        $this->getJson('/api/tasks')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_index_returns_only_the_five_most_recent_incomplete_tasks_newest_first(): void
    {
        foreach (range(1, 7) as $i) {
            Task::factory()->create([
                'title' => "Task $i",
                'created_at' => now()->subMinutes(10 - $i), // Task 7 is newest
            ]);
        }

        $response = $this->getJson('/api/tasks')->assertOk();

        $response->assertJsonCount(5, 'data');
        $this->assertSame(
            ['Task 7', 'Task 6', 'Task 5', 'Task 4', 'Task 3'],
            collect($response->json('data'))->pluck('title')->all()
        );
    }

    public function test_index_excludes_completed_tasks(): void
    {
        Task::factory()->create(['title' => 'Open']);
        Task::factory()->completed()->create(['title' => 'Finished']);

        $titles = collect($this->getJson('/api/tasks')->json('data'))->pluck('title')->all();

        $this->assertSame(['Open'], $titles);
    }

    public function test_index_uses_id_as_tie_breaker_for_identical_timestamps(): void
    {
        $now = now();
        $first = Task::factory()->create(['title' => 'first', 'created_at' => $now]);
        $second = Task::factory()->create(['title' => 'second', 'created_at' => $now]);

        $ids = collect($this->getJson('/api/tasks')->json('data'))->pluck('id')->all();

        $this->assertSame([$second->id, $first->id], $ids);
    }

    // ---------- create ----------

    public function test_store_creates_a_task_and_returns_201(): void
    {
        $this->postJson('/api/tasks', ['title' => 'Buy books', 'description' => 'For the next school year'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Buy books')
            ->assertJsonPath('data.description', 'For the next school year')
            ->assertJsonPath('data.is_completed', false);

        $this->assertDatabaseHas('task', ['title' => 'Buy books', 'is_completed' => false]);
    }

    public function test_store_trims_surrounding_whitespace(): void
    {
        $this->postJson('/api/tasks', ['title' => '  Padded  ', 'description' => '  text  '])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Padded')
            ->assertJsonPath('data.description', 'text');
    }

    public function test_store_requires_title_and_description(): void
    {
        $this->postJson('/api/tasks', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'description']);

        $this->assertDatabaseCount('task', 0);
    }

    public function test_store_rejects_whitespace_only_title(): void
    {
        $this->postJson('/api/tasks', ['title' => '   ', 'description' => 'x'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    public function test_store_rejects_overlong_values(): void
    {
        $this->postJson('/api/tasks', [
            'title' => str_repeat('a', 256),
            'description' => str_repeat('b', 2001),
        ])->assertUnprocessable()->assertJsonValidationErrors(['title', 'description']);
    }

    public function test_store_rejects_non_string_values(): void
    {
        $this->postJson('/api/tasks', ['title' => ['array'], 'description' => 123])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'description']);
    }

    // ---------- show ----------

    public function test_show_returns_a_single_task(): void
    {
        $task = Task::factory()->create(['title' => 'Only one']);

        $this->getJson("/api/tasks/{$task->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $task->id)
            ->assertJsonPath('data.title', 'Only one');
    }

    public function test_show_returns_404_json_for_unknown_task(): void
    {
        $this->getJson('/api/tasks/999')->assertNotFound()->assertJsonStructure(['message']);
    }

    // ---------- update ----------

    public function test_update_changes_title_and_description(): void
    {
        $task = Task::factory()->create(['title' => 'Old', 'description' => 'Old desc']);

        $this->putJson("/api/tasks/{$task->id}", ['title' => 'New', 'description' => 'New desc'])
            ->assertOk()
            ->assertJsonPath('data.title', 'New')
            ->assertJsonPath('data.description', 'New desc');

        $this->assertDatabaseHas('task', ['id' => $task->id, 'title' => 'New', 'description' => 'New desc']);
    }

    public function test_update_also_accepts_patch(): void
    {
        $task = Task::factory()->create();

        $this->patchJson("/api/tasks/{$task->id}", ['title' => 'Patched', 'description' => 'Patched desc'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Patched');
    }

    public function test_update_validates_input(): void
    {
        $task = Task::factory()->create(['title' => 'Keep me']);

        $this->putJson("/api/tasks/{$task->id}", ['title' => '', 'description' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'description']);

        $this->assertDatabaseHas('task', ['id' => $task->id, 'title' => 'Keep me']);
    }

    public function test_update_returns_404_for_unknown_task(): void
    {
        $this->putJson('/api/tasks/999', ['title' => 'x', 'description' => 'y'])->assertNotFound();
    }

    public function test_update_does_not_change_completion_state(): void
    {
        $task = Task::factory()->create();

        $this->putJson("/api/tasks/{$task->id}", [
            'title' => 'Sneaky', 'description' => 'x', 'is_completed' => true,
        ])->assertOk()->assertJsonPath('data.is_completed', false);
    }

    // ---------- complete ----------

    public function test_complete_marks_task_done_and_removes_it_from_the_list(): void
    {
        $task = Task::factory()->create();

        $this->patchJson("/api/tasks/{$task->id}/complete")
            ->assertOk()
            ->assertJsonPath('data.is_completed', true)
            ->assertJsonStructure(['data' => ['completed_at']]);

        $this->assertDatabaseHas('task', ['id' => $task->id, 'is_completed' => true]);
        $this->getJson('/api/tasks')->assertJsonCount(0, 'data');
    }

    public function test_completing_a_task_lets_an_older_one_take_its_place_in_the_top_five(): void
    {
        foreach (range(1, 6) as $i) {
            Task::factory()->create(['title' => "Task $i", 'created_at' => now()->subMinutes(10 - $i)]);
        }
        $newest = Task::where('title', 'Task 6')->first();

        // Task 1 is initially hidden (only 5 shown).
        $before = collect($this->getJson('/api/tasks')->json('data'))->pluck('title')->all();
        $this->assertNotContains('Task 1', $before);

        $this->patchJson("/api/tasks/{$newest->id}/complete")->assertOk();

        $after = collect($this->getJson('/api/tasks')->json('data'))->pluck('title')->all();
        $this->assertSame(['Task 5', 'Task 4', 'Task 3', 'Task 2', 'Task 1'], $after);
    }

    public function test_complete_is_idempotent(): void
    {
        $task = Task::factory()->create();

        $first = $this->patchJson("/api/tasks/{$task->id}/complete")->json('data.completed_at');
        $second = $this->patchJson("/api/tasks/{$task->id}/complete")->assertOk()->json('data.completed_at');

        $this->assertSame($first, $second);
    }

    public function test_complete_returns_404_for_unknown_task(): void
    {
        $this->patchJson('/api/tasks/999/complete')->assertNotFound();
    }

    // ---------- delete ----------

    public function test_destroy_permanently_deletes_the_task(): void
    {
        $task = Task::factory()->create();

        $this->deleteJson("/api/tasks/{$task->id}")->assertNoContent();

        $this->assertDatabaseMissing('task', ['id' => $task->id]);
    }

    public function test_destroy_returns_404_for_unknown_task(): void
    {
        $this->deleteJson('/api/tasks/999')->assertNotFound();
    }

    // ---------- misc ----------

    public function test_health_endpoint(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJson(['status' => 'ok']);
    }

    public function test_table_is_named_task(): void
    {
        $this->assertTrue(\Illuminate\Support\Facades\Schema::hasTable('task'));
        $this->assertTrue(\Illuminate\Support\Facades\Schema::hasColumns('task', [
            'id', 'title', 'description', 'is_completed', 'completed_at', 'created_at', 'updated_at',
        ]));
    }
}
