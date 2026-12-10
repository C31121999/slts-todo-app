import { useState } from 'react';
import type { Task } from '../types';

interface Props {
  task: Task;
  isEditing: boolean;
  onEdit: (task: Task) => void;
  onDone: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function TaskCard({ task, isEditing, onEdit, onDone, onDelete }: Props) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      // The card usually unmounts after a successful action; this is for failures.
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <li className={`task${isEditing ? ' task-editing' : ''}`} data-testid="task-card">
      <div className="task-body">
        <h3>{task.title}</h3>
        <p>{task.description}</p>
      </div>

      {confirmingDelete ? (
        <div className="task-actions" role="group" aria-label={`Confirm deleting ${task.title}`}>
          <span className="confirm-text">Delete permanently?</span>
          <button type="button" className="btn btn-quiet" onClick={() => setConfirmingDelete(false)} disabled={busy}>
            Keep
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => run(() => onDelete(task.id))}
            disabled={busy}
            aria-label={`Confirm delete ${task.title}`}
          >
            Yes, delete
          </button>
        </div>
      ) : (
        <div className="task-actions">
          <button type="button" className="btn btn-quiet" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>
            Edit
          </button>
          <button
            type="button"
            className="btn btn-done"
            onClick={() => run(() => onDone(task.id))}
            disabled={busy}
            aria-label={`Mark ${task.title} as done`}
          >
            Done
          </button>
          <button
            type="button"
            className="btn btn-danger-quiet"
            onClick={() => setConfirmingDelete(true)}
            aria-label={`Delete ${task.title}`}
          >
            Delete
          </button>
        </div>
      )}
    </li>
  );
}
