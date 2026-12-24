/* 內容：伸展動作、部位、情境包、介面文字。加語言＝在每個物件多一個鍵。 */
(function () {
  const t = (zh, en) => ({ zh, en });

  /* 姿勢規格（公尺）。+x=本人左側、+z=前方。單側動作以「伸展右側」撰寫，左側自動鏡射。
     手腳給目標點（或黏在某根骨頭上）與手肘／膝蓋朝向；軀幹給 [前傾, 轉身, 側彎]。 */
  const N = { aL:{ t:[.29,.86,.03] }, aR:{ t:[-.29,.86,.03] }, lL:{ t:[.115,.085,-.015] }, lR:{ t:[-.115,.085,-.015] } };
  const p = (...o) => Object.assign({}, N, ...o);
  const on = (bone, at, pole, dir) => ({ on:bone, at, pole, dir });
  const to = (tg, pole, dir) => ({ t:tg, pole, dir });
  const sit = { root:[0,.555,-.04], lL:to([.12,.085,.40],[.1,0,1]), lR:to([-.12,.085,.40],[-.1,0,1]),
    aL:to([.14,.60,.24],[1,0,-.6]), aR:to([-.14,.60,.24],[-1,0,-.6]) };
  const table = { root:[0,.52,-.24], rot:[1.45,0,0], neck:[-.25,0,0], head:[-.35,0,0],
    aL:to([.17,.05,.24],[.3,0,-1],[0,-.2,1]), aR:to([-.17,.05,.24],[-.3,0,-1],[0,-.2,1]),
    lL:to([.11,.06,-.66],[0,-1,.6],[0,-.1,-1]), lR:to([-.11,.06,-.66],[0,-1,.6],[0,-.1,-1]) };
  const lie = { root:[0,.115,0], rot:[-1.5708,0,0], head:[.12,0,0],
    aL:to([.29,.05,.02],[1,0,0]), aR:to([-.29,.05,.02],[-1,0,0]),
    lL:to([.11,.09,.83],[0,1,0],[0,.9,.4]), lR:to([-.11,.09,.83],[0,1,0],[0,.9,.4]) };
  const sh = (y, z) => ({ clavL:[0,y,z], clavR:[0,y,z] });
  const R = Math.PI / 180;

  const X = {
    neck_side: { az:8, sides:true, sec:20, name:t('側頸伸展','Side neck stretch'),
      tip:t('手輕放在頭上，讓耳朵靠向肩膀，不要用力拉。','Rest your hand on your head and let your ear drop toward your shoulder. No pulling.'),
      frames:[p(), p({ neck:[0,0,-.30], head:[0,0,-.32], aL:on('head',[-.07,.20,.01],[1,.5,.1],[-1,-.45,0]), aR:to([-.40,.90,.02],[-.3,0,-1]) })],
      hot:['neckR'] },
    chin_tuck: { az:-78, rep:5, sec:30, name:t('下巴內收','Chin tuck'),
      tip:t('下巴水平往後收，像做出雙下巴，停一下再放鬆。','Glide your chin straight back, pause, then relax.'),
      frames:[p({ neck:[.42,0,0], head:[-.40,0,0] }), p({ neck:[-.14,0,0], head:[.17,0,0] })], hot:['neckback'] },
    neck_fwd: { az:-62, sec:20, name:t('後頸伸展','Back of neck stretch'),
      tip:t('雙手扶後腦，只用手的重量，讓頭慢慢往前低。','Hands behind your head. Let their weight ease your head forward.'),
      frames:[p(), p({ neck:[.42,0,0], head:[.42,0,0], aL:on('head',[.045,.13,-.105],[1,-.1,.55],[-1,.2,0]), aR:on('head',[-.045,.13,-.105],[-1,-.1,.55],[1,.2,0]) })],
      hot:['neckback'] },
    shoulder_cross: { az:16, sides:true, sec:20, name:t('肩膀橫抱','Cross-body shoulder'),
      tip:t('手臂橫過胸前，另一手輕輕抱住，肩膀放低。','Bring your arm across your chest, hold it gently, keep shoulders low.'),
      frames:[p(), p({ aR:on('chest',[.30,.10,.23],[0,-.6,.8]), aL:on('chest',[-.03,.07,.27],[1,-1,0],[-.4,1,0]) })],
      hot:['deltR'] },
    shoulder_roll: { az:32, rep:6, sec:30, loop:true, name:t('肩膀繞圈','Shoulder rolls'),
      tip:t('肩膀往上、往後、往下慢慢畫圈。','Slowly circle your shoulders up, back and down.'),
      frames:[p(sh(0,.045)), p(sh(.085,0), { aL:to([.29,.93,.03]), aR:to([-.29,.93,.03]) }), p(sh(.01,-.065)), p(sh(-.03,0))],
      hot:['neckL','neckR','deltL','deltR'] },
    chest_open: { az:-68, sec:20, name:t('擴胸伸展','Chest opener'),
      tip:t('雙手在背後相扣，肩胛往中間夾，胸口打開。','Clasp your hands behind you, draw shoulder blades together, open your chest.'),
      frames:[p({ aL:to([.04,.90,-.20],[1,0,-.5]), aR:to([-.04,.90,-.20],[-1,0,-.5]) }),
        p(sh(0,-.05), { spine:[-.17,0,0], head:[-.1,0,0], aL:to([.03,1.02,-.37],[1,.2,-.2]), aR:to([-.03,1.02,-.37],[-1,.2,-.2]) })],
      hot:['chestL','chestR'] },
    upper_reach: { az:-68, sec:20, name:t('上背前推','Upper back reach'),
      tip:t('雙手向前推，背拱圓，感覺肩胛被撐開。','Reach forward and round your upper back.'),
      frames:[p({ aL:to([.05,1.28,.46],[1,-.4,0]), aR:to([-.05,1.28,.46],[-1,-.4,0]) }),
        p(sh(0,.07), { root:[0,.92,-.06], spine:[.55,0,0], neck:[.15,0,0], head:[.15,0,0], aL:to([.03,1.18,.70],[1,-.3,0]), aR:to([-.03,1.18,.70],[-1,-.3,0]) })],
      hot:['upperback'] },
    triceps: { az:-34, sides:true, sec:20, name:t('手臂後側伸展','Triceps stretch'),
      tip:t('手肘朝天，手掌往背後放，另一手輕扶手肘。','Point your elbow up, hand down your back. Guide the elbow gently.'),
      frames:[p({ aR:to([-.26,1.72,0],[-1,0,.3]) }), p({ clavR:[0,.065,0], clavL:[0,.04,0], neck:[.2,0,0], head:[.2,0,0], aR:on('chest',[-.035,.235,-.125],[-.25,1,-.05],[.3,-1,0]), aL:on('uarmR',[-.092,-.235,.035],[.25,1,.45]) })],
      hot:['upperarmR'] },
    wrist_up: { az:-72, sides:true, sec:15, name:t('前臂內側伸展','Wrist flexor stretch'),
      tip:t('手臂伸直、掌心朝前，另一手輕輕把手指往身體拉。','Arm straight, palm forward. Gently draw your fingers back.'),
      frames:[p({ aR:to([-.17,1.33,.52],[0,-1,0],[0,0,1]), aL:to([.02,1.18,.30],[1,-1,0]) }),
        p({ aR:to([-.17,1.33,.52],[0,-1,0],[0,1,-.15]), aL:to([-.14,1.41,.53],[1,-1,0],[-.6,0,1]) })],
      hot:['forearmR'] },
    wrist_down: { az:-72, sides:true, sec:15, name:t('前臂外側伸展','Wrist extensor stretch'),
      tip:t('手臂伸直、掌心朝下，另一手輕壓手背。','Arm straight, palm down. Gently press the back of your hand.'),
      frames:[p({ aR:to([-.17,1.33,.52],[0,-1,0],[0,0,1]), aL:to([.02,1.18,.30],[1,-1,0]) }),
        p({ aR:to([-.17,1.33,.52],[0,-1,0],[0,-1,-.15]), aL:to([-.13,1.27,.53],[1,-1,0],[-.6,0,1]) })],
      hot:['forearmR'] },
    side_bend: { az:8, sides:true, sec:20, name:t('側腰伸展','Side bend'),
      tip:t('一手舉高，身體往旁邊彎，屁股不要跟著跑。','Raise one arm and lean to the side, keeping your hips still.'),
      frames:[p({ lL:to([.15,.085,0]), lR:to([-.15,.085,0]), aR:to([-.22,1.90,0],[-1,0,0]) }),
        p({ lL:to([.15,.085,0]), lR:to([-.15,.085,0]), spine:[0,0,-.50], neck:[0,0,-.1], aR:on('chest',[-.01,.68,0],[-1,.1,0]), aL:on('pelvis',[.21,-.06,.06],[1,0,-.2]) })],
      hot:['flankR'] },
    back_ext: { az:-80, sec:15, name:t('站姿後仰','Standing back extension'),
      tip:t('雙手扶後腰，胸口朝上，只要小幅度後仰。','Hands on your lower back. Lift your chest and lean back only a little.'),
      frames:[p({ aL:on('pelvis',[.10,.09,-.13],[1,0,-.7]), aR:on('pelvis',[-.10,.09,-.13],[-1,0,-.7]) }),
        p({ root:[0,.945,.04], spine:[-.40,0,0], neck:[-.08,0,0], head:[-.1,0,0], aL:on('pelvis',[.10,.09,-.13],[1,0,-.7]), aR:on('pelvis',[-.10,.09,-.13],[-1,0,-.7]) })],
      hot:['abdomen'] },
    knee_chest: { az:-62, el:.45, sides:true, sec:20, prop:'mat', name:t('單膝抱胸','Knee to chest'),
      tip:t('躺著，把一邊膝蓋抱向胸口，下背放鬆。','Lying down, hug one knee toward your chest and relax your lower back.'),
      frames:[p(lie), p(lie, { lR:to([-.11,.43,.10],[0,.5,-1],[0,.6,.8]), aR:on('shinR',[-.05,-.10,.06],[-1,0,.2]), aL:on('shinR',[.04,-.14,.07],[1,0,.2]) })],
      hot:['lowerback','gluteR'] },
    child: { az:-70, el:.3, sec:30, prop:'mat', name:t('嬰兒式','Child’s pose'),
      tip:t('屁股往腳跟坐，手往前伸，額頭放鬆。','Sit your hips back to your heels, reach forward, rest your forehead.'),
      frames:[p(table), p(table, { root:[0,.23,-.34], rot:[1.42,0,0], spine:[.34,0,0], neck:[-.1,0,0], head:[-.05,0,0],
        aL:to([.17,.04,.66],[1,.2,0],[0,-.1,1]), aR:to([-.17,.04,.66],[-1,.2,0],[0,-.1,1]),
        lL:to([.13,.07,-.40],[.25,-.2,1],[0,-.1,-1]), lR:to([-.13,.07,-.40],[-.25,-.2,1],[0,-.1,-1]) })],
      hot:['upperback','lowerback'] },
    cat_cow: { az:-78, el:.14, rep:8, sec:40, loop:true, prop:'mat', name:t('貓牛式','Cat–cow'),
      tip:t('吐氣拱背低頭，吸氣塌腰抬頭，慢慢交替。','Exhale to round your back, inhale to let it dip. Move slowly.'),
      frames:[p(table, { rot:[1.18,0,0], spine:[.75,0,0], neck:[.25,0,0], head:[.35,0,0] }), p(table),
        p(table, { rot:[1.72,0,0], spine:[-.50,0,0], neck:[-.45,0,0], head:[-.55,0,0] }), p(table)],
      hot:['upperback','lowerback'] },
    figure4: { az:-38, sides:true, sec:20, prop:'chair', name:t('坐姿翹腳伸展','Seated figure four'),
      tip:t('腳踝放到對側膝蓋上，背打直，身體微微前傾。','Ankle on the opposite knee, back long, lean forward slightly.'),
      frames:[p(sit, { lR:to([.10,.64,.30],[-1,.1,.35],[1,-.2,.2]) }),
        p(sit, { rot:[.28,0,0], spine:[.34,0,0], head:[-.2,0,0], lR:to([.10,.64,.30],[-1,.1,.35],[1,-.2,.2]), aR:to([-.21,.66,.28],[-1,.2,-.3]), aL:to([.10,.66,.36],[1,0,-.3]) })],
      hot:['gluteR','hamR'] },
    hip_flexor: { az:-80, sides:true, sec:20, prop:'mat', name:t('半跪髖部伸展','Half-kneeling hip stretch'),
      tip:t('單膝跪地，屁股夾緊，重心慢慢往前。膝下可墊毛巾。','Kneel on one knee, tuck your hips and shift forward. Pad the knee if needed.'),
      frames:[p({ root:[0,.52,-.04], lL:to([.12,.085,.40],[0,.3,1]), lR:to([-.11,.07,-.50],[0,-1,.3],[0,-.3,-1]), aL:on('thighL',[.01,-.30,.11],[1,0,-.6]), aR:on('thighL',[-.08,-.27,.10],[-1,0,-.6]) }),
        p({ root:[0,.45,.12], spine:[-.08,0,0], lL:to([.12,.085,.46],[0,.3,1]), lR:to([-.11,.07,-.50],[0,-1,.3],[0,-.3,-1]), aL:on('thighL',[.01,-.30,.11],[1,0,-.6]), aR:on('thighL',[-.08,-.27,.10],[-1,0,-.6]) })],
      hot:['hipfrontR','thighR'] },
    quad: { az:-70, sides:true, sec:20, prop:{ pole:.56, z:.08 }, name:t('大腿前側伸展','Standing quad stretch'),
      tip:t('手扶穩牆或椅子，抓住腳踝靠向屁股，兩膝併攏。','Hold a wall or chair, draw your heel toward your glutes, knees together.'),
      frames:[p({ root:[.03,.94,0], lL:to([.09,.085,0]), lR:to([-.10,.45,-.30],[0,-.3,1],[0,-1,-.2]), aL:to([.55,1.14,.08],[0,-1,-.3]), aR:on('shinR',[-.02,-.38,0],[-.3,0,-1]) }),
        p({ root:[.03,.94,0], lL:to([.09,.085,0]), lR:to([-.10,.80,-.17],[0,-1,.25],[0,-.3,-1]), aL:to([.55,1.14,.08],[0,-1,-.3]), aR:on('shinR',[-.03,-.37,-.02],[-.3,0,-1]) })],
      hot:['thighR'] },
    hamstring: { az:-80, sides:true, sec:20, name:t('大腿後側伸展','Hamstring stretch'),
      tip:t('腳跟往前點地、膝蓋打直，背保持平，屁股往後坐。','Heel forward, leg long, back flat. Sit your hips back.'),
      frames:[p({ lR:to([-.11,.09,.30],[0,0,1],[0,.55,.85]), aL:on('thighL',[.02,-.20,.10],[1,0,-.6]), aR:on('thighR',[-.02,-.20,.10],[-1,0,-.6]) }),
        p({ root:[0,.80,-.18], rot:[.62,0,0], spine:[.08,0,0], neck:[-.2,0,0], head:[-.15,0,0], lL:to([.11,.085,-.06]), lR:to([-.11,.09,.34],[0,0,1],[0,.7,.7]),
          aL:on('thighL',[.02,-.24,.11],[1,0,-.4]), aR:on('thighL',[-.08,-.22,.11],[-1,0,-.4]) })],
      hot:['hamR'] },
    calf: { az:-78, sides:true, sec:20, prop:{ wall:.66 }, name:t('扶牆小腿伸展','Wall calf stretch'),
      tip:t('後腳伸直、腳跟踩地，身體往牆靠。','Back leg straight, heel down. Lean toward the wall.'),
      frames:[p({ root:[0,.88,-.08], rot:[.14,0,0], lL:to([.11,.085,.16]), lR:to([-.11,.085,-.42],[0,0,1],[0,-.36,.93]), aL:to([.17,1.30,.56],[1,-1,0],[0,1,.3]), aR:to([-.17,1.30,.56],[-1,-1,0],[0,1,.3]) }),
        p({ root:[0,.82,.04], rot:[.34,0,0], head:[-.2,0,0], lL:to([.11,.085,.20]), lR:to([-.11,.085,-.44],[0,0,1],[0,-.36,.93]), aL:to([.17,1.24,.59],[1,-1,0],[0,1,.3]), aR:to([-.17,1.24,.59],[-1,-1,0],[0,1,.3]) })],
      hot:['calfR'] },
    ankle: { az:-62, sides:true, sec:20, rep:4, loop:true, prop:'chair', name:t('腳踝繞圈','Ankle circles'),
      tip:t('坐著抬起一腳，腳踝慢慢畫圈。','Sitting, lift one foot and draw slow circles with your ankle.'),
      frames:[[0,.6,.8],[-.6,0,.8],[0,-.8,.6],[.6,0,.8]].map(d => p(sit, { lR:to([-.12,.34,.72],[0,1,.2],d) })),
      hot:['shinfR','calfR'] }
  };

  const PARTS = {
    neck: { name:t('頸部','Neck'), ex:['neck_side','chin_tuck','neck_fwd'] },
    shoulder: { name:t('肩膀','Shoulder'), ex:['shoulder_cross','shoulder_roll','neck_side'], sided:true },
    chest: { name:t('胸口','Chest'), ex:['chest_open','shoulder_roll'] },
    upperback: { name:t('上背','Upper back'), ex:['upper_reach','cat_cow','child'] },
    upperarm: { name:t('上臂','Upper arm'), ex:['triceps','shoulder_cross','chest_open'], sided:true },
    wrist: { name:t('手腕前臂','Wrist & forearm'), ex:['wrist_up','wrist_down'], sided:true },
    abdomen: { name:t('側腰腹部','Side & belly'), ex:['side_bend','back_ext'] },
    lowerback: { name:t('下背腰','Lower back'), ex:['knee_chest','child','cat_cow'] },
    hip: { name:t('髖部前側','Front of hip'), ex:['hip_flexor','figure4'], sided:true },
    glute: { name:t('臀部','Glutes'), ex:['figure4','knee_chest'], sided:true },
    thigh: { name:t('大腿前側','Front thigh'), ex:['quad','hip_flexor'], sided:true },
    ham: { name:t('大腿後側','Hamstring'), ex:['hamstring','figure4'], sided:true },
    calf: { name:t('小腿','Calf'), ex:['calf','ankle'], sided:true },
    ankle: { name:t('脛前腳踝','Shin & ankle'), ex:['ankle','calf'], sided:true }
  };

  /* 大區域 → 鏡頭中心高度、左右偏移（本人左為正）、距離 */
  const ZONES = {
    head: { name:t('頸與肩','Neck & shoulders'), x:0, y:1.40, d:1.75 },
    torso: { name:t('胸背','Chest & back'), x:0, y:1.26, d:1.9 },
    armL: { name:t('手臂','Arm'), x:.22, y:1.13, d:2.25 },
    armR: { name:t('手臂','Arm'), x:-.22, y:1.13, d:2.25 },
    waist: { name:t('腰腹','Waist'), x:0, y:1.08, d:1.9 },
    legs: { name:t('臀與大腿','Hips & thighs'), x:0, y:.79, d:2.1 },
    lower: { name:t('小腿與腳','Lower legs'), x:0, y:.30, d:2.2 }
  };
  const spots = [];
  const pair = (part, x, y, z, nz, zone) => { spots.push([part,'L',[x,y,z],[0,0,nz],zone], [part,'R',[-x,y,z],[0,0,nz],zone === 'armL' ? 'armR' : zone]); };
  const mid = (part, y, z, nz, zone) => spots.push([part,null,[0,y,z],[0,0,nz],zone]);
  mid('neck',1.47,.055,1,'head'); mid('neck',1.47,-.07,-1,'head');
  pair('shoulder',.175,1.39,.055,1,'head'); pair('shoulder',.175,1.39,-.072,-1,'head');
  mid('chest',1.29,.11,1,'torso'); mid('upperback',1.30,-.125,-1,'torso');
  pair('upperarm',.228,1.245,.04,1,'armL'); pair('upperarm',.228,1.245,-.065,-1,'armL');
  pair('wrist',.325,.975,.04,1,'armL'); pair('wrist',.325,.975,-.035,-1,'armL');
  mid('abdomen',1.11,.095,1,'waist'); mid('lowerback',1.07,-.095,-1,'waist');
  pair('hip',.095,.915,.095,1,'legs'); pair('glute',.07,.90,-.14,-1,'legs');
  pair('thigh',.10,.70,.075,1,'legs'); pair('ham',.10,.70,-.07,-1,'legs');
  pair('calf',.108,.36,-.075,-1,'lower'); pair('ankle',.11,.22,.045,1,'lower');

  /* 熱區圖用的肌肉區域 */
  const HEAT = { neck:['neckback','neckL','neckR'], shoulder:['deltL','deltR'], chest:['chestL','chestR'], upperback:['upperback'],
    upperarm:['upperarmL','upperarmR'], wrist:['forearmL','forearmR'], abdomen:['abdomen','flankL','flankR'], lowerback:['lowerback'],
    hip:['hipfrontL','hipfrontR'], glute:['gluteL','gluteR'], thigh:['thighL','thighR'], ham:['hamL','hamR'], calf:['calfL','calfR'], ankle:['shinfL','shinfR'] };

  const PACKS = [
    { id:'sit', name:t('久坐','Desk break'), note:t('打開胸口和髖部','Open chest and hips'), ex:['chest_open','hip_flexor','side_bend'] },
    { id:'phone', name:t('滑手機','Phone neck'), note:t('脖子和手腕','Neck and wrists'), ex:['chin_tuck','neck_side','wrist_down'] },
    { id:'gym', name:t('健身後','After workout'), note:t('腿和胸慢慢收操','Cool down legs and chest'), ex:['quad','hamstring','calf'] },
    { id:'bed', name:t('睡前','Before bed'), note:t('躺著就能放鬆','Unwind on the floor or bed'), ex:['knee_chest','child','neck_side'] },
    { id:'flight', name:t('長途飛機','Long flight'), note:t('座位上就能做','All doable in your seat'), ex:['ankle','shoulder_roll','chin_tuck','neck_side'] }
  ];

  const UI = {
    brand:t('緩緩','緩緩 Ease'), ask:t('哪裡痠？點一下','Where does it ache?'), hint:t('先點大概的位置，再放大細選','Tap an area, then pick the exact spot'),
    front:t('正面','Front'), back:t('背面','Back'), zoomOut:t('看全身','Whole body'), pick:t('選痠的地方','Pick the spot'),
    left:t('左','Left '), right:t('右','Right '), leftSide:t('左側','Left side'), rightSide:t('右側','Right side'),
    safety:t('劇痛、麻木、無力、腫脹或受傷後疼痛，請先看醫生。','Sharp pain, numbness, weakness, swelling or pain after an injury: see a doctor first.'),
    tabBody:t('身體','Body'), tabPacks:t('情境','Moments'), tabLog:t('紀錄','Log'), tabSet:t('設定','Settings'),
    start:t('開始','Start'), moves:t('個動作','moves'), min:t('分鐘','min'), about:t('約','About'), close:t('關閉','Close'),
    ready:t('準備好姿勢','Get into position'), inhale:t('吸氣','Breathe in'), exhale:t('吐氣','Breathe out'),
    pause:t('暫停','Pause'), resume:t('繼續','Resume'), skip:t('下一個','Next'), quit:t('結束','Quit'),
    stopHint:t('只到微微緊繃，痛就停。','Gentle tension only. Stop if it hurts.'),
    howNow:t('現在感覺如何？','How do you feel now?'), better:t('舒服多了','Much better'), same:t('差不多','About the same'), worse:t('更痛','Worse'),
    saved:t('已記下，下次會照這個調整順序。','Saved. Next time the order will adjust.'),
    worseTitle:t('先停一下','Please stop for now'),
    worseBody:t('今天不要再拉這些動作。如果疼痛持續幾天、越來越痛，或出現麻木、無力、腫脹，請看醫生。胸痛、呼吸困難請立刻就醫。','Skip these stretches today. If pain lasts for days, grows, or comes with numbness, weakness or swelling, see a doctor. Chest pain or trouble breathing needs emergency care.'),
    hidden:t('你回報過更痛，今天先不推薦這些動作。請休息，持續不舒服就看醫生。','You reported more pain, so these are paused for today. Rest, and see a doctor if it continues.'),
    ok:t('知道了','OK'),
    heat:t('痠痛熱區圖','Your ache map'), heatSub:t('最近 30 天，顏色越深代表越常痠','Last 30 days. Darker means more often'),
    noLog:t('還沒有紀錄。做完一次伸展就會出現在這裡。','Nothing yet. Finish a stretch and it shows up here.'),
    recent:t('最近做過','Recent'), times:t('次','×'),
    lang:t('語言','Language'), drag:t('左右滑動可以轉身看','Drag sideways to rotate'),
    big:t('特大字','Larger text'), sound:t('提示音','Sounds'), vib:t('震動（iPhone 網頁版不支援）','Vibration (not on iPhone web)'),
    a2hs:t('教我加到手機桌面','How to add to home screen'), replay:t('重播開場動畫','Replay opening animation'), clear:t('清除所有紀錄','Clear all history'), confirmClear:t('再按一次確認清除','Tap again to clear'),
    youPicked:t('你選了','You picked'), see:t('看動作','See moves'), working:t('正在舒緩','Easing '), paused:t('今天先休息','Resting today'),
    look:t('我的造型','My look'), lookShort:t('造型','Look'), lookSub:t('風格和人物隨時都能換','You can change these anytime'),
    styleTitle:t('風格','Style'), genderTitle:t('人物','Figure'), s_clay:t('黏土公仔','Soft clay'), s_glow:t('光感人體','Glass glow'), s_toon:t('插畫貼紙','Sticker'),
    g_f:t('女生','Woman'), g_m:t('男生','Man'), done:t('好了','Done'), zoomHint:t('縮回完整人體','Zoom back out'),
    fontSize:t('字體大小','Text size'), def:t('預設','Default'), pickMoves:t('點一下可以勾掉不想做的','Tap to skip a move'), pickOne:t('至少選一個','Pick at least one'),
    disclaimer:t('緩緩只做日常舒緩，不是醫療建議，也不能診斷。','緩緩 is for everyday relief only. It is not medical advice and cannot diagnose.'),
    splash1:t('吸一口氣','Breathe in'), splash2:t('慢慢放鬆','and let go'), skipIntro:t('略過','Skip')
  };

  window.DATA = { X, PARTS, ZONES, spots, HEAT, PACKS, UI };
})();
