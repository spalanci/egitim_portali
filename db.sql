-- Atölye 34 Eğitim Portalı - MariaDB veritabanı modeli
-- MariaDB 10.6+ / InnoDB / utf8mb4

SET NAMES utf8mb4;
SET time_zone = '+03:00';
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS egitim_portali
  CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;
USE egitim_portali;

DROP VIEW IF EXISTS vw_course_statistics;
DROP VIEW IF EXISTS vw_student_progress;
DROP TABLE IF EXISTS report_snapshots, social_links, legal_documents, gallery_images,
  student_evaluations, support_requests, applications, lesson_progress, attendance,
  exam_grades, exams, certificates, assignments, lesson_contents,
  course_announcements, announcements,
  schedules, enrollments, payments, invoices, course_instructors, courses,
  categories, students, instructors, user_roles, roles, users;

CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  avatar_url VARCHAR(500) NULL,
  status ENUM('active','pending','suspended','deleted') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_status (status),
  KEY idx_users_name (last_name, first_name)
) ENGINE=InnoDB;

CREATE TABLE roles (
  id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

CREATE TABLE user_roles (
  user_id BIGINT UNSIGNED NOT NULL,
  role_id SMALLINT UNSIGNED NOT NULL,
  assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE instructors (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(120) NULL,
  bio TEXT NULL,
  expertise VARCHAR(500) NULL,
  website_url VARCHAR(500) NULL,
  started_at DATE NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_instructors_user (user_id),
  KEY idx_instructors_featured (is_featured),
  CONSTRAINT fk_instructors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE students (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  student_no VARCHAR(30) NOT NULL,
  birth_date DATE NULL,
  education_level VARCHAR(100) NULL,
  occupation VARCHAR(120) NULL,
  address TEXT NULL,
  emergency_contact VARCHAR(160) NULL,
  joined_at DATE NOT NULL,
  status ENUM('active','passive','graduated','suspended') NOT NULL DEFAULT 'active',
  UNIQUE KEY uq_students_user (user_id),
  UNIQUE KEY uq_students_no (student_no),
  KEY idx_students_status (status),
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE courses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NULL,
  code VARCHAR(30) NOT NULL,
  title VARCHAR(180) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  short_description VARCHAR(500) NULL,
  description TEXT NULL,
  level ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  format ENUM('online','classroom','hybrid') NOT NULL DEFAULT 'online',
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'TRY',
  total_lessons SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  total_hours DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  cover_image_url VARCHAR(500) NULL,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_courses_code (code),
  UNIQUE KEY uq_courses_slug (slug),
  KEY idx_courses_category_status (category_id, status),
  KEY idx_courses_dates (starts_at, ends_at),
  CONSTRAINT fk_courses_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE course_instructors (
  course_id BIGINT UNSIGNED NOT NULL,
  instructor_id BIGINT UNSIGNED NOT NULL,
  instructor_role ENUM('lead','assistant','guest') NOT NULL DEFAULT 'lead',
  PRIMARY KEY (course_id, instructor_id),
  KEY idx_course_instructors_instructor (instructor_id),
  CONSTRAINT fk_course_instructors_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_course_instructors_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE enrollments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  enrollment_no VARCHAR(40) NOT NULL,
  status ENUM('pending','active','completed','cancelled','paused') NOT NULL DEFAULT 'active',
  enrolled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  progress_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  last_accessed_at DATETIME NULL,
  UNIQUE KEY uq_enrollments_no (enrollment_no),
  UNIQUE KEY uq_enrollments_student_course (student_id, course_id),
  KEY idx_enrollments_course_status (course_id, status),
  KEY idx_enrollments_student_status (student_id, status),
  CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE lesson_contents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  lesson_no SMALLINT UNSIGNED NOT NULL,
  content_type ENUM('video','article','file','link','live') NOT NULL,
  content_url VARCHAR(1000) NULL,
  duration_minutes SMALLINT UNSIGNED NULL,
  is_preview TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_lesson_contents_order (course_id, lesson_no),
  KEY idx_lesson_contents_published (course_id, is_published),
  CONSTRAINT fk_lesson_contents_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE lesson_progress (
  lesson_content_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  status ENUM('not_started','in_progress','completed') NOT NULL DEFAULT 'not_started',
  progress_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  watched_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  completed_at DATETIME NULL,
  last_accessed_at DATETIME NULL,
  PRIMARY KEY (lesson_content_id, student_id),
  KEY idx_lesson_progress_student (student_id, status),
  CONSTRAINT fk_lesson_progress_lesson FOREIGN KEY (lesson_content_id) REFERENCES lesson_contents(id) ON DELETE CASCADE,
  CONSTRAINT fk_lesson_progress_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  lesson_content_id BIGINT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  instructions TEXT NULL,
  due_at DATETIME NULL,
  max_score DECIMAL(6,2) NOT NULL DEFAULT 100.00,
  attachment_url VARCHAR(1000) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_assignments_course_due (course_id, due_at),
  CONSTRAINT fk_assignments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_lesson FOREIGN KEY (lesson_content_id) REFERENCES lesson_contents(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE exams (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  exam_type ENUM('quiz','midterm','final','project') NOT NULL DEFAULT 'quiz',
  total_score DECIMAL(6,2) NOT NULL DEFAULT 100.00,
  exam_date DATETIME NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_exams_course_date (course_id, exam_date),
  CONSTRAINT fk_exams_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE exam_grades (
  exam_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  score DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  feedback TEXT NULL,
  graded_at DATETIME NULL,
  PRIMARY KEY (exam_id, student_id),
  KEY idx_exam_grades_student (student_id),
  CONSTRAINT fk_exam_grades_exam FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  CONSTRAINT fk_exam_grades_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE certificates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  certificate_no VARCHAR(60) NOT NULL,
  issued_at DATE NOT NULL,
  certificate_url VARCHAR(1000) NULL,
  verification_code VARCHAR(80) NOT NULL,
  UNIQUE KEY uq_certificates_no (certificate_no),
  UNIQUE KEY uq_certificates_code (verification_code),
  UNIQUE KEY uq_certificates_enrollment (enrollment_id),
  CONSTRAINT fk_certificates_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE attendance (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  student_id BIGINT UNSIGNED NOT NULL,
  schedule_date DATE NOT NULL,
  check_in_at DATETIME NULL,
  status ENUM('present','late','absent','excused') NOT NULL DEFAULT 'present',
  note VARCHAR(500) NULL,
  UNIQUE KEY uq_attendance_student_day (course_id, student_id, schedule_date),
  KEY idx_attendance_course_date (course_id, schedule_date),
  KEY idx_attendance_student (student_id),
  CONSTRAINT fk_attendance_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE schedules (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NOT NULL,
  instructor_id BIGINT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  delivery_type ENUM('live','online','classroom','workshop') NOT NULL DEFAULT 'online',
  meeting_url VARCHAR(1000) NULL,
  classroom VARCHAR(150) NULL,
  status ENUM('planned','completed','cancelled') NOT NULL DEFAULT 'planned',
  KEY idx_schedules_calendar (starts_at, ends_at),
  KEY idx_schedules_course (course_id, starts_at),
  CONSTRAINT fk_schedules_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_schedules_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE announcements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  author_user_id BIGINT UNSIGNED NULL,
  title VARCHAR(220) NOT NULL,
  body TEXT NOT NULL,
  announcement_type ENUM('new_course','event','reminder','general') NOT NULL DEFAULT 'general',
  published_at DATETIME NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_announcements_feed (is_published, published_at),
  CONSTRAINT fk_announcements_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE course_announcements (
  announcement_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (announcement_id, course_id),
  CONSTRAINT fk_course_announcements_announcement FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
  CONSTRAINT fk_course_announcements_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE invoices (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  invoice_no VARCHAR(40) NOT NULL,
  invoice_date DATE NOT NULL,
  due_date DATE NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('draft','issued','paid','cancelled','overdue') NOT NULL DEFAULT 'issued',
  billing_name VARCHAR(180) NOT NULL,
  billing_address TEXT NULL,
  UNIQUE KEY uq_invoices_no (invoice_no),
  KEY idx_invoices_student_status (student_id, status),
  CONSTRAINT fk_invoices_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id BIGINT UNSIGNED NOT NULL,
  enrollment_id BIGINT UNSIGNED NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'TRY',
  payment_method ENUM('card','transfer','cash','online') NOT NULL,
  transaction_no VARCHAR(100) NULL,
  status ENUM('pending','successful','failed','refunded') NOT NULL DEFAULT 'pending',
  paid_at DATETIME NULL,
  UNIQUE KEY uq_payments_transaction (transaction_no),
  KEY idx_payments_invoice_status (invoice_id, status),
  CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
  CONSTRAINT fk_payments_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NULL,
  reviewed_by_user_id BIGINT UNSIGNED NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NULL,
  message TEXT NULL,
  status ENUM('new','reviewing','accepted','rejected','cancelled') NOT NULL DEFAULT 'new',
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  KEY idx_applications_status_date (status, applied_at),
  KEY idx_applications_email (email),
  CONSTRAINT fk_applications_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_applications_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE support_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  request_type ENUM('request','complaint','contact','suggestion') NOT NULL DEFAULT 'contact',
  subject VARCHAR(220) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  assigned_to_user_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  KEY idx_support_status_date (status, created_at),
  KEY idx_support_email (email),
  CONSTRAINT fk_support_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_support_assignee FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE student_evaluations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  instructor_id BIGINT UNSIGNED NULL,
  rating TINYINT UNSIGNED NULL,
  subject VARCHAR(220) NULL,
  message TEXT NOT NULL,
  status ENUM('pending','published','hidden') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  KEY idx_evaluations_course_status (course_id, status),
  KEY idx_evaluations_student (student_id),
  CONSTRAINT fk_evaluations_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_evaluations_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_evaluations_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE gallery_images (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id BIGINT UNSIGNED NULL,
  uploaded_by_user_id BIGINT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  image_url VARCHAR(1000) NOT NULL,
  alt_text VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_gallery_published_order (is_published, sort_order),
  CONSTRAINT fk_gallery_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_gallery_uploader FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE legal_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  document_type ENUM('privacy','terms','distance_sales','cookie','consent') NOT NULL,
  title VARCHAR(180) NOT NULL,
  content LONGTEXT NOT NULL,
  version VARCHAR(30) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  published_at DATETIME NULL,
  UNIQUE KEY uq_legal_version (document_type, version),
  KEY idx_legal_active (document_type, is_active)
) ENGINE=InnoDB;

CREATE TABLE social_links (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  platform VARCHAR(50) NOT NULL,
  url VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_social_platform (platform)
) ENGINE=InnoDB;

CREATE TABLE report_snapshots (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  report_type VARCHAR(80) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  generated_by_user_id BIGINT UNSIGNED NULL,
  data_json JSON NOT NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reports_type_period (report_type, period_start, period_end),
  CONSTRAINT fk_reports_user FOREIGN KEY (generated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Örnek veriler
INSERT INTO roles (id, name, description) VALUES
  (1, 'admin', 'Sistem yöneticisi'), (2, 'instructor', 'Eğitmen'),
  (3, 'student', 'Öğrenci'), (4, 'support', 'Destek personeli');

INSERT INTO users (id, first_name, last_name, email, password_hash, phone, status) VALUES
  (1, 'Ayşe', 'Kaya', 'ayse.kaya@atolye34.test', '$2y$10$demo.admin.hash', '05320000001', 'active'),
  (2, 'Mert', 'Yılmaz', 'mert.yilmaz@atolye34.test', '$2y$10$demo.instructor.hash', '05320000002', 'active'),
  (3, 'Selin', 'Demir', 'selin@atolye34.test', '$2y$10$demo.student.hash', '05320000003', 'active'),
  (4, 'Deniz', 'Çelik', 'deniz@atolye34.test', '$2y$10$demo.student2.hash', '05320000004', 'active');

INSERT INTO user_roles (user_id, role_id) VALUES (1,1), (2,2), (3,3), (4,3), (1,4);

INSERT INTO instructors (id, user_id, title, bio, expertise, started_at, is_featured) VALUES
  (1, 2, 'Kıdemli UI/UX Tasarım Eğitmeni', 'Ürün tasarımı ve kullanıcı deneyimi üzerine eğitimler verir.', 'Figma, UI/UX, prototipleme', '2022-01-10', 1);

INSERT INTO students (id, user_id, student_no, birth_date, education_level, occupation, joined_at) VALUES
  (1, 3, 'AT34-2026-001', '1998-05-14', 'Lisans', 'Grafik tasarımcı', '2026-09-01'),
  (2, 4, 'AT34-2026-002', '2000-11-22', 'Lisans', 'Öğrenci', '2026-10-01');

INSERT INTO categories (id, name, slug, description) VALUES
  (1, 'Tasarım', 'tasarim', 'Arayüz ve görsel tasarım eğitimleri'),
  (2, 'Yazılım', 'yazilim', 'Modern web geliştirme eğitimleri'),
  (3, 'Kariyer', 'kariyer', 'Kariyer ve profesyonel gelişim eğitimleri');

INSERT INTO courses (id, category_id, code, title, slug, short_description, description, level, status, format, price, total_lessons, total_hours, cover_image_url, starts_at) VALUES
  (1, 1, 'FIGMA-101', 'Figma ile Arayüz Tasarımı', 'figma-ile-arayuz-tasarimi', 'Kullanıcı odaklı arayüzler tasarlayın.', 'Figma temellerinden prototiplemeye kadar uygulamalı eğitim.', 'beginner', 'published', 'hybrid', 4500.00, 11, 16.50, '/images/figma.jpg', '2026-11-01 19:00:00'),
  (2, 2, 'WEB-201', 'Modern Web Geliştirme', 'modern-web-gelistirme', 'Güncel web teknolojileriyle üretin.', 'HTML, CSS, TypeScript ve React ile modern web geliştirme.', 'intermediate', 'published', 'online', 5200.00, 12, 24.00, '/images/web.jpg', '2026-11-02 20:30:00'),
  (3, 3, 'KAR-101', 'Kariyerine Yön Ver', 'kariyerine-yon-ver', 'Kariyer hedeflerinizi netleştirin.', 'Portfolyo, özgeçmiş ve mülakat hazırlığı atölyesi.', 'beginner', 'published', 'classroom', 2800.00, 11, 12.00, '/images/career.jpg', '2026-11-05 18:30:00');

INSERT INTO course_instructors (course_id, instructor_id, instructor_role) VALUES (1,1,'lead'), (2,1,'lead'), (3,1,'guest');

INSERT INTO enrollments (id, student_id, course_id, enrollment_no, status, enrolled_at, progress_percent, last_accessed_at) VALUES
  (1, 1, 1, 'ENR-2026-0001', 'active', '2026-11-01 10:00:00', 72.00, '2026-12-07 17:30:00'),
  (2, 1, 2, 'ENR-2026-0002', 'active', '2026-11-02 11:00:00', 38.00, '2026-12-06 20:00:00'),
  (3, 1, 3, 'ENR-2026-0003', 'active', '2026-11-05 12:00:00', 91.00, '2026-12-05 18:00:00'),
  (4, 2, 2, 'ENR-2026-0004', 'active', '2026-11-03 12:00:00', 24.00, '2026-12-04 20:00:00');

INSERT INTO lesson_contents (id, course_id, title, lesson_no, content_type, content_url, duration_minutes, is_preview, is_published) VALUES
  (1,1,'Figma arayüzüne giriş',1,'video','https://example.com/videos/figma-01',55,1,1),
  (2,1,'Komponent ve tasarım sistemi',2,'article','/content/figma-components',70,0,1),
  (3,2,'React ve TypeScript kurulumu',1,'video','https://example.com/videos/react-01',90,1,1),
  (4,3,'Güçlü portfolyo hazırlama',1,'live','https://meet.example.com/atolye34',90,0,1);
INSERT INTO lesson_progress (lesson_content_id, student_id, status, progress_percent, watched_seconds, completed_at, last_accessed_at) VALUES
  (1,1,'completed',100.00,3300,'2026-11-10 20:00:00','2026-12-07 17:30:00'),
  (2,1,'in_progress',64.00,2688,NULL,'2026-12-07 17:30:00'),
  (3,1,'in_progress',38.00,2052,NULL,'2026-12-06 20:00:00');

INSERT INTO assignments (id, course_id, lesson_content_id, title, instructions, due_at, max_score) VALUES
  (1,1,2,'Mobil uygulama ana ekranı','Bir mobil uygulama için ana ekran tasarlayın.','2026-12-15 23:59:00',100.00),
  (2,2,3,'React mini proje','TypeScript ile küçük bir görev uygulaması geliştirin.','2026-12-20 23:59:00',100.00);

INSERT INTO exams (id, course_id, title, exam_type, total_score, exam_date, is_published) VALUES
  (1,1,'Figma temel değerlendirme','quiz',100,'2026-12-06 19:00:00',1),
  (2,2,'Web geliştirme ara sınavı','midterm',100,'2026-12-18 20:30:00',0);
INSERT INTO exam_grades (exam_id, student_id, score, feedback, graded_at) VALUES (1,1,88,'Komponent kullanımın çok iyi.','2026-12-07 10:00:00');

INSERT INTO schedules (course_id, instructor_id, title, starts_at, ends_at, delivery_type, meeting_url, status) VALUES
  (1,1,'Figma canlı ders','2026-12-07 19:00:00','2026-12-07 20:30:00','live','https://meet.example.com/figma','planned'),
  (2,1,'Modern Web Geliştirme','2026-12-09 20:30:00','2026-12-09 22:00:00','online','https://meet.example.com/web','planned'),
  (3,1,'Portfolyo atölyesi','2026-12-12 18:30:00','2026-12-12 20:00:00','workshop',NULL,'planned');
INSERT INTO attendance (course_id, student_id, schedule_date, check_in_at, status) VALUES (1,1,'2026-12-07','2026-12-07 18:58:00','present');

INSERT INTO announcements (id, author_user_id, title, body, announcement_type, published_at, is_published) VALUES
  (1,1,'Portfolyo hazırlama atölyesi başlıyor','Portfolyo hazırlama atölyesi için kayıtlar açıldı.','new_course','2026-12-07 10:24:00',1),
  (2,1,'Aralık ayı canlı soru-cevap buluşması','Sorularınızı eğitmenlerimize yöneltebilirsiniz.','event','2026-12-05 09:00:00',1),
  (3,1,'Figma dersinin yeni bölümü yayında','Komponent ve tasarım sistemi bölümü yayınlandı.','reminder','2026-12-03 12:00:00',1);
INSERT INTO course_announcements (announcement_id, course_id) VALUES (1,3), (3,1);

INSERT INTO invoices (id, student_id, invoice_no, invoice_date, due_date, subtotal, tax_amount, total_amount, status, billing_name, billing_address) VALUES
  (1,1,'INV-2026-0001','2026-11-01','2026-11-01',4500.00,0.00,4500.00,'paid','Selin Demir','İstanbul, Türkiye'),
  (2,1,'INV-2026-0002','2026-11-02','2026-11-02',5200.00,0.00,5200.00,'paid','Selin Demir','İstanbul, Türkiye');
INSERT INTO payments (invoice_id, enrollment_id, amount, payment_method, transaction_no, status, paid_at) VALUES
  (1,1,4500.00,'card','PAY-2026-0001','successful','2026-11-01 10:01:00'),
  (2,2,5200.00,'online','PAY-2026-0002','successful','2026-11-02 11:01:00');

INSERT INTO applications (course_id, first_name, last_name, email, phone, message, status) VALUES
  (1,'Emre','Aydın','emre.aydin@example.com','05321112233','Figma eğitimine katılmak istiyorum.','new'),
  (2,'Zeynep','Arslan','zeynep.arslan@example.com','05324445566','Bir sonraki grubun başlangıç tarihi nedir?','reviewing');
INSERT INTO support_requests (user_id, name, email, request_type, subject, message, status) VALUES
  (3,'Selin Demir','selin@atolye34.test','contact','Ders kaydı hakkında','Bir sonraki canlı ders bağlantısını paylaşabilir misiniz?','open'),
  (NULL,'Bora Koç','bora.koc@example.com','complaint','Ödeme dekontu','Ödeme dekontumu hesabımda göremiyorum.','in_progress');
INSERT INTO student_evaluations (student_id, course_id, instructor_id, rating, subject, message, status, created_at) VALUES
  (1,1,1,5,'Harika bir eğitim','Figma dersinde öğrendiklerimi gerçek projemde kullanmaya başladım.','published','2026-12-07 21:00:00'),
  (2,2,1,4,'Daha fazla örnek rica ederim','Uygulamalı örnek sayısı artırılırsa çok faydalı olur.','pending','2026-12-06 18:00:00');
INSERT INTO certificates (enrollment_id, certificate_no, issued_at, certificate_url, verification_code) VALUES
  (3,'CERT-2026-0001','2026-12-08','/certificates/CERT-2026-0001.pdf','AT34-CERT-0001');

INSERT INTO gallery_images (course_id, uploaded_by_user_id, title, image_url, alt_text, sort_order) VALUES
  (1,1,'Figma atölyesi','/images/gallery/figma-workshop.jpg','Figma atölyesinde çalışma anı',1),
  (2,1,'Kodlama oturumu','/images/gallery/coding.jpg','Web geliştirme eğitimi',2),
  (3,1,'Kariyer buluşması','/images/gallery/career.jpg','Kariyer atölyesi',3);
INSERT INTO legal_documents (document_type, title, content, version, is_active, published_at) VALUES
  ('privacy','Gizlilik Politikası','Bu örnek gizlilik politikası metnidir.','1.0',1,'2026-01-01 00:00:00'),
  ('terms','Kullanım Koşulları','Bu örnek kullanım koşulları metnidir.','1.0',1,'2026-01-01 00:00:00'),
  ('cookie','Çerez Politikası','Bu örnek çerez politikası metnidir.','1.0',1,'2026-01-01 00:00:00');
INSERT INTO social_links (platform, url, sort_order) VALUES
  ('Instagram','https://instagram.com/atolye34',1), ('LinkedIn','https://linkedin.com/company/atolye34',2), ('YouTube','https://youtube.com/@atolye34',3);
INSERT INTO report_snapshots (report_type, period_start, period_end, generated_by_user_id, data_json) VALUES
  ('monthly_learning','2026-12-01','2026-12-31',1,'{"active_students":2,"completed_lessons":1,"average_progress":56.25}');

CREATE VIEW vw_student_progress AS
SELECT s.id AS student_id, CONCAT(u.first_name, ' ', u.last_name) AS student_name,
       c.id AS course_id, c.title AS course_title, e.status, e.progress_percent,
       e.enrolled_at, e.completed_at
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN users u ON u.id = s.user_id
JOIN courses c ON c.id = e.course_id;

CREATE VIEW vw_course_statistics AS
SELECT c.id AS course_id, c.code, c.title,
       COUNT(DISTINCT e.student_id) AS enrolled_student_count,
       COALESCE(ROUND(AVG(e.progress_percent), 2), 0) AS average_progress_percent,
       COUNT(DISTINCT a.id) AS assignment_count,
       COUNT(DISTINCT l.id) AS lesson_count
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id AND e.status <> 'cancelled'
LEFT JOIN assignments a ON a.course_id = c.id
LEFT JOIN lesson_contents l ON l.course_id = c.id
GROUP BY c.id, c.code, c.title;

SET FOREIGN_KEY_CHECKS = 1;
