// THEME, BRANDING, ANIMATIONS, BOTTOM NAV
// ═══════════════════════════════════════════════════
const ACCENTS=[['#c9a84c','#1b1b1b','Gold'],['#3b82f6','#ffffff','Blue'],['#14b8a6','#06231f','Teal'],['#8b5cf6','#ffffff','Purple'],['#e11d48','#ffffff','Rose'],['#22c55e','#06210f','Green'],['#f97316','#1b1b1b','Orange']];
function onColor(hex){const h=hex.replace('#','');const r=parseInt(h.substr(0,2),16),g=parseInt(h.substr(2,2),16),b=parseInt(h.substr(4,2),16);return (r*299+g*587+b*114)/1000>150?'#1b1b1b':'#ffffff';}
function getBrand(){return (settings&&settings.brand)||_lsGet('brand',null)||{name:'Mohamed Zayed',sub:'SAT Math',accent:'#c9a84c',theme:'dark'};}
function applyBrand(b){
  b=b||getBrand(); _lsSet('brand',b);
  const r=document.documentElement.style;
  r.setProperty('--accent',b.accent||'#c9a84c'); r.setProperty('--on-accent',onColor(b.accent||'#c9a84c'));
  const nm=b.name||'Mohamed Zayed';
  ['lb-name','sb-name','ldr-name'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=nm;});
  const ls=document.getElementById('lb-sub');if(ls)ls.textContent=b.sub||'SAT Math';
  const lt=document.getElementById('lb-tag');if(lt)lt.textContent=b.tagline||(typeof tr==='function'?tr('tag'):'Road to 800');
  if(typeof applyLang==='function'&&document.getElementById('lfoot'))try{applyLang();}catch(e){}
  document.title=nm+' — '+(b.sub||'SAT Math');
  applyTheme();
}
function curTheme(){return _lsGet('theme',null)||getBrand().theme||'dark';}
function applyTheme(){
  const t=curTheme(); document.documentElement.dataset.theme=t;
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='light'?'#ffffff':'#080808';
  const sw=document.getElementById('thsw');
  if(sw)sw.textContent=t==='light'?'Light mode':'Dark mode';
  document.querySelectorAll('.thtog').forEach(b=>b.setAttribute('aria-pressed',t==='light'));
}
function toggleTheme(){
  const r=document.documentElement,next=curTheme()==='light'?'dark':'light';
  _lsSet('theme',next);
  // th-anim switches off per-element colour animations while the theme flips (only the switch knob still slides)
  const flip=()=>{
    r.classList.add('th-anim');applyTheme();
    clearTimeout(window._thT);window._thT=setTimeout(()=>r.classList.remove('th-anim'),600);
  };
  if(!document.startViewTransition||matchMedia('(prefers-reduced-motion:reduce)').matches)return flip();
  const vt=document.startViewTransition(flip);
  [vt.ready,vt.finished].forEach(p=>p.catch(()=>{})); // a quick second click cancels the first fade
}

// staggered entrance for the active page
function animateIn(){
  const pg=document.querySelector('.page.active'); if(!pg)return;
  const els=pg.querySelectorAll('.pb3 .card,.pb3 .stat,.pb3 .lrow,.pb3 .scard,.pb3 .pr-card,.pb3 .qdiv,.pb3 .cd-widget,.pb3 .hero,.pb3 .manage-course-section');
  els.forEach((e,i)=>{if(i>24)return;e.classList.remove('in');void e.offsetWidth;e.style.animationDelay=Math.min(i*45,500)+'ms';e.classList.add('in');});
  pg.querySelectorAll('.sv').forEach(countUp);
}
function countUp(el){
  const txt=el.firstChild&&el.firstChild.nodeType===3?el.firstChild.textContent:el.textContent;
  const raw=String(txt).trim(); if(!/^[\d,]+$/.test(raw))return;
  const tgt=+raw.replace(/,/g,''); if(!tgt)return; const comma=raw.includes(',')||tgt>=1000;
  const node=el.firstChild&&el.firstChild.nodeType===3?el.firstChild:null; const t0=performance.now();
  (function f(n){const p=Math.min(1,(n-t0)/800),v=Math.round(tgt*(1-Math.pow(1-p,3)));const s=comma?v.toLocaleString():String(v);
    if(node)node.textContent=s;else el.textContent=s; if(p<1)requestAnimationFrame(f);})(t0);
}
function buildBnav(){
  const bn=document.getElementById('bnav'); if(!bn)return;
  const items=CR==='student'?[['dashboard','Home'],['curriculum','Lessons'],['my-score','Score'],['my-payments','Pay']]
    :[['dashboard','Home'],['students','Students'],[CR==='teacher'?'payments-admin':'schedule',CR==='teacher'?'Payments':'Schedule'],['curriculum','Lessons']];
  const icon=p=>{const s=document.querySelector(`.sbi[data-p="${p}"] svg`);return s?s.outerHTML:'';};
  bn.innerHTML=items.map(([p,l])=>`<div class="bni" data-bp="${p}" onclick="navTo('${p}')">${icon(p)}<span>${l}</span></div>`).join('')+
    `<div class="bni" onclick="toggleMobSb()"><svg viewBox="0 0 16 16" fill="none"><circle cx="3" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="13" cy="8" r="1.4" fill="currentColor"/></svg><span>More</span></div>`;
  syncBnav();
}
function syncBnav(){const p=_curPage();document.querySelectorAll('.bni').forEach(b=>b.classList.toggle('on',b.dataset.bp===p));}

// ═══════════════════════════════════════════════════
// BRANDING + RATE CARD (Settings)
// ═══════════════════════════════════════════════════
function rateCard(){if(!settings.rateCard)settings.rateCard={max:8,tiers:[{from:2,to:3,price:550},{from:4,to:8,price:450}]};return settings.rateCard;}
function rateFor(n){const rc=rateCard();const t=rc.tiers.find(t=>n>=t.from&&n<=t.to);if(t)return t.price;
  return rc.tiers.slice().sort((a,b)=>Math.abs(a.from-n)-Math.abs(b.from-n))[0]?.price||'';}
function renderBrandCard(){
  const el=document.getElementById('brand-card'); if(!el)return;
  if(CR!=='teacher'){el.style.display='none';return;}
  const b=getBrand(); const rc=rateCard();
  el.innerHTML=`<div class="st" style="margin-bottom:14px">Branding</div>
    <div class="fg"><label class="fl">Name shown on the site</label><input type="text" value="${esc(b.name||'')}" onchange="setBrand('name',this.value)"></div>
    <div class="fg"><label class="fl">Subtitle</label><input type="text" value="${esc(b.sub||'')}" placeholder="SAT Math" onchange="setBrand('sub',this.value)"></div>
    <div class="fg"><label class="fl">Tagline on the login page <span style="font-size:11px;color:var(--text3)">empty = “Road to 800” (and Arabic version)</span></label><input type="text" value="${esc(b.tagline||'')}" placeholder="Road to 800" onchange="setBrand('tagline',this.value.trim())"></div>
    <div class="fg"><label class="fl">Your WhatsApp number <span style="font-size:11px;color:var(--text3)">for “Message teacher” and “Forgot password” links</span></label><input type="tel" value="${esc(b.wa||'')}" placeholder="010 XXXX XXXX" onchange="setBrand('wa',this.value.trim())"></div>
    <div class="fg"><label class="fl">Main colour</label><div>${ACCENTS.map(a=>`<span class="sw ${(b.accent||'').toLowerCase()===a[0]?'on':''}" title="${a[2]}" style="background:${a[0]}" onclick="setBrand('accent','${a[0]}')"></span>`).join('')}
      <label class="sw" title="Custom colour" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative;overflow:hidden"><input type="color" value="${esc(b.accent||'#c9a84c')}" onchange="setBrand('accent',this.value)" style="opacity:0;position:absolute;inset:0;cursor:pointer"></label></div></div>
    <div class="fg"><label class="fl">Default theme for everyone (each person can still switch)</label>
      <div class="seg" style="max-width:260px"><span class="${b.theme!=='light'?'on':''}" onclick="setBrand('theme','dark')">Dark</span><span class="${b.theme==='light'?'on':''}" onclick="setBrand('theme','light')">Light</span></div></div>
    <div class="m-only"><hr class="d">
    <div class="st" style="margin-bottom:10px">Rate card <span style="font-size:11px;color:var(--text3);font-weight:400">— teacher only, students see just their price</span></div>
    <table class="tbl"><thead><tr><th>Students in group</th><th>Price per session (EGP)</th><th></th></tr></thead><tbody>
    ${rc.tiers.map((t,i)=>`<tr><td><input type="number" min="1" value="${t.from}" style="width:60px" onchange="setTier(${i},'from',this.value)"> – <input type="number" min="1" value="${t.to}" style="width:60px" onchange="setTier(${i},'to',this.value)"></td>
      <td><input type="number" min="0" value="${t.price}" onchange="setTier(${i},'price',this.value)"></td><td><button class="btn bxs bd" onclick="delTier(${i})">Del</button></td></tr>`).join('')}
    </tbody></table>
    <div style="display:flex;gap:10px;align-items:center;margin-top:10px;flex-wrap:wrap">
      <button class="btn bsm" onclick="addTier()">+ Add tier</button>
      <span style="font-size:12px;color:var(--text2)">Max students per group</span><input type="number" min="1" value="${rc.max||8}" style="width:70px" onchange="rateCard().max=+this.value;sv('settings',settings);toast2('Saved')">
    </div></div>`;
}
function setBrand(k,v){if(!settings.brand)settings.brand={...getBrand()};settings.brand[k]=v;if(k==='theme')_lsSet('theme',null);sv('settings',settings);applyBrand(settings.brand);renderBrandCard();toast2('Saved');}
function setTier(i,f,v){rateCard().tiers[i][f]=+v;sv('settings',settings);toast2('Saved');}
function addTier(){rateCard().tiers.push({from:1,to:1,price:600});sv('settings',settings);renderBrandCard();}
function delTier(i){rateCard().tiers.splice(i,1);sv('settings',settings);renderBrandCard();}

// ═══════════════════════════════════════════════════
// MONEY LOCK (the code is checked on the server; while locked, no amount reaches this device)
// ═══════════════════════════════════════════════════
function setMoneyLock(st){
  const was=MLOCK; MLOCK=st; document.body.dataset.mlock=st;
  if(was===st||!CU||CR==='student')return;
  loadSettings();   // payment-detail boxes: emptied when locked, filled again when unlocked
  if(st==='locked'){ // leave nothing behind on pages that were already drawn
    ['pay-requests-tab','pay-history-tab','pay-summary-tab','stu-view-body'].forEach(id=>{const e=document.getElementById(id);if(e)e.innerHTML='';});
    ['m-stu-view','m-pay','m-add-student'].forEach(closeModal);
  }
}
const LOCK_ERR={too_short:'Use at least 4 characters.',already_set:'A code is already set.'};
async function moneyLockCall(action,code){
  if(!await savesDone())return 'Your last change is not saved yet. Check your internet and try again.';
  const {data,error}=await withBusy('Checking…',()=>rpc('money_lock',{p_token:TOKEN,p_action:action,p_code:code||null}));
  if(error||!data)return 'Could not connect. Try again.';
  if(data.error==='wrong')return data.left?'Wrong code. '+data.left+(data.left===1?' try':' tries')+' left.':'Wrong code. Wait 15 minutes, then try again.';
  if(data.error==='wait')return 'Too many wrong codes. Try again in '+Math.ceil(data.seconds/60)+' min.';
  if(data.error)return LOCK_ERR[data.error]||'Something went wrong.';
  await Promise.all([loadAllFromDB(),loadPayRequests()]); closeModal('m-mlock'); document.activeElement&&document.activeElement.blur(); rerenderCurrent(); return '';
}
let mlAction='unlock';
function openMoneyLock(action){
  if(CR!=='teacher')return; mlAction=action||'unlock'; const rm=mlAction==='remove';
  document.getElementById('ml-t').textContent=rm?'Remove the code':'Payments are locked';
  document.getElementById('ml-s').textContent=rm?'Payments will show on every device again, without a code.':'Enter the code to show payments and earnings on this device.';
  document.getElementById('ml-go').textContent=rm?'Remove code':'Unlock';
  const i=document.getElementById('ml-code'); i.value=''; document.getElementById('ml-err').textContent='';
  openModal('m-mlock'); setTimeout(()=>i.focus(),60);
}
async function submitMoneyLock(e){
  e.preventDefault(); const i=document.getElementById('ml-code'), er=document.getElementById('ml-err'), b=document.getElementById('ml-go');
  if(!i.value||b.disabled)return; b.disabled=true; er.textContent='';
  try{const m=await moneyLockCall(mlAction,i.value); if(m){er.textContent=m;i.value='';i.focus();}else toast2(mlAction==='remove'?'Code removed':'Unlocked on this device');}finally{b.disabled=false;}
}
async function setMoneyCode(){
  const a=document.getElementById('mlc-1').value,b=document.getElementById('mlc-2').value,er=document.getElementById('mlc-err');
  if(a.length<4){er.textContent=LOCK_ERR.too_short;return;}
  if(a!==b){er.textContent='The two codes are not the same.';return;}
  const m=await moneyLockCall('set',a); if(m)er.textContent=m; else toast2('Payments are now locked');
}
async function lockMoneyNow(){const m=await moneyLockCall('lock'); toast2(m||'Locked on every device');}
function renderPayLock(){
  const el=document.getElementById('pay-lock'); if(!el)return;
  el.innerHTML=moneyLocked()?`<div class="card cp mlk"><div class="mlk-ic">${LOCK_SVG}</div><div class="st">Payments are locked</div>
    <div class="mlk-s">Enter the code to see payments and earnings.</div><button class="btn bw" onclick="openMoneyLock()">Enter code</button></div>`:'';
}
function renderMoneyLockCard(){
  const el=document.getElementById('mlock-card'); if(!el)return;
  if(CR!=='teacher'){el.style.display='none';return;}
  const code=(id,l)=>`<div class="fg"><label class="fl" for="${id}">${l}</label><input type="text" class="codein" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40"></div>`;
  el.innerHTML=`<div class="st mlk-h">${LOCK_SVG} Payments lock</div>`+(
    MLOCK==='none'?`<div class="mlk-s">Hides your earnings, payments and prices behind a code on every device. Student accounts don't change.</div>
      <div class="fg2">${code('mlc-1','New code')}${code('mlc-2','Repeat the code')}</div><div class="mlk-err" id="mlc-err" role="alert"></div>
      <button class="btn bw" onclick="setMoneyCode()">Lock payments</button>`
    :MLOCK==='locked'?`<div class="mlk-s">Locked. Earnings, payments and prices are hidden.</div><button class="btn bw" onclick="openMoneyLock()">Enter code</button>`
    :`<div class="mlk-s">Unlocked on this device only. Other devices still need the code.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn bw" onclick="lockMoneyNow()">Lock now</button><button class="btn" onclick="openMoneyLock('remove')">Remove code</button></div>`);
}

// ═══════════════════════════════════════════════════
// STUDENT LOGIN SHARING (auto ID/password + WhatsApp)
// ═══════════════════════════════════════════════════
function nextStudentId(){const nums=students.map(s=>parseInt(s.id,10)).filter(n=>!isNaN(n));return String(nums.length?Math.max(...nums)+1:101);}
function genPassword(){const c='abcdefghjkmnpqrstuvwxyz23456789';const a=new Uint32Array(6);crypto.getRandomValues(a);const p=[...a].map(x=>c[x%c.length]).join('');return p.slice(0,3)+'-'+p.slice(3);}
function waNumber(ph){let d=String(ph||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('0'))d='20'+d.slice(1);else if(d.length===10&&d.startsWith('1'))d='20'+d;return d;}
function showLoginShare(st){
  const url=location.origin+location.pathname;
  const msg=`Hello ${st.name.split(' ')[0]}! 👋\nYour SAT Math portal login:\n\nWebsite: ${url}\nStudent ID: ${st.id}\nPassword: ${st.pw}\n\nChoose "Student login", then sign in. You can change your password from the menu.`;
  document.getElementById('share-body').innerHTML=`<div style="font-size:13px;color:var(--text2);margin-bottom:12px">Send these details to <b style="color:var(--white)">${esc(st.name)}</b>. The password is shown only now — it's stored scrambled.</div>
    <div class="card cp" style="font-family:ui-monospace,monospace;font-size:13px;line-height:1.8;white-space:pre-wrap">${esc(msg)}</div>`;
  const wa=waNumber(st.phone);
  document.getElementById('share-foot').innerHTML=`<button class="btn" onclick="navigator.clipboard.writeText(${JSON.stringify(msg).replace(/"/g,'&quot;')}).then(()=>toast2('Copied'))">Copy</button>
    ${wa?`<a href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><button class="btn bw">Send on WhatsApp</button></a>`:''}
    <button class="btn" onclick="closeModal('m-share')">Done</button>`;
  openModal('m-share');
}

// ═══════════════════════════════════════════════════
// SCORE PREDICTOR (Digital SAT Math)
// Baseline: College Board official raw→score table (SAT Practice Test 7, paper/linear, Math raw 0–54).
// Adaptive adjustment by Module 2 route, then self-correction from teacher-approved Bluebook results.
// ═══════════════════════════════════════════════════
const LIN54=[[200,200],[210,230],[210,240],[210,250],[210,260],[210,270],[210,280],[230,290],[250,300],[260,310],[280,340],[300,360],[320,360],[330,370],[340,380],[350,390],[360,400],[360,400],[370,410],[380,420],[380,420],[390,430],[400,440],[410,450],[420,460],[430,470],[430,470],[440,480],[450,490],[460,500],[480,520],[490,530],[500,540],[500,560],[510,570],[520,580],[530,590],[540,600],[550,610],[560,620],[580,640],[590,650],[600,660],[610,670],[630,690],[640,700],[650,710],[670,730],[690,750],[700,760],[720,770],[750,780],[770,800],[780,800],[800,800]];
const EASY_CAP=620, EASY_SHIFT=30;
function linMid(r){r=Math.max(0,Math.min(54,r));const i=Math.floor(r),f=r-i;const a=(LIN54[i][0]+LIN54[i][1])/2,b=i<54?(LIN54[i+1][0]+LIN54[i+1][1])/2:a;return a+(b-a)*f;}
function baseScore(m1,hard,m2){const mid=linMid((m1+m2)*54/44);return hard?mid:Math.min(mid-EASY_SHIFT,EASY_CAP);}
function predictWith(data,m1,hard,m2){
  let base=baseScore(m1,hard,m2), sw=0, sr=0;
  data.forEach(d=>{if(d[1]!==(hard?1:0))return;const dist=Math.abs(d[0]-m1)+Math.abs(d[2]-m2);const w=1/(1+dist*dist/4);
    sw+=w; sr+=w*(d[3]-baseScore(d[0],!!d[1],d[2]));});
  const est=base+(sw?sr/(sw+1):0);   // shrinks toward the official table when little data
  return Math.max(200,Math.min(800,Math.round(est/10)*10));
}
function predAccuracy(){ // leave-one-out on approved Bluebook results
  const D=bbModel; if(D.length<3)return null;
  let within=0,abs=0; D.forEach((d,i)=>{const p=predictWith(D.filter((_,j)=>j!==i),d[0],!!d[1],d[2]);const e=Math.abs(p-d[3]);abs+=e;if(e<=30)within++;});
  return {n:D.length,pct:Math.round(within/D.length*100),mae:Math.round(abs/D.length)};
}
function predict(m1,hard,m2){
  const est=predictWith(bbModel,m1,hard,m2); const acc=predAccuracy();
  const half=acc&&acc.n>=8?Math.max(20,Math.round(acc.mae/10)*10):30;
  return {est,lo:Math.max(200,est-half),hi:Math.min(800,est+half)};
}
async function loadBB(){
  if(!TOKEN)return;
  const [a,b]=await Promise.all([rpc('bb_list',{p_token:TOKEN}),rpc('bb_model',{p_token:TOKEN})]);
  if(!a.error)bbResults=a.data||[]; if(!b.error)bbModel=b.data||[];
}
const PS={m1:15,hard:true,m2:14};
function predCard(){
  const r=predict(PS.m1,PS.hard,PS.m2);
  return `<div class="hero glowmove" id="pred-hero"><div class="hl">Estimated math score</div><div class="hn" id="pred-n">${r.est}</div>
    <div style="font-size:12px;opacity:.85;margin-top:6px" id="pred-r">Likely ${r.lo} – ${r.hi}</div></div>
  <div class="card cp" style="margin-top:10px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>Module 1 correct</span><b style="color:var(--accent)" id="pv1">${PS.m1} / 22</b></div>
    <input type="range" min="0" max="22" step="1" value="${PS.m1}" oninput="PS.m1=+this.value;predUpd()"></div>
  <div class="card cp"><div style="font-size:13px;margin-bottom:8px">Module 2 you got</div>
    <div class="seg"><span id="rt-e" class="${PS.hard?'':'on'}" onclick="PS.hard=false;predUpd()">Easier</span><span id="rt-h" class="${PS.hard?'on':''}" onclick="PS.hard=true;predUpd()">Harder</span></div>
    <div style="font-size:11px;color:var(--text3);margin-top:6px">Doing well in Module 1 gives you the harder Module 2, which can reach higher scores.</div></div>
  <div class="card cp"><div style="display:flex;justify-content:space-between;font-size:13px"><span>Module 2 correct</span><b style="color:var(--accent)" id="pv2">${PS.m2} / 22</b></div>
    <input type="range" min="0" max="22" step="1" value="${PS.m2}" oninput="PS.m2=+this.value;predUpd()"></div>`;
}
let _pAnim=null;
function predUpd(){
  const r=predict(PS.m1,PS.hard,PS.m2);
  document.getElementById('pv1').textContent=PS.m1+' / 22'; document.getElementById('pv2').textContent=PS.m2+' / 22';
  document.getElementById('rt-e').className=PS.hard?'':'on'; document.getElementById('rt-h').className=PS.hard?'on':'';
  document.getElementById('pred-r').textContent=`Likely ${r.lo} – ${r.hi}`;
  const el=document.getElementById('pred-n'); const from=+el.textContent||r.est; const t0=performance.now(); cancelAnimationFrame(_pAnim);
  (function f(n){const p=Math.min(1,(n-t0)/350);el.textContent=Math.round((from+(r.est-from)*p)/10)*10;if(p<1)_pAnim=requestAnimationFrame(f);})(t0);
  const h=document.getElementById('pred-hero'); h.style.animation='none'; void h.offsetWidth; h.style.animation='pop .35s var(--ease)';
}
function bbStatus(s){return s==='approved'?'<span class="bge bgr">Approved</span>':s==='rejected'?'<span class="bge br">Rejected</span>':'<span class="bge ba">Pending review</span>';}
function renderMyScore(){
  const el=document.getElementById('my-score-content');
  const mine=bbResults.slice().reverse();
  const appr=bbResults.filter(r=>r.status==='approved');
  const mx=Math.max(800,...appr.map(r=>r.score));
  el.innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;align-items:start">
  <div>${predCard()}<div style="font-size:11px;color:var(--text3);text-align:center;margin-top:4px">An estimate, not an official score. It gets more accurate as real Bluebook results are added.</div></div>
  <div>
    <div class="card cp" style="margin-bottom:12px">
      <div class="st" style="margin-bottom:4px">Add my Bluebook result</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:12px">After a Bluebook practice test, enter your numbers and a screenshot of your score page. Your teacher checks it.</div>
      <div class="fg"><label class="fl">Practice test</label><input type="text" id="bb-test" placeholder="Bluebook Practice Test 4"></div>
      <div class="fg3">
        <div class="fg"><label class="fl">Module 1 correct</label><input type="number" id="bb-m1" min="0" max="22" placeholder="0–22"></div>
        <div class="fg"><label class="fl">Module 2 was</label><select id="bb-rt"><option value="harder">Harder</option><option value="easier">Easier</option></select></div>
        <div class="fg"><label class="fl">Module 2 correct</label><input type="number" id="bb-m2" min="0" max="22" placeholder="0–22"></div>
      </div>
      <div class="fg"><label class="fl">Real Math score from Bluebook</label><input type="number" id="bb-sc" min="200" max="800" step="10" placeholder="200–800"></div>
      <div class="fg"><label class="fl">Screenshot of your Bluebook score page</label><input type="file" id="bb-file" accept="image/*" style="padding:6px"></div>
      <div id="bb-err" style="color:var(--red);font-size:12px;min-height:16px"></div>
      <button class="btn bw" id="bb-submit" onclick="submitBB()">Submit result</button>
    </div>
    ${appr.length?`<div class="card cp" style="margin-bottom:12px"><div class="st" style="margin-bottom:10px">My progress</div>
      <div style="display:flex;align-items:flex-end;gap:6px;height:120px">${appr.slice(-10).map(r=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end">
        <div style="font-size:11px;color:var(--text2)">${r.score}</div><div class="prb" style="width:100%;max-width:34px;height:${Math.max(6,Math.round((r.score-200)/(mx-200)*90))}px;background:var(--accent);border-radius:6px 6px 2px 2px;animation:none;transform-origin:bottom"></div></div>`).join('')}</div></div>`:''}
    ${mine.length?`<div class="card"><table class="tbl"><thead><tr><th>Test</th><th>M1</th><th>M2</th><th>Score</th><th>Status</th></tr></thead><tbody>
      ${mine.map(r=>`<tr><td>${esc(r.test_name||'—')}</td><td>${r.m1}</td><td>${r.m2} <span style="color:var(--text3);font-size:11px">${r.route}</span></td><td style="font-weight:600">${r.score}</td><td>${bbStatus(r.status)}</td></tr>`).join('')}</tbody></table></div>`:''}
  </div></div>`;
}
let _bbBusy=false;
async function submitBB(){
  if(_bbBusy)return; const err=document.getElementById('bb-err'); err.textContent='';
  const m1=+document.getElementById('bb-m1').value, m2=+document.getElementById('bb-m2').value, sc=+document.getElementById('bb-sc').value;
  const rt=document.getElementById('bb-rt').value, test=document.getElementById('bb-test').value.trim(), f=document.getElementById('bb-file').files[0];
  const raw1=document.getElementById('bb-m1').value, raw2=document.getElementById('bb-m2').value;
  if(raw1===''||m1<0||m1>22||raw2===''||m2<0||m2>22){err.textContent='Enter Module 1 and Module 2 correct answers (0–22).';return;}
  if(!sc||sc<200||sc>800||sc%10){err.textContent='Enter the real Math score (200–800, ends in 0).';return;}
  if(!f){err.textContent='Add a screenshot of your Bluebook score page.';return;}
  _bbBusy=true; const b=document.getElementById('bb-submit'); b.textContent='Uploading...';
  try{
    const img=await compressImage(f);
    const {error}=await rpc('bb_submit',{p_token:TOKEN,p_id:'b'+Date.now()+Math.random().toString(36).slice(2,6),p_test:test||'Bluebook practice test',p_m1:m1,p_route:rt,p_m2:m2,p_score:sc,p_image:img});
    if(error){err.textContent='Not submitted: '+error.message+'. Try again.';return;}
    toast2('Result submitted — your teacher will check it'); await loadBB(); renderMyScore(); animateIn();
  } finally {_bbBusy=false; const b2=document.getElementById('bb-submit'); if(b2)b2.textContent='Submit result';}
}
function renderPredictorAdmin(){
  const el=document.getElementById('predictor-content'); const acc=predAccuracy();
  const pend=bbResults.filter(r=>r.status==='pending'); const rest=bbResults.filter(r=>r.status!=='pending').slice().reverse();
  const row=r=>{const p=predictWith(bbModel.filter(d=>!(d[0]===r.m1&&d[2]===r.m2&&d[3]===r.score)),r.m1,r.route==='harder',r.m2);
    return`<tr><td style="font-weight:600">${esc((r.student_name||r.student_id).split(' ').slice(0,2).join(' '))}</td><td>${esc(r.test_name||'—')}</td><td>${r.m1}</td><td>${r.m2} <span style="color:var(--text3);font-size:11px">${r.route}</span></td>
      <td style="font-weight:600">${r.score}</td><td style="color:${Math.abs(p-r.score)<=30?'var(--green)':'var(--amber)'}">${p}</td>
      <td style="white-space:nowrap"><button class="btn bxs" onclick="viewBB('${r.id}')">Screenshot</button>
      ${r.status==='pending'?`<button class="btn bxs bg2" onclick="decideBB('${r.id}',true)">Approve</button><button class="btn bxs bd" onclick="decideBB('${r.id}',false)">Reject</button>`:bbStatus(r.status)}</td></tr>`;};
  const head='<thead><tr><th>Student</th><th>Test</th><th>M1</th><th>M2</th><th>Real</th><th>Predicted</th><th></th></tr></thead>';
  el.innerHTML=`<div class="stats3">
    <div class="stat"><div class="sv" style="color:${acc&&acc.pct>=80?'var(--green)':'var(--amber)'}">${acc?acc.pct:'—'}</div><div class="sl">% within ±30 points</div><div class="sn">${acc?'Tested on '+acc.n+' approved results':'Needs at least 3 approved results'}</div></div>
    <div class="stat"><div class="sv">${acc?acc.mae:'—'}</div><div class="sl">Average error (points)</div><div class="sn">Target: 80% within ±30</div></div>
    <div class="stat"><div class="sv" style="color:${pend.length?'var(--red)':'var(--white)'}">${pend.length}</div><div class="sl">Waiting for your review</div><div class="sn">Only approved results train the predictor</div></div>
  </div>
  ${pend.length?`<div class="st" style="margin-bottom:10px">Waiting for review</div><div class="card" style="margin-bottom:18px"><table class="tbl">${head}<tbody>${pend.map(row).join('')}</tbody></table></div>`:''}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;align-items:start">
    <div><div class="st" style="margin-bottom:10px">Try the predictor</div>${predCard()}</div>
    <div><div class="st" style="margin-bottom:10px">All results</div>${rest.length?`<div class="card"><table class="tbl">${head}<tbody>${rest.map(row).join('')}</tbody></table></div>`:'<div class="empty">No results yet. Students add them from their Score page after each Bluebook practice test.</div>'}</div>
  </div>`;
}
async function decideBB(id,ok){const {error}=await rpc('bb_decide',{p_token:TOKEN,p_id:id,p_approve:ok});if(error){toast2('Not saved — try again');return;}
  await loadBB(); renderPredictorAdmin(); toast2(ok?'Approved — predictor updated':'Rejected');}
async function viewBB(id){toast2('Loading screenshot...');const {data,error}=await rpc('bb_image',{p_token:TOKEN,p_id:id});if(error||!data){toast2('Could not load screenshot');return;}
  document.getElementById('m-sc-title').textContent='Bluebook score screenshot';
  document.getElementById('m-sc-body').innerHTML=`<img src="${esc(data)}" style="max-width:100%;border-radius:var(--r);display:block">`;
  document.getElementById('m-sc-foot').innerHTML=`<button class="btn bw" onclick="closeModal('m-screenshot')">Close</button>`; openModal('m-screenshot');}

// ═══════════════════════════════════════════════════
