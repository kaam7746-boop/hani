/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Award } from 'lucide-react';
import { db } from '../lib/db';
import { safeSessionStorage } from '../lib/safeStorage';
import { auth } from '../lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const creds = db.getAdminCredentials();
    const trimmedInput = username.trim();
    
    // 1. التحقق من حساب المشرف العام (بالبريد الإلكتروني)
    if (trimmedInput === creds.email && password === creds.password) {
      setError('');
      safeSessionStorage.setItem('alhadd_session_user_type', 'admin');
      safeSessionStorage.setItem('alhadd_session_user_name', 'قسم الإحصاء والبيانات');
      safeSessionStorage.setItem('alhadd_session_user_role', 'المشرف العام');
      onLoginSuccess();
      return;
    }

    // 2. التحقق من حسابات المدارس المسجلة (اسم المستخدم الذي ليس بريداً إلكترونياً)
    const schoolLogins = db.getSchoolLogins();
    const matchedLogin = schoolLogins.find(
      (l) => l.username.toLowerCase() === trimmedInput.toLowerCase() && l.password === password
    );

    if (matchedLogin) {
      setError('');
      safeSessionStorage.setItem('alhadd_session_user_type', matchedLogin.accountType || 'school');
      safeSessionStorage.setItem('alhadd_session_user_name', matchedLogin.name);
      safeSessionStorage.setItem('alhadd_session_user_role', matchedLogin.role);
      safeSessionStorage.setItem('alhadd_session_school_id', matchedLogin.schoolId || '');
      safeSessionStorage.setItem('alhadd_session_permissions', JSON.stringify(matchedLogin.permissions || []));
      onLoginSuccess();
    } else {
      setError('خطأ في اسم المستخدم/البريد أو رمز الدخول. يرجى التأكد والمحاولة مرة أخرى.');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError('');
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      if (result.user) {
        const email = result.user.email || '';
        if (email === 'kaam7746@gmail.com') {
          safeSessionStorage.setItem('alhadd_session_user_type', 'admin');
          safeSessionStorage.setItem('alhadd_session_user_name', result.user.displayName || 'قسم الإحصاء والبيانات');
          safeSessionStorage.setItem('alhadd_session_user_role', 'المشرف العام (جوجل)');
          
          // Seed the Cloud database matching local seed values
          await db.seedInitialDataToCloud().catch(console.error);
          await db.syncFromCloud().catch(console.error);
          onLoginSuccess();
        } else {
          // Normal Supervisor mapped on non-admin domains
          safeSessionStorage.setItem('alhadd_session_user_type', 'supervisor');
          safeSessionStorage.setItem('alhadd_session_user_name', result.user.displayName || 'مشرف تربوي');
          safeSessionStorage.setItem('alhadd_session_user_role', 'مراقب سحابي');
          safeSessionStorage.setItem('alhadd_session_permissions', JSON.stringify(['view_reports']));
          
          await db.syncFromCloud().catch(console.error);
          onLoginSuccess();
        }
      }
    } catch (e: any) {
      console.error(e);
      setError('فشل الدخول الذكي عبر جوجل: ' + (e.message || String(e)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden font-sans p-4" dir="rtl">
      {/* Decorative ambient background curves */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-40 -mr-20 -mt-20"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-40 -ml-20 -mb-20"></div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col p-8 relative z-10 transition-all">
        {/* Header and Brand */}
        <div className="flex flex-col items-center text-center pb-6">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner mb-4 border border-emerald-100">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-8 text-center" id="system-title">
            مكتب التربية والتعليم - الحد
          </h1>
          <p className="text-xs font-bold text-emerald-600 mt-1" id="system-subtitle">
            (قسم البيانات والمعلومات)
          </p>
          <div className="h-0.5 w-16 bg-slate-200 mt-4 rounded"></div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-start leading-5">
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">اسم المستخدم أو البريد الإلكتروني:</label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="اسم المستخدم أو البريد الإلكتروني للمسؤول"
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-mono"
                id="login-username"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">رمز الدخول الأساسي:</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••••"
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-10 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all font-mono"
                id="login-password"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-slate-900/10 hover:shadow-slate-900/20 active:scale-[0.98] transition-all text-sm mt-4 cursor-pointer"
            id="login-submit"
          >
            دخول للنظام الإداري الآمن
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200"></div>
          </div>
          <div className="relative flex justify-center text-xs font-bold text-slate-500">
            <span className="bg-white px-3">أو الدخول الآمن الذكي</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 px-4 border border-slate-200 rounded-xl shadow-sm hover:shadow active:scale-[0.98] transition-all text-xs cursor-pointer disabled:opacity-50"
          id="google-login-btn"
        >
          <svg className="w-4 h-4 ml-1 flex-shrink-0" viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 11.99c0 1.77.43 3.44 1.18 4.93l2.85-2.22c-.87-2.6-2.87-4.53-6.16-4.53z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
          </svg>
          <span>تسجيل الدخول الآمن بواسطة Google</span>
        </button>

        <div className="text-center text-[11px] text-slate-500 mt-6 leading-5 font-sans whitespace-pre-line">
          نظام الإحصاء والتقارير المدرسية © 2026{"\n"}
          مكتب التربية والتعليم - مديرية الحد{"\n"}
          هاني الشيخ 739602800
        </div>
      </div>
    </div>
  );
}
