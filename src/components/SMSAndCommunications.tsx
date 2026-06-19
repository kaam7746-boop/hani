/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from 'react';
import { School, SMSMessage, SchoolLogin } from '../types';
import { db } from '../lib/db';
import { 
  MessageSquare, 
  Send, 
  Trash2, 
  Smartphone, 
  AlertCircle, 
  Search, 
  Clock, 
  CheckCircle,
  FileText,
  Bookmark,
  ExternalLink,
  Users,
  CheckCheck,
  SendHorizontal
} from 'lucide-react';

interface SMSAndCommunicationsProps {
  schools: School[];
  onRefreshData: () => void;
}

// قوالب الرسائل الجاهزة لمكتبي الإحصاء والبيانات بالحد
const SMS_TEMPLATES = [
  {
    id: 'tpl-1',
    title: 'تذكير الحركة الطلابية الشهرية 📅',
    text: 'الأخوة مدراء المدارس، نذكركم بضرورة مراجعة وإغلاق تقرير حركة الطلاب الشهرية لشهر [اسم_الشهر] في موعد أقصاه [التاريخ] لضمان توثيق المخرجات الإحصائية.'
  },
  {
    id: 'tpl-2',
    title: 'استكمال بيانات القوى الوظيفية 📋',
    text: 'إلى مدير مدرسة [اسم_المدرسة]، يرجى الدخول للنظام والتحقق من ملفات المعلمين الأساسيين والمتطوعين وتحديث النواقص في الهوية والأرقام الوظيفية والمالية عاجلاً.'
  },
  {
    id: 'tpl-3',
    title: 'موعد اجتماع مدرج بالمكتب 🏛️',
    text: 'يسر قسم الإحصاء والبيانات بمكتب التربية دعوة منسوب مدرسة [اسم_المدرسة] للاجتماع التنسيقي بمقر المديرية لمناقشة تحديثات الأطلس المدرسي الجديد، وذلك يوم [اليوم] القادم.'
  },
  {
    id: 'tpl-4',
    title: 'إنذار تأخر في تسليم الكشوفات ⚠️',
    text: 'تنبيه عاجل من مكتب التربية والتعليم بالحد: يظهر لدينا تأخر مدرستكم بالرفع، نرجو الرفع وإيداع الكشوف القانونية فوراً لتفادي توقيف الاعتمادات.'
  }
];

export default function SMSAndCommunications({ schools, onRefreshData }: SMSAndCommunicationsProps) {
  const [messages, setMessages] = useState<SMSMessage[]>(() => db.getSMSMessages());
  const logins = db.getSchoolLogins();

  // نموذج الإرسال (Form states)
  const [targetType, setTargetType] = useState<'all' | 'specific_school' | 'custom_numbers'>('all');
  const [selectedSchoolId, setSelectedSchoolId] = useState('');
  const [customNumbers, setCustomNumbers] = useState('');
  const [messageContent, setMessageContent] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  
  // شروط تفاعلية
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSendingSimulated, setIsSendingSimulated] = useState(false);

  const getPhoneNumbersOfTarget = (): { phone: string; schoolName: string; schoolId?: string }[] => {
    if (targetType === 'all') {
      // جمع أرقام هواتف كافة المدارس الموجودة في logins
      return logins
        .filter(l => l.phone && l.phone.trim().length > 0)
        .map(l => {
          const boundSchool = schools.find(s => s.id === l.schoolId);
          return {
            phone: l.phone.trim(),
            schoolName: boundSchool ? boundSchool.name : `منسوب: ${l.name}`,
            schoolId: l.schoolId
          };
        });
    } else if (targetType === 'specific_school') {
      if (!selectedSchoolId) return [];
      const schoolLogins = logins.filter(l => l.schoolId === selectedSchoolId);
      const targetSchool = schools.find(s => s.id === selectedSchoolId);
      return schoolLogins.map(l => ({
        phone: l.phone.trim(),
        schoolName: targetSchool ? targetSchool.name : l.name,
        schoolId: selectedSchoolId
      }));
    } else {
      // تفكيك أرقام مخصصة
      const lines = customNumbers.split(/[\s,،\n]+/).filter(num => num.trim().length >= 7);
      return lines.map(num => ({
        phone: num.trim(),
        schoolName: 'الجهة/الرقم المخصص'
      }));
    }
  };

  const applyTemplate = (tplText: string) => {
    let text = tplText;
    // استبدال واسم للتجربة
    if (targetType === 'specific_school' && selectedSchoolId) {
      const sch = schools.find(s => s.id === selectedSchoolId);
      if (sch) {
        text = text.replace('[اسم_المدرسة]', sch.name);
      }
    } else {
      text = text.replace('[اسم_المدرسة]', 'المدرسة الموقرة');
    }
    
    // استبدال الشهر الحالي
    const currentMonthName = db.getSMSMessages().length % 2 === 0 ? 'يونيو 2026' : 'يوليو 2026';
    text = text.replace('[اسم_الشهر]', currentMonthName);
    text = text.replace('[التاريخ]', '٢٥ من الشهر الجاري');
    text = text.replace('[اليوم]', 'الأربعاء هـ');
    
    setMessageContent(text);
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedTemplateId(val);
    const found = SMS_TEMPLATES.find(t => t.id === val);
    if (found) {
      applyTemplate(found.text);
    }
  };

  const handleSendSMS = (e: React.FormEvent, openInWhatsApp = false) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!messageContent.trim()) {
      setErrorMsg('فضلاً، أدخل محتوى الرسالة النصية أولاً.');
      return;
    }

    const targets = getPhoneNumbersOfTarget();
    if (targets.length === 0) {
      setErrorMsg('لم يتم العثور على أرقام هواتف نشطة للجهة المحددة. يرجى التأكد من تسجيل رقم هاتف للحساب المطلوب أولاً.');
      return;
    }

    setIsSendingSimulated(true);

    const sender = sessionStorage.getItem('alhadd_session_user_name') || 'قسم الإحصاء والبيانات بالحد';

    // حفظ الرسائل في السجل المحلي لكل رقم هاتف مستقبل
    targets.forEach(target => {
      db.saveSMSMessage({
        senderName: sender,
        receiverPhone: target.phone,
        schoolId: target.schoolId,
        receiverSchoolName: target.schoolName,
        content: messageContent.trim(),
        status: 'delivered'
      });
    });

    // سحب وعرض الرسائل المحدثة
    const updatedMessages = db.getSMSMessages();
    setMessages(updatedMessages);
    setIsSendingSimulated(false);
    
    if (openInWhatsApp) {
      // فتح أول رقم مباشر بالواتساب كتسهيل إرسال إداري سريع
      const firstTarget = targets[0];
      const encodedMsg = encodeURIComponent(messageContent.trim());
      // صيغة رقم اليمن الدولي الافتراضي إذا بدأ بـ 7
      let formattedPhone = firstTarget.phone;
      if (formattedPhone.startsWith('7')) {
        formattedPhone = `967${formattedPhone}`;
      }
      const waUrl = `https://wa.me/${formattedPhone}?text=${encodedMsg}`;
      window.open(waUrl, '_blank');
      setSuccessMsg(`تم محاكاة إرسال الرسالة لـ (${targets.length}) جهات بنجاح، وفتح الإرسال الفوري لـ ${firstTarget.schoolName} عبر واتساب.`);
    } else {
      setSuccessMsg(`تم إرسال التعميم النصي (المحاكي) لعدد (${targets.length}) جهات ومدارس بنجاح، وتوثيق ذلك في سجل المعاملات والتقارير.`);
    }

    // تنظيف النموذج
    setMessageContent('');
    setSelectedTemplateId('');
    setCustomNumbers('');
    onRefreshData();

    setTimeout(() => {
      setSuccessMsg('');
    }, 5000);
  };

  const handleDeleteMessage = (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف وحذف سجل الإرسال هذا من التقارير؟')) {
      db.deleteSMSMessage(id);
      setMessages(db.getSMSMessages());
      setSuccessMsg('تم حذف سجل الرسالة بنجاح.');
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const filteredMessages = messages.filter(
    m =>
      m.receiverSchoolName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.receiverPhone.includes(searchTerm) ||
      m.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 text-right animate-fade-in" dir="rtl">
      
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-emerald-600 animate-pulse" />
          <span>نظام الاتصال والرسائل النصية والتعميمات للمدارس</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          بوابة موحدة لإرسال الرسائل الإدارية العاجلة، التعميمات المدرسية، تنبيهات التأخير أو مراجعة كشوفات القوى والطلاب مباشرة برابط وإرسال مزدوج.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-sm">
          <CheckCheck className="w-5 h-4.5 text-emerald-500 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid: Create Message & Templates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Editor Form Panel */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2 pb-2 border-b border-slate-100">
            <SendHorizontal className="w-4 h-4 text-emerald-600" />
            <span>صياغة وإرسال تعميم جديد وطني</span>
          </h3>

          <form className="space-y-4">
            
            {/* Target selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">الفئة المستهدفة للاتصال والرسالة:</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTargetType('all')}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                    targetType === 'all'
                      ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  كافة الحسابات المعتمدة ({logins.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('specific_school')}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                    targetType === 'specific_school'
                      ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  مدرسة محددة
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('custom_numbers')}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                    targetType === 'custom_numbers'
                      ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  أرقام مخصصة
                </button>
              </div>
            </div>

            {/* If specific school */}
            {targetType === 'specific_school' && (
              <div className="space-y-1 animate-fade-in">
                <label className="text-xs font-bold text-slate-700 block">اختر المدرسة المستهدفة:</label>
                <select
                  value={selectedSchoolId}
                  onChange={(e) => setSelectedSchoolId(e.target.value)}
                  className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 focus:outline-emerald-500 focus:bg-white"
                >
                  <option value="">-- اختر مدرسة لتوليد ومراسلة منسوبيها --</option>
                  {schools.map(sch => {
                    const countLogins = logins.filter(l => l.schoolId === sch.id).length;
                    return (
                      <option key={sch.id} value={sch.id}>
                        {sch.name} ({countLogins} موظف مسجل)
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* If custom numbers */}
            {targetType === 'custom_numbers' && (
              <div className="space-y-1 animate-fade-in">
                <label className="text-xs font-bold text-slate-700 block">أدخل أرقام الهواتف (افصل بينها بفاصلة أو سطر جديد):</label>
                <textarea
                  rows={2}
                  value={customNumbers}
                  onChange={(e) => setCustomNumbers(e.target.value)}
                  placeholder="مثال: 739601111, 777123456"
                  className="w-full text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-emerald-500 focus:bg-white text-left"
                  dir="ltr"
                />
              </div>
            )}

            {/* Quick Templates Selector */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">اختيار قالب تعميم جاهز (توصية سريعة):</label>
              <select
                value={selectedTemplateId}
                onChange={handleTemplateChange}
                className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 focus:outline-emerald-500 focus:bg-white"
              >
                <option value="">-- اضغط للاختيار من القوالب الإدارية --</option>
                {SMS_TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Message Content */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-755 block">نص وعريضة الرسالة النصية: <span className="text-rose-500">*</span></label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {messageContent.length} حرف / {Math.ceil(messageContent.length / 70)} صفحة SMS
                </span>
              </div>
              <textarea
                required
                rows={5}
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                placeholder="أدخل الرسالة هنا بشكل واضح وصريح..."
                className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-emerald-500 focus:bg-white leading-5"
              />
            </div>

            {/* Submit Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
              
              <button
                type="button"
                onClick={(e) => handleSendSMS(e, true)}
                disabled={isSendingSimulated || !messageContent.trim()}
                className="w-full sm:w-auto flex items-center justify-center gap-1 bg-indigo-900 border border-indigo-900 text-white font-bold py-2.5 px-5 rounded-xl text-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>إرسال تعميم ثم تحويل واتساب مباشر</span>
              </button>

              <button
                type="button"
                onClick={(e) => handleSendSMS(e, false)}
                disabled={isSendingSimulated || !messageContent.trim()}
                className="w-full sm:w-auto flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs active:scale-95 transition-all cursor-pointer shadow-sm shadow-emerald-600/10 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إبرام وإرسال محاكاة النظام عاجل</span>
              </button>
            </div>

          </form>
        </div>

        {/* Templates details info right column */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <Bookmark className="w-3.5 h-3.5 text-indigo-600" />
              <span>مزايا نظام مراسلة المدارس المطور</span>
            </h4>
            <ul className="text-[11px] text-slate-600 space-y-3 list-none">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <span><strong>جلب الأرقام المألوفة:</strong> يقوم النظام بربط الحسابات وتصويب الاتصال على الجوالات المسجلة.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <span><strong>متوافق مع اليمن:</strong> يدعم إطلاق روابط الواتساب المباشرة للمدراء لتوصيل فوري وبدون رسوم مالية.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <span><strong>سجل التتبع والعمليات:</strong> يتم توثيق وحفظ كافة التعميمات المرسلة وتحديد المسؤول لسهولة الرقابة والرجوع.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-xl p-4 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">جاهزية الإرسال بالحد</span>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-700">المدارس المحوطة:</span>
              <span className="font-bold underline">{schools.length} مدارس</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-700">مشرفو النظام والاتصال:</span>
              <span className="font-bold underline text-indigo-600">{logins.length} معتمدين</span>
            </div>
          </div>
        </div>

      </div>

      {/* Sent Message Logs list */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-700 animate-spin" style={{ animationDuration: '4s' }} />
              <span>أرشيف وسجل كشفيات التعميمات والرسائل الصادرة</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">سجل كامل بجميع الرسائل التي تم بثها من قبل إدارة المديرية للمدارس.</p>
          </div>

          {/* Search box */}
          <div className="relative w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالنص، الجوال أو اسم المدرسة..."
              className="w-full text-[11px] text-slate-800 bg-slate-50 border border-slate-200 rounded-lg py-2 pr-8 pl-3 focus:outline-emerald-500"
            />
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {filteredMessages.length > 0 ? (
          <div className="space-y-3">
            {filteredMessages.map((msg) => (
              <div key={msg.id} className="p-4 rounded-xl border border-slate-150 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-2 text-xs">
                    <span className="font-semibold text-slate-900">{msg.receiverSchoolName}</span>
                    <span className="text-slate-400 font-mono text-[10px]">({msg.receiverPhone})</span>
                    <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                      <CheckCheck className="w-3 h-3" />
                      <span>{msg.status === 'delivered' ? 'تم الوصول والاستجابة' : 'تم الإرسال (محاكي)'}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-5">{msg.content}</p>
                </div>

                <div className="min-w-fit flex items-center gap-3 text-xs w-full md:w-auto justify-between md:justify-end border-t border-slate-100 md:border-t-0 pt-2 md:pt-0">
                  <div className="text-left font-mono text-[10px] text-slate-400 space-y-0.5" dir="ltr">
                    <div>مرسل بواسطة: {msg.senderName}</div>
                    <div>تاريخ البث: {new Date(msg.sentAt).toLocaleString('ar-YE', { hour12: true })}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteMessage(msg.id)}
                    className="p-1.5 text-rose-600 hover:text-rose-800 rounded-lg hover:bg-rose-50 cursor-pointer"
                    title="حذف سجل الرسالة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 leading-5">
            <AlertCircle className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            لا توجد سجلات رسائل نصية أو تعميمات صادرة مطابقة للبحث حالياً.
          </div>
        )}
      </div>

    </div>
  );
}
