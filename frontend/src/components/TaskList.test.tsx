import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeTask } from '../test/fakeApi';
import { TaskList } from './TaskList';

const noop = vi.fn().mockResolvedValue(undefined);
const base = { editingId: null, onEdit: vi.fn(), onDone: noop, onDelete: noop };

describe('TaskList', () => {
  it('shows a loading state', () => {
    render(<TaskList tasks={[]} loading {...base} />);
    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument();
  });

  it('shows an empty state', () => {
    render(<TaskList tasks={[]} loading={false} {...base} />);
    expect(screen.getByText('Nothing waiting on you.')).toBeInTheDocument();
  });

  it('renders one card per task in the given order', () => {
    const tasks = [makeTask({ id: 2, title: 'Second' }), makeTask({ id: 1, title: 'First' })];
    render(<TaskList tasks={tasks} loading={false} {...base} />);

    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(['Second', 'First']);
  });
});
