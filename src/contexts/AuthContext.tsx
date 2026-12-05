import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

export interface AppUser {
  username: string;
  role: 'admin' | 'user';
}

interface AuthContextValue {
  user: AppUser | null;
  username: string;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const STORAGE_KEY = 'learn_table_session_user';
const USERS_COLLECTION = 'appUsers';

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`learn-table:${password}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppUser;
        if (parsed?.username) setUser(parsed);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const persistSession = (sessionUser: AppUser) => {
    setUser(sessionUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
  };

  const login = async (rawUsername: string, password: string) => {
    const clean = rawUsername.trim().toLowerCase();
    const ref = doc(db, USERS_COLLECTION, clean);
    const snap = await getDoc(ref);
    const pwHash = await hashPassword(password);

    if (!snap.exists()) {
      // สร้างบัญชีผู้ดูแลเริ่มต้นอัตโนมัติ (admin / admin1234) หากยังไม่มีในฐานข้อมูล
      if (clean === 'admin' && password === 'admin1234') {
        await setDoc(ref, {
          username: 'admin',
          passwordHash: pwHash,
          role: 'admin',
          createdAt: new Date().toISOString(),
        });
        persistSession({ username: 'admin', role: 'admin' });
        return;
      }
      throw new Error('INVALID_CREDENTIALS');
    }

    const data = snap.data() as { username: string; passwordHash: string; role?: 'admin' | 'user' };
    if (data.passwordHash !== pwHash) {
      throw new Error('INVALID_CREDENTIALS');
    }

    persistSession({ username: data.username, role: data.role || 'user' });
  };

  const register = async (rawUsername: string, password: string) => {
    const clean = rawUsername.trim().toLowerCase();
    const ref = doc(db, USERS_COLLECTION, clean);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      throw new Error('USERNAME_EXISTS');
    }
    const pwHash = await hashPassword(password);
    const role: 'admin' | 'user' = clean === 'admin' ? 'admin' : 'user';
    await setDoc(ref, {
      username: clean,
      passwordHash: pwHash,
      role,
      createdAt: new Date().toISOString(),
    });
    persistSession({ username: clean, role });
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{ user, username: user?.username || '', loading, login, register, logout }}
    >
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
