const { findUserById, linkUserToCrm } = require('../db/usersDb');

const pendingQueue = [];
let processing = false;

async function syncUserToCrm(userId) {
  const user = findUserById(userId);
  if (!user) return;

  const crmBase = process.env.CRM_API_URL || `http://127.0.0.1:${process.env.CRM_API_PORT || 5175}`;
  const bridgeSecret = process.env.CRM_BRIDGE_SECRET || '';

  const payload = {
    name: `${user.first_name || ''} ${user.last_name || ''}`.replace(/\s+/g, ' ').trim(),
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    phone: user.phone,
    country: user.country,
    state: user.state,
    city: user.city,
    preferredCountry: user.preferred_country || user.country,
    preferredCourse: user.preferred_course,
    intake: user.intake,
    budget: user.budget,
    leadSource: user.lead_source || 'Website',
    crmLeadId: user.crm_lead_id || undefined,
    crmProfileId: user.crm_profile_id || undefined,
  };

  const response = await fetch(`${crmBase}/api/bridge/resolve-or-create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-crm-bridge-secret': bridgeSecret,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`CRM sync failed (${response.status}): ${text}`);
  }

  const result = await response.json();
  if (result?.success && result?.data) {
    linkUserToCrm(user.id, {
      crmLeadId: result.data.leadId,
      crmProfileId: result.data.id,
      crmFolderName: result.data.folderName,
    });
  }
}

async function processQueue() {
  if (processing) return;
  processing = true;
  try {
    while (pendingQueue.length > 0) {
      const job = pendingQueue.shift();
      if (!job) continue;
      try {
        await syncUserToCrm(job.id);
      } catch (err) {
        console.error('[registrationSync] Failed to sync user to CRM:', err.message);
      }
    }
  } finally {
    processing = false;
  }
}

function enqueue(role, id) {
  pendingQueue.push({ role, id });
  setImmediate(() => {
    void processQueue();
  });
}

module.exports = {
  enqueue,
  syncUserToCrm,
};
