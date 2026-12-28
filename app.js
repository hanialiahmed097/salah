'use strict';
const CFG_KEY='salah.cfg.v1', READ_KEY='salah.read.v1';
const PRAYERS=[{k:'fajr',n:'الفجر'},{k:'dhuhr',n:'الظهر'},{k:'asr',n:'العصر'},{k:'maghrib',n:'المغرب'},{k:'isha',n:'العشاء'}];
const CITIES=[
 {n:'الغردقة',lat:27.2579,lng:33.8116},{n:'سفاجا',lat:26.7456,lng:33.9372},{n:'القاهرة',lat:30.0444,lng:31.2357},
 {n:'الجيزة',lat:30.0131,lng:31.2089},{n:'الإسكندرية',lat:31.2001,lng:29.9187},{n:'المنصورة',lat:31.0409,lng:31.3785},
 {n:'طنطا',lat:30.7865,lng:31.0004},{n:'بورسعيد',lat:31.2653,lng:32.3019},{n:'السويس',lat:29.9668,lng:32.5498},
 {n:'الإسماعيلية',lat:30.5965,lng:32.2715},{n:'دمياط',lat:31.4165,lng:31.8133},{n:'الزقازيق',lat:30.5877,lng:31.5020},
 {n:'دمنهور',lat:31.0341,lng:30.4682},{n:'الفيوم',lat:29.3084,lng:30.8428},{n:'بني سويف',lat:29.0661,lng:31.0994},
 {n:'المنيا',lat:28.1099,lng:30.7503},{n:'أسيوط',lat:27.1809,lng:31.1837},{n:'سوهاج',lat:26.5591,lng:31.6957},
 {n:'قنا',lat:26.1551,lng:32.7160},{n:'الأقصر',lat:25.6872,lng:32.6396},{n:'أسوان',lat:24.0889,lng:32.8998},
 {n:'مرسى علم',lat:25.0700,lng:34.9000},{n:'شرم الشيخ',lat:27.9158,lng:34.3300},{n:'دهب',lat:28.5091,lng:34.5136},
 {n:'العين السخنة',lat:29.6000,lng:32.3300},{n:'مكة المكرمة',lat:21.4225,lng:39.8262},{n:'المدينة المنورة',lat:24.4672,lng:39.6111}
];
const METHODS=[['Egyptian','الهيئة المصرية العامة للمساحة'],['UmmAlQura','أم القرى — مكة'],['MuslimWorldLeague','رابطة العالم الإسلامي'],['Karachi','جامعة العلوم الإسلامية — كراتشي'],['NorthAmerica','ISNA — أمريكا الشمالية']];

const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const AR_D='٠١٢٣٤٥٦٧٨٩';
const ard=s=>String(s);
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayISO=()=>iso(new Date());
const isoToDmy=s=>{if(!s)return '';const [y,m,d]=s.split('-');return `${d}/${m}/${y}`;};
function dmyToIso(t){
  const m=String(t||'').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if(!m)return null;
  let [_,d,mo,y]=m; if(y.length===2)y='20'+y;
  const dd=+d,mm=+mo,yy=+y;
  if(mm<1||mm>12||dd<1||dd>31)return null;
  const dt=new Date(yy,mm-1,dd);
  if(dt.getFullYear()!==yy||dt.getMonth()!==mm-1||dt.getDate()!==dd)return null;
  return iso(dt);
}
function daysBetween(a,b){const [y1,m1,d1]=a.split('-').map(Number),[y2,m2,d2]=b.split('-').map(Number);
  return Math.round((Date.UTC(y2,m2-1,d2)-Date.UTC(y1,m1-1,d1))/86400000);}
function addDays(isoStr,n){const [y,m,d]=isoStr.split('-').map(Number);const dt=new Date(Date.UTC(y,m-1,d+n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth()+1)}-${pad(dt.getUTCDate())}`;}
function fmtTime(d){return `${pad(d.getHours())}:${pad(d.getMinutes())}`;}
function period(d){return d.getHours()<12?'ص':'م';}
function fmtTimeAr(d){return fmtTime(d);}

function loadCfg(){
  const def={city:{n:'الغردقة',lat:27.2579,lng:33.8116},gps:false,locSet:false,method:'Egyptian',
    adhan:{on:true,sheikhId:'alafasy',file:'audio/adhan-alafasy.mp3',fajrOn:true,fajrFile:'audio/adhan-fajr.mp3',announce:true},preAdhan:{on:true,min:10},khatmaStart:todayISO(),notify:false,lastNotified:{}};
  try{const s=JSON.parse(localStorage.getItem(CFG_KEY)||'{}');return Object.assign({},def,s,{adhan:Object.assign({},def.adhan,s.adhan||{})});}
  catch(e){return def;}
}
let cfg=loadCfg();
function saveCfg(){localStorage.setItem(CFG_KEY,JSON.stringify(cfg));}
function loadRead(){try{return JSON.parse(localStorage.getItem(READ_KEY)||'{}')}catch(e){return {}}}
function saveRead(o){localStorage.setItem(READ_KEY,JSON.stringify(o));}

// ---- hijri ----
const HIJRI_FMT=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'});
function hijriParts(date){
  const parts=HIJRI_FMT.formatToParts(new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate(),12)));
  const g=t=>Number((parts.find(p=>p.type===t)||{}).value);
  return {y:g('year'),m:g('month'),d:g('day')};
}
const HIJRI_MONTHS=['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
function hijriLabel(date){const h=hijriParts(date);return `${ard(h.d)} ${HIJRI_MONTHS[h.m-1]} ${ard(h.y)} هـ`;}

// ---- prayer times ----
let times=null;
function computeTimes(){
  const c=new adhan.Coordinates(cfg.city.lat,cfg.city.lng);
  const p=adhan.CalculationMethod[cfg.method]?adhan.CalculationMethod[cfg.method]():adhan.CalculationMethod.Egyptian();
  p.madhab=adhan.Madhab.Shafi;
  if(p.adjustments)p.adjustments.dhuhr=-1;
  const now=new Date();
  const pt=new adhan.PrayerTimes(c,now,p);
  times={fajr:pt.fajr,dhuhr:pt.dhuhr,asr:pt.asr,maghrib:pt.maghrib,isha:pt.isha,sunrise:pt.sunrise};
  const tom=new Date(now.getTime()+86400000);
  const pt2=new adhan.PrayerTimes(c,tom,p);
  times.tomorrowFajr=pt2.fajr;
  return times;
}
function nextPrayer(){
  const now=new Date();
  for(const p of PRAYERS){if(times[p.k]>now)return {p,at:times[p.k]};}
  return {p:PRAYERS[0],at:times.tomorrowFajr,tomorrow:true};
}
// ---- khatma ----
function khatmaDay(){const d=daysBetween(cfg.khatmaStart,todayISO());return d+1;}
function portionFor(day,idx){
  if(day<1)return null;
  const juz=((day-1)%30)+1;
  return {juz,idx,day,cycle:Math.floor((day-1)/30)+1};
}
let PARTS=null, SURAHS=null, DUAS=null, ADHAN_LIST=[], ADHKAR=[];
async function loadStatic(){
  const [p,s,d,a,k]=await Promise.all([
    fetch('data/parts.json').then(r=>r.json()),
    fetch('data/surahs.json').then(r=>r.json()),
    fetch('data/duas.json').then(r=>r.json()),
    fetch('data/adhan.json').then(r=>r.json()).catch(()=>[]),
    fetch('data/adhkar.json').then(r=>r.json()).catch(()=>[])
  ]);
  PARTS=p;SURAHS=s;DUAS=d;
  ADHAN_LIST=Array.isArray(a)?a:[];
  ADHKAR=Array.isArray(k)?k:[];
}
function surahName(n){return (SURAHS&&SURAHS[n-1]&&SURAHS[n-1].name)||('سورة '+n);}
const juzCache={};
async function getJuz(n){
  if(juzCache[n])return juzCache[n];
  const d=await fetch(`data/juz/${pad(n)}.json`).then(r=>r.json());
  juzCache[n]=d;return d;
}
function readKey(day,idx){return `${cfg.khatmaStart}|${day}|${idx}`;}
function isRead(day,idx){return !!loadRead()[readKey(day,idx)];}
function juzDoneCount(){
  const r=loadRead();const pre=cfg.khatmaStart+'|';let n=0;
  for(let d=1;d<=30;d++){let all=true;for(let i=0;i<5;i++){if(!r[pre+d+'|'+i]){all=false;break;}}if(all)n++;}
  return n;
}
function readCount(){const r=loadRead();const pre=cfg.khatmaStart+'|';let c=0;for(const k in r){if(k.startsWith(pre))c++;}return c;}

// ---- render ----
function renderHome(){
  const now=new Date();
  $('#hijri').textContent=hijriLabel(now);
  $('#locLabel').innerHTML='<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:currentColor;vertical-align:-1px;margin-inline-end:4px"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>'+cfg.city.n;
  $('#gregDate').textContent=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long'}).format(now);
  const np=nextPrayer();
  $('#nextName').textContent=np.tomorrow?('فجر الغد'):np.p.name;
  $('#nextTime').textContent=fmtTimeAr(np.at);
  tickCountdown();
  // prayer rows
  const day=khatmaDay();
  const wrap=$('#prayers');
  wrap.innerHTML='<div class="card-title"><span>مواقيت النهاردة</span><span>'+cfg.city.n+'</span></div>';
  PRAYERS.forEach((p,i)=>{
    const t=times[p.k];
    const pr=portionFor(day,i);
    const done=pr?isRead(day,i):false;
    const row=document.createElement('div');
    row.className='prow'+(np.p.k===p.k&&!np.tomorrow?' next':'');
    row.innerHTML=`<span class="pdot${done?' done':''}"></span>
      <span class="pname">${p.n}</span>
      <span class="pinfo">${pr?`الجزء ${ard(pr.juz)} · ${partRangeText(pr.juz,i)}`:'—'}</span>
      <span class="ptime">${fmtTimeAr(t)}</span>`;
    row.onclick=()=>openPrayer(i);
    wrap.appendChild(row);
    if(p.k==='fajr'){
      const sr=document.createElement('div');
      sr.className='prow sunrise';
      sr.innerHTML=`<span class="pdot"></span><span class="pname" style="font-weight:600;color:#5c6b63">الشروق</span><span class="pinfo"></span><span class="ptime" style="color:#8a6420">${fmtTime(times.sunrise)}</span>`;
      wrap.appendChild(sr);
    }
  });
  renderKhatma();
  renderQadr(now);
}
function partRangeText(juz,idx){
  const p=PARTS[juz-1].parts[idx];
  if(!p)return '—';
  const [s1,a1,s2,a2]=p;
  if(s1===s2)return `${surahName(s1)} ${ard(a1)}–${ard(a2)}`;
  return `${surahName(s1)} ${ard(a1)} – ${surahName(s2)} ${ard(a2)}`;
}
let cdTimer=null;
function tickCountdown(){
  const np=nextPrayer();
  const ms=np.at-new Date();
  const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
  $('#nextIn').textContent=(h>0?`بعد ${ard(h)} ساعة و${ard(m)} دقيقة`:`بعد ${ard(m)} دقيقة و${ard(pad(s))} ثانية`);
}
function renderKhatma(){
  const day=khatmaDay();
  const pr=portionFor(day,0);
  const el=$('#khatma');
  if(day<1){
    el.innerHTML=`<div class="card-title"><span>الختمة</span></div>
      <p class="note">الختمة هتبدأ ${cfg.khatmaStart}. الجزء الأول: ${surahName(1)}.</p>`;
    return;
  }
  const juz=pr.juz, cycle=pr.cycle;
  const done=readCount();
  const juzDone=juzDoneCount();
  const pct=Math.min(100,Math.round(done/150*100));
  const remainingJuz=Math.max(0,30-juz+ (done%5===4?0:0));
  el.innerHTML=`<div class="card-title"><span>ختمة القرآن${cycle>1?` — الختمة ${ard(cycle)}`:''}</span><span>يوم ${ard(Math.min(day,30))} من ٣٠</span></div>
    <div class="kmeta"><span>النهاردة: الجزء ${ard(juz)}</span><span>${surahName(PARTS[juz-1].parts[0][0])} — ${surahName(PARTS[juz-1].parts[4][2])}</span></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <div class="kgrid">
      <div class="kcell"><b>${ard(pct)}%</b><span>من الختمة</span></div>
      <div class="kcell"><b>${ard(juzDone)}</b><span>جزء مقروء من 30</span></div>
      <div class="kcell"><b>${ard(Math.max(0,30-juzDone))}</b><span>جزء فاضل</span></div>
    </div>
    <button class="btn btn-ghost btn-block btn-sm" id="goToday">اقرأ جزء النهاردة</button>
    <div id="shareLine" class="shareline" hidden></div>`;
  const b=$('#goToday');
  if(b)b.onclick=()=>openPrayer(0);
  const sl=$('#shareLine');
  if(sl){
    if(!cfg.share){sl.hidden=true;}
    else{
      sl.hidden=false;
      const others=(SHARE_STATE.members||[]).filter(m=>m.mid!==myMid());
      if(SHARE_STATE.err==='notfound')sl.innerHTML='كود الختمة مش موجود على السيرفر — راجع الإعدادات.';
      else if(!others.length)sl.innerHTML='الختمة المشتركة: الكود <b>'+esc(cfg.share.code)+'</b> — ابعت الكود للي معاك.';
      else sl.innerHTML='معاك في الختمة: '+others.map(m=>esc(m.name||'صاحبك')+' <b>'+ard((m.juz||[]).length)+'</b> جزء').join(' · ');
    }
  }
}
function isQadrNight(now){
  const h=hijriParts(now);
  const nights=[21,23,25,27,29];
  if(h.m===9&&nights.includes(h.d))return true;
  if(now.getHours()>=18){const t=new Date(now.getTime()+86400000);const h2=hijriParts(t);return h2.m===9&&nights.includes(h2.d);}
  return false;
}
function renderQadr(now){
  const el=$('#qadr');
  if(!isQadrNight(now)){el.hidden=true;}else{
    el.hidden=false;
    const q=DUAS.filter(d=>d.when==='qadr');
    el.innerHTML=`<div class="card-title"><span>ليلة القدر</span><span>العشر الأواخر من رمضان</span></div>`+
      q.map(d=>`<p style="margin-bottom:10px">${d.text}</p><div class="dsrc" style="color:#cfe3d8">${d.source}</div>`).join('');
  }
  const r=$('#ramadan');const h=hijriParts(now);
  if(h.m===9){r.hidden=false;r.innerHTML=`<div class="card-title"><span>رمضان كريم</span><span>${ard(h.d)} رمضان</span></div>
    <p class="note" style="margin:0">ربنا يتقبل. جزء النهاردة ${ard(portionFor(khatmaDay(),0)?.juz||1)}.</p>`;}
  else r.hidden=true;
}

// ---- prayer sheet ----
let currentIdx=0;
async function openPrayer(idx){
  currentIdx=idx;
  const day=khatmaDay(); const pr=portionFor(day,idx);
  const p=PRAYERS[idx];
  $('#psTitle').textContent=p.n+' — '+fmtTimeAr(times[p.k]);
  $('#psSub').textContent=`يوم ${ard(Math.min(Math.max(day,1),30))} · الجزء ${ard(pr?pr.juz:1)}`;
  const body=$('#psBody');
  body.innerHTML='<div class="note">بيتحمّل…</div>';
  const _ls=$('#locSheet'); if(_ls)_ls.hidden=true;
  $('#prayerSheet').hidden=false;
  if(!pr){body.innerHTML='<div class="note">الختمة لسه مبدأتش.</div>';return;}
  let juz;
  try{juz=await getJuz(pr.juz);}catch(e){body.innerHTML='<div class="note">مش قادر أجيب الجزء. اتأكد من النت وجرب تاني.</div>';return;}
  const spec=PARTS[pr.juz-1].parts[idx];
  const done=isRead(day,idx);
  let html=`<div class="seg"><span>الجزء ${ard(pr.juz)} — ${PART_ORD[idx]}</span><span class="chip">${partRangeText(pr.juz,idx)}</span></div>`;
  html+=renderAyat(juz,spec);
  html+=`<button class="btn ${done?'btn-primary':'btn-ghost'} btn-block" id="markRead" ${done?'disabled':''}>${done?'✓ قريت الجزء ده':'علّم إني قريت'}</button>`;
  const duas=DUAS.filter(d=>d.when==='after'||d.when==='quran'||(d.when==='qadr'&&isQadrNight(new Date())));
  html+='<div class="card-title" style="margin:22px 0 4px">أدعية بعد الصلاة</div>';
  html+=duas.map(d=>{
    const txt=d.quran?'' : d.text;
    return `<div class="dua"><div class="dtext">${txt}</div>
      <div class="dsrc"><span>${d.source}</span>${d.repeat?`<span class="rep">× ${d.repeat}</span>`:''}</div></div>`;
  }).join('');
  html+='<div class="note">النص القرآني من مصحف عثماني (رواية حفص عن عاصم) — مصدره alquran.cloud، ومتشيّك آية آية عند البناء.</div>';
  body.innerHTML=html;
  const mr=$('#markRead');
  if(mr)mr.onclick=()=>{const r=loadRead();r[readKey(day,idx)]=Date.now();saveRead(r);toast('تسجّل. ربنا يتقبل.');if(cfg.share)fsPush().then(()=>fsPull()).then(()=>{renderHome();}).catch(()=>{});openPrayer(idx);renderHome();};
}
const PART_ORD=['الربع الأول','الربع التاني','الربع التالت','الربع الرابع','الربع الخامس'];
function renderAyat(juz,spec){
  const [s1,a1,s2,a2]=spec;
  const inRange=juz.ayahs.filter(([s,a])=> (s>s1||(s===s1&&a>=a1)) && (s<s2||(s===s2&&a<=a2)));
  let out='',cur=null,lastS=0;
  const flush=()=>{if(cur!==null){out+=`<div class="ayat">${cur}</div>`;cur=null;}};
  for(const [s,a,t] of inRange){
    if(s!==lastS){
      flush();
      out+=`<div class="surah-head">سورة ${surahName(s)}</div>`;
      if(a===1&&s!==1&&s!==9)out+='<div class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
      lastS=s;cur='';
    }
    cur+=`<span class="ayah">${t} <span class="num">${ard(a)}</span></span> `;
  }
  flush();
  return out;
}
// ---- settings ----
function renderSettings(){
  const opts=CITIES.map(c=>`<option value="${c.n}" ${cfg.city.n===c.n&&!cfg.gps?'selected':''}>${c.n}</option>`).join('');
  const meth=METHODS.map(([v,l])=>`<option value="${v}" ${cfg.method===v?'selected':''}>${l}</option>`).join('');
  const nstat=(typeof Notification!=='undefined')?(Notification.permission==='granted'?'مفعّل':Notification.permission==='denied'?'مرفوض من المتصفح':'مش مفعّل'):'المتصفح مش بيدعم';
  $('#stBody').innerHTML=`
  <div class="field">
    <label>الموقع المحفوظ</label>
    <div class="hint" style="margin:0 0 8px">${cfg.gps?('إحداثيات موقعك: '+cfg.city.lat+', '+cfg.city.lng):('المدينة: '+cfg.city.n+' ('+cfg.city.lat+', '+cfg.city.lng+')')}</div>
    <select id="citySel"><option value="__gps" ${cfg.gps?'selected':''}>تحديث موقعي (GPS)</option>${opts}</select>
    <div class="hint">الموقع بيتحفظ مرة واحدة، والمواقيت بتتحسب من الإحداثيات المحفوظة من غير نت.</div>
  </div>
  <div class="field">
    <label>طريقة الحساب</label>
    <select id="methSel">${meth}</select>
  </div>
  <div class="switch">
    <div><div class="st">الأذان صوت</div><div class="sd">${adhanName()?('الشيخ: '+adhanName()):(ADHAN_LIST.length?'اختار الشيخ تحت':'لسه مفيش ملفات أذان مركّبة')}</div></div>
    <label class="toggle"><input type="checkbox" id="adhanOn" ${cfg.adhan.on?'checked':''}><i></i></label>
  </div>
  <div class="switch">
    <div><div class="st">إعلان قبل الأذان</div><div class="sd">«حان الآن موعد أذان …» وبعده الأذان على طول</div></div>
    <label class="toggle"><input type="checkbox" id="annOn" ${cfg.adhan.announce!==false?'checked':''}><i></i></label>
  </div>
  <div class="field" style="margin-top:12px">
    <label>الشيخ</label>
    <div class="hint" style="margin:0 0 8px">أذان الفجر دايماً بنسخة «الصلاة خير من النوم»؛ باقي الصلوات بالشيخ اللي تختاره.</div>
    <div id="sheikhList">${ADHAN_LIST.length?ADHAN_LIST.map(s=>`
      <label class="srow"><input type="radio" name="sheikh" value="${s.id}" ${cfg.adhan.sheikhId===s.id?'checked':''}>
        <span class="sname">${s.name}</span><span class="sdur">${s.dur||''}</span>
        <button type="button" class="btn btn-ghost btn-sm prev" data-file="${s.file}">سمّع</button></label>`).join(''):'<div class="hint">هيتركّبوا قريب</div>'}
    </div>
  </div>
  <div class="field" style="margin-top:16px">
    <label>تنبيه قبل الأذان</label>
    <div class="switch" style="border:0;padding:0 0 8px">
      <div><div class="st">نبّهني قبل الأذان</div><div class="sd">${cfg.preAdhan.on?('قبل '+cfg.preAdhan.min+' دقيقة'):'مقفول'}</div></div>
      <label class="toggle"><input type="checkbox" id="preOn" ${cfg.preAdhan.on?'checked':''}><i></i></label>
    </div>
    <div class="segbtns">
      ${[5,10,15].map(m=>`<button class="segbtn ${cfg.preAdhan.min===m?'active':''}" data-pre="${m}">${m} دقايق</button>`).join('')}
    </div>
  </div>
  <div class="field" style="margin-top:16px">
    <label>إشعار الصلاة</label>
    <div class="hint" style="margin:0 0 8px">${nstat}</div>
    ${(typeof Notification!=='undefined'&&Notification.permission==='granted')
      ? '<div class="okline">الإشعارات مفعّلة ✓</div>'
      : '<button class="btn btn-primary btn-block" id="notifyBtn">فعّل الإشعارات</button>'}
  </div>
  <div class="field" style="margin-top:16px">
    <label>بداية الختمة</label>
    <input type="text" id="kstart" inputmode="numeric" placeholder="يوم/شهر/سنة" value="${isoToDmy(cfg.khatmaStart)}">
    <div class="hint">${hijriLabel(new Date(cfg.khatmaStart+'T12:00:00'))} · ٣٠ جزء على ٣٠ يوم، جزء كل يوم مقسوم على الصلوات الخمس.</div>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button class="btn btn-ghost btn-sm" id="startToday">ابدأ من النهاردة</button>
      <button class="btn btn-ghost btn-sm" id="startRamadan">ابدأ من أول رمضان</button>
    </div>
  </div>
  <div class="field" style="margin-top:16px">
    <label>الختمة المشتركة</label>
    ${shareHtml()}
  </div>
  <div class="field">
    <label>إعادة ضبط</label>
    <button class="btn btn-ghost btn-sm" id="resetRead">امسح علامات القراءة</button>
  </div>
  <div class="note">الأدعية من المأثور، ومصادرها مكتوبة تحت كل دعاء. النص القرآني من مصحف عثماني (حفص).</div>`;
  $('#citySel').onchange=e=>{
    if(e.target.value==='__gps'){askGPS();}
    else{cfg.gps=false;cfg.locSet=true;const c=CITIES.find(x=>x.n===e.target.value);cfg.city={n:c.n,lat:c.lat,lng:c.lng};}
    saveCfg();computeTimes();renderHome();renderSettings();
  };
  $('#methSel').onchange=e=>{cfg.method=e.target.value;saveCfg();computeTimes();renderHome();};
  $('#adhanOn').onchange=e=>{cfg.adhan.on=e.target.checked;saveCfg();};
  const an=$('#annOn'); if(an)an.onchange=e=>{cfg.adhan.announce=e.target.checked;saveCfg();};
  document.querySelectorAll('input[name=sheikh]').forEach(r=>{
    r.onchange=()=>{cfg.adhan.sheikhId=r.value;saveCfg();renderSettings();toast('اتحفظ: '+adhanName());};
  });
  document.querySelectorAll('.prev').forEach(b=>{
    b.onclick=()=>{playAdhan(b.dataset.file);};
  });
  const nb=$('#notifyBtn'); if(nb)nb.onclick=()=>askNotify();
  const po=$('#preOn'); if(po)po.onchange=e=>{cfg.preAdhan.on=e.target.checked;saveCfg();scheduleNotifications();renderSettings();};
  document.querySelectorAll('[data-pre]').forEach(b=>{b.onclick=()=>{cfg.preAdhan.min=+b.dataset.pre;cfg.preAdhan.on=true;saveCfg();scheduleNotifications();renderSettings();toast('التنبيه قبل الأذان بـ'+cfg.preAdhan.min+' دقيقة');};});
  $('#kstart').onchange=e=>{
    const v=dmyToIso(e.target.value);
    if(!v){toast('اكتب التاريخ كده: 28/12/2026');e.target.value=isoToDmy(cfg.khatmaStart);return;}
    cfg.khatmaStart=v;saveCfg();renderHome();renderSettings();toast('بداية الختمة: '+isoToDmy(v));
  };
  $('#startToday').onclick=()=>{cfg.khatmaStart=todayISO();saveCfg();renderHome();renderSettings();toast('الختمة بتبدأ من النهاردة');};
  $('#startRamadan').onclick=()=>{cfg.khatmaStart=nextRamadanStart();saveCfg();renderHome();renderSettings();toast('الختمة بتبدأ أول رمضان');};
  $('#resetRead').onclick=()=>{if(confirm('تمسح كل علامات القراءة؟')){saveRead({});renderHome();toast('اتمسحت');}};
  wireShare();
}
function nextRamadanStart(){
  let d=new Date();
  for(let i=0;i<400;i++){
    const h=hijriParts(d);
    if(h.m===9&&h.d===1)return iso(d);
    d=new Date(d.getTime()+86400000);
  }
  return todayISO();
}


// ---- views ----
function showView(v){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.view===v));
  const map={home:'#viewHome',qibla:'#viewQibla',adhkar:'#viewAdhkar'};
  Object.keys(map).forEach(k=>{const el=$(map[k]);if(el)el.hidden=(k!==v);});
  if(v==='qibla')initQibla();
  if(v==='adhkar')renderAdhkar(currentAdhkarGroup);
  window.scrollTo({top:0,behavior:'instant'});
}
// ---- qibla ----
const KAABA={lat:21.4225,lng:39.8262};
function qiblaBearing(lat,lng){
  const p1=lat*Math.PI/180,p2=KAABA.lat*Math.PI/180,dl=(KAABA.lng-lng)*Math.PI/180;
  const y=Math.sin(dl)*Math.cos(p2);
  const x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);
  return (Math.atan2(y,x)*180/Math.PI+360)%360;
}
function haversineKm(lat,lng){
  const R=6371,p1=lat*Math.PI/180,p2=KAABA.lat*Math.PI/180;
  const dp=(KAABA.lat-lat)*Math.PI/180,dl=(KAABA.lng-lng)*Math.PI/180;
  const a=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}
let heading=null,qbearing=0;
function initQibla(){
  qbearing=qiblaBearing(cfg.city.lat,cfg.city.lng);
  const qb=$('#qb'),qd=$('#qdist'),qc=$('#qcord');
  if(qb)qb.textContent=Math.round(qbearing)+'°';
  if(qd)qd.textContent=Math.round(haversineKm(cfg.city.lat,cfg.city.lng)).toLocaleString('en-US');
  if(qc)qc.textContent=cfg.city.n;
  drawCompass();
}
function drawCompass(){
  const dial=$('#qdial'),arrow=$('#qarrow');
  if(!dial||!arrow)return;
  if(heading==null){
    dial.style.transform='rotate(0deg)';
    arrow.style.transform=`rotate(${qbearing}deg)`;
    $('#qstate').textContent='البوصلة مش شغالة — دوس «تشغيل البوصلة» وخلي الموبايل أفقي. الزاوية فوق محسوبة من إحداثياتك.';
  }else{
    dial.style.transform=`rotate(${-heading}deg)`;
    arrow.style.transform=`rotate(${qbearing}deg)`;
    $('#qstate').textContent='البوصلة شغالة — لف الموبايل لحد ما السهم يبقى فوق (ناحية الشمال الحقيقي).';
  }
}
function onOrient(e){
  let h=null;
  if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading))h=e.webkitCompassHeading;
  else if(e.absolute&&typeof e.alpha==='number')h=(360-e.alpha)%360;
  else if(typeof e.alpha==='number'&&window._qAbs)h=(360-e.alpha)%360;
  if(h!=null&&!isNaN(h)){heading=h;drawCompass();}
}
async function enableCompass(){
  try{
    if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){
      const r=await DeviceOrientationEvent.requestPermission();
      if(r!=='granted'){toast('محتاج إذن البوصلة');return;}
    }
  }catch(e){}
  window._qAbs=false;
  window.addEventListener('deviceorientationabsolute',e=>{window._qAbs=true;onOrient(e);},true);
  window.addEventListener('deviceorientation',onOrient,true);
  $('#qstate').textContent='بنجهز البوصلة… حرّك الموبايل شوية.';
  setTimeout(()=>{if(heading==null){$('#qstate').textContent='الموبايل مش بيدّي قراءة بوصلة. الزاوية من الشمال مكتوبة فوق — تقدر تمشي عليها ببوصلة عادية.';}},2500);
}
// ---- adhkar ----
let currentAdhkarGroup='morning';
const adhkarCount={};
function renderAdhkar(g){
  currentAdhkarGroup=g||'morning';
  document.querySelectorAll('.segbtn[data-g]').forEach(b=>b.classList.toggle('active',b.dataset.g===currentAdhkarGroup));
  const list=$('#adhkarList'); if(!list)return;
  const items=ADHKAR.filter(x=>x.g===currentAdhkarGroup);
  list.innerHTML=items.map((x,i)=>{
    const key=currentAdhkarGroup+'-'+x.id+'-'+i;
    if(adhkarCount[key]===undefined)adhkarCount[key]=x.c;
    const left=adhkarCount[key];
    return `<div class="dhikr${left===0?' done':''}" data-key="${key}" data-i="${i}">
      <div class="dt">${x.t}</div>
      <div class="df"><span>${x.s}</span><span class="dc">${left===0?'✓ تم':'باقي '+left}</span></div>
    </div>`;
  }).join('');
  list.querySelectorAll('.dhikr').forEach(el=>{
    el.onclick=()=>{
      const key=el.dataset.key; const i=+el.dataset.i;
      if(adhkarCount[key]>0){
        adhkarCount[key]--;
        if(navigator.vibrate)navigator.vibrate(12);
        renderAdhkar(currentAdhkarGroup);
      }
    };
  });
}
// ---- tasbih ----
const TASBIH=['سُبْحَانَ اللهِ','الْحَمْدُ لِلَّهِ','اللهُ أَكْبَرُ'];
let tIdx=0,tCount=0,tTarget=33;
function renderTasbih(){
  const l=$('#tlabel'),c=$('#tcount'),tg=$('#ttarget'),cy=$('#tcycle');
  if(!l)return;
  l.textContent=TASBIH[tIdx]; c.textContent=tCount; tg.textContent='/ '+tTarget;
  if(cy)cy.textContent=tIdx===0?'المرحلة ١ من ٣':tIdx===1?'المرحلة ٢ من ٣':'المرحلة ٣ من ٣';
}
function tasbihTap(){
  tCount++;
  if(navigator.vibrate)navigator.vibrate(10);
  if(tCount>=tTarget){
    tCount=0;tIdx=(tIdx+1)%3;
    if(navigator.vibrate)navigator.vibrate([30,40,30]);
    toast('تمّت '+tTarget+' — '+TASBIH[(tIdx+2)%3]);
  }
  renderTasbih();
}

// ---- notifications ----
let notifTimers=[];
async function askNotify(){
  if(typeof Notification==='undefined'){toast('المتصفح مش بيدعم الإشعارات');return;}
  const p=await Notification.requestPermission();
  cfg.notify=(p==='granted');saveCfg();renderSettings();
  if(p==='granted'){toast('الإشعارات اتفعّلت');scheduleNotifications();}
}
async function notifyNow(title,body){
  try{
    const reg=await navigator.serviceWorker.ready;
    reg.showNotification(title,{body,tag:'salah',icon:'icons/icon-192.png',badge:'icons/icon-192.png',vibrate:[200,100,200],renotify:true});
  }catch(e){
    try{new Notification(title,{body,icon:'icons/icon-192.png'});}catch(_){}
  }
}
function scheduleNotifications(){
  notifTimers.forEach(t=>clearTimeout(t));notifTimers=[];
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const now=Date.now();
  const list=[];
  PRAYERS.forEach(p=>{const t=times[p.k];if(t.getTime()>now)list.push({name:p.n,at:t,key:p.k});});
  const tom=new Date(now+86400000);tom.setHours(4,0,0,0);
  list.push({name:'فجر الغد',at:times.tomorrowFajr,key:'fajr'});
  if(cfg.preAdhan&&cfg.preAdhan.on){
    list.slice().forEach(item=>{
      const at=new Date(item.at.getTime()-cfg.preAdhan.min*60000);
      if(at.getTime()>now)list.push({name:item.name,at,key:item.key,pre:true});
    });
  }
  list.forEach(item=>{
    const ms=item.at.getTime()-Date.now();
    if(ms>0&&ms<26*3600000){
      notifTimers.push(setTimeout(()=>{
        if(item.pre){
          notifyNow('فاضل '+cfg.preAdhan.min+' دقايق على أذان '+item.name,fmtTimeAr(item.at)+' — '+cfg.city.n);
        }else{
          notifyNow('أذان '+item.name,fmtTimeAr(item.at)+' — '+cfg.city.n);
          playAdhan(null,item.key);
        }
        cfg.lastNotified[item.name]=Date.now();saveCfg();
        renderHome();
      },ms));
    }
  });
}
let ADHAN_OK=false;
async function checkAdhan(){
  try{const r=await fetch(adhanFile(),{method:'HEAD'});ADHAN_OK=r.ok;}catch(e){ADHAN_OK=false;}
  return ADHAN_OK;
}
function adhanFile(){
  const s=ADHAN_LIST.find(x=>x.id===cfg.adhan.sheikhId);
  return (s&&s.file)||cfg.adhan.file;
}
function adhanName(){
  const s=ADHAN_LIST.find(x=>x.id===cfg.adhan.sheikhId);
  return s?s.name:'';
}
async function playAdhan(file,prayerKey){
  if(!cfg.adhan.on)return;
  const a=$('#adhanAudio');
  const main=file||((prayerKey==='fajr')?cfg.adhan.fajrFile:adhanFile());
  const intro=(cfg.adhan.announce!==false&&prayerKey)?`audio/intro-${prayerKey}.mp3`:null;
  if(intro){
    a.onended=()=>{a.onended=null;a.src=main;a.play().catch(()=>{});};
    a.src=intro;
    try{await a.play();return;}catch(e){a.onended=null;}
  }
  a.src=main;
  try{await a.play();}catch(e){}
}
// ---- gps ----
function askGPS(){
  if(!navigator.geolocation){toast('المتصفح مش بيدعم الموقع — اختار مدينتك');return;}
  toast('بنجيب موقعك…');
  navigator.geolocation.getCurrentPosition(pos=>{
    cfg.gps=true;cfg.locSet=true;
    cfg.city={n:'موقعي',lat:+pos.coords.latitude.toFixed(4),lng:+pos.coords.longitude.toFixed(4)};
    saveCfg();computeTimes();renderHome();
    const ls=$('#locSheet'); if(ls)ls.hidden=true;
    renderSettings();toast('اتحفظ موقعك — مش هنسألك تاني');
  },err=>{
    toast('مقدرتش أجيب موقعك — اختار مدينتك من القايمة');
    const ls=$('#locSheet'); if(ls)ls.hidden=false;
  },{timeout:12000,maximumAge:0,enableHighAccuracy:false});
}
function showLocSetup(){
  const sel=$('#cityPick');
  if(sel&&!sel.options.length){
    sel.innerHTML=CITIES.map(c=>`<option value="${c.n}">${c.n}</option>`).join('');
  }
  $('#locSheet').hidden=false;
  $('#useGpsBtn').onclick=()=>askGPS();
  $('#saveCityBtn').onclick=()=>{
    const c=CITIES.find(x=>x.n===$('#cityPick').value)||CITIES[0];
    cfg.gps=false;cfg.locSet=true;cfg.city={n:c.n,lat:c.lat,lng:c.lng};
    saveCfg();computeTimes();renderHome();$('#locSheet').hidden=true;renderSettings();
    toast('اتحفظت '+c.n);
  };
}
// ---- ui helpers ----
function toast(msg){
  const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);
  setTimeout(()=>t.remove(),2200);
}
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-close]');
  if(c){document.getElementById(c.dataset.close).hidden=true;}
});
$('#settingsBtn').onclick=()=>{renderSettings();$('#settingsSheet').hidden=false;};
document.querySelectorAll('.tab').forEach(tb=>{
  tb.onclick=()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    tb.classList.add('active');
    const v=tb.dataset.view;
    if(v==='settings'){renderSettings();$('#settingsSheet').hidden=false;}
    else{showView(v);}
  };
});
// ---- shared khatma (Firestore REST, no accounts) ----
const FS_URL='https://firestore.googleapis.com/v1/projects/salah-sync-e56ad/databases/(default)/documents/khatmas';
const FS_KEY='AIzaSyCMICGIUeEcotamZRJB9boTnu2FmHkW77g';
const CODE_ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let SHARE_STATE={code:null,members:[],err:null,loading:false};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function randCode(n){let s='';for(let i=0;i<n;i++)s+=CODE_ALPHA[Math.floor(Math.random()*CODE_ALPHA.length)];return s;}
function myMid(){if(!cfg.mid){cfg.mid=randCode(10);saveCfg();}return cfg.mid;}
function doneJuzList(){
  const r=loadRead();const pre=cfg.khatmaStart+'|';const out=[];
  for(let d=1;d<=30;d++){let all=true;for(let i=0;i<5;i++){if(!r[pre+d+'|'+i]){all=false;break;}}
    if(all)out.push(((d-1)%30)+1);}
  return out.filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
}
async function fsPush(){
  const s=cfg.share;if(!s||!s.code)return false;
  const mid=myMid();
  const payload={v:1,name:s.name||'أنا',juz:doneJuzList(),at:Date.now(),start:cfg.khatmaStart};
  const body={fields:{
    members:{mapValue:{fields:{[mid]:{stringValue:JSON.stringify(payload)}}}},
    updatedAt:{timestampValue:new Date().toISOString()}
  }};
  const url=`${FS_URL}/${s.code}?key=${FS_KEY}&updateMask.fieldPaths=members.${mid}&updateMask.fieldPaths=updatedAt`;
  const r=await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  return r.ok;
}
async function fsPull(code){
  const s=cfg.share;const c=code||(s&&s.code);if(!c)return SHARE_STATE;
  SHARE_STATE.loading=true;
  try{
    const r=await fetch(`${FS_URL}/${c}?key=${FS_KEY}`);
    if(r.status===404){SHARE_STATE={code:c,members:[],err:'notfound',loading:false};return SHARE_STATE;}
    if(!r.ok){SHARE_STATE={code:c,members:[],err:'net',loading:false};return SHARE_STATE;}
    const j=await r.json();
    const mf=(((j.fields||{}).members||{}).mapValue||{}).fields||{};
    const members=[];
    for(const k in mf){try{const v=JSON.parse(mf[k].stringValue);v.mid=k;members.push(v);}catch(e){}}
    members.sort((a,b)=>(b.juz||[]).length-(a.juz||[]).length);
    SHARE_STATE={code:c,members,err:null,loading:false};
  }catch(e){SHARE_STATE={code:c,members:SHARE_STATE.members||[],err:'net',loading:false};}
  return SHARE_STATE;
}
function shareHtml(){
  const s=cfg.share;
  if(!s){
    return `<div class="hint" style="margin:0 0 8px">كل واحد يعمل ختمة ويبعت الكود للتاني — وتشوفوا تقدّم بعض لحظة بلحظة.</div>
      <input type="text" id="shareName" placeholder="اسمك اللي هيظهر لصاحبك" value="${esc(cfg.myName||'')}">
      <button class="btn btn-primary btn-block btn-sm" id="shareCreate" style="margin-top:8px">اعمل ختمة وشارك الكود</button>
      <div style="display:flex;gap:8px;margin-top:14px">
        <input type="text" id="joinCode" placeholder="اكتب كود الختمة" maxlength="6" style="text-transform:uppercase">
        <button class="btn btn-ghost btn-sm" id="shareJoin">انضم</button>
      </div>
      <div class="hint" id="shareMsg" style="margin-top:8px"></div>`;
  }
  const others=(SHARE_STATE.members||[]).filter(m=>m.mid!==myMid());
  const rows=(SHARE_STATE.members||[]).map(m=>{
    const n=(m.juz||[]).length;const pct=Math.round(n/30*100);
    const me=m.mid===myMid();
    return `<div style="margin-top:10px">
      <div style="display:flex;justify-content:space-between;font-size:14px">
        <span>${esc(m.name||'أنا')}${me?' (انت)':''}</span><span>${ard(n)} / ٣٠ جزء</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>`;
  }).join('');
  let state='';
  if(SHARE_STATE.err==='notfound')state='<div class="hint" style="color:#b3261e">الكود مش موجود على السيرفر — اتأكد من الكود.</div>';
  else if(SHARE_STATE.err==='net')state='<div class="hint">مش قادر أوصل للسيرفر دلوقتي — هنجرب تاني لما النت يرجع.</div>';
  else if(SHARE_STATE.loading)state='<div class="hint">بيحدّث…</div>';
  return `<div class="codebox"><b id="shareCode">${esc(s.code)}</b></div>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
      <button class="btn btn-primary btn-sm" id="shareCopy">انسخ الكود</button>
      <button class="btn btn-ghost btn-sm" id="shareSend">ابعت الكود</button>
      <button class="btn btn-ghost btn-sm" id="shareRefresh">حدّث</button>
    </div>
    ${rows||'<div class="hint" style="margin-top:10px">لسه محدش تاني انضم. ابعت الكود للي معاك.</div>'}
    ${state}
    <div class="hint" style="margin-top:12px"><a href="#" id="shareLeave" style="color:#b3261e">خروج من الختمة المشتركة</a></div>`;
}
function wireShare(){
  const c=$('#shareCreate');
  if(c)c.onclick=async()=>{
    const nm=($('#shareName')&&$('#shareName').value||'').trim()||'أنا';
    cfg.myName=nm;cfg.share={code:randCode(6),name:nm,created:Date.now()};myMid();saveCfg();
    renderSettings();renderHome();
    await fsPush().catch(()=>{});
    await fsPull().catch(()=>{});
    renderSettings();renderHome();
    toast('الختمة اتشاركت — الكود '+cfg.share.code);
  };
  const j=$('#shareJoin');
  if(j)j.onclick=async()=>{
    const box=$('#joinCode');const msg=$('#shareMsg');
    const code=(box&&box.value||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(code.length!==6){if(msg)msg.textContent='الكود ٦ حروف/أرقام.';return;}
    if(msg)msg.textContent='بندوّر على الكود…';
    const st=await fsPull(code).catch(()=>({err:'net'}));
    if(st.err==='notfound'){if(msg)msg.textContent='الكود مش موجود — راجع صاحبك.';return;}
    if(st.err){if(msg)msg.textContent='مش قادر أوصل للسيرفر — جرّب تاني.';return;}
    const nm=($('#shareName')&&$('#shareName').value||'').trim()||'أنا';
    cfg.myName=nm;cfg.share={code,name:nm,created:Date.now(),joined:true};myMid();saveCfg();
    await fsPush().catch(()=>{});
    await fsPull().catch(()=>{});
    renderSettings();renderHome();
    toast('انضميت للختمة '+code);
  };
  const cp=$('#shareCopy');
  if(cp)cp.onclick=async()=>{
    const code=cfg.share&&cfg.share.code||'';
    try{await navigator.clipboard.writeText(code);toast('الكود اتنسخ: '+code);}
    catch(e){toast('الكود: '+code);}
  };
  const sd=$('#shareSend');
  if(sd)sd.onclick=async()=>{
    const code=cfg.share&&cfg.share.code||'';
    const text=`ختمة القرآن — كود الختمة: ${code}\nافتح ${location.origin}${location.pathname} ودوس الإعدادات ← الختمة المشتركة ← اكتب الكود.`;
    if(navigator.share){try{await navigator.share({text});return;}catch(e){}}
    try{await navigator.clipboard.writeText(text);toast('اتنسخ — ابعته لصاحبك');}catch(e){toast('الكود: '+code);}
  };
  const rf=$('#shareRefresh');
  if(rf)rf.onclick=async()=>{renderSettings();await fsPull().catch(()=>{});renderSettings();renderHome();};
  const lv=$('#shareLeave');
  if(lv)lv.onclick=async(e)=>{
    e.preventDefault();
    if(!confirm('تخرج من الختمة المشتركة؟ تقدّمك عندك هيفضل.'))return;
    cfg.share=null;saveCfg();SHARE_STATE={code:null,members:[],err:null,loading:false};
    renderSettings();renderHome();toast('خرجت من الختمة المشتركة');
  };
}

// ---- native app bridge (APK notifications) ----
function nativeSchedule(){
  if(!window.Android||!window.Android.setSchedule)return;
  try{
    const c=new adhan.Coordinates(cfg.city.lat,cfg.city.lng);
    const p=adhan.CalculationMethod[cfg.method]?adhan.CalculationMethod[cfg.method]():adhan.CalculationMethod.Egyptian();
    p.madhab=adhan.Madhab.Shafi; if(p.adjustments)p.adjustments.dhuhr=-1;
    const out=[];const now=Date.now();
    for(let i=0;i<7;i++){
      const d=new Date();d.setDate(d.getDate()+i);
      const pt=new adhan.PrayerTimes(c,d,p);
      PRAYERS.forEach(pr=>{
        const t=pt[pr.k]; if(!t||!(t instanceof Date))return;
        if(t.getTime()>now+60000)out.push({t:t.getTime(),title:'أذان '+pr.n,body:fmtTime(t)+' — '+cfg.city.n,pre:false,key:pr.k});
        if(cfg.preAdhan&&cfg.preAdhan.on){
          const pre=new Date(t.getTime()-cfg.preAdhan.min*60000);
          if(pre.getTime()>now+60000)out.push({t:pre.getTime(),title:'فاضل '+cfg.preAdhan.min+' دقايق على أذان '+pr.n,body:fmtTime(t)+' — '+cfg.city.n,pre:true,key:pr.k});
        }
      });
    }
    out.sort((a,b)=>a.t-b.t);
    window.Android.setSchedule(JSON.stringify(out.slice(0,180)));
    if(window.Android.prefetch)window.Android.prefetch();
  }catch(e){}
}

// ---- init ----
async function init(){
  try{await loadStatic();}catch(e){console.warn('static load failed',e);}
  computeTimes();
  renderHome();
  scheduleNotifications();
  checkAdhan();
  nativeSchedule();
  const qb=$('#qenable'); if(qb)qb.onclick=enableCompass;
  const tt=$('#ttap'); if(tt)tt.onclick=tasbihTap;
  document.querySelectorAll('.segbtn[data-t]').forEach(b=>{b.onclick=()=>{tTarget=+b.dataset.t;tCount=0;renderTasbih();};});
  const tr=$('#treset'); if(tr)tr.onclick=()=>{tCount=0;tIdx=0;renderTasbih();};
  document.querySelectorAll('.segbtn[data-g]').forEach(b=>{b.onclick=()=>renderAdhkar(b.dataset.g);});
  renderTasbih();
  setInterval(tickCountdown,1000);
  setInterval(()=>{computeTimes();renderHome();scheduleNotifications();if(cfg.share)fsPull().then(()=>renderHome()).catch(()=>{});},60000);
  if(cfg.share)fsPull().then(()=>{renderHome();}).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){computeTimes();renderHome();scheduleNotifications();nativeSchedule();}
  });
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').then(reg=>{
      document.documentElement.setAttribute('data-sw', navigator.serviceWorker.controller?'controlled':'registered');
      if(reg&&reg.installing)reg.installing.addEventListener('statechange',e=>{
        if(e.target.state==='activated')document.documentElement.setAttribute('data-sw','activated');
      });
    }).catch(e=>document.documentElement.setAttribute('data-sw','err:'+(e&&e.name||'x')));
    navigator.serviceWorker.addEventListener('controllerchange',()=>document.documentElement.setAttribute('data-sw','controlled'));
  }
  if(!cfg.locSet)showLocSetup();
  const g=(location.hash||'').match(/^#geo=(-?[\d.]+),(-?[\d.]+)$/);
  if(g){cfg.gps=true;cfg.locSet=true;cfg.city={n:'موقعي',lat:+g[1],lng:+g[2]};saveCfg();computeTimes();renderHome();const ls=$('#locSheet');if(ls)ls.hidden=true;}
  const m=(location.hash||'').match(/^#prayer(\d)$/);
  if(m)setTimeout(()=>openPrayer(Number(m[1])),350);
  if(location.hash==='#qibla'){showView('qibla');}
  if(location.hash==='#adhkar'){showView('adhkar');}
  if(location.hash==='#settings'){const ls=$('#locSheet');if(ls)ls.hidden=true;renderSettings();$('#settingsSheet').hidden=false;}
}
init();
