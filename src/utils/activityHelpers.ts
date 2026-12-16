import {
  Award,
  Building2,
  Clock,
  FileCheck2,
  GraduationCap,
  Lock,
  Send,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import { ActivityHistoryItem } from '../services/presumeApi';

export interface ActivityVisualMeta {
  icon: LucideIcon;
  iconColor: string;
  badgeColor: string;
  categoryLabel: string;
}

export function getActivityVisual(
  category: ActivityHistoryItem['category']
): ActivityVisualMeta {
  switch (category) {
    case 'offer':
      return {
        icon: Award,
        iconColor: 'text-emerald-600 bg-emerald-50',
        badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        categoryLabel: 'Offer Letter',
      };
    case 'final':
      return {
        icon: Building2,
        iconColor: 'text-purple-600 bg-purple-50',
        badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
        categoryLabel: 'Final University',
      };
    case 'lock':
      return {
        icon: Lock,
        iconColor: 'text-amber-600 bg-amber-50',
        badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
        categoryLabel: 'Lock & Access',
      };
    case 'applications':
      return {
        icon: Send,
        iconColor: 'text-[#087cf5] bg-blue-50',
        badgeColor: 'bg-blue-50 text-[#087cf5] border-blue-200',
        categoryLabel: 'Applications',
      };
    case 'docs':
      return {
        icon: FileCheck2,
        iconColor: 'text-violet-600 bg-violet-50',
        badgeColor: 'bg-violet-50 text-violet-700 border-violet-200',
        categoryLabel: 'Documentation',
      };
    case 'approval':
      return {
        icon: UserCheck,
        iconColor: 'text-indigo-600 bg-indigo-50',
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        categoryLabel: 'Profile Approval',
      };
    case 'shortlist':
      return {
        icon: GraduationCap,
        iconColor: 'text-sky-600 bg-sky-50',
        badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
        categoryLabel: 'Shortlisting',
      };
    default:
      return {
        icon: Clock,
        iconColor: 'text-slate-600 bg-slate-100',
        badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
        categoryLabel: 'Profile Update',
      };
  }
}

export function formatRelativeActivityTime(timestampMs: number, createdAt?: string): string {
  const ms = timestampMs || (createdAt ? Date.parse(createdAt) : 0);
  if (!ms || Number.isNaN(ms)) return '-';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}
