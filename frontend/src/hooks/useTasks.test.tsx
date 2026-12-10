import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/ApiError';
import { makeFakeApi, makeTask } from '../test/fakeApi';
import { useTasks } from './useTasks';

describe('useTasks', () => {
  it('loads tasks on mount', async () => {
    const api = makeFakeApi([makeTask({ id: 1 })]);
    const { result } = renderHook(() => useTasks(api));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.tasks).toHaveLength(1);
  });

  it('exposes an error when loading fails', async () => {
    const api = makeFakeApi();
    api.list = vi.fn().mockRejectedValue(new ApiError('Server exploded', 500));
    const { result } = renderHook(() => useTasks(api));

    await waitFor(() => expect(result.current.error).toBe('Server exploded'));
    expect(result.current.loading).toBe(false);
  });

  it('re-fetches after adding a task', async () => {
    const api = makeFakeApi();
    const { result } = renderHook(() => useTasks(api));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(() => result.current.addTask({ title: 'New', description: 'Task' }));

    expect(result.current.tasks.map((t) => t.title)).toEqual(['New']);
  });

  it('rethrows create errors so the form can handle them', async () => {
    const api = makeFakeApi();
    api.create = vi.fn().mockRejectedValue(new ApiError('Invalid', 422, { title: ['bad'] }));
    const { result } = renderHook(() => useTasks(api));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.addTask({ title: '', description: '' })).rejects.toBeInstanceOf(ApiError);
  });

  it('removes a task from the list once completed', async () => {
    const api = makeFakeApi([makeTask({ id: 1 })]);
    const { result } = renderHook(() => useTasks(api));
    await waitFor(() => expect(result.current.tasks).toHaveLength(1));

    await act(() => result.current.completeTask(1));

    expect(api.complete).toHaveBeenCalledWith(1);
    expect(result.current.tasks).toHaveLength(0);
  });

  it('reports a failed delete through the error state without losing the list', async () => {
    const api = makeFakeApi([makeTask({ id: 1 })]);
    api.remove = vi.fn().mockRejectedValue(new ApiError('Task not found', 404));
    const { result } = renderHook(() => useTasks(api));
    await waitFor(() => expect(result.current.tasks).toHaveLength(1));

    await act(() => result.current.deleteTask(1));

    expect(result.current.error).toBe('Task not found');
    expect(result.current.tasks).toHaveLength(1);
  });
});
