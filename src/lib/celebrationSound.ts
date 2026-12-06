// 축하 효과음: 파일 없이 브라우저에서 바로 합성한다 (도-미-솔-도 + 반짝 화음)

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  const Ctor = window.AudioContext || (window as WindowWithWebkit).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

function tone(ac: AudioContext, freq: number, start: number, duration: number, volume: number) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/**
 * 짧은 "따-다-다-단!" 소리를 낸다.
 * 브라우저는 사용자가 페이지를 한 번도 누르지 않았으면 소리를 막으므로,
 * 재생에 실패하면 false를 돌려준다 (다음 클릭 때 다시 시도하면 된다).
 */
export async function playCelebrationSound(): Promise<boolean> {
  const ac = getContext();
  if (!ac) return false;
  try {
    if (ac.state === 'suspended') await ac.resume();
  } catch {
    return false;
  }
  if (ac.state !== 'running') return false;

  const t = ac.currentTime + 0.05;
  const notes = [523.25, 659.25, 783.99]; // 도 미 솔
  notes.forEach((f, i) => tone(ac, f, t + i * 0.11, 0.25, 0.18));
  // 마지막 화음 (높은 도 + 미 + 솔)
  [1046.5, 1318.5, 1568].forEach(f => tone(ac, f, t + 0.36, 0.9, 0.12));
  return true;
}
