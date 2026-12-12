const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '../../..');

function resolveUsersDbPath() {
  const dbDataDir = process.env.DB_DATA_DIR
    ? path.resolve(ROOT_DIR, process.env.DB_DATA_DIR)
    : path.join(
        process.env.CRM_DATA_DIR
          ? path.resolve(ROOT_DIR, process.env.CRM_DATA_DIR)
          : path.join(ROOT_DIR, 'CRMDATA'),
        'website',
        'database'
      );
  return path.join(dbDataDir, 'users', 'users.sqlite');
}

let usersDb = null;

function getUsersDb() {
  if (!usersDb) {
    const dbPath = resolveUsersDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    usersDb = new DatabaseSync(dbPath);
    usersDb.exec('PRAGMA journal_mode = DELETE;');
    usersDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT DEFAULT '',
        email TEXT UNIQUE NOT NULL,
        phone TEXT NOT NULL,
        password TEXT NOT NULL,
        password_changed_at TEXT,
        role TEXT NOT NULL DEFAULT 'student',
        country TEXT DEFAULT '',
        state TEXT DEFAULT '',
        city TEXT DEFAULT '',
        preferred_country TEXT DEFAULT '',
        preferred_course TEXT DEFAULT '',
        intake TEXT DEFAULT '',
        budget TEXT DEFAULT '',
        lead_source TEXT DEFAULT 'Website',
        crm_lead_id TEXT,
        crm_profile_id TEXT,
        crm_folder_name TEXT,
        is_deleted INTEGER DEFAULT 0,
        is_blocked INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
    `);
  }
  return usersDb;
}

function phoneKey(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function findUserByEmail(email) {
  const db = getUsersDb();
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  return db.prepare(`SELECT * FROM users WHERE lower(trim(email)) = ? LIMIT 1`).get(clean) || null;
}

function findUserByPhone(phone) {
  const db = getUsersDb();
  const key = phoneKey(phone);
  if (!key) return null;
  const rows = db.prepare(`SELECT * FROM users WHERE is_deleted = 0`).all();
  return rows.find((u) => phoneKey(u.phone) === key) || null;
}

function findUserById(id) {
  const db = getUsersDb();
  return db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).get(id) || null;
}

function createOrUpdateWebsiteUser(data) {
  const db = getUsersDb();
  const id = data.id || crypto.randomBytes(12).toString('hex');
  db.prepare(`
    INSERT INTO users (
      id, first_name, last_name, email, phone, password, password_changed_at, role,
      country, state, city, preferred_country, preferred_course, intake, budget,
      lead_source, crm_lead_id, crm_profile_id, crm_folder_name
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.firstName || 'Student',
    data.lastName || '',
    String(data.email || '').trim().toLowerCase(),
    phoneKey(data.phone) || String(data.phone || '').trim(),
    data.password,
    data.passwordChangedAt || new Date().toISOString(),
    data.role || 'student',
    data.country || '',
    data.state || '',
    data.city || '',
    data.preferredCountry || data.country || '',
    data.preferredCourse || '',
    data.intake || '',
    data.budget || '',
    data.leadSource || 'Website',
    data.crmLeadId || null,
    data.crmProfileId || null,
    data.crmFolderName || null
  );
  return findUserById(id);
}

function linkUserToCrm(userId, crmMeta) {
  const db = getUsersDb();
  db.prepare(`
    UPDATE users SET
      crm_lead_id = COALESCE(?, crm_lead_id),
      crm_profile_id = COALESCE(?, crm_profile_id),
      crm_folder_name = COALESCE(?, crm_folder_name),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    crmMeta.crmLeadId || null,
    crmMeta.crmProfileId || null,
    crmMeta.crmFolderName || null,
    userId
  );
  return findUserById(userId);
}

module.exports = {
  resolveUsersDbPath,
  getUsersDb,
  phoneKey,
  findUserByEmail,
  findUserByPhone,
  findUserById,
  createOrUpdateWebsiteUser,
  linkUserToCrm,
};
