import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Flame, Sparkles } from 'lucide-react';
import { formatPracticeDuration, getEstimatedPracticeSeconds } from '../lib/practiceTime';
import { playSfx } from '../lib/sfx';
import { DailyPracticeLog } from '../types/game';

interface PracticeCalendarProps {
  dailyLogs: Record<string, DailyPracticeLog>;
  todayKey: string;
  streakDays: number;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
const DAILY_GOAL_KEYSTROKES = 5000; // ~20 minutes of active piano practice
const DAILY_GOAL_SECONDS = 1200; // 20 minutes

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function toDateKey(year: number, monthZeroBased: number, day: number): string {
  return `${year}-${pad2(monthZeroBased + 1)}-${pad2(day)}`;
}

function getStampTier(keystrokes: number, practiceSeconds = 0): {
  emoji: string;
  cellClass: string;
  label: string;
} {
  if (practiceSeconds >= DAILY_GOAL_SECONDS || keystrokes >= DAILY_GOAL_KEYSTROKES) {
    return {
      emoji: '💮',
      cellClass: 'bg-emerald-500 text-white border-emerald-600 shadow-2xs',
      label: 'はなまる（20分達成！）',
    };
  }
  if (keystrokes >= 1500) {
    return {
      emoji: '🌿',
      cellClass: 'bg-emerald-200 text-emerald-950 border-emerald-300',
      label: 'しっかり練習',
    };
  }
  if (keystrokes > 0) {
    return {
      emoji: '🌱',
      cellClass: 'bg-lime-100 text-lime-900 border-lime-300',
      label: 'ちょこっと練習',
    };
  }
  return {
    emoji: '',
    cellClass: 'bg-amber-50/50 text-stone-500 border-amber-100',
    label: 'おやすみ',
  };
}

export const PracticeCalendar: React.FC<PracticeCalendarProps> = ({
  dailyLogs,
  todayKey,
  streakDays,
}) => {
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayKey.split('-').map(Number);
    return [y || new Date().getFullYear(), (m || 1) - 1];
  }, [todayKey]);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const monthStats = useMemo(() => {
    let practicedDays = 0;
    let hanamaruDays = 0;
    let totalKeys = 0;
    let totalSeconds = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const k = toDateKey(viewYear, viewMonth, d);
      const log = dailyLogs[k];
      if (log && log.keystrokes > 0) {
        practicedDays++;
        totalKeys += log.keystrokes;
        const sec = getEstimatedPracticeSeconds(log);
        totalSeconds += sec;
        if (sec >= DAILY_GOAL_SECONDS || log.keystrokes >= DAILY_GOAL_KEYSTROKES) hanamaruDays++;
      }
    }
    return { practicedDays, hanamaruDays, totalKeys, totalSeconds };
  }, [dailyLogs, daysInMonth, viewMonth, viewYear]);

  // Last 7 days bar chart data
  const last7Days = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    const base = new Date(y, (m || 1) - 1, d || 1);
    const items: Array<{
      key: string;
      label: string;
      keystrokes: number;
      seconds: number;
      isToday: boolean;
    }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const dt = new Date(base);
      dt.setDate(base.getDate() - offset);
      const key = toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const log = dailyLogs[key];
      items.push({
        key,
        label: `${dt.getMonth() + 1}/${dt.getDate()}`,
        keystrokes: log?.keystrokes || 0,
        seconds: getEstimatedPracticeSeconds(log),
        isToday: offset === 0,
      });
    }
    return items;
  }, [dailyLogs, todayKey]);

  const max7DayKeys = Math.max(
    DAILY_GOAL_KEYSTROKES,
    ...last7Days.map((x) => x.keystrokes)
  );

  const goPrevMonth = () => {
    playSfx('tap');
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    playSfx('tap');
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectedLog = dailyLogs[selectedDateKey];
  const selectedSeconds = getEstimatedPracticeSeconds(selectedLog);
  const selectedTier = getStampTier(selectedLog?.keystrokes || 0, selectedSeconds);
  const selectedDurationLabel = formatPracticeDuration(selectedSeconds);

  return (
    <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-3">
      {/* Header & Month Navigation */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Calendar className="w-4 h-4 text-emerald-600" />
          練習スタンプカレンダー
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="前の月"
            className="p-1 rounded-lg bg-amber-100/80 hover:bg-amber-200 text-stone-700 active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-[82px] text-center text-xs font-black text-stone-800 tabular-nums">
            {viewYear}年{viewMonth + 1}月
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="次の月"
            className="p-1 rounded-lg bg-amber-100/80 hover:bg-amber-200 text-stone-700 active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Monthly Summary Pills */}
      <div className="grid grid-cols-2 gap-1.5 text-center text-[10px] font-bold">
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-1.5">
          <div className="text-emerald-700">今月の練習日</div>
          <div className="text-sm font-black text-emerald-950 tabular-nums">
            {monthStats.practicedDays}
            <span className="text-[10px] font-bold"> / {daysInMonth}日</span>
          </div>
        </div>
        <div className="rounded-xl bg-sky-50 border border-sky-200 py-1.5">
          <div className="text-sky-700 flex items-center justify-center gap-0.5">
            <Clock className="w-3 h-3" /> 今月の推定練習時間
          </div>
          <div className="text-sm font-black text-sky-950 tabular-nums">
            {formatPracticeDuration(monthStats.totalSeconds)}
          </div>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 py-1.5">
          <div className="text-amber-700">💮 はなまる</div>
          <div className="text-sm font-black text-amber-950 tabular-nums">
            {monthStats.hanamaruDays}日
          </div>
        </div>
        <div className="rounded-xl bg-orange-50 border border-orange-200 py-1.5">
          <div className="text-orange-700 flex items-center justify-center gap-0.5">
            <Flame className="w-3 h-3" /> 連続記録
          </div>
          <div className="text-sm font-black text-orange-950 tabular-nums">
            {streakDays}日
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold mb-1">
          {WEEKDAYS.map((w, idx) => (
            <div
              key={w}
              className={
                idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-sky-600' : 'text-stone-500'
              }
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`empty-${i}`} className="h-12" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dateKey = toDateKey(viewYear, viewMonth, day);
            const log = dailyLogs[dateKey];
            const daySeconds = getEstimatedPracticeSeconds(log);
            const tier = getStampTier(log?.keystrokes || 0, daySeconds);
            const dayTimeCompact = formatPracticeDuration(daySeconds, true);
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selectedDateKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setSelectedDateKey(dateKey);
                }}
                className={`relative h-12 rounded-xl border flex flex-col items-center justify-center transition-all active:scale-95 ${tier.cellClass} ${
                  isSelected
                    ? 'ring-2 ring-amber-500 ring-offset-1 z-10'
                    : isToday
                      ? 'ring-2 ring-sky-400'
                      : ''
                }`}
              >
                <span className="text-[10px] font-extrabold leading-none tabular-nums">
                  {day}
                </span>
                <span className="text-[11px] leading-none mt-0.5 min-h-[12px]">
                  {tier.emoji}
                </span>
                {dayTimeCompact && (
                  <span className="text-[8px] font-extrabold leading-none mt-0.5 tabular-nums opacity-90">
                    {dayTimeCompact}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-bold text-stone-500">
          <span>🌱 1〜1,499打鍵</span>
          <span>🌿 1,500打鍵〜</span>
          <span>💮 20分達成！(5,000打鍵)</span>
        </div>
      </div>

      {/* Selected Day Detail Card */}
      <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div>
          <div className="font-extrabold text-stone-800 flex items-center gap-1.5 flex-wrap">
            <span>
              {(() => {
                const [y, m, d] = selectedDateKey.split('-').map(Number);
                return y && m && d ? `${y}年${m}月${d}日` : selectedDateKey;
              })()}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-amber-200 text-stone-700">
              {selectedTier.emoji} {selectedTier.label}
            </span>
          </div>
          {selectedLog && selectedLog.keystrokes > 0 ? (
            <div className="text-[11px] text-stone-600 mt-1 space-y-0.5 tabular-nums">
              <div className="font-extrabold text-sky-800 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                推定練習時間：{selectedDurationLabel}
                <span className="text-[10px] font-semibold text-stone-500">
                  （{selectedLog.keystrokes.toLocaleString()}打鍵）
                </span>
              </div>
              <div>
                成長 {Math.floor(selectedLog.pointsEarned).toLocaleString()}pt ・ 最高表現力{' '}
                {selectedLog.bestExpressiveness}点
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-stone-500 mt-0.5">
              この日の練習記録はありません
            </div>
          )}
        </div>
      </div>

      {/* Last 7 Days Practice Bar Chart */}
      <div className="pt-1 border-t border-amber-100">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-stone-700 mb-2">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            直近7日間の打鍵グラフ
          </span>
          <span className="text-[10px] font-bold text-emerald-700">
            点線 = 20分目標 (5,000打鍵)
          </span>
        </div>

        <div className="relative h-20 flex items-end gap-1.5 pt-2">
          {/* 1000-keystroke daily goal line */}
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-400/80"
            style={{ bottom: `${Math.round((DAILY_GOAL_KEYSTROKES / max7DayKeys) * 100)}%` }}
          />

          {last7Days.map((d) => {
            const hPct =
              d.keystrokes > 0
                ? Math.max(8, Math.round((d.keystrokes / max7DayKeys) * 100))
                : 3;
            const hitGoal = d.keystrokes >= DAILY_GOAL_KEYSTROKES;
            return (
              <div key={d.key} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      hitGoal
                        ? 'bg-gradient-to-t from-emerald-500 to-amber-400'
                        : d.keystrokes > 0
                          ? 'bg-emerald-400'
                          : 'bg-stone-200'
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                </div>
                <span
                  className={`text-[9px] font-bold tabular-nums leading-tight ${
                    d.isToday ? 'text-emerald-700 font-black' : 'text-stone-500'
                  }`}
                >
                  {d.label}
                </span>
                <span className="text-[8px] font-bold text-sky-700 tabular-nums leading-none min-h-[9px]">
                  {d.seconds > 0 ? formatPracticeDuration(d.seconds, true) : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
