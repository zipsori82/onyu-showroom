const task = await taskSpace('onyu-full-audit', { profile: 'acct-c7907c' });
const p = await task.newPage();
const report = {};

// 1. YouTube Channel Home
try {
  await p.goto('https://www.youtube.com/@onyu_moving_diary', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(4000);
  report.youtube_channel = await p.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).map(i => ({ src: (i.src||'').slice(0,70), w: i.width, h: i.height }));
    const banner = imgs.find(i => i.w > 600);
    const avatar = imgs.find(i => i.w >= 70 && i.w <= 200 && i.h >= 70 && i.h <= 200);
    const txt = document.body.innerText;
    return {
      url: location.href,
      hasName: txt.includes('온유의 이사일기'),
      hasHandle: txt.includes('@onyu_moving_diary'),
      hasShowroomLink: txt.includes('onyu-showroom'),
      hasBanner: Boolean(banner),
      hasAvatar: Boolean(avatar)
    };
  });
} catch (e) { report.youtube_channel = { err: e.message }; }

// 2. Instagram Profile
try {
  await p.goto('https://www.instagram.com/onyu_moving_diary/', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(4500);
  report.instagram = await p.evaluate(() => {
    const header = document.querySelector('header');
    const txt = header ? header.innerText : document.body.innerText.slice(0, 600);
    const avatar = header ? header.querySelector('img') : null;
    const isDefault = avatar ? /default|anonymous|44884218/.test(avatar.src || '') : true;
    return {
      url: location.href,
      hasAvatar: Boolean(avatar && !isDefault),
      headerText: txt.replace(/\s+/g, ' ').slice(0, 260)
    };
  });
} catch (e) { report.instagram = { err: e.message }; }

// 3. Threads Profile
try {
  await p.goto('https://www.threads.com/@onyu_moving_diary', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(4500);
  report.threads = await p.evaluate(() => {
    const txt = document.body.innerText.slice(0, 600);
    const imgs = Array.from(document.querySelectorAll('img')).filter(i => i.width >= 60 && i.width <= 180);
    return {
      url: location.href,
      avatarCount: imgs.length,
      text: txt.replace(/\s+/g, ' ').slice(0, 260)
    };
  });
} catch (e) { report.threads = { err: e.message }; }

// 4. Pinterest Profile
try {
  await p.goto('https://kr.pinterest.com/zipsori82onyu/', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(4500);
  report.pinterest = await p.evaluate(() => {
    const txt = document.body.innerText.slice(0, 800);
    const avatar = document.querySelector('[data-test-id="profile-header"] img, img[alt*="온유"], img[alt*="zipsori"]');
    return {
      url: location.href,
      hasAvatar: Boolean(avatar),
      hasBoard1: txt.includes('온유의 이사일기'),
      hasBoard2: txt.includes('제주 구옥 꾸미기'),
      text: txt.replace(/\s+/g, ' ').slice(0, 280)
    };
  });
} catch (e) { report.pinterest = { err: e.message }; }

// 5. TikTok Profile
try {
  await p.goto('https://www.tiktok.com/@onyu_moving_diary', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(5000);
  report.tiktok = await p.evaluate(() => {
    const txt = document.body.innerText.slice(0, 700);
    const avatar = document.querySelector('[data-e2e="user-avatar"] img, img[class*="ImgAvatar"]');
    return {
      url: location.href,
      hasAvatar: Boolean(avatar && !(avatar.src||'').includes('default')),
      text: txt.replace(/\s+/g, ' ').slice(0, 260)
    };
  });
} catch (e) { report.tiktok = { err: e.message }; }

// 6. Tistory Public Home
try {
  await p.goto('https://onyu-moving-diary.tistory.com/', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(3500);
  report.tistory = await p.evaluate(() => {
    const fav = document.querySelector('link[rel*="icon"]')?.href || '';
    const txt = document.body.innerText.slice(0, 500);
    return {
      url: location.href,
      title: document.title,
      hasFavicon: Boolean(fav && !fav.includes('default')),
      hasCategory: txt.includes('이사일기'),
      text: txt.replace(/\s+/g, ' ').slice(0, 220)
    };
  });
} catch (e) { report.tistory = { err: e.message }; }

// 7. 3D Showroom Live HTTPS
try {
  await p.goto('https://zipsori82.github.io/onyu-showroom/', { waitUntil: 'domcontentloaded', timeout: 25000 });
  await p.waitForTimeout(3000);
  report.showroom = await p.evaluate(() => {
    const ifr = document.querySelector('iframe[src*="youtube.com/embed/3uL7TrylcbU"]');
    const ytLink = document.querySelector('a[href*="youtu.be/3uL7TrylcbU"]');
    const chLink = document.querySelector('a[href*="youtube.com/@onyu_moving_diary"]');
    return {
      url: location.href,
      hasYtEmbed: Boolean(ifr),
      hasYtLink: Boolean(ytLink),
      hasChannelLink: Boolean(chLink)
    };
  });
} catch (e) { report.showroom = { err: e.message }; }

console.log('FULL_AUDIT_RESULT:', JSON.stringify(report, null, 2));
