// ═══════════════════════════════════════════════════
// SITE SEARCH (teacher + assistant only)
// A small round button beside every page title (and in the phone menu) that stretches open into the search bar. Ctrl/⌘ + K or "/" opens it too.
// Works on data already loaded in the browser, so it makes no extra server calls.
// ═══════════════════════════════════════════════════
// students: name (start of any word), ID, student phone or parent phone ──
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
function sqMark(name,q){ // highlight the typed letters at the start of each matching word
  const ws=sqNorm(q).split(' ').filter(Boolean);
  return String(name||'').split(/\s+/).map(n=>{const w=ws.filter(x=>sqNorm(n).startsWith(x)).sort((a,b)=>b.length-a.length)[0];
    return w?'<mark>'+esc(n.slice(0,w.length))+'</mark>'+esc(n.slice(w.length)):esc(n);}).join(' ');
}

const GS_ICON='<svg class="gs-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg>';
let gsItems=[], gsSel=0, gsSeen=new Set(), gsFrom=null;
function gsStaff(){return CR==='teacher'||CR==='assistant';}
function gsHit(q,...txt){ // every typed word starts a word of the text (or 3+ letters appear anywhere)
  const t=sqNorm(txt.filter(Boolean).join(' ')), w=t.split(/[^\p{L}\p{N}]+/u);
  return sqNorm(q).split(' ').every(x=>w.some(y=>y.startsWith(x))||(x.length>=3&&t.includes(x)));
}
function gsPages(){
  return [...document.querySelectorAll('.sb .sbi:not(.s-only)')].filter(e=>e.style.display!=='none').map(e=>({k:'p:'+e.dataset.p,t:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),
    ic:e.querySelector('svg').outerHTML,go:()=>navTo(e.dataset.p)}));
}
function gsActions(){
  const plus='<b>+</b>', a=[{k:'a:stu',t:'Add student',ic:plus,go:()=>{navTo('students');openAddStudent();}},{k:'a:ses',t:'Add session',ic:plus,go:()=>{navTo('schedule');openAddSess();}}];
  if(CR==='teacher'&&!moneyLocked())a.push({k:'a:pay',t:'Record payment',ic:plus,go:()=>{navTo('payments-admin');openPayModal();}});
  a.push({k:'a:th',t:'Switch light / dark mode',ic:'<b>◐</b>',go:()=>toggleTheme()});
  return a;
}
function gsFind(q){
  if(!q)return [['Go to',gsPages()],['Quick actions',gsActions()]];
  const today=ymd(new Date());
  const stu=findStu(q).slice(0,8).map(s=>({k:'s:'+s.id,h:sqMark(s.name,q),ic:`<b>${esc(init2(s.name))}</b>`,stu:s.id,
    sub:[esc(s.id),esc(s.phone||''),s.classId?`<i style="background:${gColour(s.classId)}"></i>`+esc(clsName(s.classId)):'',s.past?'Past student':''].filter(Boolean).join(' · '),go:()=>openStuView(s.id)}));
  const num=/^\d{1,2}$/.test(q)?+q:0;
  const les=LESSONS.filter(l=>num?l.n===num:gsHit(q,l.title,'lesson '+l.n)).slice(0,5).map(l=>({k:'l:'+l.n,t:l.title,sub:'Lesson '+l.n,ic:`<b>${l.n}</b>`,go:()=>{
    openL=l.n; filt('all',document.querySelector('#cf .ftab')); navTo('curriculum');
    requestAnimationFrame(()=>{const r=document.querySelectorAll('#curr-list .lrow')[LESSONS.indexOf(l)];if(r)r.scrollIntoView({block:'center'});});}}));
  const grp=classes.filter(c=>gsHit(q,c.name)).slice(0,4).map(c=>({k:'g:'+c.id,t:c.name,sub:gMembers(c.id).length+' students',ic:`<i style="background:${gColour(c.id)}"></i>`,go:()=>{selGroup=c.id;navTo('groups');}}));
  const ses=num?[]:sessions.filter(s=>s.date&&gsHit(q,s.title,clsName(s.classId),rFull(s.date,'en')))
    .sort((a,b)=>(a.date<today)-(b.date<today)||(a.date<today?b.date.localeCompare(a.date):a.date.localeCompare(b.date))).slice(0,4)
    .map(s=>({k:'e:'+s.id,t:s.title||'Session',sub:[rFull(s.date,'en'),esc(s.time||''),esc(clsName(s.classId))].filter(Boolean).join(' · '),ic:`<b>${+s.date.slice(8,10)}</b>`,
      go:()=>{if(s.date<today)openSessRecords(null,s.id);else{openSess=s.id;navTo('schedule');}}}));
  const quz=QUIZZES.filter(z=>gsHit(q,gq(z.id).title||z.def)).slice(0,3).map(z=>({k:'q:'+z.id,t:gq(z.id).title||z.def,sub:'Quiz · after lesson '+z.after,ic:'<b>?</b>',go:()=>navTo('quizzes')}));
  return [['Students',stu],['Pages',gsPages().filter(p=>gsHit(q,p.t))],['Groups',grp],['Lessons',les],['Sessions',ses],['Quizzes',quz],['Quick actions',gsActions().filter(p=>gsHit(q,p.t))]];
}
function gsRender(){
  const inp=document.getElementById('gs-in'), q=inp.value.trim(), out=document.getElementById('gs-out');
  document.getElementById('gs-ov').classList.toggle('typed',!!inp.value);
  document.getElementById('gs-x').setAttribute('aria-label',inp.value?'Clear search':'Close search');
  const secs=gsFind(q).filter(x=>x[1].length), seen=new Set(); gsItems=[]; gsSel=0; let d=0;
  out.classList.toggle('gs-home',!q);
  out.innerHTML=secs.map(([h,a])=>`<div class="gs-h">${h}</div><div class="gs-sec">`+a.map(r=>{const i=gsItems.push(r)-1; seen.add(r.k);
    return `<div class="gs-r${gsSeen.has(r.k)?'':' gs-new'}" role="option" id="gs-r${i}" style="--d:${gsSeen.has(r.k)?0:Math.min(d++,9)*28}ms" onclick="gsGo(${i})" onmousemove="gsMove(${i})">
      <span class="gs-av">${r.ic}</span><span class="gs-tx"><span class="gs-t">${r.h||esc(r.t)}</span>${r.sub?`<span class="gs-s">${r.sub}</span>`:''}</span>
      ${r.stu!=null?`<button class="btn bsm gs-dl" onclick="event.stopPropagation();quickReport('${esc(r.stu)}',this)">⬇ Report</button>`:''}</div>`;}).join('')+'</div>').join('')
    ||`<div class="empty">Nothing matches “${esc(q)}”</div>`;
  gsSeen=seen; out.scrollTop=0;
  document.getElementById('gs-opt').hidden=!(q&&gsItems.some(r=>r.stu!=null));
  gsMove(0);
}
function gsMove(i,scroll){
  const o=document.querySelector('.gs-r.on'); if(o){o.classList.remove('on');o.setAttribute('aria-selected','false');}
  gsSel=i; const e=document.getElementById('gs-r'+i), inp=document.getElementById('gs-in'); if(!e){inp.removeAttribute('aria-activedescendant');return;}
  e.classList.add('on'); e.setAttribute('aria-selected','true'); inp.setAttribute('aria-activedescendant',e.id); if(scroll)e.scrollIntoView({block:'nearest'});
}
function gsGo(i){const r=gsItems[i];if(!r)return;closeSearch(true);r.go();}
function gsKey(e){
  if(e.key==='Tab'||e.target.id!=='gs-in')return;
  const n=gsItems.length;
  if(e.key==='ArrowDown'&&n){e.preventDefault();gsMove((gsSel+1)%n,true);}
  else if(e.key==='ArrowUp'&&n){e.preventDefault();gsMove((gsSel-1+n)%n,true);}
  else if(e.key==='Enter'&&!e.isComposing){e.preventDefault();gsGo(gsSel);}
}
function gsClear(){const i=document.getElementById('gs-in');if(!i.value){closeSearch();return;}i.value='';gsRender();i.focus();}
const GS_EASE='cubic-bezier(.22,1,.36,1)';
let gsAnim=null, gsW=0;
function gsCalm(){return matchMedia('(prefers-reduced-motion:reduce)').matches||!document.body.animate;}
function gsPlace(r){return {left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'};}
function gsRect(el){if(!el||!el.offsetParent)return null;const r=el.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?r:null;}
function gsTarget(r){ // the open bar keeps the button's left edge, so it pops out to the right
  const vw=document.documentElement.clientWidth, h=54;
  if(vw<=768)return {left:12,top:12,width:vw-24,height:h};
  const w=Math.min(600,vw-48);
  return r?{left:Math.max(24,Math.min(r.left,vw-24-w)),top:Math.max(16,Math.min(r.top+(r.height-h)/2,innerHeight*.25)),width:w,height:h}:{left:(vw-w)/2,top:innerHeight*.09,width:w,height:h};
}
function openSearch(from){
  if(!gsStaff())return;
  const ov=document.getElementById('gs-ov'), pill=ov.querySelector('.gs-pill'), pan=ov.querySelector('.gs-panel'), inp=document.getElementById('gs-in');
  if(ov.classList.contains('open')&&!ov.classList.contains('shut'))return;
  if(gsAnim){gsAnim.onfinish=null;gsAnim.cancel();gsAnim=null;}
  if(gsFrom){gsFrom.classList.remove('gs-hid');gsDrop();}
  gsFrom=from||null; const f=gsRect(from), t=gsTarget(f); closeMobSb();
  document.getElementById('gs-opt').innerHTML=`<span>Report</span><select aria-label="Report period" onchange="RP.days=+this.value">${RP_PERIODS.map(([v,l])=>`<option value="${v}" ${RP.days===v?'selected':''}>${l}</option>`).join('')}</select>
    <select aria-label="Report language" onchange="RP.lang=this.value"><option value="en" ${RP.lang==='en'?'selected':''}>English</option><option value="ar" ${RP.lang==='ar'?'selected':''}>العربية</option></select>`;
  inp.value=''; gsSeen=new Set(); ov.classList.remove('shut'); ov.classList.add('open');
  Object.assign(pill.style,gsPlace(t)); Object.assign(pan.style,{left:t.left+'px',top:t.top+t.height+10+'px',width:t.width+'px'}); ov.style.setProperty('--gst',t.top+t.height+22+'px');
  gsW=ov.offsetWidth; gsFit(); gsRender(); inp.focus({preventScroll:true}); // same tap, so phones open the keyboard
  if(from){from.classList.add('gs-hid');const h=from.closest('.ph');if(h)h.classList.add('gs-lift');} // the page title rises out of the way
  if(!gsCalm()){
    const s=f||{left:t.left+t.width/2-27,top:t.top,width:54,height:54};
    const vw=document.documentElement.clientWidth, over=Math.min(t.width*1.045,vw-t.left-4); // a small overshoot, then it settles
    gsAnim=pill.animate([
      {...gsPlace(s),easing:'cubic-bezier(.4,0,.6,1)'},
      {...gsPlace({left:s.left+3,top:s.top+3,width:s.height-6,height:s.height-6}),offset:.13,easing:'cubic-bezier(.2,.8,.25,1)'},
      {...gsPlace({left:t.left,top:t.top,width:over,height:t.height}),offset:.68,easing:'cubic-bezier(.45,0,.35,1)'},
      gsPlace(t)],{duration:760});
  }
}
function gsDrop(){document.querySelectorAll('.gs-lift').forEach(e=>e.classList.remove('gs-lift'));}
function closeSearch(fast){ // shrinks back into the round button; fast = a result was picked
  const ov=document.getElementById('gs-ov'); if(!ov||!ov.classList.contains('open')||ov.classList.contains('shut'))return;
  const pill=ov.querySelector('.gs-pill'), from=gsFrom, now=pill.getBoundingClientRect(), to=fast===true?null:gsRect(from);
  if(gsAnim){gsAnim.onfinish=null;gsAnim.cancel();gsAnim=null;}
  document.getElementById('gs-in').blur(); ov.classList.add('shut'); gsDrop();
  const done=()=>{gsAnim=null;ov.classList.remove('open','shut');if(from){from.classList.remove('gs-hid');if(to)from.focus({preventScroll:true});}};
  if(!to||gsCalm()){done();return;}
  gsAnim=pill.animate([gsPlace(now),gsPlace({left:to.left,top:to.top,width:to.height,height:to.height})],{duration:460,easing:GS_EASE,fill:'forwards'});
  gsAnim.onfinish=()=>{const a=gsAnim;done();if(a)a.cancel();};
}
function gsFit(){const ov=document.getElementById('gs-ov'),v=window.visualViewport;if(ov&&ov.classList.contains('open')&&v)ov.style.setProperty('--gsh',v.height+'px');} // stay above the phone keyboard
function buildSearch(){
  document.querySelectorAll('.gs-bar').forEach(e=>e.remove()); if(!gsStaff())return;
  const key=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K';
  const bar=()=>{const b=document.createElement('button');b.type='button';b.className='gs-bar';b.setAttribute('aria-label','Search the site');b.onclick=()=>openSearch(b);
    b.innerHTML=`<span class="gs-in">${GS_ICON}<span class="gs-lb">Search <kbd>${key}</kbd></span></span>`;return b;};
  document.querySelectorAll('.main .page[id]').forEach(p=>{const h=p.querySelector(':scope>.ph');if(h&&!p.dataset.role)h.append(bar());});
  document.querySelector('.sb-brand').append(bar());
  if(document.getElementById('gs-ov'))return;
  const ov=document.createElement('div'); ov.id='gs-ov'; ov.onkeydown=gsKey; ov.onclick=e=>{if(e.target===ov)closeSearch();};
  ov.innerHTML=`<div role="dialog" aria-modal="true" aria-label="Search">
    <div class="gs-pill"><div class="gs-in"><i class="gs-shine" aria-hidden="true"></i>${GS_ICON}<div class="gs-fld"><span class="gs-ph" aria-hidden="true">Search <span class="gs-roll"><span><i>students</i><i>lessons</i><i>groups</i><i>sessions</i><i>students</i></span></span></span>
      <input type="text" id="gs-in" role="combobox" aria-expanded="true" aria-controls="gs-out" aria-label="Search by name, ID, phone or lesson" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" oninput="gsRender()"></div>
      <button type="button" id="gs-x" onclick="gsClear()" aria-label="Close search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>
    <div class="gs-panel"><div id="gs-opt" hidden></div><div id="gs-out" role="listbox" aria-label="Results"></div></div></div>`;
  document.body.append(ov);
  if(window.visualViewport)visualViewport.addEventListener('resize',gsFit);
  addEventListener('resize',()=>{if(ov.classList.contains('open')&&ov.offsetWidth!==gsW)closeSearch(true);gsW=ov.offsetWidth||gsW;});
  document.addEventListener('keydown',e=>{
    if(!gsStaff())return;
    if(e.key==='Escape'){closeSearch();return;} // here, not on the box: focus is lost while a report is being made
    const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.code==='KeyK'||(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('.ovl.open'))){
      e.preventDefault();openSearch([...document.querySelectorAll('.page.active .gs-bar')][0]);}
  });
}
if(typeof CR!=='undefined'&&CR)buildSearch(); // signed in before this file finished loading
