export interface Task {
  id: number;
  title: string;
  description: string;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description: string;
}

/** Field name -> messages, as returned by Laravel's 422 responses. */
export type FieldErrors = Record<string, string[]>;
