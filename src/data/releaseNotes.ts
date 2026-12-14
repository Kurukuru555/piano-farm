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
export const APP_VERSION = '2026.12.14.3';
export const RELEASE_DATE = '2026年12月14日';
export const RELEASE_TITLE = 'コード学習マリオ＆ぴあのポン全16曲！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🎹',
    title: 'マリオが「コード学習」ゲームに進化！',
    detail:
      'メジャー・マイナー・7thなどのコード名に合わせて弾く全15ステージ！2オクターブ鍵盤に押さえる位置が光るガイド付き（ON/OFF切替OK）。',
  },
  {
    emoji: '🎵',
    title: 'ぴあのポン！全16曲・2オクターブ＆テンポ選択',
    detail:
      '1ステージ1曲弾き切りに対応！開始テンポ（×0.60〜×1.20）を選べて1周ごとにテンポUP。エリーゼやカノンなど音域の広い曲は自動で2オクターブ鍵盤になります。',
  },
  {
    emoji: '🌱',
    title: 'ぴあのポンに「練習モード」を追加',
    detail:
      '間違えても止まらない＆ライフが減らない練習モードを搭載！（点数・ハイスコアには記録されません）',
  },
  {
    emoji: '📱',
    title: '横画面（ランドスケープ）対応！',
    detail:
      'スマホを横向きにすると2オクターブ鍵盤が画面いっぱいにワイド表示され、マリオ・ぴあのポンどちらも見やすく弾きやすくなります！',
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
