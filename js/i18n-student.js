// ═══════════════════════════════════════════════════
// LANGUAGE (stage 2: student pages in Arabic)
// ═══════════════════════════════════════════════════
// Student pages are written in English. When a student picks Arabic, this file swaps
// the English text on screen for Arabic and flips the layout right-to-left.
// It watches the page, so text drawn later (new pages, toasts, pop-ups) is translated too.
// Teacher-written content (lesson names, notes) is left as written.
const STU_AR={
 // sidebar + navigation
 'Main':'الرئيسية','Dashboard':'الرئيسية','Curriculum':'المنهج','FAQ':'أسئلة شائعة','My Schedule':'جدولي',
 'Score predictor':'توقع الدرجة','My Scores':'درجاتي','Payments':'المدفوعات','Change password':'تغيير كلمة السر',
 'Dark mode':'الوضع الداكن','Light mode':'الوضع الفاتح','Sign out':'خروج','Student':'طالب','Instructor':'المدرس',
 'Home':'الرئيسية','Lessons':'الدروس','Score':'الدرجة','Pay':'الدفع','More':'المزيد',
 // dashboard
 '✉️ Messages':'✉️ رسائل','📢 SAT News':'📢 أخبار السات','📌 Pinned':'📌 مثبتة','Important':'مهم','Deadline':'موعد','Read more':'اقرأ المزيد','Today':'اليوم','Yesterday':'أمس','From your teacher':'رسائل المدرس',
 'Your personal dashboard':'لوحتك الشخصية','Student ID':'كود الطالب','ID':'الكود','Sessions attended':'الحصص التي حضرتها',
 'Lessons covered':'الدروس التي تم شرحها','SAT Countdown':'العد التنازلي للـ SAT','Days':'يوم','Hours':'ساعة','Mins':'دقيقة','Secs':'ثانية',
 'Latest Bluebook score':'آخر درجة Bluebook','Estimate your SAT Math score':'توقع درجتك في رياضيات SAT','Open':'فتح',
 'Homework average':'متوسط الواجب','Payment required':'مطلوب الدفع','My lesson progress':'تقدمي في الدروس',
 'Attended':'حضرت','Upcoming':'قادمة','Not yet':'لم تحضر بعد','🔒 Locked':'🔒 مقفل','Locked':'مقفل',
 'Upcoming sessions':'الحصص القادمة','No upcoming sessions':'لا توجد حصص قادمة','No upcoming sessions scheduled':'لا توجد حصص قادمة محددة',
 'No lessons marked done yet':'لم يتم إنهاء أي درس بعد','Session':'الحصة','Grade':'الصف','No group':'بدون مجموعة',
 // curriculum
 'Official College Board Digital SAT Math skill areas':'مهارات رياضيات Digital SAT الرسمية من College Board',
 'All':'الكل','Algebra':'الجبر','Adv. Math':'رياضيات متقدمة','PS & Data':'الإحصاء والبيانات','Geometry':'الهندسة',
 'Expert course':'كورس الخبراء','Extra Sessions':'حصص إضافية','Done':'تم','In progress':'جاري','Pending':'لم يبدأ',
 'This week':'هذا الأسبوع','Coming soon':'قريباً','Not in your plan':'ليس ضمن خطتك','Open quiz':'افتح الاختبار',
 'No lessons in this filter':'لا توجد دروس هنا','Status':'الحالة','Open homework form':'افتح نموذج الواجب',
 'Not taught yet — this lesson opens when your group reaches it.':'لم يُشرح بعد — يفتح هذا الدرس عندما تصل إليه مجموعتك.',
 'Session locked.':'الحصة مقفلة.','This lesson requires payment to access.':'هذا الدرس يتطلب الدفع لفتحه.','Go to the':'اذهب إلى صفحة',
 'Deadline passed':'انتهى الموعد','Passcode copied':'تم نسخ رمز الدخول','Copy the passcode:':'انسخ رمز الدخول:',
 'Session recording':'تسجيل الحصة','Not ready yet — it appears here automatically after Zoom finishes processing.':'غير جاهز بعد — سيظهر هنا تلقائياً بعد أن ينتهي Zoom من تجهيزه.',
 'Added automatically from Zoom':'أضيف تلقائياً من Zoom','Recording link':'رابط التسجيل','Watch':'مشاهدة','Passcode':'رمز الدخول','Copy':'نسخ',
 'No homework for this lesson':'لا يوجد واجب لهذا الدرس','Homework':'الواجب','Due before the next session':'مطلوب قبل الحصة القادمة','Open form':'افتح النموذج',
 'Book content & lesson notes':'محتوى الكتاب وملاحظات الدرس',
 // my schedule
 'Upcoming sessions and lesson plan':'الحصص القادمة وخطة الدروس','Pay now':'ادفع الآن','Recording':'التسجيل','Past sessions':'الحصص السابقة',
 'No recording':'لا يوجد تسجيل','My attendance':'حضوري','Quiz':'اختبار','Full exam':'امتحان كامل',
 // my scores
 'Homework and quiz results':'نتائج الواجبات والاختبارات','Homework average %':'متوسط الواجب ٪','Homework marks':'درجات الواجب',
 'Date':'التاريخ','Lesson':'الدرس','Mark':'الدرجة','No homework marks yet':'لا توجد درجات واجب بعد','Quiz results':'نتائج الاختبارات',
 'Max':'من','Note':'ملاحظة',
 // payments
 'View fees and upload payment screenshot':'اعرف المصاريف وارفع صورة التحويل','Your student ID':'كود الطالب الخاص بك',
 'Use this ID as your reference when making a payment transfer.':'اكتب هذا الكود في بيانات التحويل.','Fee information':'المصاريف',
 'Your price per session':'سعر الحصة لك','EGP':'جنيه','Your course total:':'إجمالي الكورس:','Instapay:':'إنستاباي:',
 'Upload payment screenshot':'ارفع صورة التحويل','After transferring, upload a screenshot here. Your teacher will review and grant access.':'بعد التحويل ارفع صورة هنا، وسيراجعها المدرس ويفتح لك الدروس.',
 'Amount paid (EGP) *':'المبلغ المدفوع (جنيه) *','Payment method *':'طريقة الدفع *','Instapay':'إنستاباي','Vodafone Cash':'فودافون كاش',
 'Orange Cash':'أورنج كاش','Etisalat Cash':'اتصالات كاش','Other':'أخرى','Which lesson are you paying for? *':'تدفع لأي درس؟ *','Choose the lesson':'اختر الدرس','Please choose the lesson you are paying for':'برجاء اختيار الدرس الذي تدفع له',
 'Note (optional)':'ملاحظة (اختياري)','Payment screenshot *':'صورة التحويل *','Click to upload screenshot':'اضغط لرفع الصورة','JPG, PNG supported':'يقبل JPG و PNG',
 'Submit payment for review':'أرسل الدفع للمراجعة','My submitted payments':'المدفوعات التي أرسلتها','Amount':'المبلغ','Method':'الطريقة',
 'General':'عام','Approved':'تم القبول','Rejected':'مرفوض','Pending review':'قيد المراجعة','Paid':'مدفوع','Partial':'مدفوع جزئياً','Unpaid':'غير مدفوع',
 'Amount required':'المبلغ مطلوب','Please upload a payment screenshot':'برجاء رفع صورة التحويل','Not connected — please refresh and try again':'لا يوجد اتصال — أعد تحميل الصفحة وحاول مرة أخرى',
 'Uploading...':'جاري الرفع...','Screenshot is too large. Please crop it and try again.':'الصورة كبيرة جداً. قصّها وحاول مرة أخرى.',
 'Screenshot submitted! Your teacher will review it shortly.':'تم إرسال الصورة! سيراجعها المدرس قريباً.','Something went wrong. Please try again.':'حدث خطأ. حاول مرة أخرى.',
 // password
 'Change Password':'تغيير كلمة السر','Update your portal login password':'غيّر كلمة السر الخاصة بالدخول','Current password':'كلمة السر الحالية',
 'New password':'كلمة السر الجديدة','(min 6 chars)':'(٦ حروف على الأقل)','Confirm new password':'تأكيد كلمة السر الجديدة','Update password':'تحديث كلمة السر',
 'New password must be at least 6 characters':'كلمة السر الجديدة يجب أن تكون ٦ حروف على الأقل','Passwords do not match':'كلمتا السر غير متطابقتين',
 'Could not update password. Try again.':'تعذر تحديث كلمة السر. حاول مرة أخرى.','Incorrect current password':'كلمة السر الحالية غير صحيحة',
 'Password updated successfully':'تم تحديث كلمة السر بنجاح',
 // score predictor
 'Estimate your Digital SAT Math score':'توقع درجتك في رياضيات Digital SAT','Estimated math score':'الدرجة المتوقعة في الرياضيات',
 'Module 1 correct':'إجابات صحيحة في الموديول الأول','Module 2 you got':'الموديول الثاني كان','Easier':'أسهل','Harder':'أصعب',
 'Doing well in Module 1 gives you the harder Module 2, which can reach higher scores.':'الأداء الجيد في الموديول الأول يعطيك موديول ثاني أصعب، ويمكن أن يوصلك لدرجات أعلى.',
 'Module 2 correct':'إجابات صحيحة في الموديول الثاني',
 'An estimate, not an official score. It gets more accurate as real Bluebook results are added.':'هذا تقدير وليس درجة رسمية، ويصبح أدق كلما أضيفت نتائج Bluebook حقيقية.',
 'Add my Bluebook result':'أضف نتيجتي في Bluebook',
 'After a Bluebook practice test, enter your numbers and a screenshot of your score page. Your teacher checks it.':'بعد اختبار Bluebook التجريبي، اكتب نتائجك وارفع صورة صفحة الدرجة، وسيراجعها المدرس.',
 'Practice test':'الاختبار التجريبي','Module 2 was':'الموديول الثاني كان','Real Math score from Bluebook':'درجة الرياضيات الفعلية من Bluebook',
 'Screenshot of your Bluebook score page':'صورة صفحة الدرجة في Bluebook','Submit result':'أرسل النتيجة','My progress':'تقدمي','Test':'الاختبار',
 'Add a screenshot of your Bluebook score page.':'أضف صورة صفحة الدرجة في Bluebook.','Bluebook practice test':'اختبار Bluebook التجريبي',
 'Result submitted — your teacher will check it':'تم إرسال النتيجة — سيراجعها المدرس',
 // FAQ page header + general
 'Bilingual EN + AR · editable from Manage Course':'بالعربي والإنجليزي','FAQ — How it works':'أسئلة شائعة — كيف يعمل الموقع','Save':'حفظ','Cancel':'إلغاء','Close':'إغلاق',
 'Your login expired — please sign in again':'انتهت جلستك — برجاء تسجيل الدخول مرة أخرى',
 'No internet — your change will save when you reconnect':'لا يوجد إنترنت — سيتم الحفظ عند عودة الاتصال'
};
// Text that has a number or name inside it
const STU_AR_RX=[
 [/^From Mr\. (.+)$/,()=>'رسائل المدرس'],
 [/^Until (.+)$/,m=>'حتى '+m[1]],
 [/^Welcome, (.+)$/,m=>'أهلاً، '+m[1]],
 [/^ID: (.+)$/,m=>'الكود: '+m[1]],
 [/^(.*?)(\d+) \/ (\d+) lessons$/,m=>m[1]+m[2]+' / '+m[3]+' درس'],
 [/^\/(\d+) done$/,m=>'/'+m[1]+' تم'],
 [/^Curriculum — (\d+) Lessons$/,m=>'المنهج — '+m[1]+' درس'],
 [/^Lesson (\d+): (.+)$/,m=>'الدرس '+m[1]+': '+m[2]],
 [/^Lesson (\d+)$/,m=>'الدرس '+m[1]],
 [/^Next SAT — (.+)$/,m=>'امتحان SAT القادم — '+m[1]],
 [/^Extra: (.+)$/,m=>'إضافية: '+m[1]],
 [/^Not submitted: (.+)$/,m=>'لم يتم الإرسال: '+m[1]],
 [/^([\d,]+) EGP$/,m=>m[1]+' جنيه'],
 [/^(\d+)% of lessons taught$/,m=>m[1]+'٪ من الدروس تم شرحها'],
 [/^(\d+) homeworks? marked$/,m=>m[1]+' واجب تم تصحيحه'],
 [/^([\d,]+) EGP each$/,m=>m[1]+' جنيه للحصة'],
 [/^Outstanding: ([\d,]+) EGP$/,m=>'المتبقي: '+m[1]+' جنيه'],
 [/^Likely (\d+) – (\d+)$/,m=>'غالباً '+m[1]+' – '+m[2]],
 [/^Note: (.+)$/,m=>'ملاحظة: '+m[1]],
 [/^(?:(\d+) days? )?(?:(\d+) hours? )?(?:(\d+) min )?left$/,m=>'متبقي '+[m[1]&&m[1]+' يوم',m[2]&&m[2]+' ساعة',m[3]&&m[3]+' دقيقة'].filter(Boolean).join(' ')]
];
const _stuOrig=new WeakMap(), _stuAttr=new WeakMap();
let _stuObs=null, _stuBusy=false;
function stuArOn(){return CR==='student'&&!PMODE&&curLang()==='ar';}
function _stuTr(s){
  const t=s.trim(); if(!t||!/[A-Za-z]/.test(t))return null;
  let r=STU_AR[t];
  if(r==null)for(const [rx,f] of STU_AR_RX){const m=t.match(rx);if(m){r=f(m);break;}}
  return r==null?null:s.replace(t,r);
}
function _stuSkip(el){return !el||el.closest('#login-screen,#parent-view,script,style,code,.xcode,input,textarea,[data-no-tr]');}
function _stuWalk(root){
  if(root.nodeType===3){_stuText(root);return;}
  if(root.nodeType!==1||_stuSkip(root))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))_stuText(n);
  root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(_stuAttrs);
  if(root.matches&&root.matches('[placeholder],[title],[aria-label]'))_stuAttrs(root);
}
function _stuText(n){
  if(_stuSkip(n.parentElement))return;
  const v=n.nodeValue, r=_stuTr(v); if(r==null||r===v)return;
  _stuOrig.set(n,v); n.nodeValue=r;
}
function _stuAttrs(el){
  if(el.closest('#login-screen,#parent-view'))return;
  ['placeholder','title','aria-label'].forEach(a=>{const v=el.getAttribute(a);if(!v)return;const r=_stuTr(v);if(r==null||r===v)return;
    const o=_stuAttr.get(el)||{};if(!(a in o))o[a]=v;_stuAttr.set(el,o);el.setAttribute(a,r);});
}
function _stuRevert(){
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){const o=_stuOrig.get(n);if(o!=null){n.nodeValue=o;_stuOrig.delete(n);}}
  document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el=>{const o=_stuAttr.get(el);if(o){for(const a in o)el.setAttribute(a,o[a]);_stuAttr.delete(el);}});
}
// Called after sign-in and whenever the language changes
function stuLangApply(){
  const app=document.getElementById('app'), sw=document.getElementById('sb-lang');
  if(sw){sw.style.display=CR==='student'?'flex':'none';sw.querySelectorAll('span').forEach(e=>e.classList.toggle('on',e.dataset.l===curLang()));}
  const on=stuArOn(), ar=on?'rtl':'ltr';
  if(app){app.dir=ar;app.lang=on?'ar':'en';}
  document.body.classList.toggle('stu-ar',on);
  const tEl=document.getElementById('toast-el');if(tEl)tEl.dir=ar;
  if(on){
    if(!_arFont){_arFont=true;const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;600&display=swap';document.head.appendChild(l);}
    _stuWalk(document.body);
    if(!_stuObs){_stuObs=new MutationObserver(ms=>{if(_stuBusy||!stuArOn())return;_stuBusy=true;
      try{for(const m of ms){if(m.type==='characterData')_stuText(m.target);else m.addedNodes.forEach(_stuWalk);}}finally{_stuBusy=false;}});}
    _stuObs.observe(document.body,{childList:true,subtree:true,characterData:true});
  }else{
    if(_stuObs)_stuObs.disconnect();
    _stuRevert();
  }
}
