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
export const APP_VERSION = '2026.12.14.5';
export const RELEASE_DATE = '2026年12月14日';
export const RELEASE_TITLE = 'ゲームタブ新設＆ピノまるオリジナルピアノ曲8曲！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🎼',
    title: 'ピノまるのオリジナルピアノ曲（全8曲）',
    detail:
      'レベルが上がるとピノまるの演奏が超技巧に進化！Lv.1「ふたばのワルツ」からLv.100「超絶技巧ラプソディ」まで、CASIO接続時はピアノ本体から、非接続時はグランドピアノ音源で聴けます。',
  },
  {
    emoji: '🎮',
    title: '「ゲーム」専用タブを新設！',
    detail:
      'ぴあのポン！（全16曲・練習・ドラム）、マリオ・コード冒険（全15面）、コインコンボを下の「ゲーム」タブにまとめました。',
  },
  {
    emoji: '🎹',
    title: '音源の読み込み完了待ち＆高解像度横画面',
    detail:
      'スマホ音源を使うときはグランドピアノ音源の読み込み完了を待ってから再生・ゲーム開始するように改善しました。',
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
