# 영상 속 실제 온유를 배경 없이 깨끗이 오려 '방향별 움직이는 그림 묶음(스프라이트)'으로 만든다 (2판)
# 쓰는 법: python tools/make_onyu_sprites.py   (원본 클립은 D 온유 폴더에서 읽기만, 결과는 img/onyu/)
# 1판 문제: 공항 유리문 틀·캐리어 조각(테두리 선)과 둥근 표지판(머리 옆 흰 조각)이 같이 오려짐, 신발은 그려 붙인 흰 알약
# 2판: 가장 큰 덩어리만 + 몸통 폭 밖 잘라냄 + 가장자리 색 정리 + 이상한 칸 자동 버림 + 뒤/옆/앞 방향별 묶음
import os, subprocess, tempfile, json
os.environ.setdefault('U2NET_HOME', 'D:/LocalAI/u2net/models/u2net_human_seg')
import numpy as np
from scipy import ndimage as ndi
from rembg import new_session, remove
from PIL import Image

SRC = 'D:/마케팅팀/온유의이사일기/EP01_5분본편'
OUT = os.path.join(os.path.dirname(__file__), '..', 'img', 'onyu')
os.makedirs(OUT, exist_ok=True)
FW, FH = 224, 512
SEQS = {
    # 이름: (클립, 시작초, 끝초, 초당장수, 뒷모습?, 다리 폭 배수)
    'idle':   ('3-5', 0.0, 1.6, 8, True, 0.8),      # 서 있는 뒷모습(신발이 실제로 보임)
    'walk':   ('1-6', 0.6, 4.6, 8, True, 0.8),      # 뒷모습 걷기
    'stairs': ('1-8', 0.4, 4.4, 8, True, 0.9),      # 계단 오르는 뒷모습
    'side':   ('2-2', 1.72, 2.55, 16, False, 1.35), # 옆(3/4)으로 걷기 — 화면 오른쪽을 봄
    'front':  ('2-2', 2.95, 3.35, 8, False, 0.9),   # 앞을 보고 서 있기
}
sess = new_session('u2net_human_seg')

def clip(c):
    p = f'{SRC}/clips_v2/{c}.mp4'
    return p if os.path.exists(p) else f'{SRC}/clips/{c}.mp4'

def frames(c, a, b, fps, tmp):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(b - a), '-i', clip(c), '-vf', f'fps={fps}', f'{tmp}/f_%03d.png'], check=True)
    return sorted(os.path.join(tmp, f) for f in os.listdir(tmp) if f.startswith('f_'))

def biggest(m):
    lab, n = ndi.label(m)
    if n == 0: return None
    return lab == 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))

def clean_mask(alpha, rgb, back, legf):
    """가장 큰 사람 덩어리만, 몸통 폭 밖의 기둥·표지판 조각 제거"""
    m = biggest(ndi.binary_opening(alpha > 128, iterations=2))
    if m is None: return None
    ys, xs = np.nonzero(m); y0, y1 = ys.min(), ys.max(); h = y1 - y0 + 1
    band = m[y0 + int(h * .25): y0 + int(h * .5)]
    rw = band.sum(1); rw = rw[rw > 0]
    if len(rw) == 0: return None
    tw = np.median(rw)
    cx = np.median([np.mean(np.nonzero(r)[0]) for r in band if r.any()])
    keep = np.zeros_like(m)
    for y in range(y0, y1 + 1):
        f = (y - y0) / h
        half = tw * (0.62 if f < 0.2 else 0.95 if f < 0.6 else legf)  # 머리 / 팔 흔들림 / 다리
        keep[y, int(max(0, cx - half)):int(min(m.shape[1], cx + half))] = True
    if back:  # 뒷모습 머리·어깨 둘레의 흰 조각(옆얼굴처럼 보이던 것) 제거 — 뒤통수는 검은 머리뿐
        lum = rgb.mean(-1); sat = rgb.max(-1) - rgb.min(-1)
        top = np.zeros_like(m); top[y0:y0 + int(h * 0.25)] = True
        keep &= ~(top & (lum > 178) & (sat < 34))
    m = biggest(ndi.binary_opening(m & keep, iterations=1))
    return ndi.binary_fill_holes(m)

def cut(im, back, legf):
    rgb = np.asarray(im).astype(np.float32)
    a0 = np.asarray(remove(im, session=sess, only_mask=True)).astype(np.float32)
    m = clean_mask(a0, rgb, back, legf)
    if m is None: return None
    core = ndi.binary_erosion(m, iterations=1, border_value=1)           # 1px 안쪽으로 → 배경색 테두리(선) 안 남게
    a = ndi.gaussian_filter(core.astype(np.float32), 0.9)
    a = np.clip((a - 0.15) / 0.85, 0, 1)
    inner = ndi.binary_erosion(m, iterations=3, border_value=1).astype(np.float32)   # 가장자리 색을 안쪽 색으로
    w = ndi.gaussian_filter(inner, 3) + 1e-4
    fill = np.stack([ndi.gaussian_filter(rgb[..., k] * inner, 3) / w for k in range(3)], -1)
    edge = ((a < 0.98) & (inner < 0.5))[..., None]
    out = np.where(edge, fill, rgb)
    ys, xs = np.nonzero(a > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([out, a * 255])[y0:y1, x0:x1]
    return Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA'), (y1 >= im.height - 2)

def add_feet(p, side):
    """화면 아래에서 잘린 다리: 바지를 바닥까지 늘리고 흰 운동화 앞코를 명암 있게 붙인다"""
    a = np.asarray(p).astype(np.float32); h, w = a.shape[:2]
    ext = int(h * 0.07)
    tail = np.repeat(a[h - 6:h - 1].mean(0, keepdims=True), ext, 0)
    tail[..., :3] *= np.linspace(1.0, 0.84, ext)[:, None, None]   # 밑단 그늘
    a = np.concatenate([a, tail], 0)
    lab, n = ndi.label(a[-1, :, 3] > 128)
    runs = sorted([np.nonzero(lab == i)[0] for i in range(1, n + 1)], key=len, reverse=True)[:2]
    if len(runs) == 1 and len(runs[0]) > w * 0.3:
        r = runs[0]; mid = len(r) // 2; runs = [r[:mid - 2], r[mid + 2:]]
    H = a.shape[0]; sh = max(6, int(ext * 0.5))
    pants = Image.fromarray(np.clip(np.concatenate([a, np.zeros((sh, w, 4), np.float32)], 0), 0, 255).astype(np.uint8), 'RGBA')
    out = Image.new('RGBA', pants.size, (0, 0, 0, 0)); H = H - int(sh * 0.45)   # 신발 위쪽은 바지 밑단 뒤로 숨김
    for i, r in enumerate(runs):
        if len(r) < 3: continue
        cx = (r[0] + r[-1]) / 2; sw = max(len(r) * 1.0, w * 0.1)
        if side:   # 옆모습: 앞코가 오른쪽으로 나온 납작한 운동화(밑창은 회색)
            sw *= 1.5; shoe = Image.new('RGBA', (int(sw), sh), (0, 0, 0, 0)); sa = np.zeros((sh, int(sw), 4), np.float32)
            yy, xx = np.mgrid[0:sh, 0:int(sw)]
            body = (((xx - sw * .45) / (sw * .5)) ** 2 + ((yy - sh) / (sh * 1.0)) ** 2 <= 1)
            sa[..., :3] = (236 - 30 * yy / sh)[..., None] * np.array([1, .985, .96]); sa[..., 3] = body * 255
            sa[-2:, :, :3] = 170
            shoe = Image.fromarray(sa.astype(np.uint8), 'RGBA'); out.alpha_composite(shoe, (int(cx - sw * .35), H))
        else:      # 뒷모습: 흰 운동화 뒤꿈치(위는 둥글고 밑창은 평평한 회색)
            sw *= 1.05; sa = np.zeros((sh, int(sw), 4), np.float32); yy, xx = np.mgrid[0:sh, 0:int(sw)]
            body = (((xx - sw / 2) / (sw / 2)) ** 2 + ((yy - sh) / sh) ** 2 <= 1)
            sa[..., :3] = (238 - 34 * yy / sh)[..., None] * np.array([1, .985, .96]); sa[..., 3] = body * 255
            sa[-2:, :, :3] = 168
            out.alpha_composite(Image.fromarray(sa.astype(np.uint8), 'RGBA'), (int(cx - sw / 2), H))
    out.alpha_composite(pants)
    return out.crop((0, 0, w, H + sh))

def place(p):
    s = (FH * 0.97) / p.height
    p = p.resize((max(1, int(p.width * s)), int(p.height * s)), Image.LANCZOS)
    top = np.asarray(p)[: int(p.height * 0.45), :, 3]
    xs = np.nonzero(top.max(0) > 60)[0]
    cx = (xs[0] + xs[-1]) / 2 if len(xs) else p.width / 2
    cell = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    cell.paste(p, (int(FW / 2 - cx), FH - p.height), p)
    return cell

def build(name, c, a, b, fps, back, legf):
    cuts = []
    with tempfile.TemporaryDirectory(dir='D:/onyu-home-analysis') as tmp:
        for f in frames(c, a, b, fps, tmp):
            r = cut(Image.open(f).convert('RGB'), back, legf)
            if r: cuts.append(r)
    ratios = np.array([p.width / p.height for p, _ in cuts]); med = np.median(ratios)
    good = [(p, co) for (p, co), r in zip(cuts, ratios) if abs(r - med) < med * 0.22]  # 조각 붙은 칸 버림
    # 칸마다 색이 달라 깜빡이지 않게 묶음 평균 색에 맞춤
    def mrgb(p): a = np.asarray(p).astype(np.float32); m = a[..., 3] > 200; return a[..., :3][m].mean(0)
    ref = np.median([mrgb(p) for p, _ in good], 0); fixed = []
    for p, co in good:
        a = np.asarray(p).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * (ref / mrgb(p)), 0, 255)
        fixed.append((Image.fromarray(a.astype(np.uint8), 'RGBA'), co))
    cells = [place(add_feet(p, name == 'side') if co else p) for p, co in fixed]
    cols = 8; rows = (len(cells) + cols - 1) // cols
    sheet = Image.new('RGBA', (FW * cols, FH * rows), (0, 0, 0, 0))
    for i, c2 in enumerate(cells): sheet.alpha_composite(c2, ((i % cols) * FW, (i // cols) * FH))
    sheet.save(os.path.join(OUT, f'{name}.webp'), quality=88, method=6)
    print(name, 'kept', len(cells), 'of', len(cuts), flush=True)
    return {'frames': len(cells), 'cols': cols, 'rows': rows, 'fps': fps, 'src': c}

meta = {k: build(k, *v) for k, v in SEQS.items()}

# 장면마다 빛 색이 달라 방 안(2-2) 색 쪽으로 70% 맞춘다
def mean_rgb(a): m = a[..., 3] > 200; return a[..., :3][m].reshape(-1, 3).mean(0)
ref = mean_rgb(np.asarray(Image.open(os.path.join(OUT, 'side.webp'))).astype('float32'))
for k in ('walk', 'idle', 'stairs', 'front'):
    f = os.path.join(OUT, f'{k}.webp'); a = np.asarray(Image.open(f)).astype('float32')
    gain = 1 + (ref / mean_rgb(a) - 1) * 0.7
    a[..., :3] = np.clip(a[..., :3] * gain, 0, 255)
    Image.fromarray(a.astype('uint8'), 'RGBA').save(f, quality=88, method=6)
json.dump(meta, open(os.path.join(OUT, 'sprites.json'), 'w'), indent=1)
print(meta)
