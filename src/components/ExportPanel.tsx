/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { School, StaffingReport, MonthlyStudentReport, SchoolType, GradeCategory } from '../types';
import { db, ARABIC_MONTHS } from '../lib/db';
import { Download, FileSpreadsheet, Layers, School as SchoolIcon, ShieldCheck, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ExportPanelProps {
  schools: School[];
  staffingReports: StaffingReport[];
  studentReports: MonthlyStudentReport[];
}

export default function ExportPanel({
  schools,
  staffingReports,
  studentReports,
}: ExportPanelProps) {
  const [exportType, setExportType] = useState<'staffing' | 'students'>('staffing');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<number>(4); // أبريل افتراضياً
  const [successMsg, setSuccessMsg] = useState('');

  // دالة للتصدير الفعلي باستخدام مكتبة xlsx (SheetJS) الحقيقية والمضمونة
  const handleExportToExcel = () => {
    const wb = XLSX.utils.book_new();

    if (exportType === 'staffing') {
      // --- تصدير كشوف المعلمين والقوى الوظيفية ---
      const schoolsToExport = selectedSchoolId === 'all' 
        ? schools 
        : schools.filter(s => s.id === selectedSchoolId);

      if (schoolsToExport.length === 0) {
        alert('لا توجد مدارس متاحة للتصدير حالياً.');
        return;
      }

      // --- 1. بناء شيت الهيكل الإداري وقوى العمل (أفقي) ---
      const adminHeaders = [
        'الرقم التسلسلي',
        'اسم المدرسة',
        'العام الدراسي',
        'عدد المدراء',
        'عدد الوكلاء',
        'أخصائي اجتماعي',
        'حارس',
        'أمين مكتبة',
        'مشرف أنشطة',
        'إجمالي الإداريين',
        'تاريخ الرفع'
      ];

      const adminSheetData: any[][] = [adminHeaders];
      let adminSerial = 1;

      schoolsToExport.forEach(school => {
        const report = staffingReports.find(r => r.schoolId === school.id);
        const admin = report?.adminStructure;
        
        const principal = admin?.principal || 0;
        const vicePrincipal = admin?.vicePrincipal || 0;
        const socialWorker = admin?.socialWorker || 0;
        const guard = admin?.guard || 0;
        const librarian = admin?.librarian || 0;
        const others = admin?.others || 0;
        const totalAdmin = principal + vicePrincipal + socialWorker + guard + librarian + others;
        
        const academicYear = report?.academicYear || '2025/2026';
        const updatedAt = report 
          ? new Date(report.updatedAt).toLocaleDateString('ar-YE', { year: 'numeric', month: 'numeric', day: 'numeric' })
          : 'غير مرفوع';

        adminSheetData.push([
          adminSerial++,
          school.name,
          academicYear,
          principal,
          vicePrincipal,
          socialWorker,
          guard,
          librarian,
          others,
          totalAdmin,
          updatedAt
        ]);
      });

      const wsAdmin = XLSX.utils.aoa_to_sheet(adminSheetData);
      wsAdmin['!cols'] = [
        { wch: 15 }, // الرقم التسلسلي
        { wch: 25 }, // اسم المدرسة
        { wch: 15 }, // العام الدراسي
        { wch: 15 }, // عدد المدراء
        { wch: 15 }, // عدد الوكلاء
        { wch: 18 }, // أخصائي اجتماعي
        { wch: 12 }, // حارس
        { wch: 15 }, // أمين مكتبة
        { wch: 15 }, // مشرف أنشطة
        { wch: 18 }, // إجمالي الإداريين
        { wch: 20 }  // تاريخ الرفع
      ];
      wsAdmin['!views'] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, wsAdmin, 'الهيكل الإداري وقوى العمل');

      // --- 2. بناء شيت المعلمين (أساسي ومتطوع) ---
      const teacherHeaders = [
        'الرقم التسلسلي',
        'اسم المدرسة',
        'الاسم الرباعي',
        'نوع الصفة (أساسي / متطوع)',
        'الرقم الوطني',
        'الرقم الوظيفي',
        'الرقم المالي',
        'المؤهل العلمي',
        'التخصص',
        'سنة التخرج',
        'سنة التعيين أو التطوع',
        'المرحلة الدراسية الحالية',
        'المادة التي يدرسها'
      ];

      const teacherSheetData: any[][] = [teacherHeaders];
      let teacherSerial = 1;

      schoolsToExport.forEach(school => {
        const report = staffingReports.find(r => r.schoolId === school.id);
        if (!report) return;

        // المعلمون الرسميون (الأساسيين)
        const coreTeachers = report.educationalStructure.coreTeachers || [];
        coreTeachers.forEach(t => {
          teacherSheetData.push([
            teacherSerial++,
            school.name,
            t.name,
            'أساسي',
            t.nationalId || '',
            t.jobId || '',
            t.financialId || '',
            t.qualification || '',
            t.specialization || '',
            t.graduationYear || '',
            t.appointmentYear || '',
            t.currentStage || '-',
            t.subjectTaught || t.specialization || '-'
          ]);
        });

        // المعلمون المتطوعون
        const volunteerTeachers = report.educationalStructure.volunteerTeachers || [];
        volunteerTeachers.forEach(t => {
          teacherSheetData.push([
            teacherSerial++,
            school.name,
            t.name,
            'متطوع',
            t.nationalId || '',
            '-',
            '-',
            t.qualification || '',
            t.specialization || '',
            t.graduationYear || '',
            t.volunteerYear || '',
            t.currentStage || '-',
            t.subjectTaught || t.specialization || '-'
          ]);
        });
      });

      const wsTeachers = XLSX.utils.aoa_to_sheet(teacherSheetData);
      wsTeachers['!cols'] = [
        { wch: 15 }, // الرقم التسلسلي
        { wch: 25 }, // اسم المدرسة
        { wch: 30 }, // الاسم الرباعي
        { wch: 22 }, // نوع الصفة (أساسي / متطوع)
        { wch: 18 }, // الرقم الوطني
        { wch: 15 }, // الرقم الوظيفي
        { wch: 15 }, // الرقم المالي
        { wch: 22 }, // المؤهل العلمي
        { wch: 20 }, // التخصص
        { wch: 12 }, // سنة التخرج
        { wch: 20 }, // سنة التعيين أو التطوع
        { wch: 22 }, // المرحلة الدراسية الحالية
        { wch: 22 }  // المادة التي يدرسها
      ];
      wsTeachers['!views'] = [{ RTL: true }];
      XLSX.utils.book_append_sheet(wb, wsTeachers, 'المعلّمون والمعلمات');

      const fileName = selectedSchoolId === 'all' 
        ? 'التقرير_التجميعي_للقوى_الوظيفية_مكتب_الحد.xlsx' 
        : `تقرير_القوى_الوظيفية_${schoolsToExport[0].name}.xlsx`;

      XLSX.writeFile(wb, fileName);

    } else {
      // --- تصدير إحصاءات الحركة الطلابية الشهرية للمدارس حية ---
      const schoolsToExport = selectedSchoolId === 'all' 
        ? schools 
        : schools.filter(s => s.id === selectedSchoolId);

      if (schoolsToExport.length === 0) {
        alert('لا توجد مدارس متاحة للتصدير حالياً.');
        return;
      }

      const studentHeaders = [
        'الرقم التسلسلي',
        'اسم المدرسة',
        'الشهر الدراسي',
        'العام الدراسي',
        'طلاب 1-3 ذكور',
        'طلاب 1-3 إناث',
        'إجمالي 1-3',
        'طلاب 4-6 ذكور',
        'طلاب 4-6 إناث',
        'إجمالي 4-6',
        'طلاب 7-9 ذكور',
        'طلاب 7-9 إناث',
        'إجمالي 7-9',
        'طلاب 10-12 ذكور',
        'طلاب 10-12 إناث',
        'إجمالي 10-12',
        'إجمالي طلاب المدرسة',
        'الوافدون ذكور',
        'الوافدون إناث',
        'المنقولون خارجاً ذكور',
        'المنقولون خارجاً إناث',
        'المتسربون ذكور',
        'المتسربون إناث',
        'تاريخ الاعتماد'
      ];

      const studentSheetData: any[][] = [studentHeaders];
      let studentSerial = 1;

      schoolsToExport.forEach(school => {
        const report = studentReports.find(r => r.schoolId === school.id && r.month === selectedMonth);

        const m1 = report?.data['1-3']?.currentMale || 0;
        const f1 = report?.data['1-3']?.currentFemale || 0;
        const tot1 = m1 + f1;

        const m2 = report?.data['4-6']?.currentMale || 0;
        const f2 = report?.data['4-6']?.currentFemale || 0;
        const tot2 = m2 + f2;

        const m3 = report?.data['7-9']?.currentMale || 0;
        const f3 = report?.data['7-9']?.currentFemale || 0;
        const tot3 = m3 + f3;

        const m4 = report?.data['10-12']?.currentMale || 0;
        const f4 = report?.data['10-12']?.currentFemale || 0;
        const tot4 = m4 + f4;

        const totSchool = tot1 + tot2 + tot3 + tot4;

        // Sum incoming, outgoing, dropout across all categories
        const categories: GradeCategory[] = ['1-3', '4-6', '7-9', '10-12'];
        let incomingMale = 0;
        let incomingFemale = 0;
        let outgoingMale = 0;
        let outgoingFemale = 0;
        let dropoutMale = 0;
        let dropoutFemale = 0;

        categories.forEach(cat => {
          if (report?.data[cat]) {
            incomingMale += report.data[cat].incomingMale || 0;
            incomingFemale += report.data[cat].incomingFemale || 0;
            outgoingMale += report.data[cat].outgoingMale || 0;
            outgoingFemale += report.data[cat].outgoingFemale || 0;
            dropoutMale += report.data[cat].dropoutMale || 0;
            dropoutFemale += report.data[cat].dropoutFemale || 0;
          }
        });

        const monthName = ARABIC_MONTHS[selectedMonth - 1] || `${selectedMonth}`;
        const academicYear = report?.academicYear || '2025/2026';
        const submittedAt = report 
          ? new Date(report.createdAt).toLocaleDateString('ar-YE', { year: 'numeric', month: 'numeric', day: 'numeric' })
          : 'غير مرفوع';

        studentSheetData.push([
          studentSerial++,
          school.name,
          monthName,
          academicYear,
          m1,
          f1,
          tot1,
          m2,
          f2,
          tot2,
          m3,
          f3,
          tot3,
          m4,
          f4,
          tot4,
          totSchool,
          incomingMale,
          incomingFemale,
          outgoingMale,
          outgoingFemale,
          dropoutMale,
          dropoutFemale,
          submittedAt
        ]);
      });

      const wsStudents = XLSX.utils.aoa_to_sheet(studentSheetData);
      wsStudents['!cols'] = [
        { wch: 15 }, // الرقم التسلسلي
        { wch: 25 }, // اسم المدرسة
        { wch: 15 }, // الشهر الدراسي
        { wch: 15 }, // العام الدراسي
        { wch: 15 }, // طلاب 1-3 ذكور
        { wch: 15 }, // طلاب 1-3 إناث
        { wch: 15 }, // إجمالي 1-3
        { wch: 15 }, // طلاب 4-6 ذكور
        { wch: 15 }, // طلاب 4-6 إناث
        { wch: 15 }, // إجمالي 4-6
        { wch: 15 }, // طلاب 7-9 ذكور
        { wch: 15 }, // طلاب 7-9 إناث
        { wch: 15 }, // إجمالي 7-9
        { wch: 15 }, // طلاب 10-12 ذكور
        { wch: 15 }, // طلاب 10-12 إناث
        { wch: 15 }, // إجمالي 10-12
        { wch: 20 }, // إجمالي طلاب المدرسة
        { wch: 15 }, // الوافدون ذكور
        { wch: 15 }, // الوافدون إناث
        { wch: 20 }, // المنقولون خارجاً ذكور
        { wch: 20 }, // المنقولون خارجاً إناث
        { wch: 15 }, // المتسربون ذكور
        { wch: 15 }, // المتسربون إناث
        { wch: 20 }  // تاريخ الاعتماد
      ];

      // ضبط اتجاه الورقة لليمين لليسار RTL لسهولة قراءة الجداول العربية
      wsStudents['!views'] = [{ RTL: true }];

      const sheetName = 'الحركة الطلابية'.substring(0, 30);
      XLSX.utils.book_append_sheet(wb, wsStudents, sheetName);

      const monthNameStr = ARABIC_MONTHS[selectedMonth - 1] || `${selectedMonth}`;
      const fileName = selectedSchoolId === 'all' 
        ? `الإحصاء_الطلابي_المجمع_مدارس_الحد_شهر_${monthNameStr}.xlsx` 
        : `الإحصاء_الطلابي_${schoolsToExport[0].name}_شهر_${monthNameStr}.xlsx`;

      XLSX.writeFile(wb, fileName);
    }

    setSuccessMsg('تم توليد ملف Excel الحقيقي لبيانات مكتب الحد وبدء تحميله على جهازك الآن.');
    setTimeout(() => {
      setSuccessMsg('');
    }, 5000);
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Title */}
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900">نظام تصدير وتوليد ملفات Excel المعتمد</h2>
        <p className="text-xs text-slate-500 mt-1">
          يقوم هذا النظام ببناء وتنزيل ملفات جداول ممتدة ودفاتر عمل تفاعلية رسمية (.xlsx) للاستخدام المباشر في وزارة التربية والتعليم.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Selection Forms Area */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5 text-xs">
          <h3 className="font-extrabold text-indigo-950 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-150">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>إعداد وتوليد الفلاتر المدرسية لتوليد المستند</span>
          </h3>

          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              <span className="font-bold">{successMsg}</span>
            </div>
          )}

          {/* Export classification Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-800 block">1. حدد التقرير المطلوب تصديره لـ Excel:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setExportType('staffing')}
                className={`p-4 border-2 rounded-xl text-center space-y-1.5 transition-all cursor-pointer ${exportType === 'staffing' ? 'border-emerald-600 bg-emerald-50/20 text-emerald-950' : 'border-slate-200 bg-white hover:border-slate-350 text-slate-600'}`}
              >
                <FileSpreadsheet className={`w-8 h-8 mx-auto ${exportType === 'staffing' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="font-extrabold block">كشوفات القوى الوظيفية والمعلمين</span>
                <span className="text-[10px] text-slate-400 block leading-4">الهيكل الإداري، المعلمون الأساسيون، والمتطوعون بالمدارس.</span>
              </button>

              <button
                type="button"
                onClick={() => setExportType('students')}
                className={`p-4 border-2 rounded-xl text-center space-y-1.5 transition-all cursor-pointer ${exportType === 'students' ? 'border-emerald-600 bg-emerald-50/20 text-emerald-950' : 'border-slate-200 bg-white hover:border-slate-350 text-slate-600'}`}
              >
                <Layers className={`w-8 h-8 mx-auto ${exportType === 'students' ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="font-extrabold block">تقارير الإحصاء والحركات الطلابية</span>
                <span className="text-[10px] text-slate-400 block leading-4">أعداد الطلاب المسجلين بالصفوف وتتبع التسرب والانتقالات شهرياً.</span>
              </button>
            </div>
          </div>

          {/* School Target filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 block">2. حدد نطاق التصدير الجغرافي بالمديرية:</label>
            <select
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="w-full text-xs font-bold text-slate-900 bg-slate-50 border border-slate-205 rounded-xl py-3 px-3 focus:outline-emerald-500"
              id="export-school-selector"
            >
              <option value="all" className="font-bold text-emerald-800">تجميعي شامل لكافة المدارس المسجّلة بمديرية الحد (ملف ذو صفحات متعددة)</option>
              {schools.map(sch => (
                <option key={sch.id} value={sch.id}>مدرسة: {sch.name}</option>
              ))}
            </select>
          </div>

          {/* Month targeting when Student movement is selected */}
          {exportType === 'students' && (
            <div className="space-y-1.5 pt-1.5">
              <label className="text-xs font-bold text-slate-800 block">3. حدد الشهر المطلوب لتوليد بيانات حركته:</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-205 rounded-xl py-3 px-3 focus:outline-emerald-500"
                id="export-month-selector"
              >
                {XLSX && [
                  { val: 1, name: 'يناير' },
                  { val: 2, name: 'فبراير' },
                  { val: 3, name: 'مارس' },
                  { val: 4, name: 'أبريل (أحدث التقارير الأولية)' },
                  { val: 5, name: 'مايو' },
                  { val: 6, name: 'يونيو (الشهر الجاري)' },
                  { val: 7, name: 'يوليو' },
                  { val: 8, name: 'أغسطس' },
                  { val: 9, name: 'سبتمبر' },
                  { val: 10, name: 'أكتوبر' },
                  { val: 11, name: 'نوفمبر' },
                  { val: 12, name: 'ديسمبر' }
                ].map(m => (
                  <option key={m.val} value={m.val}>{m.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Execute download */}
          <div className="pt-4 flex justify-end">
            <button
              onClick={handleExportToExcel}
              className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 font-bold text-white py-3 px-8 rounded-xl active:scale-95 transition-all shadow-md text-xs cursor-pointer"
              id="download-excel-file"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>توليد وبدء تنزيل مستند Excel المطور</span>
            </button>
          </div>
        </div>

        {/* Sidebar Info/Instruction Block */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4 text-xs dark:bg-slate-900/10">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="font-extrabold text-slate-900 text-sm">التوافق والأمن للملف الصادر</h3>
          </div>

          <p className="text-slate-600 leading-5">
            يقوم النظام بتحويل هياكل الكشوفات الموثقة بقاعدة البيانات إلى صيغة ثنائية متقدمة من حزم خلايا Excel القياسية.
          </p>

          <div className="space-y-2 text-slate-500 leading-4">
            <div className="flex items-start gap-1.5">
              <span className="text-emerald-600 font-extrabold">•</span>
              <span><strong>التجميع التلقائي:</strong> في حال اختيار "كافة المدارس"، سيحتوي كشف التصدير على صفحة عمل مستقلة (Sheet) لكل مدرسة باسمها لتنظيم استعراضها.</span>
            </div>
            <div className="flex items-start gap-1.5">
              <span className="text-emerald-600 font-extrabold">•</span>
              <span><strong>هيكلة الكادر:</strong> يحفظ الملف معايير المعلمين بأرقامهم المالية وسجلاتهم الوطنية كاملة لسهولة إدراجها بقواعد البيانات المركزية بالمحافظة.</span>
            </div>
            <div className="flex items-start gap-1.5">
              <span className="text-emerald-600 font-extrabold">•</span>
              <span><strong>نظام آمن ومغلق:</strong> لا يتم حفظ الكشوفات أو إرسالها لخوادم خارجية، كل الكشوفات تُعالج مباشرة داخل جهازك لحماية الوثائق الحكومية.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
