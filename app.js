(()=>{
'use strict';
const SUBJ=['عربي','إنجليزي','أحياء','كيمياء','فيزياء','فرنساوي'];
const INTERVALS=[1,3,7,14,30];
const KEY='routine_v1',PKEY='routine_photo';
const DAY=864e5;
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const a=s.split('-').map(Number);return new Date(a[0],a[1]-1,a[2])};
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/DAY);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const subj=s=>s||'عام';
const nf=n=>String(n);
const defaults=()=>({v:1,tasks:[],sessions:[],reviews:[],revLog:{},goals:[{id:'g1',title:'راجع درس واحد'}],goalLog:{},
 cfg:{focus:25,short:5,long:15,exam:'2027-06-26T06:00',goalMin:60,goalTasks:3,wall:'w1',tone:'light'},
 timer:{mode:'focus',running:false,endAt:0,left:25*60,cycle:0,subject:''}});
let S=defaults();
let ui={tab:'home',q:'',f:'all',sub:'',add:false,open:null,msub:''};
function load(){try{const r=JSON.parse(localStorage.getItem(KEY)||'null');if(r&&Array.isArray(r.tasks)){S=merge(defaults(),r)}}catch(e){}}
function merge(d,r){const o=Object.assign({},d,r);o.cfg=Object.assign({},d.cfg,r.cfg||{});o.timer=Object.assign({},d.timer,r.timer||{});
 ['tasks','sessions','reviews','goals'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=d[k]});
 if(typeof o.goalLog!=='object'||!o.goalLog)o.goalLog={};if(typeof o.revLog!=='object'||!o.revLog)o.revLog={};return o}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('المساحة ممتلئة')}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1800)}
/* ---------- derived ---------- */
const tasksDone=()=>S.tasks.filter(t=>t.done);
const doneOn=d=>S.tasks.filter(t=>t.done&&t.doneAt===d).length;
const focusMin=d=>S.sessions.filter(s=>s.d===d).reduce((a,s)=>a+s.m,0);
function dueNow(){const t=today();return S.tasks.filter(x=>!x.done&&x.date<=t)}
function ringStats(){const t=today(),d=doneOn(t),p=dueNow().length,tot=d+p;return{d,p,tot,pct:tot?Math.round(d/tot*100):0}}
function activeDays(){const s=new Set();S.tasks.forEach(t=>{if(t.done&&t.doneAt)s.add(t.doneAt)});S.sessions.forEach(x=>s.add(x.d));Object.keys(S.goalLog).forEach(k=>{if(S.goalLog[k].length)s.add(k)});Object.keys(S.revLog).forEach(k=>{if(S.revLog[k]>0)s.add(k)});return s}
function streak(){const a=activeDays();let d=today();if(!a.has(d))d=addDays(d,-1);let n=0;while(a.has(d)){n++;d=addDays(d,-1)}return n}
function points(){let m=S.sessions.reduce((a,s)=>a+s.m,0),g=0;Object.keys(S.goalLog).forEach(k=>g+=S.goalLog[k].length);let r=0;Object.keys(S.revLog).forEach(k=>r+=S.revLog[k]);return tasksDone().length*10+m+r*5+g*15}
const TITLES=['مبتدئ','مجتهد','متميز','محترف','بطل','أسطورة'];
function level(){const p=points(),l=Math.floor(p/150)+1;return{p,l,title:TITLES[Math.min(l-1,TITLES.length-1)],into:p%150}}
function subjMin(sub,from){return S.sessions.filter(s=>s.s===sub&&(!from||s.d>=from)).reduce((a,s)=>a+s.m,0)}
function goalsState(){const t=today(),fm=focusMin(t),dt=doneOn(t);const out=[{id:'auto-f',title:'تركيز '+S.cfg.goalMin+' دقيقة',cur:fm,tar:S.cfg.goalMin,auto:true,done:fm>=S.cfg.goalMin},{id:'auto-t',title:'إنجاز '+S.cfg.goalTasks+' مهام',cur:dt,tar:S.cfg.goalTasks,auto:true,done:dt>=S.cfg.goalTasks}];
 const log=S.goalLog[t]||[];S.goals.forEach(g=>out.push({id:g.id,title:g.title,done:log.includes(g.id),manual:true}));return out}
function examDate(){const d=new Date(S.cfg.exam);return isNaN(d)?new Date(2027,5,26,6,0):d}
function smartPlan(){const ex=examDate(),left=Math.max(0,Math.ceil((ex-new Date())/DAY)),t=today(),w=addDays(t,-6);
 const n=left<=30?4:left<=90?3:2,dur=left<=30?60:left<=90?45:30;
 const have=new Set(S.tasks.filter(x=>x.smart&&x.date===t).map(x=>x.smart));
 const arr=SUBJ.map((s,i)=>({s,m7:subjMin(s,w),tot:subjMin(s),i}));
 arr.sort((a,b)=>a.m7-b.m7||a.tot-b.tot||a.i-b.i);
 const last=s=>{const d=S.sessions.filter(x=>x.s===s).map(x=>x.d).sort().pop();return d?diff(d,t):null};
 const pick=arr.slice(0,n).filter(x=>!have.has(x.s));
 return{left,dur,items:pick.map(x=>{const l=last(x.s);const why=x.m7===0?(l===null?'لسه ما ذاكرتهاش':'مذاكرتهاش من '+l+' يوم'):'ذاكرت '+x.m7+' دقيقة بس الأسبوع ده';return{subject:x.s,min:dur,title:'مذاكرة '+x.s+' '+dur+' دقيقة',why}})}}
/* ---------- svg ---------- */
const IC={home:'<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',tasks:'<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',focus:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',rev:'<path d="M4 4v6h6M20 20v-6h-6M20 10A8 8 0 006 6M4 14a8 8 0 0014 4"/>',more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'};
const CHK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const TABS=[['home','الرئيسية'],['tasks','المهام'],['focus','التركيز'],['rev','المراجعة'],['more','المزيد']];
function ring(p,s,w,inner,id){const r=(s-w)/2,c=2*Math.PI*r;return`<div class="ring" style="width:${s}px;height:${s}px"><svg width="${s}" height="${s}"><defs><linearGradient id="g${id||''}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--v)"/><stop offset="1" stop-color="var(--t)"/></linearGradient></defs><circle class="trk" cx="${s/2}" cy="${s/2}" r="${r}" fill="none" stroke-width="${w}"/><circle class="prg" ${id?'id="'+id+'" ':''}style="stroke:url(#g${id||''})" cx="${s/2}" cy="${s/2}" r="${r}" fill="none" stroke-width="${w}" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-Math.max(0,Math.min(100,p))/100)}" data-c="${c}"/></svg><div class="c">${inner}</div></div>`}
const subOpts=(sel,all)=>(all?'<option value="">'+all+'</option>':'<option value="">عام</option>')+SUBJ.map(s=>`<option ${s===sel?'selected':''}>${s}</option>`).join('');
/* ---------- tasks logic ---------- */
function addTask(o){const t={id:uid(),title:o.title.trim(),subject:o.subject||'',date:o.date||today(),rec:o.rec||'none',steps:(o.steps||[]).map(x=>x.trim()).filter(Boolean).map(x=>({t:x,d:false})),done:false,doneAt:null,smart:o.smart||'',next:null};if(!t.title)return null;S.tasks.unshift(t);return t}
function toggleTask(id){const t=S.tasks.find(x=>x.id===id);if(!t)return;
 if(!t.done){t.done=true;t.doneAt=today();t.steps.forEach(s=>s.d=true);
  if(t.rec!=='none'){const step=t.rec==='daily'?1:7;let nd=addDays(t.date,step);while(nd<=today())nd=addDays(nd,step);const n=addTask({title:t.title,subject:t.subject,date:nd,rec:t.rec,steps:t.steps.map(s=>s.t)});if(n)t.next=n.id}
  toast('أحسنت +10 نقاط')}
 else{t.done=false;t.doneAt=null;if(t.next){const i=S.tasks.findIndex(x=>x.id===t.next);if(i>=0&&!S.tasks[i].done&&!S.tasks[i].steps.some(s=>s.d))S.tasks.splice(i,1);t.next=null}}
 save()}
function filtered(){const t=today(),q=ui.q.trim().toLowerCase();return S.tasks.filter(x=>{if(ui.sub&&x.subject!==ui.sub)return false;if(q&&!(x.title.toLowerCase().includes(q)||x.subject.includes(q)))return false;
 if(ui.f==='today')return x.date===t||(!x.done&&x.date<t);if(ui.f==='open')return!x.done;if(ui.f==='done')return x.done;return true}).sort((a,b)=>(a.done-b.done)||a.date.localeCompare(b.date))}
function dateLabel(d){const t=today(),n=diff(t,d);if(n===0)return'النهارده';if(n===1)return'بكرة';if(n===-1)return'امبارح';return d.slice(5).replace('-','/')}
function taskHTML(x,open){const t=today(),late=!x.done&&x.date<t,sd=x.steps.filter(s=>s.d).length;
 const meta=[x.subject?`<span class="tag">${esc(x.subject)}</span>`:'',late?'<span class="late">متأخرة</span>':dateLabel(x.date),x.rec==='daily'?' · كل يوم':x.rec==='weekly'?' · كل أسبوع':'',x.steps.length?` · ${sd}/${x.steps.length} خطوات`:''].join(' ');
 let h=`<div class="task ${x.done?'done':''}"><button class="chk" data-a="tg" data-id="${x.id}" aria-label="إنجاز">${CHK}</button><div class="tt" data-a="ex" data-id="${x.id}"><b>${esc(x.title)}</b><small>${meta}</small>`;
 if(open){h+=`<div class="steps">${x.steps.map((s,i)=>`<div class="step ${s.d?'done':''}"><button class="chk" data-a="st" data-id="${x.id}" data-i="${i}">${CHK}</button><span>${esc(s.t)}</span></div>`).join('')}</div>
 <div class="row mt"><input id="ns-${x.id}" placeholder="خطوة جديدة" style="padding:7px 10px"><button class="btn s" data-a="as" data-id="${x.id}">إضافة</button></div>
 <div class="row mt"><button class="btn s" data-a="tf" data-id="${x.id}">ابدأ تركيز</button><button class="btn s" data-a="tr" data-id="${x.id}">للمراجعة</button><button class="btn s d" data-a="td" data-id="${x.id}">حذف</button></div>`}
 return h+'</div></div>'}
/* ---------- views ---------- */
function vHome(){const r=ringStats(),lv=level(),sp=smartPlan(),t=today(),g=goalsState(),gd=g.filter(x=>x.done).length;
 const list=S.tasks.filter(x=>(!x.done&&x.date<=t)||(x.done&&x.doneAt===t)).sort((a,b)=>a.done-b.done||a.date.localeCompare(b.date));
 const due=S.reviews.filter(x=>!x.mastered&&x.next<=t).length;
 const dt=new Date().toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'});
 return`<div class="top"><div><div class="sub">${dt}</div><h1>روتين</h1></div><span class="lvl">مستوى ${lv.l} · ${lv.title}</span></div>
<div class="cols"><div><div class="card row">${ring(r.pct,124,12,`<b>${r.pct}%</b><span>مكتمل</span>`,'rh')}<div class="col"><div class="big" id="hc">${r.d} من ${r.tot||0} مهام</div><div class="sub">${r.p?'فاضل '+r.p+' النهارده':(r.tot?'خلصت كل مهام النهارده':'مفيش مهام النهارده')}</div><div class="row mt" style="gap:6px;flex-wrap:wrap"><span class="tag">سلسلة ${streak()} يوم</span><span class="tag">${focusMin(t)} دقيقة تركيز</span></div></div></div>
<div class="card"><div class="sub">العد التنازلي لأول امتحان</div><div class="cd" id="cd"></div></div>
<div class="card"><div class="row sp"><b>أهداف النهارده</b><span class="sub">${gd}/${g.length}</span></div><div class="bar mt"><i style="width:${g.length?gd/g.length*100:0}%"></i></div><div class="row mt"><button class="btn s" data-a="go" data-t="more">كل الأهداف</button>${due?`<button class="btn s" data-a="go" data-t="rev">${due} للمراجعة</button>`:''}</div></div></div>
<div><div class="card"><div class="row sp"><b>خطة النهارده الذكية</b>${sp.items.length>1?'<button class="btn s" data-a="spall">أضف الكل</button>':''}</div>
${sp.items.length?sp.items.map((x,i)=>`<div class="sm"><div class="col"><b>${x.title}</b><small>${x.why}</small></div><button class="btn s p" data-a="sp" data-i="${i}" aria-label="أضف">+</button></div>`).join(''):'<div class="empty">الخطة النهارده اتضافت كلها</div>'}
<div class="sub mt">باقي ${sp.left} يوم على الامتحان، مرتبة حسب المواد اللي ذاكرتها أقل</div></div>
<div class="row sp"><h2>مهام النهارده</h2><button class="btn s p" data-a="go" data-t="tasks">+ مهمة</button></div>
<div class="card">${list.length?list.slice(0,8).map(x=>taskHTML(x,false)).join(''):'<div class="empty">مفيش مهام. ضيف مهمة أو من الخطة الذكية</div>'}</div></div></div>`}
function vTasks(){return`<div class="top"><h1>المهام</h1><button class="btn p s" data-a="addt">${ui.add?'إغلاق':'+ مهمة'}</button></div>
${ui.add?`<div class="card"><input id="nt" placeholder="اسم المهمة"><div class="g2"><select id="ns">${subOpts('')}</select><input id="nd" type="date" value="${today()}"></div>
<div class="g2"><select id="nr"><option value="none">من غير تكرار</option><option value="daily">كل يوم</option><option value="weekly">كل أسبوع</option></select><div></div></div>
<textarea id="nst" rows="3" class="mt" placeholder="قسّم لخطوات (كل خطوة في سطر، اختياري)"></textarea><button class="btn p mt" data-a="add" style="width:100%">إضافة المهمة</button></div>`:''}
<input id="q" placeholder="ابحث في المهام..." value="${esc(ui.q)}" style="margin-bottom:10px">
<div class="chips">${[['all','الكل'],['today','النهارده'],['open','المتبقي'],['done','المنجز']].map(([k,n])=>`<button class="chip ${ui.f===k?'on':''}" data-a="fl" data-k="${k}">${n}</button>`).join('')}</div>
<div class="chips"><button class="chip ${ui.sub===''?'on':''}" data-a="fs" data-k="">كل المواد</button>${SUBJ.map(s=>`<button class="chip ${ui.sub===s?'on':''}" data-a="fs" data-k="${s}">${s}</button>`).join('')}</div>
<div class="card" id="tl">${tlist()}</div>`}
function tlist(){const l=filtered();return l.length?l.map(x=>taskHTML(x,ui.open===x.id)).join(''):'<div class="empty">مفيش مهام بالشكل ده</div>'}
const durOf=m=>S.cfg[m]*60;
const fmt=s=>pad(Math.floor(s/60))+':'+pad(s%60);
function tLeft(){const T=S.timer;return T.running?Math.max(0,Math.ceil((T.endAt-Date.now())/1000)):T.left}
function vFocus(){const T=S.timer,left=tLeft(),pct=100-left/durOf(T.mode)*100;const mn={focus:'تركيز',short:'راحة قصيرة',long:'راحة طويلة'};
 return`<div class="top"><h1>التركيز</h1><span class="sub">الجلسة ${T.cycle%4+1} من 4</span></div>
<div class="chips">${['focus','short','long'].map(m=>`<button class="chip ${T.mode===m?'on':''}" data-a="tm" data-k="${m}">${mn[m]}</button>`).join('')}</div>
<div class="cols"><div class="card" style="padding:24px 16px"><div class="row" style="justify-content:center">${ring(pct,220,14,`<span class="tm" id="tt">${fmt(left)}</span><span id="ts">${esc(subj(T.subject))}</span>`,'rt')}</div>
<div class="row" style="justify-content:center;margin-top:20px;gap:10px"><button class="btn" data-a="trs">إعادة</button><button class="btn p" data-a="tgl" style="padding:11px 26px;font-size:16px;white-space:nowrap">${T.running?'إيقاف مؤقت':'ابدأ'}</button><button class="btn" data-a="tsk">تخطي</button></div></div>
<div><div class="card"><div class="sub" style="margin-bottom:6px">المادة</div><select data-ch="tsub">${subOpts(T.subject)}</select>
${[['focus','التركيز'],['short','راحة قصيرة'],['long','راحة طويلة']].map(([k,n])=>`<div class="row sp mt"><span>${n}</span><div class="stp"><button data-a="dur" data-k="${k}" data-d="-1">-</button><span class="num">${S.cfg[k]} د</span><button data-a="dur" data-k="${k}" data-d="1">+</button></div></div>`).join('')}</div>
<div class="card"><div class="row sp"><span>تركيز النهارده</span><b class="num">${focusMin(today())} دقيقة</b></div></div></div></div>`}
function vRev(){const t=today(),act=S.reviews.filter(x=>!x.mastered).sort((a,b)=>a.next.localeCompare(b.next)),due=act.filter(x=>x.next<=t),up=act.filter(x=>x.next>t),ms=S.reviews.filter(x=>x.mastered).length;
 const it=(x,d)=>`<div class="task"><div class="tt" style="cursor:default"><b>${esc(x.title)}</b><small>${x.subject?`<span class="tag">${esc(x.subject)}</span>`:''}مرحلة ${x.stage+1}/5 · ${d?'مستحقة':'بعد '+diff(t,x.next)+' يوم'}</small>${d?`<div class="row mt"><button class="btn s p" data-a="rv" data-id="${x.id}" data-k="ok">راجعتها</button><button class="btn s" data-a="rv" data-id="${x.id}" data-k="no">نسيت</button><button class="btn s d" data-a="rd" data-id="${x.id}">حذف</button></div>`:`<div class="row mt"><button class="btn s d" data-a="rd" data-id="${x.id}">حذف</button></div>`}</div></div>`;
 return`<div class="top"><div><h1>المراجعة</h1><div class="sub">تكرار متباعد: بعد 1 ثم 3 ثم 7 ثم 14 ثم 30 يوم</div></div></div>
<div class="cols"><div class="card"><b>أضف درس للمراجعة</b><input id="rt" class="mt" placeholder="اسم الدرس أو الموضوع"><select id="rs" class="mt">${subOpts('')}</select><button class="btn p mt" data-a="radd" style="width:100%">إضافة</button></div>
<div><div class="card"><b>مستحقة النهارده (${due.length})</b>${due.length?due.map(x=>it(x,1)).join(''):'<div class="empty">مفيش مراجعات النهارده</div>'}</div>
${up.length?`<div class="card"><b>جاية</b>${up.map(x=>it(x,0)).join('')}</div>`:''}${ms?`<div class="sub" style="text-align:center">اتقنت ${ms} موضوع</div>`:''}</div></div>`}
function vMore(){const lv=level(),g=goalsState(),t=today(),w=addDays(t,-6);
 const rows=SUBJ.concat(['']).map(s=>({s,t:subjMin(s,t),w:subjMin(s,w),a:subjMin(s)})),mx=Math.max(1,...rows.map(r=>r.w));
 const walls=[['w1','فاتح',''],['w2','غروب',''],['w3','نعناع',''],['w4','ليلي','d']];const ph=localStorage.getItem(PKEY);
 return`<div class="top"><h1>المزيد</h1></div><div class="cols">
<div><div class="card"><div class="row sp"><span class="lvl">مستوى ${lv.l} · ${lv.title}</span><b class="num">${lv.p} نقطة</b></div><div class="bar mt"><i style="width:${lv.into/150*100}%"></i></div><div class="sub mt">باقي ${150-lv.into} نقطة للمستوى الجاي. مهمة 10، دقيقة تركيز 1، مراجعة 5، هدف 15</div><div class="sub">سلسلة الأيام: ${streak()}</div></div>
<div class="card"><b>أهداف النهارده</b>${g.map(x=>`<div class="sg"><div class="row sp"><span>${x.manual?`<button class="chk ${x.done?'':''}" style="display:inline-grid;vertical-align:middle;margin-inline-end:8px;${x.done?'background:var(--t);border-color:#fff;color:#fff':''}" data-a="gt" data-id="${x.id}">${CHK}</button>`:''}${esc(x.title)}</span>${x.manual?`<button class="btn s d" data-a="gd" data-id="${x.id}">حذف</button>`:`<span class="num">${Math.min(x.cur,x.tar)}/${x.tar}</span>`}</div>${x.auto?`<div class="bar"><i style="width:${Math.min(100,x.cur/x.tar*100)}%"></i></div>`:''}</div>`).join('')}
${g.every(x=>x.done)?'<div class="sm"><div class="col"><b>نجمة النهارده</b><small>خلصت كل الأهداف</small></div></div>':''}
<div class="row mt"><input id="gn" placeholder="هدف صغير جديد"><button class="btn s p" data-a="ga">إضافة</button></div>
<div class="row sp mt"><span>هدف التركيز (دقيقة)</span><div class="stp"><button data-a="gc" data-k="goalMin" data-d="-15">-</button><span class="num">${S.cfg.goalMin}</span><button data-a="gc" data-k="goalMin" data-d="15">+</button></div></div>
<div class="row sp mt"><span>هدف المهام</span><div class="stp"><button data-a="gc" data-k="goalTasks" data-d="-1">-</button><span class="num">${S.cfg.goalTasks}</span><button data-a="gc" data-k="goalTasks" data-d="1">+</button></div></div></div></div>
<div><div class="card"><b>إحصائيات المذاكرة (بالدقيقة)</b>${rows.filter(r=>r.s||r.a).map(r=>`<div class="sg"><div class="row sp"><span>${subj(r.s)}</span><small class="sub num">النهارده ${r.t} · الأسبوع ${r.w} · الكل ${r.a}</small></div><div class="bar"><i style="width:${r.w/mx*100}%"></i></div></div>`).join('')}
<div class="g2 mt"><select id="ms">${subOpts('')}</select><input id="mm" type="number" min="1" max="600" placeholder="دقائق"></div><button class="btn mt" data-a="madd" style="width:100%">إضافة وقت مذاكرة يدوي</button></div>
<div class="card"><b>الخلفية</b><div class="walls">${walls.map(([k,n,c])=>`<div class="wl s${k} ${c} ${S.cfg.wall===k?'on':''}" data-a="wall" data-k="${k}"><span>${n}</span></div>`).join('')}<div class="wl ph ${S.cfg.wall==='photo'?'on':''}" data-a="wall" data-k="photo" style="${ph?`background-image:url(${ph})`:'background:#888'}"><span>صورتي</span></div></div>
<div class="row mt"><button class="btn s" data-a="pick">اختار صورة من الموبايل</button>${S.cfg.wall==='photo'?`<button class="chip ${S.cfg.tone==='light'?'on':''}" data-a="tone" data-k="light">واجهة فاتحة</button><button class="chip ${S.cfg.tone==='dark'?'on':''}" data-a="tone" data-k="dark">واجهة غامقة</button>`:''}</div></div>
<div class="card"><b>موعد أول امتحان</b><input id="ex" type="datetime-local" class="mt" value="${S.cfg.exam}"><button class="btn s mt" data-a="exs">حفظ</button></div>
<div class="card"><b>نسخة احتياطية</b><div class="sub">الحفظ تلقائي على الجهاز. صدّر نسخة عشان تحتفظ بيها.</div><div class="row mt"><button class="btn s p" data-a="exp">تصدير</button><button class="btn s" data-a="imp">استيراد</button><button class="btn s d" data-a="rst">مسح كل شيء</button></div></div></div></div>`}
const V={home:vHome,tasks:vTasks,focus:vFocus,rev:vRev,more:vMore};
function render(keepScroll){const y=window.scrollY;$('#view').innerHTML=V[ui.tab]();$('#nav').innerHTML=TABS.map(([k,n])=>`<button class="${ui.tab===k?'on':''}" data-a="go" data-t="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>${n}</button>`).join('');paintCd();if(keepScroll)window.scrollTo(0,y);else window.scrollTo(0,0)}
function paintCd(){const el=$('#cd');if(!el)return;let ms=examDate()-new Date();if(ms<=0){el.innerHTML='<div style="grid-column:1/-1"><b>الامتحان بدأ</b></div>';return}const d=Math.floor(ms/DAY),h=Math.floor(ms%DAY/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);el.innerHTML=`<div><b>${d}</b><span>يوم</span></div><div><b>${pad(h)}</b><span>ساعة</span></div><div><b>${pad(m)}</b><span>دقيقة</span></div><div><b>${pad(s)}</b><span>ثانية</span></div>`}
/* ---------- theme ---------- */
function applyTheme(){const b=$('.bg'),w=S.cfg.wall,ph=localStorage.getItem(PKEY);b.className='bg';b.style.backgroundImage='';
 let dark=false;if(w==='photo'&&ph){b.style.backgroundImage=`url(${ph})`;dark=S.cfg.tone==='dark'}else{const k=w==='photo'?'w1':w;b.classList.add(k);dark=k==='w4'}
 document.body.classList.toggle('dark',dark);const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark?'#0a0820':'#b5dcff'}
/* ---------- timer ---------- */
let ac;function beep(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();[0,.28,.56].forEach(o=>{const s=ac.createOscillator(),g=ac.createGain();s.frequency.value=880;s.connect(g);g.connect(ac.destination);const t=ac.currentTime+o;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);s.start(t);s.stop(t+.25)})}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function finishTimer(){const T=S.timer;T.running=false;if(T.mode==='focus'){S.sessions.push({id:uid(),d:today(),m:S.cfg.focus,s:T.subject});T.cycle++;T.mode=T.cycle%4===0?'long':'short';toast('انتهت جلسة التركيز +'+S.cfg.focus+' نقطة')}else{T.mode='focus';toast('الراحة خلصت')}T.left=durOf(T.mode);T.endAt=0;save();beep();render(true)}
function tick(){const T=S.timer;if(T.running){const l=tLeft();if(l<=0){finishTimer();return}if(ui.tab==='focus'){const a=$('#tt');if(a)a.textContent=fmt(l);const r=$('#rt');if(r){const c=+r.dataset.c;r.style.strokeDashoffset=c*(l/durOf(T.mode))}}document.title=fmt(l)+' · روتين'}else if(document.title!=='روتين')document.title='روتين';if(ui.tab==='home')paintCd()}
/* ---------- actions ---------- */
const A={
 go(e){ui.tab=e.dataset.t;ui.add=false;render()},
 tg(e){toggleTask(e.dataset.id);ui.tab==='tasks'?refreshTasks():render(true)},
 ex(e){const id=e.dataset.id;ui.open=ui.open===id?null:id;if(ui.tab==='tasks')refreshTasks();else{ui.tab='tasks';ui.f='all';render()}},
 st(e){const t=S.tasks.find(x=>x.id===e.dataset.id);if(t&&t.steps[+e.dataset.i]){t.steps[+e.dataset.i].d=!t.steps[+e.dataset.i].d;save();refreshTasks()}},
 as(e){const i=$('#ns-'+e.dataset.id),t=S.tasks.find(x=>x.id===e.dataset.id);if(t&&i&&i.value.trim()){t.steps.push({t:i.value.trim(),d:false});if(t.done){t.done=false;t.doneAt=null}save();refreshTasks()}},
 td(e){if(!confirm('حذف المهمة؟'))return;S.tasks=S.tasks.filter(x=>x.id!==e.dataset.id);ui.open=null;save();refreshTasks()},
 tf(e){const t=S.tasks.find(x=>x.id===e.dataset.id);if(t){S.timer.subject=t.subject;if(!S.timer.running){S.timer.mode='focus';S.timer.left=durOf('focus')}save();ui.tab='focus';render()}},
 tr(e){const t=S.tasks.find(x=>x.id===e.dataset.id);if(t){addReview(t.title,t.subject);toast('اتضافت للمراجعة')}},
 addt(){ui.add=!ui.add;render(true)},
 add(){const t=addTask({title:$('#nt').value,subject:$('#ns').value,date:$('#nd').value||today(),rec:$('#nr').value,steps:$('#nst').value.split('\n')});if(!t){toast('اكتب اسم المهمة');return}save();ui.add=false;toast('اتضافت');render(true)},
 fl(e){ui.f=e.dataset.k;render(true)},fs(e){ui.sub=e.dataset.k;render(true)},
 sp(e){const p=smartPlan().items[+e.dataset.i];if(p){addTask({title:p.title,subject:p.subject,smart:p.subject});save();toast('اتضافت للمهام');render(true)}},
 spall(){const p=smartPlan().items;p.forEach(x=>addTask({title:x.title,subject:x.subject,smart:x.subject}));save();toast('اتضافت '+p.length+' مهام');render(true)},
 tm(e){const T=S.timer;if(T.running)return toast('أوقف المؤقت الأول');T.mode=e.dataset.k;T.left=durOf(T.mode);save();render(true)},
 tgl(){const T=S.timer;if(T.running){T.left=tLeft();T.running=false;T.endAt=0}else{if(T.left<=0)T.left=durOf(T.mode);T.running=true;T.endAt=Date.now()+T.left*1000;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume()}catch(x){}}save();render(true)},
 trs(){const T=S.timer;T.running=false;T.endAt=0;T.left=durOf(T.mode);save();render(true)},
 tsk(){const T=S.timer;T.running=false;T.endAt=0;if(T.mode==='focus'){T.cycle++;T.mode=T.cycle%4===0?'long':'short'}else T.mode='focus';T.left=durOf(T.mode);save();render(true)},
 dur(e){const k=e.dataset.k,lim={focus:[5,120],short:[1,30],long:[5,60]}[k];const v=S.cfg[k]+(+e.dataset.d)*(k==='focus'?5:k==='long'?5:1);S.cfg[k]=Math.max(lim[0],Math.min(lim[1],v));if(!S.timer.running&&S.timer.mode===k)S.timer.left=durOf(k);save();render(true)},
 radd(){const t=$('#rt').value.trim();if(!t){toast('اكتب اسم الدرس');return}addReview(t,$('#rs').value);toast('اتضافت، أول مراجعة بكرة');render(true)},
 rv(e){const x=S.reviews.find(r=>r.id===e.dataset.id);if(!x)return;const t=today();if(e.dataset.k==='ok'){x.stage++;S.revLog[t]=(S.revLog[t]||0)+1;if(x.stage>=INTERVALS.length){x.mastered=true;x.next=null;toast('اتقنته')}else{x.next=addDays(t,INTERVALS[x.stage])}}else{x.stage=0;x.next=addDays(t,1)}save();render(true)},
 rd(e){S.reviews=S.reviews.filter(r=>r.id!==e.dataset.id);save();render(true)},
 gt(e){const t=today(),l=S.goalLog[t]=S.goalLog[t]||[],i=l.indexOf(e.dataset.id);i>=0?l.splice(i,1):l.push(e.dataset.id);save();render(true)},
 gd(e){S.goals=S.goals.filter(g=>g.id!==e.dataset.id);save();render(true)},
 ga(){const v=$('#gn').value.trim();if(!v)return toast('اكتب الهدف');S.goals.push({id:uid(),title:v});save();render(true)},
 gc(e){const k=e.dataset.k,v=S.cfg[k]+(+e.dataset.d);S.cfg[k]=Math.max(k==='goalMin'?15:1,Math.min(k==='goalMin'?600:30,v));save();render(true)},
 madd(){const m=Math.round(+$('#mm').value);if(!(m>=1&&m<=600))return toast('اكتب عدد دقائق صحيح');S.sessions.push({id:uid(),d:today(),m,s:$('#ms').value});save();toast('اتضافت '+m+' دقيقة');render(true)},
 wall(e){const k=e.dataset.k;if(k==='photo'&&!localStorage.getItem(PKEY))return A.pick();S.cfg.wall=k;save();applyTheme();render(true)},
 tone(e){S.cfg.tone=e.dataset.k;save();applyTheme();render(true)},
 pick(){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=()=>readPhoto(f.files[0]);f.click()},
 exs(){const v=$('#ex').value;if(!v||isNaN(new Date(v)))return toast('اختار تاريخ صحيح');S.cfg.exam=v;save();toast('اتحفظ');render(true)},
 exp(){const o=JSON.stringify(S,null,1),b=new Blob([o],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='routine-backup-'+today()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('اتصدّرت')},
 imp(){$('#imp').click()},
 rst(){if(confirm('مسح كل البيانات نهائيا؟')&&confirm('متأكد؟ مفيش رجوع')){localStorage.removeItem(KEY);localStorage.removeItem(PKEY);S=defaults();applyTheme();ui={tab:'home',q:'',f:'all',sub:'',add:false,open:null};render()}}
};
function addReview(title,sub){S.reviews.push({id:uid(),title,subject:sub||'',stage:0,next:addDays(today(),1),mastered:false});save()}
function refreshTasks(){const l=$('#tl');if(l)l.innerHTML=tlist();else render(true)}
function readPhoto(f){if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const m=1100,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);try{localStorage.setItem(PKEY,c.toDataURL('image/jpeg',.8));S.cfg.wall='photo';save();applyTheme();render(true);toast('اتغيرت الخلفية')}catch(e){toast('الصورة كبيرة')}};im.onerror=()=>toast('الصورة مش مدعومة');im.src=r.result};r.readAsDataURL(f)}
document.addEventListener('click',e=>{if(e.target.closest('input,select,textarea'))return;const t=e.target.closest('[data-a]');if(t&&A[t.dataset.a]){e.preventDefault();A[t.dataset.a](t)}});
document.addEventListener('input',e=>{if(e.target.id==='q'){ui.q=e.target.value;refreshTasks()}});
document.addEventListener('change',e=>{if(e.target.dataset.ch==='tsub'){S.timer.subject=e.target.value;save();const s=$('#ts');if(s)s.textContent=subj(S.timer.subject)}if(e.target.id==='imp'){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!o||!Array.isArray(o.tasks))throw 0;S=merge(defaults(),o);save();applyTheme();render();toast('اتستورد')}catch(x){toast('الملف مش صالح')}};r.readAsText(f);e.target.value=''}});
document.addEventListener('visibilitychange',tick);
load();
if(S.timer.running&&Date.now()>=S.timer.endAt){const T=S.timer;if(T.mode==='focus'){S.sessions.push({id:uid(),d:today(),m:S.cfg.focus,s:T.subject});T.cycle++;T.mode=T.cycle%4===0?'long':'short'}else T.mode='focus';T.running=false;T.left=durOf(T.mode);T.endAt=0;save()}
const h=location.hash.slice(1);if(V[h])ui.tab=h;
applyTheme();render();setInterval(tick,500);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
window.__R={get S(){return S},set S(v){S=v},ui,A,render,save,smartPlan,streak,points,level,ringStats,addTask,toggleTask,goalsState,applyTheme,tick,tLeft};
})();
