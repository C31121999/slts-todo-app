<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\TaskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class TaskController extends Controller
{
    public function __construct(private readonly TaskService $tasks)
    {
    }

    /** GET /api/tasks - the 5 most recent incomplete tasks, newest first. */
    public function index(): AnonymousResourceCollection
    {
        return TaskResource::collection($this->tasks->listVisible());
    }

    /** POST /api/tasks */
    public function store(StoreTaskRequest $request): JsonResponse
    {
        $task = $this->tasks->create($request->validated());

        return (new TaskResource($task))->response()->setStatusCode(Response::HTTP_CREATED);
    }

    /** GET /api/tasks/{task} */
    public function show(Task $task): TaskResource
    {
        return new TaskResource($task);
    }

    /** PUT|PATCH /api/tasks/{task} */
    public function update(UpdateTaskRequest $request, Task $task): TaskResource
    {
        return new TaskResource($this->tasks->update($task, $request->validated()));
    }

    /** PATCH /api/tasks/{task}/complete */
    public function complete(Task $task): TaskResource
    {
        return new TaskResource($this->tasks->complete($task));
    }

    /** DELETE /api/tasks/{task} */
    public function destroy(Task $task): Response
    {
        $this->tasks->delete($task);

        return response()->noContent();
    }
}
