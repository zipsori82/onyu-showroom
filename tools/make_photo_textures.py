# EP01 원본 클립(자막 없음) 화면을 잘라 3D 집의 실사 재질로 만든다 — 영상 속 그 벽지·장판·벽돌·창밖 그대로
# 쓰는 법: python tools/make_photo_textures.py  (D 온유 폴더는 읽기만, 결과 public/img/tex/)
import os, subprocess, tempfile
from PIL import Image, ImageFilter, ImageEnhance, ImageOps

SRC = 'D:/마케팅팀/온유의이사일기/EP01_5분본편'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'img', 'tex')
os.makedirs(OUT, exist_ok=True)

# 이름: (클립, 초, 자를 칸(x0,y0,x1,y1) — 1280×720 기준, 결과 크기, 가장자리 이어붙임 여부)
CUTS = {
    # 2026-12-18 다시 고름: 콘센트·조명·그림자·물건이 안 들어간 깨끗한 칸만
    'oldwall':   ('2-3', 6.0, (180, 60, 900, 640), (1024, 824), True),
    'creamwall': ('3-3', 0.5, (20, 20, 420, 380), (1024, 922), True),
    'floor':     ('3-1', 0.3, (0, 440, 370, 720), (1024, 774), True),
    'brick':     ('1-8', 3.0, (0, 152, 258, 204), (768, 155), True),
    'pines':     ('2-4', 4.0, (905, 80, 1125, 510), (1100, 1075), 'mirror'),
    'house':     ('1-7', 0.5, (0, 0, 1280, 720), (1280, 720), False),
}

# 빛 고르기 흐림 반지름: 작을수록 잎 그림자·얼룩까지 지움
RAD = {'floor': 22, 'creamwall': 30}

def clip(c):
    p = f'{SRC}/clips_v2/{c}.mp4'
    return p if os.path.exists(p) else f'{SRC}/clips/{c}.mp4'

def seamless(im):
    # 가장자리를 반대쪽과 섞어 이음매를 줄인다(타일처럼 반복해도 덜 티 나게)
    w, h = im.size; b = int(min(w, h) * 0.12)
    out = im.copy()
    flip_h = ImageOps.mirror(im); flip_v = ImageOps.flip(im)
    for i in range(b):
        a = int(255 * (1 - i / b) * 0.5)
        out.paste(Image.blend(out.crop((i, 0, i + 1, h)), flip_h.crop((i, 0, i + 1, h)), a / 255), (i, 0))
        out.paste(Image.blend(out.crop((w - 1 - i, 0, w - i, h)), flip_h.crop((w - 1 - i, 0, w - i, h)), a / 255), (w - 1 - i, 0))
        out.paste(Image.blend(out.crop((0, i, w, i + 1)), flip_v.crop((0, i, w, i + 1)), a / 255), (0, i))
        out.paste(Image.blend(out.crop((0, h - 1 - i, w, h - i)), flip_v.crop((0, h - 1 - i, w, h - i)), a / 255), (0, h - 1 - i))
    return out

with tempfile.TemporaryDirectory(dir='D:/onyu-home-analysis') as tmp:
    for name, (c, t, box, size, tile) in CUTS.items():
        f = f'{tmp}/{name}.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', clip(c), '-frames:v', '1', f], check=True)
        im = Image.open(f).convert('RGB').crop(box)
        # 한쪽으로 쏠린 빛을 고르게(큰 흐림으로 나눈 뒤 평균 밝기로)
        if tile == 'mirror':
            # 창밖 소나무: 오른쪽 유리 칸만 잘라 좌우로 이어 붙여 넓힘
            w, h = im.size; wide = Image.new('RGB', (w * 2, h)); wide.paste(im, (0, 0)); wide.paste(ImageOps.mirror(im), (w, 0)); im = wide
        elif tile:
            blur = im.filter(ImageFilter.GaussianBlur(RAD.get(name, 60)))
            import numpy as np
            a = np.asarray(im).astype('float32'); bl = np.asarray(blur).astype('float32') + 1
            mean = a.reshape(-1, 3).mean(0)
            flat = np.clip(a / bl * mean, 0, 255).astype('uint8')
            im = Image.fromarray(flat)
            im = seamless(im)
        im = im.resize(size, Image.LANCZOS)
        if name == 'pines': im = ImageEnhance.Sharpness(im).enhance(1.4)
        im.save(os.path.join(OUT, f'{name}.jpg'), quality=84, optimize=True, progressive=True)
        print(name, im.size)
