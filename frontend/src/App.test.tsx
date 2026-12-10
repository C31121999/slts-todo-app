import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { ApiError } from './api/ApiError';
import { makeFakeApi, makeTask } from './test/fakeApi';

async function renderApp(initial = [makeTask({ id: 1, title: 'Buy books', description: 'For school' })]) {
  const api = makeFakeApi(initial);
  const user = userEvent.setup();
  render(<App api={api} />);
  await waitFor(() => expect(screen.queryByText(/loading tasks/i)).not.toBeInTheDocument());
  return { api, user };
}

const titles = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

describe('App (integration with a fake API)', () => {
  it('lists existing tasks', async () => {
    await renderApp();
    expect(titles()).toEqual(['Buy books']);
  });

  it('shows the empty state when there are no tasks', async () => {
    await renderApp([]);
    expect(screen.getByText('Nothing waiting on you.')).toBeInTheDocument();
  });

  it('creates a task through the form and shows it first', async () => {
    const { user } = await renderApp();

    await user.type(screen.getByLabelText('Title'), 'Clean home');
    await user.type(screen.getByLabelText('Description'), 'Clean the bedroom');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(titles()).toEqual(['Clean home', 'Buy books']));
  });

  it('only displays the 5 most recent tasks', async () => {
    const { user } = await renderApp(
      [1, 2, 3, 4, 5].map((id) => makeTask({ id, title: `Task ${id}` })),
    );
    expect(titles()).toHaveLength(5);

    await user.type(screen.getByLabelText('Title'), 'Task 6');
    await user.type(screen.getByLabelText('Description'), 'newest');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(titles()).toEqual(['Task 6', 'Task 5', 'Task 4', 'Task 3', 'Task 2']));
  });

  it('edits a task: loads it into the form, saves, and returns to add mode', async () => {
    const { api, user } = await renderApp();

    await user.click(screen.getByRole('button', { name: /^edit buy books/i }));
    expect(screen.getByRole('heading', { name: 'Edit task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Buy books');

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Buy notebooks');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(titles()).toEqual(['Buy notebooks']));
    expect(api.update).toHaveBeenCalledWith(1, { title: 'Buy notebooks', description: 'For school' });
    expect(screen.getByRole('heading', { name: 'Add a task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  it('cancelling an edit returns to add mode without saving', async () => {
    const { api, user } = await renderApp();

    await user.click(screen.getByRole('button', { name: /^edit buy books/i }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('heading', { name: 'Add a task' })).toBeInTheDocument();
    expect(api.update).not.toHaveBeenCalled();
  });

  it('Done removes the task from the list', async () => {
    const { api, user } = await renderApp();

    await user.click(screen.getByRole('button', { name: /mark buy books as done/i }));

    await waitFor(() => expect(titles()).toEqual([]));
    expect(api.complete).toHaveBeenCalledWith(1);
  });

  it('after Done, an older hidden task takes its place', async () => {
    const six = [1, 2, 3, 4, 5, 6].map((id) => makeTask({ id, title: `Task ${id}` }));
    const { user } = await renderApp(six);
    expect(titles()).not.toContain('Task 1');

    await user.click(screen.getByRole('button', { name: /mark task 6 as done/i }));

    await waitFor(() => expect(titles()).toContain('Task 1'));
  });

  it('Delete requires confirmation and then removes the task', async () => {
    const { api, user } = await renderApp();

    await user.click(screen.getByRole('button', { name: /^delete buy books/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete buy books/i }));

    await waitFor(() => expect(titles()).toEqual([]));
    expect(api.remove).toHaveBeenCalledWith(1);
  });

  it('leaves edit mode if the task being edited is completed', async () => {
    const { user } = await renderApp();

    await user.click(screen.getByRole('button', { name: /^edit buy books/i }));
    await user.click(screen.getByRole('button', { name: /mark buy books as done/i }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Add a task' })).toBeInTheDocument());
  });

  it('shows a retryable error banner when the list cannot be loaded', async () => {
    const api = makeFakeApi();
    api.list = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('Could not reach the server.', 0))
      .mockResolvedValueOnce([makeTask({ id: 9, title: 'Recovered' })]);
    const user = userEvent.setup();
    render(<App api={api} />);

    const banner = await screen.findByRole('alert');
    expect(within(banner).getByText('Could not reach the server.')).toBeInTheDocument();

    await user.click(within(banner).getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(titles()).toEqual(['Recovered']));
    expect(screen.queryByText('Could not reach the server.')).not.toBeInTheDocument();
  });

  it('reflects how many of the 5 slots are used', async () => {
    await renderApp([makeTask({ id: 1 }), makeTask({ id: 2, title: 'Two' })]);
    expect(screen.getByRole('img', { name: '2 of 5 task slots in use' })).toBeInTheDocument();
  });
});
