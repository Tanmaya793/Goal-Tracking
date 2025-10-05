
import type { Goal, Task } from '@/lib/types.tsx';
import { TaskCard } from '@/components/task-card';
import { FileText, Target } from 'lucide-react';
import { GoalAsTaskCard } from './goal-as-task-card';

interface TaskListProps {
  items: (Task | (Goal & { type: 'goal' }))[];
  goalsMap: Record<string, Goal>;
  tasksByGoal: Record<string, Task[]>;
  updatingTaskId: string | null;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleComplete: (taskId: string) => void;
}

export function TaskList({ items, goalsMap, tasksByGoal, updatingTaskId, ...props }: TaskListProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/20 bg-muted/40 py-24 text-center">
        <FileText className="h-16 w-16 text-muted-foreground/50" />
        <h2 className="mt-6 text-xl font-semibold text-muted-foreground">No tasks found</h2>
        <p className="mt-2 text-muted-foreground">
          Looks like you're all caught up! Or, try adjusting your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => {
        if ('type' in item && item.type === 'goal') {
            const tasksForGoal = tasksByGoal[item.id] || [];
            return <GoalAsTaskCard key={`goal-${item.id}`} goal={item} tasks={tasksForGoal} />
        }
        const task = item as Task;
        return (
            <TaskCard 
                key={task.id} 
                task={task}
                goal={task.goalId ? goalsMap[task.goalId] : undefined}
                isUpdating={updatingTaskId === task.id}
                {...props} 
            />
        )
      })}
    </div>
  );
}

    