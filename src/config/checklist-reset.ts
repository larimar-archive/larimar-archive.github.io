import type { Reset } from './checklist';

const DAY = 86_400_000;
/** 한국 시간 오전 6시에 날짜가 바뀌도록 맞춘 값 (UTC+9에서 6시간을 뺌) */
const SHIFT = 3 * 3_600_000;
const WEEKDAY: Record<Exclude<Reset, 'daily'>, number> = { mon: 1, wed: 3, thu: 4 };

/** 지금이 속한 기간의 시작일 번호. 초기화 시각이 지나면 값이 바뀝니다. */
export function periodOf(reset: Reset, now: number): number {
  const day = Math.floor((now + SHIFT) / DAY);
  if (reset === 'daily') return day;
  // 1970-01-01은 목요일(4)
  return day - ((((day + 4) % 7) - WEEKDAY[reset] + 7) % 7);
}

/** 다음 초기화 시각 (ms) */
export function nextReset(reset: Reset, now: number): number {
  return (periodOf(reset, now) + (reset === 'daily' ? 1 : 7)) * DAY - SHIFT;
}

export function remainText(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d) return `${d}일 ${h}시간`;
  return h ? `${h}시간 ${m}분` : `${m}분`;
}
