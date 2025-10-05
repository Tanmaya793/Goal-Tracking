
import { format, isBefore, startOfDay } from 'date-fns';
import {
  Calendar,
  ChevronDown,
  Edit,
  Flag,
  Loader2,
  MoreVertical,
  Repeat,
  Trash2,
  Target,
} from 'lucide-react';
import type { Goal, Task, TaskPriority } from '@/lib/types.tsx';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CATEGORY_MAP } from '@/lib/types.tsx';
import React from 'react';

interface TaskCardProps {
  task: Task;
  goal?: Goal;
  isUpdating: boolean;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleComplete: (taskId: string) => void;
}

const priorityMap: Record<TaskPriority, { label: string; className: string; icon: React.ReactNode }> = {
  high: { label: 'High', className: 'bg-destructive/20 text-destructive-foreground border-destructive/50', icon: <Flag className="h-3.5 w-3.5" /> },
  medium: { label: 'Medium', className: 'bg-primary/20 text-primary-foreground border-primary/50', icon: <Flag className="h-3.5 w-3.5" /> },
  low: { label: 'Low', className: 'bg-secondary text-secondary-foreground border-border', icon: <Flag className="h-3.5 w-3.5" /> },
};

export function TaskCard({ task, goal, isUpdating, onEditTask, onDeleteTask, onToggleComplete }: TaskCardProps) {
  const priority = priorityMap[task.priority];
  const category = CATEGORY_MAP[task.category || 'personal'];
  const isOverdue = task.dueDate && !task.completed && isBefore(task.dueDate, new Date());

  return (
    <Card
      className={cn(
        'flex flex-col transition-all duration-300 relative hover:shadow-lg hover:-translate-y-1',
        task.completed && 'bg-card/50 opacity-60',
        isUpdating && 'opacity-50 pointer-events-none',
        !task.completed && {
          'high': 'border-destructive/80 shadow-sm',
          'medium': 'border-primary/60',
          'low': ''
        }[task.priority],
        isOverdue && 'border-destructive bg-destructive/5'
      )}
    >
      {isUpdating && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 z-10 rounded-lg">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}
      <CardHeader className="flex-row items-start gap-4 space-y-0 pb-4">
        <Checkbox
          id={`task-${task.id}`}
          checked={task.completed}
          onCheckedChange={() => onToggleComplete(task.id)}
          className="mt-1 h-5 w-5"
          aria-label={`Mark task "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
          disabled={isUpdating || task.completed}
        />
        <div className="flex-1">
          <CardTitle className={cn('text-lg', task.completed && 'line-through text-muted-foreground')}>
            {task.title}
          </CardTitle>
          {task.description && (
            <CardDescription className={cn('mt-1', task.completed && 'line-through')}>
              {task.description}
            </CardDescription>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" disabled={isUpdating}>
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">More options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEditTask(task)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDeleteTask(task.id)}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="flex flex-col space-y-2 text-sm text-muted-foreground">
          {goal && (
             <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <span>Goal: {goal.title}</span>
            </div>
          )}
          {task.dueDate && (
            <div className={cn("flex items-center gap-2", isOverdue && 'text-destructive font-medium')}>
              <Calendar className="h-4 w-4" />
              <span>{format(task.dueDate, 'PPP p')}</span>
            </div>
          )}
          {task.recurrence && task.recurrence !== 'none' && (
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4" />
              <span className="capitalize">{task.recurrence}</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <Badge variant="outline" className={cn('gap-2', priority.className)}>
          {priority.icon}
          {priority.label}
        </Badge>
        {category && (
            <Badge variant="outline" className={cn('gap-2 border-border/60')}>
              {React.cloneElement(category.icon as React.ReactElement, { className: cn('h-4 w-4', category.color) })}
              <span className={cn(category.color)}>{category.label}</span>
            </Badge>
        )}
      </CardFooter>
    </Card>
  );
}
