import type { Post, Presentation, Member } from '../types';
import { hasLeft } from '../constants/members';
import { VISION_BOARD_WEEK, findVisionBoard, isVisionBoard } from './visionBoard';

// 멤버 1인당 매주 해야 하는 업로드 개수
export const WEEKLY_ARTICLE_TARGET = 1;
export const WEEKLY_PRESENTATION_TARGET = 1;

/** 발표를 쉬어가는 주의 월요일(yyyy-MM-dd). 모든 멤버의 발표자료 할 일이 완료로 처리되고, 밀린 일에도 남지 않는다 */
const PRESENTATION_REST_WEEKS = ['2026-12-21'];

/**
 * 댓글 대상을 예외로 정하는 주 (월요일 → 몇 주 전 기사에 댓글을 다는지, 0이면 댓글 할 일 없음). 나머지 주는 1(지난주).
 * 12/21 주를 쉬어서, 그 주에 달 댓글(12/14 주 기사)을 12/28 주로 미뤘다. 밀린 일에도 겹쳐 나오지 않게 12/21 주는 0으로 둔다.
 */
const COMMENT_WEEKS_AGO: Record<string, number> = { '2026-12-21': 0, '2026-12-28': 2 };

// 밀린 일로 보여줄 지난 주 수 (이보다 오래된 건 조용히 사라진다)
export const BACKLOG_WEEKS = 2;

/**
 * 할 일 한 주 = 월요일 00:00 ~ 일요일 23:59 (독일 시간). 기여도 위젯과 같은 한 주.
 * 안내하는 마감은 토요일 23:59지만 엄격한 규칙은 아니라서, 일요일에 올린 것까지 그 주로 쳐준다.
 * 어느 나라에서 접속하든 같은 기준으로 세도록, 모든 날짜를 독일 달력 날짜로 바꿔서 비교한다.
 */
export const DEADLINE_TIME_ZONE = 'Europe/Berlin';

/** yyyy-MM-dd 형식의 달력 날짜 */
type Day = string;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const berlinDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: DEADLINE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 날짜(문자열 또는 Date)를 독일 달력 날짜로. 'yyyy-MM-dd'만 있는 값(스터디 날짜)은 그대로 쓴다. */
export function toBerlinDay(value: string | Date): Day {
  if (typeof value === 'string' && DAY_RE.test(value)) return value;
  return berlinDayFormat.format(new Date(value));
}

function dayToUtc(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysTo(day: Day, n: number): Day {
  const date = dayToUtc(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/** 그 날짜가 속한 할 일 주의 시작(월요일) */
function weekStartOf(day: Day): Day {
  return addDaysTo(day, -((dayToUtc(day).getUTCDay() + 6) % 7));
}

/** 화면 표시용: 달력 날짜를 이 컴퓨터 시간대의 자정 Date로 (format(…, 'M/d')에 쓰기 위함) */
function dayToLocalDate(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 독일 시간으로 그 날 23:59:59가 실제로 몇 시인지 (서머타임 반영) */
function berlinEndOfDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  const guess = new Date(Date.UTC(y, m - 1, d, 23, 59, 59));
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: DEADLINE_TIME_ZONE, timeZoneName: 'shortOffset' })
    .formatToParts(guess)
    .find(p => p.type === 'timeZoneName')?.value; // 예: "GMT+1"
  const match = offset?.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  const minutes = match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] || 0)) : 60;
  return new Date(guess.getTime() - minutes * 60_000);
}

interface WeekTasks {
  articles: { done: number; target: number };
  /** target이 0이면 발표를 쉬어가는 주 */
  presentations: { done: number; target: number };
  /** 비전보드: 정해진 한 주에만 target이 1이고, 다른 주에는 0 */
  visionBoard: { done: number; target: number };
  /** 그 전 주에 다른 멤버가 올린 기사 중 내가 댓글을 단 것 (댓글은 한 주 늦게 마감) */
  comments: { done: number; target: number; pending: Post[]; /** 몇 주 전 기사가 대상인지 (보통 1) */ weeksAgo: number };
  /** 아직 남은 할 일 개수 (기사 + 발표자료 + 비전보드 + 댓글) */
  remaining: number;
  /** 그 주 월요일 날짜 (yyyy-MM-dd). 주 단위 기록용 */
  weekKey: string;
}

export interface WeeklyTaskProgress extends WeekTasks {
  /** 이번 주 월요일과 일요일 (독일 날짜 기준, 화면 표시용) */
  weekStart: Date;
  weekEnd: Date;
  /** 안내 마감(토요일)까지 남은 일수, 독일 날짜 기준. 0 = 오늘 마감, -1 = 일요일(마감 지났지만 오늘까지 반영) */
  daysLeft: number;
  /** 안내 마감 시각: 독일 시간 토요일 23:59 */
  deadline: Date;
  /** 실제로 이번 주로 쳐주는 마지막 시각: 독일 시간 일요일 23:59 */
  countsUntil: Date;
}

export interface BacklogWeek extends WeekTasks {
  weekStart: Date;
  weekEnd: Date;
  /** 늦게 올릴 때 작성 창에 미리 채울 날짜 (그 주 토요일, yyyy-MM-dd) */
  studyDate: string;
}

function computeWeek(
  member: Member,
  posts: Post[],
  presentations: Presentation[],
  commentedMembers: Record<string, string[]>,
  weekStart: Day
): WeekTasks {
  const inWeek = (date: string | undefined) => (date ? weekStartOf(toBerlinDay(date)) === weekStart : false);
  const commentWeeksAgo = COMMENT_WEEKS_AGO[weekStart] ?? 1;
  const commentWeekStart = addDaysTo(weekStart, -7 * commentWeeksAgo);
  const inCommentWeek = (date: string | undefined) =>
    commentWeeksAgo > 0 && date ? weekStartOf(toBerlinDay(date)) === commentWeekStart : false;

  // 기사: 스터디 날짜 기준 (없으면 올린 시각)
  const articleCount = posts.filter(p => p.author === member && inWeek(p.study_date || p.created_at)).length;

  // 발표자료: 기사와 같이 발표 날짜 기준 (없으면 올린 시각).
  // 지난주 날짜로 늦게 올린 자료가 이번 주 할 일까지 채우지 않도록, 한 자료는 한 주에만 센다.
  const presentationCount = presentations.filter(
    p => p.author === member && !isVisionBoard(p) && inWeek(p.study_date || p.created_at)
  ).length;

  // 비전보드: 1년에 한 번이라 언제 올렸든 올리기만 했으면 완료
  const visionBoard = {
    done: findVisionBoard(presentations, member) ? 1 : 0,
    target: weekStart === VISION_BOARD_WEEK ? 1 : 0,
  };

  // 댓글: 지난주에 다른 멤버가 올린 기사마다 댓글 1개씩, 이번 주 토요일까지.
  // (마감 직전에 올라온 기사도 댓글 달 시간이 일주일 생기도록)
  // 나간 멤버의 기사에는 댓글을 달지 않아도 된다.
  const othersInWeek = posts.filter(
    p => p.author !== member && !hasLeft(p.author) && inCommentWeek(p.study_date || p.created_at)
  );
  const pendingComments = othersInWeek.filter(p => !(commentedMembers[p.id] || []).includes(member));

  const presentationTarget = PRESENTATION_REST_WEEKS.includes(weekStart) ? 0 : WEEKLY_PRESENTATION_TARGET;

  const remaining =
    Math.max(0, WEEKLY_ARTICLE_TARGET - articleCount) +
    Math.max(0, presentationTarget - presentationCount) +
    Math.max(0, visionBoard.target - visionBoard.done) +
    pendingComments.length;

  return {
    articles: { done: articleCount, target: WEEKLY_ARTICLE_TARGET },
    presentations: { done: presentationCount, target: presentationTarget },
    visionBoard,
    comments: {
      done: othersInWeek.length - pendingComments.length,
      target: othersInWeek.length,
      pending: pendingComments,
      weeksAgo: commentWeeksAgo,
    },
    remaining,
    weekKey: weekStart,
  };
}

export function getWeeklyTaskProgress(
  member: Member,
  posts: Post[],
  presentations: Presentation[],
  commentedMembers: Record<string, string[]> = {},
  now: Date = new Date()
): WeeklyTaskProgress {
  const today = toBerlinDay(now);
  const weekStart = weekStartOf(today);
  const saturday = addDaysTo(weekStart, 5);
  return {
    ...computeWeek(member, posts, presentations, commentedMembers, weekStart),
    weekStart: dayToLocalDate(weekStart),
    weekEnd: dayToLocalDate(addDaysTo(weekStart, 6)),
    daysLeft: Math.round((dayToUtc(saturday).getTime() - dayToUtc(today).getTime()) / 86_400_000),
    deadline: berlinEndOfDay(saturday),
    countsUntil: berlinEndOfDay(addDaysTo(weekStart, 6)),
  };
}

/** 지난 BACKLOG_WEEKS주 동안 못 한 일. 최근 주가 먼저, 밀린 게 없는 주는 빠진다. */
export function getBacklog(
  member: Member,
  posts: Post[],
  presentations: Presentation[],
  commentedMembers: Record<string, string[]> = {},
  now: Date = new Date()
): BacklogWeek[] {
  const thisWeek = weekStartOf(toBerlinDay(now));
  const weeks: BacklogWeek[] = [];
  for (let i = 1; i <= BACKLOG_WEEKS; i++) {
    const weekStart = addDaysTo(thisWeek, -7 * i);
    const tasks = computeWeek(member, posts, presentations, commentedMembers, weekStart);
    if (tasks.remaining === 0) continue;
    weeks.push({
      ...tasks,
      weekStart: dayToLocalDate(weekStart),
      weekEnd: dayToLocalDate(addDaysTo(weekStart, 6)),
      studyDate: addDaysTo(weekStart, 5), // 토요일 (스터디 날)
    });
  }
  return weeks;
}
