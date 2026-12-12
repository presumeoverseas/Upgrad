import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  CRM_PRISMA_DB_PATH,
  CRM_STORAGE_DIR,
  CRM_STUDENT_PROFILE_DIRS,
  CRM_SYSTEM_DB_DIR,
  PRESUME_STUDENT_PROFILE_DIR,
  UPGRAD_STUDENT_PROFILE_DIR,
} from '../config/dataDir';
import {
  DOCUMENTATION_ACADEMIC_FIELDS,
  DOCUMENTATION_PROFILE_FIELDS,
} from './documentationFields';
import {
  getHistoryDb,
  logUpgradAudit,
  readUpgradSectionLocks,
  UpgradSectionLockState,
} from '../services/upgradLocks';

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

function phoneKey(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeConsultancy(name?: string | null): string {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'Presume';
  if (trimmed.toLowerCase() === 'upgrad') return 'upGrad';
  if (trimmed.toLowerCase() === 'presume') return 'Presume';
  return trimmed;
}

function openSqlite(dbPath: string, readonly = false): DatabaseSync {
  const db = readonly ? new DatabaseSync(dbPath, { readOnly: true }) : new DatabaseSync(dbPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  if (!readonly) {
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA journal_mode = DELETE;');
  }
  return db;
}

function ensureOptionalTables(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS official_documents (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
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
    CREATE TABLE IF NOT EXISTS upgrad_student_batch (
      student_id TEXT PRIMARY KEY,
      batch_number INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS student_login_details (
      student_id TEXT PRIMARY KEY,
      encrypted_details TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function resolveDbInFolder(rootDir: string, folderName: string): string | null {
  const detailsDir = path.join(rootDir, folderName, 'details');
  if (fs.existsSync(detailsDir)) {
    const dbFiles = fs
      .readdirSync(detailsDir)
      .filter((f) => f.endsWith('.db') && !f.includes('-journal') && !f.includes('-wal'));
    if (dbFiles.length > 0) {
      const preferred = dbFiles.find((f) => f === `${folderName}.db`);
      return path.join(detailsDir, preferred || dbFiles[0]);
    }
  }
  const legacyPath = path.join(rootDir, folderName, `${folderName}.db`);
  if (fs.existsSync(legacyPath)) return legacyPath;
  return null;
}

function listPhysicalFiles(dirPath: string): Array<{ fileName: string; filePath: string; size: number }> {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => {
      const filePath = path.join(dirPath, e.name);
      const stat = fs.statSync(filePath);
      return { fileName: e.name, filePath, size: stat.size };
    });
}

function readPrismaLeads(): Map<string, any> {
  const map = new Map<string, any>();
  if (!fs.existsSync(CRM_PRISMA_DB_PATH)) return map;
  let db: DatabaseSync | null = null;
  try {
    db = openSqlite(CRM_PRISMA_DB_PATH, true);
    const hasLead = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='Lead'")
      .get();
    if (!hasLead) return map;
    const rows = db.prepare('SELECT * FROM Lead').all() as any[];
    for (const row of rows) {
      if (row.id) map.set(`id:${String(row.id).toLowerCase()}`, row);
      if (row.leadId) map.set(`lid:${String(row.leadId).toLowerCase()}`, row);
      if (row.email) map.set(`email:${String(row.email).trim().toLowerCase()}`, row);
      const p = phoneKey(row.phone);
      if (p) map.set(`phone:${p}`, row);
    }
  } catch (err) {
    console.warn('Could not read Prisma Lead table:', err);
  } finally {
    db?.close();
  }
  return map;
}

function matchPrismaLead(leadsMap: Map<string, any>, profile: any): any | null {
  const keys = [
    profile.lead_id ? `lid:${String(profile.lead_id).toLowerCase()}` : '',
    profile.id ? `id:${String(profile.id).replace(/^prof-/i, '').toLowerCase()}` : '',
    profile.email ? `email:${String(profile.email).trim().toLowerCase()}` : '',
    phoneKey(profile.phone) ? `phone:${phoneKey(profile.phone)}` : '',
  ].filter(Boolean);
  for (const k of keys) {
    const found = leadsMap.get(k);
    if (found) return found;
  }
  return null;
}

function safeAll(db: DatabaseSync, sql: string, ...params: any[]): any[] {
  try {
    return db.prepare(sql).all(...params) as any[];
  } catch {
    return [];
  }
}

function safeGet(db: DatabaseSync, sql: string, ...params: any[]): any | null {
  try {
    return (db.prepare(sql).get(...params) as any) || null;
  } catch {
    return null;
  }
}

export interface CommonStudentProfile {
  id: string;
  student_id: string;
  lead_id?: string;
  name: string;
  avatar?: string;
  phone: string;
  email: string;
  dob?: string;
  gender?: string;
  address?: string;
  nationality?: string;
  country: string;
  country_code?: string;
  target_university?: string;
  preferred_course: string;
  alternative_courses?: string;
  course_level?: string;
  intake?: string;
  budget?: string;
  consultancy?: string;
  batch_number?: number | null;
  counsellor_name?: string;
  enrollment_date?: string;
  next_follow_up?: string;
  overall_status: string;
  current_stage: string;
  stage_number: number;
  priority: string;
  documentation_notes?: string;
  is_enrolled?: boolean;
  lead_status?: string;
  folder_name?: string;
  profile_root?: string;
  db_path?: string;
  upgrad_section_locks?: Record<string, UpgradSectionLockState>;
  academic?: any;
  test_scores?: any[];
  counselling?: any;
  counselling_sessions?: any[];
  shortlists?: any[];
  approval?: any;
  documents?: any[];
  applications?: any[];
  official_documents?: any[];
  offers?: any[];
  final_university?: any;
  scholarship?: any;
  pre_enrolment?: any;
  legalization?: any;
  visa?: any;
  pre_departure?: any;
  timeline?: any[];
  physical_documents?: any[];
  physical_official_documents?: any[];
  [key: string]: any;
}

function readFullProfileFromDb(
  dbPath: string,
  rootDir: string,
  folderName: string,
  leadsMap: Map<string, any>
): CommonStudentProfile | null {
  let db: DatabaseSync | null = null;
  try {
    db = openSqlite(dbPath, true);
    const hasTable = safeGet(
      db,
      "SELECT name FROM sqlite_master WHERE type='table' AND name='student_profiles'"
    );
    if (!hasTable) return null;
    const profile = safeGet(db, 'SELECT * FROM student_profiles LIMIT 1');
    if (!profile || !profile.id) return null;

    const pid = profile.id;
    const assignment = safeGet(db, 'SELECT batch_number FROM upgrad_student_batch WHERE student_id = ?', pid);
    const batch = assignment?.batch_number ?? profile.batch_number ?? null;

    const academic = safeGet(db, 'SELECT * FROM academic_records WHERE student_id = ? LIMIT 1', pid);
    const testScores = safeAll(db, 'SELECT * FROM test_scores WHERE student_id = ?', pid);
    const counselling = safeGet(db, 'SELECT * FROM counselling_records WHERE student_id = ? LIMIT 1', pid);
    const counsellingSessions = safeAll(
      db,
      'SELECT * FROM counselling_sessions WHERE student_id = ? ORDER BY created_at DESC',
      pid
    );
    const shortlists = safeAll(db, 'SELECT * FROM university_shortlists WHERE student_id = ?', pid);
    const approval = safeGet(db, 'SELECT * FROM student_approvals WHERE student_id = ? LIMIT 1', pid);
    const documents = safeAll(db, 'SELECT * FROM documents_checklist WHERE student_id = ? ORDER BY id ASC', pid);
    const applications = safeAll(
      db,
      'SELECT * FROM university_applications WHERE student_id = ? ORDER BY created_at DESC',
      pid
    );
    const officialDocuments = safeAll(
      db,
      'SELECT * FROM official_documents WHERE student_id = ? ORDER BY created_at DESC',
      pid
    );
    const offers = safeAll(db, 'SELECT * FROM offer_letters WHERE student_id = ?', pid);
    const finalUni = safeGet(db, 'SELECT * FROM final_university_choices WHERE student_id = ? LIMIT 1', pid);
    const scholarship = safeGet(db, 'SELECT * FROM scholarships WHERE student_id = ? LIMIT 1', pid);
    const preEnrolment = safeGet(db, 'SELECT * FROM pre_enrolments WHERE student_id = ? LIMIT 1', pid);
    const legalization = safeGet(db, 'SELECT * FROM legalizations WHERE student_id = ? LIMIT 1', pid);
    const visa = safeGet(db, 'SELECT * FROM visa_processes WHERE student_id = ? LIMIT 1', pid);
    const preDeparture = safeGet(db, 'SELECT * FROM pre_departures WHERE student_id = ? LIMIT 1', pid);
    const timeline = safeAll(
      db,
      'SELECT * FROM timeline_activities WHERE student_id = ? ORDER BY created_at DESC',
      pid
    );

    const lead = matchPrismaLead(leadsMap, profile);
    const consultancy = normalizeConsultancy(
      profile.consultancy ||
        lead?.consultancy ||
        (rootDir === UPGRAD_STUDENT_PROFILE_DIR ? 'upGrad' : 'Presume')
    );

    let auditEvents: any[] = [];
    try {
      const hdb = getHistoryDb();
      try {
        auditEvents = hdb
          .prepare(
            `SELECT * FROM profile_audit WHERE entity_id = ? AND action IN ('section_submitted','unlock_requested','section_unlocked','unlock_rejected','upgrad_unlock_requested','upgrad_section_unlocked','upgrad_unlock_rejected','upgrad_section_locked') ORDER BY created_at DESC LIMIT 100`
          )
          .all(pid) as any[];
      } finally {
        hdb.close();
      }
    } catch {}

    const combinedTimeline = [
      ...timeline,
      ...auditEvents.map((row) => ({
        id: row.id,
        action: `${String(row.field || 'section').replace(/^upgrad:/, '')}: ${String(row.action || '').replaceAll('_', ' ')}`,
        details: row.new_value || '',
        operator_name: row.actor_name || 'System',
        portal_role: row.actor_role || 'admin',
        created_at: row.created_at,
      })),
    ].sort((a: any, b: any) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

    return {
      ...profile,
      lead_id: profile.lead_id || lead?.leadId || undefined,
      consultancy,
      batch_number: Number.isInteger(Number(batch)) && Number(batch) >= 1 ? Number(batch) : null,
      is_enrolled: Boolean(
        lead?.isEnrolled ||
          lead?.isTransferredToDocs ||
          /enrolled/i.test(String(lead?.status || '')) ||
          Number(profile.stage_number || 1) >= 2 ||
          /enrolled/i.test(String(profile.overall_status || ''))
      ),
      lead_status: lead?.status || profile.overall_status || 'New Lead',
      folder_name: folderName,
      profile_root: rootDir,
      db_path: dbPath,
      upgrad_section_locks: readUpgradSectionLocks(pid),
      physical_documents: listPhysicalFiles(path.join(rootDir, folderName, 'documents')),
      physical_official_documents: listPhysicalFiles(path.join(rootDir, folderName, 'officialDocuments')),
      academic: academic || null,
      test_scores: testScores,
      counselling: counselling || null,
      counselling_sessions: counsellingSessions,
      shortlists,
      approval: approval || null,
      documents,
      applications,
      official_documents: officialDocuments,
      offers,
      final_university: finalUni || null,
      scholarship: scholarship || null,
      pre_enrolment: preEnrolment || null,
      legalization: legalization || null,
      visa: visa || null,
      pre_departure: preDeparture || null,
      timeline: combinedTimeline,
    };
  } catch (err) {
    console.warn(`Error reading student db ${dbPath}:`, err);
    return null;
  } finally {
    db?.close();
  }
}

export function getAllUpgradCommonProfiles(): CommonStudentProfile[] {
  const leadsMap = readPrismaLeads();
  const collected: CommonStudentProfile[] = [];

  for (const rootDir of CRM_STUDENT_PROFILE_DIRS) {
    if (!fs.existsSync(rootDir)) continue;
    const entries = fs.readdirSync(rootDir, { withFileTypes: true }).filter((e) => e.isDirectory());
    for (const entry of entries) {
      if (SYSTEM_FOLDER_NAMES.has(entry.name)) continue;
      const dbPath = resolveDbInFolder(rootDir, entry.name);
      if (!dbPath) continue;
      const prof = readFullProfileFromDb(dbPath, rootDir, entry.name, leadsMap);
      if (!prof) continue;
      // Filter: only show profiles registered for upGrad (regardless of enrollment status)
      if (normalizeConsultancy(prof.consultancy) !== 'upGrad') continue;
      collected.push(prof);
    }
  }

  // Deduplicate by canonical identity keys, keeping highest stage_number (preferring UPGRAD_STUDENT_PROFILE_DIR on ties)
  const deduped: CommonStudentProfile[] = [];
  const keyToIndex = new Map<string, number>();

  const extractKeys = (p: CommonStudentProfile): string[] => {
    const keys: string[] = [];
    if (p.id) keys.push(`id:${p.id.toLowerCase()}`);
    if (p.student_id) keys.push(`sid:${p.student_id.toLowerCase()}`);
    if (p.lead_id) keys.push(`lid:${p.lead_id.toLowerCase()}`);
    if (p.email && p.email.includes('@')) keys.push(`email:${p.email.trim().toLowerCase()}`);
    const pDigits = phoneKey(p.phone);
    if (pDigits.length === 10 && pDigits !== '0000000000') keys.push(`phone:${pDigits}`);
    return keys;
  };

  for (const p of collected) {
    const keys = extractKeys(p);
    let existingIdx: number | undefined;
    for (const k of keys) {
      const idx = keyToIndex.get(k);
      if (idx !== undefined) {
        existingIdx = idx;
        break;
      }
    }
    if (existingIdx === undefined) {
      const idx = deduped.length;
      deduped.push(p);
      for (const k of keys) keyToIndex.set(k, idx);
    } else {
      const existing = deduped[existingIdx];
      const pStage = Number(p.stage_number) || 1;
      const eStage = Number(existing.stage_number) || 1;
      if (
        pStage > eStage ||
        (pStage === eStage &&
          p.profile_root === UPGRAD_STUDENT_PROFILE_DIR &&
          existing.profile_root !== UPGRAD_STUDENT_PROFILE_DIR)
      ) {
        deduped[existingIdx] = p;
      }
      for (const k of keys) {
        if (!keyToIndex.has(k)) keyToIndex.set(k, existingIdx);
      }
    }
  }

  return deduped.sort((a, b) => (a.stage_number || 1) - (b.stage_number || 1));
}

export function getUpgradCommonProfileById(idOrCode: string): CommonStudentProfile | null {
  if (!idOrCode) return null;
  const target = idOrCode.trim().toLowerCase();
  const all = getAllUpgradCommonProfiles();
  return (
    all.find(
      (p) =>
        p.id.toLowerCase() === target ||
        p.student_id.toLowerCase() === target ||
        (p.lead_id && p.lead_id.toLowerCase() === target) ||
        (p.folder_name && p.folder_name.toLowerCase() === target) ||
        p.name.toLowerCase() === target
    ) || null
  );
}

export function listUpgradBatchesFromDisk(): Array<{ batchNumber: number; name: string }> {
  const fallback = [1, 2, 3, 4, 5].map((batchNumber) => ({
    batchNumber,
    name: `Batch ${batchNumber}`,
  }));
  const dbPath = path.join(CRM_SYSTEM_DB_DIR, 'upgrad_batch_payments.db');
  if (!fs.existsSync(dbPath)) return fallback;
  let db: DatabaseSync | null = null;
  try {
    db = openSqlite(dbPath, true);
    const hasTable = safeGet(
      db,
      "SELECT name FROM sqlite_master WHERE type='table' AND name='upgrad_batches'"
    );
    if (!hasTable) return fallback;
    const rows = db
      .prepare(
        "SELECT batchNumber, COALESCE(name, 'Batch ' || batchNumber) AS name FROM upgrad_batches WHERE deletedAt IS NULL ORDER BY batchNumber"
      )
      .all() as any[];
    return rows.length > 0
      ? rows.map((r) => ({ batchNumber: Number(r.batchNumber), name: String(r.name) }))
      : fallback;
  } catch {
    return fallback;
  } finally {
    db?.close();
  }
}

export function getUpgradFinanceBatchesFromDisk() {
  const batches = listUpgradBatchesFromDisk();
  const batchNumbers = batches.map((b) => b.batchNumber);
  const activeBatches = new Set(batchNumbers);

  const dbPath = path.join(CRM_SYSTEM_DB_DIR, 'upgrad_batch_payments.db');
  let statuses: Array<{ batchNumber: number; status: string }> = [];
  let payments: Array<{
    id: string;
    batchNumber: number;
    amountMinor: number;
    currency: string;
    paymentDate: string;
    reference: string;
    status: string;
  }> = [];

  if (fs.existsSync(dbPath)) {
    let db: DatabaseSync | null = null;
    try {
      db = openSqlite(dbPath, true);
      const primaryStatuses = safeAll(db, 'SELECT batchNumber, status FROM upgrad_batch_status');
      const extraStatuses = safeAll(db, 'SELECT batchNumber, status FROM upgrad_additional_batch_status');
      statuses = [...primaryStatuses, ...extraStatuses]
        .map((row) => ({ batchNumber: Number(row.batchNumber), status: String(row.status) }))
        .filter((entry) => activeBatches.has(entry.batchNumber))
        .sort((a, b) => a.batchNumber - b.batchNumber);

      const primaryPayments = safeAll(
        db,
        'SELECT id, batchNumber, amountMinor, currency, paymentDate, reference, status, rowid AS entryOrder FROM upgrad_batch_payments'
      );
      const extraPayments = safeAll(
        db,
        'SELECT id, batchNumber, amountMinor, currency, paymentDate, reference, status, rowid AS entryOrder FROM upgrad_additional_batch_payments'
      );
      payments = [...primaryPayments, ...extraPayments]
        .filter((entry) => activeBatches.has(Number(entry.batchNumber)))
        .sort((a, b) => {
          const d = String(b.paymentDate || '').localeCompare(String(a.paymentDate || ''));
          if (d !== 0) return d;
          return Number(b.entryOrder || 0) - Number(a.entryOrder || 0);
        })
        .map((row) => ({
          id: String(row.id),
          batchNumber: Number(row.batchNumber),
          amountMinor: Number(row.amountMinor || 0),
          currency: String(row.currency || 'INR'),
          paymentDate: String(row.paymentDate || ''),
          reference: String(row.reference || ''),
          status: String(row.status || 'Paid'),
        }));
    } finally {
      db?.close();
    }
  }

  const students = getAllUpgradCommonProfiles().map((p) => ({
    id: p.id,
    studentId: p.student_id,
    name: p.name,
    email: p.email ?? null,
    phone: p.phone ?? null,
    course: p.preferred_course ?? null,
    stage: p.current_stage ?? null,
    batchNumber: p.batch_number ?? null,
    canAssign: false,
  }));

  return {
    batches,
    batchNumbers,
    statuses,
    payments,
    students,
  };
}

export function updateCommonProfileSection(
  idOrCode: string,
  section: string,
  data: Record<string, any>,
  actor: { name?: string; email?: string; role?: string } = {}
): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return null;

  // Stage promotions are strictly disabled in the upGrad monitoring portal
  if (
    data.stage_number !== undefined ||
    data.overall_status !== undefined ||
    data.current_stage !== undefined
  ) {
    throw Object.assign(
      new Error('Stage promotion is disabled in the upGrad monitoring portal.'),
      { status: 403 }
    );
  }

  const db = openSqlite(existing.db_path, false);
  const pid = existing.id;
  const operatorName = actor.name || 'upGrad Monitor';

  try {
    ensureOptionalTables(db);

    const ensureSingletonRow = (table: string, insertSql: string, insertValues: any[]) => {
      const row = db.prepare(`SELECT id FROM ${table} WHERE student_id = ? LIMIT 1`).get(pid);
      if (!row) db.prepare(insertSql).run(...insertValues);
    };

    switch (section.toLowerCase()) {
      case 'profile':
      case 'general': {
        const fields = [
          'documentation_notes',
          'name',
          'phone',
          'email',
          'dob',
          'address',
          'nationality',
          'country',
          'preferred_course',
          'alternative_courses',
          'course_level',
          'intake',
          'budget',
          'priority',
          'target_university',
          'next_follow_up',
          ...DOCUMENTATION_PROFILE_FIELDS,
        ];
        const updates: string[] = [];
        const values: any[] = [];
        for (const f of fields) {
          if (data[f] !== undefined) {
            updates.push(`${f} = ?`);
            values.push(data[f]);
          }
        }
        if (updates.length > 0) {
          updates.push('updated_at = CURRENT_TIMESTAMP');
          values.push(pid);
          db.prepare(`UPDATE student_profiles SET ${updates.join(', ')} WHERE id = ?`).run(...values);
        }
        break;
      }

      case 'academic': {
        ensureSingletonRow(
          'academic_records',
          `INSERT INTO academic_records (id, student_id) VALUES (?, ?)`,
          [crypto.randomUUID(), pid]
        );
        const fields = [
          'tenth_board',
          'tenth_percentage',
          'twelfth_board',
          'twelfth_percentage',
          'bachelor_degree',
          'bachelor_university',
          'bachelor_cgpa',
          'bachelor_passing_year',
          'backlogs',
          'education_gaps',
          'work_experience',
          ...DOCUMENTATION_ACADEMIC_FIELDS,
        ];
        const supplied = fields.filter((field) => data[field] !== undefined);
        if (supplied.length) {
          db.prepare(
            `UPDATE academic_records SET ${supplied.map((f) => `${f} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE student_id = ?`
          ).run(...supplied.map((f) => data[f] ?? null), pid);
        }
        break;
      }

      case 'shortlists':
      case 'shortlist': {
        if (data.id) {
          db.prepare(
            `UPDATE university_shortlists SET
              university_name = COALESCE(?, university_name),
              program_name = COALESCE(?, program_name),
              country = COALESCE(?, country),
              tuition_fee = COALESCE(?, tuition_fee),
              cfu_credits = COALESCE(?, cfu_credits),
              status = COALESCE(?, status)
            WHERE id = ? AND student_id = ?`
          ).run(
            data.university_name ?? data.university ?? null,
            data.program_name ?? data.program ?? null,
            data.country ?? null,
            data.tuition_fee ?? null,
            data.cfu_credits ?? null,
            data.status ?? null,
            data.id,
            pid
          );
        } else if (data.university_name || data.university) {
          db.prepare(
            `INSERT INTO university_shortlists
              (id, student_id, university_name, program_name, country, tuition_fee, cfu_credits, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            pid,
            data.university_name || data.university,
            data.program_name || data.program || 'Program',
            data.country || existing.country,
            data.tuition_fee || null,
            data.cfu_credits || '120 ECTS',
            data.status || 'Shortlisted'
          );
        }
        break;
      }

      case 'approval':
      case 'payment':
      case 'agreement': {
        ensureSingletonRow(
          'student_approvals',
          `INSERT INTO student_approvals (id, student_id) VALUES (?, ?)`,
          [crypto.randomUUID(), pid]
        );
        db.prepare(
          `UPDATE student_approvals SET
            choice_1_university = COALESCE(?, choice_1_university),
            choice_2_university = COALESCE(?, choice_2_university),
            agreement_signed = COALESCE(?, agreement_signed),
            agreement_status = COALESCE(?, agreement_status),
            student_signature_note = COALESCE(?, student_signature_note),
            service_package = COALESCE(?, service_package),
            total_fee = COALESCE(?, total_fee),
            amount_paid = COALESCE(?, amount_paid),
            balance = COALESCE(?, balance),
            payment_schedule = COALESCE(?, payment_schedule),
            updated_at = CURRENT_TIMESTAMP
          WHERE student_id = ?`
        ).run(
          data.choice_1_university ?? null,
          data.choice_2_university ?? null,
          data.agreement_signed === undefined
            ? null
            : typeof data.agreement_signed === 'boolean'
              ? data.agreement_signed
                ? 1
                : 0
              : data.agreement_signed,
          data.agreement_status ?? null,
          data.student_signature_note ?? null,
          data.service_package ?? null,
          data.total_fee ?? null,
          data.amount_paid ?? null,
          data.balance ?? null,
          data.payment_schedule ?? null,
          pid
        );
        break;
      }

      case 'documents':
      case 'document': {
        const docName = data.document_name || data.name;
        if (data.id) {
          const hasRemarks = data.remarks !== undefined;
          db.prepare(
            `UPDATE documents_checklist SET
              document_name = COALESCE(?, document_name),
              category = COALESCE(?, category),
              status = COALESCE(?, status),
              remarks = ${hasRemarks ? '?' : 'remarks'},
              verified_by = COALESCE(?, verified_by),
              file_name = COALESCE(?, file_name),
              file_url = COALESCE(?, file_url),
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND student_id = ?`
          ).run(
            ...(hasRemarks
              ? [
                  docName ?? null,
                  data.category ?? null,
                  data.status ?? null,
                  data.remarks ? String(data.remarks) : null,
                  data.verified_by ?? null,
                  data.file_name ?? null,
                  data.file_url ?? null,
                  data.id,
                  pid,
                ]
              : [
                  docName ?? null,
                  data.category ?? null,
                  data.status ?? null,
                  data.verified_by ?? null,
                  data.file_name ?? null,
                  data.file_url ?? null,
                  data.id,
                  pid,
                ])
          );
        } else if (docName) {
          db.prepare(
            `INSERT INTO documents_checklist
              (id, student_id, document_name, category, status, remarks, verified_by, file_name, file_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            pid,
            docName,
            data.category || 'Academic',
            data.status || 'Pending',
            data.remarks || null,
            data.verified_by || null,
            data.file_name || null,
            data.file_url || null
          );
        }
        break;
      }

      case 'applications':
      case 'application': {
        if (data.id) {
          db.prepare(
            `UPDATE university_applications SET
              university_name = COALESCE(?, university_name),
              program_name = COALESCE(?, program_name),
              portal_application_id = COALESCE(?, portal_application_id),
              submission_date = COALESCE(?, submission_date),
              application_fee = COALESCE(?, application_fee),
              deadline = COALESCE(?, deadline),
              assigned_executive = COALESCE(?, assigned_executive),
              portal_url = COALESCE(?, portal_url),
              notes = COALESCE(?, notes),
              status = COALESCE(?, status),
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND student_id = ?`
          ).run(
            data.university_name ?? data.university ?? null,
            data.program_name ?? data.program ?? null,
            data.portal_application_id ?? null,
            data.submission_date ?? data.date ?? null,
            data.application_fee ?? null,
            data.deadline ?? null,
            data.assigned_executive ?? null,
            data.portal_url ?? null,
            data.notes ?? null,
            data.status ?? null,
            data.id,
            pid
          );
        } else if (data.university_name || data.university) {
          db.prepare(
            `INSERT INTO university_applications
              (id, student_id, university_name, program_name, portal_application_id, submission_date, application_fee, deadline, assigned_executive, portal_url, notes, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            pid,
            data.university_name || data.university,
            data.program_name || data.program || 'Program',
            data.portal_application_id || `APP-${Math.floor(10000 + Math.random() * 90000)}`,
            data.submission_date || data.date || new Date().toISOString().slice(0, 10),
            data.application_fee || null,
            data.deadline || null,
            data.assigned_executive || operatorName || null,
            data.portal_url || null,
            data.notes || null,
            data.status || 'Submitted'
          );
        }
        break;
      }

      case 'offers':
      case 'offer':
      case 'offer-letters': {
        if (data.id) {
          db.prepare(
            `UPDATE offer_letters SET
              university_name = COALESCE(?, university_name),
              offer_type = COALESCE(?, offer_type),
              received_date = COALESCE(?, received_date),
              conditions = COALESCE(?, conditions),
              deposit_amount = COALESCE(?, deposit_amount),
              deposit_deadline = COALESCE(?, deposit_deadline),
              seat_confirmed = COALESCE(?, seat_confirmed),
              status = COALESCE(?, status),
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND student_id = ?`
          ).run(
            data.university_name ?? data.university ?? null,
            data.offer_type ?? data.type ?? null,
            data.received_date ?? data.date ?? null,
            data.conditions ?? null,
            data.deposit_amount ?? null,
            data.deposit_deadline ?? null,
            data.seat_confirmed === undefined ? null : data.seat_confirmed ? 1 : 0,
            data.status ?? null,
            data.id,
            pid
          );
        } else if (data.university_name || data.university) {
          db.prepare(
            `INSERT INTO offer_letters
              (id, student_id, university_name, offer_type, received_date, conditions, deposit_amount, deposit_deadline, seat_confirmed, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            pid,
            data.university_name || data.university,
            data.offer_type || data.type || 'Unconditional Offer',
            data.received_date || data.date || new Date().toISOString().slice(0, 10),
            data.conditions || null,
            data.deposit_amount || null,
            data.deposit_deadline || null,
            data.seat_confirmed === undefined ? 1 : data.seat_confirmed ? 1 : 0,
            data.status || 'Received'
          );
        }
        break;
      }

      case 'test_scores':
      case 'tests':
      case 'test': {
        if (data.id) {
          db.prepare(
            `UPDATE test_scores SET
              test_type = COALESCE(?, test_type),
              overall_score = COALESCE(?, overall_score),
              reading = COALESCE(?, reading),
              writing = COALESCE(?, writing),
              listening = COALESCE(?, listening),
              speaking = COALESCE(?, speaking),
              test_date = COALESCE(?, test_date),
              status = COALESCE(?, status)
            WHERE id = ? AND student_id = ?`
          ).run(
            data.test_type ?? null,
            data.overall_score ?? null,
            data.reading ?? null,
            data.writing ?? null,
            data.listening ?? null,
            data.speaking ?? null,
            data.test_date ?? null,
            data.status ?? null,
            data.id,
            pid
          );
        } else if (data.test_type || data.overall_score) {
          db.prepare(
            `INSERT INTO test_scores
              (id, student_id, test_type, overall_score, reading, writing, listening, speaking, test_date, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            crypto.randomUUID(),
            pid,
            data.test_type || 'IELTS',
            data.overall_score || '',
            data.reading || null,
            data.writing || null,
            data.listening || null,
            data.speaking || null,
            data.test_date || new Date().toISOString().slice(0, 10),
            data.status || 'Reported'
          );
        }
        break;
      }

      case 'final-university':
      case 'final_university': {
        if (data.target_university) {
          db.prepare(
            `UPDATE student_profiles SET target_university = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`
          ).run(data.target_university, pid);
        }
        const hasFinalTable = safeGet(
          db,
          "SELECT name FROM sqlite_master WHERE type='table' AND name='final_university_choices'"
        );
        if (hasFinalTable) {
          ensureSingletonRow(
            'final_university_choices',
            `INSERT INTO final_university_choices (id, student_id, university_name) VALUES (?, ?, ?)`,
            [crypto.randomUUID(), pid, data.university_name || data.target_university || existing.target_university || '']
          );
          db.prepare(
            `UPDATE final_university_choices SET
              university_name = COALESCE(?, university_name),
              course = COALESCE(?, course),
              deposit_amount = COALESCE(?, deposit_amount),
              deposit_status = COALESCE(?, deposit_status),
              deposit_receipt_ref = COALESCE(?, deposit_receipt_ref),
              notes = COALESCE(?, notes),
              updated_at = CURRENT_TIMESTAMP
            WHERE student_id = ?`
          ).run(
            data.university_name ?? data.target_university ?? null,
            data.course ?? null,
            data.deposit_amount ?? null,
            data.deposit_status ?? null,
            data.deposit_receipt_ref ?? null,
            data.notes ?? null,
            pid
          );
        }
        break;
      }

      default:
        throw Object.assign(new Error(`Unsupported section: ${section}`), { status: 400 });
    }

    logUpgradAudit({
      entityId: pid,
      entityCode: existing.student_id,
      studentName: existing.name,
      action: 'updated',
      field: section,
      newValue: JSON.stringify(data).slice(0, 350),
      actorName: actor.name || 'upGrad Monitor',
      actorEmail: actor.email || null,
      actorRole: actor.role || 'upgrad',
      portal: 'upGrad Monitoring Portal',
    });
  } finally {
    db.close();
  }

  return getUpgradCommonProfileById(pid);
}

export function addCommonTimelineActivity(
  idOrCode: string,
  action: string,
  details: string,
  operatorName = 'upGrad Monitor',
  portalRole = 'upgrad'
): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return null;
  const db = openSqlite(existing.db_path, false);
  try {
    db.prepare(
      `INSERT INTO timeline_activities (id, student_id, action, portal_role, operator_name, details, dot_color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), existing.id, action, portalRole, operatorName, details, 'bg-blue-500');
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

export function deleteShortlistRow(idOrCode: string, shortlistId: string): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return null;
  const db = openSqlite(existing.db_path, false);
  try {
    db.prepare('DELETE FROM university_shortlists WHERE id = ? AND student_id = ?').run(shortlistId, existing.id);
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

export function deleteApplicationRow(idOrCode: string, appId: string): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return null;
  const db = openSqlite(existing.db_path, false);
  try {
    db.prepare('DELETE FROM university_applications WHERE id = ? AND student_id = ?').run(appId, existing.id);
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

export function saveBase64StudentFile(
  targetDir: string,
  originalFileName: string,
  dataUrl: string
): { fileName: string; storedName: string; filePath: string } {
  const match = /^data:([^;,]+)?;base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl || '');
  if (!match) {
    throw Object.assign(new Error('Unsupported file format. Please upload an image or PDF file.'), {
      status: 400,
    });
  }
  const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (!buffer.length) throw Object.assign(new Error('The uploaded file is empty.'), { status: 400 });
  if (buffer.length > 8 * 1024 * 1024) {
    throw Object.assign(new Error('File is too large. Please upload a file below 8 MB.'), { status: 400 });
  }
  fs.mkdirSync(targetDir, { recursive: true });
  const cleanName = path.basename(originalFileName || 'document');
  const ext = path.extname(cleanName).toLowerCase() || (match[1]?.includes('pdf') ? '.pdf' : '.bin');
  const base = path.basename(cleanName, path.extname(cleanName));
  const safeBase = (base || 'document').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'document';
  const storedName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBase}${ext}`;
  const filePath = path.join(targetDir, storedName);
  fs.writeFileSync(filePath, buffer);
  return { fileName: cleanName, storedName, filePath };
}

export function uploadCommonStudentDocument(
  idOrCode: string,
  payload: {
    id?: string;
    documentName: string;
    category?: string;
    fileName: string;
    dataUrl: string;
    status?: string;
    remarks?: string;
  },
  actorName = 'upGrad Monitor'
): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path || !existing.profile_root || !existing.folder_name) return null;
  const docsDir = path.join(existing.profile_root, existing.folder_name, 'documents');
  const saved = saveBase64StudentFile(docsDir, payload.fileName || payload.documentName, payload.dataUrl);
  const fileUrl = `/crm-api/api/student-profiles/${encodeURIComponent(existing.id)}/documents/file/${encodeURIComponent(saved.storedName)}`;

  const db = openSqlite(existing.db_path, false);
  try {
    const rowById = payload.id
      ? safeGet(db, 'SELECT id FROM documents_checklist WHERE id = ? AND student_id = ?', payload.id, existing.id)
      : null;
    const rowByName = !rowById
      ? safeGet(
          db,
          'SELECT id FROM documents_checklist WHERE lower(document_name) = lower(?) AND student_id = ? LIMIT 1',
          payload.documentName,
          existing.id
        )
      : null;
    const targetId = rowById?.id || rowByName?.id;
    if (targetId) {
      db.prepare(
        `UPDATE documents_checklist SET
          status = COALESCE(?, status),
          file_name = ?,
          file_url = ?,
          remarks = COALESCE(?, remarks),
          verified_by = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND student_id = ?`
      ).run(
        payload.status || 'Received',
        saved.fileName,
        fileUrl,
        payload.remarks ?? null,
        actorName,
        targetId,
        existing.id
      );
    } else {
      db.prepare(
        `INSERT INTO documents_checklist
          (id, student_id, document_name, category, status, remarks, verified_by, file_name, file_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        existing.id,
        payload.documentName,
        payload.category || 'Academic',
        payload.status || 'Received',
        payload.remarks ?? null,
        actorName,
        saved.fileName,
        fileUrl
      );
    }
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

export function uploadCommonOfficialDocument(
  idOrCode: string,
  payload: {
    applicationId?: string;
    universityName?: string;
    docType: string;
    title: string;
    fileName: string;
    dataUrl: string;
    amount?: string;
    referenceNo?: string;
    notes?: string;
  },
  actorName = 'upGrad Monitor'
): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path || !existing.profile_root || !existing.folder_name) return null;
  const offDir = path.join(existing.profile_root, existing.folder_name, 'officialDocuments');
  const saved = saveBase64StudentFile(offDir, payload.fileName || payload.title, payload.dataUrl);
  const fileUrl = `/crm-api/api/student-profiles/${encodeURIComponent(existing.id)}/official-documents/file/${encodeURIComponent(saved.storedName)}`;

  const db = openSqlite(existing.db_path, false);
  try {
    ensureOptionalTables(db);
    db.prepare(
      `INSERT INTO official_documents
        (id, student_id, application_id, university_name, doc_type, title, file_name, file_url, amount, reference_no, notes, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      existing.id,
      payload.applicationId || null,
      payload.universityName || null,
      payload.docType || 'University Document',
      payload.title || saved.fileName,
      saved.fileName,
      fileUrl,
      payload.amount || null,
      payload.referenceNo || null,
      payload.notes || null,
      actorName
    );
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

export function deleteCommonOfficialDocument(idOrCode: string, docId: string): CommonStudentProfile | null {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return null;
  const db = openSqlite(existing.db_path, false);
  try {
    db.prepare('DELETE FROM official_documents WHERE id = ? AND student_id = ?').run(docId, existing.id);
  } finally {
    db.close();
  }
  return getUpgradCommonProfileById(existing.id);
}

function loginEncryptionKey(): Buffer | null {
  const secret = process.env.STUDENT_CREDENTIALS_KEY || process.env.JWT_SECRET;
  if (!secret) return null;
  return crypto.createHash('sha256').update(`presume-student-credentials:${secret}`).digest();
}

export function readCommonStudentLoginDetails(idOrCode: string): Record<string, string> {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) return {};
  const encKey = loginEncryptionKey();
  if (!encKey) return {};
  const db = openSqlite(existing.db_path, false);
  try {
    ensureOptionalTables(db);
    const row = safeGet(
      db,
      'SELECT encrypted_details FROM student_login_details WHERE student_id = ?',
      existing.id
    );
    if (!row?.encrypted_details) return {};
    const [iv, tag, ciphertext] = String(row.encrypted_details).split('.');
    const decipher = crypto.createDecipheriv('aes-256-gcm', encKey, Buffer.from(iv, 'base64'));
    decipher.setAAD(Buffer.from(existing.id));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return JSON.parse(
      Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8')
    );
  } catch {
    return {};
  } finally {
    db.close();
  }
}

export function saveCommonStudentLoginDetails(
  idOrCode: string,
  data: Record<string, string>,
  actorName = 'upGrad Monitor'
): Record<string, string> {
  const existing = getUpgradCommonProfileById(idOrCode);
  if (!existing || !existing.db_path) {
    throw Object.assign(new Error('Student profile not found'), { status: 404 });
  }
  const encKey = loginEncryptionKey();
  if (!encKey) {
    throw Object.assign(
      new Error('Student credential encryption key is not configured in upGrad environment.'),
      { status: 500 }
    );
  }
  const current = readCommonStudentLoginDetails(existing.id);
  const fields = ['login_email', 'email_password', 'recovery_email', 'recovery_email_password', 'login_mobile'];
  for (const f of fields) {
    if (data[f] !== undefined) current[f] = data[f] ?? '';
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encKey, iv);
  cipher.setAAD(Buffer.from(existing.id));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(current), 'utf8'), cipher.final()]);
  const encrypted = [iv, cipher.getAuthTag(), ciphertext].map((v) => v.toString('base64')).join('.');

  const db = openSqlite(existing.db_path, false);
  try {
    ensureOptionalTables(db);
    db.prepare(
      `INSERT INTO student_login_details (student_id, encrypted_details) VALUES (?, ?)
       ON CONFLICT(student_id) DO UPDATE SET encrypted_details = excluded.encrypted_details, updated_at = CURRENT_TIMESTAMP`
    ).run(existing.id, encrypted);
  } finally {
    db.close();
  }
  addCommonTimelineActivity(existing.id, 'Updated login details', 'Application email credentials updated.', actorName, 'upgrad');
  return current;
}

export function resolveStudentStoredFile(
  idOrCode: string,
  kind: 'documents' | 'officialDocuments',
  fileName: string
): string | null {
  const safeName = path.basename(fileName || '');
  if (!safeName || safeName.includes('..')) return null;
  const existing = getUpgradCommonProfileById(idOrCode);
  if (existing?.profile_root && existing?.folder_name) {
    const candidate = path.join(existing.profile_root, existing.folder_name, kind, safeName);
    if (fs.existsSync(candidate)) return candidate;
  }
  if (kind === 'documents') {
    const shared = path.join(CRM_STORAGE_DIR, 'student-documents', safeName);
    if (fs.existsSync(shared)) return shared;
  }
  return null;
}

const STAGE_NUMBER_TO_PIPELINE: Record<number, string> = {
  1: 'enrolled',
  2: 'shortlisting',
  3: 'student_approval',
  4: 'documentation',
  5: 'application',
  6: 'offer_received',
  7: 'final_university',
  8: 'scholarship',
  9: 'pre_enrolment',
  10: 'dov_cimea',
  11: 'visa_process',
  12: 'pre_departure',
};

export function mapCommonProfileToFrontendStudent(p: CommonStudentProfile): any {
  const stageNum = Math.max(1, Number(p.stage_number) || 1);
  const pipelineStage =
    stageNum === 1 && !p.is_enrolled ? 'registered' : STAGE_NUMBER_TO_PIPELINE[stageNum] || 'enrolled';
  const test = p.test_scores?.[0] || {};
  const ac = p.academic || {};

  return {
    id: p.id,
    leadId: p.lead_id || p.student_id,
    name: p.name,
    avatar: p.avatar || '/avatars/rahul.png',
    email: p.email || '',
    mobile: p.phone || '',
    dob: p.dob || '',
    gender: p.gender || '',
    address: p.address || '',
    nationality: p.nationality || 'Indian',
    passportStatus: p.passport_number ? 'Available' : 'Not Available',
    stage: pipelineStage,
    statusText: p.overall_status || p.current_stage || 'Enrolled',
    leadSource: 'upGrad Channel',
    lastActivity: p.updated_at || new Date().toISOString().slice(0, 10),
    nextFollowUpDate: p.next_follow_up || '',
    nextFollowUpTime: '11:00 AM',
    nextFollowUpNote: '',
    countryInterest: p.country || 'Italy',
    courseInterest: p.preferred_course || '',
    courseLevel: p.course_level || 'Master',
    preferredCourse: p.preferred_course || '',
    alternativeCourses: p.alternative_courses ? String(p.alternative_courses).split(/[,;\n]/).map((s) => s.trim()).filter(Boolean) : [],
    targetUniversity: p.target_university || '',
    intake: p.intake || 'Sept 2026',
    budget: p.budget || '',
    universityType: 'Blended Pathway',
    preferredCity: '',
    scholarshipInterest: true,
    highestQualification: ac.bachelor_degree || 'Bachelor Degree',
    tenthPercentage: ac.tenth_percentage || '',
    tenthBoard: ac.tenth_board || '',
    twelfthPercentage: ac.twelfth_percentage || '',
    twelfthStream: ac.twelfth_qualification || '',
    graduationDegree: ac.bachelor_degree || '',
    graduationUniversity: ac.bachelor_university || '',
    graduationScore: ac.bachelor_cgpa || ac.bachelor_percentage || '',
    graduationYear: ac.bachelor_passing_year || '',
    backlogs: ac.backlogs || '0',
    educationGap: ac.education_gaps || 'None',
    workExperience: ac.work_experience || '',
    testType: test.test_type || 'Pending',
    overallBand: test.overall_score || p.ielts_bands || '',
    listening: test.listening || '',
    reading: test.reading || '',
    writing: test.writing || '',
    speaking: test.speaking || '',
    trfNumber: '',
    testDate: test.test_date || '',
    testStatus: test.status || 'Pending',
    enrollmentDate: p.enrollment_date || undefined,
    counsellingNotes: p.documentation_notes || '',
    assignedCounsellor: p.counsellor_name || 'Assigned Counsellor',
    assignedDocExecutive: 'Docs Team',
    documents: (p.documents || []).map((d: any) => ({
      id: d.id,
      name: d.document_name,
      category: d.category || 'Academic',
      status: d.status || 'Pending',
      submittedOn: d.updated_at || d.created_at || undefined,
      verifiedBy: d.verified_by || undefined,
      rejectionReason: d.remarks || undefined,
      fileUrl: d.file_url || undefined,
    })),
    shortlistedUniversities: (p.shortlists || []).map((u: any) => ({
      id: u.id,
      name: u.university_name,
      course: u.program_name,
      country: u.country || p.country,
      city: '',
      degreeType: p.course_level || 'Master',
      model: 'Presume Partner',
      tuitionFee: u.tuition_fee || '',
      applicationFee: '',
      deadline: '',
      eligibility: '',
      credits: u.cfu_credits || '120 ECTS',
      status: u.status || 'Shortlisted',
    })),
    approvedUniversities: (p.shortlists || [])
      .filter((u: any) => /^selected/i.test(String(u.status || '')))
      .map((u: any) => u.id),
    studentApprovalStatus: p.approval?.agreement_signed ? 'Approved' : 'Pending Review',
    studentApprovalDate: p.approval?.approved_at || undefined,
    applications: (p.applications || []).map((a: any) => ({
      id: a.id,
      universityId: a.id,
      universityName: a.university_name,
      course: a.program_name,
      country: p.country || '',
      deadline: a.deadline || '',
      applicationFee: a.application_fee || '',
      assignedExecutive: a.assigned_executive || '',
      lastUpdated: a.updated_at || '',
      currentStep: /offer/i.test(a.status || '') ? 6 : /review/i.test(a.status || '') ? 5 : /submit/i.test(a.status || '') ? 4 : /doc/i.test(a.status || '') ? 3 : /form/i.test(a.status || '') ? 2 : 1,
      status: a.status || 'Draft',
      portalUrl: a.portal_url || undefined,
      applicationNumber: a.portal_application_id || undefined,
      notes: a.notes || undefined,
    })),
    offerLetters: (p.offers || []).map((o: any) => ({
      id: o.id,
      universityName: o.university_name,
      course: p.preferred_course || '',
      country: p.country || '',
      intake: p.intake || '',
      type: /cond/i.test(o.offer_type || '') && !/uncond/i.test(o.offer_type || '') ? 'Conditional' : 'Unconditional',
      status: o.status || 'Received',
      conditions: o.conditions || undefined,
      issuedDate: o.received_date || '',
      deadline: o.deposit_deadline || '',
      depositAmount: o.deposit_amount || '',
      depositPaid: Boolean(o.seat_confirmed),
    })),
    finalUniversityChoice: p.final_university
      ? {
          universityId: p.final_university.id,
          universityName: p.final_university.university_name,
          course: p.final_university.course || p.preferred_course || '',
          country: p.country || '',
          city: '',
          intake: p.intake || '',
          tuitionFee: '',
          depositAmount: p.final_university.deposit_amount || '',
          depositStatus: p.final_university.deposit_status || 'Pending',
          depositReceiptRef: p.final_university.deposit_receipt_ref || undefined,
          studentAgreementSigned: true,
          acceptanceLetterReceived: true,
          portalCredentialsCreated: true,
          notes: p.final_university.notes || undefined,
        }
      : undefined,
    scholarshipDossier: p.scholarship
      ? {
          schemeName: p.scholarship.scholarship_name || '',
          country: p.country || '',
          status: p.scholarship.status || 'Eligible',
          grantAmount: p.scholarship.stipend_amount || '',
          iseeParificatoScore: p.scholarship.isee_parificato_amount || undefined,
          apostilledIncomeDoc: false,
          familyPropertyCertificate: false,
          bankSolvencySubmitted: false,
          deadline: p.scholarship.application_deadline || '',
        }
      : undefined,
    preEnrolmentDossier: p.pre_enrolment
      ? {
          portal: 'Universitaly',
          applicationRef: p.pre_enrolment.universitaly_summary_code || '',
          targetEmbassy: '',
          status: p.pre_enrolment.status || 'Draft',
          riepilogoSummaryIssued: false,
        }
      : undefined,
    dovCimeaDossier: p.legalization
      ? {
          preferredRoute: p.legalization.process_type || 'CIMEA DiploMe',
          diploMeRef: p.legalization.cimea_diploma_ref || undefined,
          comparabilityStatus: p.legalization.status || 'Not Started',
          verificationStatus: 'Pending',
          apostilledDegree: false,
          apostilledTranscripts: false,
          certifiedItalianTranslation: false,
        }
      : undefined,
    visaProcessDossier: p.visa
      ? {
          visaType: p.visa.visa_type || '',
          vfsCenter: p.visa.vfs_center || '',
          appointmentDate: p.visa.appointment_date || undefined,
          appointmentTime: p.visa.appointment_time || undefined,
          appointmentStatus: 'Pending Booking',
          status: p.visa.decision || 'File Preparation',
          trackingNumber: p.visa.vfs_reference_no || undefined,
          solvencyAmountDemonstrated: p.visa.financial_proof_amount || '',
          accommodationProofType: '',
          insurancePolicyNumber: '',
          checklist: [],
        }
      : undefined,
    preDepartureDossier: p.pre_departure
      ? {
          flightBooked: /reserv|book/i.test(p.pre_departure.flight_booking_status || ''),
          codiceFiscaleStatus: 'Pending',
          forexCardIssued: /load|issu/i.test(p.pre_departure.forex_card_status || ''),
          accommodationBooked: /confirm/i.test(p.pre_departure.accommodation_status || ''),
          status: p.pre_departure.status || 'Not Started',
        }
      : undefined,
    internalNotes: p.documentation_notes || '',
    timeline: (p.timeline || []).map((t: any) => ({
      id: t.id,
      timestamp: t.created_at || '',
      actor: t.operator_name || 'Staff',
      role: t.portal_role || 'system',
      action: t.action || '',
    })),
    folderName: p.folder_name,
    dbPath: p.db_path,
  };
}
