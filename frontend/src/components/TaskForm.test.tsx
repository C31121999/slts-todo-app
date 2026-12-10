import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/ApiError';
import { makeTask } from '../test/fakeApi';
import { TaskForm } from './TaskForm';

function setup(props: Partial<React.ComponentProps<typeof TaskForm>> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();
  render(<TaskForm editing={null} onSubmit={onSubmit} onCancel={onCancel} {...props} />);
  return { onSubmit, onCancel, user: userEvent.setup() };
}

describe('TaskForm (create mode)', () => {
  it('shows the Add button and no Cancel button', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
  });

  it('submits trimmed values and clears the fields', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText('Title'), '  Buy books  ');
    await user.type(screen.getByLabelText('Description'), '  For school ');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: 'Buy books', description: 'For school' });
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue(''));
    expect(screen.getByLabelText('Description')).toHaveValue('');
  });

  it('blocks submit and shows errors when fields are empty or whitespace', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText('Title'), '   ');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Please enter a title.')).toBeInTheDocument();
    expect(screen.getByText('Please enter a description.')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
  });

  it('rejects a title that is too long', async () => {
    const { onSubmit, user } = setup();

    await user.click(screen.getByLabelText('Title'));
    await user.paste('a'.repeat(256));
    await user.type(screen.getByLabelText('Description'), 'ok');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/at most 255 characters/i)).toBeInTheDocument();
  });

  it('shows server-side validation errors next to the fields and keeps the input', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new ApiError('Invalid', 422, { title: ['The title has already been taken.'] }));
    const { user } = setup({ onSubmit });

    await user.type(screen.getByLabelText('Title'), 'Dup');
    await user.type(screen.getByLabelText('Description'), 'x');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('The title has already been taken.')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Dup');
  });

  it('shows a general error when the request fails for another reason', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError('Could not reach the server.', 0));
    const { user } = setup({ onSubmit });

    await user.type(screen.getByLabelText('Title'), 'A');
    await user.type(screen.getByLabelText('Description'), 'B');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Could not reach the server.')).toBeInTheDocument();
  });

  it('disables the button while submitting', async () => {
    let resolve!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    const { user } = setup({ onSubmit });

    await user.type(screen.getByLabelText('Title'), 'A');
    await user.type(screen.getByLabelText('Description'), 'B');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    resolve();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled());
  });
});

describe('TaskForm (edit mode)', () => {
  const task = makeTask({ title: 'Clean home', description: 'Clean the bedroom' });

  it('is pre-filled, shows Save and Cancel, and focuses the title', () => {
    setup({ editing: task });

    expect(screen.getByLabelText('Title')).toHaveValue('Clean home');
    expect(screen.getByLabelText('Description')).toHaveValue('Clean the bedroom');
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveFocus();
  });

  it('submits the edited values', async () => {
    const { onSubmit, user } = setup({ editing: task });

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Clean the house');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: 'Clean the house', description: 'Clean the bedroom' });
  });

  it('calls onCancel', async () => {
    const { onCancel, user } = setup({ editing: task });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });
});
