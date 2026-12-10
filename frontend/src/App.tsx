import { useState } from 'react';
import { taskApi, type TaskApi } from './api/taskApi';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import { useTasks } from './hooks/useTasks';
import type { Task, TaskInput } from './types';

interface Props {
  /** Injectable for tests; defaults to the real HTTP client. */
  api?: TaskApi;
}

export default function App({ api = taskApi }: Props) {
  const { tasks, loading, error, refresh, addTask, updateTask, completeTask, deleteTask } = useTasks(api);
  const [editing, setEditing] = useState<Task | null>(null);

  async function handleSubmit(input: TaskInput) {
    if (editing) {
      await updateTask(editing.id, input);
      setEditing(null);
    } else {
      await addTask(input);
    }
  }

  async function handleDelete(id: number) {
    await deleteTask(id);
    if (editing?.id === id) setEditing(null);
  }

  async function handleDone(id: number) {
    await completeTask(id);
    if (editing?.id === id) setEditing(null);
  }

  return (
    <div className="shell">
      <header className="masthead">
        <h1>Up next</h1>
        <p>Your five most recent open tasks. Finish one and the next steps up.</p>
        <div className="slots" role="img" aria-label={`${tasks.length} of 5 task slots in use`}>
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={i < tasks.length ? 'slot slot-full' : 'slot'} />
          ))}
        </div>
      </header>

      {error && (
        <div className="banner" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-quiet" onClick={() => void refresh()}>
            Retry
          </button>
        </div>
      )}

      <main className="layout">
        <TaskForm
          key={editing?.id ?? 'new'}
          editing={editing}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
        />

        <section aria-label="Tasks">
          <TaskList
            tasks={tasks}
            loading={loading}
            editingId={editing?.id ?? null}
            onEdit={setEditing}
            onDone={handleDone}
            onDelete={handleDelete}
          />
        </section>
      </main>
    </div>
  );
}
