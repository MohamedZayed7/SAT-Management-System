// Theme v4: show the first word of each page title in gold script ("Dashboard", "Welcome" + YOUSSEF).
// Visual only. Skipped in Arabic so the student-page translator still sees the plain English text.
(function(){
  function isAr(e){return document.body.classList.contains('stu-ar')||!!e.closest('[dir=rtl]');}
  function fix(e){
    const x=e.querySelector(':scope>.ph-x');
    if(isAr(e)){if(x)e.textContent=e.dataset.phx||e.textContent;return;}
    if(x)return;
    const t=e.textContent.trim(); if(!/^[A-Za-z]/.test(t))return;
    let m=t.match(/^((?:[A-Za-z]{1,3}\s+)?[A-Za-z']+)[,:]?\s*(?:[—–-]\s*)?(.*)$/); if(!m)return;
    if(/^[A-Z]{2,}$/.test(m[1])&&m[2])return; // leave acronyms like "FAQ — …" as they are
    e.dataset.phx=t; e.textContent='';
    const s=document.createElement('span'); s.className='ph-x'; s.textContent=m[1]; e.appendChild(s);
    if(m[2])e.appendChild(document.createTextNode(m[2]));
  }
  let q=0;
  function run(){q=0;document.querySelectorAll('.ph-t').forEach(fix);}
  function soon(){if(!q)q=requestAnimationFrame(run);}
  function start(){run();new MutationObserver(soon).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','dir']});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
