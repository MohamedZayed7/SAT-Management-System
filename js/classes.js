// ZOOM: automatic visibility + REPEAT WEEKLY sessions
// ═══════════════════════════════════════════════════
const ZOOM_OPEN_MIN=15, ZOOM_CLOSE_MIN=180;
function sessStart(s){if(!s.date)return null;const d=new Date(s.date+'T'+(s.time||'00:00'));return isNaN(d)?null:d;}
function zoomLive(s){
  if(!s.zoom)return false;
  if(s.zoomVis==='live')return true;
  if(s.zoomVis!=='auto')return false;
  const st=sessStart(s); if(!st)return false; const now=Date.now();
  return now>=st-ZOOM_OPEN_MIN*60000 && now<=+st+ZOOM_CLOSE_MIN*60000;
}
function zoomState(s){return !s.zoom?'none':s.zoomVis==='live'?'live':s.zoomVis==='auto'?(zoomLive(s)?'open':'auto'):'hidden';}
function zoomBadge(s){const z=zoomState(s);
  return z==='live'||z==='open'?'<span class="zoom-badge zoom-live">'+(z==='open'?'Zoom open now (auto)':'Zoom live')+'</span>'
    :z==='auto'?'<span class="zoom-badge zoom-hidden">Opens 15 min before</span>':'<span class="zoom-badge zoom-hidden">Zoom hidden</span>';}
function studentZoomBtn(s,paid){
  if(!s.zoom&&s.zoomVis!=='auto')return '';
  if(!paid)return '';
  if(zoomLive(s))return `<a href="${esc(s.zoom)}" target="_blank" rel="noopener"><button class="btn bsm bblu">Join Zoom</button></a>`;
  if(s.zoomVis==='auto'){const st=sessStart(s);const op=st?new Date(st-ZOOM_OPEN_MIN*60000):null;
    return `<span class="bge bgray">Link opens ${op?op.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'15 min before'}</span>`;}
  return '<span class="bge bgray">Link coming soon</span>';
}
// refresh time-based buttons every minute (no network use)
setInterval(()=>{if(!CU)return;updAttBadge();const p=_curPage();if(['dashboard','my-schedule','schedule'].includes(p)||(p==='curriculum'&&CR==='student'))rerenderCurrent();},60000);

function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
const DAY_NAMES=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function openRepeatModal(){
  fillClassSelect('rp-class');
  const t=new Date(); document.getElementById('rp-start').value=ymd(t);
  const e=new Date(t); e.setDate(e.getDate()+42); document.getElementById('rp-end').value=ymd(e);
  document.getElementById('rp-rows').innerHTML='';
  addRepeatRow(6,'16:30','lesson'); addRepeatRow(2,'18:15','review');
  const cid=document.getElementById('rp-class').value; document.getElementById('rp-first').value=nextLessonFor(cid);
  repeatPreview(); openModal('m-repeat');
}
function nextLessonFor(cid){const used=sessions.filter(s=>s.classId===cid&&+s.lessonNum>0).map(s=>+s.lessonNum);return used.length?Math.max(...used)+1:1;}
function addRepeatRow(day,time,type){
  const r=document.createElement('div'); r.className='fg3 rp-row'; r.style.alignItems='end';
  r.innerHTML=`<div class="fg"><label class="fl">Day</label><select class="rp-day" onchange="repeatPreview()">${DAY_NAMES.map((d,i)=>`<option value="${i}" ${i===day?'selected':''}>${d}</option>`).join('')}</select></div>
    <div class="fg"><label class="fl">Time</label><input type="time" class="rp-time" value="${time}" onchange="repeatPreview()"></div>
    <div class="fg" style="display:flex;gap:6px;align-items:end"><div style="flex:1"><label class="fl">Type</label><select class="rp-type"><option value="lesson" ${type==='lesson'?'selected':''}>New lesson</option><option value="review" ${type==='review'?'selected':''}>HW review + next lesson</option><option value="quiz">Quiz</option></select></div>
    <button type="button" class="btn bxs bd" style="margin-bottom:2px" onclick="this.closest('.rp-row').remove();repeatPreview()">×</button></div>`;
  document.getElementById('rp-rows').appendChild(r);
}
function repeatDates(){
  const st=new Date(document.getElementById('rp-start').value+'T00:00'), en=new Date(document.getElementById('rp-end').value+'T23:59');
  const rows=[...document.querySelectorAll('.rp-row')].map(r=>({day:+r.querySelector('.rp-day').value,time:r.querySelector('.rp-time').value,type:r.querySelector('.rp-type').value}));
  const out=[]; if(isNaN(st)||isNaN(en)||!rows.length)return out;
  for(let d=new Date(st);d<=en&&out.length<120;d.setDate(d.getDate()+1)){rows.filter(r=>r.day===d.getDay()).forEach(r=>out.push({date:ymd(d),time:r.time,type:r.type}));}
  return out.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
function repeatPreview(){const n=repeatDates().length;document.getElementById('rp-count').textContent=n?n+' session'+(n!==1?'s':'')+' will be created':'No sessions in this date range';}
function saveRepeat(){
  const cid=document.getElementById('rp-class').value; if(!cid){toast2('Choose a group');return;}
  const list=repeatDates(); if(!list.length){toast2('No sessions in this date range');return;}
  const zoom=document.getElementById('rp-zoom').value.trim(), vis=document.getElementById('rp-vis').value;
  let ln=+document.getElementById('rp-first').value||0; const grade=(clsById(cid)||{}).grade||'';
  const vl=LESSONS.filter(l=>(l.grades||[]).map(String).includes(String(grade))||!grade).map(l=>l.n);
  let idx=Math.max(0,vl.indexOf(ln)); let skipped=0;
  list.forEach((x,i)=>{
    if(sessions.some(s=>s.classId===cid&&s.date===x.date&&s.time===x.time)){skipped++;return;}
    const n=ln?(vl[idx]??null):null; idx++;
    const L=LESSONS.find(l=>l.n===n);
    sessions.push({id:'s'+Date.now()+'_'+i,date:x.date,time:x.time,type:x.type,classId:cid,grade,
      title:n?('Lesson '+n+(L?': '+L.title:'')):(x.type==='review'?'HW review + next lesson':'New lesson'),
      zoom,zoomVis:vis,rec:'',lessonNum:n});
  });
  sv('sessions',sessions); closeModal('m-repeat'); renderSchedule();
  toast2((list.length-skipped)+' sessions added'+(skipped?' ('+skipped+' already existed)':''));
}

// ═══════════════════════════════════════════════════
// GROUPS PAGE (trial groups, temporary students, seats, prices)
// ═══════════════════════════════════════════════════
let selGroup='';
function gMax(c){return +(c&&c.max)||rateCard().max||8;}
function gMembers(id){return students.filter(s=>s.classId===id&&!s.past);}   // enrolled now
function gPast(id){return students.filter(s=>s.classId===id&&s.past);}        // finished the course
function gPriceSize(id){return Math.max(1,students.filter(s=>s.classId===id).length);} // past students still count here, same as _group_rate on the server, so nobody's price moves when a classmate finishes
function gType(c){return (c&&c.type)||'trial';}
function gPriceLabel(c){
  if(!c)return ''; if(c.priceMode==='fixed'&&+c.price)return (+c.price).toLocaleString()+' EGP / session (fixed)';
  if(c.priceMode==='host')return 'Same as the group they join';
  const n=gPriceSize(c.id); return rateFor(n)+' EGP / session (rate card, '+n+' student'+(n!==1?'s':'')+')';
}
function gSchedule(id){
  const now=new Date(); now.setHours(0,0,0,0);
  const up=sessions.filter(s=>s.classId===id&&new Date(s.date)>=now);
  const k=[...new Set(up.map(s=>{const d=new Date(s.date+'T'+(s.time||'00:00'));return d.toLocaleDateString('en-GB',{weekday:'short'})+' '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}))];
  return k.slice(0,3).join(' · ')||'No upcoming sessions';
}
function nextGroupName(name){const m=name.match(/^(.*\s)([A-Y])$/);if(m)return m[1]+String.fromCharCode(m[2].charCodeAt(0)+1);const n=name.match(/^(.*\s)(\d+)$/);if(n)return n[1]+(+n[2]+1);return name+' B';}
function renderGroups(){
  const el=document.getElementById('groups-content'); if(!el)return;
  if(!selGroup||!clsById(selGroup))selGroup=defClassId();
  const cards=classes.map(c=>{const n=gMembers(c.id).length,pn=gPast(c.id).length,mx=gMax(c),tmp=gType(c)==='temporary';
    return `<div class="card cp gcard ${selGroup===c.id?'gsel':''}${pn&&!n?' gdone':''}" style="--gc:${gColour(c.id)}" onclick="selGroup='${c.id}';renderGroups()">
      <span class="gtype ${tmp?'tmp':''}">${tmp?'Temporary':'Trial group'}</span>
      <div style="font-weight:600;font-size:14px;margin-top:6px">${esc(c.name)}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px">${c.satDate?esc(satName(c.satDate)):'No SAT date'} · G${esc(c.grade||'?')}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px">${esc(gSchedule(c.id))}</div>
      ${tmp?`<div style="font-size:12px;margin-top:10px">${n} student${n!==1?'s':''}</div>`:
      `<div class="seats">${Array.from({length:mx},(_,k)=>`<span class="${k<n?'f':''}"></span>`).join('')}</div>
      <div style="font-size:11px;color:var(--text3)">${n} / ${mx} seats${n>=mx?' · <b style="color:var(--accent)">Full</b>':''}</div>`}
      ${pn?`<div style="font-size:11px;color:var(--text3);margin-top:4px">${n?'+ ':'Finished · '}${pn} past student${pn!==1?'s':''}</div>`:''}
    </div>`;}).join('');
  const c=clsById(selGroup);
  const det=!c?'<div class="empty">Create your first group</div>':(()=>{const mem=gMembers(c.id),past=gPast(c.id),tmp=gType(c)==='temporary';
    const trials=classes.filter(x=>gType(x)!=='temporary');
    return `<div class="card cp" style="margin-top:4px">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <div class="st" style="font-size:15px">${esc(c.name)}</div>
      <div style="display:flex;gap:6px"><button class="btn bsm" onclick="openAddStudent('${c.id}')">+ Add student</button>
      ${mem.length||past.length?'':`<button class="btn bsm bd" onclick="delClass('${c.id}');renderGroups()">Delete group</button>`}</div>
    </div>
    <div class="fg"><label class="fl">Group colour</label><div>${GROUP_COLOURS.map(col=>`<span class="gsw ${gColour(c.id).toLowerCase()===col?'on':''}" style="background:${col}" onclick="updClass('${c.id}','color','${col}');renderGroups()"></span>`).join('')}
      <label class="gsw" title="Custom colour" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative;overflow:hidden"><input type="color" value="${esc(gColour(c.id))}" onchange="updClass('${c.id}','color',this.value);renderGroups()" style="opacity:0;position:absolute;inset:0;cursor:pointer"></label></div></div>
    <div class="fg3">
      <div class="fg"><label class="fl">Name</label><input type="text" value="${esc(c.name)}" onchange="updClass('${c.id}','name',this.value);renderGroups()"></div>
      <div class="fg"><label class="fl">Type</label><select onchange="updClass('${c.id}','type',this.value);renderGroups()">
        <option value="trial" ${!tmp?'selected':''}>Trial group (full course)</option><option value="temporary" ${tmp?'selected':''}>Temporary students</option></select></div>
      <div class="fg"><label class="fl">Grade</label><select onchange="updClass('${c.id}','grade',this.value)">${['10','11','12'].map(g=>`<option value="${g}" ${c.grade===g?'selected':''}>Grade ${g}</option>`).join('')}</select></div>
    </div>
    <div class="fg3">
      <div class="fg"><label class="fl">Target SAT</label><select onchange="updClass('${c.id}','satDate',this.value);renderGroups()"><option value="">Not set</option>${SAT_DATES.map(x=>`<option value="${x.d}" ${x.d===c.satDate?'selected':''}>${x.l}</option>`).join('')}</select></div>
      ${tmp?'<div></div><div></div>':`<div class="fg"><label class="fl">Maximum students</label><input type="number" min="1" value="${gMax(c)}" onchange="updClass('${c.id}','max',+this.value);renderGroups()"></div>
      <div class="fg"><label class="fl">When the group is full</label><select onchange="updClass('${c.id}','whenFull',this.value)">
        <option value="offer" ${(c.whenFull||'offer')==='offer'?'selected':''}>Offer to create the next group</option><option value="warn" ${c.whenFull==='warn'?'selected':''}>Warn, but allow</option><option value="block" ${c.whenFull==='block'?'selected':''}>Don't allow</option></select></div>`}
    </div>
    <div class="fg3 m-only">
      <div class="fg"><label class="fl">Price</label><select onchange="updClass('${c.id}','priceMode',this.value);renderGroups()">
        <option value="rate" ${(c.priceMode||'rate')==='rate'?'selected':''}>Rate card (by group size)</option><option value="fixed" ${c.priceMode==='fixed'?'selected':''}>Fixed price per session</option>
        ${tmp?`<option value="host" ${c.priceMode==='host'?'selected':''}>Same as the group they join</option>`:''}</select></div>
      ${c.priceMode==='fixed'?`<div class="fg"><label class="fl">Fixed price (EGP)</label><input type="number" min="0" value="${esc(c.price||'')}" onchange="updClass('${c.id}','price',+this.value);renderGroups()"></div>`:'<div></div>'}
      <div class="fg" style="align-self:end;font-size:12px;color:var(--accent);padding-bottom:10px">${esc(gPriceLabel(c))}</div>
    </div>
    <div class="st" style="margin:6px 0 8px">Students (${mem.length}${tmp?'':' / '+gMax(c)})</div>
    ${mem.length?`<table class="tbl"><thead><tr><th>Name</th><th>ID</th><th>Login</th>${tmp?'<th>Attends</th><th>Lessons</th>':''}<th class="m-only">Price</th><th>Move to</th></tr></thead><tbody>
      ${mem.map(s=>`<tr><td style="font-weight:600">${esc(s.name)}</td><td>${esc(s.id)}</td><td>${actBadge(s.id)}</td>
        ${tmp?`<td>${s.hostClassId?esc(clsName(s.hostClassId)):'Own sessions'}</td><td>${(s.allowedLessons||[]).length?esc(fmtLessons(s.allowedLessons)):'All'}</td>`:''}
        <td class="m-only">${+s.price?(+s.price)+' EGP (custom)':'Group price'}</td>
        <td><select style="width:auto" onchange="moveStudent('${s.id}',this.value)"><option value="">—</option>${classes.filter(x=>x.id!==c.id).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></td></tr>`).join('')}
    </tbody></table>`:`<div class="empty" style="padding:16px">${past.length?'No enrolled students':'No students yet'}</div>`}
    ${past.length?`<div class="st" style="margin:16px 0 8px">Past students (${past.length})</div>
    ${past.map(s=>`<div class="grow pastrow" style="cursor:pointer" onclick="openStuView('${esc(s.id)}')"><span class="gn">${esc(s.name)}</span>${pastBadge(s)}</div>`).join('')}`:''}
  </div>`;})();
  el.innerHTML=`<div class="card cp" style="margin-bottom:14px"><div class="st" style="margin-bottom:10px">New group</div>
    <div class="fg3" style="align-items:end">
      <div class="fg"><label class="fl">Name</label><input type="text" id="ng-name" placeholder="March Group B"></div>
      <div class="fg"><label class="fl">Type</label><select id="ng-type"><option value="trial">Trial group</option><option value="temporary">Temporary students</option></select></div>
      <div class="fg"><label class="fl">Target SAT</label><select id="ng-sat"><option value="">Not set</option>${SAT_DATES.map(x=>`<option value="${x.d}">${x.l}</option>`).join('')}</select></div>
    </div><button class="btn bw bsm" onclick="createGroup()">+ Create group</button></div>
    <div class="ggrid">${cards}</div>${det}`;
  animateIn();
}
function satName(d){return (SAT_DATES.find(x=>x.d===d)||{}).l||d;}
function fmtLessons(a){return (a||[]).map(Number).sort((x,y)=>x-y).join(', ');}
function parseLessons(t){const out=new Set();String(t||'').split(/[,\s]+/).forEach(p=>{const m=p.match(/^(\d+)-(\d+)$/);if(m){for(let i=+m[1];i<=+m[2]&&i<+m[1]+200;i++)out.add(i);}else if(/^\d+$/.test(p))out.add(+p);});return [...out].sort((a,b)=>a-b);}
function createGroup(){
  const name=document.getElementById('ng-name').value.trim(); if(!name){toast2('Group name required');return;}
  const type=document.getElementById('ng-type').value;
  const c={id:'c'+Date.now(),name,type,grade:'11',satDate:document.getElementById('ng-sat').value,max:rateCard().max||8,whenFull:'offer',priceMode:type==='temporary'?'host':'rate'};
  classes.push(c); sv('classes',classes); selGroup=c.id; renderGroups(); toast2('Group created');
}
function moveStudent(sid,cid){
  if(!cid)return; const s=students.find(x=>x.id===sid); const c=clsById(cid); if(!s||!c)return;
  if(!seatCheck(c,s.id))return;
  s.classId=c.id; s.grade=c.grade||s.grade; if(gType(c)!=='temporary'){delete s.hostClassId;delete s.allowedLessons;}
  sv('students',students); renderGroups(); toast2(s.name.split(' ')[0]+' moved to '+c.name);
}
// returns the group to use (may be a new one), or null to cancel
function seatCheck(c,sid){
  if(gType(c)==='temporary')return c;
  const n=gMembers(c.id).filter(s=>s.id!==sid).length, mx=gMax(c);
  if(n<mx)return c;
  const rule=c.whenFull||'offer';
  if(rule==='block'){toast2(c.name+' is full ('+mx+'/'+mx+'). Increase the maximum on the Groups page, or use another group.');return null;}
  if(rule==='warn')return confirm(c.name+' already has '+n+' students (max '+mx+'). Add anyway?')?c:null;
  const nn=nextGroupName(c.name); const ex=classes.find(x=>x.name===nn);
  if(!confirm(c.name+' is full ('+mx+'/'+mx+').\n\nOK = add this student to "'+nn+'"'+(ex?'':' (new group, same settings)')+'\nCancel = go back'))return null;
  if(ex)return ex;
  const g={...c,id:'c'+Date.now(),name:nn}; delete g.def; classes.push(g); sv('classes',classes); return g;
}
function onStuClassChange(){
  const c=clsById(document.getElementById('st-class').value); const tmp=gType(c)==='temporary';
  document.getElementById('st-temp').style.display=tmp?'':'none';
}

// ═══════════════════════════════════════════════════
// LOGIN ACTIVITY + GROUP COLOURS
// ═══════════════════════════════════════════════════
let loginInfo={};
async function loadActivity(){if(CR==='student'||!TOKEN)return;const {data,error}=await rpc('login_activity',{p_token:TOKEN});if(!error&&data)loginInfo=data;}
// students: tiny heartbeat every 4 minutes while the page is open and visible
setInterval(()=>{if(CR==='student'&&TOKEN&&document.visibilityState==='visible'&&navigator.onLine)DB.rpc('ping',{p_token:TOKEN}).then(()=>{},()=>{});},240000);
function ago(t){const m=Math.round((Date.now()-new Date(t))/60000);if(m<1)return 'just now';if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d===1?'yesterday':d+' days ago';}
function activity(sid){const a=loginInfo[sid];if(!a||!a.last)return {k:'never',t:'Never logged in'};
  const seen=a.seen&&Date.now()-new Date(a.seen)<5*60000;
  return seen?{k:'online',t:'Active now'}:{k:'seen',t:'Last seen '+ago(a.seen||a.last),n:a.count};}
function actBadge(sid){const a=activity(sid);
  const c=a.k==='online'?'var(--green)':a.k==='never'?'var(--red)':'var(--text3)';
  return `<span class="actb" title="${a.n?a.n+' login'+(a.n!==1?'s':''):''}"><i style="background:${c}"></i>${esc(a.t)}</span>`;}
const GROUP_COLOURS=['#c9a84c','#b9bdc6','#a8743a','#2f9e74','#3b6fd8','#c2414b','#8b5cf6','#14b8a6','#f97352','#6b707a'];
function gColour(id){const c=clsById(id);if(c&&c.color)return c.color;const i=Math.max(0,classes.findIndex(x=>x.id===id));return GROUP_COLOURS[i%GROUP_COLOURS.length];}
function gChip(id){if(!id)return '';const col=gColour(id);return `<span class="gchip" style="--gc:${col}"><i></i>${esc(clsName(id)||'—')}</span>`;}

// ═══════════════════════════════════════════════════
// ATTENDANCE & HOMEWORK per session
// ═══════════════════════════════════════════════════
let attSessId=null;
function sessAudience(s){
  return students.filter(st=>{
    if(st.past&&s.date>st.past)return false;   // finished before this session
    if((s.studentIds||[]).length)return s.studentIds.includes(st.id);
    if(st.classId&&s.classId===st.classId)return true;
    if(st.hostClassId&&s.classId===st.hostClassId){const al=(st.allowedLessons||[]).map(Number);return !al.length||al.includes(+s.lessonNum||0);}
    return false;
  });
}
let attGroup='';
function _attStart(x){return sessStart(x);}
function attSessList(){const now=Date.now();
  return sessions.filter(x=>x.date&&(!attGroup||x.classId===attGroup)&&sessAudience(x).length)
    .sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));}
function attMissing(x){const r=sessRecords[x.id]||{};return sessAudience(x).filter(st=>!st.past&&!(r[st.id]&&r[st.id].a)).length;}
// sessions that ended (1 hour after start) in the last 3 weeks and still need marking
function attPending(){const now=Date.now();return sessions.filter(x=>{const st=_attStart(x);return st&&+st+3600000<=now&&now-st<21*864e5&&sessAudience(x).length&&attMissing(x)>0;})
  .sort((a,b)=>_attStart(b)-_attStart(a));}
function updAttBadge(){const b=document.getElementById('att-badge');if(!b)return;const n=(CR==='teacher'||CR==='assistant')?attPending().length:0;b.textContent=n;b.style.display=n?'':'none';}
// ── Automatic attendance: a payment for the lesson = Present ──
// Runs on the teacher's device after data loads, after a payment/session changes, and every minute.
// Only fills blanks: anything marked by hand (including a mark that was tapped off, stored as x:1) always wins.
// Automatic marks carry auto:1, so they are taken back if the payment is removed or moved to another lesson.
const AUTO_ATT_FROM='2026-12-05';   // sessions before this date are left as they are
const AUTO_ATT_PAY_DAYS=30;         // an older payment belongs to an earlier group's session of the same lesson
function paidForSession(sid,x){const n=+x.lessonNum, d0=sessStart(x); if(!n||!d0)return false;
  return payments.some(p=>p.studentId===sid&&+p.amount>0&&p.approved!==false&&!p.extraId&&+p.lesson===n&&p.date&&(d0-new Date(p.date+'T00:00'))/864e5<=AUTO_ATT_PAY_DAYS);}
function autoAttend(loading){
  if(CR!=='teacher'||!TOKEN||moneyLocked())return; const now=Date.now(), todo=[];
  sessions.forEach(x=>{const d0=sessStart(x); if(!+x.lessonNum||!d0||x.date<AUTO_ATT_FROM)return;
    const rec=sessRecords[x.id]||{}, aud=new Set(sessAudience(x).map(s=>s.id));
    new Set([...aud,...Object.keys(rec)]).forEach(sid=>{const r=rec[sid]||{}, due=+d0<=now&&aud.has(sid)&&paidForSession(sid,x);
      if(due&&!r.a&&!r.x)todo.push([x,sid,true]); else if(r.auto&&!due)todo.push([x,sid,false]);});});
  if(!todo.length)return;
  // a mark is still being saved: fetch the fresh copy first (syncNow waits for the save and comes back here)
  const busy=k=>k in _pendSave||Date.now()-(_lastSave[k]||0)<3000;
  if(busy('sessRecords')||busy('students')){clearTimeout(autoAttend.t);autoAttend.t=setTimeout(syncNow,3200);return;}
  let stuCh=false;
  todo.forEach(([x,sid,on])=>{const rec=sessRecords[x.id]||(sessRecords[x.id]={}), r={...rec[sid]}, st=students.find(y=>y.id===sid);
    if(on){r.a='P';r.auto=1;}else{delete r.a;delete r.auto;}
    if(Object.keys(r).length)rec[sid]=r;else delete rec[sid];
    if(st){if(!st.attendance)st.attendance={}; if(on?st.attendance[x.lessonNum]!==true:x.lessonNum in st.attendance){if(on)st.attendance[x.lessonNum]=true;else delete st.attendance[x.lessonNum];stuCh=true;}}});
  sv('sessRecords',sessRecords); if(stuCh)sv('students',students);
  if(loading!==true){updAttBadge();if(CU&&['attendance','dashboard'].includes(_curPage()))rerenderCurrent();}
}
setInterval(()=>{if(CU&&document.visibilityState==='visible')autoAttend();},60000);
function openSessRecords(e,id){if(e)e.stopPropagation();const x=sessions.find(y=>y.id===id);if(!x)return;
  attSessId=id;if(attGroup&&x.classId!==attGroup)attGroup='';navTo('attendance');}
function attStep(d){const L=attSessList(),i=L.findIndex(x=>x.id===attSessId),j=i+d;if(j<0||j>=L.length){toast2(d<0?'This is the first session':'This is the last session');return;}attSessId=L[j].id;renderAttendance();}
function renderAttendance(){
  const gs=document.getElementById('att-grp');
  gs.innerHTML='<option value="">All groups</option>'+classes.map(c=>`<option value="${esc(c.id)}" ${attGroup===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const L=attSessList(); const now=Date.now();
  if(!attSessId||!L.some(x=>x.id===attSessId)){const pend=attPending().filter(x=>!attGroup||x.classId===attGroup);
    const started=L.filter(x=>+_attStart(x)<=now); attSessId=(pend[0]||started[started.length-1]||L[0]||{}).id||null;}
  const ss=document.getElementById('att-sess');
  ss.innerHTML=L.map(x=>{const m=attMissing(x),fut=+_attStart(x)>now;return `<option value="${esc(x.id)}" ${x.id===attSessId?'selected':''}>${esc(fmtDue(_attStart(x)))} · ${esc(clsName(x.classId)||'')} · ${esc(x.title||'')}${fut?' (upcoming)':m?' — '+m+' to mark':' ✓'}</option>`;}).join('')||'<option>No sessions yet</option>';
  const x=sessions.find(y=>y.id===attSessId);
  document.getElementById('att-main').style.display=x?'':'none';
  if(!x){document.getElementById('sr-title').textContent='Add sessions in Schedule first.';return;}
  const st0=_attStart(x), ago=now-st0;
  document.getElementById('sr-title').textContent=(ago<0?'Starts '+leftTxt(st0).replace(' left',' from now'):ago<3*3600000?'Started '+Math.max(1,Math.round(ago/60000))+' min ago':'')+(x.lessonNum?(ago<0||ago<3*3600000?' · ':'')+'Lesson '+x.lessonNum:'');
  attHwLink(x,st0);
  const rec=sessRecords[x.id]||{}; const mx=+((lessonData[x.lessonNum]||{}).hwMax)||10; const aud=sessAudience(x);
  document.getElementById('sr-max').textContent=mx;
  const ib=document.getElementById('imp-box'); if(ib.dataset.sid!==x.id){ib.style.display='none';ib.dataset.sid=x.id;document.getElementById('imp-text').value='';document.getElementById('imp-prev').innerHTML='';document.getElementById('imp-file').value='';}
  document.getElementById('imp-link').value=(lessonData[x.lessonNum]||{}).hwSheet||'';
  const ids=new Set(aud.map(a=>a.id)); const extra=Object.keys(rec).filter(k=>!ids.has(k)).map(k=>students.find(s=>s.id===k)).filter(Boolean);
  document.getElementById('sr-list').innerHTML=[...aud,...extra].map(st=>srRow(st,rec[st.id]||{},mx,!ids.has(st.id))).join('');
  attCount();
}
// homework link for the selected session's lesson (same link the Curriculum tab shows)
function attHwLink(x,st0){const el=document.getElementById('sr-hwl'); if(!el)return;
  const n=+x.lessonNum, ld=n?(lessonData[n]||{}):{};
  if(!n){el.innerHTML='';return;}
  if(!ld.hwLink){el.innerHTML=`<div class="xrow" style="margin-top:10px;font-size:12px;color:var(--text3)"><span class="xic">✎</span>No homework link for Lesson ${n} yet — add it in Curriculum → Lesson ${n} → Google Form homework link</div>`;return;}
  const nx=(typeof grpSess==='function'?grpSess(x.classId).map(sessStart):[]).find(d=>d&&+d>+st0);
  el.innerHTML=`<div class="xbox" style="margin:10px 0 0"><div class="xrow" style="flex-wrap:wrap;row-gap:8px"><span class="xic">✎</span><div style="flex:1;min-width:180px"><div class="xt">Homework · Lesson ${n}</div>
    <div class="xs">${nx?'Due before next session · '+esc(fmtDue(nx)):'Due before the next session'}</div></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><a href="${esc(ld.hwLink)}" target="_blank" rel="noopener"><button class="btn bsm bg2">Open form</button></a>
    <button class="btn bsm" onclick="attCopyHw()">Copy link</button></div></div></div>`;}
function attCopyHw(){const x=sessions.find(y=>y.id===attSessId); const u=x&&(lessonData[x.lessonNum]||{}).hwLink; if(!u)return;
  const ok=()=>toast2('Homework link copied');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(u).then(ok,()=>prompt('Copy the homework link:',u));else prompt('Copy the homework link:',u);}
function srRow(st,r,mx,other){const a=r.a||(st.attendance&&st.attendance[(sessions.find(y=>y.id===attSessId)||{}).lessonNum]?'P':'');
  return `<div class="sr-row" data-sid="${esc(st.id)}"><div style="flex:1;min-width:0;font-weight:500">${esc(st.name.split(' ').slice(0,2).join(' '))} <span style="font-size:11px;color:var(--text3)">${esc(st.id)}</span>${st.past?' '+pastBadge(st):other?' <span style="font-size:11px;color:var(--amber)">(other group)</span>':''}${r.auto?`<span class="sr-auto">${moneyLocked()?'Marked':'Paid · marked'} automatically</span>`:''}</div>
    <div class="seg seg3"><span data-v="P" class="${a==='P'?'on':''}" onclick="srSet(this,'P')">Present</span><span data-v="L" class="${a==='L'?'on':''}" onclick="srSet(this,'L')">Late</span><span data-v="A" class="${a==='A'?'on':''}" onclick="srSet(this,'A')">Absent</span></div>
    <input type="number" min="0" max="${+r.max||mx}" step="0.5" class="sr-hw" value="${esc(r.hw??'')}" ${r.max?`data-max="${+r.max}"`:''} placeholder="HW" onchange="attSave()"></div>`;}
function attCount(){const rows=[...document.querySelectorAll('#sr-list .sr-row')];const m=rows.filter(r=>r.querySelector('.seg .on')).length;
  const c=document.getElementById('att-count');if(c)c.textContent=m+' of '+rows.length+' marked'+(m===rows.length&&rows.length?' ✓':'');}
function srSet(el,v){const seg=el.parentElement;const was=el.classList.contains('on');[...seg.children].forEach(c=>c.classList.remove('on'));if(!was)el.classList.add('on');seg.dataset.hand=1;const t=seg.parentElement.querySelector('.sr-auto');if(t)t.remove();attSave();}
function srAllPresent(){document.querySelectorAll('#sr-list .sr-row .seg').forEach(seg=>{if(!seg.querySelector('.on'))seg.querySelector('[data-v="P"]').classList.add('on');});attSave();}
function attSave(quiet){
  const x=sessions.find(y=>y.id===attSessId); if(!x)return; const mx=+((lessonData[x.lessonNum]||{}).hwMax)||10;
  const old=sessRecords[x.id]||{}, rec={...old}; let bad=false, stuCh=false;
  document.querySelectorAll('#sr-list .sr-row').forEach(row=>{
    const sid=row.dataset.sid, on=row.querySelector('.seg .on'), inp=row.querySelector('.sr-hw'); let hw=inp.value;
    const a=on?on.dataset.v:''; const rmx=+inp.dataset.max||+((old[sid]||{}).max)||mx;
    if(hw!==''&&(+hw<0||+hw>rmx)){bad=true;inp.style.borderColor='var(--red)';hw=(old[sid]&&old[sid].hw!=null)?String(old[sid].hw):'';}else inp.style.borderColor='';
    // auto = marked from a payment · x = teacher cleared it by hand, so it stays empty
    const o1=old[sid]||{}, hand=!!row.querySelector('.seg').dataset.hand, auto=o1.auto&&a==='P'&&!hand, x1=!a&&(o1.x||hand);
    if(a||x1||hw!=='')rec[sid]={...(a?{a}:{}),...(auto?{auto:1}:{}),...(x1?{x:1}:{}),...(hw!==''?{hw:+hw}:{}),...(hw!==''&&rmx!==mx?{max:rmx}:{})}; else delete rec[sid];
    const st=students.find(y=>y.id===sid); if(st&&+x.lessonNum){if(!st.attendance)st.attendance={};const v=a?a!=='A':undefined;
      if(st.attendance[x.lessonNum]!==v){if(v===undefined)delete st.attendance[x.lessonNum];else st.attendance[x.lessonNum]=v;stuCh=true;}}
  });
  sessRecords[x.id]=rec; sv('sessRecords',sessRecords); if(stuCh)sv('students',students);
  attCount(); updAttBadge();
  const o=document.querySelector('#att-sess option:checked'); if(o){const m=attMissing(x);o.textContent=o.textContent.replace(/( — \d+ to mark| ✓)$/,'')+(+_attStart(x)>Date.now()?'':m?' — '+m+' to mark':' ✓');}
  if(bad)toast2('A homework mark is above its maximum — not saved');else if(!quiet)toast2('Saved');
}
// ── import sources: Google Sheets link · Excel/CSV file · paste ──
function _csvRows(t){const rows=[];let row=[],cell='',q=false;t=String(t||'').replace(/^﻿/,'');
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=ch;}
    else if(ch==='"')q=true; else if(ch===','){row.push(cell);cell='';}
    else if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';} else if(ch!=='\r')cell+=ch;}
  if(cell!==''||row.length){row.push(cell);rows.push(row);} return rows;}
function _toTsv(rows){return rows.filter(r=>r.some(c=>String(c).trim())).map(r=>r.map(c=>String(c??'').replace(/[\t\n\r]+/g,' ')).join('\t')).join('\n');}
function _impLoaded(tsv,src){document.getElementById('imp-text').value=tsv;previewImport();const n=Math.max(0,tsv.split('\n').length-1);toast2(n+' rows loaded from '+src);}
async function impFromLink(btn){
  const url=document.getElementById('imp-link').value.trim(); const m=url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if(!m){toast2('Paste the Google Sheets link (it contains /spreadsheets/d/...)');return;}
  const g=(url.match(/[#&?]gid=(\d+)/)||[])[1]||'0';
  const x=sessions.find(y=>y.id===attSessId); if(x&&+x.lessonNum){if(!lessonData[x.lessonNum])lessonData[x.lessonNum]={...gl(x.lessonNum)};if(lessonData[x.lessonNum].hwSheet!==url){lessonData[x.lessonNum].hwSheet=url;sv('lessonData',lessonData);}}
  btn.disabled=true;const t0=btn.textContent;btn.textContent='Loading…';
  busyStart('Reading Google Sheet…');
  try{const r=await fetch(`https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv&gid=${g}&_=${Date.now()}`);
    const txt=await r.text(); if(!r.ok||/^\s*</.test(txt))throw new Error('private');
    _impLoaded(_toTsv(_csvRows(txt)),'Google Sheets');}
  catch(e){document.getElementById('imp-prev').innerHTML='<div style="color:var(--red);font-size:12px;margin-top:8px">Could not open the sheet. In Google Sheets press <b>Share</b> → General access → <b>Anyone with the link</b> (Viewer), then press Load again. Or use the file upload / paste below.</div>';}
  finally{btn.disabled=false;btn.textContent=t0;busyEnd();}
}
let _xlsxP=null;
function _loadXlsx(){if(window.XLSX)return Promise.resolve();if(_xlsxP)return _xlsxP;
  _xlsxP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.integrity='sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw';s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>{_xlsxP=null;rej(new Error('net'));};document.head.appendChild(s);});return _xlsxP;}
async function impFromFile(inp){const f=inp.files&&inp.files[0]; if(!f)return;
  try{ if(/\.(xlsx|xls)$/i.test(f.name)){toast2('Reading Excel file…');await _loadXlsx();
        const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});const ws=wb.Sheets[wb.SheetNames[0]];
        _impLoaded(_toTsv(XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:''})),f.name);}
      else{const t=await f.text();_impLoaded(/\t/.test(t.split('\n')[0])?t.replace(/\r/g,''):_toTsv(_csvRows(t)),f.name);} }
  catch(e){toast2('Could not read this file. Try Excel (.xlsx) or CSV, or paste the sheet.');}
}

// ═══════════════════════════════════════════════════
// PARENT REPORT (English / Arabic) · PDF · WhatsApp · private link
// ═══════════════════════════════════════════════════
const RT={en:{dir:'ltr',title:'Student progress report',id:'Student ID',grp:'Group',par:'Parent',att:'Attendance',hw:'Homework average',qz:'Quiz average',of:'of',ses:'sessions',ga:'Group average',
  up:'Improving ↗',down:'Needs attention ↘',steady:'Steady →',none:'',hwT:'Homework marks',qzT:'Quizzes',atT:'Attendance log',d:'Date',ls:'Lesson',mk:'Mark',st:'Status',pr:'Present',ab:'Absent',lt:'Late',
  note:'Teacher’s note',gen:'Generated',noData:'No records in this period',dl:'Download PDF',period:'Period'},
 ar:{dir:'rtl',title:'تقرير متابعة الطالب',id:'كود الطالب',grp:'المجموعة',par:'ولي الأمر',att:'الحضور',hw:'متوسط الواجبات',qz:'متوسط الكويزات',of:'من',ses:'حصص',ga:'متوسط المجموعة',
  up:'في تحسّن ↗',down:'يحتاج متابعة ↘',steady:'مستقر →',none:'',hwT:'درجات الواجبات',qzT:'الكويزات',atT:'سجل الحضور',d:'التاريخ',ls:'الدرس',mk:'الدرجة',st:'الحالة',pr:'حاضر',ab:'غائب',lt:'متأخر',
  note:'ملاحظة المدرس',gen:'تم الإنشاء',noData:'لا توجد سجلات في هذه الفترة',dl:'تحميل PDF',period:'الفترة'}};
function rDate(d,lang){if(!d)return '—';const x=new Date(d+'T00:00');return x.toLocaleDateString(lang==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'short'});}
function rFull(d,lang){if(!d)return '';const x=new Date(String(d).slice(0,10)+'T00:00');return x.toLocaleDateString(lang==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'short',year:'numeric'});}
function reportHTML(R,lang){
  const t=RT[lang], acc=(R.brand&&R.brand.accent)||'#c9a84c', nm=(R.brand&&R.brand.name)||'Mohamed Zayed', sub=(R.brand&&R.brand.sub)||'SAT Math';
  const ini=nm.split(' ').map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
  const A=R.attendance||{}, H=R.hw||{}, Q=R.quiz||{}; const attP=A.total?Math.round(A.present/A.total*100):null;
  const card=(l,v,n,w)=>`<div style="border:1px solid #e6e1d4;border-radius:10px;padding:10px;background:#fcfaf5"><div style="font-size:11px;color:#77736a">${l}</div>
    <div style="font-size:22px;font-weight:700;color:${acc};margin:3px 0">${v==null?'—':v+'%'}</div><div style="font-size:11px;color:#77736a">${n}</div>
    <div style="height:5px;background:#eee8da;border-radius:5px;margin-top:6px;overflow:hidden"><div style="height:5px;width:${v||0}%;background:${acc}"></div></div></div>`;
  const th=a=>`<tr>${a.map(x=>`<th style="text-align:start;color:#77736a;font-weight:600;padding:5px 4px;border-bottom:1px solid #e6e1d4">${x}</th>`).join('')}</tr>`;
  const td=a=>`<tr>${a.map(x=>`<td style="padding:5px 4px;border-bottom:1px solid #f1ede4">${x}</td>`).join('')}</tr>`;
  const sec=(h,rows)=>`<div style="color:${acc};filter:brightness(.75);font-weight:700;font-size:13px;margin:14px 0 4px">${h}</div>${rows}`;
  const tbl=(head,body)=>body.length?`<table style="width:100%;border-collapse:collapse;font-size:11px">${th(head)}${body.join('')}</table>`:`<div style="font-size:11px;color:#9a958a;padding:4px">${t.noData}</div>`;
  return `<div dir="${t.dir}" style="width:794px;min-height:1123px;box-sizing:border-box;background:#fff;color:#1b1b1b;padding:40px 44px;font-family:-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;font-size:12px;display:flex;flex-direction:column">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:14px;border-bottom:3px solid ${acc}">
    <div style="display:flex;gap:12px;align-items:center"><div style="width:44px;height:44px;border-radius:50%;background:#17130a;color:${acc};display:flex;align-items:center;justify-content:center;font-weight:700">${esc(ini)}</div>
      <div><div style="font-size:18px;font-weight:700">${esc(nm)}</div><div style="font-size:11px;color:#77736a">${esc(sub)}</div></div></div>
    <div style="text-align:${lang==='ar'?'left':'right'}"><div style="font-size:15px;font-weight:700">${t.title}</div><div style="font-size:11px;color:#77736a">${t.period}: ${rFull(R.period.from,lang)} – ${rFull(R.period.to,lang)}</div></div>
  </div>
  <div style="font-size:21px;font-weight:700;margin:18px 0 8px">${esc(R.student.name)}</div>
  <div style="display:flex;gap:34px;flex-wrap:wrap;margin-bottom:14px">
    <div><div style="font-size:11px;color:#77736a">${t.id}</div><b>${esc(R.student.id)}</b></div>
    <div><div style="font-size:11px;color:#77736a">${t.grp}</div><b>${esc(R.student.group||'—')}</b></div>
    <div><div style="font-size:11px;color:#77736a">${t.par}</div><b dir="ltr">${esc([R.student.parentName,R.student.parentPhone].filter(Boolean).join(' · ')||'—')}</b></div></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
    ${card(t.att,attP,A.total?`${A.present} ${t.of} ${A.total} ${t.ses}`:t.noData,attP)}
    ${card(t.hw,H.avg,H.groupAvg!=null?`${t.ga}: ${H.groupAvg}%`:'',H.avg)}
    ${card(t.qz,Q.avg,(Q.groupAvg!=null?`${t.ga}: ${Q.groupAvg}%`:'')+(t[R.trend]?' · '+t[R.trend]:''),Q.avg)}
  </div>
  ${sec(t.hwT,tbl([t.d,t.ls,t.mk],(H.rows||[]).map(r=>td([rDate(r.date,lang),esc(r.title),`<span dir="ltr">${+r.score} / ${+r.max}</span>`]))))}
  ${sec(t.qzT,tbl([t.ls,t.mk,t.ga],(Q.rows||[]).map(r=>td([esc(r.title),`<span dir="ltr">${+r.score} / ${+r.max}</span>`,r.groupAvg!=null?`<span dir="ltr">${r.groupAvg}</span>`:'—']))))}
  ${sec(t.atT,tbl([t.d,t.ls,t.st],(A.rows||[]).slice().reverse().map(r=>td([rDate(r.date,lang),esc(r.title),r.status==='P'?`<span style="color:#2f7a52;font-weight:600">${t.pr}</span>`:r.status==='L'?`<span style="color:#b7791f;font-weight:600">${t.lt}</span>`:`<span style="color:#b23b3b;font-weight:600">${t.ab}</span>`]))))}
  ${R.note?`<div style="margin-top:16px;border-inline-start:4px solid ${acc};background:#fcfaf5;padding:10px 12px;border-radius:4px;color:#333"><b>${t.note}:</b> ${esc(R.note)}</div>`:''}
  <div style="margin-top:auto;padding-top:12px;border-top:1px solid #eee8da;display:flex;justify-content:space-between;color:#9a958a;font-size:11px">
    <span>${t.gen} ${rFull(String(R.generated||new Date().toISOString()).slice(0,10),lang)} · ${esc(nm)} — ${esc(sub)}</span></div>
  </div>`;
}
let _h2p=null;
function loadH2P(){if(window.html2pdf)return Promise.resolve();if(_h2p)return _h2p;
  _h2p=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/html2pdf.js@0.14.0/dist/html2pdf.bundle.min.js';s.integrity='sha384-EaWTV/aVUkLz3tfwg3+5ycX7Q/d9ET9ruOKUgUuFIRUCfzHO1eo2J62a844iWPmY';s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>{_h2p=null;rej(new Error('Could not load the PDF tool. Check your internet.'));};document.head.appendChild(s);});
  return _h2p;}
async function reportPdf(R,lang,mode){
  await loadH2P();
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff;z-index:-1';
  host.innerHTML=reportHTML(R,lang);document.body.appendChild(host);
  const fname=('Report - '+R.student.name+' - '+R.period.to).replace(/[^\w\- ]+/g,'')+'.pdf';
  const w=html2pdf().set({margin:0,filename:fname,image:{type:'jpeg',quality:0.92},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'px',format:[794,1123],hotfixes:['px_scaling']},pagebreak:{mode:['css','legacy']}}).from(host.firstElementChild);
  try{ if(mode==='blob'){const b=await w.outputPdf('blob');return new File([b],fname,{type:'application/pdf'});} await w.save(); }
  finally{host.remove();}
}
// teacher panel state
const RP={lang:'en',days:28};
const RP_PERIODS=[[7,'Last week'],[14,'Last 2 weeks'],[28,'Last 4 weeks'],[60,'Last 2 months'],[120,'Last 4 months'],[365,'Whole year']];
function rpRange(){const to=new Date();const from=new Date(Date.now()-RP.days*86400000);return {from:ymd(from),to:ymd(to)};}
async function fetchReport(sid,noNote){const {from,to}=rpRange();const note=noNote?'':(document.getElementById('rp-note')||{}).value||'';
  const {data,error}=await rpc('report_for',{p_token:TOKEN,p_sid:sid,p_from:from,p_to:to,p_note:note||null});
  if(error||!data){toast2('Could not prepare the report. Try again.');return null;}return data;}
function reportPanel(s){
  return `<div class="card cp" style="margin-top:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px"><div class="st">Parent report</div>
      <div class="seg" style="width:180px"><span class="${RP.lang==='en'?'on':''}" onclick="RP.lang='en';this.parentElement.querySelectorAll('span').forEach(x=>x.classList.remove('on'));this.classList.add('on')">English</span><span class="${RP.lang==='ar'?'on':''}" onclick="RP.lang='ar';this.parentElement.querySelectorAll('span').forEach(x=>x.classList.remove('on'));this.classList.add('on')">العربية</span></div></div>
    <div class="fg2"><div class="fg"><label class="fl">Period</label><select onchange="RP.days=+this.value">${RP_PERIODS.map(([d,l])=>`<option value="${d}" ${RP.days===d?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="fg"><label class="fl">Teacher's note (optional)</label><input type="text" id="rp-note" placeholder="Short comment for the parent"></div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn bsm" onclick="previewReport('${esc(s.id)}')">Preview</button>
      <button class="btn bsm bw" onclick="downloadReport('${esc(s.id)}',this)">⬇ Download PDF</button>
      <button class="btn bsm" onclick="whatsappReport('${esc(s.id)}',this)">WhatsApp to parent</button>
      ${navigator.canShare?`<button class="btn bsm" onclick="shareReport('${esc(s.id)}',this)">Share PDF</button>`:''}
    </div>
    ${s.parentPhone?'':'<div style="font-size:11px;color:var(--amber);margin-top:8px">Add the parent\'s phone (Edit) to send on WhatsApp.</div>'}
  </div>`;
}
async function _busy(btn,fn){const old=btn.textContent;btn.disabled=true;btn.textContent='Preparing...';busyStart('Preparing PDF…');try{await fn();}catch(e){toast2(e.message||'Something went wrong');}finally{btn.disabled=false;btn.textContent=old;busyEnd();}}
async function previewReport(sid){const R=await fetchReport(sid);if(!R)return;
  document.getElementById('m-sc-title').textContent='Report preview';
  document.getElementById('m-sc-body').innerHTML=`<div style="overflow:auto;max-height:70vh;background:#e9e6df;padding:10px;border-radius:8px"><div style="transform:scale(.62);transform-origin:top left;width:794px;height:${1123*.62}px">${reportHTML(R,RP.lang)}</div></div>`;
  document.getElementById('m-sc-foot').innerHTML=`<button class="btn bw" onclick="closeModal('m-screenshot')">Close</button>`;openModal('m-screenshot');}
function downloadReport(sid,btn){_busy(btn,async()=>{const R=await fetchReport(sid);if(R){await reportPdf(R,RP.lang);toast2('PDF downloaded');}});}
// from the search results: never picks up a note typed in another student's pop-up
function quickReport(sid,btn){_busy(btn,async()=>{const R=await fetchReport(sid,true);if(R){await reportPdf(R,RP.lang);toast2('PDF downloaded');}});}
function shareReport(sid,btn){_busy(btn,async()=>{const R=await fetchReport(sid);if(!R)return;const f=await reportPdf(R,RP.lang,'blob');
  if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:f.name});else{toast2('Sharing files is not supported here — use Download PDF');}});}
function whatsappReport(sid,btn){_busy(btn,async()=>{
  const s=students.find(x=>x.id===sid); if(!s||!s.parentPhone){toast2('Add the parent\'s phone first (Edit student)');return;}
  const R=await fetchReport(sid); if(!R)return;
  const note=document.getElementById('rp-note').value||'';
  const {data:tok,error}=await rpc('report_link',{p_token:TOKEN,p_sid:sid,p_note:note||null}); if(error||!tok){toast2('Could not create the report link');return;}
  const url=location.origin+location.pathname+'?report='+tok+'&lang='+RP.lang+'&days='+RP.days;
  const A=R.attendance,H=R.hw,Q=R.quiz, first=s.name.split(' ')[0], pct=v=>v==null?'—':v+'%';
  const att=A.total?Math.round(A.present/A.total*100)+'% ('+A.present+'/'+A.total+')':'—';
  const msg=RP.lang==='ar'
    ?`السلام عليكم، ولي أمر ${first}\nده تقرير متابعة ${first} في SAT Math (${rFull(R.period.from,'ar')} – ${rFull(R.period.to,'ar')}):\n\n• الحضور: ${att}\n• متوسط الواجبات: ${pct(H.avg)}\n• متوسط الكويزات: ${pct(Q.avg)}\n${note?'\nملاحظة: '+note+'\n':''}\nالتقرير الكامل (وتقدر تحمّله PDF):\n${url}\n\nم. ${getBrand().name||'محمد زايد'}`
    :`Hello, parent of ${first}.\nHere is ${first}'s SAT Math progress report (${rFull(R.period.from,'en')} – ${rFull(R.period.to,'en')}):\n\n• Attendance: ${att}\n• Homework average: ${pct(H.avg)}\n• Quiz average: ${pct(Q.avg)}\n${note?'\nNote: '+note+'\n':''}\nFull report (you can download it as PDF):\n${url}\n\nEng. ${getBrand().name||'Mohamed Zayed'}`;
  window.open('https://wa.me/'+waNumber(s.parentPhone)+'?text='+encodeURIComponent(msg),'_blank','noopener');
});}
// public report page (parent opens the private link — no login)
async function maybePublicReport(){
  const q=new URLSearchParams(location.search); const rt=q.get('report'); if(!rt)return false;
  let lang=q.get('lang')==='ar'?'ar':'en'; const days=+q.get('days')||28;
  document.getElementById('login-screen').style.display='none'; document.getElementById('app').style.display='none';
  const box=document.createElement('div'); box.id='pub-report'; box.style.cssText='min-height:100vh;background:#e9e6df;padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px';
  document.body.appendChild(box);
  const {data:R,error}=await DB.rpc('report_public',{p_rt:rt,p_days:days});
  document.getElementById('db-loading').classList.add('hidden');
  if(error||!R){box.innerHTML='<div style="background:#fff;border-radius:12px;padding:24px;max-width:420px;text-align:center;color:#333">This report link is not valid anymore. Please ask the teacher for a new one.</div>';return true;}
  const draw=()=>{const sc=Math.min(1,(innerWidth-32)/794);
    box.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
      <button class="btn" onclick="__pl('en')">English</button><button class="btn" onclick="__pl('ar')">العربية</button>
      <button class="btn bw" id="pub-dl">⬇ ${RT[lang].dl}</button></div>
      <div style="width:${794*sc}px;height:${1123*sc}px;box-shadow:0 4px 24px rgba(0,0,0,.15)"><div style="transform:scale(${sc});transform-origin:top left;width:794px">${reportHTML(R,lang)}</div></div>`;
    document.getElementById('pub-dl').onclick=function(){_busy(this,()=>reportPdf(R,lang));};};
  window.__pl=l=>{lang=l;draw();}; addEventListener('resize',draw); draw(); return true;
}

// ═══════════════════════════════════════════════════
// IMPORT HOMEWORK MARKS FROM GOOGLE SHEETS (paste)
// ═══════════════════════════════════════════════════
let IMP={rows:[],max:null};
function _norm(s){return String(s||'').toLowerCase().normalize('NFKD').replace(/[^\p{L}\s]/gu,'').replace(/\s+/g,' ').trim();}
function _digits(s){return String(s||'').replace(/\D/g,'').slice(-10);}
function _lev(a,b){const m=a.length,n=b.length;if(!m||!n)return Math.max(m,n);const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=1;j<=n;j++)d[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n];}
function _nameMatch(sheetName,pool){
  const sn=_norm(sheetName); if(!sn)return null; const st=sn.split(' ');
  let best=null,bestScore=0;
  const cands=[];
  pool.forEach(s=>{const t=_norm(s.name).split(' '); if(!t[0])return;
    const f=_lev(st[0],t[0]); if(!(f===0||(f===1&&st[0].length>4)))return;      // first name: exact or one-letter typo
    if(st[1]){ if(!t[1])return; const g=_lev(st[1],t[1]); if(!(g===0||(g===1&&st[1].length>3)))return; } // second name must match too
    cands.push(s);});
  return cands.length===1?students.find(x=>x.id===cands[0].id):null;   // ambiguous or unsure → leave for you to pick
}
function _parseSheet(txt){
  const lines=String(txt||'').replace(/\r/g,'').split('\n').filter(l=>l.trim());
  if(lines.length<2)return null;
  const head=lines[0].split('\t').map(h=>h.trim().toLowerCase());
  const col=re=>head.findIndex(h=>re.test(h));
  const c={score:col(/^score|^الدرجة|^النتيجة/),name:col(/name|الاسم/),id:col(/^id\b|^id:|student id|الكود|^كود/),
    phone:head.findIndex(h=>/phone|mobile|موبايل|تليفون|رقم/.test(h)&&!/parent|ولي/.test(h)),parent:col(/parent|ولي/),time:col(/timestamp|time|التاريخ|الوقت/)};
  if(c.score<0)return {error:'No "Score" column found. Copy the whole sheet including the first (header) row.'};
  return {c,rows:lines.slice(1).map(l=>l.split('\t'))};
}
function openImport(){document.getElementById('imp-box').style.display='';document.getElementById('imp-text').focus();}
function previewImport(){
  const s=sessions.find(x=>x.id===attSessId); const P=_parseSheet(document.getElementById('imp-text').value);
  const out=document.getElementById('imp-prev');
  if(!P){out.innerHTML='<div style="color:var(--red);font-size:12px">Paste the sheet first (select all → copy → paste here).</div>';return;}
  if(P.error){out.innerHTML=`<div style="color:var(--red);font-size:12px">${esc(P.error)}</div>`;return;}
  const aud=sessAudience(s), rule=document.getElementById('imp-rule').value;
  const rows=[];
  P.rows.forEach((r,i)=>{
    const m=String(r[P.c.score]||'').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/); if(!m)return;
    const sid=P.c.id>=0?String(r[P.c.id]||'').trim():'', ph=P.c.phone>=0?_digits(r[P.c.phone]):'', nm=P.c.name>=0?r[P.c.name]:'';
    let st=null,how='';
    if(sid&&sid!=='0'){st=students.find(x=>String(x.id)===sid);if(st)how='ID';}
    if(!st&&ph.length>=8){st=students.find(x=>_digits(x.phone)===ph);if(st)how='phone';}
    if(!st&&nm){st=_nameMatch(nm,aud.length?aud:students)||_nameMatch(nm,students);if(st)how='name';}
    const t=P.c.time>=0?Date.parse(String(r[P.c.time]).replace(/^(\d\d)\/(\d\d)\/(\d{4})/,'$3-$2-$1')):i;
    rows.push({i,nm,sid,score:+m[1],max:+m[2],st,how,t:isNaN(t)?i:t,parent:P.c.parent>=0?String(r[P.c.parent]||'').trim():''});
  });
  // one mark per student: latest or highest
  const keep={}; rows.forEach(r=>{if(!r.st)return;const k=r.st.id,o=keep[k];
    if(!o||(rule==='latest'?r.t>=o.t:r.score>o.score))keep[k]=r;});
  rows.forEach(r=>r.dup=r.st&&keep[r.st.id]!==r);
  IMP={rows,max:rows[0]?rows[0].max:null};
  const inSess=new Set(aud.map(x=>x.id));
  out.innerHTML=`<table class="tbl" style="margin-top:8px"><thead><tr><th>In sheet</th><th>Mark</th><th>Matched student</th><th></th></tr></thead><tbody>
    ${rows.map((r,k)=>`<tr style="${r.dup?'opacity:.45':''}"><td>${esc(r.nm||'—')}<div style="font-size:11px;color:var(--text3)">ID ${esc(r.sid||'—')}</div></td>
      <td>${r.score} / ${r.max}</td>
      <td><select style="width:auto;min-width:150px" onchange="IMP.rows[${k}].st=students.find(x=>x.id===this.value)||null;IMP.rows[${k}].how='you'">
        <option value="">— skip —</option>${students.map(x=>`<option value="${esc(x.id)}" ${r.st&&r.st.id===x.id?'selected':''}>${esc(x.name)} (${esc(x.id)})</option>`).join('')}</select></td>
      <td style="font-size:11px;white-space:nowrap">${r.dup?'Older/duplicate — ignored':r.st?(inSess.has(r.st.id)?'<span style="color:var(--green)">✓ by '+r.how+'</span>':'<span style="color:var(--amber)">✓ not in this group</span>'):'<span style="color:var(--amber)">⚠ not found</span>'}</td></tr>`).join('')}
    </tbody></table>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px"><button class="btn bw bsm" onclick="applyImport()">Use these marks</button>
    <label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="imp-par" checked style="width:auto"> Also fill missing parent phones</label></div>`;
}
function applyImport(){
  const rule=document.getElementById('imp-rule').value, keep={}; let n=0,par=0;
  IMP.rows.forEach(r=>{if(!r.st)return;const o=keep[r.st.id];if(!o||(rule==='latest'?r.t>=o.t:r.score>o.score))keep[r.st.id]=r;});
  Object.values(keep).forEach(r=>{
    let row=document.querySelector(`#sr-list .sr-row[data-sid="${CSS.escape(r.st.id)}"]`);
    if(!row){document.getElementById('sr-list').insertAdjacentHTML('beforeend',srRow(r.st,{},r.max,true));
      row=document.querySelector(`#sr-list .sr-row[data-sid="${CSS.escape(r.st.id)}"]`);}
    const inp=row.querySelector('.sr-hw'); inp.value=r.score; inp.dataset.max=r.max; inp.max=r.max; n++;
    const pd=String(r.parent||'').replace(/\D/g,'');
    if(document.getElementById('imp-par').checked&&/^01\d{9}$/.test(pd)&&!r.st.parentPhone){r.st.parentPhone=pd;par++;}
  });
  if(IMP.max)document.getElementById('sr-max').textContent=IMP.max;
  if(par)sv('students',students);
  document.getElementById('imp-box').style.display='none';
  attSave(true); toast2(n+' marks saved'+(par?' · '+par+' parent phones added':''));
}

// students: homework marks
function myHomework(){
  const rows=[]; sessionsFor(CU).forEach(s=>{const r=(sessRecords[s.id]||{})[CU.id];if(r&&r.hw!=null&&r.hw!==''){const mx=+r.max||+((lessonData[s.lessonNum]||{}).hwMax)||10;rows.push({date:s.date,title:s.title,score:+r.hw,max:mx});}});
  rows.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const avg=rows.length?Math.round(rows.reduce((a,r)=>a+r.score/r.max,0)/rows.length*100):null;
  return {rows,avg};
}

const PAGE_RENDER={
  dashboard:()=>renderDashboard(), curriculum:()=>renderCurriculum(),
  schedule:()=>renderSchedule(), students:()=>renderStudents(), attendance:()=>renderAttendance(),
  'payments-admin':()=>renderPaymentsAdmin(), quizzes:()=>renderQuizzes(),
  notifications:()=>renderNotifications(),
  settings:()=>renderSettings(),'manage-course':()=>renderManageCourse(),'my-password':()=>{},'my-schedule':()=>renderMySchedule(),
  'my-scores':()=>renderMyScores(),'my-payments':()=>renderMyPayments(),'groups':()=>renderGroups(),'my-score':()=>renderMyScore(),'predictor':()=>renderPredictorAdmin(),'faq':()=>renderFAQ()
};

// ═══════════════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════════════
function clearNotifs(){
  notifications.forEach(n=>n.read=true);
  sv('notifications',notifications);
  updateDots();
  renderNotifications();
}

function delNotif(id){
  notifications=notifications.filter(n=>n.id!==id);
  sv('notifications',notifications);
  updateDots();
  renderNotifications();
}
  function renderNotifications(){
  const el=document.getElementById('notif-list');
  if(!notifications.length){el.innerHTML='<div class="empty">No notifications</div>';return;}
  el.innerHTML=notifications.map(n=>`
    <div class="notif-item" style="${n.read?'opacity:.5':''}">
      <div class="ndot2" style="background:${n.type==='payment'?'var(--green)':n.type==='warn'?'var(--amber)':'var(--blue)'}"></div>
      <div style="flex:1">
        <div style="font-size:13px;color:var(--text)">${esc(n.text)}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:3px">${esc(n.time)}</div>
      </div>
<button class="btn bxs" onclick="delNotif('${n.id}')" style="flex-shrink:0">X</button>
</div>`).join('');
}

// ═══════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════
function loadSettings(){
  document.getElementById('ip-num').value=settings.instapay||'';
  document.getElementById('ip-w1').value=settings.w1||'';
  document.getElementById('ip-w2').value=settings.w2||'';
  document.getElementById('sess-fee-s').value=settings.sessFee||'';
  document.getElementById('course-fee-s').value=settings.courseFee||'';
  document.getElementById('pay-instr-s').value=settings.payInstr||'';
}
function saveSett(){
  if(CR!=='teacher'||moneyLocked())return; // only the owner/teacher edits payment settings
  settings.instapay=document.getElementById('ip-num')?.value||'';
  settings.w1=document.getElementById('ip-w1')?.value||'';
  settings.w2=document.getElementById('ip-w2')?.value||'';
  settings.sessFee=document.getElementById('sess-fee-s')?.value||'';
  settings.courseFee=document.getElementById('course-fee-s')?.value||'';
  settings.payInstr=document.getElementById('pay-instr-s')?.value||'';
  sv('settings',settings);
}
function renderSettings(){
  loadSettings(); renderBrandCard(); renderMoneyLockCard();
  document.getElementById('ta-list').innerHTML=teachers.map(a=>`
    <div style="padding:8px 0;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:10px">
        <div style="flex:1">
          <div style="font-size:13px;font-weight:600;color:var(--white)">${esc(a.name)}</div>
          <div style="font-size:11px;color:var(--text3)">@${esc(a.user)} · ${esc(a.role||'Teacher')} · ${a.level==='assistant'?'Limited':'Full'} access</div>
        </div>
        ${a.owner?'<span class="bge bgold">Owner</span>':''}
        ${(!a.owner && CR==='teacher')?`<button class="btn bxs" onclick="openEditTeacherModal('${a.id}')">Edit</button>`:''}
        ${(!a.owner && CR==='teacher')?`<button class="btn bxs bd" onclick="delTeacher('${a.id}')">Remove</button>`:''}
      </div>
    </div>`).join('');
}
function openAddTeacherModal(){
  document.getElementById('m-ta-title').textContent='Add teacher / assistant';
  document.getElementById('m-add-teacher')._eid=null;
  ['ta-n','ta-u','ta-p','ta-r'].forEach(id=>document.getElementById(id).value='');document.getElementById('ta-p').placeholder='Min 6 characters';
  document.getElementById('ta-lvl').value='assistant';
  openModal('m-add-teacher');
}

function openEditTeacherModal(id){
  const a=teachers.find(x=>x.id===id); if(!a) return;
  document.getElementById('m-ta-title').textContent='Edit teacher / assistant';
  document.getElementById('m-add-teacher')._eid=id;
  document.getElementById('ta-n').value=a.name||'';
  document.getElementById('ta-u').value=a.user||'';
  document.getElementById('ta-p').value='';document.getElementById('ta-p').placeholder='Leave blank to keep current';
  document.getElementById('ta-r').value=a.role||'';
  document.getElementById('ta-lvl').value=a.level||'assistant';
  openModal('m-add-teacher');
}

function saveTeacher(){
  const n=document.getElementById('ta-n').value.trim();
  const u=document.getElementById('ta-u').value.trim();
  const p=document.getElementById('ta-p').value.trim();
  const r=document.getElementById('ta-r').value.trim();
  const lvl=document.getElementById('ta-lvl').value;
  const eid=document.getElementById('m-add-teacher')._eid;
  if(!n||!u||(!eid&&!p)){toast2('Name, username and password are required');return;}
  if(p&&p.length<6){toast2('Password must be at least 6 characters');return;}
  if(teachers.find(a=>a.user===u&&a.id!==eid)){toast2('Username taken');return;}
  if(eid){
    const a=teachers.find(x=>x.id===eid);
    if(a){Object.assign(a,{name:n,user:u,role:r||'Assistant',level:lvl});if(p)a.pass=p;}
    document.getElementById('m-add-teacher')._eid=null;
  } else {
    if(teachers.find(a=>a.user===u)){toast2('Username taken');return;}
    teachers.push({id:'t'+Date.now(),name:n,user:u,pass:p,role:r||'Assistant',level:lvl,owner:false});
  }
  sv('teachers',teachers);teachers.forEach(x=>delete x.pass);closeModal('m-add-teacher');renderSettings();toast2('Saved');
}
function delTeacher(id){if(CR!=='teacher'){toast2('Only the teacher can remove accounts.');return;}if(!confirm('Remove?'))return;teachers=teachers.filter(a=>a.id!==id);sv('teachers',teachers);renderSettings();}
async function changePwd(){
  const cur=document.getElementById('cp-cur').value;
  const nw=document.getElementById('cp-new').value;
  const cf=document.getElementById('cp-cf').value;
  if(!nw||nw!==cf){toast2('New passwords do not match');return;}
  if(nw.length<6){toast2('New password must be at least 6 characters');return;}
  const {data,error}=await rpc('change_password',{p_token:TOKEN,p_current:cur,p_new:nw});
  if(error){toast2('Could not update password. Try again.');return;}
  if(data&&data.error==='wrong_current'){toast2('Incorrect current password');return;}
  if(data&&data.error){toast2('New password must be at least 6 characters');return;}
  toast2('Password updated');
  ['cp-cur','cp-new','cp-cf'].forEach(id=>document.getElementById(id).value='');
}

// ═══════════════════════════════════════════════════
