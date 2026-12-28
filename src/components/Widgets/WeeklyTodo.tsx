import React from 'react';
import { format } from 'date-fns';
import { CheckCircle2, Circle, ChevronRight, ListTodo, MessageCircle } from 'lucide-react';
import { cn, getMemberTextClass } from '../../lib/utils';
import { DEADLINE_TIME_ZONE, type WeeklyTaskProgress } from '../../lib/weeklyTasks';
import type { Post } from '../../types';

interface WeeklyTodoProps {
  progress: WeeklyTaskProgress;
  onAddArticle: () => void;
  onAddPresentation: () => void;
  onAddVisionBoard: () => void;
  onOpenPost: (post: Post) => void;
}

export function WeeklyTodo({ progress, onAddArticle, onAddPresentation, onAddVisionBoard, onOpenPost }: WeeklyTodoProps) {
  const { articles, presentations, visionBoard, comments, remaining, daysLeft, deadline, weekStart, weekEnd } = progress;
  const allDone = remaining === 0;
  const weekRange = `${format(weekStart, 'M/d')} – ${format(weekEnd, 'M/d')}`;

  // 안내 마감은 토요일. 일요일(daysLeft < 0)에도 이번 주로 세지만, 그건 따로 알리지 않는다
  const isGraceDay = daysLeft < 0;
  const deadlineLabel = isGraceDay
    ? '마감 지났어요 (독일 토요일 23:59)'
    : daysLeft === 0
      ? '오늘 밤 마감 (독일 23:59)'
      : `토요일 마감 (독일 23:59) · D-${daysLeft}`;
  // 독일이 아닌 곳에서 보면 내 시간으로 언제까지인지도 알려준다
  const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const localDeadline =
    localTimeZone !== DEADLINE_TIME_ZONE && !isGraceDay
      ? (() => {
          const parts = Object.fromEntries(
            new Intl.DateTimeFormat('ko-KR', {
              month: 'numeric',
              day: 'numeric',
              weekday: 'short',
              hour: 'numeric',
              minute: '2-digit',
            })
              .formatToParts(deadline)
              .map(p => [p.type, p.value])
          );
          return `${parts.month}/${parts.day}(${parts.weekday}) ${parts.dayPeriod} ${parts.hour}:${parts.minute}`;
        })()
      : null;
  const labelTone = allDone
    ? 'text-gray-500 bg-gray-50'
    : isGraceDay
      ? 'text-amber-700 bg-amber-50'
      : daysLeft <= 1
        ? 'text-red-600 bg-red-50'
        : 'text-gray-500 bg-gray-50';
  const noArticlesToComment = comments.target === 0;
  const commentsDone = !noArticlesToComment && comments.pending.length === 0;

  const items = [
    { label: '기사 올리기', ...articles, onClick: onAddArticle },
    { label: '발표자료 올리기', ...presentations, onClick: onAddPresentation },
    ...(visionBoard.target > 0 ? [{ label: '비전보드 올리기', ...visionBoard, onClick: onAddVisionBoard }] : []),
  ];

  if (allDone) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-5 py-4 mb-8">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <p className="text-sm font-bold text-emerald-800">
          🎉 축하합니다! 이번 주({weekRange}) 할 일을 모두 끝냈어요.
          <span className="block sm:inline sm:ml-2 font-medium text-emerald-700">
            기사 {articles.done}/{articles.target} · 발표자료 {presentations.target === 0 ? '쉬는 주' : `${presentations.done}/${presentations.target}`}
            {visionBoard.target > 0 && ` · 비전보드 ${visionBoard.done}/${visionBoard.target}`}
            {!noArticlesToComment && ` · 댓글 ${comments.done}/${comments.target}`}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 card-shadow border border-gray-100 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-2 whitespace-nowrap">
          <ListTodo className="w-5 h-5 text-primary-600" />
          <h3 className="text-base font-bold text-gray-900">이번 주 내 할 일</h3>
          <span className="text-xs font-medium text-gray-500">{weekRange}</span>
          <span className="text-xs font-bold text-white bg-red-500 rounded-full px-2 py-0.5">
            {remaining}개 남음
          </span>
        </div>
        <span
          className={cn(
            'text-xs font-bold px-2 py-1 rounded-md whitespace-nowrap',
            labelTone
          )}
        >
          {deadlineLabel}
        </span>
      </div>
      {localDeadline && (
        <p className="-mt-2 mb-3 sm:text-right text-[11px] text-gray-400">내 시간으로는 {localDeadline}까지</p>
      )}

      <ul className="space-y-2">
        {items.map(item => {
          const done = item.done >= item.target;
          return (
            <li key={item.label}>
              <button
                onClick={item.onClick}
                disabled={done}
                className={cn(
                  'group w-full flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors',
                  done
                    ? 'border-gray-100 bg-gray-50 cursor-default'
                    : 'border-gray-200 hover:border-primary-300 hover:bg-primary-50'
                )}
              >
                <TaskLabel label={item.label} done={done} />
                <div className="flex items-center gap-2">
                  <span className={cn('text-sm font-bold whitespace-nowrap', done ? 'text-emerald-600' : 'text-gray-700')}>
                    {item.target === 0 ? '쉬는 주' : `${item.done} / ${item.target}`}
                  </span>
                  {!done && (
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary-600 transition-colors" />
                  )}
                </div>
              </button>
            </li>
          );
        })}

        {/* 댓글: 이번 주 다른 멤버 기사마다 1개씩 */}
        <li
          className={cn(
            'rounded-xl border px-4 py-3',
            commentsDone ? 'border-gray-100 bg-gray-50' : 'border-gray-200'
          )}
        >
          <div className="flex items-center justify-between">
            <TaskLabel label={`${comments.weeksAgo === 2 ? '지지난주' : '지난주'} 기사에 댓글 달기`} done={commentsDone} />
            <span
              className={cn(
                'text-sm font-bold whitespace-nowrap',
                noArticlesToComment ? 'text-gray-400' : commentsDone ? 'text-emerald-600' : 'text-gray-700'
              )}
            >
              {noArticlesToComment ? '아직 없음' : `${comments.done} / ${comments.target}`}
            </span>
          </div>

          {comments.pending.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-gray-100 pt-2">
              {comments.pending.map(post => (
                <li key={post.id}>
                  <button
                    onClick={() => onOpenPost(post)}
                    className="group w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-primary-50 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-gray-300 group-hover:text-primary-600 shrink-0" />
                    <span className="flex-1 min-w-0 truncate text-sm text-gray-700">{post.title}</span>
                    <span className={cn('text-xs font-bold shrink-0', getMemberTextClass(post.author))}>
                      {post.author}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </li>
      </ul>
    </div>
  );
}

function TaskLabel({ label, done }: { label: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {done ? (
        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
      ) : (
        <Circle className="w-5 h-5 text-gray-300 shrink-0" />
      )}
      <span className={cn('text-sm font-medium', done ? 'text-gray-400 line-through' : 'text-gray-900')}>
        {label}
      </span>
    </div>
  );
}
