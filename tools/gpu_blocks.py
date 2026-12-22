# 그래픽 칩이 바로 읽는 압축 블록 만들기(4x4 칸) — 컴퓨터용 BC1·BC3, 휴대폰용 ETC2(ETC1 호환)·EAC
# 입력은 모두 (높이, 너비, 채널) 0~255. 따로 깔 프로그램 없이 numpy 만 쓴다
import numpy as np


def blocks(a):
    """(H,W,C) → (블록 수, 16, C). 블록 안 순서는 가로 먼저"""
    h, w, c = a.shape
    return a.reshape(h // 4, 4, w // 4, 4, c).transpose(0, 2, 1, 3, 4).reshape(-1, 16, c).astype(np.float32)


def bc1(img):
    b = blocks(img[..., :3])
    mean = b.mean(1, keepdims=True)
    d = b - mean
    cov = np.einsum('nki,nkj->nij', d, d)
    v = np.ones((len(b), 3), np.float32)
    for _ in range(8):                                   # 블록마다 색이 가장 많이 변하는 방향
        v = np.einsum('nij,nj->ni', cov, v)
        v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6)
    t = np.einsum('nki,ni->nk', d, v)
    lo, hi = t.min(1), t.max(1)
    pad = (hi - lo) / 20
    e0 = mean[:, 0] + v * (hi - pad)[:, None]
    e1 = mean[:, 0] + v * (lo + pad)[:, None]

    def q(c):
        c = np.clip(c, 0, 255)
        r, g, bl = (np.round(c[:, i] * m / 255).astype(np.uint32) for i, m in ((0, 31), (1, 63), (2, 31)))
        full = np.stack([(r << 3) | (r >> 2), (g << 2) | (g >> 4), (bl << 3) | (bl >> 2)], 1).astype(np.float32)
        return (r << 11) | (g << 5) | bl, full
    c0, f0 = q(e0)
    c1, f1 = q(e1)
    sw = c0 < c1                                         # 앞 색이 커야 네 색 방식
    c0, c1 = np.where(sw, c1, c0), np.where(sw, c0, c1)
    f0, f1 = np.where(sw[:, None], f1, f0), np.where(sw[:, None], f0, f1)
    pal = np.stack([f0, f1, (2 * f0 + f1) / 3, (f0 + 2 * f1) / 3], 1)
    idx = ((b[:, :, None] - pal[:, None]) ** 2).sum(-1).argmin(-1).astype(np.uint32)
    idx[c0 == c1] = 0
    bits = (idx << (2 * np.arange(16, dtype=np.uint32))).sum(1).astype('<u4')
    out = np.zeros(len(b), np.dtype([('a', '<u2'), ('b', '<u2'), ('i', '<u4')]))
    out['a'], out['b'], out['i'] = c0, c1, bits
    return out


def bc_alpha(ch):
    b = blocks(ch[..., None])[..., 0]
    a0, a1 = np.round(b.max(1)), np.round(b.min(1))
    pal = np.stack([a0, a1] + [((7 - k) * a0 + k * a1) / 7 for k in range(1, 7)], 1)
    idx = np.abs(b[:, :, None] - pal[:, None]).argmin(-1).astype(np.uint64)
    idx[a0 == a1] = 0
    v = a0.astype(np.uint64) | (a1.astype(np.uint64) << np.uint64(8))
    for k in range(16):
        v |= idx[:, k] << np.uint64(16 + 3 * k)
    return v.astype('<u8')


def bc3(rgb, alpha):
    c, a = bc1(rgb), bc_alpha(alpha)
    out = np.zeros(len(c), np.dtype([('al', '<u8'), ('co', c.dtype)]))
    out['al'], out['co'] = a, c
    return out


ETC_TAB = np.array([[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], np.float32)


def etc2(img):
    b = blocks(img[..., :3])
    n = len(b)
    x, y = np.tile(np.arange(4), 4), np.repeat(np.arange(4), 4)
    best_err = np.full(n, np.inf, np.float32)
    best = np.zeros(n, np.uint64)
    mods = np.stack([ETC_TAB[:, 0], ETC_TAB[:, 1], -ETC_TAB[:, 0], -ETC_TAB[:, 1]], 1)      # 번호 순서 0..3
    for flip in (0, 1):
        sub = (y >= 2) if flip else (x >= 2)
        p = [b[:, ~sub], b[:, sub]]
        q5 = [np.clip(np.round(s.mean(1) * 31 / 255), 0, 31).astype(np.int32) for s in p]
        dd = q5[1] - q5[0]
        diff = ((dd >= -4) & (dd <= 3)).all(1)
        q4 = [np.clip(np.round(s.mean(1) * 15 / 255), 0, 15).astype(np.int32) for s in p]
        err = np.zeros(n, np.float32)
        sel = np.zeros((n, 16), np.uint64)
        tabs = []
        for s in (0, 1):
            base = np.where(diff[:, None], (q5[s] << 3) | (q5[s] >> 2), q4[s] * 17).astype(np.float32)
            pal = np.clip(base[:, None, None] + mods[None, :, :, None], 0, 255)            # n,8,4,3
            e = ((p[s][:, None, :, None] - pal[:, :, None]) ** 2).sum(-1)                    # n,8,8점,4
            i, m = e.argmin(-1), e.min(-1).sum(-1)
            t = m.argmin(1)
            tabs.append(t.astype(np.uint64))
            err += m[np.arange(n), t]
            sel[:, np.where(sub if s else ~sub)[0]] = i[np.arange(n), t]
        a, c = q5[0].astype(np.uint64), (dd & 7).astype(np.uint64)
        h, g = q4[0].astype(np.uint64), q4[1].astype(np.uint64)
        U = np.uint64
        hi = np.zeros(n, np.uint64)
        for k, sh in enumerate((24, 16, 8)):
            hi |= np.where(diff, (a[:, k] << U(3)) | c[:, k], (h[:, k] << U(4)) | g[:, k]) << U(sh)
        hi |= (tabs[0] << U(5)) | (tabs[1] << U(2)) | (diff.astype(np.uint64) << U(1)) | U(flip)
        lo = np.zeros(n, np.uint64)
        for k in range(16):
            pos = int(x[k] * 4 + y[k])                    # ETC 는 세로 먼저
            lo |= ((sel[:, k] >> U(1)) << U(16 + pos)) | ((sel[:, k] & U(1)) << U(pos))
        w = err < best_err
        best = np.where(w, (hi << U(32)) | lo, best)
        best_err = np.minimum(err, best_err)
    return best.astype('>u8')


EAC_TAB = np.array([[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12],
                    [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10],
                    [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9],
                    [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]], np.float32)


def eac(ch):
    b = blocks(ch[..., None])[..., 0]
    n = len(b)
    lo, hi = b.min(1), b.max(1)
    best_err, best = np.full(n, np.inf, np.float32), np.zeros(n, np.uint64)
    U = np.uint64
    for t in range(16):
        tab = EAC_TAB[t]
        mul = np.clip(np.ceil((hi - lo) / (tab.max() - tab.min())), 1, 15)
        base = np.clip(np.round((lo + hi) / 2 - mul * (tab.max() + tab.min()) / 2), 0, 255)
        pal = np.clip(base[:, None] + mul[:, None] * tab[None], 0, 255)
        e = np.abs(b[:, :, None] - pal[:, None])
        i, err = e.argmin(-1).astype(np.uint64), (e.min(-1) ** 2).sum(1)
        v = (base.astype(np.uint64) << U(56)) | (mul.astype(np.uint64) << U(52)) | U(t << 48)
        for k in range(16):
            pos = (k % 4) * 4 + k // 4
            v |= i[:, k] << U(45 - 3 * pos)
        w = err < best_err
        best, best_err = np.where(w, v, best), np.minimum(err, best_err)
    return best.astype('>u8')


def etc2_eac(rgb, alpha):
    c, a = etc2(rgb), eac(alpha)
    out = np.zeros(len(c), np.dtype([('al', '>u8'), ('co', '>u8')]))
    out['al'], out['co'] = a, c
    return out
