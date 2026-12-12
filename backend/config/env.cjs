const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const dotenv = require('dotenv');

const root = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });

const rawCrmDir = (process.env.CRM_DATA_DIR || 'CRMDATA').trim();
const crmDataDir = path.isAbsolute(rawCrmDir)
  ? rawCrmDir
  : path.resolve(root, rawCrmDir);

const siblingPresumeDocsDir =
  path.basename(crmDataDir).toLowerCase() === 'upgrad' &&
  fs.existsSync(path.resolve(crmDataDir, '../Presume/crm/documents'))
    ? path.resolve(crmDataDir, '../Presume/crm/documents')
    : null;

const rawDocsDir = (process.env.CRM_DOCUMENTS_DIR || '').trim();
const crmDocumentsDir = rawDocsDir
  ? (path.isAbsolute(rawDocsDir) ? rawDocsDir : path.resolve(root, rawDocsDir))
  : (siblingPresumeDocsDir || path.join(crmDataDir, 'documents'));

const rawDbDataDir = (process.env.DB_DATA_DIR || '').trim();
const dbDataDir = rawDbDataDir
  ? (path.isAbsolute(rawDbDataDir) ? rawDbDataDir : path.resolve(root, rawDbDataDir))
  : path.join(crmDataDir, 'website', 'database');

process.env.CRM_DATA_DIR = crmDataDir;
process.env.CRM_DOCUMENTS_DIR = crmDocumentsDir;
process.env.DB_DATA_DIR = dbDataDir;
process.env.DATABASE_URL = `file:${path.join(crmDocumentsDir, 'prisma', 'dev.db')}`;

for (const dir of [
  crmDataDir,
  crmDocumentsDir,
  path.join(crmDocumentsDir, 'prisma'),
  path.join(crmDocumentsDir, 'system_databases'),
  path.join(crmDocumentsDir, 'storage'),
  path.join(crmDocumentsDir, 'config'),
  path.join(crmDataDir, 'student_profile'),
  path.join(dbDataDir, 'users'),
  path.join(crmDataDir, 'website', 'settings'),
]) {
  fs.mkdirSync(dir, { recursive: true });
}

if (!process.env.PASSWORD_PEPPER || !process.env.PASSWORD_PEPPER.trim()) {
  const pepperFile = path.join(crmDataDir, 'website', 'settings', '.password_pepper');
  let pepper = '';
  try {
    pepper = fs.readFileSync(pepperFile, 'utf8').trim();
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  if (!pepper) {
    pepper = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(pepperFile, `${pepper}\n`, { mode: 0o600 });
  }
  process.env.PASSWORD_PEPPER = pepper;
}

if (!process.env.CRM_BRIDGE_SECRET || !process.env.CRM_BRIDGE_SECRET.trim()) {
  const bridgeFile = path.join(crmDataDir, 'website', 'settings', '.bridge_secret');
  let secret = '';
  try {
    secret = fs.readFileSync(bridgeFile, 'utf8').trim();
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(bridgeFile, `${secret}\n`, { mode: 0o600 });
  }
  process.env.CRM_BRIDGE_SECRET = secret;
}

const port = Number(process.env.CRM_API_PORT || process.env.PORT || 5175);
process.env.CRM_API_PORT = String(port);
process.env.CRM_API_URL = `http://127.0.0.1:${port}`;

module.exports = {
  root,
  crmDataDir,
  crmDocumentsDir,
  dbDataDir,
  port,
};
