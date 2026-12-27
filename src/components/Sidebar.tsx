import React, { useState, useEffect } from 'react';
import { Home, LayoutDashboard, Bookmark as BookmarkIcon, Users, Calendar as CalendarIcon, Mic, Sparkles, ChevronLeft, ChevronRight, BookOpen, Network } from 'lucide-react';
import { cn, getMemberColorClasses, getMemberTextClass } from '../lib/utils';
import { Member } from '../types';
import { api } from '../lib/supabase';
import { InstallAppButton } from './InstallAppButton';
import { differenceInDays } from 'date-fns';

export type TabId = '홈' | '보드' | '책' | '달력' | '북마크' | '멤버' | '발표자료' | '지도' | '업데이트';

interface SidebarProps {
  currentMember: Member;
  onChangeMember: () => void;
  currentTab: TabId;
  onChangeTab: (tab: TabId) => void;
  todoRemaining?: number;
}

export function Sidebar({ currentMember, onChangeMember, currentTab, onChangeTab, todoRemaining = 0 }: SidebarProps) {
  type MenuItem = { icon: React.ComponentType<{ className?: string }>, label: TabId };

  // Main content tabs
  const menuItems: MenuItem[] = [
    { icon: Home, label: '홈' },
    { icon: LayoutDashboard, label: '보드' },
    { icon: BookOpen, label: '책' },
    { icon: CalendarIcon, label: '달력' },
    { icon: Mic, label: '발표자료' },
    { icon: Network, label: '지도' },
  ];

  // Secondary tabs shown in the bottom section, above 업데이트
  const secondaryItems: MenuItem[] = [
    { icon: BookmarkIcon, label: '북마크' },
    { icon: Users, label: '멤버' },
  ];

  const [hasNewUpdate, setHasNewUpdate] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar_collapsed') === 'true');

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', String(collapsed));
  }, [collapsed]);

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

  const renderMenuItem = (item: MenuItem) => {
    const badge = item.label === '홈' && todoRemaining > 0 ? todoRemaining : 0;
    return (
    <button
      key={item.label}
      onClick={() => onChangeTab(item.label)}
      title={collapsed ? (badge ? `${item.label} · 이번 주 할 일 ${badge}개 남음` : item.label) : undefined}
      className={cn(
        "relative flex items-center w-full px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium",
        collapsed && "justify-center px-0",
        currentTab === item.label
          ? "bg-primary-50 text-primary-600"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      )}
    >
      <item.icon className={cn("w-5 h-5 shrink-0", !collapsed && "mr-3", currentTab === item.label ? "text-primary-600" : "text-gray-400")} />
      {!collapsed && item.label}
      {!collapsed && badge > 0 && (
        <span
          className="ml-auto min-w-5 h-5 px-1.5 flex items-center justify-center text-[11px] font-bold text-white bg-red-500 rounded-full"
          title={`이번 주 할 일 ${badge}개 남음`}
        >
          {badge}
        </span>
      )}
      {collapsed && badge > 0 && (
        <span className="absolute top-1 right-3 w-2 h-2 bg-red-500 rounded-full" />
      )}
    </button>
    );
  };

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen border-r border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 shrink-0 relative transition-all duration-300 ease-in-out",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-8 w-6 h-6 rounded-full border border-gray-200 bg-white shadow-sm flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors z-10"
        title={collapsed ? "펼치기" : "접기"}
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      <div className="p-6 overflow-hidden">
        <h1 className={cn(
          "font-bold bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent whitespace-nowrap transition-all duration-200",
          collapsed ? "text-2xl" : "text-2xl"
        )}>
          {collapsed ? "IS" : "Industry Study"}
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {menuItems.map(renderMenuItem)}
      </nav>

      <div className="p-4 border-t border-gray-100 flex flex-col gap-2">
        {secondaryItems.map(renderMenuItem)}
        <InstallAppButton collapsed={collapsed} />
        <button
          onClick={() => {
            onChangeTab('업데이트');
            setHasNewUpdate(false);
            localStorage.setItem(`last_seen_update_${currentMember}`, new Date().toISOString());
          }}
          title={collapsed ? "업데이트" : undefined}
          className={cn(
            "relative flex items-center w-full px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium",
            collapsed ? "justify-center px-0" : "justify-between",
            currentTab === '업데이트'
              ? "bg-primary-50 text-primary-600"
              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          )}
        >
          <div className="flex items-center">
            <Sparkles className={cn("w-5 h-5 shrink-0", !collapsed && "mr-3", currentTab === '업데이트' ? "text-primary-600" : "text-gray-400")} />
            {!collapsed && '업데이트'}
          </div>
          {!collapsed && hasNewUpdate && (
            <span className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded-full">NEW</span>
          )}
          {collapsed && hasNewUpdate && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          )}
        </button>

        <div className={cn(
          "flex items-center px-4 py-3 rounded-xl bg-gray-50 border border-gray-100 shadow-sm",
          collapsed ? "justify-center px-0" : "justify-between"
        )}>
          <div className="flex items-center">
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border shrink-0", getMemberColorClasses(currentMember))}>
              {currentMember[0]}
            </div>
            {!collapsed && (
              <span className={cn("ml-3 font-bold text-sm", getMemberTextClass(currentMember))}>{currentMember}</span>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={onChangeMember}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-200 transition-colors"
              title="멤버 변경"
            >
              <Users className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
