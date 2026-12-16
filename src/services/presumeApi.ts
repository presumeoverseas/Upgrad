import { countryFlag, UpgradBatchOption } from '../utils/docsHelpers';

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

export type UpgradSectionKey =
  | 'enrolled'
  | 'shortlisting'
  | 'student_approval'
  | 'documentation'
  | 'applications'
  | 'offer_letters'
  | 'final_university';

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
  timeline?: any[];
  [key: string]: any;
}

export interface DocsStudentRecord {
  id: string;
  studentId: string;
  leadId?: string;
  name: string;
  avatar: string;
  phone: string;
  email: string;
  dob: string;
  address: string;
  nationality: string;
  country: string;
  countryCode: string;
  targetUniversity: string;
  preferredCourse: string;
  alternativeCourses: string[];
  courseLevel: string;
  intake: string;
  budget?: string;
  consultancy?: string;
  batchNumber?: number | null;
  counsellor: string;
  enrollmentDate: string;
  nextFollowUp: string;
  overallStatus: string;
  priority: 'High' | 'Medium' | 'Low';
  currentStage: string;
  stageNumber: number;
  isEnrolled: boolean;
  leadStatus: string;
  upgradLocks: Record<string, UpgradSectionLockState>;
  academic: {
    highestQualification: string;
    university: string;
    passingYear: string;
    cgpa: string;
    englishTest: string;
    workExperience: string;
    budget: string;
  };
  applications: Array<{
    id: string;
    university: string;
    program: string;
    intake: string;
    date: string;
    status: string;
    statusColor: string;
  }>;
  offers: Array<{
    id?: string;
    university: string;
    date: string;
    type: string;
    conditions: string[];
    depositAmount?: string;
    depositDeadline?: string;
    seatConfirmed?: boolean;
    status: string;
    statusColor: string;
  }>;
  documents: Array<{
    name: string;
    status: string;
    date: string;
  }>;
  timeline: Array<{
    time: string;
    text: string;
    team: string;
    dotColor: string;
  }>;
  rawProfile: CommonStudentProfile;
}

export type StudentLoginDetails = {
  login_email?: string;
  email_password?: string;
  recovery_email?: string;
  recovery_email_password?: string;
  login_mobile?: string;
};

export function getUpgradActor() {
  try {
    const raw = localStorage.getItem('upgrad_crm_standalone_auth_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: parsed?.name || 'upGrad Team',
        email: parsed?.email || null,
        role: parsed?.role || 'upgrad',
        portal: 'upGrad Portal',
      };
    }
  } catch {}
  return {
    name: 'upGrad Team',
    email: null,
    role: 'upgrad',
    portal: 'upGrad Portal',
  };
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export interface ActivityHistoryItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentAvatar?: string | null;
  title: string;
  detail: string;
  action: string;
  field?: string | null;
  operatorName: string;
  portalRole: string;
  category: 'offer' | 'lock' | 'applications' | 'docs' | 'approval' | 'shortlist' | 'final' | 'profile';
  route: string;
  source: 'timeline' | 'audit';
  createdAt: string;
  timestampMs: number;
}

export async function fetchUpgradActivityHistory(limit = 150): Promise<ActivityHistoryItem[]> {
  return (await fetchJson<ActivityHistoryItem[]>(`/api/crm/activity-history?limit=${limit}`)) || [];
}

export async function fetchUpgradCommonProfiles(): Promise<CommonStudentProfile[]> {
  return (await fetchJson<CommonStudentProfile[]>('/api/crm/common-profiles')) || [];
}

export async function fetchCommonProfileById(id: string): Promise<CommonStudentProfile | null> {
  try {
    return await fetchJson<CommonStudentProfile>(`/api/crm/common-profiles/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export async function fetchUpgradSectionLocks(
  id: string
): Promise<Record<string, UpgradSectionLockState>> {
  return fetchJson<Record<string, UpgradSectionLockState>>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/locks`
  );
}

export async function requestUpgradSectionUnlock(
  id: string,
  section: UpgradSectionKey,
  reason: string
): Promise<Record<string, UpgradSectionLockState>> {
  const actor = getUpgradActor();
  const res = await fetchJson<Record<string, UpgradSectionLockState>>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/locks/${encodeURIComponent(section)}/request-unlock`,
    {
      method: 'POST',
      body: JSON.stringify({ reason, _actor: actor }),
    }
  );
  window.dispatchEvent(new Event('upgrad-lock-changed'));
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return res;
}

export async function updateCommonProfileSection(
  id: string,
  section: string,
  data: Record<string, any>,
  upgradSection?: UpgradSectionKey
): Promise<CommonStudentProfile> {
  const actor = getUpgradActor();
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/section/${encodeURIComponent(section)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ data, upgradSection, _actor: actor }),
    }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function addProfileTimelineActivity(
  id: string,
  action: string,
  details: string,
  upgradSection?: UpgradSectionKey
): Promise<CommonStudentProfile> {
  const actor = getUpgradActor();
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/timeline`,
    {
      method: 'POST',
      body: JSON.stringify({ action, details, upgradSection, _actor: actor }),
    }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function uploadStudentDocument(
  id: string,
  payload: {
    id?: string;
    documentName: string;
    category?: string;
    fileName: string;
    dataUrl: string;
    status?: string;
    remarks?: string;
  }
): Promise<CommonStudentProfile> {
  const actor = getUpgradActor();
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/documents/upload`,
    {
      method: 'POST',
      body: JSON.stringify({ ...payload, _actor: actor }),
    }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function uploadOfficialDocument(
  id: string,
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
    upgradSection?: UpgradSectionKey;
  }
): Promise<CommonStudentProfile> {
  const actor = getUpgradActor();
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/official-documents`,
    {
      method: 'POST',
      body: JSON.stringify({ ...payload, _actor: actor }),
    }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function deleteShortlistRow(id: string, shortlistId: string): Promise<CommonStudentProfile> {
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/shortlists/${encodeURIComponent(shortlistId)}`,
    { method: 'DELETE' }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function deleteApplicationRow(id: string, appId: string): Promise<CommonStudentProfile> {
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/applications/${encodeURIComponent(appId)}`,
    { method: 'DELETE' }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function deleteOfficialDocument(
  id: string,
  docId: string,
  upgradSection?: UpgradSectionKey
): Promise<CommonStudentProfile> {
  const query = upgradSection ? `?upgradSection=${encodeURIComponent(upgradSection)}` : '';
  const updated = await fetchJson<CommonStudentProfile>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/official-documents/${encodeURIComponent(docId)}${query}`,
    { method: 'DELETE' }
  );
  window.dispatchEvent(new Event('upgrad-data-changed'));
  return updated;
}

export async function fetchStudentLoginDetails(id: string): Promise<StudentLoginDetails> {
  return fetchJson<StudentLoginDetails>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/login-details`
  );
}

export async function saveStudentLoginDetails(
  id: string,
  data: StudentLoginDetails
): Promise<StudentLoginDetails> {
  const actor = getUpgradActor();
  return fetchJson<StudentLoginDetails>(
    `/api/crm/common-profiles/${encodeURIComponent(id)}/login-details`,
    {
      method: 'PUT',
      body: JSON.stringify({ ...data, _actor: actor }),
    }
  );
}

export async function fetchUpgradBatches(): Promise<UpgradBatchOption[]> {
  try {
    return await fetchJson<UpgradBatchOption[]>('/api/crm/upgrad-batches');
  } catch {
    return [1, 2, 3, 4, 5].map((batchNumber) => ({ batchNumber, name: `Batch ${batchNumber}` }));
  }
}

export type UpgradBatchStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Overdue';

export interface UpgradBatchStudent {
  id: string;
  studentId: string;
  name: string;
  email: string | null;
  phone: string | null;
  course: string | null;
  stage: string | null;
  batchNumber: number | null;
  canAssign: boolean;
}

export interface UpgradBatchPaymentRecord {
  id: string;
  batchNumber: number;
  amountMinor: number;
  currency: string;
  paymentDate: string;
  reference: string;
  status: 'Pending' | 'Paid' | 'Cancelled';
}

export interface UpgradBatchData {
  batches: UpgradBatchOption[];
  batchNumbers: number[];
  statuses: Array<{ batchNumber: number; status: UpgradBatchStatus }>;
  payments: UpgradBatchPaymentRecord[];
  students: UpgradBatchStudent[];
}

export async function fetchUpgradFinanceBatches(): Promise<UpgradBatchData> {
  return await fetchJson<UpgradBatchData>('/api/crm/upgrad/batches');
}

export function mapCommonProfileToDocsStudent(p: CommonStudentProfile): DocsStudentRecord {
  const priority: 'High' | 'Medium' | 'Low' =
    p.priority === 'High' || p.priority === 'Low' ? p.priority : 'Medium';

  return {
    id: p.id,
    studentId: p.student_id || p.id,
    leadId: p.lead_id,
    name: p.name,
    avatar: p.avatar || '',
    phone: p.phone || '',
    email: p.email || '',
    dob: p.dob || '-',
    address: p.address || '-',
    nationality: p.nationality || 'Indian',
    country: p.country || 'Italy',
    countryCode: p.country_code || countryFlag(p.country),
    targetUniversity: p.target_university || '-',
    preferredCourse: p.preferred_course || '-',
    alternativeCourses: p.alternative_courses
      ? String(p.alternative_courses)
          .split(/[,;\n]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    courseLevel: p.course_level || 'Master',
    intake: p.intake || 'Sept 2026',
    budget: p.budget || '-',
    consultancy: 'upGrad',
    batchNumber: p.batch_number ?? null,
    counsellor: p.counsellor_name || 'Assigned Counsellor',
    enrollmentDate: p.enrollment_date || '-',
    nextFollowUp: p.next_follow_up || '-',
    overallStatus: p.overall_status || 'New Lead',
    priority,
    currentStage: p.current_stage || 'New Lead Registration',
    stageNumber: Math.max(1, Number(p.stage_number) || 1),
    isEnrolled: Boolean(p.is_enrolled),
    leadStatus: p.lead_status || p.overall_status || 'New Lead',
    upgradLocks: p.upgrad_section_locks || {},
    academic: {
      highestQualification: p.academic?.bachelor_degree || '-',
      university: p.academic?.bachelor_university || '-',
      passingYear: p.academic?.bachelor_passing_year || '-',
      cgpa: p.academic?.bachelor_cgpa || p.academic?.bachelor_percentage || '-',
      englishTest: p.test_scores?.[0]
        ? `${p.test_scores[0].test_type} ${p.test_scores[0].overall_score || ''}`.trim()
        : p.ielts_bands || '-',
      workExperience: p.academic?.work_experience || '-',
      budget: p.budget || '-',
    },
    applications: (p.applications || []).map((app: any) => ({
      id: app.id,
      university: app.university_name,
      program: app.program_name,
      intake: p.intake || 'Sept 2026',
      date: app.submission_date || app.created_at || '-',
      status: app.status || 'Draft',
      statusColor: /offer|accept/i.test(app.status || '')
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-blue-50 text-blue-700 border-blue-200',
    })),
    offers: (p.offers || []).map((o: any) => ({
      id: o.id,
      university: o.university_name,
      date: o.received_date || '-',
      type: o.offer_type || 'Unconditional Offer',
      conditions: o.conditions ? String(o.conditions).split(/[,;\n]/).filter(Boolean) : [],
      depositAmount: o.deposit_amount || '-',
      depositDeadline: o.deposit_deadline || '-',
      seatConfirmed: Boolean(o.seat_confirmed),
      status: o.status || 'Received',
      statusColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    })),
    documents: (p.documents || []).map((d: any) => ({
      name: d.document_name,
      status: d.status || 'Pending',
      date: d.updated_at || d.created_at || '-',
    })),
    timeline: (p.timeline || []).map((t: any) => ({
      time: t.created_at ? new Date(t.created_at).toLocaleString('en-IN') : '-',
      text: `${t.action}${t.details ? ` — ${t.details}` : ''}`,
      team: t.operator_name || 'Staff',
      dotColor: 'bg-violet-500',
    })),
    rawProfile: p,
  };
}

export interface UpgradTaskItem {
  id: string;
  title: string;
  studentName: string;
  studentId?: string;
  time: string;
  dueDate?: string;
  assignedTo?: string;
  channel?: string;
  notes?: string;
  tag: 'Due Now' | 'Upcoming' | 'High Priority';
  completed: boolean;
  createdAt?: string;
}

export interface ChatMessageItem {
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

export async function fetchUpgradTasks(): Promise<UpgradTaskItem[]> {
  return (await fetchJson<UpgradTaskItem[]>('/api/crm/tasks')) || [];
}

export async function createUpgradTask(payload: {
  title: string;
  studentName: string;
  studentId?: string;
  time: string;
  dueDate?: string;
  assignedTo?: string;
  channel?: string;
  notes?: string;
  tag?: 'Due Now' | 'Upcoming' | 'High Priority';
  updateFollowUp?: boolean;
}): Promise<UpgradTaskItem> {
  const res = await fetch('/api/crm/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Could not create task.');
  }
  window.dispatchEvent(new CustomEvent('upgrad-data-changed'));
  return json.data;
}

export async function toggleUpgradTask(taskId: string): Promise<UpgradTaskItem> {
  const res = await fetch(`/api/crm/tasks/${encodeURIComponent(taskId)}/toggle`, {
    method: 'PATCH',
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Could not update task.');
  }
  window.dispatchEvent(new CustomEvent('upgrad-data-changed'));
  return json.data;
}

export async function deleteUpgradTask(taskId: string): Promise<void> {
  const res = await fetch(`/api/crm/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Could not delete task.');
  }
  window.dispatchEvent(new CustomEvent('upgrad-data-changed'));
}

export async function fetchCommunications(threadId?: string): Promise<ChatMessageItem[]> {
  const query = threadId ? `?threadId=${encodeURIComponent(threadId)}` : '';
  return (await fetchJson<ChatMessageItem[]>(`/api/crm/communications${query}`)) || [];
}

export async function sendCommunicationMessage(payload: {
  threadId: string;
  contactType: 'student' | 'counsellor' | 'group';
  contactName: string;
  senderName: string;
  senderRole?: string;
  direction?: 'outgoing' | 'incoming';
  channel?: 'whatsapp' | 'email' | 'call_note';
  body: string;
}): Promise<ChatMessageItem> {
  const res = await fetch('/api/crm/communications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Could not send message.');
  }
  window.dispatchEvent(new CustomEvent('upgrad-data-changed'));
  return json.data;
}

export async function markCommunicationRead(threadId: string): Promise<void> {
  await fetch(`/api/crm/communications/${encodeURIComponent(threadId)}/read`, {
    method: 'PATCH',
  }).catch(() => {});
}
