import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** prompt: 브라우저 설치 창을 띄울 수 있음, ios: 직접 '홈 화면에 추가'해야 함, null: 이미 설치했거나 지원 안 함 */
export type InstallMode = 'prompt' | 'ios' | null;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setPrompt(e: BeforeInstallPromptEvent | null) {
  deferredPrompt = e;
  listeners.forEach(l => l());
}

const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS는 Mac으로 표시되므로 터치 지원 여부로 구분한다
const isIos =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

function getInstallMode(): InstallMode {
  if (isStandalone) return null;
  if (deferredPrompt) return 'prompt';
  return isIos ? 'ios' : null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** 설치 이벤트는 화면이 그려지기 전에 올 수 있어 앱 시작 시 한 번 호출한다 */
export function initPwa() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    setPrompt(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => setPrompt(null));

  // 개발 서버에서는 캐시가 HMR을 방해하므로 배포 빌드에서만 등록한다
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(err => console.error('서비스 워커 등록 실패', err));
    });
  }
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, getInstallMode);
}

export async function promptInstall() {
  const event = deferredPrompt;
  if (!event) return;
  // 설치 이벤트는 한 번만 쓸 수 있다
  setPrompt(null);
  await event.prompt();
}
