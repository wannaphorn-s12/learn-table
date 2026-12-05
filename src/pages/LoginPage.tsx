import React, { useState } from 'react';
import { CalendarDays, Lock, User, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanUser = username.trim();
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(cleanUser)) {
      setError('ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร และใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข . _ -');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(cleanUser, password);
      } else {
        await register(cleanUser, password);
      }
    } catch (err: unknown) {
      const msg = (err as Error)?.message || '';
      if (msg === 'INVALID_CREDENTIALS') {
        setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
      } else if (msg === 'USERNAME_EXISTS') {
        setError('ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ');
      } else {
        setError(`ไม่สามารถเชื่อมต่อฐานข้อมูลได้ (${msg || 'ตรวจสอบ Firestore Rules'})`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-blue-700 text-white p-6 text-center">
          <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-white/15 flex items-center justify-center">
            <CalendarDays className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">ระบบจัดตารางสอนอัตโนมัติ</h1>
          <p className="text-blue-100 text-sm mt-1">
            วิทยาลัยเทคนิคระยอง • แผนกวิชาเทคโนโลยีสารสนเทศฯ
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
                mode === 'login' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
                mode === 'register' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              สมัครผู้ใช้งานใหม่
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              ชื่อผู้ใช้ (Username)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="เช่น admin หรือ 901001"
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition shadow-sm"
          >
            {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {submitting
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
              ? 'เข้าสู่ระบบ'
              : 'สร้างบัญชีและเข้าสู่ระบบ'}
          </button>

          {mode === 'login' && (
            <p className="text-xs text-center text-slate-500 pt-1">
              บัญชีเริ่มต้นสำหรับทดสอบ: <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono">admin</code> /{' '}
              <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono">admin1234</code>
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
