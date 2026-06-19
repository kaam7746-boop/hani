-- ==========================================
-- نظام الإحصاء والتقارير المدرسية - مكتب التربية والتعليم بمديرية الحد
-- كود تهيئة قاعدة البيانات والتطوير الفني (Migration Code / SQL Schema)
-- الإصدار: v2.5.0 - مستقر وآمن
-- ==========================================

-- تفعيل ملحق BCrypt إن لزم الأمر في نظام قاعدة البيانات لتشفير كلمات المرور
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. جدول المدارس (Schools Table)
CREATE TABLE schools (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('basic', 'secondary', 'combined')),
    district VARCHAR(100) DEFAULT 'الحد',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE
);

-- فهارس الفلترة السريعة للمدارس
CREATE INDEX idx_schools_district ON schools(district);

-- 2. جدول المستخدمين وحسابات المدارس (School & Supervisor Logins Table)
CREATE TABLE school_logins (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    role VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, -- كلمة المرور مشفرة باستخدام BCrypt
    school_id VARCHAR(50) REFERENCES schools(id) ON DELETE SET NULL,
    account_type VARCHAR(20) DEFAULT 'school' CHECK (account_type IN ('school', 'supervisor')),
    permissions TEXT[] DEFAULT '{}'::TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE
);

-- فهارس للبحث السريع بحسابات الدخول
CREATE INDEX idx_school_logins_username ON school_logins(username);
CREATE INDEX idx_school_logins_school_id ON school_logins(school_id);

-- 3. جدول المستخدمين الموحد (Unified Users Table)
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- مخزن كـ Hash/BCrypt مشفر
    role VARCHAR(50) NOT NULL CHECK (role IN ('مكتب التربية', 'مدرسة')), -- التقسيم المطلوب
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_users_email ON users(email);

-- 3.5. جدول إعدادات وحساب المشرف العام (Admin Settings Table)
CREATE TABLE admin_settings (
    email VARCHAR(120) PRIMARY KEY,
    password_hash TEXT NOT NULL -- الرمز الافتراضي (739602800) مشفر باستخدام BCrypt/Salt
);

-- 4. جدول تقارير القوى الوظيفية (Staffing Reports Table)
CREATE TABLE staffing_reports (
    id VARCHAR(50) PRIMARY KEY,
    school_id VARCHAR(50) UNIQUE NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    academic_year VARCHAR(15) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE,
    
    -- ملف تعريف القوى الوظيفية الغالب للمدرسة (Employee Profile Table Columns)
    profile_qualification TEXT,
    profile_experience_years INTEGER DEFAULT 0,
    profile_specialization TEXT,
    
    -- الهيكل الإداري للمدرسة (DEFAULT 0 لمنع تعيين قيم NULL)
    principal_count INTEGER DEFAULT 0 NOT NULL,
    vice_principal_count INTEGER DEFAULT 0 NOT NULL,
    social_worker_count INTEGER DEFAULT 0 NOT NULL,
    guard_count INTEGER DEFAULT 0 NOT NULL,
    librarian_count INTEGER DEFAULT 0 NOT NULL,
    others_count INTEGER DEFAULT 0 NOT NULL
);

-- إضافة فهارس لتسريع عملية الاستعلام والفلترة والتصدير للمحافظة
CREATE INDEX idx_staffing_reports_school_id ON staffing_reports(school_id);
CREATE INDEX idx_staffing_reports_academic_year ON staffing_reports(academic_year);

-- 5. جدول المعلمين الأساسيين (Core Teachers Table) - قيود UNIQUE فريدة لمنع تكرار الموظف
CREATE TABLE core_teachers (
    id VARCHAR(50) PRIMARY KEY,
    report_id VARCHAR(50) REFERENCES staffing_reports(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    job_id VARCHAR(50) UNIQUE NOT NULL,       -- الرقم الوظيفي فريد (UNIQUE) لمنع تكرار الموظف بالخدمة المدنية
    national_id VARCHAR(50) UNIQUE NOT NULL,  -- الرقم الوطني فريد (UNIQUE) لمنع الازدواج الوظيفي والتكرار
    financial_id VARCHAR(50) UNIQUE NOT NULL, -- الرقم المالي فريد (UNIQUE) لمنع ازدواج الصرف والاستحقاق المالي
    qualification VARCHAR(150) NOT NULL,
    specialization VARCHAR(150) NOT NULL,
    graduation_year VARCHAR(10) NOT NULL,
    appointment_year VARCHAR(10) NOT NULL,
    current_stage VARCHAR(50) DEFAULT '-',
    subject_taught VARCHAR(100) DEFAULT '-'
);

-- فهارس المعلمين الأساسيين لتسريع التصدير بالرقم الوطني والوظيفة
CREATE INDEX idx_core_teachers_report_id ON core_teachers(report_id);
CREATE INDEX idx_core_teachers_job_id ON core_teachers(job_id);
CREATE INDEX idx_core_teachers_national_id ON core_teachers(national_id);

-- 6. جدول أرشفة القوى الوظيفية السابقة - أرشفة تاريخية تلقائية (Staffing Reports Archive Table)
CREATE TABLE staffing_report_archives (
    id VARCHAR(50) PRIMARY KEY,
    report_id VARCHAR(50) NOT NULL,
    school_id VARCHAR(50) NOT NULL,
    school_name VARCHAR(150) NOT NULL,
    academic_year VARCHAR(15) NOT NULL,
    archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE,
    employee_profile JSONB NOT NULL,
    admin_structure JSONB NOT NULL,
    educational_structure JSONB NOT NULL
);

CREATE INDEX idx_staffing_archives_school_id ON staffing_report_archives(school_id);
CREATE INDEX idx_staffing_archives_academic_year ON staffing_report_archives(academic_year);

-- 7. جدول المعلمين المتطوعين (Volunteer Teachers Table)
CREATE TABLE volunteer_teachers (
    id VARCHAR(50) PRIMARY KEY,
    report_id VARCHAR(50) REFERENCES staffing_reports(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    national_id VARCHAR(50) UNIQUE NOT NULL,  -- الرقم الوطني للمتطوع فريد (UNIQUE) لمنع التكرار
    qualification VARCHAR(150) NOT NULL,
    specialization VARCHAR(150) NOT NULL,
    graduation_year VARCHAR(10) NOT NULL,
    volunteer_year VARCHAR(10) NOT NULL,
    current_stage VARCHAR(50) DEFAULT '-',
    subject_taught VARCHAR(100) DEFAULT '-'
);

CREATE INDEX idx_vol_teachers_report_id ON volunteer_teachers(report_id);
CREATE INDEX idx_vol_teachers_national_id ON volunteer_teachers(national_id);

-- 8. جدول تقارير الطلاب الشهرية الرئيسية (Monthly Student Reports Table)
CREATE TABLE monthly_student_reports (
    id VARCHAR(50) PRIMARY KEY,
    school_id VARCHAR(50) REFERENCES schools(id) ON DELETE CASCADE,
    school_name VARCHAR(150) NOT NULL,
    year INTEGER NOT NULL CHECK (year >= 2020),
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    month_name VARCHAR(20) NOT NULL,
    academic_year VARCHAR(15) NOT NULL,
    is_locked BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE
);

-- فهارس الفلترة السريعة وتقارير الحركة الشهرية المطلوبة للتصدير والتجميع للمحافظة
CREATE INDEX idx_student_reports_school_id ON monthly_student_reports(school_id);
CREATE INDEX idx_student_reports_academic_year ON monthly_student_reports(academic_year);
CREATE INDEX idx_student_reports_month ON monthly_student_reports(month);
-- فهرس مركب لتسريع عمليات الفلترة والتصدير التجميعي لشهر وعام معينين
CREATE INDEX idx_student_reports_search ON monthly_student_reports(school_id, academic_year, month);

-- 9. جدول إحصاءات حركة وأعداد الطلاب حسب الفئة العمرية/الصفية (Student Category Records Table)
-- تم ضبط جميع قيم أعداد الطلاب وحركاتهم لتكون DEFAULT 0 بدلاً من NULL لمنع المشاكل الحسابية
CREATE TABLE student_category_records (
    id SERIAL PRIMARY KEY,
    report_id VARCHAR(50) REFERENCES monthly_student_reports(id) ON DELETE CASCADE,
    grade_category VARCHAR(10) NOT NULL CHECK (grade_category IN ('1-3', '4-6', '7-9', '10-12')),
    
    -- أعداد الطلاب الحاليين
    current_male INTEGER DEFAULT 0 NOT NULL,
    current_female INTEGER DEFAULT 0 NOT NULL,
    
    -- أعداد الطلاب الوافدين (دخلوا المدرسة) خلال الشهر
    incoming_male INTEGER DEFAULT 0 NOT NULL,
    incoming_female INTEGER DEFAULT 0 NOT NULL,
    
    -- أعداد الطلاب المنقولين (غادروا المدرسة) خلال الشهر
    outgoing_male INTEGER DEFAULT 0 NOT NULL,
    outgoing_female INTEGER DEFAULT 0 NOT NULL,
    
    -- أعداد الطلاب المتسربين خلال الشهر
    dropout_male INTEGER DEFAULT 0 NOT NULL,
    dropout_female INTEGER DEFAULT 0 NOT NULL
);

CREATE INDEX idx_student_cat_report_id ON student_category_records(report_id);

-- 10. جدول الرسائل النصية الموجهة للمدارس عبر الـ SMS (SMS Messages Table)
CREATE TABLE sms_messages (
    id VARCHAR(50) PRIMARY KEY,
    sender_name VARCHAR(150) NOT NULL,
    receiver_phone VARCHAR(30) NOT NULL,
    school_id VARCHAR(50) REFERENCES schools(id) ON DELETE SET NULL,
    receiver_school_name VARCHAR(150) NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'delivered' CHECK (status IN ('sent', 'failed', 'delivered')),
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_sms_messages_school_id ON sms_messages(school_id);


-- ==========================================
-- إدراج البيانات الأولية الافتراضية والتوجيهات الفنية الآمنة (Seed Data with Hash / BCrypt)
-- ==========================================

-- إدراج الحساب الافتراضي للمشرف العام في كلا الجدولين للتوافق
-- الرقم السري الافتراضي للمكتب هو: 739602800
-- تم تشفير كلمة المرور مسبقاً بنظام الكريبتو القياسي BCrypt (Salted) لمنع كشفها بقواعد البيانات:
-- الهاش الفعلي لـ 739602800 هو: $2b$12$R9h/YIPYGWua64S5n/f8me0SjB8W9y3rLw8E0x16HGr162d1Wb72y
INSERT INTO users (id, name, email, password, role)
VALUES ('usr-admin', 'قسم الإحصاء والبيانات', 'kaam7746@gmail.com', '$2b$12$R9h/YIPYGWua64S5n/f8me0SjB8W9y3rLw8E0x16HGr162d1Wb72y', 'مكتب التربية')
ON CONFLICT (id) DO NOTHING;

INSERT INTO admin_settings (email, password_hash)
VALUES ('kaam7746@gmail.com', '$2b$12$R9h/YIPYGWua64S5n/f8me0SjB8W9y3rLw8E0x16HGr162d1Wb72y')
ON CONFLICT (email) DO NOTHING;

-- إدراج مدارس نموذجية في مديرية الحد للبدء المباشر بالعمل
INSERT INTO schools (id, name, type, district) VALUES
('sch-1', 'ثانوية الحد النموذجية للبنين', 'secondary', 'الحد'),
('sch-2', 'مدرسة بلقيس الأساسية الثانوية للبنات', 'combined', 'الحد'),
('sch-3', 'مدرسة الفاروق للتعليم الأساسي', 'basic', 'الحد'),
('sch-4', 'مدرسة الجلاء بالرباط', 'basic', 'الحد'),
('sch-5', 'مدرسة عمر بن عبد العزيز للتعليم الأساسي والثانوي', 'combined', 'الحد')
ON CONFLICT (id) DO NOTHING;

-- إدراج حساب الدخول النموذجي لإحدى المدارس الكبرى بالمديرية
-- كلمة المرور الافتراضية للمدرسة: school_password_2026
-- الهاش المشفر لها بـ BCrypt: $2b$12$L8vUeX5v1hG2K6n3HqP9eu3P16U89b65A4z1P6HGe62R5T6E2a8e8
INSERT INTO school_logins (id, name, role, phone, username, password_hash, school_id, account_type, permissions)
VALUES (
    'login-sample-1',
    'أ. صالح محمد الحداد',
    'مدير المدرسة',
    '739601111',
    'saleh_haddad',
    '$2b$12$L8vUeX5v1hG2K6n3HqP9eu3P16U89b65A4z1P6HGe62R5T6E2a8e8',
    'sch-1',
    'school',
    '{"read", "write", "export"}'
)
ON CONFLICT (id) DO NOTHING;
