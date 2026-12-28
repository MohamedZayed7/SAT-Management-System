// MANAGE COURSE — DYNAMIC CURRICULUM CRUD
// ═══════════════════════════════════════════════════
let editLessonIdx=null, editQuizId=null;

function renderManageCourse(){
  // Lesson count badge
  const lc=document.getElementById('lesson-count');
  if(lc) lc.textContent=LESSONS.length+' lessons';
  const qc=document.getElementById('quiz-count');
  if(qc) qc.textContent=QUIZZES.length+' quizzes';

  // Lessons list
  const ll=document.getElementById('manage-lessons-list');
  if(ll){
    ll.innerHTML=LESSONS.map((l,i)=>`
      <div class="manage-course-section" draggable="true" data-idx="${i}" style="padding:12px 14px;margin-bottom:8px;display:flex;align-items:flex-start;gap:10px;cursor:default;transition:opacity .15s,transform .15s">
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0">
          <div class="drag-handle" title="Drag to reorder" style="cursor:grab;font-size:16px;color:var(--text3);padding:2px 4px;user-select:none;line-height:1">⠿</div>
          <div style="font-size:11px;font-weight:700;color:var(--text3)">${l.n}</div>
        </div>
        <div style="flex:1">
          <input type="text" value="${esc(l.title)}" style="margin-bottom:6px" onchange="updateLesson(${i},'title',this.value)">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <select style="width:auto;flex:1" onchange="updateLesson(${i},'d',this.value)">
              ${['algebra','advmath','psdata','geo','expert','extra'].map(d=>`<option value="${d}" ${l.d===d?'selected':''}>${DI[d]?.l||d}</option>`).join('')}
            </select>
            <input type="text" value="${esc(l.q||'1–2')}" style="width:70px" placeholder="q's" onchange="updateLesson(${i},'q',this.value)">
          </div>
          <div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap">
            <span style="font-size:11px;color:var(--text3)">Show to:</span>
            ${gchip(hasGrade(l,'10'),'G10',`toggleLessonGrade(${i},'10')`)}
            ${gchip(hasGrade(l,'11'),'G11',`toggleLessonGrade(${i},'11')`)}
            ${gchip(hasGrade(l,'12'),'G12',`toggleLessonGrade(${i},'12')`)}
          </div>
        </div>
        <button class="btn bxs bd" onclick="deleteLesson(${i})" style="flex-shrink:0;margin-top:2px">Del</button>
      </div>`).join('');
    initLessonDrag();
  }

  // Quizzes list
  const ql=document.getElementById('manage-quizzes-list');
  if(ql) ql.innerHTML=QUIZZES.map((q,i)=>{
    const qd=gq(q.id);
    return`<div class="manage-course-section" style="padding:12px 14px;margin-bottom:8px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <span class="bge" style="background:${q.c||'var(--purple-bg)'};color:var(--purple)">${i+1}</span>
        <input type="text" value="${esc(qd.title||q.def)}" style="flex:1" onchange="updateQuizTitle('${q.id}',this.value)">
        <button class="btn bxs bd" onclick="deleteQuiz(${i})">Del</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text2)">
          After L<input type="number" value="${q.after}" min="1" max="${LESSONS.length}" style="width:60px" onchange="updateQuizAfter(${i},+this.value)">
        </div>
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text2)">
          Max:<input type="number" value="${qd.max||10}" min="1" style="width:60px" onchange="sqF('${q.id}','max',+this.value)">
        </div>
      </div>
      <div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap">
        <span style="font-size:11px;color:var(--text3)">Show to:</span>
        ${gchip(hasGrade(q,'10'),'G10',`toggleQuizGrade(${i},'10')`)}
        ${gchip(hasGrade(q,'11'),'G11',`toggleQuizGrade(${i},'11')`)}
        ${gchip(hasGrade(q,'12'),'G12',`toggleQuizGrade(${i},'12')`)}
      </div>
    </div>`;
  }).join('');
}

function updateLesson(i,field,val){
  LESSONS[i][field]=val;
  sv('lessons',LESSONS);
  updateSbProg();
  toast2('Lesson updated');
}

// Sessions already taught from lesson n onwards: their recordings and payments stay on the old lesson number
function taughtFrom(n){const now=new Date();return sessions.filter(s=>+s.lessonNum>=n&&sessStart(s)&&sessStart(s)<=now).length;}
function taughtWarn(n){const c=taughtFrom(n);return c?'\n\nWarning: '+c+' session'+(c!==1?'s':'')+' already taught from lesson '+n+' onwards will keep their old lesson number, so their recordings and payments can end up next to a different lesson.':'';}
// Number the lessons 1, 2, 3… again after a delete or a move. Each lesson's saved content
// (homework, recording link, notes) moves with it, and upcoming sessions get the new lesson title.
function renumberLessons(){
  const moved={}, newNo={}; LESSONS.forEach((l,idx)=>{newNo[l.n]=idx+1;});
  LESSONS.forEach((l,idx)=>{if(lessonData[l.n])moved[idx+1]=lessonData[l.n];l.n=idx+1;});
  lessonData=moved;
  // Lessons opened by hand move with their lesson; `from` stays, because it points at a taught session and its payments
  if(Object.keys(lessonGrants).length){
    for(const c in lessonGrants){const o={};for(const n in lessonGrants[c])if(newNo[n])o[newNo[n]]=lessonGrants[c][n];
      for(const n in o)if(o[n].from&&(+o[n].from===+n||(o[o[n].from]||{}).from))delete o[n].from;
      lessonGrants[c]=o;}
    sv('lessonGrants',lessonGrants);}
  const now=new Date(); let ch=false;
  sessions.forEach(s=>{const st=sessStart(s), L=LESSONS.find(l=>l.n===+s.lessonNum);
    if(!L||!st||st<=now||!/^Lesson \d+: /.test(s.title||''))return;
    const t='Lesson '+L.n+': '+L.title; if(s.title!==t){s.title=t;ch=true;}});
  sv('lessons',LESSONS); sv('lessonData',lessonData); if(ch)sv('sessions',sessions);
}
function deleteLesson(i){
  if(!confirm('Delete lesson "'+LESSONS[i].title+'"? Its saved content (notes, links) will also be removed.'+taughtWarn(LESSONS[i].n)))return;
  LESSONS.splice(i,1);
  renumberLessons();
  renderManageCourse();
  updateSbProg();
  toast2('Lesson deleted');
}

function updateQuizTitle(id,val){
  if(!quizData[id])quizData[id]={};
  quizData[id].title=val;
  sv('quizData',quizData);
  toast2('Quiz title saved');
}
function updateQuizAfter(i,val){
  QUIZZES[i].after=val;
  sv('quizzes',QUIZZES);
  toast2('Quiz position saved');
}
function hasGrade(o,g){return (o.grades||[]).map(String).includes(String(g));}
function gchip(on,label,onclick){
  return `<span onclick="${onclick}" style="cursor:pointer;user-select:none;font-size:11px;font-weight:600;padding:3px 9px;border-radius:20px;${on?'background:var(--green-bg);color:var(--green);border:1px solid var(--green-dim)':'background:transparent;color:var(--text3);border:1px solid var(--border2)'}">${on?'✓ ':''}${label}</span>`;
}
function toggleLessonGrade(i,g){
  const l=LESSONS[i]; if(!l.grades) l.grades=[];
  const gs=l.grades.map(String); const idx=gs.indexOf(String(g));
  if(idx>=0) l.grades.splice(idx,1); else l.grades.push(String(g));
  sv('lessons',LESSONS); renderManageCourse();
  if(_curPage()==='curriculum') renderCurriculum();
}
function toggleQuizGrade(i,g){
  const q=QUIZZES[i]; if(!q.grades) q.grades=[];
  const gs=q.grades.map(String); const idx=gs.indexOf(String(g));
  if(idx>=0) q.grades.splice(idx,1); else q.grades.push(String(g));
  sv('quizzes',QUIZZES); renderManageCourse();
  if(_curPage()==='curriculum') renderCurriculum();
}
function deleteQuiz(i){
  if(!confirm('Delete quiz "'+QUIZZES[i].def+'"?'))return;
  QUIZZES.splice(i,1);
  sv('quizzes',QUIZZES);
  renderManageCourse();
  toast2('Quiz deleted');
}

function openAddLessonModal(){
  editLessonIdx=null;
  document.getElementById('m-lesson-title').textContent='Add lesson';
  document.getElementById('ml-title').value='';
  document.getElementById('ml-domain').value='algebra';
  document.getElementById('ml-q').value='1–2';
  openModal('m-lesson');
}
function saveLessonModal(){
  const title=document.getElementById('ml-title').value.trim();
  if(!title){toast2('Title required');return;}
  const d=document.getElementById('ml-domain').value;
  const q=document.getElementById('ml-q').value.trim()||'1–2';
  if(editLessonIdx!==null){
    LESSONS[editLessonIdx].title=title;
    LESSONS[editLessonIdx].d=d;
    LESSONS[editLessonIdx].q=q;
  } else {
    const maxN=LESSONS.length?Math.max(...LESSONS.map(x=>x.n)):0;
    LESSONS.push({n:maxN+1,title,d,q});
  }
  sv('lessons',LESSONS);
  closeModal('m-lesson');
  renderManageCourse();
  updateSbProg();
  if(_curPage()==='curriculum') renderCurriculum();
  toast2('Lesson saved — '+LESSONS.length+' total');
}

function openAddQuizModal(){
  editQuizId=null;
  document.getElementById('m-quiz-title').textContent='Add quiz';
  document.getElementById('mq-title').value='';
  const afterEl=document.getElementById('mq-after');
  if(afterEl) afterEl.value=LESSONS.length||20;
  const maxEl=document.getElementById('mq-max');
  if(maxEl) maxEl.value=10;
  const linkEl=document.getElementById('mq-link');
  if(linkEl) linkEl.value='';
  openModal('m-quiz');
}
function saveQuizModal(){
  const title=document.getElementById('mq-title').value.trim();
  if(!title){toast2('Title required');return;}
  const after=+document.getElementById('mq-after').value||LESSONS.length||20;
  const max=+document.getElementById('mq-max').value||10;
  const formLink=document.getElementById('mq-link').value.trim();
  const id='q'+Date.now();
  QUIZZES.push({id,def:title,after,c:'var(--purple)'});
  sv('quizzes',QUIZZES);
  quizData[id]={title,max,formLink};
  sv('quizData',quizData);
  closeModal('m-quiz');
  renderManageCourse();
  if(_curPage()==='curriculum') renderCurriculum();
  toast2('Quiz added');
}

function initLessonDrag(){
  const container=document.getElementById('manage-lessons-list');
  if(!container) return;
  let dragIdx=null, overIdx=null;

  container.querySelectorAll('[draggable="true"]').forEach(card=>{
    card.addEventListener('dragstart',e=>{
      dragIdx=+card.dataset.idx;
      card.style.opacity='0.4';
      e.dataTransfer.effectAllowed='move';
    });
    card.addEventListener('dragend',e=>{
      card.style.opacity='1';
      card.style.transform='';
      container.querySelectorAll('[draggable="true"]').forEach(c=>{
        c.style.borderTop='';
        c.style.borderBottom='';
      });
      if(dragIdx!==null && overIdx!==null && dragIdx!==overIdx){
        const warn=taughtWarn(Math.min(LESSONS[dragIdx].n,LESSONS[overIdx].n));
        if(warn&&!confirm('Move this lesson?'+warn)){dragIdx=null;overIdx=null;return;}
        const moved=LESSONS.splice(dragIdx,1)[0];
        LESSONS.splice(overIdx,0,moved);
        renumberLessons();
        updateSbProg();
        renderManageCourse();
        toast2('Lesson order saved');
      }
      dragIdx=null; overIdx=null;
    });
    card.addEventListener('dragover',e=>{
      e.preventDefault();
      e.dataTransfer.dropEffect='move';
      const idx=+card.dataset.idx;
      overIdx=idx;
      container.querySelectorAll('[draggable="true"]').forEach(c=>{
        c.style.borderTop='';
        c.style.borderBottom='';
      });
      if(idx!==dragIdx){
        if(idx>dragIdx) card.style.borderBottom='2px solid var(--white)';
        else card.style.borderTop='2px solid var(--white)';
      }
    });
  });
}

function resetToDefaults(){
  if(!confirm('Reset to College Board defaults? Your lesson CONTENT (notes, links, book text) is preserved. Only titles and structure reset.'))return;
  LESSONS=JSON.parse(JSON.stringify(DEFAULT_LESSONS));
  QUIZZES=JSON.parse(JSON.stringify(DEFAULT_QUIZZES));
  sv('lessons',LESSONS);
  sv('quizzes',QUIZZES);
  renderManageCourse();
  updateSbProg();
  toast2('Reset to CB defaults');
}

// ═══════════════════════════════════════════════════
// FAQ
// ═══════════════════════════════════════════════════
const DEFAULT_FAQ_DATA=[
  {ten:`How the course works`,tar:`إزاي الكورس بيشتغل`,items:[
    {qen:`How are lessons taught?`,aen:`All lessons are live on Zoom in small groups, organised by grade. Grade 10, 11, and 12 each follow their own track at their own pace — you only see the sessions, lessons, and quizzes for your grade.`,qar:`الحصص بتتشرح إزاي؟`,aar:`كل الحصص بتكون لايف على الزووم في مجموعات صغيرة، مقسّمة حسب الصف. كل صف (10 و11 و12) ليه مساره الخاص وبيمشي بسرعته — وانت بتشوف بس الحصص والدروس والكويزات الخاصة بصفك.`},
    {qen:`How many sessions per week?`,aen:`Two sessions per week. Session 1 is a new lesson explanation. Session 2 reviews the previous homework, then starts the next lesson.`,qar:`كام حصة في الأسبوع؟`,aar:`حصتين في الأسبوع. الحصة الأولى شرح درس جديد. والحصة التانية مراجعة الواجب السابق، وبعدين نبدأ الدرس اللي بعده.`},
    {qen:`Where are my Zoom links and schedule?`,aen:`In your "My Schedule" tab. The Join Zoom button appears once the teacher makes the link live, shortly before the session starts.`,qar:`هلاقي لينكات الزووم والمواعيد فين؟`,aar:`في تاب "My Schedule". زرار "Join Zoom" بيظهر أول ما المدرس يفعّل اللينك، قبل الحصة بشوية.`},
    {qen:`Are sessions recorded?`,aen:`Yes. Every session is recorded and posted in the portal, so you can rewatch any lesson whenever you need.`,qar:`الحصص بتتسجّل؟`,aar:`أيوه. كل حصة بتتسجّل وبتتحط في البورتال، فتقدر تتفرّج على أي درس تاني في أي وقت.`},
    {qen:`Where can I find the recordings?`,aen:`Inside the portal — open the lesson in Curriculum, or find the session under "My Schedule" (past sessions). The recording link is right there.`,qar:`هلاقي التسجيلات فين؟`,aar:`جوه البورتال — افتح الدرس من "Curriculum"، أو دوّر على الحصة في "My Schedule" (الحصص السابقة). هتلاقي لينك التسجيل هناك.`},
    {qen:`Do I pay for the recordings?`,aen:`No — recordings are included free. You only pay for the session itself.`,qar:`بدفع عشان التسجيلات؟`,aar:`لأ — التسجيلات مجانية ومتضمنة. انت بتدفع تمن الحصة بس.`},
    {qen:`What will we cover?`,aen:`The full official College Board Digital SAT Math syllabus — 20 skill areas across four domains: Algebra, Advanced Math, Problem-Solving & Data Analysis, and Geometry & Trigonometry.`,qar:`هنغطّي إيه؟`,aar:`منهج الـ Digital SAT Math الرسمي بالكامل من College Board — 20 مهارة في أربع مجالات.`},
    {qen:`Is there homework?`,aen:`Yes. Most lessons have a homework set. Your results appear in your "My Scores" tab.`,qar:`في واجب؟`,aar:`أيوه. أغلب الدروس ليها واجب. ودرجاتك بتظهر في تاب "My Scores".`},
    {qen:`What if I miss a session?`,aen:`No problem — every session is recorded. Open the recording in the portal to catch up.`,qar:`لو غبت عن حصة؟`,aar:`مفيش مشكلة — كل حصة متسجّلة. افتح التسجيل من البورتال وتابع اللي فاتك.`},
    {qen:`How do payments and access work?`,aen:`Transfer the fee using the details in your "Payments" tab, then upload a screenshot. Once approved, the relevant sessions unlock.`,qar:`الدفع والوصول بيشتغلوا إزاي؟`,aar:`حوّل الرسوم بالبيانات اللي في تاب "Payments"، وارفع صورة للتحويل. أول ما المدرس يوافق، بتتفتحلك الحصص.`},
    {qen:`How do I log into the portal?`,aen:`After you enrol, the teacher sends you a Student ID and password on WhatsApp. Open the portal, choose "Student login", and sign in.`,qar:`بدخل البورتال إزاي؟`,aar:`بعد ما تسجّل، المدرس هيبعتلك Student ID وباسورد على الواتساب. افتح البورتال، اختار "Student login"، وسجّل دخولك.`},
  ]},
  {ten:`The Digital SAT — College Board basics`,tar:`أساسيات الـ Digital SAT — من College Board`,items:[
    {qen:`What is the Digital SAT?`,aen:`A digital SAT taken on College Board's Bluebook app on a laptop or tablet. About 2 hours and 14 minutes total.`,qar:`إيه هو الـ Digital SAT؟`,aar:`نسخة رقمية من الـ SAT، بتتعمل على تطبيق Bluebook بتاع College Board. الامتحان كله حوالي ساعتين و14 دقيقة.`},
    {qen:`How is the Math section structured?`,aen:`44 questions in 70 minutes, split into two modules of 22 questions (about 35 minutes each).`,qar:`قسم الرياضيات متركّب إزاي؟`,aar:`44 سؤال في 70 دقيقة، مقسومين على موديولين، كل واحد 22 سؤال (حوالي 35 دقيقة لكل موديول).`},
    {qen:`What does "adaptive" mean?`,aen:`How you do on Module 1 decides whether Module 2 is easier or harder. Doing well on Module 1 unlocks the higher-scoring Module 2.`,qar:`يعني إيه "adaptive"؟`,aar:`أداؤك في الموديول الأول بيحدد إذا كان الموديول التاني أسهل ولا أصعب. لما تعمل كويس في الموديول الأول، بيتفتحلك الموديول التاني الأعلى درجة.`},
    {qen:`Can I use a calculator?`,aen:`Yes — allowed on the entire Math section. Bluebook has a built-in Desmos graphing calculator, and you may bring your own approved calculator.`,qar:`أقدر أستخدم آلة حاسبة؟`,aar:`أيوه — مسموح في قسم الرياضيات كله. Bluebook فيه Desmos جاهزة، وكمان تقدر تجيب آلتك المعتمدة.`},
    {qen:`How is Math scored?`,aen:`200 to 800. Combined with Reading & Writing, your total SAT score is out of 1600.`,qar:`الرياضيات بتتحسب إزاي؟`,aar:`من 200 لـ 800. مع Reading & Writing، درجتك الكلية من 1600.`},
    {qen:`When is the SAT and how do I register?`,aen:`Several Saturdays per year. Register at collegeboard.org. In Egypt, tests run through Amideast and authorised school centres. Fee is about $111 for Egyptian students — separate from course fees here.`,qar:`الـ SAT إمتى وبسجّل إزاي؟`,aar:`كذا يوم سبت في السنة. التسجيل على collegeboard.org. في مصر عن طريق Amideast والمراكز المعتمدة. الرسوم حوالي 111 دولار — منفصلة عن مصاريف الكورس.`},
    {qen:`How many times can I take it?`,aen:`As many times as you want. Many universities superscore, so retaking can raise your application score.`,qar:`أقدر أدخله كام مرة؟`,aar:`زي ما انت عايز. كتير من الجامعات بتعمل superscore، فإعادة الامتحان ممكن ترفع درجة تقديمك.`},
  ]},
];

let faqData=ld('faqData',DEFAULT_FAQ_DATA);
let editFaqSec=null,editFaqItem=null;

document.getElementById('faq-sec')?.addEventListener('change',function(){
  document.getElementById('faq-new-sec-wrap').style.display=this.value==='2'?'block':'none';
});

function renderFAQ(){
  const el=document.getElementById('faq-content'); if(!el) return;
  let html='<div style="max-width:820px">';
  faqData.forEach((sec,si)=>{
    html+=`<div style="margin:20px 0 10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--gold);text-transform:uppercase;letter-spacing:.06em">${esc(sec.ten)}</div>
        <div dir="rtl" style="font-size:13px;font-weight:700;color:var(--gold);margin-top:2px">${esc(sec.tar)}</div>
      </div>
    </div>`;
    sec.items.forEach((it,ii)=>{
      html+=`<div class="card" style="margin-bottom:8px;overflow:hidden">
        <div onclick="togFaq(this)" style="display:flex;align-items:flex-start;gap:10px;padding:13px 16px;cursor:pointer">
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600;color:var(--text)">${esc(it.qen)}</div>
            <div dir="rtl" style="font-size:13px;font-weight:600;color:var(--text);margin-top:4px">${esc(it.qar)}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
            ${(CR==='teacher'||CR==='assistant')?`<button class="btn bxs" onclick="event.stopPropagation();openEditFaq(${si},${ii})">Edit</button>`:''}
            <span class="faq-arrow" style="color:var(--text3);font-size:11px;padding-top:3px">▼</span>
          </div>
        </div>
        <div style="display:none;padding:0 16px 14px">
          <div style="font-size:13px;color:var(--text2);line-height:1.7">${it.aen}</div>
          <div dir="rtl" style="font-size:13px;color:var(--text2);line-height:1.8;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">${it.aar}</div>
        </div>
      </div>`;
    });
  });
  html+=`<div style="margin-top:18px;font-size:11px;color:var(--text3);line-height:1.7">
    Exam format, fees, and dates can change — always confirm at collegeboard.org before your test.
    <span dir="rtl" style="display:block;margin-top:4px">شكل الامتحان والرسوم والمواعيد ممكن تتغير — أكّد دايمًا على collegeboard.org قبل امتحانك.</span>
  </div></div>`;
  el.innerHTML=html;
}

function togFaq(el){
  const body=el.nextElementSibling;
  const open=body.style.display==='block';
  body.style.display=open?'none':'block';
  const ar=el.querySelector('.faq-arrow');if(ar)ar.textContent=open?'▼':'▲';
}

function openAddFaqModal(){
  editFaqSec=null;editFaqItem=null;
  document.getElementById('m-faq-title').textContent='Add FAQ question';
  document.getElementById('faq-del-btn').style.display='none';
  ['faq-qen','faq-qar','faq-aen','faq-aar'].forEach(id=>document.getElementById(id).value='');
  // rebuild section dropdown
  _buildSecDropdown();
  document.getElementById('faq-new-sec-wrap').style.display='none';
  openModal('m-faq');
}

function openEditFaq(si,ii){
  editFaqSec=si;editFaqItem=ii;
  const it=faqData[si].items[ii];
  document.getElementById('m-faq-title').textContent='Edit FAQ question';
  document.getElementById('faq-del-btn').style.display='';
  document.getElementById('faq-qen').value=it.qen||'';
  document.getElementById('faq-qar').value=it.qar||'';
  document.getElementById('faq-aen').value=it.aen||'';
  document.getElementById('faq-aar').value=it.aar||'';
  _buildSecDropdown(si);
  document.getElementById('faq-new-sec-wrap').style.display='none';
  openModal('m-faq');
}

function _buildSecDropdown(selected){
  const sel=document.getElementById('faq-sec');
  sel.innerHTML=faqData.map((s,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(s.ten)}</option>`).join('');
  sel.innerHTML+=`<option value="new">+ New section...</option>`;
}

function saveFaqItem(){
  const qen=document.getElementById('faq-qen').value.trim();
  const qar=document.getElementById('faq-qar').value.trim();
  const aen=document.getElementById('faq-aen').value.trim();
  const aar=document.getElementById('faq-aar').value.trim();
  if(!qen||!aen){toast2('English question and answer required');return;}
  const secVal=document.getElementById('faq-sec').value;
  let si;
  if(secVal==='new'){
    const ten=document.getElementById('faq-new-sec-en').value.trim();
    const tar=document.getElementById('faq-new-sec-ar').value.trim();
    if(!ten){toast2('Section name required');return;}
    faqData.push({ten,tar,items:[]});
    si=faqData.length-1;
  } else {
    si=+secVal;
  }
  const item={qen,qar,aen,aar};
  if(editFaqSec!==null&&editFaqItem!==null){
    // move between sections if changed
    if(si!==editFaqSec){
      faqData[editFaqSec].items.splice(editFaqItem,1);
      faqData[si].items.push(item);
    } else {
      faqData[editFaqSec].items[editFaqItem]=item;
    }
  } else {
    faqData[si].items.push(item);
  }
  sv('faqData',faqData);
  closeModal('m-faq');
  renderFAQ();
  toast2('FAQ saved');
}

function deleteFaqItem(){
  if(editFaqSec===null||editFaqItem===null)return;
  if(!confirm('Delete this question?'))return;
  faqData[editFaqSec].items.splice(editFaqItem,1);
  if(!faqData[editFaqSec].items.length) faqData.splice(editFaqSec,1);
  sv('faqData',faqData);
  closeModal('m-faq');
  renderFAQ();
  toast2('Deleted');
}
// ═══════════════════════════════════════════════════
// MOBILE HAMBURGER SIDEBAR
// ═══════════════════════════════════════════════════
function toggleMobSb(){
  const sb=document.querySelector('.sb');
  const ov=document.getElementById('sb-overlay');
  const hb=document.getElementById('ham-btn');
  const open=sb.classList.toggle('mob-open');
  ov.classList.toggle('open',open);
  hb.style.opacity=open?'0':'1';
}
function closeMobSb(){
  document.querySelector('.sb').classList.remove('mob-open');
  document.getElementById('sb-overlay').classList.remove('open');
  const hb=document.getElementById('ham-btn');
  if(hb)hb.style.opacity='1';
}

// INIT — Supabase first, then session restore
// ═══════════════════════════════════════════════════
(async function(){
  applyBrand();
  await initDB();
  if(DB_READY&&await maybePublicReport())return;
  applyLang();
  if(DB_READY&&_lsGet('mode',null)==='parent'&&await maybeParent())return;
  if(DB_READY)DB.rpc('public_brand').then(({data})=>{if(data&&data.accent){applyBrand(data);}}).catch(()=>{});
  if(!await restoreSession()){  // restoreSession is now async
    document.getElementById('login-screen').style.display='flex';
    document.getElementById('app').style.display='none';
  }
})();
