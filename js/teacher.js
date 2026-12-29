// CURRICULUM
// ═══════════════════════════════════════════════════
let openL=null, CF='all';
function filt(f,el){CF=f;document.querySelectorAll('#cf .ftab').forEach(x=>x.classList.remove('active'));el.classList.add('active');renderCurriculum();}

function renderCurriculum(){
  syncFormPoints();
  const vl=visibleLessons(); const d=doneCount();
  document.getElementById('cp-txt').innerHTML=(CR==='student'&&clsName(myClassId())?esc(clsName(myClassId()))+' · ':'')+'<b style="color:var(--accent)">'+d+'</b>/'+vl.length+' done';
  document.getElementById('curr-title').textContent='Curriculum — '+vl.length+' Lessons';
  const cs=document.getElementById('curr-class');
  if(cs){cs.style.display=(CR!=='student'&&classes.length)?'':'none';if(CR!=='student')fillClassSelect('curr-class');}
  defClassBtn();
  const hint=document.getElementById('curr-hint');
  if(hint)hint.style.display=(CR!=='student'&&classes.length)?'':'none';
  let html='';
  visibleLessons().forEach(l=>{
    if(CF!=='all'&&l.d!==CF) return;
    const ld={...gl(l.n),status:lessonStatus(l.n)}; const di=DI[l.d]||{}; const isOpen=openL===l.n;
    const sc=ld.status==='done'?'sp-d':ld.status==='progress'?'sp-i':'sp-p';
    const sl=ld.status==='done'?'Done':ld.status==='progress'?'In progress':'Pending';
    const staff=CR==='teacher'||CR==='assistant';
    const stHtml=ld.status==='done'?'<span class="lst done"><span class="ic">✓</span>Done</span>':ld.status==='progress'?'<span class="lst done"><span class="ring"></span>This week</span>':'<span class="lst"><span class="ic">🔒</span>Coming soon</span>';
    html+=`<div class="lrow dpr dp-${esc(l.d)}"><div class="lrh" onclick="togL(${l.n})">
      <span class="num">${l.n}</span>
      <span class="ltit">${esc(l.title)}</span>
      <span class="dtag">${di.l||''}</span>
      ${staff&&l.q?`<span class="bge bgray" style="margin-left:4px" title="Approximate number of SAT questions on this topic">≈${esc(l.q)} on SAT</span>`:''}
      ${staff?`<span class="spl ${sc}" style="margin-left:8px" onclick="cycStat(event,${l.n})">${sl}</span>`:(lessonGranted(l.n)&&ld.status==='pending'?'<span class="lst done"><span class="ic">✓</span>Open</span>':lessonAllowed(l.n)||lessonGranted(l.n)?stHtml:'<span class="lst"><span class="ic">—</span>Not in your plan</span>')}
      <span style="color:var(--text3);font-size:11px;margin-left:6px">${isOpen?'▲':'▼'}</span>
    </div>${isOpen?renderLB(l.n,ld):''}
    </div>`;
    visibleQuizzes().filter(q=>q.after===l.n&&CF==='all').forEach(q=>{
      const qd=gq(q.id);
      html+=`<div class="qdiv qz">
        <div><div style="font-size:13px;font-weight:600;color:var(--accent)">${esc(qd.title||q.def)}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px">After Lesson ${q.after} · Max: ${qd.max||10} pts</div></div>
        ${(CR==='teacher'||CR==='assistant')?`<button class="btn bsm" style="background:var(--purple-bg);color:var(--purple);border-color:var(--purple-dim)" onclick="navTo('quizzes')">Open quiz</button>`:''}
      </div>`;
    });
  });
  document.getElementById('curr-list').innerHTML=html||'<div class="empty">No lessons in this filter</div>';
}

function renderLB(n,ld){
  if(CR==='teacher'||CR==='assistant'){
    return`<div class="lrbody">
      <div class="fg2" style="margin-bottom:10px">
        <div class="fg"><label class="fl">Status</label>
          <select onchange="setLessonStatus(${n},this.value);renderCurriculum()">
            <option value="pending" ${ld.status==='pending'?'selected':''}>Pending</option>
            <option value="progress" ${ld.status==='progress'?'selected':''}>In progress</option>
            <option value="done" ${ld.status==='done'?'selected':''}>Done</option>
          </select></div>
        <div class="fg"><label class="fl">Homework max score</label>
          <input type="number" min="1" id="hwm-${n}" value="${ld.hwMax||10}" ${hwAuto(n)?'readonly':''} onchange="slF(${n},'hwMax',this.value)">
          <div id="hwn-${n}" style="font-size:11px;color:var(--text3);margin-top:4px">${hwNote(n)}</div></div>
      </div>
      <div class="fg2" style="margin-bottom:10px">
        <div class="fg"><label class="fl">Google Form homework link</label>
          <input type="url" value="${esc(ld.hwLink)}" placeholder="https://forms.gle/..." onchange="slF(${n},'hwLink',this.value.trim());syncFormPoints(${n})"></div>
        ${myClassId()?`<div class="fg"><label class="fl">Saved recording link, only for ${esc(clsName(myClassId())||'this group')} <span style="font-size:11px;color:var(--text3)">(Zoom recordings are added automatically)</span></label>
          <input type="url" value="${esc(grpRec(n).url||'')}" placeholder="https://drive.google.com/..." onchange="setGrpRec(${n},'url',this.value)">
          <input type="text" value="${esc(grpRec(n).pass||'')}" placeholder="Passcode (optional)" style="margin-top:6px" onchange="setGrpRec(${n},'pass',this.value)"></div>`:''}
      </div>
      ${myClassId()?`<div style="font-size:11px;color:var(--text3);margin:2px 0 6px">What ${esc(clsName(myClassId())||'this group')} sees:</div>${recBlock(recFor(n))}${hwBlock(ld,n)}`:''}
      ${grantBox(n)}
      <div class="fg" style="margin-bottom:10px;margin-top:10px"><label class="fl">Book content &amp; lesson notes</label>
        <textarea placeholder="Write your explanation, formulas, examples..." onchange="slF(${n},'bookContent',this.value)" style="min-height:120px">${esc(ld.bookContent)}</textarea></div>
      <div class="fg"><label class="fl">Private session notes</label>
        <textarea onchange="slF(${n},'sessNotes',this.value)" style="min-height:55px">${esc(ld.sessNotes||'')}</textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${ld.hwLink?`<a href="${esc(ld.hwLink)}" target="_blank"><button class="btn bsm bg2">Open homework form</button></a>`:''}
        <button class="btn bsm" onclick="setLessonStatus(${n},'done');renderCurriculum()">Mark done${clsName(myClassId())?' for '+esc(clsName(myClassId())):''}</button>
      </div>
    </div>`;
  }
  // Student view
  if(!lessonOpen(n)) return`<div class="lrbody"><div class="lock-box">Not taught yet — this lesson opens when your group reaches it.</div></div>`;
  const paid=isPaid(CU.id,n)||lessonGranted(n);
  return`<div class="lrbody">
    ${!paid?`<div class="lock-box">
      <strong style="color:var(--red)">Session locked.</strong> This lesson requires payment to access.<br>
      Go to the <strong>Payments</strong> tab to upload your payment screenshot.
      ${settings.instapay?`<br><br>Instapay: <strong>${esc(settings.instapay)}</strong>`:''
      }${settings.w1?`<br>${esc(settings.w1)}`:''}${settings.w2?`<br>${esc(settings.w2)}`:''
      }${settings.payInstr?`<br><br>${esc(settings.payInstr)}`:''}
    </div>`:`<div>
      ${recBlock(recFor(n))}
      ${hwBlock(ld,n)}
      ${ld.bookContent?`<div style="margin-top:10px;font-size:12px;color:var(--text2);line-height:1.65;white-space:pre-wrap">${esc(ld.bookContent)}</div>`:''}
    </div>`}
  </div>`;
}

// ── Lessons opened without a payment (teacher only, payments are never changed) ──
function grantOf(n,cid){cid=cid===undefined?myClassId():cid;return ((lessonGrants[cid]||{})[n])||{};}
function lessonFrom(n,cid){return +grantOf(n,cid).from||0;}
function lessonGranted(n){return CR==='student'&&!!grantOf(n).open;} // decided by the server
function setGrant(n,ch){
  const cid=myClassId();if(!cid)return;const g={...grantOf(n,cid),...ch},all=lessonGrants[cid]||(lessonGrants[cid]={});
  if(!g.from)delete g.from;if(!g.all)delete g.all;if(!(g.ids&&g.ids.length))delete g.ids;
  if(Object.keys(g).length)all[n]=g;else delete all[n];
  sv('lessonGrants',lessonGrants);updateSbProg();toast2('Saved');renderCurriculum();
}
function togGrant(n,sid){const ids=(grantOf(n).ids||[]).slice(),i=ids.indexOf(sid);if(i<0)ids.push(sid);else ids.splice(i,1);setGrant(n,{ids});}
// Why this student can or can't open lesson n
function grantState(st,n,cid){
  const al=(st.allowedLessons||[]).map(Number),inPlan=m=>!al.length||al.includes(+m),byHand=m=>{const g=grantOf(m,cid);return (g.ids||[]).includes(st.id)?'one':g.all&&inPlan(m)?'all':'';};
  const h=byHand(n),f=lessonFrom(n,cid),taught=m=>['done','progress'].includes(lessonStatus(m,cid));
  if(h==='one')return{on:1,hand:1,t:'Opened by you'};
  if(h==='all')return{on:1,t:'Opened for the group'};
  if(inPlan(n)){
    if(isPaid(st.id,+n)&&taught(n))return{on:1,t:'Paid'};
    if(f&&(byHand(f)||isPaid(st.id,f)&&taught(f)))return{on:1,t:'Included with Lesson '+f};
  }
  return{on:0,t:!inPlan(n)?'Not in their plan':isPaid(st.id,+n)?'Paid, not taught yet':'Not paid'};
}
function grantBox(n){
  const cid=myClassId();if(CR!=='teacher'||!cid)return '';
  const g=grantOf(n,cid),used=Object.values(lessonGrants[cid]||{}).some(x=>+x.from===+n);
  const mem=enrolled().filter(s=>(s.hostClassId||s.classId)===cid);
  const own=g.from?grpSess(cid).find(s=>+s.lessonNum===+n):null;
  return `<div class="xbox gbox">
    <div class="xt">Who can open this lesson <span class="gsub">${esc(clsName(cid))}</span></div>
    <div class="xs" style="margin:2px 0 10px">Opens the recording and homework without a payment. Payment totals don't change, and live Zoom links still need a payment.</div>
    ${used?`<div class="xs" style="margin-bottom:10px">Another lesson is set as taught in the same session as this one.</div>`:`<label class="fl" for="gf-${n}">Taught in the same session as</label>
    <select id="gf-${n}" onchange="setGrant(${n},{from:+this.value})" style="margin-bottom:6px"><option value="0">Its own session</option>${
      LESSONS.filter(l=>l.n!==n&&!lessonFrom(l.n,cid)).map(l=>`<option value="${l.n}" ${+g.from===l.n?'selected':''}>Lesson ${l.n}: ${esc(l.title)}</option>`).join('')}</select>
    ${g.from?`<div class="xs" style="margin-bottom:10px">Students who paid for Lesson ${g.from} get this lesson too, with the same recording.</div>`:''}
    ${own?`<div class="gwarn">The ${esc(own.date)} session is numbered Lesson ${n}. If you will teach a different lesson in it, change its number. <button class="btn bxs" onclick="editSess(event,'${esc(own.id)}')">Edit session</button></div>`:''}`}
    <div class="grow gall"><span class="gn">Whole group</span><button class="btn bxs ${g.all?'bd':'bg2'}" onclick="setGrant(${n},{all:${!g.all}})">${g.all?'Stop opening for all':'Open for all'}</button></div>
    ${mem.map(s=>{const st=grantState(s,n,cid);return `<div class="grow"><span class="gn">${esc(s.name)}</span><span class="bge ${st.on?'bgr':'bgray'}">${st.t}</span>${
      st.hand?`<button class="btn bxs bd" onclick="togGrant(${n},'${esc(s.id)}')">Close</button>`:st.on?'':`<button class="btn bxs bg2" onclick="togGrant(${n},'${esc(s.id)}')">Open</button>`}</div>`;}).join('')||'<div class="xs">No enrolled students in this group</div>'}
  </div>`;
}
function togL(n){openL=(openL===n)?null:n; renderCurriculum();}
// ── Group sessions → recording + homework deadline ──
function grpSess(cid){return sessions.filter(s=>s.classId===cid&&s.date&&!(s.studentIds&&s.studentIds.length)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));}
function lessonSess(n,cid){cid=cid===undefined?myClassId():cid;if(!cid)return null;n=lessonFrom(n,cid)||n;const l=grpSess(cid).filter(s=>+s.lessonNum===+n);return l.find(s=>s.rec)||l[0]||null;}
function hwDue(n,cid){const s=lessonSess(n,cid);if(!s)return null;const st=sessStart(s);const nx=grpSess(s.classId).map(sessStart).find(d=>d&&d>st);return nx||null;}
// Saved recording links belong to one group: lessonData[n].recs = {classId:{url,pass}}
function grpRec(n,cid){cid=cid===undefined?myClassId():cid;return ((gl(n).recs||{})[cid])||{};}
function setGrpRec(n,f,v){const cid=myClassId();if(!cid)return;const ld=lessonData[n]||{...gl(n)};
  const r={...grpRec(n,cid),[f]:v.trim()}, recs={...(ld.recs||{})}; if(r.url||r.pass)recs[cid]=r;else delete recs[cid];
  slF(n,'recs',recs);}
function recFor(n,cid){
  cid=cid===undefined?myClassId():cid;
  const s=lessonSess(n,cid);if(s&&s.rec)return{url:s.rec,pass:s.recPass||'',dur:+s.recDur||0,auto:!!s.recAuto};
  let own=grpRec(n,cid);if(!own.url&&lessonFrom(n,cid))own=grpRec(lessonFrom(n,cid),cid);if(own.url)return{url:own.url,pass:own.pass||'',dur:0,auto:false};
  // Older links saved without a group: never show them to a group whose recordings come from Zoom
  const old=gl(n).recLink;return old&&!grpSess(cid).some(x=>x.recAuto)?{url:old,pass:'',dur:0,auto:false}:null;}
function fmtDue(d){return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+', '+d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});}
function leftTxt(d){const ms=d-Date.now();if(ms<=0)return'Deadline passed';const m=Math.floor(ms/60000),dd=Math.floor(m/1440),h=Math.floor(m%1440/60),mm=m%60;
  return (dd?dd+' day'+(dd!==1?'s':'')+' ':'')+(dd||h?h+' hour'+(h!==1?'s':'')+' ':'')+(dd?'':mm+' min ')+'left';}
function copyTxt(t){const ok=()=>toast2('Passcode copied');if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,()=>prompt('Copy the passcode:',t));else prompt('Copy the passcode:',t);}
function recBlock(r){
  if(!r)return '<div class="xbox"><div class="xrow"><span class="xic">▶</span><div style="flex:1"><div class="xt">Session recording</div><div class="xs">Not ready yet — it appears here automatically after Zoom finishes processing.</div></div></div></div>';
  const dur=r.dur?(r.dur>=60?Math.floor(r.dur/60)+' h '+(r.dur%60)+' min':r.dur+' min'):'';
  return `<div class="xbox"><div class="xrow"><span class="xic">▶</span><div style="flex:1;min-width:0"><div class="xt">Session recording</div>
    <div class="xs">${r.auto?'Added automatically from Zoom':'Recording link'}${dur?' · '+dur:''}</div></div>
    <a href="${esc(r.url)}" target="_blank" rel="noopener"><button class="btn bsm bblu">Watch</button></a></div>
    ${r.pass?`<div class="xrow" style="margin-top:8px;font-size:12px"><span class="xic">🔒</span><span style="color:var(--text2)">Passcode</span>
      <code class="xcode">${esc(r.pass)}</code><button class="btn bxs" onclick='copyTxt(${JSON.stringify(r.pass).replace(/'/g,"&#39;")})'>Copy</button></div>`:''}</div>`;
}
function hwBlock(ld,n,cid){
  if(!ld.hwLink)return '<div class="xbox"><div class="xrow"><span class="xic">✓</span><div class="xt" style="color:var(--text2)">No homework for this lesson</div></div></div>';
  const d=hwDue(n,cid);
  return `<div class="xbox"><div class="xrow"><span class="xic">✎</span><div style="flex:1;min-width:0"><div class="xt">Homework</div>
    <div class="xs">${d?'Due before next session · '+fmtDue(d):'Due before the next session'}</div></div>
    <a href="${esc(ld.hwLink)}" target="_blank" rel="noopener"><button class="btn bsm bg2">Open form</button></a></div>
    ${d?`<div class="xrow" style="margin-top:8px;font-size:12px;color:${d>Date.now()?'var(--amber)':'var(--text3)'}"><span class="xic">⏱</span>${leftTxt(d)}</div>`:''}</div>`;
}
function cycStat(e,n){
  e.stopPropagation();
  const c={pending:'progress',progress:'done',done:'pending'};
  setLessonStatus(n,c[lessonStatus(n)]); renderCurriculum();
}
function slF(n,f,v){
  if(!lessonData[n]) lessonData[n]={status:'pending',hwLink:'',hwMax:10,bookContent:'',sessNotes:'',recLink:''};
  lessonData[n][f]=v; sv('lessonData',lessonData); updateSbProg(); toast2('Saved');
}

// ── Homework max score = the points on the lesson's Google Form (read by /api/form-points) ──
const FORM_PTS={}; let _fpAt=0; // link → {points} or {points:null,why}
const FP_WHY={no_points:'This form has no points on its questions, so type the max score here.',pages:'This form has more than one page, so type the max score here.',
  private:'This form is private or closed, so type the max score here.',not_a_form:'This is not a Google Form link, so type the max score here.'};
function hwForm(n){return FORM_PTS[(lessonData[n]||{}).hwLink]||null;}
// a saved mark higher than the form's points (for example, the form was swapped): never shrink the max under it
function hwTooHigh(n,pts){return sessions.some(s=>+s.lessonNum===+n&&Object.values(sessRecords[s.id]||{}).some(r=>r&&!r.max&&r.hw!=null&&r.hw!==''&&+r.hw>pts));}
function hwAuto(n){const f=hwForm(n);return !!(f&&f.points&&+gl(n).hwMax===f.points);}
function hwNote(n){
  if(!gl(n).hwLink)return 'Fills in by itself once you add the Google Form link.';
  const f=hwForm(n); if(!f)return 'Checking the Google Form…';
  if(!f.points)return FP_WHY[f.why]||'Could not read the Google Form right now. You can type the max score here.';
  return hwAuto(n)?'✓ Automatic: the Google Form has '+f.points+' points':'The form has '+f.points+' points, but a saved mark is higher. Check that mark or type the max score here.';
}
function hwPaint(n){const i=document.getElementById('hwm-'+n),h=document.getElementById('hwn-'+n);
  if(i&&document.activeElement!==i){i.value=gl(n).hwMax||10;i.readOnly=hwAuto(n);} if(h)h.textContent=hwNote(n);}
// Checks every homework form (or just lesson `only`), at most once every 10 minutes
async function syncFormPoints(only){
  if(CR!=='teacher'&&CR!=='assistant')return;
  if(!only){if(Date.now()-_fpAt<600000)return;_fpAt=Date.now();}
  const ns=(only?[only]:Object.keys(lessonData)).filter(n=>(lessonData[n]||{}).hwLink), links=[...new Set(ns.map(n=>lessonData[n].hwLink))];
  if(only)hwPaint(only);
  if(!links.length)return;
  let got={};
  try{const r=await fetch('/api/form-points?u='+encodeURIComponent(links.join(' '))); if(!r.ok)throw 0; got=await r.json();}
  catch(e){if(!only)_fpAt=0;}
  if(CR!=='teacher'&&CR!=='assistant')return; // signed out while waiting
  links.forEach(l=>{const g=got[l]; if(g&&g.points||!FORM_PTS[l]||!FORM_PTS[l].points)FORM_PTS[l]=g||{points:null,why:'busy'};});
  const ch=[];
  Object.keys(lessonData).forEach(n=>{const f=hwForm(n); if(f&&f.points&&+lessonData[n].hwMax!==f.points&&!hwTooHigh(n,f.points)){lessonData[n].hwMax=f.points;ch.push(+n);}});
  if(ch.length){sv('lessonData',lessonData);toast2('Homework max score updated from Google Forms: lesson'+(ch.length>1?'s ':' ')+ch.join(', '));
    if(_curPage()==='attendance'&&!document.querySelector('#sr-list :focus'))renderAttendance();}
  LESSONS.forEach(l=>hwPaint(l.n));
}

// ═══════════════════════════════════════════════════
// SCHEDULE & ZOOM
// ═══════════════════════════════════════════════════
let openSess=null, editSessId=null;

function renderSchedule(){
  const el=document.getElementById('schedule-list');
  if(!sessions.length){
    el.innerHTML='<div class="empty">No sessions yet.<br><br>Add sessions using the button above. Schedule two sessions per week per group:<br><strong style="color:var(--white)">Session 1</strong> — new lesson explanation<br><strong style="color:var(--white)">Session 2</strong> — homework review + start next lesson</div>';
    return;
  }
  const today=new Date(); today.setHours(0,0,0,0);
  const sorted=[...sessions].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const upcoming=sorted.filter(s=>{try{return new Date(s.date)>=today}catch(e){return true;}});
  const past=sorted.filter(s=>{try{return new Date(s.date)<today}catch(e){return false;}});
  let html='';
  if(upcoming.length){html+=`<div class="sh"><div class="st">Upcoming sessions</div></div>`;upcoming.forEach(s=>html+=buildSessCard(s,false));}
  if(past.length){html+=`<hr class="d"><div class="sh"><div class="st" style="color:var(--text3)">Past sessions (recent 8)</div></div>`;past.slice(-8).reverse().forEach(s=>html+=buildSessCard(s,true));}
  el.innerHTML=html;
}

function buildSessCard(s,isPast){
  const d=new Date(s.date);
  const day=isNaN(d.getTime())?'?':d.getDate();
  const mon=isNaN(d.getTime())?'':d.toLocaleString('en-GB',{month:'short',year:'2-digit'});
  const tc=s.type==='lesson'?'var(--blue)':s.type==='review'?'var(--amber)':s.type==='quiz'?'var(--purple)':'var(--green)';
  const tl=s.type==='lesson'?'Session 1 — New lesson':s.type==='review'?'Session 2 — HW review':s.type==='quiz'?'Quiz':'Full exam';
  const isOpen=openSess===s.id;
  return`<div class="card" style="margin-bottom:10px;border-left:3px solid ${s.classId?gColour(s.classId):tc}${isPast?';opacity:.6':''}">
    <div class="sess-card" style="cursor:pointer" onclick="togSess('${s.id}')">
      <div class="sess-date"><div class="sess-day">${day}</div><div class="sess-mon">${mon}</div></div>
      <div style="flex:1">
        <div style="font-size:13px;font-weight:600;color:var(--text)">${esc(s.title)}${(s.studentIds||[]).length?` <span class="bge bgold">Private: ${esc(s.studentIds.map(id=>((students.find(x=>x.id===id)||{}).name||id).split(' ')[0]).join(', '))}</span>`:''}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:3px">${esc(s.time||'')} · ${s.classId?(clsName(s.classId)?gChip(s.classId):'Deleted group'):s.grade?'Grade '+esc(s.grade):'<span style="color:var(--red)">No group — won\'t show to anyone</span>'} · <span style="color:${tc}">${tl}</span></div>
        <div style="margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${s.zoom?`${zoomBadge(s)}
          <select class="bxs" style="width:auto;padding:3px 6px;font-size:11px" onclick="event.stopPropagation()" onchange="setZoomVis('${s.id}',this.value)">
            <option value="auto" ${s.zoomVis==='auto'?'selected':''}>Auto (15 min before)</option><option value="live" ${s.zoomVis==='live'?'selected':''}>Live now</option><option value="hidden" ${s.zoomVis==='hidden'||!s.zoomVis?'selected':''}>Hidden</option></select>`:'<span style="font-size:11px;color:var(--text3)">No Zoom link</span>'}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        <button class="btn bxs bw" onclick="openSessRecords(event,'${s.id}')">Attendance &amp; HW${Object.keys(sessRecords[s.id]||{}).length?' ✓':''}</button>
        <button class="btn bxs" onclick="editSess(event,'${s.id}')">Edit</button>
        <button class="btn bxs bd" onclick="delSess(event,'${s.id}')">Del</button>
        <span style="color:var(--text3);font-size:11px;align-self:center">${isOpen?'▲':'▼'}</span>
      </div>
    </div>
    ${isOpen?`<div style="padding:0 16px 14px;border-top:1px solid var(--border)">
      <div class="fg2" style="margin-top:12px">
        <div class="fg"><label class="fl">Zoom link</label><input type="url" value="${esc(s.zoom||'')}" onchange="updS('${s.id}','zoom',this.value)" placeholder="https://zoom.us/j/..."></div>
        <div class="fg"><label class="fl">Recording link${s.recAuto?' <span style="font-size:11px;color:var(--text3)">(from Zoom)</span>':''}</label><input type="url" value="${esc(s.rec||'')}" onchange="updS('${s.id}','rec',this.value)" placeholder="Drive / YouTube..."></div>
      </div>
      <div class="fg" style="max-width:260px"><label class="fl">Recording passcode</label><input type="text" value="${esc(s.recPass||'')}" onchange="updS('${s.id}','recPass',this.value)" placeholder="Shown under the recording"></div>
      <div class="fg" style="max-width:200px"><label class="fl">Payment gate lesson #</label>
        <input type="number" min="0" max="20" value="${s.lessonNum||''}" onchange="updS('${s.id}','lessonNum',this.value)" placeholder="0 = no gate"></div>
    </div>`:''}
  </div>`;
}

function fillSessStudents(sel){
  const tmp=students.filter(s=>gType(clsById(s.classId))==='temporary'&&(!s.past||sel.includes(s.id)));
  document.getElementById('si-stu').innerHTML=tmp.length?tmp.map(s=>`<label style="display:flex;align-items:center;gap:5px;font-size:12px;padding:4px 10px;border:1px solid var(--border2);border-radius:20px;cursor:pointer"><input type="checkbox" value="${esc(s.id)}" ${sel.includes(s.id)?'checked':''} style="width:auto"> ${esc(s.name.split(' ').slice(0,2).join(' '))}</label>`).join(''):'<span style="font-size:12px;color:var(--text3)">No temporary students yet</span>';
}
function setZoomVis(id,v){const s=sessions.find(x=>x.id===id);if(!s)return;s.zoomVis=v;sv('sessions',sessions);renderSchedule();
  toast2(v==='auto'?'Zoom link will open 15 min before the session':v==='live'?'Zoom link is live for paid students':'Zoom link hidden');}
function togSess(id){openSess=(openSess===id)?null:id; renderSchedule();}
function toggleZoom(e,id){
  e.stopPropagation();
  const s=sessions.find(x=>x.id===id); if(!s) return;
  s.zoomVis=s.zoomVis==='live'?'hidden':'live';
  sv('sessions',sessions); renderSchedule();
  toast2(s.zoomVis==='live'?'Zoom link is now live for students':'Zoom link hidden');
}
function updS(id,f,v){const s=sessions.find(x=>x.id===id);if(s){s[f]=v;sv('sessions',sessions);toast2('Saved');}}
function delSess(e,id){e.stopPropagation();if(!confirm('Delete session?'))return;sessions=sessions.filter(x=>x.id!==id);sv('sessions',sessions);renderSchedule();}

function openAddSess(){
  editSessId=null;
  document.getElementById('m-sess-t').textContent='Add session';
  ['si-date','si-title','si-zoom','si-rec','si-recpass'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('si-time').value='17:00';
  document.getElementById('si-type').value='lesson';
  fillClassSelect('si-class'); fillSessStudents([]);
  document.getElementById('si-vis').value='auto';
  document.getElementById('si-ln').value='';
  openModal('m-add-sess');
}
function editSess(e,id){
  e.stopPropagation(); editSessId=id;
  const s=sessions.find(x=>x.id===id); if(!s) return;
  document.getElementById('m-sess-t').textContent='Edit session';
  document.getElementById('si-date').value=s.date||'';
  document.getElementById('si-time').value=s.time||'17:00';
  document.getElementById('si-title').value=s.title||'';
  document.getElementById('si-type').value=s.type||'lesson';
  fillClassSelect('si-class',s.classId); fillSessStudents(s.studentIds||[]);
  document.getElementById('si-zoom').value=s.zoom||'';
  document.getElementById('si-vis').value=s.zoomVis||'hidden';
  document.getElementById('si-rec').value=s.rec||'';
  document.getElementById('si-recpass').value=s.recPass||'';
  document.getElementById('si-ln').value=s.lessonNum||'';
  openModal('m-add-sess');
}
function saveSess(){
  const title=document.getElementById('si-title').value.trim();
  if(!title){toast2('Title required');return;}
  const obj={
    date:document.getElementById('si-date').value,
    time:document.getElementById('si-time').value,
    title,
    type:document.getElementById('si-type').value,
    classId:document.getElementById('si-class').value||'',
    studentIds:[...document.querySelectorAll('#si-stu input:checked')].map(i=>i.value),
    grade:(clsById(document.getElementById('si-class').value)||{}).grade||'',
    zoom:document.getElementById('si-zoom').value.trim(),
    zoomVis:document.getElementById('si-vis').value,
    rec:document.getElementById('si-rec').value.trim(),
    recPass:document.getElementById('si-recpass').value.trim(),
    lessonNum:document.getElementById('si-ln').value?+document.getElementById('si-ln').value:null,
  };
  if(editSessId){const s=sessions.find(x=>x.id===editSessId);if(s)Object.assign(s,obj);}
  else{sessions.push({id:'s'+Date.now(),...obj});}
  sv('sessions',sessions); editSessId=null;
  closeModal('m-add-sess'); renderSchedule(); toast2('Session saved');
}

// ═══════════════════════════════════════════════════
// STUDENTS
// ═══════════════════════════════════════════════════
let curStuId=null;
// ── Search on the Students page: name (start of any word), ID, student phone or parent phone ──
function sqNorm(t){return String(t||'').toLowerCase().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();}
function sqPhone(t){return sqNorm(t).replace(/\D/g,'').replace(/^(00)?20(?=1)/,'').replace(/^0/,'');} // +20 10…, 0020 10… and 010… all become 10…
function findStu(q){
  q=sqNorm(q); if(!q)return [];
  const words=q.split(' '), num=/^[\d\s+()-]+$/.test(q), dg=q.replace(/\D/g,''), ph=sqPhone(q);
  const rank=s=>{
    const id=sqNorm(s.id), nw=sqNorm(s.name).split(' ');
    if(id===q)return 0;
    if(words.every(w=>nw.some(n=>n.startsWith(w))))return nw[0].startsWith(words[0])?1:2;
    if(id.startsWith(q))return 3;
    if(num&&dg.length>=3&&[s.phone,s.parentPhone].some(p=>p&&(sqPhone(p).includes(ph)||sqNorm(p).replace(/\D/g,'').includes(dg))))return 4;
    if(id.includes(q))return 5;
    return q.length>=3&&nw.join(' ').includes(q)?6:9;
  };
  return students.map(s=>[rank(s),s]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||(a[1].past?1:0)-(b[1].past?1:0)||a[1].name.localeCompare(b[1].name)).map(x=>x[1]);
}
function stuQ(){return (document.getElementById('stu-q')||{}).value||'';}
function searchStu(){
  const on=!!stuQ().trim(), o=document.getElementById('stu-qopt');
  document.getElementById('stu-qx').hidden=!stuQ();
  if(on&&o.hidden)o.innerHTML=`<span>Report</span>
    <select aria-label="Report period" onchange="RP.days=+this.value">${RP_PERIODS.map(([d,l])=>`<option value="${d}" ${RP.days===d?'selected':''}>${l}</option>`).join('')}</select>
    <select aria-label="Report language" onchange="RP.lang=this.value"><option value="en" ${RP.lang==='en'?'selected':''}>English</option><option value="ar" ${RP.lang==='ar'?'selected':''}>العربية</option></select>`;
  o.hidden=!on; renderStudents();
}
function clearStuQ(){const i=document.getElementById('stu-q');i.value='';searchStu();i.focus();}
function stuQKey(e){
  if(e.key==='Escape')clearStuQ();
  else if(e.key==='Enter'){const f=findStu(stuQ());e.target.blur();if(f.length===1)openStuView(f[0].id);}
}
function sqMark(name,q){ // highlight the typed letters at the start of each matching word
  const ws=sqNorm(q).split(' ').filter(Boolean);
  return String(name||'').split(/\s+/).map(n=>{const w=ws.filter(x=>sqNorm(n).startsWith(x)).sort((a,b)=>b.length-a.length)[0];
    return w?'<mark>'+esc(n.slice(0,w.length))+'</mark>'+esc(n.slice(w.length)):esc(n);}).join(' ');
}
function renderStudents(){
  const el=document.getElementById('students-list');
  if(!students.length){el.innerHTML='<div class="empty" style="grid-column:1/-1">No students yet</div>';return;}
  const now=enrolled(), past=pastStudents().sort((a,b)=>b.past.localeCompare(a.past));
  const q=stuQ().trim();
  const card=s=>`
    <div class="scard${s.past?' spast':''}" onclick="openStuView('${s.id}')">
      <div class="savt">${init2(s.name)}</div>
      <div class="sname">${q?sqMark(s.name,q):esc(s.name)}</div>
      <div class="smeta">${esc(s.id)} · ${esc(s.phone||'—')}</div>${q&&s.parentPhone?`
      <div class="smeta">Parent · ${esc(s.parentPhone)}</div>`:''}
      <div style="margin-top:9px;display:flex;gap:5px;flex-wrap:wrap">
       ${pastBadge(s)}${s.classId?gChip(s.classId):'<span class="bge bgold">G'+esc(s.grade||'?')+'</span>'}
        <span class="bge ${s.group==='online'?'bb':s.group==='physical'?'bgr':'bp'}">${s.group||''}</span>
        ${payStatusBadge(s.id)}
        <span class="bge bgray">${getAttCount(s.id)} sessions</span>
      </div>
      <div style="margin-top:8px">${s.past?`<span style="font-size:11px;color:var(--text3)">Finished ${esc(fmtPast(s.past))}</span>`:actBadge(s.id)}</div>${q?`
      <button class="btn bsm bw sqdl" onclick="event.stopPropagation();quickReport('${esc(s.id)}',this)">⬇ Download report</button>`:''}
    </div>`;
  if(q){const f=findStu(q);
    el.innerHTML=f.length?`<div class="ssec" role="status">${f.length} student${f.length!==1?'s':''} found</div>`+f.map(card).join(''):`<div class="empty" style="grid-column:1/-1">No student matches “${esc(q)}”</div>`;
    return;}
  el.innerHTML=(past.length?`<div class="ssec">Enrolled (${now.length})</div>`:'')+(now.map(card).join('')||'<div class="empty" style="grid-column:1/-1">No enrolled students</div>')+
    (past.length?`<div class="ssec spsec">Past students (${past.length})<span>Finished the course. Payments and history are kept.</span></div>`+past.map(card).join(''):'');
}
function fmtPast(d){return new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
// Mark a student as finished (past), or bring them back. Nothing is deleted.
function togPast(sid){
  const s=students.find(x=>x.id===sid); if(!s)return; const nm=s.name.split(' ')[0];
  if(s.past){
    const c=clsById(s.classId); if(c){const g=seatCheck(c,s.id);if(!g)return;s.classId=g.id;}
    delete s.past;
  }else{
    if(!confirm('Mark '+s.name+' as finished?\n\nThey move to Past students and stop counting as enrolled. Payments, attendance and login are kept. You can bring them back any time.'))return;
    s.past=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  }
  sv('students',students); closeModal('m-stu-view'); updAttBadge(); rerenderCurrent();
  toast2(nm+(s.past?' moved to Past students':' is enrolled again'));
}

function validateTriple(name){return name.trim().split(/\s+/).filter(Boolean).length>=3;}

function fillTempFields(s){
  const hs=document.getElementById('st-host');
  hs.innerHTML='<option value="">Own sessions only</option>'+classes.filter(x=>gType(x)!=='temporary').map(x=>`<option value="${esc(x.id)}" ${s&&s.hostClassId===x.id?'selected':''}>${esc(x.name)}</option>`).join('');
  document.getElementById('st-allowed').value=s?fmtLessons(s.allowedLessons):'';
  document.getElementById('st-price').value=s&&+s.price?s.price:'';
  document.getElementById('st-pname').value=(s&&s.parentName)||''; document.getElementById('st-pphone').value=(s&&s.parentPhone)||'';
  document.getElementById('st-pnote').value=(s&&s.parentNote)||'';
  onStuClassChange();
}
function openAddStudent(presetClass){
  document.getElementById('m-add-stu-title').textContent='Add student';
  document.getElementById('m-add-student')._eid=null;
  ['st-name','st-id','st-phone','st-pw','st-notes'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('st-pw').placeholder='Set a secure password';document.getElementById('st-pw-hint').textContent='(min 6 chars)';
  document.getElementById('st-id').value=nextStudentId(); const pwe=document.getElementById('st-pw'); pwe.value=genPassword(); showPwStr(pwe,'st-pw-str');
  document.getElementById('st-fee').value='';
  document.getElementById('st-grp').value='online';   document.getElementById('st-grade').value='10';
  fillClassSelect('st-class',(typeof presetClass==='string'&&presetClass)||curClass||''); fillTempFields(null);
  document.getElementById('st-sat').value='';
  document.getElementById('st-sat-cw').style.display='none';
  openModal('m-add-student');
}

function saveStudent(){
  const name=document.getElementById('st-name').value.trim();
  const id=document.getElementById('st-id').value.trim();
  if(!validateTriple(name)){toast2('Full triple name required (First Middle Last)');return;}
  if(!id){toast2('Student ID required');return;}
  const phone=document.getElementById('st-phone').value.trim();
  const pw=document.getElementById('st-pw').value.trim();
  const eid0=document.getElementById('m-add-student')._eid;
  if(!eid0&&pw.length<6){toast2('Password required (min 6 characters)');return;}
  if(pw&&pw.length<6){toast2('Password must be at least 6 characters');return;}
  if(eid0&&id!==eid0&&!pw){toast2('Enter a new password when changing the Student ID');return;}
  const fee=document.getElementById('st-fee').value;
const group=document.getElementById('st-grp').value;
  let classId=document.getElementById('st-class').value||'';
  if(classes.length&&!classId){toast2('Choose a group');return;}
  const eidC=document.getElementById('m-add-student')._eid, prevC=eidC?(students.find(x=>x.id===eidC)||{}).classId:null;
  if(classId&&classId!==prevC){const g=seatCheck(clsById(classId),eidC||'');if(!g)return;classId=g.id;}
  const isTmp=gType(clsById(classId))==='temporary';
  const hostClassId=isTmp?document.getElementById('st-host').value:'';
  const allowedLessons=isTmp?parseLessons(document.getElementById('st-allowed').value):[];
  const price=+document.getElementById('st-price').value||'';
  const parentName=document.getElementById('st-pname').value.trim(), parentPhone=document.getElementById('st-pphone').value.trim(), parentNote=document.getElementById('st-pnote').value.trim();
  const grade=(clsById(classId)||{}).grade||document.getElementById('st-grade').value;
  const satDate=document.getElementById('st-sat').value;
  const satCustom=document.getElementById('st-sat-c').value;
  const notes=document.getElementById('st-notes').value.trim();
  const eid=document.getElementById('m-add-student')._eid;
  if(eid){
    if(id!==eid&&students.find(x=>x.id===id)){toast2('ID already exists');return;}
    const s=students.find(x=>x.id===eid); if(s){Object.assign(s,{name,id,phone,fee,group,grade,classId,hostClassId,allowedLessons,price,parentName,parentPhone,parentNote,satDate,satCustom,notes});if(pw)s.pw=pw;}
  } else {
    if(students.find(x=>x.id===id)){toast2('ID already exists');return;}
    students.push({id,name,phone,pw,fee,group,grade,classId,hostClassId,allowedLessons,price,parentName,parentPhone,parentNote,satDate,satCustom,notes,attendance:{}});
    addNotif('New student registered: '+name,'info');
  }
  sv('students',students); students.forEach(x=>delete x.pw); // password is stored scrambled on the server only
  closeModal('m-add-student'); renderStudents(); if(_curPage()==='groups')renderGroups(); toast2('Student saved');
  if(pw) showLoginShare({name,id,pw,phone});
}

function openStuView(sid){
  curStuId=sid;
  const s=students.find(x=>x.id===sid); if(!s) return;
  const fee=+(s.fee)||0;
  const paid=payments.filter(p=>p.studentId===sid).reduce((a,p)=>a+(+p.amount||0),0);
  const att=getAttCount(sid);
  const satL=satLabel(s)||'Not set';
  document.getElementById('stu-view-body').innerHTML=`
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
      <div class="savt" style="width:50px;height:50px;font-size:16px">${init2(s.name)}</div>
      <div>${s.past?`<div style="margin-bottom:4px">${pastBadge(s)} <span style="font-size:11px;color:var(--text3)">Finished ${esc(fmtPast(s.past))}</span></div>`:''}
        <div style="font-size:17px;font-weight:700;color:var(--white)">${esc(s.name)}</div>
        <div style="font-size:12px;color:var(--text3);margin-top:3px">${esc(s.id)} · <span class="bge bgold">${s.classId?esc(clsName(s.classId)):'Grade '+esc(s.grade||'?')}</span> · <span class="bge ${s.group==='online'?'bb':s.group==='physical'?'bgr':'bp'}">${s.group||''}</span></div>
      </div>
    </div>
    <div class="fg2" style="margin-bottom:14px">
      <div><div style="font-size:11px;color:var(--text3)">Phone</div><div style="font-size:13px;margin-top:3px">${esc(s.phone)||'—'}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:8px">Parent</div><div style="font-size:13px;margin-top:3px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${esc([s.parentName,s.parentPhone].filter(Boolean).join(' · '))||'—'}
          ${s.parentPhone?`<a href="tel:${esc(s.parentPhone)}" title="Call" style="color:var(--accent);text-decoration:none">📞</a><a href="https://wa.me/${waNumber(s.parentPhone)}" target="_blank" rel="noopener" title="WhatsApp" style="color:var(--accent);text-decoration:none">💬</a>`:''}</div></div>
      <div><div style="font-size:11px;color:var(--text3)">Portal login</div><div style="margin-top:4px">${actBadge(s.id)}${loginInfo[s.id]&&loginInfo[s.id].last?`<div style="font-size:11px;color:var(--text3);margin-top:3px">${loginInfo[s.id].count} login${loginInfo[s.id].count!==1?'s':''} · last login ${ago(loginInfo[s.id].last)}</div>`:''}</div></div>
    </div>
    <div class="fg2" style="margin-bottom:14px">
      <div><div style="font-size:11px;color:var(--text3)">Portal password</div><div style="font-size:12px;margin-top:3px;color:var(--text3)">Hidden for security · use Edit to set a new one</div></div>
    </div>
    <div class="fg2" style="margin-bottom:14px">
      <div><div style="font-size:11px;color:var(--text3)">SAT date</div><div style="font-size:13px;margin-top:3px;color:var(--gold)">${esc(satL)}</div></div>
      <div><div style="font-size:11px;color:var(--text3)">Payment</div>
        <div style="font-size:13px;margin-top:3px;font-weight:600;color:${paid>=fee&&fee>0?'var(--green)':paid>0?'var(--amber)':'var(--red)'}">
          ${paid.toLocaleString()} / ${fee.toLocaleString()} EGP</div></div>
    </div>
    <div class="prw" style="margin-bottom:6px"><div class="prb pr-g" style="width:${Math.round(att/LESSONS.length*100)}%"></div></div>
    <div style="font-size:11px;color:var(--text3);margin-bottom:12px">${att} / ${LESSONS.length} sessions attended</div>
    ${s.notes?`<div style="font-size:12px;color:var(--text2);background:var(--card2);padding:10px 12px;border-radius:var(--r);margin-bottom:12px">${esc(s.notes)}</div>`:''}
    <div>
      <div style="font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Payment history</div>
      ${payments.filter(p=>p.studentId===sid).length?
        `<table class="tbl"><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Lesson</th><th>Note</th><th></th></tr></thead><tbody>
        ${payments.filter(p=>p.studentId===sid).map(p=>`<tr>
          <td>${p.date||'—'}</td>
          <td style="color:var(--green);font-weight:600">${(+p.amount||0).toLocaleString()} EGP</td>
          <td>${esc(p.method||'—')}</td><td>${payLessonSel(p)}</td><td>${esc(p.note)}</td>
          <td><button class="btn bxs bd" onclick="delPay('${p.id}','${sid}')">Del</button></td>
        </tr>`).join('')}</tbody></table>`:
        '<div style="font-size:12px;color:var(--text3)">No payments recorded</div>'}
    </div>`;
  document.getElementById('stu-view-body').insertAdjacentHTML('beforeend',reportPanel(s));
  document.getElementById('del-stu').onclick=()=>deleteStu(sid);
  document.getElementById('edit-stu').onclick=()=>editStuOpen(sid);
  const pb=document.getElementById('past-stu'); pb.textContent=s.past?'Bring back':'Mark as finished'; pb.onclick=()=>togPast(sid);
  openModal('m-stu-view');
}

function editStuOpen(sid){
  closeModal('m-stu-view');
  const s=students.find(x=>x.id===sid); if(!s) return;
  document.getElementById('m-add-stu-title').textContent='Edit student';
  document.getElementById('st-name').value=s.name||'';
  document.getElementById('st-id').value=s.id||'';
  document.getElementById('st-phone').value=s.phone||'';
  document.getElementById('st-pw').value='';
  document.getElementById('st-pw').placeholder='Leave blank to keep current password';document.getElementById('st-pw-hint').textContent='(only to reset)';
  document.getElementById('st-fee').value=s.fee||'';
  document.getElementById('st-grp').value=s.group||'online';   document.getElementById('st-grade').value=s.grade||'10';
  fillClassSelect('st-class',s.classId||''); fillTempFields(s);
  document.getElementById('st-sat').value=s.satDate||'';
  document.getElementById('st-sat-c').value=s.satCustom||'';
  document.getElementById('st-sat-cw').style.display=s.satDate==='custom'?'block':'none';
  document.getElementById('st-notes').value=s.notes||'';
  document.getElementById('m-add-student')._eid=sid;
  openModal('m-add-student');
}

function deleteStu(sid){
  if(!confirm('Delete this student and all their payments?\n\nIf they finished the course, press Cancel and use "Mark as finished" instead. That keeps their payment history.')) return;
  students=students.filter(x=>x.id!==sid);
  payments=payments.filter(p=>p.studentId!==sid);
  payRequests=payRequests.filter(r=>r.studentId!==sid);
  sv('students',students); sv('payments',payments);
  closeModal('m-stu-view'); renderStudents(); toast2('Student deleted');
}

// Lesson a payment unlocks: "General" opens every lesson, a number opens only that lesson.
// Editable so a student's mistaken "General" payment can be narrowed to the right lesson.
function payLessonSel(p){
  if(p.extraId) return 'Extra: '+esc((extras.find(x=>x.id===p.extraId)||{}).title||'—');
  const cur=+p.lesson||0;
  const opts=[{n:0,t:'General'}].concat(LESSONS.map(l=>({n:+l.n,t:'Lesson '+l.n})));
  if(cur&&!opts.some(o=>o.n===cur)) opts.push({n:cur,t:'Lesson '+cur});
  return `<select class="pay-ls" title="Which lesson this payment unlocks" onchange="setPayLesson('${esc(p.id)}',this.value)">${opts.map(o=>`<option value="${o.n}"${o.n===cur?' selected':''}>${esc(o.t)}</option>`).join('')}</select>`;
}
function setPayLesson(pid,v){
  const p=payments.find(x=>x.id===pid); if(!p) return;
  const n=+v||0; p.lesson=n||null;
  sv('payments',payments);
  toast2(n?'Payment now unlocks Lesson '+n+' only':'Payment now unlocks all lessons');
}

function delPay(pid,sid){
  payments=payments.filter(p=>p.id!==pid); sv('payments',payments); openStuView(sid); toast2('Payment removed');
}

function openAttModal(){
  const s=students.find(x=>x.id===curStuId); if(!s) return;
  document.getElementById('m-att-t').textContent='Attendance — '+s.name;
  document.getElementById('att-grid').innerHTML=LESSONS.map(l=>{
    const chk=s.attendance&&s.attendance[l.n]?'checked':'';
    return`<div class="att-row">
      <input type="checkbox" id="at${l.n}" ${chk} onchange="togAtt(${l.n},this.checked)">
      <label for="at${l.n}"><span class="bge ${DI[l.d]?.c||'bgray'}" style="margin-right:6px">L${l.n}</span>${esc(l.title)}</label>
    </div>`;
  }).join('');
  closeModal('m-stu-view'); openModal('m-att');
}
function togAtt(n,v){const s=students.find(x=>x.id===curStuId);if(!s)return;if(!s.attendance)s.attendance={};s.attendance[n]=v;sv('students',students);}

// ═══════════════════════════════════════════════════
// PAYMENTS ADMIN — with screenshot review
// ═══════════════════════════════════════════════════
let curPayTab='requests';
function switchPayTab(t,el){
  curPayTab=t;
  document.querySelectorAll('#page-payments-admin .itab').forEach(x=>x.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('pay-requests-tab').style.display=t==='requests'?'block':'none';
  document.getElementById('pay-history-tab').style.display=t==='history'?'block':'none';
  document.getElementById('pay-summary-tab').style.display=t==='summary'?'block':'none';
  if(t==='requests') renderPayRequests();
  if(t==='history') renderPayHistory();
  if(t==='summary') renderPaySummary();
}

function renderPaymentsAdmin(){
  renderPayRequests();
  document.getElementById('pay-history-tab').style.display='none';
  document.getElementById('pay-summary-tab').style.display='none';
  updateDots();
}

function renderPayRequests(){
  const el=document.getElementById('pay-requests-tab');
  const pending=payRequests.filter(r=>r.status==='pending');
  const approved=payRequests.filter(r=>r.status==='approved').slice(-10).reverse();
  let html='<div class="sh"><div class="st">Pending payment screenshots</div></div>';
  if(!pending.length) html+='<div class="empty">No pending screenshots. Students upload from their Payments tab.</div>';
  else html+=pending.map(r=>buildReqCard(r,'pending')).join('');
  if(approved.length){
    html+=`<hr class="d"><div class="sh"><div class="st" style="color:var(--text3)">Recently approved</div></div>`;
    html+=approved.map(r=>buildReqCard(r,'approved')).join('');
  }
  el.innerHTML=html;
}

function buildReqCard(r,status){
  const s=students.find(x=>x.id===r.studentId);
  return`<div class="pr-card">
    <div class="pr-hdr" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="savt" style="width:34px;height:34px;font-size:12px;margin-bottom:0">${init2(r.studentName)}</div>
        <div>
          <div style="font-size:13px;font-weight:600;color:var(--white)">${esc(r.studentName)}</div>
          <div style="font-size:11px;color:var(--text3)">${esc(r.studentId)} · ${esc(r.method||'—')} · ${esc(r.amount||'?')} EGP · ${esc(r.date||'—')}</div>
          ${r.extraId?`<div style="font-size:11px;color:var(--gold)">Extra session: ${esc((extras.find(x=>x.id===r.extraId)||{}).title||'—')}</div>`:r.lesson?`<div style="font-size:11px;color:var(--amber)">Lesson ${r.lesson} access requested</div>`:'<div style="font-size:11px;color:var(--text3)">General payment</div>'}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${r.screenshot?`<button class="btn bsm" onclick="viewScreenshot('${r.id}')">View screenshot</button>`:'<span style="font-size:11px;color:var(--text3)">No image</span>'}
        ${status==='pending'?`
          <button class="btn bsm bg2" onclick="approveReq('${r.id}')">Approve &amp; grant access</button>
          <button class="btn bsm bd" onclick="rejectReq('${r.id}')">Reject</button>`:
          '<span class="bge bgr">Approved</span>'}
      </div>
    </div>
    ${r.note?`<div style="padding:0 15px 12px;font-size:12px;color:var(--text2)">Note: ${esc(r.note)}</div>`:''}
  </div>`;
}

async function getScreenshotUrl(r){
  const {data,error}=await rpc('pr_image',{p_token:TOKEN,p_id:r.id});
  return error?null:data;
}
async function viewScreenshot(rid){
  const r=payRequests.find(x=>x.id===rid); if(!r) return;
  toast2('Loading screenshot...');
  const src=await getScreenshotUrl(r);
  if(!src){toast2('Could not load the screenshot. Try again.');return;}
  document.getElementById('m-sc-title').textContent='Payment screenshot — '+esc(r.studentName);
  document.getElementById('m-sc-body').innerHTML=`
    <div style="margin-bottom:12px;display:flex;gap:14px;flex-wrap:wrap">
      <div><div style="font-size:11px;color:var(--text3)">Student</div><div style="font-size:13px;font-weight:600">${esc(r.studentName)}</div></div>
      <div><div style="font-size:11px;color:var(--text3)">Amount</div><div style="font-size:13px;font-weight:600;color:var(--green)">${esc(r.amount||'?')} EGP</div></div>
      <div><div style="font-size:11px;color:var(--text3)">Method</div><div style="font-size:13px">${esc(r.method||'—')}</div></div>
      <div><div style="font-size:11px;color:var(--text3)">Lesson access</div><div style="font-size:13px">${r.lesson?'Lesson '+r.lesson:'General'}</div></div>
    </div>
    <img src="${esc(src)}" style="max-width:100%;border-radius:var(--r);display:block;margin-bottom:10px" alt="Payment screenshot">
    ${r.note?`<div style="font-size:12px;color:var(--text2)">Student note: ${esc(r.note)}</div>`:''}`;
  document.getElementById('m-sc-foot').innerHTML=
    r.status==='pending'?`
      <button class="btn" onclick="closeModal('m-screenshot')">Close</button>
      <button class="btn bd" onclick="rejectReq('${rid}');closeModal('m-screenshot')">Reject</button>
      <button class="btn bw" onclick="approveReq('${rid}');closeModal('m-screenshot')">Approve &amp; grant access</button>`:
    `<button class="btn bw" onclick="closeModal('m-screenshot')">Close</button><span class="bge bgr" style="align-self:center">Already approved</span>`;
  openModal('m-screenshot');
}

// Approve/reject run on the server in one step: status + payment record + notification.
// Clicking twice can't create a duplicate payment.
const _prBusy={};
async function _decideReq(rid,fn){
  if(_prBusy[rid]) return null;
  if(!DB_READY){toast2('Not connected — please refresh and try again');return null;}
  _prBusy[rid]=true;
  try{
    const {data,error}=await rpc(fn,{p_token:TOKEN,p_id:rid});
    if(error||!data){toast2('Not saved: '+(error?error.message:'request not found')+'. Please try again.');return null;}
    upsertLocalPR(data);
    await loadAllFromDB();
    renderPayRequests(); updateDots();
    return data;
  } finally { delete _prBusy[rid]; }
}
async function approveReq(rid){
  const r=payRequests.find(x=>x.id===rid); if(!r) return;
  toast2('Approving...');
  const d=await _decideReq(rid,'pr_approve');
  if(d) toast2(d.status==='approved'?'Access granted to '+r.studentName:'This request was already '+d.status);
}
async function rejectReq(rid){
  if(!confirm('Reject this payment request?')) return;
  const r=payRequests.find(x=>x.id===rid); if(!r) return;
  const d=await _decideReq(rid,'pr_reject');
  if(d) toast2(d.status==='rejected'?'Request rejected':'This request was already '+d.status);
}

function renderPayHistory(){
  const el=document.getElementById('pay-history-tab');
  if(!payments.length){el.innerHTML='<div class="empty">No payments recorded</div>';return;}
  el.innerHTML=`<button class="btn bw" style="margin-bottom:14px" onclick="openPayModal(null)">+ Record payment</button>
  <div class="card"><table class="tbl"><thead><tr><th>Student</th><th>Date</th><th>Amount (EGP)</th><th>Method</th><th>Lesson #</th><th>Note</th><th></th></tr></thead><tbody>
  ${payments.slice().reverse().map(p=>{
    const s=students.find(x=>x.id===p.studentId);
    return`<tr>
      <td style="font-weight:600">${s?esc(s.name.split(' ').slice(0,2).join(' ')):p.studentId} ${pastBadge(s)}</td>
      <td>${p.date||'—'}</td>
      <td style="color:var(--green);font-weight:600">${(+p.amount||0).toLocaleString()}</td>
      <td>${esc(p.method||'—')}</td>
      <td>${payLessonSel(p)}</td>
      <td>${esc(p.note||'')}</td>
      <td><button class="btn bxs bd" onclick="delPayG('${p.id}')">Del</button></td>
    </tr>`;}).join('')}
  </tbody></table></div>`;
}

function renderPaySummary(){
  const el=document.getElementById('pay-summary-tab');
  const byM=paidByMonth(), curM=cairoMonth(), hid=balHidden();
  const keys=new Set([...Object.keys(byM),...Object.keys(income||{}).filter(k=>otherIncome(k)),curM]);
  const months=[...keys].filter(k=>/^\d{4}-\d{2}$/.test(k)).sort().reverse();
  const maxM=Math.max(1,...months.map(k=>earnedMonth(k)));
  const tut=payments.reduce((s,p)=>s+(+p.amount||0),0), oth=otherTotal();
  const monthsHtml=`<div class="card cp" style="margin-bottom:18px"><div class="st" style="margin-bottom:4px">Earnings by month</div>
    <div style="font-size:12px;color:var(--text3);margin-bottom:8px"><span class="mkey" style="background:var(--green)"></span>Tutoring (from payments) <span class="mkey" style="background:var(--gold);margin-left:10px"></span>Assistant work</div>
    ${months.map(k=>{const t=byM[k]||0,o=otherIncome(k);
      return`<div class="mrow${k===curM?' cur':''}" data-m="${k}">
      <div class="mrow-top"><span class="mrow-l">${monthName(k,true)}${k===curM?' <span class="bge bgr">Now</span>':''}</span><span class="mrow-v" data-tot>${money(t+o)}</span></div>
      <div class="mrow-b"><span style="width:${hid?0:t/maxM*100}%"></span><span class="o" data-ob style="width:${hid?0:o/maxM*100}%"></span></div>
      <div class="mrow-p">Tutoring <b>${money(t)}</b>${hid?` · Assistant <b>${money(o)}</b>`:`
        <label class="mrow-a">Assistant <input type="range" min="0" max="10000" step="250" value="${Math.min(o,10000)}" oninput="setIncome('${k}',this.value,0)" onchange="setIncome('${k}',this.value,1)" aria-label="Assistant income ${monthName(k)}">
        <input type="number" min="0" step="50" value="${o}" onchange="setIncome('${k}',this.value,1)" aria-label="Assistant income amount"></label>`}</div>
    </div>`;}).join('')}</div>`;
  el.innerHTML=`<div class="stats3" style="grid-template-columns:repeat(2,1fr);margin-bottom:18px">
    <div class="stat has-eye">${balEye()}<div class="sv" style="color:var(--green)">${money(tut+oth)}</div><div class="sl">Total collected (EGP)</div><div class="sn" style="color:var(--text3)">Tutoring ${money(tut)} · Assistant ${money(oth)}</div></div>
    <div class="stat"><div class="sv" style="color:var(--green)">${money(earnedMonth(curM))}</div><div class="sl">This month (EGP)</div><div class="sn" style="color:var(--text3)">${monthName(curM)} · resets on the 1st</div></div>
  </div>
  ${monthsHtml}
  ${students.length?`  <div class="card"><table class="tbl"><thead><tr><th>Student</th><th>Group</th><th>Fee</th><th>Paid</th><th>Balance</th><th>Status</th><th>SAT date</th><th></th></tr></thead><tbody>
  ${[...enrolled(),...pastStudents()].map(s=>{
    const fee=+(s.fee)||0;
    const paid=payments.filter(p=>p.studentId===s.id).reduce((a,p)=>a+(+p.amount||0),0);
    const bal=fee-paid; const status=paid>=fee&&fee>0?'Paid':paid>0?'Partial':'Unpaid';
    const sc=status==='Paid'?'var(--green)':status==='Partial'?'var(--amber)':'var(--red)';
    return`<tr${s.past?' class="pastrow"':''}>
      <td style="font-weight:600">${esc(s.name.split(' ').slice(0,2).join(' '))} ${pastBadge(s)}</td>
      <td><span class="bge ${s.group==='online'?'bb':s.group==='physical'?'bgr':'bp'}">${s.group||''}</span></td>
      <td>${fee.toLocaleString()}</td>
      <td style="color:var(--green)">${paid.toLocaleString()}</td>
      <td style="color:${bal>0?'var(--red)':'var(--green)'}">${bal.toLocaleString()}</td>
      <td style="color:${sc};font-weight:600">${status}</td>
      <td style="color:var(--gold)">${satLabel(s)||'—'}</td>
      <td><button class="btn bxs" onclick="openPayModal('${s.id}')">+ Pay</button></td>
    </tr>`;}).join('')}
  </tbody></table></div>`:''}`;
}
// Assistant-work income for one month (teacher only). live=0 while dragging, 1 when released/typed.
function setIncome(k,v,final){
  v=Math.max(0,Math.round(+v||0));
  if(!income||typeof income!=='object')income={};
  if(v)income[k]=v; else delete income[k];
  const row=document.querySelector(`#pay-summary-tab .mrow[data-m="${k}"]`);
  if(row){const n=row.querySelector('input[type=number]');if(n&&!final)n.value=v;
    const t=row.querySelector('[data-tot]');if(t)t.textContent=money((paidByMonth()[k]||0)+v);}
  if(final){sv('income',income);renderPaySummary();if(document.getElementById('dash-stats-row'))renderDashboard();}
}

function openPayModal(sid){
  const sel=document.getElementById('pay-stu');
  const opt=s=>`<option value="${s.id}">${esc(s.name)} (${s.id})</option>`, past=pastStudents();
  sel.innerHTML=enrolled().map(opt).join('')+(past.length?`<optgroup label="Past students">${past.map(opt).join('')}</optgroup>`:'');
  if(sid) sel.value=sid;
  document.getElementById('pay-date').value=new Date().toISOString().split('T')[0];
  openModal('m-pay');
}

function savePayment(){
  const sid=document.getElementById('pay-stu').value;
  const amt=document.getElementById('pay-amt').value;
  const date=document.getElementById('pay-date').value;
  const method=document.getElementById('pay-method').value;
  const lesson=document.getElementById('pay-lesson').value;
  const note=document.getElementById('pay-note').value.trim();
  const extraId=null;
  if(!sid||!amt){toast2('Student and amount required');return;}
  const s=students.find(x=>x.id===sid);
  payments.push({id:'p'+Date.now(),studentId:sid,amount:+amt,date,method,lesson:extraId?null:(lesson?+lesson:null),extraId,note,approved:true});
  sv('payments',payments);
  addNotif('Payment recorded: '+(s?s.name:sid)+' — '+(+amt).toLocaleString()+' EGP via '+method,'payment');
  closeModal('m-pay'); renderPaymentsAdmin(); toast2('Payment recorded');
  document.getElementById('pay-amt').value=''; document.getElementById('pay-note').value=''; document.getElementById('pay-lesson').value='';
}
function delPayG(pid){payments=payments.filter(p=>p.id!==pid);sv('payments',payments);renderPayHistory();toast2('Removed');}

// ═══════════════════════════════════════════════════
// QUIZZES
// ═══════════════════════════════════════════════════
// enrolled students, then past students who already have a score or note for this quiz
function qStu(qd){return [...enrolled(),...pastStudents().filter(s=>{const r=(qd.scores||{})[s.id];return r&&(r.score||r.score===0||r.note);})];}
function renderQuizzes(){
  document.getElementById('quizzes-list').innerHTML=QUIZZES.map(q=>{
    const qd=gq(q.id);
    return`<div class="card cp" style="margin-bottom:14px;border-left:3px solid ${q.c}">
      <div class="fg3" style="margin-bottom:10px">
        <div class="fg" style="grid-column:span 2"><label class="fl">Quiz title</label>
          <input type="text" value="${esc(qd.title||q.def)}" onchange="sqF('${q.id}','title',this.value)"></div>
        <div class="fg"><label class="fl">Max score</label>
          <input type="number" min="1" value="${qd.max||10}" onchange="sqF('${q.id}','max',+this.value);renderQuizzes()"></div>
      </div>
      <div class="fg2" style="margin-bottom:10px">
        <div class="fg"><label class="fl">Google Form link</label>
          <input type="url" value="${esc(qd.formLink||'')}" placeholder="https://forms.gle/..." onchange="sqF('${q.id}','formLink',this.value)"></div>
        <div class="fg"><label class="fl">Notes</label>
          <input type="text" value="${esc(qd.notes||'')}" placeholder="Topics, time limit..." onchange="sqF('${q.id}','notes',this.value)"></div>
      </div>
      <div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap">
        ${qd.formLink?`<a href="${esc(qd.formLink)}" target="_blank"><button class="btn bsm bblu">Open form</button></a>`:''}
        <div style="font-size:11px;color:var(--text3);align-self:center">After Lesson ${q.after}</div>
      </div>
      <div style="font-size:12px;font-weight:600;color:var(--text);margin-bottom:8px">Scores (out of ${qd.max||10})</div>
      ${qStu(qd).length?`<table class="tbl"><thead><tr><th>Student</th><th>Score / ${qd.max||10}</th><th>%</th><th>Note</th></tr></thead><tbody>
      ${qStu(qd).map(s=>{
        const sc=(qd.scores&&qd.scores[s.id])||{score:'',note:''};
        const raw=sc.score!==undefined&&sc.score!==''?+sc.score:null;
        const pct=raw!==null?Math.round(raw/(qd.max||10)*100):null;
        return`<tr${s.past?' class="pastrow"':''}>
          <td style="font-weight:600">${esc(s.name.split(' ').slice(0,2).join(' '))} ${pastBadge(s)}</td>
          <td><input type="number" min="0" max="${qd.max||999}" value="${esc(sc.score||'')}" onchange="sqScore('${q.id}','${s.id}','score',this.value)"></td>
          <td style="color:${pct===null?'var(--text3)':pct>=70?'var(--green)':'var(--red)'}">${pct!==null?pct+'%':'—'}</td>
          <td><input type="text" value="${esc(sc.note||'')}" placeholder="..." onchange="sqScore('${q.id}','${s.id}','note',this.value)"></td>
        </tr>`;}).join('')}
      </tbody></table>`:'<div style="font-size:12px;color:var(--text3)">No students enrolled</div>'}
    </div>`;
  }).join('');
}
function sqF(id,f,v){if(!quizData[id])quizData[id]={};quizData[id][f]=v;sv('quizData',quizData);toast2('Saved');}
function sqScore(id,sid,f,v){
  if(!quizData[id])quizData[id]={};if(!quizData[id].scores)quizData[id].scores={};
  if(!quizData[id].scores[sid])quizData[id].scores[sid]={score:'',note:''};
  quizData[id].scores[sid][f]=v;sv('quizData',quizData);toast2('Score saved');
}

// ═══════════════════════════════════════════════════
// GROUPS (classes)
// ═══════════════════════════════════════════════════
let curClass='';
function clsById(id){return classes.find(c=>c.id===id);}
function clsName(id){const c=clsById(id);return c?c.name:'';}
function myClassId(){return CR==='student'?(CU&&(CU.hostClassId||CU.classId))||'':(curClass||defClassId());}
// the group every page starts on: the one marked default, otherwise the first
function defClassId(){return (classes.find(c=>c.def)||classes[0]||{}).id||'';}
function setDefClass(id){
  const c=clsById(id);if(!c)return;
  classes.forEach(x=>{if(x.id===id)x.def=true;else delete x.def;});
  sv('classes',classes); renderCurriculum(); toast2(c.name+' is now the default group');
}
function defClassBtn(){
  const b=document.getElementById('curr-def');if(!b)return;
  const on=!!(clsById(myClassId())||{}).def;
  b.style.display=(CR!=='student'&&classes.length>1)?'':'none';
  b.textContent=on?'★ Default group':'☆ Make default';
  b.disabled=on; b.classList.toggle('on',on);
  b.title=on?'The site opens on this group. To change it, choose another group and make it the default.':'Open the site on this group every time';
}
function lessonAllowed(n){const a=(CU&&CU.allowedLessons)||[];return !a.length||a.map(Number).includes(+n);}
function lessonStatus(n,cid){
  cid=cid===undefined?myClassId():cid;
  if(cid&&classes.length){
    const v=(classProgress[cid]||{})[n]; if(v)return v;          // set by the teacher
    const f=lessonFrom(n,cid); if(f)return lessonStatus(f,cid);  // taught in the same session as lesson f
    // otherwise: open automatically once this group's session for the lesson has started
    const now=Date.now();
    return sessions.some(s=>s.classId===cid&&+s.lessonNum===+n&&s.date&&new Date(s.date+'T'+(s.time||'00:00'))<=now)?'done':'pending';
  }
  return gl(n).status||'pending';
}
function setLessonStatus(n,v,cid){
  cid=cid===undefined?myClassId():cid;
  if(cid&&classes.length){if(!classProgress[cid])classProgress[cid]={};classProgress[cid][n]=v;sv('classProgress',classProgress);}
  else slF(n,'status',v);
  updateSbProg();
}
function lessonOpen(n){return lessonGranted(n)||lessonAllowed(n)&&['done','progress'].includes(lessonStatus(n));} // unlocked for student's group
function sessionsFor(st){ // sessions visible to a student (mirrors the server rules)
  const al=(st.allowedLessons||[]).map(Number);
  return sessions.filter(s=>{
    if((s.studentIds||[]).length)return s.studentIds.includes(st.id);
    if(st.classId&&s.classId===st.classId)return true;
    if(st.hostClassId&&s.classId===st.hostClassId)return !al.length||al.includes(+s.lessonNum||0);
    return !st.classId&&!s.classId&&String(s.grade)===String(st.grade);
  });
}
function classOptions(sel,withNone){
  return (withNone?'<option value="">— none —</option>':'')+classes.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('');
}
function fillClassSelect(id,sel){const el=document.getElementById(id);if(!el)return;
  el.innerHTML=classes.length?classOptions(sel||myClassId()):'<option value="">No groups yet — add them in Students → Groups</option>';}
function openClassesModal(){
  document.getElementById('cl-sat').innerHTML='<option value="">Not set</option>'+SAT_DATES.map(x=>`<option value="${x.d}">${x.l}</option>`).join('');
  renderClassesList(); openModal('m-classes');
}
function renderClassesList(){
  const el=document.getElementById('classes-list');
  el.innerHTML=classes.length?`<table class="tbl"><thead><tr><th>Group</th><th>Grade</th><th>Target SAT</th><th>Students</th><th>Progress</th><th></th></tr></thead><tbody>${
    classes.map(c=>{const n=gMembers(c.id).length;const d=doneCount(c.id);
      return`<tr><td><input type="text" value="${esc(c.name)}" onchange="updClass('${c.id}','name',this.value)"></td>
      <td>G${esc(c.grade)}</td>
      <td><select onchange="updClass('${c.id}','satDate',this.value)"><option value="">Not set</option>${SAT_DATES.map(x=>`<option value="${x.d}" ${x.d===c.satDate?'selected':''}>${x.l}</option>`).join('')}</select></td>
      <td>${n} / ${rateCard().max||8}<div style="font-size:11px;color:var(--text3)">${rateFor(gPriceSize(c.id))} EGP each</div></td><td>${d}/${LESSONS.length}</td>
      <td><button class="btn bxs bd" onclick="delClass('${c.id}')">Del</button></td></tr>`;}).join('')}</tbody></table>`
    :'<div class="empty" style="padding:14px">No groups yet</div>';
}
function addClass(){
  const name=document.getElementById('cl-name').value.trim(); if(!name){toast2('Group name required');return;}
  classes.push({id:'c'+Date.now(),name,grade:document.getElementById('cl-grade').value,satDate:document.getElementById('cl-sat').value});
  sv('classes',classes); document.getElementById('cl-name').value=''; renderClassesList(); toast2('Group added');
}
function updClass(id,f,v){const c=clsById(id);if(c){c[f]=v;sv('classes',classes);toast2('Saved');}}
function delClass(id){
  const n=students.filter(s=>s.classId===id).length;
  if(n){toast2('Move its '+n+' student(s) to another group first (past students count too)');return;}
  if(!confirm('Delete group "'+clsName(id)+'"?'))return;
  classes=classes.filter(c=>c.id!==id); delete classProgress[id];
  if(lessonGrants[id]){delete lessonGrants[id];sv('lessonGrants',lessonGrants);}
  sv('classes',classes); sv('classProgress',classProgress); if(curClass===id)curClass=''; renderClassesList();
}

// ═══════════════════════════════════════════════════
