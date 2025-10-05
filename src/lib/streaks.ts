
import { isToday, isYesterday, startOfDay } from 'date-fns';
import type { UserProfile, BadgeId } from './types.tsx';

/**
 * Calculates the new login streak based on the user's profile.
 * This is a PURE function. It does not perform side effects.
 * @param profile The user's current profile data.
 * @returns An object with the potentially updated streak values.
 */
export const updateLoginStreak = (profile: UserProfile): Partial<UserProfile> => {
    let { currentStreak, longestStreak } = profile;
    const { lastLoginDate } = profile;
    const today = startOfDay(new Date());

    const lastLogin = lastLoginDate ? startOfDay(new Date(lastLoginDate)) : null;
    
    // If user has already logged in today, do nothing.
    if (lastLogin && isToday(lastLogin)) {
        return { currentStreak, longestStreak, lastLoginDate };
    }

    if (lastLogin && isYesterday(lastLogin)) {
        // Consecutive login, increment streak
        currentStreak = (currentStreak || 0) + 1;
    } else {
        // Not a consecutive login, so reset to 1
        currentStreak = 1;
    }

    if (currentStreak > (longestStreak || 0)) {
        longestStreak = currentStreak;
    }

    return {
        currentStreak,
        longestStreak,
        lastLoginDate: today, // Return a date object to be converted to Timestamp by the caller
    };
}


/**
 * Calculates the new task completion streak and awards badges.
 * This is a PURE function.
 * @param profile The user's current profile data.
 * @param currentBadges The user's existing badges.
 * @param toast A function to show notifications for unlocked badges.
 * @returns An object with updated streak values and badges.
 */
export const updateTaskCompletionStreak = (
    profile: UserProfile,
    currentBadges: BadgeId[],
    toast: (props: { title: string, description: string }) => void
): { currentStreak: number, longestStreak: number, lastTaskCompletionDate: Date, badges: BadgeId[] } => {
    let { currentStreak, longestStreak } = profile;
    const { lastTaskCompletionDate } = profile;
    const badges = [...currentBadges];
    const today = startOfDay(new Date());

    const lastCompletion = lastTaskCompletionDate ? startOfDay(new Date(lastTaskCompletionDate)) : null;

    let newLastCompletionDate = lastCompletion || today;

    // Only update streak if the last completion was not today
    if (!lastCompletion || !isToday(lastCompletion)) {
        if (lastCompletion && isYesterday(lastCompletion)) {
            // Consecutive day task completion
            currentStreak = (currentStreak || 0) + 1;
        } else {
            // Streak is broken or it's the first task ever.
            currentStreak = 1;
        }

        if (currentStreak > (longestStreak || 0)) {
            longestStreak = currentStreak;
        }
        
        // Award streak-based badges
        if (currentStreak >= 3 && !badges.includes('streaker')) {
            badges.push('streaker');
            toast({ title: 'Badge Unlocked!', description: `You've earned the "Streaker" badge for a 3-day streak!` });
        }
        if (currentStreak >= 7 && !badges.includes('perfect-week')) {
            badges.push('perfect-week');
            toast({ title: 'Badge Unlocked!', description: `You've earned the "Perfect Week" badge for a 7-day streak!` });
        }
        if (currentStreak >= 30 && !badges.includes('untouchable')) {
            badges.push('untouchable');
            toast({ title: 'Badge Unlocked!', description: `You've earned the "Untouchable" badge for a 30-day streak!` });
        }
        
        newLastCompletionDate = today;
    }

    return {
        currentStreak,
        longestStreak,
        lastTaskCompletionDate: newLastCompletionDate, // Return a date object
        badges
    };
}
