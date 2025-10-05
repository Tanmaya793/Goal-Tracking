
import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Task } from '@/lib/types.tsx';
import * as React from 'react';

interface PriorityChartProps {
  tasks: Task[];
}

const COLORS = {
  high: 'hsl(var(--destructive))',
  medium: 'hsl(var(--primary))',
  low: 'hsl(var(--chart-2))',
};

export function PriorityChart({ tasks }: PriorityChartProps) {
  const data = React.useMemo(() => {
    const priorityCounts = tasks.reduce(
      (acc, task) => {
        if (!task.completed) {
          acc[task.priority]++;
        }
        return acc;
      },
      { high: 0, medium: 0, low: 0 }
    );

    return [
      { name: 'High', value: priorityCounts.high, color: COLORS.high },
      { name: 'Medium', value: priorityCounts.medium, color: COLORS.medium },
      { name: 'Low', value: priorityCounts.low, color: COLORS.low },
    ].filter(d => d.value > 0);
  }, [tasks]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending Tasks by Priority</CardTitle>
      </CardHeader>
      <CardContent className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
              nameKey="name"
              label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                return (
                  <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central">
                    {`${(percent * 100).toFixed(0)}%`}
                  </text>
                );
              }}
            >
              {data.map((entry) => (
                <Cell key={`cell-${entry.name}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border))',
              }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
