import type { DocsStudentRecord } from '../services/presumeApi';

export const COUNSELLOR_OPTIONS = [
  'Neha Sharma',
  'Utsav Sahu',
  'Riya Malhotra',
  'Kabir Verma',
] as const;

export const STUDENT_AVATAR_POOL = [
  '/avatars/rahul.png',
  '/avatars/ananya.png',
  '/avatars/rohit.png',
  '/avatars/sneha.png',
  '/avatars/amit.png',
  '/avatars/priya.png',
  '/avatars/vikram.png',
  '/avatars/neha_kapoor.png',
];

export function normalizeCounsellorName(raw?: string | null): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || /^assigned counsellor$/i.test(trimmed) || /^unassigned$/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function getCounsellorList(students: DocsStudentRecord[]): string[] {
  const seen = new Set<string>(COUNSELLOR_OPTIONS);
  for (const st of students) {
    const clean = normalizeCounsellorName(st.counsellor);
    if (clean) seen.add(clean);
  }
  return Array.from(seen);
}

export function matchesCounsellorFilter(
  student: DocsStudentRecord,
  selectedCounsellor: string
): boolean {
  if (!selectedCounsellor || selectedCounsellor === 'ALL') return true;
  return normalizeCounsellorName(student.counsellor).toLowerCase() === selectedCounsellor.trim().toLowerCase();
}
