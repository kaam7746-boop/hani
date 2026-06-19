/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response } from 'express';
import crypto from 'crypto';

// محاكاة الاتصال بقاعدة البيانات وإدارة المستخدمين
interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'مكتب التربية' | 'مدرسة';
}

// تخزين مؤقت لمحاكاة عمل قاعدة البيانات في الخادم
let mockUsersDatabase: User[] = [
  {
    id: 'usr-admin',
    name: 'قسم البيانات والمعلومات - الحد',
    email: 'kaam7746@gmail.com',
    // الهاش الفعلي المشفر لـ 739602800 باستخدام SHA256 كنموذج فني آمن ومستقل في Node
    passwordHash: crypto.createHash('sha256').update('739602800').digest('hex'),
    role: 'مكتب التربية'
  }
];

/**
 * دالة مقارنة تشفير الرمز السري للتحقق الآمن منه
 */
function verifyPassword(password: string, hash: string): boolean {
  const inputHash = crypto.createHash('sha256').update(password).digest('hex');
  return inputHash === hash;
}

/**
 * دالة تشفير الرمز السري الجديد
 */
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * كود البرمجة الخلفية (Auth Controller) لعملية الدخول وفحص البيانات
 */
export const AuthController = {
  /**
   * تسجيل الدخول والتحقق الآمن من الحساب والرمز المشفر
   */
  login: async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ 
          success: false, 
          message: 'يجب إدخال البريد الإلكتروني ورمز الدخول بالكامل.' 
        });
        return;
      }

      // البحث عن المستخدم ببريده الإلكتروني الموحد
      const user = mockUsersDatabase.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

      if (!user) {
        res.status(401).json({ 
          success: false, 
          message: 'خطأ في اسم المستخدم أو رمز الدخول، يرجى التأكد وإعادة المحاولة.' 
        });
        return;
      }

      // التحقق من صحة كلمة المرور الممررة ومطابقتها مع الهاش المشفر بقاعدة البيانات
      const isPasswordCorrect = verifyPassword(password, user.passwordHash);

      if (!isPasswordCorrect) {
        res.status(401).json({ 
          success: false, 
          message: 'خطأ في اسم المستخدم أو رمز الدخول، يرجى التأكد وإعادة المحاولة.' 
        });
        return;
      }

      // في الإنتاج الفعلي، يتم توليد توكن مصادقة JWT هنا
      res.status(200).json({
        success: true,
        message: 'تم تسجيل الدخول بنجاح ومصادقة البيانات الآمنة.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mockTokenForAlHaddSchoolStatisticsSystem'
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false, 
        message: 'حدث خطأ غير متوقع بالخادم أثناء فحص الصلاحيات.',
        error: error.message 
      });
    }
  },

  /**
   * صفحة/متحكم الإعدادات: يتيح للحساب تعديل بريده الإلكتروني أو رمز الدخول بشكل آمن
   */
  updateSettings: async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, newEmail, currentPassword, newPassword } = req.body;

      const user = mockUsersDatabase.find(u => u.id === userId);
      if (!user) {
        res.status(404).json({ 
          success: false, 
          message: 'المستخدم غير موجود بصلاحيات التعديل.' 
        });
        return;
      }

      // فرض التحقق من الرمز القديم أولاً كإجراء أمان حرج (Defense-in-depth)
      if (!verifyPassword(currentPassword, user.passwordHash)) {
        res.status(403).json({ 
          success: false, 
          message: 'رمز الدخول الحالي غير صحيح، يرجى كتابته لتأكيد التحديث الآمن.' 
        });
        return;
      }

      // تعديل البريد الإلكتروني إن وجد
      if (newEmail && newEmail.trim() !== '') {
        // التحقق من عدم حجز البريد لحساب آخر
        const emailExists = mockUsersDatabase.some(u => u.id !== userId && u.email.toLowerCase() === newEmail.trim().toLowerCase());
        if (emailExists) {
          res.status(400).json({ 
            success: false, 
            message: 'البريد الإلكتروني الممرر محجوز بالفعل لحساب مستخدم آخر.' 
          });
          return;
        }
        user.email = newEmail.trim();
      }

      // تعديل وتشفير رمز الدخول الجديد إن وجد
      if (newPassword && newPassword.trim() !== '') {
        user.passwordHash = hashPassword(newPassword);
      }

      res.status(200).json({
        success: true,
        message: 'تم تحديث البيانات الأمنية وتخزين الهاش المشفر لرمز الدخول الجديد بنجاح.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false, 
        message: 'فشل تحديث البيانات الفنية غير المتطابقة بالخلفية.',
        error: error.message 
      });
    }
  }
};
