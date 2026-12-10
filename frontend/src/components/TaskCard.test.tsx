import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeTask } from '../test/fakeApi';
import { TaskCard } from './TaskCard';

const task = makeTask({ id: 7, title: 'Play Cricket', description: 'Plan the match on Sunday' });

function setup(overrides: Partial<React.ComponentProps<typeof TaskCard>> = {}) {
  const handlers = {
    onEdit: vi.fn(),
    onDone: vi.fn().mockResolvedValue(undefined),
    onDelete: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <ul>
      <TaskCard task={task} isEditing={false} {...handlers} {...overrides} />
    </ul>,
  );
  return { ...handlers, user: userEvent.setup() };
}

describe('TaskCard', () => {
  it('renders the title, description, and the three actions', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Play Cricket' })).toBeInTheDocument();
    expect(screen.getByText('Plan the match on Sunday')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /done/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^delete/i })).toBeInTheDocument();
  });

  it('calls onEdit with the task', async () => {
    const { onEdit, user } = setup();
    await user.click(screen.getByRole('button', { name: /^edit/i }));
    expect(onEdit).toHaveBeenCalledWith(task);
  });

  it('calls onDone with the task id', async () => {
    const { onDone, user } = setup();
    await user.click(screen.getByRole('button', { name: /done/i }));
    expect(onDone).toHaveBeenCalledWith(7);
  });

  it('asks for confirmation before deleting', async () => {
    const { onDelete, user } = setup();

    await user.click(screen.getByRole('button', { name: /^delete/i }));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Delete permanently?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(onDelete).toHaveBeenCalledWith(7);
  });

  it('lets the user back out of a delete', async () => {
    const { onDelete, user } = setup();

    await user.click(screen.getByRole('button', { name: /^delete/i }));
    await user.click(screen.getByRole('button', { name: 'Keep' }));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /done/i })).toBeInTheDocument();
  });

  it('disables Done while the action is in flight', async () => {
    let resolve!: () => void;
    const onDone = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    const { user } = setup({ onDone });

    await user.click(screen.getByRole('button', { name: /done/i }));
    expect(screen.getByRole('button', { name: /done/i })).toBeDisabled();

    resolve();
    await waitFor(() => expect(screen.getByRole('button', { name: /done/i })).toBeEnabled());
  });

  it('marks the card that is being edited', () => {
    setup({ isEditing: true });
    expect(screen.getByTestId('task-card')).toHaveClass('task-editing');
  });
});
