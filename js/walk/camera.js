// 시점 — 1인칭(온유 눈높이) / 온유 시점(온유 뒤에서 따라감). 벽에 막히면 카메라를 앞으로 당긴다
import * as THREE from '../../vendor/three.module.min.js';

const EYE = 1.52;
const ray = new THREE.Raycaster();
const tmp = new THREE.Vector3(), dir = new THREE.Vector3(), target = new THREE.Vector3();

// yaw = 카메라가 도는 각(three.js 기준). 앞쪽 = (-sin, -cos)
export const forwardOf = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
// 집 자료의 yaw(도, 앞쪽 = (sin, cos)) → three.js 각
export const yawFromDeg = (deg) => deg * Math.PI / 180 + Math.PI;

export function placeCamera(camera, p, ctl, mode, blockers, dt) {
  if (mode === 'fp') {
    camera.position.set(p.x, p.y + EYE + (p.bob || 0), p.z);
    camera.rotation.set(ctl.pitch, ctl.yaw, 0, 'YXZ');
    return;
  }
  // 온유 시점: 어깨 위 조금 오른쪽 뒤
  target.set(p.x, p.y + 1.38, p.z);
  const pitch = Math.max(-0.9, Math.min(0.5, ctl.pitch));
  const [fx, fz] = forwardOf(ctl.yaw);
  dir.set(-fx * Math.cos(pitch), -Math.sin(pitch) + 0.18, -fz * Math.cos(pitch)).normalize();
  let dist = p.y > 1.4 ? Math.min(ctl.dist, 1.45) : ctl.dist; // 집 안에서는 가까이(방이 2.4m라 멀면 문밖에서 찍힘)
  ray.set(target, dir); ray.far = dist + 0.2;
  const hits = blockers.length ? ray.intersectObjects(blockers, false) : [];
  if (hits.length) dist = Math.max(0.35, Math.min(dist, hits[0].distance - 0.22));
  tmp.copy(target).addScaledVector(dir, dist);
  // 부드럽게 따라가되, 벽 때문에 당길 때는 바로
  const k = Math.min(1, dt * 10);
  if (camera.userData.lastDist !== undefined && dist < camera.userData.lastDist - 0.05) camera.position.copy(tmp);
  else camera.position.lerp(tmp, k);
  camera.userData.lastDist = dist;
  // 바라보는 곳은 가슴보다 조금 아래(허리) — 아래 안내 카드에 무릎·발이 가리지 않고 온몸이 보이게
  camera.lookAt(target.x, target.y - (p.y > 1.4 ? 0.22 : 0.4), target.z);
}
