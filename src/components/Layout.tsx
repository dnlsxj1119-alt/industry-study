import React, { ReactNode, useEffect } from 'react';
import { Sidebar, TabId } from './Sidebar';
import { MobileNav } from './MobileNav';
import { Member } from '../types';

interface LayoutProps {
  children: ReactNode;
  currentMember: Member;
  onChangeMember: () => void;
  currentTab: TabId;
  onChangeTab: (tab: TabId) => void;
  /** 이번 주 아직 안 한 업로드 개수 (홈 메뉴 뱃지) */
  todoRemaining?: number;
}

export function Layout({ children, currentMember, onChangeMember, currentTab, onChangeTab, todoRemaining = 0 }: LayoutProps) {
  // 모바일은 페이지 전체가 스크롤되므로 탭을 옮기면 맨 위부터 보여준다
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentTab]);

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-primary-100 selection:text-primary-900">
      <Sidebar 
        currentMember={currentMember} 
        onChangeMember={onChangeMember} 
        currentTab={currentTab}
        onChangeTab={onChangeTab}
        todoRemaining={todoRemaining}
      />
      
      <main className="flex-1 min-w-0 flex flex-col md:flex-row pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 md:overflow-hidden">
        <div className="flex-1 md:overflow-y-auto md:h-screen px-4 pb-4 md:p-8">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
      
      <MobileNav 
        currentTab={currentTab}
        onChangeTab={onChangeTab}
        currentMember={currentMember}
        onChangeMember={onChangeMember}
        todoRemaining={todoRemaining}
      />
    </div>
  );
}
