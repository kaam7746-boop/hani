/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { School, StaffingReport, MonthlyStudentReport, SchoolType } from '../types';
import { db } from '../lib/db';
import { School as SchoolIcon, Users, UserCheck, Activity, Award, TrendingUp, Archive, Calendar } from 'lucide-react';

interface DashboardHomeProps {
  schools: School[];
  staffingReports: StaffingReport[];
  studentReports: MonthlyStudentReport[];
  setActiveTab: (tab: string) => void;
  setSelectedSchoolId: (id: string | null) => void;
}

export default function DashboardHome({
  schools,
  staffingReports,
  studentReports,
  setActiveTab,
  setSelectedSchoolId,
}: DashboardHomeProps) {
  
  // دمج الحسابات الإحصائية الإجمالية
  const totalSchools = schools.length;
  const basicSchools = schools.filter(s => s.type === SchoolType.Basic).length;
  const secondarySchools = schools.filter(s => s.type === SchoolType.Secondary).length;
  const combinedSchools = schools.filter(s => s.type === SchoolType.Combined).length;

  let totalCoreTeachers = 0;
  let totalVolunteerTeachers = 0;
  let totalAdmins = 0;

  staffingReports.forEach(r => {
    totalCoreTeachers += r.educationalStructure.coreTeachers.length;
    totalVolunteerTeachers += r.educationalStructure.volunteerTeachers.length;
    totalAdmins += (
      (r.adminStructure.principal || 0) +
      (r.adminStructure.vicePrincipal || 0) +
      (r.adminStructure.socialWorker || 0) +
      (r.adminStructure.guard || 0) +
      (r.adminStructure.librarian || 0) +
      (r.adminStructure.others || 0)
    );
  });

  // حساب أعداد الطلاب والحركة الطلابية النشطة من آخر تقارير شهرية متوفرة لكل مدرسة
  let totalStudentsActiveMale = 0;
  let totalStudentsActiveFemale = 0;
  let totalDropoutsThisMonth = 0;
  let totalIncomingThisMonth = 0;
  let totalOutgoingThisMonth = 0;

  // للحصول على التقارير الطلابية الأحدث فقط لكل مدرسة لتجنب مضاعفة التعداد لشهرين مختلفين
  const latestReportsBySchool: Record<string, MonthlyStudentReport> = {};
  studentReports.forEach(rep => {
    const existing = latestReportsBySchool[rep.schoolId];
    if (!existing || (rep.year > existing.year) || (rep.year === existing.year && rep.month > existing.month)) {
      latestReportsBySchool[rep.schoolId] = rep;
    }
  });

  Object.values(latestReportsBySchool).forEach(rep => {
    Object.values(rep.data).forEach(cat => {
      totalStudentsActiveMale += cat.currentMale || 0;
      totalStudentsActiveFemale += cat.currentFemale || 0;
      totalDropoutsThisMonth += (cat.dropoutMale || 0) + (cat.dropoutFemale || 0);
      totalIncomingThisMonth += (cat.incomingMale || 0) + (cat.incomingFemale || 0);
      totalOutgoingThisMonth += (cat.outgoingMale || 0) + (cat.outgoingFemale || 0);
    });
  });

  const totalStudentsActive = totalStudentsActiveMale + totalStudentsActiveFemale;
  const staffingArchives = db.getStaffingArchives();

  const handleGoToSchool = (schoolId: string, tab: 'staffing' | 'students') => {
    setSelectedSchoolId(schoolId);
    setActiveTab(tab);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Welcome Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 relative overflow-hidden shadow-lg border border-slate-800">
        <div className="absolute top-0 left-0 w-80 h-80 bg-emerald-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -ml-16 -mt-16"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-xs font-semibold">
              إحصائيات العام الدراسي الحالي
            </span>
            <h2 className="text-2xl font-bold mt-2" id="welcome-title">مرحباً بك في لوحة تحكّم مكتب التربية بالحد</h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              يوفر هذا النظام الإداري المتقدم تتبعاً دقيقاً ومؤرشخاً للقوى الوظيفية (من معلمين وإداريين ومتطوعين)، بالإضافة لبناء الإحصاء الطلابي الشهري وحركات التسرب والانتقال لكافة مدارس المديرية.
            </p>
          </div>
          <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 flex flex-col items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase font-sans">تاريخ التحديث</span>
            <span className="text-sm font-semibold text-emerald-400 mt-0.5">يونيو 2026</span>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">إجمالي المدارس المسجلة</p>
            <h3 className="text-3xl font-extrabold text-slate-950 mt-1">{totalSchools}</h3>
            <div className="flex gap-2 text-[10px] text-slate-400 font-medium mt-2">
              <span>{basicSchools} أساسي</span>
              <span>•</span>
              <span>{secondarySchools} ثانوي</span>
              <span>•</span>
              <span>{combinedSchools} مشتركة</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <SchoolIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">الهيكل التدريسي الإجمالي</p>
            <h3 className="text-3xl font-extrabold text-slate-950 mt-1">{totalCoreTeachers + totalVolunteerTeachers}</h3>
            <div className="flex gap-2 text-[10px] text-slate-400 font-medium mt-2">
              <span className="text-indigo-600 font-bold">{totalCoreTeachers} أساسيين</span>
              <span>•</span>
              <span className="text-emerald-600 font-bold">{totalVolunteerTeachers} متطوعين</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">الكوادر الإدارية لمدارس الحد</p>
            <h3 className="text-3xl font-extrabold text-slate-950 mt-1">{totalAdmins}</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-2 leading-4">
              مدراء، وكلاء، أخصائيين، وحراس الهياكل
            </p>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">الطلاب النشطون مسجلون</p>
            <h3 className="text-3xl font-extrabold text-slate-950 mt-1">{totalStudentsActive}</h3>
            <div className="flex gap-2 text-[10px] text-slate-400 font-medium mt-2">
              <span>ذكور: {totalStudentsActiveMale}</span>
              <span>•</span>
              <span>إناث: {totalStudentsActiveFemale}</span>
            </div>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dynamic Activity and Quick-stats list */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-base">إحصاءات الحركة الطلابية هذا الشهر (مجموع المدارس)</h3>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-1 rounded">نشاط دوري</span>
          </div>

          <div className="grid grid-cols-3 gap-4 py-2 text-center">
            <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4">
              <p className="text-xs font-bold text-blue-700">الطلاب الوافدون للمنطقة</p>
              <p className="text-2xl font-black text-blue-900 mt-1">{totalIncomingThisMonth}</p>
            </div>
            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4">
              <p className="text-xs font-bold text-amber-700">المنقولون خارج مدارسنا</p>
              <p className="text-2xl font-black text-amber-900 mt-1">{totalOutgoingThisMonth}</p>
            </div>
            <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-4">
              <p className="text-xs font-bold text-rose-700">المتسربون (طلاب تركوا التعليم)</p>
              <p className="text-2xl font-black text-rose-900 mt-1">{totalDropoutsThisMonth}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-bold text-xs text-slate-600 mb-3">تفصيل مستوى التسجيل حسب نوع المدرسة الأساسية والثانوية</h4>
            <div className="space-y-3">
              {schools.map(sch => {
                const rep = latestReportsBySchool[sch.id];
                let male = 0;
                let female = 0;
                if (rep) {
                  Object.values(rep.data).forEach(cat => {
                    male += cat.currentMale || 0;
                    female += cat.currentFemale || 0;
                  });
                }
                const total = male + female;
                const schoolTypeText = sch.type === SchoolType.Basic ? 'أساسي (1-9)' : sch.type === SchoolType.Secondary ? 'ثانوي (10-12)' : 'مشترك (1-12)';

                return (
                  <div key={sch.id} className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100/50 transition-all text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{sch.name}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{schoolTypeText}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      {rep ? (
                        <>
                          <div className="text-left font-mono">
                            <span className="text-slate-700 font-bold">{total}</span>
                            <span className="text-slate-400 text-[10px] mr-1">طالب/ـة</span>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleGoToSchool(sch.id, 'students')}
                              className="px-2.5 py-1 text-[10px] border border-emerald-500 text-emerald-600 font-bold rounded-lg hover:bg-emerald-50 hover:text-emerald-700 transition"
                            >
                              تفصيل الإحصاء الشهري
                            </button>
                            <button 
                              onClick={() => handleGoToSchool(sch.id, 'staffing')}
                              className="px-2.5 py-1 text-[10px] bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition"
                            >
                              إدراة المعلمين
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded font-bold">لا توجد بيانات لهذا الشهر</span>
                          <button 
                            onClick={() => handleGoToSchool(sch.id, 'students')}
                            className="px-2.5 py-1 text-[10px] bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition"
                          >
                            تحديث الآن
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sidebar Archives Timeline */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Archive className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">سجل الأرشفة التلقائية الحية</h3>
          </div>

          <p className="text-xs text-slate-500 leading-5">
            عند حفظ أي تعديل في الكشوف الوظيفية للمدارس، يحتفظ النظام تلقائياً بنسخ تاريخية للقراءة كأرشيف معتمد.
          </p>

          <div className="relative border-r border-slate-200 pr-4 mr-2 space-y-4 py-2">
            {staffingArchives.slice(0, 4).map((arc, i) => (
              <div key={arc.id} className="relative group text-xs">
                {/* Timeline Dot */}
                <div className="absolute top-1.5 -right-[23px] w-3.5 h-3.5 bg-indigo-50 border-2 border-indigo-600 rounded-full group-hover:scale-125 transition"></div>
                <div>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">{arc.schoolName}</span>
                    <span className="text-[9px] text-slate-400">{arc.academicYear}</span>
                  </div>
                  <p className="text-[10px] text-indigo-600 mt-1">توليد نسخة تاريخية مغلقة</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                    {new Date(arc.archivedAt).toLocaleString('ar-YE', { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {staffingArchives.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-400">
                لا توجد نسخ مؤرشفة حالياً. بمجرد تعديل بيانات معلمي أي مدرسة، ستظهر النسخة هنا.
              </div>
            )}
          </div>

          {staffingArchives.length > 0 && (
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex justify-between items-center text-xs text-indigo-900">
              <span>مخزون الأرشيف الكلي:</span>
              <span className="font-bold">{staffingArchives.length} كشف مدرسي مؤرشف</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
