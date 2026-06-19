/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum SchoolType {
  Basic = 'basic',       // أساسي (1-9)
  Secondary = 'secondary', // ثانوي (10-12)
  Combined = 'combined',   // مشترك (1-12)
}

export interface EmployeeProfile {
  qualification: string;       // المؤهلات العلمية العامة
  experienceYears: number;     // سنوات الخبرة المتوسطة/العامة
  specialization: string;     // التخصص الغالب
}

export interface AdminStructure {
  principal: number;       // مدير
  vicePrincipal: number;   // وكيل
  socialWorker: number;    // أخصائي اجتماعي
  guard: number;           // حارس
  librarian: number;       // أمين مكتبة
  others: number;          // وظائف إدارية أخرى
}

export interface CoreTeacher {
  id: string;               // معرف فريد
  name: string;             // الاسم
  jobId: string;            // الرقم الوظيفي
  nationalId: string;       // الرقم الوطني
  financialId: string;      // الرقم المالي
  qualification: string;    // المؤهل العلمي
  specialization: string;   // التخصص
  graduationYear: string;   // سنة التخرج
  appointmentYear: string;  // سنة التعيين
  currentStage?: string;    // المرحلة الدراسية الحالية
  subjectTaught?: string;   // المادة التي يدرسها
}

export interface VolunteerTeacher {
  id: string;               // معرف فريد
  name: string;             // الاسم
  nationalId: string;       // الرقم الوطني
  qualification: string;    // المؤهل العلمي
  specialization: string;   // التخصص
  graduationYear: string;   // سنة التخرج
  volunteerYear: string;    // سنة التطوع/التعيين
  currentStage?: string;    // المرحلة الدراسية الحالية
  subjectTaught?: string;   // المادة التي يدرسها
}

export interface EducationalStructure {
  coreTeachers: CoreTeacher[];
  volunteerTeachers: VolunteerTeacher[];
}

export interface StaffingReport {
  id: string;
  schoolId: string;
  academicYear: string;       // العام الدراسي (مثال: 2025/2026)
  updatedAt: string;          // وقت وتاريخ آخر تعديل
  employeeProfile: EmployeeProfile;
  adminStructure: AdminStructure;
  educationalStructure: EducationalStructure;
}

export interface StaffingReportArchive {
  id: string;
  reportId: string;
  schoolId: string;
  schoolName: string;
  academicYear: string;
  archivedAt: string;         // تاريخ الأرشفة التلقائية بعد التعديل
  employeeProfile: EmployeeProfile;
  adminStructure: AdminStructure;
  educationalStructure: EducationalStructure;
}

// فئات المراحل الطلابية
export type GradeCategory = '1-3' | '4-6' | '7-9' | '10-12';

export interface StudentCategoryData {
  // أعداد الطلاب الحاليين
  currentMale: number;
  currentFemale: number;
  // الطلاب الوافدون/المنقولون إلى المدرسة خلال الشهر
  incomingMale: number;
  incomingFemale: number;
  // الطلاب المنقولون خارج المدرسة خلال الشهر
  outgoingMale: number;
  outgoingFemale: number;
  // الطلاب المتسربون خلال الشهر
  dropoutMale: number;
  dropoutFemale: number;
}

export interface MonthlyStudentReport {
  id: string;
  schoolId: string;
  schoolName: string;
  year: number;               // السنة (مثال: 2026)
  month: number;              // الشهر رقمياً (1-12)
  monthName: string;          // اسم الشهر بالعربي (تشرين الأول، ديسمبر، إلخ)
  academicYear: string;       // العام الدراسي
  createdAt: string;          // تاريخ ووقت الحفظ والأرشفة
  data: Record<GradeCategory, StudentCategoryData>;
  isLocked: boolean;          // حالة الإغلاق والأرشفة
}

export interface School {
  id: string;
  name: string;
  type: SchoolType;
  district: string;           // المديرية (الحد)
  createdAt: string;
}

export interface SchoolLogin {
  id: string;
  name: string;               // الاسم
  role: string;               // الصفة
  phone: string;              // رقم الهاتف
  username: string;           // اسم المستخدم (لا يكون بريد إلكتروني)
  password: string;           // كلمه المرور
  schoolId?: string;          // الرقم التعريفي للمدرسة المرتبطة بها (اختياري)
  accountType?: 'school' | 'supervisor'; // نوع الحساب: مدرسة أو مشرف بمدينة الحد
  permissions?: string[];     // مصفوفة الصلاحيات المخصصة للمشرفين
  createdAt: string;
}

export interface SMSMessage {
  id: string;
  senderName: string;         // اسم المرسل
  receiverPhone: string;      // رقم جوال القبلة مرسل له
  schoolId?: string;          // مدرسة مرتبط بها إن وجد
  receiverSchoolName: string; // اسم المدرسة أو جهة الاتصال
  content: string;            // نص الرسالة
  status: 'sent' | 'failed' | 'delivered'; // حالة الإرسال
  sentAt: string;
}

export interface SystemBackup {
  schools: School[];
  staffingReports: StaffingReport[];
  staffingArchives: StaffingReportArchive[];
  studentReports: MonthlyStudentReport[];
  schoolLogins?: SchoolLogin[];
  smsMessages?: SMSMessage[];
  adminSettings: {
    email: string;
    passwordHash: string;
  };
}
