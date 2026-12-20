import { SkyPhase } from '../types/game';

export interface TimePowerInfo {
  multiplier: number; // 0.00 to 2.00
  isSleepTime: boolean;
  isGameTime: boolean; // 06:00 (360) .. 20:29 (1229); locked from 20:30 to 05:59
  gameTimeStatusText: string;
  skyPhase: SkyPhase;
  phaseLabel: string;
  remainingTo21Text: string;
  formattedTime: string;
  minutesOfDay: number;
}

/**
 * Computes the continuous 1-minute growth multiplier curve:
 * - 06:00 - 15:00 (360..900): 2.00x (fixed peak)
 * - 15:00 - 20:00 (900..1200): 2.00 -> 1.00 linearly (-1/300 per minute)
 * - 20:00 - 21:00 (1200..1260): 1.00 -> 0.00 linearly (-1/60 per minute)
 * - 21:00 - 05:59 (>=1260 or <360): 0.00x (sleep time)
 */
export function getTimePowerInfo(date: Date): TimePowerInfo {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const minutesOfDay = hours * 60 + minutes;

  let multiplier = 0;
  let isSleepTime = false;

  if (minutesOfDay >= 360 && minutesOfDay <= 900) {
    multiplier = 2.0;
  } else if (minutesOfDay > 900 && minutesOfDay <= 1200) {
    multiplier = 2.0 - (minutesOfDay - 900) / 300;
  } else if (minutesOfDay > 1200 && minutesOfDay < 1260) {
    multiplier = 1.0 - (minutesOfDay - 1200) / 60;
  } else {
    multiplier = 0.0;
    isSleepTime = true;
  }

  multiplier = Math.max(0, Math.min(2, multiplier));

  let skyPhase: SkyPhase = 'day';
  let phaseLabel = '太陽パワー全開';

  if (minutesOfDay >= 360 && minutesOfDay < 660) {
    skyPhase = 'morning';
    phaseLabel = '朝の太陽タイム';
  } else if (minutesOfDay >= 660 && minutesOfDay <= 900) {
    skyPhase = 'day';
    phaseLabel = '太陽ピークタイム';
  } else if (minutesOfDay > 900 && minutesOfDay < 1200) {
    skyPhase = 'sunset';
    phaseLabel = '夕暮れタイム';
  } else if (minutesOfDay >= 1200 && minutesOfDay < 1260) {
    skyPhase = 'dusk';
    phaseLabel = 'もうすぐおやすみ';
  } else {
    skyPhase = 'night';
    phaseLabel = 'おやすみタイム';
  }

  let remainingTo21Text = '';
  if (!isSleepTime) {
    const minsLeft = 1260 - minutesOfDay;
    const h = Math.floor(minsLeft / 60);
    const m = minsLeft % 60;
    if (h > 0) {
      remainingTo21Text = `21時まで あと${h}時間${m.toString().padStart(2, '0')}分`;
    } else {
      remainingTo21Text = `21時まで あと${m}分`;
    }
  } else {
    // Calculate time until 6:00 AM
    const minsUntil6 = minutesOfDay >= 1260 ? 1440 - minutesOfDay + 360 : 360 - minutesOfDay;
    const h = Math.floor(minsUntil6 / 60);
    const m = minsUntil6 % 60;
    remainingTo21Text = `おやすみ中（6時まで ${h}時間${m.toString().padStart(2, '0')}分）`;
  }

  const formattedTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  // Mini-games are available strictly from 06:00 (360) until 20:30 (1230)
  const isGameTime = minutesOfDay >= 360 && minutesOfDay < 1230;
  let gameTimeStatusText = '';
  if (isGameTime) {
    const minsLeft = 1230 - minutesOfDay;
    const h = Math.floor(minsLeft / 60);
    const m = minsLeft % 60;
    gameTimeStatusText =
      h > 0
        ? `20:30まで あと${h}時間${m.toString().padStart(2, '0')}分`
        : `20:30まで あと${m}分`;
  } else {
    const minsUntil6 = minutesOfDay >= 1230 ? 1440 - minutesOfDay + 360 : 360 - minutesOfDay;
    const h = Math.floor(minsUntil6 / 60);
    const m = minsUntil6 % 60;
    gameTimeStatusText = `朝6:00まで あと${h}時間${m.toString().padStart(2, '0')}分`;
  }

  return {
    multiplier,
    isSleepTime,
    isGameTime,
    gameTimeStatusText,
    skyPhase,
    phaseLabel,
    remainingTo21Text,
    formattedTime,
    minutesOfDay,
  };
}
