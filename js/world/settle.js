// 장소와 장소 사이에서 손을 멈추면 가던 쪽 장소로 스르르 데려간다. 넘어가는 중간 모습(두 장면이 섞인 화면)이 그대로 남지 않게 한다
export function mountSettle({ hold, wait = .26 }) {
  let last = scrollY, still = 0, dir = 1, touch = false;
  addEventListener('touchstart', () => { touch = true; still = 0; }, { passive: true });
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, e => { touch = e.touches.length > 0; still = 0; }, { passive: true });
  // f = 장면 안 자리(0~1). 데려갈 자리(장면 번호 차이 + 자리)를 돌려주고, 그대로 두면 null
  return (dt, f, busy) => {
    const y = scrollY, d = y - last; last = y; if (Math.abs(d) > .5) { dir = Math.sign(d); still = 0; return null; }
    if (busy || touch || f <= hold) { still = 0; return null; }
    still += dt; if (still < wait) return null; still = 0; const out = (f - hold) / (1 - hold);
    return out > (dir > 0 ? .06 : .94) ? { next: true } : { next: false, f: hold - .08 };
  };
}
