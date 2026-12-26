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
export const APP_VERSION = '2026.12.26.1';
export const RELEASE_DATE = '2026年12月26日';
export const RELEASE_TITLE = '録音再生がリアルピアノ映像（ハンマー＆弦／ピアノロール）に対応！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🎹',
    title: '録音リプレイに「ハンマー＆弦」＋「光るピアノロール」を搭載！',
    detail:
      'ログタブの録音ライブラリから再生すると、横画面のリアルなグランドピアノ映像で鍵盤・ハンマー・弦の振動・ペダルが演奏に合わせて連動します！「ハンマー＆弦」と「ピアノロール」は再生中いつでもワンタップ切替、50%・75%・100%速度変更やシークバーにも対応。',
  },
  {
    emoji: '⏰',
    title: 'ミニゲームの利用時間を朝6:00〜20:30に最適化',
    detail:
      '夜ふかし防止のため、ミニゲームは朝6:00〜夜20:30のあいだだけ遊べるようになりました。',
  },
  {
    emoji: '🎤',
    title: 'アコースティックピアノ（マイク入力）＆推定練習時間カレンダー',
    detail:
      '生ピアノでもマイク入力で野菜とピノまるを育てられ、毎日の推定練習時間もカレンダーに自動記録されます。',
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
