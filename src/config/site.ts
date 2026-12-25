export type GameId = 'mabinogi-mobile' | 'lostark';

export interface GameMeta {
  id: GameId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accent: string;
  officialName: string;
  officialUrl: string;
}

export const SITE = {
  title: '라리마 아카이브',
  englishTitle: 'Larimar Archive',
  description:
    '하늘빛 기록관 라리마가 정리하는 마비노기 모바일 · 로스트아크 공식 패치노트 요약, 이벤트 체크리스트, 실전 공략 아카이브.',
  url: 'https://larimar-archive.github.io',
  lang: 'ko',
  locale: 'ko_KR',
  author: {
    name: '라리마',
    englishName: 'Larimar',
    role: '하늘빛 기록관 (Archivist)',
    greeting:
      '안녕하세요, 하늘빛 기록실의 기록관 라리마예요. 길고 복잡한 게임 패치노트와 이벤트를 누구나 3분 만에 이해할 수 있게 정리해 두고 있어요.',
    avatar: '/images/larimar-avatar.jpg',
    banner: '/images/larimar-banner.svg',
  },
  // 애드센스 승인 후 enabled를 true로 바꾸고 clientId와 slot ID를 채우면 자동 활성화됩니다.
  adsense: {
    enabled: false,
    clientId: 'ca-pub-XXXXXXXXXXXXXXXX',
    slots: {
      top: '',
      inArticle: '',
      bottom: '',
    },
  },
  // Google Analytics 4 측정 ID (예: G-XXXXXXXXXX)
  ga4Id: 'G-5RQT4GJEFW',
  // Google Search Console / Naver Search Advisor 소유권 확인 메타태그 값
  verification: {
    google: 'QHRI8L28tr6Vi89laJ4wPUyMX43WvHO0wpko7WyVZD0',
    naver: '364c1626d7068bc73baf9f8cadc88da9e49728e9',
  },
  social: {
    github: 'https://github.com/larimar-archive',
  },
} as const;

export const GAMES: Record<GameId, GameMeta> = {
  'mabinogi-mobile': {
    id: 'mabinogi-mobile',
    name: '마비노기 모바일',
    shortName: '마비노기 모바일',
    tagline: '에린의 업데이트 · 시즌 패치 · 생활 & 레이드 기록',
    description:
      '마비노기 모바일 공식 업데이트 요약, 신규 지역·레이드·룬 변경점, 복귀/초보 모험가 체크리스트를 정리합니다.',
    accent: '#0284c7',
    officialName: '마비노기 모바일 공식 홈페이지',
    officialUrl: 'https://mabinogimobile.nexon.com',
  },
  lostark: {
    id: 'lostark',
    name: '로스트아크',
    shortName: '로스트아크',
    tagline: '아크라시아 패치노트 · 이벤트 · 쿠폰 & 숙제 정리',
    description:
      '로스트아크 정기 업데이트 요약, 신규 클래스·2부 시스템 변경점, 진행 중인 이벤트·쿠폰 마감일을 한눈에 정리합니다.',
    accent: '#2563eb',
    officialName: '로스트아크 공식 홈페이지',
    officialUrl: 'https://lostark.game.onstove.com',
  },
};

export const GAME_LIST: GameMeta[] = Object.values(GAMES);
