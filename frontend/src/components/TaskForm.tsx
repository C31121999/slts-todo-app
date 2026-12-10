import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../api/ApiError';
import type { Task, TaskInput } from '../types';

export const TITLE_MAX = 255;
export const DESCRIPTION_MAX = 2000;

interface Props {
  /** When set, the form edits this task instead of creating a new one. */
  editing: Task | null;
  onSubmit: (input: TaskInput) => Promise<void>;
  onCancel: () => void;
}

type Errors = Partial<Record<'title' | 'description' | 'form', string>>;

function validate({ title, description }: TaskInput): Errors {
  const errors: Errors = {};
  if (!title) errors.title = 'Please enter a title.';
  else if (title.length > TITLE_MAX) errors.title = `Title can be at most ${TITLE_MAX} characters.`;
  if (!description) errors.description = 'Please enter a description.';
  else if (description.length > DESCRIPTION_MAX)
    errors.description = `Description can be at most ${DESCRIPTION_MAX} characters.`;
  return errors;
}

/** Render with `key={editing?.id ?? 'new'}` so switching tasks resets local state. */
export function TaskForm({ editing, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) titleRef.current?.focus();
  }, [editing]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { title: title.trim(), description: description.trim() };

    const found = validate(input);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(input);
      if (!editing) {
        setTitle('');
        setDescription('');
        titleRef.current?.focus();
      }
    } catch (e) {
      if (e instanceof ApiError && e.isValidation) {
        setErrors({
          title: e.fieldErrors.title?.[0],
          description: e.fieldErrors.description?.[0],
          form: e.fieldErrors.title || e.fieldErrors.description ? undefined : e.message,
        });
      } else {
        setErrors({ form: e instanceof Error ? e.message : 'Could not save the task.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const heading = editing ? 'Edit task' : 'Add a task';

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate aria-labelledby="form-heading">
      <h2 id="form-heading">{heading}</h2>

      <div className="field">
        <label htmlFor="task-title">Title</label>
        <input
          id="task-title"
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX + 50}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
          autoComplete="off"
        />
        {errors.title && (
          <p className="field-error" id="task-title-error" role="alert">
            {errors.title}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor="task-description">Description</label>
        <textarea
          id="task-description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'task-description-error' : undefined}
        />
        {errors.description && (
          <p className="field-error" id="task-description-error" role="alert">
            {errors.description}
          </p>
        )}
      </div>

      {errors.form && (
        <p className="field-error" role="alert">
          {errors.form}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {editing ? 'Save' : 'Add'}
        </button>
        {editing && (
          <button type="button" className="btn btn-quiet" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
