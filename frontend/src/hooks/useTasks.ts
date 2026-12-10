import { useCallback, useEffect, useState } from 'react';
import { taskApi, type TaskApi } from '../api/taskApi';
import type { Task, TaskInput } from '../types';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/**
 * Owns the task list state. After every mutation the list is re-fetched from
 * the server, so the "5 most recent incomplete tasks" rule is enforced in one
 * place (the API) and the UI can never drift from it.
 */
export function useTasks(api: TaskApi = taskApi) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setTasks(await api.list());
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /** Form-driven actions rethrow so the form can show field-level errors. */
  const addTask = useCallback(
    async (input: TaskInput) => {
      await api.create(input);
      await refresh();
    },
    [api, refresh],
  );

  const updateTask = useCallback(
    async (id: number, input: TaskInput) => {
      await api.update(id, input);
      await refresh();
    },
    [api, refresh],
  );

  /** Button-driven actions report problems through the page-level error banner. */
  const completeTask = useCallback(
    async (id: number) => {
      try {
        await api.complete(id);
      } catch (e) {
        setError(messageOf(e));
        return;
      }
      await refresh();
    },
    [api, refresh],
  );

  const deleteTask = useCallback(
    async (id: number) => {
      try {
        await api.remove(id);
      } catch (e) {
        setError(messageOf(e));
        return;
      }
      await refresh();
    },
    [api, refresh],
  );

  return { tasks, loading, error, refresh, addTask, updateTask, completeTask, deleteTask };
}
