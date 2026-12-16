import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Student,
  TaskItem,
  UniversityOption,
  DocumentItem,
  ApplicationRecord,
  PipelineStage,
  OfferLetterItem,
  FinalUniversityData,
  ScholarshipData,
  PreEnrolmentData,
  DovCimeaData,
  VisaProcessData,
  PreDepartureData,
} from '../types/crm';
import { DEFAULT_UNIVERSITIES } from '../data/initialData';
import { clearPersistedViewStudents } from '../hooks/useSessionState';

interface AuthUser {
  name: string;
  email: string;
  role: string;
  avatar: string;
  portal: string;
}

interface StorageConfigInfo {
  crmDataDir: string;
  studentProfileDir: string;
  leadDbPath: string;
  systemDbDir: string;
  usersDbPath: string;
}

interface UpGradContextType {
  // Auth
  isAuthenticated: boolean;
  currentUser: AuthUser | null;
  login: (email: string, pass: string) => { success: boolean; error?: string };
  logout: () => void;

  // Navigation
  currentRoute: string;
  routeViewMode: 'list' | 'profile';
  routeRevision: number;
  setRouteViewMode: (mode: 'list' | 'profile') => void;
  navigate: (route: string, studentId?: string) => void;

  // Data & Disk Sync
  students: Student[];
  selectedStudent: Student | null;
  setSelectedStudent: (student: Student | null) => void;
  tasks: TaskItem[];
  availableUniversities: UniversityOption[];
  isLoadingData: boolean;
  dataError: string | null;
  storageConfig: StorageConfigInfo | null;
  refreshData: () => Promise<void>;

  // Workflow Actions
  registerStudent: (data: Partial<Student>) => Promise<Student>;
  updateStudent: (studentId: string, updates: Partial<Student>) => void;

  // Interlinked step transitions
  advanceToCounselling: (studentId: string) => void;
  advanceToEnrolled: (studentId: string) => void;
  updateDocumentStatus: (studentId: string, docId: string, status: DocumentItem['status'], reason?: string) => void;
  requestMissingDocs: (studentId: string) => void;
  advanceToShortlisting: (studentId: string) => void;
  toggleUniversityShortlist: (studentId: string, uni: UniversityOption) => void;
  sendToStudentApproval: (studentId: string) => void;
  recordStudentApproval: (studentId: string, approvedUniIds: string[], approvalNotes?: string) => void;
  advanceApplicationStep: (studentId: string, appId: string, step: 1 | 2 | 3 | 4 | 5 | 6) => void;
  issueOfferLetter: (studentId: string, appId: string) => void;

  // Interlinked lifecycle stage promotions & dossier updates
  advanceToStage: (studentId: string, stage: PipelineStage, note?: string) => void;
  addOfferLetter: (studentId: string, offer: Partial<OfferLetterItem>) => void;
  updateOfferLetter: (studentId: string, offerId: string, updates: Partial<OfferLetterItem>) => void;
  confirmFinalUniversity: (studentId: string, data: Partial<FinalUniversityData>) => void;
  updateScholarshipDossier: (studentId: string, data: Partial<ScholarshipData>) => void;
  updatePreEnrolmentDossier: (studentId: string, data: Partial<PreEnrolmentData>) => void;
  updateDovCimeaDossier: (studentId: string, data: Partial<DovCimeaData>) => void;
  updateVisaProcessDossier: (studentId: string, data: Partial<VisaProcessData>) => void;
  updatePreDepartureDossier: (studentId: string, data: Partial<PreDepartureData>) => void;

  // Task & general actions
  toggleTask: (taskId: string) => void;
  addStudentNote: (studentId: string, note: string) => void;
  resetDemoData: () => Promise<void>;

  // Live Stats
  stats: {
    totalLeads: number;
    contacted: number;
    counselling: number;
    enrolled: number;
    transferredDocs: number;
    inApplication: number;
    offerReceived: number;
  };
}

const AUTH_KEY = 'upgrad_crm_standalone_auth_v1';
const LEGACY_STORAGE_KEY = 'upgrad_crm_standalone_data_v1';
const ROUTE_STORAGE_KEY = 'upgrad_current_route_v1';
const STUDENT_STORAGE_KEY = 'upgrad_selected_student_v1';
const MODE_STORAGE_KEY = 'upgrad_route_mode_v1';

const VALID_UPGRAD_ROUTES = new Set<string>([
  'dashboard',
  'students',
  'enrolled-students',
  'shortlisting',
  'university-shortlisting',
  'student-approval',
  'documentation',
  'applications',
  'applications-progress',
  'offer-letters',
  'final-university',
  'scholarship',
  'pre-enrolment',
  'dov-cimea',
  'visa-process',
  'pre-departure',
  'tasks',
  'communication',
  'activity-history',
  'finance',
  'finance-payments',
  'settings',
]);

function parseInitialUpgradRoute(): {
  route: string;
  mode: 'list' | 'profile';
  studentId: string;
} {
  try {
    const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
    const [hashRouteRaw, hashQuery] = rawHash.split('?');
    const cleanHashRoute = (hashRouteRaw || '').replace(/\/+$/, '').trim();
    const params = new URLSearchParams(hashQuery || '');
    const hashStudentId = params.get('student') || '';

    if (cleanHashRoute && VALID_UPGRAD_ROUTES.has(cleanHashRoute)) {
      return {
        route: cleanHashRoute,
        mode: hashStudentId ? 'profile' : 'list',
        studentId: hashStudentId,
      };
    }

    const savedRoute = sessionStorage.getItem(ROUTE_STORAGE_KEY) || '';
    const savedMode = sessionStorage.getItem(MODE_STORAGE_KEY) === 'profile' ? 'profile' : 'list';
    const savedStudent = sessionStorage.getItem(STUDENT_STORAGE_KEY) || '';
    if (savedRoute && VALID_UPGRAD_ROUTES.has(savedRoute)) {
      return {
        route: savedRoute,
        mode: savedMode,
        studentId: savedStudent,
      };
    }
  } catch {}
  return { route: 'dashboard', mode: 'list', studentId: '' };
}

const STAGE_ORDER: PipelineStage[] = [
  'registered',
  'counselling',
  'enrolled',
  'documentation',
  'shortlisting',
  'student_approval',
  'application',
  'offer_received',
  'final_university',
  'scholarship',
  'pre_enrolment',
  'dov_cimea',
  'visa_process',
  'pre_departure',
  'completed',
];

function isAtOrPastStage(stage: PipelineStage, threshold: PipelineStage): boolean {
  const idx = STAGE_ORDER.indexOf(stage);
  const thresholdIdx = STAGE_ORDER.indexOf(threshold);
  return idx >= 0 && thresholdIdx >= 0 && idx >= thresholdIdx;
}

const UpGradWorkflowContext = createContext<UpGradContextType | undefined>(undefined);

export const UpGradWorkflowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return Boolean(localStorage.getItem(AUTH_KEY));
  });

  const [initialRouteState] = useState(parseInitialUpgradRoute);
  const [currentRoute, setCurrentRoute] = useState<string>(initialRouteState.route);
  const [routeViewMode, setRouteViewMode] = useState<'list' | 'profile'>(initialRouteState.mode);
  const [routeRevision, setRouteRevision] = useState<number>(0);
  const [students, setStudents] = useState<Student[]>([]);
  const studentsRef = useRef<Student[]>([]);
  const persistQueueRef = useRef<Record<string, Promise<void>>>({});
  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialRouteState.studentId);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [availableUniversities] = useState<UniversityOption[]>(DEFAULT_UNIVERSITIES);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [storageConfig, setStorageConfig] = useState<StorageConfigInfo | null>(null);

  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const [studentsRes, configRes] = await Promise.all([
        fetch('/api/crm/students', { cache: 'no-store' }),
        fetch('/api/crm/config', { cache: 'no-store' }).catch(() => null),
      ]);

      if (!studentsRes.ok) {
        throw new Error(`Failed to load CRM database (${studentsRes.status})`);
      }

      const payload = await studentsRes.json();
      const loadedStudents: Student[] = Array.isArray(payload.data) ? payload.data : [];
      const loadedTasks: TaskItem[] = Array.isArray(payload.tasks) ? payload.tasks : [];

      studentsRef.current = loadedStudents;
      setStudents(loadedStudents);
      setTasks(loadedTasks);
      setSelectedStudentId((prev) => {
        if (prev && loadedStudents.some((s) => s.id === prev)) return prev;
        return loadedStudents[0]?.id || '';
      });

      if (configRes && configRes.ok) {
        const cfgPayload = await configRes.json();
        if (cfgPayload?.data) {
          setStorageConfig(cfgPayload.data);
        }
      }
    } catch (err: any) {
      console.error('Error loading CRM data from disk:', err);
      setDataError(err?.message || 'Unable to connect to CRM SQLite backend.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    // Clear any stale demo localStorage data so disk SQLite is always authoritative
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {}
    if (isAuthenticated) {
      void refreshData();
    } else {
      setIsLoadingData(false);
    }
    const onDataChanged = () => {
      if (!isAuthenticated) return;
      void fetch('/api/crm/tasks', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((payload) => {
          if (payload?.success && Array.isArray(payload.data)) {
            setTasks(payload.data);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('upgrad-data-changed', onDataChanged);
    return () => window.removeEventListener('upgrad-data-changed', onDataChanged);
  }, [isAuthenticated, refreshData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      sessionStorage.setItem(ROUTE_STORAGE_KEY, currentRoute);
      sessionStorage.setItem(MODE_STORAGE_KEY, routeViewMode);
      if (selectedStudentId) {
        sessionStorage.setItem(STUDENT_STORAGE_KEY, selectedStudentId);
      } else {
        sessionStorage.removeItem(STUDENT_STORAGE_KEY);
      }
      const targetHash =
        routeViewMode === 'profile' && selectedStudentId
          ? `#${currentRoute}?student=${encodeURIComponent(selectedStudentId)}`
          : `#${currentRoute}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    } catch {}
  }, [isAuthenticated, currentRoute, routeViewMode, selectedStudentId]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseInitialUpgradRoute();
      setCurrentRoute(parsed.route);
      if (parsed.studentId) {
        setSelectedStudentId(parsed.studentId);
        setRouteViewMode('profile');
      } else {
        setRouteViewMode('list');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectedStudent = students.find((s) => s.id === selectedStudentId) || students[0] || null;

  const setSelectedStudent = (student: Student | null) => {
    if (student) {
      setSelectedStudentId(student.id);
    }
  };

  const navigate = (route: string, studentId?: string) => {
    setCurrentRoute(route);
    if (studentId) {
      setSelectedStudentId(studentId);
      setRouteViewMode('profile');
    } else {
      clearPersistedViewStudents();
      setRouteViewMode('list');
      setRouteRevision((r) => r + 1);
      try {
        window.history.replaceState(null, '', `#${route}`);
        window.dispatchEvent(new CustomEvent('upgrad-route-reset', { detail: { route } }));
      } catch {}
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistStudentToBackend = useCallback(async (updatedStudent: Student) => {
    try {
      const res = await fetch(`/api/crm/students/${encodeURIComponent(updatedStudent.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedStudent),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = err.error || `Failed to save student update to disk (${res.status})`;
        console.error('Failed to persist student update to disk:', msg);
        setDataError(msg);
      } else {
        setDataError(null);
      }
    } catch (err: any) {
      console.error('Network error saving student update to disk:', err);
      setDataError(err?.message || 'Network error saving student update to disk.');
    }
  }, []);

  const updateAndPersistStudent = useCallback(
    (studentId: string, transform: (student: Student) => Student) => {
      const baseStudent = studentsRef.current.find((s) => s.id === studentId);
      if (!baseStudent) return;

      const updatedRecord = transform(baseStudent);
      const nextList = studentsRef.current.map((s) => (s.id === studentId ? updatedRecord : s));
      studentsRef.current = nextList;
      setStudents(nextList);

      const prevQueue = persistQueueRef.current[studentId] || Promise.resolve();
      persistQueueRef.current[studentId] = prevQueue
        .catch(() => {})
        .then(() => persistStudentToBackend(updatedRecord));
    },
    [persistStudentToBackend]
  );

  // Auth functions
  const login = (loginId: string, pass: string) => {
    const cleanId = (loginId || '').trim();
    const cleanPass = pass || '';

    const envId = (import.meta.env.VITE_LOGIN_ID || '').trim();
    const envPass = import.meta.env.VITE_LOGIN_PASSWORD || '';

    if (!envId || !envPass) {
      return {
        success: false,
        error: 'Login credentials are not configured in .env (VITE_LOGIN_ID / VITE_LOGIN_PASSWORD).',
      };
    }

    if (cleanId.toLowerCase() === envId.toLowerCase() && cleanPass === envPass) {
      const displayName = (import.meta.env.VITE_USER_NAME || '').trim() || envId;
      const displayRole = (import.meta.env.VITE_USER_ROLE || '').trim() || 'Operations Lead';
      const user: AuthUser = {
        name: displayName,
        email: envId,
        role: displayRole,
        avatar: '/avatars/priya.png',
        portal: 'Presume × upGrad CRM',
      };
      setCurrentUser(user);
      setIsAuthenticated(true);
      setCurrentRoute('dashboard');
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      return { success: true };
    }

    return { success: false, error: 'Invalid ID or password. Please check your credentials and try again.' };
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCurrentRoute('dashboard');
    setRouteViewMode('list');
    setSelectedStudentId('');
    localStorage.removeItem(AUTH_KEY);
    clearPersistedViewStudents();
    try {
      sessionStorage.removeItem(ROUTE_STORAGE_KEY);
      sessionStorage.removeItem(MODE_STORAGE_KEY);
      sessionStorage.removeItem(STUDENT_STORAGE_KEY);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {}
  };

  // Register new student -> persists to shared dev.db + CRMDATA/student_profile/<Name>_<Phone>/details/<Name>_<Phone>.db
  const registerStudent = async (data: Partial<Student>): Promise<Student> => {
    const payload = {
      ...data,
      assignedCounsellor: data.assignedCounsellor || currentUser?.name || 'CRM Operator',
    };

    const res = await fetch('/api/crm/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error || `Failed to save student profile (${res.status})`);
    }

    const createdStudent: Student = json.data;
    const nextList = [createdStudent, ...studentsRef.current.filter((s) => s.id !== createdStudent.id)];
    studentsRef.current = nextList;
    setStudents(nextList);
    setSelectedStudentId(createdStudent.id);
    setRouteViewMode('profile');

    if (json.task) {
      setTasks((prev) => [json.task, ...prev.filter((t) => t.id !== json.task.id)]);
    }

    return createdStudent;
  };

  const updateStudent = (studentId: string, updates: Partial<Student>) => {
    updateAndPersistStudent(studentId, (s) => ({ ...s, ...updates }));
  };

  const advanceToCounselling = (studentId: string) => {
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      stage: 'counselling',
      statusText: 'Counselling Done',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: 'Counselling session completed and course fitment verified',
          user: currentUser?.name || 'Counsellor',
          type: 'counsellor',
        },
        ...s.timeline,
      ],
    }));
  };

  const advanceToEnrolled = (studentId: string) => {
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      stage: 'documentation',
      statusText: 'Documentation In Progress',
      enrollmentDate: s.enrollmentDate || new Date().toISOString().split('T')[0],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: 'Student Enrolled! File automatically transferred to Documentation Team',
          user: currentUser?.name || 'Counsellor',
          type: 'system',
        },
        ...s.timeline,
      ],
    }));
  };

  const updateDocumentStatus = (
    studentId: string,
    docId: string,
    status: DocumentItem['status'],
    reason?: string
  ) => {
    updateAndPersistStudent(studentId, (s) => {
      const updatedDocs = s.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              status,
              submittedOn: status !== 'Pending' ? d.submittedOn || 'Today' : undefined,
              verifiedBy: status === 'Approved' ? currentUser?.name || 'Documentation Team' : d.verifiedBy,
              rejectionReason: reason || d.rejectionReason,
            }
          : d
      );
      const docName = s.documents.find((d) => d.id === docId)?.name || 'Document';
      return {
        ...s,
        documents: updatedDocs,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `${docName} status updated to: ${status}${reason ? ` (${reason})` : ''}`,
            user: currentUser?.name || 'Documentation Team',
            type: 'docs',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const requestMissingDocs = (studentId: string) => {
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: 'Automated WhatsApp & Email checklist sent to student for missing documents',
          user: currentUser?.name || 'Documentation Executive',
          type: 'docs',
        },
        ...s.timeline,
      ],
    }));
  };

  const advanceToShortlisting = (studentId: string) => {
    updateAndPersistStudent(studentId, (s) => {
      const initialShortlist =
        s.shortlistedUniversities.length > 0
          ? s.shortlistedUniversities
          : [DEFAULT_UNIVERSITIES[0], DEFAULT_UNIVERSITIES[1]];

      return {
        ...s,
        stage: 'shortlisting',
        statusText: 'University Shortlisting',
        shortlistedUniversities: initialShortlist,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: 'Documents verified! Student promoted to University Shortlisting Module',
            user: currentUser?.name || 'Documentation Team',
            type: 'docs',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const toggleUniversityShortlist = (studentId: string, uni: UniversityOption) => {
    updateAndPersistStudent(studentId, (s) => {
      const exists = s.shortlistedUniversities.some((u) => u.id === uni.id);
      const updatedList = exists
        ? s.shortlistedUniversities.filter((u) => u.id !== uni.id)
        : [...s.shortlistedUniversities, { ...uni, status: 'Shortlisted' as const }];

      return {
        ...s,
        shortlistedUniversities: updatedList,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: exists
              ? `Removed ${uni.name} from shortlisted options`
              : `Shortlisted ${uni.name} (${uni.course})`,
            user: currentUser?.name || 'Counsellor',
            type: 'counsellor',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const sendToStudentApproval = (studentId: string) => {
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      stage: 'student_approval',
      statusText: 'Awaiting Student Approval',
      studentApprovalStatus: 'Pending Review',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: `Sent ${s.shortlistedUniversities.length} university options to student for selection & approval`,
          user: currentUser?.name || 'Counsellor',
          type: 'approval',
        },
        ...s.timeline,
      ],
    }));
  };

  const recordStudentApproval = (studentId: string, approvedUniIds: string[], approvalNotes?: string) => {
    updateAndPersistStudent(studentId, (s) => {
      const approvedUnis = s.shortlistedUniversities.filter((u) => approvedUniIds.includes(u.id));
      const newApplications: ApplicationRecord[] = approvedUnis.map((uni, idx) => ({
        id: `app-${uni.id}-${Date.now()}-${idx}`,
        universityId: uni.id,
        universityName: uni.name,
        course: uni.course,
        country: uni.country,
        deadline: uni.deadline,
        applicationFee: uni.applicationFee,
        assignedExecutive: currentUser?.name || 'Application Team',
        lastUpdated: 'Just now',
        currentStep: 1,
        status: 'Draft',
        applicationNumber: `UG-${uni.country.slice(0, 2).toUpperCase()}-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      }));

      const cleanNote = (approvalNotes || '').trim();
      const updatedNotes = cleanNote
        ? s.internalNotes
          ? `[Student Approval] ${cleanNote}\n---\n${s.internalNotes}`
          : `[Student Approval] ${cleanNote}`
        : s.internalNotes;

      return {
        ...s,
        stage: 'application',
        statusText: 'Ready for Application',
        approvedUniversities: approvedUniIds,
        studentApprovalStatus: 'Approved',
        studentApprovalDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        applications: newApplications.length > 0 ? newApplications : s.applications,
        internalNotes: updatedNotes,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Student approved ${approvedUniIds.length} university choices!${cleanNote ? ` Note: ${cleanNote}` : ''} File promoted to Application Team`,
            user: `${s.name} (Student Confirmation)`,
            type: 'approval',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const advanceApplicationStep = (studentId: string, appId: string, step: 1 | 2 | 3 | 4 | 5 | 6) => {
    const stepStatusMap: Record<number, ApplicationRecord['status']> = {
      1: 'Draft',
      2: 'Form Completed',
      3: 'Docs Uploaded',
      4: 'Submitted',
      5: 'Under Review',
      6: 'Offer Received',
    };

    updateAndPersistStudent(studentId, (s) => {
      const updatedApps = s.applications.map((app) =>
        app.id === appId
          ? {
              ...app,
              currentStep: step,
              status: stepStatusMap[step],
              lastUpdated: new Date().toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }),
            }
          : app
      );

      const appName = s.applications.find((a) => a.id === appId)?.universityName || 'Application';
      let currentOffers = s.offerLetters || [];
      if (step === 6) {
        const app = s.applications.find((a) => a.id === appId);
        if (app && !currentOffers.some((o) => o.universityName === app.universityName)) {
          const autoOffer: OfferLetterItem = {
            id: `off-${app.id}`,
            universityId: app.universityId,
            universityName: app.universityName,
            course: app.course,
            country: app.country,
            intake: s.intake,
            type: 'Unconditional',
            status: 'Received',
            conditions: 'Direct Admission & Document Verification',
            issuedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            deadline: app.deadline || '15 Dec 2026',
            depositAmount: '€150',
            depositPaid: false,
          };
          currentOffers = [autoOffer, ...currentOffers];
        }
      }

      return {
        ...s,
        stage: step === 6 ? 'offer_received' : 'application',
        statusText: step === 6 ? 'Offer Letter Received' : `Application: ${stepStatusMap[step]}`,
        applications: updatedApps,
        offerLetters: currentOffers,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `${appName} moved to stage: ${stepStatusMap[step]}`,
            user: currentUser?.name || 'Application Team',
            type: 'application',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const issueOfferLetter = (studentId: string, appId: string) => {
    advanceApplicationStep(studentId, appId, 6);
  };

  const advanceToStage = (studentId: string, stage: PipelineStage, note?: string) => {
    const stageStatusTextMap: Record<PipelineStage, string> = {
      registered: 'Registered',
      counselling: 'Counselling Done',
      enrolled: 'Enrolled & Verified',
      documentation: 'Documentation In Progress',
      shortlisting: 'University Shortlisting',
      student_approval: 'Awaiting Student Approval',
      application: 'Application In Progress',
      offer_received: 'Offer Letters Received',
      final_university: 'Final University Confirmed',
      scholarship: 'Scholarship Dossier In Progress',
      pre_enrolment: 'Universitaly Pre-Enrolment Active',
      dov_cimea: 'DoV & CIMEA Legalization',
      visa_process: 'Study Visa Filing & VFS',
      pre_departure: 'Pre-Departure & Arrival Ready',
      completed: 'Enrolled Abroad',
    };

    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      stage,
      statusText: stageStatusTextMap[stage] || stage,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: note || `Pipeline stage updated to: ${stageStatusTextMap[stage] || stage}`,
          user: currentUser?.name || 'CRM Team',
          type: 'system',
        },
        ...s.timeline,
      ],
    }));
  };

  const addOfferLetter = (studentId: string, offer: Partial<OfferLetterItem>) => {
    const newOffer: OfferLetterItem = {
      id: `off-${Date.now()}`,
      universityName: offer.universityName || 'Partner University',
      course: offer.course || 'Master Degree Program',
      country: offer.country || 'Europe',
      intake: offer.intake || 'Sept 2026',
      type: offer.type || 'Unconditional',
      status: offer.status || 'Received',
      conditions: offer.conditions || 'None (Direct Admission)',
      issuedDate: offer.issuedDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      deadline: offer.deadline || '15 Dec 2026',
      depositAmount: offer.depositAmount || '€150',
      depositPaid: offer.depositPaid || false,
      scholarshipAwarded: offer.scholarshipAwarded,
      portalLink: offer.portalLink,
      fileUrl: offer.fileUrl,
    };

    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      stage: 'offer_received',
      statusText: 'Offer Letter Received',
      offerLetters: [newOffer, ...(s.offerLetters || [])],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: `Offer Letter added: ${newOffer.universityName} (${newOffer.type})`,
          user: currentUser?.name || 'Admissions Team',
          type: 'application',
        },
        ...s.timeline,
      ],
    }));
  };

  const updateOfferLetter = (studentId: string, offerId: string, updates: Partial<OfferLetterItem>) => {
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      offerLetters: (s.offerLetters || []).map((o) => (o.id === offerId ? { ...o, ...updates } : o)),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: `Offer updated: ${updates.status ? `Status is ${updates.status}` : 'Details updated'}`,
          user: currentUser?.name || 'Admissions Officer',
          type: 'application',
        },
        ...s.timeline,
      ],
    }));
  };

  const confirmFinalUniversity = (studentId: string, data: Partial<FinalUniversityData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevChoice = s.finalUniversityChoice || {
        universityId: s.shortlistedUniversities[0]?.id || '',
        universityName: s.targetUniversity || s.shortlistedUniversities[0]?.name || '',
        course: s.courseInterest || '',
        country: s.countryInterest || '',
        city: s.preferredCity || '',
        intake: s.intake || '',
        tuitionFee: '',
        depositAmount: '',
        depositStatus: 'Pending' as const,
        studentAgreementSigned: false,
        acceptanceLetterReceived: false,
        portalCredentialsCreated: false,
      };
      const updatedChoice: FinalUniversityData = { ...prevChoice, ...data };
      return {
        ...s,
        stage: 'final_university',
        statusText: `Final Uni Confirmed: ${updatedChoice.universityName}`,
        finalUniversityChoice: updatedChoice,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Final University confirmed: ${updatedChoice.universityName}. Deposit: ${updatedChoice.depositStatus}.`,
            user: currentUser?.name || 'Admissions Lead',
            type: 'system',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const updateScholarshipDossier = (studentId: string, data: Partial<ScholarshipData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevScholarship = s.scholarshipDossier || {
        schemeName: '',
        country: s.countryInterest || '',
        status: 'Eligible' as const,
        grantAmount: '',
        apostilledIncomeDoc: false,
        familyPropertyCertificate: false,
        bankSolvencySubmitted: false,
        deadline: '',
      };
      const updatedDossier: ScholarshipData = { ...prevScholarship, ...data };
      return {
        ...s,
        scholarshipDossier: updatedDossier,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Scholarship dossier updated: ${updatedDossier.schemeName || 'Grant'} (${updatedDossier.status})`,
            user: currentUser?.name || 'Financial Aid Officer',
            type: 'docs',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const updatePreEnrolmentDossier = (studentId: string, data: Partial<PreEnrolmentData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevData = s.preEnrolmentDossier || {
        portal: 'Universitaly' as const,
        applicationRef: '',
        targetEmbassy: '',
        status: 'Draft' as const,
        riepilogoSummaryIssued: false,
      };
      const updated: PreEnrolmentData = { ...prevData, ...data };
      return {
        ...s,
        preEnrolmentDossier: updated,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Pre-enrolment updated: ${updated.status}${updated.applicationRef ? ` (Ref: ${updated.applicationRef})` : ''}`,
            user: currentUser?.name || 'Pre-Enrolment Desk',
            type: 'system',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const updateDovCimeaDossier = (studentId: string, data: Partial<DovCimeaData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevData = s.dovCimeaDossier || {
        preferredRoute: 'CIMEA DiploMe' as const,
        comparabilityStatus: 'Not Started' as const,
        verificationStatus: 'Pending' as const,
        apostilledDegree: false,
        apostilledTranscripts: false,
        certifiedItalianTranslation: false,
      };
      const updated: DovCimeaData = { ...prevData, ...data };
      return {
        ...s,
        dovCimeaDossier: updated,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `DoV / CIMEA dossier updated: ${updated.preferredRoute} (${updated.comparabilityStatus})`,
            user: currentUser?.name || 'Legalization Desk',
            type: 'docs',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const updateVisaProcessDossier = (studentId: string, data: Partial<VisaProcessData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevData = s.visaProcessDossier || {
        visaType: 'National Long-Stay (Type D) Study Visa',
        vfsCenter: '',
        appointmentStatus: 'Pending Booking' as const,
        status: 'File Preparation' as const,
        solvencyAmountDemonstrated: '',
        accommodationProofType: '',
        insurancePolicyNumber: '',
        checklist: [],
      };
      const updated: VisaProcessData = { ...prevData, ...data };
      return {
        ...s,
        visaProcessDossier: updated,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Visa process updated: ${updated.status}`,
            user: currentUser?.name || 'Visa Filing Officer',
            type: 'system',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const updatePreDepartureDossier = (studentId: string, data: Partial<PreDepartureData>) => {
    updateAndPersistStudent(studentId, (s) => {
      const prevData = s.preDepartureDossier || {
        flightBooked: false,
        airportPickupScheduled: false,
        codiceFiscaleStatus: 'Pending' as const,
        forexCardIssued: false,
        eSimActivated: false,
        permessoKitReady: false,
        orientationAttended: false,
        lifecycleStatus: 'Pre-Departure Briefing' as const,
      };
      const updated: PreDepartureData = { ...prevData, ...data };
      return {
        ...s,
        preDepartureDossier: updated,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            date: 'Today',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            action: `Pre-Departure status updated: ${updated.lifecycleStatus}`,
            user: currentUser?.name || 'Arrival Coordinator',
            type: 'system',
          },
          ...s.timeline,
        ],
      };
    });
  };

  const toggleTask = (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)));
    void fetch(`/api/crm/tasks/${encodeURIComponent(taskId)}/toggle`, { method: 'PATCH' }).catch((err) =>
      console.error('Failed to toggle task in SQLite:', err)
    );
  };

  const addStudentNote = (studentId: string, noteText: string) => {
    if (!noteText.trim()) return;
    updateAndPersistStudent(studentId, (s) => ({
      ...s,
      internalNotes: s.internalNotes ? `${noteText}\n---\n${s.internalNotes}` : noteText,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: 'Today',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: `Note Added: "${noteText.slice(0, 60)}"`,
          user: currentUser?.name || 'Staff',
          type: 'counsellor',
        },
        ...s.timeline,
      ],
    }));
  };

  const resetDemoData = async () => {
    await refreshData();
  };

  // Real KPI statistics computed exclusively from disk-backed students
  const stats = {
    totalLeads: students.length,
    contacted: students.filter((s) => isAtOrPastStage(s.stage, 'registered')).length,
    counselling: students.filter((s) => isAtOrPastStage(s.stage, 'counselling')).length,
    enrolled: students.filter((s) => isAtOrPastStage(s.stage, 'enrolled')).length,
    transferredDocs: students.filter((s) => isAtOrPastStage(s.stage, 'documentation')).length,
    inApplication: students.filter((s) => s.stage === 'application').length,
    offerReceived: students.filter(
      (s) => isAtOrPastStage(s.stage, 'offer_received') || (s.offerLetters && s.offerLetters.length > 0)
    ).length,
  };

  return (
    <UpGradWorkflowContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        login,
        logout,
        currentRoute,
        routeViewMode,
        routeRevision,
        setRouteViewMode,
        navigate,
        students,
        selectedStudent,
        setSelectedStudent,
        tasks,
        availableUniversities,
        isLoadingData,
        dataError,
        storageConfig,
        refreshData,
        registerStudent,
        updateStudent,
        advanceToCounselling,
        advanceToEnrolled,
        updateDocumentStatus,
        requestMissingDocs,
        advanceToShortlisting,
        toggleUniversityShortlist,
        sendToStudentApproval,
        recordStudentApproval,
        advanceApplicationStep,
        issueOfferLetter,
        advanceToStage,
        addOfferLetter,
        updateOfferLetter,
        confirmFinalUniversity,
        updateScholarshipDossier,
        updatePreEnrolmentDossier,
        updateDovCimeaDossier,
        updateVisaProcessDossier,
        updatePreDepartureDossier,
        toggleTask,
        addStudentNote,
        resetDemoData,
        stats,
      }}
    >
      {children}
    </UpGradWorkflowContext.Provider>
  );
};

export const useUpGradWorkflow = () => {
  const context = useContext(UpGradWorkflowContext);
  if (!context) {
    throw new Error('useUpGradWorkflow must be used within an UpGradWorkflowProvider');
  }
  return context;
};
