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

/** 한 줄 목표를 저장용 HTML로 (발표자료 본문은 HTML로 렌더링되므로 이스케이프한다) */
export function goalToHtml(goal: string): string {
  const p = document.createElement('p');
  p.textContent = goal;
  return p.outerHTML;
}

/** 저장된 본문에서 한 줄 목표만 꺼낸다 */
export function getVisionGoal(board: Presentation | undefined): string {
  if (!board) return '';
  return (new DOMParser().parseFromString(board.content, 'text/html').body.textContent || '').trim();
}
