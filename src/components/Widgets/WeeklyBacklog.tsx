import React, { useState } from 'react';
import { format } from 'date-fns';
import { ChevronDown, ChevronRight, Circle, MessageCircle } from 'lucide-react';
import { cn, getMemberTextClass } from '../../lib/utils';
import { BACKLOG_WEEKS, type BacklogWeek } from '../../lib/weeklyTasks';
import type { Post } from '../../types';

interface WeeklyBacklogProps {
  weeks: BacklogWeek[];
  onAddArticle: (studyDate: string) => void;
  onAddPresentation: (studyDate: string) => void;
  onAddVisionBoard: () => void;
  onOpenPost: (post: Post) => void;
}

/** 지난 몇 주 동안 못 한 일. 기본은 접혀 있고, 눌러야 펼쳐진다. */
export function WeeklyBacklog({ weeks, onAddArticle, onAddPresentation, onAddVisionBoard, onOpenPost }: WeeklyBacklogProps) {
  const [open, setOpen] = useState(false);
  const total = weeks.reduce((sum, w) => sum + w.remaining, 0);

  if (total === 0) return null;

  return (
    <div className="-mt-6 mb-8 px-1">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 py-2 -my-2 text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors"
        aria-expanded={open}
      >
        지난 {BACKLOG_WEEKS}주 밀린 일 {total}개
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="mt-2 space-y-3 rounded-xl border border-gray-100 bg-white/60 px-4 py-3">
          {weeks.map(week => (
            <div key={week.weekKey}>
              <p className="text-[11px] font-bold text-gray-400 mb-1">
                {format(week.weekStart, 'M/d')} – {format(week.weekEnd, 'M/d')}
              </p>
              <ul className="space-y-0.5">
                {week.articles.done < week.articles.target && (
                  <BacklogRow onClick={() => onAddArticle(week.studyDate)}>
                    <Circle className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <span className="flex-1">기사 올리기</span>
                    <span className="text-gray-400">{week.articles.done} / {week.articles.target}</span>
                  </BacklogRow>
                )}
                {week.presentations.done < week.presentations.target && (
                  <BacklogRow onClick={() => onAddPresentation(week.studyDate)}>
                    <Circle className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <span className="flex-1">발표자료 올리기</span>
                    <span className="text-gray-400">{week.presentations.done} / {week.presentations.target}</span>
                  </BacklogRow>
                )}
                {week.visionBoard.done < week.visionBoard.target && (
                  <BacklogRow onClick={onAddVisionBoard}>
                    <Circle className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <span className="flex-1">비전보드 올리기</span>
                    <span className="text-gray-400">{week.visionBoard.done} / {week.visionBoard.target}</span>
                  </BacklogRow>
                )}
                {week.comments.pending.map(post => (
                  <BacklogRow key={post.id} onClick={() => onOpenPost(post)}>
                    <MessageCircle className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <span className="flex-1 min-w-0 truncate">댓글: {post.title}</span>
                    <span className={cn('font-bold shrink-0', getMemberTextClass(post.author))}>{post.author}</span>
                  </BacklogRow>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-[11px] text-gray-400">
            늦게 올릴 땐 스터디 날짜가 그 주로 미리 채워져요. {BACKLOG_WEEKS}주가 지나면 목록에서 사라져요.
          </p>
        </div>
      )}
    </div>
  );
}

function BacklogRow({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        onClick={onClick}
        className="w-full flex items-center gap-2 rounded-md px-1.5 py-2 sm:py-1 text-left text-xs text-gray-600 hover:bg-gray-100 transition-colors"
      >
        {children}
      </button>
    </li>
  );
}
