/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { School, StaffingReport, StaffingReportArchive, CoreTeacher, VolunteerTeacher } from '../types';
import { db } from '../lib/db';
import { Plus, Trash2, Edit, Save, ArrowLeft, History, Users, ClipboardList, ShieldAlert, CheckCircle, Eye, RefreshCw } from 'lucide-react';

interface StaffingReportManagerProps {
  schools: School[];
  selectedSchoolId: string | null;
  onRefreshData: () => void;
}

type SubTab = 'general_admin' | 'core_teachers' | 'volunteer_teachers' | 'archive_history';

export default function StaffingReportManager({
  schools,
  selectedSchoolId,
  onRefreshData,
}: StaffingReportManagerProps) {
  const [activeSchoolId, setActiveSchoolId] = useState<string>('');
  const [subTab, setSubTab] = useState<SubTab>('general_admin');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  
  // بيانات الملف الوظيفي العام والهيكل الإداري
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [specialization, setSpecialization] = useState('');

  const [principal, setPrincipal] = useState(0);
  const [vicePrincipal, setVicePrincipal] = useState(0);
  const [socialWorker, setSocialWorker] = useState(0);
  const [guard, setGuard] = useState(0);
  const [librarian, setLibrarian] = useState(0);
  const [others, setOthers] = useState(0);

  // جداول تراكيب المعلمين
  const [coreTeachers, setCoreTeachers] = useState<CoreTeacher[]>([]);
  const [volunteerTeachers, setVolunteerTeachers] = useState<VolunteerTeacher[]>([]);

  // نموذج إضافة معلم أساسي
  const [showCoreModal, setShowCoreModal] = useState(false);
  const [editingCoreId, setEditingCoreId] = useState<string | null>(null);
  const [coreName, setCoreName] = useState('');
  const [coreJobId, setCoreJobId] = useState('');
  const [coreNationalId, setCoreNationalId] = useState('');
  const [coreFinancialId, setCoreFinancialId] = useState('');
  const [coreQual, setCoreQual] = useState('');
  const [coreSpec, setCoreSpec] = useState('');
  const [coreGradYear, setCoreGradYear] = useState('');
  const [coreApptYear, setCoreApptYear] = useState('');
  const [coreStage, setCoreStage] = useState('');
  const [coreSubject, setCoreSubject] = useState('');

  // نموذج إضافة معلم متطوع
  const [showVolModal, setShowVolModal] = useState(false);
  const [editingVolId, setEditingVolId] = useState<string | null>(null);
  const [volName, setVolName] = useState('');
  const [volNationalId, setVolNationalId] = useState('');
  const [volQual, setVolQual] = useState('');
  const [volSpec, setVolSpec] = useState('');
  const [volGradYear, setVolGradYear] = useState('');
  const [volApptYear, setVolApptYear] = useState('');
  const [volStage, setVolStage] = useState('');
  const [volSubject, setVolSubject] = useState('');

  // حالات نجاح الحفظ
  const [successMsg, setSuccessMsg] = useState('');
  const [modalError, setModalError] = useState('');
  
  // حالة استعراض كشف من الأرشيف التاريخي (للقراءة فقط)
  const [viewingArchive, setViewingArchive] = useState<StaffingReportArchive | null>(null);

  // تتبع المدرسة النشطة الحالية
  const activeSchool = schools.find(s => s.id === activeSchoolId) || schools[0];

  useEffect(() => {
    if (selectedSchoolId) {
      setActiveSchoolId(selectedSchoolId);
    } else if (schools.length > 0 && !activeSchoolId) {
      setActiveSchoolId(schools[0].id);
    }
  }, [selectedSchoolId, schools]);

  useEffect(() => {
    if (activeSchoolId) {
      loadSchoolReport();
      setViewingArchive(null); // إلغاء أي عرض قراءة فقط بمجرد تغيير المدرسة
    }
  }, [activeSchoolId]);

  const loadSchoolReport = () => {
    const report = db.getStaffingReportForSchool(activeSchoolId);
    if (report) {
      setAcademicYear(report.academicYear || '2025/2026');
      setQualification(report.employeeProfile.qualification);
      setExperienceYears(report.employeeProfile.experienceYears);
      setSpecialization(report.employeeProfile.specialization);
      
      setPrincipal(report.adminStructure.principal);
      setVicePrincipal(report.adminStructure.vicePrincipal);
      setSocialWorker(report.adminStructure.socialWorker);
      setGuard(report.adminStructure.guard);
      setLibrarian(report.adminStructure.librarian);
      setOthers(report.adminStructure.others);

      setCoreTeachers(report.educationalStructure.coreTeachers || []);
      setVolunteerTeachers(report.educationalStructure.volunteerTeachers || []);
    } else {
      // تصفير وتهيئة فارغة في حال لا يوجد له بيانات مسجلة مسبقاً
      setAcademicYear('2025/2026');
      setQualification('');
      setExperienceYears(0);
      setSpecialization('');
      
      setPrincipal(0);
      setVicePrincipal(0);
      setSocialWorker(0);
      setGuard(0);
      setLibrarian(0);
      setOthers(0);

      setCoreTeachers([]);
      setVolunteerTeachers([]);
    }
  };

  const currentSchoolArchives = activeSchoolId ? db.getStaffingArchivesForSchool(activeSchoolId) : [];

  // دالة الحفظ العام للتقرير (مع تفعيل الأرشفة التلقائية خلف الكواليس)
  const handleSaveWholeReport = () => {
    if (!activeSchoolId) return;

    db.saveStaffingReport({
      schoolId: activeSchoolId,
      academicYear,
      employeeProfile: {
        qualification,
        experienceYears,
        specialization
      },
      adminStructure: {
        principal,
        vicePrincipal,
        socialWorker,
        guard,
        librarian,
        others
      },
      educationalStructure: {
        coreTeachers,
        volunteerTeachers
      }
    });

    setSuccessMsg('تم حفظ التقرير الحالي بنجاح، وتوليد نسخة أرشيفية تلقائية للهيكل السابق للعودة إليها بالعام الدراسي.');
    onRefreshData();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
      setSuccessMsg('');
    }, 6000);
  };

  // --- المعالجة الخاصة بالمعلمين الأساسيين ---
  const handleSaveCoreTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coreName.trim()) return;
    setModalError('');

    const targetJobId = coreJobId.trim();
    const targetNationalId = coreNationalId.trim();
    const targetFinancialId = coreFinancialId.trim();

    // 1. التحقق من التكرار محلياً في القائمة المفتوحة الحالية لمنع التعديل بنفس الخيارات لشخص آخر
    const dupJobLocal = coreTeachers.some(t => t.id !== editingCoreId && t.jobId === targetJobId);
    if (dupJobLocal) {
      setModalError('خطأ قيد فريد (Unique Constraint): الرقم الوظيفي مدخل مسبقاً لمعلم آخر في هذه المدرسة.');
      return;
    }
    const dupNationalLocal = coreTeachers.some(t => t.id !== editingCoreId && t.nationalId === targetNationalId);
    const dupNationalVolLocal = volunteerTeachers.some(t => t.nationalId === targetNationalId);
    if (dupNationalLocal || dupNationalVolLocal) {
      setModalError('خطأ قيد فريد (Unique Constraint): الرقم الوطني مدخل مسبقاً لمعلم أو متطوع آخر في هذه المدرسة.');
      return;
    }
    const dupFinancialLocal = coreTeachers.some(t => t.id !== editingCoreId && t.financialId === targetFinancialId);
    if (dupFinancialLocal) {
      setModalError('خطأ قيد فريد (Unique Constraint): الرقم المالي مدخل مسبقاً لمعلم آخر في هذه المدرسة.');
      return;
    }

    // 2. التحقق من التكرار عبر كافة مدارس مديرية الحد الملقحة بقواعد البيانات لمنع الازدواج
    const allReports = db.getStaffingReports();
    for (const report of allReports) {
      if (report.schoolId === activeSchoolId) continue; // تخطي مدرستنا لأننا نقارن محلياً فوق

      const dupJob = report.educationalStructure.coreTeachers?.some(t => t.jobId === targetJobId);
      if (dupJob) {
        setModalError(`خطأ قيود فريدة (Unique Constraint): الرقم الوظيفي (${targetJobId}) مسجل ومحجوز مسبقاً لموظف في مدرسة أخرى بالمديرية.`);
        return;
      }

      const dupNational = report.educationalStructure.coreTeachers?.some(t => t.nationalId === targetNationalId);
      const dupNationalVol = report.educationalStructure.volunteerTeachers?.some(t => t.nationalId === targetNationalId);
      if (dupNational || dupNationalVol) {
        setModalError(`خطأ قيود فريدة (Unique Constraint): الرقم الوطني (${targetNationalId}) مسجل مسبقاً لموظف أو متطوع في مدرسة أخرى بالمديرية.`);
        return;
      }

      const dupFinancial = report.educationalStructure.coreTeachers?.some(t => t.financialId === targetFinancialId);
      if (dupFinancial) {
        setModalError(`خطأ قيود فريدة (Unique Constraint): الرقم المالي (${targetFinancialId}) مسجل وصرف مالي لموظف في مدرسة أخرى بالمديرية.`);
        return;
      }
    }

    if (editingCoreId) {
      const updated = coreTeachers.map(t => t.id === editingCoreId ? {
        id: editingCoreId,
        name: coreName.trim(),
        jobId: targetJobId,
        nationalId: targetNationalId,
        financialId: targetFinancialId,
        qualification: coreQual.trim(),
        specialization: coreSpec.trim(),
        graduationYear: coreGradYear.trim(),
        appointmentYear: coreApptYear.trim(),
        currentStage: coreStage.trim(),
        subjectTaught: coreSubject.trim()
      } : t);
      setCoreTeachers(updated);
    } else {
      const newTeacher: CoreTeacher = {
        id: `t-${Date.now()}`,
        name: coreName.trim(),
        jobId: targetJobId,
        nationalId: targetNationalId,
        financialId: targetFinancialId,
        qualification: coreQual.trim(),
        specialization: coreSpec.trim(),
        graduationYear: coreGradYear.trim(),
        appointmentYear: coreApptYear.trim(),
        currentStage: coreStage.trim(),
        subjectTaught: coreSubject.trim()
      };
      setCoreTeachers([...coreTeachers, newTeacher]);
    }

    // تنظيف النموذج
    setCoreName('');
    setCoreJobId('');
    setCoreNationalId('');
    setCoreFinancialId('');
    setCoreQual('');
    setCoreSpec('');
    setCoreGradYear('');
    setCoreApptYear('');
    setCoreStage('');
    setCoreSubject('');
    setEditingCoreId(null);
    setShowCoreModal(false);
  };

  const handleEditCoreClick = (teacher: CoreTeacher) => {
    setModalError('');
    setEditingCoreId(teacher.id);
    setCoreName(teacher.name);
    setCoreJobId(teacher.jobId);
    setCoreNationalId(teacher.nationalId);
    setCoreFinancialId(teacher.financialId);
    setCoreQual(teacher.qualification);
    setCoreSpec(teacher.specialization);
    setCoreGradYear(teacher.graduationYear);
    setCoreApptYear(teacher.appointmentYear);
    setCoreStage(teacher.currentStage || '');
    setCoreSubject(teacher.subjectTaught || '');
    setShowCoreModal(true);
  };

  const handleDeleteCore = (id: string) => {
    setCoreTeachers(coreTeachers.filter(t => t.id !== id));
  };


  // --- المعالجة الخاصة بالمعلمين المتطوعين ---
  const handleSaveVolTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volName.trim()) return;
    setModalError('');

    const targetNationalId = volNationalId.trim();

    // 1. التحقق من الرقم الوطني محلياً لمنع التكرار مع المعلمين الآخرين (الأساسيين أو المتطوعين) في نفس المدرسة
    const dupVolLocal = volunteerTeachers.some(t => t.id !== editingVolId && t.nationalId === targetNationalId);
    const dupCoreLocal = coreTeachers.some(t => t.nationalId === targetNationalId);
    if (dupVolLocal || dupCoreLocal) {
      setModalError('خطأ قيد فريد (Unique Constraint): الرقم الوطني مدخل مسبقاً لمعلم أو متطوع آخر في هذه المدرسة.');
      return;
    }

    // 2. التحقق من الرقم الوطني لجميع مدارس مديرية الحد في النظام منعا للتطوع المزدوج أو التزوير بالشخصية
    const allReports = db.getStaffingReports();
    for (const report of allReports) {
      if (report.schoolId === activeSchoolId) continue;

      const dupNational = report.educationalStructure.coreTeachers?.some(t => t.nationalId === targetNationalId);
      const dupNationalVol = report.educationalStructure.volunteerTeachers?.some(t => t.nationalId === targetNationalId);
      if (dupNational || dupNationalVol) {
        setModalError(`خطأ قيود فريدة (Unique Constraint): الرقم الوطني الشخصي (${targetNationalId}) مسجل مسبقاً لموظف أو متطوع لمصلحة مدرسة أخرى بالمديرية.`);
        return;
      }
    }

    if (editingVolId) {
      const updated = volunteerTeachers.map(t => t.id === editingVolId ? {
        id: editingVolId,
        name: volName.trim(),
        nationalId: targetNationalId,
        qualification: volQual.trim(),
        specialization: volSpec.trim(),
        graduationYear: volGradYear.trim(),
        volunteerYear: volApptYear.trim(),
        currentStage: volStage.trim(),
        subjectTaught: volSubject.trim()
      } : t);
      setVolunteerTeachers(updated);
    } else {
      const newTeacher: VolunteerTeacher = {
        id: `vt-${Date.now()}`,
        name: volName.trim(),
        nationalId: targetNationalId,
        qualification: volQual.trim(),
        specialization: volSpec.trim(),
        graduationYear: volGradYear.trim(),
        volunteerYear: volApptYear.trim(),
        currentStage: volStage.trim(),
        subjectTaught: volSubject.trim()
      };
      setVolunteerTeachers([...volunteerTeachers, newTeacher]);
    }

    // تنظيف النموذج
    setVolName('');
    setVolNationalId('');
    setVolQual('');
    setVolSpec('');
    setVolGradYear('');
    setVolApptYear('');
    setVolStage('');
    setVolSubject('');
    setEditingVolId(null);
    setShowVolModal(false);
  };

  const handleEditVolClick = (teacher: VolunteerTeacher) => {
    setModalError('');
    setEditingVolId(teacher.id);
    setVolName(teacher.name);
    setVolNationalId(teacher.nationalId);
    setVolQual(teacher.qualification);
    setVolSpec(teacher.specialization);
    setVolGradYear(teacher.graduationYear);
    setVolApptYear(teacher.volunteerYear);
    setVolStage(teacher.currentStage || '');
    setVolSubject(teacher.subjectTaught || '');
    setShowVolModal(true);
  };

  const handleDeleteVol = (id: string) => {
    setVolunteerTeachers(volunteerTeachers.filter(t => t.id !== id));
  };

  if (schools.length === 0) {
    return (
      <div className="bg-white border rounded-2xl p-8 text-center text-slate-500 text-xs text-right" dir="rtl">
        لم يسجّل مكتب التربية بالحد أي مدارس بعد. يرجى التوجّه إلى لوحة "إدارة المدارس" لإضافة قائمة المدارس وتجهيز هياكلها الدراسية أولاً.
      </div>
    );
  }

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Upper selector & Notification alert banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 block">اختر اسم المدرسة النشطة للتحكم وبناء التقرير الحالي:</label>
          <select
            value={activeSchoolId}
            onChange={(e) => setActiveSchoolId(e.target.value)}
            className="text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
            id="staff-school-selector"
          >
            {schools.map(sch => (
              <option key={sch.id} value={sch.id}>{sch.name}</option>
            ))}
          </select>
        </div>

        {activeSchool && (
          <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-4 py-2 border border-slate-100 text-xs">
            <span className="font-bold text-slate-800">نوع المدرسة:</span>
            <span className="bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 px-2 py-0.5 rounded-md">
              {activeSchool.type === 'basic' ? 'أساسي (1-9)' : activeSchool.type === 'secondary' ? 'ثانوي (10-12)' : 'مشترك (1-12)'}
            </span>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-start gap-2 text-xs">
          <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
          <p className="font-medium leading-5">{successMsg}</p>
        </div>
      )}

      {/* Viewing Archive Highlight Block with exit action */}
      {viewingArchive && (
        <div className="p-4 bg-amber-50 border-2 border-amber-300 text-amber-900 rounded-2xl space-y-3 shadow text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-amber-600 animate-spin" />
              <div>
                <span className="font-extrabold text-sm block">أرشفة تاريخية لقراءة كشوف الموظفين معلقة لـ: {activeSchool.name}</span>
                <span className="text-[10px] text-amber-700 font-medium">مؤرشف من الهيكل السابق بتاريخ: {new Date(viewingArchive.archivedAt).toLocaleString('ar-YE')}</span>
              </div>
            </div>
            <button
              onClick={() => setViewingArchive(null)}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg hover:scale-105 transition active:scale-95"
            >
              الرجوع للهيكل الفعال الحالي
            </button>
          </div>
          <p className="border-t border-amber-200 pt-2 text-[11px] leading-4 text-amber-800">
            تنبيه: أنت الآن تتصفّح نسخة أرشيفية معلّقة ومغلقة للعام الدراسي <span className="font-bold">{viewingArchive.academicYear}</span>. كافة الحقول والقوائم تظهر للقراءة فقط لضمان سلامة السجلات التاريخية.
          </p>
        </div>
      )}

      {/* Main Tabs UI Panel wrapper */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Sub-tabs header */}
        <div className="bg-slate-50 border-b border-slate-100 px-4 pt-3 flex flex-wrap gap-2 text-xs">
          <button
            onClick={() => setSubTab('general_admin')}
            className={`pb-3 pt-1 px-4 font-bold border-b-2 transition-all cursor-pointer ${subTab === 'general_admin' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            الملف العام والهيكل الإداري
          </button>
          <button
            onClick={() => setSubTab('core_teachers')}
            className={`pb-3 pt-1 px-4 font-bold border-b-2 transition-all cursor-pointer ${subTab === 'core_teachers' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            كشف المعلمين الأساسيين ({viewingArchive ? viewingArchive.educationalStructure.coreTeachers.length : coreTeachers.length})
          </button>
          <button
            onClick={() => setSubTab('volunteer_teachers')}
            className={`pb-3 pt-1 px-4 font-bold border-b-2 transition-all cursor-pointer ${subTab === 'volunteer_teachers' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            كشف المعلمين المتطوعين ({viewingArchive ? viewingArchive.educationalStructure.volunteerTeachers.length : volunteerTeachers.length})
          </button>
          <button
            onClick={() => setSubTab('archive_history')}
            className={`pb-3 pt-1 px-4 font-bold border-b-2 transition-all cursor-pointer ${subTab === 'archive_history' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            سجل النسخ الأرشيفية للقرية ({currentSchoolArchives.length})
          </button>
        </div>

        {/* Content Modules */}
        <div className="p-6">
          
          {/* TAB 1: General & Admin Info */}
          {subTab === 'general_admin' && (
            <div className="space-y-6">
              {/* Academic info of teachers */}
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h3 className="font-bold text-slate-900 text-xs">أولاً: الملف العام للقوة الوظيفية بالقرية/المدرسة</h3>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-bold text-slate-700">العام الدراسي:</span>
                    <input
                      type="text"
                      disabled={!!viewingArchive}
                      value={viewingArchive ? viewingArchive.academicYear : academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-24 text-center text-slate-900 font-bold bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">المؤهلات العلمية السائدة لقوة العمل:</label>
                    <input
                      type="text"
                      disabled={!!viewingArchive}
                      value={viewingArchive ? viewingArchive.employeeProfile.qualification : qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="مثال: بكالوريوس تربية / ماجستير لغة"
                      className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">متوسط سنوات الخبرة للمعينين:</label>
                    <input
                      type="number"
                      disabled={!!viewingArchive}
                      value={viewingArchive ? viewingArchive.employeeProfile.experienceYears : experienceYears}
                      onChange={(e) => setExperienceYears(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">التخصصات العامة الغالبة والنشطة:</label>
                    <input
                      type="text"
                      disabled={!!viewingArchive}
                      value={viewingArchive ? viewingArchive.employeeProfile.specialization : specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="مثال: علمي رياضيات، أدبي لغة عربية"
                      className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Administrative Body Counts */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="font-bold text-slate-900 text-xs">ثانياً: ملاك الهيكل الإداري والقيادي بالمدرسة (أرقام عددية)</h3>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  <AdminCountInput 
                    label="رئيس الإدارة / مدير"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.principal : principal}
                    onChange={setPrincipal}
                  />
                  <AdminCountInput 
                    label="نائب الرئاسة / وكيل"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.vicePrincipal : vicePrincipal}
                    onChange={setVicePrincipal}
                  />
                  <AdminCountInput 
                    label="أخصائي اجتماعي"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.socialWorker : socialWorker}
                    onChange={setSocialWorker}
                  />
                  <AdminCountInput 
                    label="أمين مكتبة"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.librarian : librarian}
                    onChange={setLibrarian}
                  />
                  <AdminCountInput 
                    label="حارس مبنى / عمومي"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.guard : guard}
                    onChange={setGuard}
                  />
                  <AdminCountInput 
                    label="أدوار إشرافية وإدارية أخرى"
                    disabled={!!viewingArchive}
                    value={viewingArchive ? viewingArchive.adminStructure.others : others}
                    onChange={setOthers}
                  />
                </div>
              </div>

              {/* Dynamic total feedback based on above fields */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-center text-xs dark:bg-slate-900/10">
                <span className="text-slate-600 font-bold">مجموع كادر الهيكل الإداري النشط بهذه المدرسة:</span>
                <span className="font-extrabold text-slate-950 text-sm mt-1 sm:mt-0">
                  {((viewingArchive ? viewingArchive.adminStructure.principal : principal) || 0) +
                   ((viewingArchive ? viewingArchive.adminStructure.vicePrincipal : vicePrincipal) || 0) +
                   ((viewingArchive ? viewingArchive.adminStructure.socialWorker : socialWorker) || 0) +
                   ((viewingArchive ? viewingArchive.adminStructure.librarian : librarian) || 0) +
                   ((viewingArchive ? viewingArchive.adminStructure.guard : guard) || 0) +
                   ((viewingArchive ? viewingArchive.adminStructure.others : others) || 0)} فرداً وموظفاً
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: Core Teachers */}
          {subTab === 'core_teachers' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2">
                <h3 className="font-bold text-slate-900 text-xs text-indigo-950">تفصيل المعلمين الرسميين (الأساسيين)</h3>
                {!viewingArchive && (
                  <button
                    onClick={() => {
                      setEditingCoreId(null);
                      setCoreName('');
                      setCoreJobId('');
                      setCoreNationalId('');
                      setCoreFinancialId('');
                      setCoreQual('');
                      setCoreSpec('');
                      setCoreGradYear('');
                      setCoreApptYear('');
                      setShowCoreModal(true);
                    }}
                    className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-1.5 px-3 rounded-lg text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة معلم كشف أساسي</span>
                  </button>
                )}
              </div>

              {/* Core Teachers Table */}
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3">الاسم الكامل للموظف</th>
                      <th className="px-4 py-3">الرقم الوظيفي</th>
                      <th className="px-4 py-3">الرقم الوطني</th>
                      <th className="px-4 py-3">الرقم المالي</th>
                      <th className="px-4 py-3">المؤهل</th>
                      <th className="px-4 py-3">التخصص</th>
                      <th className="px-4 py-3">سنة التخرج</th>
                      <th className="px-4 py-3">سنة التعيين</th>
                      <th className="px-4 py-3">المرحلة</th>
                      <th className="px-4 py-3">المادة</th>
                      {!viewingArchive && <th className="px-4 py-3 text-left">إجراءات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(viewingArchive ? viewingArchive.educationalStructure.coreTeachers : coreTeachers).map((teacher) => (
                      <tr key={teacher.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3.5 font-bold text-slate-900">{teacher.name}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-600">{teacher.jobId}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-600">{teacher.nationalId}</td>
                        <td className="px-4 py-3.5 font-mono text-indigo-700 font-medium">{teacher.financialId}</td>
                        <td className="px-4 py-3.5">{teacher.qualification}</td>
                        <td className="px-4 py-3.5 text-emerald-700 font-medium">{teacher.specialization}</td>
                        <td className="px-4 py-3.5 font-mono">{teacher.graduationYear}</td>
                        <td className="px-4 py-3.5 font-mono">{teacher.appointmentYear}</td>
                        <td className="px-4 py-3.5 text-slate-700">{teacher.currentStage || '-'}</td>
                        <td className="px-4 py-3.5 text-slate-700">{teacher.subjectTaught || '-'}</td>
                        {!viewingArchive && (
                          <td className="px-4 py-3.5 text-left">
                            <div className="flex gap-1 justify-end">
                              <button
                                onClick={() => handleEditCoreClick(teacher)}
                                className="p-1 text-slate-500 hover:text-indigo-600 rounded bg-slate-50"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteCore(teacher.id)}
                                className="p-1 text-slate-500 hover:text-rose-600 rounded bg-slate-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}

                    {(viewingArchive ? viewingArchive.educationalStructure.coreTeachers : coreTeachers).length === 0 && (
                      <tr>
                        <td colSpan={11} className="text-center py-8 text-slate-400 font-medium">
                          لم يتم إدراج أي معلم أساسي في هيكل المدرسة التدريسي بعد.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Volunteer Teachers */}
          {subTab === 'volunteer_teachers' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2">
                <h3 className="font-bold text-slate-900 text-xs text-indigo-950">تفصيل المعلمين غير الرسميين (المتطوعين)</h3>
                {!viewingArchive && (
                  <button
                    onClick={() => {
                      setEditingVolId(null);
                      setVolName('');
                      setVolNationalId('');
                      setVolQual('');
                      setVolSpec('');
                      setVolGradYear('');
                      setVolApptYear('');
                      setShowVolModal(true);
                    }}
                    className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-1.5 px-3 rounded-lg text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة معلم كشف تطوع</span>
                  </button>
                )}
              </div>

              {/* Volunteer Teachers Table */}
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3">الاسم الكامل للمتطوع(ة)</th>
                      <th className="px-4 py-3">الرقم الوطني للمطابقة</th>
                      <th className="px-4 py-3">المؤهل</th>
                      <th className="px-4 py-3">التخصص الدراسي</th>
                      <th className="px-4 py-3">سنة التخرج</th>
                      <th className="px-4 py-3">سنة التعيين/التطوع</th>
                      <th className="px-4 py-3">المرحلة</th>
                      <th className="px-4 py-3">المادة</th>
                      {!viewingArchive && <th className="px-4 py-3 text-left">إجراءات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(viewingArchive ? viewingArchive.educationalStructure.volunteerTeachers : volunteerTeachers).map((teacher) => (
                      <tr key={teacher.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3.5 font-bold text-slate-900">{teacher.name}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-600">{teacher.nationalId}</td>
                        <td className="px-4 py-3.5">{teacher.qualification}</td>
                        <td className="px-4 py-3.5 text-emerald-700 font-medium">{teacher.specialization}</td>
                        <td className="px-4 py-3.5 font-mono">{teacher.graduationYear}</td>
                        <td className="px-4 py-3.5 font-mono">{teacher.volunteerYear}</td>
                        <td className="px-4 py-3.5 text-slate-700">{teacher.currentStage || '-'}</td>
                        <td className="px-4 py-3.5 text-slate-700">{teacher.subjectTaught || '-'}</td>
                        {!viewingArchive && (
                          <td className="px-4 py-3.5 text-left">
                            <div className="flex gap-1 justify-end">
                              <button
                                onClick={() => handleEditVolClick(teacher)}
                                className="p-1 text-slate-500 hover:text-indigo-600 rounded bg-slate-50"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteVol(teacher.id)}
                                className="p-1 text-slate-500 hover:text-rose-600 rounded bg-slate-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}

                    {(viewingArchive ? viewingArchive.educationalStructure.volunteerTeachers : volunteerTeachers).length === 0 && (
                      <tr>
                        <td colSpan={9} className="text-center py-8 text-slate-400 font-medium">
                          لا يتواجد متطوعون مدرجون لهذه المدرسة في سجلات دمج البيانات حالياً.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Archives history list of current school */}
          {subTab === 'archive_history' && (
            <div className="space-y-4 text-xs">
              <h3 className="font-bold text-indigo-950">الأرشيف التاريخي للنسخ الوظيفية المغلبة</h3>
              <p className="text-slate-500 leading-5 text-[11px]">
                فيما يلي سجل الهياكل السنوية التي تم تعديلها وحفظها سابقاً. يمكنك استعراض الكشف السابق في أي وقت كرمز أرشفة للقراءة فقط لمراجعة الفروق والمقارنات بين القوة الوظيفية قديماً وحالياً.
              </p>

              <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-100">
                {currentSchoolArchives.map((arc, i) => (
                  <div key={arc.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-50 transition">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">نسخة هيكل القوى لعام: {arc.academicYear}</span>
                        <span className="bg-slate-100 text-slate-600 text-[9px] px-1.5 py-0.5 rounded font-bold border">كشف مؤرشف</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono">
                        تاريخ الأرشفة الحية: {new Date(arc.archivedAt).toLocaleString('ar-YE')}
                      </p>
                      <div className="flex gap-2 text-[10px] text-slate-500 font-medium pt-1">
                        <span>إداريون: {(arc.adminStructure.principal + arc.adminStructure.vicePrincipal + arc.adminStructure.socialWorker) || 0}</span>
                        <span>•</span>
                        <span>معلمون أساسيون: {arc.educationalStructure.coreTeachers?.length || 0}</span>
                        <span>•</span>
                        <span>متطوعون: {arc.educationalStructure.volunteerTeachers?.length || 0}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setViewingArchive(arc);
                        setSubTab('general_admin'); // إرجاعه للتبويب الأول لقراءة الأرشيف المعروض
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-3 py-1.5 border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg font-bold flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>قراءة واستعراض الأرشيف</span>
                    </button>
                  </div>
                ))}

                {currentSchoolArchives.length === 0 && (
                  <div className="p-8 text-center text-slate-400 font-medium">
                    لا يتوفر رصيد أرشفة تاريخية حتى الآن لهذه المدرسة. بمجرد تعديل وحفظ الكشف الحالي، سيحتفظ النظام بنسخة الهيكل السابق في هذا السجل تلقائياً.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Action Panel Footer */}
        {!viewingArchive && (
          <div className="bg-slate-50 border-t border-slate-100 p-4 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
            <span className="text-slate-500 font-bold">
              تنبيه: سيؤدي حفظ التقرير إلى تفعيل الأرشفة الذاتية الفورية ومزامنة كشف مدرسة {activeSchool.name}.
            </span>
            <button
              onClick={handleSaveWholeReport}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 font-semibold text-white py-2 px-6 rounded-xl active:scale-95 transition-all shadow cursor-pointer"
              id="save-full-staffing-report"
            >
              <Save className="w-4 h-4" />
              <span>حفظ وتثبيت التقرير المحدث للعام {academicYear}</span>
            </button>
          </div>
        )}
      </div>

      {/* MODAL Core teacher addition */}
      {showCoreModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-right" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl w-full max-w-lg space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2 text-sm">
              {editingCoreId ? 'تعديل بيانات معلم كادر أساسي' : 'إضافة معلم أساسي للكادر التدريسي'}
            </h3>

            <form onSubmit={handleSaveCoreTeacher} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {modalError && (
                <div id="core-unique-error" className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-lg p-3 text-right">
                  {modalError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">عبد الإله/الاسم الرباعي الكامل:</label>
                  <input
                    type="text"
                    required
                    value={coreName}
                    onChange={(e) => setCoreName(e.target.value)}
                    placeholder="الاسم الرباعي"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">الرقم الوظيفي (كشف الخدمة):</label>
                  <input
                    type="text"
                    required
                    value={coreJobId}
                    onChange={(e) => setCoreJobId(e.target.value)}
                    placeholder="مثال: 711200"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">الرقم الوطني الشخصي:</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={coreNationalId}
                    onChange={(e) => setCoreNationalId(e.target.value)}
                    placeholder="مثال: 1019283745"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">الرقم المالي (البنك/الميزانية):</label>
                  <input
                    type="text"
                    required
                    value={coreFinancialId}
                    onChange={(e) => setCoreFinancialId(e.target.value)}
                    placeholder="مثال: FIN-1049"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">المؤهل الدراسي الرسمي:</label>
                  <input
                    type="text"
                    required
                    value={coreQual}
                    onChange={(e) => setCoreQual(e.target.value)}
                    placeholder="مثال: بكالوريوس كيمياء تربية"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">تخصص العمل الإداري والتعليمي:</label>
                  <input
                    type="text"
                    required
                    value={coreSpec}
                    onChange={(e) => setCoreSpec(e.target.value)}
                    placeholder="مثال: علوم وفيزياء"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">سنة التخرج الجامعي:</label>
                  <input
                    type="text"
                    required
                    value={coreGradYear}
                    onChange={(e) => setCoreGradYear(e.target.value)}
                    placeholder="مثال: 2011"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">سنة التعيين بالوزارة:</label>
                  <input
                    type="text"
                    required
                    value={coreApptYear}
                    onChange={(e) => setCoreApptYear(e.target.value)}
                    placeholder="مثال: 2014"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">المرحلة الدراسية الحالية:</label>
                  <input
                    type="text"
                    value={coreStage}
                    onChange={(e) => setCoreStage(e.target.value)}
                    placeholder="مثال: أساسي / ثانوي"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-sans"
                  />
                </div>
                <div className="space-y-1 font-sans">
                  <label className="font-bold text-slate-700 block bg-transparent">المادة التي يدرسها:</label>
                  <input
                    type="text"
                    value={coreSubject}
                    onChange={(e) => setCoreSubject(e.target.value)}
                    placeholder="مثال: رياضيات / لغة عربية"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 text-xs border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCoreModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold"
                >
                  {editingCoreId ? 'تعديل المعلم' : 'إضافة للكشف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL Volunteer teacher addition */}
      {showVolModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-right" dir="rtl">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl w-full max-w-md space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-2 text-sm">
              {editingVolId ? 'تعديل بيانات معلم متطوع' : 'تسجيل معلم متطوع جديد بالهيكل'}
            </h3>

            <form onSubmit={handleSaveVolTeacher} className="space-y-4 text-xs">
              {modalError && (
                <div id="vol-unique-error" className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-lg p-3 text-right">
                  {modalError}
                </div>
              )}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">الاسم الرباعي الكامل للمتطوع:</label>
                <input
                  type="text"
                  required
                  value={volName}
                  onChange={(e) => setVolName(e.target.value)}
                  placeholder="الاسم الرباعي"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">الرقم الوطني (مهم للمطابقة):</label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={volNationalId}
                  onChange={(e) => setVolNationalId(e.target.value)}
                  placeholder="رقم البطاقة الشخصية"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">المؤهل الدراسي للتعليم:</label>
                <input
                  type="text"
                  required
                  value={volQual}
                  onChange={(e) => setVolQual(e.target.value)}
                  placeholder="مثال: بكالوريوس لغة عربية"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">مدخل العمل التدريسي والتخصص:</label>
                <input
                  type="text"
                  required
                  value={volSpec}
                  onChange={(e) => setVolSpec(e.target.value)}
                  placeholder="علمي/معلم فصول/إسلاميات"
                  className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">سنة التخرج:</label>
                  <input
                    type="text"
                    required
                    value={volGradYear}
                    onChange={(e) => setVolGradYear(e.target.value)}
                    placeholder="2020"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">تاريخ بدء التطوع:</label>
                  <input
                    type="text"
                    required
                    value={volApptYear}
                    onChange={(e) => setVolApptYear(e.target.value)}
                    placeholder="2023"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block text-right">المرحلة الدراسية الحالية:</label>
                  <input
                    type="text"
                    value={volStage}
                    onChange={(e) => setVolStage(e.target.value)}
                    placeholder="مثال: أساسي / ثانوي"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none font-sans text-right"
                  />
                </div>
                <div className="space-y-1 font-sans text-right">
                  <label className="font-bold text-slate-700 block">المادة التي يدرسها:</label>
                  <input
                    type="text"
                    value={volSubject}
                    onChange={(e) => setVolSubject(e.target.value)}
                    placeholder="مثال: لغة مستقلة"
                    className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 text-xs border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowVolModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-bold"
                >
                  {editingVolId ? 'تعديل المتطوع' : 'تسجيل المتطوع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// مكون فرعي لشكل وحقول الأرقام الإدارية
interface AdminCountInputProps {
  label: string;
  disabled: boolean;
  value: number;
  onChange: (val: number) => void;
}

function AdminCountInput({ label, disabled, value, onChange }: AdminCountInputProps) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-right space-y-1">
      <label className="text-[10px] font-bold text-slate-600 block leading-4 truncate" title={label}>{label}</label>
      <input
        type="number"
        disabled={disabled}
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
        className="w-full bg-white text-slate-900 border border-slate-200 font-black font-mono text-center text-base rounded-md py-1 disabled:bg-slate-100 disabled:text-slate-500"
      />
    </div>
  );
}
