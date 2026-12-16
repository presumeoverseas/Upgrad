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
  dueDate?: string;
  assignedTo?: string;
  channel?: string;
  notes?: string;
  tag: 'Due Now' | 'Upcoming' | 'High Priority';
  completed: boolean;
  createdAt?: string;
}

export interface CrmChatMessageRecord {
  id: string;
  threadId: string;
  contactType: 'student' | 'counsellor' | 'group';
  contactName: string;
  senderName: string;
  senderRole: string;
  direction: 'outgoing' | 'incoming';
  channel: 'whatsapp' | 'email' | 'call_note';
  body: string;
  status: 'sent' | 'delivered' | 'read';
  createdAt: string;
}

let leadDbInstance: DatabaseSync | null = null;
let tasksDbInstance: DatabaseSync | null = null;
let commsDbInstance: DatabaseSync | null = null;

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
        due_date TEXT,
        assigned_to TEXT DEFAULT 'Neha Sharma',
        channel TEXT DEFAULT 'Follow-up',
        notes TEXT,
        tag TEXT NOT NULL DEFAULT 'Upcoming',
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    for (const alterSql of [
      "ALTER TABLE tasks ADD COLUMN student_id TEXT",
      "ALTER TABLE tasks ADD COLUMN due_date TEXT",
      "ALTER TABLE tasks ADD COLUMN assigned_to TEXT DEFAULT 'Neha Sharma'",
      "ALTER TABLE tasks ADD COLUMN channel TEXT DEFAULT 'Follow-up'",
      "ALTER TABLE tasks ADD COLUMN notes TEXT",
      "ALTER TABLE tasks ADD COLUMN tag TEXT DEFAULT 'Upcoming'",
    ]) {
      try {
        tasksDbInstance.exec(alterSql);
      } catch {
        // Column already exists
      }
    }

    const row = tasksDbInstance.prepare('SELECT COUNT(*) AS cnt FROM tasks').get() as { cnt: number };
    if (Number(row?.cnt || 0) === 0) {
      const todayIso = new Date().toISOString().slice(0, 10);
      const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const starterTasks = [
        {
          id: 'task-seed-1',
          title: 'Confirm Top-3 Italy Shortlist Preferences',
          student_name: 'Aarav Mehta',
          student_id: 'prof-demo-aarav-mehta',
          time: '11:30 AM',
          due_date: todayIso,
          assigned_to: 'Neha Sharma',
          channel: 'Call',
          notes: 'Review Politecnico di Milano & Bologna MSc CS syllabus before shortlisting lock.',
          tag: 'Due Now',
          completed: 0,
        },
        {
          id: 'task-seed-2',
          title: 'Collect Pending Signed LOR & SOP Revisions',
          student_name: 'Meera Krishnan',
          student_id: 'prof-demo-meera-krishnan',
          time: '02:00 PM',
          due_date: todayIso,
          assigned_to: 'Riya Malhotra',
          channel: 'WhatsApp',
          notes: '13/16 dossier documents verified; follow up on remaining academic attestation.',
          tag: 'High Priority',
          completed: 0,
        },
        {
          id: 'task-seed-3',
          title: 'Track Bocconi Unconditional Offer Deposit Deadline',
          student_name: 'Priya Kapoor',
          student_id: 'prof-demo-priya-kapoor',
          time: '04:00 PM',
          due_date: tomorrowIso,
          assigned_to: 'Utsav Sahu',
          channel: 'Document Review',
          notes: 'Confirm whether student finalizes Politecnico di Milano or Bocconi seat deposit.',
          tag: 'Upcoming',
          completed: 0,
        },
        {
          id: 'task-seed-4',
          title: 'Follow up on UNIBO Offer Letter Upload & Conditions',
          student_name: 'Ishita Sengupta',
          student_id: 'prof-demo-ishita-sengupta',
          time: '10:30 AM',
          due_date: tomorrowIso,
          assigned_to: 'Utsav Sahu',
          channel: 'WhatsApp',
          notes: 'Verify apostilled Bachelor degree timeline and upload official UNIBO PDF.',
          tag: 'High Priority',
          completed: 0,
        },
        {
          id: 'task-seed-5',
          title: 'Check Student Signature Status for Round-1 Shortlist',
          student_name: 'Siddharth Joshi',
          student_id: 'prof-demo-siddharth-joshi',
          time: '03:15 PM',
          due_date: tomorrowIso,
          assigned_to: 'Kabir Verma',
          channel: 'Call',
          notes: 'Student reviewing fee brackets for Bocconi vs University of Bologna.',
          tag: 'Upcoming',
          completed: 0,
        },
      ];
      const ins = tasksDbInstance.prepare(`
        INSERT INTO tasks (id, title, student_name, student_id, time, due_date, assigned_to, channel, notes, tag, completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of starterTasks) {
        ins.run(t.id, t.title, t.student_name, t.student_id, t.time, t.due_date, t.assigned_to, t.channel, t.notes, t.tag, t.completed);
      }
    }
  }
  return tasksDbInstance;
}

export function listTasksFromDb(): CrmTaskRecord[] {
  const db = getTasksDb();
  const rows = db.prepare(`SELECT * FROM tasks ORDER BY completed ASC, created_at DESC`).all() as any[];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    studentName: r.student_name,
    studentId: r.student_id || undefined,
    time: r.time,
    dueDate: r.due_date || undefined,
    assignedTo: r.assigned_to || 'Neha Sharma',
    channel: r.channel || 'Follow-up',
    notes: r.notes || undefined,
    tag: (r.tag as CrmTaskRecord['tag']) || 'Upcoming',
    completed: Boolean(r.completed),
    createdAt: r.created_at,
  }));
}

export function createTaskInDb(task: Omit<CrmTaskRecord, 'id'> & { id?: string }): CrmTaskRecord {
  const db = getTasksDb();
  const id = task.id || `task-${crypto.randomUUID()}`;
  const dueDate = task.dueDate || new Date().toISOString().slice(0, 10);
  const assignedTo = task.assignedTo || 'Neha Sharma';
  const channel = task.channel || 'Follow-up';
  db.prepare(`
    INSERT INTO tasks (id, title, student_name, student_id, time, due_date, assigned_to, channel, notes, tag, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    task.title,
    task.studentName,
    task.studentId || null,
    task.time,
    dueDate,
    assignedTo,
    channel,
    task.notes || null,
    task.tag || 'Upcoming',
    task.completed ? 1 : 0
  );
  return {
    id,
    title: task.title,
    studentName: task.studentName,
    studentId: task.studentId,
    time: task.time,
    dueDate,
    assignedTo,
    channel,
    notes: task.notes,
    tag: task.tag || 'Upcoming',
    completed: Boolean(task.completed),
    createdAt: new Date().toISOString(),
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
    dueDate: existing.due_date || undefined,
    assignedTo: existing.assigned_to || 'Neha Sharma',
    channel: existing.channel || 'Follow-up',
    notes: existing.notes || undefined,
    tag: existing.tag,
    completed: Boolean(nextCompleted),
    createdAt: existing.created_at,
  };
}

export function updateTaskInDb(
  taskId: string,
  updates: Partial<Pick<CrmTaskRecord, 'title' | 'time' | 'dueDate' | 'assignedTo' | 'channel' | 'tag' | 'notes' | 'completed'>>
): CrmTaskRecord | null {
  const db = getTasksDb();
  const existing = db.prepare(`SELECT * FROM tasks WHERE id = ?`).get(taskId) as any;
  if (!existing) return null;
  db.prepare(`
    UPDATE tasks SET
      title = COALESCE(?, title),
      time = COALESCE(?, time),
      due_date = COALESCE(?, due_date),
      assigned_to = COALESCE(?, assigned_to),
      channel = COALESCE(?, channel),
      tag = COALESCE(?, tag),
      notes = COALESCE(?, notes),
      completed = COALESCE(?, completed)
    WHERE id = ?
  `).run(
    updates.title ?? null,
    updates.time ?? null,
    updates.dueDate ?? null,
    updates.assignedTo ?? null,
    updates.channel ?? null,
    updates.tag ?? null,
    updates.notes ?? null,
    updates.completed !== undefined ? (updates.completed ? 1 : 0) : null,
    taskId
  );
  return listTasksFromDb().find((t) => t.id === taskId) || null;
}

export function deleteTaskInDb(taskId: string): boolean {
  const db = getTasksDb();
  const res = db.prepare(`DELETE FROM tasks WHERE id = ?`).run(taskId);
  return Number(res.changes || 0) > 0;
}

export function getCommunicationsDb(): DatabaseSync {
  if (!commsDbInstance) {
    fs.mkdirSync(CRM_SYSTEM_DB_DIR, { recursive: true });
    const dbPath = path.join(CRM_SYSTEM_DB_DIR, 'communications.db');
    commsDbInstance = new DatabaseSync(dbPath);
    commsDbInstance.exec('PRAGMA journal_mode = DELETE;');
    commsDbInstance.exec(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        thread_id TEXT NOT NULL,
        contact_type TEXT NOT NULL DEFAULT 'student',
        contact_name TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        sender_role TEXT NOT NULL DEFAULT 'staff',
        direction TEXT NOT NULL DEFAULT 'outgoing',
        channel TEXT NOT NULL DEFAULT 'whatsapp',
        body TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'read',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_chat_thread ON chat_messages(thread_id, created_at);
    `);

    const countRow = commsDbInstance.prepare('SELECT COUNT(*) AS cnt FROM chat_messages').get() as { cnt: number };
    if (Number(countRow?.cnt || 0) === 0) {
      const now = Date.now();
      const ts = (minsAgo: number) =>
        new Date(now - minsAgo * 60000).toISOString().replace('T', ' ').slice(0, 19);

      const seeds: Array<{
        threadId: string;
        contactType: 'student' | 'counsellor';
        contactName: string;
        senderName: string;
        senderRole: string;
        direction: 'outgoing' | 'incoming';
        body: string;
        minsAgo: number;
      }> = [
        {
          threadId: 'prof-demo-aarav-mehta',
          contactType: 'student',
          contactName: 'Aarav Mehta',
          senderName: 'Neha Sharma',
          senderRole: 'counsellor',
          direction: 'outgoing',
          body: 'Hi Aarav! We have curated 3 top Italian Computer Science universities for Sept 2027 (Politecnico di Milano, Bologna & Padua). Please review and confirm your preferences.',
          minsAgo: 210,
        },
        {
          threadId: 'prof-demo-aarav-mehta',
          contactType: 'student',
          contactName: 'Aarav Mehta',
          senderName: 'Aarav Mehta',
          senderRole: 'student',
          direction: 'incoming',
          body: 'Thanks Neha ma’am! Checked Politecnico di Milano and Bologna syllabus—both look great. I will share my updated CV tonight.',
          minsAgo: 185,
        },
        {
          threadId: 'prof-demo-priya-kapoor',
          contactType: 'student',
          contactName: 'Priya Kapoor',
          senderName: 'Utsav Sahu',
          senderRole: 'counsellor',
          direction: 'outgoing',
          body: 'Congratulations Priya! Both Politecnico di Milano & Bocconi University offers are now recorded in your portal. Do you have your signed choice ready for seat confirmation?',
          minsAgo: 140,
        },
        {
          threadId: 'prof-demo-priya-kapoor',
          contactType: 'student',
          contactName: 'Priya Kapoor',
          senderName: 'Priya Kapoor',
          senderRole: 'student',
          direction: 'incoming',
          body: 'Thank you so much Utsav sir! Leaning strongly towards Politecnico di Milano with the merit scholarship consideration. Calling parents tonight to finalize.',
          minsAgo: 112,
        },
        {
          threadId: 'prof-demo-ishita-sengupta',
          contactType: 'student',
          contactName: 'Ishita Sengupta',
          senderName: 'Ishita Sengupta',
          senderRole: 'student',
          direction: 'incoming',
          body: 'Hi Utsav, received the conditional acceptance mail from University of Bologna! Where should I upload the offer PDF?',
          minsAgo: 95,
        },
        {
          threadId: 'prof-demo-ishita-sengupta',
          contactType: 'student',
          contactName: 'Ishita Sengupta',
          senderName: 'Utsav Sahu',
          senderRole: 'counsellor',
          direction: 'outgoing',
          body: 'Awesome news Ishita! Our team has unlocked Offer Letter Received on your profile—send the PDF here on WhatsApp and we will attach it directly to your portal.',
          minsAgo: 78,
        },
        {
          threadId: 'prof-demo-meera-krishnan',
          contactType: 'student',
          contactName: 'Meera Krishnan',
          senderName: 'Riya Malhotra',
          senderRole: 'counsellor',
          direction: 'outgoing',
          body: 'Hi Meera, 13 of 16 dossier documents are verified. Please share your remaining attested transcript seal before Friday so we can start University of Milan & Padua submissions.',
          minsAgo: 64,
        },
        {
          threadId: 'prof-demo-rohan-shetty',
          contactType: 'student',
          contactName: 'Rohan Shetty',
          senderName: 'Rohan Shetty',
          senderRole: 'student',
          direction: 'incoming',
          body: 'Hi Utsav sir, any update on Politecnico di Milano AI & Robotics status?',
          minsAgo: 52,
        },
        {
          threadId: 'prof-demo-devansh-patel',
          contactType: 'student',
          contactName: 'Devansh Patel',
          senderName: 'Neha Sharma',
          senderRole: 'counsellor',
          direction: 'outgoing',
          body: 'Hi Devansh, Politecnico di Torino is currently Under Review and University of Genoa is Submitted cleanly. We will alert you as soon as the review committee responds.',
          minsAgo: 40,
        },
        {
          threadId: 'counsellor:Neha Sharma',
          contactType: 'counsellor',
          contactName: 'Neha Sharma',
          senderName: 'Neha Sharma',
          senderRole: 'counsellor',
          direction: 'incoming',
          body: 'Aarav Mehta & Devansh Patel dossiers are up to date. Devansh’s PoliTo portfolio check went through cleanly.',
          minsAgo: 35,
        },
        {
          threadId: 'counsellor:Utsav Sahu',
          contactType: 'counsellor',
          contactName: 'Utsav Sahu',
          senderName: 'Utsav Sahu',
          senderRole: 'counsellor',
          direction: 'incoming',
          body: 'Following up with Priya Kapoor & Ishita Sengupta on their Italy deposit timelines this afternoon.',
          minsAgo: 28,
        },
        {
          threadId: 'counsellor:Riya Malhotra',
          contactType: 'counsellor',
          contactName: 'Riya Malhotra',
          senderName: 'Riya Malhotra',
          senderRole: 'counsellor',
          direction: 'incoming',
          body: 'Sneha Kulkarni shortlist review call scheduled; Meera Krishnan waiting for 3 final documents.',
          minsAgo: 18,
        },
        {
          threadId: 'counsellor:Kabir Verma',
          contactType: 'counsellor',
          contactName: 'Kabir Verma',
          senderName: 'Kabir Verma',
          senderRole: 'counsellor',
          direction: 'incoming',
          body: 'Vikram Nair finalized Politecnico di Torino! Siddharth Joshi reviewing Bocconi agreement.',
          minsAgo: 12,
        },
      ];

      const ins = commsDbInstance.prepare(`
        INSERT INTO chat_messages (
          id, thread_id, contact_type, contact_name, sender_name, sender_role, direction, channel, body, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'whatsapp', ?, ?, ?)
      `);
      for (const m of seeds) {
        ins.run(
          `msg-${crypto.randomUUID()}`,
          m.threadId,
          m.contactType,
          m.contactName,
          m.senderName,
          m.senderRole,
          m.direction,
          m.body,
          m.direction === 'incoming' ? 'delivered' : 'read',
          ts(m.minsAgo)
        );
      }
    }
  }
  return commsDbInstance;
}

export function listMessagesFromDb(threadId?: string): CrmChatMessageRecord[] {
  const db = getCommunicationsDb();
  const rows = (threadId
    ? db.prepare(`SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC, rowid ASC`).all(threadId)
    : db.prepare(`SELECT * FROM chat_messages ORDER BY created_at ASC, rowid ASC`).all()) as any[];
  return rows.map((r) => ({
    id: r.id,
    threadId: r.thread_id,
    contactType: (r.contact_type as CrmChatMessageRecord['contactType']) || 'student',
    contactName: r.contact_name,
    senderName: r.sender_name,
    senderRole: r.sender_role,
    direction: (r.direction as CrmChatMessageRecord['direction']) || 'outgoing',
    channel: (r.channel as CrmChatMessageRecord['channel']) || 'whatsapp',
    body: r.body,
    status: (r.status as CrmChatMessageRecord['status']) || 'read',
    createdAt: r.created_at,
  }));
}

export function createMessageInDb(
  input: Omit<CrmChatMessageRecord, 'id' | 'createdAt' | 'status'> & { status?: CrmChatMessageRecord['status'] }
): CrmChatMessageRecord {
  const db = getCommunicationsDb();
  const id = `msg-${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const status: CrmChatMessageRecord['status'] = input.status || 'read';
  db.prepare(`
    INSERT INTO chat_messages (
      id, thread_id, contact_type, contact_name, sender_name, sender_role, direction, channel, body, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.threadId,
    input.contactType,
    input.contactName,
    input.senderName,
    input.senderRole,
    input.direction,
    input.channel || 'whatsapp',
    input.body,
    status,
    createdAt
  );
  return {
    id,
    threadId: input.threadId,
    contactType: input.contactType,
    contactName: input.contactName,
    senderName: input.senderName,
    senderRole: input.senderRole,
    direction: input.direction,
    channel: input.channel || 'whatsapp',
    body: input.body,
    status,
    createdAt,
  };
}

export function markThreadReadInDb(threadId: string): void {
  const db = getCommunicationsDb();
  db.prepare(`UPDATE chat_messages SET status = 'read' WHERE thread_id = ? AND direction = 'incoming'`).run(
    threadId
  );
}
