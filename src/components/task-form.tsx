
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { format, setHours, setMinutes } from 'date-fns';
import { Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { Goal, Task, TaskCategory, TaskRecurrence } from '@/lib/types.tsx';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CATEGORY_MAP } from '@/lib/types.tsx';
import { ScrollArea } from './ui/scroll-area';


const formSchema = z.object({
  title: z.string().min(1, 'Title is required.'),
  description: z.string().optional(),
  dueDate: z.date().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']),
  category: z.enum(['personal', 'work', 'study', 'health']),
  goalId: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface TaskFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (data: FormValues) => Promise<void>;
  task: Task | null;
  isSaving: boolean;
  isSubTask?: boolean;
  goals?: Goal[];
}

export function TaskForm({ isOpen, onOpenChange, onSave, task, isSaving, isSubTask = false, goals = [] }: TaskFormProps) {
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      dueDate: undefined,
      priority: 'medium',
      recurrence: 'none',
      category: 'personal',
      goalId: 'none',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      if (task) {
        form.reset({
          title: task.title,
          description: task.description,
          dueDate: task.dueDate,
          priority: task.priority,
          recurrence: task.recurrence || 'none',
          category: task.category || 'personal',
          goalId: task.goalId || 'none',
        });
      } else {
        form.reset({
            title: '',
            description: '',
            dueDate: undefined,
            priority: 'medium',
            recurrence: 'none',
            category: 'personal',
            goalId: 'none',
        });
      }
    }
  }, [task, form, isOpen]);

  const onSubmit = async (data: FormValues) => {
    await onSave(data);
  }
  
  const dialogTitle = isSubTask
    ? (task ? 'Edit Sub-task' : 'Add New Sub-task')
    : (task ? 'Edit Task' : 'Add New Task');

  const dialogDescription = isSubTask
    ? 'Sub-tasks are smaller, actionable steps to achieve a larger goal.'
    : `Fill in the details below to ${task ? 'update your' : 'create a new'} task.`

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>{dialogDescription}</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
            <ScrollArea className="max-h-[70vh] -mr-6 pr-6">
              <div className="space-y-4 py-4 pl-1">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Finish project proposal" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Add more details about the task..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!isSubTask && goals.length > 0 && (
                  <FormField
                      control={form.control}
                      name="goalId"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Link to Goal (Optional)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || 'none'}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Select a goal" />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                  <SelectItem value="none">None</SelectItem>
                                  {goals.map(goal => (
                                      <SelectItem key={goal.id} value={goal.id}>{goal.title}</SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                          <FormDescription>
                              Linking this task to a goal will turn it into a sub-task.
                          </FormDescription>
                          <FormMessage />
                          </FormItem>
                      )}
                  />
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Due Date & Time</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={'outline'}
                                className={cn(
                                  'w-full justify-start text-left font-normal',
                                  !field.value && 'text-muted-foreground'
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {field.value ? (
                                  format(field.value, 'PPP p')
                                ) : (
                                  <span>Pick a date and time</span>
                                )}
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                              initialFocus
                            />
                             <div className="p-2 border-t border-border">
                                  <div className="flex items-center gap-2">
                                  <Select
                                      value={field.value ? String(field.value.getHours() % 12 === 0 ? 12 : field.value.getHours() % 12) : '12'}
                                      onValueChange={(value) => {
                                          const date = field.value || new Date();
                                          const hours = parseInt(value, 10);
                                          const ampm = date.getHours() >= 12 ? 'pm' : 'am';
                                          let newHours = hours === 12 ? (ampm === 'am' ? 0 : 12) : (ampm === 'pm' && hours < 12 ? hours + 12 : hours);
                                          field.onChange(setHours(date, newHours));
                                      }}
                                  >
                                      <SelectTrigger className="w-[80px]">
                                          <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                          {Array.from({ length: 12 }, (_, i) => (
                                              <SelectItem key={i+1} value={String(i+1)}>{String(i+1).padStart(2, '0')}</SelectItem>
                                          ))}
                                      </SelectContent>
                                  </Select>
                                  <span>:</span>
                                  <Select
                                      value={field.value ? String(field.value.getMinutes()) : '0'}
                                      onValueChange={(value) => {
                                          const date = field.value || new Date();
                                          field.onChange(setMinutes(date, parseInt(value, 10)));
                                      }}
                                  >
                                      <SelectTrigger className="w-[80px]">
                                          <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                          {Array.from({ length: 60 }, (_, i) => (
                                              <SelectItem key={i} value={String(i)}>{String(i).padStart(2, '0')}</SelectItem>
                                          ))}
                                      </SelectContent>
                                  </Select>
                                   <Select
                                      value={field.value ? (field.value.getHours() >= 12 ? 'pm' : 'am') : 'am'}
                                      onValueChange={(value) => {
                                          const date = field.value || new Date();
                                          const hours = date.getHours();
                                          if (value === 'pm' && hours < 12) {
                                              field.onChange(setHours(date, hours + 12));
                                          } else if (value === 'am' && hours >= 12) {
                                              field.onChange(setHours(date, hours - 12));
                                          }
                                      }}
                                  >
                                      <SelectTrigger className="w-[80px]">
                                          <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="am">AM</SelectItem>
                                          <SelectItem value="pm">PM</SelectItem>
                                      </SelectContent>
                                  </Select>
                                  </div>
                              </div>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                      <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                          <SelectTrigger>
                              <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                      </Select>
                      <FormMessage />
                      </FormItem>
                  )}
                  />
                  <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                  {(Object.keys(CATEGORY_MAP) as TaskCategory[]).map(cat => (
                                      <SelectItem key={cat} value={cat}>
                                          <div className="flex items-center gap-2">
                                              {React.cloneElement(CATEGORY_MAP[cat].icon as React.ReactElement, { className: cn('h-4 w-4', CATEGORY_MAP[cat].color) })}
                                              <span>{CATEGORY_MAP[cat].label}</span>
                                          </div>
                                      </SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                          <FormMessage />
                          </FormItem>
                      )}
                  />
                  {!isSubTask && (
                      <FormField
                      control={form.control}
                      name="recurrence"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Recurrence</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Select recurrence" />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              <SelectItem value="daily">Daily</SelectItem>
                              <SelectItem value="weekly">Weekly</SelectItem>
                              <SelectItem value="monthly">Monthly</SelectItem>
                              </SelectContent>
                          </Select>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
                  )}
                </div>

              </div>
              </ScrollArea>

              <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSaving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save {isSubTask ? 'Sub-task' : 'Task'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}
