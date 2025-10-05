
import type { ReactNode } from "react";
import { Briefcase, Heart, BookOpen, User } from "lucide-react";


export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type TaskCategory = 'personal' | 'work' | 'study' | 'health';

export interface Task {
  id: string;
  userId: string;
  title: string;
  description?: string;
  dueDate?: Date;
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  category: TaskCategory;
  completed: boolean;
  createdAt: Date;
  completedAt?: Date;
  goalId?: string;
}

export type BadgeId = 
    | 'newbie' 
    | 'task-master' 
    | 'productivity-pro' 
    | 'streaker'
    | 'goal-setter'
    | 'goal-crusher'
    | 'perfect-week'
    | 'untouchable'
    | 'strategist'
    | 'well-rounded'
    | 'pioneer'
    | 'legend';


export interface Badge {
  id: BadgeId;
  name: string;
  description: string;
  icon: React.ReactNode;
  unlockedAt?: Date;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  photoURL?: string;
  score: number;
  badges: BadgeId[];
  createdAt: Date;
  currentStreak: number;
  longestStreak: number;
  lastLoginDate?: Date;
  lastTaskCompletionDate?: Date;
  usedPriorities?: TaskPriority[];
  usedCategories?: TaskCategory[];
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  deadline?: Date;
  createdAt: Date;
}

export const CATEGORY_MAP: Record<TaskCategory, { label: string; icon: ReactNode; color: string; }> = {
    personal: { label: 'Personal', icon: <User className="h-3.5 w-3.5" />, color: 'text-sky-500' },
    work: { label: 'Work', icon: <Briefcase className="h-3.5 w-3.5" />, color: 'text-amber-500' },
    study: { label: 'Study', icon: <BookOpen className="h-3.5 w-3.5" />, color: 'text-violet-500' },
    health: { label: 'Health', icon: <Heart className="h-3.5 w-3.5" />, color: 'text-pink-500' },
};
