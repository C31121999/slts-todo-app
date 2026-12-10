import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './ApiError';
import { taskApi } from './taskApi';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('taskApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => vi.stubGlobal('fetch', fetchMock));
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('lists tasks and unwraps the { data } envelope', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [{ id: 1, title: 'A' }] }));

    const tasks = await taskApi.list();

    expect(tasks).toEqual([{ id: 1, title: 'A' }]);
    expect(fetchMock).toHaveBeenCalledWith('/api/tasks', expect.objectContaining({ headers: expect.objectContaining({ Accept: 'application/json' }) }));
  });

  it('POSTs JSON when creating', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: 2 } }, 201));

    await taskApi.create({ title: 'T', description: 'D' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/tasks');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toEqual({ title: 'T', description: 'D' });
  });

  it('PUTs to the task URL when updating', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: 5 } }));

    await taskApi.update(5, { title: 'T', description: 'D' });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/tasks/5');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
  });

  it('PATCHes /complete when marking done', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: 5, is_completed: true } }));

    await taskApi.complete(5);

    expect(fetchMock.mock.calls[0][0]).toBe('/api/tasks/5/complete');
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH');
  });

  it('handles 204 No Content on delete', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(taskApi.remove(5)).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  });

  it('throws ApiError with field errors on 422', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'The title field is required.', errors: { title: ['The title field is required.'] } }, 422),
    );

    const error = await taskApi.create({ title: '', description: '' }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.isValidation).toBe(true);
    expect(error.fieldErrors.title).toEqual(['The title field is required.']);
  });

  it('throws ApiError for non-JSON error responses', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

    const error = await taskApi.list().catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(502);
  });

  it('throws a friendly ApiError when the network is down', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await taskApi.list().catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/could not reach the server/i);
  });
});
