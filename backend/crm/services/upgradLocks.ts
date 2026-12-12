import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CRM_SYSTEM_DB_DIR } from '../config/dataDir';

export const UPGRAD_PORTAL_SECTIONS: Record<string, { title: string; stage: number }> = {
  enrolled: { title: 'My Students (Enrolled)', stage: 1 },
  shortlisting: { title: 'University Shortlisting', stage: 2 },
  student_approval: { title: 'Profile Approval', stage: 3 },
  documentation: { title: 'Documentation', stage: 4 },
  applications: { title: 'Applications', stage: 5 },
  offer_letters: { title: 'Offer Letter Received', stage: 6 },
  final_university: { title: 'Final University', stage: 7 },
};

export type UpgradSectionKey = keyof typeof UPGRAD_PORTAL_SECTIONS;

export interface UpgradSectionLockState {
  key: string;
  title: string;
  stage: number;
  locked: boolean;
  unlocked: boolean;
  updated_at: string | null;
  updated_by: string | null;
  request: {
    id: string;
    reason: string;
    status: string;
    requested_at: string;
    requested_by: string;
    requested_role: string;
  } | null;
  last_request: {
    id: string;
    reason: string;
    status: string;
    requested_at: string;
    requested_by: string;
    reviewed_at?: string | null;
    reviewed_by?: string | null;
    review_reason?: string | null;
  } | null;
}

export class UpgradLockError extends Error {
  status = 423;
}

export const HISTORY_DB_PATH = path.join(CRM_SYSTEM_DB_DIR, 'history.db');

export function getHistoryDb(): DatabaseSync {
  fs.mkdirSync(CRM_SYSTEM_DB_DIR, { recursive: true });
  const connection = new DatabaseSync(HISTORY_DB_PATH);
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = DELETE;
    CREATE TABLE IF NOT EXISTS upgrad_section_locks (
      profile_id TEXT NOT NULL,
      section TEXT NOT NULL,
      unlocked INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT,
      updated_by TEXT,
      PRIMARY KEY(profile_id, section)
    );
    CREATE TABLE IF NOT EXISTS profile_unlock_requests (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      student_name TEXT,
      student_code TEXT,
      section TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      requested_at TEXT NOT NULL,
      requested_by TEXT NOT NULL,
      requested_role TEXT NOT NULL,
      reviewed_at TEXT,
      reviewed_by TEXT,
      review_reason TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_pending_section_unlock
      ON profile_unlock_requests(profile_id, section) WHERE status = 'pending';
    CREATE TABLE IF NOT EXISTS profile_audit (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      entity_code TEXT,
      student_name TEXT,
      action TEXT NOT NULL,
      field TEXT,
      old_value TEXT,
      new_value TEXT,
      actor_name TEXT,
      actor_email TEXT,
      actor_role TEXT,
      portal TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  return connection;
}

export function logUpgradAudit(entry: {
  entityId: string;
  entityCode?: string | null;
  studentName?: string | null;
  action: string;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  portal?: string | null;
}): void {
  const db = getHistoryDb();
  try {
    db.prepare(
      `INSERT INTO profile_audit
        (id, entity_type, entity_id, entity_code, student_name, action, field, old_value, new_value, actor_name, actor_email, actor_role, portal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      'student-profile',
      entry.entityId,
      entry.entityCode ?? null,
      entry.studentName ?? null,
      entry.action,
      entry.field ?? null,
      entry.oldValue ?? null,
      entry.newValue ?? null,
      entry.actorName || 'upGrad Monitor',
      entry.actorEmail ?? null,
      entry.actorRole || 'upgrad',
      entry.portal || 'upGrad Monitoring Portal'
    );
  } finally {
    db.close();
  }
}

export function readUpgradSectionLocks(profileId: string): Record<string, UpgradSectionLockState> {
  const db = getHistoryDb();
  try {
    const rows = db
      .prepare('SELECT * FROM upgrad_section_locks WHERE profile_id = ?')
      .all(profileId) as any[];
    const requests = db
      .prepare(
        "SELECT * FROM profile_unlock_requests WHERE profile_id = ? AND section LIKE 'upgrad:%' ORDER BY requested_at DESC"
      )
      .all(profileId) as any[];

    return Object.fromEntries(
      Object.entries(UPGRAD_PORTAL_SECTIONS).map(([key, def]) => {
        const row = rows.find((r) => r.section === key);
        const reqKey = `upgrad:${key}`;
        const unlocked = Boolean(row?.unlocked);
        return [
          key,
          {
            key,
            title: def.title,
            stage: def.stage,
            locked: !unlocked,
            unlocked,
            updated_at: row?.updated_at || null,
            updated_by: row?.updated_by || null,
            request: requests.find((r) => r.section === reqKey && r.status === 'pending') || null,
            last_request: requests.find((r) => r.section === reqKey) || null,
          },
        ];
      })
    );
  } finally {
    db.close();
  }
}

export function isUpgradSectionUnlocked(profileId: string, section: string): boolean {
  if (!UPGRAD_PORTAL_SECTIONS[section]) return false;
  const locks = readUpgradSectionLocks(profileId);
  return Boolean(locks[section]?.unlocked);
}

export function assertUpgradSectionUnlocked(profileId: string, section: string): void {
  const def = UPGRAD_PORTAL_SECTIONS[section];
  if (!def) {
    throw Object.assign(new Error(`Unknown upGrad portal section: ${section}`), { status: 400 });
  }
  if (!isUpgradSectionUnlocked(profileId, section)) {
    throw new UpgradLockError(
      `${def.title} is locked for monitoring. Click "Request Edit" to ask an Admin in Presume+CRM to unlock this section.`
    );
  }
}

export function requestUpgradSectionUnlock(
  profile: { id: string; student_id?: string; name: string },
  section: string,
  reason: string,
  actor: { name?: string; email?: string; role?: string }
): Record<string, UpgradSectionLockState> {
  if (!UPGRAD_PORTAL_SECTIONS[section]) {
    throw Object.assign(new Error('Unknown upGrad portal section.'), { status: 400 });
  }
  const cleanReason = String(reason || '').trim();
  if (!cleanReason || cleanReason.length > 1000) {
    throw Object.assign(
      new Error('Please explain what edit is needed (up to 1000 characters).'),
      { status: 400 }
    );
  }

  const db = getHistoryDb();
  let committed = false;
  try {
    db.exec('BEGIN IMMEDIATE');
    const row = db
      .prepare('SELECT unlocked FROM upgrad_section_locks WHERE profile_id = ? AND section = ?')
      .get(profile.id, section) as { unlocked?: number } | undefined;
    if (row?.unlocked) {
      throw Object.assign(new Error('This section is already unlocked for editing.'), {
        status: 409,
      });
    }
    const reqKey = `upgrad:${section}`;
    const existingPending = db
      .prepare(
        "SELECT id FROM profile_unlock_requests WHERE profile_id = ? AND section = ? AND status = 'pending'"
      )
      .get(profile.id, reqKey);
    const now = new Date().toISOString();
    if (!existingPending) {
      db.prepare(
        `INSERT INTO profile_unlock_requests
          (id, profile_id, student_name, student_code, section, reason, requested_at, requested_by, requested_role)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        profile.id,
        profile.name,
        profile.student_id || profile.id,
        reqKey,
        cleanReason,
        now,
        actor.name || 'upGrad Monitor',
        actor.role || 'upgrad'
      );
      db.prepare(
        `INSERT INTO profile_audit
          (id, entity_type, entity_id, entity_code, student_name, action, field, new_value, actor_name, actor_email, actor_role, portal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        'student-profile',
        profile.id,
        profile.student_id || profile.id,
        profile.name,
        'upgrad_unlock_requested',
        reqKey,
        cleanReason,
        actor.name || 'upGrad Monitor',
        actor.email || null,
        actor.role || 'upgrad',
        'upGrad Monitoring Portal'
      );
    }
    db.exec('COMMIT');
    committed = true;
  } catch (err) {
    if (!committed) {
      try {
        db.exec('ROLLBACK');
      } catch {}
    }
    throw err;
  } finally {
    db.close();
  }
  return readUpgradSectionLocks(profile.id);
}
