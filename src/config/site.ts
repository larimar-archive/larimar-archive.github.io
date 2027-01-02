export type GameId = 'mabinogi-mobile' | 'lostark';

export type ArchivistId = 'luka' | 'ruri';

export type PostType =
  | '공략·가이드'
  | '육성·효율'
  | '패치요약'
  | '이벤트·쿠폰'
  | '마감알림'
  | '체크리스트';

export type CategorySlug = 'guides' | 'growth' | 'patch' | 'events' | 'deadline' | 'checklist';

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

export interface ArchivistMeta {
  id: ArchivistId;
  name: string;
  givenName: string;
  shortName: string;
  englishName: string;
  japaneseName: string;
  avatar: string;
  game: GameId;
  intro: string;
  closing: string;
}

export interface CategoryMeta {
  slug: CategorySlug;
  postType: PostType;
  label: string;
  description: string;
  noteByGame: Record<GameId, string>;
}

export const SITE = {
  title: '라리마 아카이브',
  englishTitle: 'Larimar Archive',
  description:
    '루카와 루리 기록관이 정리하는 마비노기 모바일 · 로스트아크 공식 패치노트 요약, 이벤트 체크리스트, 실전 공략 아카이브.',
  url: 'https://larimararchive.com',
  contactEmail: 'larimararchive@gmail.com',
  lang: 'ko',
  locale: 'ko_KR',
  ogImage: '/images/og-larimar-wide.jpg',
  logo: '/images/larimar-logo.svg',
  author: {
    name: '루리카와 루카',
    shortName: '루카 기록관',
    englishName: 'Rurikawa Luka',
    japaneseName: '瑠璃川ルカ',
    role: '루리카와 루카 기록관 (Archivist)',
    greeting:
      '안녕하세요, 라리마 아카이브의 루카 기록관이에요. 쌍둥이 동생 루리 기록관과 함께 길고 복잡한 마비노기 모바일 · 로스트아크 패치노트와 이벤트를 누구나 3분 만에 이해할 수 있게 정리해 두고 있어요.',
    avatar: '/images/luka-avatar.jpg',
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
    // 네이버는 사이트 주소마다 코드가 달라 새 주소와 옛 주소의 코드를 함께 둡니다
    naver: [
      '8288b971281ed9e7e6fb576b595c44f92c149525', // larimararchive.com
      '364c1626d7068bc73baf9f8cadc88da9e49728e9', // larimar-archive.github.io
    ],
  },
  social: {
    github: 'https://github.com/larimar-archive',
    x: 'https://x.com/larimar_archive',
    pixiv: 'https://www.pixiv.net/users/132488304',
  },
} as const;

export const ARCHIVISTS: Record<ArchivistId, ArchivistMeta> = {
  luka: {
    id: 'luka',
    name: '루리카와 루카',
    givenName: '루카',
    shortName: '루카 기록관',
    englishName: 'Rurikawa Luka',
    japaneseName: '瑠璃川ルカ',
    avatar: '/images/luka-avatar.jpg',
    game: 'mabinogi-mobile',
    intro:
      '안녕하세요, 마비노기 모바일을 맡고 있는 루카예요. 패치 날마다 헷갈리는 변경점이나 놓치기 쉬운 쿠폰이 있다면 언제든 편하게 들러 주세요. 처음 오신 분도 이해하기 쉽게 차근차근 정리해 드릴게요!',
    closing:
      '오늘 기록이 모험에 도움이 되었으면 좋겠어요. 다음 패치 때도 핵심만 빠르게 정리해서 남겨둘게요!',
  },
  ruri: {
    id: 'ruri',
    name: '루리카와 루리',
    givenName: '루리',
    shortName: '루리 기록관',
    englishName: 'Rurikawa Ruri',
    japaneseName: '瑠璃川ルリ',
    avatar: '/images/ruri-avatar.jpg',
    game: 'lostark',
    intro:
      '루카의 쌍둥이 동생, 루리입니다. 침착한 편이라 언니로 오해받곤 합니다. 로스트아크 기록을 맡고 있습니다. 공식 공지를 확인해 바뀐 점과 기한부터 적어 둡니다. 필요한 부분만 골라 읽으셔도 됩니다.',
    closing:
      '오늘 기록은 여기까지입니다. 수치와 일정은 바뀔 수 있으니 출발 전에 공식 공지를 한 번 더 확인해 보시기를 권합니다. 무사한 항해를 바랍니다.',
  },
};

export const ARCHIVIST_LIST: ArchivistMeta[] = Object.values(ARCHIVISTS);

export const ARCHIVIST_BY_GAME: Record<GameId, ArchivistMeta> = {
  'mabinogi-mobile': ARCHIVISTS.luka,
  lostark: ARCHIVISTS.ruri,
};

// 이 시각 전에 올라온 로스트아크 글은 본문이 루카의 말투로 쓰여 있어 루카의 기록으로 둡니다
const RURI_SINCE = new Date('2027-01-02T00:00:00+09:00');

export function getPostArchivist(data: {
  game: GameId;
  pubDate: Date;
  archivist?: ArchivistId;
}): ArchivistMeta {
  if (data.archivist) return ARCHIVISTS[data.archivist];
  return data.pubDate < RURI_SINCE ? ARCHIVISTS.luka : ARCHIVIST_BY_GAME[data.game];
}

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

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    slug: 'guides',
    postType: '공략·가이드',
    label: '공략·가이드',
    description: '레이드·어비스·보스 핵심 패턴과 난이도별 대응법, 전술 도식을 정리한 실전 공략 모음이에요.',
    noteByGame: {
      'mabinogi-mobile':
        '마비노기 모바일 시즌 3 레이드·어비스·필드 보스 패턴과 전술 도식을 난이도별로 차근차근 정리해 둔 실전 공략 서고예요.',
      lostark:
        '로스트아크 2부 그림자 레이드·어비스·주요 보스 관문별 기믹과 전술 도식을 한눈에 익힐 수 있는 실전 공략 모음입니다.',
    },
  },
  {
    slug: 'growth',
    postType: '육성·효율',
    label: '육성·효율',
    description: '신규·복귀 모험가 세팅, 전투력 성장, 룬·재련·물물교환 효율을 한눈에 정리한 육성 아카이브예요.',
    noteByGame: {
      'mabinogi-mobile':
        '시즌 3 전투력 육성, 소울스트림·숙련 연계, 고대·신화 룬 세팅과 일일·주간 물물교환 효율까지 핵심만 모아뒀어요.',
      lostark:
        '로스트아크 2부 16부위·슬롯 재련, 신규·복귀 성장 경로, 골드·보석·내실 효율을 시행착오 없이 따라갈 수 있게 정리했습니다.',
    },
  },
  {
    slug: 'patch',
    postType: '패치요약',
    label: '패치요약',
    description: '공식 업데이트 노트와 대형 시즌 개편 사항 중 꼭 알아야 할 변경점만 3분 요약으로 정리했어요.',
    noteByGame: {
      'mabinogi-mobile':
        '마비노기 모바일 공식 패치노트와 시즌 3 주요 보상·시스템 개편 사항을 원문 검증 기준으로 깔끔하게 요약해 드려요.',
      lostark:
        '로스트아크 정기 점검과 2부 대형 업데이트, 밸런스·보상 개편 핵심만 빠르게 훑어볼 수 있게 정리해 둡니다.',
    },
  },
  {
    slug: 'events',
    postType: '이벤트·쿠폰',
    label: '이벤트·쿠폰',
    description: '진행 중인 공식 이벤트 보상, 상점 교환 우선순위, 놓치기 쉬운 쿠폰 코드를 기한별로 모아뒀어요.',
    noteByGame: {
      'mabinogi-mobile':
        '마비노기 모바일 시즌 3 진행 이벤트, 특별 상점 교환 우선순위, 놓치기 아까운 무료 보상과 쿠폰 정보를 모아뒀어요.',
      lostark:
        '로스트아크 윈터·시즌 이벤트, 아크 패스·교환 상점 우선순위와 공식 쿠폰 코드를 마감일 기준으로 정리합니다.',
    },
  },
  {
    slug: 'deadline',
    postType: '마감알림',
    label: '종료·마감',
    description: '곧 끝나는 이벤트와 보상 안내예요. 정기점검과 함께 종료되는 교환 상점과 기간제 삭제 아이템까지 놓치지 않게 정리해 드려요.',
    noteByGame: {
      'mabinogi-mobile':
        '매주 목요일 정기점검과 함께 끝나거나 삭제되는 이벤트·교환 상점·기간제 보상을 전날(수요일) 한눈에 점검해 드려요.',
      lostark:
        '매주 수요일 정기점검과 함께 종료되거나 삭제되는 이벤트 상점·쿠폰·기간제 보상을 전날(화요일) 미리 알려 드립니다.',
    },
  },
  {
    slug: 'checklist',
    postType: '체크리스트',
    label: '체크리스트',
    description: '일일·주간 초기화 루틴과 출발 직전 필수 점검 사항을 체크박스 형태로 빠르게 확인하세요.',
    noteByGame: {
      'mabinogi-mobile':
        '시즌 3 기준 일일·주간 숙제(검은 구멍·소환의 결계·레이드·어비스)를 빠뜨리지 않도록 체크리스트로 정리했어요.',
      lostark:
        '로스트아크 2부 기준 수요일 초기화 전 꼭 챙겨야 할 일일·주간 숙제와 골드·상점 루틴 체크리스트를 모아 두었습니다.',
    },
  },
];

export const CATEGORY_BY_SLUG: Record<CategorySlug, CategoryMeta> = Object.fromEntries(
  CATEGORY_LIST.map((cat) => [cat.slug, cat])
) as Record<CategorySlug, CategoryMeta>;

export const CATEGORY_BY_TYPE: Record<PostType, CategoryMeta> = Object.fromEntries(
  CATEGORY_LIST.map((cat) => [cat.postType, cat])
) as Record<PostType, CategoryMeta>;

export function getCategoryUrl(game: GameId, postType: PostType): string {
  return `/${game}/${CATEGORY_BY_TYPE[postType].slug}/`;
}
