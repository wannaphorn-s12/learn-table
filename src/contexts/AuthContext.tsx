import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../firebase/config';

const USERNAME_DOMAIN = '@learntable.local';

export function toAuthEmail(username: string): string {
  const clean = username.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  return `${clean}${USERNAME_DOMAIN}`;
}

export function displayUsername(email: string | null | undefined): string {
  if (!email) return '';
  return email.endsWith(USERNAME_DOMAIN) ? email.slice(0, -USERNAME_DOMAIN.length) : email;
}

interface AuthContextValue {
  user: User | null;
  username: string;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (username: string, password: string) => {
    await signInWithEmailAndPassword(auth, toAuthEmail(username), password);
  };

  const register = async (username: string, password: string) => {
    await createUserWithEmailAndPassword(auth, toAuthEmail(username), password);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const username = displayUsername(user?.email);

  return (
    <AuthContext.Provider value={{ user, username, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
