import type { Task, TaskInput } from '../types';
import { ApiError } from './ApiError';

/** The contract the UI depends on; tests can supply a fake implementation. */
export interface TaskApi {
  list(): Promise<Task[]>;
  create(input: TaskInput): Promise<Task>;
  update(id: number, input: TaskInput): Promise<Task>;
  complete(id: number): Promise<Task>;
  remove(id: number): Promise<void>;
}

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      body?.message ?? `Request failed (${response.status})`,
      response.status,
      body?.errors ?? {},
    );
  }

  // Laravel API resources wrap payloads in { data: ... }.
  return (body?.data ?? body) as T;
}

export const taskApi: TaskApi = {
  list: () => request<Task[]>('/tasks'),
  create: (input) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) => request<Task>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  complete: (id) => request<Task>(`/tasks/${id}/complete`, { method: 'PATCH' }),
  remove: (id) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
};
