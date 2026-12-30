// ═══════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════
const DEFAULT_LESSONS=[
  {n:1,title:'Linear equations in one variable',d:'algebra',q:'3–4'},
  {n:2,title:'Linear equations in two variables',d:'algebra',q:'2–3'},
  {n:3,title:'Linear functions',d:'algebra',q:'2–3'},
  {n:4,title:'Systems of two linear equations',d:'algebra',q:'2–3'},
  {n:5,title:'Linear inequalities in one or two variables',d:'algebra',q:'1–2'},
  {n:6,title:'Equivalent expressions',d:'advmath',q:'2–3'},
  {n:7,title:'Nonlinear equations in one variable',d:'advmath',q:'2–3'},
  {n:8,title:'Systems of equations — nonlinear',d:'advmath',q:'1–2'},
  {n:9,title:'Nonlinear functions',d:'advmath',q:'3–5'},
  {n:10,title:'Ratios, rates & proportional relationships',d:'psdata',q:'1–2'},
  {n:11,title:'Percentages',d:'psdata',q:'1–2'},
  {n:12,title:'One-variable data: distributions & spread',d:'psdata',q:'1'},
  {n:13,title:'Two-variable data & scatterplots',d:'psdata',q:'1'},
  {n:14,title:'Probability & conditional probability',d:'psdata',q:'1'},
  {n:15,title:'Inference from samples & margin of error',d:'psdata',q:'1'},
  {n:16,title:'Evaluating statistical claims',d:'psdata',q:'1'},
  {n:17,title:'Area and volume',d:'geo',q:'1–2'},
  {n:18,title:'Lines, angles & triangles',d:'geo',q:'1'},
  {n:19,title:'Right triangles & trigonometry',d:'geo',q:'1'},
  {n:20,title:'Circles',d:'geo',q:'1–2'},
];
let LESSONS=ld('lessons',DEFAULT_LESSONS);

// Quizzes stored in localStorage for full editability
const DEFAULT_QUIZZES=[
  {id:'q1',def:'Quiz 1 — Algebra',after:5,c:'var(--blue)'},
  {id:'q2',def:'Quiz 2 — Advanced Math',after:9,c:'var(--purple)'},
  {id:'q3',def:'Quiz 3 — Problem Solving & Data Analysis',after:16,c:'var(--teal)'},
  {id:'q4',def:'Quiz 4 — Geometry & Trigonometry',after:20,c:'var(--amber)'},
  {id:'q5',def:'Quiz 5 — Full Review',after:20,c:'var(--gold)'},
];
let QUIZZES=ld('quizzes',DEFAULT_QUIZZES);

const DI={
  algebra:{l:'Algebra',c:'bb',col:'var(--blue)'},
  advmath:{l:'Advanced Math',c:'bp',col:'var(--purple)'},
  psdata:{l:'PS & Data',c:'bt',col:'var(--teal)'},
  geo:{l:'Geometry',c:'ba',col:'var(--amber)'},
  expert:{l:'Expert course',c:'bgold',col:'var(--gold)'},
  extra:{l:'Extra Sessions',c:'bgr',col:'var(--green)'},
};

const SAT_DATES=[
  {d:'2026-05-02',l:'May 2, 2026'},{d:'2026-06-06',l:'June 6, 2026'},
  {d:'2026-08-22',l:'Aug 22, 2026'},{d:'2026-09-12',l:'Sep 12, 2026'},
  {d:'2026-10-03',l:'Oct 3, 2026'},{d:'2026-11-07',l:'Nov 7, 2026'},
  {d:'2026-12-05',l:'Dec 5, 2026'},{d:'2027-03-06',l:'Mar 6, 2027'},
  {d:'2027-05-01',l:'May 1, 2027'},{d:'2027-06-05',l:'Jun 5, 2027'},
];

// ═══════════════════════════════════════════════════
// STORAGE
// ================================================================
// SUPABASE CONFIG & REAL-TIME DATA LAYER
// ================================================================
const SUPA_URL='https://esgebnchiaqwmdbpdrdj.supabase.co';
const SUPA_KEY='sb_publishable_IYqm3-PGDIi4t64vGBEzWQ_b-GUXZtT';
let DB=null;
let DB_READY=false;

// localStorage: ONLY the login token is kept on the device (no cached data, no passwords)
const K='mz4_';
function _lsSet(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
function _lsGet(k,d){try{const v=localStorage.getItem(K+k);return v!==null?JSON.parse(v):d}catch(e){return d}}
// Teacher's "hide balance" switch (kept on this device only): masks money totals, e.g. while screen-sharing
function balHidden(){return moneyLocked()||_lsGet('hidebal',false)===true}
// Money lock: with a code set, the server leaves every amount out until the code is typed on this device
let MLOCK='none';   // 'none' = no code set · 'locked' · 'open' = code typed on this device
function moneyLocked(){return MLOCK==='locked'}
const LOCK_SVG='<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
function money(n){return balHidden()?'••••••':(+n||0).toLocaleString()}
// Money by month (Cairo time). Payment dates are 'YYYY-MM-DD'; the month key is 'YYYY-MM'.
function cairoMonth(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7)}catch(e){return new Date().toISOString().slice(0,7)}}
function monthName(k,short){const[y,m]=k.split('-');return new Date(+y,+m-1,1).toLocaleString('en-US',{month:short?'short':'long',year:'numeric'})}
function otherIncome(k){return +(income&&income[k])||0}
function otherTotal(){return Object.values(income||{}).reduce((a,v)=>a+(+v||0),0)}
function earnedTotal(){return payments.reduce((s,p)=>s+(+p.amount||0),0)+otherTotal()}
function earnedMonth(k){return (paidByMonth()[k]||0)+otherIncome(k)}
function paidByMonth(){const o={};payments.forEach(p=>{const k=/^\d{4}-\d{2}/.test(p.date||'')?p.date.slice(0,7):'';if(!k)return;o[k]=(o[k]||0)+(+p.amount||0)});return o}
function balEye(){if(moneyLocked())return`<button class="bal-eye" type="button" onclick="event.stopPropagation();openMoneyLock()" title="Locked: enter the code" aria-label="Locked: enter the code">${LOCK_SVG}</button>`;return`<button class="bal-eye" type="button" onclick="event.stopPropagation();toggleBal()" title="${balHidden()?'Show amounts':'Hide amounts'}" aria-label="${balHidden()?'Show amounts':'Hide amounts'}">${balHidden()?'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A9.8 9.8 0 0112 5c5 0 9 4.5 10 7-.4 1-1.3 2.4-2.6 3.7M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.8 0 3.5-.6 4.9-1.5"/></svg>':'<svg viewBox="0 0 24 24"><path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'}</button>`}
function toggleBal(){if(moneyLocked())return openMoneyLock();_lsSet('hidebal',!balHidden());if(typeof renderDashboard==='function'&&document.getElementById('dash-stats-row'))renderDashboard();const ps=document.getElementById('pay-summary-tab');if(ps&&ps.innerHTML&&typeof renderPaySummary==='function')renderPaySummary();}
try{Object.keys(localStorage).filter(x=>x.startsWith(K)&&![K+'token',K+'theme',K+'brand',K+'lang',K+'mode',K+'ptoks',K+'pcur',K+'hidebal'].includes(x)).forEach(x=>localStorage.removeItem(x));}catch(e){} // wipe old caches (they held passwords)
let TOKEN=_lsGet('token',null), RT_OK=false;
function ld(k,d){return d;}

// ── Secure server calls (every call carries the login token) ──
const RETRY_SAFE=new Set(['app_load_v2','pr_list','bb_list','bb_model','me','app_save','pr_image','bb_image','public_brand','pr_approve','pr_reject','bb_decide','logout']);
function _netErr(e){return !!e&&(/fetch|network|Failed|timeout|Load failed|503|502|504/i.test(e.message||'')||!e.code);}
// ── Loading indicators: full-screen (boot / sign-in) and a small pill for slow actions ──
function showLoader(msg){const el=document.getElementById('db-loading');if(msg!==undefined)document.getElementById('db-load-msg').textContent=msg;el.classList.remove('hidden');}
function hideLoader(){document.getElementById('db-loading').classList.add('hidden');}
let _busyN=0,_busyT=null;
function busyStart(msg){_busyN++;const t=document.getElementById('mini-ldr-t');if(t)t.textContent=msg||'Loading…';
  if(_busyN===1){clearTimeout(_busyT);_busyT=setTimeout(()=>{if(_busyN>0)document.getElementById('mini-ldr').classList.add('on');},350);}}
function busyEnd(){_busyN=Math.max(0,_busyN-1);if(!_busyN){clearTimeout(_busyT);document.getElementById('mini-ldr').classList.remove('on');}}
async function withBusy(msg,fn){busyStart(msg);try{return await fn();}finally{busyEnd();}}
const BUSY_MSG={pr_submit:'Sending payment…',pr_image:'Loading screenshot…',bb_submit:'Sending score…',bb_image:'Loading screenshot…',pr_approve:'Saving…',pr_reject:'Saving…',bb_decide:'Saving…',
  report_data:'Preparing report…',report_for:'Preparing report…',report_link:'Creating link…',change_password:'Saving…',login_activity:'Loading…'};
async function rpc(fn,args){
  if(!DB) return {data:null,error:{message:'Not connected'}};
  if(BUSY_MSG[fn]){busyStart(BUSY_MSG[fn]);try{return await _rpc(fn,args);}finally{busyEnd();}}
  return _rpc(fn,args);
}
async function _rpc(fn,args){
  let res, tries=RETRY_SAFE.has(fn)?3:1;
  for(let i=0;i<tries;i++){
    try{res=await DB.rpc(fn,args);}catch(e){res={data:null,error:{message:String(e&&e.message||e)}};}
    if(!res.error||!_netErr(res.error)||i===tries-1)break;
    await new Promise(r=>setTimeout(r,[600,1500][i]));   // weak mobile signal: wait and try again
  }
  if(res.error&&/not_logged_in/.test(res.error.message||'')&&CU){toast2('Your login expired — please sign in again');logout();}
  return res;
}
const _lastSave={}, _pendSave={}, _saveT={}; let _inSave=0;
// sv(): save one data key on the server (staff only). Rapid edits are grouped into one save.
function sv(k,v){
  if(k==='session'||k==='payRequests') return;
  if(CR==='student'||!TOKEN) return;
  if(moneyLocked()&&(k==='payments'||k==='income')) return; // this device never received them
  _pendSave[k]=JSON.parse(JSON.stringify(v)); _lastSave[k]=Date.now();
  clearTimeout(_saveT[k]); _saveT[k]=setTimeout(()=>_flushSave(k),450);
  if(k==='payments'||k==='sessions')setTimeout(autoAttend,0);
}
function _flushSave(k){
  if(!(k in _pendSave))return; const val=_pendSave[k]; delete _pendSave[k]; _lastSave[k]=Date.now(); _inSave++;
  rpc('app_save',{p_token:TOKEN,p_key:k,p_value:val}).then(({error})=>{
    _inSave--; _lastSave[k]=Date.now();
    if(error){console.warn('save',k,error.message);_pendSave[k]=_pendSave[k]||val;
      toast2(navigator.onLine?'Save failed — retrying when connection is back':'No internet — your change will save when you reconnect');}
  });
}
// Edits made while payments are locked carry no prices. They must reach the server before the lock opens,
// because only then does the server put the hidden prices back.
async function savesDone(){flushAllSaves();for(let i=0;_inSave&&i<80;i++)await new Promise(r=>setTimeout(r,100));return !_inSave&&!Object.keys(_pendSave).length;}
function flushAllSaves(){Object.keys(_pendSave).forEach(k=>{clearTimeout(_saveT[k]);_flushSave(k);});}
addEventListener('pagehide',flushAllSaves);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAllSaves();});
function _netBanner(on){let b=document.getElementById('net-banner');
  if(!b){b=document.createElement('div');b.id='net-banner';b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:400;background:var(--amber);color:#1b1b1b;text-align:center;font-size:12px;font-weight:600;padding:6px;transform:translateY(-100%);transition:transform .25s';b.textContent='No internet connection — showing the last loaded data';document.body.appendChild(b);}
  b.style.transform=on?'translateY(0)':'translateY(-100%)';}
addEventListener('offline',()=>_netBanner(true));
addEventListener('online',()=>{_netBanner(false);flushAllSaves();syncNow();});

// ── PAYMENT REQUESTS ──
function _fmtTs(t){return t?new Date(t).toLocaleString('en-GB'):'';}
function mapPR(r){return{id:r.id,studentId:r.student_id,studentName:r.student_name,amount:+r.amount||0,method:r.method,
  lesson:r.lesson,extraId:r.extra_id||null,note:r.note,screenshot:true,date:r.date,status:r.status,
  submittedAt:_fmtTs(r.submitted_at),approvedAt:_fmtTs(r.approved_at),_ts:r.submitted_at};}
function upsertLocalPR(row){
  const m=mapPR(row); const i=payRequests.findIndex(x=>x.id===m.id);
  if(i>=0)payRequests[i]=m; else payRequests.push(m);
  payRequests.sort((a,b)=>new Date(a._ts)-new Date(b._ts));
}
async function loadPayRequests(){
  if(!TOKEN)return;
  const {data,error}=await rpc('pr_list',{p_token:TOKEN});
  if(error){console.warn('pr_list:',error.message);return;}
  payRequests=(data||[]).map(mapPR);
}
// Phone screenshots → small JPEG data URL (fast upload on mobile data)
function compressImage(file){
  return new Promise((res,rej)=>{
    const img=new Image(); const url=URL.createObjectURL(file);
    img.onload=()=>{
      const max=1100; let w=img.width,h=img.height;
      if(w>max||h>max){const s=max/Math.max(w,h);w=Math.round(w*s);h=Math.round(h*s);}
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg',0.7)); // ~100–150 KB: readable, keeps the free database small
    };
    img.onerror=()=>{URL.revokeObjectURL(url);
      // browser can't decode (e.g. HEIC on some phones): send as-is if small enough
      const r=new FileReader();r.onload=e=>res(e.target.result);r.onerror=rej;r.readAsDataURL(file);};
    img.src=url;
  });
}

// Load all app data the logged-in user is allowed to see
async function loadAllFromDB(){
  if(!TOKEN)return false;
  if(moneyLocked()&&!await savesDone())return false;
  const {data:m,error}=await rpc('app_load_v2',{p_token:TOKEN});
  if(error||!m){console.warn('DB load:',error&&error.message);return false;}
  if(moneyLocked()&&m.moneyLock!=='locked')['students','classes','settings','notifications'].forEach(k=>{clearTimeout(_saveT[k]);delete _pendSave[k];});
  students=m.students||[]; teachers=m.teachers||[];
  if(m.lessons)LESSONS=m.lessons; if(m.quizzes)QUIZZES=m.quizzes;
  lessonData=m.lessonData||{}; quizData=m.quizData||{};
  payments=m.payments||[]; sessions=m.sessions||[]; notifications=m.notifications||[];
  settings=m.settings||settings; if(m.faqData)faqData=m.faqData;
  extras=m.extras||[]; tests=m.tests||null; testScores=m.testScores||{}; sessRecords=m.sessRecords||{};
  classes=m.classes||[]; classProgress=m.classProgress||{}; lessonGrants=m.lessonGrants||{}; myRate=m.myRate||null; income=(m.income&&typeof m.income==='object')?m.income:{};
  setMoneyLock(CR==='student'?'none':m.moneyLock||'none');
  await Promise.all([loadBB(),loadActivity()]);
  try{autoAttend(true);}catch(e){console.warn('auto attendance',e);}
  // keep CU pointing at the fresh record
  if(CU){const fresh=(CR==='student'?students:teachers).find(x=>x.id===CU.id);if(fresh)CU=fresh;}
  return true;
}

// Live updates: the server only says WHICH data changed; we then re-fetch it securely
function _curPage(){const e=document.querySelector('.sbi.active');return e?e.dataset.p:'';}
function rerenderCurrent(){
  try{updAttBadge();}catch(e){}
  const a=document.activeElement;
  if(a&&a.closest&&a.closest('.main')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return; // don't disturb typing
  const el=document.querySelector('.sbi.active'); if(el&&CU){const p=el.dataset.p;const f=PAGE_RENDER[p];if(f)f();}
  updateDots(); updateSbProg();
}
let _syncT=null,_syncKeys=new Set();
function handleChange(payload){
  if(PMODE&&payload&&payload.new){pRefreshSoon();return;}
  if(!CU||!payload||!payload.new)return;
  const k=payload.new.key;
  if(_lastSave[k]&&Date.now()-_lastSave[k]<3000)return; // our own save echoing back
  _syncKeys.add(k); clearTimeout(_syncT);
  _syncT=setTimeout(async()=>{
    const ks=[..._syncKeys]; _syncKeys.clear();
    if(ks.includes('pay_requests')||ks.includes('money_lock'))await loadPayRequests();
    if(ks.includes('bb_results'))await loadBB();
    if(ks.some(x=>x!=='pay_requests'&&x!=='bb_results'))await loadAllFromDB();
    rerenderCurrent();
  },400);
}
async function syncNow(){
  if(!CU)return;
  const last=Math.max(0,...Object.values(_lastSave));
  if(Object.keys(_pendSave).length||Date.now()-last<3000){setTimeout(syncNow,1500);return;} // let my own save finish first
  await Promise.all([loadAllFromDB(),loadPayRequests()]); rerenderCurrent();
}

// Connect to Supabase
async function initDB(){
  showLoader('Connecting…');
  try{
    DB=window.supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:10}}});
    DB_READY=true;
    DB.channel('changes')
      .on('postgres_changes',{event:'*',schema:'public',table:'app_changes'},handleChange)
      .subscribe(s=>{RT_OK=(s==='SUBSCRIBED');console.log('Realtime:',s);});
    setInterval(()=>{if(!RT_OK&&CU&&document.visibilityState==='visible'&&navigator.onLine)syncNow();},60000);
    // Catch up when a phone/laptop comes back to the tab (mobile browsers pause realtime in background)
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow();});
  }catch(err){
    console.warn('Supabase unavailable:',err);
    document.getElementById('db-load-msg').textContent='Cannot connect — check your internet and refresh';
    return;
  }
  if(!TOKEN)hideLoader();
}

// ═══════════════════════════════════════════════════
// LANGUAGE (stage 1: login + parent page; stage 2 student pages: js/i18n-student.js) & PARENT PORTAL
// ═══════════════════════════════════════════════════
const I18N={
en:{student:'Student',parent:'Parent',teacher:'Teacher',sid:'Student ID',pw:'Password',user:'Username',signin:'Sign in',
 forgot:'Forgot your password? Ask Mr. Mohamed on WhatsApp.',pHelp:"Use your child's student ID and password.",
 needS:'Student ID and password are required.',needT:'Username and password are required.',noconn:'Cannot connect — check your internet and refresh.',
 cant:'Cannot sign in right now. Please try again.',badS:'Invalid student ID or password.',badT:'Invalid username or password.',
 locked:'Too many wrong attempts. Try again in {m} min.',left:'{n} attempts left',loading:'Loading your data…',tag:'Road to 800',
 parents:'Parents',reportFor:'Report for',live:'Updates live',next:'Next session',noNext:'No session scheduled yet',now:'Starting now',in:'in {x}',
 d:'d',h:'h',m:'min',att:'Attendance',hw:'Homework',qz:'Quizzes',ofS:'{a} of {b} sessions',avgOf:'avg of {n}',grp:'Group {v}%',
 up:'Improving',down:'Needs attention',steady:'Steady',recent:'Recent sessions',sess:'Session',P:'Present',L:'Late',A:'Absent',
 quizzes:'Quiz results',scores:'Score progress',noScores:'No practice tests submitted yet',latest:'Latest',best:'Best',
 payments:'Payments',rate:'Price per session',egp:'EGP',pendingN:'{n} payment(s) waiting for approval',lesson:'Lesson {n}',extra:'Extra session',
 noPay:'No payments yet',note:"Teacher's note",msg:'Message teacher',pdf:'Download PDF',addChild:'Add another child',signout:'Sign out',
 add:'Add',cancel:'Cancel',noRec:'No sessions recorded yet',noQz:'No quizzes yet',expired:'Please sign in again.',childOf:'Child'},
ar:{student:'طالب',parent:'ولي أمر',teacher:'مدرس',sid:'كود الطالب',pw:'كلمة السر',user:'اسم المستخدم',signin:'دخول',
 forgot:'نسيت كلمة السر؟ اسأل مستر محمد على واتساب.',pHelp:'استخدم كود الطالب وكلمة السر الخاصة بابنك أو ابنتك.',
 needS:'كود الطالب وكلمة السر مطلوبين.',needT:'اسم المستخدم وكلمة السر مطلوبين.',noconn:'لا يوجد اتصال — تأكد من الإنترنت وأعد تحميل الصفحة.',
 cant:'لا يمكن تسجيل الدخول الآن. حاول مرة أخرى.',badS:'كود الطالب أو كلمة السر غير صحيحة.',badT:'اسم المستخدم أو كلمة السر غير صحيحة.',
 locked:'محاولات خاطئة كثيرة. حاول بعد {m} دقيقة.',left:'متبقي {n} محاولات',loading:'جاري تحميل البيانات…',tag:'الطريق إلى ٨٠٠',
 parents:'أولياء الأمور',reportFor:'تقرير الطالب',live:'يتحدث تلقائياً',next:'الحصة القادمة',noNext:'لا توجد حصة محددة بعد',now:'تبدأ الآن',in:'بعد {x}',
 d:'يوم',h:'س',m:'د',att:'الحضور',hw:'الواجب',qz:'الاختبارات',ofS:'{a} من {b} حصص',avgOf:'متوسط {n}',grp:'المجموعة {v}٪',
 up:'في تحسن',down:'يحتاج متابعة',steady:'مستقر',recent:'آخر الحصص',sess:'الحصة',P:'حاضر',L:'متأخر',A:'غائب',
 quizzes:'نتائج الاختبارات',scores:'تطور الدرجات',noScores:'لم يتم إرسال اختبارات تجريبية بعد',latest:'الأحدث',best:'الأعلى',
 payments:'المدفوعات',rate:'سعر الحصة',egp:'جنيه',pendingN:'{n} دفعة في انتظار التأكيد',lesson:'الدرس {n}',extra:'حصة إضافية',
 noPay:'لا توجد مدفوعات بعد',note:'ملاحظة المدرس',msg:'راسل المدرس',pdf:'تحميل PDF',addChild:'إضافة ابن/ابنة أخرى',signout:'خروج',
 add:'إضافة',cancel:'إلغاء',noRec:'لا توجد حصص مسجلة بعد',noQz:'لا توجد اختبارات بعد',expired:'برجاء تسجيل الدخول مرة أخرى.',childOf:'الطالب'}};
function curLang(){return _lsGet('lang',null)==='ar'?'ar':'en';}
function tr(k,v){let s=(I18N[curLang()]||I18N.en)[k]; if(s==null)s=I18N.en[k]||k; if(v)for(const x in v)s=s.split('{'+x+'}').join(v[x]); return s;}
let _arFont=false;
function applyLang(){
  const L=curLang(), ar=L==='ar';
  if(ar&&!_arFont){_arFont=true;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;600&display=swap';document.head.appendChild(l);}
  ['login-screen','parent-view'].forEach(id=>{const e=document.getElementById(id);if(e){e.dir=ar?'rtl':'ltr';e.lang=L;}});
  document.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=tr(e.dataset.i18n);});
  document.querySelectorAll('[data-i18n-ph]').forEach(e=>{e.placeholder=tr(e.dataset.i18nPh);});
  document.querySelectorAll('.lgo-t').forEach(e=>{e.innerHTML=esc(tr('signin'))+' <span class="lgo-a">'+(ar?'←':'→')+'</span>';});
  document.querySelectorAll('.langsw span').forEach(e=>e.classList.toggle('on',e.dataset.l===L));
  const lt=document.getElementById('lb-tag'); if(lt){const b=getBrand();lt.textContent=b.tagline?b.tagline:tr('tag');}
  const fw=document.getElementById('lfoot');if(fw){const wa=getBrand().wa;fw.innerHTML=wa?`<a href="https://wa.me/${waNumber(wa)}" target="_blank" rel="noopener">${esc(tr('forgot'))}</a>`:esc(tr('forgot'));}
  if(PMODE&&PDATA)renderParent();
  if(typeof stuLangApply==='function')stuLangApply();
}
function setLang(l){_lsSet('lang',l==='ar'?'ar':'en');applyLang();}

// ── Parent session (several children per phone) ──
let PMODE=false, PDATA=null, _pT=null, _pLoading=false;
function pToks(){return _lsGet('ptoks',[])||[];}
function pSave(a){_lsSet('ptoks',a);}
function pCur(){const a=pToks();const i=Math.min(+(_lsGet('pcur',0)||0),a.length-1);return a[i<0?0:i]||null;}
async function doParentLogin(add){
  const idEl=document.getElementById(add?'pa-id':'ppi'), pwEl=document.getElementById(add?'pa-pw':'ppp');
  const err=document.getElementById(add?'pa-err':'lerr'), att=document.getElementById('lattempts');
  const id=idEl.value.trim(), pw=pwEl.value; err.textContent=''; if(att)att.textContent='';
  if(!id||!pw){err.textContent=tr('needS');return;}
  if(!DB_READY){err.textContent=tr('noconn');return;}
  if(_loggingIn)return; _loggingIn=true;
  const btn=add?document.getElementById('pa-go'):document.querySelector('#lt-p .lgo'); if(btn)btn.classList.add('ld');
  try{
    const {data,error}=await DB.rpc('parent_login',{p_login:id,p_password:pw});
    if(error){err.textContent=tr('cant');return;}
    if(data.error==='locked'){err.textContent=tr('locked',{m:Math.ceil(data.seconds/60)});return;}
    if(data.error){err.textContent=tr('badS');if(!add&&att&&data.left!==undefined&&data.left<=5)att.textContent=tr('left',{n:data.left});return;}
    const a=pToks().filter(x=>x.id!==data.student.id); a.push({t:data.token,id:data.student.id,name:data.student.name}); pSave(a); _lsSet('pcur',a.length-1);
    _lsSet('mode','parent'); pwEl.value='';
    await openParent();
  } finally {_loggingIn=false; if(btn)btn.classList.remove('ld');}
}
async function openParent(){
  PMODE=true; showLoader(tr('loading'));
  try{const ok=await loadParent(); if(!ok){PMODE=false;return false;}
    document.getElementById('login-screen').style.display='none'; document.getElementById('app').style.display='none';
    document.getElementById('parent-view').style.display='block'; applyLang(); renderParent(); return true;}
  finally{hideLoader();}
}
async function loadParent(){
  const c=pCur(); if(!c)return false;
  const {data,error}=await DB.rpc('parent_view',{p_token:c.t});
  if(error){toast2(tr('cant'));return !!PDATA;}
  if(data&&data.error){ // token expired → drop this child
    const a=pToks().filter(x=>x.t!==c.t); pSave(a); _lsSet('pcur',0);
    if(a.length)return loadParent();
    _lsSet('mode',null); PMODE=false; PDATA=null;
    document.getElementById('parent-view').style.display='none'; document.getElementById('login-screen').style.display='flex';
    document.getElementById('lerr').textContent=tr('expired'); return false;}
  PDATA=data; return true;
}
function pRefreshSoon(){clearTimeout(_pT);_pT=setTimeout(async()=>{if(!PMODE||_pLoading)return;_pLoading=true;try{if(await loadParent())renderParent();}finally{_pLoading=false;}},900);}
function pSwitch(i){_lsSet('pcur',i);PDATA=null;openParent();}
function pSignOut(){pToks().forEach(x=>DB&&DB.rpc('parent_logout',{p_token:x.t}).then(()=>{},()=>{}));pSave([]);_lsSet('mode',null);PMODE=false;PDATA=null;
  document.getElementById('parent-view').style.display='none';document.getElementById('login-screen').style.display='flex';applyLang();}
function pAddToggle(on){const f=document.getElementById('pa-form');if(f){f.style.display=on?'block':'none';if(on)document.getElementById('pa-id').focus();}}
function _pDate(d,opt){try{return new Date(d+'T12:00').toLocaleDateString(curLang()==='ar'?'ar-EG-u-nu-latn':'en-GB',opt||{weekday:'short',day:'numeric',month:'short'});}catch(e){return d;}}
function _pRing(p,col){const r=22,C=2*Math.PI*r,v=p==null?0:Math.max(0,Math.min(100,p));
  return `<svg class="pv-ring" viewBox="0 0 54 54"><circle cx="27" cy="27" r="${r}" fill="none" stroke="var(--border2)" stroke-width="4"/><circle cx="27" cy="27" r="${r}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C*v/100} ${C}" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--white)">${p==null?'—':p+'%'}</text></svg>`;}
function renderParent(){
  const R=PDATA, el=document.getElementById('pv-body'); if(!R||!el)return; const ar=curLang()==='ar';
  const A=R.attendance||{rows:[]}, H=R.hw||{rows:[]}, Q=R.quiz||{rows:[]}, Pm=R.payments||{rows:[]};
  const attP=A.total?Math.round(A.present/A.total*100):null;
  const kids=pToks(), cur=pCur();
  // next session
  let nx=`<span class="pv-mut">${esc(tr('noNext'))}</span>`;
  if(R.next){const st=new Date(R.next.date+'T'+(R.next.time||'00:00')); const ms=st-Date.now();
    let rel=tr('now'); if(ms>0){const mm=Math.round(ms/60000),dd=Math.floor(mm/1440),hh=Math.floor(mm%1440/60);rel=tr('in',{x:dd?dd+' '+tr('d')+(hh?' '+hh+' '+tr('h'):''):hh?hh+' '+tr('h')+' '+(mm%60)+' '+tr('m'):(mm%60)+' '+tr('m')});}
    const tm=st.toLocaleTimeString(ar?'ar-EG-u-nu-latn':'en-US',{hour:'numeric',minute:'2-digit'});
    nx=`<span><span class="pv-mut">${esc(tr('next'))}</span><b>${esc(_pDate(R.next.date))} · ${esc(tm)}</b><small>${esc(R.next.title||'')}</small></span><span class="pv-acc">${esc(rel)}</span>`;}
  // sessions table: merge attendance + homework by date+title
  const map=new Map(); A.rows.forEach(r=>map.set(r.date+'|'+r.title,{date:r.date,title:r.title,a:r.status}));
  H.rows.forEach(r=>{const k=r.date+'|'+r.title;const o=map.get(k)||{date:r.date,title:r.title};o.hw=r.score;o.max=r.max;map.set(k,o);});
  const rows=[...map.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
  const tCls={P:'pv-p',L:'pv-l',A:'pv-a'};
  const trendTxt={up:tr('up'),down:tr('down'),steady:tr('steady')}[R.trend]||'';
  const sc=R.scores||[], best=sc.reduce((m,x)=>Math.max(m,+x.score||0),0), last=sc[sc.length-1];
  const spark=sc.length>1?(()=>{const W=260,Hh=54,mn=Math.min(...sc.map(x=>+x.score))-20,mx=Math.max(...sc.map(x=>+x.score))+20;const pts=sc.map((x,i)=>[(i/(sc.length-1))*W,Hh-((+x.score-mn)/(mx-mn||1))*Hh]);
    return `<svg viewBox="-4 -6 ${W+8} ${Hh+12}" class="pv-spark"><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--accent)"/>`).join('')}</svg>`;})():'';
  const wa=getBrand().wa;
  el.innerHTML=`
  ${kids.length>1?`<div class="pv-kids">${kids.map((k,i)=>`<span class="${cur&&k.t===cur.t?'on':''}" onclick="pSwitch(${i})">${esc((k.name||k.id).split(' ')[0])}</span>`).join('')}</div>`:''}
  <div class="pv-hero"><div><div class="pv-mut">${esc(tr('reportFor'))}</div><div class="pv-name">${esc(R.student.name||'')}</div><div class="pv-grp">${esc([R.student.group,R.grade?(ar?'الصف '+R.grade:'Grade '+R.grade):''].filter(Boolean).join(' · '))}</div></div>
    <span class="pv-live"><i></i>${esc(tr('live'))}</span></div>
  <div class="pv-next">${nx}</div>
  <div class="pv-k3">
    <div class="pv-k">${_pRing(attP,'var(--accent)')}<div class="pv-kl">${esc(tr('att'))}</div><div class="pv-ks">${esc(tr('ofS',{a:A.present||0,b:A.total||0}))}</div></div>
    <div class="pv-k">${_pRing(H.avg,'var(--text)')}<div class="pv-kl">${esc(tr('hw'))}</div><div class="pv-ks">${H.groupAvg!=null?esc(tr('grp',{v:H.groupAvg})):esc(tr('avgOf',{n:H.rows.length}))}</div></div>
    <div class="pv-k">${_pRing(Q.avg,'var(--text3)')}<div class="pv-kl">${esc(tr('qz'))}</div><div class="pv-ks">${Q.groupAvg!=null?esc(tr('grp',{v:Q.groupAvg})):esc(tr('avgOf',{n:Q.rows.length}))}</div></div>
  </div>
  ${trendTxt?`<div class="pv-trend pv-t-${esc(R.trend)}">${esc(trendTxt)}</div>`:''}
  <div class="pv-sec">${esc(tr('recent'))}</div>
  ${rows.length?`<div class="pv-tbl">${rows.map(r=>`<div class="pv-row"><span class="pv-d">${esc(r.title||tr('sess'))}<small>${esc(_pDate(r.date))}</small></span>
     <span class="pv-b ${tCls[r.a]||''}">${r.a?esc(tr(r.a)):'—'}</span><span class="pv-hw">${r.hw!=null?esc(r.hw+'/'+r.max):'—'}</span></div>`).join('')}</div>`:`<div class="pv-mut">${esc(tr('noRec'))}</div>`}
  <div class="pv-sec">${esc(tr('quizzes'))}</div>
  ${Q.rows.length?`<div class="pv-tbl">${Q.rows.slice().reverse().map(q=>`<div class="pv-row"><span class="pv-d">${esc(q.title||'')}${q.groupAvg!=null?`<small>${esc(tr('grp',{v:Math.round(q.groupAvg/q.max*100)}))}</small>`:''}</span><span></span><span class="pv-hw pv-accent">${esc(q.score+'/'+q.max)}</span></div>`).join('')}</div>`:`<div class="pv-mut">${esc(tr('noQz'))}</div>`}
  <div class="pv-sec">${esc(tr('scores'))}</div>
  ${sc.length?`<div class="pv-card"><div class="pv-sc2"><div><span class="pv-mut">${esc(tr('latest'))}</span><b>${esc(last.score)}</b></div><div><span class="pv-mut">${esc(tr('best'))}</span><b class="pv-accent">${esc(best)}</b></div></div>${spark}</div>`:`<div class="pv-mut">${esc(tr('noScores'))}</div>`}
  <div class="pv-sec">${esc(tr('payments'))}</div>
  <div class="pv-card"><div class="pv-row" style="border:0;padding-top:0"><span class="pv-d">${esc(tr('rate'))}</span><span></span><span class="pv-hw pv-accent">${esc(Pm.rate)} ${esc(tr('egp'))}</span></div>
    ${Pm.pending?`<div class="pv-warn">${esc(tr('pendingN',{n:Pm.pending}))}</div>`:''}
    ${Pm.rows.length?Pm.rows.slice(0,10).map(p=>`<div class="pv-row"><span class="pv-d">${esc(p.extra?tr('extra'):+p.lesson?tr('lesson',{n:p.lesson}):tr('payments'))}<small>${esc(p.date?_pDate(p.date):'')}</small></span><span class="pv-b pv-p">✓</span><span class="pv-hw">${esc(p.amount)}</span></div>`).join(''):`<div class="pv-mut" style="margin-top:6px">${esc(tr('noPay'))}</div>`}</div>
  ${R.note?`<div class="pv-sec">${esc(tr('note'))}</div><div class="pv-note">${esc(R.note)}</div>`:''}
  <div class="pv-btns">${wa?`<a class="pv-gold" href="https://wa.me/${waNumber(wa)}" target="_blank" rel="noopener">${esc(tr('msg'))}</a>`:''}<button class="pv-ghost" onclick="pPdf(this)">${esc(tr('pdf'))}</button></div>
  <div class="pv-foot"><button class="pv-link" onclick="pAddToggle(true)">+ ${esc(tr('addChild'))}</button><button class="pv-link" onclick="pSignOut()">${esc(tr('signout'))}</button></div>
  <div id="pa-form" style="display:none" class="pv-card"><div class="f"><label class="ll" for="pa-id">${esc(tr('sid'))}</label><input class="li" id="pa-id" inputmode="numeric" autocomplete="off"></div>
    <div class="f"><label class="ll" for="pa-pw">${esc(tr('pw'))}</label><input class="li" id="pa-pw" type="password" autocomplete="off" onkeydown="if(event.key==='Enter')doParentLogin(true)"></div>
    <div class="lerr" id="pa-err"></div><div style="display:flex;gap:8px"><button class="lbtn lgo" id="pa-go" onclick="doParentLogin(true)"><i class="lgo-r"></i><i class="lgo-r b"></i><span>${esc(tr('add'))}</span></button><button class="pv-ghost" onclick="pAddToggle(false)">${esc(tr('cancel'))}</button></div></div>`;
}
function pPdf(btn){_busy(btn,async()=>{const R=JSON.parse(JSON.stringify(PDATA));const ds=[...(R.attendance.rows||[]),...(R.hw.rows||[])].map(x=>x.date).filter(Boolean).sort();if(ds[0])R.period.from=ds[0];await reportPdf(R,curLang());});}
async function maybeParent(){
  if(_lsGet('mode',null)!=='parent'||!pToks().length)return false;
  return !!(await openParent());
}
setInterval(()=>{if(PMODE&&document.visibilityState==='visible')renderParent();},60000);
document.addEventListener('visibilitychange',()=>{if(PMODE&&document.visibilityState==='visible')pRefreshSoon();});

// ── IN-MEMORY STATE (initialized from localStorage cache, then Supabase overwrites on load) ──
let students      = ld('students',[]);
let lessonData    = ld('lessonData',{});
let quizData      = ld('quizData',{});
let payments      = ld('payments',[]);
let payRequests   = [];
let sessions      = ld('sessions',[]);
let notifications = ld('notifications',[]);
let teachers      = [];
let myRate=null, bbResults=[], bbModel=[], sessRecords={};
let income        = {};   // teacher only: extra income per month, e.g. {'2026-12':6000} (assistant work)
let classes       = [];   // groups, e.g. {id:'c1',name:'G11 — December',grade:'11',satDate:'2026-12-05'}
let classProgress = {};   // {classId:{lessonNum:'pending'|'progress'|'done'}}
let lessonGrants  = {};   // lessons opened without a payment: {classId:{lessonNum:{from,all,ids}}} (students get {from,open})
let extras        = [];   // paid extra sessions
let tests         = null; // book tests (defaults set below)
let testScores    = {};   // {testId:{studentId:{score,note}}}
let settings      = ld('settings',{instapay:'',w1:'',w2:'',sessFee:'',courseFee:'',payInstr:''});

// ═══════════════════════════════════════════════════
// AUTH + SESSION PERSISTENCE
// ═══════════════════════════════════════════════════
let CU=null, CR=null;

function switchTab(t,el){
  document.querySelectorAll('.ltab').forEach(x=>x.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('lt-t').style.display=t==='teacher'?'block':'none';
  document.getElementById('lt-s').style.display=t==='student'?'block':'none';
  document.getElementById('lt-p').style.display=t==='parent'?'block':'none';
  document.getElementById('lerr').textContent='';
  if(document.getElementById('lattempts'))document.getElementById('lattempts').textContent='';
}
// Passwords are checked on the server; wrong attempts are counted there (8 tries → 15 min lock)
let _loggingIn=false;
async function _serverLogin(kind,login,pw){
  const err=document.getElementById('lerr'), att=document.getElementById('lattempts');
  err.textContent=''; att.textContent='';
  if(!login||!pw){err.textContent=tr(kind==='teacher'?'needT':'needS');return;}
  if(!DB_READY){err.textContent=tr('noconn');return;}
  if(_loggingIn)return; _loggingIn=true; err.textContent='';
  const _lb=document.querySelector(kind==='teacher'?'#lt-t .lgo':'#lt-s .lgo'); if(_lb)_lb.classList.add('ld');
  try{
    const {data,error}=await DB.rpc('login',{p_kind:kind,p_login:login,p_password:pw});
    if(error){err.textContent=tr('cant');return;}
    if(data.error==='locked'){err.textContent=tr('locked',{m:Math.ceil(data.seconds/60)});return;}
    if(data.error){err.textContent=tr(kind==='teacher'?'badT':'badS');
      if(data.left!==undefined&&data.left<=5)att.textContent=tr('left',{n:data.left});return;}
    TOKEN=data.token; _lsSet('token',TOKEN); _lsSet('mode',null);
    CR=data.role; CU=data.profile;
    err.textContent=''; showLoader(tr('loading'));
    try{await Promise.all([loadAllFromDB(),loadPayRequests()]);launchApp();}finally{hideLoader();}
  } finally { _loggingIn=false; document.querySelectorAll('.lgo.ld').forEach(x=>x.classList.remove('ld')); }
}
function doLogin(){_serverLogin('teacher',document.getElementById('lu').value.trim(),document.getElementById('lp').value);}
function doStudentLogin(){_serverLogin('student',document.getElementById('lsi').value.trim(),document.getElementById('lsp').value);}

async function restoreSession(){
  if(!TOKEN||!DB_READY)return false;
  showLoader('Loading your data…');
  try{
    const {data,error}=await DB.rpc('me',{p_token:TOKEN});
    if(error||!data||!data.profile){TOKEN=null;_lsSet('token',null);return false;}
    CR=data.role; CU=data.profile;
    await Promise.all([loadAllFromDB(),loadPayRequests()]);
    launchApp(); return true;
  } finally { hideLoader(); }
}

function launchApp(){
  document.getElementById('login-screen').style.display='none';
  document.getElementById('app').style.display='flex';
  document.getElementById('sb-user').textContent=CU.name||CU.id;
  document.getElementById('sb-role').textContent=CR==='teacher'?CU.role||'Teacher':CR==='assistant'?CU.role||'Assistant':'Student';
  const idEl=document.getElementById('sb-id-label');
  if(CR==='student'){idEl.textContent='ID: '+(CU.id||'');idEl.style.display='block';}
  else{idEl.style.display='none';}

  document.querySelectorAll('.t-only').forEach(el=>el.style.display=(CR==='teacher'||CR==='assistant')?'':'none');
  // s-only: sidebar items use flex, page divs use display:'' (let CSS handle)
  document.querySelectorAll('.sbi.s-only').forEach(el=>el.style.display=CR==='student'?'flex':'none');

  // RBAC: hide financial items from assistant
  if(CR==='assistant'){
    ['sb-payments-item','page-payments-admin'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display='none';});
  }

  if(CR==='teacher'||CR==='assistant') loadSettings();
const faqBtn=document.getElementById('faq-add-btn');if(faqBtn)faqBtn.style.display=(CR==='teacher'||CR==='assistant')?'':'none';
  document.body.dataset.role=CR||''; applyBrand(); buildBnav(); if(window.buildSearch)buildSearch(); renderDashboard(); updateSbProg(); updateDots(); animateIn(); stuLangApply();
  if(CR!=='student')setTimeout(()=>syncFormPoints(),2500); // homework max scores follow the Google Forms
}

function logout(){
  if(TOKEN&&DB)DB.rpc('logout',{p_token:TOKEN}).then(()=>{},()=>{});
  if(window.closeSearch)closeSearch();
  TOKEN=null; _lsSet('token',null); CU=null; CR=null;
  students=[];teachers=[];payments=[];payRequests=[];notifications=[];income={}; setMoneyLock('none'); document.body.dataset.role=''; // clear data from memory
  document.getElementById('app').style.display='none';
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('lu').value=''; document.getElementById('lp').value='';
  document.getElementById('lsi').value=''; document.getElementById('lsp').value='';
  document.getElementById('lerr').textContent='';
  if(document.getElementById('lattempts'))document.getElementById('lattempts').textContent='';
  // reset nav
  document.querySelectorAll('.sbi').forEach(x=>x.classList.remove('active'));
  document.querySelector('.sbi[data-p="dashboard"]').classList.add('active');
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  document.getElementById('page-dashboard').classList.add('active');
  stuLangApply();
}

// ═══════════════════════════════════════════════════
