
'use client';

import * as React from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  query,
  Timestamp,
  updateDoc,
  where,
  runTransaction,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { AppHeader } from '@/components/app-header';
import { TaskList } from '@/components/task-list';
import { TaskForm } from '@/components/task-form';
import type { Task, TaskPriority, BadgeId, UserProfile, Goal, TaskCategory } from '@/lib/types.tsx';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ListFilter, Loader2, PlusCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import LoginPage from './login/page';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { isBefore, addDays, addWeeks, addMonths } from 'date-fns';
import { POINTS_MAP, BADGE_THRESHOLDS, updateTaskCompletionStreak } from '@/lib/gamification';
import { CATEGORY_MAP } from '@/lib/types.tsx';
import { cn } from '@/lib/utils';
import { SmartScheduler } from '@/components/smart-scheduler';
import type { SmartSchedulingOutput } from '@/ai/flows/smart-scheduling';
import { ProfileForm } from '@/components/profile-form';

// Helper to schedule a notification
const scheduleNotification = (task: Omit<Task, 'id'>) => {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !task.dueDate) {
    return;
  }

  const now = new Date().getTime();
  const dueDate = task.dueDate.getTime();
  const timeUntilDue = dueDate - now;

  if (timeUntilDue > 0) {
    setTimeout(() => {
      new Notification('Task Reminder', {
        body: `Your task "${task.title}" is due now.`,
        icon: '/favicon.ico', // Optional: you can add an icon
      });
    }, timeUntilDue);
  }
};

export default function Home() {
  const { user, loading, profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [goals, setGoals] = React.useState<Goal[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isSmartSchedulerOpen, setIsSmartSchedulerOpen] = React.useState(false);
  const [taskToEdit, setTaskToEdit] = React.useState<Task | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [priorityFilter, setPriorityFilter] = React.useState<TaskPriority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = React.useState<TaskCategory | 'all'>('all');
  const [showCompleted, setShowCompleted] = React.useState(true);

  const [isProfileFormOpen, setIsProfileFormOpen] = React.useState(false);
  
  React.useEffect(() => {
    // Request notification permission when the component mounts
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  React.useEffect(() => {
    if (!user) {
      setTasks([]);
      setGoals([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', user.uid));
    const tasksUnsub = onSnapshot(tasksQuery, (querySnapshot) => {
      const userTasks: Task[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        userTasks.push({
          id: doc.id,
          ...data,
          dueDate: data.dueDate ? (data.dueDate as Timestamp).toDate() : undefined,
          createdAt: (data.createdAt as Timestamp).toDate(),
          completedAt: data.completedAt ? (data.completedAt as Timestamp).toDate() : undefined,
          category: data.category || 'personal', // Default category
          recurrence: data.recurrence || 'none', // Default recurrence
        } as Task);
      });
      setTasks(userTasks);
      setIsLoading(false);
    });

    const goalsQuery = query(collection(db, 'goals'), where('userId', '==', user.uid));
    const goalsUnsub = onSnapshot(goalsQuery, (querySnapshot) => {
      const userGoals: Goal[] = [];
      querySnapshot.forEach((doc) => {
          const data = doc.data();
          userGoals.push({
              id: doc.id,
              ...data,
              deadline: data.deadline ? (data.deadline as Timestamp).toDate() : undefined,
              createdAt: (data.createdAt as Timestamp).toDate(),
          } as Goal);
      });
      setGoals(userGoals);
    });

    return () => {
      tasksUnsub();
      goalsUnsub();
    };
  }, [user, toast]);


  const handleAddTask = () => {
    setTaskToEdit(null);
    setIsFormOpen(true);
  };
  
  const handleAISuggestion = () => {
    setIsSmartSchedulerOpen(true);
  };
  
  const handleSuggestionSelect = (suggestion: SmartSchedulingOutput) => {
    setIsSmartSchedulerOpen(false);
    // Open the regular task form and pre-fill it with the AI suggestion
    setTaskToEdit(null); // Ensure we're not editing an existing task
    
    // Create a temporary task object to pass to the form
    const suggestedTask: Partial<Task> = {
        title: suggestion.taskTitle,
        description: suggestion.taskDescription,
        dueDate: new Date(suggestion.suggestedTime),
        priority: 'medium', // Default priority
        category: 'personal' // Default category
    };
    
    // We need to set the state that the form reads from.
    // The form reads from `taskToEdit`, so we can set it to our suggested task.
    // Since the form is for a new task, we should ensure `id` is not set.
    setTaskToEdit(suggestedTask as Task);
    setIsFormOpen(true);
  };


  const handleEditTask = (task: Task) => {
    setTaskToEdit(task);
    setIsFormOpen(true);
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
       toast({
        title: 'Success',
        description: 'Task deleted successfully.',
      });
    } catch (error) {
      console.error("Error deleting task: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete the task.',
      });
    }
  };

  const handleToggleComplete = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || !user || !profile) return;
    
    setUpdatingTaskId(taskId);

    try {
        if (task.recurrence !== 'none') {
            // Handle recurring task completion
            await runTransaction(db, async (transaction) => {
                const profileRef = doc(db, 'userProfiles', user.uid);
                const profileSnap = await transaction.get(profileRef);
                if (!profileSnap.exists()) throw new Error("Profile not found");

                const currentProfileData = profileSnap.data();
                const currentProfile: UserProfile = {
                    ...currentProfileData,
                    createdAt: (currentProfileData.createdAt as Timestamp).toDate(),
                    lastLoginDate: currentProfileData.lastLoginDate ? (currentProfileData.lastLoginDate as Timestamp).toDate() : undefined,
                    lastTaskCompletionDate: currentProfileData.lastTaskCompletionDate ? (currentProfileData.lastTaskCompletionDate as Timestamp).toDate() : undefined,
                } as UserProfile;
                
                // Create the next instance of the task
                let nextDueDate: Date | undefined = task.dueDate;
                if (nextDueDate) {
                    switch (task.recurrence) {
                        case 'daily': nextDueDate = addDays(nextDueDate, 1); break;
                        case 'weekly': nextDueDate = addWeeks(nextDueDate, 1); break;
                        case 'monthly': nextDueDate = addMonths(nextDueDate, 1); break;
                    }
                }

                const nextTaskData: Omit<Task, 'id'> = {
                    ...task,
                    dueDate: nextDueDate,
                    completed: false,
                    createdAt: new Date(),
                    completedAt: undefined,
                };
                 const { id, ...restOfNextTask } = nextTaskData;
                 const newTaskRef = doc(collection(db, 'tasks'));
                 transaction.set(newTaskRef, {
                    ...restOfNextTask,
                    createdAt: Timestamp.now(),
                    dueDate: nextDueDate ? Timestamp.fromDate(nextDueDate) : null,
                    completedAt: null,
                 });

                // Delete the old instance
                transaction.delete(doc(db, 'tasks', taskId));
                
                // Update profile for points and streaks
                const points = POINTS_MAP[task.priority];
                const streakResult = updateTaskCompletionStreak(currentProfile, currentProfile.badges, toast);
                
                transaction.update(profileRef, {
                    score: currentProfile.score + points,
                    badges: streakResult.badges,
                    currentStreak: streakResult.currentStreak,
                    longestStreak: streakResult.longestStreak,
                    lastTaskCompletionDate: Timestamp.fromDate(streakResult.lastTaskCompletionDate),
                });
            });

            toast({
                title: 'Habit Completed!',
                description: `Great job! The next one is scheduled.`,
            });

        } else {
            // Handle regular task completion
            const newCompletedStatus = !task.completed;
            await runTransaction(db, async (transaction) => {
                const taskRef = doc(db, 'tasks', taskId);
                const profileRef = doc(db, 'userProfiles', user.uid);

                const currentProfileSnap = await transaction.get(profileRef);
                if (!currentProfileSnap.exists()) throw new Error("Profile does not exist!");
                
                const currentProfileData = currentProfileSnap.data();
                const currentProfile: UserProfile = {
                    ...currentProfileData,
                    createdAt: (currentProfileData.createdAt as Timestamp).toDate(),
                    lastLoginDate: currentProfileData.lastLoginDate ? (currentProfileData.lastLoginDate as Timestamp).toDate() : undefined,
                    lastTaskCompletionDate: currentProfileData.lastTaskCompletionDate ? (currentProfileData.lastTaskCompletionDate as Timestamp).toDate() : undefined,
                } as UserProfile;

                let { score, usedPriorities, usedCategories } = currentProfile;
                let badges = currentProfile.badges || [];
                
                transaction.update(taskRef, { 
                    completed: newCompletedStatus,
                    completedAt: newCompletedStatus ? Timestamp.now() : null,
                });

                const points = POINTS_MAP[task.priority];
                
                if (newCompletedStatus) {
                    const wasOnTime = !task.dueDate || isBefore(new Date(), task.dueDate);
                    
                    if (wasOnTime) score += points;

                    let updatedBadges = [...badges];

                    // --- BADGE LOGIC ---
                    if (!updatedBadges.includes('newbie')) {
                        updatedBadges.push('newbie');
                        toast({ title: 'Badge Unlocked!', description: 'You completed your first task!' });
                    }
                    
                    for (const badge of BADGE_THRESHOLDS) {
                        if (score >= badge.points && !updatedBadges.includes(badge.id)) {
                            updatedBadges.push(badge.id);
                            toast({ title: 'Badge Unlocked!', description: `You've earned the ${badge.id} badge!` });
                        }
                    }

                    // Strategist & Well-rounded badges
                    usedPriorities = [...(usedPriorities || []), task.priority];
                    usedCategories = [...(usedCategories || []), task.category];
                    
                    const uniquePriorities = new Set(usedPriorities);
                    const uniqueCategories = new Set(usedCategories);

                    if (uniquePriorities.size >= 3 && !updatedBadges.includes('strategist')) {
                        updatedBadges.push('strategist');
                        toast({ title: 'Badge Unlocked!', description: `You've earned the "Strategist" badge!`});
                    }
                    if (uniqueCategories.size >= 4 && !updatedBadges.includes('well-rounded')) {
                        updatedBadges.push('well-rounded');
                        toast({ title: 'Badge Unlocked!', description: `You've earned the "Well-Rounded" badge!`});
                    }

                    const streakResult = updateTaskCompletionStreak(currentProfile, updatedBadges, toast);
                    
                    transaction.update(profileRef, { 
                        score,
                        badges: streakResult.badges,
                        currentStreak: streakResult.currentStreak,
                        longestStreak: streakResult.longestStreak,
                        lastTaskCompletionDate: Timestamp.fromDate(streakResult.lastTaskCompletionDate),
                        usedPriorities: Array.from(uniquePriorities),
                        usedCategories: Array.from(uniqueCategories),
                    });

                    if (wasOnTime) {
                        toast({
                            title: 'Task Completed!',
                            description: `On time! You earned ${points} points.`,
                        });
                    } else {
                         toast({
                            variant: 'destructive',
                            title: 'Task Completed Late',
                            description: `You completed the task after the deadline. No points awarded.`,
                        });
                    }
                } else { // Task marked as incomplete
                     const wasOnTime = !task.dueDate || !task.completedAt || isBefore(task.completedAt, task.dueDate);
                     if (wasOnTime) {
                        score -= points;
                        transaction.update(profileRef, { score });
                         toast({
                            title: 'Task Marked Incomplete',
                            description: `You lost ${points} points.`,
                        });
                    }
                }
            });
        }
    } catch (error) {
        console.error("Error toggling task completion: ", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: error instanceof Error ? error.message : 'Failed to update the task. Please try again.',
        });
    } finally {
        setUpdatingTaskId(null);
    }
  };

  const handleSaveTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'completed' | 'userId'>) => {
    if (!user) return;
    
    if (taskData.dueDate) {
        scheduleNotification(taskData as Omit<Task, 'id'>);
    }

    const dataToSave = {
        ...taskData,
        dueDate: taskData.dueDate ? Timestamp.fromDate(taskData.dueDate) : null,
        goalId: taskData.goalId === 'none' ? null : taskData.goalId,
    };

    setIsSaving(true);
    try {
        if (taskToEdit && taskToEdit.id) {
            const taskRef = doc(db, 'tasks', taskToEdit.id);
            await updateDoc(taskRef, dataToSave);
        } else {
            await addDoc(collection(db, 'tasks'), {
                ...dataToSave,
                userId: user.uid,
                completed: false,
                createdAt: Timestamp.now(),
            });
        }
        setIsFormOpen(false);
        setTaskToEdit(null);
        toast({
            title: 'Success',
            description: `Task ${taskToEdit && taskToEdit.id ? 'updated' : 'created'} successfully. ${taskData.dueDate ? 'A reminder has been set.' : ''}`,
        });
    } catch (error) {
        console.error("Error saving task: ", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to save the task.',
        });
        throw error;
    } finally {
        setIsSaving(false);
    }
  };

  const handleSaveProfile = async (data: { name: string; }) => {
    setIsSaving(true);
    try {
      await updateProfile(data);
      toast({
        title: "Success",
        description: "Your profile has been updated.",
      });
      setIsProfileFormOpen(false);
    } catch (error) {
       toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update profile. You may need to sign in again to perform this action.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const goalsMap = React.useMemo(() => {
    return goals.reduce((acc, goal) => {
        acc[goal.id] = goal;
        return acc;
    }, {} as Record<string, Goal>);
  }, [goals]);
  
  const tasksByGoal = React.useMemo(() => {
    return tasks.reduce((acc, task) => {
        if (task.goalId) {
            if (!acc[task.goalId]) {
                acc[task.goalId] = [];
            }
            acc[task.goalId].push(task);
        }
        return acc;
    }, {} as Record<string, Task[]>);
  }, [tasks]);

  const filteredAndSortedItems = React.useMemo(() => {
    const filteredTasks = tasks
      .filter((task) => {
        const priorityMatch = priorityFilter === 'all' || task.priority === priorityFilter;
        const categoryMatch = categoryFilter === 'all' || task.category === categoryFilter;
        const completionMatch = showCompleted || !task.completed;
        const isStandalone = !task.goalId; // Only show standalone tasks
        return priorityMatch && categoryMatch && completionMatch && isStandalone;
      });

    const incompleteGoals = goals.map(goal => {
        const goalTasks = tasksByGoal[goal.id] || [];
        const completedTasks = goalTasks.filter(t => t.completed).length;
        return {
            ...goal,
            isComplete: goalTasks.length > 0 && completedTasks === goalTasks.length
        }
    }).filter(g => !g.isComplete && (showCompleted || !g.isComplete));

    const items: (Task | (Goal & { type: 'goal' }))[] = [
        ...filteredTasks,
        ...incompleteGoals.map(g => ({ ...g, type: 'goal' as const }))
    ];


    return items
      .sort((a, b) => {
        const aDate = 'dueDate' in a ? a.dueDate : ('deadline' in a ? a.deadline : undefined);
        const bDate = 'dueDate' in b ? b.dueDate : ('deadline' in b ? b.deadline : undefined);
        
        const aCompleted = 'completed' in a ? a.completed : ('isComplete' in a ? a.isComplete : false);
        const bCompleted = 'completed' in b ? b.completed : ('isComplete' in b ? b.isComplete : false);

        if (aCompleted && !bCompleted) return 1;
        if (!aCompleted && bCompleted) return -1;
        
        if (aDate && bDate) {
          return aDate.getTime() - bDate.getTime();
        }
        if (aDate) return -1;
        if (bDate) return 1;
        
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
  }, [tasks, goals, tasksByGoal, priorityFilter, categoryFilter, showCompleted]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-background font-body">
      <AppHeader openProfileEditor={() => setIsProfileFormOpen(true)} />
      <main className="flex-1 container mx-auto p-4 sm:p-6 md:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Your Tasks & Goals</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="show-completed">Show Completed</Label>
              <Switch
                id="show-completed"
                checked={showCompleted}
                onCheckedChange={setShowCompleted}
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <ListFilter className="mr-2 h-4 w-4" />
                  Filter
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                    <DropdownMenuLabel>By Priority</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                    value={priorityFilter}
                    onValueChange={(value) => setPriorityFilter(value as TaskPriority | 'all')}
                    >
                    <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="high">High</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="medium">Medium</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="low">Low</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuLabel>By Category</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                    value={categoryFilter}
                    onValueChange={(value) => setCategoryFilter(value as TaskCategory | 'all')}
                    >
                    <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                    {(Object.keys(CATEGORY_MAP) as TaskCategory[]).map(cat => (
                        <DropdownMenuRadioItem key={cat} value={cat}>
                            <div className="flex items-center gap-2">
                                {React.cloneElement(CATEGORY_MAP[cat].icon as React.ReactElement, { className: cn('h-4 w-4', CATEGORY_MAP[cat].color) })}
                                <span>{CATEGORY_MAP[cat].label}</span>
                            </div>
                        </DropdownMenuRadioItem>
                    ))}
                    </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={handleAddTask}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Task
            </Button>
          </div>
        </div>
        
        {isLoading ? (
           <div className="flex items-center justify-center py-24">
             <Loader2 className="h-12 w-12 animate-spin text-primary" />
           </div>
        ) : (
          <TaskList
            items={filteredAndSortedItems}
            goalsMap={goalsMap}
            tasksByGoal={tasksByGoal}
            onEditTask={handleEditTask}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleComplete}
            updatingTaskId={updatingTaskId}
          />
        )}
      </main>
      <TaskForm
        isOpen={isFormOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) {
                setTaskToEdit(null);
            }
            setIsFormOpen(isOpen);
        }}
        onSave={handleSaveTask}
        task={taskToEdit}
        isSaving={isSaving}
        goals={goals}
      />
      <SmartScheduler
        isOpen={isSmartSchedulerOpen}
        onOpenChange={setIsSmartSchedulerOpen}
        taskTitle={taskToEdit?.title || ''}
        onSuggestionSelect={handleSuggestionSelect}
      />
      <ProfileForm
        isOpen={isProfileFormOpen}
        onOpenChange={setIsProfileFormOpen}
        onSave={handleSaveProfile}
        profile={profile}
        isSaving={isSaving}
      />
    </div>
  );
}
