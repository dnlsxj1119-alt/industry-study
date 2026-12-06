import React, { useEffect, useMemo, useState } from 'react';
import type { Member } from '../../types';
import type { WeeklyTaskProgress } from '../../lib/weeklyTasks';

const CONFETTI_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];

interface WeeklyCelebrationProps {
  member: Member;
  progress?: WeeklyTaskProgress;
}

/**
 * 이번 주 할 일을 모두 끝내면 축하 창을 띄운다.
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

  const confetti = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2.4 + Math.random() * 1.8,
        drift: (Math.random() - 0.5) * 200,
        size: 6 + Math.random() * 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: Math.random() > 0.6,
      })),
    [open]
  );

  if (!open || !progress) return null;

  const { articles, presentations, comments } = progress;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={() => setOpen(false)}
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        {confetti.map((c, i) => (
          <span
            key={i}
            className="absolute top-0 block"
            style={{
              left: `${c.left}%`,
              width: c.size,
              height: c.round ? c.size : c.size * 0.45,
              backgroundColor: c.color,
              borderRadius: c.round ? '9999px' : '2px',
              animation: `confetti-fall ${c.duration}s ease-in ${c.delay}s forwards`,
              transform: 'translate3d(0, -10vh, 0)',
              ['--drift' as string]: `${c.drift}px`,
            }}
          />
        ))}
      </div>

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
            <span className="font-bold text-gray-900">{presentations.done} / {presentations.target}</span>
          </li>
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
