/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, Award } from 'lucide-react';
import { db } from '../lib/db';
import { safeSessionStorage } from '../lib/safeStorage';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-8" id="system-title">
            مكتب التربية والتعليم - الحد
          </h1>
          <p className="text-sm font-medium text-emerald-600 mt-1" id="system-subtitle">
            قسم البيانات والمعلومات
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

        <div className="text-center text-[11px] text-slate-500 mt-6 leading-5 font-sans whitespace-pre-line">
          نظام الإحصاء والتقارير المدرسية © 2026{"\n"}
          مكتب التربية والتعليم - مديرية الحد{"\n"}
          هاني الشيخ 739602800
        </div>
      </div>
    </div>
  );
}
