
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: number | string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  icon?: ReactNode;
}

const variantClasses = {
  default: 'text-primary',
  success: 'text-green-500',
  warning: 'text-yellow-500',
  danger: 'text-red-500',
};

export function StatsCard({ title, value, variant = 'default', icon }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={cn('text-4xl font-bold flex items-center gap-2', variantClasses[variant])}>
          {icon}
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
