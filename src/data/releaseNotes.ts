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
export const APP_VERSION = '2026.12.15.3';
export const RELEASE_DATE = '2026年12月15日';
export const RELEASE_TITLE = 'ぴあのポン最上級クラシック両手＆お手本・伴奏対応！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '👑',
    title: 'ぴあのポン最上級に本格両手クラシック名曲4曲を追加！',
    detail:
      'カノン【両手】・月光ソナタ第1楽章【両手】・ショパン ノクターン【両手】・運命【両手】を3オクターブ同時押しで演奏できます！',
  },
  {
    emoji: '🥁',
    title: 'ドラムスティック4カウント＆曲別伴奏＆お手本演奏',
    detail:
      '全20曲に「🔊 お手本演奏（鍵盤ガイド連動）」、開始前の4カウント、曲別伴奏（ON/OFF切替可）を追加しました！',
  },
  {
    emoji: '⚫',
    title: '黒鍵の玉をくっきり黒丸デザインに改善',
    detail:
      '黒鍵のおんぷ玉を黒丸枠＋黄色文字で表示し、白鍵と一目で区別できるようになりました。',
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
