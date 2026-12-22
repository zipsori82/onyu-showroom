// 집 바깥 실사 재질 — 벽돌·시멘트·현무암(img/tex/pbr, 원본 Poly Haven CC0, 만드는 도구 tools/make_pbr_textures.py)
// 그래픽 칩이 바로 읽는 압축 그림이라 기기 메모리를 1/4~1/8만 쓴다. 컴퓨터 = bc(1024), 휴대폰 = etc(512)
// 압축 형식을 모르는 기기거나 6초 안에 못 받으면 null → 부르는 쪽이 예전 재질을 그대로 쓴다
import * as THREE from '../../vendor/three.module.min.js';

const TILE = { brick: 1.4, concrete: 2.0, basalt: 0.8 };       // 그림 한 장이 덮는 실제 크기(m)
const LOOK = {
  brick: { normalScale: 1.5, color: 0xffffff }, concrete: { normalScale: 1.1, color: 0xffffff }, basalt: { normalScale: 1.25, color: 0xffffff },
};
const mats = {};

async function gunzip(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = new Uint8Array(await r.arrayBuffer());
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;                // 서버가 이미 풀어서 준 경우
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

function compressed(data, size, format, bytes, srgb, aniso) {
  const mipmaps = []; let o = 0;
  for (let s = size; s >= 1; s >>= 1) { const n = Math.max(1, s >> 2) ** 2 * bytes; mipmaps.push({ data: data.subarray(o, o + n), width: s, height: s }); o += n; }
  const t = new THREE.CompressedTexture(mipmaps, size, size, format);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = aniso; t.needsUpdate = true; return t;
}

// 요철 그림은 가로 기울기를 투명 칸, 세로를 색 칸에 나눠 담음(압축해도 덜 뭉개짐) → 셰이더에서 다시 합침
const NRM = THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
  'vec4 nTex = texture2D( normalMap, vNormalMapUv ); float nX = nTex.a * 2.0 - 1.0; float nY = nTex.g * 2.0 - 1.0; vec3 mapN = vec3( nX, nY, sqrt( max( 0.0, 1.0 - nX * nX - nY * nY ) ) );');

export async function loadPbr(renderer, mobile) {
  if (new URLSearchParams(location.search).get('pbr') === '0' || typeof DecompressionStream === 'undefined') return;
  const has = (e) => renderer.extensions.has(e);
  const etc = has('WEBGL_compressed_texture_etc'), bc = has('WEBGL_compressed_texture_s3tc') && has('WEBGL_compressed_texture_s3tc_srgb');
  const kind = etc && (mobile || !bc) ? 'etc' : bc ? 'bc' : null;
  if (!kind) return;
  const F = kind === 'bc' ? { size: 1024, rgb: THREE.RGB_S3TC_DXT1_Format, rgba: THREE.RGBA_S3TC_DXT5_Format }
    : { size: 512, rgb: THREE.RGB_ETC2_Format, rgba: THREE.RGBA_ETC2_EAC_Format };
  const aniso = Math.min(mobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const one = async (n) => {
    const u = (p) => gunzip(`img/tex/pbr/${n}_${p}.${kind}.gz?v=1`);
    const [c, nr, ro] = await Promise.all([u('color'), u('nrm'), u('rough')]);
    const m = new THREE.MeshStandardMaterial({
      map: compressed(c, F.size, F.rgb, 8, true, aniso), normalMap: compressed(nr, F.size, F.rgba, 16, false, aniso),
      roughnessMap: compressed(ro, F.size / 2, F.rgb, 8, false, 1), roughness: 1, metalness: 0, color: LOOK[n].color,
    });
    m.normalScale.setScalar(LOOK[n].normalScale);
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', NRM); };
    m.customProgramCacheKey = () => 'pbr-ag';
    return [n, m];
  };
  try {
    const all = await Promise.race([Promise.all(Object.keys(TILE).map(one)), new Promise((_, no) => setTimeout(() => no(new Error('6초 넘음')), 6000))]);
    all.forEach(([n, m]) => { mats[n] = m; });
  } catch (e) { console.info('[pbr] 예전 재질로 보여 줌:', e.message); }
}
export const pbr = (n) => mats[n];

// 실제 위치(m)로 그림을 붙임 — 조각난 벽끼리도 벽돌 줄이 이어지고, 계단·발판도 같은 크기의 결이 됨
// faces: 상자의 어느 면만 할지(0~5 = +x -x +y -y +z -z), 없으면 전부
export function worldUV(mesh, n, faces) {
  const g = mesh.geometry, p = g.attributes.position, nm = g.attributes.normal, uv = g.attributes.uv, t = TILE[n], v = new THREE.Vector3(), d = new THREE.Vector3();
  mesh.updateMatrix(); const rot = new THREE.Matrix3().getNormalMatrix(mesh.matrix);
  for (let i = 0; i < p.count; i++) {
    if (faces && !faces.includes(i >> 2)) continue;
    v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix); d.fromBufferAttribute(nm, i).applyMatrix3(rot);
    const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
    if (ay > ax && ay > az) uv.setXY(i, v.x / t, -v.z / t);
    else if (ax > az) uv.setXY(i, -v.z * Math.sign(d.x) / t, v.y / t);
    else uv.setXY(i, v.x * Math.sign(d.z) / t, v.y / t);
  }
  uv.needsUpdate = true; return mesh;
}

// 넓은 마당: 같은 무늬가 되풀이돼 보이지 않게 큰 얼룩을 점 색으로 얹고, 벽·돌담 밑은 물때로 조금 어둡게(그림을 더 읽지 않아 공짜)
export function yardMesh(x0, x1, z0, z1, dark) {
  const w = x1 - x0, h = z1 - z0, g = new THREE.PlaneGeometry(w, h, Math.round(w * 3), Math.round(h * 3)), p = g.attributes.position;
  const col = new Float32Array(p.count * 3), s = Math.sin;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (x0 + x1) / 2, z = -p.getY(i) + (z0 + z1) / 2;
    let k = 0.95 + 0.07 * s(x * 0.9 + 1.7 * s(z * 0.6)) * s(z * 1.1 + 0.8) + 0.05 * s(x * 2.3 - z * 1.7 + 2 * s(x * 0.7));
    for (const [a, b, c, d] of dark) { const q = Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)); k *= 1 - 0.3 * Math.exp(-q * 3.2); }
    col[i * 3] = k * 1.01; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 0.97;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = mats.concrete.clone(); m.vertexColors = true; m.onBeforeCompile = mats.concrete.onBeforeCompile; m.customProgramCacheKey = mats.concrete.customProgramCacheKey;
  const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set((x0 + x1) / 2, 0.005, (z0 + z1) / 2); mesh.receiveShadow = true;
  return worldUV(mesh, 'concrete');
}
