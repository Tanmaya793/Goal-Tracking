
'use client';

import * as React from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { AppHeader } from '@/components/app-header';
import type { UserProfile, Badge as BadgeType, BadgeId } from '@/lib/types.tsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Award, Star, Zap, Activity, Loader2, ArrowLeft, Flame, TrendingUp, Target, ShieldCheck, CalendarCheck2, Crown, BrainCircuit, BarChart, Edit, User as UserIcon, Rocket, Gem } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { StatsCard } from '@/components/dashboard/stats-card';
import { format } from 'date-fns';
import { ProfileForm } from '@/components/profile-form';

const allBadges: Record<BadgeId, Omit<BadgeType, 'unlockedAt'>> = {
  newbie: { id: 'newbie', name: 'Newbie', description: 'Complete your first task.', icon: <Star className="h-8 w-8" /> },
  'task-master': { id: 'task-master', name: 'Task Master', description: 'Reach 100 points.', icon: <Award className="h-8 w-8" /> },
  'productivity-pro': { id: 'productivity-pro', name: 'Productivity Pro', description: 'Reach 500 points.', icon: <Zap className="h-8 w-8" /> },
  pioneer: { id: 'pioneer', name: 'Pioneer', description: 'Reach 1000 points.', icon: <Rocket className="h-8 w-8" /> },
  legend: { id: 'legend', name: 'Legend', description: 'Reach 5000 points.', icon: <Gem className="h-8 w-8" /> },
  streaker: { id: 'streaker', name: 'Streaker', description: 'Complete tasks for 3 days in a row.', icon: <Activity className="h-8 w-8" /> },
  'goal-setter': { id: 'goal-setter', name: 'Goal Setter', description: 'Create your first goal.', icon: <Target className="h-8 w-8" /> },
  'goal-crusher': { id: 'goal-crusher', name: 'Goal Crusher', description: 'Complete all sub-tasks for a goal.', icon: <ShieldCheck className="h-8 w-8" /> },
  'perfect-week': { id: 'perfect-week', name: 'Perfect Week', description: 'Maintain a 7-day completion streak.', icon: <CalendarCheck2 className="h-8 w-8" /> },
  untouchable: { id: 'untouchable', name: 'Untouchable', description: 'Maintain a 30-day completion streak.', icon: <Crown className="h-8 w-8" /> },
  strategist: { id: 'strategist', name: 'Strategist', description: 'Use all three priority levels.', icon: <BrainCircuit className="h-8 w-8" /> },
  'well-rounded': { id: 'well-rounded', name: 'Well-Rounded', description: 'Use all four task categories.', icon: <BarChart className="h-8 w-8" /> },
};


export default function GamificationPage() {
  const { user, loading, profile, updateProfile } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoadingProfile, setIsLoadingProfile] = React.useState(true);
  const [isProfileFormOpen, setIsProfileFormOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  React.useEffect(() => {
    if (!user) {
      setIsLoadingProfile(false);
      return;
    };

    setIsLoadingProfile(true);
    const profileRef = doc(db, 'userProfiles', user.uid);
    
    const unsubscribe = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        // No need to set profile state here as the useAuth hook already does it.
      } else {
        // This case should ideally not happen if profile is created on sign up
        console.log("No such profile!");
      }
      setIsLoadingProfile(false);
    }, (error) => {
        console.error("Error fetching profile: ", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not fetch your profile data."
        });
        setIsLoadingProfile(false);
    });

    return () => unsubscribe();
  }, [user, toast]);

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


  const getInitials = (name?: string | null) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[0][0] + parts[parts.length - 1][0];
    }
    return name[0];
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (isLoadingProfile || !profile) {
    return (
      <div className="flex flex-col min-h-screen bg-background font-body">
        <AppHeader openProfileEditor={() => setIsProfileFormOpen(true)} />
        <main className="flex-1 container mx-auto p-4 sm:p-6 md:p-8 flex items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </main>
      </div>
    );
  }


  const nextLevelPoints = Math.ceil(profile.score / 100) * 100 + 100;
  const progressToNextLevel = (profile.score % 100);

  return (
    <>
      <div className="flex flex-col min-h-screen bg-background font-body">
        <AppHeader openProfileEditor={() => setIsProfileFormOpen(true)} />
        <main className="flex-1 container mx-auto p-4 sm:p-6 md:p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-foreground">Your Progress</h1>
          </div>

          <div className="grid gap-8">
            <Card>
              <CardHeader className="flex flex-row items-center gap-4">
                <Avatar className="h-20 w-20 border-4 border-primary">
                  <AvatarImage src={profile.photoURL} />
                  <AvatarFallback className="text-3xl">{getInitials(profile.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <CardTitle className="text-4xl">{profile.name}</CardTitle>
                  <CardDescription>
                    Joined on {format(profile.createdAt, 'PPP')}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <StatsCard title="Total Points" value={profile.score} />
                    <StatsCard title="Current Streak" value={`${profile.currentStreak || 0} days`} variant="success" icon={<Flame />} />
                    <StatsCard title="Longest Streak" value={`${profile.longestStreak || 0} days`} variant="warning" icon={<TrendingUp />} />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-sm">
                    <span>Progress to Next Level</span>
                    <span>{profile.score} / {nextLevelPoints} XP</span>
                  </div>
                  <Progress value={progressToNextLevel} className="h-4" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Badges Earned</CardTitle>
                <CardDescription>Celebrate your achievements!</CardDescription>
              </CardHeader>
              <CardContent>
                <TooltipProvider>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-6">
                    {Object.values(allBadges).map(badge => {
                        const isUnlocked = profile.badges.includes(badge.id);
                        return (
                            <Tooltip key={badge.id}>
                                <TooltipTrigger>
                                     <div className="flex flex-col items-center gap-2">
                                        <div className={cn(
                                            'p-4 rounded-full transition-all',
                                            isUnlocked ? 'bg-accent/20 text-accent animate-glow' : 'bg-muted text-muted-foreground opacity-50'
                                        )}>
                                            {badge.icon}
                                        </div>
                                     </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="font-bold">{badge.name} {isUnlocked ? '(Unlocked)' : '(Locked)'}</p>
                                    <p>{badge.description}</p>
                                </TooltipContent>
                            </Tooltip>
                        )
                    })}
                  </div>
                </TooltipProvider>
              </CardContent>
            </Card>

          </div>
        </main>
      </div>
      <ProfileForm
        isOpen={isProfileFormOpen}
        onOpenChange={setIsProfileFormOpen}
        onSave={handleSaveProfile}
        profile={profile}
        isSaving={isSaving}
      />
    </>
  );
}
