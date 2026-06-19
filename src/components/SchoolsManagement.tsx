/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { School, SchoolType } from '../types';
import { db } from '../lib/db';
import { Plus, Search, Edit2, Trash2, ArrowRight, ShieldAlert, Award } from 'lucide-react';

interface SchoolsManagementProps {
  schools: School[];
  onRefreshData: () => void;
  onSelectSchool: (schoolId: string, tab: string) => void;
}

export default function SchoolsManagement({
  schools,
  onRefreshData,
  onSelectSchool,
}: SchoolsManagementProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolType, setNewSchoolType] = useState<SchoolType>(SchoolType.Basic);
  
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<SchoolType>(SchoolType.Basic);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAddSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim()) return;

    db.saveSchool({
      name: newSchoolName.trim(),
      type: newSchoolType,
      district: 'الحد'
    });

    setNewSchoolName('');
    setNewSchoolType(SchoolType.Basic);
    setShowAddForm(false);
    onRefreshData();
  };

  const handleStartEdit = (school: School) => {
    setEditingSchool(school);
    setEditName(school.name);
    setEditType(school.type);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchool || !editName.trim()) return;

    db.updateSchool(editingSchool.id, editName.trim(), editType);
    setEditingSchool(null);
    onRefreshData();
  };

  const handleDeleteSchool = (id: string) => {
    db.deleteSchool(id);
    setConfirmDeleteId(null);
    onRefreshData();
  };

  const filteredSchools = schools.filter(school =>
    school.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900" id="schools-title">سجل المدارس المعتمدة</h2>
          <p className="text-xs text-slate-500 mt-1">تحديد وإعداد مدارس مكتب التربية والتعليم بمديرية الحد وهياكلها التعليمية.</p>
        </div>
        {!showAddForm && !editingSchool && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-xl text-xs active:scale-95 transition-all shadow-sm cursor-pointer"
            id="add-school-btn"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل مدرسة جديدة</span>
          </button>
        )}
      </div>

      {/* Add School Form */}
      {showAddForm && (
        <form onSubmit={handleAddSchool} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 max-w-2xl">
          <h3 className="font-bold text-slate-900 text-sm">إدخال مدرسة جديدة بقسم البيانات بالإدارة</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">اسم المدرسة الرسمي:</label>
              <input
                type="text"
                required
                value={newSchoolName}
                onChange={(e) => setNewSchoolName(e.target.value)}
                placeholder="مثال: مدرسة بلقيس للتعليم الأساسي"
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
                id="new-school-name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">نوع وهيكل التعليم (مهم للأرشفة وتكيف الحقول):</label>
              <select
                value={newSchoolType}
                onChange={(e) => setNewSchoolType(e.target.value as SchoolType)}
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all font-medium"
                id="new-school-type"
              >
                <SchoolTypeOption value={SchoolType.Basic} label="تعليم أساسي (الصفوف 1-9)" />
                <SchoolTypeOption value={SchoolType.Secondary} label="تعليم ثانوي (الصفوف 10-12)" />
                <SchoolTypeOption value={SchoolType.Combined} label="تعليم مشترك (الصفوف 1-12)" />
              </select>
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-2 text-xs">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700"
              id="confirm-add-school"
            >
              حفظ وتثبيت المدرسة
            </button>
          </div>
        </form>
      )}

      {/* Edit School Form */}
      {editingSchool && (
        <form onSubmit={handleSaveEdit} className="bg-white border-2 border-indigo-100 rounded-2xl p-6 shadow-md space-y-4 max-w-2xl">
          <h3 className="font-bold text-indigo-950 text-sm">تعديل بيانات المدرسة: {editingSchool.name}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">اسم المدرسة الجديد:</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-bold"
                id="edit-school-name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">نوع وهيكل المدرسة:</label>
              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value as SchoolType)}
                className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                id="edit-school-type"
              >
                <SchoolTypeOption value={SchoolType.Basic} label="تعليم أساسي (الصفوف 1-9)" />
                <SchoolTypeOption value={SchoolType.Secondary} label="تعليم ثانوي (الصفوف 10-12)" />
                <SchoolTypeOption value={SchoolType.Combined} label="تعليم مشترك (الصفوف 1-12)" />
              </select>
            </div>
          </div>
          <p className="text-[10px] text-amber-600 leading-4">
            تنبيه: سيؤدي تعديل نوع التعلم بالمدرسة إلى تكييف حقول إحصاءات الطلاب وتغير فئاتها تلقائياً في التقرير الشهري القادم.
          </p>
          <div className="flex gap-2 justify-end pt-2 text-xs">
            <button
              type="button"
              onClick={() => setEditingSchool(null)}
              className="px-4 py-2 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50"
            >
              إلغاء التعديل
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700"
              id="confirm-edit-school"
            >
              تحديث وحفظ التعديلات
            </button>
          </div>
        </form>
      )}

      {/* Database Search & List */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Search Header */}
        <div className="p-4 border-b border-slate-100 flex items-center pr-3">
          <div className="relative w-full max-w-sm">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن مدرسة بالاسم..."
              className="w-full text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2 pr-10 pl-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
              id="schools-search-input"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Schools Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5">اسم المدرسة الرسمى</th>
                <th className="px-6 py-3.5">نوع الهيكل التعليمى</th>
                <th className="px-6 py-3.5">المديرية والمنطقة</th>
                <th className="px-6 py-3.5 text-center">خدمات الإدخال السريع للبيانات</th>
                <th className="px-6 py-3.5 text-left">خيارات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSchools.map((school) => {
                const isUnderConfirmDelete = confirmDeleteId === school.id;
                let typeColor = '';
                let typeText = '';

                if (school.type === SchoolType.Basic) {
                  typeColor = 'bg-blue-50 text-blue-700 border-blue-100';
                  typeText = 'أساسي (1-9)';
                } else if (school.type === SchoolType.Secondary) {
                  typeColor = 'bg-indigo-50 text-indigo-700 border-indigo-100';
                  typeText = 'ثانوي (10-12)';
                } else {
                  typeColor = 'bg-amber-50 text-amber-700 border-amber-100';
                  typeText = 'مشترك (1-12)';
                }

                return (
                  <tr key={school.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-900 text-sm">
                      {school.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-[10px] font-bold border rounded-full ${typeColor}`}>
                        {typeText}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      محافظة لحج - مديرية {school.district}
                    </td>
                    
                    {/* الإجراءات والروابط السريعة */}
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2 items-center">
                        <button
                          onClick={() => onSelectSchool(school.id, 'staffing')}
                          className="px-3 py-1.5 text-[11px] bg-slate-900 border border-slate-800 text-white hover:bg-slate-800 font-bold rounded-lg transition"
                        >
                          المعلمون والموظفون
                        </button>
                        <button
                          onClick={() => onSelectSchool(school.id, 'students')}
                          className="px-3 py-1.5 text-[11px] bg-emerald-600 hover:bg-emerald-700 font-bold text-white rounded-lg transition"
                        >
                          الإحصاء الطلابي الشهري
                        </button>
                      </div>
                    </td>

                    {/* خيارات التعديل والحذف */}
                    <td className="px-6 py-4 text-left">
                      {isUnderConfirmDelete ? (
                        <div className="flex items-center gap-1 text-[10px]" dir="ltr">
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 bg-slate-100 border border-slate-200 text-slate-600 font-bold rounded-md hover:bg-slate-200 transition"
                          >
                            إلغاء
                          </button>
                          <button
                            onClick={() => handleDeleteSchool(school.id)}
                            className="px-2 py-1 bg-rose-600 text-white font-bold rounded-md hover:bg-rose-700 transition"
                          >
                            تأكيد الحذف الكلي
                          </button>
                          <span className="text-slate-500 font-bold pr-1">هل أنت متأكد؟</span>
                        </div>
                      ) : (
                        <div className="flex gap-1.5 items-center justify-end">
                          <button
                            onClick={() => handleStartEdit(school)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg bg-slate-100 hover:bg-indigo-50 transition"
                            title="تعديل"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(school.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg bg-slate-100 hover:bg-rose-50 transition"
                            title="حذف المدرسة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredSchools.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-400 font-medium">
                    لم نجد أي مدرسة مطابقة لبحثك. تصفّح الكشف أو سجّل مدرسة جديدة الآن بمجرد ملء نموذج الإضافة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {schools.length > 0 && confirmDeleteId && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-900 animate-pulse text-xs">
          <ShieldAlert className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">تنبيه حرج للبيانات:</span>
            <p>
              سيؤدي حذف أي مدرسة إلى تصفير وحذف كافة الهياكل الإدارية وتقارير المعلمين المرتبطة بها نهائياً، بالإضافة إلى كافة إحصائيات حركة الطلاب الشهرية القديمة والأرشيفات التاريخية للقوى العاملة. لا يمكن التراجع عن هذا الإجراء إلا باستعادة نسخة احتياطية سابقة.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// مكون فرعي صغير ومستقل لخيارات قائمة الاختيار
function SchoolTypeOption({ value, label }: { value: SchoolType, label: string }) {
  return <option value={value} className="text-slate-800 font-sans">{label}</option>;
}
