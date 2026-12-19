# 온유 3판 그림 묶음 — Flow로 만든 초록 배경 영상(캐릭터 '온유' 고정)에서 초록을 빼고 한 걸음 주기를 잘라 묶는다
# 쓰는 법: python tools/make_onyu_flow_sprites.py D:/onyu-home-analysis/flow
# 결과: img/onyu/<이름>.webp + sprites.json (걷기 = 한 걸음 주기 이음매 없이, 서기 = 앞뒤로 오가며 재생)
import json, sys, os
import numpy as np, cv2
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'D:/onyu-home-analysis/flow'
OUT = os.environ.get('ONYU_OUT') or os.path.join(os.path.dirname(__file__), '..', 'img', 'onyu')   # 시험할 때는 ONYU_OUT 으로 다른 폴더에
FW, FH, BODY = 200, 480, 452          # 칸 크기, 칸 안 사람 키(px) — 발바닥은 칸 바닥에서 14px 위
# 이름: (영상, 종류, 원본이 보는 쪽 +1 = 화면 오른쪽)
SHEETS = {
    'walk':        ('back_walk_1.mp4', 'walk', 0),
    'walk_qback':  ('q_back_walk.mp4', 'walk', 1),
    'walk_side':   ('side_walk.mp4',   'walk', 1),
    'walk_qfront': ('q_front_walk.mp4', 'walk', 1),
    'walk_front':  ('front_walk.mp4',  'walk', 0),
    'stairs':      ('back_stairs.mp4', 'walk', 0),
    'idle':        ('back_idle.mp4',   'idle', 0),
    'idle_side':   ('side_idle.mp4',   'idle', 1),
    'idle_front':  ('front_idle.mp4',  'idle', 0),
}

def read(path):
    cap, fr = cv2.VideoCapture(path), []
    while True:
        ok, f = cap.read()
        if not ok: break
        fr.append(f)
    return fr, cap.get(cv2.CAP_PROP_FPS) or 24

def key(f):
    """초록 화면 빼기: 색 거리로 부드러운 투명도 + 가장자리 초록 번짐 지우기"""
    ycc = cv2.cvtColor(f, cv2.COLOR_BGR2YCrCb).astype(np.float32)
    h, w = f.shape[:2]
    border = np.concatenate([ycc[:20].reshape(-1, 3), ycc[:, :20].reshape(-1, 3), ycc[:, -20:].reshape(-1, 3)])
    kc = np.median(border[:, 1:], axis=0)
    d = np.hypot(ycc[..., 1] - kc[0], ycc[..., 2] - kc[1])
    # 그늘진 뒷다리 바짓단(배경보다 붉은 기 Cr +15~25)이 반투명 얼룩이 되던 것을 막으려 더 민감하게(12/19 3차 검수, 옛 (d-14)/22)
    a = np.clip((d - 8) / 13, 0, 1)
    # 초록이 강한 곳(g 가 r·b 보다 훨씬 큼)은 확실히 배경
    b, g, r = [f[..., i].astype(np.float32) for i in range(3)]
    # 둘째 잣대 '초록 세기'(초록 - 빨강·파랑 평균): 초록빛이 비친 크림색 바짓단이 배경으로 깎이던 것을 살림(12/19)
    gn = g - (r + b) / 2
    a = np.maximum(a, np.clip((40 - gn) / 22, 0, 1))
    a[(g - np.maximum(r, b)) > 38] = 0
    m = (a > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:                                    # 가장 큰 덩어리(사람)만 남김
        big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
        body = (lab == big).astype(np.uint8)
        keep = cv2.dilate(body, np.ones((9, 9), np.uint8))
        a *= keep
        # 몸 안쪽은 꽉 차게: 초록이 비친 크림색 옷이 반투명(약 80%)이 되어 뒤 가구가 비쳐 보이던 것을 막음(12/19)
        hn, hl, hs, _ = cv2.connectedComponentsWithStats(1 - body, 4)   # 몸에 갇힌 작은 구멍은 메움
        for k in range(1, hn):
            x, y, ww, hh, area = hs[k]
            if area < 600 and x > 0 and y > 0 and x + ww < w and y + hh < h: body[hl == k] = 1
        core = cv2.erode(body, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))  # 가장자리 3px 만 부드럽게
        a = np.maximum(a, core.astype(np.float32))
    a = cv2.GaussianBlur(a, (3, 3), 0)
    # 초록 번짐 빼기: 크림색 옷은 초록이 빨강보다 낮아야 함 → 연두빛 바지를 크림색으로(12/19 3차 검수)
    g2 = np.minimum(g, np.maximum(r * 0.985, b))
    out = np.dstack([r, g2, b]).clip(0, 255).astype(np.uint8)
    return out, (a * 255).astype(np.uint8)

def box(a):
    ys, xs = np.where(a > 128)
    return (xs.min(), ys.min(), xs.max(), ys.max()) if len(xs) else None

def best_loop(alphas, fps):
    """다리 모양이 가장 비슷하게 돌아오는 한 걸음 주기(두 발) 찾기"""
    small = []
    for a in alphas:
        bx = box(a)
        if not bx: small.append(None); continue
        x0, y0, x1, y1 = bx; cx = (x0 + x1) // 2; hh = y1 - y0
        crop = a[y0 + hh // 2: y1 + 1, max(0, cx - hh // 3): cx + hh // 3]
        small.append(cv2.resize(crop, (40, 60)).astype(np.float32) / 255)
    n, best = len(small), (1e9, 0, 0)
    for p in range(int(fps * 0.8), int(fps * 1.5)):
        for i in range(int(fps * 0.4), n - p - 1):
            if small[i] is None or small[i + p] is None: continue
            e = np.abs(small[i] - small[i + p]).mean() + 0.5 * np.abs(small[i + 1] - small[i + p + 1]).mean()
            if e < best[0]: best = (e, i, p)
    return best

def build(name, src, kind, face):
    frames, fps = read(os.path.join(SRC, src))
    keyed = [key(f) for f in frames]
    al = [k[1] for k in keyed]
    if kind == 'walk':
        e, i0, p = best_loop(al, fps)
        idx = [i0 + round(k * p / 16) for k in range(16)]
        info = {'loop': round(p / fps, 3), 'err': round(float(e), 4)}
    else:                                         # 서기: 1~7초를 초당 4칸, 앞뒤로 오가며 재생
        idx = list(range(int(fps * 1.0), min(len(frames), int(fps * 7.0)), int(fps / 4)))
        info = {'pingpong': True}
    sel = [keyed[i] for i in idx]
    bxs = [box(a) for _, a in sel]
    hs = sorted(b[3] - b[1] for b in bxs if b)
    tall = hs[len(hs) // 2]                       # 사람 키(중간값) → 칸 안 키를 똑같이 맞춤
    s = BODY / tall
    foot = max(b[3] for b in bxs if b)            # 묶음 전체에서 가장 낮은 발 = 칸 바닥(몸이 위아래로 흔들리는 건 그대로)
    cxs = [(b[0] + b[2]) / 2 for b in bxs if b]
    cx = float(np.median(cxs))
    cols = 8; rows = (len(sel) + cols - 1) // cols
    sheet = np.zeros((rows * FH, cols * FW, 4), np.uint8)
    for k, (rgb, a) in enumerate(sel):
        h, w = a.shape
        M = np.float32([[s, 0, FW / 2 - cx * s], [0, s, (FH - 14) - foot * s]])
        rgba = np.dstack([rgb, a])
        cell = cv2.warpAffine(rgba, M, (FW, FH), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
        r, c = divmod(k, cols)
        sheet[r * FH:(r + 1) * FH, c * FW:(c + 1) * FW] = cell
    Image.fromarray(sheet, 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
    meta = {'frames': len(sel), 'cols': cols, 'rows': rows, 'fps': 16 if kind == 'walk' else 4, 'face': face, 'src': src, **info}
    print(name, meta)
    return meta

if __name__ == '__main__':
    meta = {}
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    old = os.path.join(OUT, 'sprites.json')
    if only and os.path.exists(old): meta = json.load(open(old, encoding='utf-8'))
    for name, (src, kind, face) in SHEETS.items():
        if only and name not in only: continue
        if not os.path.exists(os.path.join(SRC, src)): print('skip', name); continue
        meta[name] = build(name, src, kind, face)
    json.dump(meta, open(old, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
