# 집 바깥 실사 재질 만들기 — 벽돌·시멘트·현무암 (원본 = Poly Haven, CC0)
# 쓰는 법: python -I tools/make_pbr_textures.py <원본 폴더>   → img/tex/pbr/*.gz
# 원본 파일(1K jpg): red_brick, concrete_floor_02, rock_boulder_dry 의 _diff _nor(nor_gl) _arm
# 재질마다 3장: 색(그늘 포함) · 요철(가로 = 투명 칸, 세로 = 색 칸) · 거칠기. 컴퓨터용 1024, 휴대폰용 512
import gzip
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import gpu_blocks as gb  # noqa: E402

SRC, OUT = sys.argv[1], os.path.join(ROOT, 'img', 'tex', 'pbr')
NAMES = {'brick': 'red_brick', 'concrete': 'concrete_floor_02', 'basalt': 'rock_boulder_dry'}


def read(n, k):
    return np.asarray(Image.open(os.path.join(SRC, f'{n}_{k}.jpg')).convert('RGB')).astype(np.float32)


def recolor(c, keep, mean, contrast):
    """색기를 keep 만큼 남기고 평균 색을 mean 으로 옮김"""
    g = c.mean(-1, keepdims=True)
    c = g + (c - g) * keep
    return np.clip((c - c.mean((0, 1))) * contrast + np.array(mean, np.float32), 0, 255)


def pits(size, seed=5):
    """현무암 숨구멍 높이 그림(0 = 겉, 음수 = 파인 곳). 가장자리가 이어지게 감싸 찍음"""
    r = np.random.default_rng(seed)
    h = np.zeros((size, size), np.float32)
    for n, lo, hi in ((5200, 1.2, 2.6), (1500, 2.6, 5.0), (190, 5.0, 10.0)):
        for x, y, s, sq, dep in zip(r.random(n) * size, r.random(n) * size, r.uniform(lo, hi, n), r.uniform(0.65, 1.4, n), r.uniform(0.5, 1, n)):
            k = int(s * 1.5) + 2
            iy, ix = np.arange(int(y) - k, int(y) + k + 1), np.arange(int(x) - k, int(x) + k + 1)
            d = np.sqrt(((iy[:, None] - y) * sq) ** 2 + ((ix[None] - x) / sq) ** 2) / s
            bowl = -np.clip(1.15 - d, 0, 1) ** 0.7 * s * dep
            g = np.ix_(iy % size, ix % size)
            h[g] = np.minimum(h[g], bowl)
    return h


def material(key):
    n = NAMES[key]
    c, nor, arm = read(n, 'diff'), read(n, 'nor') / 127.5 - 1, read(n, 'arm')
    ao, rough = arm[..., :1] / 255, arm[..., 1:2]
    xy = nor[..., :2] / np.maximum(nor[..., 2:3], 0.2)          # 기울기로 바꿔 더하고 빼기 쉽게
    if key == 'brick':
        c = np.clip(c * np.array([1.0, 0.98, 0.96]) * 1.04, 0, 255)
    elif key == 'concrete':                                       # 원본은 이끼 낀 어두운 바닥 → 햇빛에 바랜 마당 시멘트 색
        c = recolor(c, 0.45, (158, 154, 145), 0.85)
        xy = xy * 1.6
    else:                                                         # 원본은 베이지 바위 → 제주 현무암 회흑색 + 숨구멍
        c = recolor(c, 0.22, (104, 102, 98), 0.95)
        h = pits(c.shape[0])
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
        gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
        xy = xy * 1.15 + np.stack([-gx, gy], -1) * 0.8
        c = c * (1 - 0.62 * np.clip(-h / 4, 0, 1))[..., None]
        rough = np.clip(rough * 0.4 + 150, 0, 255)
    c = c * np.clip(ao, 0, 1) ** 0.8
    return c, xy, rough


def half(a):
    return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4


def pack(a, size, enc):
    """size 부터 4칸까지 점점 작은 그림(멀리서 쓰는 것)을 이어 붙임. 압축 그림은 뒤집기가 안 되므로 미리 뒤집음"""
    a = a[::-1]
    while a.shape[0] > size:
        a = half(a)
    out = b''
    while True:
        s = a.shape[0]
        out += enc(np.pad(a, ((0, max(0, 4 - s)), (0, max(0, 4 - s)), (0, 0)), mode='edge')).tobytes()
        if s == 1:
            return out
        a = half(a)


def rgb3(a):
    return np.repeat(a, 3, -1) if a.shape[-1] == 1 else a


def nrm_parts(xy):
    l = 1 / np.sqrt(1 + (xy ** 2).sum(-1, keepdims=True))
    v = np.clip((xy * l) * 127.5 + 127.5, 0, 255)
    return np.repeat(v[..., 1:2], 3, -1), v[..., 0]                # 세로 = 회색 칸, 가로 = 투명 칸


ENC = {
    'bc': (1024, lambda a: gb.bc1(rgb3(a)), lambda a: gb.bc3(*nrm_parts(a))),
    'etc': (512, lambda a: gb.etc2(rgb3(a)), lambda a: gb.etc2_eac(*nrm_parts(a))),
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    keys = sys.argv[2].split(',') if len(sys.argv) > 2 else list(NAMES)
    for key in keys:
        c, xy, rough = material(key)
        Image.fromarray(c.astype(np.uint8)).resize((512, 512)).save(os.path.join(SRC, f'preview_{key}.png'))
        for ext, (size, color, nrm) in ENC.items():
            for part, arr, sz, enc in (('color', c, size, color), ('nrm', xy, size, nrm), ('rough', rough, size // 2, color)):
                raw = pack(arr, sz, enc)
                with open(os.path.join(OUT, f'{key}_{part}.{ext}.gz'), 'wb') as f:
                    f.write(gzip.compress(raw, 9, mtime=0))
                print(key, part, ext, sz, len(raw) // 1024, 'KB →', os.path.getsize(f.name) // 1024, 'KB', flush=True)
