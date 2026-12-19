// 실사 하늘·입체 구름 — 부동산 소도리 3D 지도와 같은 원본(vendor/sky_fx.js, takram three-atmosphere·three-clouds, MIT)
// 첫 화면이 뜬 뒤 따로 불러와, 준비되면 낮에만 켠다. 밤(무드등 장면)은 예전 밤하늘 그대로(12/19 회장 "소돌이 하늘 적용")
// 주소 뒤 ?fx=0 이면 끔 · ?sc= 장면 밝기 · ?ex= 노출 · ?cov= 구름 양 · ?cq= 구름 품질(low/medium/high)
import * as THREE from '../../vendor/three.module.min.js';

export function setupSkyFx({ renderer, scene, camera, setNight, mobile }) {
  const Q = new URLSearchParams(location.search);
  const st = { fx: null, failed: Q.get('fx') === '0' };
  const L = setNight.sunLight;
  const sun = new THREE.Vector3().subVectors(L.position, L.target.position).normalize();
  const R = { renderer, scene, camera, sky: setNight.dome, sun, LITE: mobile, M: { lat: 33.4996, lon: 126.5312 } };
  const load = () => import('../../vendor/sky_fx.js').then(m => {
    const fx = m.initSkyFx(R);
    if (!Q.get('sc')) fx.scale.scale = mobile ? 0.105 : 0.105;   // 우리 장면 밝기를 예전(노출 1.05)과 맞춤
    if (!Q.get('cov')) fx.clouds.coverage = 0.42;
    st.fx = fx; window.__skyfx = fx; window.__skyR = R;
  }).catch(e => { st.failed = true; console.warn('[skyfx]', e); });
  if (!st.failed) setTimeout(load, 1200);
  return {
    render(dt, day) {
      const fx = st.fx;
      if (fx) {
        if (fx.on !== day) fx.enable(day);
        setNight.fxOn = day && fx.ready;
        if (day && fx.ready) { fx.render(dt); return; }
      }
      renderer.render(scene, camera);
    },
  };
}
