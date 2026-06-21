import pc from 'picocolors';
import type { Status } from '../storage.js';

export function formatRelativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay > 0) return `${diffDay}d ago`;
  if (diffHour > 0) return `${diffHour}h ago`;
  if (diffMin > 0) return `${diffMin}m ago`;
  return `${diffSec}s ago`;
}

export function getStatusMeta(status?: Status): {
  emoji: string;
  color: (str: string) => string;
  label: string;
} {
  switch (status) {
    case 'todo':
      return { emoji: '🟦', color: pc.blue, label: 'todo' };
    case 'in-progress':
      return { emoji: '🟡', color: pc.yellow, label: 'in-progress' };
    case 'blocked':
      return { emoji: '🔴', color: pc.red, label: 'blocked' };
    case 'review':
      return { emoji: '🟢', color: pc.green, label: 'review' };
    case 'done':
      return { emoji: '✅', color: pc.gray, label: 'done' };
    default:
      return { emoji: '⬜', color: pc.dim, label: 'none' };
  }
}
