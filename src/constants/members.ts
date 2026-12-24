/** 나간 멤버까지 포함한 전체 명단. 과거 기록을 보여줄 때 쓴다 */
export const MEMBERS = ['다연', '유연', '준순', '예준'] as const;
export const ADMIN_MEMBER = '다연';

type Member = typeof MEMBERS[number];

/** 스터디를 나간 멤버: 이 월요일(yyyy-MM-dd)이 속한 주부터 주간 현황에서 빠진다 */
export const MEMBER_LEFT_WEEK: Partial<Record<Member, string>> = {
  '예준': '2026-12-21',
};

export const hasLeft = (member: Member) => MEMBER_LEFT_WEEK[member] !== undefined;

/** 지금 활동 중인 멤버 */
export const ACTIVE_MEMBERS: Member[] = MEMBERS.filter(m => !hasLeft(m));

/** 그 주(월요일, yyyy-MM-dd)에 활동 중이던 멤버 */
export const membersInWeek = (weekStart: string): Member[] =>
  MEMBERS.filter(m => {
    const leftWeek = MEMBER_LEFT_WEEK[m];
    return !leftWeek || weekStart < leftWeek;
  });
