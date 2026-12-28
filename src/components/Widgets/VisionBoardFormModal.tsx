import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImagePlus, Plus, X } from 'lucide-react';
import type { Member, Presentation } from '../../types';
import { api } from '../../lib/supabase';
import { toBerlinDay } from '../../lib/weeklyTasks';
import { VISION_BOARD_TAG, VISION_BOARD_YEAR, VISION_GOALS_MAX, VISION_GOALS_MIN, getVisionGoals, getVisionImage, goalsToHtml } from '../../lib/visionBoard';

interface VisionBoardFormModalProps {
  currentMember: Member;
  /** 이미 올린 비전보드가 있으면 수정 */
  board?: Presentation;
  onClose: () => void;
}

/** 이미지 한 장과 목표 3~5개를 받는 비전보드 작성 창 */
export function VisionBoardFormModal({ currentMember, board, onClose }: VisionBoardFormModalProps) {
  // 최소 개수만큼 빈 칸을 채워서 시작한다
  const [goals, setGoals] = useState(() => {
    const saved = getVisionGoals(board);
    return [...saved, ...Array<string>(Math.max(0, VISION_GOALS_MIN - saved.length)).fill('')];
  });
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedImage = getVisionImage(board);
  const preview = filePreview ?? savedImage?.url;

  useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview); }, [filePreview]);

  const pickFile = async (picked: File | undefined) => {
    if (!picked) return;
    // HEIC처럼 브라우저가 못 여는 형식은 다른 멤버 화면에서도 깨지므로 미리 막는다
    const url = URL.createObjectURL(picked);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      setError('이 파일은 이미지로 열 수 없어요. JPG나 PNG로 올려주세요.');
      return;
    }
    setError('');
    setFile(picked);
    setFilePreview(url);
  };

  const finish = () => {
    window.dispatchEvent(new Event('presentations_changed'));
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!file && !savedImage) return setError('비전보드 이미지를 선택해주세요.');
    const filledGoals = goals.map(g => g.trim()).filter(Boolean);
    if (filledGoals.length < VISION_GOALS_MIN) return setError(`목표를 ${VISION_GOALS_MIN}개 이상 적어주세요.`);

    setIsSubmitting(true);
    try {
      const attachments = file
        ? [{ name: file.name, url: await api.uploadPresentationFile(file), size: file.size, type: file.type }]
        : board?.attachments;
      const content = goalsToHtml(filledGoals);
      if (board) {
        await api.updatePresentation(board.id, { content, attachments });
      } else {
        await api.addPresentation({
          author: currentMember,
          title: `${VISION_BOARD_YEAR} 비전보드`,
          content,
          study_date: toBerlinDay(new Date()),
          tags: [VISION_BOARD_TAG],
          attachments,
        });
      }
      finish();
    } catch (err) {
      console.error(err);
      setError('저장 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!board || !window.confirm('내 비전보드를 정말 삭제하시겠습니까?')) return;
    setIsSubmitting(true);
    try {
      await api.deletePresentation(board.id);
      finish();
    } catch (err) {
      console.error(err);
      setError('삭제 중 오류가 발생했습니다.');
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4">
      <div role="dialog" aria-modal="true" aria-label={`${VISION_BOARD_YEAR} 비전보드 ${board ? '수정' : '올리기'}`} className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{VISION_BOARD_YEAR} 비전보드 {board ? '수정' : '올리기'}</h2>
          <button onClick={onClose} aria-label="닫기" className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <label
            className="relative flex h-52 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 text-sm text-gray-500 hover:bg-gray-50 focus-within:border-primary-500 transition-colors"
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); pickFile(e.dataTransfer.files[0]); }}
          >
            {preview ? (
              <>
                <img src={preview} alt="비전보드 미리보기" className="w-full h-full object-contain" />
                <span className="absolute bottom-2 right-2 rounded-lg bg-gray-900/70 px-2.5 py-1 text-xs font-medium text-white">이미지 바꾸기</span>
              </>
            ) : (
              <>
                <ImagePlus className="w-10 h-10 text-gray-400 mb-2" />
                <span className="font-medium text-primary-600">이미지 선택</span>
                <span className="text-xs mt-1">JPG, PNG 한 장</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="비전보드 이미지"
              onChange={e => { pickFile(e.target.files?.[0]); e.target.value = ''; }}
            />
          </label>

          <div>
            <p className="text-sm font-bold text-gray-700 mb-2">
              목표 <span className="font-normal text-gray-400">{VISION_GOALS_MIN}~{VISION_GOALS_MAX}개</span>
            </p>
            <div className="space-y-2">
              {goals.map((goal, i) => (
                <input
                  key={i}
                  type="text"
                  maxLength={60}
                  value={goal}
                  onChange={e => { setGoals(goals.map((g, j) => (j === i ? e.target.value : g))); setError(''); }}
                  aria-label={`목표 ${i + 1}`}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  placeholder={i === 0 ? '예: 매주 한 걸음씩 꾸준히' : `목표 ${i + 1}`}
                />
              ))}
            </div>
            {goals.length < VISION_GOALS_MAX && (
              <button
                type="button"
                onClick={() => setGoals([...goals, ''])}
                className="mt-2 flex items-center gap-1 py-1 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                <Plus className="w-4 h-4" />
                목표 추가
              </button>
            )}
          </div>

          <p aria-live="polite" className="text-sm text-red-600 empty:hidden">{error}</p>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            {board && (
              <button type="button" onClick={handleDelete} disabled={isSubmitting} className="mr-auto text-sm font-medium text-red-600 hover:text-red-500 disabled:opacity-50">
                삭제
              </button>
            )}
            <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors">
              취소
            </button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2.5 text-sm font-medium text-white bg-gray-900 rounded-xl hover:bg-gray-800 disabled:opacity-50 transition-colors">
              {isSubmitting ? '저장 중...' : '저장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
