// NAV
// ═══════════════════════════════════════════════════
function nav(el){
  const p=el.dataset.p;
  // ── RBAC: block students from teacher-only pages ──
  const teacherPages=['attendance','groups','predictor','schedule','students','payments-admin','quizzes','notifications','manage-course','settings'];
  if(CR==='student' && teacherPages.includes(p)){
    toast2('Access denied.');
    return;
  }
  document.querySelectorAll('.sbi').forEach(x=>x.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  document.getElementById('page-'+p).classList.add('active');
  // smooth scroll + close mobile sidebar
  const ma=document.querySelector('.main');if(ma)ma.scrollTo({top:0,behavior:'smooth'});
  closeMobSb();
  if(PAGE_RENDER[p]) PAGE_RENDER[p]();
  animateIn(); syncBnav();
}
function navTo(p){const el=document.querySelector(`.sbi[data-p="${p}"]`);if(el)nav(el);}

// ═══════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════
function gl(n){return lessonData[n]||{status:'pending',hwLink:'',hwMax:10,bookContent:'',sessNotes:'',recLink:''};}
function gq(id){const q=QUIZZES.find(x=>x.id===id);return quizData[id]||{title:q?q.def:'',formLink:'',max:10,notes:''};}
function doneCount(cid){return (CR==='student'?visibleLessons():LESSONS).filter(l=>lessonStatus(l.n,cid)==='done').length;} function visibleLessons(){if(CR==='teacher'||CR==='assistant')return LESSONS;return LESSONS.filter(l=>(l.grades||[]).map(String).includes(String(CU.grade)));} function visibleQuizzes(){if(CR==='teacher'||CR==='assistant')return QUIZZES;return QUIZZES.filter(q=>(q.grades||[]).map(String).includes(String(CU.grade)));}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function init2(n){return(n||'?').split(' ').map(w=>w[0]||'').join('').slice(0,2).toUpperCase();}
function showPwStr(inp,barId){
  const pw=inp.value;const b=document.getElementById(barId);if(!b)return;
  let s=0;if(pw.length>=6)s++;if(pw.length>=10)s++;if(/[A-Z]/.test(pw))s++;if(/[0-9]/.test(pw))s++;if(/[^a-zA-Z0-9]/.test(pw))s++;
  const cols=['var(--red)','var(--red)','var(--amber)','var(--amber)','var(--green)'];
  const pcts=['20%','40%','60%','80%','100%'];
  b.style.background=cols[Math.max(0,s-1)];b.style.width=pw.length?pcts[Math.min(s,4)]:'0';
}
function toast2(m){const t=document.getElementById('toast-el');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2500);}
function openModal(id){document.getElementById(id).classList.add('open');}
function closeModal(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.ovl').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));

function updateSbProg(){
  if(!CU)return;
  const d=doneCount(),t=(CR==='student'?visibleLessons():LESSONS).length||1;
  const nm=clsName(myClassId());
  document.getElementById('sbpt').textContent=(nm?nm+': ':'')+d+' / '+t+' lessons';
  document.getElementById('sbpb').style.width=Math.round(d/t*100)+'%';
}

function updateDots(){try{updAttBadge();}catch(e){}
  const unread=notifications.filter(n=>!n.read).length;
  const pending=payRequests.filter(r=>r.status==='pending').length;
  const nd=document.getElementById('notif-dot');
  const pd=document.getElementById('pay-dot');
  if(nd) nd.style.display=unread?'':'none';
  if(pd) pd.style.display=pending?'':'none';
  const rb=document.getElementById('req-count-badge');
  if(rb){rb.textContent=pending;rb.style.display=pending?'inline-flex':'none';}
}

function addNotif(text,type){
  notifications.unshift({id:'n'+Date.now(),text,type:type||'payment',time:new Date().toLocaleString('en-GB'),read:false});
  updateDots();
  // Appended on the server so devices can't overwrite each other's lists
  if(CR!=='student'&&TOKEN) rpc('notify',{p_token:TOKEN,p_text:text,p_type:type||'payment'}).then(({error})=>{if(error)console.warn('notif',error.message);});
}

// Payment gate: student has access to lesson N if approved payment exists
function isPaid(sid,lessonNum){
  if(!lessonNum) return true;
  const ps=payments.filter(p=>p.studentId===sid&&+p.amount>0&&p.approved!==false&&!p.extraId);
  return ps.some(p=>!p.lesson||+p.lesson===0||+p.lesson===lessonNum);
}

function canAccessSess(sid,sess){
  if(!sess.lessonNum) return true;
  return isPaid(sid,+sess.lessonNum);
}

function payStatusBadge(sid){
  const s=students.find(x=>x.id===sid); const fee=+(s?.fee)||0; if(!fee) return '';
  const paid=payments.filter(p=>p.studentId===sid).reduce((a,p)=>a+(+p.amount||0),0);
  if(paid>=fee) return '<span class="bge bgr">Paid</span>';
  if(paid>0)   return '<span class="bge ba">Partial</span>';
  return '<span class="bge br">Unpaid</span>';
}

function getAttCount(sid){const s=students.find(x=>x.id===sid);return s?.attendance?Object.values(s.attendance).filter(Boolean).length:0;}

// ── Past students (finished the course) ──
// students[].past = the date they were marked finished. They keep their group, payments, attendance and login,
// but are left out of enrolled counts, seats, attendance reminders and pick lists.
function enrolled(){return students.filter(s=>!s.past);}
function pastStudents(){return students.filter(s=>s.past);}
function pastBadge(s){return s&&s.past?'<span class="bge bpast">Past student</span>':'';}

function satLabel(s){return SAT_DATES.find(x=>x.d===s?.satDate)?.l||(s?.satDate==='custom'?s?.satCustom:'');}

// ═══════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════
let cdTimer=null;
function renderDashboard(){
  if(cdTimer){clearInterval(cdTimer);cdTimer=null;}
  const d=doneCount(),t=(CR==='student'?visibleLessons():LESSONS).length||1;

  if(CR==='teacher'||CR==='assistant'){
    document.getElementById('dash-title').textContent='Dashboard';
    document.getElementById('dash-sub').textContent=CR==='assistant'?'Operations overview':'Program overview';
    // RBAC: assistants see no financial data
    if(CR==='teacher'){
      const totalFee=students.reduce((s,st)=>s+(+st.fee||0),0);
      const totalPaid=payments.reduce((s,p)=>s+(+p.amount||0),0);
      const pending=payRequests.filter(r=>r.status==='pending').length+bbResults.filter(r=>r.status==='pending').length;
      const unread=notifications.filter(n=>!n.read).length;
      document.getElementById('dash-stats-row').innerHTML=`<div class="stats4">
        <div class="stat"><div class="sv">${enrolled().length}</div><div class="sl">Students enrolled</div>${pastStudents().length?`<div class="sn">+ ${pastStudents().length} past student${pastStudents().length!==1?'s':''}</div>`:''}</div>
        <div class="stat"><div class="sv">${d}<span style="font-size:14px;color:var(--text3)">/${t}</span></div><div class="sl">Lessons done${clsName(myClassId())?' — '+esc(clsName(myClassId())):''}</div>
          <div class="prw" style="margin-top:8px"><div class="prb pr-w" style="width:${Math.round(d/t*100)}%"></div></div></div>
        <div class="stat has-eye" style="cursor:pointer" onclick="navTo('payments-admin')">${balEye()}
          <div class="sv" style="color:var(--green)">${money(earnedTotal())}</div>
          <div class="sl">Total collected (EGP)</div>
          <div class="sn" style="color:var(--text3)">This month: <b style="color:var(--green)">${money(earnedMonth(cairoMonth()))}</b> EGP</div></div>
        <div class="stat ${pending?'glowmove':''}" style="cursor:pointer" onclick="navTo(pending?'payments-admin':'notifications')">
          <div class="sv" style="color:${pending||unread?'var(--red)':'var(--white)'}">${pending+unread}</div>
          <div class="sl">Pending actions</div>
          <div class="sn">${pending} screenshot${pending!==1?'s':''} · ${unread} notification${unread!==1?'s':''}</div>
        </div></div>`;
    } else {
      // ASSISTANT: no revenue, no payments
      const unread=notifications.filter(n=>!n.read).length;
      document.getElementById('dash-stats-row').innerHTML=`<div class="stats3">
        <div class="stat"><div class="sv">${enrolled().length}</div><div class="sl">Students enrolled</div>${pastStudents().length?`<div class="sn">+ ${pastStudents().length} past student${pastStudents().length!==1?'s':''}</div>`:''}</div>
        <div class="stat"><div class="sv">${d}<span style="font-size:14px;color:var(--text3)">/${t}</span></div><div class="sl">Lessons done${clsName(myClassId())?' — '+esc(clsName(myClassId())):''}</div>
          <div class="prw" style="margin-top:8px"><div class="prb pr-w" style="width:${Math.round(d/t*100)}%"></div></div></div>
        <div class="stat"><div class="sv" style="color:${unread?'var(--red)':'var(--white)'}">${unread}</div>
          <div class="sl">Unread notifications</div></div>
      </div>`;
    }

    const recDone=LESSONS.filter(l=>lessonStatus(l.n)==='done').slice(-4).reverse();
    const grpHtml=classes.length?`<div class="st" style="margin-bottom:10px">Groups</div>`+classes.map(c=>{const dc=doneCount(c.id);const n=gMembers(c.id).length,pn=gPast(c.id).length;
      return`<div class="card cp${pn&&!n?' gdone':''}" style="margin-bottom:8px;border-left:3px solid ${gColour(c.id)}"><div style="display:flex;justify-content:space-between;gap:8px;font-size:13px"><span style="font-weight:600">${esc(c.name)}</span><span style="color:var(--text3)">${pn&&!n?`Finished · ${pn} past student${pn!==1?'s':''}`:`${n} student${n!==1?'s':''}`}${c.satDate?' · '+esc((SAT_DATES.find(x=>x.d===c.satDate)||{}).l||c.satDate):''}</span></div>
        <div class="prw" style="margin-top:8px"><div class="prb" style="background:${gColour(c.id)};width:${Math.round(dc/(LESSONS.length||1)*100)}%"></div></div>
        <div style="font-size:11px;color:var(--text3);margin-top:5px">${dc} / ${LESSONS.length} lessons done</div></div>`;}).join('')+'<div style="height:10px"></div>':'';
    const cur=enrolled(), never=cur.filter(s=>activity(s.id).k==='never'), online=cur.filter(s=>activity(s.id).k==='online');
    const actHtml=`<div class="card cp" style="margin-bottom:14px;cursor:pointer" onclick="navTo('students')">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span class="st">Student logins</span><span class="actb"><i style="background:var(--green)"></i>${online.length} active now</span></div>
      <div style="font-size:12px;color:var(--text2);margin-top:6px">${cur.length-never.length} of ${cur.length} have logged in${never.length?` · <span style="color:var(--red)">Never: ${never.slice(0,5).map(s=>esc(s.name.split(' ')[0])).join(', ')}${never.length>5?' +'+(never.length-5):''}</span>`:''}</div></div>`;
    const pend=attPending(); updAttBadge();
    const attHtml=pend.length?`<div class="card cp glowmove" style="margin-bottom:14px">
      <div class="st" style="margin-bottom:8px">Take attendance</div>
      ${pend.slice(0,3).map(x=>`<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--border)"><div style="flex:1;min-width:0;font-size:13px"><b>${esc(clsName(x.classId)||'Session')}</b> · ${esc(x.title||'')}<div style="font-size:11px;color:var(--text3)">${esc(fmtDue(_attStart(x)))} · ${attMissing(x)} not marked</div></div>
        <button class="btn bsm bw" onclick="openSessRecords(event,'${esc(x.id)}')">Take attendance</button></div>`).join('')}
      ${pend.length>3?`<div style="font-size:11px;color:var(--text3);margin-top:4px">+${pend.length-3} more on the Attendance page</div>`:''}</div>`:'';
    document.getElementById('dash-left').innerHTML=nwAdminHtml()+attHtml+actHtml+grpHtml+`<div class="st" style="margin-bottom:10px">Recent lessons${clsName(myClassId())?' — '+esc(clsName(myClassId())):''}</div>`+
      (recDone.length?recDone.map(l=>`<div class="card cp" style="margin-bottom:8px;display:flex;align-items:center;gap:9px">
        <span class="bge ${DI[l.d]?.c||'bgray'}">L${l.n}</span>
        <span style="font-size:13px;font-weight:500">${esc(l.title)}</span>
      </div>`).join(''):'<div class="empty" style="padding:16px 0">No lessons marked done yet</div>');

    const today=new Date(); today.setHours(0,0,0,0);
    const upSess=sessions.filter(s=>{
      try{return new Date(s.date)>=today}catch(e){return false} // teachers see all grades
    }).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,4);
    document.getElementById('dash-right').innerHTML=`<div class="st" style="margin-bottom:10px">Upcoming sessions</div>`+
      (upSess.length?upSess.map(s=>{
        const tc=s.type==='lesson'?'var(--blue)':s.type==='review'?'var(--amber)':s.type==='quiz'?'var(--purple)':'var(--green)';
        const tl=s.type==='lesson'?'Session 1 — New lesson':s.type==='review'?'Session 2 — HW review':'Quiz / Exam';
        return`<div class="card cp" style="margin-bottom:8px;border-left:2px solid ${tc}">
          <div style="font-size:13px;font-weight:600">${esc(s.title)}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:3px">${esc(s.date)} ${esc(s.time||'')} · ${s.classId?esc(clsName(s.classId)):s.grade?'Grade '+esc(s.grade):'No group'} · <span style="color:${tc}">${tl}</span></div>
          ${s.zoom?'<div style="margin-top:5px">'+zoomBadge(s)+'</div>':''}
        </div>`;}).join(''):'<div class="empty" style="padding:16px 0">No upcoming sessions</div>');

  } else {
    // STUDENT dashboard
    const firstName=(CU.name||'').split(' ')[0];
    document.getElementById('dash-title').textContent='Welcome, '+firstName;
    document.getElementById('dash-sub').textContent='Your personal dashboard';
    const att=getAttCount(CU.id);

    document.getElementById('dash-stats-row').innerHTML=`<div class="stats3">
      <div class="stat">
        <div style="font-size:11px;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px">Student ID</div>
        <div class="sid-badge" style="display:inline-flex"><span class="sid-label">ID</span>${esc(CU.id)}</div>
      </div>
      <div class="stat"><div class="sv">${att}</div><div class="sl">Sessions attended</div>
        <div class="sn">${Math.round(att/Math.max(1,d)*100)}% of lessons taught</div></div>
      <div class="stat"><div class="sv">${d}<span style="font-size:14px;color:var(--text3)">/${t}</span></div>
        <div class="sl">Lessons covered</div>
        <div class="prw" style="margin-top:8px"><div class="prb pr-b" style="width:${Math.round(d/t*100)}%"></div></div></div>
    </div>`;

    // ── COUNTDOWN WIDGET ──
    const myC=clsById(CU.classId);
    const satD=CU.satDate==='custom'?CU.satCustom:(CU.satDate||(myC&&myC.satDate)||'');
    // Find next upcoming SAT date (student's own, or next official)
    const today0=new Date(); today0.setHours(0,0,0,0);
    let cdTarget=null, cdLabel='';
    if(satD){cdTarget=satD;cdLabel=SAT_DATES.find(x=>x.d===satD)?.l||satD;}
    else{const nx=SAT_DATES.find(x=>new Date(x.d)>=today0);if(nx){cdTarget=nx.d;cdLabel='Next SAT — '+nx.l;}}
    let cdHtml='';
    if(cdTarget){
      cdHtml=`<div class="cd-widget" id="cd-widget">
        <div class="cd-lbl">SAT Countdown</div>
        <div class="cd-exam">${esc(cdLabel)}</div>
        <div class="cd-row" id="cd-row">
          <div class="cd-cell"><span class="cd-n" id="cd-d">--</span><div class="cd-u">Days</div></div>
          <div class="cd-colon">:</div>
          <div class="cd-cell"><span class="cd-n" id="cd-h">--</span><div class="cd-u">Hours</div></div>
          <div class="cd-colon">:</div>
          <div class="cd-cell"><span class="cd-n" id="cd-m">--</span><div class="cd-u">Mins</div></div>
          <div class="cd-colon">:</div>
          <div class="cd-cell"><span class="cd-n" id="cd-s">--</span><div class="cd-u">Secs</div></div>
        </div>
      </div>`;
    }

    // Upcoming sessions
    const today=new Date(); today.setHours(0,0,0,0);
    const upSess=sessionsFor(CU).filter(s=>{
      try{return new Date(s.date)>=today}catch(e){return false}
    }).sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(0,4);

    const lastBB=bbResults.filter(r=>r.status==='approved').slice(-1)[0];
    const bbHtml=`<div class="card cp" style="margin-bottom:14px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="navTo('my-score')">
      <div style="flex:1"><div style="font-size:12px;color:var(--text3)">${lastBB?'Latest Bluebook score':'Score predictor'}</div><div style="font-size:13px;margin-top:2px">${lastBB?esc(lastBB.test_name||''):'Estimate your SAT Math score'}</div></div>
      ${lastBB?`<div class="sv" style="color:var(--accent)">${lastBB.score}</div>`:'<span class="btn bsm bw">Open</span>'}</div>`;
    const HWd=myHomework();
    const hwHtml=HWd.rows.length?`<div class="card cp" style="margin-bottom:14px;display:flex;align-items:center;gap:12px;cursor:pointer" onclick="navTo('my-scores')">
      <div style="flex:1"><div style="font-size:12px;color:var(--text3)">Homework average</div><div style="font-size:13px;margin-top:2px">${HWd.rows.length} homework${HWd.rows.length!==1?'s':''} marked</div></div>
      <div class="sv" style="color:var(--accent)">${HWd.avg}%</div></div>`:'';
    document.getElementById('dash-left').innerHTML=nwBoxHtml(announcements,false,'nw-stu')+cdHtml+bbHtml+hwHtml+
      `<div class="st" style="margin-bottom:10px">Upcoming sessions</div>`+
      (upSess.length?upSess.map((s,si)=>{
        const paid=canAccessSess(CU.id,s);
        const tc=s.type==='lesson'?'var(--blue)':s.type==='review'?'var(--amber)':'var(--purple)';
        return`<div class="card cp ${si===0?'glowmove':''}" style="margin-bottom:8px;border-left:2px solid ${paid?tc:'var(--red)'}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div><div style="font-size:13px;font-weight:600">${esc(s.title)}</div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px">${esc(s.date)} ${esc(s.time||'')}</div></div>
            ${!paid?'<span class="bge br">Payment required</span>':studentZoomBtn(s,paid)}
          </div>
        </div>`;}).join(''):'<div class="empty" style="padding:16px 0">No upcoming sessions</div>');

   document.getElementById('dash-right').innerHTML=`<div class="st" style="margin-bottom:10px">My lesson progress</div>`+
      visibleLessons().map(l=>{
        const att2=CU.attendance&&CU.attendance[l.n];
        const paid=isPaid(CU.id,l.n)||lessonGranted(l.n); const open=lessonOpen(l.n);
        return`<div style="display:flex;align-items:center;gap:7px;padding:5px 0;border-bottom:1px solid var(--border)">
          <span class="bge ${DI[l.d]?.c||'bgray'}" style="font-size:11px;min-width:24px;justify-content:center">L${l.n}</span>
          <span style="font-size:12px;color:var(--text);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.title)}</span>
          <span class="bge ${att2?'bgr':'bgray'}" style="flex-shrink:0">${att2?'Attended':!open?'Upcoming':'—'}</span>
          ${open&&!paid?'<span class="bge br" style="font-size:11px;flex-shrink:0">🔒 Locked</span>':''}
        </div>`;}).join('');

    if(cdTarget){
      if(cdTimer){clearInterval(cdTimer);cdTimer=null;}
      function tickCd(){
        const now=new Date();
        const ms=new Date(cdTarget)-now;
        if(ms<=0){['cd-d','cd-h','cd-m','cd-s'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent='00';});if(cdTimer){clearInterval(cdTimer);cdTimer=null;}return;}
        const dd=Math.floor(ms/86400000);
        const hh=Math.floor((ms%86400000)/3600000);
        const mm=Math.floor((ms%3600000)/60000);
        const ss=Math.floor((ms%60000)/1000);
        const pad=n=>String(n).padStart(2,'0');
        ['cd-d','cd-h','cd-m','cd-s'].forEach((id,i)=>{const e=document.getElementById(id);if(e)e.textContent=pad([dd,hh,mm,ss][i]);});
      }
      tickCd();
      cdTimer=setInterval(()=>{if(!document.getElementById('cd-d')){clearInterval(cdTimer);cdTimer=null;return;}tickCd();},1000);
    }
  }
}
// ═══════════════════════════════════════════════════

/* tap ripple on buttons (skipped when the device asks for less motion) */
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.addEventListener('pointerdown',function(e){
    var el=e.target.closest&&e.target.closest('.btn,.logout,.bni,.lbtn');
    if(!el||el.disabled)return;
    var r=el.getBoundingClientRect(),d=Math.max(r.width,r.height),s=document.createElement('span');
    s.className='rpl';s.style.cssText='width:'+d+'px;height:'+d+'px;left:'+(e.clientX-r.left-d/2)+'px;top:'+(e.clientY-r.top-d/2)+'px';
    el.classList.add('rpl-host');el.appendChild(s);
    setTimeout(function(){s.remove();},600);
  },{passive:true});
})();
