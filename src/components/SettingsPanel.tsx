/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { db } from '../lib/db';
import { Save, ShieldAlert, Key, CloudLightning, RefreshCw, Upload, Download, CheckCircle2, Lock, Cloud, Sparkles, Check } from 'lucide-react';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

interface SettingsPanelProps {
  onRefreshData: () => void;
}

export default function SettingsPanel({ onRefreshData }: SettingsPanelProps) {
  const [adminEmail, setAdminEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [emailSuccess, setEmailSuccess] = useState(false);
  const [passSuccess, setPassSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupSuccess, setBackupSuccess] = useState('');

  // Firebase auth and sync states
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  // تهيئة المدخلات بالبريد الحالي عند التحميل ومراقبة الدخول السحابي
  React.useEffect(() => {
    const creds = db.getAdminCredentials();
    setAdminEmail(creds.email);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail.trim()) return;

    const creds = db.getAdminCredentials();
    db.updateAdminCredentials(adminEmail.trim(), creds.password);
    
    setEmailSuccess(true);
    onRefreshData();
    setTimeout(() => setEmailSuccess(false), 4000);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setErrorMsg('الرجاء إدخال رمز الدخول الجديد.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('رمز الدخول الجديد والتأكيد غير متطابقين، يرجى المحاولة مرة أخرى.');
      return;
    }

    const creds = db.getAdminCredentials();
    db.updateAdminCredentials(creds.email, newPassword);
    
    setNewPassword('');
    setConfirmPassword('');
    setErrorMsg('');
    setPassSuccess(true);
    onRefreshData();
    setTimeout(() => setPassSuccess(false), 4000);
  };

  // تصدير نسخة احتياطية كاملة لقاعدة بيانات مكتب الحد كملف مقروء خارجي JSON
  const handleDownloadBackup = () => {
    try {
      const dataStr = db.getCompleteData();
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `نسخة_احتياطية_مكتب_تربية_الحد_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      setBackupSuccess('تم تصدير وحفظ كشف النسخة الاحتياطية على جهازك كملف JSON بنجاح.');
      setTimeout(() => setBackupSuccess(''), 5000);
    } catch (e) {
      setErrorMsg('خطأ أثناء توليد وحفظ كشف النسخ الاحتياطي.');
    }
  };

  // استعادة قاعدة بيانات مكتب الحد بالكامل من ملف خارجي مرفوع
  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.readAsText(files[0], "UTF-8");
    fileReader.onload = (event) => {
      try {
        const textStr = event.target?.result as string;
        const success = db.restoreCompleteData(textStr);
        if (success) {
          setBackupSuccess('تم استعادة وتثبيت قاعدة بيانات المدارس وملفات الأرشفة بنجاح، يرجى إعادة تنشيط الواجهة.');
          onRefreshData();
          setTimeout(() => {
            setBackupSuccess('');
            window.location.reload(); // إعادة تدوير الصفحة لطلب تسجيل الدخول الجديد ومطابقة التحديثات
          }, 4000);
        } else {
          setErrorMsg('بنية الملف المرفوع غير صالحة لتجهيز بيانات مكتب تربية الحد. يرجى مراجعة محتواه.');
        }
      } catch (err) {
        setErrorMsg('فشل قراءة الملف المرفوع، قد يكون تالفاً أو لا يتضمن تركيبة بيانات ملائمة.');
      }
    };
  };

  const triggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleManualCloudSync = async () => {
    if (!firebaseUser) return;
    try {
      setSyncing(true);
      setSyncMsg('');
      const syncSuccess = await db.syncFromCloud();
      if (syncSuccess) {
        setSyncMsg('تم سحب وتحديث كافة بيانات مدارس الحد من مخزن Firestore بنجاح!');
        onRefreshData();
      } else {
        setSyncMsg('سجل الغيمة غير مكتمل أو لم نصل للمخزن السحابي. جاري تهيئة ورفع البيانات المحلية حالياً...');
        await db.seedInitialDataToCloud();
        setSyncMsg('تم تهيئة وتأمين البيانات وتصديرها بنجاح إلى قاعدة البيانات السحابية!');
        onRefreshData();
      }
    } catch (e: any) {
      setSyncMsg('حدث خطأ أثناء الاتصال أو تحديث السحابة: ' + (e.message || String(e)));
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(''), 5500);
    }
  };

  return (
    <div className="space-y-6 text-right animate-fade-in" dir="rtl">
      
      {/* Upper Brand */}
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">إعدادات النظام وإدارة الحساب والبيانات</h2>
        <p className="text-xs text-slate-500 mt-1">تعديل بيانات الدخول الخاصة بمشرف مكتب التربية بالحد وتصدير أو استعادة كشوفات الأمان للقرى.</p>
      </div>

      {/* Firebase Cloud Sync Status Card */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-900 rounded-3xl p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 left-0 translate-x-[-10%] translate-y-[-10%] opacity-10 pointer-events-none">
          <Cloud className="w-64 h-64 text-indigo-400" />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 subpixel-antialiased">
            <span className="inline-flex items-center gap-1 bg-indigo-500/20 text-indigo-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-indigo-400/30">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              <span>ميزة التخزين السحابي الفعالة</span>
            </span>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Cloud className="w-5 h-5 text-indigo-300" />
              <span>قاعدة بيانات Google Firestore الحية (europe-west2)</span>
            </h3>
            <p className="text-[11px] text-indigo-200 leading-5 max-w-xl">
              تم ربط هذا النظام بنجاح بقاعدة البيانات السحابية الآمنة لمدارس مكتب الحد. يتم مزامنة كشوف المعلمين، أرشيف المعلمين، الحركة الطلابية، وحسابات الدخول تلقائياً لتمكين المدارس من تسجيل الدخول والمزامنة.
            </p>
          </div>

          <div className="flex-shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                onClick={handleManualCloudSync}
                disabled={syncing}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs py-2.5 px-5 rounded-2xl shadow-sm hover:shadow active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                id="cloud-sync-btn-settings"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'جاري المزامنة...' : 'مزامنة السحابة اليدوية الآن'}</span>
              </button>
            ) : (
              <div className="bg-white/10 border border-white/10 px-4 py-3 rounded-2xl text-center md:text-right">
                <span className="text-[10px] text-slate-300 block mb-1 font-bold">بانتظار تسجيل دخول سحابي</span>
                <span className="text-[11px] text-indigo-200 bg-indigo-900/45 px-2 py-1 rounded-lg">يرجى تسجيل الدخول عبر Google للوصول للإحصائيات السحابية</span>
              </div>
            )}
          </div>
        </div>

        {firebaseUser && (
          <div className="mt-4 pt-4 border-t border-indigo-900/30 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-indigo-200 relative z-10">
            <div className="space-y-1">
              <span className="text-indigo-400 block text-[10px] font-bold">الحساب السحابي النشط:</span>
              <span className="font-mono text-white select-all">{firebaseUser.email}</span>
            </div>
            <div className="space-y-1">
              <span className="text-indigo-400 block text-[10px] font-bold">معرف الهوية السحابية الوحيد (UID):</span>
              <span className="font-mono text-white bg-slate-950/30 px-2 py-0.5 rounded select-all block break-all truncate text-[10px]">{firebaseUser.uid}</span>
            </div>
          </div>
        )}

        {syncMsg && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl text-[11px] flex items-center gap-1.5 font-bold relative z-10 animate-fade-in">
            <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span>{syncMsg}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Module 1: Profile and Email modification */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 text-xs">
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1 border-b border-slate-100 pb-2">
            <Key className="w-4 h-4 text-emerald-600" />
            <span>تحديث البريد الإلكتروني للمسؤول</span>
          </h3>

          {emailSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl font-bold">
              تم تحديث البريد الإلكتروني للمشرف بنجاح.
            </div>
          )}

          <form onSubmit={handleUpdateEmail} className="space-y-3.5">
            <div className="space-y-1">
              <label className="font-bold text-slate-700">البريد الإلكتروني الحالي / الجديد:</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="kaam7746@gmail.com"
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-emerald-550 focus:bg-white font-mono"
                id="settings-email-input"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-5 rounded-xl text-xs transition cursor-pointer"
                id="update-email-submit"
              >
                <Save className="w-3.5 h-3.5" />
                <span>حفظ البريد المعتمد</span>
              </button>
            </div>
          </form>

          {/* Module 2: Password Update */}
          <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1 border-b border-slate-100 pt-4 pb-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            <span>تغيير رمز الدخول (كلمة المرور الآمنة)</span>
          </h3>

          {passSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl font-bold">
              تم تعديل رمز الدخول الإداري بنجاح. يرجى استخدام الرمز الجديد عند تسجيل دخولك المقبل.
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl leading-5">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">رمز الدخول الجديد:</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="الرمز السري الجديد"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-201 rounded-xl py-2 px-3 font-mono"
                  id="settings-pass-input"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">تأكيد رمز الدخول:</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة الرمز الجديد"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-201 rounded-xl py-2 px-3 font-mono"
                  id="settings-confirm-pass-input"
                />
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400">
              تنبيه: يتوجب الاحتفاظ برمز الدخول جيداً في مكان آمن، والرمز الافتراضي المخول للبدء هو <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-indigo-700 font-bold">739602800</span>.
            </p>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-5 rounded-xl text-xs transition cursor-pointer"
                id="update-password-submit"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تعديل رمز المرور والولوج</span>
              </button>
            </div>
          </form>
        </div>

        {/* Module 3: Database JSON Backup and Restore - Absolute safety */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5 text-xs">
          <h3 className="font-extrabold text-indigo-950 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <CloudLightning className="w-4 h-4 text-amber-500" />
            <span>الأرشفة والأمان واستعادة السجلات (النسخ الاحتياطي)</span>
          </h3>

          {backupSuccess && (
            <div className="p-3.5 bg-indigo-50 border border-indigo-200 text-indigo-900 rounded-xl flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              <span>{backupSuccess}</span>
            </div>
          )}

          <p className="text-slate-650 leading-5">
            نحن نعتمد نظام إدارة قواعد بيانات <strong>Offline-First عالي الأمان</strong> يتم تشغيله وحفظه بخصوصية تامة داخل متصفح جهازك الإداري. لحماية وإرسال بياناتك بين الأجهزة أو لرفعها لمركز التحكم، يمكنك تنزيل كشف النظام بالكامل واستعادته بأمان.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Download panel card */}
            <div className="border border-slate-150 rounded-xl p-4 space-y-3 bg-slate-50/55 text-center">
              <Download className="w-8 h-8 mx-auto text-emerald-600" />
              <div>
                <span className="font-extrabold block text-slate-850 text-xs">تنزيل نسخة الملف الاحتياطي للقرى</span>
                <span className="text-[10px] text-slate-400 mt-1 block leading-4">تحميل ملف الحفظ الموحد (.json) لكافة المدارس والموظفين والأرشفة.</span>
              </div>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl text-[11px] transition cursor-pointer"
                id="download-backup-json"
              >
                تحميل السجل الاحتياطي الآن
              </button>
            </div>

            {/* Upload panel card */}
            <div className="border border-slate-150 rounded-xl p-4 space-y-3 bg-slate-50/55 text-center">
              <Upload className="w-8 h-8 mx-auto text-indigo-600" />
              <div>
                <span className="font-extrabold block text-slate-850 text-xs">استعادة كشف السجل والمحفوظات</span>
                <span className="text-[10px] text-slate-400 mt-1 block leading-4">رفع ملف النسخ الاحتياطي لاستبدال وتثبيت المحتويات السابقة بالكامل.</span>
              </div>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleUploadBackup}
                accept=".json"
                className="hidden"
                id="upload-backup-file-input"
              />
              <button
                type="button"
                onClick={triggerUploadClick}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-xl text-[11px] transition cursor-pointer"
                id="upload-backup-json-btn"
              >
                اختر ملف الـ Backup
              </button>
            </div>
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200 text-amber-900 rounded-xl flex items-start gap-2 max-w-lg leading-4">
            <ShieldAlert className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[11px] mb-0.5">تحذير أمني هام عند الاستعادة:</strong>
              سيؤدي استعادة أي ملف احتياطي مرفوع إلى تنظيف وحذف قاعدة البيانات الماثلة حالياً بالمتصفح، وإحلال الكشوفات والمحفوظات داخل الملف المرفوع مكانها فوراً بما في ذلك كشوف المعلمين والطلاب وحساب الدخول.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
