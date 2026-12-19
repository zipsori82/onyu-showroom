const fs = await import('fs');
const path = await import('path');

const manifestPath = fs.readFileSync('D:\\마케팅팀\\온유의이사일기\\tools\\active_manifest.txt', 'utf8').trim();
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const statePath = manifest.statePath;
let state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : { episode: manifest.episode, channels: {} };

// [영구 규칙 · 2026-12-19 회장님 확정]
// 1) 모든 SNS 자동 업로드 링크는 반드시 해당 회차 '유튜브 본편 롱폼 URL'만 사용 (쇼츠 URL 금지)
// 2) 공식 웹사이트(3D 쇼룸) 주소는 영구 고정: https://zipsori82.github.io/onyu-showroom/
const OFFICIAL_SHOWROOM_URL = 'https://zipsori82.github.io/onyu-showroom/';
const ytLongFormUrl = manifest.youtube?.url || '';
if (!ytLongFormUrl || /\/shorts\//i.test(ytLongFormUrl)) {
  throw new Error(`INVALID_YT_LONGFORM_URL: SNS 자동 업로드 링크는 반드시 유튜브 본편 롱폼 URL이어야 합니다 (현재값: ${ytLongFormUrl})`);
}
manifest.showroomUrl = OFFICIAL_SHOWROOM_URL;
if (manifest.pinterest) manifest.pinterest.link = ytLongFormUrl;

const profileId = manifest.eldoProfile || 'acct-c7907c';
const task = await taskSpace(`onyu-live-${manifest.episode.toLowerCase()}`, { profile: profileId });
await task.bringToFront();

function listFiles(dir, exts) {
  if (!dir || !fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => exts.some(e => f.toLowerCase().endsWith(e)))
    .sort()
    .map(f => path.join(dir, f));
}

function saveState() {
  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
}

function appendLog(channelName, status, note) {
  const logPath = manifest.reportLogPath;
  const ts = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
  const line = `| ${ts} | ${manifest.episodeLabel} | ${channelName} | ${status} | ${note} |\n`;
  if (!fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, `# 온유의 이사일기 전 채널 배포 목록\n\n| 시각 (KST) | 회차 | 채널 | 상태 | 비고 / 링크 |\n|---|---|---|---|---|\n`, 'utf8');
  }
  fs.appendFileSync(logPath, line, 'utf8');
}

// 1. THREADS (4 images + text + YouTube link)
if (state.channels?.threads?.status === 'pending_post_youtube') {
  console.log('--- AUTO-UPLOAD: THREADS ---');
  try {
    const p = await task.newPage();
    await p.goto('https://www.threads.com/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await p.waitForTimeout(4500);

    // Click create/compose button
    const compBtn = await p.evaluate(() => {
      const els = Array.from(document.querySelectorAll('a, button, div[role="button"]'));
      for (const el of els) {
        const t = (el.innerText || el.getAttribute('aria-label') || '').trim();
        if (/^(만들기|게시|Create|New thread|새로운 소식이 있나요)/i.test(t)) {
          const r = el.getBoundingClientRect();
          if (r.width > 16 && r.height > 16) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), t };
        }
      }
      return null;
    });
    if (compBtn) {
      await p.mouse.click(compBtn.x, compBtn.y);
      await p.waitForTimeout(2500);
    }

    // Attach 4 images via DataTransfer on file input inside modal
    const imgs = listFiles(manifest.threads.imagesDir, ['.jpg', '.jpeg', '.png']);
    if (imgs.length > 0) {
      const filesData = imgs.map(fp => ({ name: path.basename(fp), b64: fs.readFileSync(fp).toString('base64') }));
      await p.evaluate((items) => {
        const inp = document.querySelector('input[type="file"]');
        if (!inp) return;
        const dt = new DataTransfer();
        for (const it of items) {
          const bin = atob(it.b64);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          dt.items.add(new File([u8], it.name, { type: 'image/jpeg' }));
        }
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }, filesData);
      await p.waitForTimeout(3500);
    }

    // Type text
    const tb = await p.evaluate(() => {
      const el = document.querySelector('div[role="dialog"] div[contenteditable="true"], div[contenteditable="true"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x + 30), y: Math.round(r.y + 15) };
    });
    if (tb) {
      await p.mouse.click(tb.x, tb.y);
      await p.waitForTimeout(400);
      await p.keyboard.insertText(manifest.threads.text);
      await p.waitForTimeout(1500);
    }

    // Click Post button
    const postBtn = await p.evaluate(() => {
      const scope = document.querySelector('div[role="dialog"]') || document;
      const btns = Array.from(scope.querySelectorAll('div[role="button"], button'));
      for (const b of btns) {
        const t = (b.innerText || '').trim();
        if (/^(게시|Post)$/i.test(t)) {
          const r = b.getBoundingClientRect();
          if (r.width > 30 && r.height > 20) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) };
        }
      }
      return null;
    });
    if (postBtn) {
      await p.mouse.click(postBtn.x, postBtn.y);
      await p.waitForTimeout(5000);
      state.channels.threads = { status: 'published_live', mode: 'post_youtube_auto', at: new Date().toISOString() };
      appendLog('스레드', '자동 게시 완료', `이미지 ${imgs.length}장 + 유튜브 링크 (${manifest.youtube.url})`);
      console.log('THREADS_PUBLISHED_OK');
    } else {
      state.channels.threads = { status: 'error_no_post_btn', mode: 'post_youtube_auto', at: new Date().toISOString() };
      appendLog('스레드', '확인 필요', '게시 버튼 미탐지');
    }
    saveState();
  } catch (e) {
    console.log('THREADS_ERR:', e.message);
    state.channels.threads = { status: 'error', error: e.message, at: new Date().toISOString() };
    saveState();
  }
}

// 2. INSTAGRAM REELS & CAROUSEL
async function publishInstagram(kind, filePaths, caption) {
  const p = await task.newPage();
  await p.goto('https://www.instagram.com/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await p.waitForTimeout(4500);

  // Click "만들기" / "새로운 게시물" (supports both expanded text sidebar and collapsed SVG icon sidebar; must be visible on-screen!)
  const createBtn = await p.evaluate(() => {
    const svgs = Array.from(document.querySelectorAll('svg[aria-label]'));
    for (const s of svgs) {
      const lbl = (s.getAttribute('aria-label') || '').trim();
      if (/^(만들기|새로운 게시물|Create|New post)$/i.test(lbl)) {
        const r = s.getBoundingClientRect();
        if (r.width > 10 && r.height > 10 && r.x >= 0 && r.x < 300 && r.y > 0 && r.y < window.innerHeight) {
          return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), via: 'svg:' + lbl };
        }
      }
    }
    const els = Array.from(document.querySelectorAll('a, div[role="button"], button, span'));
    for (const el of els) {
      const t = (el.innerText || el.getAttribute('aria-label') || '').trim();
      if (/^(만들기|새로운 게시물|Create|New post)$/i.test(t)) {
        const r = el.getBoundingClientRect();
        if (r.width > 12 && r.height > 12 && r.x >= 0 && r.x < 300 && r.y > 0 && r.y < window.innerHeight) {
          return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), via: 'el:' + t };
        }
      }
    }
    return null;
  });
  if (!createBtn) throw new Error('Instagram Create button not found');
  console.log('IG_CREATE_BTN:', JSON.stringify(createBtn));
  await p.mouse.click(createBtn.x, createBtn.y);
  await p.waitForTimeout(2200);

  // If submenu ("게시물" / "Post") appears, click it
  const subPost = await p.evaluate(() => {
    const els = Array.from(document.querySelectorAll('a, div[role="button"], button, span'));
    for (const el of els) {
      const t = (el.innerText || '').trim();
      if (/^(게시물|Post)$/i.test(t)) {
        const r = el.getBoundingClientRect();
        if (r.width > 16 && r.height > 14 && r.x < 360) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), t };
      }
    }
    return null;
  });
  if (subPost) {
    console.log('IG_SUB_POST:', JSON.stringify(subPost));
    await p.mouse.click(subPost.x, subPost.y);
    await p.waitForTimeout(2200);
  }

  // Attach file(s) via DataTransfer on Instagram's file input
  const filesData = filePaths.map(fp => ({
    name: path.basename(fp),
    mime: fp.toLowerCase().endsWith('.mp4') ? 'video/mp4' : 'image/jpeg',
    b64: fs.readFileSync(fp).toString('base64')
  }));
  const attachOk = await p.evaluate((items) => {
    const inp = document.querySelector('form input[type="file"], div[role="dialog"] input[type="file"], input[type="file"]');
    if (!inp) return false;
    const dt = new DataTransfer();
    for (const it of items) {
      const bin = atob(it.b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      dt.items.add(new File([u8], it.name, { type: it.mime }));
    }
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    return inp.files.length;
  }, filesData);
  console.log('IG_ATTACHED_COUNT:', attachOk, 'kind:', kind);
  if (!attachOk) throw new Error(`Instagram file input not found for ${kind}`);
  await p.waitForTimeout(kind === 'reels' ? 6500 : 4500);

  // Click "확인" if Reels notice appears, then click "다음" twice
  for (let step = 0; step < 4; step++) {
    const nextPos = await p.evaluate(() => {
      const dlg = document.querySelector('div[role="dialog"]') || document;
      const btns = Array.from(dlg.querySelectorAll('button, div[role="button"]'));
      for (const b of btns) {
        const t = (b.innerText || '').trim();
        if (/^(확인|다음|Next|OK)$/i.test(t)) {
          const r = b.getBoundingClientRect();
          if (r.width > 20 && r.height > 16) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), t };
        }
      }
      return null;
    });
    if (!nextPos) break;
    console.log('IG_STEP_CLICK:', step, nextPos.t);
    await p.mouse.click(nextPos.x, nextPos.y);
    await p.waitForTimeout(2500);
  }

  // Enter caption
  const capBox = await p.evaluate(() => {
    const dlg = document.querySelector('div[role="dialog"]') || document;
    const el = dlg.querySelector('div[role="textbox"][contenteditable="true"], div[aria-label*="문구"], div[aria-label*="caption"], textarea');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + 25), y: Math.round(r.y + 20) };
  });
  if (capBox) {
    await p.mouse.click(capBox.x, capBox.y);
    await p.waitForTimeout(400);
    await p.keyboard.insertText(caption);
    await p.waitForTimeout(1500);
  }

  // Click "공유하기" (Share)
  const sharePos = await p.evaluate(() => {
    const dlg = document.querySelector('div[role="dialog"]') || document;
    const btns = Array.from(dlg.querySelectorAll('button, div[role="button"]'));
    for (const b of btns) {
      const t = (b.innerText || '').trim();
      if (/^(공유하기|공유|Share)$/i.test(t)) {
        const r = b.getBoundingClientRect();
        if (r.width > 20 && r.height > 16) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2), t };
      }
    }
    return null;
  });
  if (!sharePos) throw new Error(`Instagram Share button not found for ${kind}`);
  console.log('IG_SHARE_CLICK:', sharePos.t);
  await p.mouse.click(sharePos.x, sharePos.y);
  // Poll until Instagram confirms "공유되었습니다" / "shared" (up to 60s for video transcoding)
  for (let w = 0; w < 20; w++) {
    await p.waitForTimeout(3000);
    const doneTxt = await p.evaluate(() => (document.querySelector('div[role="dialog"]')?.innerText || '').slice(0, 120));
    if (/공유되었습니다|shared/i.test(doneTxt)) {
      console.log('IG_SHARE_CONFIRMED:', doneTxt.replace(/\n/g, ' '));
      break;
    }
  }
  await p.screenshot({ path: `D:\\마케팅팀\\온유의이사일기\\tools\\_ig_after_${kind}.png` });
}

if (state.channels?.instagram_reels?.status === 'pending_post_youtube') {
  console.log('--- AUTO-UPLOAD: INSTAGRAM REELS ---');
  try {
    await publishInstagram('reels', [manifest.instagram.reelsVideo], manifest.instagram.reelsCaption);
    state.channels.instagram_reels = { status: 'published_live', mode: 'post_youtube_auto', at: new Date().toISOString() };
    appendLog('인스타그램 릴스', '자동 게시 완료', `30초 9:16 릴스 + 유튜브 링크 (${manifest.youtube.url})`);
    saveState();
  } catch (e) {
    console.log('IG_REELS_ERR:', e.message);
    state.channels.instagram_reels = { status: 'error', error: e.message, at: new Date().toISOString() };
    saveState();
  }
}

if (state.channels?.instagram_carousel?.status === 'pending_post_youtube') {
  console.log('--- AUTO-UPLOAD: INSTAGRAM CAROUSEL ---');
  try {
    const imgs = listFiles(manifest.instagram.carouselImagesDir, ['.jpg', '.jpeg', '.png']);
    await publishInstagram('carousel', imgs, manifest.instagram.carouselCaption);
    state.channels.instagram_carousel = { status: 'published_live', mode: 'post_youtube_auto', at: new Date().toISOString() };
    appendLog('인스타그램 캐러셀', '자동 게시 완료', `이미지 ${imgs.length}장 + 유튜브 링크 (${manifest.youtube.url})`);
    saveState();
  } catch (e) {
    console.log('IG_CAROUSEL_ERR:', e.message);
    state.channels.instagram_carousel = { status: 'error', error: e.message, at: new Date().toISOString() };
    saveState();
  }
}

// 3. TIKTOK FALLBACK (only if not already scheduled in Track A)
if (state.channels?.tiktok?.status === 'pending_post_youtube') {
  console.log('--- AUTO-UPLOAD: TIKTOK FALLBACK ---');
  try {
    const p = await task.newPage();
    await p.goto('https://www.tiktok.com/tiktokstudio/upload', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await p.waitForTimeout(5500);
    const b64 = fs.readFileSync(manifest.tiktok.videoFile).toString('base64');
    await p.evaluate(({ name, b64 }) => {
      const inp = document.querySelector('input[type="file"]');
      if (!inp) return;
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const dt = new DataTransfer();
      dt.items.add(new File([u8], name, { type: 'video/mp4' }));
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }, { name: path.basename(manifest.tiktok.videoFile), b64 });
    await p.waitForTimeout(10000);
    // Caption & Post
    const cap = await p.evaluate(() => {
      const el = document.querySelector('div[contenteditable="true"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x + 25), y: Math.round(r.y + 15) };
    });
    if (cap) {
      await p.mouse.click(cap.x, cap.y);
      await p.keyboard.press('Control+A');
      await p.keyboard.insertText(manifest.tiktok.caption);
      await p.waitForTimeout(1500);
    }
    const postBtn = await p.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      for (const b of btns) {
        const t = (b.innerText || '').trim();
        if (/^(게시|Post)$/i.test(t) && !b.disabled) {
          const r = b.getBoundingClientRect();
          if (r.width > 40 && r.height > 20) return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) };
        }
      }
      return null;
    });
    if (postBtn) {
      await p.mouse.click(postBtn.x, postBtn.y);
      await p.waitForTimeout(6000);
      state.channels.tiktok = { status: 'published_live', mode: 'post_youtube_auto', at: new Date().toISOString() };
      appendLog('틱톡', '자동 게시 완료', `30초 클립 + 유튜브 링크 (${manifest.youtube.url})`);
      saveState();
    }
  } catch (e) {
    console.log('TIKTOK_ERR:', e.message);
    state.channels.tiktok = { status: 'error', error: e.message, at: new Date().toISOString() };
    saveState();
  }
}

// 4. PINTEREST (6 pins -> board 온유의 이사일기 + YouTube link, since personal account has no Schedule button)
if (state.channels?.pinterest?.status === 'pending_post_youtube') {
  console.log('--- AUTO-UPLOAD: PINTEREST ---');
  try {
    const pinImgs = listFiles(manifest.pinterest.imagesDir, ['.jpg', '.jpeg', '.png']);
    let publishedCount = 0;
    for (let idx = 0; idx < pinImgs.length; idx++) {
      const fp = pinImgs[idx];
      const p = await task.newPage();
      await p.goto('https://kr.pinterest.com/pin-creation-tool/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.waitForTimeout(4500);
      const b64 = fs.readFileSync(fp).toString('base64');
      await p.evaluate(({ name, b64 }) => {
        const inp = document.querySelector('input[type="file"]');
        if (!inp) return;
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const dt = new DataTransfer();
        dt.items.add(new File([u8], name, { type: 'image/jpeg' }));
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }, { name: path.basename(fp), b64 });
      await p.waitForTimeout(3500);
      await p.evaluate(({ title, desc, link }) => {
        function setVal(el, val) {
          if (!el) return;
          el.focus();
          const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
          if (setter) setter.call(el, val); else el.value = val;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        setVal(document.querySelector('#storyboard-selector-title, input[placeholder*="제목"]'), title);
        setVal(document.querySelector('#WebsiteField, input[placeholder*="링크"]'), link);
        const dEl = document.querySelector('.public-DraftEditor-content, div[contenteditable="true"]');
        if (dEl) { dEl.focus(); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, desc); }
      }, { title: manifest.pinterest.title, desc: manifest.pinterest.description, link: manifest.pinterest.link });
      await p.waitForTimeout(1200);
      // Select board
      await p.evaluate(() => document.querySelector('[data-test-id="board-dropdown-select-button"], button[aria-label*="보드"]')?.click());
      await p.waitForTimeout(1200);
      await p.evaluate((bName) => {
        const rows = Array.from(document.querySelectorAll('[data-test-id="board-row"], div[role="button"], button'));
        for (const r of rows) {
          if ((r.innerText || '').trim().includes(bName)) { r.click(); break; }
        }
      }, idx < 3 ? manifest.pinterest.board : (manifest.pinterest.secondaryBoard || manifest.pinterest.board));
      await p.waitForTimeout(1000);
      // Click 게시
      const pubOk = await p.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        for (const b of btns) {
          if (/^(게시|Publish)$/i.test((b.innerText || '').trim()) && !b.disabled) { b.click(); return true; }
        }
        return false;
      });
      if (pubOk) {
        publishedCount++;
        await p.waitForTimeout(5000);
      }
    }
    state.channels.pinterest = { status: 'published_live', mode: 'post_youtube_auto', count: publishedCount, at: new Date().toISOString() };
    appendLog('핀터레스트', '자동 게시 완료', `핀 ${publishedCount}/${pinImgs.length}장 + 유튜브 링크 (${manifest.youtube.url})`);
    saveState();
  } catch (e) {
    console.log('PINTEREST_ERR:', e.message);
    state.channels.pinterest = { status: 'error', error: e.message, at: new Date().toISOString() };
    saveState();
  }
}

console.log('LIVE_AUTO_UPLOAD_FINISHED:', JSON.stringify(state.channels));
