/* 加入主畫面的動畫教學 */
(() => {
  const KEY = 'huanhuan.a2hs', ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const line = /\bLine\//i.test(ua);
  const inapp = line || /FBAN|FBAV|FB_IAB|Instagram|MicroMessenger|; wv\)/.test(ua);
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ver = +((ua.match(/Version\/(\d+)/) || [])[1] || 0);
  const kind = inapp ? 'inapp' : ios ? (/CriOS|EdgiOS|FxiOS/.test(ua) ? 'ioschrome' : ver && ver < 26 ? 'iosold' : 'ios') : android ? 'android' : 'desktop';
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });

  const I = {
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 6.5 12 2.5l4 4M8 10H6v11h12V10h-2"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/></svg>',
    vdots: '<svg viewBox="0 0 24 24"><path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.6"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8v8M8 12h8"/></svg>',
    finger: '<svg viewBox="0 0 64 80"><path d="M20 8c0-8 12-8 12 0v28c2-6 11-5 11 2 2-5 11-4 11 3 3-3 8-1 8 5v12c0 13-9 21-21 21h-6c-7 0-11-3-16-10L6 50c-4-7 4-12 9-6l5 6z"/></svg>'
  };
  const page = '<div class="a2-page"><img src="apple-touch-icon.png" alt=""><i></i><i class="s"></i><b></b></div>';
  const row = (label, icon, cls) => `<div class="a2-row ${cls || ''}"><span>${label}</span>${icon || ''}</div>`;

  function texts(en) {
    const t = (z, e) => en ? e : z;
    const share = t('分享', 'Share'), add = t('加入主畫面', 'Add to Home Screen'), addA = t('加到主畫面', 'Add to Home screen');
    const bar = (mid, right) => `<div class="a2-bar bot"><span>‹</span><span class="a2-url">btsai19.github.io</span>${right}</div>`;
    const sheet = (cls, rows) => `<div class="a2-sheet ${cls}"><em></em>${rows}</div>`;
    const shareRows = target => row(t('拷貝', 'Copy')) + row(t('加入書籤', 'Add Bookmark')) + row(add, I.plus, target);
    const dialog = (ok) => `<div class="a2-dialog"><div class="a2-head"><span>${t('取消', 'Cancel')}</span><b class="tg">${ok}</b></div><div class="a2-app"><img src="apple-touch-icon.png" alt=""><strong>緩緩</strong></div></div>`;
    const done = { say: t('好了！以後點桌面上的「緩緩」就能打開', 'Done! Open 緩緩 from your home screen'), screen: `<div class="a2-home">${'<i></i>'.repeat(7)}<div class="a2-new"><img src="apple-touch-icon.png" alt=""><small>緩緩</small></div></div>`, last: true };
    return {
      ios: [
        { say: t('按右下角的「⋯」', 'Tap ⋯ at the bottom right'), tip: t('下面直接看得到分享按鈕的話，按它就好', 'If you already see Share, tap that'),
          screen: page + bar('', `<span class="a2-btn tg">${I.dots}</span>`) + `<div class="a2-pop after">${row(share, I.share)}${row(t('加入書籤', 'Add Bookmark'))}</div>` },
        { say: t('按「分享」', 'Tap “Share”'), screen: page + bar('', `<span class="a2-btn">${I.dots}</span>`) + `<div class="a2-pop">${row(share, I.share, 'tg')}${row(t('加入書籤', 'Add Bookmark'))}</div>` + sheet('after', shareRows('')) },
        { say: t('往上滑，按「加入主畫面」', 'Swipe up, tap “Add to Home Screen”'), tip: t('沒看到的話，先按「檢視更多」', 'Not there? Tap “View More” first'), screen: page + sheet('scroll', shareRows('tg')) },
        { say: t('按右上角的「加入」', 'Tap “Add” at the top right'), screen: page + dialog(t('加入', 'Add')) }, done],
      iosold: [
        { say: t('按下面中間的分享按鈕', 'Tap the Share button below'), screen: page + `<div class="a2-bar bot"><span>‹</span><span>›</span><span class="a2-btn tg">${I.share}</span><span>▤</span><span>❐</span></div>` + sheet('after', shareRows('')) },
        { say: t('往上滑，按「加入主畫面」', 'Swipe up, tap “Add to Home Screen”'), screen: page + sheet('scroll', shareRows('tg')) },
        { say: t('按右上角的「新增」', 'Tap “Add” at the top right'), screen: page + dialog(t('新增', 'Add')) }, done],
      ioschrome: [
        { say: t('按網址右邊的分享按鈕', 'Tap Share next to the address'), screen: `<div class="a2-bar top"><span class="a2-url">btsai19.github.io</span><span class="a2-btn tg">${I.share}</span></div>` + page + sheet('after', shareRows('')) },
        { say: t('往上滑，按「加入主畫面」', 'Swipe up, tap “Add to Home Screen”'), screen: page + sheet('scroll', shareRows('tg')) },
        { say: t('按右上角的「加入」', 'Tap “Add” at the top right'), screen: page + dialog(t('加入', 'Add')) }, done],
      android: [
        { say: t('按右上角的「⋮」', 'Tap ⋮ at the top right'), screen: `<div class="a2-bar top"><span class="a2-url">btsai19.github.io</span><span class="a2-btn tg">${I.vdots}</span></div>` + page + `<div class="a2-pop top after">${row(t('新分頁', 'New tab'))}${row(addA, I.plus)}</div>` },
        { say: t('按「加到主畫面」', 'Tap “Add to Home screen”'), tip: t('有些手機寫「安裝應用程式」', 'Some phones say “Install app”'), screen: page + `<div class="a2-pop top">${row(t('新分頁', 'New tab'))}${row(t('書籤', 'Bookmarks'))}${row(addA, I.plus, 'tg')}</div>` },
        { say: t('按「安裝」', 'Tap “Install”'), screen: page + `<div class="a2-ask"><div class="a2-app"><img src="apple-touch-icon.png" alt=""><strong>緩緩</strong></div><div class="a2-head"><span>${t('取消', 'Cancel')}</span><b class="tg">${t('安裝', 'Install')}</b></div></div>` }, done],
      inapp: [
        { say: line ? t('LINE 裡面裝不了，先按下面的橘色按鈕', 'LINE can’t install it. Tap the orange button below') : t('這裡裝不了，按「⋯」選「用瀏覽器開啟」', 'Can’t install here. Tap ⋯, then “Open in browser”'),
          screen: `<div class="a2-bar top"><span>✕</span><span class="a2-url">btsai19.github.io</span><span class="a2-btn ${line ? '' : 'tg'}">${I.dots}</span></div>` + page + (line ? '' : `<div class="a2-pop top after">${row(t('用瀏覽器開啟', 'Open in browser'))}</div>`), open: true }]
    };
  }

  let timers = [], box = null;
  const clear = () => { timers.forEach(clearTimeout); timers = []; try { speechSynthesis.cancel(); } catch (e) {} };

  function open(lang, onDone) {
    const en = lang === 'en', t = (z, e) => en ? e : z;
    const k = kind === 'desktop' ? 'ios' : kind, steps = texts(en)[k];
    let i = -1, voice = false;
    if (box) box.remove();
    box = document.createElement('div');
    box.id = 'a2hs'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    document.body.appendChild(box);
    const finish = () => { clear(); try { localStorage.setItem(KEY, '1'); } catch (e) {} box.remove(); box = null; if (onDone) onDone(); };
    const say = () => {
      if (!voice || !window.speechSynthesis) return;
      try { speechSynthesis.cancel(); const s = steps[i], u = new SpeechSynthesisUtterance((s.say + (s.tip ? '。' + s.tip : '')).replace('⋯', t('三個點', 'the three dots')).replace('⋮', t('三個點', 'the three dots'))); u.lang = en ? 'en-US' : 'zh-TW'; u.rate = .85; speechSynthesis.speak(u); } catch (e) {}
    };
    function intro() {
      box.innerHTML = `<div class="a2-in a2-intro"><div class="a2-hero"><img src="apple-touch-icon.png" alt="緩緩"></div>
        <h2>${t('把緩緩放到手機桌面', 'Put 緩緩 on your home screen')}</h2><p>${t('以後點一下就打開，跟一般 App 一樣', 'Open it with one tap, like any app')}</p>
        <div class="a2-foot"><button class="a2-main" data-a="go">${t('教我怎麼做', 'Show me how')}</button><button class="a2-link" data-a="close">${t('先不用', 'Not now')}</button></div></div>`;
    }
    function draw() {
      clear();
      const s = steps[i];
      box.innerHTML = `<div class="a2-in"><div class="a2-top"><button class="a2-link" data-a="close">✕ ${t('關閉', 'Close')}</button><button class="a2-voice" data-a="voice" aria-pressed="${voice}">🔊 ${t('唸給我聽', 'Read aloud')}</button></div>
        <div class="a2-dots">${steps.length > 1 ? steps.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('') : ''}</div>
        <div class="a2-say" aria-live="polite">${steps.length > 1 && !s.last ? `<small>${t(`第 ${i + 1} 步`, `Step ${i + 1}`)}</small>` : ''}<h2>${s.say}</h2>${s.tip ? `<p>${s.tip}</p>` : ''}</div>
        <div class="a2-stage"><div class="a2-phone" aria-hidden="true"><div class="a2-screen">${s.screen}</div><div class="a2-finger">${I.finger}<i></i></div></div></div>
        <div class="a2-foot">${s.open ? `<button class="a2-main" data-a="ext">${line ? t('用瀏覽器打開', 'Open in browser') : t('複製網址', 'Copy link')}</button><button class="a2-link" data-a="close">${t('先在這裡看看', 'Just look around here')}</button>`
          : `${k === 'android' && prompt ? `<button class="a2-main" data-a="native">${t('直接幫我安裝', 'Install for me')}</button>` : ''}<div class="a2-row2">${i ? `<button class="a2-sub" data-a="back">${t('上一步', 'Back')}</button>` : ''}<button class="a2-main" data-a="${s.last ? 'close' : 'next'}">${s.last ? t('完成', 'Finish') : t('下一步', 'Next')}</button></div>`}</div></div>`;
      play(); say();
    }
    function play() {
      const phone = box.querySelector('.a2-phone'), f = box.querySelector('.a2-finger'), tg = box.querySelector('.tg');
      if (!tg) { f.hidden = true; return; }
      const loop = () => {
        phone.classList.remove('tapped', 'scrolled');
        f.classList.remove('move', 'tap');
        f.style.transform = 'translate(150px, 330px)';
        const aim = () => {
          // 用版面座標（不受滑入動畫影響）
          let x = tg.offsetWidth / 2, y = tg.offsetHeight / 2;
          for (let n = tg; n && n !== phone; n = n.offsetParent) { x += n.offsetLeft + n.clientLeft; y += n.offsetTop + n.clientTop; }
          f.classList.add('move'); f.style.transform = `translate(${x - 14}px, ${y - 4}px)`;
        };
        timers.push(setTimeout(() => phone.classList.add('scrolled'), 250));
        timers.push(setTimeout(aim, 1000));
        timers.push(setTimeout(() => { f.classList.add('tap'); tg.classList.add('hit'); }, 2100));
        timers.push(setTimeout(() => phone.classList.add('tapped'), 2500));
        timers.push(setTimeout(() => { tg.classList.remove('hit'); loop(); }, 4800));
      };
      loop();
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      e.stopPropagation();
      const a = b.dataset.a;
      if (a === 'go') { i = 0; draw(); }
      else if (a === 'next') { i++; draw(); }
      else if (a === 'back') { i--; draw(); }
      else if (a === 'close') finish();
      else if (a === 'voice') { voice = !voice; b.setAttribute('aria-pressed', voice); if (voice) say(); else try { speechSynthesis.cancel(); } catch (x) {} }
      else if (a === 'native') { const p = prompt; prompt = null; p.prompt(); p.userChoice.then(r => { if (r.outcome === 'accepted') { i = steps.length - 1; } draw(); }); }
      else if (a === 'ext') {
        const u = new URL(location.href);
        if (line) { u.searchParams.set('openExternalBrowser', '1'); location.href = u.href; }
        else { const ok = () => { b.textContent = t('已複製，貼到瀏覽器打開', 'Copied. Paste it in your browser'); };
          if (navigator.clipboard) navigator.clipboard.writeText(u.href).then(ok, () => { b.textContent = u.href; }); else b.textContent = u.href; }
      }
    });
    intro();
  }

  window.Install = {
    open, standalone,
    shouldShow() { let seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) {} return !seen && !standalone() && kind !== 'desktop'; }
  };
})();
