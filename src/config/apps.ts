// 앱 목록(/apps/)에 나오는 순서대로 적습니다.
// 앱을 추가할 때: 여기에 한 항목을 넣고, src/pages/apps/<slug>.astro 상세 페이지를 만듭니다.
export interface AppMeta {
  slug: string;
  name: string;
  kind: string;
  tagline: string;
  icon: string;
  platform: string;
  price: string;
  /** 파일로 내려받는 앱만 적습니다. downloadUrl이 비어 있으면 '준비 중'으로 나옵니다. */
  release?: {
    version: string;
    size: string;
    downloadUrl: string;
  };
}

export const ARAMODE = {
  slug: 'aramode',
  name: '아라모드',
  kind: '안드로이드 앱',
  tagline: '아침, 낮, 밤마다 다른 배경화면으로 바꿔 주는 앱이에요.',
  icon: '/images/aramode/icon.png',
  platform: '안드로이드 8.0 이상',
  price: '무료, 앱 안 광고 없음',
  release: {
    version: '1.0.37',
    size: '약 11.7MB',
    downloadUrl: '',
  },
} satisfies AppMeta;

export const LARIMAR_WEB = {
  slug: 'larimar',
  name: '라리마 아카이브',
  kind: '웹앱',
  tagline: '이 블로그를 홈 화면에 두고 앱처럼 바로 열어 보세요.',
  icon: '/icons/icon-192.png',
  platform: '안드로이드 · 아이폰 · PC',
  price: '무료',
} satisfies AppMeta;

export const APPS: AppMeta[] = [LARIMAR_WEB, ARAMODE];
