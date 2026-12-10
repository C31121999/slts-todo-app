import type { Task } from '../types';
import { TaskCard } from './TaskCard';

interface Props {
  tasks: Task[];
  loading: boolean;
  editingId: number | null;
  onEdit: (task: Task) => void;
  onDone: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function TaskList({ tasks, loading, editingId, onEdit, onDone, onDelete }: Props) {
  if (loading) {
    return (
      <p className="empty" role="status">
        Loading tasks…
      </p>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="empty" role="status">
        <p className="empty-title">Nothing waiting on you.</p>
        <p>Add a task and it will show up here.</p>
      </div>
    );
  }

  return (
    <ul className="task-list" aria-label="Open tasks">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          isEditing={task.id === editingId}
          onEdit={onEdit}
          onDone={onDone}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
