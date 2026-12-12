import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { CRM_PRISMA_DB_PATH, CRM_SYSTEM_DB_DIR } from '../config/dataDir';

export interface CrmLeadRecord {
  id: string;
  leadId: string;
  studentName: string;
  phone: string;
  email: string;
  countryInterest: string;
  courseInterest: string;
  intake: string;
  budget: string;
  leadSource: string;
  status: string;
  currentStage: string;
  profileId: string;
  folderName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmTaskRecord {
  id: string;
  title: string;
  studentName: string;
  studentId?: string | null;
  time: string;
  tag: 'Due Now' | 'Upcoming' | 'High Priority';
  completed: boolean;
  createdAt?: string;
}

let leadDbInstance: DatabaseSync | null = null;
let tasksDbInstance: DatabaseSync | null = null;

function phoneKey(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function getLeadDb(): DatabaseSync {
  if (!leadDbInstance) {
    fs.mkdirSync(path.dirname(CRM_PRISMA_DB_PATH), { recursive: true });
    leadDbInstance = new DatabaseSync(CRM_PRISMA_DB_PATH);
    leadDbInstance.exec('PRAGMA journal_mode = DELETE;');
    leadDbInstance.exec(`
      CREATE TABLE IF NOT EXISTS Lead (
        id TEXT PRIMARY KEY,
        leadId TEXT UNIQUE NOT NULL,
        studentName TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        avatarUrl TEXT,
        dob TEXT,
        gender TEXT,
        address TEXT,
        nationality TEXT DEFAULT 'Indian',
        countryInterest TEXT NOT NULL DEFAULT '',
        courseInterest TEXT NOT NULL DEFAULT '',
        intake TEXT DEFAULT '',
        budget TEXT DEFAULT '',
        universityType TEXT DEFAULT 'Blended Pathway',
        preferredCity TEXT DEFAULT '',
        leadSource TEXT DEFAULT 'upGrad Channel',
        consultancy TEXT DEFAULT 'Presume',
        lastActivity TEXT,
        nextFollowUp TEXT,
        nextFollowUpTime TEXT,
        nextFollowUpTask TEXT,
        status TEXT DEFAULT 'New Lead',
        currentStage TEXT DEFAULT 'New Lead Registration',
        isEnrolled BOOLEAN DEFAULT 0,
        profileId TEXT,
        folderName TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_lead_email ON Lead(email);
      CREATE INDEX IF NOT EXISTS idx_lead_phone ON Lead(phone);
    `);
  }
  return leadDbInstance;
}

export function findLeadByEmailOrPhone(email?: string | null, phone?: string | null, leadId?: string | null): CrmLeadRecord | null {
  const db = getLeadDb();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const last10 = phoneKey(phone);
  const cleanLeadId = String(leadId || '').trim();

  if (cleanLeadId) {
    const byId = db.prepare(`SELECT * FROM Lead WHERE leadId = ? OR id = ? LIMIT 1`).get(cleanLeadId, cleanLeadId) as any;
    if (byId) return byId;
  }
  if (cleanEmail) {
    const byEmail = db.prepare(`SELECT * FROM Lead WHERE lower(trim(email)) = ? LIMIT 1`).get(cleanEmail) as any;
    if (byEmail) return byEmail;
  }
  if (last10) {
    const all = db.prepare(`SELECT * FROM Lead`).all() as any[];
    const match = all.find((row) => phoneKey(row.phone) === last10);
    if (match) return match;
  }
  return null;
}

export function findOrCreateLead(input: {
  leadId?: string;
  studentName: string;
  phone: string;
  email?: string;
  avatarUrl?: string;
  dob?: string;
  gender?: string;
  address?: string;
  nationality?: string;
  countryInterest?: string;
  courseInterest?: string;
  intake?: string;
  budget?: string;
  universityType?: string;
  preferredCity?: string;
  leadSource?: string;
  status?: string;
  currentStage?: string;
  profileId?: string;
  folderName?: string;
}): CrmLeadRecord {
  const db = getLeadDb();
  const cleanEmail = String(input.email || '').trim().toLowerCase();
  const last10 = phoneKey(input.phone) || String(input.phone || '').trim() || '0000000000';

  const existing = findLeadByEmailOrPhone(cleanEmail, last10, input.leadId);
  if (existing) {
    db.prepare(`
      UPDATE Lead SET
        studentName = COALESCE(NULLIF(?, ''), studentName),
        email = CASE WHEN (email = '' OR email IS NULL) AND ? != '' THEN ? ELSE email END,
        profileId = COALESCE(?, profileId),
        folderName = COALESCE(?, folderName),
        updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      input.studentName || '',
      cleanEmail,
      cleanEmail,
      input.profileId || null,
      input.folderName || null,
      existing.id
    );
    return db.prepare(`SELECT * FROM Lead WHERE id = ?`).get(existing.id) as unknown as CrmLeadRecord;
  }

  const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM Lead`).get() as { cnt: number };
  const nextSeq = (countRow?.cnt || 0) + 1;
  const year = new Date().getFullYear();
  let leadId = input.leadId || `L${year}${String(nextSeq).padStart(4, '0')}`;
  const collision = db.prepare(`SELECT id FROM Lead WHERE leadId = ?`).get(leadId);
  if (collision) {
    leadId = `L${year}${String(nextSeq).padStart(4, '0')}_${crypto.randomBytes(2).toString('hex')}`;
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO Lead (
      id, leadId, studentName, phone, email, avatarUrl, dob, gender, address, nationality,
      countryInterest, courseInterest, intake, budget, universityType, preferredCity,
      leadSource, consultancy, lastActivity, nextFollowUp, nextFollowUpTime, nextFollowUpTask,
      status, currentStage, profileId, folderName
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    leadId,
    input.studentName,
    last10,
    cleanEmail,
    input.avatarUrl || null,
    input.dob || null,
    input.gender || null,
    input.address || null,
    input.nationality || 'Indian',
    input.countryInterest || '',
    input.courseInterest || '',
    input.intake || '',
    input.budget || '',
    input.universityType || 'Blended Pathway',
    input.preferredCity || '',
    input.leadSource || 'upGrad Channel',
    'Presume',
    'Just Now',
    new Date(Date.now() + 86400000).toISOString().split('T')[0],
    '11:00 AM',
    'Initial counselling and profile review',
    input.status || 'New Lead',
    input.currentStage || 'New Lead Registration',
    input.profileId || null,
    input.folderName || null
  );

  return db.prepare(`SELECT * FROM Lead WHERE id = ?`).get(id) as unknown as CrmLeadRecord;
}

export function updateLeadRecord(leadIdOrProfileId: string, updates: Partial<{
  studentName: string;
  phone: string;
  email: string;
  countryInterest: string;
  courseInterest: string;
  intake: string;
  budget: string;
  status: string;
  currentStage: string;
  profileId: string;
  folderName: string;
  isEnrolled: boolean;
}>): void {
  const db = getLeadDb();
  const row = db
    .prepare(`SELECT id FROM Lead WHERE leadId = ? OR profileId = ? OR id = ? LIMIT 1`)
    .get(leadIdOrProfileId, leadIdOrProfileId, leadIdOrProfileId) as { id: string } | undefined;
  if (!row) return;

  db.prepare(`
    UPDATE Lead SET
      studentName = COALESCE(?, studentName),
      phone = COALESCE(?, phone),
      email = COALESCE(?, email),
      countryInterest = COALESCE(?, countryInterest),
      courseInterest = COALESCE(?, courseInterest),
      intake = COALESCE(?, intake),
      budget = COALESCE(?, budget),
      status = COALESCE(?, status),
      currentStage = COALESCE(?, currentStage),
      profileId = COALESCE(?, profileId),
      folderName = COALESCE(?, folderName),
      isEnrolled = COALESCE(?, isEnrolled),
      updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    updates.studentName ?? null,
    updates.phone ? phoneKey(updates.phone) || updates.phone : null,
    updates.email !== undefined ? String(updates.email).trim().toLowerCase() : null,
    updates.countryInterest ?? null,
    updates.courseInterest ?? null,
    updates.intake ?? null,
    updates.budget ?? null,
    updates.status ?? null,
    updates.currentStage ?? null,
    updates.profileId ?? null,
    updates.folderName ?? null,
    updates.isEnrolled !== undefined ? (updates.isEnrolled ? 1 : 0) : null,
    row.id
  );
}

export function getTasksDb(): DatabaseSync {
  if (!tasksDbInstance) {
    fs.mkdirSync(CRM_SYSTEM_DB_DIR, { recursive: true });
    const dbPath = path.join(CRM_SYSTEM_DB_DIR, 'tasks.db');
    tasksDbInstance = new DatabaseSync(dbPath);
    tasksDbInstance.exec('PRAGMA journal_mode = DELETE;');
    tasksDbInstance.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        student_name TEXT NOT NULL,
        student_id TEXT,
        time TEXT NOT NULL,
        tag TEXT NOT NULL DEFAULT 'Upcoming',
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
  return tasksDbInstance;
}

export function listTasksFromDb(): CrmTaskRecord[] {
  const db = getTasksDb();
  const rows = db.prepare(`SELECT * FROM tasks ORDER BY created_at DESC`).all() as any[];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    studentName: r.student_name,
    studentId: r.student_id || undefined,
    time: r.time,
    tag: (r.tag as CrmTaskRecord['tag']) || 'Upcoming',
    completed: Boolean(r.completed),
    createdAt: r.created_at,
  }));
}

export function createTaskInDb(task: Omit<CrmTaskRecord, 'id'> & { id?: string }): CrmTaskRecord {
  const db = getTasksDb();
  const id = task.id || `task-${crypto.randomUUID()}`;
  db.prepare(`
    INSERT INTO tasks (id, title, student_name, student_id, time, tag, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    task.title,
    task.studentName,
    task.studentId || null,
    task.time,
    task.tag || 'Upcoming',
    task.completed ? 1 : 0
  );
  return {
    id,
    title: task.title,
    studentName: task.studentName,
    studentId: task.studentId,
    time: task.time,
    tag: task.tag || 'Upcoming',
    completed: Boolean(task.completed),
  };
}

export function toggleTaskInDb(taskId: string): CrmTaskRecord | null {
  const db = getTasksDb();
  const existing = db.prepare(`SELECT * FROM tasks WHERE id = ?`).get(taskId) as any;
  if (!existing) return null;
  const nextCompleted = existing.completed ? 0 : 1;
  db.prepare(`UPDATE tasks SET completed = ? WHERE id = ?`).run(nextCompleted, taskId);
  return {
    id: existing.id,
    title: existing.title,
    studentName: existing.student_name,
    studentId: existing.student_id || undefined,
    time: existing.time,
    tag: existing.tag,
    completed: Boolean(nextCompleted),
  };
}
