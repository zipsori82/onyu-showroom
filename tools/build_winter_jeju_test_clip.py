import json
import os
import subprocess
from PIL import Image, ImageDraw, ImageFont

raw_mp4 = r"D:\마케팅팀\온유의이사일기\벤치마킹_겨울제주_ccQAtZRxGWk\testB_onyu_sunset_raw.mp4"
out_dir = r"D:\마케팅팀\온유의이사일기\벤치마킹_겨울제주_ccQAtZRxGWk"

pr = subprocess.check_output(
    ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", raw_mp4]
).decode()
info = json.loads(pr)
dur = float(info["format"]["duration"])
vs = [s for s in info["streams"] if s["codec_type"] == "video"][0]
aus = [s for s in info["streams"] if s["codec_type"] == "audio"]
print(f"PROBE: dur={dur:.2f}s | {vs['width']}x{vs['height']} | audio_streams={len(aus)}")

# 1. Extract 4 continuity QA frames (12%, 40%, 70%, 92%) — unstretched 9:16 side-by-side strip
qa_imgs = []
for idx, pct in enumerate([0.12, 0.40, 0.70, 0.92]):
    t = dur * pct
    fp = os.path.join(out_dir, f"_qa_{idx}.jpg")
    subprocess.run(
        ["ffmpeg", "-y", "-ss", f"{t:.2f}", "-i", raw_mp4, "-frames:v", "1", "-q:v", "2", fp],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    # Keep true 9:16 aspect ratio (360x640 per frame -> 1440x640 strip)
    qa_imgs.append((f"{int(pct*100)}% ({t:.1f}s)", Image.open(fp).resize((360, 640), Image.LANCZOS)))

sheet = Image.new("RGB", (1440, 640), (15, 15, 18))
draw = ImageDraw.Draw(sheet)
for i, (lbl, im) in enumerate(qa_imgs):
    x0 = i * 360
    sheet.paste(im, (x0, 0))
    draw.rectangle([x0, 0, x0 + 145, 28], fill=(0, 0, 0))
    draw.text((x0 + 8, 6), lbl, fill=(255, 220, 100))
qa_path = os.path.join(out_dir, "testB_i2v_4frame_qa.jpg")
sheet.save(qa_path, quality=92)
print("QA_SHEET_OK:", qa_path)

# 2. Render transparent PNG overlays with exact ccQAtZRxGWk 2-line minimal bottom subtitle
def make_sub_overlay(w, h, fs_small, fs_main, bottom_margin, out_path):
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    f_small = ImageFont.truetype(r"C:\Windows\Fonts\malgun.ttf", fs_small)
    f_main = ImageFont.truetype(r"C:\Windows\Fonts\malgunbd.ttf", fs_main)
    line1 = "오늘도 혼자 걷는 겨울 제주"
    line2 = "생각보다 바다가 참 따뜻해요"
    b1 = od.textbbox((0, 0), line1, font=f_small)
    b2 = od.textbbox((0, 0), line2, font=f_main)
    w1, h1 = b1[2] - b1[0], b1[3] - b1[1]
    w2, h2 = b2[2] - b2[0], b2[3] - b2[1]
    cx = w // 2
    y2 = h - bottom_margin
    y1 = y2 - h1 - int(fs_small * 0.55)
    pad_x, pad_y = int(fs_main * 0.55), int(fs_main * 0.24)
    od.rounded_rectangle(
        [(cx - w2 // 2 - pad_x, y2 - pad_y), (cx + w2 // 2 + pad_x, y2 + h2 + pad_y + 6)],
        radius=8,
        fill=(0, 0, 0, 115),
    )
    od.text((cx - w1 // 2 + 2, y1 + 2), line1, font=f_small, fill=(0, 0, 0, 165))
    od.text((cx - w1 // 2, y1), line1, font=f_small, fill=(248, 248, 248, 248))
    od.text((cx - w2 // 2, y2), line2, font=f_main, fill=(255, 255, 255, 255))
    ov.save(out_path)

ov_16x9 = os.path.join(out_dir, "_sub_overlay_1080p.png")
ov_9x16 = os.path.join(out_dir, "_sub_overlay_9x16.png")
make_sub_overlay(1920, 1080, 32, 50, 115, ov_16x9)
make_sub_overlay(1080, 1920, 34, 52, 260, ov_9x16)

# 3. Pick gentle Artlist acoustic/piano BGM under Flow's natural ocean wave ASMR
bgm_path = None
for cand in [
    r"D:\마케팅팀\온유의이사일기\EP01_5분본편\bgm_artlist\ch2_like_a_feather_guitar.mp3",
    r"D:\마케팅팀\온유의이사일기\EP01_5분본편\bgm_artlist\ch4_lullaby_no1_e_major.mp3",
    r"D:\마케팅팀\온유의이사일기\EP01_5분본편\bgm_artlist\ch1_spongy_hammer_piano.mp3",
]:
    if os.path.exists(cand):
        bgm_path = cand
        break

fade_out_st = max(0.5, dur - 1.2)

def render_clip(v_filter, ov_png, out_mp4):
    if bgm_path and len(aus) > 0:
        cmd = [
            "ffmpeg", "-y", "-i", raw_mp4, "-loop", "1", "-i", ov_png, "-ss", "18", "-i", bgm_path,
            "-filter_complex",
            f"[0:v]{v_filter}[v0];"
            f"[1:v]fade=t=in:st=0.7:d=0.5:alpha=1,fade=t=out:st={fade_out_st:.2f}:d=0.6:alpha=1[ov];"
            f"[v0][ov]overlay=0:0:shortest=1[vout];"
            f"[0:a]volume=1.0[a0];"
            f"[2:a]atrim=0:{dur:.2f},afade=t=in:st=0:d=0.8,afade=t=out:st={fade_out_st:.2f}:d=1.2,volume=0.25[a1];"
            f"[a0][a1]amix=inputs=2:duration=first:dropout_transition=0,loudnorm=I=-15:TP=-1.5:LRA=7[aout]",
            "-map", "[vout]", "-map", "[aout]", "-t", f"{dur:.2f}",
            "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out_mp4,
        ]
    else:
        cmd = [
            "ffmpeg", "-y", "-i", raw_mp4, "-loop", "1", "-i", ov_png,
            "-filter_complex",
            f"[0:v]{v_filter}[v0];"
            f"[1:v]fade=t=in:st=0.7:d=0.5:alpha=1,fade=t=out:st={fade_out_st:.2f}:d=0.6:alpha=1[ov];"
            f"[v0][ov]overlay=0:0:shortest=1[vout]",
            "-map", "[vout]", "-map", "0:a?", "-t", f"{dur:.2f}",
            "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out_mp4,
        ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print("RENDER_OK:", os.path.basename(out_mp4), os.path.getsize(out_mp4), "bytes | bgm:", os.path.basename(bgm_path) if bgm_path else "none")

# 16:9 aspect-preserving cinematic close-up crop (720x405 from y=210 -> 1920x1080, zero stretch!)
final_16x9 = os.path.join(out_dir, "TEST_A_온유_비양도노을_16x9_2단자막.mp4")
render_clip("crop=720:405:0:210,scale=1920:1080:flags=lanczos", ov_16x9, final_16x9)

# 9:16 native vertical Shorts/Reels full-frame (zero crop, zero stretch!)
final_9x16 = os.path.join(out_dir, "TEST_A_온유_비양도노을_9x16_2단자막.mp4")
render_clip("scale=1080:1920:flags=lanczos", ov_9x16, final_9x16)

# Extract verification frames at 4.0s for visual QA
subprocess.run(
    ["ffmpeg", "-y", "-ss", "4.0", "-i", final_16x9, "-frames:v", "1", "-q:v", "2",
     os.path.join(out_dir, "_verify_16x9_4s.jpg")],
    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)
print("VERIFY_FRAME_OK")
