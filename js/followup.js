// ═══════════════════════════════════════════════════
// FOLLOW-UPS (teacher / assistant only)
//  · "Needs attention" box on the dashboard
//  · One-tap WhatsApp reminders: payment, missing homework, absent
//  · Send all parent reports at once
//  · Parent last viewed (from login_activity → pv)
// Everything here is worked out from data the teacher already loads; no new tables.
// ═══════════════════════════════════════════════════
const FU_DAY=864e5;
// on phones the right column drops below everything, so the reminders card moves up into the left one
function fuNarrow(){return window.innerWidth<=768;}
function fuStaff(){return CR==='teacher'||CR==='assistant';}
function fuFirst(s){return String(s&&s.name||'').split(' ')[0]||'';}
// past sessions this student belongs to, oldest first
function fuPast(st){const now=Date.now();
  return sessions.filter(x=>{const t=sessStart(x);return t&&+t<=now&&sessAudience(x).some(y=>y.id===st.id);})
    .sort((a,b)=>sessStart(a)-sessStart(b));}
function fuRec(x,sid){return (sessRecords[x.id]||{})[sid]||null;}
// homework counts as "entered" for a session once at least one student has a mark
function fuHwEntered(x){const r=sessRecords[x.id]||{};return Object.values(r).some(v=>v&&v.hw!=null&&v.hw!=='');}
function fuHwMax(x,r){return +(r&&r.max)||+((lessonData[x.lessonNum]||{}).hwMax)||10;}
function fuLessonLbl(x,lang){const n=+x.lessonNum;return n?(lang==='ar'?'الدرس '+n:'Lesson '+n):(x.title||(lang==='ar'?'الحصة':'the session'));}
function fuDate(x,lang){const t=sessStart(x);return t?t.toLocaleDateString(lang==='ar'?'ar-EG':'en-GB',{weekday:'long',day:'numeric',month:'short'}):'';}

// Everything we know about one student, in one pass
function fuInfo(st){
  const past=fuPast(st), marked=past.filter(x=>{const r=fuRec(x,st.id);return r&&r.a;});
  // absences in a row, counting back from the latest marked session
  let absRow=0; for(let i=marked.length-1;i>=0&&fuRec(marked[i],st.id).a==='A';i--)absRow++;
  const lastMarked=marked[marked.length-1]||null;
  const absentLast=lastMarked&&fuRec(lastMarked,st.id).a==='A'&&Date.now()-sessStart(lastMarked)<7*FU_DAY?lastMarked:null;
  // homework: sessions where marks were entered and this student was on the list
  const graded=marked.filter(fuHwEntered);
  const missing=graded.filter(x=>{const r=fuRec(x,st.id);return r.hw==null||r.hw==='';});
  const last3=graded.slice(-3), miss3=last3.filter(x=>missing.includes(x)).length;
  const missLast=missing.length&&missing[missing.length-1]===graded[graded.length-1]&&Date.now()-sessStart(graded[graded.length-1])<14*FU_DAY?graded[graded.length-1]:null;
  // falling scores: homework % (last 3 vs the 3 before) or Bluebook (last vs previous)
  const pcts=graded.map(x=>{const r=fuRec(x,st.id);return r.hw==null||r.hw===''?null:r.hw/fuHwMax(x,r)*100;}).filter(v=>v!=null);
  let fall=null;
  if(pcts.length>=4){const a=pcts.slice(-3),b=pcts.slice(-6,-3);const av=v=>v.reduce((s,y)=>s+y,0)/v.length;
    const d=Math.round(av(b)-av(a));if(d>=15)fall={t:'Homework down '+d+'%'};}
  const bb=bbResults.filter(r=>r.student_id===st.id&&r.status==='approved'&&r.score!=null);
  if(!fall&&bb.length>=2){const d=bb[bb.length-2].score-bb[bb.length-1].score;if(d>=30)fall={t:'Bluebook down '+d};}
  // payment: lessons already held (last 30 days) or starting within 7 days that aren't paid
  const now=Date.now(), seen=new Set(), unpaid=[]; let nextDone=false;
  sessions.filter(x=>+x.lessonNum>0&&sessAudience(x).some(y=>y.id===st.id)).sort((a,b)=>sessStart(a)-sessStart(b)).forEach(x=>{
    const t=sessStart(x);if(!t)return;const dt=t-now;const n=+x.lessonNum;
    if(dt>7*FU_DAY||dt<-30*FU_DAY||seen.has(n))return;seen.add(n);
    // held lessons, plus only the NEXT upcoming one
    if(dt>0){if(nextDone)return;nextDone=true;}
    if(!isPaid(st.id,n))unpaid.push({x,held:dt<=0});});
  return {absRow,absentLast,missing,miss3,missLast,fall,unpaid,heldUnpaid:unpaid.filter(u=>u.held)};
}

// ── Needs attention (dashboard) ──
function fuAttention(){
  return students.map(st=>{const f=fuInfo(st),why=[];
    if(f.absRow>=2)why.push({c:'br',t:f.absRow+' absences in a row'});
    if(f.miss3>=2)why.push({c:'ba',t:'Missed '+f.miss3+' of last 3 homeworks'});
    if(f.fall)why.push({c:'ba',t:f.fall.t});
    if(CR==='teacher'&&f.heldUnpaid.length)why.push({c:'br',t:'Unpaid: '+f.heldUnpaid.map(u=>'L'+u.x.lessonNum).join(', ')});
    return {st,why};}).filter(r=>r.why.length).sort((a,b)=>b.why.length-a.why.length);
}
let fuShowAll=false;
function fuAttentionHtml(){
  if(!fuStaff()||!students.length)return '';
  const L=fuAttention(), shown=fuShowAll?L:L.slice(0,5);
  return `<div class="card cp fu-att" style="margin-bottom:14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:${L.length?8:0}px"><span class="st">Needs attention</span>
      <span class="bge ${L.length?'br':'bgr'}">${L.length?L.length+' student'+(L.length!==1?'s':''):'All good'}</span></div>
    ${L.length?shown.map(r=>`<div class="fu-row" onclick="openStuView('${esc(r.st.id)}')">
        <div class="savt" style="width:30px;height:30px;font-size:11px">${init2(r.st.name)}</div>
        <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${esc(r.st.name.split(' ').slice(0,2).join(' '))} ${r.st.classId?gChip(r.st.classId):''}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">${r.why.map(w=>`<span class="bge ${w.c}">${esc(w.t)}</span>`).join('')}</div></div></div>`).join('')
      +(L.length>5?`<button class="btn bxs" style="margin-top:8px" onclick="fuShowAll=!fuShowAll;renderDashboard()">${fuShowAll?'Show less':'Show all '+L.length}</button>`:'')
      :'<div style="font-size:12px;color:var(--text3)">No one has 2 absences in a row, missing homework, falling scores'+(CR==='teacher'?' or unpaid lessons':'')+'.</div>'}
  </div>`;
}

// ── One-tap WhatsApp reminders ──
const FU={tab:'hw',lang:'en'};
const FU_TPL={
  pay:{en:{s:'Hi {name}! A quick reminder to send the payment for {lessons} so it unlocks for you on the portal. You can upload the transfer screenshot from the Payments page.',
           p:'Hello, parent of {name}. A quick reminder about the payment for {lessons}, so the lesson unlocks on the portal. Thank you!'},
       ar:{s:'أهلاً {name}! تذكير بدفع {lessons} علشان يتفتح لك على الموقع. تقدر ترفع صورة التحويل من صفحة Payments.',
           p:'السلام عليكم، ولي أمر {name}. تذكير بدفع {lessons} علشان الدرس يتفتح على الموقع. شكراً لحضرتك.'}},
  hw:{en:{s:"Hi {name}! I haven't received your homework for {lesson} yet. Please send it as soon as you can.",
          p:"Hello, parent of {name}. {name} hasn't handed in the homework for {lesson} yet. Please follow up. Thank you!"},
      ar:{s:'أهلاً {name}! لسه ما وصلنيش واجب {lesson}. ياريت تبعته في أقرب وقت.',
          p:'السلام عليكم، ولي أمر {name}. لسه ما وصلناش واجب {lesson}. ياريت حضرتك تتابع. شكراً.'}},
  abs:{en:{s:'Hi {name}! We missed you in {lesson} on {date}. The recording is on the portal. Please watch it and do the homework before the next session.',
           p:'Hello, parent of {name}. {name} was absent from {lesson} on {date}. The recording is on the portal so nothing is missed. Thank you!'},
       ar:{s:'أهلاً {name}! وحشتنا في {lesson} يوم {date}. التسجيل موجود على الموقع، شوفه وحل الواجب قبل الحصة الجاية.',
           p:'السلام عليكم، ولي أمر {name}. {name} غاب عن {lesson} يوم {date}. التسجيل متاح على الموقع للتعويض. شكراً لحضرتك.'}}
};
function fuSign(lang){const n=getBrand().name||'Mohamed Zayed';return '\n\n'+(lang==='ar'?'م. '+n:'Eng. '+n);}
function fuLists(){
  const out={pay:[],hw:[],abs:[]};
  students.forEach(st=>{const f=fuInfo(st);
    if(CR==='teacher'&&f.unpaid.length)out.pay.push({st,ref:'pay:'+f.unpaid.map(u=>u.x.lessonNum).join(','),items:f.unpaid,
      why:f.unpaid.map(u=>'Lesson '+u.x.lessonNum+(u.held?' (already held)':' (next: '+sessStart(u.x).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+')')).join(' · ')});
    if(f.missLast)out.hw.push({st,ref:'hw:'+f.missLast.id,x:f.missLast,why:'No homework for '+fuLessonLbl(f.missLast,'en')+' · '+fuDate(f.missLast,'en')});
    if(f.absentLast)out.abs.push({st,ref:'abs:'+f.absentLast.id,x:f.absentLast,why:'Absent from '+fuLessonLbl(f.absentLast,'en')+' · '+fuDate(f.absentLast,'en')});
  });
  return out;
}
function fuMsg(type,row,to,lang){
  const L=lang, name=fuFirst(row.st);
  const lessons=row.items?row.items.map(u=>fuLessonLbl(u.x,L)).join(L==='ar'?' و':' and '):'';
  return FU_TPL[type][L][to].replace(/\{name\}/g,name).replace(/\{lessons\}/g,lessons)
    .replace(/\{lesson\}/g,row.x?fuLessonLbl(row.x,L):'').replace(/\{date\}/g,row.x?fuDate(row.x,L):'')+fuSign(L);
}
// "sent" ticks live on this device only and expire after 10 days
function fuSent(){const m=_lsGet('remsent',{})||{},now=Date.now();Object.keys(m).forEach(k=>{if(now-m[k]>10*FU_DAY)delete m[k];});return m;}
function fuMark(key){const m=fuSent();m[key]=Date.now();_lsSet('remsent',m);setTimeout(renderReminders,300);}
function fuRemindersCard(){
  if(!fuStaff()||!students.length)return '';
  const R=fuLists(), sent=fuSent();
  const left=t=>R[t].filter(r=>!sent[r.ref+':s']&&!sent[r.ref+':p']).length;
  const tiles=[...(CR==='teacher'?[['pay','Payment']]:[]),['hw','Homework'],['abs','Absent']];
  return `<div class="card cp" style="margin-bottom:14px">
    <div class="st" style="margin-bottom:10px">WhatsApp reminders</div>
    <div class="fu-tiles">${tiles.map(([k,l])=>`<button class="fu-tile" onclick="openReminders('${k}')"><b style="color:${left(k)?'var(--red)':'var(--green)'}">${left(k)}</b><span>${l}</span></button>`).join('')}</div>
    <div style="font-size:11px;color:var(--text3);margin-top:8px">Tap to see who needs a reminder. Each message opens in WhatsApp ready to send.</div></div>`;
}
function openReminders(tab){if(tab)FU.tab=tab;if(FU.tab==='pay'&&CR!=='teacher')FU.tab='hw';
  document.getElementById('m-sc-title').textContent='WhatsApp reminders';
  document.getElementById('m-sc-foot').innerHTML=`<button class="btn bw" onclick="closeModal('m-screenshot');if(_curPage()==='dashboard')renderDashboard()">Done</button>`;
  renderReminders();openModal('m-screenshot');}
function renderReminders(){
  const body=document.getElementById('m-sc-body');if(!body||document.getElementById('m-sc-title').textContent!=='WhatsApp reminders')return;
  const R=fuLists(), rows=R[FU.tab], sent=fuSent();
  const tabs=[...(CR==='teacher'?[['pay','Payment']]:[]),['hw','Homework'],['abs','Absent']];
  const btn=(r,to)=>{const ph=to==='s'?r.st.phone:r.st.parentPhone, k=r.ref+':'+to, done=sent[k];
    if(!ph)return `<span class="fu-nop">${to==='s'?'No student phone':'No parent phone'}</span>`;
    return `<a class="btn bxs ${done?'':'bw'}" href="https://wa.me/${waNumber(ph)}?text=${encodeURIComponent(fuMsg(FU.tab,r,to,FU.lang))}" target="_blank" rel="noopener" onclick="fuMark('${esc(k)}')">${done?'✓ Sent':'💬 '+(to==='s'?'Student':'Parent')}</a>`;};
  body.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      <div class="seg" style="flex:1;min-width:230px">${tabs.map(([k,l])=>`<span class="${FU.tab===k?'on':''}" onclick="FU.tab='${k}';renderReminders()">${l} (${R[k].length})</span>`).join('')}</div>
      <div class="seg" style="width:130px">${[['en','EN'],['ar','عربي']].map(([k,l])=>`<span class="${FU.lang===k?'on':''}" onclick="FU.lang='${k}';renderReminders()">${l}</span>`).join('')}</div></div>
    ${rows.length?`<div class="card" style="padding:2px 12px">${rows.map(r=>`<div class="fu-rem">
        <div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${esc(r.st.name.split(' ').slice(0,2).join(' '))} ${r.st.classId?gChip(r.st.classId):''}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:2px">${esc(r.why)}</div></div>
        <div class="fu-btns">${btn(r,'s')}${btn(r,'p')}</div></div>`).join('')}</div>
      <details style="margin-top:10px"><summary style="font-size:12px;color:var(--text2);cursor:pointer">See the message</summary>
        <div class="card cp" style="margin-top:6px;font-size:12px;white-space:pre-wrap;line-height:1.6" dir="${FU.lang==='ar'?'rtl':'ltr'}">${esc(fuMsg(FU.tab,rows[0],'s',FU.lang))}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:4px">You can still change the words in WhatsApp before you press Send.</div></details>`
      :`<div class="empty" style="padding:22px 0">${FU.tab==='pay'?'Everyone has paid for their recent and next lessons ✓':FU.tab==='hw'?'No missing homework in the latest marked session ✓':'No one was absent in the last week ✓'}</div>`}`;
}

// ── Send all parent reports at once ──
const BR={lang:'en',days:28,note:'',data:{},busy:false,sent:{}};
function reportMsg(s,R,url,note,lang){
  const A=R.attendance,H=R.hw,Q=R.quiz, first=fuFirst(s), pct=v=>v==null?'—':v+'%';
  const att=A.total?Math.round(A.present/A.total*100)+'% ('+A.present+'/'+A.total+')':'—';
  return lang==='ar'
    ?`السلام عليكم، ولي أمر ${first}\nده تقرير متابعة ${first} في SAT Math (${rFull(R.period.from,'ar')} – ${rFull(R.period.to,'ar')}):\n\n• الحضور: ${att}\n• متوسط الواجبات: ${pct(H.avg)}\n• متوسط الكويزات: ${pct(Q.avg)}\n${note?'\nملاحظة: '+note+'\n':''}\nالتقرير الكامل (وتقدر تحمّله PDF):\n${url}\n\nم. ${getBrand().name||'محمد زايد'}`
    :`Hello, parent of ${first}.\nHere is ${first}'s SAT Math progress report (${rFull(R.period.from,'en')} – ${rFull(R.period.to,'en')}):\n\n• Attendance: ${att}\n• Homework average: ${pct(H.avg)}\n• Quiz average: ${pct(Q.avg)}\n${note?'\nNote: '+note+'\n':''}\nFull report (you can download it as PDF):\n${url}\n\nEng. ${getBrand().name||'Mohamed Zayed'}`;
}
function openBulkReports(){BR.data={};BR.sent={};
  document.getElementById('m-sc-title').textContent='Send parent reports';
  document.getElementById('m-sc-foot').innerHTML=`<button class="btn bw" onclick="closeModal('m-screenshot')">Done</button>`;
  renderBulkReports();openModal('m-screenshot');}
function brSet(k,v){BR[k]=v;BR.data={};renderBulkReports();}
function renderBulkReports(){
  const body=document.getElementById('m-sc-body');if(!body)return;
  const withPh=students.filter(s=>s.parentPhone), without=students.filter(s=>!s.parentPhone);
  const ready=withPh.filter(s=>BR.data[s.id]&&BR.data[s.id].msg).length, nSent=Object.keys(BR.sent).length;
  const row=s=>{const d=BR.data[s.id], pv=parentSeen(s.id);
    const b=!s.parentPhone?`<button class="btn bxs" onclick="closeModal('m-screenshot');editStuOpen('${esc(s.id)}')">Add phone</button>`
      :BR.sent[s.id]?`<a class="btn bxs" href="${esc(d.href)}" target="_blank" rel="noopener">✓ Sent</a>`
      :d&&d.href?`<a class="btn bxs bw" href="${esc(d.href)}" target="_blank" rel="noopener" onclick="BR.sent['${esc(s.id)}']=1;setTimeout(renderBulkReports,300)">💬 Send</a>`
      :d&&d.err?`<span class="fu-nop" style="color:var(--red)">Failed</span>`:`<span class="fu-nop">Preparing…</span>`;
    return `<div class="fu-rem" ${s.parentPhone?'':'style="opacity:.6"'}><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">${esc(s.name.split(' ').slice(0,2).join(' '))} ${s.classId?gChip(s.classId):''}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px">${s.parentPhone?esc((s.parentName?s.parentName+' · ':'')+s.parentPhone):'No parent phone'} · ${pv?'Parent viewed '+ago(pv):'Parent never viewed'}</div></div>
      <div class="fu-btns">${b}</div></div>`;};
  body.innerHTML=`<div class="fg2" style="margin-bottom:10px">
      <div class="fg" style="margin:0"><label class="fl">Language</label><div class="seg">${[['en','English'],['ar','العربية']].map(([k,l])=>`<span class="${BR.lang===k?'on':''}" onclick="brSet('lang','${k}')">${l}</span>`).join('')}</div></div>
      <div class="fg" style="margin:0"><label class="fl">Period</label><select onchange="brSet('days',+this.value)">${[[7,'Last week'],[14,'Last 2 weeks'],[28,'Last 4 weeks'],[60,'Last 2 months'],[120,'Last 4 months']].map(([d,l])=>`<option value="${d}" ${BR.days===d?'selected':''}>${l}</option>`).join('')}</select></div></div>
    <div class="fg"><label class="fl">Note for every parent (optional)</label><input type="text" value="${esc(BR.note)}" placeholder="e.g. Great month — mock test next week" onchange="brSet('note',this.value.trim())"></div>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text2);margin:4px 0 8px"><span>${ready} of ${withPh.length} ready</span><span>${nSent} sent</span></div>
    <div class="card" style="padding:2px 12px">${withPh.map(row).join('')}${without.map(row).join('')}</div>
    <div style="font-size:11px;color:var(--text3);margin-top:8px">Each Send opens WhatsApp with that parent's own report link. Send, come back here, and tap the next one.</div>`;
  brPrepare();
}
async function brPrepare(){
  if(BR.busy)return; BR.busy=true; const key=BR.lang+'|'+BR.days+'|'+BR.note;
  try{
    const todo=students.filter(s=>s.parentPhone&&!BR.data[s.id]);
    const one=async s=>{const to=new Date(), from=new Date(Date.now()-BR.days*FU_DAY);
      const [a,b]=await Promise.all([rpc('report_for',{p_token:TOKEN,p_sid:s.id,p_from:ymd(from),p_to:ymd(to),p_note:BR.note||null}),rpc('report_link',{p_token:TOKEN,p_sid:s.id,p_note:BR.note||null})]);
      if(key!==BR.lang+'|'+BR.days+'|'+BR.note)return; // settings changed meanwhile
      if(a.error||!a.data||b.error||!b.data){BR.data[s.id]={err:1};return;}
      const url=location.origin+location.pathname+'?report='+b.data+'&lang='+BR.lang+'&days='+BR.days;
      const msg=reportMsg(s,a.data,url,BR.note,BR.lang);
      BR.data[s.id]={msg,href:'https://wa.me/'+waNumber(s.parentPhone)+'?text='+encodeURIComponent(msg)};};
    for(let i=0;i<todo.length;i+=3){await Promise.all(todo.slice(i,i+3).map(one));
      if(document.getElementById('m-sc-title').textContent==='Send parent reports'&&key===BR.lang+'|'+BR.days+'|'+BR.note){BR.busy=false;renderBulkReports();return;}}
  }finally{BR.busy=false;}
}

// ── Parent last viewed ──
function parentSeen(sid){const a=loginInfo[sid];return a&&a.pv?a.pv:null;}
function parentBadge(sid){const pv=parentSeen(sid);
  const old=pv&&Date.now()-new Date(pv)>14*FU_DAY;
  return `<span class="actb" title="Last time the parent opened the parent portal or a report link"><i style="background:${!pv?'var(--text3)':old?'var(--amber)':'var(--accent)'}"></i>${pv?'Parent viewed '+ago(pv):'Parent never viewed'}</span>`;}
