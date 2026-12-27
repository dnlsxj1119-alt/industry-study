import React, { useState, useEffect } from 'react';
import { Home, LayoutDashboard, Calendar as CalendarIcon, Users, Mic, Sparkles, BookOpen, Bookmark as BookmarkIcon, Network, Menu, X } from 'lucide-react';
import { cn, getMemberColorClasses, getMemberTextClass } from '../lib/utils';
import { TabId } from './Sidebar';
import { api } from '../lib/supabase';
import { InstallAppButton } from './InstallAppButton';
import { differenceInDays } from 'date-fns';

interface MobileNavProps {
  currentTab: TabId;
  onChangeTab: (tab: TabId) => void;
  currentMember: string;
  onChangeMember: () => void;
  todoRemaining?: number;
}

export function MobileNav({ currentTab, onChangeTab, currentMember, onChangeMember, todoRemaining = 0 }: MobileNavProps) {
  type MenuItem = { icon: React.ComponentType<{ className?: string }>, label: TabId };

  // 엄지로 바로 누르는 주요 탭. 나머지는 '더보기'에 모아 가로 스크롤 없이 모두 보이게 한다
  const mainItems: MenuItem[] = [
    { icon: Home, label: '홈' },
    { icon: LayoutDashboard, label: '보드' },
    { icon: CalendarIcon, label: '달력' },
    { icon: Mic, label: '발표자료' },
  ];
  const moreItems: MenuItem[] = [
    { icon: BookOpen, label: '책' },
    { icon: BookmarkIcon, label: '북마크' },
    { icon: Network, label: '지도' },
    { icon: Users, label: '멤버' },
    { icon: Sparkles, label: '업데이트' },
  ];

  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [hasNewUpdate, setHasNewUpdate] = useState(false);

  useEffect(() => {
    const checkUpdates = async () => {
      try {
        const updates = await api.getUpdates();
        if (updates.length > 0) {
          const latest = updates[0];
          const isNew = differenceInDays(new Date(), new Date(latest.created_at)) <= 7;
          if (isNew) {
            const lastSeenStr = localStorage.getItem(`last_seen_update_${currentMember}`);
            if (!lastSeenStr || new Date(lastSeenStr) < new Date(latest.created_at)) {
              setHasNewUpdate(true);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    checkUpdates();

    const handleUpdatesSeen = () => {
      setHasNewUpdate(false);
    };

    window.addEventListener('updates_seen', handleUpdatesSeen);
    return () => window.removeEventListener('updates_seen', handleUpdatesSeen);
  }, [currentMember]);

  const selectTab = (tab: TabId) => {
    onChangeTab(tab);
    setIsMoreOpen(false);
    if (tab === '업데이트') {
      setHasNewUpdate(false);
      localStorage.setItem(`last_seen_update_${currentMember}`, new Date().toISOString());
    }
  };

  const isMoreActive = isMoreOpen || moreItems.some(item => item.label === currentTab);
  const navButtonClass = (active: boolean) => cn(
    "flex flex-col items-center justify-center py-1.5 rounded-lg transition-colors",
    active ? "text-primary-600" : "text-gray-500"
  );
  const updateDot = (
    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-600 rounded-full border-2 border-white animate-pulse"></span>
  );

  return (
    <>
      {isMoreOpen && (
        <div
          className="modal-overlay md:hidden fixed inset-0 z-50 bg-gray-900/40 flex items-end"
          onClick={() => setIsMoreOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="더보기 메뉴"
            onClick={e => e.stopPropagation()}
            className="w-full max-h-dvh overflow-y-auto bg-white rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-gray-900">더보기</h2>
              <button onClick={() => setIsMoreOpen(false)} aria-label="닫기" className="p-2.5 -mr-2 text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {moreItems.map(item => (
                <button
                  key={item.label}
                  onClick={() => selectTab(item.label)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 py-4 rounded-xl text-sm font-medium",
                    currentTab === item.label ? "bg-primary-50 text-primary-600" : "bg-gray-50 text-gray-600"
                  )}
                >
                  <div className="relative">
                    <item.icon className="w-6 h-6" />
                    {item.label === '업데이트' && hasNewUpdate && updateDot}
                  </div>
                  {item.label}
                </button>
              ))}
            </div>

            <InstallAppButton className="mb-4" />

            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div className="flex items-center">
                <div className={cn("w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm border", getMemberColorClasses(currentMember))}>
                  {currentMember[0]}
                </div>
                <span className={cn("ml-3 font-bold text-sm", getMemberTextClass(currentMember))}>{currentMember}</span>
              </div>
              <button
                onClick={onChangeMember}
                className="px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-xl"
              >
                멤버 변경
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 모달(z-50)보다 아래에 두어 모달 하단 버튼을 가리지 않게 한다 */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 px-2 pt-1 pb-safe">
        <div className="grid grid-cols-5">
          {mainItems.map(item => (
            <button
              key={item.label}
              onClick={() => selectTab(item.label)}
              aria-current={currentTab === item.label ? 'page' : undefined}
              className={navButtonClass(currentTab === item.label && !isMoreOpen)}
            >
              <div className="relative">
                <item.icon className="w-6 h-6 mb-1" />
                {item.label === '홈' && todoRemaining > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border border-white">
                    {todoRemaining}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          ))}
          <button
            onClick={() => setIsMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={isMoreOpen}
            className={navButtonClass(isMoreActive)}
          >
            <div className="relative">
              <Menu className="w-6 h-6 mb-1" />
              {hasNewUpdate && updateDot}
            </div>
            <span className="text-[11px] font-medium whitespace-nowrap">더보기</span>
          </button>
        </div>
      </nav>
    </>
  );
}
