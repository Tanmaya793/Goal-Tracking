
'use client';

import * as React from 'react';
import type { Goal, Task } from '@/lib/types.tsx';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import { Calendar, Check, Edit, Flag, MoreVertical, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from '@/components/ui/badge';
import { priorityMap } from '@/lib/gamification.tsx';


interface GoalCardProps {
  goal: Goal;
  tasks: Task[];
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
  onAddTask: (goalId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTaskComplete: (taskId: string) => void;
}

export function GoalCard({ 
    goal, 
    tasks, 
    onEditGoal, 
    onDeleteGoal,
    onAddTask,
    onEditTask,
    onDeleteTask,
    onToggleTaskComplete
}: GoalCardProps) {
  const completedTasks = tasks.filter((t) => t.completed).length;
  const progress = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;
  const isOverdue = goal.deadline && isPast(goal.deadline);

  return (
    <Card className="w-full transition-shadow duration-300 hover:shadow-lg">
        <AlertDialog>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-2xl">{goal.title}</CardTitle>
                {goal.description && <CardDescription>{goal.description}</CardDescription>}
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                    <MoreVertical className="h-4 w-4" />
                    <span className="sr-only">More options</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEditGoal(goal)}>
                        <Edit className="mr-2 h-4 w-4" /> Edit Goal
                    </DropdownMenuItem>
                    <AlertDialogTrigger asChild>
                        <DropdownMenuItem
                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onSelect={(e) => e.preventDefault()}
                        >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Goal
                        </DropdownMenuItem>
                    </AlertDialogTrigger>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between mb-1 text-sm text-muted-foreground">
            <span>Progress</span>
            <span>{completedTasks} / {tasks.length} Sub-tasks</span>
          </div>
          <Progress value={progress} />
        </div>
        
        <div className="space-y-2">
            <h4 className="font-semibold text-foreground">Sub-tasks</h4>
            {tasks.length > 0 ? (
                <div className="space-y-2">
                    {tasks.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map(task => {
                        const priority = priorityMap[task.priority];
                        return (
                        <div key={task.id} className="flex items-center justify-between p-2 rounded-md border bg-background/50 hover:bg-muted/50 transition-colors">
                            <div className="flex items-center gap-2">
                                <button onClick={() => onToggleTaskComplete(task.id)} className="shrink-0">
                                    <div className={cn(
                                        "h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all duration-200",
                                        task.completed ? "bg-primary border-primary" : "border-muted-foreground group-hover:border-primary"
                                    )}>
                                       {task.completed && <Check className="h-4 w-4 text-primary-foreground" />}
                                    </div>
                                </button>
                                <div>
                                    <p className={cn("font-medium", task.completed && "line-through text-muted-foreground")}>
                                        {task.title}
                                    </p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        {task.dueDate && <span>Due: {format(task.dueDate, 'PP')}</span>}
                                        <Badge variant="outline" className={cn('gap-1 px-1.5 py-0', priority.className)}>
                                            {priority.icon}
                                            {priority.label}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                             <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                                    <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => onEditTask(task)}>
                                        <Edit className="mr-2 h-4 w-4" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                    onClick={() => onDeleteTask(task.id)}
                                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )})}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground italic">No sub-tasks yet. Add one to get started!</p>
            )}
        </div>

      </CardContent>
      <CardFooter className="flex justify-between items-center">
        {goal.deadline ? (
            <div className={cn(
                "flex items-center gap-2 text-sm",
                isOverdue && progress < 100 ? "text-destructive" : "text-muted-foreground"
            )}>
              <Calendar className="h-4 w-4" />
              <span>
                {isOverdue && progress < 100
                  ? `Overdue by ${formatDistanceToNow(goal.deadline)}`
                  : `Deadline: ${format(goal.deadline, 'PPP')}`}
              </span>
            </div>
        ) : <div />}
        <Button variant="secondary" size="sm" onClick={() => onAddTask(goal.id)}>
          <Plus className="mr-2 h-4 w-4" /> Add Sub-task
        </Button>
      </CardFooter>
      <AlertDialogContent>
        <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the goal and all of its associated sub-tasks.
            </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDeleteGoal(goal.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
        </AlertDialogFooter>
    </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
