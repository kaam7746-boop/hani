/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { School, SchoolLogin } from '../types';
import { db } from '../lib/db';
import { 
  Users, 
  Plus, 
  Trash2, 
  Edit2, 
  Phone, 
  User, 
  Key, 
  ShieldCheck, 
  AlertCircle, 
  Search, 
  School as SchoolIcon, 
  X, 
  CheckCircle2,
  Lock,
  UserCheck,
  Check,
  ToggleRight
} from 'lucide-react';

interface SchoolLoginsManagerProps {
  schools: School[];
  onRefreshData: () => void;
}

// قائمة الصلاحيات الشائعة للمشرفين لمقارنتها لاحقاً
export const PERMISSIONS_MAP = [
  { id: 'view_reports', title: 'رصد وعرض الإحصائيات العامة', desc: 'استعراض اللوحة والمؤشرات دون تعديل' },
  { id: 'edit_staffing', title: 'إدارة وتعديل القوى الوظيفية', desc: 'مراجعة وتعديل المعلمين والكوادر الإدارية' },
  { id: 'edit_students', title: 'أرشفة وتعديل الحركة الطلابية', desc: 'إدخال ومراجعة المخرجات الشهرية وحفظ الأرشيف' },
  { id: 'send_sms', title: 'بث وإرسال التعميمات والرسائل SMS', desc: 'إرسال التنبيهات وإدماج واتساب مع المدارس' },
  { id: 'manage_accounts', title: 'تسجيل حسابات الدخول والمدارس', desc: 'صلاحية تعديل وإضافة الحسابات وتحديث المدخلات' },
];

export default function SchoolLoginsManager({ schools, onRefreshData }: SchoolLoginsManagerProps) {
  // الحسابات المخزنة حالياً
  const [logins, setLogins] = useState<SchoolLogin[]>(() => db.getSchoolLogins());
  const [searchTerm, setSearchTerm] = useState('');

  // تفاصيل النموذج (Form) للإضافة أو التحرير
  const [isEditing, setIsEditing] = useState<string | null>(null); // يحمل id الحساب الجاري تعديله، أو null للإضافة
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [associatedSchoolId, setAssociatedSchoolId] = useState('');
  
  // حقول رتب الحساب والصلاحيات الجديدة
  const [accountType, setAccountType] = useState<'school' | 'supervisor'>('school');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // رسائل التنبيه والنجاح
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showForm, setShowForm] = useState(false);

  const refreshLogins = () => {
    const updated = db.getSchoolLogins();
    setLogins(updated);
    onRefreshData();
  };

  const handleResetForm = () => {
    setIsEditing(null);
    setName('');
    setRole('');
    setPhone('');
    setUsername('');
    setPassword('');
    setAssociatedSchoolId('');
    setAccountType('school');
    setSelectedPermissions([]);
    setErrorMsg('');
  };

  const handleToggleForm = () => {
    handleResetForm();
    setShowForm(!showForm);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // تحقق من المتطلبات الأساسية
    if (!name.trim()) {
      setErrorMsg('الرجاء إدخال الاسم كاملاً.');
      return;
    }
    if (!role.trim()) {
      setErrorMsg('الرجاء إدخال الصفة أو المسمى الوظيفي.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('الرجاء إدخال رقم الهاتف للتواصل.');
      return;
    }
    if (!username.trim()) {
      setErrorMsg('الرجاء تحديد اسم مستخدم فريد.');
      return;
    }

    // الشرط الحاسم: اسم المستخدم لا يكون بريد إلكتروني
    const usernameTrimmed = username.trim().toLowerCase();
    if (usernameTrimmed.includes('@') || usernameTrimmed.includes('.')) {
      setErrorMsg('يجب ألا يكون اسم المستخدم بريداً إلكترونياً (تجنب استخدام رمز @ أو النقطة). يرجى إدخال اسم مستخدم نصي مبسط.');
      return;
    }

    // التحقق من تكرار اسم مستخدم آخر في بقية السجلات
    const duplicated = logins.some(
      (l) => l.username.toLowerCase() === usernameTrimmed && l.id !== isEditing
    );
    if (duplicated) {
      setErrorMsg('اسم المستخدم هذا مستخدم بالفعل لحساب آخر. يرجى اختيار اسم مستخدم فريد.');
      return;
    }

    if (!password.trim() || password.length < 4) {
      setErrorMsg('الرجاء كتابة كلمة مرور آمنة لا تقل عن 4 خانات.');
      return;
    }

    // إذا كان نوع الحساب مشرفاً، يجب تحديد صلاحية واحدة على الأقل لكي لا يبقى الحساب خالياً
    if (accountType === 'supervisor' && selectedPermissions.length === 0) {
      setErrorMsg('يرجى تحديد صلاحية واحدة على الأقل للمشرف المضاف لتمكينه من أداء المهام الموكلة إليه.');
      return;
    }

    const loginPayload = {
      name: name.trim(),
      role: role.trim(),
      phone: phone.trim(),
      username: usernameTrimmed,
      password: password.trim(),
      schoolId: accountType === 'school' ? (associatedSchoolId || undefined) : undefined,
      accountType: accountType,
      permissions: accountType === 'supervisor' ? selectedPermissions : []
    };

    if (isEditing) {
      // تعديل الحساب القائم
      const success = db.updateSchoolLogin(isEditing, loginPayload);
      if (success) {
        setSuccessMsg('تم تحديث بيانات حساب الدخول والصلاحيات بنجاح.');
        setIsEditing(null);
        setShowForm(false);
        handleResetForm();
        refreshLogins();
      } else {
        setErrorMsg('حدث خطأ أثناء محاولة تحديث بيانات الحساب.');
      }
    } else {
      // إضافة حساب جديد
      db.saveSchoolLogin(loginPayload);
      setSuccessMsg('تم تسجيل حساب الدخول وإصدار الاعتماد بنجاح وتوثيق الرتبة.');
      setShowForm(false);
      handleResetForm();
      refreshLogins();
    }

    setTimeout(() => {
      setSuccessMsg('');
    }, 4000);
  };

  const handleStartEdit = (login: SchoolLogin) => {
    setIsEditing(login.id);
    setName(login.name);
    setRole(login.role);
    setPhone(login.phone);
    setUsername(login.username);
    setPassword(login.password);
    setAssociatedSchoolId(login.schoolId || '');
    setAccountType(login.accountType || 'school');
    setSelectedPermissions(login.permissions || []);
    setShowForm(true);
    setErrorMsg('');
    // التمرير لأعلى النموذج تلقائياً
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: string, name: string) => {
    const isConfirmed = window.confirm(`هل أنت متأكد من رغبتك في إلغاء وحذف كشف دخول الموظف/المشرف: (${name})؟ لن يتمكن من تسجيل الدخول بعدها.`);
    if (isConfirmed) {
      db.deleteSchoolLogin(id);
      setSuccessMsg(`تم حذف وإلغاء حساب الدخول لـ ${name} بنجاح.`);
      refreshLogins();
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  const filteredLogins = logins.filter(
    (l) =>
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l.accountType && l.accountType.includes(searchTerm)) ||
      l.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6 text-right animate-fade-in" dir="rtl">
      
      {/* Title Header */}
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ToggleRight className="w-5 h-5 text-emerald-600" />
            <span>نظام تسجيل وإدارة الحسابات وصلاحيات المشرفين</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تسجيل واعتماد الموظفين، إضافتهم كمدراء مدارس، أو ترقيتهم كمشرفين محليين للرقابة على الحركة الإحصائية في مديرية الحد.
          </p>
        </div>
        
        <button
          onClick={handleToggleForm}
          className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 font-bold text-white py-2.5 px-5 rounded-xl active:scale-95 transition-all text-xs cursor-pointer shadow-sm shadow-emerald-600/10"
          id="toggle-add-login-form"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'إلغاء التعبئة' : 'إيداع حساب جديد / مشرف جديد'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-5 h-4.5 text-emerald-500 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Account registration form */}
      {showForm && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-md transition-all">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5 pb-3 border-b border-slate-100 mb-5">
            <Lock className="w-4 h-4 text-emerald-600" />
            <span>{isEditing ? 'تعديل بيانات حساب الدخول والصلاحيات' : 'استمارة إنشاء حساب ومنحه صلاحية إدارية'}</span>
          </h3>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start gap-2 mb-5 leading-5">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* Account type selection (School vs Supervisor) */}
              <div className="space-y-1.5 md:col-span-2 lg:col-span-3 pb-2 border-b border-slate-100">
                <label className="text-xs font-bold text-slate-800 block mb-1">حدد رتبة ومستوى صلاحيات الحساب:</label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="flex items-start gap-3 cursor-pointer text-xs bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl p-3 flex-1 select-none transition-colors">
                    <input
                      type="radio"
                      name="accountType"
                      value="school"
                      checked={accountType === 'school'}
                      onChange={() => setAccountType('school')}
                      className="mt-0.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-slate-900 block font-bold">حساب مدرسة / منسوب مباشر</span>
                      <span className="text-slate-500 text-[10px] block font-normal mt-0.5">يرتبط بمدرسة واحدة فقط مسموح له بإدخال وتحديث القوى الوظيفية وطلابها.</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer text-xs bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl p-3 flex-1 select-none transition-colors">
                    <input
                      type="radio"
                      name="accountType"
                      value="supervisor"
                      checked={accountType === 'supervisor'}
                      onChange={() => setAccountType('supervisor')}
                      className="mt-0.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="text-indigo-950 block font-bold">مشرف مخصص وصلاحيات محددة بمكتب التربية بالحد</span>
                      <span className="text-slate-500 text-[10px] block font-normal mt-0.5">يمكن إسناد صلاحيات رقابة فنية، رصد إحصاء، بث رسائل SMS أو التحكم الإداري به.</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755 block">الاسم الكامل للمستخدم: <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أ. يحيى ناصر الحداد"
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Role */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755 block">المسمى والصفة الرسمية: <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder={accountType === 'supervisor' ? "مثال: مشرف تقييم ومتابعة" : "مثال: وكيل المدرسة"}
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755 block">رقم الجوال للتواصل والدعم الهاتفي: <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="مثال: 739602000"
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white text-left font-mono"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Username (Must NOT be an email) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755 block">اسم مستخدم النظام (أحرف إنجليزية): <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: yahya_alhaddad"
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white text-left font-mono"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block leading-4">هام: لا يحق إضافة علامة @ أو النقطة الخاصة بالإيميل للتفريق عن المشرف العام.</span>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-755 block">كلمة المرور المشفرة للدخول: <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="مثال: pass_39230"
                    className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white text-left font-mono"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                    <Key className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Associated School (Available ONLY if accountType === 'school') */}
              {accountType === 'school' ? (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-xs font-bold text-slate-755 block">المدرسة المرتبطة للرصد: <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <select
                      value={associatedSchoolId}
                      required={accountType === 'school'}
                      onChange={(e) => setAssociatedSchoolId(e.target.value)}
                      className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-3 focus:outline-emerald-500 focus:bg-white"
                    >
                      <option value="">-- اضغط لتحديد المدرسة المستقرة --</option>
                      {schools.map((sch) => (
                        <option key={sch.id} value={sch.id}>
                          {sch.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                      <SchoolIcon className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-indigo-50/40 rounded-xl border border-dashed border-indigo-200 text-[11px] text-slate-600 flex items-center leading-5 gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                  <span>بما أنه تم اختيار رتبة "مشرف محلي"، فسيستعرض المشرف المدارس المرتبطة بقرى وعزل مدينة الحد بشكل فني ودون بربطه بمؤسسة وحيدة.</span>
                </div>
              )}

            </div>

            {/* Permissions selectors panel if accounts type is supervisor */}
            {accountType === 'supervisor' && (
              <div className="space-y-3 bg-indigo-50/40 rounded-2xl p-4 border border-indigo-100 animate-fade-in text-right">
                <div className="flex items-center gap-1.5 border-b border-indigo-100 pb-2">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-indigo-950">لوحة التحكم في صلاحيات وامتيازات المشرف: <span className="text-rose-500">*</span></span>
                </div>
                <p className="text-[10px] text-slate-500 leading-4">حدد فقط الفضاءات والمسؤوليات التي يحق لهذا المشرف الاطلاع عليها وتحديثها:</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PERMISSIONS_MAP.map((perm) => {
                    const isChecked = selectedPermissions.includes(perm.id);
                    return (
                      <label 
                        key={perm.id} 
                        className={`flex items-start gap-2.5 p-3 rounded-xl border transition-all cursor-pointer select-none bg-white ${
                          isChecked ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedPermissions(selectedPermissions.filter(p => p !== perm.id));
                            } else {
                              setSelectedPermissions([...selectedPermissions, perm.id]);
                            }
                          }}
                          className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">{perm.title}</span>
                          <span className="text-[10px] text-slate-500 block leading-4 mt-0.5">{perm.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Form actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleResetForm}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-5 rounded-xl transition-all text-xs cursor-pointer"
              >
                تفريغ الحقول
              </button>
              
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 px-6 rounded-xl transition-all text-xs cursor-pointer"
              >
                {isEditing ? 'حفظ الصلاحيات المعدلة' : 'تثبيت الحساب وترخيصه'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Account lookup table card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>قائمة الحسابات والمشرفين ومستويات صلاحية الدخول</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">جدول الدخول المعتمد ويشمل الحسابات المرتبطة بالمدارس أو الحسابات الإشرافية بالمديرية.</p>
          </div>

          {/* Search Input */}
          <div className="relative w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالاسم، الحساب، أو صلاحيته..."
              className="w-full text-[11px] text-slate-800 bg-slate-50 border border-slate-200 rounded-lg py-2 pr-8 pl-3 focus:outline-emerald-500"
            />
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        {filteredLogins.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold bg-slate-50/50">
                  <th className="py-2.5 px-3">الاسم للموظف</th>
                  <th className="py-2.5 px-3">المسمى الوظيفي</th>
                  <th className="py-2.5 px-3">نوع الحساب</th>
                  <th className="py-2.5 px-3">رقم الهاتف</th>
                  <th className="py-2.5 px-3">اسم الدخول</th>
                  <th className="py-2.5 px-3">كلمة المرور</th>
                  <th className="py-2.5 px-3">المؤسسة / الصلاحيات المرخصة</th>
                  <th className="py-2.5 px-3 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogins.map((login) => {
                  const isSupervisor = login.accountType === 'supervisor';
                  const boundSchoolName = login.schoolId 
                    ? (schools.find((s) => s.id === login.schoolId)?.name || 'مدرسة منقولة') 
                    : '';
                  
                  return (
                    <tr key={login.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-950">{login.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">تاريخ الصدور: {new Date(login.createdAt).toLocaleDateString('ar-YE')}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-slate-800 text-[10px] font-medium border border-slate-200">
                          {login.role}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isSupervisor ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold border border-indigo-200">
                            مشرف مخصص
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                            مدرسة
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-700">{login.phone}</td>
                      <td className="py-3 px-3 font-mono text-[11px] font-bold text-slate-900 bg-slate-50/20">{login.username}</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{login.password}</td>
                      <td className="py-3 px-3">
                        {isSupervisor ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {login.permissions && login.permissions.length > 0 ? (
                              login.permissions.map(p_id => {
                                const matched_p = PERMISSIONS_MAP.find(p => p.id === p_id);
                                return (
                                  <span key={p_id} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-900 text-[9px] font-medium border border-indigo-100/40" title={matched_p?.desc}>
                                    <Check className="w-2.5 h-2.5 text-indigo-600" />
                                    <span>{matched_p ? matched_p.title.split(' ')[0] : p_id}</span>
                                  </span>
                                );
                              })
                            ) : (
                              <span className="text-[10px] text-rose-500 font-bold">بدون صلاحيات حالياً</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-800 font-bold text-[11px]">{boundSchoolName || 'غير مرتبط بمدرسة (إشراف عام)'}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleStartEdit(login)}
                            className="p-1 px-2.5 rounded bg-slate-100 hover:bg-slate-250 text-slate-800 transition text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="تعديل الحساب"
                          >
                            <Edit2 className="w-3 h-3 text-indigo-600" />
                            <span>تعديل</span>
                          </button>
                          
                          <button
                            onClick={() => handleDelete(login.id, login.name)}
                            className="p-1 px-2.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 transition text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="حذف الحساب"
                          >
                            <Trash2 className="w-3 h-3 text-rose-600" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400">
            <AlertCircle className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            لا توجد حسابات دخول مسجلة حالياً تطابق المعايير. اضغط على زر "إيداع حساب جديد" لبدء الإضافة.
          </div>
        )}
      </div>

    </div>
  );
}
