// ═══════════════════════════════════════════════════
// "FROM MR. ZAYED" BOX: teacher messages + important SAT news
// ═══════════════════════════════════════════════════
// Saved in app_data key 'announcements' (staff only). The server (app_load / parent_view)
// sends students and parents only items for everyone or their own group, and drops items
// whose 'until' date has passed.
// Item: {id, kind:'msg'|'news', text, title, body, link, to:'all'|classId, pin, imp, until:'YYYY-MM-DD', at:ISO}
let announcements=[];
const NEWS_MAX=3;               // at most 3 news items show at once
let _nwTab=null, _nwEdit=null;  // current tab, id being edited (teacher)

// Arabic for the box's labels on student pages (js/i18n-student.js translates the screen live)
if(typeof STU_AR==='object'){
  Object.assign(STU_AR,{'✉️ Messages':'✉️ رسائل','📢 SAT News':'📢 أخبار السات','📌 Pinned':'📌 مثبتة','Important':'مهم','Deadline':'موعد','Read more':'اقرأ المزيد','Today':'اليوم','Yesterday':'أمس','From your teacher':'رسائل المدرس'});
  if(Array.isArray(STU_AR_RX))STU_AR_RX.unshift([/^From Mr\. (.+)$/,()=>'رسائل المدرس'],[/^Until (.+)$/,m=>'حتى '+m[1]]);
}

function _nwToday(){try{return new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});}catch(e){return new Date().toISOString().slice(0,10);}}
function _nwLive(a){return !a.until||a.until>=_nwToday();}
function _nwSort(a,b){return (b.pin?1:0)-(a.pin?1:0)||(b.imp?1:0)-(a.imp?1:0)||String(b.at||'').localeCompare(String(a.at||''));}
function nwItems(list,kind,all){
  const r=(list||[]).filter(a=>a&&(a.kind||'msg')===kind&&(all||_nwLive(a))).sort(_nwSort);
  return kind==='news'&&!all?r.slice(0,NEWS_MAX):r;
}
function _nwLink(u){u=String(u||'').trim();return /^https?:\/\/\S+$/i.test(u)?u:'';}
function _nwWhen(at,ar){
  if(!at)return '';const d=new Date(at);if(isNaN(d))return '';
  const day=x=>x.toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
  const t=day(new Date()),y=day(new Date(Date.now()-864e5)),k=day(d);
  if(k===t)return ar?'اليوم':'Today'; if(k===y)return ar?'أمس':'Yesterday';
  return d.toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'short',timeZone:'Africa/Cairo'});
}
function _nwUntil(u,ar){if(!u)return '';try{return new Date(u+'T12:00').toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'short'});}catch(e){return u;}}
function nwTitle(ar){
  if(ar)return 'رسائل المدرس';
  const n=String((getBrand()||{}).name||'').trim().split(/\s+/).pop();
  return n?'From Mr. '+n:'From your teacher';
}
// "new since you last looked" counter per tab (kept on this device only)
function _nwSeenKey(k){return 'nw_seen_'+k+'_'+((CU&&CU.id)||(typeof pCur==='function'&&pCur()&&pCur().id)||'');}
function _nwUnseen(items,k){const s=_lsGet(_nwSeenKey(k),'');return items.filter(a=>String(a.at||'')>s).length;}
function _nwMarkSeen(items,k){const m=items.reduce((x,a)=>String(a.at||'')>x?String(a.at||''):x,'');if(m&&m>_lsGet(_nwSeenKey(k),''))_lsSet(_nwSeenKey(k),m);}

function _nwItemHtml(a,ar,i){
  const st=`style="animation-delay:${Math.min(i,5)*45}ms"`;
  if((a.kind||'msg')==='msg')return `<div class="nw-i" ${st}><div class="nw-top">${a.pin?`<span class="bge nw-pin">📌 ${ar?'مثبتة':'Pinned'}</span>`:''}<span class="nw-d">${esc(_nwWhen(a.at,ar))}</span></div>
    <div class="nw-m" data-no-tr dir="auto">${esc(a.text||'')}</div></div>`;
  const l=_nwLink(a.link);
  return `<div class="nw-i" ${st}><div class="nw-top"><span class="bge ${a.imp?'nw-imp':'nw-dl'}">${a.imp?(ar?'مهم':'Important'):(ar?'موعد':'Deadline')}</span>${a.until?`<span class="nw-d">${ar?'حتى':'Until'} ${esc(_nwUntil(a.until,ar))}</span>`:''}</div>
    <div class="nw-t" data-no-tr dir="auto">${esc(a.title||'')}</div>${a.body?`<div class="nw-b" data-no-tr dir="auto">${esc(a.body)}</div>`:''}
    ${l?`<a class="nw-l" href="${esc(l)}" target="_blank" rel="noopener noreferrer">${ar?'اقرأ المزيد':'Read more'} <span aria-hidden="true">${ar?'←':'→'}</span></a>`:''}</div>`;
}
function _nwTabsHtml(id,tab,cM,cN,ar,onclick,plain){
  const nc=plain?'nw-n nw-c':'nw-n';
  return `<div class="nw-tabs" role="tablist" data-tab="${tab}">
    <i class="nw-ind" aria-hidden="true"></i>
    <button type="button" role="tab" aria-selected="${tab==='msg'}" class="nw-tab ${tab==='msg'?'on':''}" onclick="${onclick}('${id}','msg')">✉️ ${ar?'رسائل':'Messages'}${cM?`<span class="${nc}">${cM}</span>`:''}</button>
    <button type="button" role="tab" aria-selected="${tab==='news'}" class="nw-tab ${tab==='news'?'on':''}" onclick="${onclick}('${id}','news')">📢 ${ar?'أخبار السات':'SAT News'}${cN?`<span class="${nc}">${cN}</span>`:''}</button></div>`;
}
// Smoothly grow/shrink a box while its content changes
function _nwMorph(box,fn){
  if(!box){fn();return;}
  const h0=box.offsetHeight; fn(); const h1=box.offsetHeight;
  if(h0&&h1&&h0!==h1&&box.animate&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))
    box.animate([{height:h0+'px'},{height:h1+'px'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
}

// ── STUDENT / PARENT BOX ──
// list = announcements visible to this viewer; ar = Arabic
function nwBoxHtml(list,ar,id){
  const M=nwItems(list,'msg'), N=nwItems(list,'news');
  if(!M.length&&!N.length)return '';
  let tab=_nwTab; if(!tab||(tab==='msg'&&!M.length)||(tab==='news'&&!N.length))tab=M.length?'msg':'news';
  if(!_nwTab)_nwTab=tab;
  const cM=tab==='msg'?0:_nwUnseen(M,'msg'), cN=tab==='news'?0:_nwUnseen(N,'news');
  const items=tab==='msg'?M:N; _nwMarkSeen(items,tab);
  return `<div class="card nw-card" id="${id}"><div class="nw-h"><span class="st">${esc(nwTitle(ar))}</span></div>
    ${_nwTabsHtml(id,tab,cM,cN,ar,'nwStuTab')}
    <div class="nw-body" role="tabpanel">${items.map((a,i)=>_nwItemHtml(a,ar,i)).join('')}</div></div>`;
}
function nwStuTab(id,t){
  if(_nwTab===t)return; _nwTab=t;
  const box=document.getElementById(id); if(!box)return;
  const ar=!!box.closest('#parent-view')&&curLang()==='ar'; // student pages: i18n-student.js translates the English
  const list=box.closest('#parent-view')?((PDATA&&PDATA.announcements)||[]):announcements;
  _nwMorph(box,()=>{const w=document.createElement('div');w.innerHTML=nwBoxHtml(list,ar,id);const n=w.firstElementChild;if(n)box.innerHTML=n.innerHTML;});
}
function nwParentHtml(R){const ar=curLang()==='ar';return nwBoxHtml((R&&R.announcements)||[],ar,'nw-parent');}

// ── TEACHER: write messages and news ──
function nwAdminHtml(){
  const tab=_nwTab==='news'?'news':'msg';
  const M=nwItems(announcements,'msg',true), N=nwItems(announcements,'news',true);
  const liveN=N.filter(_nwLive).length;
  const items=tab==='msg'?M:N;
  const ed=_nwEdit?announcements.find(a=>a.id===_nwEdit):null;
  const grp=id=>!id||id==='all'?'All students':(clsName(id)||'Old group');
  const row=a=>{const live=_nwLive(a);
    return `<div class="nw-row ${live?'':'nw-ended'}">${a.kind==='news'?`<span class="bge ${a.imp?'nw-imp':'nw-dl'}">${a.imp?'Important':'Deadline'}</span>`:a.pin?'<span class="bge nw-pin" title="Pinned">📌</span>':''}
      <span class="nw-rt">${esc(a.kind==='news'?a.title:a.text)}</span>
      <span class="nw-rm">${live?esc(a.kind==='news'?'until '+_nwUntil(a.until):grp(a.to)+(a.until?' · until '+_nwUntil(a.until):'')):'Ended'}</span>
      <button type="button" class="nw-x" onclick="nwEditStart('${esc(a.id)}')">Edit</button><button type="button" class="nw-x" onclick="nwRemove('${esc(a.id)}')">Remove</button></div>`;};
  const v=k=>esc(ed?(ed[k]||''):'');
  const opts=`<option value="all">All students</option>`+classes.map(c=>`<option value="${esc(c.id)}" ${ed&&ed.to===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const chips=['Please finish your homework before the next session.','Start your Bluebook practice test this weekend and send me your score.','Our next session has moved. Check My Schedule for the new time.','Great work this week. Keep it up!'];
  const full=tab==='news'&&!ed&&liveN>=NEWS_MAX;
  const form=tab==='msg'?`
    <div class="fg"><label class="fl" for="nw-text">${ed?'Edit message':'Your message'}</label><textarea id="nw-text" maxlength="600" placeholder="Write anything to your students…">${v('text')}</textarea></div>
    <div class="nw-quick">${chips.map((c,i)=>`<button type="button" onclick="nwChip(${i})">+ ${['Do your homework','Start Bluebook practice','Session moved','Well done this week'][i]}</button>`).join('')}</div>
    <div class="nw-2"><div class="fg"><label class="fl" for="nw-to">Send to</label><select id="nw-to">${opts}</select></div>
      <div class="fg"><label class="fl" for="nw-until">Hide automatically on <span class="nw-opt">optional</span></label><input type="date" id="nw-until" min="${_nwToday()}" value="${v('until')}"></div></div>
    <div class="nw-act"><label class="nw-chk"><input type="checkbox" id="nw-pin" ${ed&&ed.pin?'checked':''}> Pin to the top</label>
      <span>${ed?'<button type="button" class="btn bsm" onclick="nwEditCancel()">Cancel</button> ':''}<button type="button" class="btn bw" onclick="nwSave('msg',this)">${ed?'Save changes':'Send message'}</button></span></div>`
  :`<div class="nw-hint">Only for news that changes what students must do: deadlines, test rules, account problems. Up to ${NEWS_MAX} items show at once, and each one hides itself on its end date.</div>
    ${full?`<div class="nw-full">${NEWS_MAX} news items are showing now. Remove one to post another.</div>`:`
    <div class="fg"><label class="fl" for="nw-title">Headline</label><input type="text" id="nw-title" maxlength="120" placeholder="e.g. December SAT scores are out" value="${v('title')}"></div>
    <div class="fg"><label class="fl" for="nw-body">Short note (1–2 lines)</label><textarea id="nw-body" maxlength="300" placeholder="What should students do?">${v('body')}</textarea></div>
    <div class="nw-2"><div class="fg"><label class="fl" for="nw-link">Link <span class="nw-opt">optional</span></label><input type="url" id="nw-link" placeholder="https://…" value="${v('link')}"></div>
      <div class="fg"><label class="fl" for="nw-until">Hide on <span class="nw-req">required</span></label><input type="date" id="nw-until" min="${_nwToday()}" value="${v('until')}"></div></div>
    <div class="nw-act"><label class="nw-chk"><input type="checkbox" id="nw-imp" ${!ed||ed.imp?'checked':''}> Important (red label)</label>
      <span>${ed?'<button type="button" class="btn bsm" onclick="nwEditCancel()">Cancel</button> ':''}<button type="button" class="btn bw" onclick="nwSave('news',this)">${ed?'Save changes':'Post news'}</button></span></div>`}`;
  return `<div class="card cp nw-card nw-admin" id="nw-admin"><div class="nw-h"><span class="st">Messages &amp; news for students</span><span class="nw-sub">Parents see them too</span></div>
    ${_nwTabsHtml('nw-admin',tab,M.filter(_nwLive).length,liveN,false,'nwAdminTab',true)}
    <div class="nw-body">${items.length?`<div class="nw-list">${items.map(row).join('')}</div>`:`<div class="nw-empty">${tab==='msg'?'No messages yet. Write one below.':'No news showing. Post only what really matters.'}</div>`}
    <div class="nw-sep"></div><div class="nw-form">${form}</div></div></div>`;
}
function _nwAdminRedraw(){const box=document.getElementById('nw-admin');if(!box)return;
  _nwMorph(box,()=>{const w=document.createElement('div');w.innerHTML=nwAdminHtml();box.innerHTML=w.firstElementChild.innerHTML;});}
function nwAdminTab(id,t){if(_nwTab===t)return;_nwTab=t;_nwEdit=null;_nwAdminRedraw();}
function nwChip(i){const t=document.getElementById('nw-text');if(!t)return;
  const c=['Please finish your homework before the next session.','Start your Bluebook practice test this weekend and send me your score.','Our next session has moved. Check My Schedule for the new time.','Great work this week. Keep it up!'][i];
  t.value=(t.value.trim()?t.value.trim()+' ':'')+c; t.focus();}
function nwEditStart(id){const a=announcements.find(x=>x.id===id);if(!a)return;_nwEdit=id;_nwTab=a.kind==='news'?'news':'msg';_nwAdminRedraw();
  const f=document.getElementById(a.kind==='news'?'nw-title':'nw-text');if(f){f.focus();f.scrollIntoView({block:'center',behavior:'smooth'});}}
function nwEditCancel(){_nwEdit=null;_nwAdminRedraw();}
function _nwStore(){
  // drop items that ended more than 30 days ago, so the list stays small
  const cut=new Date(Date.now()-30*864e5).toISOString().slice(0,10);
  announcements=announcements.filter(a=>!a.until||a.until>=cut);
  sv('announcements',announcements);
}
function nwRemove(id){
  const a=announcements.find(x=>x.id===id); if(!a)return;
  if(!confirm('Remove this '+(a.kind==='news'?'news item':'message')+'? Students will stop seeing it.'))return;
  announcements=announcements.filter(x=>x.id!==id); if(_nwEdit===id)_nwEdit=null; _nwStore(); _nwAdminRedraw(); toast2('Removed');
}
function nwSave(kind,btn){
  const val=id=>{const e=document.getElementById(id);return e?e.value.trim():'';};
  const until=val('nw-until');
  if(until&&until<_nwToday()){toast2('The hide date is in the past');return;}
  let it;
  if(kind==='msg'){
    const text=val('nw-text'); if(!text){toast2('Write a message first');document.getElementById('nw-text').focus();return;}
    it={kind:'msg',text,to:val('nw-to')||'all',pin:!!document.getElementById('nw-pin').checked,until};
  }else{
    const title=val('nw-title'), link=val('nw-link');
    if(!title){toast2('Add a headline');document.getElementById('nw-title').focus();return;}
    if(!until){toast2('Pick the date this news should hide');document.getElementById('nw-until').focus();return;}
    if(link&&!_nwLink(link)){toast2('The link must start with https://');document.getElementById('nw-link').focus();return;}
    it={kind:'news',title,body:val('nw-body'),link,imp:!!document.getElementById('nw-imp').checked,until,to:'all'};
  }
  const old=_nwEdit?announcements.find(a=>a.id===_nwEdit):null;
  if(old){Object.assign(old,it);}
  else{
    if(kind==='news'&&nwItems(announcements,'news').length>=NEWS_MAX){toast2(NEWS_MAX+' news items are already showing');return;}
    announcements=[{id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:new Date().toISOString(),...it},...announcements];
  }
  _nwEdit=null; _nwStore(); _nwAdminRedraw();
  toast2(old?'Saved':kind==='msg'?'Message sent':'News posted');
  const f=document.querySelector('#nw-admin .nw-row');if(f)f.classList.add('nw-new');
}
