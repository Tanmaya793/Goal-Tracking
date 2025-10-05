
import type { ReactNode } from 'react';
import { Flag } from 'lucide-react';
import type { TaskPriority, UserProfile, BadgeId } from './types.tsx';
import { updateTaskCompletionStreak } from './streaks';

export const POINTS_MAP: Record<TaskPriority, number> = {
  low: 5,
  medium: 10,
  high: 20,
};

export const GOAL_COMPLETION_BONUS = 100;

export const BADGE_THRESHOLDS: { points: number, id: BadgeId }[] = [
    { points: 5000, id: 'legend' },
    { points: 1000, id: 'pioneer' },
    { points: 500, id: 'productivity-pro' },
    { points: 100, id: 'task-master' },
];

export const priorityMap: Record<TaskPriority, { label: string; className: string; icon: ReactNode }> = {
  high: { label: 'High', className: 'bg-destructive/20 text-destructive-foreground border-destructive/50', icon: <Flag className="h-3.5 w-3.5" /> },
  medium: { label: 'Medium', className: 'bg-primary/20 text-primary-foreground border-primary/50', icon: <Flag className="h-3.5 w-3.5" /> },
  low: { label: 'Low', className: 'bg-secondary text-secondary-foreground border-border', icon: <Flag className="h-3.5 w-3.5" /> },
};


export { updateTaskCompletionStreak };
