
'use client';

import * as React from 'react';
import { collection, getDocs, query, where, Timestamp } from 'firebase/firestore';
import { AppHeader } from '@/components/app-header';
import type { Task } from '@/lib/types.tsx';
import { StatsCard } from '@/components/dashboard/stats-card';
import { CompletionChart } from '@/components/dashboard/completion-chart';
import { PriorityChart } from '@/components/dashboard/priority-chart';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { isAfter, subDays, subWeeks, subMonths } from 'date-fns';
import { cn } from '@/lib/utils';

export type TimeRange = 'daily' | 'weekly' | 'monthly';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = React.useState(true);
  const [timeRange, setTimeRange] = React.useState<TimeRange>('daily');

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);
  
  React.useEffect(() => {
    const fetchTasks = async () => {
      if (!user) {
        setIsLoadingTasks(false);
        return;
      };
      setIsLoadingTasks(true);
      try {
        const q = query(collection(db, 'tasks'), where('userId', '==', user.uid));
        const querySnapshot = await getDocs(q);
        const userTasks: Task[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          userTasks.push({
            id: doc.id,
            ...data,
            dueDate: data.dueDate ? (data.dueDate as Timestamp).toDate() : undefined,
            createdAt: (data.createdAt as Timestamp).toDate(),
            completedAt: data.completedAt ? (data.completedAt as Timestamp).toDate() : undefined,
          } as Task);
        });
        setTasks(userTasks);
      } catch (error) {
        console.error('Error fetching tasks: ', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to fetch your tasks for the dashboard.',
        });
      } finally {
        setIsLoadingTasks(false);
      }
    };

    if(user) {
      fetchTasks();
    }
  }, [user, toast]);

  const filteredTasks = React.useMemo(() => {
    const now = new Date();
    let startDate: Date;

    switch (timeRange) {
      case 'weekly':
        startDate = subWeeks(now, 4);
        break;
      case 'monthly':
        startDate = subMonths(now, 12);
        break;
      case 'daily':
      default:
        startDate = subDays(now, 7);
        break;
    }

    return tasks.filter(task => {
        const createdAt = task.createdAt;
        return isAfter(createdAt, startDate);
    });
  }, [tasks, timeRange]);

  const stats = React.useMemo(() => {
    const totalTasks = filteredTasks.length;
    const completedTasks = filteredTasks.filter((t) => t.completed);
    const totalCompleted = completedTasks.length;
    const pending = totalTasks - totalCompleted;
    
    const onTimeCompleted = completedTasks.filter(t => 
      !t.dueDate || !t.completedAt || !isAfter(t.completedAt, t.dueDate)
    ).length;

    const lateCompleted = totalCompleted - onTimeCompleted;
    
    return { totalTasks, totalCompleted, onTimeCompleted, lateCompleted, pending };
  }, [filteredTasks]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background font-body">
      <AppHeader />
      <main className="flex-1 container mx-auto p-4 sm:p-6 md:p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-foreground">Your Progress Dashboard</h1>
        </div>
        
        {isLoadingTasks ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : tasks.length === 0 ? (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertTitle>No Data Yet!</AlertTitle>
            <AlertDescription>
              You don't have any tasks yet. Go back to the main page to add some tasks and see your progress here.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="grid gap-6">
            <div className="flex justify-end items-center mb-4">
              <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
                  <Button size="sm" variant={timeRange === 'daily' ? 'secondary' : 'ghost'} onClick={() => setTimeRange('daily')}>Daily</Button>
                  <Button size="sm" variant={timeRange === 'weekly' ? 'secondary' : 'ghost'} onClick={() => setTimeRange('weekly')}>Weekly</Button>
                  <Button size="sm" variant={timeRange === 'monthly' ? 'secondary' : 'ghost'} onClick={() => setTimeRange('monthly')}>Monthly</Button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
              <StatsCard title="Total Tasks" value={stats.totalTasks} />
              <StatsCard title="Tasks Completed" value={stats.totalCompleted} />
              <StatsCard title="Completed On Time" value={stats.onTimeCompleted} variant="success" />
              <StatsCard title="Completed Late" value={stats.lateCompleted} variant="danger" />
              <StatsCard title="Pending Tasks" value={stats.pending} variant="warning" />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <CompletionChart tasks={filteredTasks} timeRange={timeRange} />
              <PriorityChart tasks={filteredTasks} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
