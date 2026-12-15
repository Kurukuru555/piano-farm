export interface ReleaseNoteItem {
  emoji: string;
  title: string;
  detail: string;
}

/**
 * Bump APP_VERSION whenever a new user-facing update is released.
 * Users who checked "次回から表示しない" for an older version will automatically
 * see the notice again when APP_VERSION changes.
 */
export const APP_VERSION = '2026.12.15.5';
export const RELEASE_DATE = '2026年12月15日';
export const RELEASE_TITLE = 'アコースティックピアノ（マイク入力）対応＆推定練習時間をカレンダー記録！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🎤',
    title: 'アコースティックピアノ（マイク入力）に対応！',
    detail:
      '右上の「ピアノ接続」からマイク入力をONにすると、Bluetooth不要で生ピアノの音から野菜育成・ピノまる成長・練習記録ができます！畑タブに音量メーターと感度スライダーも表示されます。',
  },
  {
    emoji: '⏱️',
    title: '毎日の推定練習時間をカレンダーに自動記録',
    detail:
      '演奏中の打鍵間隔から実際の練習時間を自動計測！ログタブのカレンダー各日・月間合計・直近7日間グラフに練習時間が表示されるようになりました。',
  },
  {
    emoji: '🎹',
    title: 'ピノまるの演奏会をBluetooth MIDIでも安定再生',
    detail:
      'Android ChromeでのBluetooth MIDI送信を最適化し、和音や速いフレーズも電子ピアノ本体から途切れず綺麗に鳴るようになりました。',
  },
];

export const UPDATE_DISMISSED_STORAGE_KEY = 'piano_farm_dismissed_update_version';

export function shouldShowUpdateNotice(): boolean {
  try {
    return localStorage.getItem(UPDATE_DISMISSED_STORAGE_KEY) !== APP_VERSION;
  } catch {
    return true;
  }
}

export function dismissUpdateNoticeForeverForCurrentVersion(): void {
  try {
    localStorage.setItem(UPDATE_DISMISSED_STORAGE_KEY, APP_VERSION);
  } catch {
    // ignore storage errors
  }
}
