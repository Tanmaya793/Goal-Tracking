
'use client';

import * as React from 'react';
import {
  onAuthStateChanged,
  type User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignout,
  updateProfile as firebaseUpdateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc, Timestamp, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { LoginFormData, RegisterFormData } from '@/app/login/page';
import type { UserProfile } from '@/lib/types.tsx';
import { updateLoginStreak } from '@/lib/streaks';


interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (data: LoginFormData) => Promise<void>;
  signUp: (data: RegisterFormData) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: { name: string; }) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  // This is a dummy fetchProfile to satisfy components that call it.
  // The onSnapshot listener is the source of truth for the profile.
  const fetchProfile = React.useCallback(async () => {
    // The onSnapshot listener in the useEffect below handles profile fetching.
    // This function can be a no-op as the profile state is always kept up-to-date.
    return Promise.resolve();
  }, []);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      if (user) {
        const profileRef = doc(db, 'userProfiles', user.uid);
        const unsubProfile = onSnapshot(profileRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setProfile({
                    ...data,
                    createdAt: (data.createdAt as Timestamp).toDate(),
                    lastLoginDate: data.lastLoginDate ? (data.lastLoginDate as Timestamp).toDate() : undefined,
                    lastTaskCompletionDate: data.lastTaskCompletionDate ? (data.lastTaskCompletionDate as Timestamp).toDate() : undefined,
                } as UserProfile);
            }
            setLoading(false);
        }, (error) => {
            console.error("Error with profile snapshot listener: ", error);
            setLoading(false);
        });
        return () => unsubProfile();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const signIn = async (data: LoginFormData) => {
    const userCredential = await signInWithEmailAndPassword(auth, data.email, data.password);
    const loggedInUser = userCredential.user;

    if(loggedInUser) {
        const profileRef = doc(db, 'userProfiles', loggedInUser.uid);
        try {
            await runTransaction(db, async (transaction) => {
                const profileSnap = await transaction.get(profileRef);
                if (!profileSnap.exists()) {
                    // Profile might not be created yet if sign-in is rapid after sign-up
                    console.error("Profile document not found during sign-in transaction.");
                    return;
                }
                
                // Important: Convert Timestamps to Dates for pure function
                const currentProfileData = profileSnap.data();
                const currentProfile: UserProfile = {
                    ...currentProfileData,
                     createdAt: (currentProfileData.createdAt as Timestamp).toDate(),
                     lastLoginDate: currentProfileData.lastLoginDate ? (currentProfileData.lastLoginDate as Timestamp).toDate() : undefined,
                     lastTaskCompletionDate: currentProfileData.lastTaskCompletionDate ? (currentProfileData.lastTaskCompletionDate as Timestamp).toDate() : undefined,
                } as UserProfile;
                
                const streakData = updateLoginStreak(currentProfile);
                
                // Only update if the last login date is changing
                if (streakData.lastLoginDate && (!currentProfile.lastLoginDate || streakData.lastLoginDate.getTime() !== currentProfile.lastLoginDate.getTime())) {
                    transaction.update(profileRef, {
                        ...streakData,
                        // Convert Date back to Firestore Timestamp for writing
                        lastLoginDate: Timestamp.fromDate(streakData.lastLoginDate),
                    });
                }
            });
        } catch (error) {
            console.error("Error updating login streak:", error);
            // Don't block login if streak update fails, but log it.
        }
    }
  };

  const signUp = async (data: RegisterFormData) => {
    const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
    const newUser = userCredential.user;

    await firebaseUpdateProfile(newUser, {
        displayName: data.name,
    });
    
    const profileRef = doc(db, 'userProfiles', newUser.uid);
    
    const now = new Date();
    
    const newProfileForDb = {
        userId: newUser.uid,
        name: data.name,
        email: data.email,
        photoURL: newUser.photoURL || null,
        score: 0,
        badges: [],
        createdAt: Timestamp.fromDate(now),
        currentStreak: 1, 
        longestStreak: 1,
        lastLoginDate: Timestamp.fromDate(now),
        lastTaskCompletionDate: null,
        usedPriorities: [],
        usedCategories: [],
    };
    
    await setDoc(profileRef, newProfileForDb);
  };

  const signOut = async () => {
    await firebaseSignout(auth);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }

  const updateProfile = async (data: { name: string; }) => {
    if (!user) throw new Error("You must be logged in to update your profile.");

    const updates: { [key: string]: any } = {};

    // Update Firebase Auth profile
    if (data.name && data.name !== user.displayName) {
        await firebaseUpdateProfile(user, { displayName: data.name });
        updates.name = data.name;
    }

    // Update Firestore profile document if there are changes
    if (Object.keys(updates).length > 0) {
        const profileRef = doc(db, 'userProfiles', user.uid);
        await updateDoc(profileRef, updates);
    }
    
    // Manually update local user object to reflect change immediately
    setUser(auth.currentUser);
  };

  const value = {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    sendPasswordReset,
    fetchProfile,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
