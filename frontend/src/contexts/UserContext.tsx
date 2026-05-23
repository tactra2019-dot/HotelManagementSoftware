import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { userService } from '../services/api';
import {
  clearAuthStorage,
  clearStaleProfileStorage,
  CurrentUser,
  getAuthToken,
  getStoredCurrentUser,
  hasStoredUserMismatch,
  normalizeCurrentUser,
  persistCurrentUser,
} from '../utils/authStorage';

interface UserProfile {
  id: number | null;
  username: string;
  email: string;
  name: string;
  role: string;
  avatarUrl: string;
  dateOfBirth: string | null;
  phoneNumber: string | null;
  identityNumber: string | null;
  address: string | null;
}

interface UserContextType {
  currentUser: CurrentUser | null;
  profile: UserProfile;
  isProfileLoading: boolean;
  setAuthenticatedUser: (user: CurrentUser) => void;
  refreshCurrentUser: () => Promise<CurrentUser | null>;
  clearCurrentUser: () => void;
}

const emptyProfile: UserProfile = {
  id: null,
  username: '',
  email: '',
  name: '',
  role: '',
  avatarUrl: '',
  dateOfBirth: null,
  phoneNumber: null,
  identityNumber: null,
  address: null,
};

const UserContext = createContext<UserContextType | undefined>(undefined);

const extractUserFromPayload = (payload: any) => {
  return normalizeCurrentUser(payload?.user ?? payload?.data ?? payload);
};

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => getStoredCurrentUser());
  const [isProfileLoading, setIsProfileLoading] = useState(() => Boolean(getAuthToken()));

  const setAuthenticatedUser = useCallback((user: CurrentUser) => {
    persistCurrentUser(user);
    setCurrentUser(user);
  }, []);

  const clearCurrentUser = useCallback(() => {
    clearAuthStorage();
    setCurrentUser(null);
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      clearStaleProfileStorage();
      setCurrentUser(null);
      setIsProfileLoading(false);
      return null;
    }

    setIsProfileLoading(true);
    try {
      const payload = await userService.getMe();
      const user = extractUserFromPayload(payload);
      if (!user) {
        throw new Error('Current user response was invalid');
      }

      if (hasStoredUserMismatch(user)) {
        clearStaleProfileStorage();
      }

      persistCurrentUser(user);
      setCurrentUser(user);
      return user;
    } catch (error) {
      console.error('Failed to refresh current user', error);
      clearAuthStorage();
      setCurrentUser(null);
      return null;
    } finally {
      setIsProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCurrentUser();
  }, [refreshCurrentUser]);

  const profile = useMemo<UserProfile>(() => {
    if (!currentUser) {
      return emptyProfile;
    }

    return {
      id: currentUser.id,
      username: currentUser.username,
      email: currentUser.email,
      name: currentUser.fullName || currentUser.username,
      role: currentUser.role,
      avatarUrl: currentUser.avatar,
      dateOfBirth: currentUser.dateOfBirth,
      phoneNumber: currentUser.phoneNumber,
      identityNumber: currentUser.identityNumber,
      address: currentUser.address,
    };
  }, [currentUser]);

  return (
    <UserContext.Provider value={{ currentUser, profile, isProfileLoading, setAuthenticatedUser, refreshCurrentUser, clearCurrentUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
