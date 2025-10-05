
'use client';

import * as React from 'react';
import type { Goal, Task } from '@/lib/types.tsx';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { format, formatDistanceToNow, isPast } from 'date-fns';
import { Calendar, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { buttonVariants } from './ui/button';

interface GoalAsTaskCardProps {
  goal: Goal;
  tasks: Task[];
}

export function GoalAsTaskCard({ goal, tasks }: GoalAsTaskCardProps) {
  const completedTasks = tasks.filter((t) => t.completed).length;
  const progress = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;
  const isOverdue = goal.deadline && isPast(goal.deadline);

  return (
    <Link href="/goals" className={cn(
        buttonVariants({ variant: 'ghost' }), 
        'h-full p-0 block'
    )}>
        <Card className="flex flex-col transition-all duration-300 w-full h-full text-left hover:border-primary/50 hover:shadow-lg hover:-translate-y-1">
        <CardHeader className="pb-4">
            <div className="flex items-start gap-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Target className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                    <CardTitle className="text-lg">
                        {goal.title}
                    </CardTitle>
                    <CardDescription>Goal</CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent className="flex-1">
            <div className="space-y-1">
                <div className="flex justify-between mb-1 text-sm text-muted-foreground">
                    <span>Progress</span>
                    <span>{completedTasks} / {tasks.length}</span>
                </div>
                <Progress value={progress} className="h-2" />
            </div>
        </CardContent>
        <CardFooter>
            {goal.deadline && (
                <div className={cn(
                    "flex items-center gap-2 text-sm",
                    isOverdue && progress < 100 ? "text-destructive" : "text-muted-foreground"
                )}>
                <Calendar className="h-4 w-4" />
                <span>
                    {isOverdue && progress < 100
                    ? `Overdue`
                    : `Due ${format(goal.deadline, 'PP')}`}
                </span>
                </div>
            )}
        </CardFooter>
        </Card>
    </Link>
  );
}
