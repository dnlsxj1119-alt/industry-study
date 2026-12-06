import { isSameWeek, startOfWeek, endOfWeek, differenceInCalendarDays, format } from 'date-fns';
import type { Post, Presentation, Member } from '../types';

// 멤버 1인당 매주 해야 하는 업로드 개수
export const WEEKLY_ARTICLE_TARGET = 3;
export const WEEKLY_PRESENTATION_TARGET = 1;

const WEEK_OPTS = { weekStartsOn: 1 as const }; // 월요일 시작, 일요일 마감

export interface WeeklyTaskProgress {
  articles: { done: number; target: number };
  presentations: { done: number; target: number };
  /** 이번 주에 다른 멤버가 올린 기사 중 내가 댓글을 단 것 */
  comments: { done: number; target: number; pending: Post[] };
  /** 아직 남은 할 일 개수 (기사 + 발표자료 + 댓글) */
  remaining: number;
  /** 이번 주 마감(일요일)까지 남은 일수. 0 = 오늘 마감 */
  daysLeft: number;
  /** 이번 주 월요일 날짜 (yyyy-MM-dd). 주 단위 기록용 */
  weekKey: string;
}

export function getWeeklyTaskProgress(
  member: Member,
  posts: Post[],
  presentations: Presentation[],
  commentedMembers: Record<string, string[]> = {},
  now: Date = new Date()
): WeeklyTaskProgress {
  // 기사: 기여도 위젯과 같은 기준 (study_date, 없으면 created_at)
  const articleCount = posts.filter(p => {
    if (p.author !== member) return false;
    const date = new Date(p.study_date || p.created_at);
    return isSameWeek(date, now, WEEK_OPTS);
  }).length;

  // 발표자료: 이번 주에 올렸거나, 진행일이 이번 주인 것
  const presentationCount = presentations.filter(p => {
    if (p.author !== member) return false;
    const uploadedThisWeek = isSameWeek(new Date(p.created_at), now, WEEK_OPTS);
    const heldThisWeek = p.study_date ? isSameWeek(new Date(p.study_date), now, WEEK_OPTS) : false;
    return uploadedThisWeek || heldThisWeek;
  }).length;

  // 댓글: 이번 주에 다른 멤버가 올린 기사마다 댓글 1개씩
  const othersThisWeek = posts.filter(p => {
    if (p.author === member) return false;
    return isSameWeek(new Date(p.study_date || p.created_at), now, WEEK_OPTS);
  });
  const pendingComments = othersThisWeek.filter(p => !(commentedMembers[p.id] || []).includes(member));

  const remaining =
    Math.max(0, WEEKLY_ARTICLE_TARGET - articleCount) +
    Math.max(0, WEEKLY_PRESENTATION_TARGET - presentationCount) +
    pendingComments.length;

  return {
    articles: { done: articleCount, target: WEEKLY_ARTICLE_TARGET },
    presentations: { done: presentationCount, target: WEEKLY_PRESENTATION_TARGET },
    comments: {
      done: othersThisWeek.length - pendingComments.length,
      target: othersThisWeek.length,
      pending: pendingComments,
    },
    remaining,
    daysLeft: differenceInCalendarDays(endOfWeek(now, WEEK_OPTS), now),
    weekKey: format(startOfWeek(now, WEEK_OPTS), 'yyyy-MM-dd'),
  };
}
