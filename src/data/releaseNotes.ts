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
export const APP_VERSION = '2026.12.15.2';
export const RELEASE_DATE = '2026年12月15日';
export const RELEASE_TITLE = '最上級「旅立ちの日に」フルコーラス＆黒鍵くっきり対応！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🥁',
    title: 'ぴあのポンにドラムスティック4カウント＆曲別伴奏を追加！',
    detail:
      '曲の開始前に「1・2・3・4」のスティックカウントが鳴り、テンポに完全同期した伴奏付きで演奏できます（曲選択画面で伴奏ON/OFF切替可）。',
  },
  {
    emoji: '🎓',
    title: 'ぴあのポン最上級「旅立ちの日に（小学校Ver）」4アレンジ追加！',
    detail:
      'フルコーラスを「片手EASY」「両手EASY」「片手オリジナル（原調B♭）」「両手オリジナル（3オクターブ同時押し対応）」の4段階で挑戦できます！',
  },
  {
    emoji: '⚫',
    title: '黒鍵の玉をくっきり黒丸デザインに改善',
    detail:
      '黒鍵のおんぷ玉を黒丸枠＋黄色文字で表示し、白鍵と一目で区別できるようになりました。',
  },
  {
    emoji: '🎼',
    title: 'ゲームタブ新設＆ピノまるオリジナルピアノ曲8曲',
    detail:
      'レベルが上がるとピノまるの演奏が超技巧に進化！CASIO接続時はピアノ本体から自動演奏されます。',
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
