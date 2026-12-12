import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  CRM_STUDENT_PROFILE_DIR,
  CRM_SYSTEM_DB_DIR,
} from '../config/dataDir';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DB_DIR = CRM_STUDENT_PROFILE_DIR;

function resolveSchemaPath(): string {
  const candidates = [
    path.join(__dirname, 'schema.sql'),
    path.join(DB_DIR, 'schema.sql'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];
}

export const SCHEMA_PATH = resolveSchemaPath();
export const SYSTEM_DB_DIR = CRM_SYSTEM_DB_DIR;
export const HISTORY_DB_PATH = path.join(SYSTEM_DB_DIR, 'history.db');
export const TASKS_DB_PATH = path.join(SYSTEM_DB_DIR, 'tasks.db');

export const STUDENT_DETAILS_FOLDER = 'details';
export const STUDENT_DOCUMENTS_FOLDER = 'documents';
export const STUDENT_OFFICIAL_DOCUMENTS_FOLDER = 'officialDocuments';

export const SYSTEM_FOLDER_NAMES = new Set([
  'system_databases',
  'crm_system',
  'operations',
  'databases',
  'system_data',
  'shared_databases',
  'sqlite_databases',
  'system_db',
  'dbs',
]);

const dbCache = new Map<string, DatabaseSync>();

export function ensureProfileDirectory(): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

/**
 * Generates clean folder name: e.g. "Rahul_Sharma_9876543210"
 */
export function getStudentFolderName(name: string, phone: string): string {
  const cleanName = (name || 'Student')
    .trim()
    .replace(/[^a-zA-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '') || 'Student';
  const digits = (phone || '0000000000').replace(/[^0-9]/g, '');
  const cleanPhone = (digits.length >= 10 ? digits.slice(-10) : digits) || '0000000000';
  return `${cleanName}_${cleanPhone}`;
}

export function getStudentDetailsDir(folderName: string): string {
  return path.join(DB_DIR, folderName, STUDENT_DETAILS_FOLDER);
}

export function getStudentDocumentsDir(folderName: string): string {
  return path.join(DB_DIR, folderName, STUDENT_DOCUMENTS_FOLDER);
}

export function getStudentOfficialDocumentsDir(folderName: string): string {
  return path.join(DB_DIR, folderName, STUDENT_OFFICIAL_DOCUMENTS_FOLDER);
}

export function getStudentDbPath(folderName: string): string {
  return path.join(getStudentDetailsDir(folderName), `${folderName}.db`);
}

export function resolveStudentDbPath(folderName: string): string | null {
  const detailsDir = getStudentDetailsDir(folderName);
  if (fs.existsSync(detailsDir)) {
    const dbFiles = fs
      .readdirSync(detailsDir)
      .filter((f) => f.endsWith('.db') && !f.includes('-journal'));
    if (dbFiles.length > 0) {
      const preferred = dbFiles.find((f) => f === `${folderName}.db`);
      return path.join(detailsDir, preferred || dbFiles[0]);
    }
  }
  const legacyPath = path.join(DB_DIR, folderName, `${folderName}.db`);
  if (fs.existsSync(legacyPath)) {
    const targetPath = getStudentDbPath(folderName);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.renameSync(legacyPath, targetPath);
    return targetPath;
  }
  return null;
}

export function getStudentDb(dbPath: string): DatabaseSync {
  let db = dbCache.get(dbPath);
  if (!db) {
    db = new DatabaseSync(dbPath);
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA journal_mode = DELETE;');
    if (fs.existsSync(SCHEMA_PATH)) {
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      db.exec(schemaSql);
    }
    dbCache.set(dbPath, db);
  }
  return db;
}

function getStageNumber(stage?: string): number {
  const map: Record<string, number> = {
    registered: 1,
    counselling: 1,
    enrolled: 1,
    documentation: 2,
    shortlisting: 3,
    student_approval: 4,
    application: 5,
    offer_received: 6,
    final_university: 7,
    scholarship: 8,
    pre_enrolment: 9,
    dov_cimea: 10,
    visa_process: 11,
    pre_departure: 12,
    completed: 12,
  };
  return map[stage || 'registered'] || 1;
}

function getCountryCode(country?: string | null): string {
  const c = String(country || '').toLowerCase();
  if (c.includes('italy')) return 'ITA';
  if (c.includes('germany')) return 'GER';
  if (c.includes('kingdom') || c === 'uk') return 'UK';
  if (c.includes('canada')) return 'CAN';
  if (c.includes('france')) return 'FRA';
  return (country || 'INT').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'INT';
}

export interface StudentFrontendShape {
  id: string;
  leadId: string;
  name: string;
  avatar: string;
  email: string;
  mobile: string;
  dob: string;
  gender: string;
  address: string;
  nationality: string;
  passportStatus: 'Available' | 'Applied' | 'Not Available';
  stage: string;
  statusText: string;
  leadSource: string;
  lastActivity: string;
  nextFollowUpDate: string;
  nextFollowUpTime: string;
  nextFollowUpNote: string;
  countryInterest: string;
  courseInterest: string;
  courseLevel?: string;
  preferredCourse?: string;
  alternativeCourses?: string[];
  targetUniversity?: string;
  intake: string;
  intakeDeadline?: string;
  budget: string;
  universityType: 'Public' | 'Private' | 'Blended Pathway';
  preferredCity: string;
  scholarshipInterest: boolean;
  highestQualification?: string;
  tenthPercentage: string;
  tenthBoard: string;
  twelfthPercentage: string;
  twelfthStream: string;
  graduationDegree: string;
  graduationUniversity: string;
  graduationScore: string;
  graduationYear: string;
  backlogs: string;
  educationGap: string;
  workExperience?: string;
  testType: 'IELTS' | 'PTE' | 'TOEFL' | 'Duolingo' | 'Pending';
  overallBand: string;
  listening: string;
  reading: string;
  writing: string;
  speaking: string;
  trfNumber: string;
  testDate: string;
  testStatus: 'Valid' | 'Accepted' | 'Under Review' | 'Pending';
  enrollmentDate?: string;
  servicePackage?: string;
  agreementStatus?: 'Signed' | 'Pending' | 'Draft';
  totalFee?: string;
  amountPaid?: string;
  balance?: string;
  paymentSchedule?: { id: string; milestone: string; amount: string; status?: string }[];
  counsellingNotes: string;
  assignedCounsellor: string;
  assignedDocExecutive: string;
  documents: any[];
  shortlistedUniversities: any[];
  approvedUniversities: string[];
  studentApprovalStatus: 'Pending Review' | 'Approved' | 'Revision Requested';
  studentApprovalDate?: string;
  applications: any[];
  offerLetters?: any[];
  finalUniversityChoice?: any;
  scholarshipDossier?: any;
  preEnrolmentDossier?: any;
  dovCimeaDossier?: any;
  visaProcessDossier?: any;
  preDepartureDossier?: any;
  internalNotes: string;
  timeline: any[];
  folderName?: string;
  dbPath?: string;
}

function logHistoryEvent(entry: {
  entityId: string;
  entityCode?: string;
  studentName: string;
  action: string;
  details?: string;
  actorName?: string;
  actorRole?: string;
}) {
  try {
    fs.mkdirSync(SYSTEM_DB_DIR, { recursive: true });
    const historyDb = new DatabaseSync(HISTORY_DB_PATH);
    historyDb.exec('PRAGMA journal_mode = DELETE;');
    historyDb.exec(`
      CREATE TABLE IF NOT EXISTS profile_audit (
        id TEXT PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        entity_code TEXT,
        student_name TEXT,
        action TEXT NOT NULL,
        details TEXT,
        actor_name TEXT,
        actor_role TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    historyDb
      .prepare(
        `INSERT INTO profile_audit (id, entity_type, entity_id, entity_code, student_name, action, details, actor_name, actor_role)
         VALUES (?, 'student-profile', ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        entry.entityId,
        entry.entityCode || null,
        entry.studentName,
        entry.action,
        entry.details || null,
        entry.actorName || 'CRM Operator',
        entry.actorRole || 'operations'
      );
    historyDb.close();
  } catch (err) {
    console.warn('Could not write history audit log:', err);
  }
}

/**
 * Line 657 equivalent: Initializes <Name>_<Phone>/details/<Name>_<Phone>.db,
 * documents/, officialDocuments/, runs schema.sql, and inserts into student_profiles + child tables.
 */
export function createStudentFolderAndDb(
  profileData: Partial<StudentFrontendShape> & {
    phone?: string;
    country?: string;
    preferred_course?: string;
    lead_id?: string;
    student_id?: string;
    counsellor_name?: string;
    overall_status?: string;
    current_stage?: string;
    folder_name?: string;
  },
  operatorName = 'Staff Operator',
  portalRole = 'counsellor'
): StudentFrontendShape {
  ensureProfileDirectory();

  const name = (profileData.name || 'Student').trim();
  const phone = (profileData.mobile || profileData.phone || '0000000000').trim();
  const folderName = profileData.folder_name || getStudentFolderName(name, phone);
  const detailsDirPath = getStudentDetailsDir(folderName);
  const docsDirPath = getStudentDocumentsDir(folderName);
  const officialDocsDirPath = getStudentOfficialDocumentsDir(folderName);
  const dbPath = getStudentDbPath(folderName);

  // 1. Create <student>/details/, <student>/documents/, and <student>/officialDocuments/
  fs.mkdirSync(detailsDirPath, { recursive: true });
  fs.mkdirSync(docsDirPath, { recursive: true });
  fs.mkdirSync(officialDocsDirPath, { recursive: true });

  // 2. Open / create individual SQLite database & apply schema.sql
  const db = getStudentDb(dbPath);

  const pid = profileData.id || `stu-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const leadId =
    profileData.leadId ||
    profileData.lead_id ||
    `L${new Date().getFullYear()}${Math.floor(100000 + Math.random() * 900000)}`;
  const studentId =
    profileData.student_id ||
    `${getCountryCode(profileData.countryInterest || profileData.country)}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

  const existing = db
    .prepare(`SELECT id FROM student_profiles WHERE id = ? OR student_id = ? OR lead_id = ? LIMIT 1`)
    .get(pid, studentId, leadId) as { id: string } | undefined;

  if (!existing) {
    const country = profileData.countryInterest || profileData.country || '';
    const course = profileData.courseInterest || profileData.preferred_course || '';
    const stage = profileData.stage || 'registered';
    const statusText = profileData.statusText || profileData.overall_status || 'New Lead Registered';

    db.prepare(`
      INSERT INTO student_profiles (
        id, student_id, lead_id, name, avatar, phone, email, dob, gender, address,
        nationality, passport_status, country, country_code, target_university,
        preferred_course, alternative_courses, course_level, intake, intake_deadline,
        budget, university_type, preferred_city, scholarship_interest, lead_source,
        consultancy, counsellor_name, assigned_doc_executive, enrollment_date,
        next_follow_up, next_follow_up_time, next_follow_up_note, last_activity,
        overall_status, current_stage, workflow_stage, status_text, stage_number,
        priority, internal_notes, documentation_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      pid,
      studentId,
      leadId,
      name,
      profileData.avatar || '/avatars/rahul.png',
      phone,
      (profileData.email || '').trim().toLowerCase(),
      profileData.dob || null,
      profileData.gender || null,
      profileData.address || null,
      profileData.nationality || 'Indian',
      profileData.passportStatus || 'Available',
      country,
      getCountryCode(country),
      profileData.targetUniversity || null,
      course,
      profileData.alternativeCourses ? JSON.stringify(profileData.alternativeCourses) : null,
      profileData.courseLevel || (course.toLowerCase().includes('bachelor') ? 'Bachelor' : 'Master'),
      profileData.intake || '',
      profileData.intakeDeadline || null,
      profileData.budget || '',
      profileData.universityType || 'Blended Pathway',
      profileData.preferredCity || '',
      profileData.scholarshipInterest === false ? 0 : 1,
      profileData.leadSource || 'upGrad Channel',
      'Presume',
      profileData.assignedCounsellor || profileData.counsellor_name || operatorName,
      profileData.assignedDocExecutive || null,
      profileData.enrollmentDate || null,
      profileData.nextFollowUpDate || new Date(Date.now() + 86400000).toISOString().split('T')[0],
      profileData.nextFollowUpTime || '11:00 AM',
      profileData.nextFollowUpNote || 'Initial counselling and profile review',
      profileData.lastActivity || 'Just Now',
      profileData.overall_status || 'New Lead',
      profileData.current_stage || statusText,
      stage,
      statusText,
      getStageNumber(stage),
      'Medium',
      profileData.internalNotes || '',
      profileData.counsellingNotes || ''
    );

    db.prepare(`
      INSERT INTO academic_records (
        id, student_id, highest_qualification, tenth_board, tenth_percentage,
        twelfth_board, twelfth_stream, twelfth_percentage, bachelor_degree,
        bachelor_university, bachelor_cgpa, bachelor_passing_year, backlogs,
        education_gaps, work_experience
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      pid,
      profileData.highestQualification || profileData.graduationDegree || null,
      profileData.tenthBoard || null,
      profileData.tenthPercentage || null,
      null,
      profileData.twelfthStream || null,
      profileData.twelfthPercentage || null,
      profileData.graduationDegree || null,
      profileData.graduationUniversity || null,
      profileData.graduationScore || null,
      profileData.graduationYear || null,
      profileData.backlogs || 'No',
      profileData.educationGap || 'No',
      profileData.workExperience || null
    );

    if (profileData.overallBand || profileData.testType) {
      db.prepare(`
        INSERT INTO test_scores (
          id, student_id, test_type, overall_score, reading, writing, listening, speaking, trf_number, test_date, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        profileData.testType || 'IELTS',
        profileData.overallBand || '',
        profileData.reading || null,
        profileData.writing || null,
        profileData.listening || null,
        profileData.speaking || null,
        profileData.trfNumber || null,
        profileData.testDate || null,
        profileData.testStatus || 'Pending'
      );
    }

    db.prepare(`
      INSERT INTO counselling_records (
        id, student_id, counsellor_name, session_date, preferred_countries, budget_bracket, notes, outcome
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      pid,
      profileData.assignedCounsellor || operatorName,
      new Date().toISOString().slice(0, 10),
      country,
      profileData.budget || '',
      profileData.counsellingNotes || '',
      statusText
    );

    const initialDocs =
      profileData.documents && profileData.documents.length > 0
        ? profileData.documents
        : [
            { id: `doc-1-${pid}`, name: 'Passport (All Pages)', category: 'Mandatory', status: 'Pending' },
            { id: `doc-2-${pid}`, name: '10th Marksheet & Certificate', category: 'Academic', status: 'Pending' },
            { id: `doc-3-${pid}`, name: '12th Marksheet & Certificate', category: 'Academic', status: 'Pending' },
            { id: `doc-4-${pid}`, name: 'Graduation Degree & Transcripts', category: 'Academic', status: 'Pending' },
            { id: `doc-5-${pid}`, name: 'IELTS / PTE Official Score Card', category: 'Academic', status: 'Pending' },
            { id: `doc-6-${pid}`, name: 'Statement of Purpose (SOP)', category: 'Application', status: 'Pending' },
            { id: `doc-7-${pid}`, name: 'Curriculum Vitae (CV)', category: 'Application', status: 'Pending' },
          ];

    for (const doc of initialDocs) {
      db.prepare(`
        INSERT INTO documents_checklist (
          id, student_id, document_name, category, status, submitted_on, verified_by, remarks, file_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        doc.id || `doc-${crypto.randomUUID()}`,
        pid,
        doc.name,
        doc.category || 'Academic',
        doc.status || 'Pending',
        doc.submittedOn || null,
        doc.verifiedBy || null,
        doc.rejectionReason || null,
        doc.fileUrl || null
      );
    }

    db.prepare(`
      INSERT INTO timeline_activities (
        id, student_id, action, activity_date, activity_time, portal_role, operator_name, details, dot_color
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `tl-${Date.now()}`,
      pid,
      'Student registered and profile SQLite database created on disk',
      new Date().toISOString().slice(0, 10),
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      portalRole,
      operatorName,
      `Saved to student_profile/${folderName}/details/${folderName}.db`,
      'bg-emerald-500'
    );

    logHistoryEvent({
      entityId: pid,
      entityCode: leadId,
      studentName: name,
      action: 'created',
      details: `Created student_profile/${folderName}/details/${folderName}.db`,
      actorName: operatorName,
      actorRole: portalRole,
    });
  }

  return getStudentFromDb(db, existing?.id || pid, folderName, dbPath);
}

function getStudentFromDb(
  db: DatabaseSync,
  pid: string,
  folderName: string,
  dbPath: string
): StudentFrontendShape {
  const profile = db.prepare(`SELECT * FROM student_profiles WHERE id = ? LIMIT 1`).get(pid) as any;
  if (!profile) throw new Error(`Profile not found for ${pid}`);

  const academic = (db.prepare(`SELECT * FROM academic_records WHERE student_id = ? LIMIT 1`).get(pid) as any) || {};
  const testScore = (db.prepare(`SELECT * FROM test_scores WHERE student_id = ? LIMIT 1`).get(pid) as any) || {};
  const shortlists = db.prepare(`SELECT * FROM university_shortlists WHERE student_id = ?`).all(pid) as any[];
  const approval = db.prepare(`SELECT * FROM student_approvals WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const docs = db.prepare(`SELECT * FROM documents_checklist WHERE student_id = ? ORDER BY created_at ASC, id ASC`).all(pid) as any[];
  const apps = db.prepare(`SELECT * FROM university_applications WHERE student_id = ? ORDER BY created_at DESC`).all(pid) as any[];
  const offers = db.prepare(`SELECT * FROM offer_letters WHERE student_id = ? ORDER BY created_at DESC`).all(pid) as any[];
  const finalUni = db.prepare(`SELECT * FROM final_university_choices WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const scholarship = db.prepare(`SELECT * FROM scholarships WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const preEnrolment = db.prepare(`SELECT * FROM pre_enrolments WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const legalization = db.prepare(`SELECT * FROM legalizations WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const visa = db.prepare(`SELECT * FROM visa_processes WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const preDeparture = db.prepare(`SELECT * FROM pre_departures WHERE student_id = ? LIMIT 1`).get(pid) as any;
  const timeline = db.prepare(`SELECT * FROM timeline_activities WHERE student_id = ? ORDER BY created_at DESC`).all(pid) as any[];

  let alternativeCourses: string[] | undefined;
  if (profile.alternative_courses) {
    try {
      alternativeCourses = JSON.parse(profile.alternative_courses);
    } catch {
      alternativeCourses = undefined;
    }
  }

  let approvedUniversities: string[] = [];
  if (approval?.approved_university_ids) {
    try {
      approvedUniversities = JSON.parse(approval.approved_university_ids);
    } catch {
      approvedUniversities = [];
    }
  }

  let paymentSchedule: any[] | undefined;
  if (approval?.payment_schedule) {
    try {
      paymentSchedule = JSON.parse(approval.payment_schedule);
    } catch {
      paymentSchedule = undefined;
    }
  }

  let visaChecklist: any[] = [];
  if (visa?.checklist_json) {
    try {
      visaChecklist = JSON.parse(visa.checklist_json);
    } catch {
      visaChecklist = [];
    }
  }

  return {
    id: profile.id,
    leadId: profile.lead_id || profile.student_id,
    name: profile.name,
    avatar: profile.avatar || '/avatars/rahul.png',
    email: profile.email || '',
    mobile: profile.phone,
    dob: profile.dob || '',
    gender: profile.gender || '',
    address: profile.address || '',
    nationality: profile.nationality || 'Indian',
    passportStatus: (profile.passport_status as any) || 'Available',
    stage: profile.workflow_stage || 'registered',
    statusText: profile.status_text || profile.overall_status || 'New Lead Registered',
    leadSource: profile.lead_source || 'upGrad Channel',
    lastActivity: profile.last_activity || 'Just Now',
    nextFollowUpDate: profile.next_follow_up || '',
    nextFollowUpTime: profile.next_follow_up_time || '',
    nextFollowUpNote: profile.next_follow_up_note || '',
    countryInterest: profile.country || '',
    courseInterest: profile.preferred_course || '',
    courseLevel: profile.course_level || undefined,
    preferredCourse: profile.preferred_course || undefined,
    alternativeCourses,
    targetUniversity: profile.target_university || undefined,
    intake: profile.intake || '',
    intakeDeadline: profile.intake_deadline || undefined,
    budget: profile.budget || '',
    universityType: (profile.university_type as any) || 'Blended Pathway',
    preferredCity: profile.preferred_city || '',
    scholarshipInterest: Boolean(profile.scholarship_interest),
    highestQualification: academic.highest_qualification || undefined,
    tenthPercentage: academic.tenth_percentage || '',
    tenthBoard: academic.tenth_board || '',
    twelfthPercentage: academic.twelfth_percentage || '',
    twelfthStream: academic.twelfth_stream || '',
    graduationDegree: academic.bachelor_degree || '',
    graduationUniversity: academic.bachelor_university || '',
    graduationScore: academic.bachelor_cgpa || '',
    graduationYear: academic.bachelor_passing_year || '',
    backlogs: academic.backlogs || 'No',
    educationGap: academic.education_gaps || 'No',
    workExperience: academic.work_experience || undefined,
    testType: (testScore.test_type as any) || 'Pending',
    overallBand: testScore.overall_score || '',
    listening: testScore.listening || '',
    reading: testScore.reading || '',
    writing: testScore.writing || '',
    speaking: testScore.speaking || '',
    trfNumber: testScore.trf_number || '',
    testDate: testScore.test_date || '',
    testStatus: (testScore.status as any) || 'Pending',
    enrollmentDate: profile.enrollment_date || undefined,
    servicePackage: approval?.service_package || undefined,
    agreementStatus: (approval?.agreement_status as any) || undefined,
    totalFee: approval?.total_fee || undefined,
    amountPaid: approval?.amount_paid || undefined,
    balance: approval?.balance || undefined,
    paymentSchedule,
    counsellingNotes: profile.documentation_notes || '',
    assignedCounsellor: profile.counsellor_name || '',
    assignedDocExecutive: profile.assigned_doc_executive || '',
    documents: docs.map((d) => ({
      id: d.id,
      name: d.document_name,
      category: d.category,
      status: d.status,
      submittedOn: d.submitted_on || undefined,
      verifiedBy: d.verified_by || undefined,
      rejectionReason: d.remarks || undefined,
      fileUrl: d.file_url || undefined,
    })),
    shortlistedUniversities: shortlists.map((u) => ({
      id: u.university_id || u.id,
      name: u.university_name,
      course: u.program_name,
      country: u.country,
      city: u.city || '',
      degreeType: u.degree_type || '',
      model: u.model || '',
      tuitionFee: u.tuition_fee || '',
      applicationFee: u.application_fee || '',
      deadline: u.deadline || '',
      eligibility: u.eligibility || '',
      credits: u.cfu_credits || '120 ECTS',
      status: u.status || 'Shortlisted',
      ranking: u.ranking || undefined,
      language: u.language || undefined,
      duration: u.duration || undefined,
      intake: u.intake || undefined,
      campusImage: u.campus_image || undefined,
      logo: u.logo || undefined,
      description: u.description || undefined,
      isUpGradPartner: Boolean(u.is_upgrad_partner),
    })),
    approvedUniversities,
    studentApprovalStatus: (approval?.agreement_status as any) || 'Pending Review',
    studentApprovalDate: approval?.approved_at || undefined,
    applications: apps.map((a) => ({
      id: a.id,
      universityId: a.university_id || a.id,
      universityName: a.university_name,
      course: a.program_name,
      country: a.country || '',
      deadline: a.deadline || '',
      applicationFee: a.application_fee || '',
      assignedExecutive: a.assigned_executive || '',
      lastUpdated: a.updated_at || '',
      currentStep: (a.current_step || 1) as 1 | 2 | 3 | 4 | 5 | 6,
      status: a.status,
      portalUrl: a.portal_url || undefined,
      applicationNumber: a.portal_application_id || undefined,
      notes: a.notes || undefined,
      offerLetterUrl: a.offer_letter_url || undefined,
    })),
    offerLetters:
      offers.length > 0
        ? offers.map((o) => ({
            id: o.id,
            universityId: o.university_id || undefined,
            universityName: o.university_name,
            course: o.course || '',
            country: o.country || '',
            intake: o.intake || '',
            type: o.offer_type || 'Unconditional',
            status: o.status || 'Received',
            conditions: o.conditions || undefined,
            issuedDate: o.received_date || '',
            deadline: o.deposit_deadline || '',
            depositAmount: o.deposit_amount || '',
            depositPaid: Boolean(o.deposit_paid),
            scholarshipAwarded: o.scholarship_awarded || undefined,
            portalLink: o.portal_link || undefined,
            fileUrl: o.file_url || undefined,
          }))
        : undefined,
    finalUniversityChoice: finalUni
      ? {
          universityId: finalUni.university_id || finalUni.id,
          universityName: finalUni.university_name,
          course: finalUni.course || '',
          country: finalUni.country || '',
          city: finalUni.city || '',
          intake: finalUni.intake || '',
          tuitionFee: finalUni.tuition_fee || '',
          depositAmount: finalUni.deposit_amount || '',
          depositStatus: finalUni.deposit_status || 'Pending',
          depositReceiptRef: finalUni.deposit_receipt_ref || undefined,
          depositDate: finalUni.deposit_date || undefined,
          studentAgreementSigned: Boolean(finalUni.student_agreement_signed),
          signedDate: finalUni.signed_date || undefined,
          acceptanceLetterReceived: Boolean(finalUni.acceptance_letter_received),
          portalCredentialsCreated: Boolean(finalUni.portal_credentials_created),
          notes: finalUni.notes || undefined,
        }
      : undefined,
    scholarshipDossier: scholarship
      ? {
          schemeName: scholarship.scholarship_name || '',
          country: scholarship.country || '',
          status: scholarship.status || 'Eligible',
          grantAmount: scholarship.stipend_amount || '',
          iseeParificatoScore: scholarship.isee_parificato_amount || undefined,
          cafSubmissionDate: scholarship.caf_submission_date || undefined,
          apostilledIncomeDoc: Boolean(scholarship.apostilled_income_doc),
          familyPropertyCertificate: Boolean(scholarship.family_property_certificate),
          bankSolvencySubmitted: Boolean(scholarship.bank_solvency_submitted),
          deadline: scholarship.application_deadline || '',
          dossierNotes: scholarship.dossier_notes || undefined,
        }
      : undefined,
    preEnrolmentDossier: preEnrolment
      ? {
          portal: preEnrolment.portal || 'Universitaly',
          applicationRef: preEnrolment.universitaly_summary_code || '',
          targetEmbassy: preEnrolment.target_embassy || '',
          submissionDate: preEnrolment.submission_date || undefined,
          status: preEnrolment.status || 'Draft',
          riepilogoSummaryIssued: Boolean(preEnrolment.riepilogo_summary_issued),
          riepilogoDate: preEnrolment.riepilogo_date || undefined,
          riepilogoDocUrl: preEnrolment.riepilogo_doc_url || undefined,
          facultyValidatorName: preEnrolment.faculty_validator_name || undefined,
          notes: preEnrolment.notes || undefined,
        }
      : undefined,
    dovCimeaDossier: legalization
      ? {
          preferredRoute: legalization.process_type || 'CIMEA DiploMe',
          diploMeRef: legalization.cimea_diploma_ref || undefined,
          comparabilityStatus: legalization.comparability_status || 'Not Started',
          verificationStatus: legalization.verification_status || 'Pending',
          apostilledDegree: Boolean(legalization.apostilled_degree),
          apostilledTranscripts: Boolean(legalization.apostilled_transcripts),
          certifiedItalianTranslation: Boolean(legalization.certified_italian_translation),
          certificateIssueDate: legalization.certificate_issue_date || undefined,
          notes: legalization.notes || undefined,
        }
      : undefined,
    visaProcessDossier: visa
      ? {
          visaType: visa.visa_type || '',
          vfsCenter: visa.vfs_center || '',
          appointmentDate: visa.appointment_date || undefined,
          appointmentTime: visa.appointment_time || undefined,
          appointmentStatus: visa.appointment_status || 'Pending Booking',
          status: visa.decision || 'File Preparation',
          trackingNumber: visa.vfs_reference_no || undefined,
          solvencyAmountDemonstrated: visa.financial_proof_amount || '',
          accommodationProofType: visa.accommodation_proof_type || '',
          insurancePolicyNumber: visa.insurance_policy_number || '',
          checklist: visaChecklist,
          stampedDate: visa.stamped_date || undefined,
          visaValidUntil: visa.visa_valid_until || undefined,
          embassyInterviewNotes: visa.embassy_interview_notes || undefined,
        }
      : undefined,
    preDepartureDossier: preDeparture
      ? {
          flightBooked: Boolean(preDeparture.flight_booked),
          airline: preDeparture.airline || undefined,
          flightNo: preDeparture.flight_no || undefined,
          departureDate: preDeparture.departure_date || undefined,
          departureCity: preDeparture.departure_city || undefined,
          arrivalAirport: preDeparture.arrival_airport || undefined,
          arrivalDate: preDeparture.arrival_date || undefined,
          airportPickupScheduled: Boolean(preDeparture.airport_pickup_scheduled),
          pickupDriverContact: preDeparture.pickup_driver_contact || undefined,
          codiceFiscaleStatus: preDeparture.codice_fiscale_status || 'Pending',
          codiceFiscaleNumber: preDeparture.codice_fiscale_number || undefined,
          forexCardIssued: Boolean(preDeparture.forex_card_issued),
          forexCardNumber: preDeparture.forex_card_number || undefined,
          eSimActivated: Boolean(preDeparture.esim_activated),
          italianSimNumber: preDeparture.italian_sim_number || undefined,
          permessoKitReady: Boolean(preDeparture.permesso_kit_ready),
          accommodationAddress: preDeparture.accommodation_address || undefined,
          orientationAttended: Boolean(preDeparture.orientation_attended),
          orientationDate: preDeparture.orientation_date || undefined,
          lifecycleStatus: preDeparture.status || 'Pre-Departure Briefing',
          notes: preDeparture.notes || undefined,
        }
      : undefined,
    internalNotes: profile.internal_notes || '',
    timeline: timeline.map((t) => ({
      id: t.id,
      date: t.activity_date || String(t.created_at || '').slice(0, 10) || 'Today',
      time: t.activity_time || '',
      action: t.action,
      user: t.operator_name || 'Staff',
      type: (t.portal_role as any) || 'system',
    })),
    folderName,
    dbPath,
  };
}

export function getAllStudentsFromDisk(): StudentFrontendShape[] {
  ensureProfileDirectory();
  const entries = fs.readdirSync(DB_DIR, { withFileTypes: true });
  const students: StudentFrontendShape[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folderName = entry.name;
    if (SYSTEM_FOLDER_NAMES.has(folderName)) continue;

    const dbPath = resolveStudentDbPath(folderName);
    if (!dbPath) continue;

    try {
      const db = getStudentDb(dbPath);
      const row = db.prepare(`SELECT id FROM student_profiles LIMIT 1`).get() as { id: string } | undefined;
      if (row?.id) {
        students.push(getStudentFromDb(db, row.id, folderName, dbPath));
      }
    } catch (err) {
      console.error(`Error reading student db at ${dbPath}:`, err);
    }
  }

  return students.sort((a, b) => {
    const tA = a.id || '';
    const tB = b.id || '';
    return tB.localeCompare(tA);
  });
}

export function findStudentFolderByIdOrIdentity(
  idOrCode: string,
  email?: string,
  phone?: string
): { folderName: string; dbPath: string; pid: string } | null {
  ensureProfileDirectory();
  const target = (idOrCode || '').trim().toLowerCase();
  const cleanEmail = (email || '').trim().toLowerCase();
  const digits = (phone || '').replace(/\D/g, '');
  const last10 = digits.length >= 10 ? digits.slice(-10) : digits;

  const entries = fs.readdirSync(DB_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || SYSTEM_FOLDER_NAMES.has(entry.name)) continue;
    const folderName = entry.name;
    const dbPath = resolveStudentDbPath(folderName);
    if (!dbPath) continue;
    try {
      const db = getStudentDb(dbPath);
      const row = db
        .prepare(`SELECT id, student_id, lead_id, email, phone FROM student_profiles LIMIT 1`)
        .get() as any;
      if (!row) continue;

      const rowDigits = String(row.phone || '').replace(/\D/g, '');
      const rowLast10 = rowDigits.length >= 10 ? rowDigits.slice(-10) : rowDigits;
      const matchesTarget =
        target &&
        (String(row.id || '').toLowerCase() === target ||
          String(row.student_id || '').toLowerCase() === target ||
          String(row.lead_id || '').toLowerCase() === target ||
          folderName.toLowerCase() === target);
      const matchesEmail = cleanEmail && String(row.email || '').trim().toLowerCase() === cleanEmail;
      const matchesPhone = last10 && rowLast10 && rowLast10 === last10;

      if (matchesTarget || matchesEmail || (matchesPhone && (!cleanEmail || !row.email))) {
        return { folderName, dbPath, pid: row.id };
      }
    } catch {}
  }
  return null;
}

export function getStudentByIdFromDisk(idOrCode: string): StudentFrontendShape | null {
  const found = findStudentFolderByIdOrIdentity(idOrCode);
  if (!found) return null;
  const db = getStudentDb(found.dbPath);
  return getStudentFromDb(db, found.pid, found.folderName, found.dbPath);
}

/**
 * Persists a full Student state update back to the student's <Name>_<Phone>.db on disk.
 */
export function saveStudentToDisk(
  studentId: string,
  student: Partial<StudentFrontendShape>
): StudentFrontendShape | null {
  const found = findStudentFolderByIdOrIdentity(studentId, student.email, student.mobile);
  if (!found) return null;

  const db = getStudentDb(found.dbPath);
  const pid = found.pid;

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      UPDATE student_profiles SET
        name = COALESCE(?, name),
        avatar = COALESCE(?, avatar),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        dob = COALESCE(?, dob),
        gender = COALESCE(?, gender),
        address = COALESCE(?, address),
        nationality = COALESCE(?, nationality),
        passport_status = COALESCE(?, passport_status),
        country = COALESCE(?, country),
        country_code = COALESCE(?, country_code),
        target_university = COALESCE(?, target_university),
        preferred_course = COALESCE(?, preferred_course),
        alternative_courses = COALESCE(?, alternative_courses),
        course_level = COALESCE(?, course_level),
        intake = COALESCE(?, intake),
        intake_deadline = COALESCE(?, intake_deadline),
        budget = COALESCE(?, budget),
        university_type = COALESCE(?, university_type),
        preferred_city = COALESCE(?, preferred_city),
        scholarship_interest = COALESCE(?, scholarship_interest),
        lead_source = COALESCE(?, lead_source),
        counsellor_name = COALESCE(?, counsellor_name),
        assigned_doc_executive = COALESCE(?, assigned_doc_executive),
        enrollment_date = COALESCE(?, enrollment_date),
        next_follow_up = COALESCE(?, next_follow_up),
        next_follow_up_time = COALESCE(?, next_follow_up_time),
        next_follow_up_note = COALESCE(?, next_follow_up_note),
        last_activity = COALESCE(?, last_activity),
        workflow_stage = COALESCE(?, workflow_stage),
        status_text = COALESCE(?, status_text),
        current_stage = COALESCE(?, current_stage),
        overall_status = COALESCE(?, overall_status),
        stage_number = COALESCE(?, stage_number),
        internal_notes = COALESCE(?, internal_notes),
        documentation_notes = COALESCE(?, documentation_notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      student.name ?? null,
      student.avatar ?? null,
      student.mobile ?? null,
      student.email !== undefined ? student.email.trim().toLowerCase() : null,
      student.dob ?? null,
      student.gender ?? null,
      student.address ?? null,
      student.nationality ?? null,
      student.passportStatus ?? null,
      student.countryInterest ?? null,
      student.countryInterest ? getCountryCode(student.countryInterest) : null,
      student.targetUniversity ?? null,
      student.courseInterest ?? student.preferredCourse ?? null,
      student.alternativeCourses ? JSON.stringify(student.alternativeCourses) : null,
      student.courseLevel ?? null,
      student.intake ?? null,
      student.intakeDeadline ?? null,
      student.budget ?? null,
      student.universityType ?? null,
      student.preferredCity ?? null,
      student.scholarshipInterest !== undefined ? (student.scholarshipInterest ? 1 : 0) : null,
      student.leadSource ?? null,
      student.assignedCounsellor ?? null,
      student.assignedDocExecutive ?? null,
      student.enrollmentDate ?? null,
      student.nextFollowUpDate ?? null,
      student.nextFollowUpTime ?? null,
      student.nextFollowUpNote ?? null,
      student.lastActivity ?? null,
      student.stage ?? null,
      student.statusText ?? null,
      student.statusText ?? null,
      student.statusText ?? null,
      student.stage ? getStageNumber(student.stage) : null,
      student.internalNotes ?? null,
      student.counsellingNotes ?? null,
      pid
    );

    // Academic record
    const existingAcad = db.prepare(`SELECT id FROM academic_records WHERE student_id = ? LIMIT 1`).get(pid);
    if (!existingAcad) {
      db.prepare(`INSERT INTO academic_records (id, student_id) VALUES (?, ?)`).run(crypto.randomUUID(), pid);
    }
    db.prepare(`
      UPDATE academic_records SET
        highest_qualification = COALESCE(?, highest_qualification),
        tenth_board = COALESCE(?, tenth_board),
        tenth_percentage = COALESCE(?, tenth_percentage),
        twelfth_stream = COALESCE(?, twelfth_stream),
        twelfth_percentage = COALESCE(?, twelfth_percentage),
        bachelor_degree = COALESCE(?, bachelor_degree),
        bachelor_university = COALESCE(?, bachelor_university),
        bachelor_cgpa = COALESCE(?, bachelor_cgpa),
        bachelor_passing_year = COALESCE(?, bachelor_passing_year),
        backlogs = COALESCE(?, backlogs),
        education_gaps = COALESCE(?, education_gaps),
        work_experience = COALESCE(?, work_experience),
        updated_at = CURRENT_TIMESTAMP
      WHERE student_id = ?
    `).run(
      student.highestQualification ?? null,
      student.tenthBoard ?? null,
      student.tenthPercentage ?? null,
      student.twelfthStream ?? null,
      student.twelfthPercentage ?? null,
      student.graduationDegree ?? null,
      student.graduationUniversity ?? null,
      student.graduationScore ?? null,
      student.graduationYear ?? null,
      student.backlogs ?? null,
      student.educationGap ?? null,
      student.workExperience ?? null,
      pid
    );

    // Test scores
    if (student.testType !== undefined || student.overallBand !== undefined) {
      const existingTest = db.prepare(`SELECT id FROM test_scores WHERE student_id = ? LIMIT 1`).get(pid) as any;
      if (existingTest) {
        db.prepare(`
          UPDATE test_scores SET
            test_type = COALESCE(?, test_type),
            overall_score = COALESCE(?, overall_score),
            listening = COALESCE(?, listening),
            reading = COALESCE(?, reading),
            writing = COALESCE(?, writing),
            speaking = COALESCE(?, speaking),
            trf_number = COALESCE(?, trf_number),
            test_date = COALESCE(?, test_date),
            status = COALESCE(?, status)
          WHERE id = ?
        `).run(
          student.testType ?? null,
          student.overallBand ?? null,
          student.listening ?? null,
          student.reading ?? null,
          student.writing ?? null,
          student.speaking ?? null,
          student.trfNumber ?? null,
          student.testDate ?? null,
          student.testStatus ?? null,
          existingTest.id
        );
      } else {
        db.prepare(`
          INSERT INTO test_scores (
            id, student_id, test_type, overall_score, listening, reading, writing, speaking, trf_number, test_date, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          crypto.randomUUID(),
          pid,
          student.testType || 'IELTS',
          student.overallBand || '',
          student.listening || null,
          student.reading || null,
          student.writing || null,
          student.speaking || null,
          student.trfNumber || null,
          student.testDate || null,
          student.testStatus || 'Pending'
        );
      }
    }

    // Documents checklist
    if (Array.isArray(student.documents)) {
      db.prepare(`DELETE FROM documents_checklist WHERE student_id = ?`).run(pid);
      const insertDoc = db.prepare(`
        INSERT INTO documents_checklist (
          id, student_id, document_name, category, status, submitted_on, verified_by, remarks, file_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const doc of student.documents) {
        insertDoc.run(
          doc.id || `doc-${crypto.randomUUID()}`,
          pid,
          doc.name,
          doc.category || 'Academic',
          doc.status || 'Pending',
          doc.submittedOn || null,
          doc.verifiedBy || null,
          doc.rejectionReason || null,
          doc.fileUrl || null
        );
      }
    }

    // University shortlists
    if (Array.isArray(student.shortlistedUniversities)) {
      db.prepare(`DELETE FROM university_shortlists WHERE student_id = ?`).run(pid);
      const insertUni = db.prepare(`
        INSERT INTO university_shortlists (
          id, student_id, university_id, university_name, program_name, country, city,
          degree_type, model, tuition_fee, application_fee, deadline, eligibility,
          cfu_credits, ranking, language, duration, intake, campus_image, logo,
          description, is_upgrad_partner, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const uni of student.shortlistedUniversities) {
        insertUni.run(
          `${pid}-${uni.id}`,
          pid,
          uni.id,
          uni.name,
          uni.course,
          uni.country,
          uni.city || null,
          uni.degreeType || null,
          uni.model || null,
          uni.tuitionFee || null,
          uni.applicationFee || null,
          uni.deadline || null,
          uni.eligibility || null,
          uni.credits || '120 ECTS',
          uni.ranking || null,
          uni.language || null,
          uni.duration || null,
          uni.intake || null,
          uni.campusImage || null,
          uni.logo || null,
          uni.description || null,
          uni.isUpGradPartner ? 1 : 0,
          uni.status || 'Shortlisted'
        );
      }
    }

    // Approval & Payment terms
    if (
      student.approvedUniversities !== undefined ||
      student.studentApprovalStatus !== undefined ||
      student.servicePackage !== undefined ||
      student.paymentSchedule !== undefined
    ) {
      db.prepare(`DELETE FROM student_approvals WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO student_approvals (
          id, student_id, approved_university_ids, agreement_signed, agreement_status,
          service_package, total_fee, amount_paid, balance, payment_schedule, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        JSON.stringify(student.approvedUniversities || []),
        student.agreementStatus === 'Signed' || student.studentApprovalStatus === 'Approved' ? 1 : 0,
        student.studentApprovalStatus || student.agreementStatus || 'Pending Review',
        student.servicePackage || null,
        student.totalFee || null,
        student.amountPaid || null,
        student.balance || null,
        student.paymentSchedule ? JSON.stringify(student.paymentSchedule) : null,
        student.studentApprovalDate || null
      );
    }

    // Applications
    if (Array.isArray(student.applications)) {
      db.prepare(`DELETE FROM university_applications WHERE student_id = ?`).run(pid);
      const insertApp = db.prepare(`
        INSERT INTO university_applications (
          id, student_id, university_id, university_name, program_name, country,
          portal_application_id, application_fee, deadline, assigned_executive,
          portal_url, notes, current_step, offer_letter_url, status, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const app of student.applications) {
        insertApp.run(
          app.id || `app-${crypto.randomUUID()}`,
          pid,
          app.universityId || null,
          app.universityName,
          app.course,
          app.country || '',
          app.applicationNumber || null,
          app.applicationFee || null,
          app.deadline || null,
          app.assignedExecutive || null,
          app.portalUrl || null,
          app.notes || null,
          app.currentStep || 1,
          app.offerLetterUrl || null,
          app.status || 'Draft',
          app.lastUpdated || 'Just now'
        );
      }
    }

    // Offer Letters
    if (Array.isArray(student.offerLetters)) {
      db.prepare(`DELETE FROM offer_letters WHERE student_id = ?`).run(pid);
      const insertOffer = db.prepare(`
        INSERT INTO offer_letters (
          id, student_id, university_id, university_name, course, country, intake,
          offer_type, received_date, conditions, deposit_amount, deposit_deadline,
          deposit_paid, seat_confirmed, scholarship_awarded, portal_link, file_url, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const o of student.offerLetters) {
        insertOffer.run(
          o.id || `off-${crypto.randomUUID()}`,
          pid,
          o.universityId || null,
          o.universityName,
          o.course || null,
          o.country || null,
          o.intake || null,
          o.type || 'Unconditional',
          o.issuedDate || null,
          o.conditions || null,
          o.depositAmount || null,
          o.deadline || null,
          o.depositPaid ? 1 : 0,
          o.status === 'Accepted' ? 1 : 0,
          o.scholarshipAwarded || null,
          o.portalLink || null,
          o.fileUrl || null,
          o.status || 'Received'
        );
      }
    }

    // Final University Choice
    if (student.finalUniversityChoice) {
      const f = student.finalUniversityChoice;
      db.prepare(`DELETE FROM final_university_choices WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO final_university_choices (
          id, student_id, university_id, university_name, course, country, city, intake,
          tuition_fee, deposit_amount, deposit_status, deposit_receipt_ref, deposit_date,
          student_agreement_signed, signed_date, acceptance_letter_received,
          portal_credentials_created, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        f.universityId || null,
        f.universityName,
        f.course || null,
        f.country || null,
        f.city || null,
        f.intake || null,
        f.tuitionFee || null,
        f.depositAmount || null,
        f.depositStatus || 'Pending',
        f.depositReceiptRef || null,
        f.depositDate || null,
        f.studentAgreementSigned ? 1 : 0,
        f.signedDate || null,
        f.acceptanceLetterReceived ? 1 : 0,
        f.portalCredentialsCreated ? 1 : 0,
        f.notes || null
      );
    }

    // Scholarship Dossier
    if (student.scholarshipDossier) {
      const s = student.scholarshipDossier;
      db.prepare(`DELETE FROM scholarships WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO scholarships (
          id, student_id, scholarship_name, country, isee_parificato_amount,
          caf_submission_date, apostilled_income_doc, family_property_certificate,
          bank_solvency_submitted, stipend_amount, application_deadline, dossier_notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        s.schemeName || null,
        s.country || null,
        s.iseeParificatoScore || null,
        s.cafSubmissionDate || null,
        s.apostilledIncomeDoc ? 1 : 0,
        s.familyPropertyCertificate ? 1 : 0,
        s.bankSolvencySubmitted ? 1 : 0,
        s.grantAmount || null,
        s.deadline || null,
        s.dossierNotes || null,
        s.status || 'Eligible'
      );
    }

    // Pre-Enrolment Dossier
    if (student.preEnrolmentDossier) {
      const p = student.preEnrolmentDossier;
      db.prepare(`DELETE FROM pre_enrolments WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO pre_enrolments (
          id, student_id, portal, universitaly_summary_code, target_embassy,
          submission_date, riepilogo_summary_issued, riepilogo_date, riepilogo_doc_url,
          faculty_validator_name, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        p.portal || 'Universitaly',
        p.applicationRef || null,
        p.targetEmbassy || null,
        p.submissionDate || null,
        p.riepilogoSummaryIssued ? 1 : 0,
        p.riepilogoDate || null,
        p.riepilogoDocUrl || null,
        p.facultyValidatorName || null,
        p.notes || null,
        p.status || 'Draft'
      );
    }

    // DoV & CIMEA Dossier
    if (student.dovCimeaDossier) {
      const d = student.dovCimeaDossier;
      db.prepare(`DELETE FROM legalizations WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO legalizations (
          id, student_id, process_type, cimea_diploma_ref, comparability_status,
          verification_status, apostilled_degree, apostilled_transcripts,
          certified_italian_translation, certificate_issue_date, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        d.preferredRoute || 'CIMEA DiploMe',
        d.diploMeRef || null,
        d.comparabilityStatus || 'Not Started',
        d.verificationStatus || 'Pending',
        d.apostilledDegree ? 1 : 0,
        d.apostilledTranscripts ? 1 : 0,
        d.certifiedItalianTranslation ? 1 : 0,
        d.certificateIssueDate || null,
        d.notes || null,
        d.comparabilityStatus || 'Not Started'
      );
    }

    // Visa Process Dossier
    if (student.visaProcessDossier) {
      const v = student.visaProcessDossier;
      db.prepare(`DELETE FROM visa_processes WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO visa_processes (
          id, student_id, vfs_center, appointment_date, appointment_time,
          appointment_status, visa_type, vfs_reference_no, checklist_json,
          financial_proof_amount, accommodation_proof_type, insurance_policy_number,
          stamped_date, visa_valid_until, embassy_interview_notes, decision
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        v.vfsCenter || null,
        v.appointmentDate || null,
        v.appointmentTime || null,
        v.appointmentStatus || 'Pending Booking',
        v.visaType || null,
        v.trackingNumber || null,
        JSON.stringify(v.checklist || []),
        v.solvencyAmountDemonstrated || null,
        v.accommodationProofType || null,
        v.insurancePolicyNumber || null,
        v.stampedDate || null,
        v.visaValidUntil || null,
        v.embassyInterviewNotes || null,
        v.status || 'File Preparation'
      );
    }

    // Pre-Departure Dossier
    if (student.preDepartureDossier) {
      const pd = student.preDepartureDossier;
      db.prepare(`DELETE FROM pre_departures WHERE student_id = ?`).run(pid);
      db.prepare(`
        INSERT INTO pre_departures (
          id, student_id, flight_booked, airline, flight_no, departure_date,
          departure_city, arrival_airport, arrival_date, airport_pickup_scheduled,
          pickup_driver_contact, codice_fiscale_status, codice_fiscale_number,
          forex_card_issued, forex_card_number, esim_activated, italian_sim_number,
          permesso_kit_ready, accommodation_address, orientation_attended,
          orientation_date, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        pid,
        pd.flightBooked ? 1 : 0,
        pd.airline || null,
        pd.flightNo || null,
        pd.departureDate || null,
        pd.departureCity || null,
        pd.arrivalAirport || null,
        pd.arrivalDate || null,
        pd.airportPickupScheduled ? 1 : 0,
        pd.pickupDriverContact || null,
        pd.codiceFiscaleStatus || 'Pending',
        pd.codiceFiscaleNumber || null,
        pd.forexCardIssued ? 1 : 0,
        pd.forexCardNumber || null,
        pd.eSimActivated ? 1 : 0,
        pd.italianSimNumber || null,
        pd.permessoKitReady ? 1 : 0,
        pd.accommodationAddress || null,
        pd.orientationAttended ? 1 : 0,
        pd.orientationDate || null,
        pd.notes || null,
        pd.lifecycleStatus || 'Pre-Departure Briefing'
      );
    }

    // Timeline activities
    if (Array.isArray(student.timeline)) {
      db.prepare(`DELETE FROM timeline_activities WHERE student_id = ?`).run(pid);
      const insertTl = db.prepare(`
        INSERT INTO timeline_activities (
          id, student_id, action, activity_date, activity_time, portal_role, operator_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const tl of student.timeline) {
        insertTl.run(
          tl.id || `tl-${crypto.randomUUID()}`,
          pid,
          tl.action,
          tl.date || 'Today',
          tl.time || '',
          tl.type || 'system',
          tl.user || 'Staff'
        );
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getStudentFromDb(db, pid, found.folderName, found.dbPath);
}
