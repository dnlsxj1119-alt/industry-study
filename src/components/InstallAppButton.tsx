import { useState } from 'react';
import { Download } from 'lucide-react';
import { cn } from '../lib/utils';
import { promptInstall, useInstallMode } from '../lib/pwa';

interface InstallAppButtonProps {
  collapsed?: boolean;
  className?: string;
}

/** 설치할 수 있는 브라우저에서만 보인다. iOS는 설치 창이 없어 추가 방법을 안내한다 */
export function InstallAppButton({ collapsed = false, className }: InstallAppButtonProps) {
  const mode = useInstallMode();
  const [showGuide, setShowGuide] = useState(false);

  if (!mode) return null;

  return (
    <div className={className}>
      <button
        onClick={() => (mode === 'prompt' ? promptInstall() : setShowGuide(v => !v))}
        aria-expanded={mode === 'ios' ? showGuide : undefined}
        title={collapsed ? '앱 설치' : undefined}
        aria-label="앱 설치"
        className={cn(
          "flex items-center w-full px-4 py-3 rounded-xl text-sm font-medium bg-primary-50 text-primary-600 hover:bg-primary-100 transition-colors",
          collapsed && "justify-center px-0"
        )}
      >
        <Download className={cn("w-5 h-5 shrink-0", !collapsed && "mr-3")} />
        {!collapsed && '앱 설치'}
      </button>
      {mode === 'ios' && showGuide && (
        <p className="mt-2 px-1 text-sm text-gray-600 leading-relaxed break-keep">
          브라우저의 <b>공유</b> 버튼을 누른 뒤 <b>홈 화면에 추가</b>를 선택하세요.
        </p>
      )}
    </div>
  );
}
