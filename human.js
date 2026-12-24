/* 3D 人物：蒙皮網格、姿勢解算（含手腳 IK）、肌肉亮起、舞台與鏡頭。座標單位公尺；+x=本人左側，+z=面向前方。 */
(function () {
  const T3 = window.THREE;
  const B = window.BODY;
  const V = (x, y, z) => new T3.Vector3(x, y, z);
  const A = a => V(a[0], a[1], a[2]);
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;

  const NAMES = B.bones;
  const REST = {};
  NAMES.forEach(n => { REST[n] = A(B.joints[n]); });

  const meshes = {};
  function meshOf(g) {
    if (meshes[g]) return meshes[g];
    const d = B[g];
    const positions = Float32Array.from(new Int16Array(bytes(d.pos)), v => v / 10000);
    const part = Float32Array.from(new Uint8Array(bytes(d.part)));
    const count = part.length;
    const base = new T3.BufferGeometry();
    base.setIndex(new T3.BufferAttribute(new Uint16Array(bytes(d.idx)), 1));
    base.setAttribute('position', new T3.BufferAttribute(positions, 3));
    base.setAttribute('skinIndex', new T3.Uint16BufferAttribute(Uint16Array.from(new Uint8Array(bytes(d.skin))), 4));
    base.setAttribute('skinWeight', new T3.BufferAttribute(Float32Array.from(new Uint8Array(bytes(d.weight)), v => v / 255), 4));
    base.setAttribute('aPart', new T3.BufferAttribute(part, 1));
    base.computeVertexNormals();
    return (meshes[g] = { base, positions, part, count, normals: base.getAttribute('normal').array });
  }

  /* ---------- 肌肉區域（靜止姿勢座標）：[起, 迄, 半徑, 部位, 朝向] ---------- */
  const REG = {};
  const both = (name, a, b, r, p, face) => {
    REG[name + 'L'] = [[a, b, r, p, face]];
    REG[name + 'R'] = [[[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], r, p, face]];
  };
  const along = (j1, j2, t0, t1) => {
    const a = B.joints[j1], b = B.joints[j2];
    return [t0, t1].map(t => a.map((v, i) => v + (b[i] - v) * t));
  };
  both('neck', [.03, 1.50, -.01], [.135, 1.415, -.02], .052, 0, 0);
  both('delt', [.165, 1.39, 0], [.20, 1.32, -.01], .070, -1, 0);
  both('chest', [.035, 1.31, .08], [.14, 1.335, .07], .065, 0, 1);
  both('flank', [.13, 1.27, 0], [.115, 1.04, 0], .060, 0, 0);
  both('hipfront', [.075, .99, .08], [.095, .85, .08], .055, -1, 1);
  both('glute', [.062, .96, -.09], [.08, .89, -.09], .085, -1, -1);
  [['upperarm', 'uarm', 'farm', .15, .9, 0], ['forearm', 'farm', 'hand', .05, .8, 0]].forEach(([n, j1, j2, t0, t1, f]) => {
    ['L', 'R'].forEach(s => { const [a, b] = along(j1 + s, j2 + s, t0, t1); REG[n + s] = [[a, b, .06, 2, f]]; });
  });
  [['thigh', 'thigh', 'shin', .15, .9, 1], ['ham', 'thigh', 'shin', .15, .9, -1], ['calf', 'shin', 'foot', .08, .7, -1], ['shinf', 'shin', 'foot', .2, .95, 1]].forEach(([n, j1, j2, t0, t1, f]) => {
    ['L', 'R'].forEach(s => { const [a, b] = along(j1 + s, j2 + s, t0, t1); REG[n + s] = [[a, b, .085, 1, f]]; });
  });
  REG.neckback = [[[0, 1.53, -.05], [0, 1.42, -.07], .055, 0, -1]];
  REG.upperback = [[[-.09, 1.31, -.09], [.09, 1.31, -.09], .085, 0, -1]];
  REG.lowerback = [[[-.05, 1.07, -.08], [.05, 1.07, -.08], .085, 0, -1]];
  REG.abdomen = [[[0, 1.19, .08], [0, 1.02, .08], .08, 0, 1]];

  function segDist(px, py, pz, a, b) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
    let t = ((px - a[0]) * bx + (py - a[1]) * by + (pz - a[2]) * bz) / (bx * bx + by * by + bz * bz || 1);
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - a[0] - bx * t, py - a[1] - by * t, pz - a[2] - bz * t);
  }
  function paint(arr, map, M) { // map: { 區域名: 強度 }
    const { positions, normals, part, count } = M;
    arr.fill(0);
    for (const name in map) {
      (REG[name] || []).forEach(([a, b, r, p, face]) => {
        for (let i = 0; i < count; i++) {
          if (p >= 0 && part[i] !== p) continue;
          const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
          const d = segDist(x, y, z, a, b) / r;
          if (d > 1.2) continue;
          let w = Math.min(1, (1.2 - d) / .55);
          if (face) w *= Math.max(0, Math.min(1, normals[i * 3 + 2] * face * 2.2 + .5));
          arr[i] = Math.max(arr[i], w * map[name]);
        }
      });
    }
  }

  /* ---------- 材質：依靜止座標上色，邊緣俐落 ---------- */
  const lin = h => new T3.Color(h).convertSRGBToLinear();
  function bodyMaterial(uniforms) {
    const m = new T3.MeshStandardMaterial({ roughness: .68, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = 'attribute float aPart;attribute float aHot;varying vec3 vRest;varying vec3 vNr;varying float vArm;varying float vHot;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;vNr=normal;vArm=step(1.5,aPart);vHot=aHot;');
      sh.fragmentShader = CLOTH_HEAD + sh.fragmentShader.replace('#include <color_fragment>', `
          ${CLOTH}
          c=mix(c,cHot,clamp(vHot*uPulse,0.,1.));
          diffuseColor.rgb=c;`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cHot*vHot*uPulse*.12;');
    };
    return m;
  }
  const CLOTH_HEAD = 'uniform vec3 cSkin,cTop,cShorts,cBand,cHair,cShoe,cHot,cTrim,cSleeve;uniform float uPulse,uFemale;varying vec3 vRest;varying vec3 vNr;varying float vArm;varying float vHot;\n';
  /* 運動服：女生運動背心＋緊身長褲，男生短袖＋運動短褲；側邊線條與球鞋 */
  const CLOTH = `
    vec3 p=vRest; vec3 c=cSkin; float ax=abs(p.x); bool fem=uFemale>.5; bool arm=vArm>.5;
    float side=step(.90,abs(vNr.x))*step(0.,vNr.x*p.x);
    if(fem){
      if(!arm){
        float neck=1.39-.045*exp(-ax*ax/.0035)*step(0.,p.z);
        float strap=p.y>1.27?.122-(p.y-1.27)*.30:.30;
        if(p.z<0.&&p.y>1.27)strap=.112-(p.y-1.27)*.55;
        if(p.y>1.165&&p.y<neck&&ax<strap){ c=cTop; if(p.y<1.192)c=cTrim; }
      }
    }else{
      /* 領口是繞著脖子的圓，袖子是從領口斜到腋下的拉格蘭線 */
      float ring=length(vec2(p.x,p.z+.012));
      bool torso=p.y>.975&&(p.y<1.395||(p.y<1.475&&ring>.070));
      float seam=ax-(.052+(1.47-p.y)*.62);
      bool sleeve=p.y>1.255&&seam>0.;
      if(arm){ if(p.y>1.255){ c=cSleeve; if(p.y<1.272)c=cTrim; } }
      else if(torso){ c=sleeve?cSleeve:cTop; if(p.y>1.255&&abs(seam)<.0045)c=cTrim; if(p.y<.992)c=cSleeve; }
      if(!arm&&p.y>1.36&&p.y<1.48&&ring>.070&&ring<.083)c=cSleeve;
    }
    if(!arm){
      float hairline=clamp(1.585+(p.z+.03)*1.15,fem?1.555:1.578,1.695);
      bool ear=!fem&&ax>.074&&p.y<1.655&&p.z>-.03;
      if(p.y>1.52&&p.y>hairline&&!ear)c=cHair;
      float low=fem?.135:.56;
      if(p.y>low&&p.y<=(fem?1.0:.975)){ c=cShorts; if(side>.5&&p.y<.93&&(fem||p.y>.58))c=cTrim; }
      if(fem&&p.y>.968&&p.y<=1.0)c=cBand;
      if(!fem&&p.y>.945&&p.y<=.975)c=cBand;
      if(p.y<.165&&p.y>=.108)c=cShoe;
      if(p.y<.108){ c=cShoe; if(side>.5&&p.y>.035&&p.y<.062)c=cTrim; if(p.y<.026)c=cBand; }
      if(p.y>.150&&p.y<.165)c=cTrim;
    }`;

  const HEAD = NAMES.indexOf('head');
  /* 黏土公仔：沿法線加厚 */
  function puffed(M) {
    if (M.puff) return M.puff;
    const out = M.positions.slice();
    for (let i = 0; i < M.count; i++) {
      const y = M.positions[i * 3 + 1];
      const k = y > 1.52 ? .002 : y < .12 ? .012 : .0095;
      for (let j = 0; j < 3; j++) out[i * 3 + j] += M.normals[i * 3 + j] * k;
    }
    return (M.puff = out);
  }
  function clayMaterial(u) {
    const m = bodyMaterial(u);
    m.roughness = .92;
    return m;
  }
  function toonMaterial(u) {
    const ramp = new T3.DataTexture(new Uint8Array([150, 150, 150, 255, 255, 255, 255, 255]), 2, 1);
    ramp.needsUpdate = true;
    const m = new T3.MeshToonMaterial({ gradientMap: ramp });
    m.onBeforeCompile = bodyMaterial(u).onBeforeCompile;
    return m;
  }
  function outlineMaterial() {
    const m = new T3.MeshBasicMaterial({ color: lin('#1f2430'), side: T3.BackSide });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.0068;'); };
    return m;
  }
  /* 光感人體：半透明外層＋邊緣光，拉到的肌肉在裡面發亮 */
  function glowMaterial(u) {
    const m = new T3.MeshStandardMaterial({ roughness: .3, metalness: .05, transparent: true });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'attribute float aPart;attribute float aHot;attribute float aFiber;varying vec3 vRest;varying vec3 vNr;varying float vArm;varying float vHot;varying float vFib;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;vNr=normal;vArm=step(1.5,aPart);vHot=aHot;vFib=aFiber;');
      sh.fragmentShader = CLOTH_HEAD + 'varying float vFib;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
          ${CLOTH}
          bool bare=distance(c,cSkin)<.01;
          float edge=smoothstep(.04,.30,vFib)*(1.-smoothstep(.30,.75,vFib));
          if(bare)c=mix(c,vec3(.86,.93,1.),edge*.6);
          c=mix(c,cHot,clamp(vHot*uPulse*1.35,0.,1.));
          diffuseColor.rgb=c;`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.93,.97,1.),fr*.75*(1.-vHot*.7));
          gl_FragColor.rgb+=vec3(.9,.14,.08)*vHot*uPulse*.35;
          gl_FragColor.a=clamp((bare?.62:.88)+fr*.34+vHot*.45,0.,1.);`);
    };
    return m;
  }
  /* 肌肉分界：每個區域各自的權重，邊緣畫淡線 */
  function fibers(M) {
    if (M.fib) return M.fib;
    const out = new Float32Array(M.count), tmp = new Float32Array(M.count);
    Object.keys(REG).forEach(n => { paint(tmp, { [n]: 1 }, M); for (let i = 0; i < M.count; i++) out[i] = Math.max(out[i], tmp[i]); });
    return (M.fib = out);
  }

  /* ---------- 姿勢解算 ---------- */
  const Q = () => new T3.Quaternion();
  const eul = r => Q().setFromEuler(new T3.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'YXZ'));
  const swap = n => n && n.replace(/(L|R)$/, s => s === 'L' ? 'R' : 'L');

  function mirror(sp) {
    const v = a => a && [-a[0], a[1], a[2]];
    const r = a => a && [a[0], -a[1], -a[2]];
    const limb = l => l && { t: v(l.t), at: v(l.at), on: swap(l.on), pole: v(l.pole), dir: v(l.dir) };
    return { root: v(sp.root), rot: r(sp.rot), spine: r(sp.spine), neck: r(sp.neck), head: r(sp.head),
      clavL: v(sp.clavR), clavR: v(sp.clavL), aL: limb(sp.aR), aR: limb(sp.aL), lL: limb(sp.lR), lR: limb(sp.lL) };
  }

  /* 規格 -> 每根骨頭的世界旋轉與位置，再轉成區域旋轉 */
  function solve(sp) {
    const W = {}, P = {};
    const root = sp.root ? A(sp.root) : REST.pelvis.clone();
    const set = (n, q) => {
      W[n] = q;
      const par = B.parent[n];
      P[n] = par ? REST[n].clone().sub(REST[par]).applyQuaternion(W[par]).add(P[par]) : root.clone();
    };
    const sr = sp.spine || [0, 0, 0], half = eul(sr.map(v => v / 2));
    set('pelvis', eul(sp.rot));
    set('spine', W.pelvis.clone().multiply(half));
    set('chest', W.spine.clone().multiply(half));
    set('neck', W.chest.clone().multiply(eul(sp.neck)));
    set('head', W.neck.clone().multiply(eul(sp.head)));

    ['L', 'R'].forEach(s => {
      const sign = s === 'L' ? 1 : -1;
      const off = sp['clav' + s];
      let q = W.chest.clone();
      set('clav' + s, q);
      if (off) {
        const rest = REST['uarm' + s].clone().sub(REST['clav' + s]);
        const to = rest.clone().add(A(off)).normalize();
        q = W.chest.clone().multiply(Q().setFromUnitVectors(rest.normalize(), to));
        W['clav' + s] = q;
      }
      set('uarm' + s, W['clav' + s].clone());
      void sign;
    });

    function limb(spec, a, b, c, parentQ, fallbackPole) {
      const pa = P[a];
      let target;
      if (spec.on) target = A(spec.at || [0, 0, 0]).applyQuaternion(W[spec.on]).add(P[spec.on]);
      else target = A(spec.t);
      const r1 = REST[b].clone().sub(REST[a]), r2 = REST[c].clone().sub(REST[b]);
      const l1 = r1.length(), l2 = r2.length();
      const to = target.clone().sub(pa);
      const d = Math.max(Math.abs(l1 - l2) + .002, Math.min(l1 + l2 - .002, to.length()));
      to.normalize();
      const pole = spec.pole ? A(spec.pole) : fallbackPole.clone();
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
      const elbow = pa.clone().addScaledVector(to, l1 * cos).addScaledVector(pole, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
      const end = pa.clone().addScaledVector(to, d);
      const aim = (q0, rest, dir) => Q().setFromUnitVectors(rest.clone().applyQuaternion(q0).normalize(), dir.clone().normalize()).multiply(q0);
      W[a] = aim(parentQ, r1, elbow.clone().sub(pa));
      set(b, aim(W[a], r2, end.clone().sub(elbow)));
      set(c, W[b].clone());
    }

    ['L', 'R'].forEach(s => {
      const x = s === 'L' ? 1 : -1;
      set('thigh' + s, W.pelvis.clone());
      const spec = sp['l' + s] || { t: [x * .115, .085, -.015] };
      limb(spec, 'thigh' + s, 'shin' + s, 'foot' + s, W.pelvis, V(0, 0, 1).applyQuaternion(W.pelvis));
      const toe = V(x * .008, -.052, .135);
      const dir = spec.dir ? A(spec.dir) : V(x * .06, -.36, .93).applyQuaternion(eul([0, (sp.rot || [0, 0, 0])[1], 0]));
      W['foot' + s] = Q().setFromUnitVectors(toe.normalize(), dir.normalize());
    });

    const arms = ['R', 'L'];
    if (sp.aR && sp.aR.on && /L$/.test(sp.aR.on) && /^(farm|hand|uarm)/.test(sp.aR.on)) arms.reverse();
    arms.forEach(s => {
      const x = s === 'L' ? 1 : -1;
      const spec = sp['a' + s] || { on: 'chest', at: [x * .34, -.34, .03] };
      limb(spec, 'uarm' + s, 'farm' + s, 'hand' + s, W['clav' + s], V(x * .25, 0, -1).applyQuaternion(W.chest));
      if (spec.dir) {
        const rest = REST['hand' + s].clone().sub(REST['farm' + s]).normalize();
        W['hand' + s] = Q().setFromUnitVectors(rest.clone().applyQuaternion(W['farm' + s]).normalize(), A(spec.dir).normalize()).multiply(W['farm' + s]);
      }
    });

    const quats = NAMES.map(n => {
      const par = B.parent[n];
      return par ? W[par].clone().invert().multiply(W[n]) : W[n].clone();
    });
    return { root, q: quats };
  }

  const REST_FRAME = { root: REST.pelvis.clone(), q: NAMES.map(() => Q()) };
  function blend(a, b, t) {
    return { root: a.root.clone().lerp(b.root, t), q: a.q.map((q, i) => q.clone().slerp(b.q[i], t)) };
  }

  /* ---------- 舞台 ---------- */
  function shadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(40,52,44,.34)'); gr.addColorStop(1, 'rgba(40,52,44,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new T3.CanvasTexture(c);
  }

  class Stage {
    constructor(opts) {
      this.r = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!(opts && opts.snap) });
      const kind = this.kind = (opts && opts.kind) || 'clay';
      const gender = this.gender = (opts && opts.gender) || 'f';
      const M = this.M = meshOf(gender);
      this.r.outputEncoding = T3.sRGBEncoding;
      this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.canvas = this.r.domElement;
      this.scene = new T3.Scene();
      this.cam = new T3.PerspectiveCamera(24, 1, .1, 30);
      this.scene.add(new T3.HemisphereLight(0xffffff, 0xb9a794, .72));
      const key = new T3.DirectionalLight(0xfff1e2, .62); key.position.set(1.6, 2.6, 2.4); this.scene.add(key);
      const fill = new T3.DirectionalLight(0xdbe8ff, .2); fill.position.set(-2.2, 1, 1.4); this.scene.add(fill);
      const rim = new T3.DirectionalLight(0xffffff, .38); rim.position.set(-.8, 2, -2.6); this.scene.add(rim);

      const PAL = { // 膚、上衣、下身、腰帶、髮、鞋、拉伸、線條
        clay: ['#f4bc98', '#ff8a65', '#3f4d7a', '#2f3a5e', '#5a3a2c', '#fff6ea', '#ff3b2f', '#fff1dc'],
        glow: ['#8fa8e8', '#5b5fd6', '#333c8f', '#232a6b', '#4a4fb0', '#e9eeff', '#ff4a32', '#7fe0ff'],
        toon: ['#ffcfa8', '#ffc93c', '#24806c', '#186052', '#2b2430', '#ffffff', '#ff4d5e', '#ffffff']
      }[kind].slice();
      let sleeve = PAL[1];
      if (gender === 'm') { // 上衣、下身、腰帶、線條、袖子
        const m = { clay: ['#f4efe6', '#35415e', '#27304a', '#ff7350', '#3f66b0'], glow: ['#7f95e6', '#2b3276', '#1f2560', '#7fe0ff', '#3c3fa6'], toon: ['#ffffff', '#2c3550', '#1b2136', '#ff5a4f', '#3d7df0'] }[kind];
        PAL[1] = m[0]; PAL[2] = m[1]; PAL[3] = m[2]; PAL[7] = m[3]; sleeve = m[4];
      }
      this.uniforms = { uPulse: { value: .8 }, uFemale: { value: gender === 'f' ? 1 : 0 } };
      this.uniforms.cSleeve = { value: lin(sleeve) };
      ['cSkin', 'cTop', 'cShorts', 'cBand', 'cHair', 'cShoe', 'cHot', 'cTrim'].forEach((k, i) => { this.uniforms[k] = { value: lin(PAL[i]) }; });
      if (kind === 'toon') this.scene.children.forEach(l => { l.intensity *= .9; });
      const geo = new T3.BufferGeometry();
      geo.setIndex(M.base.getIndex());
      for (const k in M.base.attributes) geo.setAttribute(k, M.base.attributes[k]);
      if (kind === 'clay') geo.setAttribute('position', new T3.BufferAttribute(puffed(M), 3));
      if (kind === 'glow') geo.setAttribute('aFiber', new T3.BufferAttribute(fibers(M), 1));
      this.hot = new T3.BufferAttribute(new Float32Array(M.count), 1);
      geo.setAttribute('aHot', this.hot);

      this.mesh = new T3.SkinnedMesh(geo, (kind === 'clay' ? clayMaterial : kind === 'glow' ? glowMaterial : toonMaterial)(this.uniforms));
      this.mesh.frustumCulled = false;
      this.bones = NAMES.map(() => new T3.Bone());
      NAMES.forEach((n, i) => {
        const par = B.parent[n];
        this.bones[i].position.copy(par ? REST[n].clone().sub(REST[par]) : REST[n]);
        if (par) this.bones[NAMES.indexOf(par)].add(this.bones[i]);
      });
      this.mesh.add(this.bones[0]);
      this.mesh.updateMatrixWorld(true);
      this.mesh.bind(new T3.Skeleton(this.bones));
      if (kind === 'toon') {
        const o = new T3.SkinnedMesh(geo, outlineMaterial()); o.frustumCulled = false;
        this.mesh.add(o); o.bind(this.mesh.skeleton, this.mesh.bindMatrix);
      }
      const head = this.bones[HEAD];
      if (kind === 'clay') head.scale.setScalar(1.42);
      if (kind !== 'glow') this.face(head);

      this.turn = new T3.Group();   // 轉身用
      this.model = new T3.Group();
      this.model.add(this.mesh); this.turn.add(this.model); this.scene.add(this.turn);
      this.shadow = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
      this.shadow.rotation.x = -Math.PI / 2;
      this.model.add(this.shadow);
      this.props = new T3.Group(); this.model.add(this.props);
      this.view = { yaw: 0, target: V(0, .9, 0), dist: 4.4, el: .04 };
    }
    face(head) {
      const ink = new T3.MeshBasicMaterial({ color: lin(this.kind === 'clay' ? '#3b2620' : '#1f2430') });
      const put = (mesh, x, y, z) => { mesh.position.set(x, y - REST.head.y, z - REST.head.z); head.add(mesh); return mesh; };
      const front = this.kind === 'clay' ? .1035 : .099;
      [-.030, .030].forEach(x => {
        const eye = put(new T3.Mesh(new T3.SphereGeometry(.0105, 16, 12), ink), x, 1.636, front - .004);
        eye.scale.set(.85, 1.15, .5);
        if (this.kind === 'clay') {
          put(new T3.Mesh(new T3.SphereGeometry(.0032, 8, 8), new T3.MeshBasicMaterial({ color: 0xffffff })), x + .0035, 1.641, front + .003);
          const blush = put(new T3.Mesh(new T3.CircleGeometry(.015, 20), new T3.MeshBasicMaterial({ color: lin('#ff7d72'), transparent: true, opacity: .5 })), x * 1.75, 1.609, .0925);
          blush.rotation.y = x * 11; blush.scale.y = .62;
        }
      });
      const mouth = put(new T3.Mesh(new T3.TorusGeometry(.015, .0028, 8, 18, Math.PI * .75), ink), 0, 1.601, this.kind === 'clay' ? .101 : .0975);
      mouth.rotation.z = Math.PI * 1.125;
    }
    pose(frame) {
      this.bones[0].position.copy(frame.root);
      this.bones.forEach((b, i) => b.quaternion.copy(frame.q[i]));
    }
    highlight(map) { paint(this.hot.array, map || {}, this.M); this.hot.needsUpdate = true; }
    dispose() { this.canvas.remove(); this.r.dispose(); this.r.forceContextLoss(); }
    setProp(name) {
      this.props.clear();
      const mat = new T3.MeshStandardMaterial({ color: lin('#b9b2a2'), roughness: .9 });
      const box = (w, h, d, x, y, z, m) => { const b = new T3.Mesh(new T3.BoxGeometry(w, h, d), m || mat); b.position.set(x, y, z); this.props.add(b); };
      if (name === 'chair') {
        box(.46, .04, .42, 0, .455, -.04);
        [[-.2, -.22], [.2, -.22], [-.2, .14], [.2, .14]].forEach(([x, z]) => box(.035, .44, .035, x, .22, z));
        box(.035, .48, .035, -.2, .71, -.23); box(.035, .48, .035, .2, .71, -.23); box(.44, .1, .03, 0, .9, -.23);
      } else if (name === 'mat') {
        box(.66, .012, 1.9, 0, -.006, .05, new T3.MeshStandardMaterial({ color: lin('#c3d0c4'), roughness: 1 }));
      } else if (name && name.wall !== undefined) {
        box(.9, 1.75, .04, 0, .875, name.wall, new T3.MeshStandardMaterial({ color: lin('#d5d0c4'), roughness: 1, transparent: true, opacity: .75 }));
      } else if (name && name.pole !== undefined) {
        box(.035, 1.15, .035, name.pole, .575, name.z || 0); box(.16, .03, .16, name.pole, .015, name.z || 0);
      }
    }
    size(w, h) {
      if (w === this.w && h === this.h) return;
      this.w = w; this.h = h;
      this.r.setSize(w, h, false);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    }
    attach(el) {
      if (this.canvas.parentNode !== el) el.prepend(this.canvas);
      this.size(el.clientWidth || 300, el.clientHeight || 400);
    }
    /* 讓一組姿勢在指定角度下完整入鏡 */
    frame(frames, yaw, el) {
      const box = new T3.Box3(), p = V(0, 0, 0);
      const q = Q().setFromAxisAngle(V(0, 1, 0), yaw);
      const keep = this.turn.rotation.y; this.turn.rotation.y = 0; this.turn.position.set(0, 0, 0); this.model.position.set(0, 0, 0);
      frames.forEach(f => {
        this.pose(f); this.scene.updateMatrixWorld(true);
        this.bones.forEach(b => { b.getWorldPosition(p); box.expandByPoint(p); });
        const h = this.bones[NAMES.indexOf('head')];
        box.expandByPoint(V(0, this.kind === 'clay' ? .2 : .19, 0).applyMatrix4(h.matrixWorld));
      });
      this.turn.rotation.y = keep;
      box.expandByScalar(.09); box.min.y = Math.max(box.min.y, -.03);
      const c = box.getCenter(V(0, 0, 0));
      let w = 0, d = 0;
      for (let i = 0; i < 8; i++) {
        const k = V(i & 1 ? box.max.x : box.min.x, c.y, i & 4 ? box.max.z : box.min.z).sub(c).applyQuaternion(q);
        w = Math.max(w, Math.abs(k.x)); d = Math.max(d, Math.abs(k.z));
      }
      const tan = Math.tan(this.cam.fov * Math.PI / 360);
      const h = (box.max.y - box.min.y) / 2;
      const dist = Math.max(h / tan, w / (tan * this.cam.aspect)) * 1.04 + d * .6;
      this.shadow.scale.set(Math.max(.7, (box.max.x - box.min.x) * 1.2), Math.max(.6, (box.max.z - box.min.z) * 1.2), 1);
      this.shadow.position.set(c.x, .004, c.z);
      return { yaw, target: c, dist, el: el === undefined ? .08 : el };
    }
    render() {
      const v = this.view;
      // 以目標點為軸心轉動人物
      this.turn.position.set(v.target.x, 0, v.target.z);
      this.model.position.set(-v.target.x, 0, -v.target.z);
      this.turn.rotation.y = v.yaw;
      this.cam.position.set(v.target.x, v.target.y + Math.sin(v.el) * v.dist, v.target.z + Math.cos(v.el) * v.dist);
      this.cam.lookAt(v.target);
      this.r.render(this.scene, this.cam);
    }
    /* 靜止座標的點 -> 畫面座標（僅用於靜止姿勢的人體圖） */
    project(point, normal) {
      this.scene.updateMatrixWorld(true);
      const p = A(point).applyMatrix4(this.model.matrixWorld);
      const n = A(normal).applyQuaternion(this.turn.quaternion);
      const facing = n.dot(this.cam.position.clone().sub(p).normalize());
      p.project(this.cam);
      return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, facing };
    }
    pick(x, y) {
      const ray = new T3.Raycaster();
      this.scene.updateMatrixWorld(true);
      ray.setFromCamera(new T3.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam);
      const hit = ray.intersectObject(this.mesh, false)[0];
      if (!hit) return null;
      const i = hit.face.a;
      const P = this.M.positions;
      return [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    }
  }

  window.Human = { Stage, solve, mirror, blend, REST_FRAME };
})();
