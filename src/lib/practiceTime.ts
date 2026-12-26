import { DailyPracticeLog } from '../types/game';

/**
 * Returns recorded practice seconds for a daily log, falling back to an
 * estimate (~90 keystrokes per minute = 1.5 keys/sec) for older logs recorded
 * before duration tracking was added.
 */
export function getEstimatedPracticeSeconds(log?: DailyPracticeLog | null): number {
  if (!log || log.keystrokes <= 0) return 0;
  if (typeof log.practiceSeconds === 'number' && log.practiceSeconds > 0) {
    return Math.round(log.practiceSeconds);
  }
  // Fallback for legacy logs (~5,000 keystrokes per 20 min ≈ 4.16 keys/sec)
  return Math.max(1, Math.round(log.keystrokes / 4.16));
}

/**
 * Formats seconds into a compact Japanese duration string for calendar cells
 * and detail panels (e.g. "1分未満", "15分", "1時間20分").
 */
export function formatPracticeDuration(seconds: number, compact = false): string {
  if (seconds <= 0) return compact ? '' : '0分';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 1) {
    return compact ? '<1m' : '1分未満';
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (compact) {
    if (hours > 0) return mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
    return `${totalMinutes}分`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours}時間${mins}分` : `${hours}時間`;
  }
  return `${totalMinutes}分`;
}
