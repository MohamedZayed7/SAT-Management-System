// STUDENT — MY SCHEDULE
// ═══════════════════════════════════════════════════
// Lesson shown for a submitted payment: the teacher may have changed it after approval.
function payReqLesson(r){const p=payments.find(x=>x.requestId===r.id);return +(p?p.lesson:r.lesson)||0;}
function renderMySchedule(){
  const el=document.getElementById('my-sch-content'); if(!el) return;
  const myGrp=CU.group||'online';
  const today=new Date(); today.setHours(0,0,0,0);
  const mySess=sessionsFor(CU).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const upcoming=mySess.filter(s=>{try{return new Date(s.date)>=today}catch(e){return true;}});
  const past=mySess.filter(s=>{try{return new Date(s.date)<today}catch(e){return false;}});
  let html=`<div class="sh"><div class="st">Upcoming sessions</div></div>`;
  if(!upcoming.length) html+='<div class="empty">No upcoming sessions scheduled</div>';
  upcoming.forEach(s=>{
    const paid=canAccessSess(CU.id,s);
    const d=new Date(s.date); const day=isNaN(d.getTime())?'?':d.getDate(); const mon=isNaN(d.getTime())?'':d.toLocaleString('en-GB',{month:'short'});
    const tc=s.type==='lesson'?'var(--blue)':s.type==='review'?'var(--amber)':s.type==='quiz'?'var(--purple)':'var(--green)';
    const tl=s.type==='lesson'?'Session 1 — New lesson':s.type==='review'?'Session 2 — HW review + next lesson':s.type==='quiz'?'Quiz':'Full exam';
    html+=`<div class="card" style="margin-bottom:10px;border-left:3px solid ${paid?tc:'var(--red)'}">
      <div style="display:flex;align-items:flex-start;gap:14px;padding:14px 16px">
        <div style="text-align:center;min-width:44px"><div style="font-size:20px;font-weight:700;color:var(--white)">${day}</div><div style="font-size:11px;color:var(--text3)">${mon}</div></div>
        <div style="flex:1">
          <div style="font-size:13px;font-weight:600">${esc(s.title)}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:3px">${esc(s.time||'')} · <span style="color:${tc}">${tl}</span></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
          ${studentZoomBtn(s,paid)}
          ${!paid?`<span class="bge br">Payment required</span>
            <button class="btn bxs bamb" onclick="navTo('my-payments')">Pay now</button>`:''}
          ${paid&&s.rec?`<a href="${esc(s.rec)}" target="_blank"><button class="btn bxs">Recording</button></a>${s.recPass?`<span style="font-size:11px;color:var(--text3)">Passcode <code class="xcode">${esc(s.recPass)}</code></span>`:''}`:''}
        </div>
      </div>
    </div>`;
  });
  if(past.length){
    html+=`<hr class="d"><div class="sh"><div class="st" style="color:var(--text3)">Past sessions</div></div>`;
    past.slice(-8).reverse().forEach(s=>{
      const paid=canAccessSess(CU.id,s)||!!s.rec; // the server only sends a recording this student may watch
      html+=`<div class="card cp" style="margin-bottom:8px;opacity:.75;display:flex;align-items:center;gap:10px">
        <span class="bge bgray">${esc(s.date||'')}</span>
        <span style="font-size:13px;flex:1">${esc(s.title)}</span>
        ${paid&&s.rec?`${s.recPass?`<code class="xcode" title="Recording passcode" onclick='copyTxt(${JSON.stringify(s.recPass).replace(/'/g,"&#39;")})'>${esc(s.recPass)}</code>`:''}<a href="${esc(s.rec)}" target="_blank"><button class="btn bxs">Recording</button></a>`:
          !paid?'<span class="bge br" style="font-size:11px">Locked</span>':
          '<span class="bge bgray" style="font-size:11px">No recording</span>'}
      </div>`;
    });
  }
  // Attendance summary
 html+=`<hr class="d"><div class="st" style="margin-bottom:12px">My attendance</div>`;
  html+=visibleLessons().map(l=>{
    const att=CU.attendance&&CU.attendance[l.n];
    const paid=isPaid(CU.id,l.n)||lessonGranted(l.n); const open=lessonOpen(l.n);
    return`<div style="display:flex;align-items:center;gap:7px;padding:5px 0;border-bottom:1px solid var(--border)">
      <span class="bge ${DI[l.d]?.c||'bgray'}" style="font-size:11px;min-width:24px;justify-content:center">L${l.n}</span>
      <span style="font-size:12px;flex:1;color:var(--text)">${esc(l.title)}</span>
      <span class="bge ${att?'bgr':'bgray'}">${att?'Attended':open?'Not yet':'Upcoming'}</span>
      ${open&&!paid?'<span class="bge br" style="font-size:11px">🔒 Locked</span>':''}
    </div>`;}).join('');
  el.innerHTML=html;
}

// ═══════════════════════════════════════════════════
// STUDENT — MY SCORES
// ═══════════════════════════════════════════════════
function renderMyScores(){
  const el=document.getElementById('my-scores-content'); if(!el) return;
  const sid=CU.id;
  const HW=myHomework();
  let html=`<div class="stats3" style="margin-bottom:18px">
    <div class="stat"><div class="sv" style="color:var(--accent)">${HW.avg==null?'—':HW.avg}</div><div class="sl">Homework average %</div><div class="sn">${HW.rows.length} homework${HW.rows.length!==1?'s':''} marked</div></div></div>
  <div class="st" style="margin-bottom:12px">Homework marks</div>
  <div class="card" style="margin-bottom:18px"><table class="tbl"><thead><tr><th>Date</th><th>Lesson</th><th>Mark</th><th>%</th></tr></thead><tbody>
  ${HW.rows.length?HW.rows.slice().reverse().map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.title)}</td><td>${r.score} / ${r.max}</td><td style="color:var(--accent)">${Math.round(r.score/r.max*100)}%</td></tr>`).join(''):'<tr><td colspan="4" style="color:var(--text3)">No homework marks yet</td></tr>'}
  </tbody></table></div>`;
  // Quizzes
  html+=`<div class="st" style="margin-bottom:12px">Quiz results</div>
  <div class="card" style="margin-bottom:18px"><table class="tbl"><thead><tr><th>Quiz</th><th>Score</th><th>Max</th><th>%</th><th>Note</th></tr></thead><tbody>`;
  visibleQuizzes().forEach(q=>{
    const qd=gq(q.id);const sc=(qd.scores&&qd.scores[sid])||{};
    const raw=sc.score!==undefined&&sc.score!==''?+sc.score:null;
    const pct=raw!==null?Math.round(raw/(qd.max||10)*100):null;
    html+=`<tr>
      <td style="font-weight:500">${esc(qd.title||q.def)}</td>
      <td>${raw!==null?raw:'—'}</td><td>${qd.max||10}</td>
      <td style="color:${pct===null?'var(--text3)':pct>=70?'var(--green)':'var(--red)'}">${pct!==null?pct+'%':'—'}</td>
      <td style="color:var(--text2)">${esc(sc.note||'')}</td>
    </tr>`;
  });
  html+=`</tbody></table></div>`;
  el.innerHTML=html;
}

// ═══════════════════════════════════════════════════
// STUDENT — MY PAYMENTS (fee info + screenshot upload)
// ═══════════════════════════════════════════════════
// Students must say which lesson they are paying for. Only the teacher can record a "General" payment.
function payLessonOpts(){
  const ls=visibleLessons().filter(l=>lessonAllowed(l.n));
  return '<option value="">Choose the lesson</option>'+ls.map(l=>`<option value="${+l.n}">Lesson ${+l.n}: ${esc(String(l.title||'').trim())}</option>`).join('');
}
function renderMyPayments(){
  const el=document.getElementById('my-payments-content'); if(!el) return;
  const sid=CU.id;
  const fee=+(CU.fee)||0;
  const sessFee=settings.sessFee;
  // Show fee info but NOT the amount paid
  let html=`
  <div class="card cp" style="margin-bottom:18px">
    <div class="st" style="margin-bottom:14px">Your student ID</div>
    <div class="sid-badge"><span class="sid-label">ID</span>${esc(CU.id)}</div>
    <div style="margin-top:12px;font-size:12px;color:var(--text2)">Use this ID as your reference when making a payment transfer.</div>
  </div>

  <div class="card cp" style="margin-bottom:18px">
    <div class="st" style="margin-bottom:14px">Fee information</div>
    ${(myRate||sessFee)?`<div style="margin-bottom:8px"><div style="font-size:12px;color:var(--text3)">Your price per session</div><div class="sv" style="color:var(--accent)">${esc(myRate||sessFee)}</div><div style="font-size:11px;color:var(--text3)">EGP</div></div>`:''}
    ${fee?`<div style="margin-bottom:8px;font-size:13px;color:var(--text)">Your course total: <strong style="color:var(--white)">${fee.toLocaleString()} EGP</strong></div>`:''}
    ${settings.payInstr?`<div style="font-size:12px;color:var(--text2);line-height:1.6;margin-top:10px;padding:10px 12px;background:var(--card2);border-radius:var(--r)">${esc(settings.payInstr)}</div>`:''}
    <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">
      ${settings.instapay?`<div style="font-size:13px;font-weight:600;color:var(--white)">Instapay: <span style="color:var(--gold)">${esc(settings.instapay)}</span></div>`:''}
      ${settings.w1?`<div style="font-size:13px;color:var(--text)">${esc(settings.w1)}</div>`:''}
      ${settings.w2?`<div style="font-size:13px;color:var(--text)">${esc(settings.w2)}</div>`:''}
    </div>
  </div>

  <div class="card cp" style="margin-bottom:18px">
    <div class="st" style="margin-bottom:6px">Upload payment screenshot</div>
    <div style="font-size:12px;color:var(--text3);margin-bottom:14px">After transferring, upload a screenshot here. Your teacher will review and grant access.</div>
    <div class="fg2">
      <div class="fg"><label class="fl">Amount paid (EGP) *</label><input type="number" id="up-amt" min="0" placeholder="0" value="${esc(myRate||'')}"></div>
      <div class="fg"><label class="fl">Payment method *</label>
        <select id="up-method">
          <option value="instapay">Instapay</option>
          <option value="vodafone">Vodafone Cash</option>
          <option value="orange">Orange Cash</option>
          <option value="etisalat">Etisalat Cash</option>
          <option value="other">Other</option>
        </select></div>
    </div>
    <div class="fg"><label class="fl" for="up-lesson">Which lesson are you paying for? *</label><select id="up-lesson">${payLessonOpts()}</select></div>
    <div class="fg"><label class="fl">Note (optional)</label><input type="text" id="up-note" placeholder="Transaction reference number..."></div>
    <div class="fg">
      <label class="fl">Payment screenshot *</label>
      <div class="upload-zone" onclick="document.getElementById('up-file').click()">
        <input type="file" id="up-file" accept="image/*" onchange="previewUpload(this)">
        <div id="up-placeholder">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" style="margin:0 auto 8px;display:block;opacity:.4"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <div style="font-size:13px;color:var(--text2)">Click to upload screenshot</div>
          <div style="font-size:11px;color:var(--text3);margin-top:4px">JPG, PNG supported</div>
        </div>
        <img id="up-preview" class="upload-thumb" style="display:none" alt="Preview">
      </div>
    </div>
    <button class="btn bw" id="up-submit" onclick="submitPayRequest()">Submit payment for review</button>
  </div>
  <div id="my-pay-list"></div>`;
  el.innerHTML=html;
  renderMyPaymentsList();
}

function renderMyPaymentsList(){
  const el=document.getElementById('my-pay-list'); if(!el||!CU) return;
  let html='';
  const myReqs=payRequests.filter(r=>r.studentId===CU.id);
  if(myReqs.length){
    html+=`<div class="st" style="margin-bottom:12px">My submitted payments</div>
    <div class="card"><table class="tbl"><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Lesson</th><th>Status</th></tr></thead><tbody>
    ${myReqs.slice().reverse().map(r=>`<tr>
      <td>${r.date||'—'}</td>
      <td>${(+r.amount||0).toLocaleString()} EGP</td>
      <td>${esc(r.method||'—')}</td>
      <td>${r.extraId?'Extra: '+esc((extras.find(x=>x.id===r.extraId)||{}).title||'—'):payReqLesson(r)?'Lesson '+payReqLesson(r):'General'}</td>
      <td style="color:${r.status==='approved'?'var(--green)':r.status==='rejected'?'var(--red)':'var(--amber)'}; font-weight:600">${r.status==='approved'?'Approved':r.status==='rejected'?'Rejected':'Pending review'}</td>
    </tr>`).join('')}
    </tbody></table></div>`;
  }
  el.innerHTML=html;
}

function previewUpload(inp){
  const file=inp.files[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=e=>{
    const prev=document.getElementById('up-preview');
    const ph=document.getElementById('up-placeholder');
    prev.src=e.target.result; prev.style.display='block'; ph.style.display='none';
  };
  reader.readAsDataURL(file);
}

let _submitting=false;
async function submitPayRequest(){
  if(_submitting) return;
  const amt=document.getElementById('up-amt').value;
  const method=document.getElementById('up-method').value;
  const lesson=+document.getElementById('up-lesson').value||0;
  const note=document.getElementById('up-note').value.trim();
  const file=document.getElementById('up-file').files[0];
  if(!amt||+amt<=0){toast2('Amount required');return;}
  if(!lesson){toast2('Please choose the lesson you are paying for');return;}
  if(!file){toast2('Please upload a payment screenshot');return;}
  if(!DB_READY){toast2('Not connected — please refresh and try again');return;}

  const btn=document.getElementById('up-submit');
  _submitting=true; if(btn){btn.disabled=true;btn.textContent='Uploading...';}
  try{
    const id='r'+Date.now()+Math.random().toString(36).slice(2,6);
    const img=await compressImage(file);
    if(img.length>4000000){toast2('Screenshot is too large. Please crop it and try again.');return;}
    const extraId='';
    const ins=await rpc('pr_submit',{p_token:TOKEN,p_id:id,p_amount:+amt,p_method:method,p_lesson:lesson,p_note:note,p_image:img,p_extra:extraId||null});
    if(ins.error){toast2('Not submitted: '+ins.error.message+'. Please try again.');return;}
    upsertLocalPR(ins.data);
    toast2('Screenshot submitted! Your teacher will review it shortly.');
    renderMyPayments(); updateDots();
  } catch(e){
    toast2('Something went wrong. Please try again.'); console.warn(e);
  } finally {
    _submitting=false;
    const b=document.getElementById('up-submit'); if(b){b.disabled=false;b.textContent='Submit payment for review';}
  }
}

// ═══════════════════════════════════════════════════
// STUDENT PASSWORD CHANGE
// ═══════════════════════════════════════════════════
async function changeStuPwd(){
  const cur=document.getElementById('sp-cur').value;
  const nw=document.getElementById('sp-new').value;
  const cf=document.getElementById('sp-cf').value;
  if(!nw||nw.length<6){toast2('New password must be at least 6 characters');return;}
  if(nw!==cf){toast2('Passwords do not match');return;}
  const {data,error}=await rpc('change_password',{p_token:TOKEN,p_current:cur,p_new:nw});
  if(error){toast2('Could not update password. Try again.');return;}
  if(data&&data.error==='wrong_current'){toast2('Incorrect current password');return;}
  if(data&&data.error){toast2('New password must be at least 6 characters');return;}
  toast2('Password updated successfully');
  ['sp-cur','sp-new','sp-cf'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
  document.getElementById('sp-str').style.width='0';
}

// ═══════════════════════════════════════════════════
