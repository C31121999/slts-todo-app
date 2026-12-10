import { vi } from 'vitest';
import type { TaskApi } from '../api/taskApi';
import type { Task } from '../types';

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Buy books',
    description: 'Buy books for the next school year',
    is_completed: false,
    completed_at: null,
    created_at: '2026-01-01T00:00:00+00:00',
    updated_at: '2026-01-01T00:00:00+00:00',
    ...overrides,
  };
}

/**
 * A tiny in-memory implementation of the API contract that mimics the server
 * rules (newest first, incomplete only, max 5), wrapped in spies.
 */
export function makeFakeApi(initial: Task[] = []): TaskApi {
  let tasks = [...initial];
  let nextId = Math.max(0, ...tasks.map((t) => t.id)) + 1;
  const visible = () =>
    tasks
      .filter((t) => !t.is_completed)
      .sort((a, b) => b.id - a.id)
      .slice(0, 5);

  return {
    list: vi.fn(async () => visible()),
    create: vi.fn(async (input) => {
      const task = makeTask({ id: nextId++, ...input });
      tasks.push(task);
      return task;
    }),
    update: vi.fn(async (id, input) => {
      tasks = tasks.map((t) => (t.id === id ? { ...t, ...input } : t));
      return tasks.find((t) => t.id === id)!;
    }),
    complete: vi.fn(async (id) => {
      tasks = tasks.map((t) => (t.id === id ? { ...t, is_completed: true } : t));
      return tasks.find((t) => t.id === id)!;
    }),
    remove: vi.fn(async (id) => {
      tasks = tasks.filter((t) => t.id !== id);
    }),
  };
}
