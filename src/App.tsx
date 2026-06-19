/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { db } from './lib/db';
import { School, StaffingReport, MonthlyStudentReport } from './types';
import LoginScreen from './components/LoginScreen';
import DashboardHome from './components/DashboardHome';
import SchoolsManagement from './components/SchoolsManagement';
import StaffingReportManager from './components/StaffingReportManager';
import StudentReportManager from './components/StudentReportManager';
import ExportPanel from './components/ExportPanel';
import SettingsPanel from './components/SettingsPanel';
import SchoolLoginsManager from './components/SchoolLoginsManager';
import SMSAndCommunications from './components/SMSAndCommunications';
import { safeSessionStorage } from './lib/safeStorage';
import { auth } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

import {
  LayoutDashboard,
  School as SchoolIcon,
  Users,
  Activity,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
  UserCheck,
  ChevronLeft,
  MessageSquare
} from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);

  // مجاميع الاستعلامات من الـ DB المحلي
  const [schools, setSchools] = useState<School[]>([]);
  const [staffingReports, setStaffingReports] = useState<StaffingReport[]>([]);
  const [studentReports, setStudentReports] = useState<MonthlyStudentReport[]>([]);

  // إعدادات القائمة الجانبية للشاشات المحمولة
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // بيانات المستخدم المسجل دخوله حالياً
  const [userInfo, setUserInfo] = useState<{
    name: string;
    role: string;
    type: string;
    schoolId: string;
    permissions: string[];
  }>({
    name: 'المشرف المحتوى',
    role: 'المشرف العام',
    type: 'admin',
    schoolId: '',
    permissions: []
  });

  const loadUserInfo = () => {
    const type = safeSessionStorage.getItem('alhadd_session_user_type') || 'admin';
    const name = safeSessionStorage.getItem('alhadd_session_user_name') || 'قسم الإحصاء والبيانات';
    const role = safeSessionStorage.getItem('alhadd_session_user_role') || 'المشرف العام';
    const schoolId = safeSessionStorage.getItem('alhadd_session_school_id') || '';
    const permissionsStr = safeSessionStorage.getItem('alhadd_session_permissions') || '[]';
    let permissions: string[] = [];
    try {
      permissions = JSON.parse(permissionsStr);
    } catch (e) {
      permissions = [];
    }
    setUserInfo({ name, role, type, schoolId, permissions });
  };

  // تهيئة قاعدة البيانات المحلية عند التشغيل لأول مرة
  useEffect(() => {
    db.init();
    refreshLocalData();
    
    // المزامنة والتحكم في جلسة عمل Firebase
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        console.log("تم تأكيد دخول المستخدم سحابياً الحساب:", firebaseUser.email);
        await db.syncFromCloud().catch(console.error);
        refreshLocalData();
      }
    });

    // التحقق مما إذا كان المستخدم مسجلاً دخوله مسبقاً في هذه الجلسة
    const sessionSession = safeSessionStorage.getItem('alhadd_session_active');
    if (sessionSession === 'true') {
      setIsLoggedIn(true);
      loadUserInfo();
    }

    return () => unsubscribe();
  }, []);

  const refreshLocalData = () => {
    setSchools(db.getSchools());
    setStaffingReports(db.getStaffingReports());
    setStudentReports(db.getStudentReports());
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    safeSessionStorage.setItem('alhadd_session_active', 'true');
    loadUserInfo();
    refreshLocalData();
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    safeSessionStorage.removeItem('alhadd_session_active');
    safeSessionStorage.removeItem('alhadd_session_user_type');
    safeSessionStorage.removeItem('alhadd_session_user_name');
    safeSessionStorage.removeItem('alhadd_session_user_role');
    safeSessionStorage.removeItem('alhadd_session_school_id');
    signOut(auth).catch(console.error);
  };

  const handleSelectSchoolAndTab = (schoolId: string, tab: string) => {
    setSelectedSchoolId(schoolId);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم والمؤشرات', icon: LayoutDashboard },
    { id: 'schools', label: 'سجل المدارس المعتمدة', icon: SchoolIcon },
    { id: 'staffing', label: 'كشوفات القوى الوظيفية', icon: Users },
    { id: 'students', label: 'حركة الطلاب الشهرية', icon: Activity },
    { id: 'export', label: 'نظام تصدير Excel', icon: FileSpreadsheet },
    { id: 'communications', label: 'الرسائل النصية والتعميمات', icon: MessageSquare },
    { id: 'logins', label: 'بيانات دخول المدارس والرقابة', icon: UserCheck },
    { id: 'settings', label: 'إعدادات الحساب والأمان', icon: Settings },
  ];

  const filteredNavItems = navItems.filter(item => {
    // 1. المشرف العام (admin) يحق له تصفح كل التبويبات بدون معوقات
    if (userInfo.type === 'admin') return true;

    // 2. منسوب المدرسة (school) يحق له جزئيتان فقط: اللوحة، القوى الوظيفية، حركة الطلاب
    if (userInfo.type === 'school') {
      return ['dashboard', 'staffing', 'students'].includes(item.id);
    }

    // 3. المشرف المحلي (supervisor) يخضع لفلترة الصلاحيات المخصصة
    if (userInfo.type === 'supervisor') {
      if (item.id === 'dashboard') return true; // اللوحة متاحة دائماً للقراءة والاسترشاد
      
      const perms = userInfo.permissions || [];
      if (item.id === 'schools') return perms.includes('view_reports') || perms.includes('manage_accounts');
      if (item.id === 'staffing') return perms.includes('view_reports') || perms.includes('edit_staffing');
      if (item.id === 'students') return perms.includes('view_reports') || perms.includes('edit_students');
      if (item.id === 'export') return perms.includes('view_reports');
      if (item.id === 'communications') return perms.includes('send_sms');
      if (item.id === 'logins') return perms.includes('manage_accounts');
      if (item.id === 'settings') return false;
    }

    return false;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-right" dir="rtl">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center shadow-md">
        <div className="flex flex-col">
          <span className="font-bold text-xs leading-4">مكتب التربية والتعليم - الحد</span>
          <span className="text-[9px] text-emerald-400 font-medium">قسم البيانات والمعلومات</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-white outline-none"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar - Desktop Layout */}
      <aside className={`
        fixed inset-y-0 right-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col border-l border-slate-800 transform transition-transform duration-300 ease-in-out md:sticky md:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
      `}>
        {/* Brand Banner */}
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center">
              <SchoolIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-black text-xs text-white tracking-wide leading-5">مكتب التربية والتعليم</h1>
              <span className="text-[10px] block text-emerald-400 font-bold mt-0.5">مديرية الحد • لحج</span>
            </div>
          </div>
          <p className="text-[9px] text-slate-400 text-center font-medium mt-2">قسم البيانات والمعلومات</p>
        </div>

        {/* Profile indicator */}
        <div className="px-6 py-4 bg-slate-950/40 border-b border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700 text-emerald-400 text-xs font-bold">
            {userInfo.type === 'admin' ? 'AD' : userInfo.name.substring(0, 2)}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] block text-slate-300 font-bold truncate">{userInfo.name}</span>
            <span className="text-[9px] block text-slate-500 truncate font-mono">{userInfo.role}</span>
          </div>
        </div>

        {/* Navigation Items list */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'staffing' && item.id !== 'students') {
                    setSelectedSchoolId(null);
                  }
                  setMobileMenuOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer
                  ${isActive ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/15' : 'text-slate-400 hover:text-white hover:bg-slate-800'}
                `}
              >
                <IconComponent className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Signout at bottom */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:text-white hover:bg-rose-950/20 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-450" />
            <span>تسجيل الخروج الآمن</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* Render Active tab content dynamically */}
          {activeTab === 'dashboard' && (
            <DashboardHome
              schools={schools}
              staffingReports={staffingReports}
              studentReports={studentReports}
              setActiveTab={setActiveTab}
              setSelectedSchoolId={setSelectedSchoolId}
            />
          )}

          {activeTab === 'schools' && (
            <SchoolsManagement
              schools={schools}
              onRefreshData={refreshLocalData}
              onSelectSchool={handleSelectSchoolAndTab}
            />
          )}

          {activeTab === 'logins' && (
            <SchoolLoginsManager
              schools={schools}
              onRefreshData={refreshLocalData}
            />
          )}

          {activeTab === 'communications' && (
            <SMSAndCommunications
              schools={schools}
              onRefreshData={refreshLocalData}
            />
          )}

          {activeTab === 'staffing' && (
            <StaffingReportManager
              schools={schools}
              selectedSchoolId={selectedSchoolId}
              onRefreshData={refreshLocalData}
            />
          )}

          {activeTab === 'students' && (
            <StudentReportManager
              schools={schools}
              selectedSchoolId={selectedSchoolId}
              onRefreshData={refreshLocalData}
            />
          )}

          {activeTab === 'export' && (
            <ExportPanel
              schools={schools}
              staffingReports={staffingReports}
              studentReports={studentReports}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              onRefreshData={refreshLocalData}
            />
          )}

        </div>
      </main>

      {/* Decorative credits block in footer */}
      <footer className="fixed bottom-3 left-4 hidden lg:block text-slate-500 text-[10px] font-sans text-left leading-4 select-none pointer-events-none">
        نظام الإحصاء والتقارير المدرسية © 2026<br />
        مكتب التربية والتعليم - مديرية الحد<br />
        هاني الشيخ 739602800
      </footer>
    </div>
  );
}
