/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { School, MonthlyStudentReport, GradeCategory, StudentCategoryData, SchoolType } from '../types';
import { db, ARABIC_MONTHS } from '../lib/db';
import { Check, ClipboardCheck, History, Calendar, HelpCircle, Save, TrendingUp, ChevronDown, ChevronUp } from 'lucide-react';

interface StudentReportManagerProps {
  schools: School[];
  selectedSchoolId: string | null;
  onRefreshData: () => void;
}

// الفئات الافتراضية المناسبة لكل نوع مدرسة
const CATEGORIES: Record<GradeCategory, string> = {
  '1-3': 'الصفوف الأولية [1 - 3]',
  '4-6': 'الصفوف المتوسطة [4 - 6]',
  '7-9': 'الصفوف العليا أساسي [7 - 9]',
  '10-12': 'الصفوف الثانوية [10 - 12]'
};

export default function StudentReportManager({
  schools,
  selectedSchoolId,
  onRefreshData,
}: StudentReportManagerProps) {
  const [activeSchoolId, setActiveSchoolId] = useState('');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  
  // دورتي التدوير الزمني الشهري والسنوي
  const [reportYear, setReportYear] = useState(2026);
  const [reportMonth, setReportMonth] = useState(6); // يونيو بشكل تبيولوجى

  // كتل البيانات المتركزة على مدخلات الفئات النشطة بالمدرسة
  const [gridData, setGridData] = useState<Record<GradeCategory, StudentCategoryData>>(() => {
    // بناء قيم فارغة للتهيئة
    const empty: any = {};
    Object.keys(CATEGORIES).forEach(k => {
      empty[k] = { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 };
    });
    return empty;
  });

  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const activeSchool = schools.find(s => s.id === activeSchoolId) || schools[0];

  useEffect(() => {
    if (selectedSchoolId) {
      setActiveSchoolId(selectedSchoolId);
    } else if (schools.length > 0 && !activeSchoolId) {
      setActiveSchoolId(schools[0].id);
    }
  }, [selectedSchoolId, schools]);

  // تحميل تقرير مدرسي لشهر وسنة معينة إذا وجد مسبقاً، أو تهيئته بقيم فارغة تماماً
  useEffect(() => {
    if (activeSchoolId) {
      const allReports = db.getStudentReports();
      const match = allReports.find(r => r.schoolId === activeSchoolId && r.year === reportYear && r.month === reportMonth);
      if (match) {
        setGridData(JSON.parse(JSON.stringify(match.data)));
        setAcademicYear(match.academicYear || '2025/2026');
      } else {
        // تهيئة كشف فارغ
        const empty: any = {};
        Object.keys(CATEGORIES).forEach(k => {
          empty[k] = { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 };
        });
        setGridData(empty);
      }
    }
  }, [activeSchoolId, reportYear, reportMonth]);

  // جلب كافة التقارير السابقة للمدرسة النشطة لعرضها في جدول تاريخي مؤرشف
  const pastSchoolReports = activeSchoolId ? db.getStudentReportsForSchool(activeSchoolId) : [];

  // تحديد أي الفئات يجب أن تظهر وفقاً لنوع المدرسة لتطبيق (التكيف التلقائي للمرحلة)
  const getActiveCategoriesForSchool = (school: School): GradeCategory[] => {
    if (!school) return [];
    if (school.type === SchoolType.Basic) {
      return ['1-3', '4-6', '7-9'];
    } else if (school.type === SchoolType.Secondary) {
      return ['10-12'];
    } else {
      // مشترك (1-12) يجمع كل شيء
      return ['1-3', '4-6', '7-9', '10-12'];
    }
  };

  const activeCategories = activeSchool ? getActiveCategoriesForSchool(activeSchool) : [];

  const handleInputChange = (
    cat: GradeCategory, 
    field: keyof StudentCategoryData, 
    val: number
  ) => {
    setGridData(prev => ({
      ...prev,
      [cat]: {
        ...prev[cat],
        [field]: Math.max(0, val)
      }
    }));
  };

  const handleSaveStudentMonth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchoolId) return;

    db.saveStudentReport(
      activeSchoolId,
      reportYear,
      reportMonth,
      academicYear,
      gridData
    );

    setSuccessMsg(`تم تصدير وتأمين تقرير الإحصاء الطلابي لـ شهر (${ARABIC_MONTHS[reportMonth - 1]} / ${reportYear}) بنجاح كنسخة مغلقة ومؤرشفة.`);
    onRefreshData();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
      setSuccessMsg('');
    }, 5000);
  };

  const toggleReportExpand = (id: string) => {
    setExpandedReportId(expandedReportId === id ? null : id);
  };

  if (schools.length === 0) {
    return (
      <div className="bg-white border rounded-2xl p-8 text-center text-slate-500 text-xs text-right" dir="rtl">
        لم يسجّل مكتب التربية بالحد أي مدارس بعد. يرجى التوجّه إلى لوحة "إدارة المدارس" أولاً.
      </div>
    );
  }

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* School and Date Selector */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <label className="text-xs font-bold text-slate-700 block">حدد اسم المدرسة وتقرير الشهر المراد بناؤه وتوثيقه:</label>
        
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <select
              value={activeSchoolId}
              onChange={(e) => setActiveSchoolId(e.target.value)}
              className="w-full text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              id="student-school-selector"
            >
              {schools.map(sch => (
                <option key={sch.id} value={sch.id}>{sch.name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={reportMonth}
              onChange={(e) => setReportMonth(parseInt(e.target.value))}
              className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none"
              id="student-month-selector"
            >
              {ARABIC_MONTHS.map((name, idx) => (
                <option key={idx} value={idx + 1}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={reportYear}
              onChange={(e) => setReportYear(parseInt(e.target.value))}
              className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none"
              id="student-year-selector"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
              <option value={2024}>2024</option>
            </select>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-start gap-2 text-xs">
          <Check className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
          <p className="font-medium leading-5">{successMsg}</p>
        </div>
      )}

      {/* Main Dynamic Entry Matrix Grid / Form */}
      <form onSubmit={handleSaveStudentMonth} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-xs">
        
        {/* Banner with dynamically matching title and responsive elements */}
        <div className="bg-slate-900 text-white p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800">
          <div>
            <h3 className="font-bold text-sm">بيانات الحركة الطلابية لـ شهر: ({ARABIC_MONTHS[reportMonth - 1]} / {reportYear})</h3>
            <p className="text-[10px] text-slate-400 mt-1">كشف حركة النقل والتسرب والإحصاء في مدرسة {activeSchool?.name}</p>
          </div>
          <div className="flex gap-2 items-center text-[10px] text-slate-300">
            <span>العام الدراسي:</span>
            <input
              type="text"
              required
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-20 text-center text-slate-900 bg-white font-bold px-1.5 py-0.5 rounded border-none outline-none"
            />
          </div>
        </div>

        {/* Categories form input groups */}
        <div className="p-6 space-y-8">
          {activeCategories.map((catKey) => {
            const data = gridData[catKey];
            const categoryTotal = (data?.currentMale || 0) + (data?.currentFemale || 0);

            return (
              <div key={catKey} className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-4">
                {/* Category Header Title */}
                <div className="flex justify-between items-center border-b border-slate-250 pb-2.5">
                  <span className="font-extrabold text-slate-900 text-sm text-indigo-950">{CATEGORIES[catKey]}</span>
                  <div className="bg-indigo-50 text-indigo-800 font-extrabold px-3 py-1 rounded-md text-[10px]">
                    المجموع: {categoryTotal} طالب/ـة
                  </div>
                </div>

                {/* Sub Inputs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Column 1: Current counts */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <span className="font-bold text-slate-850 block border-b border-slate-100 pb-1.5">الطلاب الحاليين بالفئة:</span>
                    <StudentNumericMiniInput 
                      label="ذكور"
                      value={data?.currentMale}
                      onChange={(val) => handleInputChange(catKey, 'currentMale', val)}
                    />
                    <StudentNumericMiniInput 
                      label="إناث"
                      value={data?.currentFemale}
                      onChange={(val) => handleInputChange(catKey, 'currentFemale', val)}
                    />
                  </div>

                  {/* Column 2: Incoming counts */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <span className="font-bold text-blue-800 block border-b border-slate-100 pb-1.5">الوافدين للمدرسة هذا الشهر:</span>
                    <StudentNumericMiniInput 
                      label="ذكور وافدين"
                      value={data?.incomingMale}
                      onChange={(val) => handleInputChange(catKey, 'incomingMale', val)}
                    />
                    <StudentNumericMiniInput 
                      label="إناث وافدات"
                      value={data?.incomingFemale}
                      onChange={(val) => handleInputChange(catKey, 'incomingFemale', val)}
                    />
                  </div>

                  {/* Column 3: Outgoing counts */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <span className="font-bold text-amber-800 block border-b border-slate-100 pb-1.5">المنقولين خارج المدرسة للقرى:</span>
                    <StudentNumericMiniInput 
                      label="ذكور معزولين"
                      value={data?.outgoingMale}
                      onChange={(val) => handleInputChange(catKey, 'outgoingMale', val)}
                    />
                    <StudentNumericMiniInput 
                      label="إناث معزولات"
                      value={data?.outgoingFemale}
                      onChange={(val) => handleInputChange(catKey, 'outgoingFemale', val)}
                    />
                  </div>

                  {/* Column 4: Dropout counts */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                    <span className="font-bold text-rose-800 block border-b border-slate-100 pb-1.5">المتسربين (تاركي مقاعد الدراسة):</span>
                    <StudentNumericMiniInput 
                      label="ذكور متسربين"
                      value={data?.dropoutMale}
                      onChange={(val) => handleInputChange(catKey, 'dropoutMale', val)}
                    />
                    <StudentNumericMiniInput 
                      label="إناث متسربات"
                      value={data?.dropoutFemale}
                      onChange={(val) => handleInputChange(catKey, 'dropoutFemale', val)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lock Submit and Save details */}
        <div className="bg-slate-50 border-t border-slate-100 p-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-slate-500 font-bold leading-5">
            عند حفظ الكشف، يقوم النظام بتخزينه وتعبئته مباشرة بالعام الدراسي {academicYear} وتأمين أرشيف مستقل للشهر الجاري في قاعدة البيانات.
          </p>
          <button
            type="submit"
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl shadow active:scale-95 transition cursor-pointer"
            id="save-monthly-student-report"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>حفظ وأرشفة الكشف الشهري</span>
          </button>
        </div>
      </form>

      {/* Archived Student Reports Log of the active school */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-emerald-600" />
          <h3 className="font-extrabold text-slate-900 border-none pb-0 text-base">سجل التقارير الشهرية المؤرشفة للمدرسة</h3>
        </div>

        <p className="text-xs text-slate-500 leading-5">
          فيما يلي قائمة تاريخ تتبع التقارير الشهرية المسجلة وتفاصيل حركات الطلاب المعتمدة لهذه المدرسة. اضغط على أي شهر لعرض وحصر حركاته بالتفصيل.
        </p>

        <div className="space-y-3">
          {pastSchoolReports.map((rep) => {
            const isExpanded = expandedReportId === rep.id;
            
            // حساب مجاميع سريعة
            let currentSum = 0;
            let incomingSum = 0;
            let outgoingSum = 0;
            let dropoutSum = 0;

            Object.values(rep.data).forEach(cat => {
              currentSum += (cat.currentMale || 0) + (cat.currentFemale || 0);
              incomingSum += (cat.incomingMale || 0) + (cat.incomingFemale || 0);
              outgoingSum += (cat.outgoingMale || 0) + (cat.outgoingFemale || 0);
              dropoutSum += (cat.dropoutMale || 0) + (cat.dropoutFemale || 0);
            });

            return (
              <div key={rep.id} className="border border-slate-100 rounded-xl overflow-hidden transition-all text-xs">
                {/* Header click bar */}
                <div 
                  onClick={() => toggleReportExpand(rep.id)}
                  className="bg-slate-50 p-4 flex justify-between items-center gap-3 cursor-pointer hover:bg-slate-100/50 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">تقرير شهر ({rep.monthName} / {rep.year})</span>
                      <span className="text-[9px] bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 border border-emerald-150 rounded">مؤرشف مغلق</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">تاريخ الحفظ والتوثيق: {new Date(rep.createdAt).toLocaleString('ar-YE')}</p>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="hidden md:flex gap-4 text-[10px] text-slate-500 font-medium">
                      <span>إجمالي الطلاب: <strong className="text-slate-800">{currentSum}</strong></span>
                      <span>•</span>
                      <span>الوافدين: <strong className="text-indigo-600">{incomingSum}</strong></span>
                      <span>•</span>
                      <span>المتسربين: <strong className="text-rose-600">{dropoutSum}</strong></span>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </div>

                {/* Expanded Details Table */}
                {isExpanded && (
                  <div className="p-4 bg-white border-t border-slate-100 overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                        <tr>
                          <th className="px-3 py-2">مرحلة الفئة العمرية</th>
                          <th className="px-3 py-2 text-center">الطلاب (ذكور|إناث|الإجمالي)</th>
                          <th className="px-3 py-2 text-center">الوافدون (ذكور|إناث)</th>
                          <th className="px-3 py-2 text-center">المنقولون لبرة (ذكور|إناث)</th>
                          <th className="px-3 py-2 text-center">المتسربون (ذكور|إناث)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {Object.entries(rep.data).map(([key, cat]: [string, any]) => {
                          const hasData = (cat.currentMale + cat.currentFemale + cat.incomingMale + cat.incomingFemale + cat.outgoingMale + cat.outgoingFemale + cat.dropoutMale + cat.dropoutFemale) > 0;
                          
                          if (!hasData) return null;

                          return (
                            <tr key={key} className="hover:bg-slate-50/30">
                              <td className="px-3 py-3 font-semibold text-slate-800">{CATEGORIES[key as GradeCategory]}</td>
                              <td className="px-3 py-3 text-center font-mono">
                                <span className="text-blue-600">{cat.currentMale}</span>
                                <span className="text-slate-300 mx-1">/</span>
                                <span className="text-pink-600">{cat.currentFemale}</span>
                                <span className="text-slate-300 mx-1">/</span>
                                <strong className="text-slate-900 bg-slate-100 px-1 py-0.5 rounded">{cat.currentMale + cat.currentFemale}</strong>
                              </td>
                              <td className="px-3 py-3 text-center font-mono text-blue-700">
                                {cat.incomingMale} د | {cat.incomingFemale} إ
                              </td>
                              <td className="px-3 py-3 text-center font-mono text-amber-700">
                                {cat.outgoingMale} د | {cat.outgoingFemale} إ
                              </td>
                              <td className="px-3 py-3 text-center font-mono text-rose-700 font-bold">
                                {cat.dropoutMale} د | {cat.dropoutFemale} إ
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          {pastSchoolReports.length === 0 && (
            <div className="p-8 text-center text-slate-400 font-medium text-xs">
              لا توجد تقارير إحصائية شهرية مؤرشفة لهذه المدرسة بالوقت الراهن.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

// مكون فرعي لشكل وحاجات المدخلات الإحصائية
interface StudentNumericMiniInputProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
}

function StudentNumericMiniInput({ label, value, onChange }: StudentNumericMiniInputProps) {
  return (
    <div className="flex items-center justify-between text-xs gap-2">
      <span className="text-slate-600 font-medium">{label}:</span>
      <input
        type="number"
        min={0}
        value={value || 0}
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
        className="w-16 bg-slate-50 border border-slate-200 text-slate-900 font-bold text-center font-mono py-1 rounded focus:outline-emerald-500 focus:bg-white"
      />
    </div>
  );
}
