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
export const APP_VERSION = '2026.12.26.2';
export const RELEASE_DATE = '2026年12月26日';
export const RELEASE_TITLE = '大型リニューアル！「ぴのまるの音楽ハウス」＆おんぷ精霊コレクション誕生！';

export const RELEASE_ITEMS: ReleaseNoteItem[] = [
  {
    emoji: '🏡',
    title: 'あつ森×トモコレ風「ピノまるの音楽ハウス」に進化！',
    detail:
      'ピノまるのレベル・貯めたコイン・カレンダー・録音・ゲームは100%引き継ぎ！壁紙・床・家具（最大12枠まで増築！）やピノまるの着せ替えを自由にコーデして、おやつをあげておしゃべり＆なかよし度アップを楽しめます。',
  },
  {
    emoji: '🥚',
    title: '弾き方で生まれる「おんぷ精霊」全30種＋キラ色違い！',
    detail:
      'ピアノを弾いて「音のタマゴ」をあたためると、高音・低音・和音・表現力・時間帯に合わせていろんな精霊が誕生！ニックネームをつけてお部屋に最大5匹招待できます（★5強化＆キラ色違いあり）。',
  },
  {
    emoji: '🎰',
    title: '毎日もらえるガチャチケ＆日替わりセレクトショップ',
    detail:
      '毎日500打鍵・1,000打鍵でガチャチケットをプレゼント！家具ガチャ・着せ替えガチャや、日替わりのセレクトショップ＆おやつ屋さんで半年以上ずっと楽しめます。',
  },
  {
    emoji: '🎹',
    title: '録音再生がリアルピアノ映像（ハンマー＆弦／ピアノロール）に対応',
    detail:
      'ログタブの録音ライブラリから再生すると、横画面のリアルなグランドピアノ＆光るピアノロールで楽しめます。',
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
