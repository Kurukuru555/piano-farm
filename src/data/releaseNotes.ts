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
export const APP_VERSION = '2026.12.15.4';
export const RELEASE_DATE = '2026年12月15日';
export const RELEASE_TITLE = '最上級を原典スコアから忠実再現＆半透明ピアノロール延長！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '👑',
    title: '最上級4曲を Mutopia Project 原典スコアから忠実再現！',
    detail:
      'バッハ前奏曲ハ長調・エリーゼのために・月光ソナタ第1楽章・ショパン ノクターンOp.9-2を原典MIDIから抽出！「🖐右手 / 🤚左手 / 👐両手」を切り替えて練習＆お手本再生できます。',
  },
  {
    emoji: '🎹',
    title: '鍵盤を上まで半透明延長（ピアノロールガイド）',
    detail:
      '白鍵・黒鍵のレーンが上に向かって半透明で伸びるようになり、どの鍵盤に玉が落ちてくるか一目で分かるようになりました！',
  },
  {
    emoji: '📱',
    title: '曲選択画面を横画面2ペインに最適化',
    detail:
      '左に設定サイドバー、右に広い曲リストを配置して選びやすくしました。',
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
