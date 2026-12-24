(function () {
  const { X, PARTS, ZONES, spots, HEAT, PACKS, UI } = window.DATA;
  const H = window.Human;
  const $ = q => document.querySelector(q);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 資料層（之後換 Firebase 只改這裡） ---------- */
  const Store = {
    key: 'huanhuan.v1', mem: null,
    load() {
      if (this.mem) return this.mem;
      let d = {};
      try { d = JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) {}
      this.mem = Object.assign({ settings: {}, history: [], scores: {}, paused: {}, lastLong: 0 }, d);
      this.mem.settings = Object.assign({ lang: (navigator.language || 'zh').startsWith('zh') ? 'zh' : 'en', sound: true, vib: true, voice: false, simple: false, style: 'clay', gender: 'f', chosen: false, size: this.mem.settings.big ? 4 : 2 }, this.mem.settings);
      return this.mem;
    },
    save() { try { localStorage.setItem(this.key, JSON.stringify(this.mem)); } catch (e) {} }
  };
  const db = Store.load();
  const set = db.settings;
  const T = o => o[set.lang] || o.zh;
  const today = () => new Date().toDateString();

  const SIZES = [14, 15, 16, 18.5, 21];
  const STYLES = ['clay', 'glow', 'toon'], GENDERS = ['f', 'm'];
  const BG = { clay: '#fff1e4', glow: '#eaeeff', toon: '#fdf8ea' };
  if (!STYLES.includes(set.style)) set.style = 'clay';
  if (!GENDERS.includes(set.gender)) set.gender = 'f';
  let tab = 'body', face = 'front', zone = null, sel = null, run = null, clearArmed = false;
  let stage = null, snapper = null;
  function makeStages() {
    if (stage) { stage.dispose(); snapper.dispose(); }
    try { const o = { kind: set.style, gender: set.gender }; stage = new H.Stage(o); snapper = new H.Stage(Object.assign({ snap: true }, o)); } catch (e) { stage = snapper = null; }
  }
  makeStages();

  function applySettings() {
    document.documentElement.style.fontSize = SIZES[set.size] + 'px';
    document.body.dataset.style = set.style;
    document.body.classList.toggle('elder', !!set.simple);
    $('meta[name=theme-color]').content = BG[set.style];
    document.documentElement.lang = set.lang === 'zh' ? 'zh-Hant' : 'en';
  }

  /* ---------- 3D 人體圖（身體分頁與熱區圖共用） ---------- */
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const MAP_HOME = () => set.style === 'clay' ? { target: new THREE.Vector3(0, .9, 0), dist: 4.95, el: .03 } : { target: new THREE.Vector3(0, .865, 0), dist: 4.7, el: .03 };
  let breathe = null;
  let map = { yaw: 0, from: null, to: null, t0: 0, dur: 0, mode: null, raf: 0 };

  function zoneView() {
    if (!zone) return MAP_HOME();
    const z = ZONES[zone], side = Math.cos(map.to ? map.to.yaw : map.yaw) < 0 ? -1 : 1;
    const big = set.style === 'clay' && z.y > 1.2;
    return { target: new THREE.Vector3(z.x * side, z.y + (big ? .08 : 0), 0), dist: z.d * (big ? 1.28 : 1.06), el: .02 };
  }
  function flyMap(yaw, dur) {
    const cur = { yaw: map.yaw, target: stage.view.target.clone(), dist: stage.view.dist, el: stage.view.el };
    map.to = { yaw };
    map.to = Object.assign({ yaw }, zoneView());
    map.from = cur; map.t0 = performance.now(); map.dur = reduced.matches ? 1 : dur || 750;
  }
  function mapFrame(now) {
    if (!stage || map.mode === null || run) return;
    const el = stage.canvas.parentNode;
    if (!el || !el.isConnected) return;
    if (map.from) {
      const k = Math.min(1, (now - map.t0) / map.dur), e = ease(k);
      const a = map.from, b = map.to;
      map.yaw = a.yaw + (b.yaw - a.yaw) * e;
      stage.view = { yaw: map.yaw, target: a.target.clone().lerp(b.target, e), dist: a.dist + (b.dist - a.dist) * e, el: a.el + (b.el - a.el) * e };
      if (k >= 1) map.from = null;
    } else stage.view.yaw = map.yaw;
    if (map.mode === 'map' && !zone && !reduced.matches) {
      breathe = breathe || H.solve({ aL: { t: [.31, .87, .04] }, aR: { t: [-.31, .87, .04] }, spine: [.022, 0, 0], head: [.04, 0, .04], clavL: [0, .012, 0], clavR: [0, .012, 0] });
      stage.pose(H.blend(H.REST_FRAME, breathe, (Math.sin(now / 900) + 1) / 2));
    } else stage.pose(H.REST_FRAME);
    stage.render();
    placeSpots();
    map.raf = requestAnimationFrame(mapFrame);
  }
  function placeSpots() {
    const back = Math.cos(map.yaw) < 0;
    const f = back ? 'back' : 'front';
    if (f !== face) {
      face = f;
      document.querySelectorAll('[data-face]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.face === f); b.parentNode.style.setProperty('--i', f === 'back' ? 1 : 0); });
      if (zone) { if (sel && !selSpot()) { sel = null; stage.highlight({}); const b = $('#pickbar'); if (b) b.hidden = true; } drawChips(); paintSel(); }
    }
    const L = $('#lab-l'), R = $('#lab-r');
    if (L) { L.textContent = T(back ? UI.leftSide : UI.rightSide); R.textContent = T(back ? UI.rightSide : UI.leftSide); }
    document.querySelectorAll('.dot3').forEach(d => {
      const s = spots[+d.dataset.i], p = stage.project(s[2], s[3]);
      const show = !map.from && p.facing > .35 && p.x > 8 && p.x < stage.w - 8 && p.y > 8 && p.y < stage.h - 8 && (!zone || s[4] === zone);
      d.style.display = show ? '' : 'none';
      d.style.transform = `translate(${p.x}px,${p.y}px)`;
      const tag = d.classList.contains('sel') && $('#tag');
      if (tag) {
        const w = tag.offsetWidth, x = Math.max(8, Math.min(stage.w - w - 8, p.x - w / 2));
        tag.style.visibility = show ? '' : 'hidden';
        tag.style.transform = `translate(${x}px,${Math.max(6, p.y - 58)}px)`;
        tag.style.setProperty('--tip', `${p.x - x}px`);
      }
    });
  }
  function mountMap(el, mode, heat) {
    if (!stage) return;
    cancelAnimationFrame(map.raf);
    const fresh = map.mode !== mode;
    map.mode = mode;
    stage.setProp(null);
    stage.pose(H.REST_FRAME);
    stage.highlight(mode === 'map' ? selHot() : heat);
    stage.uniforms.uPulse.value = .85;
    stage.shadow.scale.set(.9, .55, 1); stage.shadow.position.set(0, .004, 0);
    stage.attach(el);
    if (fresh) { map.yaw = face === 'back' ? Math.PI : 0; map.from = null; stage.view = Object.assign({ yaw: map.yaw }, zoneView()); }
    map.raf = requestAnimationFrame(mapFrame);
  }
  /* 左右拖曳轉身；輕點身體放大 */
  function bindRotate(el, get, setYaw, tap) {
    let down = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = { x: e.clientX, y: e.clientY, yaw: get(), moved: false }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 6) down.moved = true; if (down.moved) setYaw(down.yaw + dx * .011); });
    el.addEventListener('pointerup', e => { if (down && !down.moved && tap && Math.abs(e.clientY - down.y) < 8) { const r = el.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } down = null; });
    el.addEventListener('pointercancel', () => { down = null; });
  }
  function goZone(z) {
    zone = z; sel = null; render();
    if (stage) flyMap(Math.round(map.yaw / Math.PI) * Math.PI, 700);
  }
  function tapBody(x, y) {
    if (zone) return;
    const hit = stage.pick(x, y);
    if (!hit) return;
    const back = Math.cos(map.yaw) < 0;
    let best = null, bd = 9;
    spots.forEach(s => {
      if ((s[3][2] < 0) !== back) return;
      const d = Math.hypot(hit[0] - s[2][0], hit[1] - s[2][1]);
      if (d < bd) { bd = d; best = s; }
    });
    if (best) goZone(best[4]);
  }
  const sideName = s => s ? T(s === 'L' ? UI.left : UI.right) : '';

  const spotLabel = s => sideName(s[1]) + T(PARTS[s[0]].name);
  const zoneSpots = () => spots.filter(s => s[4] === zone && (s[3][2] < 0) === (face === 'back'));
  const isSel = s => !!sel && sel.part === s[0] && sel.side === s[1];
  const chipsHTML = () => zoneSpots().map((s, i) => `<button class="chip" aria-pressed="${isSel(s)}" data-part="${s[0]}" data-side="${s[1] || ''}" style="--n:${i}">${spotLabel(s)}<em aria-hidden="true">${isSel(s) ? '✓' : '›'}</em></button>`).join('');
  function drawChips() { const c = $('.chips'); if (c) c.innerHTML = chipsHTML(); }
  const segHTML = (attr, opts, cur) => `<div class="seg" style="--i:${opts.findIndex(o => o[0] === cur)};--c:${opts.length}"><i></i>${opts.map(([v, l]) => `<button ${attr(v)} aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
  const faceSeg = () => segHTML(v => `data-face="${v}"`, [['front', T(UI.front)], ['back', T(UI.back)]], face);
  const BODY_ICON = '<svg viewBox="0 0 24 32" aria-hidden="true"><circle cx="12" cy="5" r="4"/><path d="M7 11h10l3 10-2.6.8L16 16v14h-3v-9h-2v9H8V16l-1.4 5.8L4 21z"/></svg>';
  const brandHTML = () => `<div class="brand">${T(UI.brand)}</div>`;
  function viewBody() {
    const dots = spots.map((s, i) => `<button class="dot3 ${zone ? 'near' : ''}" data-i="${i}" ${zone ? `data-part="${s[0]}" data-side="${s[1] || ''}"` : `data-zone="${s[4]}"`} aria-label="${spotLabel(s)}" style="display:none"><i style="animation-delay:${(i % 14) * .03}s"></i></button>`).join('');
    const all = stage ? '' : `<div class="chips">${spots.filter(s => (s[3][2] < 0) === (face === 'back')).map(s => `<button data-part="${s[0]}" data-side="${s[1] || ''}">${spotLabel(s)}</button>`).join('')}</div>`;
    return `<header><div>${brandHTML()}<h1>${zone ? T(ZONES[zone].name) : T(UI.ask)}</h1></div>
        <button class="round" data-act="look" aria-label="${T(UI.look)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M4 21c.6-4.600 3.8-7 8-7s7.400 2.400 8 7z"/></svg><small>${T(UI.lookShort)}</small></button></header>
      <p class="sub">${zone ? T(UI.pick) : T(UI.drag)}</p>
      ${faceSeg()}
      ${stage ? `<div class="mapbox ${zone ? 'zoomed' : ''}" id="map">${dots}${zone ? `<button class="backchip" data-act="zoomout"><span class="mini">${BODY_ICON}</span><span><b>${T(UI.zoomOut)}</b><small>${T(UI.zoomHint)}</small></span></button>` : ''}<span class="side-label" id="lab-l" style="left:16px"></span><span class="side-label" id="lab-r" style="right:16px"></span></div>` : all}
      ${zone ? `<div class="chips">${chipsHTML()}</div>` : ''}
      ${zone ? `<div id="pickbar" hidden></div>` : ''}
      ${!stage && zone ? `<button class="ghost" data-act="zoomout">${T(UI.zoomOut)}</button>` : ''}
      <p class="safety">${T(UI.safety)}</p>`;
  }

  /* ---------- 選到哪裡 ---------- */
  function selSpot() { return sel && spots.find(s => s[0] === sel.part && s[1] === sel.side && (s[3][2] < 0) === (face === 'back')); }
  function selHot() {
    const out = {};
    if (sel) HEAT[sel.part].filter(r => !sel.side || !/[LR]$/.test(r) || r.endsWith(sel.side)).forEach(r => { out[r] = 1; });
    return out;
  }
  function select(part, side) {
    sel = { part, side: side || null };
    if (stage) stage.highlight(selHot());
    drawChips(); paintSel();
  }
  function paintSel() {
    const s = selSpot(), bar = $('#pickbar');
    document.querySelectorAll('.dot3').forEach(d => d.classList.toggle('sel', !!s && spots[+d.dataset.i] === s));
    const tag = $('#tag');
    if (tag) tag.remove();
    if (!sel || !bar) return;
    const name = sideName(sel.side) + T(PARTS[sel.part].name);
    if (s && $('#map')) $('#map').insertAdjacentHTML('beforeend', `<div id="tag" aria-hidden="true">${name}</div>`);
    const n = steps(pickFor(sel.part), sel.side);
    bar.hidden = false;
    bar.innerHTML = `<div class="grow"><small>${T(UI.youPicked)}</small><b role="status">${name}</b><span>${n.length ? routineInfo(n) : T(UI.paused)}</span></div><button class="primary shine" data-act="see">${T(UI.see)}</button>`;
  }

  /* ---------- 組合動作 ---------- */
  const isPaused = id => db.paused[id] === today();
  function pickFor(part) {
    const score = id => (db.scores[part] || {})[id] || 0;
    return PARTS[part].ex.filter(id => !isPaused(id)).sort((a, b) => score(b) - score(a)).slice(0, 3);
  }
  function steps(ids, side) {
    const out = [];
    ids.forEach(id => {
      const x = X[id];
      if (x.sides) { const first = side || 'R'; [first, first === 'R' ? 'L' : 'R'].forEach(s => out.push({ id, side: s })); }
      else out.push({ id, side: null });
    });
    return out;
  }
  const minutes = list => Math.max(1, Math.round(list.reduce((a, s) => a + X[s.id].sec + 5, 0) / 60 * 2) / 2);
  const cache = {};
  function framesOf(id, side) {
    const k = id + (side || '');
    if (!cache[k]) cache[k] = X[id].frames.map(f => H.solve(side === 'L' ? H.mirror(f) : f));
    return cache[k];
  }
  const yawOf = (x, side) => -x.az * Math.PI / 180 * (side === 'L' ? -1 : 1);
  function dress(st, id, side) {
    const x = X[id], m = side === 'L';
    let prop = x.prop;
    if (m && prop && prop.pole !== undefined) prop = { pole: -prop.pole, z: prop.z };
    st.setProp(prop);
    const hot = {};
    x.hot.forEach(n => { hot[m ? n.replace(/[LR]$/, s => s === 'L' ? 'R' : 'L') : n] = 1; });
    st.highlight(hot);
  }
  const shots = {};
  function thumb(id) {
    if (!snapper) return '';
    if (!shots[id]) {
      const x = X[id], fr = framesOf(id);
      const f = fr[x.loop ? 0 : fr.length - 1];
      dress(snapper, id);
      snapper.size(96, 112);
      snapper.view = snapper.frame([f], yawOf(x), x.el);
      snapper.pose(f); snapper.render();
      shots[id] = snapper.canvas.toDataURL();
    }
    return `<img class="thumb" src="${shots[id]}" alt="">`;
  }
  const routineInfo = list => `${new Set(list.map(s => s.id)).size} ${T(UI.moves)} · ${T(UI.about)} ${minutes(list)} ${T(UI.min)}`;

  function openSheet(html, label) {
    const sheet = $('#sheet');
    sheet.className = sheet.hidden ? 'in' : '';
    sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${label}"><div class="shead"><div class="grab"></div><button class="x" data-act="close" aria-label="${T(UI.close)}">✕</button></div>${html}</div>`;
    sheet.hidden = false;
  }
  /* 往下滑就能關掉：內容捲在最上面，或按住頂部橫槓時 */
  (() => {
    const sheet = $('#sheet');
    let panel = null, y0 = 0, x0 = 0, t0 = 0, dy = 0, on = false;
    sheet.addEventListener('touchstart', e => {
      panel = e.target.closest('.panel'); on = false; dy = 0;
      if (!panel || e.touches.length > 1 || (panel.scrollTop > 0 && !e.target.closest('.shead'))) { panel = null; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now();
    }, { passive: true });
    sheet.addEventListener('touchmove', e => {
      if (!panel) return;
      const y = e.touches[0].clientY - y0, x = e.touches[0].clientX - x0;
      if (!on) {
        if (Math.abs(y) < 8 && Math.abs(x) < 8) return;
        if (y <= 0 || Math.abs(x) > y) { panel = null; return; }
        on = true; sheet.className = ''; panel.style.transition = 'none';
      }
      e.preventDefault();
      dy = Math.max(0, y); panel.style.transform = `translateY(${dy}px)`;
    }, { passive: false });
    const end = e => {
      if (panel && on) {
        if (e.type === 'touchend' && (dy > 110 || (dy > 40 && dy / (Date.now() - t0) > .5))) closeSheet();
        else { panel.style.transition = 'transform .3s cubic-bezier(.3,1.3,.5,1)'; panel.style.transform = ''; }
      }
      panel = null;
    };
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', end);
  })();
  function closeSheet(then) {
    const sheet = $('#sheet');
    if (sheet.hidden) return;
    sheet.className = 'out';
    setTimeout(() => { sheet.hidden = true; if (then) then(); }, reduced.matches ? 0 : 230);
  }
  function openRoutine(title, ids, part, side) {
    openSheet(`<h2>${title}</h2>
      ${ids.length ? `<p class="sub" id="info">${routineInfo(steps(ids, side))}</p><p class="small sub">${T(UI.pickMoves)}</p>
        ${ids.map((id, i) => `<button class="card pickex" aria-pressed="true" data-ex="${id}" style="--n:${i}">${thumb(id)}<span class="grow"><h3>${T(X[id].name)}</h3><span class="small sub">${T(X[id].tip)}</span></span><span class="tick" aria-hidden="true">✓</span></button>`).join('')}
        <h3>${T(E.S.now)} <span class="small sub" style="display:inline">${T(E.S.skip)}</span></h3>${E.scale('data-before')}
        <p class="safety">${T(UI.safety)}</p><button class="primary shine" id="go">${T(UI.start)}</button><button class="ghost" id="tocombo">${T(E.S.saveSet)}</button>`
        : `<p>${T(UI.hidden)}</p>`}
      <button class="ghost" data-act="close">${T(UI.close)}</button>`, title);
    const chosen = () => [...document.querySelectorAll('[data-ex][aria-pressed=true]')].map(b => b.dataset.ex);
    document.querySelectorAll('[data-ex]').forEach(b => { b.onclick = () => {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      const c = chosen();
      $('#go').disabled = !c.length;
      $('#info').textContent = c.length ? routineInfo(steps(c, side)) : T(UI.pickOne);
    }; });
    let before = null;
    document.querySelectorAll('[data-before]').forEach(b => { b.onclick = () => {
      before = before === +b.dataset.before ? null : +b.dataset.before;
      document.querySelectorAll('[data-before]').forEach(x => x.setAttribute('aria-pressed', before === +x.dataset.before));
    }; });
    const go = $('#go');
    if (go) go.onclick = () => { const c = chosen(); burst(go, 18); closeSheet(() => startRun(steps(c, side), c, part, title, before)); };
    const tc = $('#tocombo');
    if (tc) tc.onclick = () => { if (chosen().length) E.editCombo('new', chosen()); };
  }

  /* ---------- 造型與字體 ---------- */
  const styleShots = {};
  function lookShot(kind, gender) {
    const k = kind + gender;
    if (!styleShots[k]) {
      let s;
      try { s = new H.Stage({ kind, gender, snap: true }); } catch (e) { return ''; }
      s.size(120, 150);
      const f = H.solve({});
      s.view = s.frame([f], -.25); s.view.dist *= .96; s.pose(f); s.render();
      styleShots[k] = s.canvas.toDataURL();
      s.dispose();
    }
    return `<img src="${styleShots[k]}" alt="">`;
  }
  function lookHTML() {
    return `<h3>${T(UI.styleTitle)}</h3><div class="looks three">${STYLES.map(k => `<button class="look" data-look="style" data-val="${k}" aria-pressed="${set.style === k}">${lookShot(k, set.gender)}<span>${T(UI['s_' + k])}</span></button>`).join('')}</div>
      <h3>${T(UI.genderTitle)}</h3><div class="looks">${GENDERS.map(g => `<button class="look" data-look="gender" data-val="${g}" aria-pressed="${set.gender === g}">${lookShot(set.style, g)}<span>${T(UI['g_' + g])}</span></button>`).join('')}</div>`;
  }
  const openLook = () => openSheet(`<h2>${T(UI.look)}</h2><p class="sub">${T(UI.lookSub)}</p>${lookHTML()}<button class="primary" data-act="close">${T(UI.done)}</button>`, T(UI.look));
  function changeLook(key, val) {
    if (set[key] === val) return;
    set[key] = val; Store.save();
    makeStages(); Object.keys(shots).forEach(k => delete shots[k]); map.mode = null;
    const panel = $('#sheet .panel'), top = panel ? panel.scrollTop : 0, open = !$('#sheet').hidden;
    render();
    if (open) { openLook(); $('#sheet .panel').scrollTop = top; }
  }
  const sizeHTML = () => `<div class="setting"><h3>${T(UI.fontSize)}</h3>
      <div class="range"><span style="font-size:13px">A</span><div class="track">
        <input type="range" id="fs" min="0" max="4" step="1" value="${set.size}" aria-label="${T(UI.fontSize)}" style="--p:${set.size * 25}%">
        <div class="marks"><span>${T(UI.def)}</span></div></div><span style="font-size:24px">A</span></div></div>`;
  document.addEventListener('input', e => {
    if (e.target.id !== 'fs') return;
    set.size = +e.target.value; Store.save();
    e.target.style.setProperty('--p', set.size * 25 + '%');
    document.documentElement.style.fontSize = SIZES[set.size] + 'px';
    play('tick', .8 + set.size * .12); buzz(set.size === 2 ? 20 : 6);
  });

  /* ---------- 按鈕回饋 ---------- */
  const buffers = {};
  function unlock() {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (e) {}
    return audio;
  }
  function decode(kind, name) {
    const k = kind + name;
    if (!buffers[k]) {
      const raw = Uint8Array.from(atob(window.SOUNDS[kind][name]), c => c.charCodeAt(0)).buffer;
      buffers[k] = new Promise((ok, no) => audio.decodeAudioData(raw, ok, no));
    }
    return buffers[k];
  }
  function play(name, rate) {
    if (!set.sound || !unlock()) return;
    const asked = performance.now();
    decode(set.style, name).then(buf => {
      if (performance.now() - asked > 600) return;
      const src = audio.createBufferSource();
      src.buffer = buf; src.playbackRate.value = rate || 1; src.connect(audio.destination); src.start();
    }).catch(() => {});
  }
  document.addEventListener('pointerdown', () => { if (set.sound && unlock()) Object.keys(window.SOUNDS[set.style]).forEach(n => decode(set.style, n).catch(() => {})); }, { capture: true });
  const buzz = n => { try { if (set.vib && navigator.vibrate) navigator.vibrate(n); } catch (e) {} };
  function burst(el, n) {
    if (reduced.matches) return;
    const r = el.getBoundingClientRect(), cols = { clay: ['#ff7350', '#ffc46b', '#7d8fd0'], glow: ['#5468ff', '#8a6bff', '#5fc4ff'], toon: ['#ff5a4f', '#ffd23f', '#24806c'] }[set.style];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'), a = i / n * 6.283, d = 45 + Math.random() * 55;
      s.className = 'spark'; s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${cols[i % 3]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px`;
      document.body.append(s); setTimeout(() => s.remove(), 700);
    }
  }
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    b.classList.add('down');
    if (!b.matches('.dot3,.toggle')) {
      const box = b.getBoundingClientRect(), r = document.createElement('span'), i = document.createElement('i');
      r.className = 'ripple'; i.style.left = e.clientX - box.left + 'px'; i.style.top = e.clientY - box.top + 'px';
      r.append(i); b.append(r); setTimeout(() => r.remove(), 620);
    }
    const up = () => { setTimeout(() => b.classList.remove('down'), 90); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    buzz(8);
    if (b.matches('[data-part],.dot3')) play('select');
    else if (b.matches('[data-begin],[data-big]')) play('start');
    else if (b.id === 'go') play('start');
    else if (b.matches('[data-act=zoomout],[data-act=close],[data-act=quit]')) play('back');
    else if (!b.matches('[data-result],[data-after]')) play('tap');
    if (b.matches('.dot3,.look,[data-result],[data-after]')) burst(b, 12);
  }, true);

  /* ---------- 播放器 ---------- */
  let audio = null;
  function cue(name) {
    buzz(80);
    if (name) play(name);
  }
  let lock = null;
  async function wake(on) {
    try {
      if (on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen');
      else if (lock) { lock.release(); lock = null; }
    } catch (e) {}
  }

  const PREP = 5;
  function poseAt(id, side, t) {
    const x = X[id], fr = framesOf(id, side);
    if (t < 0) { // 準備時間：從上一個姿勢慢慢移到起始位置
      const k = ease(Math.min(1, (t + PREP) / 3));
      return H.blend(run.last || H.REST_FRAME, fr[0], k);
    }
    if (x.rep) {
      const u = (t % x.rep) / x.rep * fr.length, i = Math.floor(u) % fr.length;
      return H.blend(fr[i], fr[(i + 1) % fr.length], ease(u - Math.floor(u)));
    }
    let k = ease(Math.min(1, t / 4));
    if (t > 4) k = 1 - .07 * (1 - Math.cos((t - 4) / 10 * Math.PI * 2)) / 2; // 跟著呼吸微微起伏
    return H.blend(fr[0], fr[fr.length - 1], k);
  }
  function startRun(list, ids, part, label, before) {
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
    cancelAnimationFrame(map.raf); map.mode = null;
    run = { list, ids, part, label, before, i: 0, t: -PREP, paused: false, prev: performance.now() };
    $('#player').hidden = false;
    document.body.style.overflow = 'hidden';
    wake(true);
    drawStage();
    speakStep();
    run.raf = requestAnimationFrame(tick);
  }
  function speakStep() {
    const step = run.list[run.i], x = X[step.id];
    E.say([T(x.name), step.side ? T(step.side === 'L' ? UI.leftSide : UI.rightSide) : '', T(x.tip)].filter(Boolean).join(set.lang === 'zh' ? '。' : '. '));
  }
  function drawStage() {
    const step = run.list[run.i], x = X[step.id];
    $('#player').innerHTML = `<div class="stage">
      <div class="bar">${run.list.map((_, i) => `<span class="${i <= run.i ? 'on' : ''}"></span>`).join('')}</div>
      ${run.label ? `<p class="where">${T(UI.working)}<b>${run.label}</b></p>` : ''}
      <h2>${T(x.name)}</h2>
      <p class="sub">${step.side ? T(step.side === 'L' ? UI.leftSide : UI.rightSide) : '&nbsp;'}</p>
      <div class="figbox" id="figbox" role="img" aria-label="${T(x.name)}"></div>
      <div class="breath"><div class="ring"><i id="halo"></i><svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="52"/><circle class="fg" id="fg" cx="56" cy="56" r="52"/></svg><b id="count"></b></div><div class="breath-word" id="word" aria-live="polite"></div></div>
      <p>${T(x.tip)}</p>
      <p class="small sub">${T(UI.stopHint)}</p>
      ${set.simple ? `<button class="primary stopbig" data-act="quit">${T(E.S.stop)}</button>`
        : `<div class="row" style="margin-top:auto"><button class="ghost" data-act="quit">${T(UI.quit)}</button><button class="primary" id="pause" data-act="pause">${T(run.paused ? UI.resume : UI.pause)}</button><button class="ghost" data-act="next">${T(UI.skip)}</button></div>`}</div>`;
    if (stage) {
      const el = $('#figbox');
      stage.attach(el);
      dress(stage, step.id, step.side);
      const yaw = yawOf(x, step.side);
      const goal = stage.frame(framesOf(step.id, step.side), yaw, x.el);
      // 鏡頭從上一個角度轉過來
      run.camFrom = run.cam || Object.assign({}, goal, { yaw: yaw - .6 });
      run.camTo = goal; run.camT = performance.now(); run.drag = 0;
      bindRotate(el, () => run.drag, v => { run.drag = v; });
    }
    paint();
  }
  function paint() {
    const step = run.list[run.i], x = X[step.id], t = run.t;
    if (stage) {
      const pose = poseAt(step.id, step.side, reduced.matches ? Math.max(t, x.rep ? x.rep / x.frames.length : 4) : t);
      run.now = pose;
      stage.pose(pose);
      const k = reduced.matches ? 1 : ease(Math.min(1, (performance.now() - run.camT) / 1100)), a = run.camFrom, b = run.camTo;
      run.cam = { yaw: a.yaw + (b.yaw - a.yaw) * k, target: a.target.clone().lerp(b.target, k), dist: a.dist + (b.dist - a.dist) * k, el: a.el + (b.el - a.el) * k };
      stage.view = Object.assign({}, run.cam, { yaw: run.cam.yaw + run.drag });
      stage.uniforms.uPulse.value = .7 + .18 * Math.sin(performance.now() / 500);
      stage.render();
    }
    $('#fg').style.strokeDashoffset = 327 * (1 - Math.max(0, Math.min(1, t / x.sec)));
    $('#count').textContent = t < 0 ? Math.ceil(-t) : Math.ceil(x.sec - t);
    let word = T(UI.ready), scale = .8;
    if (t >= 0) {
      const c = t % 10, inh = c < 4;
      word = T(inh ? UI.inhale : UI.exhale);
      scale = inh ? .65 + .35 * ease(c / 4) : 1 - .35 * ease((c - 4) / 6);
    }
    if ($('#word').textContent !== word) { $('#word').textContent = word; if (t >= 0 && !run.paused) play(word === T(UI.inhale) ? 'inhale' : 'exhale'); }
    $('#halo').style.transform = `scale(${reduced.matches ? 1 : scale})`;
  }
  function tick(now) {
    if (!run || run.done) return;
    const dt = Math.min(.25, Math.max(0, (now - run.prev) / 1000));
    run.prev = now;
    if (!run.paused) {
      const before = run.t;
      run.t += dt;
      if (before < 0 && run.t >= 0) cue('go');
      if (run.t >= X[run.list[run.i].id].sec) { advance(); }
      else paint();
    } else paint();
    if (run && !run.done) run.raf = requestAnimationFrame(tick);
  }
  function advance() {
    if (run.i < run.list.length - 1) { run.last = run.now; run.i++; run.t = -PREP; cue('next'); drawStage(); speakStep(); }
    else finish();
  }
  function finish() {
    run.done = true; cue(); wake(false);
    play('done');
    E.stopAmbient(); E.say(T(run.before ? E.S.after : UI.howNow));
    $('#player').innerHTML = `<div class="stage result">
      <div class="badge" aria-hidden="true">✓</div><h1>${T(run.before ? E.S.after : UI.howNow)}</h1>
      ${run.before ? E.scale('data-after') : ['better', 'same', 'worse'].map(r => `<button class="${r === 'better' ? 'primary' : 'ghost'}" data-result="${r}">${T(UI[r])}</button>`).join('')}</div>`;
    setTimeout(() => { const b = $('.badge'); if (b) burst(b, 28); }, 250);
  }
  function record(result, after) {
    const { part, ids, before, label } = run;
    const first = !db.history.some(h => new Date(h.t).toDateString() === today());
    db.history.push({ t: Date.now(), part, ids, result, before, after, name: label });
    db.days = [...new Set((db.days || []).concat(db.history.map(h => new Date(h.t).toDateString())))].slice(-800);
    db.history = db.history.slice(-500);
    const delta = { better: 1, same: 0, worse: -3 }[result];
    const keys = part ? [part] : Object.keys(PARTS).filter(p => PARTS[p].ex.some(id => ids.includes(id)));
    keys.forEach(p => {
      const s = db.scores[p] = db.scores[p] || {};
      ids.filter(id => PARTS[p].ex.includes(id)).forEach(id => { s[id] = Math.max(-9, Math.min(9, (s[id] || 0) + delta)); });
    });
    if (result === 'worse') ids.forEach(id => { db.paused[id] = today(); });
    Store.save();
    const worse = result === 'worse';
    $('#player').innerHTML = `<div class="stage result"><h1>${T(worse ? UI.worseTitle : UI[result])}</h1>
      <p>${T(worse ? UI.worseBody : UI.saved)}</p>${before ? `<p class="score">${before} → <b>${after}</b></p>` : ''}${worse || set.simple ? '' : E.plantCard() + (first ? `<p class="sub">${T(E.S.grew)}</p>` : '')}<button class="primary" data-act="quit">${T(UI.ok)}</button></div>`;
  }
  function endRun() {
    if (run) cancelAnimationFrame(run.raf);
    run = null; wake(false); E.stopAmbient(); E.hush();
    $('#player').hidden = true;
    document.body.style.overflow = '';
    render();
  }

  /* ---------- 其他分頁 ---------- */
  function viewPacks() {
    return `${brandHTML()}<h1>${T(UI.tabPacks)}</h1>
      ${E.combosHTML()}<h2>${T(UI.tabPacks)}</h2>
      ${PACKS.map((p, i) => `<button class="card" style="--n:${i}" data-pack="${p.id}">${thumb(p.ex[0])}<span class="grow"><h3>${T(p.name)}</h3><span class="small sub">${T(p.note)}<br>${routineInfo(steps(p.ex))}</span></span><em class="go" aria-hidden="true">›</em></button>`).join('')}
      <p class="safety">${T(UI.safety)}</p>`;
  }
  function viewLog() {
    const since = Date.now() - 30 * 864e5, count = {};
    db.history.filter(h => h.t > since && h.part).forEach(h => { count[h.part] = (count[h.part] || 0) + 1; });
    const max = Math.max(1, ...Object.values(count));
    const heat = {};
    Object.entries(count).forEach(([p, c]) => HEAT[p].forEach(r => { heat[r] = .35 + .65 * c / max; }));
    viewLog.heat = heat;
    const fmt = new Intl.DateTimeFormat(set.lang === 'zh' ? 'zh-TW' : 'en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return `<div class="brand">${T(UI.brand)}</div><h1>${T(UI.tabLog)}</h1>${E.plantCard()}${E.trendCard()}<h2>${T(UI.heat)}</h2><p class="sub">${T(UI.heatSub)}</p>
      ${faceSeg()}
      ${stage ? '<div class="mapbox heatbox" id="heat"></div>' : ''}
      ${top.length ? `<ul class="list">${top.map(([p, c]) => `<li><b>${T(PARTS[p].name)}</b><span>${c} ${T(UI.times)}</span></li>`).join('')}</ul>` : ''}
      <h2>${T(UI.recent)}</h2>
      ${db.history.length ? `<ul class="list">${db.history.slice(-10).reverse().map(h => `<li><span>${h.part ? T(PARTS[h.part].name) : h.name ? h.name.replace(/[<>]/g, '') : T(X[h.ids[0]].name)}<br><span class="small sub">${fmt.format(h.t)}</span></span><span>${h.before ? `${h.before} → ${h.after}` : h.result === 'relax' ? '✓' : T(UI[h.result])}</span></li>`).join('')}</ul>` : `<p class="sub">${T(UI.noLog)}</p>`}`;
  }
  function viewSet() {
    const tog = key => `<button class="toggle" data-toggle="${key}" aria-pressed="${set[key]}"><span>${T(UI[key])}</span><em aria-hidden="true"></em></button>`;
    return `${brandHTML()}<h1>${T(UI.tabSet)}</h1>
      <button class="card" data-act="look">${lookShot(set.style, set.gender)}<span class="grow"><h3>${T(UI.look)}</h3><span class="small sub">${T(UI['s_' + set.style])}・${T(UI['g_' + set.gender])}</span></span><em class="go" aria-hidden="true">›</em></button>
      ${E.settingsHTML()}
      ${sizeHTML()}
      <div class="setting"><h3>${T(UI.lang)}</h3>${segHTML(v => `data-set="lang" data-val="${v}"`, [['zh', '繁體中文'], ['en', 'English']], set.lang)}</div>
      ${tog('sound')}${tog('vib')}
      ${window.Install.standalone() ? '' : `<button class="ghost" data-act="a2hs">${T(UI.a2hs)}</button>`}
      <button class="ghost" data-act="replay">${T(UI.replay)}</button>
      <button class="ghost" data-act="clear">${T(clearArmed ? UI.confirmClear : UI.clear)}</button>
      <p class="safety">${T(UI.disclaimer)}<br>${T(UI.safety)}</p>`;
  }

  const ICON = { relax: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>', body: '<circle cx="12" cy="5" r="3"/><path d="M5 10h14M12 10v6M12 16l-4 6M12 16l4 6"/>', packs: '<path d="M4 6h16M4 12h16M4 18h10"/>', log: '<path d="M5 20v-7M12 20V5M19 20v-11"/>', set: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M5.600 18.400l2.200-2.200M16.200 7.800l2.200-2.200"/>' };
  let shown = '';
  function render() {
    applySettings();
    const key = tab + (zone || '') + !!set.simple, anim = key !== shown; shown = key;
    cancelAnimationFrame(map.raf);
    $('#view').innerHTML = set.simple ? E.viewSimple() : { body: viewBody, relax: E.viewRelax, packs: viewPacks, log: viewLog, set: viewSet }[tab]();
    $('#tabs').hidden = set.simple;
    $('#view').classList.toggle('enter', anim);
    const tabs = [['body', UI.tabBody], ['relax', E.S.relax], ['packs', UI.tabPacks], ['log', UI.tabLog], ['set', UI.tabSet]], nav = $('#tabs');
    if (nav.dataset.lang !== set.lang) {
      nav.dataset.lang = set.lang;
      nav.innerHTML = '<div><i></i>' + tabs.map(([k, l]) => `<button data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span>${T(l)}</span></button>`).join('') + '</div>';
    }
    nav.firstChild.style.setProperty('--i', tabs.findIndex(x => x[0] === tab));
    nav.querySelectorAll('button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const el = $('#map') || $('#heat');
    if (el && stage && !set.simple) {
      mountMap(el, el.id, el.id === 'heat' ? viewLog.heat : null);
      bindRotate(el, () => map.yaw, v => { map.from = null; map.yaw = v; }, el.id === 'map' ? tapBody : null);
    } else map.mode = null;
    if (tab === 'body' && zone && !set.simple) paintSel();
  }

  /* ---------- 開場動畫：距上次長動畫滿 24 小時播長版，否則短版 ---------- */
  let splashRaf = 0, splashTimers = [];
  function splash(forceLong) {
    const el = $('#splash');
    const long = forceLong || Date.now() - db.lastLong >= 864e5;
    if (long) { db.lastLong = Date.now(); Store.save(); }
    cancelAnimationFrame(splashRaf); splashTimers.forEach(clearTimeout); splashTimers = [];
    el.classList.remove('out'); el.hidden = false;
    const close = () => {
      cancelAnimationFrame(splashRaf); splashTimers.forEach(clearTimeout);
      el.classList.add('out');
      shown = ''; render(); // 把 3D 畫布交還給目前分頁
      const look = () => { if (!set.chosen) { set.chosen = true; Store.save(); if (!set.simple) setTimeout(openLook, 500); } };
      const next = () => { if (window.Install.shouldShow()) window.Install.open(set.lang, look); else look(); };
      if (set.age) next(); else if (!$('#age')) E.askAge(next);
      splashTimers = [setTimeout(() => { el.hidden = true; }, 450)];
    };
    if (!long) {
      el.innerHTML = `<div class="word">緩緩</div>`;
      splashTimers.push(setTimeout(close, 700));
      return;
    }
    el.innerHTML = `<div id="sfig"></div>
      <div class="word">緩緩</div><div class="line" id="sline">${T(UI.splash1)}</div><button class="skip">${T(UI.skipIntro)}</button>`;
    el.querySelector('.skip').onclick = close;
    const start = performance.now();
    if (stage) {
      cancelAnimationFrame(map.raf);
      const keys = [
        { neck: [.3, 0, 0], head: [.2, 0, 0] },
        { aL: { t: [.70, 1.45, .04], pole: [0, -1, -.3] }, aR: { t: [-.70, 1.45, .04], pole: [0, -1, -.3] } },
        { spine: [-.08, 0, 0], head: [-.2, 0, 0], clavL: [0, .05, 0], clavR: [0, .05, 0], aL: { t: [.13, 1.93, 0], pole: [1, 0, 0] }, aR: { t: [-.13, 1.93, 0], pole: [-1, 0, 0] } }
      ].map(H.solve);
      stage.setProp(null); stage.highlight({});
      stage.attach($('#sfig'));
      const view = stage.frame(keys, 0);
      const frame = now => {
        const t = reduced.matches ? 3.4 : Math.max(0, (now - start) / 1000);
        const u = Math.min(1.999, Math.max(0, (t - .5) / 1.5)), i = Math.floor(u);
        stage.pose(H.blend(keys[i], keys[i + 1], ease(u - i)));
        stage.view = Object.assign({}, view, { yaw: -.9 * (1 - ease(Math.min(1, t / 3.8))) });
        stage.render();
        if (t < 5 && !el.hidden) splashRaf = requestAnimationFrame(frame);
      };
      frame(start);
    }
    splashTimers.push(setTimeout(() => { const l = $('#sline'); if (l) l.textContent = T(UI.splash2); }, 2400));
    splashTimers.push(setTimeout(close, 4600));
  }

  /* ---------- 事件 ---------- */
  function choose(part, side) {
    openRoutine(sideName(side || null) + T(PARTS[part].name), pickFor(part), part, side || null);
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tab],[data-face],[data-zone],[data-part],[data-pack],[data-act],[data-result],[data-after],[data-set],[data-toggle]');
    if (e.target.id === 'sheet') { closeSheet(); return; }
    const look = e.target.closest('[data-look]');
    if (look) { changeLook(look.dataset.look, look.dataset.val); return; }
    if (!el) return;
    const d = el.dataset;
    if (d.tab) { tab = d.tab; zone = null; sel = null; clearArmed = false; map.mode = null; render(); scrollTo(0, 0); }
    else if (d.face) {
      if (!stage) { face = d.face; render(); }
      else {
        const want = d.face === 'back' ? Math.PI : 0;
        flyMap(want + Math.round((map.yaw - want) / (2 * Math.PI)) * 2 * Math.PI, 900);
      }
    }
    else if (d.zone) goZone(d.zone);
    else if (d.part) select(d.part, d.side);
    else if (d.act === 'see') choose(sel.part, sel.side);
    else if (d.pack) { const p = PACKS.find(p => p.id === d.pack); openRoutine(T(p.name), p.ex.filter(id => !isPaused(id)), null, null); }
    else if (d.result) record(d.result);
    else if (d.after) { const a = +d.after; record(a < run.before ? 'better' : a > run.before ? 'worse' : 'same', a); }
    else if (d.set) { set[d.set] = d.val; Store.save(); render(); }
    else if (d.toggle) { set[d.toggle] = !set[d.toggle]; Store.save(); render(); }
    else if (d.act === 'zoomout') goZone(null);
    else if (d.act === 'close') closeSheet();
    else if (d.act === 'look') openLook();
    else if (d.act === 'quit') endRun();
    else if (d.act === 'pause') { run.paused = !run.paused; el.textContent = T(run.paused ? UI.resume : UI.pause); if (run.paused) { E.hush(); E.stopAmbient(); } }
    else if (d.act === 'next') advance();
    else if (d.act === 'replay') splash(true);
    else if (d.act === 'a2hs') window.Install.open(set.lang);
    else if (d.act === 'clear') {
      if (clearArmed) { db.history = []; db.scores = {}; db.paused = {}; db.days = []; Store.save(); }
      clearArmed = !clearArmed; render();
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  let hiddenAt = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); if (run && !run.done) { run.paused = true; const b = $('#pause'); if (b) b.textContent = T(UI.resume); } }
    else if (E.isZen()) wake(true);
    else if (run) { if (!run.done) wake(true); }
    else if (Date.now() - hiddenAt > 10 * 60e3) splash(false); // 離開超過 10 分鐘才算重新打開
  });

  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; if (!run && !E.isZen() && $('#splash').hidden) render(); });

  const E = window.Extra({ db, set, Store, T, UI, $, play, unlock, wake, render, openSheet, closeSheet, openRoutine, startRun, steps, thumb, routineInfo, brandHTML, segHTML,
    stage: () => stage, stopMap: () => { cancelAnimationFrame(map.raf); map.mode = null; },
    goHome: () => { tab = 'body'; zone = null; sel = null; shown = ''; map.mode = null; applySettings(); render(); scrollTo(0, 0); } });
  render();
  splash(false);
})();
