/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  School,
  SchoolType,
  StaffingReport,
  StaffingReportArchive,
  MonthlyStudentReport,
  StudentCategoryData,
  GradeCategory,
  SchoolLogin,
  SMSMessage
} from '../types';
import { safeLocalStorage } from './safeStorage';

// المفاتيح المستخدمة في LocalStorage
const KEYS = {
  SCHOOLS: 'alhadd_schools',
  STAFFING_REPORTS: 'alhadd_staffing_reports',
  STAFFING_ARCHIVES: 'alhadd_staffing_archives',
  STUDENT_REPORTS: 'alhadd_student_reports',
  ADMIN_EMAIL: 'alhadd_admin_email',
  ADMIN_PASSWORD: 'alhadd_admin_password',
  SCHOOL_LOGINS: 'alhadd_school_logins',
  SMS_MESSAGES: 'alhadd_sms_messages',
};

// الشهور العربية المفضلة للتقارير
export const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

// البيانات الافتراضية الأولية (Seed Data) لتسهيل العرض والاستخدام الفوري
const DEFAULT_SCHOOLS: School[] = [
  { id: 'sch-1', name: 'ثانوية الحد النموذجية للبنين', type: SchoolType.Secondary, district: 'الحد', createdAt: '2026-01-10T08:00:00Z' },
  { id: 'sch-2', name: 'مدرسة بلقيس الأساسية الثانوية للبنات', type: SchoolType.Combined, district: 'الحد', createdAt: '2026-01-12T09:30:00Z' },
  { id: 'sch-3', name: 'مدرسة الفاروق للتعليم الأساسي', type: SchoolType.Basic, district: 'الحد', createdAt: '2026-02-01T10:00:00Z' },
  { id: 'sch-4', name: 'مدرسة الجلاء بالرباط', type: SchoolType.Basic, district: 'الحد', createdAt: '2026-02-05T11:15:00Z' },
  { id: 'sch-5', name: 'مدرسة عمر بن عبد العزيز للتعليم الأساسي والثانوي', type: SchoolType.Combined, district: 'الحد', createdAt: '2026-02-18T14:40:00Z' }
];

const createEmptyStudentData = (): Record<GradeCategory, StudentCategoryData> => ({
  '1-3': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
  '4-6': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
  '7-9': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
  '10-12': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 }
});

export const db = {
  // تهيئة النظام بالبيانات الأساسية الافتراضية في حال كانت فارغة
  init: () => {
    if (!safeLocalStorage.getItem(KEYS.ADMIN_EMAIL)) {
      safeLocalStorage.setItem(KEYS.ADMIN_EMAIL, 'kaam7746@gmail.com');
    }
    if (!safeLocalStorage.getItem(KEYS.ADMIN_PASSWORD)) {
      safeLocalStorage.setItem(KEYS.ADMIN_PASSWORD, '739602800');
    }
    if (!safeLocalStorage.getItem(KEYS.SMS_MESSAGES)) {
      const defaultSMS: SMSMessage[] = [
        {
          id: 'sms-1',
          senderName: 'قسم الإحصاء والبيانات',
          receiverPhone: '739601111',
          schoolId: 'sch-1',
          receiverSchoolName: 'ثانوية الحد النموذجية للبنين',
          content: 'يرجى مراجعة وتدقيق وإغلاق كشف الحركة الطلابية لشهر يونيو الجاري قبل يوم ٢٥ في الشهر لضمان رفع التقرير التجميعي للمحافظة.',
          status: 'delivered',
          sentAt: new Date(Date.now() - 3600000 * 24).toISOString() // أمس
        }
      ];
      safeLocalStorage.setItem(KEYS.SMS_MESSAGES, JSON.stringify(defaultSMS));
    }
    if (!safeLocalStorage.getItem(KEYS.SCHOOL_LOGINS)) {
      const defaultSchoolLogins: SchoolLogin[] = [
        {
          id: 'login-sample-1',
          name: 'أ. صالح محمد الحداد',
          role: 'مدير المدرسة',
          phone: '739601111',
          username: 'saleh_haddad',
          password: 'school_password_2026',
          schoolId: 'sch-1',
          createdAt: new Date().toISOString()
        }
      ];
      safeLocalStorage.setItem(KEYS.SCHOOL_LOGINS, JSON.stringify(defaultSchoolLogins));
    }
    if (!safeLocalStorage.getItem(KEYS.SCHOOLS)) {
      safeLocalStorage.setItem(KEYS.SCHOOLS, JSON.stringify(DEFAULT_SCHOOLS));
      
      // تهيئة تقارير موظفين ومعلمين أولية للمدارس
      const initialStaffingReports: StaffingReport[] = [
        {
          id: 'rep-sch-1',
          schoolId: 'sch-1',
          academicYear: '2025/2026',
          updatedAt: '2026-06-15T12:00:00Z',
          employeeProfile: {
            qualification: 'بكالوريوس تربية ومؤهلات عليا',
            experienceYears: 12,
            specialization: 'علمي وأدبي'
          },
          adminStructure: {
            principal: 1,
            vicePrincipal: 1,
            socialWorker: 1,
            guard: 1,
            librarian: 1,
            others: 2
          },
          educationalStructure: {
            coreTeachers: [
              { id: 't-1', name: 'صالح محمد الحداد', jobId: '71120', nationalId: '1029384756', financialId: 'FIN-71', qualification: 'بكالوريوس رياضيات', specialization: 'رياضيات', graduationYear: '2012', appointmentYear: '2015' },
              { id: 't-2', name: 'أحمد علي بن علي', jobId: '82230', nationalId: '2039485761', financialId: 'FIN-82', qualification: 'ليسانس لغة عربية', specialization: 'لغة عربية', graduationYear: '2014', appointmentYear: '2017' },
              { id: 't-3', name: 'محسن عبد الله محسن', jobId: '93340', nationalId: '3049586712', financialId: 'FIN-93', qualification: 'بكالوريوس فيزياء', specialization: 'علوم وفيزياء', graduationYear: '2010', appointmentYear: '2012' }
            ],
            volunteerTeachers: [
              { id: 'vt-1', name: 'ياسين فضل صالح', nationalId: '9081726354', qualification: 'دبلوم لغة إنجليزية', specialization: 'لغة إنجليزية', graduationYear: '2021', volunteerYear: '2023' },
              { id: 'vt-2', name: 'مروان علوي محمد', nationalId: '8071625344', qualification: 'بكالوريوس حاسوب', specialization: 'حاسوب', graduationYear: '2023', volunteerYear: '2024' }
            ]
          }
        },
        {
          id: 'rep-sch-3',
          schoolId: 'sch-3',
          academicYear: '2025/2026',
          updatedAt: '2026-06-10T10:30:00Z',
          employeeProfile: {
            qualification: 'دبلوم عالي وبكالوريوس',
            experienceYears: 8,
            specialization: 'تعليم أساسي'
          },
          adminStructure: {
            principal: 1,
            vicePrincipal: 0,
            socialWorker: 1,
            guard: 0,
            librarian: 0,
            others: 1
          },
          educationalStructure: {
            coreTeachers: [
              { id: 't-4', name: 'خالد صالح أحمد', jobId: '65432', nationalId: '4019283745', financialId: 'FIN-65', qualification: 'بكالوريوس لغة عربية', specialization: 'لغة عربية', graduationYear: '2015', appointmentYear: '2018' },
              { id: 't-5', name: 'فاروق عمر حسين', jobId: '43210', nationalId: '5028374619', financialId: 'FIN-43', qualification: 'دبلوم معلمين', specialization: 'اجتماعيات', graduationYear: '2008', appointmentYear: '2011' }
            ],
            volunteerTeachers: [
              { id: 'vt-3', name: 'سامي عبد ربه ناصر', nationalId: '6018273645', qualification: 'بكالوريوس كيمياء', specialization: 'علوم', graduationYear: '2022', volunteerYear: '2024' }
            ]
          }
        }
      ];
      safeLocalStorage.setItem(KEYS.STAFFING_REPORTS, JSON.stringify(initialStaffingReports));
      
      // تهيئة الأرشيفات التاريخية الأولية
      const initialArchives: StaffingReportArchive[] = [
        {
          id: 'arc-1',
          reportId: 'rep-sch-1',
          schoolId: 'sch-1',
          schoolName: 'ثانوية الحد النموذجية للبنين',
          academicYear: '2024/2025',
          archivedAt: '2025-06-10T11:00:00Z',
          employeeProfile: {
            qualification: 'بكالوريوس تربية',
            experienceYears: 10,
            specialization: 'علمي وأدبي'
          },
          adminStructure: {
            principal: 1,
            vicePrincipal: 1,
            socialWorker: 0,
            guard: 1,
            librarian: 0,
            others: 1
          },
          educationalStructure: {
            coreTeachers: [
              { id: 't-1-old', name: 'صالح محمد الحداد', jobId: '71120', nationalId: '1029384756', financialId: 'FIN-71', qualification: 'بكالوريوس رياضيات', specialization: 'رياضيات', graduationYear: '2012', appointmentYear: '2015' },
              { id: 't-2-old', name: 'أحمد علي بن علي', jobId: '82230', nationalId: '2039485761', financialId: 'FIN-82', qualification: 'ليسانس لغة عربية', specialization: 'لغة عربية', graduationYear: '2014', appointmentYear: '2017' }
            ],
            volunteerTeachers: [
              { id: 'vt-1-old', name: 'ياسين فضل صالح', nationalId: '9081726354', qualification: 'دبلوم لغة إنجليزية', specialization: 'لغة إنجليزية', graduationYear: '2021', volunteerYear: '2023' }
            ]
          }
        }
      ];
      safeLocalStorage.setItem(KEYS.STAFFING_ARCHIVES, JSON.stringify(initialArchives));

      // تهيئة بعض التقارير الشهرية للطلاب لقيم توضيحية أولية
      const initialStudentReports: MonthlyStudentReport[] = [
        {
          id: 'stud-rep-1',
          schoolId: 'sch-1',
          schoolName: 'ثانوية الحد النموذجية للبنين',
          year: 2026,
          month: 4,
          monthName: 'أبريل',
          academicYear: '2025/2026',
          createdAt: '2026-04-30T13:00:00Z',
          isLocked: true,
          data: {
            '1-3': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
            '4-6': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
            '7-9': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 },
            '10-12': { currentMale: 154, currentFemale: 0, incomingMale: 4, incomingFemale: 0, outgoingMale: 2, outgoingFemale: 0, dropoutMale: 1, dropoutFemale: 0 } // مدرسة ثانوية للبنين
          }
        },
        {
          id: 'stud-rep-2',
          schoolId: 'sch-3',
          schoolName: 'مدرسة الفاروق للتعليم الأساسي',
          year: 2026,
          month: 4,
          monthName: 'أبريل',
          academicYear: '2025/2026',
          createdAt: '2026-04-30T14:10:00Z',
          isLocked: true,
          data: {
            '1-3': { currentMale: 85, currentFemale: 72, incomingMale: 2, incomingFemale: 1, outgoingMale: 1, outgoingFemale: 0, dropoutMale: 3, dropoutFemale: 1 },
            '4-6': { currentMale: 92, currentFemale: 68, incomingMale: 1, incomingFemale: 3, outgoingMale: 0, outgoingFemale: 1, dropoutMale: 2, dropoutFemale: 2 },
            '7-9': { currentMale: 74, currentFemale: 59, incomingMale: 0, incomingFemale: 0, outgoingMale: 2, outgoingFemale: 1, dropoutMale: 4, dropoutFemale: 3 },
            '10-12': { currentMale: 0, currentFemale: 0, incomingMale: 0, incomingFemale: 0, outgoingMale: 0, outgoingFemale: 0, dropoutMale: 0, dropoutFemale: 0 }
          }
        }
      ];
      safeLocalStorage.setItem(KEYS.STUDENT_REPORTS, JSON.stringify(initialStudentReports));
    }
  },

  // --- إدارة الحساب وإعدادات تسجيل الدخول ---
  getAdminCredentials: () => {
    return {
      email: safeLocalStorage.getItem(KEYS.ADMIN_EMAIL) || 'kaam7746@gmail.com',
      password: safeLocalStorage.getItem(KEYS.ADMIN_PASSWORD) || '739602800',
    };
  },
  
  updateAdminCredentials: (email: string, passwordHash: string) => {
    safeLocalStorage.setItem(KEYS.ADMIN_EMAIL, email);
    safeLocalStorage.setItem(KEYS.ADMIN_PASSWORD, passwordHash);
    return true;
  },

  // --- إدارة المدارس ---
  getSchools: (): School[] => {
    const list = safeLocalStorage.getItem(KEYS.SCHOOLS);
    return list ? JSON.parse(list) : [];
  },

  saveSchool: (school: Omit<School, 'id' | 'createdAt'>): School => {
    const schools = db.getSchools();
    const newSchool: School = {
      ...school,
      id: `sch-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    schools.push(newSchool);
    safeLocalStorage.setItem(KEYS.SCHOOLS, JSON.stringify(schools));
    return newSchool;
  },

  updateSchool: (id: string, name: string, type: SchoolType): boolean => {
    const schools = db.getSchools();
    const index = schools.findIndex(s => s.id === id);
    if (index !== -1) {
      schools[index].name = name;
      schools[index].type = type;
      safeLocalStorage.setItem(KEYS.SCHOOLS, JSON.stringify(schools));

      // تحديث أسماء المدارس في سجلات الطلاب الشهرية والأرشفة لمطابقة تغييرات الاسم
      const studentReports = db.getStudentReports();
      let changedReports = false;
      studentReports.forEach(r => {
        if (r.schoolId === id) {
          r.schoolName = name;
          changedReports = true;
        }
      });
      if (changedReports) {
        safeLocalStorage.setItem(KEYS.STUDENT_REPORTS, JSON.stringify(studentReports));
      }

      const staffingArchives = db.getStaffingArchives();
      let changedArchives = false;
      staffingArchives.forEach(a => {
        if (a.schoolId === id) {
          a.schoolName = name;
          changedArchives = true;
        }
      });
      if (changedArchives) {
        safeLocalStorage.setItem(KEYS.STAFFING_ARCHIVES, JSON.stringify(staffingArchives));
      }

      return true;
    }
    return false;
  },

  deleteSchool: (id: string): boolean => {
    const schools = db.getSchools();
    const filtered = schools.filter(s => s.id !== id);
    safeLocalStorage.setItem(KEYS.SCHOOLS, JSON.stringify(filtered));

    // لحذف التقارير المرتبطة بالمدارس عند حذفها منعاً للمشاكل
    const reports = db.getStaffingReports();
    const filteredReports = reports.filter(r => r.schoolId !== id);
    safeLocalStorage.setItem(KEYS.STAFFING_REPORTS, JSON.stringify(filteredReports));

    const archives = db.getStaffingArchives();
    const filteredArchives = archives.filter(a => a.schoolId !== id);
    safeLocalStorage.setItem(KEYS.STAFFING_ARCHIVES, JSON.stringify(filteredArchives));

    const studentReps = db.getStudentReports();
    const filteredStudentReps = studentReps.filter(sr => sr.schoolId !== id);
    safeLocalStorage.setItem(KEYS.STUDENT_REPORTS, JSON.stringify(filteredStudentReps));

    return true;
  },

  // --- إدارة تقارير القوى الوظيفية (المعلمين) مع تفعيل الأرشفة التلقائية ---
  getStaffingReports: (): StaffingReport[] => {
    const list = safeLocalStorage.getItem(KEYS.STAFFING_REPORTS);
    return list ? JSON.parse(list) : [];
  },

  getStaffingReportForSchool: (schoolId: string): StaffingReport | null => {
    const reports = db.getStaffingReports();
    return reports.find(r => r.schoolId === schoolId) || null;
  },

  saveStaffingReport: (reportData: Omit<StaffingReport, 'id' | 'updatedAt'>): StaffingReport => {
    const reports = db.getStaffingReports();
    const schools = db.getSchools();
    const schoolName = schools.find(s => s.id === reportData.schoolId)?.name || 'مدرسة غير معروفة';
    
    // للبحث عن تقرير قديم وتوفير نسخة الأرشفة التاريخية تلقائياً
    const oldReportIndex = reports.findIndex(r => r.schoolId === reportData.schoolId);
    
    if (oldReportIndex !== -1) {
      const oldReport = reports[oldReportIndex];
      
      // حفظ نسخة الأرشفة التاريخية للتقرير السابق تلقائيا
      const archive: StaffingReportArchive = {
        id: `arc-${Date.now()}`,
        reportId: oldReport.id,
        schoolId: oldReport.schoolId,
        schoolName: schoolName,
        academicYear: oldReport.academicYear,
        archivedAt: new Date().toISOString(),
        employeeProfile: JSON.parse(JSON.stringify(oldReport.employeeProfile)),
        adminStructure: JSON.parse(JSON.stringify(oldReport.adminStructure)),
        educationalStructure: JSON.parse(JSON.stringify(oldReport.educationalStructure)),
      };
      
      db.saveStaffingArchive(archive);

      // تحديث التقرير الحالي
      const updatedReport: StaffingReport = {
        ...reportData,
        id: oldReport.id,
        updatedAt: new Date().toISOString()
      };
      reports[oldReportIndex] = updatedReport;
      safeLocalStorage.setItem(KEYS.STAFFING_REPORTS, JSON.stringify(reports));
      return updatedReport;
    } else {
      // إنشاء تقرير لأول مرة للمدرسة
      const newReport: StaffingReport = {
        ...reportData,
        id: `rep-${Date.now()}`,
        updatedAt: new Date().toISOString()
      };
      reports.push(newReport);
      safeLocalStorage.setItem(KEYS.STAFFING_REPORTS, JSON.stringify(reports));
      return newReport;
    }
  },

  // --- القوى الوظيفية (أرشيف الهياكل السابقة) ---
  getStaffingArchives: (): StaffingReportArchive[] => {
    const list = safeLocalStorage.getItem(KEYS.STAFFING_ARCHIVES);
    return list ? JSON.parse(list) : [];
  },

  getStaffingArchivesForSchool: (schoolId: string): StaffingReportArchive[] => {
    const archives = db.getStaffingArchives();
    return archives
      .filter(a => a.schoolId === schoolId)
      .sort((a, b) => new Date(b.archivedAt).getTime() - new Date(a.archivedAt).getTime());
  },

  saveStaffingArchive: (archive: StaffingReportArchive) => {
    const archives = db.getStaffingArchives();
    archives.push(archive);
    safeLocalStorage.setItem(KEYS.STAFFING_ARCHIVES, JSON.stringify(archives));
  },

  // --- تقرير الحركة الطلابية والإحصاء الشهري ---
  getStudentReports: (): MonthlyStudentReport[] => {
    const list = safeLocalStorage.getItem(KEYS.STUDENT_REPORTS);
    return list ? JSON.parse(list) : [];
  },

  getStudentReportsForSchool: (schoolId: string): MonthlyStudentReport[] => {
    const reports = db.getStudentReports();
    return reports
      .filter(r => r.schoolId === schoolId)
      .sort((a, b) => {
        // ترتيب تنازلي بناء على أحدث شهر وسنة
        if (a.year !== b.year) return b.year - a.year;
        return b.month - a.month;
      });
  },

  saveStudentReport: (
    schoolId: string, 
    year: number, 
    month: number, 
    academicYear: string,
    data: Record<GradeCategory, StudentCategoryData>
  ): MonthlyStudentReport => {
    const reports = db.getStudentReports();
    const schools = db.getSchools();
    const schoolName = schools.find(s => s.id === schoolId)?.name || 'مدرسة غير معروفة';
    
    const monthName = ARABIC_MONTHS[month - 1];
    
    // التحقق مما إذا كان هناك تقرير موجود مسبقاً لهذا الشهر لإعادة الكتابة عليه أو أرشفته (دائماً يحفظ كنسخة مستقلة)
    const existingIndex = reports.findIndex(r => r.schoolId === schoolId && r.year === year && r.month === month);
    
    const newReport: MonthlyStudentReport = {
      id: existingIndex !== -1 ? reports[existingIndex].id : `stud-rep-${Date.now()}`,
      schoolId,
      schoolName,
      year,
      month,
      monthName,
      academicYear,
      createdAt: new Date().toISOString(),
      data,
      isLocked: true // شريطة الأرشفة: يُحفظ مقفلاً كنسخة مستقلة ومغلقة لكل شهر
    };

    if (existingIndex !== -1) {
      reports[existingIndex] = newReport;
    } else {
      reports.push(newReport);
    }

    safeLocalStorage.setItem(KEYS.STUDENT_REPORTS, JSON.stringify(reports));
    return newReport;
  },

  // --- إدارة بيانات دخول وحسابات المدارس ---
  getSchoolLogins: (): SchoolLogin[] => {
    const list = safeLocalStorage.getItem(KEYS.SCHOOL_LOGINS);
    return list ? JSON.parse(list) : [];
  },

  saveSchoolLogin: (loginData: Omit<SchoolLogin, 'id' | 'createdAt'>): SchoolLogin => {
    const logins = db.getSchoolLogins();
    const newLogin: SchoolLogin = {
      ...loginData,
      id: `login-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    logins.push(newLogin);
    safeLocalStorage.setItem(KEYS.SCHOOL_LOGINS, JSON.stringify(logins));
    return newLogin;
  },

  updateSchoolLogin: (id: string, updatedData: Partial<SchoolLogin>): boolean => {
    const logins = db.getSchoolLogins();
    const index = logins.findIndex(l => l.id === id);
    if (index !== -1) {
      logins[index] = {
        ...logins[index],
        ...updatedData
      };
      safeLocalStorage.setItem(KEYS.SCHOOL_LOGINS, JSON.stringify(logins));
      return true;
    }
    return false;
  },

  deleteSchoolLogin: (id: string): boolean => {
    const logins = db.getSchoolLogins();
    const filtered = logins.filter(l => l.id !== id);
    safeLocalStorage.setItem(KEYS.SCHOOL_LOGINS, JSON.stringify(filtered));
    return true;
  },

  // --- إدارة الرسائل النصية الموجهة للمدارس ---
  getSMSMessages: (): SMSMessage[] => {
    const list = safeLocalStorage.getItem(KEYS.SMS_MESSAGES);
    return list ? JSON.parse(list) : [];
  },

  saveSMSMessage: (smsData: Omit<SMSMessage, 'id' | 'sentAt'>): SMSMessage => {
    const messages = db.getSMSMessages();
    const newMsg: SMSMessage = {
      ...smsData,
      id: `sms-${Date.now()}`,
      sentAt: new Date().toISOString()
    };
    messages.unshift(newMsg); // إدراج في المقدمة لعرض الأحدث أولاً
    safeLocalStorage.setItem(KEYS.SMS_MESSAGES, JSON.stringify(messages));
    return newMsg;
  },

  deleteSMSMessage: (id: string): boolean => {
    const messages = db.getSMSMessages();
    const filtered = messages.filter(m => m.id !== id);
    safeLocalStorage.setItem(KEYS.SMS_MESSAGES, JSON.stringify(filtered));
    return true;
  },

  // --- استيراد وتصدير قاعدة البيانات بالكامل لضمان الأمان والنسخ الاحتياطي ---
  getCompleteData: (): string => {
    const backupData = {
      schools: db.getSchools(),
      staffingReports: db.getStaffingReports(),
      staffingArchives: db.getStaffingArchives(),
      studentReports: db.getStudentReports(),
      schoolLogins: db.getSchoolLogins(),
      smsMessages: db.getSMSMessages(),
      adminSettings: db.getAdminCredentials()
    };
    return JSON.stringify(backupData, null, 2);
  },

  restoreCompleteData: (jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.schools && parsed.staffingReports && parsed.studentReports) {
        safeLocalStorage.setItem(KEYS.SCHOOLS, JSON.stringify(parsed.schools));
        safeLocalStorage.setItem(KEYS.STAFFING_REPORTS, JSON.stringify(parsed.staffingReports));
        safeLocalStorage.setItem(KEYS.STAFFING_ARCHIVES, JSON.stringify(parsed.staffingArchives || []));
        safeLocalStorage.setItem(KEYS.STUDENT_REPORTS, JSON.stringify(parsed.studentReports));
        safeLocalStorage.setItem(KEYS.SCHOOL_LOGINS, JSON.stringify(parsed.schoolLogins || []));
        safeLocalStorage.setItem(KEYS.SMS_MESSAGES, JSON.stringify(parsed.smsMessages || []));
        if (parsed.adminSettings) {
          safeLocalStorage.setItem(KEYS.ADMIN_EMAIL, parsed.adminSettings.email);
          safeLocalStorage.setItem(KEYS.ADMIN_PASSWORD, parsed.adminSettings.password);
        }
        return true;
      }
    } catch (e) {
      console.error("خطأ أثناء استعادة البيانات:", e);
    }
    return false;
  }
};
