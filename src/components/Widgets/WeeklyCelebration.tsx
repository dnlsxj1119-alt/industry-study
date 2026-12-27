import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import type { Member } from '../../types';
import type { WeeklyTaskProgress } from '../../lib/weeklyTasks';
import { playCelebrationSound } from '../../lib/celebrationSound';

const CONFETTI_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];

/** 양쪽 아래 모서리와 가운데에서 꽃가루를 터뜨린다 (약 2초) */
function fireConfetti() {
  const base = { colors: CONFETTI_COLORS, zIndex: 70, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 120, spread: 90, startVelocity: 45, origin: { x: 0.5, y: 0.6 } });

  const end = Date.now() + 1800;
  const frame = () => {
    confetti({ ...base, particleCount: 4, angle: 60, spread: 55, startVelocity: 60, origin: { x: 0, y: 0.9 } });
    confetti({ ...base, particleCount: 4, angle: 120, spread: 55, startVelocity: 60, origin: { x: 1, y: 0.9 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

interface WeeklyCelebrationProps {
  member: Member;
  progress?: WeeklyTaskProgress;
}

/**
 * 이번 주 할 일을 모두 끝내면 축하 창을 띄운다 (꽃가루 + 효과음).
 * 멤버별로 한 주에 한 번만 보여준다 (localStorage에 기록).
 */
export function WeeklyCelebration({ member, progress }: WeeklyCelebrationProps) {
  const [open, setOpen] = useState(false);

  const storageKey = progress ? `weekly_celebrated_${member}_${progress.weekKey}` : '';
  const allDone = progress?.remaining === 0;

  useEffect(() => {
    if (!allDone || !storageKey) return;
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, new Date().toISOString());
    setOpen(true);
  }, [allDone, storageKey]);

  useEffect(() => {
    if (!open) return;
    fireConfetti();

    // 페이지를 아직 한 번도 누르지 않았으면 브라우저가 소리를 막으므로, 첫 클릭 때 다시 재생한다
    let pending = false;
    const retry = () => {
      if (pending) playCelebrationSound();
      pending = false;
    };
    playCelebrationSound().then(ok => {
      if (!ok) {
        pending = true;
        window.addEventListener('pointerdown', retry, { once: true });
      }
    });
    return () => window.removeEventListener('pointerdown', retry);
  }, [open]);

  if (!open || !progress) return null;

  const { articles, presentations, visionBoard, comments } = progress;

  return (
    <div
      className="modal-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl bg-white p-8 text-center card-shadow"
        style={{ animation: 'celebrate-pop 0.5s ease-out' }}
      >
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-gray-900">축하합니다!</h2>
        <p className="mt-2 text-sm text-gray-600">
          {member}님, 이번 주 할 일을 모두 끝냈어요.
        </p>

        <ul className="mt-5 space-y-1.5 rounded-2xl bg-gray-50 px-5 py-4 text-left text-sm">
          <li className="flex justify-between">
            <span className="text-gray-600">✅ 기사</span>
            <span className="font-bold text-gray-900">{articles.done} / {articles.target}</span>
          </li>
          <li className="flex justify-between">
            <span className="text-gray-600">✅ 발표자료</span>
            <span className="font-bold text-gray-900">{presentations.target === 0 ? '쉬는 주' : `${presentations.done} / ${presentations.target}`}</span>
          </li>
          {visionBoard.target > 0 && (
            <li className="flex justify-between">
              <span className="text-gray-600">✅ 비전보드</span>
              <span className="font-bold text-gray-900">{visionBoard.done} / {visionBoard.target}</span>
            </li>
          )}
          {comments.target > 0 && (
            <li className="flex justify-between">
              <span className="text-gray-600">✅ 댓글</span>
              <span className="font-bold text-gray-900">{comments.done} / {comments.target}</span>
            </li>
          )}
        </ul>

        <button
          onClick={() => setOpen(false)}
          className="mt-6 w-full rounded-xl bg-gray-900 py-3 text-sm font-bold text-white hover:bg-gray-800 transition-colors"
        >
          고마워요!
        </button>
      </div>
    </div>
  );
}
