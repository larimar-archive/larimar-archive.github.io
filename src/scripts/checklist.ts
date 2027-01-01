import { CHECKLISTS, RESET_LABEL, type GameChecklist, type GameKey, type Reset, type Task } from '../config/checklist';
import { nextReset, periodOf, remainText } from '../config/checklist-reset';

interface Char { id: string; name: string }
interface GameState {
  chars: Char[];
  selected: string;
  /** 기본값과 다르게 켜거나 끈 숙제만 저장 */
  toggled: Record<string, boolean>;
  /** '숙제|캐릭터' → [횟수, 기간]. 기간이 지나면 0으로 봅니다. */
  checks: Record<string, [number, number]>;
}
interface State { game: GameKey; games: Record<GameKey, GameState> }

const KEY = 'larimar-checklist-v1';
const MAX_CHARS = 24;
const SHARED = '*';
const root = document.getElementById('checklist')!;
const live = document.getElementById('ck-live')!;
const phone = window.matchMedia('(max-width: 768px)');
let canSave = true;

const newId = () => Math.random().toString(36).slice(2, 9);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function cleanGame(raw: unknown): GameState {
  const r = isObj(raw) ? raw : {};
  const chars = (Array.isArray(r.chars) ? r.chars : [])
    .filter((c): c is Char => isObj(c) && typeof c.id === 'string' && typeof c.name === 'string')
    .slice(0, MAX_CHARS);
  if (!chars.length) chars.push({ id: newId(), name: '본캐' });
  const checks: GameState['checks'] = {};
  if (isObj(r.checks)) {
    for (const [k, v] of Object.entries(r.checks)) {
      if (Array.isArray(v) && Number.isInteger(v[0]) && Number.isInteger(v[1])) checks[k] = [v[0], v[1]];
    }
  }
  const toggled: GameState['toggled'] = {};
  if (isObj(r.toggled)) for (const [k, v] of Object.entries(r.toggled)) if (typeof v === 'boolean') toggled[k] = v;
  const selected = chars.some((c) => c.id === r.selected) ? (r.selected as string) : chars[0].id;
  return { chars, selected, toggled, checks };
}

function load(): State {
  let raw: unknown = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    /* 저장된 값을 읽을 수 없으면 새로 시작 */
  }
  const r = isObj(raw) ? raw : {};
  const g = isObj(r.games) ? r.games : {};
  return {
    game: r.game === 'mabinogi-mobile' ? 'mabinogi-mobile' : 'lostark',
    games: { lostark: cleanGame(g.lostark), 'mabinogi-mobile': cleanGame(g['mabinogi-mobile']) },
  };
}

let state = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    canSave = true;
  } catch {
    canSave = false;
  }
}

const game = (): GameChecklist => CHECKLISTS.find((g) => g.key === state.game)!;
const gs = () => state.games[state.game];
const alive = (t: Task) => !t.until || Date.now() < Date.parse(t.until);
const isOn = (t: Task) => gs().toggled[t.id] ?? !t.unverified;
const shown = () => game().tasks.filter((t) => alive(t) && isOn(t));

function count(t: Task, charId: string): number {
  const v = gs().checks[`${t.id}|${charId}`];
  return v && v[1] === periodOf(t.reset, Date.now()) ? Math.min(Math.max(v[0], 0), t.max) : 0;
}

function setCount(t: Task, charId: string, n: number) {
  const k = `${t.id}|${charId}`;
  const v = Math.min(Math.max(n, 0), t.max);
  if (v) gs().checks[k] = [v, periodOf(t.reset, Date.now())];
  else delete gs().checks[k];
  commit();
}

function commit() {
  save();
  render();
}

type Child = Node | string | null | undefined | false;
function h(tag: string, attrs: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}

function control(t: Task, char: Char | null): HTMLElement {
  const id = char?.id ?? SHARED;
  const v = count(t, id);
  const cls = v >= t.max ? ' done' : v ? ' part' : '';
  const who = char ? `${char.name} ${t.name}` : t.name;
  const key = `${t.id}|${id}`;
  if (t.max === 1) {
    return h('button', {
      type: 'button', class: `ck one${cls}`, 'aria-pressed': v ? 'true' : 'false', 'aria-label': who,
      'data-k': key, onclick: () => setCount(t, id, v ? 0 : 1),
    }, v ? '✓' : '');
  }
  return h('span', { class: `ck cnt${cls}`, role: 'group', 'aria-label': who, style: `--p:${Math.round((v / t.max) * 100)}%` },
    h('button', {
      type: 'button', class: 'minus', 'aria-label': `${who} 1회 빼기`, disabled: v === 0,
      'data-k': `${key}-`, onclick: () => setCount(t, id, v - 1),
    }, '−'),
    h('button', {
      type: 'button', class: 'plus', 'aria-label': `${who} ${t.max}회 중 ${v}회, 1회 더하기`,
      'data-k': `${key}+`, onclick: () => setCount(t, id, v + 1),
    }, `${v}/${t.max}`));
}

const label = (t: Task) =>
  h('span', { class: 'nm' }, t.name, h('em', {}, t.note, t.unverified ? ' · 초기화 확인 필요' : ''));

const progress = (tasks: Task[], charId: string) =>
  `${tasks.filter((t) => count(t, charId) >= t.max).length}/${tasks.length}`;

const groupsOf = (tasks: Task[]): [string, Reset, Task[]][] => {
  const own = tasks.filter((t) => !t.shared);
  const all: [string, Reset, Task[]][] = [
    ['매일', 'daily', own.filter((t) => t.reset === 'daily')],
    ['매주', game().weekly, own.filter((t) => t.reset !== 'daily')],
  ];
  return all.filter(([, , list]) => list.length);
};

const when = (r: Reset) => (r === 'daily' ? '06:00' : RESET_LABEL[r]);

function tableView(tasks: Task[]): HTMLElement {
  const { chars } = gs();
  const body = h('tbody');
  for (const [name, reset, list] of groupsOf(tasks)) {
    body.append(h('tr', { class: 'gh' }, h('th', { scope: 'row' }, name, h('em', {}, when(reset))),
      ...chars.map((c) => h('td', {}, progress(list, c.id)))));
    for (const t of list) body.append(h('tr', {}, h('th', { scope: 'row' }, label(t)), ...chars.map((c) => h('td', {}, control(t, c)))));
  }
  return h('section', { class: 'card mx', tabindex: chars.length > 3 ? '0' : null, 'aria-label': '캐릭터별 숙제' },
    h('table', { style: `min-width:${230 + chars.length * 124}px` },
      h('thead', {}, h('tr', {}, h('td', {}), ...chars.map((c) => h('th', { scope: 'col' }, c.name)))), body));
}

function listCard(title: string, sub: string, side: string, tasks: Task[], char: Char | null): HTMLElement {
  return h('section', { class: 'card' },
    h('h2', {}, title, sub && h('em', {}, sub), h('i', {}, side)),
    h('ul', {}, ...tasks.map((t) => h('li', {}, label(t), control(t, char)))));
}

function phoneView(tasks: Task[]): Node[] {
  const s = gs();
  const char = s.chars.find((c) => c.id === s.selected) ?? s.chars[0];
  return [
    h('div', { class: 'chs', role: 'group', 'aria-label': '캐릭터 고르기' },
      ...s.chars.map((c) => h('button', {
        type: 'button', class: `ch${c.id === char.id ? ' on' : ''}`, 'aria-pressed': c.id === char.id ? 'true' : 'false',
        'data-k': `c-${c.id}`, onclick: () => { s.selected = c.id; commit(); },
      }, c.name)),
      h('button', { type: 'button', class: 'ch', 'data-k': 'c-add', onclick: openChars }, '캐릭터 관리')),
    ...groupsOf(tasks).map(([name, reset, list]) => listCard(name, when(reset), progress(list, char.id), list, char)),
  ];
}

function offCard(): HTMLElement {
  const off = game().tasks.filter((t) => alive(t) && !isOn(t));
  return h('section', { class: 'card off' },
    h('h2', {}, '꺼 둔 숙제', h('i', {}, `${off.length}개`)),
    off.length ? h('p', {}, off.map((t) => t.name).join(' · ')) : null,
    off.some((t) => t.unverified)
      ? h('small', {}, '횟수나 초기화 시각을 공식 자료에서 확인하지 못한 숙제는 처음에 꺼져 있습니다.') : null,
    h('button', { type: 'button', class: 'btn', 'data-k': 'tasks2', onclick: openTasks }, '숙제 고르기'));
}

function timers(): HTMLElement {
  const used = new Set<Reset>(['daily', game().weekly, ...shown().map((t) => t.reset)]);
  const now = Date.now();
  return h('div', { class: 'rs' }, ...(['daily', 'mon', 'wed', 'thu'] as Reset[]).filter((r) => used.has(r)).map((r) =>
    h('div', {}, h('small', {}, `${RESET_LABEL[r]} 초기화까지`), h('strong', {}, remainText(nextReset(r, now) - now)))));
}

let lastPeriods = '';
const periods = () => (['daily', 'mon', 'wed', 'thu'] as Reset[]).map((r) => periodOf(r, Date.now())).join();

function render() {
  const focus = (document.activeElement as HTMLElement | null)?.dataset?.k;
  const scroll = root.querySelector('.mx')?.scrollLeft ?? 0;
  const chScroll = root.querySelector('.chs')?.scrollLeft ?? 0;
  lastPeriods = periods();
  const g = game();
  const tasks = shown();
  const shared = tasks.filter((t) => t.shared);
  const common = shared.length ? listCard(g.sharedLabel, '', progress(shared, SHARED), shared, null) : null;
  const own = tasks.some((t) => !t.shared);

  root.className = `ckp ${g.key}`;
  root.replaceChildren(
    h('div', { class: 'bar' },
      h('div', { class: 'tabs', role: 'group', 'aria-label': '게임 고르기' }, ...CHECKLISTS.map((x) => h('button', {
        type: 'button', class: `gt${x.key === g.key ? ' on' : ''}`, 'aria-pressed': x.key === g.key ? 'true' : 'false',
        'data-k': `g-${x.key}`, onclick: () => { state.game = x.key; commit(); },
      }, x.name))),
      timers()),
    canSave ? '' : h('p', { class: 'warn', role: 'alert' }, '이 브라우저에서는 저장이 막혀 있어 창을 닫으면 체크가 사라집니다.'),
    phone.matches
      ? h('div', { class: 'mo' }, ...phoneView(tasks), common, offCard())
      : h('div', { class: 'pc' }, own ? tableView(tasks) : h('section', { class: 'card empty' }, '켜 둔 캐릭터 숙제가 없습니다.'),
        h('aside', {}, common, offCard())),
    g.footnote ? h('p', { class: 'fn' }, g.footnote) : '',
  );
  const mx = root.querySelector('.mx');
  if (mx) mx.scrollLeft = scroll;
  const chs = root.querySelector('.chs');
  if (chs) chs.scrollLeft = chScroll;
  if (focus) {
    const el = root.querySelector<HTMLButtonElement>(`[data-k="${CSS.escape(focus)}"]`);
    (el?.disabled ? (el.nextElementSibling as HTMLElement | null) : el)?.focus({ preventScroll: true });
  }
}

/* ---- 창: 캐릭터 관리 / 숙제 고르기 ---- */
const dialog = document.getElementById('ck-dialog') as HTMLDialogElement;
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

function show(title: string, body: () => Node[]) {
  const draw = () => dialog.replaceChildren(h('div', { class: 'dlg' },
    h('h2', { id: 'ck-dialog-title' }, title), ...body(),
    h('button', { type: 'button', class: 'btn pri', onclick: () => dialog.close() }, '완료')));
  draw();
  if (!dialog.open) dialog.showModal();
  return draw;
}

function openChars() {
  const redraw = show(`${game().name} 캐릭터`, () => {
    const s = gs();
    const rows = s.chars.map((c, i) => h('li', {},
      h('input', {
        type: 'text', value: c.name, maxlength: '12', 'aria-label': `${i + 1}번째 캐릭터 이름`,
        onchange: (e: Event) => {
          const el = e.target as HTMLInputElement;
          c.name = el.value.trim() || c.name;
          el.value = c.name;
          commit();
        },
      }),
      h('button', {
        type: 'button', class: 'sm', 'aria-label': `${c.name} 위로`, disabled: i === 0,
        onclick: () => { s.chars.splice(i - 1, 0, ...s.chars.splice(i, 1)); commit(); redraw(); },
      }, '↑'),
      h('button', {
        type: 'button', class: 'sm', 'aria-label': `${c.name} 삭제`, disabled: s.chars.length === 1,
        onclick: () => {
          if (!confirm(`'${c.name}' 캐릭터와 체크 기록을 지울까요?`)) return;
          s.chars.splice(i, 1);
          for (const k of Object.keys(s.checks)) if (k.endsWith(`|${c.id}`)) delete s.checks[k];
          if (s.selected === c.id) s.selected = s.chars[0].id;
          commit();
          redraw();
        },
      }, '삭제')));
    const input = h('input', { type: 'text', maxlength: '12', placeholder: '새 캐릭터 이름', 'aria-label': '새 캐릭터 이름', id: 'ck-new' }) as HTMLInputElement;
    const full = s.chars.length >= MAX_CHARS;
    return [
      h('ul', { class: 'rows' }, ...rows),
      full ? h('p', {}, `캐릭터는 ${MAX_CHARS}명까지 넣을 수 있습니다.`) : h('form', {
        onsubmit: (e: Event) => {
          e.preventDefault();
          const name = input.value.trim();
          if (!name) return input.focus();
          const c = { id: newId(), name };
          s.chars.push(c);
          s.selected = c.id;
          commit();
          redraw();
          document.getElementById('ck-new')?.focus();
        },
      }, input, h('button', { type: 'submit', class: 'btn' }, '추가')),
    ];
  });
}

function openTasks() {
  const redraw = show(`${game().name} 숙제 고르기`, () => {
    const s = gs();
    const row = (t: Task) => h('li', {}, h('label', {},
      h('input', {
        type: 'checkbox', checked: isOn(t),
        onchange: (e: Event) => {
          const on = (e.target as HTMLInputElement).checked;
          if (on === !t.unverified) delete s.toggled[t.id];
          else s.toggled[t.id] = on;
          commit();
        },
      }), label(t)));
    const list = game().tasks.filter(alive);
    return [
      h('ul', { class: 'rows' }, ...list.filter((t) => !t.unverified).map(row)),
      h('h3', {}, '공식 확인이 필요한 숙제'),
      h('p', {}, `켜면 주간 숙제는 ${RESET_LABEL[game().weekly]}, 일일 숙제는 매일 06:00에 초기화합니다. 게임과 다를 수 있습니다.`),
      h('ul', { class: 'rows' }, ...list.filter((t) => t.unverified).map(row)),
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          if (!confirm(`${game().name}의 체크를 모두 지울까요? 캐릭터와 숙제 설정은 남습니다.`)) return;
          s.checks = {};
          commit();
          redraw();
          live.textContent = '체크를 모두 지웠습니다.';
        },
      }, '체크 모두 지우기'),
    ];
  });
}

document.getElementById('ck-chars')!.addEventListener('click', openChars);
document.getElementById('ck-tasks')!.addEventListener('click', openTasks);

function tick() {
  if (periods() !== lastPeriods) {
    render();
    live.textContent = '초기화 시각이 지나 체크를 새로 시작합니다.';
  } else root.querySelector('.rs')?.replaceWith(timers());
}
setInterval(tick, 20_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
phone.addEventListener('change', render);
// 다른 탭에서 바꾼 체크를 바로 반영
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { state = load(); render(); } });

render();
