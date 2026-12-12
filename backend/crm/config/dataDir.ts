import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PROJECT_ROOT = path.resolve(__dirname, '../../..');

function resolveConfiguredPath(envValue: string | undefined, fallback: string): string {
  const raw = (envValue || '').trim();
  if (!raw) return fallback;
  return path.isAbsolute(raw) ? raw : path.resolve(PROJECT_ROOT, raw);
}

export const CRM_DATA_DIR = resolveConfiguredPath(
  process.env.CRM_DATA_DIR,
  path.join(PROJECT_ROOT, 'CRMDATA')
);

const siblingPresumeDir =
  path.basename(CRM_DATA_DIR).toLowerCase() === 'upgrad' &&
  fs.existsSync(path.resolve(CRM_DATA_DIR, '../Presume'))
    ? path.resolve(CRM_DATA_DIR, '../Presume')
    : CRM_DATA_DIR;

export const PRESUME_DATA_DIR = resolveConfiguredPath(
  process.env.PRESUME_DATA_DIR,
  siblingPresumeDir
);

export const UPGRAD_STUDENT_PROFILE_DIR = path.join(CRM_DATA_DIR, 'student_profile');
export const PRESUME_STUDENT_PROFILE_DIR = path.join(PRESUME_DATA_DIR, 'student_profile');
export const CRM_STUDENT_PROFILE_DIR = UPGRAD_STUDENT_PROFILE_DIR;
export const CRM_STUDENT_PROFILE_DIRS = [
  ...new Set([UPGRAD_STUDENT_PROFILE_DIR, PRESUME_STUDENT_PROFILE_DIR]),
];

// Presume+CRM stores shared operational databases (history.db, prisma/dev.db,
// storage, upgrad_batch_payments.db) under <PresumeDataDir>/crm/documents.
const sharedPresumeDocsDir = path.join(PRESUME_DATA_DIR, 'crm', 'documents');
export const CRM_DOCUMENTS_DIR = resolveConfiguredPath(
  process.env.CRM_DOCUMENTS_DIR,
  fs.existsSync(sharedPresumeDocsDir) ? sharedPresumeDocsDir : path.join(CRM_DATA_DIR, 'documents')
);
export const CRM_SYSTEM_DB_DIR = path.join(CRM_DOCUMENTS_DIR, 'system_databases');
export const CRM_STORAGE_DIR = path.join(CRM_DOCUMENTS_DIR, 'storage');
export const CRM_CONFIG_DIR = path.join(CRM_DOCUMENTS_DIR, 'config');
export const CRM_PRISMA_DB_PATH = path.join(CRM_DOCUMENTS_DIR, 'prisma', 'dev.db');

export const WEBSITE_DB_DIR = resolveConfiguredPath(
  process.env.DB_DATA_DIR,
  path.join(CRM_DATA_DIR, 'website', 'database')
);
export const WEBSITE_USERS_DB_PATH = path.join(WEBSITE_DB_DIR, 'users', 'users.sqlite');

for (const dir of [
  CRM_DATA_DIR,
  CRM_DOCUMENTS_DIR,
  CRM_SYSTEM_DB_DIR,
  CRM_STORAGE_DIR,
  CRM_CONFIG_DIR,
  path.dirname(CRM_PRISMA_DB_PATH),
  CRM_STUDENT_PROFILE_DIR,
  path.dirname(WEBSITE_USERS_DB_PATH),
]) {
  fs.mkdirSync(dir, { recursive: true });
}

process.env.DATABASE_URL = `file:${CRM_PRISMA_DB_PATH}`;
