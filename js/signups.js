// ═══════════════════════════════════════════════════
// NEW SIGN-UPS (from the public /join page) — staff only, shown on top of the Students page
// ═══════════════════════════════════════════════════
let signups=[], _suFrom=null; // _suFrom: sign-up being turned into a student
function _suStaff(){return CR==='teacher'||CR==='assistant';}
async function loadSignups(){
  if(!TOKEN||!_suStaff()){signups=[];return;}
  const {data,error}=await rpc('signup_list',{p_token:TOKEN});
  if(error){console.warn('signup_list:',error.message);return;}
  signups=data||[]; renderSignups();
}
function joinUrl(){return location.origin+'/join';}
function _suSat(d){const x=SAT_DATES.find(y=>y.d===d);return x?x.l:(d||'');}
function updSuBadge(){const b=document.getElementById('su-badge');if(!b)return;const n=_suStaff()?signups.filter(x=>x.status==='new').length:0;b.textContent=n;b.style.display=n?'':'none';}
function renderSignups(){
  updSuBadge();
  const el=document.getElementById('signups-box'); if(!el||!_suStaff())return;
  const open=signups.filter(x=>x.status!=='added'), added=signups.length-open.length, nNew=signups.filter(x=>x.status==='new').length;
  el.innerHTML=`<div class="card cp su">
    <div class="su-h"><div><span class="st">New sign-ups</span>${nNew?` <span class="bge br">${nNew} new</span>`:''}<div class="su-s">From your sign-up page${added?` · ${added} already added as student${added!==1?'s':''}`:''}</div></div>
      <button class="btn bsm" onclick="copyJoin()">Copy page link</button></div>
    ${open.length?open.map(x=>`<div class="su-r">
      <div class="su-i"><div class="su-n"><b dir="auto">${esc(x.name)}</b><span class="bge ${x.status==='new'?'bgold':'bgray'}">${x.status==='new'?'New':'Contacted'}</span></div>
        <div class="su-s">G${esc(x.grade)}${x.sat_date?' · '+esc(_suSat(x.sat_date)):''} · ${x.who==='parent'?'Parent':'Student'} <span dir="ltr">+${esc(x.phone)}</span>${x.before==='yes'?' · Took the SAT before':x.before==='no'?' · First SAT':''} · ${esc(ago(x.created_at))}</div></div>
      <div class="su-b"><button class="btn bsm bw" onclick="suWhats('${x.id}')">WhatsApp</button><button class="btn bsm" onclick="suAdd('${x.id}')">Add as student</button><button class="btn bsm bd" onclick="suDel('${x.id}')" aria-label="Delete sign-up">Delete</button></div>
    </div>`).join(''):'<div class="su-s" style="padding-top:10px">No one is waiting. New sign-ups appear here by themselves.</div>'}</div>`;
}
async function suSet(id,status){
  const {error}=await rpc('signup_set',{p_token:TOKEN,p_id:id,p_status:status});
  if(error){toast2('Could not save. Please try again');return false;}
  if(status==='delete')signups=signups.filter(x=>x.id!==id); else{const x=signups.find(y=>y.id===id);if(x)x.status=status;}
  renderSignups(); return true;
}
function suWhats(id){
  const x=signups.find(y=>y.id===id); if(!x)return;
  const sat=_suSat(x.sat_date), en=x.lang==='en';
  const msg=en?`Hello 👋\nThis is Eng. Mohamed Zayed. Thank you for signing up ${x.name} for the ${sat} SAT Math group.`
    :`أهلًا بحضرتك 👋\nمع حضرتك م. محمد زايد. شكرًا لتسجيل ${x.name} في مجموعة SAT Math لامتحان ${sat}.`;
  window.open('https://wa.me/'+x.phone+'?text='+encodeURIComponent(msg),'_blank','noopener');
  if(x.status==='new')suSet(id,'contacted');
}
function suAdd(id){
  const x=signups.find(y=>y.id===id); if(!x)return;
  openAddStudent(); _suFrom=id;
  const set=(k,v)=>{document.getElementById(k).value=v;};
  set('st-name',x.name); set('st-grade',x.grade);
  set(x.who==='parent'?'st-pphone':'st-phone','+'+x.phone);
  if(SAT_DATES.some(y=>y.d===x.sat_date))set('st-sat',x.sat_date);
}
function suDel(id){const x=signups.find(y=>y.id===id);if(x&&confirm('Delete the sign-up of '+x.name+'? This cannot be undone.'))suSet(id,'delete');}
function copyJoin(){const u=joinUrl();(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast2('Link copied: '+u)).catch(()=>prompt('Copy this link:',u));}
