'use client';

import * as React from 'react';
import { getSmartSchedulingSuggestion } from '@/app/actions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import type { SmartSchedulingOutput } from '@/ai/flows/smart-scheduling';
import { Loader2, Wand2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Label } from './ui/label';

interface SmartSchedulerProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  taskTitle: string;
  onSuggestionSelect: (suggestion: SmartSchedulingOutput) => void;
}

export function SmartScheduler({
  isOpen,
  onOpenChange,
  taskTitle,
  onSuggestionSelect,
}: SmartSchedulerProps) {
  const [schedule, setSchedule] = React.useState('');
  const [suggestion, setSuggestion] = React.useState<SmartSchedulingOutput | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const handleGetSuggestion = async () => {
    setIsLoading(true);
    setSuggestion(null);
    try {
      const result = await getSmartSchedulingSuggestion({
        taskDescription: taskTitle, // We can pass the title as the description
        userSchedule: schedule,
      });
      setSuggestion(result);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'An unknown error occurred.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptSuggestion = () => {
    if (suggestion) {
      onSuggestionSelect(suggestion);
    }
  };
  
  React.useEffect(() => {
    if (isOpen) {
        setSuggestion(null);
        setSchedule('');
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            Smart Scheduler
          </DialogTitle>
          <DialogDescription>
            Let our AI generate a task and find the best time for it. You can also provide your current schedule for a more tailored suggestion.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="schedule-input">Your Schedule & Preferences (Optional)</Label>
              <Textarea
                id="schedule-input"
                placeholder="e.g., 'I have meetings from 9-11 AM. I prefer to do focused work in the afternoon. Free on Wednesday after 3 PM.'"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="mt-2"
                rows={4}
              />
            </div>
            <Button onClick={handleGetSuggestion} disabled={isLoading} className="w-full">
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Wand2 className="mr-2 h-4 w-4" />
                )}
                Generate Task & Time
            </Button>

            {suggestion && (
                <Alert className="mt-4 bg-accent/10 border-accent/50">
                    <Wand2 className="h-4 w-4 text-accent" />
                    <AlertTitle>{suggestion.taskTitle}</AlertTitle>
                    <AlertDescription>
                        <p>{suggestion.reasoning}</p>
                    </AlertDescription>
                </Alert>
            )}
        </div>
        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {suggestion && (
            <Button type="button" onClick={handleAcceptSuggestion}>
              Apply Suggestion
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
