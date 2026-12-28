import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Pencil, Sparkles, X } from 'lucide-react';
import type { Member, Presentation } from '../../types';
import { ACTIVE_MEMBERS } from '../../constants/members';
import { cn, getMemberColorClasses, getMemberTextClass } from '../../lib/utils';
import { VISION_BOARD_YEAR, findVisionBoard, getVisionGoals, getVisionImage } from '../../lib/visionBoard';

interface VisionBoardCardProps {
  presentations: Presentation[];
  currentMember: Member;
  /** wide: PC 오른쪽 열 (큰 이미지 + 작은 이미지들), compact: 휴대폰 (옆으로 넘겨 보기) */
  variant: 'wide' | 'compact';
  /** 내 비전보드 올리기/수정 */
  onEdit: () => void;
  className?: string;
}

/** 1년 내내 홈에 보이는 비전보드. 들어올 때마다 내 것부터 보여준다. */
export function VisionBoardCard({ presentations, currentMember, variant, onEdit, className }: VisionBoardCardProps) {
  const [selected, setSelected] = useState<Member>(currentMember);
  const [zoomed, setZoomed] = useState<Member | null>(null);

  const boards = ACTIVE_MEMBERS.map(member => {
    const board = findVisionBoard(presentations, member);
    return { member, image: getVisionImage(board), goals: getVisionGoals(board) };
  });
  const hasMine = boards.some(b => b.member === currentMember && b.image);
  const zoomedBoard = boards.find(b => b.member === zoomed);

  const renderImage = ({ member, image }: (typeof boards)[number], sizeClass: string) => {
    if (image) {
      return (
        <button
          onClick={() => setZoomed(member)}
          aria-label={`${member}의 비전보드 크게 보기`}
          className={cn('block overflow-hidden rounded-xl border border-gray-100 bg-gray-50', sizeClass)}
        >
          <img src={image.url} alt={`${member}의 비전보드`} className="w-full h-full object-contain" />
        </button>
      );
    }
    if (member === currentMember) {
      return (
        <button
          onClick={onEdit}
          className={cn(
            'flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary-200 bg-primary-50 text-xs font-bold text-primary-700 hover:border-primary-500 transition-colors',
            sizeClass
          )}
        >
          <ImagePlus className="w-5 h-5" />
          올리기
        </button>
      );
    }
    return (
      <div className={cn('flex items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-400', sizeClass)}>
        아직 없음
      </div>
    );
  };

  const renderText = ({ member, image, goals }: (typeof boards)[number]) => (
    <>
      <span className={cn('text-sm font-bold mr-1.5', getMemberTextClass(member))}>{member}</span>
      {image ? (
        <GoalList
          goals={goals}
          className={cn('mt-1 text-gray-700', variant === 'wide' ? 'space-y-1 text-sm' : 'space-y-0.5 text-xs')}
          // 휴대폰 카드는 좁아서 한 줄씩만 보여주고, 전체는 크게 보기에서 읽는다
          goalClassName={variant === 'wide' ? 'wrap-anywhere' : 'truncate'}
        />
      ) : (
        <span className="text-sm text-gray-400">
          {member === currentMember ? '올해 이루고 싶은 것을 올려보세요.' : '아직 올리지 않았어요.'}
        </span>
      )}
    </>
  );

  const current = boards.find(b => b.member === selected) ?? boards[0];
  const mineFirst = [...boards].sort((a, b) => Number(b.member === currentMember) - Number(a.member === currentMember));

  return (
    <div className={cn('bg-white rounded-2xl p-4 lg:p-5 card-shadow border border-gray-100', className)}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
          <Sparkles className="w-4 h-4 text-primary-600" />
          {VISION_BOARD_YEAR} 비전보드
        </h3>
        {hasMine && (
          <button
            onClick={onEdit}
            className="p-2 -m-1 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            title="내 비전보드 수정"
            aria-label="내 비전보드 수정"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {variant === 'wide' ? (
        <>
          {renderImage(current, 'w-full h-44')}
          <div className="mt-2.5">{renderText(current)}</div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {boards.map(({ member, image }) => (
              <button
                key={member}
                onClick={() => setSelected(member)}
                aria-pressed={member === selected}
                className={cn(
                  'rounded-lg border p-1 text-xs font-medium transition-colors',
                  member === selected ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-100 text-gray-500 hover:bg-gray-50'
                )}
              >
                {image ? (
                  <img src={image.url} alt="" className="w-full h-10 rounded object-cover mb-1" />
                ) : (
                  <span className={cn('flex items-center justify-center w-full h-10 rounded mb-1 font-bold', getMemberColorClasses(member))}>
                    {member[0]}
                  </span>
                )}
                {member}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar">
            {mineFirst.map(board => (
              <div key={board.member} className="w-full shrink-0 snap-center flex items-center gap-3">
                {renderImage(board, 'w-28 h-20 shrink-0')}
                <div className="flex-1 min-w-0">{renderText(board)}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-gray-400">옆으로 넘겨 다른 멤버 보기</p>
        </>
      )}

      {zoomedBoard?.image && (
        <VisionBoardViewer
          member={zoomedBoard.member}
          goals={zoomedBoard.goals}
          url={zoomedBoard.image.url}
          onClose={() => setZoomed(null)}
        />
      )}
    </div>
  );
}

function GoalList({ goals, className, goalClassName }: { goals: string[]; className?: string; goalClassName?: string }) {
  return (
    <ol className={className}>
      {goals.map((goal, i) => (
        <li key={i} className="flex gap-1.5">
          <span className="font-bold opacity-60">{i + 1}</span>
          <span className={cn('min-w-0', goalClassName)}>{goal}</span>
        </li>
      ))}
    </ol>
  );
}

function VisionBoardViewer({ member, goals, url, onClose }: { member: Member; goals: string[]; url: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // 카드의 hover transform 안에 갇히지 않도록 body에 그린다
  return createPortal(
    <div className="modal-overlay fixed inset-0 z-50 flex flex-col bg-black/95 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={`${member}의 비전보드`}>
      <div className="flex items-start justify-between gap-4 pb-3 text-white">
        <div className="min-w-0 text-sm">
          <p className="font-bold">{member}</p>
          <GoalList goals={goals} className="mt-1 space-y-0.5" goalClassName="wrap-anywhere" />
        </div>
        <button onClick={onClose} aria-label="닫기" className="p-2 -m-2 text-white/80 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <img src={url} alt={`${member}의 비전보드`} className="max-w-full max-h-full object-contain" onClick={e => e.stopPropagation()} />
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={e => e.stopPropagation()}
        className="self-center pt-3 text-sm text-white/80 underline hover:text-white"
      >
        원본 크기로 열기
      </a>
    </div>,
    document.body
  );
}
