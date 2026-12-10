<?php

use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::get('health', fn () => response()->json(['status' => 'ok']));

Route::apiResource('tasks', TaskController::class);
Route::patch('tasks/{task}/complete', [TaskController::class, 'complete'])->name('tasks.complete');
