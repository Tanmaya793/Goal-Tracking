
'use client';

import * as React from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { AppHeader } from '@/components/app-header';
import type { Goal, Task, UserProfile, BadgeId } from '@/lib/types.tsx';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, Target, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { GoalForm } from '@/components/goal-form';
import { GoalCard } from '@/components/goal-card';
import { useRouter } from 'next/navigation';
import { TaskForm } from '@/components/task-form';
import Link from 'next/link';
import { POINTS_MAP, BADGE_THRESHOLDS, updateTaskCompletionStreak, GOAL_COMPLETION_BONUS } from '@/lib/gamification.tsx';

export default function GoalsPage() {
  const { user, loading, profile, fetchProfile } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [goals, setGoals] = React.useState<Goal[]>([]);
  const [tasks, setTasks] = React.useState<Record<string, Task[]>>({});
  const [isLoading, setIsLoading] = React.useState(true);

  const [isGoalFormOpen, setIsGoalFormOpen] = React.useState(false);
  const [isTaskFormOpen, setIsTaskFormOpen] = React.useState(false);

  const [goalToEdit, setGoalToEdit] = React.useState<Goal | null>(null);
  const [taskToEdit, setTaskToEdit] = React.useState<Task | null>(null);
  const [parentGoalId, setParentGoalId] = React.useState<string | null>(null);
  
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  React.useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    };
    
    setIsLoading(true);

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
      setGoals(userGoals.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()));
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching goals: ", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch goals.' });
      setIsLoading(false);
    });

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
            } as Task);
        });

        const tasksByGoal = userTasks.reduce((acc, task) => {
            const goalId = task.goalId || 'unassigned';
            if (!acc[goalId]) {
                acc[goalId] = [];
            }
            acc[goalId].push(task);
            return acc;
        }, {} as Record<string, Task[]>);

        setTasks(tasksByGoal);

    }, (error) => {
        console.error("Error fetching tasks: ", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch sub-tasks.' });
    });


    return () => {
      goalsUnsub();
      tasksUnsub();
    };
  }, [user, toast]);
  

  const handleSaveGoal = async (goalData: Omit<Goal, 'id' | 'userId' | 'createdAt'>) => {
      if (!user || !profile) return;
      setIsSaving(true);
      
      const dataToSave = {
        ...goalData,
        deadline: goalData.deadline ? Timestamp.fromDate(goalData.deadline) : null,
      };

      try {
        if (goalToEdit) {
            const goalRef = doc(db, 'goals', goalToEdit.id);
            await updateDoc(goalRef, dataToSave);
            toast({ title: 'Success', description: 'Goal updated successfully.' });
        } else {
            await addDoc(collection(db, 'goals'), {
                ...dataToSave,
                userId: user.uid,
                createdAt: Timestamp.now(),
            });

            // Award 'goal-setter' badge if it's their first goal
            if (!profile.badges.includes('goal-setter')) {
              const profileRef = doc(db, 'userProfiles', user.uid);
              const newBadges = [...profile.badges, 'goal-setter' as BadgeId];
              await updateDoc(profileRef, { badges: newBadges });
              toast({ title: 'Badge Unlocked!', description: `You've earned the "Goal Setter" badge!`});
            } else {
              toast({ title: 'Success', description: 'Goal created successfully.' });
            }
        }
        setIsGoalFormOpen(false);
        setGoalToEdit(null);
      } catch (error) {
        console.error("Error saving goal:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to save goal.' });
      } finally {
        setIsSaving(false);
      }
  };

  const handleDeleteGoal = async (goalId: string) => {
    try {
        const batch = writeBatch(db);
        const goalRef = doc(db, 'goals', goalId);
        batch.delete(goalRef);

        const associatedTasks = tasks[goalId] || [];
        associatedTasks.forEach(task => {
            const taskRef = doc(db, 'tasks', task.id);
            batch.delete(taskRef);
        });
        
        await batch.commit();

        toast({ title: 'Success', description: 'Goal and all its sub-tasks have been deleted.' });

    } catch (error) {
        console.error("Error deleting goal:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete goal.' });
    }
  };

  const handleSaveTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'completed' | 'userId'>) => {
    if (!user) return;
    
    const dataToSave = {
        ...taskData,
        dueDate: taskData.dueDate ? Timestamp.fromDate(taskData.dueDate) : null,
        goalId: parentGoalId
    }

    setIsSaving(true);
    try {
        if (taskToEdit) {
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
        setIsTaskFormOpen(false);
        setTaskToEdit(null);
        setParentGoalId(null);
        toast({
            title: 'Success',
            description: `Sub-task ${taskToEdit ? 'updated' : 'created'} successfully.`,
        });
    } catch (error) {
        console.error("Error saving task: ", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to save the sub-task.',
        });
        throw error;
    } finally {
        setIsSaving(false);
    }
  };

  const handleToggleTaskComplete = async (taskId: string) => {
     if (!user) return;
     const allTasks = Object.values(tasks).flat();
     const task = allTasks.find(t => t.id === taskId);
     if (!task || !task.goalId) return;

     const newCompletedStatus = !task.completed;

     try {
        await runTransaction(db, async (transaction) => {
            const taskRef = doc(db, 'tasks', taskId);
            const profileRef = doc(db, 'userProfiles', user.uid);
            const profileSnap = await transaction.get(profileRef);

            if (!profileSnap.exists()) {
                throw new Error("Profile does not exist!");
            }
            
            const currentProfile = {
                ...profileSnap.data(),
                createdAt: (profileSnap.data().createdAt as Timestamp).toDate(),
                lastLoginDate: profileSnap.data().lastLoginDate ? (profileSnap.data().lastLoginDate as Timestamp).toDate() : undefined,
                lastTaskCompletionDate: profileSnap.data().lastTaskCompletionDate ? (profileSnap.data().lastTaskCompletionDate as Timestamp).toDate() : undefined,
            } as UserProfile;


            let { score, badges } = currentProfile;
            
            transaction.update(taskRef, {
                completed: newCompletedStatus,
                completedAt: newCompletedStatus ? Timestamp.now() : null,
            });

            const points = POINTS_MAP[task.priority];
            
            if (newCompletedStatus) {
                score += points;
                
                const streakResult = updateTaskCompletionStreak(currentProfile, badges, toast);

                // Check for new point-based badges
                for (const badge of BADGE_THRESHOLDS) {
                    if (score >= badge.points && !streakResult.badges.includes(badge.id)) {
                        streakResult.badges.push(badge.id);
                        toast({ title: 'Badge Unlocked!', description: `You've earned the ${badge.id} badge!` });
                    }
                }
                
                // Check if the whole goal is complete
                const goalTasks = tasks[task.goalId!];
                const allComplete = goalTasks.every(t => t.id === taskId ? newCompletedStatus : t.completed);

                if (allComplete) {
                    score += GOAL_COMPLETION_BONUS;
                    toast({ title: 'Goal Complete!', description: `Awesome! You earned a ${GOAL_COMPLETION_BONUS} point bonus!`});
                    if (!streakResult.badges.includes('goal-crusher')) {
                        streakResult.badges.push('goal-crusher');
                        toast({ title: 'Badge Unlocked!', description: `You've earned the "Goal Crusher" badge!`});
                    }
                }
                 
                toast({ title: 'Sub-task Completed!', description: `You earned ${points} points.`});
                
                 transaction.update(profileRef, {
                    score,
                    badges: streakResult.badges,
                    currentStreak: streakResult.currentStreak,
                    longestStreak: streakResult.longestStreak,
                    lastTaskCompletionDate: streakResult.lastTaskCompletionDate ? Timestamp.fromDate(streakResult.lastTaskCompletionDate) : null,
                });

            } else {
                score -= points;
                toast({ title: 'Sub-task Marked Incomplete', description: `You lost ${points} points.`});
                transaction.update(profileRef, { score });
            }
        });

     } catch (error) {
        console.error("Error toggling task:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to update sub-task.' });
     }
  };

  const handleDeleteTask = async (taskId: string) => {
     try {
        await deleteDoc(doc(db, 'tasks', taskId));
     } catch (error) {
        console.error("Error deleting task:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete sub-task.' });
     }
  };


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
          <h1 className="text-3xl font-bold text-foreground">Your Goals</h1>
          <div className="flex items-center gap-4">
            <Button onClick={() => { setGoalToEdit(null); setIsGoalFormOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Add Goal
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : goals.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/20 bg-muted/40 py-24 text-center">
            <Target className="h-16 w-16 text-muted-foreground/50" />
            <h2 className="mt-6 text-xl font-semibold text-muted-foreground">No goals set yet</h2>
            <p className="mt-2 text-muted-foreground">
              Click the "Add Goal" button to set your first long-term objective.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                tasks={tasks[goal.id] || []}
                onEditGoal={(g) => { setGoalToEdit(g); setIsGoalFormOpen(true); }}
                onDeleteGoal={handleDeleteGoal}
                onAddTask={(goalId) => { setParentGoalId(goalId); setTaskToEdit(null); setIsTaskFormOpen(true); }}
                onEditTask={(task) => { setTaskToEdit(task); setParentGoalId(task.goalId || null); setIsTaskFormOpen(true); }}
                onDeleteTask={handleDeleteTask}
                onToggleTaskComplete={handleToggleTaskComplete}
              />
            ))}
          </div>
        )}
      </main>

      <GoalForm 
        isOpen={isGoalFormOpen}
        onOpenChange={setIsGoalFormOpen}
        onSave={handleSaveGoal}
        goal={goalToEdit}
        isSaving={isSaving}
      />
      
      <TaskForm
        isOpen={isTaskFormOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) {
                setTaskToEdit(null);
                setParentGoalId(null);
            }
            setIsTaskFormOpen(isOpen);
        }}
        onSave={handleSaveTask}
        task={taskToEdit}
        isSaving={isSaving}
        isSubTask={true}
      />
    </div>
  );
}
