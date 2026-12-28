import type { Attachment, Member, Presentation } from '../types';

/**
 * 비전보드는 발표자료 테이블에 전용 태그를 붙여 저장한다 (별도 테이블 없음).
 * 이 태그가 있는 자료는 '발표자료 올리기' 개수와 지도에서 빠진다.
 */
export const VISION_BOARD_YEAR = 2027;
export const VISION_BOARD_TAG = `${VISION_BOARD_YEAR}비전보드`;
/** 할 일에 '비전보드 올리기'가 나오는 주의 월요일 (yyyy-MM-dd) */
export const VISION_BOARD_WEEK = '2026-12-28';
/** 홈 카드를 보여주는 마지막 날 (yyyy-MM-dd, 독일 날짜) */
export const VISION_BOARD_LAST_DAY = `${VISION_BOARD_YEAR}-12-31`;

export const isVisionBoard = (p: Presentation) => (p.tags || []).includes(VISION_BOARD_TAG);

export const findVisionBoard = (presentations: Presentation[], member: Member) =>
  presentations.find(p => p.author === member && isVisionBoard(p));

export const getVisionImage = (board: Presentation | undefined): Attachment | undefined =>
  board?.attachments?.find(a => a.type.startsWith('image/'));

/** 목표 개수 */
export const VISION_GOALS_MIN = 3;
export const VISION_GOALS_MAX = 5;

/** 목표들을 저장용 HTML 목록으로 (발표자료 본문은 HTML로 렌더링되므로 이스케이프한다) */
export function goalsToHtml(goals: string[]): string {
  const ol = document.createElement('ol');
  for (const goal of goals) {
    const li = document.createElement('li');
    li.textContent = goal;
    ol.append(li);
  }
  return ol.outerHTML;
}

/** 저장된 본문에서 목표들을 꺼낸다. 목록이 없으면(예전 한 줄 목표) 본문 전체를 목표 하나로 본다 */
export function getVisionGoals(board: Presentation | undefined): string[] {
  if (!board) return [];
  const { body } = new DOMParser().parseFromString(board.content, 'text/html');
  const items = [...body.querySelectorAll('li')];
  return (items.length > 0 ? items : [body]).map(el => (el.textContent || '').trim()).filter(Boolean);
}
