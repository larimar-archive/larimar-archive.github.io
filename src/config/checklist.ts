/**
 * 숙제 체크판 항목과 초기화 시각.
 * 횟수와 초기화 시각을 공식 자료나 게임 안에서 확인한 항목만 기본으로 켭니다.
 * (뱅가드 브리치, 필드 보스, 길드 출석, 소울 골드 구매는 2027-01-01 운영자가 게임에서 확인)
 * 하나라도 확인하지 못한 항목은 unverified: true 로 두면 처음에 꺼져 있습니다.
 */
export type GameKey = 'lostark' | 'mabinogi-mobile';

/** 초기화 주기. 모두 한국 시간 오전 6시 기준입니다. */
export type Reset = 'daily' | 'mon' | 'wed' | 'thu';

export interface Task {
  /** 저장에 쓰는 값이라 한번 공개한 뒤에는 바꾸지 않습니다. */
  id: string;
  name: string;
  note: string;
  reset: Reset;
  max: number;
  /** true면 캐릭터와 상관없이 한 번만 표시합니다. */
  shared?: boolean;
  unverified?: boolean;
  /** 이 시각이 지나면 목록에서 사라집니다. */
  until?: string;
}

export interface GameChecklist {
  key: GameKey;
  name: string;
  sharedLabel: string;
  weekly: Reset;
  footnote?: string;
  tasks: Task[];
}

export const RESET_LABEL: Record<Reset, string> = {
  daily: '매일 06:00',
  mon: '월요일 06:00',
  wed: '수요일 06:00',
  thu: '목요일 06:00',
};

export const CHECKLISTS: GameChecklist[] = [
  {
    key: 'lostark',
    name: '로스트아크',
    sharedLabel: '계정 · 원정대 공통',
    weekly: 'wed',
    tasks: [
      { id: 'request', name: '모험가 의뢰', note: '캐릭터마다 하루 5회', reset: 'daily', max: 5 },
      { id: 'gold', name: '엔드 콘텐츠 골드', note: '골드 캐릭터 주 2회', reset: 'wed', max: 2 },
      { id: 'belgardin', name: '벨가르딘', note: '주 1회 입장', reset: 'wed', max: 1 },
      { id: 'serka', name: '세르카', note: '주 1회 입장', reset: 'wed', max: 1 },
      { id: 'cathedral', name: '지평의 성당', note: '주 1회 입장', reset: 'wed', max: 1 },
      { id: 'compass', name: '황금 나침반', note: '캐릭터 600 XP 채우기', reset: 'wed', max: 1 },
      { id: 'heaven', name: '낙원 천상', note: '주 5회', reset: 'wed', max: 5, unverified: true },
      { id: 'proof', name: '낙원 증명', note: '내 기록 단계 이상 도전', reset: 'wed', max: 1, unverified: true },
      { id: 'frontier', name: '가디언 프론티어', note: '주간 기록 남기기', reset: 'wed', max: 1, unverified: true },
      { id: 'guild', name: '길드 활동', note: '활동 포인트 100점 이상', reset: 'wed', max: 1, unverified: true },
      { id: 'island', name: '모험 섬', note: '계정 · 하루 1회', reset: 'daily', max: 1, shared: true },
      { id: 'voyage', name: '항해 선원 임무', note: '원정대 · 하루 3개', reset: 'daily', max: 3, shared: true },
      { id: 'dispatch', name: '동료 원정대 파견', note: '원정대 · 던전별 하루 1장', reset: 'daily', max: 1, shared: true, unverified: true },
      { id: 'worldboss', name: '월드 보스', note: '계정 · 주 1회 (화·금·일 등장)', reset: 'wed', max: 1, shared: true },
      { id: 'compass-roster', name: '황금 나침반', note: '원정대 400 XP 채우기', reset: 'wed', max: 1, shared: true },
      { id: 'aldebaran', name: '알데바란 모험 상단', note: '원정대 · 주간 상한 · 3/17까지', reset: 'wed', max: 1, shared: true, until: '2027-03-17T06:00:00+09:00' },
    ],
  },
  {
    key: 'mabinogi-mobile',
    name: '마비노기 모바일',
    sharedLabel: '서버 공통',
    weekly: 'mon',
    footnote:
      '검은 구멍, 요일 던전, 소환의 결계, 레이드, 펫 원정대는 캐릭터별인지 공식 안내에 적혀 있지 않아 캐릭터별로 표시했습니다.',
    tasks: [
      { id: 'hole', name: '검은 구멍', note: '하루 1회 · 다음 날로 넘어가지 않음', reset: 'daily', max: 1 },
      { id: 'weekday', name: '요일 던전', note: '하루 1회', reset: 'daily', max: 1 },
      { id: 'hole-extra', name: '검은 구멍 초과 탐험', note: '주 7회 · 몰아서 가능', reset: 'mon', max: 7 },
      { id: 'barrier', name: '불길한 소환의 결계', note: '전리품 주 7회', reset: 'mon', max: 7 },
      { id: 'abyss', name: '어비스', note: '클리어 전리품 주 3회', reset: 'mon', max: 3 },
      { id: 'krataea', name: '크라테야', note: '레이드 · 주 1회', reset: 'mon', max: 1 },
      { id: 'skath', name: '적월의 스카스', note: '레이드 · 주 1회', reset: 'mon', max: 1 },
      { id: 'kabrak', name: '카브락', note: '레이드 · 주 1회', reset: 'mon', max: 1 },
      { id: 'eirel', name: '에이렐', note: '레이드 · 주 1회', reset: 'mon', max: 1 },
      { id: 'pet', name: '펫 원정대', note: '주 최대 5마리', reset: 'mon', max: 5 },
      { id: 'vanguard', name: '뱅가드 브리치', note: '주간 전리품 1회', reset: 'mon', max: 1 },
      { id: 'fieldboss', name: '필드 보스', note: '토벌 전리품 주 1회', reset: 'mon', max: 1 },
      { id: 'barter', name: '물물교환', note: '마을별 주간 교환', reset: 'mon', max: 1, unverified: true },
      { id: 'commission', name: '모험가 정기 의뢰', note: '주간 첫 완료 보상', reset: 'mon', max: 1, unverified: true },
      { id: 'attendance', name: '길드 출석', note: '하루 1회', reset: 'daily', max: 1, shared: true },
      { id: 'guild', name: '길드 미션', note: '주 6개', reset: 'mon', max: 6, shared: true },
      { id: 'soulgold', name: '소울 골드 구매', note: '소울별 주간 구매', reset: 'mon', max: 1, shared: true },
      { id: 'soulbox', name: '소울 선택 상자', note: '에린 상점 · 주 2회 · 6/24까지', reset: 'thu', max: 2, shared: true, until: '2027-06-24T06:00:00+09:00' },
      { id: 'demon', name: '마족 토벌 미션', note: '신년 이벤트 · 1/14까지', reset: 'thu', max: 1, shared: true, until: '2027-01-14T06:00:00+09:00' },
    ],
  },
];
