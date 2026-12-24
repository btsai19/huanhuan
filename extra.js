/* 打分數、植物、我的組合、放鬆（呼吸／身體掃描／全身）、簡單模式、語音 */
window.Extra = function (A) {
  const { db, set, Store, T, UI, $ } = A;
  const { X } = window.DATA;
  const t = (zh, en) => ({ zh, en });
  const S = {
    now: t('現在有多痠或多緊？', 'How sore or tight are you now?'), skip: t('可以不選', 'Optional'), after: t('現在呢？', 'And now?'),
    lv: [t('很鬆', 'Loose'), t('一點點', 'A little'), t('普通', 'Some'), t('很痠', 'Sore'), t('超痠', 'Very sore')],
    trend: t('做前與做後', 'Before and after'), trendSub: t('分數越低越舒服；淺色是做前，深色是做後', 'Lower is better. Light is before, dark is after'),
    avg: t('平均每次降', 'Average drop'), points: t('分', 'pts'),
    plant: t('我的小植物', 'My little plant'), streak: t('連續', 'Streak'), days: t('天', 'days'), total: t('累積', 'Total'),
    next: t('再做 {n} 天長大', '{n} more days to grow'), full: t('開花了！', 'In bloom!'), grew: t('小植物長大一點了', 'Your plant grew a little'),
    names: [t('種子', 'Seed'), t('發芽', 'Sprout'), t('兩片葉子', 'Two leaves'), t('小苗', 'Sapling'), t('花苞', 'Bud'), t('開花', 'Bloom')],
    mine: t('我的組合', 'My sets'), add: t('新增組合', 'New set'), saveSet: t('存成我的組合', 'Save as my set'), saved: t('已存到「情境」裡', 'Saved under Moments'),
    pickAll: t('挑你喜歡的動作', 'Pick your moves'), setName: t('組合名稱', 'Set name'), defName: t('我的組合', 'My set'), save: t('儲存', 'Save'), del: t('刪除這個組合', 'Delete this set'), delSure: t('再按一次刪除', 'Tap again to delete'),
    relax: t('放鬆', 'Unwind'), relaxSub: t('沒有哪裡特別痠，只想放鬆一下', 'Nothing hurts, you just want to slow down'),
    modes: {
      breath: [t('呼吸', 'Breathing'), t('跟著圓圈吸氣吐氣', 'Follow the circle')],
      scan: [t('身體掃描', 'Body scan'), t('從頭到腳慢慢放鬆，像冥想', 'Relax from head to toe, meditation style')],
      flow: [t('輕柔全身', 'Gentle full body'), t('跟著做幾個慢動作', 'A few slow moves')]
    },
    length: t('時間', 'Length'), min: t('分鐘', 'min'), bg: t('背景聲', 'Background'),
    amb: { none: t('安靜', 'Quiet'), rain: t('雨聲', 'Rain'), waves: t('海浪', 'Waves'), pad: t('和弦', 'Chords') },
    begin: t('開始', 'Begin'), end: t('結束', 'End'), pause: t('暫停', 'Pause'), resume: t('繼續', 'Resume'), inhale: t('吸氣', 'Breathe in'), exhale: t('吐氣', 'Breathe out'),
    finished: t('放鬆完成', 'All done'), ok: t('好', 'OK'),
    scan: [
      [t('找個舒服的姿勢，閉上眼睛也可以。自然呼吸就好。', 'Get comfortable. Close your eyes if you like. Just breathe.'), []],
      [t('注意你的額頭和下巴，讓它們鬆開。', 'Notice your forehead and jaw. Let them soften.'), ['neckback', 'neckL', 'neckR']],
      [t('肩膀往下沉，離耳朵遠一點。', 'Let your shoulders drop away from your ears.'), ['deltL', 'deltR']],
      [t('手臂和手掌變得很重，不用出力。', 'Your arms and hands grow heavy. No effort.'), ['upperarmL', 'upperarmR', 'forearmL', 'forearmR']],
      [t('感覺胸口隨著呼吸慢慢起伏。', 'Feel your chest rise and fall.'), ['chestL', 'chestR']],
      [t('肚子放軟，讓呼吸走到最深的地方。', 'Soften your belly. Let the breath go deep.'), ['abdomen', 'flankL', 'flankR']],
      [t('背和腰貼著地面，整個交給它。', 'Let your back rest fully on the floor.'), ['upperback', 'lowerback', 'gluteL', 'gluteR']],
      [t('大腿放鬆，膝蓋也鬆開。', 'Relax your thighs and knees.'), ['thighL', 'thighR', 'hamL', 'hamR']],
      [t('小腿、腳踝、腳趾，一個一個放掉。', 'Calves, ankles, toes. Let each one go.'), ['calfL', 'calfR', 'shinfL', 'shinfR']],
      [t('整個身體都很放鬆。停在這裡，慢慢呼吸。', 'Your whole body is at ease. Rest here and breathe.'), ['chestL', 'chestR', 'abdomen', 'thighL', 'thighR', 'deltL', 'deltR']]
    ],
    ageQ: t('請問你幾歲？', 'How old are you?'), ageSub: t('幫你選最適合的畫面', 'We’ll pick the right layout for you'),
    ages: [['u40', t('40 歲以下', 'Under 40')], ['mid', t('40–64 歲', '40–64')], ['senior', t('65 歲以上', '65 or older')]],
    elderT: t('幫你換成大字簡單版', 'Switching to the big, simple version'), elderB: t('字很大、按鈕很少，會唸給你聽', 'Large text, few buttons, read aloud'), elderOk: t('好', 'OK'), elderNo: t('我要一般版', 'Use the normal version'),
    readMe: t('唸給我聽', 'Read aloud'), ageRow: t('年齡', 'Age'), stop: t('停止', 'Stop'), family: t('家人幫忙：改回一般版', 'Family: switch to normal version'), familySure: t('再按一次就改回一般版', 'Tap again to switch'),
    simple: t('簡單模式', 'Simple mode'), simpleSub: t('大按鈕，唸給你聽', 'Big buttons, read aloud'), leave: t('回到一般模式', 'Leave simple mode'),
    voice: t('語音唸步驟', 'Read steps aloud'), hi: t('哪裡不舒服？', 'What feels sore?'),
    big: [['neck', t('脖子', 'Neck'), ['neck_side', 'chin_tuck']], ['shoulder', t('肩膀和背', 'Shoulders & back'), ['shoulder_roll', 'shoulder_cross', 'upper_reach']],
      ['lowerback', t('腰', 'Waist'), ['side_bend', 'back_ext']], ['calf', t('腿和腳', 'Legs & feet'), ['ankle', 'calf']]]
  };
  const day = ts => new Date(ts).toDateString();

  /* ---------- 語音 ---------- */
  function say(text) {
    if (!set.voice || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text), lang = set.lang === 'zh' ? 'zh-TW' : 'en-US';
      u.lang = lang; u.rate = .9;
      const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-') === lang); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  const hush = () => { try { speechSynthesis.cancel(); } catch (e) {} };

  /* ---------- 分數 ---------- */
  const face = n => `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M11 12.500v1M21 12.500v1"/><path d="${['M10 19q6 7 12 0', 'M11 20q5 4 10 0', 'M11 21h10', 'M11 22q5-4 10 0', 'M10 23q6-7 12 0'][n]}"/></svg>`;
  const scale = (attr, cur) => `<div class="scale">${S.lv.map((l, i) => `<button ${attr}="${i + 1}" aria-pressed="${cur === i + 1}" style="--n:${i}">${face(i)}<b>${i + 1}</b><span>${T(l)}</span></button>`).join('')}</div>`;

  /* ---------- 植物 ---------- */
  const STEPS = [0, 1, 3, 6, 10, 15];
  function stats() {
    const days = new Set(db.history.map(h => day(h.t)));
    (db.days || []).forEach(d => days.add(d));
    let streak = 0; const d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.has(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    let lv = 0; STEPS.forEach((n, i) => { if (days.size >= n) lv = i; });
    return { total: days.size, streak, lv };
  }
  function plantSVG(lv) {
    const leaf = (x, y, r, s) => `<path class="leaf" d="M0 0C8-12 24-12 30-2 20 8 8 8 0 0Z" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
    const top = [96, 82, 66, 48, 40, 34][lv];
    let g = lv === 0 ? '<ellipse class="seed" cx="60" cy="96" rx="9" ry="6"/>' : `<path class="stem" d="M60 98Q${lv > 2 ? 52 : 58} ${(98 + top) / 2} 60 ${top}"/>`;
    if (lv >= 1) g += leaf(60, top + 2, -28, lv === 1 ? .6 : .8) + leaf(60, top + 2, -152, lv === 1 ? .6 : .8);
    if (lv >= 3) g += leaf(58, 78, -8, .9) + leaf(58, 72, 188, .9);
    if (lv === 4) g += `<ellipse class="bud" cx="60" cy="${top - 7}" rx="9" ry="13"/>`;
    if (lv === 5) g += `<g transform="translate(60 ${top - 6})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse class="petal" cy="-13" rx="8" ry="12" transform="rotate(${a})"/>`).join('')}<circle class="core" r="8"/></g>`;
    return `<svg class="plant" viewBox="0 0 120 130" aria-hidden="true"><g class="sway">${g}</g><path class="pot" d="M34 98h52l-7 28H41Z"/><rect class="rim" x="30" y="94" width="60" height="9" rx="4"/></svg>`;
  }
  function plantCard() {
    const s = stats(), left = s.lv < 5 ? STEPS[s.lv + 1] - s.total : 0;
    return `<div class="plantcard">${plantSVG(s.lv)}<div><small>${T(S.plant)}</small><h3>${T(S.names[s.lv])}</h3>
      <p>${T(S.streak)} <b>${s.streak}</b> ${T(S.days)} · ${T(S.total)} <b>${s.total}</b> ${T(S.days)}</p><p class="small sub">${left ? T(S.next).replace('{n}', left) : T(S.full)}</p></div></div>`;
  }
  function trendCard() {
    const list = db.history.filter(h => h.before && h.after).slice(-10);
    if (!list.length) return '';
    const drop = list.reduce((a, h) => a + h.before - h.after, 0) / list.length;
    return `<div class="trend"><h3>${T(S.trend)}</h3><p class="small sub">${T(S.trendSub)}</p>
      <div class="bars">${list.map((h, i) => `<span style="--n:${i}" role="img" aria-label="${h.before} → ${h.after}"><i style="height:${h.before * 20}%"></i><i style="height:${h.after * 20}%"></i></span>`).join('')}</div>
      <p>${T(S.avg)} <b>${drop.toFixed(1)}</b> ${T(S.points)}</p></div>`;
  }

  /* ---------- 我的組合 ---------- */
  const combos = () => db.combos || (db.combos = []);
  function combosHTML() {
    return `<h2>${T(S.mine)}</h2>${combos().map((c, i) => `<div class="combo"><button class="card" data-combo="${i}" style="--n:${i}">${A.thumb(c.ids[0])}<span class="grow"><h3>${esc(c.name)}</h3><span class="small sub">${A.routineInfo(A.steps(c.ids))}</span></span><em class="go" aria-hidden="true">›</em></button><button class="round" data-edit="${i}" aria-label="${T(S.del)}">✎</button></div>`).join('')}
      <button class="ghost dashed" data-edit="new">＋ ${T(S.add)}</button>`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function editCombo(i, preset) {
    const c = i === 'new' ? { name: `${T(S.defName)} ${combos().length + 1}`, ids: preset || [] } : combos()[i];
    A.openSheet(`<h2>${T(S.pickAll)}</h2><label class="field">${T(S.setName)}<input id="cname" maxlength="20" value="${esc(c.name)}"></label>
      <div class="allmoves">${Object.keys(X).map(id => `<button class="card pickex" data-mv="${id}" aria-pressed="${c.ids.includes(id)}">${A.thumb(id)}<span class="grow"><h3>${T(X[id].name)}</h3></span><span class="tick" aria-hidden="true">✓</span></button>`).join('')}</div>
      <div class="stick"><button class="primary" id="csave">${T(S.save)}</button>${i === 'new' ? '' : `<button class="ghost" id="cdel">${T(S.del)}</button>`}<button class="ghost" data-act="close">${T(UI.close)}</button></div>`, T(S.mine));
    let order = c.ids.slice(), armed = false;
    const refresh = () => { $('#csave').disabled = !order.length; };
    document.querySelectorAll('[data-mv]').forEach(b => { b.onclick = () => {
      const id = b.dataset.mv;
      order = order.includes(id) ? order.filter(x => x !== id) : order.concat(id);
      b.setAttribute('aria-pressed', order.includes(id)); refresh();
    }; });
    refresh();
    $('#csave').onclick = () => {
      const item = { name: $('#cname').value.trim() || T(S.defName), ids: order };
      if (i === 'new') combos().push(item); else combos()[i] = item;
      Store.save(); A.closeSheet(() => A.render());
    };
    const del = $('#cdel');
    if (del) del.onclick = () => { if (!armed) { armed = true; del.textContent = T(S.delSure); return; } combos().splice(i, 1); Store.save(); A.closeSheet(() => A.render()); };
  }

  /* ---------- 背景聲 ---------- */
  let amb = null;
  function ambient(kind) {
    stopAmbient();
    const ac = set.sound && kind !== 'none' && A.unlock();
    if (!ac) return;
    const out = ac.createGain(), nodes = [];
    out.gain.setValueAtTime(.0001, ac.currentTime); out.gain.exponentialRampToValueAtTime(1, ac.currentTime + 2); out.connect(ac.destination);
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    const lfo = (freq, depth, target) => { const o = ac.createOscillator(), g = gain(depth); o.frequency.value = freq; o.connect(g); g.connect(target); o.start(); nodes.push(o); };
    if (kind === 'pad') {
      [130.81, 196, 246.94, 329.63].forEach((f, i) => [f, f * 1.003].forEach(hz => {
        const o = ac.createOscillator(), g = gain(.014); o.frequency.value = hz; o.connect(g); g.connect(out); o.start(); nodes.push(o); lfo(.05 + i * .023, .008, g.gain);
      }));
    } else {
      const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = kind === 'rain' ? w * .5 : last * 3.5; }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = gain(kind === 'rain' ? .07 : .16);
      src.buffer = buf; src.loop = true; f.type = 'lowpass'; f.frequency.value = kind === 'rain' ? 3200 : 700;
      src.connect(f); f.connect(g); g.connect(out); src.start(); nodes.push(src);
      if (kind === 'waves') { lfo(.11, .13, g.gain); lfo(.11, 300, f.frequency); }
    }
    amb = { out, nodes, ac };
  }
  function stopAmbient() {
    if (!amb) return;
    const { out, nodes, ac } = amb; amb = null;
    out.gain.cancelScheduledValues(ac.currentTime); out.gain.setValueAtTime(out.gain.value, ac.currentTime); out.gain.linearRampToValueAtTime(0, ac.currentTime + .6);
    setTimeout(() => { nodes.forEach(n => n.stop()); out.disconnect(); }, 700);
  }

  /* ---------- 放鬆分頁 ---------- */
  const FLOW = { 3: ['neck_side', 'shoulder_roll', 'chest_open', 'child'], 5: ['neck_side', 'shoulder_roll', 'chest_open', 'side_bend', 'cat_cow', 'child', 'knee_chest'] };
  FLOW[10] = FLOW[5].concat(FLOW[5]);
  const prefs = () => db.relax || (db.relax = { mode: 'scan', min: 5, amb: 'waves' });
  const ICONS = { breath: '<circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="17" opacity=".45"/>', scan: '<circle cx="24" cy="10" r="5"/><path d="M14 19h20M24 19v12M24 31l-7 12M24 31l7 12"/><path d="M7 27h34" opacity=".45"/>', flow: '<path d="M6 30q9-18 18 0t18 0"/><path d="M6 20q9-18 18 0t18 0" opacity=".45"/>' };
  function viewRelax() {
    const p = prefs();
    return `${A.brandHTML()}<h1>${T(S.relax)}</h1><p class="sub">${T(S.relaxSub)}</p>
      ${Object.keys(S.modes).map((k, i) => `<button class="card mode" data-mode="${k}" aria-pressed="${p.mode === k}" style="--n:${i}"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[k]}</svg><span class="grow"><h3>${T(S.modes[k][0])}</h3><span class="small sub">${T(S.modes[k][1])}</span></span><span class="tick" aria-hidden="true">✓</span></button>`).join('')}
      <h3>${T(S.length)}</h3>${A.segHTML(v => `data-len="${v}"`, [3, 5, 10].map(n => [n, `${n} ${T(S.min)}`]), p.min)}
      <h3>${T(S.bg)}</h3>${A.segHTML(v => `data-amb="${v}"`, Object.keys(S.amb).map(k => [k, T(S.amb[k])]), p.amb)}
      <button class="primary shine" data-begin>${T(S.begin)}</button>`;
  }
  let zen = null;
  function beginRelax(mode, min) {
    const p = prefs();
    if (mode === 'flow') { A.startRun(A.steps(FLOW[min]), [...new Set(FLOW[min])], null, T(S.modes.flow[0])); ambient(p.amb); return; }
    const st = A.stage();
    zen = { mode: mode === 'scan' && !st ? 'breath' : mode, dur: min * 60, t: 0, prev: performance.now(), paused: false, seg: -1, word: '' };
    const el = $('#zen'); el.hidden = false; document.body.style.overflow = 'hidden';
    A.stopMap(); A.wake(true); ambient(p.amb);
    el.innerHTML = `<div class="stage"><div class="bar"><span><u id="zbar"></u></span></div><h2>${T(S.modes[zen.mode][0])}</h2>
      ${zen.mode === 'scan' ? '<div class="figbox" id="zfig"></div>' : '<div class="orbwrap"><i class="halo2"></i><i class="orb" id="orb"></i></div>'}
      <p class="zline" id="zline" aria-live="polite"></p><p class="sub" id="ztime"></p>
      <div class="row" style="margin-top:auto"><button class="ghost" data-z="end">${T(S.end)}</button><button class="primary" data-z="pause">${T(S.pause)}</button></div></div>`;
    if (zen.mode === 'scan') {
      st.attach($('#zfig')); st.setProp('mat');
      const lie = H().solve({ root: [0, .115, 0], rot: [-1.5708, 0, 0], head: [.12, 0, 0], aL: { t: [.29, .05, .02], pole: [1, 0, 0] }, aR: { t: [-.29, .05, .02], pole: [-1, 0, 0] },
        lL: { t: [.11, .09, .83], pole: [0, 1, 0], dir: [0, .9, .4] }, lR: { t: [-.11, .09, .83], pole: [0, 1, 0], dir: [0, .9, .4] } });
      st.pose(lie); st.view = st.frame([lie], -1.15, .62); zen.base = st.view;
      zen.hot = st.uniforms.cHot.value.clone(); st.uniforms.cHot.value.set('#35d0c0').convertSRGBToLinear();
    }
    zen.raf = requestAnimationFrame(zenTick);
  }
  const H = () => window.Human;
  function zenTick(now) {
    if (!zen) return;
    const dt = Math.min(.25, Math.max(0, (now - zen.prev) / 1000)); zen.prev = now;
    if (!zen.paused) zen.t += dt;
    const c = zen.t % 10, inh = c < 4, k = inh ? c / 4 : 1 - (c - 4) / 6, soft = (1 - Math.cos(Math.PI * k)) / 2;
    if (zen.mode === 'breath') {
      $('#orb').style.transform = `scale(${.5 + .5 * soft})`;
      const w = T(inh ? S.inhale : S.exhale);
      if (w !== zen.word && !zen.paused) { zen.word = w; $('#zline').textContent = w; A.play(inh ? 'inhale' : 'exhale'); say(w); }
    } else {
      const st = A.stage(), n = S.scan.length, i = Math.min(n - 1, Math.floor(zen.t / zen.dur * n));
      if (i !== zen.seg) {
        zen.seg = i; const [text, regions] = S.scan[i], map = {};
        regions.forEach(r => { map[r] = 1; });
        st.highlight(map); $('#zline').textContent = T(text); A.play('tick'); say(T(text));
      }
      st.uniforms.uPulse.value = .25 + .55 * soft;
      st.view = Object.assign({}, zen.base, { yaw: zen.base.yaw + Math.sin(zen.t / 14) * .18 });
      st.render();
    }
    const left = Math.max(0, Math.ceil(zen.dur - zen.t));
    $('#ztime').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('#zbar').style.width = Math.min(100, zen.t / zen.dur * 100) + '%';
    if (left <= 0) return zenDone();
    zen.raf = requestAnimationFrame(zenTick);
  }
  function zenCleanup() {
    cancelAnimationFrame(zen.raf); stopAmbient(); hush(); A.wake(false);
    const st = A.stage();
    if (st && zen.hot) { st.uniforms.cHot.value.copy(zen.hot); st.highlight({}); }
  }
  function zenDone() {
    const first = !db.history.some(h => day(h.t) === new Date().toDateString());
    db.history.push({ t: Date.now(), part: null, ids: [], name: T(S.modes[zen.mode][0]), result: 'relax' }); Store.save();
    zenCleanup(); zen = null; A.play('done');
    $('#zen').innerHTML = `<div class="stage result"><h1>${T(S.finished)}</h1>${set.simple ? '' : plantCard() + (first ? `<p>${T(S.grew)}</p>` : '')}<button class="primary" data-z="close">${T(S.ok)}</button></div>`;
  }
  function closeZen() {
    if (zen) { zenCleanup(); zen = null; }
    $('#zen').hidden = true; $('#zen').innerHTML = ''; document.body.style.overflow = ''; A.render();
  }

  /* ---------- 簡單模式 ---------- */
  function viewSimple() {
    return `<h1>${T(S.hi)}</h1>
      <div class="bigrows">${S.big.map((b, i) => `<button class="card bigrow" data-big="${i}" style="--n:${i}">${A.thumb(b[2][0])}<h2>${T(b[1])}</h2></button>`).join('')}
      <button class="card bigrow" data-bigrelax style="--n:4"><svg viewBox="0 0 48 48" aria-hidden="true">${ICONS.breath}</svg><h2>${T(S.relax)}</h2></button></div>
      <p class="safety">${T(UI.safety)}</p><button class="ghost family" data-leave>${T(S.family)}</button>`;
  }

  /* ---------- 問年齡：65 歲以上換成簡單版 ---------- */
  function askAge(done) {
    let box = $('#age');
    if (box) box.remove();
    box = document.createElement('div');
    box.id = 'age'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    document.body.appendChild(box);
    const read = text => { const was = set.voice; set.voice = true; say(text); set.voice = was; };
    const end = () => { hush(); box.remove(); if (done) done(); };
    let text = `${T(S.ageQ)}${S.ages.map(a => T(a[1])).join('、')}`;
    const page = (title, sub, buttons) => `<div class="agein"><img src="apple-touch-icon.png" alt=""><h1>${title}</h1><p>${sub}</p>${buttons}<button class="hear" data-hear>🔊 ${T(S.readMe)}</button></div>`;
    box.innerHTML = page(T(S.ageQ), T(S.ageSub), S.ages.map(([k, l]) => `<button class="agebtn" data-age="${k}">${T(l)}</button>`).join(''));
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.hear !== undefined) read(text);
      else if (b.dataset.age) {
        set.age = b.dataset.age; Store.save();
        if (set.age !== 'senior') { if (set.simple) setSimple(false); end(); return; }
        setSimple(true);
        text = `${T(S.elderT)}。${T(S.elderB)}`;
        box.innerHTML = page(T(S.elderT), T(S.elderB), `<button class="agebtn main" data-ok>${T(S.elderOk)}</button><button class="agebtn" data-no>${T(S.elderNo)}</button>`);
        say(text);
      } else if (b.dataset.ok !== undefined) end();
      else if (b.dataset.no !== undefined) { setSimple(false); end(); }
    };
  }
  function setSimple(on) {
    if (!!set.simple === on) return;
    set.simple = on;
    if (on) { set.sizeBefore = set.size; set.size = 4; set.voiceBefore = set.voice; set.voice = true; }
    else { if (set.sizeBefore !== undefined) set.size = set.sizeBefore; set.voice = !!set.voiceBefore; }
    Store.save(); A.goHome();
  }
  const settingsHTML = () => `<button class="card" data-ageask><span class="grow"><h3>${T(S.ageRow)}</h3><span class="small sub">${set.age ? T(S.ages.find(a => a[0] === set.age)[1]) : ''}</span></span><em class="go" aria-hidden="true">›</em></button>
    <button class="card" data-simple="1"><span class="grow"><h3>${T(S.simple)}</h3><span class="small sub">${T(S.simpleSub)}</span></span><em class="go" aria-hidden="true">›</em></button>
    <button class="toggle" data-toggle="voice" aria-pressed="${!!set.voice}"><span>${T(S.voice)}</span><em aria-hidden="true"></em></button>`;

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-mode],[data-len],[data-amb],[data-begin],[data-z],[data-combo],[data-edit],[data-big],[data-bigrelax],[data-simple],[data-ageask],[data-leave]');
    if (!el || el.disabled) return;
    const d = el.dataset, p = prefs();
    if (d.mode || d.len || d.amb) {
      if (d.mode) p.mode = d.mode; if (d.len) p.min = +d.len; if (d.amb) p.amb = d.amb;
      Store.save(); A.render();
    } else if (d.begin !== undefined) beginRelax(p.mode, p.min);
    else if (d.z === 'pause') {
      zen.paused = !zen.paused; el.textContent = T(zen.paused ? S.resume : S.pause);
      if (zen.paused) { stopAmbient(); hush(); } else ambient(p.amb);
    } else if (d.z) closeZen();
    else if (d.combo !== undefined) { const c = combos()[+d.combo]; A.openRoutine(esc(c.name), c.ids, null, null); }
    else if (d.edit !== undefined) editCombo(d.edit === 'new' ? 'new' : +d.edit);
    else if (d.big !== undefined) { const b = S.big[+d.big]; A.startRun(A.steps(b[2]), b[2], b[0], T(b[1])); }
    else if (d.bigrelax !== undefined) beginRelax('breath', 3);
    else if (d.simple !== undefined) setSimple(d.simple === '1');
    else if (d.ageask !== undefined) askAge(() => A.render());
    else if (d.leave !== undefined) { if (el.dataset.sure) setSimple(false); else { el.dataset.sure = 1; el.textContent = T(S.familySure); } }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && zen && !zen.paused) document.querySelector('[data-z=pause]').click(); });

  return { S, say, hush, scale, plantCard, plantSVG, trendCard, stats, combosHTML, editCombo, viewRelax, viewSimple, askAge, settingsHTML, stopAmbient, isZen: () => !!zen };
};
