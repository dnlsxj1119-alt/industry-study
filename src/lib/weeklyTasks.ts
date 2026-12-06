import { isSameWeek, startOfWeek, endOfWeek, differenceInCalendarDays, format, subWeeks, addDays } from 'date-fns';
import type { Post, Presentation, Member } from '../types';

// 멤버 1인당 매주 해야 하는 업로드 개수
export const WEEKLY_ARTICLE_TARGET = 1;
export const WEEKLY_PRESENTATION_TARGET = 1;

// 밀린 일로 보여줄 지난 주 수 (이보다 오래된 건 조용히 사라진다)
export const BACKLOG_WEEKS = 2;

const WEEK_OPTS = { weekStartsOn: 1 as const }; // 월요일 시작, 일요일 마감

interface WeekTasks {
  articles: { done: number; target: number };
  presentations: { done: number; target: number };
  /** 그 주에 다른 멤버가 올린 기사 중 내가 댓글을 단 것 */
  comments: { done: number; target: number; pending: Post[] };
  /** 아직 남은 할 일 개수 (기사 + 발표자료 + 댓글) */
  remaining: number;
  /** 그 주 월요일 날짜 (yyyy-MM-dd). 주 단위 기록용 */
  weekKey: string;
}

export interface WeeklyTaskProgress extends WeekTasks {
  /** 이번 주 마감(일요일)까지 남은 일수. 0 = 오늘 마감 */
  daysLeft: number;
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
  weekDate: Date
): WeekTasks {
  const inWeek = (date: string | undefined) => (date ? isSameWeek(new Date(date), weekDate, WEEK_OPTS) : false);

  // 기사: 기여도 위젯과 같은 기준 (study_date, 없으면 created_at)
  const articleCount = posts.filter(p => p.author === member && inWeek(p.study_date || p.created_at)).length;

  // 발표자료: 그 주에 올렸거나, 발표 예정일이 그 주인 것
  const presentationCount = presentations.filter(
    p => p.author === member && (inWeek(p.created_at) || inWeek(p.study_date))
  ).length;

  // 댓글: 그 주에 다른 멤버가 올린 기사마다 댓글 1개씩
  const othersInWeek = posts.filter(p => p.author !== member && inWeek(p.study_date || p.created_at));
  const pendingComments = othersInWeek.filter(p => !(commentedMembers[p.id] || []).includes(member));

  const remaining =
    Math.max(0, WEEKLY_ARTICLE_TARGET - articleCount) +
    Math.max(0, WEEKLY_PRESENTATION_TARGET - presentationCount) +
    pendingComments.length;

  return {
    articles: { done: articleCount, target: WEEKLY_ARTICLE_TARGET },
    presentations: { done: presentationCount, target: WEEKLY_PRESENTATION_TARGET },
    comments: {
      done: othersInWeek.length - pendingComments.length,
      target: othersInWeek.length,
      pending: pendingComments,
    },
    remaining,
    weekKey: format(startOfWeek(weekDate, WEEK_OPTS), 'yyyy-MM-dd'),
  };
}

export function getWeeklyTaskProgress(
  member: Member,
  posts: Post[],
  presentations: Presentation[],
  commentedMembers: Record<string, string[]> = {},
  now: Date = new Date()
): WeeklyTaskProgress {
  return {
    ...computeWeek(member, posts, presentations, commentedMembers, now),
    daysLeft: differenceInCalendarDays(endOfWeek(now, WEEK_OPTS), now),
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
  const weeks: BacklogWeek[] = [];
  for (let i = 1; i <= BACKLOG_WEEKS; i++) {
    const weekDate = subWeeks(now, i);
    const weekStart = startOfWeek(weekDate, WEEK_OPTS);
    const tasks = computeWeek(member, posts, presentations, commentedMembers, weekDate);
    if (tasks.remaining === 0) continue;
    weeks.push({
      ...tasks,
      weekStart,
      weekEnd: endOfWeek(weekDate, WEEK_OPTS),
      studyDate: format(addDays(weekStart, 5), 'yyyy-MM-dd'),
    });
  }
  return weeks;
}
