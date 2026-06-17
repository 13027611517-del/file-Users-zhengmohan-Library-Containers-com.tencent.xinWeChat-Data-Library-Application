(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const canvas = $('#game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width, H = canvas.height;
  const heroAtlas = typeof Image!=='undefined'?new Image():null;
  if(heroAtlas)heroAtlas.src='assets/sprites/hero-atlas.png';
  const enemyAtlas = typeof Image!=='undefined'?new Image():null;
  if(enemyAtlas)enemyAtlas.src='assets/sprites/enemy-atlas.png';

  const SAVE_KEY = 'starbell-witch-save-v1';
  const defaultSave = {
    coins:0, bestTime:0, totalKills:0, meta:{vitality:0,power:0,haste:0,fortune:0},
    selectedCharacter:'milu', selectedStage:'garden', clears:{},
    seals:0, cores:0, unlockedCharacters:['milu','luna'], talents:{}, relics:['traveler'], equippedRelics:{}, redeemedCodes:[],
    skins:['milu_default','luna_default','yoyo_default','vera_default','nami_default','sera_default'], selectedSkins:{milu:'milu_default',luna:'luna_default',yoyo:'yoyo_default',vera:'vera_default',nami:'nami_default',sera:'sera_default'},
    lastGift:'', settings:{shake:'low',damage:true,music:true,sfx:true,volume:45}
  };
  let save = loadSave();

  const META = {
    vitality:{ icon:'♥', name:'星芽体质', desc:'每级初始生命 +5', max:20, base:70 },
    power:{ icon:'✦', name:'魔力练习', desc:'每级伤害 +2.5%', max:20, base:85 },
    haste:{ icon:'♨', name:'轻盈咒文', desc:'每级攻击间隔 -1.5%', max:20, base:95 },
    fortune:{ icon:'☘', name:'砂糖幸运', desc:'每级星砂收益 +3%', max:20, base:75 }
  };

  const CHARACTERS = {
    milu:{ name:'米露', title:'星界魔女', age:23, portrait:'milu.png', hair:'#b9a2ff', cape:'#39756f', starter:'wand', desc:'稳定覆盖全场的星术师。', talent:'法术伤害 +18%，经验获取 +10%', ability:'星界爆发',abilityDesc:'引爆全屏星光并冻结敌人',abilityCd:18,unlock:0,magic:1.18,physical:1,armor:0,lifesteal:0,projectile:1 },
    luna:{ name:'露娜', title:'莓心骑士', age:25, portrait:'luna.png', hair:'#f191a8', cape:'#8d4b63', starter:'paws', desc:'能抗能吸血的近战守护者。', talent:'受到伤害 -18%，物理吸血 6%', ability:'蔷薇壁垒',abilityDesc:'获得护盾并反击周围敌人',abilityCd:20,unlock:0,magic:.9,physical:1.12,armor:.18,lifesteal:.06,projectile:1 },
    yoyo:{ name:'悠悠', title:'风羽神射', age:22, portrait:'yoyo.png', hair:'#78c8bd', cape:'#5577a5', starter:'bow', desc:'高速移动和远程连射专家。', talent:'物理伤害 +15%，投射速度 +22%', ability:'暴风箭雨',abilityDesc:'向最近敌群连射十二支箭',abilityCd:14,unlock:3,magic:.9,physical:1.15,armor:0,lifesteal:0,projectile:1.22 },
    vera:{ name:'维拉', title:'绯月剑姬', age:27, portrait:'vera.png', hair:'#312537', cape:'#711f3b', starter:'rapier', desc:'以生命为刃的吸血决斗家。', talent:'暴击 +12%，击杀回复生命', ability:'血月瞬步',abilityDesc:'无敌突进并斩击路径上的敌人',abilityCd:16,unlock:5,magic:1.05,physical:1.18,armor:.06,lifesteal:.09,projectile:1 },
    nami:{ name:'奈美', title:'灵狐炼金师', age:24, portrait:'nami.png', hair:'#eee4d8', cape:'#167b78', starter:'potion', desc:'用药剂制造持续元素区域。', talent:'拾取范围 +40%，道具效果增强', ability:'万象调和',abilityDesc:'同时获得磁力、治疗与加速效果',abilityCd:22,unlock:7,magic:1.22,physical:.85,armor:0,lifesteal:0,projectile:1 },
    sera:{ name:'赛拉', title:'晶轨炮姬', age:26, portrait:'sera.png', hair:'#9db6d4', cape:'#315c9b', starter:'railgun', desc:'慢射速、超远程、高爆发炮手。', talent:'投射物伤害 +25%，穿透 +1', ability:'过载歼灭',abilityDesc:'锁定最强敌人发射巨型贯穿光束',abilityCd:24,unlock:9,magic:1.08,physical:1.2,armor:.1,lifesteal:0,projectile:1.12 }
  };

  const SKINS = {
    milu_default:{character:'milu',name:'见习魔女袍',cape:'#39756f'}, milu_starlight:{character:'milu',name:'星夜礼服',cape:'#5c4b98'},
    luna_default:{character:'luna',name:'草莓轻甲',cape:'#8d4b63'}, luna_maid:{character:'luna',name:'莓糖女仆装',cape:'#554c6e'},
    yoyo_default:{character:'yoyo',name:'风羽猎装',cape:'#5577a5'}, yoyo_snow:{character:'yoyo',name:'雪兔披风',cape:'#d6e7e8'},
    vera_default:{character:'vera',name:'绯月礼装',cape:'#711f3b'}, vera_rose:{character:'vera',name:'黑蔷薇夜宴',cape:'#941e4d'}, vera_nocturne:{character:'vera',name:'限定·夜之女王',cape:'#3b173d',premium:true,portrait:'vera-nocturne.png'},
    nami_default:{character:'nami',name:'翡翠炼金袍',cape:'#167b78'}, nami_festival:{character:'nami',name:'月灯祭典',cape:'#a56735'}, nami_ceremony:{character:'nami',name:'限定·灵狐婚礼',cape:'#d8c8b0',premium:true,portrait:'nami-ceremony.png'},
    sera_default:{character:'sera',name:'晶轨战甲',cape:'#315c9b'}, sera_void:{character:'sera',name:'虚空执行官',cape:'#4e3b88'}, sera_aurora:{character:'sera',name:'限定·极光誓约',cape:'#7ac8da',premium:true,portrait:'sera-aurora.png'}
  };

  const REDEEM_REWARDS={
    '25a489c3':['vera_nocturne'],'6fc87fd9':['vera_nocturne'],'f709228a':['vera_nocturne'],
    '8e9fa587':['nami_ceremony'],'22ab8a0a':['nami_ceremony'],'3573fb30':['nami_ceremony'],
    '08e6b1fd':['sera_aurora'],'0d151027':['sera_aurora'],'b661c6c2':['sera_aurora'],
    '5c82b56b':['vera_nocturne','nami_ceremony','sera_aurora'],'82c9e5c4':['vera_nocturne','nami_ceremony','sera_aurora'],'d2286159':['vera_nocturne','nami_ceremony','sera_aurora']
  };

  const STAGES = {
    garden:{name:'月光花园',icon:'♧',desc:'近战魔物为主的入门区域。',duration:300,difficulty:1,reward:1,first:80,cores:2,seals:1,relic:'moon',skin:'milu_starlight',skinName:'米露·星夜礼服',unlock:()=>true,unlockText:'默认开放',sky:'#4e477e'},
    forest:{name:'糖果迷林',icon:'♠',desc:'快速魔物与远程花妖出没。',duration:330,difficulty:1.22,reward:1.3,first:120,cores:3,seals:1,relic:'berry',skin:'luna_maid',skinName:'露娜·莓糖女仆装',unlock:()=>!!save.clears.garden,unlockText:'通关月光花园',sky:'#356b61'},
    ruins:{name:'水晶遗迹',icon:'♦',desc:'护甲精英与水晶射手把守。',duration:360,difficulty:1.48,reward:1.65,first:170,cores:4,seals:2,relic:'lens',skin:'yoyo_snow',skinName:'悠悠·雪兔披风',unlock:()=>!!save.clears.forest&&totalMeta()>=4,unlockText:'通关糖果迷林且工坊总等级 4',sky:'#435b86'},
    ember:{name:'余烬王城',icon:'♜',desc:'冲锋骑士与火焰法师的领地。',duration:390,difficulty:1.78,reward:2,first:230,cores:5,seals:2,relic:'ember',skin:'vera_rose',skinName:'维拉·黑蔷薇夜宴',unlock:()=>!!save.clears.ruins,unlockText:'通关水晶遗迹',sky:'#873d39'},
    observatory:{name:'极夜观星台',icon:'✺',desc:'冰霜术士会减速并封锁走位。',duration:420,difficulty:2.08,reward:2.4,first:300,cores:6,seals:3,relic:'fox',skin:'nami_festival',skinName:'奈美·月灯祭典',unlock:()=>!!save.clears.ember&&totalMeta()>=10,unlockText:'通关余烬王城且工坊总等级 10',sky:'#315a72'},
    void:{name:'虚空晶轨港',icon:'⌬',desc:'远程机械与高速精英的终局试炼。',duration:450,difficulty:2.45,reward:3,first:400,cores:8,seals:4,relic:'reactor',skin:'sera_void',skinName:'赛拉·虚空执行官',unlock:()=>!!save.clears.observatory,unlockText:'通关极夜观星台',sky:'#48376f'}
  };

  const RELICS={
    traveler:{icon:'♧',name:'旅人羽靴',desc:'开局移动速度 +8%',source:'默认持有',type:'speed',amount:.08},
    moon:{icon:'☾',name:'月相吊坠',desc:'每次升级回复 8% 生命',source:'月光花园首通',type:'levelHeal',amount:.08},
    berry:{icon:'♥',name:'莓心盾徽',desc:'最大生命 +25，受伤降低 5%',source:'糖果迷林首通',type:'guard',amount:.05},
    lens:{icon:'◉',name:'水晶瞄具',desc:'暴击率 +12%',source:'水晶遗迹首通',type:'crit',amount:.12},
    ember:{icon:'♨',name:'余烬指环',desc:'击杀精英后伤害 +20%，持续 15 秒',source:'余烬王城首通',type:'elitePower',amount:.2},
    fox:{icon:'⚗',name:'灵狐药匣',desc:'地图道具持续时间 +50%',source:'极夜观星台首通',type:'pickup',amount:.5},
    reactor:{icon:'⌬',name:'晶轨反应炉',desc:'主动技能冷却 -18%',source:'虚空晶轨港首通',type:'abilityCd',amount:.18}
  };

  const TALENTS={
    milu:[['星辉专精','法术伤害 +8%','damage',.08,2],['星尘学识','经验获取 +12%','xp',.12,3],['月环护体','最大生命 +18','hp',18,4],['咒文共鸣','攻击速度 +6%','haste',.06,5],['冻结星云','主动技能冻结延长','ability',.25,6],['超新星','主动技能伤害 +35%','abilityPower',.35,8]],
    luna:[['坚毅铠甲','减伤 +5%','armor',.05,2],['血莓剑术','吸血 +3%','lifesteal',.03,3],['守护誓言','最大生命 +25','hp',25,4],['反击姿态','物理伤害 +8%','damage',.08,5],['盾墙延长','主动护盾持续 +30%','ability',.3,6],['不落蔷薇','低血量伤害 +30%','abilityPower',.3,8]],
    yoyo:[['风读术','暴击率 +8%','crit',.08,2],['轻羽步','移动速度 +8%','speed',.08,3],['破甲箭','物理伤害 +8%','damage',.08,4],['鹰眼','投射物速度 +12%','projectile',.12,5],['箭雨扩容','主动额外发射 6 箭','ability',6,6],['暴风核心','主动冷却 -25%','abilityCd',.25,8]],
    vera:[['猩红锋芒','暴击率 +8%','crit',.08,2],['贵族血统','吸血 +3%','lifesteal',.03,3],['夜行者','移动速度 +8%','speed',.08,4],['血契','伤害 +10%','damage',.1,5],['瞬步连斩','主动追加一次斩击','ability',1,6],['绯月降临','主动伤害 +40%','abilityPower',.4,8]],
    nami:[['药剂扩容','道具持续时间 +30%','pickup',.3,2],['灵狐嗅觉','拾取范围 +25%','magnet',.25,3],['元素萃取','法术伤害 +10%','damage',.1,4],['幸运催化','星砂收益 +10%','fortune',.1,5],['三重调和','主动增益延长 40%','ability',.4,6],['贤者之釜','主动冷却 -25%','abilityCd',.25,8]],
    sera:[['高压弹舱','投射物伤害 +10%','damage',.1,2],['稳定支架','减伤 +5%','armor',.05,3],['超导瞄准','暴击率 +8%','crit',.08,4],['推进器','移动速度 +8%','speed',.08,5],['双重锁定','主动光束宽度翻倍','ability',1,6],['歼星协议','主动伤害 +45%','abilityPower',.45,8]]
  };

  const WEAPONS = {
    wand:{ icon:'✦', name:'星星魔杖', desc:'向最近的敌人发射追踪星弹', max:6, school:'magic' },
    moons:{ icon:'☾', name:'月牙飞刃', desc:'月刃环绕身边，切开靠近的敌人', max:5, school:'physical' },
    firefly:{ icon:'✧', name:'流萤瓶', desc:'流萤自动寻找敌人并连续射击', max:5, school:'magic' },
    nova:{ icon:'❄', name:'霜糖新星', desc:'周期性冻结并伤害周围敌人', max:5, school:'magic' },
    paws:{ icon:'♢', name:'猫猫拳套', desc:'对身前近距离敌人快速挥击', max:5, school:'physical' },
    bell:{ icon:'♬', name:'圣铃回响', desc:'周期性向四周发射音符', max:5, school:'magic' },
    needle:{ icon:'↟', name:'蔷薇银针', desc:'高速穿透一排敌人', max:5, school:'physical' },
    comet:{ icon:'☄', name:'软糖彗星', desc:'召唤高伤害彗星砸向敌群', max:5, school:'magic' },
    bow:{ icon:'➶', name:'风羽短弓', desc:'快速射出可暴击的物理箭矢', max:6, school:'physical' },
    axe:{ icon:'⚔', name:'糖霜战斧', desc:'向四周旋出高伤害战斧', max:5, school:'physical' },
    rapier:{icon:'†',name:'绯月刺剑',desc:'高速突刺最近敌人并吸取生命',max:6,school:'physical'},
    potion:{icon:'⚗',name:'翡翠药瓶',desc:'投掷会爆炸的元素药剂',max:6,school:'magic'},
    railgun:{icon:'⌁',name:'晶轨长炮',desc:'发射缓慢但贯穿全场的重炮',max:6,school:'physical'}
  };

  const PASSIVES = {
    boots:{ icon:'♧', name:'云朵短靴', desc:'移动速度 +10%', max:5 },
    ribbon:{ icon:'∞', name:'红莓缎带', desc:'所有伤害 +12%', max:5 },
    heart:{ icon:'♥', name:'蜂蜜心罐', desc:'最大生命 +20，并回复 20', max:5 },
    glasses:{ icon:'◉', name:'圆框眼镜', desc:'拾取范围 +35%', max:5 },
    gloves:{ icon:'✤', name:'蕾丝手套', desc:'攻击速度 +8%', max:5 },
    hourglass:{ icon:'⌛', name:'迷你沙漏', desc:'武器冷却 -7%', max:5 },
    clover:{ icon:'☘', name:'四叶糖片', desc:'暴击率 +7%', max:4 },
    armor:{ icon:'⬟', name:'星纹胸针', desc:'受到伤害 -8%', max:5 }
  };

  let state = 'menu';
  let player, enemies, projectiles, gems, pickups, effects, particles, floaters;
  let elapsed = 0, spawnClock = 0, kills = 0, coinsRun = 0, last = 0, shake = 0;
  let keys = {}, pendingLevels = 0, boss = null, victory = false, pickupClock = 0, miniIndex = 0, runSeals = 0, runCores = 0;
  let camera = {x:0,y:0};
  let audio = {ctx:null,timer:null,track:null,step:0};

  function loadSave(){
    try { const raw=JSON.parse(localStorage.getItem(SAVE_KEY))||{}; return { ...defaultSave, ...raw, meta:{...defaultSave.meta,...(raw.meta||{})}, clears:{...(raw.clears||{})}, talents:{...(raw.talents||{})}, equippedRelics:{...(raw.equippedRelics||{})}, selectedSkins:{...defaultSave.selectedSkins,...(raw.selectedSkins||{})}, settings:{...defaultSave.settings,...(raw.settings||{})} }; }
    catch { return structuredClone(defaultSave); }
  }
  function persist(){ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
  function show(id){ document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active')); $(id).classList.add('active'); }
  function formatTime(s){ const m=Math.floor(s/60), ss=Math.floor(s%60); return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`; }
  function rand(a,b){ return a+Math.random()*(b-a); }
  function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function totalMeta(){ return Object.values(save.meta).reduce((a,b)=>a+b,0); }
  function portraitFor(id){return SKINS[save.selectedSkins[id]]?.portrait||CHARACTERS[id].portrait;}

  function renderMeta(){
    $('#menu-coins').textContent = save.coins;
    $('#meta-coins').textContent = save.coins;
    $('#meta-grid').innerHTML = Object.entries(META).map(([id,m])=>{
      const lv=save.meta[id], cost=Math.floor(m.base*Math.pow(1.38,lv));
      return `<article class="meta-card"><div class="icon">${m.icon}</div><div><h3>${m.name} <small>Lv.${lv}/${m.max}</small></h3><p>${m.desc}</p></div><button data-meta="${id}" ${lv>=m.max||save.coins<cost?'disabled':''}>${lv>=m.max?'已满级':'✦ '+cost}</button></article>`;
    }).join('');
    document.querySelectorAll('[data-meta]').forEach(btn=>btn.onclick=()=>buyMeta(btn.dataset.meta));
    renderHome();
  }
  function buyMeta(id){ const m=META[id], lv=save.meta[id], cost=Math.floor(m.base*Math.pow(1.38,lv)); if(lv<m.max&&save.coins>=cost){ save.coins-=cost; save.meta[id]++; persist(); renderMeta(); } }

  function renderHome(){
    if(!save.unlockedCharacters.includes(save.selectedCharacter))save.selectedCharacter='milu';
    $('#menu-coins').textContent=save.coins;
    $('#menu-seals').textContent=save.seals;$('#menu-cores').textContent=save.cores;
    $('#hero-art').style.backgroundImage=`url('assets/portraits/${portraitFor(save.selectedCharacter)}')`;
    $('#selected-character-name').textContent=`${CHARACTERS[save.selectedCharacter].name} · ${CHARACTERS[save.selectedCharacter].title}`;
    $('#selected-stage-name').textContent=STAGES[save.selectedStage].name;
    const today=new Date().toISOString().slice(0,10),ready=save.lastGift!==today;
    $('#gift-btn').disabled=!ready;$('#gift-status').textContent=ready?'可领取':'明天再来';
  }
  function renderRoster(){
    $('#character-grid').innerHTML=Object.entries(CHARACTERS).map(([id,c])=>{const open=save.unlockedCharacters.includes(id);return `<article class="character-card ${save.selectedCharacter===id?'selected':''} ${open?'':'locked'}" ${open?`data-character="${id}"`:''}><div class="portrait"><img src="assets/portraits/${portraitFor(id)}" alt="${c.name}立绘"></div><h3>${c.name} · ${c.title} <small>${c.age}岁</small></h3><p>${c.desc}</p><span class="talent">◆ ${c.talent}</span><span class="starter">初始：${WEAPONS[c.starter].icon} ${WEAPONS[c.starter].name}　主动[Q]：${c.ability}</span><span class="school-badges"><i>物理 ×${c.physical.toFixed(2)}</i><i>法术 ×${c.magic.toFixed(2)}</i></span>${open?'':`<div class="lock-layer"><b>◆ ${c.unlock} 英灵印记</b><small>通过关卡与小首领获得</small><button data-unlock="${id}" class="primary" ${save.seals<c.unlock?'disabled':''}>招募角色</button></div>`}</article>`;}).join('');
    document.querySelectorAll('[data-character]').forEach(b=>b.onclick=()=>{save.selectedCharacter=b.dataset.character;persist();renderRoster();renderHome();});
    document.querySelectorAll('[data-unlock]').forEach(b=>b.onclick=e=>{e.stopPropagation();unlockCharacter(b.dataset.unlock);});
    renderSkins();renderTalentTree();
  }
  function unlockCharacter(id){const c=CHARACTERS[id];if(save.seals<c.unlock||save.unlockedCharacters.includes(id))return;save.seals-=c.unlock;save.unlockedCharacters.push(id);save.selectedCharacter=id;persist();renderRoster();renderHome();}
  function renderSkins(){
    const cid=save.selectedCharacter;
    $('#skin-grid').innerHTML=Object.entries(SKINS).filter(([,s])=>s.character===cid).map(([id,s])=>{const owned=save.skins.includes(id);return `<button class="skin-chip ${save.selectedSkins[cid]===id?'selected':''}" data-skin="${id}" ${owned?'':'disabled'}>${owned?'◇':s.premium?'✦':'🔒'} ${s.name}${s.premium&&!owned?' · 支持者':''}</button>`;}).join('');
    document.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{save.selectedSkins[cid]=b.dataset.skin;persist();renderRoster();});
  }
  function renderTalentTree(){const cid=save.selectedCharacter,owned=save.talents[cid]||[];$('#talent-tree').innerHTML=TALENTS[cid].map((t,i)=>{const req=i%2===1?i-1:-1,available=req<0||owned.includes(req);return `<button class="talent-node ${owned.includes(i)?'owned':''}" data-talent="${i}" ${owned.includes(i)||!available||save.cores<t[4]?'disabled':''}><b>${i+1}. ${t[0]}</b><small>${t[1]}${req>=0?` · 需要 ${TALENTS[cid][req][0]}`:''}</small><em>${owned.includes(i)?'已激活':`⬡ ${t[4]}`}</em></button>`;}).join('');document.querySelectorAll('[data-talent]').forEach(b=>b.onclick=()=>buyTalent(+b.dataset.talent));}
  function buyTalent(i){const cid=save.selectedCharacter,t=TALENTS[cid][i],owned=save.talents[cid]||[];if(owned.includes(i)||save.cores<t[4])return;save.cores-=t[4];owned.push(i);save.talents[cid]=owned;persist();renderTalentTree();renderHome();}
  function talentBonus(type){const cid=save.selectedCharacter,owned=save.talents[cid]||[];return owned.reduce((sum,i)=>sum+(TALENTS[cid][i][2]===type?TALENTS[cid][i][3]:0),0);}
  function renderStages(){
    $('#stage-grid').innerHTML=Object.entries(STAGES).map(([id,s])=>{const open=s.unlock(),clear=save.clears[id]||0;return `<button class="stage-card ${save.selectedStage===id?'selected':''} ${open?'':'locked'}" style="--sky:${s.sky}" data-stage="${id}" ${open?'':'disabled'}><span class="clear">${clear?`✓ 已通关 ${clear} 次`:`🔒 ${s.unlockText}`}</span><div class="landmark">${s.icon}</div><h3>${s.name}</h3><p>${s.desc}</p><ul><li>目标：${Math.round(s.duration/60)} 分钟 · 两次小首领 · 最终首领</li><li>敌人强度 ×${s.difficulty} / 星砂 ×${s.reward}</li><li>首通：✦${s.first}、⬡${s.cores}、◆${s.seals}</li><li>遗物：${RELICS[s.relic].name}　皮肤：${s.skinName}</li></ul></button>`;}).join('');
    document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{save.selectedStage=b.dataset.stage;persist();renderStages();renderHome();});
  }
  function renderRelics(){const cid=save.selectedCharacter,equipped=save.equippedRelics[cid]||'';$('#relic-grid').innerHTML=Object.entries(RELICS).map(([id,r])=>{const owned=save.relics.includes(id);return `<button class="relic-card ${equipped===id?'equipped':''} ${owned?'':'locked'}" data-relic="${id}" ${owned?'':'disabled'}><span class="relic-icon">${r.icon}</span><h3>${r.name}</h3><p>${r.desc}</p><small>${owned?(equipped===id?'✓ 当前角色已装备':'点击为当前角色装备'):`🔒 ${r.source}`}</small></button>`;}).join('');document.querySelectorAll('[data-relic]').forEach(b=>b.onclick=()=>{save.equippedRelics[cid]=b.dataset.relic;persist();renderRelics();});}
  function renderShop(){$('#premium-skins').innerHTML=Object.entries(SKINS).filter(([,s])=>s.premium).map(([id,s])=>{const owned=save.skins.includes(id);return `<div class="premium-skin"><div class="premium-preview" style="background-image:url('assets/portraits/${s.portrait}')"></div><b>${s.name}</b><small>${CHARACTERS[s.character].name}专属外观</small><em>${owned?'✓ 已拥有':'计划售价 ¥ 6 · 纯外观'}</em></div>`;}).join('');}
  function redeemHash(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');}
  function redeemCode(){const input=$('#redeem-input'),message=$('#redeem-message'),code=input.value.trim().toUpperCase().replace(/\s+/g,''),hash=redeemHash(code),rewards=REDEEM_REWARDS[hash];message.className='';if(!code||!rewards){message.textContent='兑换码无效，请检查字母、数字和连字符。';message.classList.add('error');return;}if(save.redeemedCodes.includes(hash)){message.textContent='这个兑换码已在当前设备使用过。';message.classList.add('error');return;}const names=[];for(const id of rewards){if(!save.skins.includes(id))save.skins.push(id);names.push(SKINS[id].name);}save.redeemedCodes.push(hash);persist();input.value='';message.textContent=`兑换成功：${names.join('、')}`;message.classList.add('success');renderShop();sfx('gift');}
  function renderSettings(){
    $('#shake-setting').value=save.settings.shake;$('#damage-setting').checked=save.settings.damage;$('#music-setting').checked=save.settings.music;$('#sfx-setting').checked=save.settings.sfx;$('#volume-setting').value=save.settings.volume;
  }
  function bindSetting(id,key,read='checked'){$(id).onchange=e=>{save.settings[key]=read==='value'?e.target.value:e.target[read];if(key==='volume')save.settings[key]=+save.settings[key];persist();if(key==='music'){if(save.settings.music)playMusic(state==='playing'?'battle':'lobby');else stopMusic();}};}
  function claimGift(){
    const today=new Date().toISOString().slice(0,10);if(save.lastGift===today)return;
    const reward=18+Math.min(12,totalMeta()*2);save.coins+=reward;save.lastGift=today;persist();renderHome();sfx('gift');alert(`礼袋里有 ✦ ${reward} 星砂！数值不多，但每天都能帮一点忙。`);
  }

  function ensureAudio(){
    const AudioEngine=window.AudioContext||window.webkitAudioContext;if(!AudioEngine)return false;
    if(!audio.ctx)audio.ctx=new AudioEngine();
    if(audio.ctx.state==='suspended')audio.ctx.resume();return true;
  }
  function tone(freq,duration=.1,volume=.05,delay=0,type='square'){
    if((!save.settings.music&&!save.settings.sfx)||!ensureAudio())return;const t=audio.ctx.currentTime+delay,o=audio.ctx.createOscillator(),g=audio.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume*(save.settings.volume/100),t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(audio.ctx.destination);o.start(t);o.stop(t+duration);
  }
  function playMusic(track){
    if(!save.settings.music)return;if(audio.track===track&&audio.timer)return;stopMusic();if(!ensureAudio())return;audio.track=track;audio.step=0;
    const lobby=[261.6,329.6,392,329.6,293.7,349.2,440,349.2],battle=[220,277.2,329.6,440,246.9,329.6,392,493.9];
    audio.timer=setInterval(()=>{const notes=audio.track==='battle'?battle:lobby,f=notes[audio.step++%notes.length];tone(f,.16,audio.track==='battle'?.055:.04,0,'square');if(audio.track==='battle'&&audio.step%2===0)tone(f/2,.08,.025,0,'triangle');},audio.track==='battle'?190:330);
  }
  function stopMusic(){if(audio.timer)clearInterval(audio.timer);audio.timer=null;audio.track=null;}
  function sfx(type){if(!save.settings.sfx)return;const f={pickup:660,hurt:120,level:880,gift:523}[type]||440;tone(f,.09,.06,0,type==='hurt'?'sawtooth':'square');}
  function applyShake(amount){const mul=save.settings.shake==='off'?0:save.settings.shake==='low'?.28:1;shake=Math.max(shake,amount*mul);}

  function startRun(){
    const hero=CHARACTERS[save.selectedCharacter];
    const relic=RELICS[save.equippedRelics[save.selectedCharacter]];
    const bonusHp=talentBonus('hp')+(relic?.type==='guard'?25:0);
    player = {
      x:0,y:0,r:15,dir:0,hp:100+save.meta.vitality*5+bonusHp,maxHp:100+save.meta.vitality*5+bonusHp,
      speed:155,level:1,xp:0,nextXp:18,invuln:0,
      character:save.selectedCharacter,weapons:{[hero.starter]:1},passives:{},cooldowns:{},
      damageMul:(1+save.meta.power*.025)*(1+talentBonus('damage')),physical:hero.physical,magic:hero.magic,projectile:hero.projectile*(1+talentBonus('projectile')),lifesteal:hero.lifesteal+talentBonus('lifesteal'),
      haste:(1-save.meta.haste*.015)*(1-talentBonus('haste')),magnet:75*(1+talentBonus('magnet')),crit:.05+talentBonus('crit'),innateArmor:hero.armor+talentBonus('armor')+(relic?.type==='guard'?relic.amount:0),
      xpMul:1+(save.selectedCharacter==='milu'?0.1:0)+talentBonus('xp'),pickupMul:1+talentBonus('pickup')+(relic?.type==='pickup'?relic.amount:0),abilityCd:0,abilityMax:hero.abilityCd*(1-talentBonus('abilityCd'))*(relic?.type==='abilityCd'?1-relic.amount:1),buffs:{haste:0,power:0}
    };
    enemies=[]; projectiles=[]; gems=[]; pickups=[]; effects=[]; particles=[]; floaters=[];
    elapsed=0; spawnClock=0; pickupClock=18; kills=0; coinsRun=0; runSeals=0;runCores=0;miniIndex=0;pendingLevels=0;boss=null;victory=false;camera={x:0,y:0};
    state='playing'; show('#game');
    ['#level-modal','#pause-modal','#gameover-modal','#boss-bar-wrap'].forEach(s=>$(s).classList.add('hidden'));
    $('#ability-name').textContent=hero.ability;$('#ability-icon').textContent='Q';playMusic('battle');updateLoadout();updateHud();last=performance.now();requestAnimationFrame(loop);
  }

  function derived(){
    const p=player.passives;
    const relic=RELICS[save.equippedRelics[save.selectedCharacter]];
    return {
      speed:player.speed*(1+(p.boots||0)*.1+talentBonus('speed')+(relic?.type==='speed'?relic.amount:0)),
      dmg:player.damageMul*(1+(p.ribbon||0)*.12),
      haste:player.haste*(1-(p.gloves||0)*.08)*(1-(p.hourglass||0)*.07)*(player.buffs.haste>0?.78:1),
      magnet:player.magnet*(1+(p.glasses||0)*.35),
      crit:player.crit+(p.clover||0)*.07,
      armor:Math.min(.65,player.innateArmor+(p.armor||0)*.08),
      physical:player.physical,
      magic:player.magic,
      projectile:player.projectile,
      powerBuff:player.buffs.power>0?1.25:1
    };
  }
  function schoolDamage(school,d){return d.dmg*d.powerBuff*(school==='physical'?d.physical:d.magic);}

  function loop(now){
    if(state==='menu'||state==='gameover') return;
    const dt=Math.min(.034,(now-last)/1000||0); last=now;
    if(state==='playing') update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function update(dt){
    elapsed+=dt;
    const stage=STAGES[save.selectedStage];
    if(miniIndex<2&&elapsed>=stage.duration*((miniIndex+1)/3)&&!boss){spawnMiniBoss(miniIndex);miniIndex++;}
    if(elapsed>=stage.duration && !boss&&!victory) spawnBoss();
    const d=derived();
    let dx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);
    let dy=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
    if(dx||dy){ const l=Math.hypot(dx,dy); dx/=l;dy/=l; player.x+=dx*d.speed*dt;player.y+=dy*d.speed*dt;player.dir=Math.atan2(dy,dx); }
    player.invuln=Math.max(0,player.invuln-dt);
    player.abilityCd=Math.max(0,player.abilityCd-dt);
    player.buffs.haste=Math.max(0,player.buffs.haste-dt);player.buffs.power=Math.max(0,player.buffs.power-dt);
    camera.x+=(player.x-camera.x)*Math.min(1,dt*5); camera.y+=(player.y-camera.y)*Math.min(1,dt*5);

    spawnClock-=dt;
    if(spawnClock<=0 && !victory){
      const count=1+Math.floor(elapsed/95)+(Math.random()<Math.min(.55,elapsed/500)?1:0);
      for(let i=0;i<count;i++) spawnEnemy();
      spawnClock=Math.max(.18,.72-elapsed/900);
    }

    pickupClock-=dt;if(pickupClock<=0&&!boss){spawnPickup();pickupClock=rand(28,43);}

    updateWeapons(dt,d);
    updateProjectiles(dt,d);
    updateEnemies(dt,d);
    updateGems(dt,d);
    updatePickups(dt);
    effects.forEach(e=>e.t-=dt); effects=effects.filter(e=>e.t>0);
    particles.forEach(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.12,dt);p.vy*=Math.pow(.12,dt);p.vy+=p.gravity*dt;});particles=particles.filter(p=>p.t>0);
    floaters.forEach(f=>{f.t-=dt;f.y-=25*dt}); floaters=floaters.filter(f=>f.t>0);
    shake=Math.max(0,shake-dt*18);
    if(boss){ $('#boss-bar').style.width=`${Math.max(0,boss.hp/boss.maxHp*100)}%`; }
    updateHud();
  }

  function spawnEnemy(type){
    const ang=Math.random()*Math.PI*2, radius=rand(390,560), t=type||pickEnemyType();
    const defs={
      slime:{hp:24,speed:45,r:13,dmg:9,xp:5,color:'#75c989'},
      bat:{hp:17,speed:72,r:10,dmg:7,xp:4,color:'#aa89df'},
      shroom:{hp:58,speed:32,r:16,dmg:13,xp:9,color:'#e87983'},
      knight:{hp:115,speed:27,r:19,dmg:18,xp:16,color:'#7893ad'},
      archer:{hp:48,speed:34,r:14,dmg:11,xp:10,color:'#d9b56d',ranged:true,shot:rand(1,2)},
      mage:{hp:72,speed:25,r:16,dmg:15,xp:14,color:'#6b83d5',ranged:true,shot:rand(.8,1.6)}
    };
    const v={...defs[t]},difficulty=STAGES[save.selectedStage].difficulty; const scale=(1+elapsed/320)*difficulty;
    enemies.push({type:t,x:player.x+Math.cos(ang)*radius,y:player.y+Math.sin(ang)*radius,...v,speed:v.speed*(.92+difficulty*.08),dmg:v.dmg*difficulty,hp:v.hp*scale,maxHp:v.hp*scale,hit:0,freeze:0,dead:false});
  }
  function pickEnemyType(){ const r=Math.random(),tier=Object.keys(STAGES).indexOf(save.selectedStage);if(tier>=2&&r<.12)return'mage';if(tier>=1&&r<.25)return'archer';if(elapsed>180&&r<.38)return'knight';if(elapsed>70&&r<.53)return'shroom';if(elapsed>25&&r<.7)return'bat';return'slime'; }
  function spawnBoss(){
    const ang=Math.random()*Math.PI*2,diff=STAGES[save.selectedStage].difficulty,hp=4200*diff;
    boss={type:'boss',final:true,name:'关卡首领 · 夜魇统领',x:player.x+Math.cos(ang)*450,y:player.y+Math.sin(ang)*450,hp,maxHp:hp,speed:26,r:38,dmg:28*diff,xp:300,color:'#b14a7b',hit:0,freeze:0,dead:false,shot:2};
    enemies.push(boss);$('#boss-name').textContent=boss.name;$('#boss-bar-wrap').classList.remove('hidden');
    effects.push({type:'warning',x:player.x,y:player.y,t:2,max:2});
  }
  function spawnMiniBoss(index){
    const ang=Math.random()*Math.PI*2,diff=STAGES[save.selectedStage].difficulty,hp=(900+index*450)*diff;
    boss={type:'boss',final:false,name:index?'小首领 · 双生魔像':'小首领 · 月蚀猎手',x:player.x+Math.cos(ang)*420,y:player.y+Math.sin(ang)*420,hp,maxHp:hp,speed:34,r:30,dmg:20*diff,xp:85,color:index?'#735fa7':'#a66c55',hit:0,freeze:0,dead:false,shot:1.6};
    enemies.push(boss); $('#boss-bar-wrap').classList.remove('hidden');
    $('#boss-name').textContent=boss.name;
    effects.push({type:'warning',x:player.x,y:player.y,t:2,max:2});
  }
  function spawnPickup(forced){
    const a=Math.random()*Math.PI*2,r=rand(170,330),roll=Math.random(),type=forced||(roll<.3?'magnet':roll<.58?'heart':roll<.8?'tea':'chest');
    pickups.push({type,x:player.x+Math.cos(a)*r,y:player.y+Math.sin(a)*r,r:12,life:32,bob:Math.random()*6});
  }
  function updatePickups(dt){
    for(const p of pickups){p.life-=dt;p.bob+=dt*3;if(dist(p,player)<p.r+player.r+4){p.collected=true;collectPickup(p.type);}}
    pickups=pickups.filter(p=>!p.collected&&p.life>0&&dist(p,player)<900);
  }
  function collectPickup(type){
    const labels={magnet:'磁力星核：吸收全图经验',heart:'草莓急救包：回复 30% 生命',tea:'疾风茶：20 秒攻击加速',chest:'星砂宝箱：本局奖励 +12'};
    if(type==='magnet'){for(const g of gems)gainXp(g.value);gems=[];}
    if(type==='heart')player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.3*player.pickupMul);
    if(type==='tea')player.buffs.haste=20*player.pickupMul;
    if(type==='chest')coinsRun+=12;
    toast(labels[type]);sfx('pickup');
  }
  function toast(text){const el=$('#pickup-toast');el.textContent=text;el.classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.add('hidden'),1800);}
  function burstParticles(x,y,color,count=10,speed=90,size=3){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=rand(speed*.35,speed);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,gravity:rand(-5,22),t:rand(.25,.65),max:.65,size:rand(size*.55,size*1.35),color});}}

  function updateWeapons(dt,d){
    for(const [id,lv] of Object.entries(player.weapons)){
      player.cooldowns[id]=(player.cooldowns[id]||0)-dt;
      if(id==='moons') continue;
      if(player.cooldowns[id]<=0){ fireWeapon(id,lv,d); }
    }
    const moonLv=player.weapons.moons||0;
    if(moonLv){
      const count=1+Math.floor(moonLv/2), rad=50+moonLv*3;
      enemies.forEach(e=>{
        for(let i=0;i<count;i++){
          const a=elapsed*(2.2+moonLv*.12)+i*Math.PI*2/count;
          const mx=player.x+Math.cos(a)*rad,my=player.y+Math.sin(a)*rad;
          if(Math.hypot(e.x-mx,e.y-my)<e.r+8 && (!e.moonHit||elapsed-e.moonHit>.32)){ e.moonHit=elapsed; damageEnemy(e,(9+moonLv*4)*schoolDamage('physical',d),d,'physical'); }
        }
      });
    }
  }

  function nearest(max=900){ let best=null,bd=max; for(const e of enemies){ if(e.dead)continue; const dd=dist(player,e);if(dd<bd){bd=dd;best=e;} } return best; }
  function fireWeapon(id,lv,d){
    const target=nearest();
    if(id==='wand'&&target){
      const count=1+Math.floor((lv-1)/2); for(let i=0;i<count;i++) shootAt(target,250*d.projectile,13+lv*7,'star','magic',1+(lv>=5?1:0),i-(count-1)/2);
      player.cooldowns[id]=Math.max(.2,(.92-lv*.07)*d.haste);
    } else if(id==='firefly'&&target){
      shootAt(target,310*d.projectile,5+lv*3,'firefly','magic',0,rand(-.28,.28)); player.cooldowns[id]=Math.max(.18,(.78-lv*.06)*d.haste);
    } else if(id==='nova'){
      const radius=85+lv*16; effects.push({type:'nova',x:player.x,y:player.y,r:radius,t:.55,max:.55});
      enemies.forEach(e=>{if(dist(player,e)<radius+e.r){damageEnemy(e,(13+lv*7)*schoolDamage('magic',d),d,'magic');e.freeze=1.2+lv*.15;}});
      player.cooldowns[id]=(6.4-lv*.38)*d.haste;
    } else if(id==='paws'&&target&&dist(player,target)<150){
      const a=Math.atan2(target.y-player.y,target.x-player.x); effects.push({type:'slash',x:player.x,y:player.y,a,r:52+lv*4,t:.2,max:.2});
      enemies.forEach(e=>{const ea=Math.atan2(e.y-player.y,e.x-player.x);if(dist(player,e)<75+lv*5&&Math.abs(angleDiff(ea,a))<1.15)damageEnemy(e,(25+lv*10)*schoolDamage('physical',d),d,'physical');});
      player.cooldowns[id]=Math.max(.18,(.68-lv*.055)*d.haste);
    } else if(id==='paws'){ player.cooldowns[id]=.12;
    } else if(id==='bell'){
      const count=4+lv*2; for(let i=0;i<count;i++){const a=i*Math.PI*2/count+elapsed*.3;projectiles.push({x:player.x,y:player.y,vx:Math.cos(a)*165*d.projectile,vy:Math.sin(a)*165*d.projectile,r:5,damage:7+lv*4,life:2.5,type:'note',school:'magic',pierce:lv>=4?1:0,hit:new Set()});}
      player.cooldowns[id]=(4.6-lv*.35)*d.haste;
    } else if(id==='needle'&&target){ shootAt(target,430*d.projectile,22+lv*9,'needle','physical',2+lv,0); player.cooldowns[id]=(1.95-lv*.13)*d.haste;
    } else if(id==='comet'&&target){
      effects.push({type:'meteorMark',x:target.x,y:target.y,r:45+lv*5,t:.7,max:.7,damage:(38+lv*16)*schoolDamage('magic',d),school:'magic'});
      player.cooldowns[id]=(6.6-lv*.42)*d.haste;
    } else if(id==='bow'&&target){
      const count=lv>=4?3:1;for(let i=0;i<count;i++)shootAt(target,390*d.projectile,15+lv*7,'arrow','physical',lv>=6?1:0,i-(count-1)/2);
      player.cooldowns[id]=Math.max(.16,(.62-lv*.045)*d.haste);
    } else if(id==='axe'){
      const count=2+Math.floor(lv/2);for(let i=0;i<count;i++){const a=i*Math.PI*2/count+elapsed;projectiles.push({x:player.x,y:player.y,vx:Math.cos(a)*185*d.projectile,vy:Math.sin(a)*185*d.projectile,r:9,damage:20+lv*9,life:1.4,type:'axe',school:'physical',pierce:2+lv,hit:new Set()});}
      player.cooldowns[id]=(3.3-lv*.2)*d.haste;
    } else if(id==='rapier'&&target){
      shootAt(target,520*d.projectile,18+lv*8,'rapier','physical',1+Math.floor(lv/2),0);player.cooldowns[id]=Math.max(.18,(.58-lv*.04)*d.haste);
    } else if(id==='potion'&&target){
      effects.push({type:'meteorMark',x:target.x,y:target.y,r:34+lv*5,t:.45,max:.45,damage:(17+lv*9)*schoolDamage('magic',d),school:'magic',potion:true});player.cooldowns[id]=(1.9-lv*.12)*d.haste;
    } else if(id==='railgun'&&target){
      shootAt(target,560*d.projectile,42+lv*16,'rail','physical',10+lv,0);player.cooldowns[id]=(2.8-lv*.16)*d.haste;
    } else player.cooldowns[id]=.15;
  }
  function shootAt(target,speed,damage,type,school,pierce,offset){
    const a=Math.atan2(target.y-player.y,target.x-player.x)+offset*.14;
    projectiles.push({x:player.x,y:player.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:type==='rail'?7:type==='needle'||type==='arrow'||type==='rapier'?3:5,damage,life:3,type,school,pierce,hit:new Set(),homing:type==='star'?.9:0});
  }
  function angleDiff(a,b){ return Math.atan2(Math.sin(a-b),Math.cos(a-b)); }
  function useAbility(){
    if(state!=='playing'||player.abilityCd>0)return;const id=player.character,d=derived(),bonus=1+talentBonus('abilityPower'),special=talentBonus('ability');player.abilityCd=player.abilityMax;sfx('level');burstParticles(player.x,player.y,{milu:'#dcb6ff',luna:'#ff8baa',yoyo:'#8ff0da',vera:'#ff537d',nami:'#65e1bc',sera:'#77cfff'}[id],28,145,5);
    if(id==='milu'){effects.push({type:'nova',x:player.x,y:player.y,r:520,t:.7,max:.7});enemies.forEach(e=>{damageEnemy(e,Math.round(55*bonus*schoolDamage('magic',d)),d,'magic');e.freeze=2.2*(1+special);});}
    if(id==='luna'){player.invuln=3.2*(1+special);effects.push({type:'shield',x:player.x,y:player.y,r:66,t:player.invuln,max:player.invuln});enemies.forEach(e=>{if(dist(e,player)<120)damageEnemy(e,Math.round(75*bonus*schoolDamage('physical',d)),d,'physical');});}
    if(id==='yoyo'){const target=nearest();if(target){const count=12+special;for(let i=0;i<count;i++)shootAt(target,470*d.projectile,20*bonus,'arrow','physical',1,rand(-2.2,2.2));}}
    if(id==='vera'){const ox=player.x,oy=player.y,range=170;player.invuln=1;player.x+=Math.cos(player.dir)*range;player.y+=Math.sin(player.dir)*range;effects.push({type:'dash',x:ox,y:oy,x2:player.x,y2:player.y,t:.35,max:.35});enemies.forEach(e=>{const dd=pointLineDistance(e.x,e.y,ox,oy,player.x,player.y);if(dd<e.r+35)damageEnemy(e,Math.round(95*bonus*schoolDamage('physical',d)),d,'physical');});if(special)enemies.forEach(e=>{if(dist(e,player)<90)damageEnemy(e,Math.round(45*bonus*schoolDamage('physical',d)),d,'physical');});}
    if(id==='nami'){for(const g of gems)gainXp(g.value);gems=[];player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.3);player.buffs.haste=16*(1+special);player.buffs.power=16*(1+special);toast('万象调和：磁力、治疗、加速、增伤');}
    if(id==='sera'){const target=boss||nearest();if(target){const a=Math.atan2(target.y-player.y,target.x-player.x),x2=player.x+Math.cos(a)*850,y2=player.y+Math.sin(a)*850,width=special?55:28;effects.push({type:'beam',x:player.x,y:player.y,x2,y2,t:.45,max:.45});enemies.forEach(e=>{if(pointLineDistance(e.x,e.y,player.x,player.y,x2,y2)<e.r+width)damageEnemy(e,Math.round(145*bonus*schoolDamage('physical',d)),d,'physical');});applyShake(8);}}
  }
  function pointLineDistance(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;if(!l)return Math.hypot(px-x1,py-y1);const t=clamp(((px-x1)*dx+(py-y1)*dy)/l,0,1);return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));}

  function updateProjectiles(dt,d){
    for(const p of projectiles){
      if(p.hostile){
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
        if(dist(p,player)<p.r+player.r){ hurtPlayer(p.damage);p.life=0; }
        continue;
      }
      if(p.homing){const t=nearest();if(t){const a=Math.atan2(t.y-p.y,t.x-p.x),sp=Math.hypot(p.vx,p.vy);p.vx+=(Math.cos(a)*sp-p.vx)*dt*p.homing;p.vy+=(Math.sin(a)*sp-p.vy)*dt*p.homing;}}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
      if(Math.random()<dt*12)particles.push({x:p.x,y:p.y,vx:rand(-12,12),vy:rand(-12,12),gravity:0,t:.22,max:.22,size:p.type==='rail'?5:2,color:p.school==='physical'?'#ffd17c':'#9fe9ff'});
      for(const e of enemies){ if(e.dead||p.hit.has(e))continue; if(Math.hypot(p.x-e.x,p.y-e.y)<p.r+e.r){p.hit.add(e);damageEnemy(e,p.damage*schoolDamage(p.school||'magic',d),d,p.school);if(p.pierce>0)p.pierce--;else{p.life=0;break;}} }
    }
    projectiles=projectiles.filter(p=>p.life>0&&dist(p,player)<1000);
  }

  function updateEnemies(dt,d){
    for(const e of enemies){
      if(e.dead)continue; e.hit=Math.max(0,e.hit-dt);e.freeze=Math.max(0,e.freeze-dt);
      const a=Math.atan2(player.y-e.y,player.x-e.x), slow=e.freeze>0?.28:1;
      const dd=dist(e,player),move=e.ranged?(dd<210?-1:dd>320?1:0):1;e.x+=Math.cos(a)*e.speed*slow*dt*move;e.y+=Math.sin(a)*e.speed*slow*dt*move;
      if(e.ranged){e.shot-=dt;if(e.shot<=0){const count=e.type==='mage'?3:1;for(let i=0;i<count;i++){const q=a+(i-(count-1)/2)*.15,sp=e.type==='mage'?125:175;projectiles.push({x:e.x,y:e.y,vx:Math.cos(q)*sp,vy:Math.sin(q)*sp,r:e.type==='mage'?6:4,damage:e.dmg*.75,life:5,type:'hostile',hostile:true});}e.shot=e.type==='mage'?2.5:1.9;}}
      if(e.type==='boss'){
        e.shot-=dt;if(e.shot<=0){for(let i=0;i<10;i++){const q=i*Math.PI*2/10+elapsed*.2;projectiles.push({x:e.x,y:e.y,vx:Math.cos(q)*105,vy:Math.sin(q)*105,r:6,damage:10,life:5,type:'hostile',hostile:true});}e.shot=2.4;}
      }
      if(dist(e,player)<e.r+player.r && player.invuln<=0) hurtPlayer(e.dmg*(1-d.armor));
    }
    enemies=enemies.filter(e=>!e.dead&&dist(e,player)<1100);
  }

  function damageEnemy(e,amount,d,school){
    const crit=Math.random()<d.crit; if(crit)amount*=1.75; amount=Math.round(amount);
    e.hp-=amount;e.hit=.09;if(save.settings.damage)floaters.push({x:e.x+rand(-5,5),y:e.y-e.r,t:.55,text:amount,crit});
    if(school==='physical'&&player.lifesteal>0&&player.hp<player.maxHp)player.hp=Math.min(player.maxHp,player.hp+Math.min(3,amount*player.lifesteal));
    if(e.hp<=0) killEnemy(e);
  }
  function killEnemy(e){
    if(e.dead)return;e.dead=true;kills++;if(e.type==='boss'||e.type==='knight')applyShake(e.type==='boss'?10:2);
    burstParticles(e.x,e.y,e.freeze?'#9cecff':e.color,e.type==='boss'?34:12,e.type==='boss'?150:85,e.type==='boss'?6:3);
    const pieces=e.type==='boss'?25:Math.random()<.2?2:1;
    for(let i=0;i<pieces;i++) gems.push({x:e.x+rand(-14,14),y:e.y+rand(-14,14),r:4,value:e.type==='boss'?12:e.xp/pieces,vx:rand(-35,35),vy:rand(-35,35)});
    if(e.type==='knight'&&Math.random()<.055)spawnPickup(Math.random()<.55?'heart':'magnet');
    if(e.type==='knight'&&RELICS[save.equippedRelics[player.character]]?.type==='elitePower')player.buffs.power=15;
    if(player.character==='vera')player.hp=Math.min(player.maxHp,player.hp+.5);
    if(e.type==='boss'){boss=null;$('#boss-bar-wrap').classList.add('hidden');if(e.final){victory=true;setTimeout(()=>endRun(true),900);}else{runSeals++;runCores++;coinsRun+=18;toast('小首领击败：◆ 英灵印记 +1　⬡ 晶核 +1');spawnPickup('chest');}}
  }
  function hurtPlayer(amount){
    if(player.invuln>0)return;player.hp-=Math.ceil(amount);player.invuln=.72;applyShake(7);sfx('hurt');effects.push({type:'hurt',x:player.x,y:player.y,t:.3,max:.3});
    if(player.hp<=0)endRun(false);
  }

  function updateGems(dt,d){
    for(const g of gems){
      g.x+=g.vx*dt;g.y+=g.vy*dt;g.vx*=Math.pow(.03,dt);g.vy*=Math.pow(.03,dt);
      const dd=dist(g,player);
      if(dd<d.magnet){const a=Math.atan2(player.y-g.y,player.x-g.x),sp=280+(d.magnet-dd)*4;g.x+=Math.cos(a)*sp*dt;g.y+=Math.sin(a)*sp*dt;}
      if(dd<player.r+8){g.collected=true;gainXp(g.value);}
    }
    gems=gems.filter(g=>!g.collected&&dist(g,player)<900);
  }
  function gainXp(v){
    player.xp+=v*player.xpMul;
    while(player.xp>=player.nextXp){player.xp-=player.nextXp;player.level++;player.nextXp=Math.floor(18+player.level*9+Math.pow(player.level,1.35)*2);pendingLevels++;if(RELICS[save.equippedRelics[player.character]]?.type==='levelHeal')player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.08);}
    if(pendingLevels>0&&state==='playing')openLevelUp();
  }

  function makeChoices(){
    const pool=[];
    for(const [id,w] of Object.entries(WEAPONS)){const lv=player.weapons[id]||0;if(lv<w.max)pool.push({kind:'weapon',id,...w,lv});}
    for(const [id,p] of Object.entries(PASSIVES)){const lv=player.passives[id]||0;if(lv<p.max)pool.push({kind:'passive',id,...p,lv});}
    pool.sort(()=>Math.random()-.5); const chosen=[];
    while(pool.length&&chosen.length<3){const x=pool.pop();if(!chosen.some(c=>c.id===x.id))chosen.push(x);}
    return chosen;
  }
  function openLevelUp(){
    state='levelup';sfx('level');const choices=makeChoices();
    $('#upgrade-cards').innerHTML=choices.map((c,i)=>`<button class="upgrade-card ${c.kind}" data-choice="${i}"><span class="number">${i+1}</span><span class="up-icon">${c.icon}</span><span class="tag">${c.kind==='weapon'?`${c.school==='physical'?'物理':'法术'}武器`:'装备'} · ${c.lv?'强化':'新获得'}</span><h3>${c.name}</h3><p>${c.desc}</p><span class="levels">${c.lv?`Lv.${c.lv} → Lv.${c.lv+1}`:'加入本局装备'}</span></button>`).join('');
    $('#level-modal').classList.remove('hidden');
    document.querySelectorAll('[data-choice]').forEach(btn=>btn.onclick=()=>chooseUpgrade(choices[+btn.dataset.choice]));
  }
  function chooseUpgrade(c){
    if(c.kind==='weapon')player.weapons[c.id]=(player.weapons[c.id]||0)+1;
    else { player.passives[c.id]=(player.passives[c.id]||0)+1;if(c.id==='heart'){player.maxHp+=20;player.hp=Math.min(player.maxHp,player.hp+20);} }
    pendingLevels--;$('#level-modal').classList.add('hidden');updateLoadout();
    if(pendingLevels>0)openLevelUp(); else {state='playing';last=performance.now();}
  }

  function updateLoadout(){
    const all=[...Object.entries(player.weapons).map(([id,lv])=>({icon:WEAPONS[id].icon,lv,title:`${WEAPONS[id].name} · ${WEAPONS[id].school==='physical'?'物理':'法术'}`})),...Object.entries(player.passives).map(([id,lv])=>({icon:PASSIVES[id].icon,lv,title:PASSIVES[id].name}))];
    $('#loadout').innerHTML=all.map(x=>`<div class="slot" title="${x.title}">${x.icon}<small>${x.lv}</small></div>`).join('');
  }
  function updateHud(){
    if(!player)return;$('#hp-bar').style.width=`${Math.max(0,player.hp/player.maxHp*100)}%`;$('#hp-text').textContent=`${Math.ceil(player.hp)} / ${player.maxHp}`;
    $('#xp-bar').style.width=`${player.xp/player.nextXp*100}%`;$('#level-text').textContent=player.level;$('#kills-text').textContent=kills;$('#timer-text').textContent=formatTime(elapsed);
    const duration=STAGES[save.selectedStage].duration,progress=clamp(elapsed/duration,0,1);$('#stage-progress-fill').style.width=`${progress*100}%`;$('#progress-percent').textContent=boss?'首领战':`${Math.floor(progress*100)}%`;
    $('#progress-label').textContent=boss?'击败关卡首领':`距离首领：${formatTime(Math.max(0,duration-elapsed))}`;
    $('#wave-text').textContent=progress>.86?'首领将至':progress>.62?'深夜狂潮':progress>.36?'花影躁动':progress>.15?'魔物渐多':STAGES[save.selectedStage].name;
    const pct=player.abilityCd/player.abilityMax;$('#ability-cooldown').style.width=`${pct*100}%`;$('#ability-state').textContent=player.abilityCd>0?`${player.abilityCd.toFixed(1)} 秒`:'Q / E / Space · 准备就绪';
  }

  function pause(){ if(state==='playing'){state='paused';$('#pause-modal').classList.remove('hidden');}else if(state==='paused'){state='playing';$('#pause-modal').classList.add('hidden');last=performance.now();} }
  function endRun(won){
    if(state==='gameover')return;state='gameover';victory=won;
    const stage=STAGES[save.selectedStage],first=won&&!save.clears[save.selectedStage];
    const base=Math.floor(kills*.4+elapsed/12+(won?65:0));coinsRun+=Math.floor(base*(1+save.meta.fortune*.03+talentBonus('fortune'))*stage.reward)+(first?stage.first:0);
    if(won){save.clears[save.selectedStage]=(save.clears[save.selectedStage]||0)+1;if(first){runSeals+=stage.seals;runCores+=stage.cores;if(!save.skins.includes(stage.skin))save.skins.push(stage.skin);if(!save.relics.includes(stage.relic))save.relics.push(stage.relic);}}
    save.coins+=coinsRun;save.seals+=runSeals;save.cores+=runCores;save.bestTime=Math.max(save.bestTime,elapsed);save.totalKills+=kills;persist();
    $('#result-eyebrow').textContent=won?'STAGE CLEAR!':'RUN COMPLETE';$('#result-title').textContent=won?(first?`首通成功！获得 ${stage.skinName}`:`${stage.name}巡游完成`):'今晚辛苦啦';
    $('#result-time').textContent=formatTime(elapsed);$('#result-kills').textContent=kills;$('#result-level').textContent=player.level;$('#result-seals').textContent=runSeals;$('#result-cores').textContent=runCores;$('#result-coins').textContent=coinsRun;
    $('#pause-modal').classList.add('hidden');$('#level-modal').classList.add('hidden');$('#gameover-modal').classList.remove('hidden');
    playMusic('lobby');
  }

  function worldToScreen(x,y){return{x:x-camera.x+W/2,y:y-camera.y+H/2};}
  function draw(){
    const sx=shake?rand(-shake,shake):0,sy=shake?rand(-shake,shake):0;ctx.save();ctx.translate(sx,sy);
    drawGround(); drawGems(); drawPickups(); drawEffects(false); drawProjectiles(); drawEnemies(); drawMoonBlades(); drawParticles(); drawPlayer(); drawEffects(true); drawFloaters();ctx.restore();
  }
  function drawGround(){
    const palettes={garden:['#1b3040','#1d3444','#203748','#385263'],forest:['#17362f','#1b3c32','#204236','#42654d'],ruins:['#222d4b','#263251','#2b3859','#526180'],ember:['#40211f','#4a2622','#542b25','#8c4a38'],observatory:['#182f43','#1d374d','#234057','#53748b'],void:['#241d3d','#2b2248','#312750','#6b5691']},pal=palettes[save.selectedStage];
    ctx.fillStyle=pal[0];ctx.fillRect(-10,-10,W+20,H+20);
    const size=48,ox=(((-camera.x+W/2)%size)+size)%size,oy=(((-camera.y+H/2)%size)+size)%size;
    for(let y=oy-size;y<H+size;y+=size)for(let x=ox-size;x<W+size;x+=size){const wx=Math.floor((x+camera.x-W/2)/size),wy=Math.floor((y+camera.y-H/2)/size);ctx.fillStyle=(wx+wy)%2?pal[1]:pal[2];ctx.fillRect(x,y,size,size);if(((wx*17+wy*31)%11+11)%11===0){ctx.fillStyle=pal[3];ctx.fillRect(x+9,y+12,3,3);ctx.fillRect(x+13,y+9,2,5);}}
    ctx.fillStyle='rgba(9,13,29,.25)';ctx.fillRect(0,0,W,H);
  }
  function drawGems(){for(const g of gems){const p=worldToScreen(g.x,g.y);ctx.fillStyle='#ffe46b';ctx.fillRect(p.x-3,p.y-5,6,10);ctx.fillStyle='#fff7c2';ctx.fillRect(p.x-1,p.y-3,2,4);}}
  function drawParticles(){for(const q of particles){const p=worldToScreen(q.x,q.y),a=Math.max(0,q.t/q.max);ctx.globalAlpha=a;ctx.fillStyle=q.color;const s=Math.max(1,Math.round(q.size*a));ctx.fillRect(Math.round(p.x-s/2),Math.round(p.y-s/2),s,s);if(s>3){ctx.globalAlpha=a*.35;ctx.fillRect(Math.round(p.x-s),Math.round(p.y-s),s*2,s*2);}}ctx.globalAlpha=1;}
  function drawPickups(){for(const q of pickups){const p=worldToScreen(q.x,q.y),y=p.y+Math.sin(q.bob)*3;ctx.fillStyle='rgba(5,8,18,.35)';ctx.fillRect(p.x-11,y+10,22,5);ctx.fillStyle=q.type==='magnet'?'#d45678':q.type==='heart'?'#ff7994':q.type==='tea'?'#71d5bd':'#d9a94b';ctx.fillRect(p.x-10,y-10,20,20);ctx.fillStyle='#fff2c1';ctx.font='bold 15px monospace';ctx.textAlign='center';ctx.fillText(q.type==='magnet'?'U':q.type==='heart'?'+':q.type==='tea'?'»':'✦',p.x,y+5);ctx.textAlign='left';}}
  function drawPlayer(){
    const p=worldToScreen(player.x,player.y),c=CHARACTERS[player.character],skinId=save.selectedSkins[player.character],skin=SKINS[skinId],body=skinId.includes('snow')||skinId.includes('wedding')?'#e9edf1':skinId.includes('maid')?'#302d43':skinId.includes('rose')||skinId.includes('nocturne')?'#5d1832':skinId.includes('festival')?'#ad6936':skinId.includes('void')?'#403373':player.character==='luna'?'#9b3650':player.character==='yoyo'?'#344f76':player.character==='nami'?'#17766f':player.character==='sera'?'#315d9b':'#392a58';ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(1.22,1.22);if(player.invuln>0&&Math.floor(player.invuln*14)%2)ctx.globalAlpha=.35;
    if(heroAtlas&&heroAtlas.complete&&heroAtlas.naturalWidth){const order=['milu','luna','yoyo','vera','nami','sera'],idx=order.indexOf(player.character),col=idx%3,row=Math.floor(idx/3),sw=heroAtlas.naturalWidth/3,sh=heroAtlas.naturalHeight/2,bob=Math.sin(elapsed*8)*1.5,flip=Math.cos(player.dir)<0?-1:1;ctx.fillStyle='rgba(4,7,16,.38)';ctx.beginPath();ctx.ellipse(0,24,23,8,0,0,Math.PI*2);ctx.fill();if(player.abilityCd<=0){ctx.strokeStyle='rgba(255,224,117,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,35+Math.sin(elapsed*5)*2,0,Math.PI*2);ctx.stroke();}ctx.scale(flip,1);ctx.filter=skinId.includes('starlight')?'hue-rotate(24deg) saturate(1.15)':skinId.includes('maid')?'hue-rotate(-18deg)':skinId.includes('snow')?'saturate(.65) brightness(1.18)':skinId.includes('rose')?'saturate(1.3)':skinId.includes('festival')?'hue-rotate(24deg)':skinId.includes('void')?'hue-rotate(38deg)':skinId.includes('aurora')?'hue-rotate(165deg) brightness(1.15)':'none';ctx.drawImage(heroAtlas,col*sw,row*sh,sw,sh,-49,-67+bob,98,98);ctx.filter='none';ctx.restore();return;}
    ctx.fillStyle='rgba(5,8,18,.35)';ctx.fillRect(-11,10,23,6);
    ctx.fillStyle=body;ctx.fillRect(-12,-12,24,25);ctx.fillStyle=skin?.cape||c.cape;ctx.fillRect(-15,-2,6,18);ctx.fillRect(9,-2,6,18);ctx.fillStyle='#f2ceb9';ctx.fillRect(-8,-17,16,14);
    ctx.fillStyle=c.hair;ctx.fillRect(-11,-21,22,8);ctx.fillRect(-12,-17,6,11);ctx.fillRect(6,-17,6,11);
    if(player.character==='milu'){ctx.fillStyle='#24203b';ctx.fillRect(-14,-24,28,5);ctx.fillRect(-7,-32,15,9);ctx.fillStyle='#ffd166';ctx.fillRect(3,-28,3,3);}
    if(player.character==='luna'){ctx.fillStyle='#ece5cb';ctx.fillRect(-12,-25,24,6);ctx.fillStyle='#b7afbd';ctx.fillRect(-9,-29,18,6);ctx.fillStyle='#ffd166';ctx.fillRect(-2,-31,4,5);}
    if(player.character==='yoyo'){ctx.fillStyle='#4d6685';ctx.fillRect(-13,-25,26,5);ctx.fillRect(7,-29,8,8);ctx.fillStyle='#eef3e6';ctx.fillRect(10,-32,3,8);}
    if(player.character==='vera'){ctx.fillStyle='#301927';ctx.fillRect(-12,-26,24,6);ctx.fillRect(-14,-22,5,18);ctx.fillRect(9,-22,5,18);ctx.fillStyle='#b72f57';ctx.fillRect(-2,-28,4,5);}
    if(player.character==='nami'){ctx.fillStyle='#eee4d8';ctx.beginPath();ctx.moveTo(-11,-22);ctx.lineTo(-7,-36);ctx.lineTo(-1,-22);ctx.fill();ctx.beginPath();ctx.moveTo(11,-22);ctx.lineTo(7,-36);ctx.lineTo(1,-22);ctx.fill();ctx.fillStyle='#d59683';ctx.fillRect(-7,-31,3,6);ctx.fillRect(4,-31,3,6);}
    if(player.character==='sera'){ctx.fillStyle='#dce8ee';ctx.fillRect(-12,-25,24,5);ctx.fillStyle='#e9b85f';ctx.fillRect(-9,-15,18,4);ctx.fillStyle='#315d9b';ctx.fillRect(-14,-4,4,13);ctx.fillRect(10,-4,4,13);}
    ctx.fillStyle='#3a3154';ctx.fillRect(-4,-11,2,3);ctx.fillRect(4,-11,2,3);ctx.fillStyle='#e77891';ctx.fillRect(-1,-7,3,2);
    ctx.fillStyle='#ece5cb';ctx.fillRect(-6,10,5,8);ctx.fillRect(2,10,5,8);ctx.fillStyle='#5b3b45';ctx.fillRect(-7,17,6,4);ctx.fillRect(2,17,6,4);
    if(player.character==='milu'){ctx.strokeStyle='#c79a55';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(10,-1);ctx.lineTo(19,-18);ctx.stroke();ctx.fillStyle='#ffe46b';ctx.fillRect(16,-22,7,7);}
    if(player.character==='luna'){ctx.fillStyle='#e2d9cb';ctx.fillRect(10,-3,13,7);ctx.fillStyle='#936477';ctx.fillRect(20,-1,5,3);}
    if(player.character==='yoyo'){ctx.strokeStyle='#b7894b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(14,-4,9,-1.5,1.5);ctx.stroke();}
    if(player.character==='vera'){ctx.strokeStyle='#e05a72';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(10,-3);ctx.lineTo(28,-13);ctx.stroke();}
    if(player.character==='nami'){ctx.fillStyle='#54d9aa';ctx.fillRect(11,-6,9,13);ctx.fillStyle='#fff2bd';ctx.fillRect(14,-9,3,4);}
    if(player.character==='sera'){ctx.fillStyle='#8ecfff';ctx.fillRect(10,-7,25,8);ctx.fillStyle='#d9bb68';ctx.fillRect(31,-5,6,4);}
    ctx.restore();
  }
  function drawEnemies(){for(const e of enemies){const p=worldToScreen(e.x,e.y);ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));if(e.hit)ctx.globalAlpha=.55;
    if(enemyAtlas&&enemyAtlas.complete&&enemyAtlas.naturalWidth){const map={slime:0,bat:1,shroom:2,knight:3,archer:4,mage:5},idx=e.type==='boss'?(e.final?7:6):map[e.type],col=idx%4,row=Math.floor(idx/4),sw=enemyAtlas.naturalWidth/4,sh=enemyAtlas.naturalHeight/2,size=e.type==='boss'?(e.final?128:98):e.type==='knight'?76:64,bob=e.type==='bat'?Math.sin(elapsed*10+e.x)*4:Math.sin(elapsed*4+e.x*.01)*1.5;ctx.globalAlpha=1;ctx.fillStyle='rgba(4,7,16,.38)';ctx.beginPath();ctx.ellipse(0,size*.28,size*.28,size*.09,0,0,Math.PI*2);ctx.fill();ctx.filter=e.freeze?'hue-rotate(145deg) brightness(1.35)':e.hit?'brightness(2) saturate(.2)':'none';ctx.drawImage(enemyAtlas,col*sw,row*sh,sw,sh,-size/2,-size*.62+bob,size,size);ctx.filter='none';if(e.type!=='boss'&&e.hp<e.maxHp){ctx.fillStyle='#151323';ctx.fillRect(-e.r,-e.r-15,e.r*2,4);ctx.fillStyle='#e35e78';ctx.fillRect(-e.r,-e.r-15,e.r*2*(e.hp/e.maxHp),4);}ctx.restore();continue;}
    ctx.fillStyle='rgba(4,7,16,.32)';ctx.fillRect(-e.r,e.r-2,e.r*2,5);ctx.fillStyle=e.freeze?'#82dce0':e.color;
    if(e.type==='slime'){ctx.fillRect(-12,-5,24,16);ctx.fillRect(-8,-11,16,7);ctx.fillStyle='#21303d';ctx.fillRect(-6,0,3,3);ctx.fillRect(5,0,3,3);}
    else if(e.type==='bat'){ctx.fillRect(-7,-6,14,13);ctx.fillRect(-18,-9,11,9);ctx.fillRect(7,-9,11,9);ctx.fillStyle='#ffcf72';ctx.fillRect(-4,-2,2,2);ctx.fillRect(3,-2,2,2);}
    else if(e.type==='shroom'){ctx.fillRect(-7,-2,14,16);ctx.fillStyle=e.freeze?'#82dce0':'#e87983';ctx.fillRect(-16,-12,32,11);ctx.fillRect(-11,-17,22,6);ctx.fillStyle='#fff2cc';ctx.fillRect(-8,-13,4,4);ctx.fillRect(7,-10,4,4);}
    else if(e.type==='knight'){ctx.fillRect(-14,-13,28,28);ctx.fillStyle='#364a5a';ctx.fillRect(-11,-9,22,8);ctx.fillStyle='#f0ce66';ctx.fillRect(-7,-6,3,2);ctx.fillRect(5,-6,3,2);}
    else if(e.type==='archer'){ctx.fillRect(-10,-10,20,24);ctx.fillStyle='#493d35';ctx.fillRect(-8,-16,16,8);ctx.strokeStyle='#e1bd72';ctx.lineWidth=2;ctx.beginPath();ctx.arc(12,-1,8,-1.5,1.5);ctx.stroke();ctx.fillStyle='#fff0a5';ctx.fillRect(-5,-5,3,3);ctx.fillRect(3,-5,3,3);}
    else if(e.type==='mage'){ctx.fillRect(-12,-8,24,24);ctx.fillStyle='#344b91';ctx.fillRect(-15,-16,30,7);ctx.beginPath();ctx.moveTo(-8,-16);ctx.lineTo(0,-29);ctx.lineTo(9,-16);ctx.fill();ctx.fillStyle='#9be4ff';ctx.fillRect(-5,-6,3,3);ctx.fillRect(3,-6,3,3);}
    else {ctx.fillRect(-35,-22,70,53);ctx.fillRect(-24,-36,48,20);ctx.fillStyle='#271b3b';ctx.fillRect(-15,-13,8,8);ctx.fillRect(8,-13,8,8);ctx.fillStyle='#ffcf72';ctx.fillRect(-12,-10,3,3);ctx.fillRect(11,-10,3,3);ctx.fillStyle='#6d3157';ctx.fillRect(-43,-4,11,28);ctx.fillRect(32,-4,11,28);}
    if(e.type!=='boss'&&e.hp<e.maxHp){ctx.fillStyle='#151323';ctx.fillRect(-e.r,-e.r-8,e.r*2,3);ctx.fillStyle='#e35e78';ctx.fillRect(-e.r,-e.r-8,e.r*2*(e.hp/e.maxHp),3);}ctx.restore();}}
  function drawProjectiles(){for(const p of projectiles){const q=worldToScreen(p.x,p.y);ctx.save();ctx.translate(q.x,q.y);if(p.hostile){ctx.fillStyle='#f05c8d';ctx.fillRect(-5,-5,10,10);ctx.fillStyle='#ffb0c7';ctx.fillRect(-2,-2,4,4);}else if(p.type==='star'){ctx.fillStyle='#ffe36e';ctx.fillRect(-6,-2,12,4);ctx.fillRect(-2,-6,4,12);ctx.fillStyle='#fff9c7';ctx.fillRect(-2,-2,4,4);}else if(p.type==='firefly'){ctx.fillStyle='#8ff0c8';ctx.fillRect(-4,-4,8,8);}else if(['needle','arrow','rapier','rail'].includes(p.type)){ctx.rotate(Math.atan2(p.vy,p.vx));ctx.fillStyle=p.type==='arrow'?'#ffd27d':p.type==='rapier'?'#ff6d91':p.type==='rail'?'#82dfff':'#e8e4ff';ctx.fillRect(p.type==='rail'?-18:-9,p.type==='rail'?-5:-2,p.type==='rail'?36:18,p.type==='rail'?10:4);if(p.type==='arrow'){ctx.fillRect(5,-5,4,3);ctx.fillRect(5,2,4,3);}}else if(p.type==='axe'){ctx.rotate(elapsed*9);ctx.fillStyle='#d8e3ea';ctx.fillRect(-8,-4,16,8);ctx.fillStyle='#9d704f';ctx.fillRect(-2,-10,4,20);}else{ctx.fillStyle='#ffd1ed';ctx.font='14px serif';ctx.fillText('♪',-5,5);}ctx.restore();}}
  function drawMoonBlades(){const lv=player.weapons.moons||0;if(!lv)return;const count=1+Math.floor(lv/2),rad=50+lv*3;for(let i=0;i<count;i++){const a=elapsed*(2.2+lv*.12)+i*Math.PI*2/count,p=worldToScreen(player.x+Math.cos(a)*rad,player.y+Math.sin(a)*rad);ctx.fillStyle='#e8e0ff';ctx.fillRect(p.x-6,p.y-7,8,14);ctx.fillStyle='#8d79d4';ctx.fillRect(p.x+2,p.y-4,4,8);}}
  function drawEffects(top){ctx.save();if(top)ctx.globalCompositeOperation='lighter';for(const e of effects){const p=worldToScreen(e.x,e.y),k=1-e.t/e.max;if(!top&&(e.type==='meteorMark'||e.type==='warning')){ctx.strokeStyle=e.type==='warning'?'#ff5f84':'#ffd166';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,(e.r||120)*(1-k*.25),0,Math.PI*2);ctx.stroke();}
    if(top&&e.type==='nova'){ctx.strokeStyle=`rgba(150,235,255,${1-k})`;ctx.lineWidth=8*(1-k);ctx.beginPath();ctx.arc(p.x,p.y,e.r*k,0,Math.PI*2);ctx.stroke();ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,e.r*k*.72,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4+elapsed;ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*e.r*k*.3,p.y+Math.sin(a)*e.r*k*.3);ctx.lineTo(p.x+Math.cos(a)*e.r*k,p.y+Math.sin(a)*e.r*k);ctx.stroke();}}
    if(top&&e.type==='slash'){ctx.strokeStyle=`rgba(255,235,180,${1-k})`;ctx.lineWidth=8;ctx.beginPath();ctx.arc(p.x,p.y,e.r,e.a-1.1,e.a+1.1);ctx.stroke();ctx.strokeStyle=`rgba(255,110,160,${(1-k)*.65})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,e.r-9,e.a-1,e.a+1);ctx.stroke();}
    if(top&&e.type==='shield'){ctx.strokeStyle=`rgba(255,160,195,${.35+Math.sin(elapsed*8)*.2})`;ctx.lineWidth=5;ctx.beginPath();ctx.arc(p.x,p.y,e.r,0,Math.PI*2);ctx.stroke();}
    if(top&&e.type==='dash'){const p2=worldToScreen(e.x2,e.y2);ctx.strokeStyle=`rgba(255,70,110,${1-k})`;ctx.lineWidth=18*(1-k);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();}
    if(top&&e.type==='beam'){const p2=worldToScreen(e.x2,e.y2);ctx.strokeStyle=`rgba(100,205,255,${1-k})`;ctx.lineWidth=24*(1-k);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();ctx.strokeStyle='#eaffff';ctx.lineWidth=5;ctx.stroke();}
    if(top&&e.type==='meteorMark'&&e.t<.08&&!e.done){ctx.fillStyle='rgba(255,199,90,.6)';ctx.beginPath();ctx.arc(p.x,p.y,e.r,0,Math.PI*2);ctx.fill();enemies.forEach(n=>{if(!n.dead&&Math.hypot(n.x-e.x,n.y-e.y)<e.r+n.r)damageEnemy(n,e.damage,derived(),e.school);});e.done=true;e.t=0;applyShake(10);}
  }ctx.restore();}
  function drawFloaters(){ctx.textAlign='center';ctx.font='bold 11px monospace';for(const f of floaters){const p=worldToScreen(f.x,f.y);ctx.globalAlpha=f.t/.55;ctx.fillStyle=f.crit?'#fff19a':'#fff';ctx.fillText(f.crit?'✦'+f.text:f.text,p.x,p.y);}ctx.globalAlpha=1;ctx.textAlign='left';}

  $('#start-btn').onclick=startRun;$('#again-btn').onclick=startRun;
  $('#open-meta-btn').onclick=()=>{renderMeta();show('#meta');};$('#close-meta-btn').onclick=()=>{renderMeta();show('#menu');};
  $('#open-roster-btn').onclick=$('#quick-character').onclick=()=>{renderRoster();show('#roster');};
  $('#open-stages-btn').onclick=$('#quick-stage').onclick=()=>{renderStages();show('#stages');};
  $('#open-armory-btn').onclick=()=>{renderRelics();show('#armory');};
  $('#open-shop-btn').onclick=()=>{renderShop();show('#shop');};
  $('#redeem-btn').onclick=redeemCode;$('#redeem-input').addEventListener('keydown',e=>{if(e.key==='Enter')redeemCode();});
  $('#open-settings-btn').onclick=()=>{renderSettings();show('#settings');};
  document.querySelectorAll('.back-home').forEach(b=>b.onclick=()=>{renderHome();show('#menu');});
  $('#gift-btn').onclick=claimGift;
  bindSetting('#shake-setting','shake','value');bindSetting('#damage-setting','damage');bindSetting('#music-setting','music');bindSetting('#sfx-setting','sfx');bindSetting('#volume-setting','volume','value');
  $('#home-btn').onclick=()=>{renderMeta();state='menu';show('#menu');playMusic('lobby');};
  $('#resume-btn').onclick=pause;$('#quit-btn').onclick=()=>endRun(false);
  $('#reset-meta-btn').onclick=()=>{if(confirm('要返还全部局外成长并重置吗？')){let refund=0;for(const [id,m] of Object.entries(META))for(let i=0;i<save.meta[id];i++)refund+=Math.floor(m.base*Math.pow(1.38,i));save.coins+=refund;save.meta={vitality:0,power:0,haste:0,fortune:0};persist();renderMeta();}};
  addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(state==='playing'&&['KeyQ','KeyE','Space'].includes(e.code)&&!e.repeat)useAbility();if((e.code==='Escape'||e.code==='KeyP')&&(state==='playing'||state==='paused'))pause();if(state==='levelup'&&['Digit1','Digit2','Digit3'].includes(e.code)){document.querySelector(`[data-choice="${+e.code.at(-1)-1}"]`)?.click();}if(state==='menu'&&e.code==='Enter')startRun();});
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('pointerdown',()=>playMusic(state==='playing'?'battle':'lobby'),{once:true});
  renderMeta();
})();
