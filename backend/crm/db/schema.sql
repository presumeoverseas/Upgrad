-- ===================================================================
-- ABROAD EDUCATION CRM - COMMON STUDENT PROFILE SQL DATABASE SCHEMA
-- Folder: student_profile/<Name>_<Phone>/details/
-- Database: <Name>_<Phone>.db
-- Covers full student lifecycle from Lead Registration to Pre-Departure
-- ===================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = DELETE;

-- 1. Master Student Profiles (Core Identity, Target Country & Course)
-- Line 13: student_profiles master table
CREATE TABLE IF NOT EXISTS student_profiles (
  id TEXT PRIMARY KEY,
  student_id TEXT UNIQUE NOT NULL,
  lead_id TEXT,
  name TEXT NOT NULL,
  avatar TEXT,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  dob TEXT,
  gender TEXT,
  address TEXT,
  nationality TEXT DEFAULT 'Indian',
  passport_status TEXT DEFAULT 'Available',
  country TEXT NOT NULL,
  country_code TEXT DEFAULT 'INT',
  target_university TEXT,
  preferred_course TEXT NOT NULL,
  alternative_courses TEXT,
  course_level TEXT DEFAULT 'Master',
  intake TEXT DEFAULT 'Sept 2026',
  intake_deadline TEXT,
  budget TEXT,
  university_type TEXT DEFAULT 'Blended Pathway',
  preferred_city TEXT,
  scholarship_interest BOOLEAN DEFAULT 1,
  lead_source TEXT DEFAULT 'upGrad Channel',
  consultancy TEXT DEFAULT 'Presume',
  counsellor_name TEXT,
  assigned_doc_executive TEXT,
  enrollment_date TEXT,
  next_follow_up TEXT,
  next_follow_up_time TEXT,
  next_follow_up_note TEXT,
  last_activity TEXT,
  overall_status TEXT DEFAULT 'New Lead',
  current_stage TEXT DEFAULT 'New Lead Registration',
  workflow_stage TEXT DEFAULT 'registered',
  status_text TEXT DEFAULT 'New Lead Registered',
  stage_number INTEGER DEFAULT 1,
  priority TEXT DEFAULT 'Medium',
  internal_notes TEXT,
  documentation_notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Academic Qualification Records
CREATE TABLE IF NOT EXISTS academic_records (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  highest_qualification TEXT,
  tenth_board TEXT,
  tenth_percentage TEXT,
  twelfth_board TEXT,
  twelfth_stream TEXT,
  twelfth_percentage TEXT,
  bachelor_degree TEXT,
  bachelor_university TEXT,
  bachelor_cgpa TEXT,
  bachelor_passing_year TEXT,
  backlogs TEXT DEFAULT 'No',
  education_gaps TEXT DEFAULT 'No',
  work_experience TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Language & Standardized Test Scores
CREATE TABLE IF NOT EXISTS test_scores (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  test_type TEXT NOT NULL,
  overall_score TEXT,
  reading TEXT,
  writing TEXT,
  listening TEXT,
  speaking TEXT,
  trf_number TEXT,
  test_date TEXT,
  status TEXT DEFAULT 'Pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Counselling Assessment & Profile Evaluation
CREATE TABLE IF NOT EXISTS counselling_records (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  counsellor_name TEXT,
  session_date TEXT,
  preferred_countries TEXT,
  budget_bracket TEXT,
  notes TEXT,
  recommendations TEXT,
  outcome TEXT DEFAULT 'New Lead Registered',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4b. Booked Counselling Sessions
CREATE TABLE IF NOT EXISTS counselling_sessions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  lead_id TEXT,
  session_date TEXT NOT NULL,
  session_time TEXT NOT NULL,
  counsellor_name TEXT NOT NULL,
  session_type TEXT DEFAULT '1-on-1 Consultation',
  mode TEXT DEFAULT 'Video Call',
  status TEXT DEFAULT 'Scheduled',
  notes TEXT,
  recommendations TEXT,
  concerns TEXT,
  outcome TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. University Shortlisting (Portal & Program Options)
CREATE TABLE IF NOT EXISTS university_shortlists (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  university_id TEXT,
  university_name TEXT NOT NULL,
  program_name TEXT NOT NULL,
  country TEXT NOT NULL,
  city TEXT,
  degree_type TEXT,
  model TEXT,
  tuition_fee TEXT,
  application_fee TEXT,
  deadline TEXT,
  eligibility TEXT,
  cfu_credits TEXT DEFAULT '120 ECTS',
  ranking TEXT,
  language TEXT,
  duration TEXT,
  intake TEXT,
  campus_image TEXT,
  logo TEXT,
  description TEXT,
  is_upgrad_partner BOOLEAN DEFAULT 0,
  status TEXT DEFAULT 'Shortlisted',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 6. Student Agreement & Final Choices Approval
CREATE TABLE IF NOT EXISTS student_approvals (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  choice_1_university TEXT,
  choice_2_university TEXT,
  approved_university_ids TEXT,
  agreement_signed BOOLEAN DEFAULT 0,
  agreement_status TEXT DEFAULT 'Pending Review',
  student_signature_note TEXT,
  service_package TEXT,
  total_fee TEXT,
  amount_paid TEXT,
  balance TEXT,
  payment_schedule TEXT,
  approved_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Document Verification Checklist
CREATE TABLE IF NOT EXISTS documents_checklist (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  category TEXT DEFAULT 'Academic',
  status TEXT DEFAULT 'Pending',
  submitted_on TEXT,
  remarks TEXT,
  verified_by TEXT,
  file_name TEXT,
  file_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. University Applications Lodgement
CREATE TABLE IF NOT EXISTS university_applications (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  university_id TEXT,
  university_name TEXT NOT NULL,
  program_name TEXT NOT NULL,
  country TEXT,
  portal_application_id TEXT,
  submission_date TEXT,
  application_fee TEXT,
  deadline TEXT,
  assigned_executive TEXT,
  portal_url TEXT,
  notes TEXT,
  current_step INTEGER DEFAULT 1,
  offer_letter_url TEXT,
  status TEXT DEFAULT 'Draft',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8b. Official Application Proofs & University Documents
CREATE TABLE IF NOT EXISTS official_documents (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  application_id TEXT,
  university_name TEXT,
  doc_type TEXT NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  amount TEXT,
  reference_no TEXT,
  notes TEXT,
  uploaded_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. Offer Letters & Seat Confirmation
CREATE TABLE IF NOT EXISTS offer_letters (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  university_id TEXT,
  university_name TEXT NOT NULL,
  course TEXT,
  country TEXT,
  intake TEXT,
  offer_type TEXT DEFAULT 'Unconditional',
  received_date TEXT,
  conditions TEXT,
  deposit_amount TEXT,
  deposit_deadline TEXT,
  deposit_paid BOOLEAN DEFAULT 0,
  seat_confirmed BOOLEAN DEFAULT 0,
  scholarship_awarded TEXT,
  portal_link TEXT,
  file_url TEXT,
  status TEXT DEFAULT 'Received',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9b. Final University Confirmation
CREATE TABLE IF NOT EXISTS final_university_choices (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  university_id TEXT,
  university_name TEXT NOT NULL,
  course TEXT,
  country TEXT,
  city TEXT,
  intake TEXT,
  tuition_fee TEXT,
  deposit_amount TEXT,
  deposit_status TEXT DEFAULT 'Pending',
  deposit_receipt_ref TEXT,
  deposit_date TEXT,
  student_agreement_signed BOOLEAN DEFAULT 0,
  signed_date TEXT,
  acceptance_letter_received BOOLEAN DEFAULT 0,
  portal_credentials_created BOOLEAN DEFAULT 0,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 10. Regional & University Scholarships
CREATE TABLE IF NOT EXISTS scholarships (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  scholarship_name TEXT,
  country TEXT,
  regional_authority TEXT,
  isee_parificato_amount TEXT,
  caf_submission_date TEXT,
  apostilled_income_doc BOOLEAN DEFAULT 0,
  family_property_certificate BOOLEAN DEFAULT 0,
  bank_solvency_submitted BOOLEAN DEFAULT 0,
  family_income_doc_status TEXT,
  stipend_amount TEXT,
  application_deadline TEXT,
  dossier_notes TEXT,
  status TEXT DEFAULT 'Eligible',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 11. Universitaly Pre-Enrolment
CREATE TABLE IF NOT EXISTS pre_enrolments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  portal TEXT DEFAULT 'Universitaly',
  universitaly_summary_code TEXT,
  target_embassy TEXT,
  submission_date TEXT,
  university_validation_status TEXT,
  riepilogo_summary_issued BOOLEAN DEFAULT 0,
  riepilogo_date TEXT,
  riepilogo_doc_url TEXT,
  faculty_validator_name TEXT,
  notes TEXT,
  status TEXT DEFAULT 'Draft',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 12. DOV & CIMEA Legalization
CREATE TABLE IF NOT EXISTS legalizations (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  process_type TEXT DEFAULT 'CIMEA DiploMe',
  cimea_diploma_ref TEXT,
  comparability_status TEXT DEFAULT 'Not Started',
  verification_status TEXT DEFAULT 'Pending',
  apostilled_degree BOOLEAN DEFAULT 0,
  apostilled_transcripts BOOLEAN DEFAULT 0,
  certified_italian_translation BOOLEAN DEFAULT 0,
  certificate_issue_date TEXT,
  notes TEXT,
  status TEXT DEFAULT 'Not Started',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 13. Visa Process & Consular Clearance
CREATE TABLE IF NOT EXISTS visa_processes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  vfs_center TEXT,
  appointment_date TEXT,
  appointment_time TEXT,
  appointment_status TEXT DEFAULT 'Pending Booking',
  visa_type TEXT,
  vfs_reference_no TEXT,
  checklist_verification TEXT,
  checklist_json TEXT,
  financial_proof_amount TEXT,
  accommodation_proof_type TEXT,
  insurance_policy_number TEXT,
  stamped_date TEXT,
  visa_valid_until TEXT,
  embassy_interview_notes TEXT,
  decision TEXT DEFAULT 'File Preparation',
  decision_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 14. Pre-Departure, Accommodation & Arrival Readiness
CREATE TABLE IF NOT EXISTS pre_departures (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  flight_booked BOOLEAN DEFAULT 0,
  airline TEXT,
  flight_no TEXT,
  departure_date TEXT,
  departure_city TEXT,
  arrival_airport TEXT,
  arrival_date TEXT,
  airport_pickup_scheduled BOOLEAN DEFAULT 0,
  pickup_driver_contact TEXT,
  codice_fiscale_status TEXT DEFAULT 'Pending',
  codice_fiscale_number TEXT,
  forex_card_issued BOOLEAN DEFAULT 0,
  forex_card_number TEXT,
  esim_activated BOOLEAN DEFAULT 0,
  italian_sim_number TEXT,
  permesso_kit_ready BOOLEAN DEFAULT 0,
  accommodation_address TEXT,
  orientation_attended BOOLEAN DEFAULT 0,
  orientation_date TEXT,
  flight_booking_status TEXT,
  accommodation_status TEXT,
  forex_card_status TEXT,
  notes TEXT,
  status TEXT DEFAULT 'Pre-Departure Briefing',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 15. Cross-Portal Audit Trail & Activity Log
CREATE TABLE IF NOT EXISTS timeline_activities (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  activity_date TEXT,
  activity_time TEXT,
  portal_role TEXT DEFAULT 'system',
  operator_name TEXT DEFAULT 'Staff Operator',
  details TEXT,
  dot_color TEXT DEFAULT 'bg-blue-500',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 16. Student Payments & Installments
CREATE TABLE IF NOT EXISTS student_payments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  plan_name TEXT,
  agreed_budget TEXT,
  total_package_fee REAL DEFAULT 0,
  total_paid REAL DEFAULT 0,
  balance_due REAL DEFAULT 0,
  installment_count INTEGER DEFAULT 2,
  gst_included BOOLEAN DEFAULT 1,
  gst_percentage REAL DEFAULT 18.0,
  gst_amount REAL DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  payment_status TEXT DEFAULT 'Pending',
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS payment_installments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
  payment_id TEXT REFERENCES student_payments(id) ON DELETE CASCADE,
  installment_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  amount REAL NOT NULL,
  gst_rate REAL DEFAULT 18.0,
  gst_type TEXT DEFAULT 'With GST (18%)',
  gst_amount REAL DEFAULT 0,
  total_amount REAL NOT NULL,
  payment_date TEXT,
  due_date TEXT,
  payment_mode TEXT DEFAULT 'UPI',
  transaction_ref TEXT,
  receipt_no TEXT,
  status TEXT DEFAULT 'Pending',
  collected_by TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
