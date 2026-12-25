// 온유의 세상 — 장면마다 보는 자리(카메라). 천천히 다가가고, 눈길을 따라 옆으로 움직이고, 창·문으로 들어간다
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

export function makeCamera({ G, pin, look, calm }) {
  return (s, f, time, out) => { let flat = 0, dt = 0; // 이 장면을 보는 자리: 천천히 다가가고, 눈길을 따라 옆으로 움직인다
    const V = G.view(s.d.over ?? 1.13), d = s.d, port = pin.clientHeight > pin.clientWidth, fx = ((port ? d.fx ?? .5 : d.wx ?? .5) - .5) * G.FX, fy = (.5 - (d.fy ?? .5)) * G.FY; const c = V.halfX * (port ? .98 : 1);
    let pan = [cl(fx + look.x * (port ? c : c * .9), -c, c), cl(fy - look.y * V.halfY * .8, -V.halfY, V.halfY)]; const swing = calm() ? 0 : 1, par = d.par ?? 1;
    let eye = [(look.x * .055 + Math.sin(time * .21) * .012) * par * swing, (-look.y * .03 + Math.sin(time * .17 + 1) * .008) * par * swing, -(calm() ? 0 : (d.push ?? .16) * f)];
    if (d.exit === 'through' && out > 0 && !calm()) { const tx = (d.to[0] - .5) * G.FX, ty = (.5 - d.to[1]) * G.FY, z = d.to[2], k = Math.pow(out, 1.6), kk = ss(0, .75, out); flat = .86 * ss(0, .4, out); dt = (1 / z - 1 / s.far) / (1 / s.near - 1 / s.far); eye = [mix(eye[0], tx * z * .94, k), mix(eye[1], ty * z * .94, k), mix(eye[2], -z * .94, k)]; pan = [mix(pan[0], tx, kk), mix(pan[1], ty, kk)];
      const w = z + eye[2], lim = (v, half, e, k) => cl(v, (-half * z - e) / w + 1 / k, (half * z - e) / w - 1 / k); pan = [lim(pan[0], G.FX / 2, eye[0], V.S[0]), lim(pan[1], G.FY / 2, eye[1], V.S[1])]; }
    return { S: V.S, pan, eye, time, flat, dt };
  };
}
