
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, Line } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Task } from '@/lib/types.tsx';
import { subDays, format, isAfter, subWeeks, startOfWeek, subMonths, startOfMonth, endOfWeek, endOfMonth, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from 'date-fns';
import type { TimeRange } from '@/app/dashboard/page';
import * as React from 'react';

interface CompletionChartProps {
  tasks: Task[];
  timeRange: TimeRange;
}

const getDailyData = (tasks: Task[]) => {
    const today = new Date();
    const interval = { start: subDays(today, 6), end: today };
    const dateRange = eachDayOfInterval(interval);
    
    return dateRange.map((date) => {
        const formattedDate = format(date, 'yyyy-MM-dd');
        
        const tasksCreatedOnDate = tasks.filter(
            (task) => format(task.createdAt, 'yyyy-MM-dd') === formattedDate
        ).length;

        const completedTasksOnDate = tasks.filter(
            (task) =>
                task.completed &&
                task.completedAt &&
                format(task.completedAt, 'yyyy-MM-dd') === formattedDate
        );

        const onTime = completedTasksOnDate.filter(t =>
            !t.dueDate || !t.completedAt || !isAfter(t.completedAt, t.dueDate)
        ).length;

        const late = completedTasksOnDate.length - onTime;

        return {
            date: format(date, 'MMM d'),
            'Total Tasks': tasksCreatedOnDate,
            'On Time': onTime,
            'Late': late,
        };
    });
};

const getWeeklyData = (tasks: Task[]) => {
    const today = new Date();
    const interval = { start: subWeeks(today, 3), end: today };
    const weekStarts = eachWeekOfInterval(interval, { weekStartsOn: 1 });

    return weekStarts.map((weekStart) => {
        const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

        const tasksCreatedInWeek = tasks.filter(
            (task) => task.createdAt >= weekStart && task.createdAt <= weekEnd
        ).length;
        
        const completedTasksInWeek = tasks.filter(
            (task) =>
                task.completed &&
                task.completedAt &&
                task.completedAt >= weekStart &&
                task.completedAt <= weekEnd
        );

        const onTime = completedTasksInWeek.filter(t =>
            !t.dueDate || !t.completedAt || !isAfter(t.completedAt, t.dueDate)
        ).length;

        const late = completedTasksInWeek.length - onTime;

        return {
            date: `Week of ${format(weekStart, 'MMM d')}`,
            'Total Tasks': tasksCreatedInWeek,
            'On Time': onTime,
            'Late': late,
        };
    });
};

const getMonthlyData = (tasks: Task[]) => {
    const today = new Date();
    const interval = { start: subMonths(today, 11), end: today };
    const monthStarts = eachMonthOfInterval(interval);

    return monthStarts.map((monthStart) => {
        const monthEnd = endOfMonth(monthStart);

        const tasksCreatedInMonth = tasks.filter(
            (task) => task.createdAt >= monthStart && task.createdAt <= monthEnd
        ).length;
        
        const completedTasksInMonth = tasks.filter(
            (task) =>
                task.completed &&
                task.completedAt &&
                task.completedAt >= monthStart &&
                task.completedAt <= monthEnd
        );

        const onTime = completedTasksInMonth.filter(t =>
            !t.dueDate || !t.completedAt || !isAfter(t.completedAt, t.dueDate)
        ).length;

        const late = completedTasksInMonth.length - onTime;

        return {
            date: format(monthStart, 'MMM yyyy'),
            'Total Tasks': tasksCreatedInMonth,
            'On Time': onTime,
            'Late': late,
        };
    });
};


export function CompletionChart({ tasks, timeRange }: CompletionChartProps) {

  const data = React.useMemo(() => {
    switch (timeRange) {
        case 'weekly':
            return getWeeklyData(tasks);
        case 'monthly':
            return getMonthlyData(tasks);
        case 'daily':
        default:
            return getDailyData(tasks);
    }
  }, [tasks, timeRange]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Completion History</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis yAxisId="left" allowDecimals={false} />
            <YAxis yAxisId="right" orientation="right" allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
              }}
            />
            <Legend />
            <Bar yAxisId="left" dataKey="On Time" fill="hsl(var(--primary))" name="On Time" stackId="a" />
            <Bar yAxisId="left" dataKey="Late" fill="hsl(var(--destructive))" name="Late" stackId="a" />
            <Line yAxisId="right" type="monotone" dataKey="Total Tasks" stroke="hsl(var(--accent))" name="Total Tasks Created" strokeWidth={2} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
