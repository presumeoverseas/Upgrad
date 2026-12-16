import '../config/env.cjs';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  CRM_DATA_DIR,
  CRM_PRISMA_DB_PATH,
  CRM_STORAGE_DIR,
  CRM_STUDENT_PROFILE_DIR,
  CRM_SYSTEM_DB_DIR,
  PRESUME_DATA_DIR,
  WEBSITE_USERS_DB_PATH,
} from './config/dataDir';
import {
  addCommonTimelineActivity,
  createUpgradCommonProfile,
  deleteApplicationRow,
  deleteCommonOfficialDocument,
  deleteShortlistRow,
  getAllUpgradCommonProfiles,
  getUpgradActivityHistory,
  getUpgradCommonProfileById,
  getUpgradFinanceBatchesFromDisk,
  listUpgradBatchesFromDisk,
  listUpgradCounsellorsFromDisk,
  mapCommonProfileToFrontendStudent,
  readCommonStudentLoginDetails,
  resolveStudentStoredFile,
  saveCommonStudentLoginDetails,
  updateCommonProfileSection,
  updateStudentFollowUpOnDisk,
  uploadCommonOfficialDocument,
  uploadCommonStudentDocument,
} from './db/commonProfileStore';
import { validateDocumentationDetails } from './db/documentationFields';
import {
  createMessageInDb,
  createTaskInDb,
  deleteTaskInDb,
  listMessagesFromDb,
  listTasksFromDb,
  markThreadReadInDb,
  toggleTaskInDb,
  updateTaskInDb,
} from './db/crmLeadDb';
import {
  assertUpgradSectionUnlocked,
  readUpgradSectionLocks,
  requestUpgradSectionUnlock,
  UPGRAD_PORTAL_SECTIONS,
} from './services/upgradLocks';
import { cleanText, validateEmailFormat, validateTenDigitPhone } from './utils/validation';

const require = createRequire(import.meta.url);
const websiteAuthRouter = require('../website/routes/auth.js');

const app = express();
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

function requireBridgeSecret(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.CRM_BRIDGE_SECRET || '';
  const provided = String(req.headers['x-crm-bridge-secret'] || '');
  if (!expected || !provided) {
    return res.status(401).json({ success: false, error: 'Unauthorized bridge request' });
  }
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, error: 'Invalid bridge secret' });
  }
  next();
}

function inferUpgradSection(rawSection: string, requested?: string): string {
  if (requested && UPGRAD_PORTAL_SECTIONS[requested]) return requested;
  const s = rawSection.toLowerCase();
  if (s === 'shortlists' || s === 'shortlist') return 'shortlisting';
  if (s === 'approval' || s === 'payment' || s === 'agreement') return 'student_approval';
  if (
    s === 'documents' ||
    s === 'document' ||
    s === 'academic' ||
    s === 'test_scores' ||
    s === 'tests' ||
    s === 'test' ||
    s === 'login_details'
  ) {
    return 'documentation';
  }
  if (s === 'applications' || s === 'application') return 'applications';
  if (s === 'offers' || s === 'offer' || s === 'offer-letters') return 'offer_letters';
  if (s === 'final-university' || s === 'final_university') return 'final_university';
  if (s === 'enrolled') return 'enrolled';
  return 'documentation';
}

function extractActor(req: Request): { name: string; email?: string; role: string } {
  const actor = req.body?._actor || req.body?.actor || {};
  return {
    name: String(actor.name || req.body?.actorName || 'upGrad Monitor'),
    email: actor.email ? String(actor.email) : undefined,
    role: String(actor.role || req.body?.actorRole || 'upgrad'),
  };
}

// Website auth routes (/api/website/auth/signup)
app.use('/api/website/auth', websiteAuthRouter);

// Health & portal config endpoint (never expose raw server filesystem paths)
app.get('/api/crm/config', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'connected',
      mode: 'upgrad-monitoring',
    },
  });
});

// ---------------------------------------------------------------------------
// Shared Presume+CRM upGrad Profiles & Monitoring Lock Endpoints
// ---------------------------------------------------------------------------

app.get('/api/crm/upgrad-batches', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: listUpgradBatchesFromDisk() });
});

app.get('/api/crm/counsellors', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: listUpgradCounsellorsFromDisk() });
});

app.get('/api/crm/upgrad/batches', (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: getUpgradFinanceBatchesFromDisk() });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || 'Could not load upGrad batches' });
  }
});

app.use('/api/crm/upgrad/batches', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  return res.status(403).json({
    success: false,
    error: 'Finance & Payments edits are disabled in this portal.',
  });
});

app.get('/api/crm/common-profiles', (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const profiles = getAllUpgradCommonProfiles();
    res.json({ success: true, count: profiles.length, data: profiles });
  } catch (error: any) {
    console.error('[GET /api/crm/common-profiles ERROR]', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to load profiles' });
  }
});

app.get('/api/crm/activity-history', (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const limitRaw = Number(req.query?.limit || 150);
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 500) : 150;
    const data = getUpgradActivityHistory(limit);
    res.json({ success: true, count: data.length, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || 'Failed to load activity history' });
  }
});

app.get('/api/crm/common-profiles/:id', (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'upGrad student profile not found' });
    }
    res.json({ success: true, data: profile });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.get('/api/crm/common-profiles/:id/locks', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const profile = getUpgradCommonProfileById(String(req.params.id || ''));
  if (!profile) {
    return res.status(404).json({ success: false, error: 'Student profile not found' });
  }
  res.json({ success: true, data: readUpgradSectionLocks(profile.id) });
});

app.post('/api/crm/common-profiles/:id/locks/:section/request-unlock', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }
    const section = String(req.params.section || '');
    const reason = String(req.body?.reason || '');
    const actor = extractActor(req);
    const locks = requestUpgradSectionUnlock(profile, section, reason, actor);
    res.json({ success: true, data: locks });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.get('/api/crm/common-profiles/:id/login-details', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const profile = getUpgradCommonProfileById(String(req.params.id || ''));
  if (!profile) {
    return res.status(404).json({ success: false, error: 'Student profile not found' });
  }
  res.json({ success: true, data: readCommonStudentLoginDetails(profile.id) });
});

app.put('/api/crm/common-profiles/:id/login-details', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }
    assertUpgradSectionUnlocked(profile.id, 'documentation');
    const data = req.body || {};
    const fields = ['login_email', 'email_password', 'recovery_email', 'recovery_email_password', 'login_mobile'];
    if (
      !data ||
      Array.isArray(data) ||
      fields.some((f) => data[f] != null && (typeof data[f] !== 'string' || data[f].length > 256))
    ) {
      return res.status(400).json({ success: false, error: 'Invalid login details.' });
    }
    for (const field of ['login_email', 'recovery_email']) {
      if (data[field] && validateEmailFormat(data[field])) {
        return res.status(400).json({ success: false, error: 'Enter a valid email address.' });
      }
    }
    if (data.login_mobile && validateTenDigitPhone(data.login_mobile)) {
      return res.status(400).json({ success: false, error: 'Mobile number must contain 10 digits.' });
    }
    const actor = extractActor(req);
    const saved = saveCommonStudentLoginDetails(profile.id, data, actor.name);
    res.json({ success: true, data: saved });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.put('/api/crm/common-profiles/:id/section/:section', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }
    const section = String(req.params.section || '');
    const data = req.body?.data || req.body || {};
    const upgradSection = inferUpgradSection(section, req.body?.upgradSection);
    assertUpgradSectionUnlocked(profile.id, upgradSection);

    if (section.toLowerCase() === 'profile' || section.toLowerCase() === 'academic') {
      const validationErr = validateDocumentationDetails(
        section.toLowerCase(),
        data,
        section.toLowerCase() === 'academic' ? profile.academic || {} : profile
      );
      if (validationErr) {
        return res.status(400).json({ success: false, error: validationErr });
      }
    }

    const actor = extractActor(req);
    const updated = updateCommonProfileSection(profile.id, section, data, actor, {
      unlockedSection: upgradSection,
    });
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.post('/api/crm/common-profiles/:id/documents/upload', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }
    assertUpgradSectionUnlocked(profile.id, 'documentation');
    const actor = extractActor(req);
    const updated = uploadCommonStudentDocument(profile.id, req.body || {}, actor.name);
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.post('/api/crm/common-profiles/:id/official-documents', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }
    const rawRequested = String(req.body?.upgradSection || 'applications');
    const upgradSection = UPGRAD_PORTAL_SECTIONS[rawRequested] ? rawRequested : 'applications';
    assertUpgradSectionUnlocked(profile.id, upgradSection);
    const actor = extractActor(req);
    const updated = uploadCommonOfficialDocument(profile.id, req.body || {}, actor.name);
    res.status(201).json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.delete('/api/crm/common-profiles/:id/shortlists/:shortlistId', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) return res.status(404).json({ success: false, error: 'Student profile not found' });
    assertUpgradSectionUnlocked(profile.id, 'shortlisting');
    const updated = deleteShortlistRow(profile.id, String(req.params.shortlistId || ''));
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.delete('/api/crm/common-profiles/:id/applications/:appId', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) return res.status(404).json({ success: false, error: 'Student profile not found' });
    assertUpgradSectionUnlocked(profile.id, 'applications');
    const updated = deleteApplicationRow(profile.id, String(req.params.appId || ''));
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.delete('/api/crm/common-profiles/:id/official-documents/:docId', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) return res.status(404).json({ success: false, error: 'Student profile not found' });
    const rawRequested = String(req.query?.upgradSection || req.body?.upgradSection || 'applications');
    const upgradSection = UPGRAD_PORTAL_SECTIONS[rawRequested] ? rawRequested : 'applications';
    assertUpgradSectionUnlocked(profile.id, upgradSection);
    const updated = deleteCommonOfficialDocument(profile.id, String(req.params.docId || ''));
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

app.post('/api/crm/common-profiles/:id/timeline', (req, res) => {
  try {
    const profile = getUpgradCommonProfileById(String(req.params.id || ''));
    if (!profile) return res.status(404).json({ success: false, error: 'Student profile not found' });
    const upgradSection = req.body?.upgradSection;
    if (upgradSection) {
      assertUpgradSectionUnlocked(profile.id, upgradSection);
    } else {
      const locks = readUpgradSectionLocks(profile.id);
      if (!Object.values(locks).some((l) => l.unlocked)) {
        return res.status(423).json({
          success: false,
          error: 'Profile is locked for monitoring. Request an Admin unlock to make edits.',
        });
      }
    }
    const actor = extractActor(req);
    const updated = addCommonTimelineActivity(
      profile.id,
      String(req.body?.action || 'Update'),
      String(req.body?.details || ''),
      actor.name,
      actor.role
    );
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(error.status || 500).json({ success: false, error: error.message });
  }
});

// Serve uploaded student documents, official documents, and portal avatars
function serveStoredFile(kind: 'documents' | 'officialDocuments') {
  return (req: Request, res: Response) => {
    const filePath = resolveStudentStoredFile(
      String(req.params.id || ''),
      kind,
      String(req.params.fileName || '')
    );
    if (!filePath) return res.status(404).json({ error: 'File not found' });
    if (req.query.download === '1') {
      const dlName = path.basename(String(req.query.name || req.params.fileName || 'document'));
      return res.download(filePath, dlName);
    }
    return res.sendFile(filePath);
  };
}

app.get('/api/crm/student-profiles/:id/documents/file/:fileName', serveStoredFile('documents'));
app.get('/crm-api/api/student-profiles/:id/documents/file/:fileName', serveStoredFile('documents'));
app.get('/api/crm/student-profiles/:id/official-documents/file/:fileName', serveStoredFile('officialDocuments'));
app.get('/crm-api/api/student-profiles/:id/official-documents/file/:fileName', serveStoredFile('officialDocuments'));

const portalAvatarsDir = path.join(CRM_STORAGE_DIR, 'portal-avatars');
if (fs.existsSync(portalAvatarsDir)) {
  app.use('/crm-api/api/portal-avatars', express.static(portalAvatarsDir, { maxAge: '1d' }));
  app.use('/api/crm/portal-avatars', express.static(portalAvatarsDir, { maxAge: '1d' }));
}

// ---------------------------------------------------------------------------
// Legacy /api/crm/students endpoints (kept synced with PresumeData upGrad profiles)
// ---------------------------------------------------------------------------

app.get('/api/crm/students', (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const students = getAllUpgradCommonProfiles().map(mapCommonProfileToFrontendStudent);
    const tasks = listTasksFromDb();
    res.json({ success: true, data: students, tasks });
  } catch (error: any) {
    console.error('[GET /api/crm/students ERROR]', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to load students' });
  }
});

app.post('/api/crm/students', (req, res) => {
  try {
    const body = req.body || {};
    const operatorName = cleanText(body.operatorName, 80) || 'CRM Lead';
    const createdProfile = createUpgradCommonProfile(body, operatorName);
    const frontendStudent = mapCommonProfileToFrontendStudent(createdProfile);
    res.status(201).json({
      success: true,
      data: frontendStudent,
      profile: createdProfile,
    });
  } catch (error: any) {
    console.error('[POST /api/crm/students ERROR]', error);
    const status = /already exists|required/i.test(String(error?.message || '')) ? 400 : 500;
    res.status(status).json({
      success: false,
      error: error?.message || 'Could not create student profile.',
    });
  }
});

app.post('/api/bridge/resolve-or-create', requireBridgeSecret, (_req, res) => {
  res.status(403).json({
    success: false,
    error: 'Profile creation via bridge is handled by Presume+CRM.',
  });
});

const rejectLockedLegacyMutation = (_req: Request, res: Response) => {
  res.status(423).json({
    success: false,
    error: 'Direct profile mutations are locked in the upGrad monitoring portal. Use Request Edit in the corresponding section.',
  });
};

app.put('/api/crm/students/:id', rejectLockedLegacyMutation);
app.patch('/api/crm/students/:id', rejectLockedLegacyMutation);

// Tasks endpoints (linked with student follow-ups on disk)
app.get('/api/crm/tasks', (_req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: listTasksFromDb() });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/crm/tasks', (req, res) => {
  try {
    const {
      title,
      studentName,
      studentId,
      time,
      dueDate,
      assignedTo,
      channel,
      notes,
      tag,
      updateFollowUp,
    } = req.body || {};
    const cleanTitle = cleanText(title, 200);
    if (!cleanTitle) {
      return res.status(400).json({ success: false, error: 'Task title is required.' });
    }
    const cleanStudentId = cleanText(studentId, 80) || undefined;
    const cleanDueDate = cleanText(dueDate, 30) || new Date().toISOString().slice(0, 10);
    const created = createTaskInDb({
      title: cleanTitle,
      studentName: cleanText(studentName, 80) || 'General',
      studentId: cleanStudentId,
      time: cleanText(time, 40) || '11:00 AM',
      dueDate: cleanDueDate,
      assignedTo: cleanText(assignedTo, 80) || 'Neha Sharma',
      channel: cleanText(channel, 40) || 'Follow-up',
      notes: cleanText(notes, 400) || undefined,
      tag: tag || 'Upcoming',
      completed: false,
    });
    if (updateFollowUp !== false && cleanStudentId && cleanDueDate) {
      try {
        updateStudentFollowUpOnDisk(
          cleanStudentId,
          cleanDueDate,
          `${cleanTitle} (${created.time})`,
          created.assignedTo || 'CRM Lead'
        );
      } catch {}
    }
    res.status(201).json({ success: true, data: created });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/crm/tasks/:id/toggle', (req, res) => {
  try {
    const updated = toggleTaskInDb(String(req.params.id || ''));
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/crm/tasks/:id', (req, res) => {
  try {
    const updated = updateTaskInDb(String(req.params.id || ''), req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/crm/tasks/:id', (req, res) => {
  try {
    const deleted = deleteTaskInDb(String(req.params.id || ''));
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// WhatsApp-style Communications endpoints (persisted to communications.db + student timeline)
app.get('/api/crm/communications', (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const threadId = cleanText(req.query.threadId, 120) || undefined;
    res.json({ success: true, data: listMessagesFromDb(threadId) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/crm/communications', (req, res) => {
  try {
    const {
      threadId,
      contactType,
      contactName,
      senderName,
      senderRole,
      direction,
      channel,
      body,
    } = req.body || {};
    const cleanThreadId = cleanText(threadId, 120);
    const cleanBody = cleanText(body, 2000);
    if (!cleanThreadId || !cleanBody) {
      return res.status(400).json({ success: false, error: 'threadId and message body are required.' });
    }
    const created = createMessageInDb({
      threadId: cleanThreadId,
      contactType: contactType === 'counsellor' || contactType === 'group' ? contactType : 'student',
      contactName: cleanText(contactName, 100) || cleanThreadId,
      senderName: cleanText(senderName, 80) || 'CRM Lead',
      senderRole: cleanText(senderRole, 40) || 'staff',
      direction: direction === 'incoming' ? 'incoming' : 'outgoing',
      channel: channel === 'email' || channel === 'call_note' ? channel : 'whatsapp',
      body: cleanBody,
    });

    if (created.contactType === 'student') {
      try {
        addCommonTimelineActivity(
          cleanThreadId,
          `${created.channel === 'email' ? 'Email Sent' : created.channel === 'call_note' ? 'Call Follow-up Logged' : 'WhatsApp Message Sent'}`,
          cleanBody.slice(0, 180),
          created.senderName
        );
      } catch {}
    }

    res.status(201).json({ success: true, data: created });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/crm/communications/:threadId/read', (req, res) => {
  try {
    const threadId = decodeURIComponent(String(req.params.threadId || ''));
    if (threadId) markThreadReadInDb(threadId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Serve built Vite SPA in production when dist/ exists
const __crmFilename = fileURLToPath(import.meta.url);
const __crmDirname = path.dirname(__crmFilename);
const distDir = path.resolve(__crmDirname, '../../dist');
const distIndexHtml = path.join(distDir, 'index.html');

if (fs.existsSync(distIndexHtml)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (
      (req.method !== 'GET' && req.method !== 'HEAD') ||
      req.path.startsWith('/api/') ||
      req.path === '/api' ||
      req.path.startsWith('/crm-api/') ||
      req.path === '/crm-api'
    ) {
      return next();
    }
    return res.sendFile(distIndexHtml);
  });
}

const port = Number(process.env.CRM_API_PORT || process.env.PORT || 5175);
app.listen(port, '0.0.0.0', () => {
  console.log(`✅ upGrad Monitoring Backend listening on http://0.0.0.0:${port}`);
  console.log(`📁 upGrad profiles dir : ${CRM_STUDENT_PROFILE_DIR}`);
  console.log(`📁 Presume shared dir  : ${PRESUME_DATA_DIR}`);
  console.log(`📁 Shared system DBs   : ${CRM_SYSTEM_DB_DIR}`);
});
