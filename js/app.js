/* Matteo – Essensplaner. Läuft komplett im Browser; Daten bleiben auf dem Gerät (IndexedDB). */
(()=>{
'use strict';
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o??null));
const r0=Math.round;
const num=(v,d=0)=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:d};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const today=()=>ymd(new Date());
const monday=s=>{const d=pd(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return ymd(d)};
const WD=['Mo','Di','Mi','Do','Fr','Sa','So'];
const MON=['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sep.','Okt.','Nov.','Dez.'];
const wd=s=>WD[(pd(s).getDay()+6)%7];
const fmtD=s=>{const d=pd(s);return `${wd(s)}, ${d.getDate()}. ${MON[d.getMonth()]}`};
const deN=(n,dg=0)=>Number(n||0).toLocaleString('de-DE',{maximumFractionDigits:dg});
const slug=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'x';
const norm=s=>String(s||'').toLowerCase().replace(/[^a-zäöüß ]+/g,' ').replace(/\s+/g,' ').trim();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isUrl=s=>/^https?:\/\/\S+$/i.test(String(s||'').trim());
const firstUrl=s=>(String(s||'').match(/https?:\/\/[^\s"'<>]+/i)||[])[0]||'';
const MEALS=[['b','Frühstück',.25],['l','Mittagessen',.35],['d','Abendessen',.3],['s','Snacks',.1]];
const ML=Object.fromEntries(MEALS.map(m=>[m[0],m[1]]));
const CATS=['Obst & Gemüse','Kühlregal','Fleisch & Fisch','Brot & Backwaren','Trockenware','Konserven','Gewürze & Öle','Tiefkühl','Getränke','Sonstiges'];
const TAGS=['vegetarisch','vegan','proteinreich','schnell','low carb','fisch','meal prep'];
const STORES={DE:['Aldi Nord','Aldi Süd','Lidl','Rewe','Edeka','Kaufland','Netto','Penny','Norma'],AT:['Hofer','Lidl','Billa','Spar','Penny','MPreis'],CH:['Migros','Coop','Aldi Suisse','Lidl','Denner']};
const LAND={DE:'Deutschland',AT:'Österreich',CH:'der Schweiz'};
const R=window.TELLER_R||[],FOODS=window.TELLER_FOODS||[];

/* ---------- icons ---------- */
const I={bell:'<path d="M6 10a6 6 0 0 1 12 0v4l1.5 3h-15L6 14z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',today:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',plan:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',book:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.5h11.6L22 7.5H6.4"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',spark:'<path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',cam:'<path d="M4 8h3.2l1.8-2.8h6l1.8 2.8H20v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>',heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',trash:'<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',chevL:'<path d="M15 6l-6 6 6 6"/>',chevR:'<path d="M9 6l6 6-6 6"/>',tag:'<path d="M3.5 12.5V4h8.5l9 9-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.5"/>',chart:'<path d="M4 20V11M10 20V5M16 20v-7M21.5 20h-19"/>',chat:'<path d="M4 5h16v11H9.5L4 20z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14c2.5 0 4 1.6 4.8 4.5"/>',check:'<path d="M5 12.5l4.5 4.5L19.5 7"/>',play:'<path d="M7 4.5l12 7.5-12 7.5z"/>',copy:'<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V3.5h-12v12h5"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',walk:'<circle cx="13.5" cy="4.5" r="1.8"/><path d="M9 21l2.2-6.2 3 3V21M7.5 11.5l3-4 4 2.8 3 1M11 7.5l-.8 6.5"/>',scale:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0l-2.5 2.5"/>',pot:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20M9 6.5c0-1 1-1.5 1-2.5M13 6.5c0-1 1-1.5 1-2.5"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',fridge:'<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M6 10h12M9 6v1.5M9 13v3"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>',scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>',globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>',img:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.5M12 18.7v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.8 12h2.5M18.7 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',db:'<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',paste:'<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 11h6M9 15h4"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',down:'<path d="M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14"/>'};
const ic=(n,s=22)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;

/* ---------- storage: IndexedDB on this device ---------- */
const idb=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('teller',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('img')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const req=(store,mode,fn)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction(store,mode);const q=fn(t.objectStore(store));t.oncomplete=()=>res(q?.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}));
  return{get:(s,k)=>req(s,'readonly',st=>st.get(k)),set:(s,k,v)=>req(s,'readwrite',st=>st.put(v,k)),del:(s,k)=>req(s,'readwrite',st=>st.delete(k)),clear:s=>req(s,'readwrite',st=>st.clear()),
    all:s=>open().then(db=>new Promise((res,rej)=>{const out={};const c=db.transaction(s).objectStore(s).openCursor();c.onsuccess=()=>{const cur=c.result;if(cur){out[cur.key]=cur.value;cur.continue()}else res(out)};c.onerror=()=>rej(c.error)}))}})();
let D={profile:{},days:{},recipes:{},list:{},offers:{},meta:{}};
let S={key:'',model:''};
let chat=[];
let saveT;
function persist(){clearTimeout(saveT);saveT=setTimeout(()=>{idb.set('kv','state',D).catch(e=>toast('Speichern fehlgeschlagen: '+(e?.message||e)))},250)}
function put(col,id,v){if(v===undefined)delete D[col][id];else D[col][id]=v;persist()}
const saveS=()=>idb.set('kv','settings',S).catch(()=>{});
const saveChat=()=>idb.set('kv','chat',chat.slice(-40)).catch(()=>{});
/* images: blobs in IndexedDB, shown via object URLs */
const IMG={};
async function setImg(id,blob){await idb.set('img',id,blob);if(IMG[id])URL.revokeObjectURL(IMG[id]);IMG[id]=URL.createObjectURL(blob)}
async function delImg(id){await idb.del('img',id).catch(()=>{});if(IMG[id]){URL.revokeObjectURL(IMG[id]);delete IMG[id]}}
async function shrink(file,max=1200,q=.85){try{const bm=await createImageBitmap(file);const s=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=r0(bm.width*s);c.height=r0(bm.height*s);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',q))}catch(e){return file}}
const toB64=blob=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=()=>rej(fr.error);fr.readAsDataURL(blob)});
/* first frame worth showing from a video file */
function videoFrame(file){return new Promise(res=>{const v=document.createElement('video');const url=URL.createObjectURL(file);let done=false;const fin=b=>{if(done)return;done=true;URL.revokeObjectURL(url);res(b)};
  v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
  v.onloadedmetadata=()=>{const t=Math.min(Math.max(1,(v.duration||4)*.45),(v.duration||4)-.2);try{v.currentTime=isFinite(t)&&t>0?t:0}catch(e){fin(null)}};
  v.onseeked=()=>{try{const s=Math.min(1,1200/Math.max(v.videoWidth,v.videoHeight));const c=document.createElement('canvas');c.width=r0(v.videoWidth*s);c.height=r0(v.videoHeight*s);c.getContext('2d').drawImage(v,0,0,c.width,c.height);c.toBlob(b=>fin(b),'image/jpeg',.85)}catch(e){fin(null)}};
  v.onerror=()=>fin(null);setTimeout(()=>fin(null),8000);v.load()})}

/* ---------- Gemini (Google) – free API key of the user, called directly from the phone ---------- */
const GB='https://generativelanguage.googleapis.com';
const aiShared=()=>!S.key&&!!(S.helper&&S.hlpAI);
const hasAI=()=>!!S.key||aiShared();
const AIB=()=>S.key?GB:S.helper+'/gemini';
const AIH=(h={})=>S.key?{...h,'x-goog-api-key':S.key}:{...h,'x-matteo-code':S.hlpCode||''};
function needAI(){if(hasAI())return true;openSheet(keySheet);return false}
async function pickModel(key){const r=await fetch(key?`${GB}/v1beta/models?pageSize=200`:`${S.helper}/gemini/v1beta/models?pageSize=200`,{headers:key?{'x-goog-api-key':key}:{'x-matteo-code':S.hlpCode||''}});const j=await r.json().catch(()=>({}));if(!r.ok)throw{message:j.error?.message||'Schlüssel ungültig ('+r.status+')'};
  const ms=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/',''));
  const good=ms.filter(n=>/flash/.test(n)&&!/lite|image|tts|live|audio|embed|thinking|exp|8b|robotics|computer/.test(n));
  const ver=n=>{const m=n.match(/gemini-(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):0};
  const pick=(good.filter(n=>!/preview/.test(n)).sort((a,b)=>ver(b)-ver(a))[0])||good.sort((a,b)=>ver(b)-ver(a))[0]||(ms.includes('gemini-flash-latest')?'gemini-flash-latest':ms[0]);
  if(!pick)throw{message:'Kein passendes Gemini-Modell gefunden'};return pick}
async function gem({parts,history,tools,json,temp=.4}){
  if(!hasAI())throw{message:'Kein Gemini-Schlüssel eingerichtet'};
  const body={contents:[...(history||[]),{role:'user',parts}],generationConfig:{temperature:temp}};
  if(tools)body.tools=tools;else if(json)body.generationConfig.responseMimeType='application/json';
  let r,j;for(let a=0;a<2;a++){r=await fetch(`${AIB()}/v1beta/models/${encodeURIComponent(S.model||'gemini-flash-latest')}:generateContent`,{method:'POST',headers:AIH({'Content-Type':'application/json'}),body:JSON.stringify(body)});j=await r.json().catch(()=>({}));if(r.status!==503&&r.status!==500)break;await sleep(1500)}
  if(!r.ok){const m=(r.status===401&&!S.key?'Der Zugang über den Einladungslink gilt nicht mehr – bitte den Link noch einmal öffnen. ':'')+(j.error?.message||'HTTP '+r.status);throw{status:r.status,message:r.status===429?'Gratis-Kontingent gerade aufgebraucht – bitte in einer Minute noch einmal.':m}}
  const c=j.candidates?.[0];const text=(c?.content?.parts||[]).map(p=>p.text||'').join('');
  if(!text)throw{message:c?.finishReason?`Keine Antwort (${c.finishReason})`:'Leere Antwort'};
  const sources=(c.groundingMetadata?.groundingChunks||[]).map(g=>g.web).filter(w=>w&&/^https:\/\//.test(w.uri||'')).map(w=>({url:w.uri,title:w.title||w.uri}));
  return{text,sources}}
function parseJSON(t){t=String(t||'').replace(/```(?:json)?/g,'');const i=t.search(/[\[{]/);if(i<0)throw{message:'Antwort war kein gültiges JSON'};const open=t[i],close=open==='{'?'}':']';const e=t.lastIndexOf(close);return JSON.parse(t.slice(i,e+1))}
async function gemJSON(o){const r=await gem({...o,json:true});return{v:parseJSON(r.text),sources:r.sources}}
const txt=t=>({text:t});
async function videoPart(file,onStep){const mime=(file.type==='video/quicktime'||/\.mov$/i.test(file.name||''))?'video/mov':(file.type||'video/mp4');
  if(file.size<=18*1024*1024){onStep&&onStep('Video wird vorbereitet …');return{inline_data:{mime_type:mime,data:await toB64(file)}}}
  onStep&&onStep('Video wird zu Gemini hochgeladen …');
  const st=await fetch(`${AIB()}/upload/v1beta/files`,{method:'POST',headers:{...AIH(),'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(file.size),'X-Goog-Upload-Header-Content-Type':mime,'Content-Type':'application/json'},body:JSON.stringify({file:{display_name:'teller-video'}})});
  const url=st.headers.get('x-goog-upload-url');if(!st.ok||!url)throw{message:'Großes Video konnte nicht hochgeladen werden. Kürze es auf unter 18 MB und versuch es erneut.'};
  const up=await fetch(url,{method:'POST',headers:{'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:file});const info=await up.json().catch(()=>({}));let f=info.file;if(!f)throw{message:'Upload fehlgeschlagen'};
  await waitFile(f,()=>onStep&&onStep('Gemini verarbeitet das Video …'));return{file_data:{mime_type:mime,file_uri:f.uri}}}
async function waitFile(f,onStep){let x={name:f.name,state:f.state||'PROCESSING'};
  for(let i=0;i<70&&x.state==='PROCESSING';i++){onStep&&onStep();await sleep(i<3?1500:2500);const r=await fetch(`${AIB()}/v1beta/${f.name}`,{headers:AIH()});x=await r.json().catch(()=>({}));if(!r.ok)throw{message:'Video ist bei Gemini nicht angekommen'}}
  if(x.state==='FAILED')throw{message:'Gemini konnte das Video nicht verarbeiten'};if(x.state==='PROCESSING')throw{message:'Gemini braucht zu lange für das Video – bitte gleich noch einmal versuchen.'};return x}
/* ---------- your own link helper (Cloudflare Worker): fetches TikTok/Instagram video + caption ---------- */
const isSocial=u=>{try{return /(^|\.)(tiktok\.com|instagram\.com|instagr\.am)$/i.test(new URL(u).hostname)}catch(e){return false}};
const hlpUrl=u=>{u=String(u||'').trim().replace(/\/+$/,'');if(!u)return'';if(!/^https?:\/\//i.test(u))u='https://'+u;return u.replace(/\/(ping|media)$/,'')};
let HLP_CODE='';
async function refreshHelper(quiet){if(!S.helper)return null;try{
    const r=await tmo(fetch(S.helper+'/check',{headers:{'x-matteo-code':S.hlpCode||''}}),12000);const j=await r.json().catch(()=>({}));
    const p=await tmo(fetch(S.helper+'/ping'),12000).then(x=>x.json()).catch(()=>({}));
    const info={ai:!!p.ai,code:!!p.code,v:+p.version||1,codeOk:r.ok&&!!j.ok};const ai=!!(j.ai&&r.ok);
    const ch=ai!==!!S.hlpAI||JSON.stringify(info)!==JSON.stringify(S.hlpInfo||{});S={...S,hlpAI:ai,hlpInfo:info};
    if(ai&&!S.key&&!S.model){try{S.model=await pickModel('')}catch(e){}}
    if(ch){await saveS();if(!quiet)render()}
    if(!ai&&!S.key&&S.hlpCode&&!quiet&&r.status===401)toast('Der Einladungslink gilt nicht mehr – bitte nach einem neuen fragen.');
    return info}catch(e){return null}}
const inviteUrl=()=>{const b=location.origin+location.pathname;return `${b}?h=${encodeURIComponent(S.helper.replace(/^https:\/\//,''))}${S.hlpCode?'&c='+encodeURIComponent(S.hlpCode):''}`};
function shareBox(){const I=S.hlpInfo||{};
  if(!S.helper)return '';
  if(I.v&&I.v<2)return `<h4 style="margin:18px 0 4px">Matteo mit anderen teilen</h4><p class="empty">Dein Helfer hat noch die alte Version. Tippe oben auf <b>„Code kopieren“</b>, füge ihn bei Cloudflare unter <b>„Code bearbeiten“</b> neu ein und tippe auf <b>„Bereitstellen“</b>. Danach hier auf „Prüfen“.</p><button class="btn sm soft" data-act="hlpTest">Prüfen</button>`;
  const steps=`<ol class="how">
   <li>Bei Cloudflare deinen Worker <b>matteo-helfer</b> öffnen → <b>Einstellungen</b> → <b>Variablen und Geheimnisse</b> → <b>Hinzufügen</b>.</li>
   <li>Typ <b>Geheimnis</b>, Name <b>GEMINI_KEY</b>, als Wert deinen Gemini-Schlüssel einfügen.${S.key?` <button type="button" class="btn sm soft" data-act="keyCopy">${ic('paste',16)} Meinen Schlüssel kopieren</button>`:''}</li>
   <li>Noch einmal <b>Hinzufügen</b>: Typ <b>Geheimnis</b>, Name <b>ZUGANGSCODE</b>, als Wert ein Wort deiner Wahl (z. B. <i>pasta-freunde</i>). Dann <b>Bereitstellen</b> bzw. <b>Speichern</b>.</li>
   <li>Hier auf <b>„Prüfen“</b> tippen und denselben Zugangscode eintragen.</li></ol>`;
  return `<h4 style="margin:18px 0 4px">${I.ai&&I.codeOk?ic('check',18)+' ':''}Matteo mit anderen teilen</h4>
  <p class="empty">Wer deinen Einladungslink öffnet, kann Matteo sofort mit KI und Video-Import nutzen – ohne Konto, ohne Schlüssel. Alle nutzen dabei <b>dein</b> Gratis-Kontingent bei Google.</p>
  ${I.ai&&I.codeOk?`<div class="invite"><input readonly value="${esc(inviteUrl())}" aria-label="Einladungslink" onclick="this.select()"><div class="row wrapx"><button class="btn sm acc" data-act="invShare">${ic('users',18)} Einladungslink teilen</button><button class="btn sm soft" data-act="invCopy">Kopieren</button></div></div>
   <p class="note">Ohne Zugangscode im Link kommt niemand an deinen Helfer. Willst du jemanden wieder ausladen, ändere bei Cloudflare den ZUGANGSCODE und trage ihn hier neu ein – dann gelten nur neue Links.</p>
   <details style="margin-top:8px"><summary><b>Zugangscode ändern</b></summary><form data-form="hlpCode" class="row" style="margin-top:8px"><input id="hlpCodeIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Zugangscode" value="${esc(S.hlpCode||'')}"><button class="btn soft">Speichern</button></form></details>`
  :I.ai?`<p class="empty" style="margin-top:6px">Fast fertig: Trag den <b>ZUGANGSCODE</b> ein, den du bei Cloudflare gewählt hast.</p><form data-form="hlpCode" class="row" style="margin-top:8px"><input id="hlpCodeIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Zugangscode" value="${esc(S.hlpCode||'')}"><button class="btn acc">Prüfen</button></form>`
  :`<details ${I.v?'open':''} style="margin-top:8px"><summary><b>So schaltest du das Teilen frei (2 Min.)</b></summary>${steps}<button class="btn sm acc" data-act="hlpTest" style="margin-top:6px">Prüfen</button></details>`}
  <p class="note"><b>Wichtig:</b> Nutze einen Gemini-Schlüssel aus einem Google-Projekt <b>ohne</b> hinterlegte Zahlungsart. Dann kann nichts kosten – ist das Gratis-Kontingent aufgebraucht, sagt Matteo nur „bitte später noch einmal“.</p>`}
function loadHlpCode(){if(HLP_CODE)return;fetch('helfer/worker.js',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(t=>{HLP_CODE=t}).catch(()=>{})}
async function viaHelper(url,t){const pf=/tiktok/i.test(url)?'TikTok':'Instagram';
  IMP.step=`Video wird von ${pf} geholt …`;sheetRender();let m;
  try{const r=await tmo(fetch(S.helper+'/media',{method:'POST',headers:AIH({'Content-Type':'application/json'}),body:JSON.stringify({url})}),100000);m=await r.json()}
  catch(e){IMP.hlpErr='Dein Helfer war nicht erreichbar.';return null}
  if(!m?.ok){IMP.hlpErr=m?.error||'Der Helfer konnte den Beitrag nicht lesen.';return null}
  if(m.thumbData&&/^data:image\//.test(m.thumbData)){try{IMP.frame=await(await fetch(m.thumbData)).blob()}catch(e){}}
  if(!IMP.frame&&okImg(m.thumb))IMP.thumb=m.thumb;
  const cap=m.caption?`\nBeschreibung des Beitrags von ${m.author||pf}:\n---\n${String(m.caption).slice(0,5000)}\n---`:'';
  const own=t?`\nZusätzlicher Text:\n---\n${t.slice(0,4000)}\n---`:'';
  const files=[...(m.video?[m.video]:[]),...(m.images||[])].filter(f=>f&&f.uri);
  if(files.length){try{
      IMP.step='Gemini bereitet das Video vor …';sheetRender();
      for(const f of files)await waitFile(f,()=>{});
      IMP.step=m.video?'KI sieht sich das Video an …':'KI sieht sich die Bilder an …';sheetRender();
      const what=m.video?`Das ist ein Kochvideo von ${pf}. Sieh dir Bild UND Ton genau an: welche Zutaten werden gezeigt, eingeblendet oder gesagt, in welchen Mengen, und in welchen Schritten wird gekocht?`:`Das sind die Bilder eines Rezept-Beitrags von ${pf} (Zutaten und Schritte stehen oft im Bild).`;
      return await gem({parts:[...files.map(f=>({file_data:{mime_type:f.mime,file_uri:f.uri}})),txt(`${what} Nutze auch die Beschreibung. Schreibe das vollständige Rezept auf. Fehlende Mengen realistisch schätzen und in note erwähnen.${cap}${own}\nimg = null. ${RJSON}`)],json:true})}
    catch(e){console.warn('Video-Weg fehlgeschlagen:',e?.message||e);if(!m.caption)throw e}}
  if(!m.caption)return null;
  IMP.step='KI liest die Beschreibung …';sheetRender();
  return await gem({parts:[txt(`Das ist die Beschreibung eines Rezept-Beitrags von ${pf} (das Video selbst war nicht abrufbar). Erstelle daraus das Rezept. Fehlende Mengen realistisch schätzen und in note erwähnen.${cap}${own}\nimg = null. ${RJSON}`)],json:true})}
const aiErr=e=>'Das hat nicht geklappt: '+(e?.message||'unbekannter Fehler');

/* ---------- external databases ---------- */
const MDB='https://www.themealdb.com/api/json/v1/1/';
const mcache={};
async function mdb(path){if(mcache[path])return mcache[path];const r=await fetch(MDB+path);if(!r.ok)throw{message:'Rezept-Datenbank nicht erreichbar ('+r.status+')'};const j=await r.json();mcache[path]=j;return j}
const MCATS=[['Chicken','Hähnchen'],['Beef','Rind'],['Pork','Schwein'],['Lamb','Lamm'],['Seafood','Fisch'],['Pasta','Pasta'],['Vegetarian','Vegetarisch'],['Vegan','Vegan'],['Breakfast','Frühstück'],['Dessert','Dessert'],['Side','Beilagen'],['Starter','Vorspeisen'],['Miscellaneous','Sonstiges']];
const DE_EN={hähnchen:'chicken',huhn:'chicken',hühnchen:'chicken',rind:'beef',rindfleisch:'beef',schwein:'pork',lamm:'lamb',lachs:'salmon',fisch:'fish',thunfisch:'tuna',garnelen:'prawn',nudeln:'pasta',spaghetti:'spaghetti',reis:'rice',kartoffel:'potato',kartoffeln:'potato',suppe:'soup',salat:'salad',kuchen:'cake',pfannkuchen:'pancakes',ei:'egg',eier:'egg',käse:'cheese',tomate:'tomato',pilze:'mushroom',bohnen:'beans',linsen:'lentil',kichererbsen:'chickpea',curry:'curry',auflauf:'bake',eintopf:'stew',burger:'burger',pizza:'pizza',lasagne:'lasagne',brot:'bread',schokolade:'chocolate',apfel:'apple',banane:'banana',tofu:'tofu',spinat:'spinach',ente:'duck',pute:'turkey',wurst:'sausage'};
const toEn=q=>norm(q).split(' ').map(w=>DE_EN[w]||w).join(' ');
const mealIng=m=>{const a=[];for(let i=1;i<=20;i++){const n=(m['strIngredient'+i]||'').trim();if(n)a.push([n,(m['strMeasure'+i]||'').trim()])}return a};
const OFF='https://world.openfoodfacts.org';
const OFF_F='code,product_name,product_name_de,generic_name_de,brands,nutriments,image_front_small_url,image_front_url,quantity,serving_quantity,serving_size';
function offFood(p){const n=p.nutriments||{};const kcal=num(n['energy-kcal_100g'],num(n['energy_100g'])/4.184);const name=[p.product_name_de||p.product_name||p.generic_name_de||'Produkt',p.brands?.split(',')[0]].filter(Boolean).join(' · ');
  const port=num(p.serving_quantity)||100;return{f:[name,r0(kcal),num(n.proteins_100g),num(n.carbohydrates_100g),num(n.fat_100g),port,p.serving_size?String(p.serving_size).slice(0,30):'100 g'],img:p.image_front_small_url||'',code:p.code}}
async function offSearch(q){const u=`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&lc=de&fields=${OFF_F}`;const r=await fetch(u);if(!r.ok)throw{message:r.status===429?'Die Lebensmittel-Datenbank bremst gerade – bitte kurz warten.':'Lebensmittel-Datenbank nicht erreichbar ('+r.status+')'};const j=await r.json();return(j.products||[]).filter(p=>p.nutriments&&(p.product_name||p.product_name_de)).map(offFood)}
async function offCode(code){const r=await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_F}`);const j=await r.json().catch(()=>({}));if(!j.product||j.status===0)return null;return offFood(j.product)}

/* ---------- domain ---------- */
const DEFP={sex:'w',age:30,h:170,w:70,gw:65,act:1.375,goal:-500,aim:'ab',diet:'alles',ex:'',split:'auto',people:2,land:'DE',stores:['Lidl','Aldi Süd','Rewe'],water:2500,fast:16,kcalOverride:0,name:'',likes:[],dislikes:[],avoid:[],cook:'30',budget:'normal'};
const prof=()=>{const m=D.profile.me||{};const p=Object.assign({},DEFP,m);if(!m.aim&&D.profile.me)p.aim=num(p.goal)<0?'ab':num(p.goal)>0?'muskel':'halten';return p};
const AIMS=[['ab','Abnehmen','Gesund Gewicht verlieren','scale'],['zu','Zunehmen','Gesund an Gewicht zulegen','plus'],['muskel','Muskeln aufbauen','Mehr Eiweiß, mehr Kraft','walk'],['halten','Gewicht halten','Bleiben, wie es ist','check'],['gesund','Gesünder essen','Mehr Gemüse, weniger Fertiges','heart'],['energie','Mehr Energie','Fit und satt durch den Tag','spark']];
const AIM=Object.fromEntries(AIMS.map(a=>[a[0],a[1]]));
const kcalFloor=p=>p.sex==='m'?1500:p.sex==='w'?1200:1350;
/* protein per kg body weight by goal; very high body weight uses the weight at BMI 27 */
function formula(p=prof()){const bmr=10*p.w+6.25*p.h-5*p.age+(p.sex==='m'?5:p.sex==='w'?-161:-78);const tdee=bmr*p.act;
  let k=p.kcalOverride>0?p.kcalOverride:Math.max(kcalFloor(p),tdee+num(p.goal));k=r0(k/10)*10;
  let P,C,F;const Sx={bal:[.25,.5,.25],pro:[.3,.4,.3],low:[.3,.2,.5]}[p.split];
  if(Sx){P=k*Sx[0]/4;C=k*Sx[1]/4;F=k*Sx[2]/9}
  else{const refW=Math.min(p.w,27*(p.h/100)**2);P=refW*({ab:1.8,zu:1.6,muskel:2,halten:1.3,gesund:1.3,energie:1.4}[p.aim]||1.4);F=k*.28/9;C=Math.max(0,(k-P*4-F*9)/4)}
  return{bmr:r0(bmr),tdee:r0(tdee),kcal:k,p:r0(P),c:r0(C),f:r0(F),water:p.water}}
function targets(){const p=prof(),F=formula(p);const t=p.tgt;
  if(t&&!(p.kcalOverride>0)&&t.kcal>0)return{...F,kcal:t.kcal,p:t.p,c:t.c,f:t.f,water:t.water||p.water,ai:t.by==='ki'};
  return F}
/* foods a person avoids, likes or dislikes → words that show up in ingredient names */
const AV={'Laktose':['milch','sahne','käse','joghurt','quark','butter','schmand','feta','mozzarella','parmesan','frischkäse','skyr','ricotta','mascarpone','crème fraîche','creme fraiche','burrata','halloumi'],'Gluten':['nudel','pasta','spaghetti','penne','fusilli','tagliatelle','lasagne','mehl','brot','brötchen','toast','weizen','dinkel','roggen','gerste','couscous','bulgur','tortilla','wrap','paniermehl','semmel','gnocchi','haferflocken','seitan','sojasauce','sojasoße'],'Nüsse':['nuss','nüsse','mandel','cashew','pistazie','pekan','macadamia','pinienkern'],'Erdnüsse':['erdnuss'],'Eier':['=ei','=eier','eigelb','eiweiß','rührei','omelett','mayonnaise','mayo'],'Soja':['soja','tofu','edamame','tempeh','miso'],'Sesam':['sesam','tahin'],'Schweinefleisch':['schwein','speck','schinken','salami','chorizo','bacon','pancetta','mett'],'Rindfleisch':['rind','beef','hackfleisch gemischt'],'Fleisch':['fleisch','hähnchen','huhn','pute','rind','schwein','speck','schinken','salami','hack','lamm','wurst','chorizo','bacon','ente','kalb'],'Fisch':['fisch','lachs','thunfisch','kabeljau','forelle','seelachs','dorade','sardine','makrele','hering','sardelle'],'Meeresfrüchte':['garnele','shrimp','scampi','muschel','tintenfisch','krabbe','calamari','prawn'],'Alkohol':['wein','bier','rum','likör','sekt','weinbrand'],'Zucker':['zucker','honig','sirup','agave','schokolade','marmelade'],'Weißmehl':['weizenmehl','=mehl','toast','weißbrot','baguette'],'Pilze':['pilz','champignon','pfifferling','shiitake','steinpilz'],'Oliven':['olive','=oliven'],'Koriander':['koriander'],'Zwiebeln':['zwiebel','schalotte','lauchzwiebel'],'Knoblauch':['knoblauch'],'Paprika':['paprika'],'Aubergine':['aubergine'],'Zucchini':['zucchini'],'Brokkoli':['brokkoli'],'Rosenkohl':['rosenkohl'],'Spinat':['spinat'],'Tomaten':['tomate'],'Avocado':['avocado'],'Innereien':['leber','niere','=herz','kutteln'],'Rosinen':['rosine'],'Kokos':['kokos'],'Scharfes':['chili','jalapeño','jalapeno','sriracha','harissa','cayenne','sambal'],'Rote Bete':['rote bete'],'Sellerie':['sellerie'],'Fenchel':['fenchel'],'Erbsen':['erbse'],'Bohnen':['bohne'],'Linsen':['linse'],'Kichererbsen':['kichererbse'],'Käse':['käse','feta','mozzarella','parmesan','halloumi','gouda'],'Lamm':['lamm']};
const AVX={'Oliven':/olivenöl|olivenoel/,'Nüsse':/muskatnuss|kokosnuss/,'Erbsen':/kichererbse|zuckerschote/,'Paprika':/paprikapulver|edelsüß|rosenscharf/,'Zucker':/zuckerschote|zuckermais|zuckererbse/,'Rind':/rinde/,'Rindfleisch':/rinde/,'Fleisch':/fleischtomate/,'Eier':/eiernudel/,'Scharfes':/chiliflocken mild/};
const NOTDAIRY=/(kokos|hafer|soja|mandel|reis|erbsen|cashew)(milch|drink|sahne|joghurt)|erdnussbutter|kakaobutter|butterbohne/;
function hitTerm(name,term){const n=norm(name);if(term[0]==='=')return n.split(' ').includes(term.slice(1));return n.includes(term)}
function termsFor(label,group){if(AV[label])return AV[label];const w=norm(label);return w.length>2?[w.replace(/(en|n|e)$/,'').length>3?w.replace(/(en|n|e)$/,''):w]:[]}
const freeWords=s=>String(s||'').split(/[,;\n]+/).map(x=>norm(x)).filter(w=>w.length>2);
/* what in a recipe clashes with the profile: [[label,'nicht'|'verzicht']] */
function conflicts(r,p=prof()){const out=[];const ing=(r.ing||[]).map(i=>i[0]);
  const test=(label,terms,kind)=>{const hit=ing.find(n=>terms.some(t=>hitTerm(n,t))&&!(label==='Laktose'&&NOTDAIRY.test(norm(n)))&&!(AVX[label]&&AVX[label].test(norm(n))));if(hit)out.push([label,kind,hit])};
  for(const a of p.avoid||[])test(a,termsFor(a),'verzicht');
  for(const a of p.dislikes||[])test(a,termsFor(a),'nicht');
  for(const w of freeWords(p.ex))test(w,[w],'nicht');
  return out}
function dietOk(r,p=prof()){const t=r.tags||[];if(p.diet==='vegan'&&!t.includes('vegan'))return false;if(p.diet==='vegetarisch'&&!(t.includes('vegetarisch')||t.includes('vegan')))return false;if(p.diet==='pescetarisch'&&!(t.includes('vegetarisch')||t.includes('vegan')||t.includes('fisch')))return false;
  return !conflicts(r,p).length}
const LIKES={'Pasta':['pasta','nudel','spaghetti','penne','lasagne','tagliatelle','fusilli','gnocchi','linguine'],'Reis & Bowls':['reis','bowl','risotto'],'Asiatisch':['soja','ingwer','sesam','teriyaki','wok','miso','reisnudel','kokosmilch','curry'],'Italienisch':['pasta','risotto','pizza','parmesan','mozzarella','pesto','basilikum','spaghetti','lasagne'],'Mexikanisch':['tortilla','wrap','burrito','taco','kidney','mais','avocado','quesadilla','chili'],'Orientalisch':['kichererbse','hummus','falafel','couscous','bulgur','tahin','feta','granatapfel'],'Curry':['curry','dal','garam','tikka','kokosmilch'],'Deutsche Küche':['kartoffel','schnitzel','knödel','sauerkraut','rotkohl','spätzle','frikadelle','eintopf'],'Salate':['salat'],'Suppen':['suppe','eintopf'],'Ofengerichte':['ofen','auflauf','gratin','blech','lasagne'],'Hähnchen':['hähnchen','huhn','chicken','pute'],'Rind':['rind','beef','hack'],'Fisch':['fisch','lachs','thunfisch','kabeljau','forelle'],'Meeresfrüchte':['garnele','shrimp','scampi'],'Eier':['=ei','=eier','omelett','rührei'],'Kartoffeln':['kartoffel'],'Hülsenfrüchte':['linse','bohne','kichererbse','erbse'],'Tofu':['tofu','tempeh'],'Käse':['käse','feta','mozzarella','parmesan','halloumi'],'Süßes Frühstück':['haferflocken','porridge','pfannkuchen','beere','banane','joghurt','skyr','granola'],'Herzhaftes Frühstück':['=ei','=eier','brot','avocado','frischkäse','rührei'],'Smoothies':['smoothie'],'Scharfes':['chili','jalapeño','sriracha','harissa','sambal']};
function likeScore(r,p=prof()){const L=p.likes||[];if(!L.length&&!p.likeTxt)return 0;const txt=[r.t,...(r.ing||[]).map(i=>i[0])];let s=0;
  for(const l of L){const T=LIKES[l]||termsFor(l);if(txt.some(x=>T.some(t=>hitTerm(x,t))))s++}
  for(const w of freeWords(p.likeTxt))if(txt.some(x=>norm(x).includes(w)))s++;
  if(r.time&&p.cook==='15'&&r.time<=20)s+=.5;return s}
const COOK={'15':'schnell (bis 15–20 Min.)','30':'normal (bis 30–40 Min.)','60':'gerne auch länger'};
const BUDGET={gunstig:'günstig',normal:'normal',egal:'egal'};
function prefText(p=prof()){return [`Ernährungsform: ${p.diet}`,p.split==='low'?'bevorzugt Low Carb':p.split==='pro'?'bevorzugt proteinreich':'',(p.likes||[]).length||p.likeTxt?`isst gern: ${[...(p.likes||[]),p.likeTxt].filter(Boolean).join(', ')}`:'',(p.dislikes||[]).length||p.ex?`mag nicht: ${[...(p.dislikes||[]),p.ex].filter(Boolean).join(', ')}`:'',(p.avoid||[]).length?`verzichtet auf / verträgt nicht (streng einhalten): ${p.avoid.join(', ')}`:'',`Kochzeit: ${COOK[p.cook]||COOK['30']}`,`Budget: ${BUDGET[p.budget]||'normal'}`].filter(Boolean).join('. ')+'.'}
const blankPlan=()=>({b:[],l:[],d:[],s:[]});
const day=d=>{const x=Object.assign({log:[],water:0,act:[],w:null},clone(D.days[d]||{}));x.plan=Object.assign(blankPlan(),x.plan||{});return x};
function setDay(d,fn){const x=day(d);fn(x);put('days',d,x)}
function tot(d){const x=day(d),t={kcal:0,p:0,c:0,f:0};for(const e of x.log){t.kcal+=num(e.kcal);t.p+=num(e.p);t.c+=num(e.c);t.f+=num(e.f)}t.burn=x.act.reduce((a,b)=>a+num(b.kcal),0);return t}
const hidden=()=>D.meta.hidden?.ids||[];
const allR=()=>[...Object.values(D.recipes).map(r=>({...r,own:1})).sort((a,b)=>(b.created||0)-(a.created||0)),...R.filter(r=>!hidden().includes(r.id))];
const getR=id=>D.recipes[id]?{...D.recipes[id],own:1}:TMP[id]?{...TMP[id],tmp:1}:R.find(r=>r.id===id)||null;
const favs=()=>D.meta.favs?.ids||[];
const isFav=id=>favs().includes(id);
const PLU={Zehe:'Zehen',Dose:'Dosen',Packung:'Packungen',Prise:'Prisen',Scheibe:'Scheiben'};
function fmtQ(q,u){if(q>1&&PLU[u])u=PLU[u];if(u==='g'&&q>=1000)return deN(q/1000,2)+' kg';if(u==='ml'&&q>=1000)return deN(q/1000,2)+' l';const v=q<10?Math.round(q*4)/4:r0(q);return `${deN(v,2)} ${u}`.trim()}
const ingAmt=(i,k)=>i[1]==null||i[1]===''?(i[4]||''):fmtQ(num(i[1])*k,i[2]);
const offerActive=o=>!o.until||o.until>=today();
const toks=s=>norm(s).split(' ').filter(w=>w.length>3&&!/^(packung|stück|gramm|liter|frisch|bio|aktion|angebot)$/.test(w));
function matches(a,b){const A=toks(a),B=toks(b);return A.some(x=>B.some(y=>x.startsWith(y.slice(0,Math.max(5,y.length-2)))||y.startsWith(x.slice(0,Math.max(5,x.length-2)))))}
const activeOffers=()=>Object.values(D.offers).filter(offerActive);
const offerFor=name=>activeOffers().find(o=>matches(o.item,name));
const recipeOnSale=r=>(r.ing||[]).some(i=>offerFor(i[0]));

/* ---------- pictures: own photo > web photo > drawn plate ---------- */
function plate(r){const c=(r.col&&r.col.length?r.col:['#e9a23b','#6aa84f','#d9534f']).map(x=>/^#[0-9a-f]{3,8}$/i.test(x)?x:'#c9a27a');
  let h=7;for(const ch of String(r.id||r.t||'x'))h=(h*31+ch.charCodeAt(0))>>>0;const rnd=()=>(h=(h*1664525+1013904223)>>>0)/4294967296;
  const blobs=(cx,cy,rx,ry,n,min,max)=>{const a=[];for(let i=0;i<n;i++){const t=rnd()*Math.PI*2,d=Math.sqrt(rnd());a.push([cx+Math.cos(t)*rx*d,cy+Math.sin(t)*ry*d,min+rnd()*(max-min),c[1+i%(c.length-1)]||c[0]])}
    return a.sort((p,q)=>p[1]-q[1]).map(([x,y,s,f])=>`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${s.toFixed(1)}" ry="${(s*.72).toFixed(1)}" fill="${f}"/><ellipse cx="${(x-s*.3).toFixed(1)}" cy="${(y-s*.3).toFixed(1)}" rx="${(s*.34).toFixed(1)}" ry="${(s*.2).toFixed(1)}" fill="#fff" opacity=".38"/>`).join('')};
  let s;
  if(r.kind==='glass')s=`<ellipse cx="100" cy="127" rx="38" ry="6" fill="#000" opacity=".13"/><path d="M70 28h60l-8 98H78z" fill="#fff" opacity=".9"/><path d="M73 40h54l-7 84H80z" fill="${c[0]}"/><path d="M73 40h54l-1 10H74z" fill="${c[1]||c[0]}"/><path d="M82 46l5 72" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/><rect x="106" y="8" width="6" height="46" rx="3" fill="${c[2]||'#fff'}" transform="rotate(14 109 31)"/>`;
  else if(r.kind==='bowl')s=`<ellipse cx="100" cy="126" rx="62" ry="8" fill="#000" opacity=".13"/><path d="M26 60a74 62 0 0 0 148 0z" fill="#fbfbf8"/><path d="M100 60h74a74 62 0 0 1-74 62z" fill="#000" opacity=".06"/><ellipse cx="100" cy="60" rx="74" ry="20" fill="#e9e8e1"/><ellipse cx="100" cy="61" rx="66" ry="16" fill="${c[0]}"/>${blobs(100,60,52,10,11,6,11)}<path d="M40 74a64 50 0 0 0 22 32" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/>`;
  else s=`<ellipse cx="102" cy="122" rx="78" ry="10" fill="#000" opacity=".13"/><ellipse cx="100" cy="72" rx="86" ry="48" fill="#fbfbf8"/><ellipse cx="100" cy="72" rx="86" ry="48" fill="none" stroke="#000" stroke-opacity=".07" stroke-width="2"/><ellipse cx="100" cy="74" rx="64" ry="34" fill="#efeee7"/><ellipse cx="98" cy="74" rx="42" ry="21" fill="${c[0]}"/>${blobs(100,72,46,20,12,7,13)}`;
  return `<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`}
/* ---------- real photos: own > recipe's own web image > found photo (TheMealDB, Pexels, Openverse, Wikimedia, web via AI) > drawn plate ---------- */
const PQ={oats:'overnight oats blueberries',ruehrei:'scrambled eggs spinach toast',skyrbowl:'yogurt bowl apple granola',avotoast:'avocado toast egg',pancakes:'banana pancakes',smoothie:'green smoothie',shakshuka:'shakshuka',bolo:'lentil bolognese spaghetti',chickenbowl:'chicken rice bowl broccoli',lachs:'baked salmon potatoes green beans',chili:'chili sin carne rice',greek:'greek salad chickpeas',curry:'red thai curry tofu',pute:'turkey mushroom cream sauce',halloumi:'roasted vegetables halloumi',wrap:'chicken wrap hummus',thunfisch:'tuna white bean salad',suppe:'potato leek soup',apfelpb:'apple slices peanut butter',huette:'cottage cheese cucumber'};
const pics=()=>D.meta.pics?.map||{};
const photoOf=r=>{const x=pics()[r.id];return x&&x.u?x:null};
const photoQ=r=>(r.q||PQ[r.id]||toEn(r.t)).trim();
const okImg=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||''));
const FI=`class="fi" decoding="async" onload="this.classList.add('ld')"`;
const hiRes=u=>{u=String(u||'');if(/themealdb\.com\/images\/media\/meals\//.test(u))return u.replace(/\/(preview|small|medium|large)$/,'');return u.replace(/(img\.spoonacular\.com\/recipes\/\d+)-\d+x\d+\./,'$1-636x393.')};
const imgAttrs=(u,sizes)=>{u=hiRes(u);if(/themealdb\.com\/images\/media\/meals\//.test(u))return `src="${esc(u)}" srcset="${esc(u)}/large 350w, ${esc(u)} 700w" sizes="${sizes||'(max-width:640px) 50vw, 320px'}"`;return `src="${esc(u)}"`};
function setPhoto(id,x){const m={...pics()};if(x)m[id]=x;else delete m[id];put('meta','pics',{map:m})}
const pic=(r,sizes)=>{if(IMG[r.id])return `<img src="${IMG[r.id]}" alt="" loading="lazy" ${FI}>`;
  if(r.imgUrl&&okImg(r.imgUrl))return `<img ${imgAttrs(r.imgUrl,sizes)} alt="" loading="lazy" ${FI} referrerpolicy="no-referrer" data-fb="${esc(r.id||'')}">`;
  const x=photoOf(r);if(x)return `<img ${imgAttrs(x.u,sizes)} alt="" loading="lazy" ${FI} referrerpolicy="no-referrer" data-fb="${esc(r.id||'')}" data-found="1">`;
  queuePhoto(r);return plate(r).replace('<svg',`<svg data-pid="${esc(r.id||'')}"`)};
document.addEventListener('error',e=>{const t=e.target;if(t.tagName==='IMG'&&t.dataset.fb!==undefined){const r=getR(t.dataset.fb)||(IMP.res?.id===t.dataset.fb?IMP.res:null)||CATI[t.dataset.fb];
  if(!r){t.remove();return}if(t.dataset.found)setPhoto(r.id,{none:Date.now()});else if(r.own&&D.recipes[r.id]?.imgUrl===t.getAttribute('src'))put('recipes',r.id,{...D.recipes[r.id],imgUrl:''});
  t.outerHTML=plate({...r,imgUrl:''}).replace('<svg',`<svg data-pid="${esc(r.id)}"`);if(!t.dataset.found){PH_SEEN.delete(r.id);queuePhoto(r)}}},true);
/* sources: each returns [{u,src,by,lic,link}] */
const tmo=(p,ms=9000)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);
async function srcMealDB(q){const words=q.split(' ');const tries=[q,words.slice(0,2).join(' '),words[0]].filter((x,i,a)=>x&&a.indexOf(x)===i&&x.length>3);
  for(const t of tries){const j=await mdb('search.php?s='+encodeURIComponent(t)).catch(()=>({}));const L=(j.meals||[]).filter(m=>words.filter(w=>w.length>3).every(w=>norm(m.strMeal).includes(w))||norm(m.strMeal)===norm(q));
    if(L.length)return L.slice(0,4).map(m=>({u:m.strMealThumb,src:'TheMealDB',by:'',lic:'',link:'https://www.themealdb.com/meal/'+m.idMeal}))}return[]}
async function srcPexels(q){if(!S.pexels)return[];const r=await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q+' food')}&per_page=12&orientation=square`,{headers:{Authorization:S.pexels}});if(!r.ok)throw new Error('Pexels '+r.status);const j=await r.json();
  return(j.photos||[]).map(p=>({u:p.src?.large||p.src?.medium,src:'Pexels',by:p.photographer||'',lic:'Pexels-Lizenz',link:p.url}))}
async function srcOpenverse(q){const r=await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20&mature=false&category=photograph`);if(!r.ok)throw new Error('Openverse '+r.status);const j=await r.json();
  const words=q.split(' ').filter(w=>w.length>3);
  return(j.results||[]).filter(x=>(!x.width||x.width>=400)&&(!x.height||x.height>=300)&&(!x.width||!x.height||x.width/x.height<2.2&&x.height/x.width<1.6)).map(x=>({sc:words.filter(w=>norm(x.title+' '+(x.tags||[]).map(t=>t.name).join(' ')).includes(w)).length,x})).sort((a,b)=>b.sc-a.sc).filter(o=>o.sc>0).map(({x})=>({u:x.thumbnail||x.url,src:'Openverse'+(x.source?' / '+x.source:''),by:x.creator||'',lic:x.license?`CC ${String(x.license).toUpperCase()} ${x.license_version||''}`.trim():'',link:x.foreign_landing_url||x.url}))}
async function srcCommons(q){const u=`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=${encodeURIComponent('filetype:bitmap '+q)}&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=800`;
  const r=await fetch(u);if(!r.ok)throw new Error('Wikimedia '+r.status);const j=await r.json();const words=q.split(' ').filter(w=>w.length>3);const strip=h=>String(h||'').replace(/<[^>]*>/g,'').trim().slice(0,60);
  return Object.values(j.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).map(p=>({p,i:p.imageinfo?.[0]})).filter(({p,i})=>i&&i.thumburl&&i.width>=400&&words.some(w=>norm(p.title).includes(w))).map(({p,i})=>({u:i.thumburl,src:'Wikimedia Commons',by:strip(i.extmetadata?.Artist?.value),lic:strip(i.extmetadata?.LicenseShortName?.value),link:i.descriptionurl}))}
/* web recipe sites (Chefkoch & Co.) via Gemini search: only on request, costs AI quota */
async function srcWeb(r){if(!hasAI())return[];const res=await gem({tools:[{google_search:{}},{url_context:{}}],parts:[txt(`Suche mit der Google-Suche das Gericht „${r.t}“ auf deutschen Rezeptseiten (z. B. chefkoch.de, lecker.de, eatsmarter.de, kitchenstories.com, essen-und-trinken.de, einfachbacken.de). Öffne bis zu 4 passende Rezeptseiten und lies jeweils die URL des Hauptfotos (das og:image im Seitenkopf). Erfinde keine URLs – nur Adressen, die wirklich auf der Seite stehen. Antworte NUR mit JSON: {"photos":[{"img":"https://…","page":"https://…","site":"Chefkoch"}]}`)]});
  const v=parseJSON(res.text);return(Array.isArray(v?.photos)?v.photos:[]).filter(p=>okImg(p.img)).slice(0,6).map(p=>({u:p.img,src:String(p.site||'Web').slice(0,30),by:'',lic:'',link:okImg(p.page)?p.page:''}))}
const loadsOk=u=>tmo(new Promise((res,rej)=>{const i=new Image();i.referrerPolicy='no-referrer';i.onload=()=>i.naturalWidth>=200?res(true):rej(new Error('small'));i.onerror=()=>rej(new Error('img'));i.src=u}),8000).catch(()=>false);
async function firstPhoto(r){const q=photoQ(r);for(const f of[srcMealDB,srcPexels,srcOpenverse,srcCommons]){try{const L=await tmo(f(q),12000);const x=(L||[]).find(y=>okImg(y.u));if(x)return x}catch(e){}}return null}
async function findPhotos(r,{web=false,max=12}={}){const q=photoQ(r);const out=[],seen=new Set();
  const add=L=>{for(const x of L||[])if(x&&okImg(x.u)&&!seen.has(x.u)){seen.add(x.u);out.push(x)}};
  const jobs=[srcMealDB(q),srcPexels(q),srcOpenverse(q),srcCommons(q)];if(web)jobs.unshift(srcWeb(r));
  const rs=await Promise.allSettled(jobs.map(j=>tmo(j,web?40000:12000)));rs.forEach(x=>x.status==='fulfilled'&&add(x.value));
  if(web){const w=out.filter(x=>!/TheMealDB|Pexels|Openverse|Wikimedia/.test(x.src));const ok=await Promise.all(w.map(x=>loadsOk(x.u)));w.forEach((x,i)=>{if(!ok[i])out.splice(out.indexOf(x),1)})}
  return out.slice(0,max)}
/* automatic: first good photo, one recipe at a time */
const PH_Q=[],PH_SEEN=new Set();let phBusy=0;
function queuePhoto(r){if(!r?.id||S.autoPhoto===false||PH_SEEN.has(r.id))return;const x=pics()[r.id];if(x&&(x.u||x.off||Date.now()-(x.none||0)<7*864e5))return;PH_SEEN.add(r.id);PH_Q.push(r);setTimeout(runPhotos,0);setTimeout(runPhotos,50)}
async function runPhotos(){if(phBusy>=2||navigator.onLine===false)return;phBusy++;
  while(PH_Q.length){const r=PH_Q.shift();try{const x=await firstPhoto(r);setPhoto(r.id,x?{u:x.u,src:x.src,by:x.by,lic:x.lic,link:x.link,auto:1}:{none:Date.now()});if(x)swapPhoto(r.id,x.u)}catch(e){}await sleep(200)}
  phBusy--}
function swapPhoto(id,u){document.querySelectorAll(`svg[data-pid="${CSS.escape(id)}"]`).forEach(s=>{const i=document.createElement('img');i.src=u;i.alt='';i.referrerPolicy='no-referrer';i.dataset.fb=id;i.dataset.found='1';s.replaceWith(i)})}
function photoCredit(r){if(IMG[r.id]&&!photoOf(r))return'';const x=r.imgUrl&&okImg(r.imgUrl)?{src:r.src||srcTag(r)||'Original',link:r.url||''}:photoOf(r);if(!x)return'';
  return `<p class="credit">Foto: ${[x.by,x.lic,x.src].filter(Boolean).map(esc).join(' · ')}${x.link&&okImg(x.link)?` · <a href="${esc(x.link)}" target="_blank" rel="noopener">Quelle</a>`:''}</p>`}

/* ---------- UI state ---------- */
let route='heute',cur=today(),wkStart=monday(today()),RQ='',RF='alle',RT='ex';
let sheetFn=null,A={},IMP={},OFS={busy:false,err:'',sources:[],note:''},MD={id:null,m:null,busy:false,err:''};
let DR={id:null,por:2},PK={},CK={i:0,t:null,left:0,iv:0},coachBusy=false,scanner=null;
const VIEWS={};

/* ---------- views ---------- */
function ring(eaten,goal){const left=goal-eaten,pct=Math.max(0,Math.min(1,eaten/goal)),R2=78,C=2*Math.PI*R2;
  return `<svg class="ring" viewBox="0 0 200 200" role="img" aria-label="${r0(Math.abs(left))} Kilokalorien ${left>=0?'übrig':'zu viel'}"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${left<0?'#d0574a':'#d98b62'}"/><stop offset="1" stop-color="${left<0?'#b8433a':'#cf9a3e'}"/></linearGradient></defs><circle class="rt" cx="100" cy="100" r="${R2}" fill="none" stroke-width="14"/>${pct>0?'':'<!--'}<circle cx="100" cy="100" r="${R2}" fill="none" stroke="url(#rg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C*pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 100 100)"/>${pct>0?'':'-->'}<text x="100" y="102" font-family="-apple-system,BlinkMacSystemFont,'SF Pro Display',system-ui,sans-serif" font-size="42" font-weight="700" letter-spacing="-1.5">${deN(Math.abs(left))}</text><text class="rl" x="100" y="128" font-size="14" font-weight="500">${left>=0?'kcal übrig':'kcal zu viel'}</text></svg>`}
const mbar=(l,v,g,k)=>`<div class="mac"><small><span>${l}</span><span>${r0(v)} / ${g} g</span></small><div class="bar"><i class="${v>g*1.1?'over':k}" style="width:${Math.min(100,g?v/g*100:0)}%"></i></div></div>`;

VIEWS.heute=()=>{const d=cur,T=targets(),t=tot(d),goal=T.kcal+t.burn,x=day(d);
  return `<section class="band"><div class="wrap">
  ${prof().name?`<p class="hello">${(h=>h<11?'Guten Morgen':h<17?'Hallo':'Guten Abend')(new Date().getHours())}, ${esc(prof().name)}</p>`:''}
  <div class="dnav"><button class="icon" data-act="dayShift" data-n="-1" aria-label="Vorheriger Tag">${ic('chevL')}</button><button class="dlabel" data-act="dayToday">${d===today()?'Heute, '+fmtD(d).split(', ')[1]:fmtD(d)}</button><button class="icon" data-act="dayShift" data-n="1" aria-label="Nächster Tag">${ic('chevR')}</button></div>
  <div class="ringrow"><div class="stat"><b>${deN(t.kcal)}</b><span>gegessen</span></div>${ring(t.kcal,goal)}<div class="stat"><b>${deN(t.burn)}</b><span>verbrannt</span></div></div>
  <div class="macros">${mbar('Eiweiß',t.p,T.p,'p')}${mbar('Kohlenhydrate',t.c,T.c,'c')}${mbar('Fett',t.f,T.f,'f')}</div>
  </div></section>
  <div class="wrap stackv">
  ${D.profile.me?'':`<div class="card welcome"><span class="wico">${ic('spark',22)}</span><h3>Dein persönlicher Plan</h3><small>Ein paar Fragen zu Ziel, Körper und Geschmack – dann berechnet Matteo, was du jeden Tag brauchst. Bis dahin gelten Beispielwerte (${deN(T.kcal)} kcal am Tag).</small><button class="btn acc full" data-act="obStart">Jetzt starten</button></div>`}
  ${hasAI()?'':`<div class="card soft row wrapx"><div class="sp"><h3>KI freischalten</h3><small>Mit einem kostenlosen Gemini-Schlüssel macht Matteo aus Instagram- und TikTok-Videos Rezepte und erkennt Essen auf Fotos.</small></div><button class="btn acc" data-act="keySheet">${ic('spark',20)} Einrichten</button></div>`}
  ${MEALS.map(m=>mealCard(d,m,x,T)).join('')}
  ${ideas()}
  <div class="grid2">${waterCard(x,T)}${fastCard()}</div>
  ${actCard(x)}
  </div>`};
function mealCard(d,[k,label,share],x,T){const items=x.log.filter(e=>e.meal===k),sum=items.reduce((a,e)=>a+num(e.kcal),0),planned=(x.plan[k]||[]).map(getR).filter(Boolean);
  return `<article class="card meal"><header><div><h3>${label}</h3><small>${deN(sum)} von ${deN(T.kcal*share)} kcal</small></div><button class="add" data-act="addFood" data-meal="${k}" aria-label="${label}: Essen hinzufügen">${ic('plus')}</button></header>
  ${planned.map(r=>{const done=items.some(e=>e.rid===r.id);return `<div class="planned"><span class="mini">${pic(r)}</span><div><b><button class="lnk" data-act="openR" data-id="${esc(r.id)}">${esc(r.t)}</button></b><small>Geplant · ${deN(r.kcal)} kcal</small></div>${done?`<span class="ok">${ic('check',18)}Gegessen</span>`:`<button class="btn sm soft" data-act="eatPlanned" data-meal="${k}" data-id="${esc(r.id)}">Gegessen</button>`}</div>`}).join('')}
  ${items.map(e=>`<div class="item">${e.img&&/^https:\/\//.test(e.img)?`<span class="mini"><img src="${esc(e.img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>`:''}<div><b>${esc(e.n)}</b><small>${e.amt?esc(e.amt)+' · ':''}E ${r0(num(e.p))} · K ${r0(num(e.c))} · F ${r0(num(e.f))} g</small></div><span>${deN(num(e.kcal))} kcal</span><button class="icon" data-act="delLog" data-id="${esc(e.id)}" aria-label="${esc(e.n)} löschen">${ic('trash',18)}</button></div>`).join('')}
  ${planned.length||items.length?'':`<p class="empty">Noch nichts eingetragen.</p>`}</article>`}
function waterCard(x,T){const n=Math.ceil(T.water/250),f=Math.floor(x.water/250);
  return `<article class="card"><div class="row"><h3 class="sp">Wasser</h3><small>Ziel ${deN(T.water/1000,1)} l</small></div>
  <div class="row" style="margin-top:8px"><span class="big">${deN(x.water/1000,2)} l</span></div>
  <div class="glasses">${Array.from({length:n},(_,i)=>`<button class="glass" data-act="water" data-i="${i}" aria-label="${(i+1)*250} ml"><svg viewBox="0 0 34 44"><path d="M4 3h26l-3 38H7z" fill="${i<f?'currentColor':'none'}" fill-opacity="${i<f?.85:0}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`).join('')}</div>
  <div class="row"><button class="btn sm soft" data-act="waterAdd" data-n="-250">− 250 ml</button><button class="btn sm" data-act="waterAdd" data-n="250">+ 250 ml</button></div></article>`}
function fastInfo(){const f=D.meta.fast||{},hrs=num(prof().fast,16);if(!f.start)return{on:false,hrs};const el=(Date.now()-f.start)/36e5;return{on:true,hrs,el,pct:Math.min(1,el/hrs),end:new Date(f.start+hrs*36e5)}}
function fastCard(){const F=fastInfo();return `<article class="card" id="fastCard"><div class="row"><h3 class="sp">Intervallfasten</h3><small>${F.hrs}:${24-F.hrs}</small></div>${fastInner(F)}</article>`}
function fastInner(F){if(!F.on)return `<p class="empty" style="margin-bottom:10px">Essensfenster offen. Starte den Timer nach deiner letzten Mahlzeit.</p><button class="btn full" data-act="fastToggle">${ic('clock',20)} Fasten starten</button>`;
  const h=Math.floor(F.el),m=Math.floor((F.el-h)*60);
  return `<div class="row" style="margin-top:8px"><span class="big">${h}:${String(m).padStart(2,'0')} h</span><span class="sp"></span><small>${F.pct>=1?'Ziel erreicht':'bis '+F.end.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr'}</small></div><div class="bar" style="height:12px;margin-block:12px"><i style="width:${F.pct*100}%;background:var(--acc)"></i></div><button class="btn full ${F.pct>=1?'':'soft'}" data-act="fastToggle">Fasten beenden</button>`}
const ACTS=[['Spazieren',3.5],['Joggen',8],['Radfahren',6.5],['Krafttraining',5],['Schwimmen',7],['Yoga',2.5],['Fußball',7],['Tanzen',5]];
function actCard(x){return `<article class="card"><div class="row"><h3 class="sp">Bewegung</h3><small>erhöht dein Tagesbudget</small></div>
  ${x.act.map(a=>`<div class="item"><span class="mini">${ic('walk')}</span><div><b>${esc(a.n)}</b><small>${esc(a.min)} Min.</small></div><span>${deN(num(a.kcal))} kcal</span><button class="icon" data-act="delAct" data-id="${esc(a.id)}" aria-label="Entfernen">${ic('trash',18)}</button></div>`).join('')}
  <form class="row wrapx" data-form="act" style="margin-top:10px"><select id="actType" aria-label="Aktivität" style="flex:2 1 140px">${ACTS.map((a,i)=>`<option value="${i}">${a[0]}</option>`).join('')}</select><input id="actMin" type="number" inputmode="numeric" min="1" value="30" aria-label="Minuten" style="flex:1 1 80px"><button class="btn" style="flex:1 1 110px">Eintragen</button></form></article>`}

/* plan */
VIEWS.plan=()=>{const days=Array.from({length:7},(_,i)=>addD(wkStart,i)),T=targets(),e=addD(wkStart,6);
  return `<section class="band"><div class="wrap"><h1>Wochenplan</h1>
  <div class="wknav"><button class="icon" data-act="wk" data-n="-7" aria-label="Vorige Woche">${ic('chevL')}</button><b>${pd(wkStart).getDate()}. ${MON[pd(wkStart).getMonth()]} – ${pd(e).getDate()}. ${MON[pd(e).getMonth()]}</b><button class="icon" data-act="wk" data-n="7" aria-label="Nächste Woche">${ic('chevR')}</button>${wkStart!==monday(today())?`<button class="btn sm ghost" data-act="wkNow">Diese Woche</button>`:''}</div>
  <div class="actions"><button class="btn" data-act="autoPlan">${ic('plan',20)} Leere Plätze füllen</button><button class="btn acc" data-act="aiPlan" ${A.planBusy?'disabled':''}>${A.planBusy?'<i class="spin"></i> KI plant …':ic('spark',20)+' KI-Wochenplan'}</button><button class="btn ghost" data-act="planToList">${ic('cart',20)} Einkaufsliste</button><button class="btn ghost" data-act="calPlan">${ic('bell',20)} In den Kalender</button><button class="btn ghost" data-act="clearWeek">Woche leeren</button></div>
  ${A.planMsg?`<p style="margin:12px 0 0">${esc(A.planMsg)}</p>`:''}
  </div></section>
  <div class="wrap stackv">${days.map(d=>{const x=day(d);const sum=MEALS.reduce((a,[k])=>a+x.plan[k].map(getR).filter(Boolean).reduce((s,r)=>s+num(r.kcal),0),0);
    return `<article class="card dayc ${d===today()?'today':''}"><h3><span>${fmtD(d)}</span><small>${deN(sum)} / ${deN(T.kcal)} kcal</small></h3><div class="bar"><i class="${sum>T.kcal*1.1?'over':''}" style="width:${Math.min(100,sum/T.kcal*100)}%"></i></div>
    ${MEALS.map(([k,l])=>`<div class="slot"><span>${l}</span><div class="pills">${x.plan[k].map((id,i)=>{const r=getR(id);if(!r)return'';return `<span class="pill"><span class="mini">${pic(r)}</span><button class="t" data-act="openR" data-id="${esc(id)}">${esc(r.t)}<br><small>${deN(r.kcal)} kcal</small></button><button class="x" data-act="unplan" data-d="${d}" data-m="${k}" data-i="${i}" aria-label="Entfernen">${ic('x',16)}</button></span>`}).join('')}<button class="addp" data-act="pick" data-d="${d}" data-m="${k}">${ic('plus',16)} Rezept</button></div></div>`).join('')}</article>`}).join('')}
  <p class="note">Mengen in der Einkaufsliste werden für ${prof().people} ${prof().people>1?'Personen':'Person'} berechnet (änderbar im Profil).</p></div>`};

/* recipes: mine + discover */
const RFILT=[['alle','Alle'],['fd','Für dich'],['fav','Favoriten'],['own','Meine'],['import','Importiert'],['sale','Im Angebot'],['b','Frühstück'],['ld','Hauptgerichte'],['s','Snacks'],['vegetarisch','Vegetarisch'],['vegan','Vegan'],['proteinreich','Proteinreich'],['schnell','Schnell'],['low carb','Low Carb'],['fisch','Fisch']];
function filtR(){const q=norm(RQ);const L=allR().filter(r=>{if(RF==='fd'&&!(dietOk(r)&&(likeScore(r)>0||!(prof().likes||[]).length)))return false;if(q&&!(norm(r.t).includes(q)||(r.ing||[]).some(i=>norm(i[0]).includes(q))))return false;
  if(RF==='alle'||RF==='fd')return true;if(RF==='fav')return isFav(r.id);if(RF==='own')return r.own;if(RF==='import')return r.own&&r.url;if(RF==='sale')return recipeOnSale(r);if(RF==='b')return(r.m||'').includes('b');if(RF==='ld')return /[ld]/.test(r.m||'');if(RF==='s')return(r.m||'').includes('s');return(r.tags||[]).includes(RF)});
  if(q||!['alle','fd'].includes(RF))return L;const sc=r=>r.own?1e6-L.indexOf(r):(dietOk(r)?100:0)+likeScore(r)*10;return L.map(r=>[sc(r),r]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])}
const srcTag=r=>r.url?(/instagram/.test(r.url)?'Instagram':/tiktok/.test(r.url)?'TikTok':/youtu/.test(r.url)?'YouTube':'Web'):r.vid?'Video':r.mdb?'Datenbank':'';
const rcard=r=>`<button class="rc" data-act="openR" data-id="${esc(r.id)}"><span class="pic">${pic(r)}${isFav(r.id)?`<span class="fav">${ic('heart',16)}</span>`:''}<span class="badge">${srcTag(r)?`<span class="tag">${srcTag(r)}</span>`:''}${recipeOnSale(r)?`<span class="tag acc">Angebot</span>`:''}</span></span><div class="tx"><b>${esc(r.t)}</b><small>${r.time?esc(r.time)+' Min. · ':''}${r.kcal?deN(r.kcal)+' kcal':'Nährwerte offen'}${r.p?' · '+deN(r.p)+' g Eiweiß':''}</small></div></button>`;
const rgrid=()=>{const L=filtR();return L.length?L.map(rcard).join(''):`<p class="empty">Keine Rezepte gefunden.</p>`};
VIEWS.rezepte=()=>`<section class="band"><div class="wrap"><h1>Rezepte</h1>
  <div class="seg" role="tablist"><button role="tab" aria-selected="${RT==='ex'}" data-act="rt" data-t="ex">${ic('db',18)} Alle Rezepte${allItems().length?' ('+allItems().length+')':''}</button><button role="tab" aria-selected="${RT==='mine'}" data-act="rt" data-t="mine">Meine Rezepte</button></div>
  ${RT==='mine'?`<div class="search">${ic('search',20)}<input id="rq" type="search" placeholder="Rezept oder Zutat suchen" value="${esc(RQ)}" aria-label="Rezepte durchsuchen" autocomplete="off"></div>
  <div class="chips" style="margin-top:12px">${RFILT.map(([k,l])=>`<button class="chip" data-act="rf" data-k="${k}" aria-pressed="${RF===k}">${l}</button>`).join('')}</div>
  <div class="importrow"><button class="btn acc" data-act="clipImport">${ic('link',20)} Insta / TikTok</button><button class="btn" data-act="import" data-t="manual">${ic('edit',20)} Eigenes Rezept</button><button class="btn ghost" data-act="import" data-t="video">${ic('video',20)} Aus Video</button><button class="btn ghost" data-act="import" data-t="fridge">${ic('fridge',20)} Kühlschrank</button></div>`
  :`<button class="btn acc full" style="margin:12px 0" data-act="clipImport">${ic('link',20)} Rezept aus Insta / TikTok einfügen</button><div class="search">${ic('search',20)}<input id="exq" type="search" placeholder="z. B. Hähnchen, Lasagne, Curry, Suppe" value="${esc(CAT.q)}" aria-label="Rezepte durchsuchen" autocomplete="off"></div>
  <div class="chips" style="margin-top:12px"><button class="chip" data-act="catFit" aria-pressed="${CAT.fit}">${ic('heart',16)} Passt zu mir</button><button class="chip" data-act="exRandom">${ic('dice',16)} Zufall</button>${[['','Alle'],...MCATS,['Goat','Ziege'],['Soup','Suppen'],['Salad','Salate'],['Bread','Brot']].filter(([k])=>!k||allItems().some(it=>it.cat===k)).map(([k,l])=>`<button class="chip" data-act="catCat" data-k="${k}" aria-pressed="${CAT.cat===k}">${l}</button>`).join('')}</div>
  ${allItems().length?`<div class="chips" style="margin-top:8px">${[['','Alle Länder'],...(WB.list?.length?[['__de','Deutsche Rezepte']]:[]),...Object.entries(allItems().reduce((o,it)=>(it.area&&(o[it.area]=(o[it.area]||0)+1),o),{})).sort((a,b)=>b[1]-a[1]).map(([k])=>[k,AREA_DE[k]||k])].map(([k,l])=>`<button class="chip" data-act="catArea" data-k="${esc(k)}" aria-pressed="${CAT.area===k}">${esc(l)}</button>`).join('')}</div>`:''}`}
  </div></section>
  <div class="wrap stackv">${RT==='mine'?`<div class="rgrid" id="rgrid">${rgrid()}</div><p class="note">Startrezepte sind Beispiele mit geschätzten Nährwerten. Tippe in einem Rezept auf „Foto“, um ein eigenes Bild hinzuzufügen.</p>`:exView()}</div>`;
/* ---------- recipe library: the whole TheMealDB catalogue, loaded online (nothing stored but German titles) ---------- */
const AREA_DE={American:'Amerikanisch',British:'Britisch',Canadian:'Kanadisch',Chinese:'Chinesisch',Croatian:'Kroatisch',Dutch:'Niederländisch',Egyptian:'Ägyptisch',Filipino:'Philippinisch',French:'Französisch',Greek:'Griechisch',Indian:'Indisch',Irish:'Irisch',Italian:'Italienisch',Jamaican:'Jamaikanisch',Japanese:'Japanisch',Kenyan:'Kenianisch',Malaysian:'Malaysisch',Mexican:'Mexikanisch',Moroccan:'Marokkanisch',Polish:'Polnisch',Portuguese:'Portugiesisch',Russian:'Russisch',Spanish:'Spanisch',Thai:'Thailändisch',Tunisian:'Tunesisch',Turkish:'Türkisch',Ukrainian:'Ukrainisch',Vietnamese:'Vietnamesisch',Algerian:'Algerisch',Argentinian:'Argentinisch',Australian:'Australisch',Norwegian:'Norwegisch','Saudi Arabian':'Saudi-Arabisch',Slovakian:'Slowakisch',Syrian:'Syrisch',Uruguayan:'Uruguayisch',Venezulan:'Venezolanisch',Venezuelan:'Venezolanisch'};
const CAT_DE=Object.fromEntries([...MCATS,['Goat','Ziege']]);
const MEAT_EN=['chicken','beef','pork','lamb','bacon','ham ','sausage','turkey','duck','goat','veal','mince','chorizo','steak','prosciutto','pancetta','salami','meat','liver','gelatin','oxtail','brisket'];
const FISH_EN=['fish','salmon','tuna','cod','haddock','prawn','shrimp','anchov','sardine','mackerel','mussel','squid','crab','lobster','clam','scallop','oyster','monkfish','kipper','trout','herring','seabass','sea bass'];
const DAIRY_EN=['milk','cream','cheese','butter','yogurt','yoghurt','parmesan','mozzarella','feta','cheddar','ricotta','mascarpone','creme fraiche','crème fraîche','ghee','paneer','gruyère','gruyere','stilton','brie','custard'];
const AV_EN={'Laktose':DAIRY_EN,'Gluten':['flour','pasta','spaghetti','bread','noodle','breadcrumbs','couscous','bulgur','wheat','tortilla','penne','macaroni','lasagne','pastry','soy sauce','fettuccine','linguine','rigatoni','tagliatelle','biscuit','digestive','pitta','naan','bun','beer'],'Nüsse':['almond','walnut','hazelnut','cashew','pecan','pistachio','macadamia','pine nut','nut '],'Erdnüsse':['peanut'],'Eier':['egg'],'Soja':['soy','tofu','edamame','miso'],'Sesam':['sesame','tahini'],'Schweinefleisch':['pork','bacon','ham ','chorizo','sausage','pancetta','prosciutto','salami','lard'],'Rindfleisch':['beef','steak','oxtail','brisket','veal'],'Fleisch':MEAT_EN,'Fisch':FISH_EN,'Meeresfrüchte':['prawn','shrimp','mussel','squid','crab','lobster','clam','scallop','oyster'],'Alkohol':['wine','beer','brandy','rum','vodka','whisky','sherry','cider','cognac','port ','stout','sake','mirin'],'Zucker':['sugar','honey','syrup','caramel','chocolate'],'Weißmehl':['plain flour','self-raising','white bread'],'Pilze':['mushroom','shiitake','porcini','chestnut mushroom'],'Oliven':['olives','olive '],'Koriander':['coriander','cilantro'],'Zwiebeln':['onion','shallot'],'Knoblauch':['garlic'],'Paprika':['bell pepper','red pepper','green pepper','yellow pepper','capsicum'],'Aubergine':['aubergine','eggplant'],'Zucchini':['zucchini','courgette'],'Brokkoli':['broccoli'],'Rosenkohl':['brussels'],'Spinat':['spinach'],'Tomaten':['tomato'],'Avocado':['avocado'],'Innereien':['liver','kidney ','heart','tripe'],'Rosinen':['raisin','sultana'],'Kokos':['coconut'],'Scharfes':['chilli','chili','jalapeno','cayenne','scotch bonnet','sriracha'],'Rote Bete':['beetroot','beet'],'Sellerie':['celery','celeriac'],'Fenchel':['fennel'],'Erbsen':['peas'],'Bohnen':['beans'],'Linsen':['lentil'],'Kichererbsen':['chickpea'],'Käse':['cheese','parmesan','mozzarella','feta','cheddar','halloumi'],'Lamm':['lamb']};
const LIKE_EN={'Pasta':{c:['Pasta'],w:['pasta','spaghetti','lasagne','penne']},'Reis & Bowls':{w:['rice','bowl','risotto']},'Asiatisch':{a:['Chinese','Japanese','Thai','Vietnamese','Malaysian','Filipino']},'Italienisch':{a:['Italian']},'Mexikanisch':{a:['Mexican']},'Orientalisch':{a:['Moroccan','Turkish','Egyptian','Tunisian','Syrian','Algerian','Saudi Arabian']},'Curry':{a:['Indian'],w:['curry']},'Deutsche Küche':{a:['Polish','Dutch','Slovakian'],w:['schnitzel','potato','strudel']},'Salate':{w:['salad']},'Suppen':{w:['soup','stew','chowder','broth']},'Ofengerichte':{w:['bake','roast','pie','gratin','casserole','lasagne']},'Hähnchen':{c:['Chicken']},'Rind':{c:['Beef']},'Fisch':{c:['Seafood']},'Meeresfrüchte':{c:['Seafood']},'Eier':{w:['egg','omelette','frittata','shakshuka']},'Kartoffeln':{w:['potato']},'Hülsenfrüchte':{w:['lentil','chickpea','bean','dal']},'Tofu':{w:['tofu']},'Käse':{w:['cheese']},'Süßes Frühstück':{c:['Breakfast','Dessert'],w:['pancake','porridge','oat']},'Herzhaftes Frühstück':{c:['Breakfast']},'Smoothies':{w:['smoothie']},'Scharfes':{w:['chilli','chili','spicy','jerk']}};
let CAT={list:null,busy:false,err:'',cat:'',area:'',q:'',fit:false,n:30,tr:false};
const mText=m=>(m.strMeal+' | '+mealIng(m).map(([n])=>n).join(' | ')).toLowerCase()+' ';
const deTitle=m=>D.meta.mdbDe?.map?.[m.idMeal]||m.strMeal;
function mealFit(m,p=prof()){const t=mText(m),has=L=>L.some(w=>t.includes(w));const veg=m.strCategory==='Vegan'||m.strCategory==='Vegetarian';
  if(p.diet==='vegan'&&!(m.strCategory==='Vegan'||(!has(MEAT_EN)&&!has(FISH_EN)&&!has(DAIRY_EN)&&!has(['egg','honey']))))return false;
  if(p.diet==='vegetarisch'&&!(veg||(!has(MEAT_EN)&&!has(FISH_EN)&&!['Beef','Chicken','Lamb','Pork','Seafood','Goat'].includes(m.strCategory))))return false;
  if(p.diet==='pescetarisch'&&(has(MEAT_EN)||['Beef','Chicken','Lamb','Pork','Goat'].includes(m.strCategory)))return false;
  for(const a of[...(p.avoid||[]),...(p.dislikes||[])]){const L=AV_EN[a];if(!L)continue;if(a==='Laktose'&&L.some(w=>t.replace(/(coconut|almond|oat|soy) (milk|cream|yogurt)|butter beans?|peanut butter|cocoa butter/g,'').includes(w)))return false;if(a==='Oliven'){if(/olives|olive(?! oil)/.test(t.replace(/olive oil/g,'')))return false;continue}if(a!=='Laktose'&&has(L))return false}
  return true}
function mealLike(m,p=prof()){let s=0;const t=mText(m);for(const l of p.likes||[]){const x=LIKE_EN[l];if(!x)continue;if(x.c?.includes(m.strCategory)||x.a?.includes(m.strArea)||x.w?.some(w=>t.includes(w)))s++}return s}
async function loadCatalog(){const rr=()=>{if(route==='rezepte'||route==='heute')render()};if(!WB.list&&!WB.busy)loadWB().then(rr);if(!DJ.list&&!DJ.busy)loadDJ().then(()=>{rr();translateTitles()});if(S.spoon&&!SP.list.length&&!SP.busy&&!SP.err)spSearch(CAT.q);if(CAT.list){translateTitles();return}if(CAT.busy)return;CAT.busy=true;CAT.err='';if(route==='rezepte')render();else if(route==='heute')setTimeout(render,0);
  try{const rs=await Promise.allSettled([...'abcdefghijklmnopqrstuvwxyz'].map(l=>mdb('search.php?f='+l)));const seen=new Set(),L=[];
    for(const x of rs)if(x.status==='fulfilled')for(const m of x.value.meals||[])if(m?.idMeal&&m.strMealThumb&&!seen.has(m.idMeal)){seen.add(m.idMeal);L.push(m)}
    if(!L.length)throw{message:'Rezept-Datenbank nicht erreichbar'};
    const day=+today().replace(/-/g,'');const h=id=>((+id*2654435761+day)>>>0)%1000;L.sort((a,b)=>h(a.idMeal)-h(b.idMeal));CAT.list=L}
  catch(e){CAT.err=(e?.message||'Fehler')+' – bist du online?'}
  CAT.busy=false;ITEMS=null;if(route==='rezepte'||route==='heute')render();if(CAT.list)translateTitles()}
/* German titles for the whole catalogue: one AI call per 150 titles, kept as text (a few KB) */
async function translateTitles(){if(!hasAI()||CAT.tr||!(CAT.list||DJ.list||SP.list.length))return;const have=D.meta.mdbDe?.map||{};const miss=[...(CAT.list||[]),...(DJ.list||[]).map(x=>({idMeal:'d'+x.id,strMeal:x.name})),...SP.list.map(x=>({idMeal:'s'+x.id,strMeal:x.title}))].filter(m=>!have[m.idMeal]);if(!miss.length)return;CAT.tr=true;if(route==='rezepte')render();
  for(let i=0;i<miss.length;i+=150){const part=miss.slice(i,i+150);
    try{const{v}=await gemJSON({parts:[txt(`Übersetze diese englischen Gerichtnamen ins Deutsche – natürlich, kurz und appetitlich, wie in einem deutschen Kochbuch. Bekannte Namen beibehalten (z. B. Lasagne, Shakshuka, Pad Thai, Tiramisu, Chili con Carne). Antworte NUR mit JSON {"ID":"deutscher Titel"}.\n${part.map(m=>m.idMeal+': '+m.strMeal).join('\n')}`)],temp:.2});
      if(v&&typeof v==='object'){const map={...(D.meta.mdbDe?.map||{})};for(const m of part){const t=v[m.idMeal];if(typeof t==='string'&&t.trim())map[m.idMeal]=t.trim().slice(0,80)}put('meta','mdbDe',{map});ITEMS=null}}
    catch(e){break}
    if((route==='rezepte'&&RT==='ex'||route==='heute')&&!document.activeElement?.closest?.('#view input,#view textarea'))render()}
  CAT.tr=false;if(route==='rezepte')render()}
/* ---------- German recipes: Wikibooks-Kochbuch (CC BY-SA), loaded live ---------- */
const WBA='https://de.wikibooks.org/w/api.php';
let WB={list:null,busy:false,err:''};
const wbTitle=t=>String(t||'').replace(/^Kochbuch\/\s*/,'').trim();
async function loadWB(){if(WB.list||WB.busy)return;WB.busy=true;WB.err='';
  try{const pages={};let cont={};for(let n=0;n<40;n++){const q=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'categorymembers',gcmtitle:'Kategorie:Kochbuch/ Alle Rezepte',gcmnamespace:'0',gcmlimit:'50',prop:'pageimages',piprop:'thumbnail',pithumbsize:'640',pilimit:'50',...cont});
      const r=await fetch(WBA+'?'+q);if(!r.ok)throw{message:'Wikibooks '+r.status};const j=await r.json();
      for(const pg of Object.values(j.query?.pages||{}))if(pg.pageid&&pg.ns===0){const o=pages[pg.pageid]||(pages[pg.pageid]={id:pg.pageid,title:pg.title});if(pg.thumbnail?.source)o.img=pg.thumbnail.source}
      if(!j.continue)break;cont=j.continue}
    WB.list=Object.values(pages).filter(p=>/^Kochbuch\//.test(p.title)&&wbTitle(p.title))}
  catch(e){WB.err=e?.message||'Fehler'}
  WB.busy=false;ITEMS=null}
const WB_CAT=[[/kuchen|torte|plätzchen|keks|muffin|dessert|pudding|creme|mousse|eis\b|strudel|waffel|kompott|tiramisu|süß/,'Dessert'],[/suppe|eintopf|brühe/,'Soup'],[/salat/,'Salad'],[/hähnchen|huhn|hühner|geflügel|pute/,'Chicken'],[/rind|gulasch|roulade|braten|steak/,'Beef'],[/schwein|schnitzel|speck|schinken|kassler|wurst/,'Pork'],[/lamm/,'Lamb'],[/fisch|lachs|forelle|hering|garnele|krabbe|muschel/,'Seafood'],[/nudel|pasta|spaghetti|spätzle|lasagne|maultasche/,'Pasta'],[/frühstück|müsli|porridge|brötchen|pfannkuchen/,'Breakfast'],[/brot\b|brot$|brötchen|baguette|zopf/,'Bread']];
const CATX={Soup:'Suppen',Salad:'Salate',Bread:'Brot'};
/* one list for both sources */
let ITEMS=null;
function allItems(){if(ITEMS)return ITEMS;const out=[];
  for(const m of CAT.list||[])out.push({k:'m'+m.idMeal,src:'mdb',t:deTitle(m),en:m.strMeal,img:m.strMealThumb,thumb:m.strMealThumb,cat:m.strCategory,area:m.strArea&&m.strArea!=='Unknown'?m.strArea:'',m,txt:norm(deTitle(m))+' '+mText(m)+(m.strCategory||'').toLowerCase()+' '+(m.strArea||'').toLowerCase()});
  const MAP=D.meta.mdbDe?.map||{};const ext=(k,src,en,img,x,area)=>{const t=MAP[k]||en;out.push({k,src,t,en,img,thumb:img,cat:x.cat,area:area||'',m:x.m,x,kcal:x.kcal||num(x.caloriesPerServing),txt:norm(t)+' '+mText(x.m)+(x.cat||'').toLowerCase()+' '+String(area||'').toLowerCase()})};
  for(const x of DJ.list||[])ext('d'+x.id,'dj',x.name,x.image,x,x.cuisine);
  for(const x of SP.list)ext('s'+x.id,'sp',x.title,x.image,x,(x.cuisines||[])[0]);
  for(const p of WB.list||[]){const t=wbTitle(p.title),l=t.toLowerCase();const c=(WB_CAT.find(([re])=>re.test(l))||[])[1]||'';out.push({k:'w'+p.id,src:'wb',t,img:p.img||'',thumb:p.img||'',cat:c,area:'',page:p.title,txt:norm(t)})}
  const day=+today().replace(/-/g,'');const h=k=>{let x=day;for(const ch of k)x=(x*31+ch.charCodeAt(0))>>>0;return x%1000};
  out.sort((a,b)=>(!!b.img-!!a.img)||(h(a.k)-h(b.k)));ITEMS=out;return out}
const itemR=it=>({id:it.k,t:it.t,q:it.m?it.en:it.t,imgUrl:it.img,ing:it.m?mealIng(it.m).map(([n])=>[n]):[[it.t]],tags:[]});
function itemFit(it,p=prof()){if(it.m)return mealFit(it.m,p);const l=it.t.toLowerCase();const meat=AV.Fleisch.some(w=>l.includes(w)),fish=AV.Fisch.some(w=>l.includes(w))||AV['Meeresfrüchte'].some(w=>l.includes(w));
  if(['vegan','vegetarisch'].includes(p.diet)&&(meat||fish))return false;if(p.diet==='pescetarisch'&&meat)return false;if(p.diet==='vegan'&&/käse|sahne|quark|ei\b|eier|butter|milch|honig/.test(l))return false;
  return !conflicts({ing:[[it.t]]},p).length}
const itemLike=(it,p=prof())=>it.m?mealLike(it.m,p):likeScore({t:it.t,ing:[]},p);
function catFiltered(){const L=allItems();const q=norm(CAT.q),qe=q?toEn(CAT.q).toLowerCase().split(' ').filter(w=>w.length>1):[];const p=prof();
  let out=L.filter(it=>{if(CAT.cat&&it.cat!==CAT.cat)return false;if(CAT.area==='__de'&&it.src!=='wb')return false;if(CAT.area&&CAT.area!=='__de'&&it.area!==CAT.area)return false;
    if(q&&!(it.txt.includes(q)||(it.m&&qe.length&&qe.every(w=>it.txt.includes(w)))))return false;
    if(CAT.fit&&!itemFit(it,p))return false;return true});
  if(!q&&(p.likes||[]).length)out=out.map((it,i)=>[itemLike(it,p)*1000+(it.img?500:0)-i,it]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  return out}
const CATI={};
const mcard=it=>{CATI[it.k]=itemR(it);const r=CATI[it.k];const img=it.thumb?`<img ${imgAttrs(it.thumb)} alt="" loading="lazy" ${FI} referrerpolicy="no-referrer" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${esc(it.img)}'">`:pic(r);
  return `<button class="rc" data-act="openC" data-k="${esc(it.k)}"><span class="pic">${img}<span class="badge">${it.src==='wb'?'<span class="tag">Deutsch</span>':it.src==='web'?`<span class="tag">${esc(it.site)}</span>`:''}${savedItem(it)?'<span class="tag">Gespeichert</span>':''}</span></span><div class="tx"><b>${esc(it.t)}</b><small>${esc([it.kcal?deN(it.kcal)+' kcal':'',CAT_DE[it.cat]||CATX[it.cat]||'',AREA_DE[it.area]||it.area||'',it.src==='wb'?'Wikibooks':''].filter(Boolean).slice(0,2).join(' · '))}</small></div></button>`};
const savedItem=it=>it.src==='mdb'?savedMeal(it.m.idMeal):Object.values(D.recipes).find(r=>it.src==='wb'?r.wb===it.page:r.ext===it.k);
function ideas(){const busy=CAT.busy||WB.busy;if(!CAT.list&&!WB.list){if(!busy&&!CAT.err)setTimeout(loadCatalog,0);return busy?'<section class="card soft"><h3>Rezeptideen für dich</h3><p class="note"><i class="spin"></i> Lade Rezepte mit Fotos …</p></section>':''}
  const p=prof(),day=+today().replace(/-/g,'');const L=allItems().filter(it=>it.img&&itemFit(it,p)&&!['Dessert','Side','Starter','Bread'].includes(it.cat)).map(it=>[itemLike(it,p)*10+(it.src==='wb'?1:0)+((it.k.length*7+day+parseInt(it.k.slice(1))*13)%97)/97,it]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]);
  if(!L.length)return'';return `<section><div class="row"><h3 class="sp">Rezeptideen für dich</h3><a class="btn sm soft" href="#rezepte">Alle</a></div><div class="hscroll">${L.map(mcard).join('')}</div></section>`}
function exView(){const busy=CAT.busy||WB.busy;const L0=allItems();
  if(!L0.length){if(busy)return `<p><i class="spin"></i> Lade Rezepte mit Fotos …</p>`;if(CAT.err||WB.err)return `<div class="card soft"><p style="margin:0">Rezepte konnten nicht geladen werden – bist du online?</p><button class="btn sm soft" style="margin-top:10px" data-act="catRetry">Nochmal versuchen</button></div>`;return''}
  const L=catFiltered();const spNote=SP.busy?'<p class="note"><i class="spin"></i> Suche weitere Rezepte bei Spoonacular …</p>':SP.err?`<p class="note">${esc(SP.err)}</p>`:'';
  if(!L.length)return `${spNote}<p class="empty">In der Sammlung nichts gefunden. Versuch ein anderes Wort oder einen anderen Filter${hasAI()?' – oder such im ganzen Web':''}.</p>${webSection()}${spHint()}`;
  const plain=!CAT.q&&!CAT.cat&&!CAT.area;const fi=plain?L.findIndex(x=>x.img):-1;const f=fi>=0?L[fi]:null;const rest=f?L.filter((_,i)=>i!==fi):L;const shown=rest.slice(0,CAT.n);
  const nDe=L0.filter(x=>x.src==='wb').length;
  return `<p class="note" style="margin:0">${deN(L.length)} ${L.length===1?'Rezept':'Rezepte'}${nDe?` · davon ${deN(nDe)} deutsche`:''}${busy?' · <i class="spin"></i> lade weitere …':''}${CAT.tr?' · <i class="spin"></i> Titel werden übersetzt …':''}</p>
  ${f?`<button class="feature" data-act="openC" data-k="${esc(f.k)}"><img src="${esc(f.img)}" alt="" referrerpolicy="no-referrer"><span class="ov"><small style="color:#fff;opacity:.85">${(prof().likes||[]).length?'Passt zu dir':'Tipp des Tages'}</small><b>${esc(f.t)}</b></span></button>`:''}
  ${spNote}<div class="rgrid">${shown.map(mcard).join('')}</div>
  ${rest.length>shown.length?`<button class="btn soft full" data-act="catMore">Mehr anzeigen (${deN(rest.length-shown.length)} weitere)</button>`:''}
  ${webSection()}${spHint()}
  <p class="note">Live aus dem Internet, auf dem Handy wird nichts gespeichert. Quellen: <a href="https://de.wikibooks.org/wiki/Kochbuch" target="_blank" rel="noopener">Wikibooks-Kochbuch</a> (deutsch, CC BY-SA), <a href="https://www.themealdb.com" target="_blank" rel="noopener">TheMealDB</a>, <a href="https://dummyjson.com/docs/recipes" target="_blank" rel="noopener">DummyJSON</a>${S.spoon?', <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener">Spoonacular</a>':''}${hasAI()?' – englische Rezepte übersetzt die KI beim Öffnen':''}. Jedes Rezept zeigt Zutaten, Anleitung, Nährwerte pro Portion und lässt sich auf deine Personenzahl umrechnen.</p>`}
const spHint=()=>S.spoon?'':`<div class="card soft row wrapx"><div class="sp"><h3>Tausende Rezepte mehr</h3><small>Mit einem kostenlosen Spoonacular-Schlüssel durchsucht Matteo über 5.000 Rezepte mit Fotos und genauen Nährwerten.</small></div><a class="btn soft" href="#einstellungen" data-act="goSpoon">Einrichten</a></div>`;
/* open a German Wikibooks recipe: read the page, structure it (with AI if available) */
async function openWB(it){MD={id:it.k,m:null,wb:it,busy:true,err:''};openSheet(mealSheet,true);
  try{const q=new URLSearchParams({action:'parse',format:'json',origin:'*',page:it.page,prop:'text',redirects:'1',disableeditsection:'1',disablelimitreport:'1'});
    const r=await fetch(WBA+'?'+q);if(!r.ok)throw{message:'Wikibooks '+r.status};const j=await r.json();const html=j.parse?.text?.['*']||j.parse?.text||'';if(!html)throw{message:'Rezept nicht gefunden'};
    const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('style,script,.mw-references-wrap,.navbox,table.metadata,.noprint').forEach(e=>e.remove());
    const plain=doc.body.innerText||doc.body.textContent||'';const sec=(re)=>{const out=[];let on=false;for(const el of doc.body.querySelectorAll('h2,h3,h4,li,p,dd')){if(/^H[234]$/.test(el.tagName)){on=re.test(el.textContent);continue}if(on){const t=el.textContent.replace(/\s+/g,' ').trim();if(t&&!(el.tagName==='P'&&el.closest('li')))out.push([el.tagName,t])}}return out};
    const ing=sec(/zutaten/i).filter(x=>x[0]==='LI'||x[0]==='DD').map(x=>x[1]);const st=sec(/zubereitung|anleitung|herstellung|so wird|kochen/i).map(x=>x[1]).filter(t=>t.length>8);
    const srv=Math.max(1,Math.min(20,r0(num((plain.match(/(?:für|ergibt|reicht für)?\s*(\d+)\s*(?:Personen|Portionen|Pers\.)/i)||[])[1],4))));
    MD.wbData={ing,st,srv,plain:plain.replace(/\n{3,}/g,'\n\n').slice(0,12000),url:'https://de.wikibooks.org/wiki/'+encodeURIComponent(it.page.replace(/ /g,'_'))};
    let rec;
    if(hasAI()){try{const{v}=await gemJSON({parts:[txt(`Hier ist ein deutsches Rezept aus dem Wikibooks-Kochbuch („${it.t}“). Strukturiere es vollständig. Behalte Titel und Zutaten auf Deutsch. Fehlen Mengen, schätze übliche Mengen.\n\n${MD.wbData.plain}\n\n${RJSON}`)]});if(v?.t&&Array.isArray(v.ing)&&v.ing.length)rec=normR({...v,t:it.t},{})}catch(e){MD.note=aiErr(e)}}
    if(!rec){if(!ing.length&&!st.length)throw{message:'Dieses Rezept ließ sich nicht lesen.'};rec={id:'u'+uid(),t:it.t,m:/kuchen|torte|dessert|plätzchen/i.test(it.t)?'s':'ld',time:0,srv,kcal:0,p:0,c:0,f:0,tags:[],kind:'plate',col:[],ing:parseIngLines(ing.join('\n'),srv),st:st.slice(0,30),created:Date.now()};rec=withNut(rec)}
    rec={...rec,imgUrl:it.img||'',url:MD.wbData.url,wb:it.page,src:'Wikibooks-Kochbuch (CC BY-SA)'};
    if(!it.img){const x=photoOf({id:it.k});if(x)setPhoto(rec.id,x)}
    if(MD.wb!==it||sheetFn!==mealSheet)return;TMP[rec.id]=rec;MDT[it.k]=rec.id;MD.busy=false;DR={id:rec.id,por:Math.max(1,prof().people),busy:false,err:''};sheetFn=recipeSheet;sheetRender();$('.panel').scrollTop=0}
  catch(e){MD.busy=false;MD.err=e?.message||'Fehler';sheetRender()}}
const TMP={},MDT={};
function mRaw(m){const tags=m.strCategory==='Vegetarian'?['vegetarisch']:m.strCategory==='Vegan'?['vegan']:m.strCategory==='Seafood'?['fisch']:[];const srv=4;
  const ing=mealIng(m).map(([n,q])=>{const[a,u]=parseMeasure(q);return a==null?[n,null,'','Sonstiges',q.slice(0,30)]:[n,a/srv,u,'Sonstiges']});
  return withNut({id:'u'+uid(),t:deTitle(m),m:m.strCategory==='Breakfast'?'b':m.strCategory==='Dessert'?'s':'ld',time:0,srv,kcal:0,p:0,c:0,f:0,tags,kind:'plate',col:[],ing,st:String(m.strInstructions||'').split(/\r?\n+/).map(s=>s.replace(/^(step\s*)?\d+[.):]?\s*$/i,'').trim()).filter(s=>s.length>2),imgUrl:m.strMealThumb,mdb:m.idMeal,src:'TheMealDB',created:Date.now()})}
const savedMeal=id=>Object.values(D.recipes).find(r=>r.mdb===id);

/* ---------- more recipe sources: DummyJSON (keyless), Spoonacular (free key), the whole web (AI search) ---------- */
Object.assign(AREA_DE,{Asian:'Asiatisch',Mediterranean:'Mediterran',Pakistani:'Pakistanisch',Korean:'Koreanisch',Lebanese:'Libanesisch',Brazilian:'Brasilianisch',Hawaiian:'Hawaiianisch',German:'Deutsch','Middle Eastern':'Nahöstlich',Southern:'Südstaaten',Cajun:'Cajun',Caribbean:'Karibisch',European:'Europäisch','Eastern European':'Osteuropäisch',Nordic:'Skandinavisch','Latin American':'Lateinamerikanisch',Jewish:'Jüdisch',African:'Afrikanisch',Italian:'Italienisch'});
const rerenderEx=()=>{if((route==='rezepte'&&RT==='ex'||route==='heute'))render()};
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}};
const hashStr=s=>{let h=5381;for(const c of String(s))h=((h*33)^c.charCodeAt(0))>>>0;return h.toString(36)};
/* English text -> MealDB-like category, so all filters work the same for every source */
function enCat(t,veg,vegan){t=String(t||'').toLowerCase();return /dessert|cookie|cake|brownie|muffin|pudding|pie crust|ice cream|smoothie|tart\b|cupcake/.test(t)?'Dessert':/breakfast|pancake|waffle|oatmeal|porridge|granola/.test(t)?'Breakfast':/\bsoup|chowder|stew|broth/.test(t)?'Soup':/salad/.test(t)?'Salad':/\bbread|focaccia|bagel|biscuit/.test(t)?'Bread':vegan?'Vegan':/chicken|turkey/.test(t)?'Chicken':/beef|steak/.test(t)?'Beef':/pork|bacon|ham\b/.test(t)?'Pork':/lamb/.test(t)?'Lamb':/shrimp|prawn|salmon|fish|tuna|cod\b|seafood|crab|lobster/.test(t)?'Seafood':/pasta|spaghetti|lasagn|noodle|penne|macaroni|fettuccine|linguine|ravioli|gnocchi/.test(t)?'Pasta':veg?'Vegetarian':/appetizer|snack|dip\b|finger food|antipasti|starter/.test(t)?'Starter':/side dish/.test(t)?'Side':''}
/* a MealDB-shaped twin so mealFit / mealLike can judge recipes from the other English sources */
const twin=(id,t,cat,area,ings)=>{const m={idMeal:id,strMeal:t,strCategory:cat,strArea:area};ings.slice(0,20).forEach((n,i)=>m['strIngredient'+(i+1)]=n);return m};

/* DummyJSON: 50 recipes with photo, steps, servings and kcal, no key */
let DJ={list:null,busy:false,err:''};
async function loadDJ(){if(DJ.list||DJ.busy)return;DJ.busy=true;DJ.err='';
  try{const r=await tmo(fetch('https://dummyjson.com/recipes?limit=0'),15000);if(!r.ok)throw{message:'DummyJSON '+r.status};const j=await r.json();
    DJ.list=(j.recipes||[]).filter(x=>x&&x.id&&x.name&&okImg(x.image)).map(x=>{const t=[x.name,...(x.tags||[]),...(x.mealType||[])].join(' '),veg=!MEAT_EN.concat(FISH_EN).some(w=>(x.name+' '+(x.ingredients||[]).join(' ')).toLowerCase().includes(w));
      const cat=enCat(t,veg,/vegan/i.test(t));return{...x,cat,m:twin('d'+x.id,x.name,cat,x.cuisine||'',x.ingredients||[])}})}
  catch(e){DJ.err=e?.message||'Fehler'}DJ.busy=false;ITEMS=null}

/* Spoonacular: thousands of recipes with nutrition – needs the user's own free key */
const SPA='https://api.spoonacular.com';
let SP={res:{},busy:'',err:'',list:[]};
const SP_TYPE={Dessert:'dessert',Breakfast:'breakfast',Soup:'soup',Salad:'salad',Side:'side dish',Starter:'appetizer',Bread:'bread'};
const SP_ING={Chicken:'chicken',Beef:'beef',Pork:'pork',Lamb:'lamb',Seafood:'fish',Pasta:'pasta',Goat:'goat'};
const SP_INT={'Laktose':'dairy','Gluten':'gluten','Nüsse':'tree nut','Erdnüsse':'peanut','Eier':'egg','Soja':'soy','Sesam':'sesame','Meeresfrüchte':'shellfish','Fisch':'seafood'};
function spParams(q){const p=prof();const o={number:'30',addRecipeInformation:'true',addRecipeNutrition:'true',instructionsRequired:'true'};
  const words=[q?toEn(q):'',!q&&SP_ING[CAT.cat]||''].filter(Boolean).join(' ').trim();if(words)o.query=words;else o.sort='random';
  if(SP_TYPE[CAT.cat])o.type=SP_TYPE[CAT.cat];if(CAT.cat==='Vegan'||CAT.cat==='Vegetarian')o.diet=CAT.cat.toLowerCase();
  if(CAT.area&&CAT.area!=='__de')o.cuisine=CAT.area;
  if(CAT.fit){const d={vegan:'vegan',vegetarisch:'vegetarian',pescetarisch:'pescetarian'}[p.diet];if(d&&!o.diet)o.diet=d;const I=[...new Set((p.avoid||[]).map(a=>SP_INT[a]).filter(Boolean))];if(I.length)o.intolerances=I.join(',')}
  return o}
const spItem=x=>{const ings=(x.nutrition?.ingredients||x.extendedIngredients||[]).map(i=>i.name||'');const cat=enCat([x.title,...(x.dishTypes||[])].join(' '),x.vegetarian,x.vegan);
  const kc=(x.nutrition?.nutrients||[]).find(n=>n.name==='Calories');return{...x,cat,kcal:kc?r0(num(kc.amount)):0,m:twin('s'+x.id,x.title,cat,(x.cuisines||[])[0]||'',ings)}};
async function spSearch(q){if(!S.spoon)return;const o=spParams(String(q||'').trim());const key=JSON.stringify(o);if(SP.res[key]||SP.busy===key)return;SP.busy=key;SP.err='';rerenderEx();
  try{const r=await tmo(fetch(SPA+'/recipes/complexSearch?'+new URLSearchParams({...o,apiKey:S.spoon})),20000);
    if(r.status===401)throw{message:'Der Spoonacular-Schlüssel stimmt nicht (Einstellungen → Mehr Rezepte).'};if(r.status===402)throw{message:'Spoonacular-Tageslimit erreicht – ab morgen geht es weiter.'};if(!r.ok)throw{message:'Spoonacular antwortet nicht ('+r.status+')'};
    const j=await r.json();const L=(j.results||[]).filter(x=>x?.id&&x.title&&okImg(x.image)).map(spItem);SP.res[key]=L.map(x=>x.id);
    const have=new Set(SP.list.map(x=>x.id));for(const x of L)if(!have.has(x.id))SP.list.push(x);ITEMS=null;translateTitles()}
  catch(e){SP.err=e?.message||'Spoonacular nicht erreichbar'}
  if(SP.busy===key)SP.busy='';rerenderEx()}

/* the whole web: Gemini searches recipe sites (Chefkoch, Lecker, …) – costs AI quota, only on request */
let WEB={q:'',busy:false,err:'',list:[]};
async function webSearch(q){q=String(q||'').trim();if(!q||!needAI())return;WEB={q,busy:true,err:'',list:[]};rerenderEx();
  try{const p=prof();const res=await gem({tools:[{google_search:{}}],temp:.3,parts:[txt(`Suche mit der Google-Suche 8 verschiedene, gut bewertete Rezepte für „${q}“ auf deutschsprachigen Rezeptseiten (z. B. chefkoch.de, lecker.de, eatsmarter.de, kitchenstories.com, essen-und-trinken.de, gutekueche.at, springlane.de, emmikochteinfach.de, einfachbacken.de, eat-this.org).${p.diet&&p.diet!=='alles'?` Ernährungsform: ${p.diet}.`:''}${(p.avoid||[]).length?` Ohne: ${p.avoid.join(', ')}.`:''} Nur einzelne Rezeptseiten, keine Übersichten. Übernimm jede URL genau so, wie sie in den Suchergebnissen steht – erfinde keine. Antworte NUR mit JSON: {"recipes":[{"t":"Titel","url":"https://…","site":"Chefkoch","img":"URL des Hauptfotos, nur wenn sicher bekannt, sonst null","time":30}]}`)]});
    const v=parseJSON(res.text);const seen=new Set();const L=(Array.isArray(v?.recipes)?v.recipes:[]).filter(x=>x&&x.t&&okImg(x.url)&&!seen.has(x.url)&&seen.add(x.url)).slice(0,10);
    const items=await Promise.all(L.map(async x=>{const img=okImg(x.img)&&await loadsOk(x.img)?x.img:'';return{k:'x'+hashStr(x.url),src:'web',t:String(x.t).slice(0,90),img,thumb:img,cat:'',area:'',url:x.url,site:String(x.site||hostOf(x.url)).slice(0,30),time:r0(num(x.time)),txt:norm(x.t)}}));
    if(WEB.q!==q)return;WEB.list=items;if(!items.length)WEB.err='Keine passenden Rezepte gefunden – versuch ein anderes Wort.'}
  catch(e){if(WEB.q===q)WEB.err=aiErr(e)}
  if(WEB.q!==q)return;WEB.busy=false;rerenderEx();
  for(const it of WEB.list.filter(i=>!i.img))firstPhoto({id:it.k,t:it.t}).then(y=>{if(y&&!it.img){it.img=it.thumb=y.u;rerenderEx()}}).catch(()=>{})}
function webSection(){const q=CAT.q.trim();if(q.length<2)return'';
  if(WEB.q!==q)return `<div class="card soft row wrapx"><div class="sp"><h3>Mehr zu „${esc(q)}“ im ganzen Web</h3><small>Die KI sucht auf Chefkoch, Lecker, Eatsmarter & Co. und macht daraus ein Rezept mit Nährwerten.</small></div><button class="btn acc" data-act="webGo">${ic('search',20)} Im Web suchen</button></div>`;
  return `<section><h3>Aus dem Web: „${esc(q)}“</h3>${WEB.busy?'<p class="note"><i class="spin"></i> Die KI sucht Rezepte im Web …</p>':''}${WEB.err?`<p class="note">${esc(WEB.err)}</p>`:''}${WEB.list.length?`<div class="hscroll">${WEB.list.map(mcard).join('')}</div>`:''}</section>`}

/* raw recipe from DummyJSON / Spoonacular -> our format (English; the AI translates if it is set up) */
function djRaw(x){const srv=Math.max(1,r0(num(x.servings,2)));const ing=(x.ingredients||[]).map(s=>{const[q,u,n]=parseMeasureLine(s);return q==null?[n,null,'','Sonstiges',''].slice(0,4):[n,q/srv,u,'Sonstiges']});
  const rec={id:'u'+uid(),t:x.name,m:/breakfast/i.test((x.mealType||[]).join())?'b':/dessert|snack/i.test((x.mealType||[]).join())?'s':'ld',time:r0(num(x.prepTimeMinutes)+num(x.cookTimeMinutes)),srv,kcal:r0(num(x.caloriesPerServing)),p:0,c:0,f:0,tags:[],kind:'plate',col:[],ing,st:(x.instructions||[]).map(String),created:Date.now()};
  return{rec:withNut(rec,true),srv,kcal:rec.kcal,t:x.name,ingTxt:(x.ingredients||[]).join('; '),st:rec.st,src:'DummyJSON',url:'',id:x.id}}
async function spFull(x){if(x.extendedIngredients&&x.analyzedInstructions?.length)return x;const r=await tmo(fetch(`${SPA}/recipes/${x.id}/information?includeNutrition=true&apiKey=${encodeURIComponent(S.spoon)}`),20000);if(r.status===402)throw{message:'Spoonacular-Tageslimit erreicht – ab morgen geht es weiter.'};if(!r.ok)throw{message:'Spoonacular antwortet nicht ('+r.status+')'};return{...x,...await r.json()}}
function spRaw(x){const srv=Math.max(1,r0(num(x.servings,2)));const N=n=>r0(num((x.nutrition?.nutrients||[]).find(z=>z.name===n)?.amount));
  const ing=(x.extendedIngredients||[]).map(i=>{const m=i.measures?.metric||{amount:i.amount,unitShort:i.unit};const[q,u]=normUnit(num(m.amount,NaN),m.unitShort);const n=String(i.nameClean||i.name||'').slice(0,80);return q==null?[n,null,'','Sonstiges',/taste/i.test(i.original||'')?'nach Geschmack':String(i.original||'').slice(0,30)]:[n,q/srv,u,'Sonstiges']}).filter(i=>i[0]);
  let st=(x.analyzedInstructions||[]).flatMap(a=>a.steps||[]).map(s=>String(s.step||'').trim()).filter(Boolean);if(!st.length)st=String(x.instructions||'').replace(/<[^>]*>/g,'\n').split(/\n+|(?<=\.)\s+(?=[A-Z])/).map(s=>s.trim()).filter(s=>s.length>3);
  const types=(x.dishTypes||[]).join(' ');const rec={id:'u'+uid(),t:x.title,m:/breakfast/.test(types)?'b':/dessert|snack|appetizer/.test(types)?'s':'ld',time:r0(num(x.readyInMinutes)),srv,kcal:N('Calories'),p:N('Protein'),c:N('Carbohydrates'),f:N('Fat'),tags:[...(x.vegan?['vegan']:x.vegetarian?['vegetarisch']:[])].filter(t=>TAGS.includes(t)),kind:'plate',col:[],ing,st,created:Date.now()};
  return{rec:withNut(rec,true),srv,kcal:rec.kcal,p:rec.p,c:rec.c,f:rec.f,t:x.title,ingTxt:(x.extendedIngredients||[]).map(i=>i.original||i.name).join('; '),st,src:'Spoonacular'+(x.sourceName?' · '+String(x.sourceName).slice(0,30):''),url:okImg(x.sourceUrl)?x.sourceUrl:'',id:x.id}}
const extName=it=>({wb:'Wikibooks-Kochbuch',dj:'DummyJSON',sp:'Spoonacular',web:it.site||'Web'})[it.src]||'';
const extLink=it=>it.src==='wb'?'https://de.wikibooks.org/wiki/'+encodeURIComponent(it.page.replace(/ /g,'_')):it.src==='web'?it.url:it.src==='sp'&&okImg(it.x?.sourceUrl)?it.x.sourceUrl:'';
async function openExt(it){MD={id:it.k,m:null,wb:it,busy:true,err:''};openSheet(mealSheet,true);
  try{let rec;
    if(it.src==='web'){if(!hasAI())throw{message:'Für Rezepte aus dem Web braucht Matteo die KI (Einstellungen).'};
      const res=await gem({tools:[{url_context:{}},{google_search:{}}],temp:.2,parts:[txt(`Öffne diese Rezeptseite: ${it.url}\nLies das vollständige Rezept: Titel, Portionen, alle Zutaten mit Mengen, alle Zubereitungsschritte, Nährwerte (falls angegeben) und die URL des Hauptfotos (og:image). Ist die Seite nicht lesbar, suche mit der Google-Suche genau dieses Rezept („${it.t}“ auf ${it.site}). Gib das Rezept vollständig und originalgetreu wieder; fehlende Nährwerte realistisch schätzen. img = URL des Hauptfotos oder null. ${RJSON}`)]});
      const v=parseJSON(res.text);if(!v?.t||!Array.isArray(v.ing)||!v.ing.length)throw{message:'Diese Seite ließ sich nicht lesen – probier ein anderes Rezept.'};
      rec=normR(v,{url:it.url,src:it.site});if(rec.imgUrl&&!(await loadsOk(rec.imgUrl)))rec.imgUrl='';if(!rec.imgUrl)rec.imgUrl=it.img||''}
    else{const x=it.src==='sp'?await spFull(it.x):it.x;const raw=it.src==='sp'?spRaw(x):djRaw(x);
      if(hasAI()){try{const{v}=await gemJSON({parts:[txt(`Übersetze und strukturiere dieses englische Rezept ins Deutsche (Original für ${raw.srv} Portionen). Rechne Cups, Ounces, Pounds usw. in Gramm/ml um.${raw.kcal?` Laut Quelle hat eine Portion ${raw.kcal} kcal${raw.p?`, ${raw.p} g Eiweiß, ${raw.c} g Kohlenhydrate, ${raw.f} g Fett – übernimm diese Werte`:' – übernimm diesen Wert und schätze Eiweiß, Kohlenhydrate und Fett'}.`:''} Titel auf Deutsch${D.meta.mdbDe?.map?.[it.k]?` (verwende „${D.meta.mdbDe.map[it.k]}“)`:''}, bekannte Gerichtnamen beibehalten.\nTitel: ${raw.t}\nZutaten: ${raw.ingTxt}\nZubereitung: ${raw.st.join(' ')}\n${RJSON}`)]});
        if(v?.t&&Array.isArray(v.ing)&&v.ing.length)rec=normR({...v,...(raw.kcal?{kcal:raw.kcal}:{}),...(raw.p?{p:raw.p,c:raw.c,f:raw.f}:{})},{})}catch(e){MD.note=aiErr(e)}}
      if(!rec)rec={...raw.rec,t:D.meta.mdbDe?.map?.[it.k]||raw.rec.t};rec={...rec,url:raw.url,src:raw.src,[it.src]:raw.id}}
    rec.imgUrl=rec.imgUrl||it.img||'';rec.ext=it.k;
    if(MD.wb!==it||sheetFn!==mealSheet)return;TMP[rec.id]={...rec,tmp:1};MDT[it.k]=rec.id;MD.busy=false;DR={id:rec.id,por:Math.max(1,prof().people),busy:false,err:''};sheetFn=recipeSheet;sheetRender();$('.panel').scrollTop=0}
  catch(e){MD.busy=false;MD.err=e?.message||'Fehler';sheetRender()}}

/* ---------- units & a nutrition estimate from the ingredients (works without AI) ---------- */
function normUnit(q,u){if(!(q>0)||!isFinite(q))return[null,''];u=String(u||'').trim().toLowerCase().replace(/\.$/,'');
  const M=[[/^(g|gr|gram|grams|gramm)$/,1,'g'],[/^(kg|kilo|kilogram|kilograms)$/,1000,'g'],[/^(ml|milliliter|milliliters|millilitre)$/,1,'ml'],[/^(cl)$/,10,'ml'],[/^(dl)$/,100,'ml'],[/^(l|liter|liters|litre|litres)$/,1000,'ml'],[/^(tbsps?|tbs|tbls|tablespoons?|el)$/,1,'EL'],[/^(tsps?|teaspoons?|tl)$/,1,'TL'],[/^(cups?|c|tasse|tassen)$/,240,'ml'],[/^(oz|ounces?)$/,28.35,'g'],[/^(fl oz)$/,29.6,'ml'],[/^(lb|lbs|pounds?)$/,453.6,'g'],[/^(pinch|pinches|prise|prisen|dash)$/,1,'Prise'],[/^(cloves?|zehen?)$/,1,'Zehe'],[/^(slices?|scheiben?)$/,1,'Scheiben'],[/^(cans?|tins?|dosen?)$/,1,'Dose'],[/^(bunch|bunches|bund)$/,1,'Bund'],[/^(handful|handfuls|handvoll)$/,1,'Handvoll'],[/^(packs?|packets?|packages?|packung(en)?|pkg)$/,1,'Packung'],[/^(|x|pieces?|piece|whole|large|medium|small|stück|stk|servings?|fillets?|breasts?|sticks?|heads?|leaves|leaf|sprigs?)$/,1,'Stück']];
  for(const[re,f,unit]of M)if(re.test(u))return[q*f,unit];return[q,u.slice(0,14)]}
const FR={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125};
function parseQty(s){s=String(s||'').trim().replace(/([½¼¾⅓⅔⅛])/g,' $1').trim();const m=s.match(/^(?:(\d+)\s+(?=\d+\/\d+))?(?:(\d+)\/(\d+)|(\d+(?:[.,]\d+)?))?\s*([½¼¾⅓⅔⅛])?(?:\s*(?:-|–|to|bis)\s*\d+(?:[.,]\d+)?)?/);if(!m||!m[0].trim())return[null,s];
  let q=(m[1]?+m[1]:0)+(m[2]?+m[2]/+m[3]:0)+(m[4]?num(m[4]):0)+(m[5]?FR[m[5]]:0);return[q||null,s.slice(m[0].length).trim()]}
/* "1 1/2 cups", "200g", "2 tbs", "Pinch" (TheMealDB measures) -> [amount, unit] */
function parseMeasure(s){const[q,rest]=parseQty(s);if(q==null){if(/pinch|prise|dash/i.test(rest))return[1,'Prise'];return[null,'']}const w=(rest.match(/^([a-zA-ZäöüÄÖÜ]+(?:\s?oz)?)/)||[])[1]||'';const[a,u]=normUnit(q,w);return/^(fl oz)$/i.test(w)?normUnit(q,'fl oz'):UNITS.includes(u)?[a,u]:[q,'Stück']}
const UNITS=['g','ml','EL','TL','Prise','Zehe','Scheiben','Dose','Bund','Handvoll','Packung','Stück'];
/* "2 cups all-purpose flour" (DummyJSON lines) -> [amount, unit, name] */
function parseMeasureLine(s){s=String(s||'').trim();const[q,rest]=parseQty(s);if(q==null)return[null,'',s];const m=rest.match(/^([a-zA-Z]+\.?)\s+(.+)$/);if(m){const[a,u]=normUnit(q,m[1]);if(u&&!/^[a-z]{4,}$/i.test(u)||['g','ml','EL','TL','Prise','Zehe','Scheiben','Dose','Bund','Handvoll','Packung'].includes(u))return[a,u,m[2]]}return[q,'Stück',rest]}
/* per 100 g: kcal, protein, carbs, fat, grams per piece – German and English names */
const NUT=[[/erdnussbutter|peanut butter/,590,25,20,50,15],[/kokosmilch|coconut milk|coconut cream/,180,2,3,18],[/hafermilch|oat milk|mandelmilch|almond milk|sojamilch|soy milk/,45,1.5,6,1.5],[/buttermilch|buttermilk/,40,3.5,4,1],[/saure sahne|sour cream|schmand|crème fraîche|creme fraiche/,200,2.5,3.5,20],[/sahne|double cream|heavy cream|single cream|whipping cream|\bcream\b/,340,2.4,3,35],[/milch|\bmilk/,64,3.4,4.8,3.5],
  [/butter/,740,.7,.6,82,10],[/parmesan|pecorino|grana/,400,35,0,28,5],[/mozzarella/,250,18,1,19,125],[/feta|hirtenkäse/,265,14,4,21,200],[/frischkäse|cream cheese|philadelphia/,250,6,4,23],[/ricotta/,150,11,3,10],[/mascarpone/,430,5,4,44],[/quark/,70,12,4,.2],[/skyr/,63,11,4,.2],[/joghurt|yogh?urt/,60,4,5,3,150],[/käse|cheese|cheddar|gouda|emmentaler|gruy/,380,25,1,30,25],
  [/eigelb|egg yolk/,320,16,1,27,18],[/eiweiß|egg white/,50,11,1,0,33],[/\beier?\b|\beggs?\b/,155,13,1,11,55],
  [/hähnchenschenkel|chicken thigh|drumstick|keule/,190,18,0,13,120],[/hähnchen|huhn|hühn|chicken|pute|truthahn|turkey/,115,23,0,2,150],[/hackfleisch|hack\b|mince|ground beef|ground meat/,250,18,0,20],[/speck|bacon|pancetta|guanciale/,400,14,1,38,15],[/schinken|\bham\b|prosciutto/,140,20,1,6,20],[/wurst|sausage|chorizo|salami|würstchen|bratwurst/,300,13,2,27,80],[/lamm|lamb/,230,20,0,17,150],[/schwein|pork/,200,20,0,13,150],[/rind|beef|steak|kalb|veal/,190,26,0,9,200],
  [/lachs|salmon/,200,20,0,13,125],[/thunfisch|tuna/,116,26,0,1,150],[/garnele|shrimp|prawn|scampi|krabbe/,85,19,0,1,12],[/fisch|fish|kabeljau|\bcod\b|seelachs|haddock|tilapia|forelle|trout|dorsch/,85,18,0,1,150],
  [/olivenöl|olive oil|rapsöl|sonnenblumenöl|sesamöl|\böl\b|\boil\b/,880,0,0,100],[/mehl|flour/,350,10,72,1.2],[/zucker|sugar/,400,0,100,0],[/honig|honey/,305,.3,82,0],[/sirup|syrup/,270,0,70,0],
  [/süßkartoffel|sweet potato/,86,1.6,20,.1,200],[/kartoffel|potato/,77,2,17,.1,150],[/\breis\b|\brice\b|basmati|jasmin/,350,7,78,.6],[/haferflocken|\boats\b|oatmeal|porridge oats/,370,13,59,7],[/nudel|pasta|spaghetti|penne|fusilli|tagliatelle|linguine|macaroni|lasagne|lasagna|noodle|fettuccine|rigatoni|gnocchi|spätzle/,355,12,71,1.5],
  [/tortilla|wrap/,300,8,50,7,60],[/brot|bread|toast|brötchen|baguette|\bbuns?\b|ciabatta|pita|naan/,250,9,48,3,40],[/couscous|bulgur|quinoa|hirse/,360,12,70,3],[/linsen|lentil/,330,24,50,1.5],[/kichererbsen|chickpea/,140,7,20,2.5],[/grüne bohnen|green beans/,31,1.8,7,.1],[/bohnen|beans/,100,7,15,.5],[/tofu/,120,13,2,7,200],
  [/tomatenmark|tomato puree|tomato paste/,80,4,15,.5],[/passierte|passata|dosentomaten|chopped tomatoes|tinned tomatoes|canned tomatoes|tomato sauce|tomatensoße|tomatensauce/,30,1.5,5,.2,400],[/tomate|tomato/,18,.9,3.9,.2,100],
  [/paprikapulver|paprika powder|smoked paprika/,280,14,50,13],[/paprika|bell pepper|red pepper|green pepper|yellow pepper|capsicum/,30,1,6,.3,150],[/zwiebel|onion|shallot|schalotte/,40,1.1,9,.1,100],[/knoblauch|garlic/,150,6,33,.5,4],[/karotte|möhre|carrot/,41,.9,10,.2,80],[/zucchini|courgette/,17,1.2,3,.3,200],[/aubergine|eggplant/,25,1,6,.2,250],[/pilz|champignon|mushroom/,22,3,3,.3,20],[/spinat|spinach/,23,2.9,3.6,.4],[/brokkoli|broccoli/,34,2.8,7,.4,300],[/blumenkohl|cauliflower/,25,2,5,.3,500],[/lauch|porree|leek/,31,1.5,7,.3,200],[/sellerie|celery/,16,.7,3,.2,40],[/gurke|cucumber/,15,.7,3.6,.1,300],[/kohl|cabbage|kale/,28,1.5,6,.2,800],[/mais|sweetcorn|\bcorn\b/,86,3,19,1.2],[/erbsen|\bpeas\b/,81,5,14,.4],[/avocado/,160,2,9,15,150],[/ingwer|ginger/,80,1.8,18,.8,10],[/chili|chilli|jalape/,40,2,9,.4,10],[/kürbis|pumpkin|squash/,26,1,6,.1,800],[/rucola|rocket|salat|lettuce|romaine/,15,1.4,3,.2,200],
  [/petersilie|basilikum|koriander|dill|schnittlauch|parsley|basil|coriander|cilantro|thyme|thymian|rosmarin|rosemary|oregano|minze|\bmint\b|sage|salbei/,40,3,6,.8,5],[/zitrone|lemon|limette|\blime/,29,1,9,.3,100],[/apfel|apple/,52,.3,14,.2,150],[/banane|banana/,89,1.1,23,.3,120],[/beere|berr/,50,.8,12,.4],[/orange/,47,.9,12,.1,150],
  [/nüsse|nuss|\bnuts?\b|almond|mandel|walnut|walnuss|cashew|pecan|pistachio|pistazie|hazelnut|haselnuss|pinienkern|pine nut/,600,20,15,52],[/sesam|sesame|chia|leinsamen|flax|sonnenblumenkern|kürbiskern|seeds/,560,20,15,45],[/schokolade|chocolate|kakao|cocoa/,540,6,55,32],
  [/brühe|fond|stock|bouillon|broth/,5,.5,.5,.2],[/wasser|water/,0,0,0,0],[/wein|wine/,85,0,3,0],[/bier|beer/,43,.5,3.6,0],[/sojasauce|sojasoße|soy sauce|tamari/,60,8,6,0],[/essig|vinegar/,20,0,1,0],[/senf|mustard/,66,4,6,3.5],[/mayo/,680,1,1,75],[/ketchup/,110,1,25,.2],
  [/salz|\bsalt|pfeffer|pepper|zimt|cinnamon|kreuzkümmel|cumin|curry|kurkuma|turmeric|muskat|nutmeg|gewürz|spice|garam masala|backpulver|baking powder|natron|baking soda|hefe|yeast|vanill|nelke|clove|lorbeer|bay leaf|kardamom|cardamom/,250,10,50,5,2]];
const UNIT_G={g:1,ml:1,EL:15,TL:5,Prise:.4,Zehe:4,Scheiben:25,Dose:400,Bund:30,Handvoll:30,Packung:250};
const nutOf=name=>{const n=String(name).toLowerCase();const h=NUT.find(x=>x[0].test(n));if(h)return h.slice(1);const f=FOODS.find(f=>n.includes(f[0].toLowerCase()));return f?[f[1],f[2],f[3],f[4],f[5]]:null};
function estNut(r){const t={kcal:0,p:0,c:0,f:0};let known=0,all=0;
  for(const i of r.ing||[]){const q=num(i[1]);if(!(q>0))continue;all++;const n=nutOf(i[0]);if(!n)continue;const u=i[2]||'Stück';const g=u==='Stück'?q*(n[4]||100):UNIT_G[u]!=null?q*UNIT_G[u]:null;if(g==null)continue;known++;
    t.kcal+=n[0]*g/100;t.p+=n[1]*g/100;t.c+=n[2]*g/100;t.f+=n[3]*g/100}
  if(!known||known<all*.6||t.kcal<30)return null;return{kcal:r0(t.kcal),p:r0(t.p),c:r0(t.c),f:r0(t.f)}}
/* fill missing nutrition from the ingredients; keepKcal: the source gave kcal, only add the macros */
function withNut(r,keepKcal){if(r.kcal&&r.p)return r;const e=estNut(r);if(!e)return r;if(r.kcal&&keepKcal){const k=r.kcal/e.kcal;return{...r,p:r0(e.p*k),c:r0(e.c*k),f:r0(e.f*k),est:1}}return{...r,...e,est:1}}

/* ---------- reminders: a calendar file with alarms (iPhone Kalender), no server needed ---------- */
const REMDEF={meals:true,tB:'08:00',tL:'12:30',tD:'18:30',water:true,weigh:true,week:true,plan:true};
const remCfg=()=>({...REMDEF,...(S.cal||{})});
const icsEsc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsFold=l=>{const out=[];let s=l;while(s.length>60){out.push(s.slice(0,60));s=' '+s.slice(60)}out.push(s);return out.join('\r\n')};
const icsDT=(d,t)=>d.replace(/-/g,'')+'T'+t.replace(':','')+'00';
function icsEvent({id,d,t,min=15,title,desc,rrule,before=0}){const st=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  return['BEGIN:VEVENT','UID:'+id+'@matteo-app','DTSTAMP:'+st,'DTSTART:'+icsDT(d,t),'DURATION:PT'+min+'M',rrule&&'RRULE:'+rrule,'SUMMARY:'+icsEsc(title),desc&&'DESCRIPTION:'+icsEsc(desc),'URL:'+location.origin+location.pathname,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(title),'TRIGGER:'+(before?'-PT'+before+'M':'PT0M'),'END:VALARM','END:VEVENT'].filter(Boolean).map(icsFold).join('\r\n')}
const icsWrap=ev=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Matteo//Essensplaner//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Matteo',...ev,'END:VCALENDAR'].join('\r\n')+'\r\n';
function remICS(){const c=remCfg(),d=today(),ev=[],T=targets();const nextDow=w=>{let x=d;for(let i=0;i<7;i++){if(new Date(x+'T12:00').getDay()===w)return x;x=addD(x,1)}return d};
  if(c.meals)for(const[k,l,t]of[['b','Frühstück',c.tB],['l','Mittagessen',c.tL],['d','Abendessen',c.tD]])ev.push(icsEvent({id:'meal-'+k,d,t,title:`${l} in Matteo eintragen`,desc:`Trag dein ${l} in Matteo ein. Ziel heute: ${deN(T.kcal)} kcal.`,rrule:'FREQ=DAILY'}));
  if(c.water)for(const t of['10:00','14:00','17:00'])ev.push(icsEvent({id:'water-'+t.replace(':',''),d,t,min:5,title:'Ein Glas Wasser trinken',desc:`Dein Ziel: ${deN(T.water/1000,1)} Liter am Tag.`,rrule:'FREQ=DAILY'}));
  if(c.weigh)ev.push(icsEvent({id:'weigh',d:nextDow(1),t:'07:30',min:5,title:'Wiegen & in Matteo eintragen',desc:'Am besten morgens nüchtern, immer zur gleichen Zeit.',rrule:'FREQ=WEEKLY;BYDAY=MO'}));
  if(c.week)ev.push(icsEvent({id:'week',d:nextDow(0),t:'17:00',min:30,title:'Wochenplan & Einkaufsliste in Matteo',desc:'Plane die neue Woche und erstelle die Einkaufsliste aus dem Plan.',rrule:'FREQ=WEEKLY;BYDAY=SU'}));
  return icsWrap(ev)}
/* the meals already planned for the next 7 days, each at its meal time with an alarm 30 minutes before */
function planICS(){const c=remCfg(),ev=[],tm={b:c.tB,l:c.tL,d:c.tD,s:'15:30'};
  for(let i=0;i<7;i++){const d=addD(today(),i),x=day(d);for(const[k,l]of MEALS){for(const id of x.plan[k]||[]){const r=getR(id);if(!r)continue;
    ev.push(icsEvent({id:'plan-'+d+'-'+k+'-'+slug(id),d,t:tm[k]||'12:00',min:45,title:`${l}: ${r.t}`,desc:[r.kcal?`${deN(r.kcal)} kcal pro Portion`:'',r.time?`${r.time} Min.`:'','Zutaten: '+(r.ing||[]).map(i=>i[0]).join(', ')].filter(Boolean).join(' · '),before:k==='d'||k==='l'?30:0}))}}}
  return ev.length?icsWrap(ev):''}
async function giveICS(name,text,how){const file=new File([text],name,{type:'text/calendar'});
  if(how==='share'&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'Matteo-Erinnerungen'});return}catch(e){if(e?.name==='AbortError')return}}
  const u=URL.createObjectURL(file);const a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}

/* shopping */
const listItems=()=>Object.entries(D.list).map(([id,v])=>({id,...v}));
VIEWS.einkauf=()=>{const L=listItems(),done=L.filter(i=>i.done).length;
  const groups=CATS.map(c=>[c,L.filter(i=>(CATS.includes(i.cat)?i.cat:'Sonstiges')===c).sort((a,b)=>(a.done-b.done)||a.n.localeCompare(b.n,'de'))]).filter(g=>g[1].length);
  return `<section class="band"><div class="wrap"><h1>Einkaufsliste</h1>
  <p style="margin:8px 0 0">${L.length?`${done} von ${L.length} erledigt`:'Noch leer'}</p><div class="prog"><i style="width:${L.length?done/L.length*100:0}%"></i></div>
  <div class="actions" style="margin-top:14px"><button class="btn" data-act="planToList">${ic('plan',20)} Aus Wochenplan</button><button class="btn ghost" data-act="copyList">${ic('copy',20)} Teilen</button>${S.remOn?`<button class="btn ghost" data-act="remSend">${ic('check',20)} An Erinnerungen${remPending().length?' ('+remPending().length+')':''}</button>`:`<a class="btn ghost" href="#einstellungen" data-act="remSetup">${ic('check',20)} Apple Erinnerungen</a>`}${done?`<button class="btn ghost" data-act="clearDone">Erledigte löschen</button>`:''}<a class="btn ghost" href="#angebote">${ic('tag',20)} Angebote</a></div>
  </div></section>
  <div class="wrap stackv">
  <form class="row" data-form="addItem"><input id="newItem" placeholder="z. B. 2 Packungen Hafermilch" aria-label="Artikel hinzufügen" autocomplete="off"><button class="btn" aria-label="Hinzufügen">${ic('plus',20)}</button></form>
  ${groups.length?groups.map(([c,its])=>`<section class="card cat"><h3>${c}</h3>${its.map(i=>{const o=offerFor(i.n);return `<div class="li ${i.done?'done':''}"><button class="chk" role="checkbox" aria-checked="${!!i.done}" data-act="tick" data-id="${esc(i.id)}" aria-label="${esc(i.n)} abhaken">${ic('check',18)}</button><div class="nm">${esc(i.n)}${o?` <span class="tag acc">${esc(o.store)} ${esc(o.price)}</span>`:''}</div><span class="q">${esc(i.q||'')}</span>${S.remOn&&i.rem?'<span class="remok" title="In Apple Erinnerungen">'+ic('check',14)+'</span>':''}<button class="icon" data-act="delItem" data-id="${esc(i.id)}" aria-label="${esc(i.n)} löschen">${ic('trash',18)}</button></div>`}).join('')}</section>`).join(''):`<div class="card soft"><h3>Deine Liste ist leer</h3><p class="empty">Plane ein paar Mahlzeiten und tippe auf „Aus Wochenplan“ – Matteo fasst alle Zutaten zusammen und sortiert sie nach Supermarkt-Bereichen.</p></div>`}</div>`};

/* offers */
VIEWS.angebote=()=>{const p=prof(),all=Object.entries(D.offers).map(([id,o])=>({id,...o})).sort((a,b)=>(offerActive(b)-offerActive(a))||String(a.store).localeCompare(b.store));
  const onList=listItems().filter(i=>!i.done&&offerFor(i.n));const recs=allR().filter(r=>dietOk(r)&&recipeOnSale(r)).slice(0,8);const stores=STORES[p.land]||STORES.DE;
  return `<section class="band"><div class="wrap"><h1>Angebote</h1>
  <p style="margin:8px 0 12px;max-width:60ch">Supermärkte bieten keine offene Schnittstelle an. Deshalb sucht die KI die aktuellen Prospekt-Angebote im Web, liest ein Prospekt-Foto aus – oder du trägst ein Angebot selbst ein.</p>
  <div class="chips">${stores.map(s=>`<button class="chip" data-act="store" data-s="${esc(s)}" aria-pressed="${p.stores.includes(s)}">${esc(s)}</button>`).join('')}</div>
  <div class="actions" style="margin-top:14px"><button class="btn acc" data-act="findOffers" ${OFS.busy?'disabled':''}>${OFS.busy==='web'?'<i class="spin"></i> Suche im Web …':ic('search',20)+' Aktuelle Angebote suchen'}</button><label class="btn ghost">${ic('cam',20)} Prospekt-Foto<input type="file" accept="image/*" id="flyer" hidden></label><button class="btn ghost" data-act="offerForm">${ic('plus',20)} Selbst eintragen</button></div>
  ${OFS.busy==='photo'?'<p><i class="spin"></i> Prospekt wird ausgelesen …</p>':''}${OFS.err?`<p style="margin:12px 0 0">${esc(OFS.err)}</p>`:''}
  </div></section>
  <div class="wrap stackv">
  ${OFS.note||OFS.sources.length?`<div class="card soft">${OFS.note?`<p style="margin:0 0 6px">${esc(OFS.note)}</p>`:''}${OFS.sources.length?`<small>Quellen: ${OFS.sources.slice(0,6).map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(' · ')}</small>`:''}<p class="note">KI-Suchergebnisse können unvollständig sein – Preise bitte im Prospekt prüfen.</p></div>`:''}
  ${onList.length?`<section class="card"><h3>Auf deiner Einkaufsliste im Angebot</h3>${onList.map(i=>{const o=offerFor(i.n);return `<div class="offer"><div><b>${esc(i.n)}</b><br><small>${esc(o.store)} · ${esc(o.item)}</small></div><span class="price">${esc(o.price)}</span></div>`}).join('')}</section>`:''}
  ${recs.length?`<section><h2 style="margin:6px 0 10px">Rezepte mit Angebots-Zutaten</h2><div class="rgrid">${recs.map(rcard).join('')}</div></section>`:''}
  <section class="card"><div class="row"><h3 class="sp">Gespeicherte Angebote</h3>${all.length?`<button class="btn sm soft" data-act="clearOffers">Abgelaufene löschen</button>`:''}</div>
  ${all.length?all.map(o=>`<div class="offer ${offerActive(o)?'':'old'}"><span class="mini" style="color:var(--acc)">${ic('tag')}</span><div><b>${esc(o.item)}</b><br><small>${esc(o.store)}${o.until?' · bis '+esc(fmtD(o.until)):''}${o.src==='web'?' · Websuche':o.src==='photo'?' · Prospekt-Foto':''}${o.url&&/^https:\/\//.test(o.url)?` · <a href="${esc(o.url)}" target="_blank" rel="noopener">Quelle</a>`:''}</small></div><span class="price">${esc(o.price||'')}${o.old?`<s>${esc(o.old)}</s>`:''}</span><button class="icon" data-act="delOffer" data-id="${esc(o.id)}" aria-label="Angebot löschen">${ic('trash',18)}</button></div>`).join(''):`<p class="empty">Noch keine Angebote. Wähle oben deine Märkte und starte die Suche.</p>`}
  </section></div>`};

/* progress */
const weights=()=>Object.entries(D.days).filter(([,v])=>v.w).map(([d,v])=>[d,num(v.w)]).sort((a,b)=>a[0]<b[0]?-1:1);
VIEWS.fortschritt=()=>{const p=prof(),T=targets(),t=today();const days=Array.from({length:7},(_,i)=>addD(t,i-6));
  const logged=days.filter(d=>day(d).log.length),avg=k=>logged.length?logged.reduce((a,d)=>a+tot(d)[k],0)/logged.length:0;
  let streak=0;for(let d=t;day(d).log.length;d=addD(d,-1))streak++;
  const ws=weights(),lastW=ws.length?ws[ws.length-1][1]:p.w,firstW=ws.length?ws[0][1]:p.w,bmi=lastW/((p.h/100)**2);
  return `<section class="band"><div class="wrap"><h1>Fortschritt</h1>
  <form class="row wrapx" data-form="weight" style="margin-top:14px"><label style="flex:1 1 180px">Gewicht heute (kg)<input id="wIn" type="number" step="0.1" inputmode="decimal" value="${day(t).w??''}" placeholder="${deN(lastW,1)}"></label><button class="btn" style="align-self:end">${ic('scale',20)} Speichern</button></form>
  </div></section>
  <div class="wrap stackv">
  <div class="kpis"><div class="kpi"><small>Aktuell</small><b>${deN(lastW,1)} kg</b><small>${ws.length>1?(lastW-firstW<=0?'':'+')+deN(lastW-firstW,1)+' kg seit Start':'Ziel '+deN(p.gw,1)+' kg'}</small></div><div class="kpi"><small>Noch bis zum Ziel</small><b>${deN(Math.abs(lastW-p.gw),1)} kg</b><small>BMI ${deN(bmi,1)}</small></div><div class="kpi"><small>Ø Kalorien (7 Tage)</small><b>${deN(avg('kcal'))}</b><small>Ziel ${deN(T.kcal)}</small></div><div class="kpi"><small>Ø Eiweiß</small><b>${deN(avg('p'))} g</b><small>Ziel ${T.p} g</small></div><div class="kpi"><small>Serie</small><b>${streak} ${streak===1?'Tag':'Tage'}</b><small>am Stück eingetragen</small></div></div>
  <section class="card"><h3>Gewichtsverlauf</h3>${ws.length>1?`<svg id="wchart" role="img" aria-label="Gewichtsverlauf"></svg>`:`<p class="empty">Trage an zwei Tagen dein Gewicht ein, dann erscheint hier dein Verlauf.</p>`}</section>
  <section class="card"><h3 style="margin-bottom:10px">Kalorien der letzten 7 Tage</h3><div class="wk">${days.map(d=>{const k=tot(d).kcal;return `<div class="r"><span>${wd(d)}</span><div class="bar"><i class="${k>T.kcal*1.1?'over':''}" style="width:${Math.min(100,k/(T.kcal*1.3)*100)}%"></i></div><span style="text-align:right">${deN(k)}</span></div>`}).join('')}</div><p class="note">Balkenlänge im Verhältnis zu deinem Ziel von ${deN(T.kcal)} kcal; rot heißt mehr als 10 % darüber.</p></section>
  </div>`};
function drawW(){const svg=document.getElementById('wchart');if(!svg)return;const ws=weights().slice(-60);if(ws.length<2)return;
  const W=svg.clientWidth||600,H=220,pl=40,pr=12,pt=14,pb=26,gw=prof().gw;const vs=ws.map(w=>w[1]).concat(gw);const lo=Math.floor(Math.min(...vs)-1),hi=Math.ceil(Math.max(...vs)+1);
  const t0=pd(ws[0][0]).getTime(),t1=pd(ws[ws.length-1][0]).getTime();const X=d=>pl+(pd(d).getTime()-t0)/Math.max(1,t1-t0)*(W-pl-pr),Y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=[lo,(lo+hi)/2,hi].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end">${deN(v,1)}</text>`).join('')+
  `<line x1="${pl}" x2="${W-pr}" y1="${Y(gw)}" y2="${Y(gw)}" stroke="var(--acc)" stroke-dasharray="5 5"/><text x="${W-pr}" y="${Y(gw)-6}" text-anchor="end" style="fill:var(--acc)">Ziel ${deN(gw,1)} kg</text><polyline points="${ws.map(([d,v])=>`${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--pri)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`+
  ws.map(([d,v])=>`<circle cx="${X(d)}" cy="${Y(v)}" r="3.5" fill="var(--pri)"/>`).join('')+`<text x="${pl}" y="${H-6}">${esc(fmtD(ws[0][0]))}</text><text x="${W-pr}" y="${H-6}" text-anchor="end">${esc(fmtD(ws[ws.length-1][0]))}</text>`}
const wro=new ResizeObserver(()=>drawW());

/* coach */
const SUGG=['Was soll ich heute Abend essen?','Wie komme ich auf mehr Eiweiß?','Gesunde Snacks unter 200 kcal','Mach mir einen Meal-Prep-Plan für Sonntag'];
VIEWS.coach=()=>`<section class="band"><div class="wrap"><h1>KI-Coach</h1><p style="margin:8px 0 0">Kennt dein Ziel, deinen Tag und deinen Plan. Keine medizinische Beratung.</p></div></section>
  <div class="wrap stackv">${hasAI()?'':`<div class="card soft row wrapx"><div class="sp"><h3>KI noch nicht eingerichtet</h3><p class="empty">Hinterlege einmal deinen kostenlosen Gemini-Schlüssel.</p></div><button class="btn acc" data-act="keySheet">Einrichten</button></div>`}
  <div class="chat" id="chat">${chat.length?chat.map(m=>`<div class="msg ${m.role==='user'?'u':'a'}">${esc(m.content)}</div>`).join(''):`<div class="msg a">Hallo! Frag mich alles rund um Essen, Rezepte und deinen Plan. Zum Beispiel:</div>`}</div>
  ${chat.length?'':`<div class="chips wrapc">${SUGG.map(s=>`<button class="chip" data-act="ask" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
  <form class="composer" data-form="coach"><textarea id="coachIn" rows="1" placeholder="Nachricht an den Coach" aria-label="Nachricht"></textarea><button class="btn" ${coachBusy?'disabled':''} aria-label="Senden">${coachBusy?'<i class="spin"></i>':'Senden'}</button></form>
  ${chat.length?`<button class="btn sm soft" data-act="clearChat" style="justify-self:start">Unterhaltung löschen</button>`:''}</div>`;

/* profile */
const opt=(v,c,l)=>`<option value="${esc(v)}" ${String(v)===String(c)?'selected':''}>${l}</option>`;
VIEWS.profil=()=>{const p=prof(),t=p.tgt;const list=(L,txt)=>[...(L||[]),...(txt?[txt]:[])].filter(Boolean);
  const chipsOf=L=>L.length?`<div class="chips wrapc" style="margin-top:6px">${L.map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div>`:'<small>—</small>';
  return `<section class="band"><div class="wrap"><h1>${p.name?esc(p.name):'Profil & Ziele'}</h1><p style="margin:6px 0 0">${esc(AIM[p.aim]||'Ziel')}${t?` · ${t.by==='ki'?'von der KI berechnet':'berechnet'} am ${new Date(t.ts).toLocaleDateString('de-DE')}`:' · nach Formel'}</p><div id="tbox">${tbox()}</div>
  <div class="row wrapx" style="margin-top:14px"><button class="btn acc" data-act="recalcAI">${ic('spark',18)} ${hasAI()?'Mit KI neu berechnen':'Plan neu berechnen'}</button><button class="btn ghost" data-act="obStart">Fragebogen wiederholen</button></div></div></section>
  <div class="wrap stackv">
  ${t?.summary||t?.tips?.length?`<section class="card soft"><h3>Dein Plan</h3>${t.summary?`<p style="margin:6px 0 0">${esc(t.summary)}</p>`:''}${t.tips?.length?`<ul class="obtips">${t.tips.map(x=>`<li>${ic('check',18)}<span>${esc(x)}</span></li>`).join('')}</ul>`:''}${t.more?.length?`<p class="note">Davon öfter: ${t.more.map(esc).join(', ')}</p>`:''}</section>`:''}
  <section class="card"><div class="row"><h3 class="sp">Geschmack & Verzicht</h3><button class="btn sm soft" data-act="obPrefs">${ic('edit',16)} Bearbeiten</button></div>
  <div class="prefs"><div><b>Isst gern</b>${chipsOf(list(p.likes,p.likeTxt))}</div><div><b>Mag nicht so</b>${chipsOf(list(p.dislikes,p.ex))}</div><div><b>Verzichtet auf</b>${chipsOf(list(p.avoid))}</div></div>
  <p class="note">Rezepte mit diesen Zutaten werden markiert, beim Planen ausgelassen und die KI berücksichtigt sie überall.</p></section>
  <section class="card"><h3 style="margin-bottom:12px">Über dich</h3><div class="fgrid">
  <label>Name<input data-pf="name" id="pf-name" value="${esc(p.name)}" placeholder="freiwillig"></label>
  <label>Geschlecht<select data-pf="sex" id="pf-sex">${opt('w',p.sex,'weiblich')}${opt('m',p.sex,'männlich')}${opt('d',p.sex,'divers')}</select></label>
  <label>Alter<input data-pf="age" id="pf-age" type="number" inputmode="numeric" value="${p.age}"></label>
  <label>Größe (cm)<input data-pf="h" id="pf-h" type="number" inputmode="numeric" value="${p.h}"></label>
  <label>Gewicht (kg)<input data-pf="w" id="pf-w" type="number" step="0.1" inputmode="decimal" value="${p.w}"></label>
  <label>Zielgewicht (kg)<input data-pf="gw" id="pf-gw" type="number" step="0.1" inputmode="decimal" value="${p.gw}"></label>
  <label>Aktivität<select data-pf="act" id="pf-act">${ACTS_OB.map(a=>opt(a[0],p.act,a[1])).join('')}</select></label>
  </div></section>
  <section class="card"><h3 style="margin-bottom:12px">Ziel & Ernährung</h3><div class="fgrid">
  <label>Ziel<select data-pf="aim" id="pf-aim">${AIMS.map(a=>opt(a[0],p.aim,a[1])).join('')}</select></label>
  <label>Tempo<select data-pf="goal" id="pf-goal">${opt(-750,p.goal,'−750 kcal (≈ 0,75 kg/Woche ab)')}${opt(-500,p.goal,'−500 kcal (≈ 0,5 kg/Woche ab)')}${opt(-250,p.goal,'−250 kcal (sanft ab)')}${opt(0,p.goal,'±0 (halten)')}${opt(250,p.goal,'+250 kcal (sanft zu)')}${opt(400,p.goal,'+400 kcal (zunehmen)')}${opt(600,p.goal,'+600 kcal (schnell zu)')}</select></label>
  <label>Makro-Verteilung<select data-pf="split" id="pf-split">${opt('auto',p.split,'passend zum Ziel')}${opt('bal',p.split,'ausgewogen 25/50/25')}${opt('pro',p.split,'proteinreich 30/40/30')}${opt('low',p.split,'low carb 30/20/50')}</select></label>
  <label>Ernährungsform<select data-pf="diet" id="pf-diet">${DIETS_OB.map(d=>opt(d[0],p.diet,d[1])).join('')}</select></label>
  <label>Kochzeit<select data-pf="cook" id="pf-cook">${Object.entries(COOK).map(([k,v])=>opt(k,p.cook,v)).join('')}</select></label>
  <label>Budget<select data-pf="budget" id="pf-budget">${opt('gunstig',p.budget,'günstig')}${opt('normal',p.budget,'normal')}${opt('egal',p.budget,'egal')}</select></label>
  <label>Eigenes Kalorienziel<input data-pf="kcalOverride" id="pf-ko" type="number" inputmode="numeric" value="${p.kcalOverride||''}" placeholder="automatisch"></label>
  <label>Wasserziel (ml)<input data-pf="water" id="pf-water" type="number" step="250" inputmode="numeric" value="${p.water}"></label>
  <label>Fasten-Rhythmus<select data-pf="fast" id="pf-fast">${[12,14,16,18,20].map(h=>opt(h,p.fast,`${h}:${24-h}`)).join('')}</select></label>
  </div></section>
  <section class="card"><h3 style="margin-bottom:12px">Haushalt & Einkauf</h3><div class="fgrid">
  <label>Personen im Haushalt<input data-pf="people" id="pf-people" type="number" min="1" max="12" inputmode="numeric" value="${p.people}"></label>
  <label>Land<select data-pf="land" id="pf-land">${opt('DE',p.land,'Deutschland')}${opt('AT',p.land,'Österreich')}${opt('CH',p.land,'Schweiz')}</select></label>
  </div><p class="note">Die Personenzahl ist der Standard beim Kochen und für die Einkaufsliste. Deine Lieblingsmärkte wählst du unter Angebote.</p></section>
  <p class="note">Kalorienbedarf nach der Mifflin-St-Jeor-Formel, von der KI verfeinert (höchstens ±10 %) – ein Richtwert, keine medizinische Beratung. Matteo setzt nie weniger als 1.200 kcal (Frauen) bzw. 1.500 kcal (Männer) an.</p></div>`};
function tbox(){const T=targets();return `<div class="kpis" style="margin-top:14px">${[['Tagesziel',deN(T.kcal)+' kcal'],['Grundumsatz',deN(T.bmr)+' kcal'],['Gesamtumsatz',deN(T.tdee)+' kcal'],['Eiweiß / KH / Fett',`${T.p} / ${T.c} / ${T.f} g`]].map(([l,v])=>`<div class="kpi" style="background:rgba(255,255,255,.1)"><small>${l}</small><b style="font-size:22px">${v}</b></div>`).join('')}</div>`}

/* more + settings */
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
VIEWS.mehr=()=>`<section class="band"><div class="wrap"><h1>Mehr</h1></div></section>
  <div class="wrap stackv"><div class="tiles">${[['angebote','tag','Angebote','KI sucht Prospekt-Deals'],['fortschritt','chart','Fortschritt','Gewicht & Statistik'],['coach','chat','KI-Coach','Fragen rund ums Essen'],['profil','user','Profil & Ziele','Kalorien, Makros, Ernährung'],['einstellungen','gear','Einstellungen','KI, Teilen, Sicherung']].map(([h,i,t,s])=>`<a class="tile" href="#${h}">${ic(i,26)}<b>${t}</b><small>${s}</small></a>`).join('')}</div>
  ${standalone()?'':`<section class="card soft"><h3>Matteo auf den Home-Bildschirm</h3><ol class="how"><li>Öffne diese Seite in <b>Safari</b>.</li><li>Tippe unten auf das Teilen-Symbol (Quadrat mit Pfeil).</li><li>Wähle <b>„Zum Home-Bildschirm“</b> und dann „Hinzufügen“.</li></ol><p class="note">Das ist nur ein Symbol wie ein Lesezeichen – es wird nichts heruntergeladen. Matteo öffnet sich damit ohne Browserleiste und läuft online.</p></section>`}
  </div>`;
function helperBox(){loadHlpCode();
  return `<h4 style="margin:16px 0 4px">${S.helper?ic('check',18)+' Video-Helfer verbunden':'Video-Helfer (kostenlos)'}</h4>
  <p class="empty">${S.helper?`Matteo holt TikTok- und Instagram-Videos über <b>${esc(S.helper.replace(/^https:\/\//,''))}</b>, damit die KI das ganze Video ansehen kann.`:'Damit die KI bei TikTok und Instagram das ganze Video sieht und hört, braucht Matteo einen kleinen Helfer im Internet. Er läuft kostenlos in deinem eigenen Cloudflare-Konto (100.000 Aufrufe pro Tag gratis) und speichert nichts.'}</p>
  ${S.helper?`<div class="row wrapx" style="margin-top:8px"><button class="btn sm soft" data-act="hlpTest">Verbindung testen</button><button class="btn sm ghost" data-act="hlpDel">Trennen</button></div>`:''}
  <details ${S.helper?'':'open'} style="margin-top:10px"><summary><b>${S.helper?'Helfer neu einrichten':'So richtest du ihn ein (ca. 5 Min.)'}</b></summary>
  <ol class="how">
   <li>Auf <a href="https://dash.cloudflare.com/sign-up" target="_blank" rel="noopener">dash.cloudflare.com</a> ein kostenloses Konto anlegen und die E-Mail bestätigen.</li>
   <li>Links im Menü <b>„Compute (Workers)“</b> bzw. <b>„Workers & Pages“</b> öffnen → <b>„Erstellen“</b> → <b>„Hello World“</b>-Vorlage wählen.</li>
   <li>Als Namen <b>matteo-helfer</b> eingeben und auf <b>„Bereitstellen“</b> tippen.</li>
   <li>Hier auf <b>„Code kopieren“</b> tippen: <button type="button" class="btn sm acc" data-act="hlpCopy">${ic('paste',18)} Code kopieren</button></li>
   <li>Bei Cloudflare auf <b>„Code bearbeiten“</b> tippen, im Editor <b>alles markieren und löschen</b>, den kopierten Code einfügen und auf <b>„Bereitstellen“</b> tippen.</li>
   <li>Die Adresse deines Helfers kopieren (sie endet auf <b>.workers.dev</b>), unten einfügen und auf <b>„Verbinden“</b> tippen.</li>
  </ol>
  <form data-form="helper" class="row" style="margin-top:10px"><input id="hlpIn" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://matteo-helfer.dein-name.workers.dev" value="${esc(S.helper||'')}" aria-label="Adresse des Helfers"><button class="btn acc">Verbinden</button></form>
  <p class="note">Tipp: Am Computer oder iPad geht das Einrichten am bequemsten, am iPhone klappt es aber auch. Der Code steht auch <a href="helfer/worker.js" target="_blank" rel="noopener">hier zum Ansehen</a>.</p></details>`}
VIEWS.einstellungen=()=>{const base=location.origin+location.pathname;
  return `<section class="band"><div class="wrap"><h1>Einstellungen</h1></div></section>
  <div class="wrap stackv">
  <section class="card"><div class="row"><h3 class="sp">KI (Google Gemini)</h3>${hasAI()?`<span class="tag">aktiv</span>`:`<span class="tag acc">aus</span>`}</div>
  ${aiShared()?`<p class="empty">Die KI läuft über deinen <b>Einladungslink</b> – du brauchst keinen eigenen Schlüssel.</p><button class="btn soft" style="margin-top:10px" data-act="keySheet">Eigenen Schlüssel verwenden</button>`:hasAI()?`<p class="empty">Modell: <b>${esc(S.model||'automatisch')}</b>. Der Schlüssel ist nur auf diesem Handy gespeichert.</p><div class="actions" style="margin-top:10px"><button class="btn soft" data-act="keySheet">Schlüssel ändern</button><button class="btn ghost" data-act="keyDel">Schlüssel entfernen</button></div>`:`<p class="empty">Damit funktionieren Video-Import, Foto-Erkennung, KI-Wochenplan, Angebotssuche und Coach.</p><button class="btn acc" style="margin-top:10px" data-act="keySheet">${ic('spark',20)} Kostenlos einrichten</button>`}</section>
  <section class="card" id="remCard"><div class="row"><h3 class="sp">Apple Erinnerungen</h3>${S.remOn?'<span class="tag">aktiv</span>':''}</div>
  <p class="empty">Deine Einkaufsliste landet in der Erinnerungen-App in der Liste <b>„Einkaufsliste“</b>. Apple lässt Webseiten nicht direkt in Erinnerungen schreiben – deshalb läuft das über einen Kurzbefehl, den du einmal anlegst (2 Minuten). Beim Senden öffnet sich kurz die Kurzbefehle-App.</p>
  <details style="margin-top:10px" ${S.remOn?'':'open'}><summary><b>Kurzbefehl einmalig anlegen</b></summary><ol class="how">
  <li>Öffne die App <b>Erinnerungen</b> und lege – falls noch nicht da – eine Liste <b>„Einkaufsliste“</b> an.</li>
  <li>Öffne die App <b>Kurzbefehle</b> → oben rechts <b>+</b>.</li>
  <li>Tippe auf <b>„Aktion hinzufügen“</b>, suche <b>„Text teilen“</b> und tippe darauf.</li>
  <li>Tippe in der Aktion auf das blaue Feld <b>„Text“</b> und wähle <b>„Kurzbefehleingabe“</b>. Bei „Trennzeichen“ muss <b>„Neue Zeilen“</b> stehen.</li>
  <li>Unten in der Suche <b>„Wiederholen mit jedem Objekt“</b> hinzufügen (Eingabe: „Geteilter Text“).</li>
  <li>Darin die Aktion <b>„Erinnerung hinzufügen“</b> einfügen: als Text <b>„Wiederholungsobjekt“</b> wählen, als Liste <b>„Einkaufsliste“</b>.</li>
  <li>Oben auf den Namen tippen → <b>„Umbenennen“</b> → <b>${esc(remName())}</b> → <b>Fertig</b>.</li></ol>
  <label style="margin-top:10px">Name des Kurzbefehls<input id="remNameIn" value="${esc(remName())}" autocomplete="off"></label>
  <div class="actions" style="margin-top:10px"><button class="btn soft" data-act="remTest">Testen</button></div>
  <p class="note">Beim Test sollte „Test von Matteo“ in deiner Einkaufsliste erscheinen. Beim ersten Mal fragt das iPhone, ob der Kurzbefehl Erinnerungen hinzufügen darf – „Immer erlauben“ tippen.</p></details>
  <label class="row" style="display:flex;margin-top:12px;font-weight:500"><input type="checkbox" id="remOn" ${S.remOn?'checked':''}> Kurzbefehl ist eingerichtet</label>
  <label class="row" style="display:flex;margin-top:8px;font-weight:500"><input type="checkbox" id="remAuto" ${S.remAuto?'checked':''} ${S.remOn?'':'disabled'}> Automatisch senden, sobald etwas auf die Liste kommt</label>
  <p class="note">Ohne „automatisch“ sendest du über den Knopf „An Erinnerungen“ auf der Einkaufsliste – dann gehen alle neuen Artikel auf einmal rüber.</p></section>
  <section class="card"><div class="row"><h3 class="sp">Rezeptfotos</h3><label class="row" style="display:flex;font-weight:500"><input type="checkbox" id="autoPhoto" ${S.autoPhoto===false?'':'checked'}> automatisch</label></div>
  <p class="empty">Matteo sucht zu jedem Rezept ohne Foto ein echtes Bild – kostenlos aus TheMealDB, Openverse und Wikimedia Commons. Im Rezept kannst du unter „Foto ändern“ ein anderes wählen oder per KI auf Chefkoch & Co. suchen.</p>
  <details style="margin-top:10px" ${S.pexels?'open':''}><summary><b>Noch schönere Fotos mit Pexels (gratis)</b></summary>
  <ol class="how"><li>Auf <a href="https://www.pexels.com/api/" target="_blank" rel="noopener">pexels.com/api</a> kostenlos registrieren.</li><li>„Your API Key“ kopieren und hier einfügen.</li></ol>
  <form data-form="pexels" class="row" style="margin-top:8px"><input id="pxIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pexels-Schlüssel" value="${S.pexels?'••••••••':''}"><button class="btn soft">${S.pexels?'Ändern':'Speichern'}</button></form>
  ${S.pexels?`<button class="btn sm ghost" style="margin-top:8px" data-act="pxDel">Pexels entfernen</button>`:''}</details>
  <button class="btn sm soft" style="margin-top:12px" data-act="phReset">Automatische Fotos neu suchen</button></section>
  <section class="card"><h3>Rezepte aus Instagram & TikTok</h3>
  <p class="empty">Teile ein Rezept-Video, und Matteo macht daraus automatisch ein Rezept mit Zutaten, Schritten, Nährwerten und Personen-Umrechnung. Es landet direkt in „Meine Rezepte“.</p>
  <ol class="how"><li>In Instagram oder TikTok beim Video <b>Teilen → Link kopieren</b>.</li><li>Zu Matteo wechseln – unten erscheint <b>„Rezept-Link kopiert? Einfügen“</b>. Antippen, dann im kleinen iOS-Feld noch einmal <b>Einfügen</b>.</li><li>Fertig: Die KI liest den Beitrag und speichert das Rezept.</li></ol>
  <div class="hlp" id="hlpBox">${helperBox()}</div>${S.hlpAI&&!S.key?'':`<div class="hlp" id="shareBox">${shareBox()}</div>`}
  <label class="row" style="display:flex;margin-top:10px;font-weight:500"><input type="checkbox" id="clipBar" ${S.clipBar===false?'':'checked'}> „Einfügen“-Leiste beim Öffnen zeigen</label>
  <label class="row" style="display:flex;margin-top:8px;font-weight:500"><input type="checkbox" id="impAuto" ${S.impAuto===false?'':'checked'}> Rezepte aus Links sofort speichern (ohne Vorschau)</label>
  <details style="margin-top:12px"><summary><b>Direkt im Teilen-Menü (Kurzbefehl)</b></summary>
  <p class="empty" style="margin-top:8px">Apple zeigt Web-Apps nicht im Teilen-Menü. Mit diesem Kurzbefehl steht dort „Zu Matteo“. Er öffnet Matteo in <b>Safari</b> – nutze Matteo dann auch in Safari (z. B. als Lesezeichen/Favorit). Das Symbol auf dem Home-Bildschirm hat bei iOS einen eigenen, getrennten Speicher; dort nimm lieber „Link kopieren“ wie oben.</p>
  <ol class="how"><li>App <b>Kurzbefehle</b> → <b>+</b> → oben auf den Namen tippen → <b>„Zu Matteo“</b>.</li><li>Unten auf <b>(i)</b> → <b>Im Share-Sheet anzeigen</b> einschalten. Oben bei „Empfangen“ nur <b>URLs</b> und <b>Text</b> lassen.</li><li>Aktion <b>„URL-Codierung“</b> hinzufügen (Eingabe: <b>Kurzbefehleingabe</b>, Modus „Codieren“).</li><li>Aktion <b>„Text“</b> hinzufügen und eintragen: <code>${esc(base)}?url=</code> – direkt dahinter die Variable <b>„URL-codierter Text“</b> einsetzen.</li><li>Aktion <b>„URLs öffnen“</b> hinzufügen (Eingabe: Text). Fertig.</li></ol>
  <p class="note">Danach in Instagram/TikTok: Teilen → (ggf. „Mehr“) → <b>Zu Matteo</b>. Matteo öffnet sich und erstellt das Rezept automatisch.</p></details>
  ${S.helper?'':'<p class="empty" style="margin-top:12px"><b>Ohne Helfer:</b> Video in den Fotos sichern (TikTok: Teilen → Video speichern) und in Matteo unter <b>Rezepte → Meine → Aus Video</b> wählen. Dann sieht die KI ebenfalls Bild und Ton.</p>'}</section>
  <section class="card"><details id="spCard" ${S.spoon?'':''}><summary class="row" style="display:flex"><h3 class="sp" style="display:inline">Mehr Rezepte (Spoonacular)</h3>${S.spoon?'<span class="tag">aktiv</span>':'<span class="tag acc">gratis</span>'}</summary>
  <p class="empty" style="margin-top:8px">Über 5.000 Rezepte mit Fotos, Schritt-für-Schritt-Anleitung und genauen Nährwerten. Der Gratis-Zugang reicht für viele Suchen am Tag. Die Rezepte sind englisch – mit KI übersetzt Matteo sie beim Öffnen.</p>
  <ol class="how"><li>Auf <a href="https://spoonacular.com/food-api/console#Dashboard" target="_blank" rel="noopener">spoonacular.com/food-api</a> kostenlos registrieren (Plan „Free“).</li><li>Im Bereich <b>Profile</b> den <b>API Key</b> kopieren und hier einfügen.</li></ol>
  <form data-form="spoon" class="row" style="margin-top:8px"><input id="spIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Spoonacular-Schlüssel" value="${S.spoon?'••••••••':''}"><button class="btn soft">${S.spoon?'Ändern':'Speichern'}</button></form>
  ${S.spoon?`<button class="btn sm ghost" style="margin-top:8px" data-act="spDel">Spoonacular entfernen</button>`:''}<p class="note">Der Schlüssel bleibt nur auf diesem Gerät.</p></details></section>
  <section class="card" id="calCard"><h3>${ic('bell',20)} Erinnerungen</h3>
  <p class="empty">Matteo legt dir Termine mit Erinnerung in deinen iPhone-Kalender – ganz ohne Konto. Einmal hinzufügen, dann erinnert dich das iPhone jeden Tag.</p>
  <form data-form="calSave" style="display:grid;gap:8px;margin-top:10px">${(c=>`
  <label class="row" style="display:flex;font-weight:500"><input type="checkbox" id="cMeals" ${c.meals?'checked':''}> Essen eintragen</label>
  <div class="row wrapx"><label>Frühstück<input type="time" id="cTB" value="${c.tB}"></label><label>Mittag<input type="time" id="cTL" value="${c.tL}"></label><label>Abend<input type="time" id="cTD" value="${c.tD}"></label></div>
  <label class="row" style="display:flex;font-weight:500"><input type="checkbox" id="cWater" ${c.water?'checked':''}> Wasser trinken (10, 14 und 17 Uhr)</label>
  <label class="row" style="display:flex;font-weight:500"><input type="checkbox" id="cWeigh" ${c.weigh?'checked':''}> Wiegen (montags 7:30)</label>
  <label class="row" style="display:flex;font-weight:500"><input type="checkbox" id="cWeek" ${c.week?'checked':''}> Wochenplan & Einkauf (sonntags 17 Uhr)</label>`)(remCfg())}
  <button class="btn soft">Auswahl merken</button></form>
  <div class="actions" style="margin-top:12px"><button class="btn" data-act="calRem">${ic('bell',20)} In den Kalender</button><button class="btn soft" data-act="calPlan">${ic('plan',20)} Wochenplan in den Kalender</button><button class="btn ghost" data-act="calRem" data-how="share">Als Datei teilen</button></div>
  <p class="note">Das iPhone zeigt die Termine an und fragt „Alle hinzufügen“. Klappt das nicht, tippe „Als Datei teilen“ → „In Dateien sichern“ und öffne die Datei dort. Später ändern: einfach die Termine im Kalender löschen und neu hinzufügen.</p>
  <details style="margin-top:10px"><summary><b>Alternative: Mitteilungen per Kurzbefehl</b></summary><ol class="how"><li>App <b>Kurzbefehle</b> → unten <b>Automation</b> → <b>+</b> → <b>Tageszeit</b>.</li><li>Uhrzeit wählen (z. B. 12:30), <b>Täglich</b>, <b>Sofort ausführen</b>.</li><li>Aktion <b>„Mitteilung anzeigen“</b>: z. B. „Mittagessen in Matteo eintragen“.</li></ol><p class="note">So bekommst du eine echte Mitteilung, ohne Kalendertermin.</p></details></section>
  <section class="card"><h3>Datenbanken</h3><p class="empty">Lebensmittel und Barcodes: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (offene Datenbank, kostenlos). Rezepte mit Fotos: <a href="https://www.themealdb.com" target="_blank" rel="noopener">TheMealDB</a> (kostenlos für private Nutzung), <a href="https://de.wikibooks.org/wiki/Kochbuch" target="_blank" rel="noopener">Wikibooks-Kochbuch</a> (CC BY-SA), <a href="https://dummyjson.com/docs/recipes" target="_blank" rel="noopener">DummyJSON</a>${S.spoon?', <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener">Spoonacular</a>':''}. Mit KI zusätzlich: Rezeptseiten im ganzen Web.</p></section>
  <section class="card"><h3>Datensicherung</h3><p class="empty">Deine Daten liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei (z. B. in iCloud Drive).</p><div class="actions" style="margin-top:10px"><button class="btn soft" data-act="exportData">${ic('down',20)} Sicherung erstellen</button><label class="btn ghost">Sicherung laden<input type="file" accept="application/json,.json" id="impFile" hidden></label></div></section>
  <section class="card"><h3>Alles zurücksetzen</h3><p class="empty">Löscht Tagebuch, Pläne, eigene Rezepte und Fotos, Liste, Angebote und Profil.</p><button class="btn ghost" style="margin-top:10px;color:var(--acc)" data-act="wipe">${A.wipeArm?'Wirklich alles löschen? Nochmal tippen':'Alle Daten löschen'}</button></section>
  <p class="note">Matteo · Adresse: ${esc(base)}</p></div>`};

/* ---------- render ---------- */
const NAV=[['heute','today','Heute'],['plan','plan','Plan'],['fab'],['rezepte','book','Rezepte'],['einkauf','cart','Einkauf']];
function render(){const v=VIEWS[route]?route:'heute';const a=document.activeElement,aid=a&&a.id&&$('#view').contains(a)?a.id:null,sel=aid&&'selectionStart'in a?[a.selectionStart,a.selectionEnd]:null;
  $('#view').innerHTML=VIEWS[v]();
  $('#navw').innerHTML=NAV.map(([h,i,l])=>h==='fab'?`<button class="fab" data-act="fab" aria-label="Hinzufügen">${ic('plus',28)}</button>`:`<a href="#${h}" ${h===v?'aria-current="page"':''}>${ic(i,24)}<span>${l}</span></a>`).join('');
  if(aid){const e=document.getElementById(aid);if(e){e.focus({preventScroll:true});if(sel)try{e.setSelectionRange(sel[0],sel[1])}catch(x){}}}
  const wc=document.getElementById('wchart');if(wc){wro.disconnect();wro.observe(wc);drawW()}
  if(v==='coach'&&chat.length)$('#chat')?.lastElementChild?.scrollIntoView({block:'end'})}
function go(){const h=location.hash.slice(1);if(h==='import'){history.replaceState(null,'',location.pathname);route='rezepte';render();ACT.import({dataset:{t:'link'}});return}
  const nr=VIEWS[h]?h:'heute';const changed=nr!==route;route=nr;render();if(changed)scrollTo(0,0);
  if(route==='rezepte'&&RT==='ex')loadCatalog()}

/* ---------- sheet ---------- */
function openSheet(fn,tall){stopScan();sheetFn=fn;$('#sheetX').innerHTML=ic('x');$('.panel').classList.toggle('tall',!!tall);sheetRender();$('#sheet').hidden=false;$('.panel').scrollTop=0;document.body.style.overflow='hidden';setTimeout(()=>{const f=$('#sheetBody [autofocus]');f&&f.focus()},80)}
function sheetRender(){if(!sheetFn)return;const a=document.activeElement,aid=a&&a.id&&$('#sheetBody').contains(a)?a.id:null;$('#sheetBody').innerHTML=sheetFn();if(aid){const e=document.getElementById(aid);e&&e.focus({preventScroll:true})}}
function closeSheet(){stopScan();$('#sheet').hidden=true;sheetFn=null;document.body.style.overflow='';$('#sheetBody').innerHTML=''}
let tT,undoFn=null;
function toast(msg,undo){$('#toastMsg').textContent=msg;undoFn=undo||null;$('#toastUndo').hidden=!undo;$('#toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>{$('#toast').hidden=true;undoFn=null},undo?6000:3200)}
$('#toastUndo').onclick=()=>{const f=undoFn;undoFn=null;$('#toast').hidden=true;f&&f();render()};

/* ---------- gemini key sheet ---------- */
const keySheet=()=>`<h2>KI kostenlos einrichten</h2>
  <ol class="how" style="margin-top:12px"><li>Öffne <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> und melde dich mit deinem Google-Konto an.</li><li>Tippe auf <b>„API-Schlüssel erstellen“</b> und kopiere ihn.</li><li>Füge ihn hier ein und tippe auf „Speichern“.</li></ol>
  <form data-form="key" style="display:grid;gap:10px"><label>Gemini-API-Schlüssel<input id="keyIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" value=""></label><button class="btn acc" ${A.keyBusy?'disabled':''}>${A.keyBusy?'<i class="spin"></i> Prüfe …':'Speichern & testen'}</button></form>
  ${A.keyErr?`<p>${esc(A.keyErr)}</p>`:''}
  <p class="note">Kostenlos im Gratis-Kontingent von Google (Limit pro Minute und Tag). Der Schlüssel bleibt nur auf diesem Handy. Hinweis: Im Gratis-Kontingent darf Google deine Eingaben zur Verbesserung seiner Dienste verwenden – schick keine sensiblen Daten.</p>`;

/* ---------- FAB menu ---------- */
const fabSheet=()=>`<h2>Hinzufügen</h2><div class="menu">${[['addFoodNow','pot','Essen eintragen','Suche, Datenbank, Foto oder KI'],['scanNow','scan','Barcode scannen','Produkt aus Open Food Facts'],['import:link','link','Rezept aus Instagram / TikTok','Link einfügen – KI erstellt das Rezept'],['import:video','video','Rezept aus Video','Gespeichertes Video aus deinen Fotos'],['import:manual','edit','Eigenes Rezept','Mit Foto, Zutaten und Schritten']].map(([a,i,t,s])=>{const[x,y]=a.split(':');return `<button data-act="${x}" ${y?`data-t="${y}"`:''}><span class="mini">${ic(i,24)}</span><span><b>${t}</b><small>${s}</small></span></button>`}).join('')}</div>`;

/* ---------- add food sheet ---------- */
const recent=()=>{const seen=new Set(),out=[];for(let i=0;i<21&&out.length<8;i++){const x=day(addD(today(),-i));for(const e of [...x.log].reverse()){if(seen.has(e.n))continue;seen.add(e.n);out.push(e)}}return out.slice(0,8)};
const ATABS=[['s','Suchen'],['db','Datenbank'],['scan','Scannen'],['ai','KI-Text'],['ph','Foto'],['m','Manuell']];
function addSheet(){return `<h2>${ML[A.meal]}</h2><small>${fmtD(cur)}</small><div class="seg" role="tablist">${ATABS.map(([k,l])=>`<button role="tab" aria-selected="${A.tab===k}" data-act="addTab" data-t="${k}">${l}</button>`).join('')}</div>${addBody()}`}
function addBody(){
  if(A.sel){const s=A.sel;if(s.type==='food'){const f=s.f;return `<div class="calc"><div class="row">${s.img?`<span class="mini"><img src="${esc(s.img)}" alt="" referrerpolicy="no-referrer"></span>`:''}<b class="sp">${esc(f[0])}</b><button class="btn sm soft" data-act="addBack">Zurück</button></div><label>Menge in Gramm bzw. ml<input id="amt" type="number" inputmode="decimal" value="${s.g}" autofocus></label><div class="chips"><button class="chip" data-act="amtSet" data-g="${f[5]}">${esc(f[6])} (${deN(f[5])} g)</button><button class="chip" data-act="amtSet" data-g="100">100 g</button></div><div id="calcOut">${calcFood(f,s.g)}</div><button class="btn full" data-act="addConfirm">Hinzufügen</button></div>`}
    const r=s.r;return `<div class="calc"><div class="row"><span class="mini">${pic(r)}</span><b class="sp">${esc(r.t)}</b><button class="btn sm soft" data-act="addBack">Zurück</button></div><div class="row"><span class="sp">Portionen</span><span class="stepper"><button data-act="porAdd" data-n="-0.5" aria-label="Weniger">−</button><b>${deN(s.por,1)}</b><button data-act="porAdd" data-n="0.5" aria-label="Mehr">+</button></span></div><div>${deN(r.kcal*s.por)} kcal · E ${r0(r.p*s.por)} g · K ${r0(r.c*s.por)} g · F ${r0(r.f*s.por)} g</div><button class="btn full" data-act="addConfirm">Hinzufügen</button></div>`}
  const err=A.err?`<p>${esc(A.err)}</p>`:'';
  if(A.tab==='s')return `<div class="search">${ic('search',20)}<input id="addQ" type="search" placeholder="Lebensmittel oder Rezept" value="${esc(A.q)}" autofocus aria-label="Suchen" autocomplete="off"></div><div class="res" id="addRes">${addResults()}</div><p class="note">Nicht dabei? Im Tab „Datenbank“ findest du Millionen Produkte.</p>`;
  if(A.tab==='db')return `<form class="sform" data-form="offSearch"><div class="search">${ic('search',20)}<input id="offQ" type="search" placeholder="z. B. Skyr Natur, Haferdrink" value="${esc(A.dq||'')}" autofocus aria-label="Produkt suchen" autocomplete="off"></div><button class="btn" ${A.busy?'disabled':''}>${A.busy?'<i class="spin"></i>':'Suchen'}</button></form>${err}<div class="res">${(A.dres||[]).map((p,i)=>`<button class="o" data-act="pickOff" data-i="${i}"><span class="mini">${p.img?`<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:ic('pot',20)}</span><span><b>${esc(p.f[0])}</b><small>${deN(p.f[1])} kcal · E ${deN(p.f[2],1)} g pro 100 g</small></span></button>`).join('')}${A.dres&&!A.dres.length?'<p class="empty">Keine Produkte gefunden.</p>':''}</div><p class="note">Daten von Open Food Facts – von der Community gepflegt.</p>`;
  if(A.tab==='scan')return `<div id="scanBox"></div><p class="note" id="scanMsg">${esc(A.scanMsg||'Halte den Barcode in den Rahmen.')}</p><label class="btn soft full">${ic('cam',20)} Stattdessen Foto vom Barcode<input type="file" accept="image/*" id="bcPhoto" hidden></label>${err}`;
  if(A.tab==='m')return `<form data-form="manual" class="fgrid" style="margin-top:6px"><label class="full-col">Name<input id="mN" required placeholder="z. B. Kantinenessen"></label><label>Kalorien (kcal)<input id="mK" type="number" inputmode="decimal" required></label><label>Eiweiß (g)<input id="mP" type="number" inputmode="decimal"></label><label>Kohlenhydrate (g)<input id="mC" type="number" inputmode="decimal"></label><label>Fett (g)<input id="mF" type="number" inputmode="decimal"></label><label class="full-col">Menge (optional)<input id="mA" placeholder="z. B. 1 Matteo"></label><button class="btn full-col">Hinzufügen</button></form>`;
  const res=A.res?`<div class="calc">${A.res.items.map((it,i)=>`<div class="item" style="border:0;padding:4px 0"><div><b>${esc(it.n)}</b><small>${esc(it.amt||'')} · E ${r0(it.p)} · K ${r0(it.c)} · F ${r0(it.f)} g</small></div><span>${deN(it.kcal)} kcal</span><button class="icon" data-act="resDel" data-i="${i}" aria-label="Entfernen">${ic('x',18)}</button></div>`).join('')}${A.res.hint?`<small>${esc(A.res.hint)}</small>`:''}<button class="btn full" data-act="resAdd" ${A.res.items.length?'':'disabled'}>Alles hinzufügen (${deN(A.res.items.reduce((a,b)=>a+b.kcal,0))} kcal)</button></div>`:'';
  if(A.tab==='ai')return `<form data-form="aiFood" style="display:grid;gap:10px"><label>Was hast du gegessen?<textarea id="aiTxt" placeholder="z. B. Zwei Scheiben Vollkornbrot mit Frischkäse und Gurke, dazu ein Cappuccino" autofocus></textarea></label><button class="btn acc" ${A.busy?'disabled':''}>${A.busy?'<i class="spin"></i> Schätze …':ic('spark',20)+' Nährwerte schätzen'}</button></form>${err}${res}`;
  return `<form data-form="photoFood" style="display:grid;gap:10px"><label class="btn soft">${ic('cam',20)} ${A.photo?'Foto gewählt – anderes wählen':'Foto aufnehmen oder wählen'}<input type="file" accept="image/*" capture="environment" id="mealPhoto" hidden></label>${A.photoUrl?`<img src="${A.photoUrl}" alt="Gewähltes Foto" style="border-radius:16px;max-height:220px;object-fit:cover;width:100%">`:''}<label>Hinweis (optional)<input id="phNote" placeholder="z. B. große Portion, mit Sahnesoße"></label><button class="btn acc" ${A.busy||!A.photo?'disabled':''}>${A.busy?'<i class="spin"></i> Erkenne …':ic('spark',20)+' Mahlzeit erkennen'}</button></form>${err}${res}<p class="note">Die KI schätzt Portionen anhand des Fotos – prüfe die Werte kurz.</p>`}
function calcFood(f,g){const k=g/100;return `<b style="font-size:20px">${deN(f[1]*k)} kcal</b> · E ${deN(f[2]*k,1)} g · K ${deN(f[3]*k,1)} g · F ${deN(f[4]*k,1)} g`}
function addResults(){const q=norm(A.q);const rec=q?[]:recent();
  const fs=FOODS.filter(f=>!q||norm(f[0]).includes(q)).slice(0,q?20:8);const rs=allR().filter(r=>r.kcal&&(!q?(r.m||'').includes(A.meal):norm(r.t).includes(q))).slice(0,q?12:6);
  const sec=(t,h)=>h?`<small style="padding:10px 4px 0;font-weight:700">${t}</small>${h}`:'';
  return sec('Zuletzt gegessen',rec.map((e,i)=>`<button class="o" data-act="pickRecent" data-i="${i}"><span class="mini">${ic('clock',20)}</span><span><b>${esc(e.n)}</b><small>${esc(e.amt||'')}</small></span><small>${deN(num(e.kcal))} kcal</small></button>`).join(''))+
  sec('Rezepte',rs.map(r=>`<button class="o" data-act="pickR" data-id="${esc(r.id)}"><span class="mini">${pic(r)}</span><span><b>${esc(r.t)}</b><small>1 Portion</small></span><small>${deN(r.kcal)} kcal</small></button>`).join(''))+
  sec('Lebensmittel',fs.map(f=>`<button class="o" data-act="pickF" data-n="${esc(f[0])}"><span class="mini">${ic('pot',20)}</span><span><b>${esc(f[0])}</b><small>${esc(f[6])} · ${f[5]} g</small></span><small>${deN(f[1])} kcal/100 g</small></button>`).join(''))||
  `<p class="empty">Nichts gefunden. Probier den Tab „Datenbank“ oder „KI-Text“.</p>`}
function logEntry(e){setDay(cur,x=>x.log.push({id:uid(),meal:A.meal,ts:Date.now(),...e}))}
const cleanItems=v=>(Array.isArray(v?.items)?v.items:[]).slice(0,15).map(i=>({n:String(i.n||i.name||'Lebensmittel').slice(0,80),amt:String(i.amt||'').slice(0,40),kcal:Math.max(0,r0(num(i.kcal))),p:Math.max(0,num(i.p)),c:Math.max(0,num(i.c)),f:Math.max(0,num(i.f))}));
const FOODJSON='Antworte NUR mit JSON: {"items":[{"n":"Name","amt":"Menge, z. B. 150 g","kcal":0,"p":0,"c":0,"f":0}],"hint":"ein kurzer Satz"}. p, c, f = Eiweiß, Kohlenhydrate, Fett in Gramm. Nutze übliche deutsche Portionsgrößen und realistische Werte.';
/* barcode */
function loadScanLib(){return window.__Html5QrcodeLibrary__?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/html5-qrcode.min.js';s.onload=()=>res();s.onerror=()=>rej({message:'Scanner konnte nicht geladen werden'});document.head.appendChild(s)})}
const BC_FORMATS=()=>{const F=window.__Html5QrcodeLibrary__.Html5QrcodeSupportedFormats;return[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E]};
async function startScan(){try{await loadScanLib();const L=window.__Html5QrcodeLibrary__;if(!$('#scanBox'))return;scanner=new L.Html5Qrcode('scanBox',{formatsToSupport:BC_FORMATS(),verbose:false});
  await scanner.start({facingMode:'environment'},{fps:10,qrbox:(w,h)=>({width:Math.min(300,w*.85),height:Math.min(160,h*.5)})},code=>{stopScan();gotCode(code)},()=>{})}
  catch(e){const m=$('#scanMsg');if(m)m.textContent='Kamera nicht verfügbar ('+(e?.message||e)+'). Nutze „Foto vom Barcode“.'}}
function stopScan(){if(scanner){const s=scanner;scanner=null;try{s.stop().then(()=>s.clear()).catch(()=>{})}catch(e){}}}
async function gotCode(code){A.scanMsg='Suche Produkt '+code+' …';sheetRender();try{const p=await offCode(code);if(!p){A.scanMsg=`Barcode ${code} ist noch nicht in Open Food Facts. Trag das Produkt unter „Manuell“ ein.`;sheetRender();return}A.sel={type:'food',f:p.f,g:p.f[5],img:p.img};sheetRender()}catch(e){A.scanMsg='Datenbank nicht erreichbar – bist du online?';sheetRender()}}

/* ---------- recipe detail ---------- */
function photoPicker(r){const P=DR.ph;
  return `<section class="phpick"><div class="row"><b class="sp">Foto wählen</b><button class="icon" data-act="phClose" aria-label="Schließen">${ic('x',18)}</button></div>
  <div class="phgrid">${P.busy&&!P.list.length?'':P.list.map((x,i)=>`<button class="phc" data-act="phPick" data-i="${i}" aria-label="Foto ${i+1} von ${esc(x.src)}"><img src="${esc(x.u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><span>${esc(x.src.split(' / ')[0])}</span></button>`).join('')}</div>
  ${P.busy?`<p class="note"><i class="spin"></i> ${P.busy==='web'?'Die KI sucht auf Chefkoch & Co. …':'Suche Fotos …'}</p>`:!P.list.length?'<p class="note">Keine passenden Fotos gefunden.</p>':''}
  <div class="actions" style="margin-top:10px">${hasAI()?`<button class="btn sm acc" data-act="phWeb" ${P.busy?'disabled':''}>${ic('globe',16)} Chefkoch & Co. (KI)</button>`:''}<label class="btn sm soft">${ic('cam',16)} Eigenes Foto<input type="file" accept="image/*" id="rPhoto" hidden></label><button class="btn sm ghost" data-act="phNone">Kein Foto</button></div>
  <p class="note">Fotos von Rezeptseiten gehören den jeweiligen Seiten – zum privaten Ansehen in deiner App mit Link zur Quelle. Freie Fotos stammen von TheMealDB, Openverse und Wikimedia Commons${S.pexels?' sowie Pexels':''}.</p></section>`}
function conflictBox(r){const c=conflicts(r);if(!c.length)return'';const v=c.filter(x=>x[1]==='verzicht'),n=c.filter(x=>x[1]==='nicht');
  return `<div class="warnbox">${ic('x',18)}<div>${v.length?`<b>Enthält, worauf du verzichtest:</b> ${v.map(x=>esc(x[0])+' ('+esc(x[2])+')').join(', ')}<br>`:''}${n.length?`<b>Magst du nicht so:</b> ${n.map(x=>esc(x[2])).join(', ')}<br>`:''}<small>Unten bei „KI-Variante“ kannst du dir eine Version ohne diese Zutaten erstellen lassen.</small></div></div>`}
function nutBox(r){const e=!r.kcal?estNut(r):null,n=r.kcal?r:e;
  const how=r.est||e?'Grob aus den Zutaten geschätzt.':/Spoonacular/.test(r.src||'')?'Laut Spoonacular.':r.dj&&!r.p?'Kalorien laut Quelle.':'Geschätzt.';
  const ai=(r.est||e||!r.kcal||!r.p)?(DR.nb?'<p class="note"><i class="spin"></i> Die KI berechnet die Nährwerte …</p>':`<button class="btn sm soft" data-act="nutAI">${ic('spark',16)} ${n?'Genauer mit KI':'Nährwerte mit KI berechnen'}</button>`):'';
  if(!n)return `<div class="calc"><p class="empty" style="margin:0">Noch keine Nährwerte.</p>${ai}</div>`;
  return `<div class="nut"><div><b>${deN(n.kcal)}</b><small>kcal</small></div><div><b>${n.p?deN(n.p):'–'}</b><small>Eiweiß g</small></div><div><b>${n.c?deN(n.c):'–'}</b><small>KH g</small></div><div><b>${n.f?deN(n.f):'–'}</b><small>Fett g</small></div></div><div class="row wrapx" style="margin-top:-4px"><p class="note sp" style="margin:0">Pro Portion. ${how}</p>${ai}</div>`}
function recipeSheet(){const r=getR(DR.id);if(!r)return'<p>Rezept nicht gefunden.</p>';const k=DR.por;const days=Array.from({length:7},(_,i)=>addD(today(),i));const scaled=(r.ing||[]).some(i=>i[1]!=null&&i[1]!=='');
  return `<div class="hero">${pic(r,'100vw')}<button class="btn sm soft photo" data-act="phOpen">${ic('img',18)} Foto ändern</button></div><div class="dbody">${DR.ph?photoPicker(r):''}<h2>${esc(r.t)}</h2>
  <div class="row wrapx" style="margin-top:8px">${r.time?`<span class="tag">${esc(r.time)} Min.</span>`:''}${srcTag(r)?`<span class="tag">${srcTag(r)}</span>`:''}${(r.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}${recipeOnSale(r)?'<span class="tag acc">Zutaten im Angebot</span>':''}${likeScore(r)>=1&&!conflicts(r).length?'<span class="tag acc">Passt zu dir</span>':''}</div>
  ${photoCredit(r)}${conflictBox(r)}
  ${nutBox(r)}
  <div class="actions" style="margin-top:12px"><button class="btn" data-act="cook">${ic('play',18)} Kochen</button>${r.tmp?`<button class="btn acc" data-act="tmpSave">${ic('plus',18)} Speichern</button>`:`<button class="btn soft" data-act="fav">${ic('heart',18)} ${isFav(r.id)?'Favorit':'Merken'}</button>`}<button class="btn soft" data-act="rToList">${ic('cart',18)} Zur Liste</button>${r.own?`<button class="btn soft" data-act="rEdit">${ic('edit',18)} Bearbeiten</button>`:''}</div>
  <div class="people">${ic('users',26)}<div class="sp"><b>Kochen für</b>${scaled?'':'<br><small>Originalmengen – nicht umrechenbar</small>'}</div><span class="stepper"><button data-act="dpor" data-n="-1" aria-label="Weniger Personen">−</button><b>${k} ${k===1?'Person':'Personen'}</b><button data-act="dpor" data-n="1" aria-label="Mehr Personen">+</button></span></div>
  <h3 style="margin-top:18px">Zutaten</h3>
  <ul class="ing">${(r.ing||[]).map(i=>{const o=offerFor(i[0]);return `<li><span>${esc(i[0])}${o?` <span class="tag acc">${esc(o.store)} ${esc(o.price)}</span>`:''}</span><span>${esc(ingAmt(i,k))}</span></li>`}).join('')}</ul>
  <h3 style="margin-top:16px">Zubereitung</h3><ol class="steps">${(r.st||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
  <section class="calc" style="margin-top:14px"><b>In den Plan legen</b><div class="row wrapx"><select id="dpD" aria-label="Tag" style="flex:1 1 150px">${days.map(d=>opt(d,DR.planD||today(),d===today()?'Heute':fmtD(d))).join('')}</select><select id="dpM" aria-label="Mahlzeit" style="flex:1 1 140px">${MEALS.map(([m,l])=>opt(m,DR.planM||((r.m||'d').includes('d')?'d':(r.m||'d')[0]),l)).join('')}</select><button class="btn" data-act="rPlan" style="flex:1 1 100px">Einplanen</button></div>${r.kcal?`<button class="btn soft" data-act="rEat">Jetzt als gegessen eintragen</button>`:''}</section>
  <section class="calc"><b>KI-Variante erstellen</b><div class="chips wrapc">${[...(conflicts(r).length?['ohne '+[...new Set(conflicts(r).map(c=>c[0]))].join(', ')]:[]),'vegan','mit mehr Eiweiß','kalorienärmer','schneller (unter 20 Min.)','günstiger'].map(v=>`<button class="chip" data-act="variant" data-v="${v}" ${DR.busy?'disabled':''}>${v}</button>`).join('')}</div>${DR.busy?'<p><i class="spin"></i> Die KI schreibt das Rezept um …</p>':''}${DR.err?`<p>${esc(DR.err)}</p>`:''}</section>
  ${r.url&&/^https:\/\//.test(r.url)?`<p class="note">Quelle: <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.url.replace(/^https:\/\/(www\.)?/,'').slice(0,60))}</a></p>`:r.src?`<p class="note">${esc(r.src)}</p>`:r.own?'':'<p class="note">Startrezept – Nährwerte geschätzt.</p>'}
  ${r.tmp?`<p class="note">${r.wb?'Aus dem Wikibooks-Kochbuch (CC BY-SA).':`Aus ${esc(String(r.src||'der Rezeptsammlung').split(' · ')[0])}.`} Gespeichert wird es erst, wenn du auf „Speichern“ tippst.</p>`:`<div class="actions" style="margin-top:14px"><button class="btn ghost" data-act="delR" style="color:var(--acc)">${ic('trash',18)} ${r.own?'Rezept löschen':'Ausblenden'}</button></div>`}</div>`}
/* TheMealDB detail */
function mealSheet(){const m=MD.m;if(MD.wb){const it=MD.wb;return `<div class="hero">${it.img?`<img src="${esc(it.img)}" alt="" referrerpolicy="no-referrer">`:pic(CATI[it.k]||itemR(it))}</div><div class="dbody"><h2>${esc(it.t)}</h2><div class="calc" style="margin-top:14px">${MD.busy?`<p style="margin:0"><i class="spin"></i> ${it.src==='web'?`Die KI liest das Rezept auf ${esc(extName(it))} und berechnet die Nährwerte`:`Lade das Rezept von ${esc(extName(it))}${hasAI()?(it.src==='wb'?' – die KI ordnet Zutaten und Schritte':' – die KI übersetzt ins Deutsche'):''}`} …</p>`:''}${MD.err?`<p style="margin:0">${esc(MD.err)}</p>${extLink(it)?`<a class="btn soft" href="${esc(extLink(it))}" target="_blank" rel="noopener">Original öffnen</a>`:''}`:''}</div></div>`}
  if(!m)return MD.err?`<p>${esc(MD.err)}</p>`:'<p style="padding-top:60px"><i class="spin"></i> Lade Rezept …</p>';
  return `<div class="hero"><img src="${esc(m.strMealThumb)}" alt="" referrerpolicy="no-referrer"></div><div class="dbody"><h2>${esc(deTitle(m))}</h2>
  <div class="row wrapx" style="margin-top:8px">${m.strCategory?`<span class="tag">${esc(CAT_DE[m.strCategory]||m.strCategory)}</span>`:''}${m.strArea&&m.strArea!=='Unknown'?`<span class="tag">${esc(AREA_DE[m.strArea]||m.strArea)}</span>`:''}</div>
  <div class="calc" style="margin-top:14px">${MD.busy?'<p style="margin:0"><i class="spin"></i> <b>Die KI übersetzt ins Deutsche</b>, rechnet in Gramm um und schätzt die Nährwerte …</p>':`<b>Auf Deutsch lesen</b><small>Die KI übersetzt, rechnet Cups und Ounces in Gramm um und schätzt die Nährwerte. Danach kannst du die Personenzahl einstellen.</small><button class="btn acc" data-act="mTranslate">${ic('spark',20)} Auf Deutsch & in Gramm</button><button class="btn soft" data-act="mSaveRaw">Englisch speichern (ohne KI)</button>`}${MD.err?`<p>${esc(MD.err)}</p>`:''}</div>
  <h3 style="margin-top:18px">Zutaten (Original)</h3><ul class="ing">${mealIng(m).map(([n,q])=>`<li><span>${esc(n)}</span><span>${esc(q)}</span></li>`).join('')}</ul>
  <h3 style="margin-top:16px">Zubereitung (Original)</h3><p style="white-space:pre-line">${esc(m.strInstructions||'')}</p>
  ${m.strYoutube&&/^https:\/\//.test(m.strYoutube)?`<a class="btn soft" href="${esc(m.strYoutube)}" target="_blank" rel="noopener">${ic('video',20)} Video ansehen</a>`:''}
  <p class="note">Quelle: TheMealDB</p></div>`}

/* ---------- recipe import / own recipe ---------- */
function normR(o,extra={}){if(!o||typeof o!=='object')throw{message:'Kein Rezept erkannt'};
  const ing=(Array.isArray(o.ing)?o.ing:[]).slice(0,50).map(i=>Array.isArray(i)?[String(i[0]||'').slice(0,80),i[1]==null||i[1]===''?null:Math.max(0,num(i[1],1)),String(i[2]||'').slice(0,14),CATS.includes(i[3])?i[3]:'Sonstiges',i[4]?String(i[4]).slice(0,30):undefined]:[String(i.n||i.name||'').slice(0,80),Math.max(0,num(i.q,1)),String(i.u||'Stück').slice(0,14),CATS.includes(i.cat)?i.cat:'Sonstiges']).filter(i=>i[0]).map(i=>i[4]===undefined?i.slice(0,4):i);
  const m=String(o.m||'ld').replace(/[^blds]/g,'')||'ld';
  return{id:'u'+uid(),t:String(o.t||o.title||'Neues Rezept').slice(0,90),m,time:r0(num(o.time,20)),srv:Math.max(1,r0(num(o.srv,1))),kcal:r0(num(o.kcal)),p:r0(num(o.p)),c:r0(num(o.c)),f:r0(num(o.f)),tags:(Array.isArray(o.tags)?o.tags:[]).filter(t=>TAGS.includes(t)),kind:['bowl','plate','glass'].includes(o.kind)?o.kind:'plate',col:(Array.isArray(o.col)?o.col:[]).filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,4),ing,st:(Array.isArray(o.st)?o.st:[]).map(s=>String(s).slice(0,500)).slice(0,25),imgUrl:/^https:\/\//.test(o.img||'')?String(o.img).slice(0,600):'',q:String(o.q||'').replace(/[^\w ä-ü-]/gi,' ').trim().slice(0,60),created:Date.now(),...extra}}
const RJSON=`Antworte NUR mit JSON in genau diesem Format: {"t":"Titel","srv":2,"m":"ld","time":25,"kcal":0,"p":0,"c":0,"f":0,"tags":[],"kind":"plate","col":["#hex","#hex","#hex"],"ing":[["Zutat",100,"g","Kategorie"]],"st":["Schritt"],"img":null,"q":"englischer Name des Gerichts für die Fotosuche, 2–4 Wörter","confidence":"hoch","note":"ein Satz"}. Regeln: srv = Portionen im Original. ALLE Zutatenmengen in "ing" für EINE Portion (Originalmenge geteilt durch srv), metrisch (g, ml) oder Stück, EL, TL, Prise, Scheiben. kcal, p (Eiweiß g), c (Kohlenhydrate g), f (Fett g) realistisch pro Portion schätzen. m = Buchstaben der passenden Mahlzeiten: b Frühstück, l Mittag, d Abend, s Snack. tags nur aus: ${TAGS.join(', ')}. kind: bowl, plate oder glass. col: 3 bis 4 typische Farben des fertigen Gerichts als Hex. Kategorie aus: ${CATS.join(', ')}. Schritte klar und vollständig. Sprache: Deutsch. confidence: hoch, mittel oder niedrig – wie sicher das Rezept dem Original entspricht; note erklärt das kurz.`;
const ITABS=[['link','Link'],['video','Video'],['photo','Foto'],['fridge','Kühlschrank'],['manual','Selbst']];
function importSheet(){const err=IMP.err?`<p>${esc(IMP.err)}</p>`:'',busy=IMP.busy;let body='';
  if(IMP.res){const r=IMP.res;const img=IMP.frameUrl||(r.imgUrl&&/^https:\/\//.test(r.imgUrl)?r.imgUrl:'');
    body=`<div class="calc"><div class="preview"><span class="mini">${img?`<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" data-fb="">`:pic(r)}</span><div><b style="font-size:18px">${esc(r.t)}</b><br><small>${deN(r.kcal)} kcal pro Portion · ${r.ing.length} Zutaten · ${r.st.length} Schritte · Original für ${r.srv} ${r.srv===1?'Person':'Personen'}</small></div></div>${IMP.conf==='niedrig'?`<p style="margin:0" class="tag acc">Unsicher: ${esc(IMP.note||'Die KI konnte nur wenig vom Original lesen.')}</p><small>Tipp: Speichere das Video in deinen Fotos und nutze den Tab „Video“ – dann sieht die KI das ganze Video.</small>`:IMP.note?`<small>${esc(IMP.note)}</small>`:''}
    <ul class="ing" style="margin:0">${r.ing.slice(0,6).map(i=>`<li><span>${esc(i[0])}</span><span>${esc(ingAmt(i,1))}</span></li>`).join('')}${r.ing.length>6?`<li><span class="mut">+ ${r.ing.length-6} weitere</span><span></span></li>`:''}</ul>
    <div class="row"><button class="btn sp" data-act="impSave">Rezept speichern</button><button class="btn soft" data-act="impDiscard">Verwerfen</button></div></div>`}
  else if(IMP.tab==='link')body=`<form data-form="impLink" style="display:grid;gap:10px"><label>Link zum Rezept (Instagram, TikTok, YouTube oder Webseite)<div class="row"><input id="impU" type="url" inputmode="url" placeholder="https://www.instagram.com/reel/…" value="${esc(IMP.url||'')}" autocomplete="off"><button type="button" class="btn soft" data-act="pasteLink" aria-label="Aus Zwischenablage einfügen">${ic('paste',20)}</button></div></label><label>Beschreibung (optional)<textarea id="impT" placeholder="Hast du die Beschreibung des Posts kopiert? Dann füge sie hier ein – das macht das Rezept genauer.">${esc(IMP.text||'')}</textarea></label><button class="btn acc" ${busy?'disabled':''}>${busy?'<i class="spin"></i> '+esc(IMP.step||'Lese Rezept …'):ic('spark',20)+' Rezept erstellen'}</button></form>${S.helper?`<p class="note">${ic('check',16)} Bei TikTok und Instagram holt dein Helfer das Video, und die KI sieht und hört es sich an. YouTube-Videos schaut sich die KI direkt an.</p>`:`<div class="hlphint"><b>Ganze Videos von TikTok & Instagram</b><p>Richte einmal deinen kostenlosen Helfer ein (ca. 5 Minuten). Dann reicht der Link – die KI sieht und hört das ganze Video.</p><button type="button" class="btn sm acc" data-act="hlpGo">Helfer einrichten</button></div>`}`;
  else if(IMP.tab==='video')body=`<form data-form="impVideo" style="display:grid;gap:10px"><label class="btn soft">${ic('video',20)} ${IMP.video?'Anderes Video wählen':'Video aus Fotos wählen'}<input type="file" accept="video/*" id="impVid" hidden></label>${IMP.videoUrl?`<video class="vprev" src="${IMP.videoUrl}" controls playsinline muted></video><small>${esc(IMP.video.name||'Video')} · ${deN(IMP.video.size/1048576,1)} MB</small>`:''}<label>Beschreibung (optional)<textarea id="impT" placeholder="Beschreibung oder Link des Posts, falls vorhanden">${esc(IMP.text||'')}</textarea></label><button class="btn acc" ${busy||!IMP.video?'disabled':''}>${busy?'<i class="spin"></i> '+esc(IMP.step||'KI sieht sich das Video an …'):ic('spark',20)+' Rezept aus Video erstellen'}</button></form><p class="note">So geht's: In TikTok „Teilen → Video speichern“, bei Instagram Reels über „Teilen → In Fotos sichern“ (falls angeboten) oder per Bildschirmaufnahme. Die KI wertet Bild und Ton aus; das Titelbild wird aus dem Video genommen.</p>`;
  else if(IMP.tab==='photo')body=`<form data-form="impPhoto" style="display:grid;gap:10px"><label class="btn soft">${ic('cam',20)} ${IMP.photo?'Anderes Foto wählen':'Foto eines Gerichts, einer Kochbuchseite oder eines Screenshots'}<input type="file" accept="image/*" id="impPh" hidden></label>${IMP.photoUrl?`<img src="${IMP.photoUrl}" alt="Gewähltes Foto" style="border-radius:16px;max-height:220px;object-fit:cover;width:100%">`:''}<button class="btn acc" ${busy||!IMP.photo?'disabled':''}>${busy?'<i class="spin"></i> Erkenne …':ic('spark',20)+' Rezept daraus machen'}</button></form>`;
  else if(IMP.tab==='fridge')body=`<form data-form="impFridge" style="display:grid;gap:10px"><label>Was hast du da?<textarea id="impF" placeholder="z. B. 3 Eier, halbe Zucchini, Feta, Reis vom Vortag, Paprika" autofocus></textarea></label><button class="btn acc" ${busy?'disabled':''}>${busy?'<i class="spin"></i> Überlege …':ic('spark',20)+' Rezept vorschlagen'}</button><p class="note">Berücksichtigt deine Ernährungsform (${esc(prof().diet)}) und dein Kalorienziel.</p></form>`;
  else body=manualForm();
  return `<h2>${IMP.edit?'Rezept bearbeiten':'Neues Rezept'}</h2>${IMP.edit?'':`<div class="seg" role="tablist">${ITABS.map(([k,l])=>`<button role="tab" aria-selected="${IMP.tab===k}" data-act="impTab" data-t="${k}">${l}</button>`).join('')}</div>`}${body}${err}`}
function manualForm(){const r=IMP.edit?getR(IMP.edit):null;const srv=r?.srv||prof().people;
  const ingTxt=r?(r.ing||[]).map(i=>i[1]==null||i[1]===''?`${i[4]||''} ${i[0]}`.trim():`${deN(num(i[1])*srv,2).replace(/\./g,'')} ${i[2]} ${i[0]}`).join('\n'):'';
  const imgPrev=IMP.photoUrl||(r&&IMG[r.id])||(r?.imgUrl&&/^https:\/\//.test(r.imgUrl)?r.imgUrl:'');
  return `<form data-form="impManual" class="fgrid">
  <label class="btn soft full-col">${ic('img',20)} ${imgPrev?'Foto ändern':'Foto hinzufügen'}<input type="file" accept="image/*" id="impPh" hidden></label>${imgPrev?`<img class="full-col" src="${esc(imgPrev)}" alt="" style="border-radius:16px;max-height:200px;object-fit:cover;width:100%" referrerpolicy="no-referrer">`:''}
  <label class="full-col">Titel<input id="imN" required value="${esc(r?.t||'')}" placeholder="z. B. Omas Gemüselasagne"></label>
  <label>Für wie viele Personen?<input id="imSrv" type="number" min="1" max="30" inputmode="numeric" value="${srv}"></label><label>Minuten<input id="imTime" type="number" inputmode="numeric" value="${r?.time||20}"></label>
  <label>Mahlzeit<select id="imM">${opt('b',r?.m||'ld','Frühstück')}${opt('ld',r?.m||'ld','Mittag/Abend')}${opt('bld',r?.m||'ld','Jederzeit')}${opt('s',r?.m||'ld','Snack')}</select></label>
  <label class="full-col">Zutaten – eine pro Zeile, für die oben genannte Personenzahl<textarea id="imI" style="min-height:140px" placeholder="500 g Hähnchenbrust&#10;2 Stück Paprika&#10;1 EL Olivenöl&#10;Salz und Pfeffer">${esc(ingTxt)}</textarea></label>
  <label class="full-col">Zubereitung – ein Schritt pro Zeile<textarea id="imS" style="min-height:120px">${esc((r?.st||[]).join('\n'))}</textarea></label>
  <fieldset class="full-col" style="border:0;padding:0;margin:0"><legend style="font-weight:500;margin-bottom:6px">Eigenschaften</legend><div class="chips wrapc">${TAGS.map(t=>`<label class="chip" style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" name="imTag" value="${t}" ${r?.tags?.includes(t)?'checked':''}>${t}</label>`).join('')}</div></fieldset>
  <label>kcal pro Portion<input id="imK" type="number" inputmode="numeric" value="${r?.kcal||''}" placeholder="leer = KI schätzt"></label><label>Eiweiß (g)<input id="imP" type="number" inputmode="decimal" value="${r?.p||''}"></label><label>Kohlenhydrate (g)<input id="imC" type="number" inputmode="decimal" value="${r?.c||''}"></label><label>Fett (g)<input id="imFt" type="number" inputmode="decimal" value="${r?.f||''}"></label>
  <button class="btn full-col" ${IMP.busy?'disabled':''}>${IMP.busy?'<i class="spin"></i> Schätze Nährwerte …':'Speichern'}</button></form><p class="note">Leere Nährwerte schätzt die KI beim Speichern, sofern eingerichtet.</p>`}
function parseIngLines(txt,srv){return txt.split('\n').map(x=>x.trim()).filter(Boolean).map(l=>{const m=l.match(/^([\d.,½¼¾\/]+)\s*(kg|g|ml|l|EL|TL|Stück|Stk\.?|Prise|Prisen|Scheiben?|Dosen?|Bund|Packung(?:en)?|Becher|Zehen?)?\.?\s+(.+)$/i);
  if(!m)return[l,null,'','Sonstiges',''];let qs=m[1].replace('½','0.5').replace('¼','0.25').replace('¾','0.75');let q=qs.includes('/')?(()=>{const[a,b]=qs.split('/');return num(a)/num(b,1)})():num(qs,1);let u=m[2]||'Stück';
  if(/^kg$/i.test(u)){q*=1000;u='g'}if(/^l$/i.test(u)){q*=1000;u='ml'}u=u.replace(/^Stk\.?$/i,'Stück');
  const cat=(()=>{for(const r of R)for(const i of r.ing||[])if(matches(i[0],m[3]))return i[3];return'Sonstiges'})();return[m[3],q/srv,u,cat]})}
async function finishImport(r){/* store a picture for the recipe if we can */
  if(IMP.frame){await setImg(r.id,IMP.frame)}else if(IMP.photo){await setImg(r.id,await shrink(IMP.photo))}
  put('recipes',r.id,r);
  /* no picture yet: look for a real photo and keep a copy on the phone if the source allows it */
  /* no picture: find a real photo online (only its address is kept, nothing is downloaded) */
  if(!IMG[r.id]&&!r.imgUrl&&!photoOf(r))firstPhoto(r).then(y=>{if(!y)return;setPhoto(r.id,{u:y.u,src:y.src,by:y.by,lic:y.lic,link:y.link,auto:1});swapPhoto(r.id,y.u)}).catch(()=>{})}

/* ---------- pick recipe for plan ---------- */
function pickSheet(){return `<h2>${ML[PK.m]}</h2><small>${fmtD(PK.d)}</small><div class="search" style="margin-top:12px">${ic('search',20)}<input id="pq" type="search" placeholder="Rezept suchen" value="${esc(PK.q)}" autocomplete="off" aria-label="Rezept suchen"></div><label class="row" style="display:flex;margin-top:10px;font-weight:400"><input type="checkbox" id="pkAll" ${PK.all?'checked':''}> Alle Rezepte zeigen (auch andere Mahlzeiten und Ernährungsformen)</label><div class="res" id="pkRes">${pickRes()}</div>`}
function pickRes(){const q=norm(PK.q);const L=allR().filter(r=>(PK.all||((r.m||'').includes(PK.m)&&dietOk(r)))&&(!q||norm(r.t).includes(q))).sort((a,b)=>isFav(b.id)-isFav(a.id));
  return L.map(r=>`<button class="o" data-act="pkPick" data-id="${esc(r.id)}"><span class="mini">${pic(r)}</span><span><b>${esc(r.t)}</b><small>${r.kcal?deN(r.kcal)+' kcal · '+deN(r.p)+' g Eiweiß':'Nährwerte offen'}${isFav(r.id)?' · Favorit':''}${recipeOnSale(r)?' · Angebot':''}</small></span>${ic('plus',20)}</button>`).join('')||'<p class="empty">Kein passendes Rezept. Schalte „Alle Rezepte zeigen“ ein.</p>'}

/* ---------- planning ---------- */
function autoPlan(){const p=prof(),T=targets(),pool=allR().filter(r=>r.kcal>0&&dietOk(r,p));let n=0;const prev=[];
  for(let i=0;i<7;i++){const d=addD(wkStart,i);const x=day(d);let sum=MEALS.reduce((a,[k])=>a+x.plan[k].map(getR).filter(Boolean).reduce((s,r)=>s+num(r.kcal),0),0);
    for(const[k,,share]of MEALS){if(x.plan[k].length)continue;if(k==='s'&&T.kcal-sum<150)continue;const goal=k==='s'?Math.min(250,T.kcal-sum):T.kcal*share/.9;
      const cand=pool.filter(r=>(r.m||'').includes(k));if(!cand.length)continue;
      const score=r=>Math.abs(r.kcal-goal)/goal-(isFav(r.id)?.25:0)-(recipeOnSale(r)?.15:0)-(r.own?.1:0)+(prev.slice(-6).includes(r.id)?1:0)+Math.random()*.35;
      const best=cand.sort((a,b)=>score(a)-score(b))[0];x.plan[k].push(best.id);sum+=best.kcal;prev.push(best.id);n++}
    put('days',d,x)}
  return n}
function aggregate(){const p=prof(),m=new Map();for(let i=0;i<7;i++){const x=day(addD(wkStart,i));for(const[k]of MEALS)for(const id of x.plan[k]){const r=getR(id);if(!r)continue;for(const i2 of r.ing||[]){const[n,q,u,c]=i2;const key=norm(n)+'|'+u;const e=m.get(key)||{n,u,c,q:0,txt:''};if(q==null||q==='')e.txt=i2[4]||e.txt;else e.q+=num(q)*p.people;m.set(key,e)}}}return[...m.values()]}

/* ---------- cook mode ---------- */
function cookRender(){const r=getR(DR.id);if(!r)return;const st=r.st||[];const s=st[CK.i]||'';const mm=s.match(/(\d+)\s*(?:–\s*\d+\s*)?Min/i);
  $('#cook').innerHTML=`<div class="row"><b class="sp">${esc(r.t)}</b><button class="icon" data-act="cookClose" aria-label="Kochmodus schließen">${ic('x')}</button></div><small style="opacity:.8">Schritt ${CK.i+1} von ${st.length} · ${DR.por} ${DR.por===1?'Person':'Personen'}</small><div class="bar" style="margin-top:8px;background:rgba(255,255,255,.2)"><i style="width:${(CK.i+1)/Math.max(1,st.length)*100}%;background:#ff7a57"></i></div>
  <div class="stepbig">${esc(s)}${CK.i===0?`<p style="font-family:var(--ff);font-size:16px;opacity:.85;margin-top:24px">Zutaten: ${(r.ing||[]).map(i=>esc((ingAmt(i,DR.por)+' '+i[0]).trim())).join(', ')}</p>`:''}</div>
  ${CK.t!=null?`<div class="timer" id="ckT">${fmtT(CK.left)}</div>`:''}
  <div class="row" style="max-width:760px;margin:0 auto;width:100%">${CK.i>0?`<button class="btn ghost" data-act="cookStep" data-n="-1">Zurück</button>`:''}<span class="sp"></span>${mm&&CK.t==null?`<button class="btn ghost" data-act="cookTimer" data-m="${mm[1]}">${ic('clock',20)} ${mm[1]} Min.</button>`:''}${CK.i<st.length-1?`<button class="btn" data-act="cookStep" data-n="1">Weiter</button>`:`<button class="btn acc" data-act="cookClose">Fertig</button>`}</div>`}
const fmtT=s=>s<=0?'Fertig!':`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
let wakeLock=null;

/* ---------- import helpers ---------- */
async function readClipboardUrl(){try{const t=await navigator.clipboard.readText();return firstUrl(t)||(isUrl(t)?t.trim():'')}catch(e){return null}}
function openImport(t,url,auto){IMP={tab:t||'link',url:url||'',text:'',res:null,busy:false,err:''};openSheet(importSheet);if(auto&&url&&IMP.tab==='link'){if(hasAI())FORMS.impLink();else{IMP.err='Richte zuerst die KI ein (Einstellungen), dann tippe auf „Rezept erstellen“.';sheetRender()}}}
/* TikTok tells anyone the caption and cover picture of a public video (oEmbed) – may be blocked, then the AI searches */
/* coming back from Instagram/TikTok with a copied link: offer to turn it into a recipe (iOS asks before Matteo may read the clipboard) */
let clipT=0;
function showClip(){if(!$('#sheet').hidden||!$('#onb').hidden||!$('#cook').hidden)return;let b=$('#clip');if(!b){b=document.createElement('div');b.id='clip';b.setAttribute('role','region');b.setAttribute('aria-label','Rezept aus Link');document.body.appendChild(b)}
  b.innerHTML=`<span class="sp"><b>Rezept-Link kopiert?</b><small>Aus Instagram, TikTok oder YouTube</small></span><button class="btn sm acc" data-act="clipImport">${ic('paste',18)} Einfügen</button><button class="icon" data-act="clipNo" aria-label="Schließen">${ic('x',18)}</button>`;b.hidden=false;clearTimeout(clipT);clipT=setTimeout(hideClip,15000)}
function hideClip(){const b=$('#clip');if(b)b.hidden=true;clearTimeout(clipT)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.clipBar!==false)setTimeout(showClip,400)});
async function tiktokInfo(url){if(!/tiktok\.com/i.test(url||''))return null;try{const r=await tmo(fetch('https://www.tiktok.com/oembed?url='+encodeURIComponent(url)),6000);if(!r.ok)return null;const j=await r.json();return{cap:String(j.title||'').slice(0,3000),author:String(j.author_name||'TikTok').slice(0,60),img:okImg(j.thumbnail_url)?j.thumbnail_url:''}}catch(e){return null}}
const ytId=u=>(u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/)||[])[1];

/* ---------- actions ---------- */
const ACT={
  pxDel:()=>{S={...S,pexels:''};saveS();render();toast('Pexels entfernt')},
  phReset:()=>{const m={};for(const[k,v]of Object.entries(pics()))if(v.u&&!v.auto)m[k]=v;put('meta','pics',{map:m});PH_SEEN.clear();render();toast('Fotos werden neu gesucht')},
  phOpen:async()=>{const r=getR(DR.id);if(!r)return;DR.ph={list:[],busy:'free'};sheetRender();$('.phpick')?.scrollIntoView({block:'nearest'});
    try{DR.ph.list=await findPhotos(r)}catch(e){}if(DR.ph){DR.ph.busy=false;sheetRender()}},
  phWeb:async()=>{const r=getR(DR.id);if(!r||!DR.ph||!needAI())return;DR.ph.busy='web';sheetRender();
    try{const L=await srcWeb(r);const ok=await Promise.all(L.map(x=>loadsOk(x.u)));const good=L.filter((x,i)=>ok[i]&&!DR.ph.list.some(y=>y.u===x.u));if(DR.ph){DR.ph.list=[...good,...DR.ph.list];if(!good.length)toast('Auf den Rezeptseiten wurde kein Foto gefunden.')}}catch(e){toast(aiErr(e))}
    if(DR.ph){DR.ph.busy=false;sheetRender()}},
  phClose:()=>{DR.ph=null;sheetRender()},
  phPick:async a=>{const r=getR(DR.id),x=DR.ph?.list[+a.dataset.i];if(!r||!x)return;const meta={u:x.u,src:x.src,by:x.by,lic:x.lic,link:x.link};
    await delImg(r.id);if(r.own)put('recipes',r.id,{...D.recipes[r.id],imgUrl:''});setPhoto(r.id,meta);
    DR.ph=null;sheetRender();render();toast('Foto übernommen')},
  phNone:async()=>{const r=getR(DR.id);if(!r)return;await delImg(r.id);if(r.own)put('recipes',r.id,{...D.recipes[r.id],imgUrl:''});setPhoto(r.id,{off:1});DR.ph=null;sheetRender();render()},
  fab:()=>openSheet(fabSheet),
  addFoodNow:()=>{const h=new Date().getHours();ACT.addFood({dataset:{meal:h<11?'b':h<15?'l':h<18?'s':'d'}})},
  scanNow:()=>{ACT.addFoodNow();ACT.addTab({dataset:{t:'scan'}})},
  keySheet:()=>{A.keyErr='';openSheet(keySheet)},
  keyDel:()=>{S={...S,key:'',model:''};saveS();render();toast('Schlüssel entfernt')},
  dayShift:a=>{cur=addD(cur,+a.dataset.n);render()},dayToday:()=>{cur=today();render()},
  addFood:a=>{A={meal:a.dataset.meal,tab:'s',q:'',sel:null,res:null,busy:false,err:'',photo:null};openSheet(addSheet)},
  addTab:a=>{stopScan();A.tab=a.dataset.t;A.sel=null;A.err='';A.scanMsg='';if(['ai','ph'].includes(A.tab)&&!hasAI()){A.err='Für diese Funktion brauchst du den kostenlosen Gemini-Schlüssel (Einstellungen → KI).'}sheetRender();if(A.tab==='scan')startScan()},
  pickF:a=>{const f=FOODS.find(f=>f[0]===a.dataset.n);A.sel={type:'food',f,g:f[5]};sheetRender()},
  pickOff:a=>{const p=A.dres[+a.dataset.i];A.sel={type:'food',f:p.f,g:p.f[5],img:p.img};sheetRender()},
  pickR:a=>{A.sel={type:'r',r:getR(a.dataset.id),por:1};sheetRender()},
  pickRecent:a=>{const e=recent()[+a.dataset.i];if(!e)return;logEntry({n:e.n,amt:e.amt||'',kcal:e.kcal,p:e.p,c:e.c,f:e.f,rid:e.rid,img:e.img});closeSheet();toast(`${e.n} eingetragen`);render()},
  addBack:()=>{A.sel=null;sheetRender();if(A.tab==='scan')startScan()},
  amtSet:a=>{A.sel.g=+a.dataset.g;sheetRender()},
  porAdd:a=>{A.sel.por=Math.max(.5,A.sel.por+ +a.dataset.n);sheetRender()},
  addConfirm:()=>{const s=A.sel;if(s.type==='food'){const g=num($('#amt')?.value,s.g),k=g/100,f=s.f;logEntry({n:f[0],amt:`${deN(g)} g`,kcal:r0(f[1]*k),p:f[2]*k,c:f[3]*k,f:f[4]*k,img:s.img||''})}else{const r=s.r,k=s.por;logEntry({n:r.t,amt:`${deN(k,1)} Portion${k===1?'':'en'}`,kcal:r0(r.kcal*k),p:r.p*k,c:r.c*k,f:r.f*k,rid:r.id})}
    closeSheet();toast('Eingetragen');render()},
  resDel:a=>{A.res.items.splice(+a.dataset.i,1);sheetRender()},
  resAdd:()=>{for(const it of A.res.items)logEntry({...it,src:'ai'});const n=A.res.items.length;closeSheet();toast(`${n} ${n===1?'Eintrag':'Einträge'} hinzugefügt`);render()},
  eatPlanned:a=>{const r=getR(a.dataset.id);if(!r)return;setDay(cur,x=>x.log.push({id:uid(),meal:a.dataset.meal,n:r.t,amt:'1 Portion',kcal:r.kcal,p:r.p,c:r.c,f:r.f,rid:r.id,ts:Date.now()}));render()},
  delLog:a=>{const d=cur,before=D.days[d]?clone(D.days[d]):undefined;setDay(d,x=>{x.log=x.log.filter(e=>e.id!==a.dataset.id)});render();toast('Eintrag gelöscht',()=>put('days',d,before))},
  water:a=>{const i=+a.dataset.i;setDay(cur,x=>{const v=(i+1)*250;x.water=x.water===v?i*250:v});render()},
  waterAdd:a=>{setDay(cur,x=>{x.water=Math.max(0,x.water+ +a.dataset.n)});render()},
  fastToggle:()=>{const F=fastInfo();if(F.on){put('meta','fast',{start:null});toast(`Fasten beendet nach ${Math.floor(F.el)} Std. ${Math.floor((F.el%1)*60)} Min.`)}else put('meta','fast',{start:Date.now()});render()},
  delAct:a=>{setDay(cur,x=>{x.act=x.act.filter(e=>e.id!==a.dataset.id)});render()},
  wk:a=>{wkStart=addD(wkStart,+a.dataset.n);A.planMsg='';render()},wkNow:()=>{wkStart=monday(today());render()},
  pick:a=>{PK={d:a.dataset.d,m:a.dataset.m,q:'',all:false};openSheet(pickSheet)},
  pkPick:a=>{setDay(PK.d,x=>x.plan[PK.m].push(a.dataset.id));closeSheet();render()},
  unplan:a=>{setDay(a.dataset.d,x=>x.plan[a.dataset.m].splice(+a.dataset.i,1));render()},
  autoPlan:()=>{const before=Object.fromEntries(Array.from({length:7},(_,i)=>[addD(wkStart,i),clone(D.days[addD(wkStart,i)])]));const n=autoPlan();A.planMsg='';render();toast(n?`${n} Mahlzeiten eingeplant`:'Alle Plätze sind schon belegt',n?()=>{for(const[d,v]of Object.entries(before))put('days',d,v||undefined)}:null)},
  aiPlan:async()=>{if(!needAI())return;const p=prof(),T=targets(),dates=Array.from({length:7},(_,i)=>addD(wkStart,i));const pool=allR().filter(r=>r.kcal>0);
    const offers=activeOffers().slice(0,25).map(o=>o.item).join(', ');
    const prompt=`Du bist Ernährungsplaner. Plane 7 Tage (${dates.map(fmtD).join('; ')}) für eine Person. Tagesziel ${T.kcal} kcal (±10 %), Eiweiß mindestens ${T.p} g. Vorlieben: ${prefText(p)} Bevorzuge Rezepte, die zu den Vorlieben passen. Abwechslungsreich; Meal-Prep-Gerichte dürfen an zwei Tagen hintereinander vorkommen. Eigene und Lieblingsrezepte bevorzugen: ${[...favs(),...pool.filter(r=>r.own).map(r=>r.id)].join(', ')||'keine'}. Rezepte mit Zutaten im Angebot bevorzugen: ${offers||'keine Angebote bekannt'}. Snacks nur, wenn nötig.\nVerwende NUR IDs aus dieser Liste (id | Titel | Mahlzeiten b=Frühstück l=Mittag d=Abend s=Snack | kcal | Eiweiß | Tags):\n${pool.map(r=>`${r.id} | ${r.t} | ${r.m} | ${r.kcal} | ${r.p} | ${(r.tags||[]).join(',')}`).join('\n')}\nAntworte NUR mit JSON: {"days":[{"b":["id"],"l":["id"],"d":["id"],"s":[]}],"tipp":"ein kurzer Satz zum Plan"} mit genau 7 Einträgen.`;
    A.planBusy=true;A.planMsg='';render();
    try{const{v}=await gemJSON({parts:[txt(prompt)]});const ok=new Set(pool.map(r=>r.id));const ds=Array.isArray(v?.days)?v.days:[];if(!ds.length)throw{message:'Kein Plan erhalten'};
      const before=Object.fromEntries(dates.map(d=>[d,clone(D.days[d])]));
      dates.forEach((d,i)=>{const pl=ds[i]||{};setDay(d,x=>{for(const[k]of MEALS)x.plan[k]=(Array.isArray(pl[k])?pl[k]:[]).filter(id=>ok.has(id)).slice(0,2)})});
      A.planMsg=String(v.tipp||'Dein KI-Wochenplan ist fertig.').slice(0,240);toast('KI-Wochenplan erstellt',()=>{for(const[d,x]of Object.entries(before))put('days',d,x||undefined);A.planMsg=''})}
    catch(e){A.planMsg=aiErr(e)}A.planBusy=false;render()},
  clearWeek:()=>{const before={};for(let i=0;i<7;i++){const d=addD(wkStart,i);before[d]=clone(D.days[d]);setDay(d,x=>{x.plan=blankPlan()})}render();toast('Woche geleert',()=>{for(const[d,v]of Object.entries(before))put('days',d,v||undefined)})},
  planToList:()=>{const items=aggregate();if(!items.length){toast('Im Wochenplan sind noch keine Rezepte.');return}
    const before=clone(D.list);for(const[id,v]of Object.entries(D.list))if(v.src==='plan'&&!v.done)put('list',id,undefined);
    for(const e of items){const id='p-'+slug(e.n+'-'+e.u);if(D.list[id]?.done)continue;const q=e.q?fmtQ(e.q,e.u):e.txt;put('list',id,{n:e.n,q,cat:e.c,done:false,src:'plan',ts:Date.now(),rem:before[id]&&before[id].q===q?before[id].rem:0})}
    toast(`${items.length} Zutaten auf der Einkaufsliste`,()=>{for(const id of Object.keys(D.list))if(!(id in before))put('list',id,undefined);for(const[id,v]of Object.entries(before))put('list',id,v)});
    if(route!=='einkauf')location.hash='einkauf';else render()},
  tick:a=>{const id=a.dataset.id,v=D.list[id];if(!v)return;put('list',id,{...v,done:!v.done});render()},
  delItem:a=>{const id=a.dataset.id,v=D.list[id];put('list',id,undefined);render();toast(`${v?.n||'Artikel'} gelöscht`,()=>put('list',id,v))},
  clearDone:()=>{const gone=Object.entries(D.list).filter(([,v])=>v.done);for(const[id]of gone)put('list',id,undefined);render();toast(`${gone.length} erledigte gelöscht`,()=>{for(const[id,v]of gone)put('list',id,v)})},
  copyList:async()=>{const L=listItems().filter(i=>!i.done);const t=CATS.map(c=>{const its=L.filter(i=>(CATS.includes(i.cat)?i.cat:'Sonstiges')===c);return its.length?`${c}:\n`+its.map(i=>`- ${i.n}${i.q?' ('+i.q+')':''}`).join('\n'):''}).filter(Boolean).join('\n\n')||'Einkaufsliste ist leer';
    try{if(navigator.share){await navigator.share({title:'Einkaufsliste',text:t});return}}catch(e){if(e?.name==='AbortError')return}
    try{await navigator.clipboard.writeText(t);toast('Liste kopiert')}catch(e){toast('Teilen ist hier nicht möglich.')}},
  rt:a=>{RT=a.dataset.t;render();if(RT==='ex')loadCatalog()},
  catCat:a=>{CAT.cat=a.dataset.k;CAT.n=30;render();spSearch(CAT.q)},catArea:a=>{CAT.area=a.dataset.k;CAT.n=30;render();if(CAT.area!=='__de')spSearch(CAT.q)},catFit:()=>{CAT.fit=!CAT.fit;CAT.n=30;render();spSearch(CAT.q)},catMore:()=>{CAT.n+=30;render()},catRetry:()=>{CAT.err='';WB.err='';DJ.err='';SP.err='';loadCatalog()},
  webGo:()=>webSearch(CAT.q),
  goSpoon:()=>{setTimeout(()=>{const c=$('#spCard');if(c){c.open=true;c.scrollIntoView({block:'start'})}},80)},
  spDel:()=>{S={...S,spoon:''};saveS();SP={res:{},busy:'',err:'',list:[]};ITEMS=null;render();toast('Spoonacular entfernt')},
  nutAI:async()=>{const r=getR(DR.id);if(!r||!needAI())return;DR.nb=true;sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Berechne realistisch die Nährwerte pro Portion für „${r.t}“. Zutaten pro Portion: ${(r.ing||[]).map(i=>(i[1]!=null&&i[1]!==''?fmtQ(num(i[1]),i[2])+' ':(i[4]?i[4]+' ':''))+i[0]).join('; ')}. Nutze übliche Nährwerttabellen. Antworte NUR mit JSON: {"kcal":0,"p":0,"c":0,"f":0}`)],temp:.2});
      const n={kcal:r0(num(v?.kcal)),p:r0(num(v?.p)),c:r0(num(v?.c)),f:r0(num(v?.f))};if(!(n.kcal>0))throw{message:'Keine Werte erhalten'};
      if(TMP[r.id])TMP[r.id]={...TMP[r.id],...n,est:0};else if(D.recipes[r.id])put('recipes',r.id,{...D.recipes[r.id],...n,est:0});else{const{own,...c}=r;put('recipes',r.id,{...c,...n,est:0})}
      toast('Nährwerte berechnet');render()}catch(e){toast(aiErr(e))}DR.nb=false;sheetRender()},
  calRem:a=>giveICS('matteo-erinnerungen.ics',remICS(),a.dataset.how),
  calPlan:a=>{const t=planICS();if(!t){toast('Für die nächsten 7 Tage ist noch nichts geplant.');return}giveICS('matteo-wochenplan.ics',t,a.dataset.how)},
  clipImport:async()=>{hideClip();const u=await readClipboardUrl();if(u){openImport('link',u,true);return}openImport('link');IMP.err=u===null?'':'In der Zwischenablage ist kein Link. Kopiere in Instagram oder TikTok zuerst den Link (Teilen → Link kopieren).';sheetRender();setTimeout(()=>$('#impU')?.focus(),60)},
  clipNo:()=>hideClip(),
  openC:a=>{const it=allItems().find(x=>x.k===a.dataset.k)||WEB.list.find(x=>x.k===a.dataset.k);if(!it)return;if(!['mdb','wb'].includes(it.src)){const sv=savedItem(it)?.id||MDT[it.k];if(sv&&(D.recipes[sv]||TMP[sv])){DR={id:sv,por:Math.max(1,prof().people),busy:false,err:''};openSheet(recipeSheet,true);return}openExt(it);return}if(it.src==='mdb'){ACT.openM({dataset:{id:it.m.idMeal}});return}
    const done=savedItem(it)?.id||MDT[it.k];if(done&&(D.recipes[done]||TMP[done])){DR={id:done,por:Math.max(1,prof().people),busy:false,err:''};openSheet(recipeSheet,true);return}openWB(it)},
  rf:a=>{RF=a.dataset.k;render()},
  exRandom:async()=>{try{const j=await fetch(MDB+'random.php').then(r=>r.json());const m=j.meals?.[0];if(m){mcache['lookup.php?i='+m.idMeal]={meals:[m]};ACT.openM({dataset:{id:m.idMeal}})}}catch(e){toast('Rezept-Datenbank nicht erreichbar')}},
  openM:async a=>{const id=a.dataset.id;const done=savedMeal(id)?.id||MDT[id];if(done&&(D.recipes[done]||TMP[done])){DR={id:done,por:Math.max(1,prof().people),busy:false,err:''};openSheet(recipeSheet,true);return}
    MD={id,m:(CAT.list||[]).find(m=>m.idMeal===id)||null,busy:false,err:''};openSheet(mealSheet,true);
    if(!MD.m){try{const j=await mdb('lookup.php?i='+encodeURIComponent(id));MD.m=j.meals?.[0]||null;if(!MD.m)MD.err='Rezept nicht gefunden'}catch(e){MD.err=e?.message||'Fehler'}sheetRender()}
    if(MD.m&&hasAI())ACT.mTranslate();else if(MD.m){const r={...mRaw(MD.m),tmp:1};TMP[r.id]=r;MDT[id]=r.id;DR={id:r.id,por:Math.max(1,prof().people),busy:false,err:''};sheetFn=recipeSheet;sheetRender()}},
  mTranslate:async()=>{const m=MD.m;if(!m||MD.busy)return;if(!needAI())return;MD.busy=true;MD.err='';sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Übersetze und strukturiere dieses englische Rezept (Original meist für 4 Portionen, falls nicht anders angegeben). Rechne Cups, Ounces, Pounds usw. in Gramm/ml um. Titel auf Deutsch${D.meta.mdbDe?.map?.[m.idMeal]?` (verwende „${D.meta.mdbDe.map[m.idMeal]}“)`:''}, bekannte Gerichtnamen beibehalten.\nTitel: ${m.strMeal}\nKategorie: ${m.strCategory} / ${m.strArea}\nZutaten: ${mealIng(m).map(([n,q])=>q+' '+n).join('; ')}\nZubereitung: ${m.strInstructions}\n${RJSON}`)]});
      if(MD.m!==m||sheetFn!==mealSheet)return;if(!v?.t||!Array.isArray(v.ing)||!v.ing.length)throw{message:'Die KI hat kein vollständiges Rezept geliefert – tipp nochmal auf „Auf Deutsch & in Gramm“.'};const r=normR(v,{mdb:m.idMeal,src:'TheMealDB',imgUrl:m.strMealThumb});
      TMP[r.id]=r;MDT[m.idMeal]=r.id;MD.busy=false;DR={id:r.id,por:Math.max(1,prof().people),busy:false,err:''};sheetFn=recipeSheet;sheetRender();$('.panel').scrollTop=0}
    catch(e){MD.busy=false;MD.err=aiErr(e);sheetRender()}},
  tmpSave:()=>{const r=TMP[DR.id];if(!r)return;const{tmp,...clean}=r;put('recipes',r.id,{...clean,created:Date.now()});delete TMP[r.id];sheetRender();render();toast('In „Meine Rezepte“ gespeichert')},
  mSave:async()=>{if(!needAI())return;const m=MD.m;MD.busy=true;MD.err='';sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Übersetze und strukturiere dieses englische Rezept (Original meist für 4 Portionen, falls nicht anders angegeben). Rechne Cups, Ounces, Pounds usw. in Gramm/ml um. Titel auf Deutsch, aber bekannte Gerichtnamen beibehalten.\nTitel: ${m.strMeal}\nKategorie: ${m.strCategory} / ${m.strArea}\nZutaten: ${mealIng(m).map(([n,q])=>q+' '+n).join('; ')}\nZubereitung: ${m.strInstructions}\n${RJSON}`)]});
      const r=normR(v,{mdb:m.idMeal,src:'TheMealDB',imgUrl:m.strMealThumb});await finishImport(r);MD.busy=false;closeSheet();RT='mine';RF='alle';render();DR={id:r.id,por:prof().people};openSheet(recipeSheet,true);toast('Rezept übernommen')}
    catch(e){MD.err=aiErr(e);MD.busy=false;sheetRender()}},
  mSaveRaw:async()=>{const m=MD.m;const r=mRaw(m);
    await finishImport(r);closeSheet();RT='mine';render();DR={id:r.id,por:4};openSheet(recipeSheet,true);toast('Rezept übernommen')},
  openR:a=>{DR={id:a.dataset.id,por:Math.max(1,prof().people),busy:false,err:''};openSheet(recipeSheet,true)},
  dpor:a=>{DR.por=Math.max(1,Math.min(30,DR.por+ +a.dataset.n));sheetRender()},
  fav:()=>{const f=new Set(favs());f.has(DR.id)?f.delete(DR.id):f.add(DR.id);put('meta','favs',{ids:[...f]});sheetRender();render()},
  rToList:()=>{const r=getR(DR.id);for(const i of r.ing||[]){const[n,q,u,c]=i;put('list','m-'+slug(n)+'-'+uid().slice(-4),{n,q:q==null||q===''?(i[4]||''):fmtQ(num(q)*DR.por,u),cat:c,done:false,src:'r',ts:Date.now()})}toast(`${(r.ing||[]).length} Zutaten für ${DR.por} ${DR.por===1?'Person':'Personen'} auf der Liste`)},

  rPlan:()=>{const d=$('#dpD').value,m=$('#dpM').value;DR.planD=d;DR.planM=m;setDay(d,x=>x.plan[m].push(DR.id));toast(`Eingeplant: ${d===today()?'heute':fmtD(d)}, ${ML[m]}`);render()},
  rEat:()=>{const r=getR(DR.id),m=$('#dpM').value;setDay(today(),x=>x.log.push({id:uid(),meal:m,n:r.t,amt:'1 Portion',kcal:r.kcal,p:r.p,c:r.c,f:r.f,rid:r.id,ts:Date.now()}));closeSheet();toast(`${r.t} eingetragen`);cur=today();if(route!=='heute')location.hash='heute';else render()},
  rEdit:()=>{IMP={tab:'manual',edit:DR.id,res:null,busy:false,err:''};openSheet(importSheet)},
  delR:()=>{const id=DR.id;closeSheet();if(D.recipes[id]){const v=D.recipes[id];put('recipes',id,undefined);render();toast('Rezept gelöscht',()=>put('recipes',id,v))}else{const h=new Set(hidden());h.add(id);put('meta','hidden',{ids:[...h]});render();toast('Startrezept ausgeblendet',()=>{h.delete(id);put('meta','hidden',{ids:[...h]})})}},
  variant:async a=>{if(!needAI())return;const r=getR(DR.id);DR.busy=true;DR.err='';sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Schreibe dieses Rezept um, sodass es ${a.dataset.v} ist. Gib ihm einen passenden neuen Titel. Ausgangsrezept (Mengen für 1 Portion): ${JSON.stringify({t:r.t,ing:r.ing,st:r.st,kcal:r.kcal,p:r.p})}\n${RJSON}`)]});
      const nr=normR(v,{src:`KI-Variante von „${r.t}“`,srv:1});put('recipes',nr.id,nr);DR={id:nr.id,por:DR.por,busy:false,err:''};toast('Neue Variante gespeichert');render()}
    catch(e){DR.err=aiErr(e);DR.busy=false}sheetRender()},
  cook:async()=>{CK={i:0,t:null,left:0,iv:0};$('#cook').hidden=false;cookRender();try{wakeLock=await navigator.wakeLock?.request('screen')}catch(e){}},
  cookStep:a=>{CK.i+= +a.dataset.n;clearInterval(CK.iv);CK.t=null;cookRender()},
  cookTimer:a=>{CK.left=+a.dataset.m*60;CK.t=Date.now()+CK.left*1000;clearInterval(CK.iv);CK.iv=setInterval(()=>{CK.left=Math.max(0,Math.round((CK.t-Date.now())/1000));const e=$('#ckT');if(e)e.textContent=fmtT(CK.left);if(CK.left<=0){clearInterval(CK.iv);try{navigator.vibrate?.([300,150,300])}catch(x){}}},500);cookRender()},
  cookClose:()=>{clearInterval(CK.iv);$('#cook').hidden=true;$('#cook').innerHTML='';try{wakeLock?.release()}catch(e){}wakeLock=null},
  import:a=>{const t=a.dataset.t;IMP={tab:t,url:'',text:'',res:null,busy:false,err:''};openSheet(importSheet)},
  impTab:a=>{IMP.tab=a.dataset.t;IMP.err='';IMP.res=null;IMP.frame=null;IMP.frameUrl='';sheetRender()},
  hlpGo:()=>{closeSheet();location.hash='einstellungen';setTimeout(()=>{const b=$('#hlpBox');b&&b.scrollIntoView({behavior:'smooth',block:'start'})},350)},
  hlpCopy:()=>{const done=()=>toast('Code kopiert – jetzt bei Cloudflare einfügen');const fail=()=>toast('Kopieren ging nicht – öffne „hier zum Ansehen“ und kopiere ihn dort');
    try{if(HLP_CODE)navigator.clipboard.writeText(HLP_CODE).then(done,fail);else navigator.clipboard.write([new ClipboardItem({'text/plain':fetch('helfer/worker.js').then(r=>r.text()).then(t=>{HLP_CODE=t;return new Blob([t],{type:'text/plain'})})})]).then(done,fail)}catch(e){fail()}},
  hlpTest:async()=>{const i=await refreshHelper(true);render();if(!i)return toast('Helfer antwortet nicht. Ist die Adresse richtig?');toast(i.v<2?'Helfer läuft – aber bitte den neuen Code einfügen':i.ai?(i.codeOk?'Helfer und geteilte KI bereit':'Helfer bereit – jetzt den Zugangscode eintragen'):'Helfer antwortet – alles bereit')},
  invShare:async()=>{const u=inviteUrl();try{if(navigator.share){await navigator.share({title:'Matteo – Essensplaner',text:'Probier mal Matteo, meinen Essensplaner mit KI:',url:u});return}}catch(e){if(e?.name==='AbortError')return}ACT.invCopy()},
  invCopy:()=>{navigator.clipboard?.writeText(inviteUrl()).then(()=>toast('Einladungslink kopiert'),()=>toast('Kopieren ging nicht – halte das Feld gedrückt'))},
  keyCopy:()=>{navigator.clipboard?.writeText(S.key).then(()=>toast('Schlüssel kopiert – bei Cloudflare als Wert einfügen'),()=>toast('Kopieren ging nicht'))},
  hlpDel:()=>{S={...S,helper:'',hlpAI:false,hlpInfo:null,hlpCode:''};saveS();toast('Helfer getrennt');render()},
  pasteLink:async()=>{const u=await readClipboardUrl();if(u===null){IMP.err='Kein Zugriff auf die Zwischenablage – halte im Feld gedrückt und wähle „Einfügen“.'}else if(!u){IMP.err='In der Zwischenablage ist kein Link.'}else{IMP.url=u;IMP.err=''}sheetRender()},
  impSave:async()=>{const r=IMP.res;await finishImport(r);closeSheet();RT='mine';RF='alle';render();DR={id:r.id,por:Math.max(1,prof().people)};openSheet(recipeSheet,true);toast('Rezept gespeichert')},
  impDiscard:()=>{IMP.res=null;sheetRender()},
  clipPaste:async()=>{$('#clip').hidden=true;const u=await readClipboardUrl();if(!u){toast(u===null?'Kein Zugriff auf die Zwischenablage.':'In der Zwischenablage ist kein Link.');return}location.hash='rezepte';RT='mine';openImport('link',u,true)},
  clipHide:()=>{$('#clip').hidden=true},
  store:a=>{const p=prof(),s=a.dataset.s,st=new Set(p.stores);st.has(s)?st.delete(s):st.add(s);put('profile','me',{...p,stores:[...st]});render()},
  findOffers:async()=>{if(!needAI())return;const p=prof();if(!p.stores.length){OFS.err='Wähle zuerst mindestens einen Markt.';render();return}
    const focus=listItems().filter(i=>!i.done).map(i=>i.n).slice(0,25).join(', ');
    OFS={busy:'web',err:'',sources:[],note:''};render();
    try{const r=await gem({parts:[txt(`Heute ist ${fmtD(today())} ${new Date().getFullYear()}. Suche mit der Google-Suche nach den aktuellen Wochenangeboten (Prospekt dieser Woche) für Lebensmittel bei diesen Supermärkten in ${LAND[p.land]||'Deutschland'}: ${p.stores.join(', ')}. ${focus?`Achte besonders auf diese Artikel: ${focus}. Ergänze weitere gute Lebensmittel-Angebote.`:'Konzentriere dich auf Obst, Gemüse, Fleisch, Fisch, Milchprodukte und Grundnahrungsmittel.'} Liste nur Angebote, die du in den Quellen wirklich gefunden hast – erfinde nichts. Antworte NUR mit JSON: {"offers":[{"store":"Marktname","item":"Artikel mit Packungsgröße","price":"1,99 €","old":"2,79 €","until":"YYYY-MM-DD"}],"hinweis":"ein Satz, für welchen Zeitraum die Angebote gelten"}. old und until dürfen null sein. Höchstens 30 Angebote.`)],tools:[{google_search:{}}]});
      const v=parseJSON(r.text);let n=0;
      for(const o of(Array.isArray(v?.offers)?v.offers:[]).slice(0,40)){if(!o||!o.item)continue;put('offers','w'+uid(),{store:String(o.store||'').slice(0,40),item:String(o.item).slice(0,100),price:String(o.price||'').slice(0,20),old:o.old?String(o.old).slice(0,20):'',until:/^\d{4}-\d{2}-\d{2}$/.test(o.until||'')?o.until:'',src:'web',found:today()});n++}
      OFS={busy:false,err:n?'':'Keine Angebote gefunden – versuch es später noch einmal oder mit anderen Märkten.',sources:r.sources||[],note:(v?.hinweis?String(v.hinweis).slice(0,240)+' ':'')+(n?`${n} Angebote gespeichert.`:'')}}
    catch(e){OFS={busy:false,err:aiErr(e),sources:[],note:''}}render()},
  offerForm:()=>openSheet(()=>`<h2>Angebot eintragen</h2><form data-form="offer" class="fgrid" style="margin-top:12px"><label>Markt<select id="oS">${(STORES[prof().land]||STORES.DE).map(s=>opt(s,prof().stores[0],s)).join('')}</select></label><label class="full-col">Artikel<input id="oI" required placeholder="z. B. Hähnchenbrustfilet 1 kg" autofocus></label><label>Preis<input id="oP" placeholder="6,99 €"></label><label>Statt<input id="oO" placeholder="9,49 €"></label><label>Gültig bis<input id="oU" type="date"></label><button class="btn full-col">Speichern</button></form>`),
  delOffer:a=>{const id=a.dataset.id,v=D.offers[id];put('offers',id,undefined);render();toast('Angebot gelöscht',()=>put('offers',id,v))},
  clearOffers:()=>{let n=0;for(const[id,o]of Object.entries(D.offers))if(!offerActive(o)){put('offers',id,undefined);n++}render();toast(n?`${n} abgelaufene gelöscht`:'Keine abgelaufenen Angebote')},
  ask:a=>sendCoach(a.dataset.q),
  clearChat:()=>{chat=[];saveChat();render()},
  exportData:async()=>{toast('Sicherung wird erstellt …');const imgs={};const all=await idb.all('img').catch(()=>({}));for(const[k,b]of Object.entries(all)){try{imgs[k]=(b.type||'image/jpeg')+';'+await toB64(b)}catch(e){}}
    const blob=new Blob([JSON.stringify({app:'matteo',v:2,date:new Date().toISOString(),data:D,images:imgs})],{type:'application/json'});const name=`matteo-sicherung-${today()}.json`;const file=new File([blob],name,{type:'application/json'});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Matteo-Sicherung'});return}}catch(e){if(e?.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)},
  wipe:async()=>{if(!A.wipeArm){A.wipeArm=true;render();setTimeout(()=>{A.wipeArm=false;render()},5000);return}A.wipeArm=false;D={profile:{},days:{},recipes:{},list:{},offers:{},meta:{}};persist();await idb.clear('img').catch(()=>{});for(const k in IMG){URL.revokeObjectURL(IMG[k]);delete IMG[k]}chat=[];saveChat();render();toast('Alle Daten gelöscht')},
  closeSheet:()=>closeSheet()
};

/* ---------- forms ---------- */
const FORMS={
  hlpCode:async()=>{const c=$('#hlpCodeIn').value.trim();S={...S,hlpCode:c};await saveS();const i=await refreshHelper(true);render();toast(i?.codeOk?'Zugangscode stimmt – Einladungslink ist bereit':'Der Zugangscode stimmt nicht mit Cloudflare überein')},
  helper:async()=>{const u=hlpUrl($('#hlpIn').value);if(!u)return;const b=$('[data-form=helper] button');if(b){b.disabled=true;b.innerHTML='<i class="spin"></i>'}
    try{const r=await tmo(fetch(u+'/ping'),12000);const j=await r.json().catch(()=>null);
      if(j?.name!=='matteo-helfer')throw{message:'Unter dieser Adresse läuft nicht der Matteo-Helfer. Hast du den Code eingefügt und auf „Bereitstellen“ getippt?'};
      S={...S,helper:u};await saveS();await refreshHelper(true);toast('Helfer verbunden');render()}
    catch(e){toast(e?.message||'Helfer nicht erreichbar – prüfe die Adresse (endet auf .workers.dev).');if(b){b.disabled=false;b.textContent='Verbinden'}}},
  spoon:async()=>{const k=$('#spIn').value.trim();if(!k||k.startsWith('••'))return;try{const r=await tmo(fetch(SPA+'/recipes/complexSearch?number=1&query=pasta&apiKey='+encodeURIComponent(k)),15000);if(r.status===401)throw new Error('Schlüssel ungültig');if(r.status===402)throw new Error('Tageslimit schon erreicht');if(!r.ok)throw new Error('Fehler '+r.status);S={...S,spoon:k};await saveS();SP={res:{},busy:'',err:'',list:[]};toast('Spoonacular verbunden – tausende Rezepte mehr');spSearch('');render()}catch(e){toast('Spoonacular: '+(e.message||'nicht erreichbar'))}},
  calSave:()=>{const g=id=>$('#'+id);const c={meals:g('cMeals').checked,water:g('cWater').checked,weigh:g('cWeigh').checked,week:g('cWeek').checked,tB:g('cTB').value||'08:00',tL:g('cTL').value||'12:30',tD:g('cTD').value||'18:30'};S={...S,cal:c};saveS();toast('Gespeichert')},
  pexels:async()=>{const k=$('#pxIn').value.trim();if(!k||k.startsWith('••'))return;try{const r=await fetch('https://api.pexels.com/v1/search?query=salad&per_page=1',{headers:{Authorization:k}});if(!r.ok)throw new Error('Schlüssel ungültig ('+r.status+')');S={...S,pexels:k};await saveS();toast('Pexels verbunden');ACT.phReset()}catch(e){toast('Pexels: '+(e.message||'nicht erreichbar'))}},
  key:async()=>{const k=$('#keyIn').value.trim();if(!k)return;A.keyBusy=true;A.keyErr='';sheetRender();
    try{const model=await pickModel(k);S={...S,key:k,model};await saveS();A.keyBusy=false;setTimeout(()=>CAT.list&&translateTitles(),0);closeSheet();render();toast(`KI eingerichtet (${model})`)}catch(e){A.keyBusy=false;A.keyErr=e?.message||'Schlüssel konnte nicht geprüft werden';sheetRender()}},
  act:()=>{const a=ACTS[+$('#actType').value],min=Math.max(1,num($('#actMin').value,30));const kcal=r0(a[1]*prof().w*min/60);setDay(cur,x=>x.act.push({id:uid(),n:a[0],min,kcal}));toast(`${a[0]}: ${kcal} kcal`);render()},
  manual:()=>{logEntry({n:$('#mN').value.trim()||'Eintrag',amt:$('#mA').value.trim(),kcal:r0(num($('#mK').value)),p:num($('#mP').value),c:num($('#mC').value),f:num($('#mF').value)});closeSheet();toast('Eingetragen');render()},
  offSearch:async()=>{const q=$('#offQ').value.trim();if(!q)return;A.dq=q;A.busy=true;A.err='';sheetRender();try{A.dres=await offSearch(q)}catch(e){A.err=e?.message||'Fehler';A.dres=null}A.busy=false;sheetRender()},
  aiFood:async()=>{if(!needAI())return;const t=$('#aiTxt').value.trim();if(!t)return;A.busy=true;A.err='';A.res=null;sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Schätze die Nährwerte dieser Mahlzeit, aufgeteilt in einzelne Lebensmittel: "${t}". ${FOODJSON}`)]});A.res={items:cleanItems(v),hint:String(v?.hint||'').slice(0,200)}}catch(e){A.err=aiErr(e)}A.busy=false;sheetRender()},
  photoFood:async()=>{if(!needAI()||!A.photo)return;A.busy=true;A.err='';A.res=null;sheetRender();
    try{const img=await shrink(A.photo);const note=$('#phNote')?.value.trim();const{v}=await gemJSON({parts:[{inline_data:{mime_type:'image/jpeg',data:await toB64(img)}},txt(`Auf dem Foto ist eine Mahlzeit. Erkenne die einzelnen Lebensmittel, schätze die Portionsgrößen und die Nährwerte.${note?' Zusatzinfo: '+note:''} ${FOODJSON}`)]});A.res={items:cleanItems(v),hint:String(v?.hint||'').slice(0,200)}}catch(e){A.err=aiErr(e)}A.busy=false;sheetRender()},
  impLink:async()=>{if(!needAI())return;const u=($('#impU')?.value||IMP.url||'').trim();let t=($('#impT')?.value||IMP.text||'').trim();IMP.url=u;IMP.text=t;
    const url=firstUrl(u)||firstUrl(t);if(!url&&!t){IMP.err='Bitte einen Link oder Text einfügen.';sheetRender();return}
    IMP.busy=true;IMP.err='';IMP.hlpErr='';IMP.frame=null;IMP.thumb='';IMP.step='Lese Rezept …';sheetRender();
    try{let r;const yt=url&&ytId(url);
      if(!yt&&url&&S.helper&&isSocial(url))r=await viaHelper(url,t);
      if(r){}
      else if(yt){IMP.step='KI sieht sich das YouTube-Video an …';sheetRender();r=await gem({parts:[{file_data:{file_uri:`https://www.youtube.com/watch?v=${yt}`}},txt(`Das ist ein Kochvideo. Sieh dir Bild und Ton genau an und schreibe das vollständige Rezept auf.${t?' Beschreibung des Videos: '+t.slice(0,4000):''} img = null. ${RJSON}`)],json:true})}
      else{const oe=await tiktokInfo(url);if(oe){IMP.thumb=oe.img;if(oe.cap&&!t.includes(oe.cap.slice(0,40)))t=(t?t+'\n':'')+'Caption von '+oe.author+': '+oe.cap}
      r=await gem({parts:[txt(`${url?`Öffne diesen Link zu einem Rezept-Beitrag (Instagram, TikTok, Pinterest oder Webseite): ${url}\nLies Titel, Beschreibung/Caption, Untertitel und angepinnte Kommentare des Erstellers. Wenn die Seite nicht lesbar ist, nutze die Google-Suche, um genau diesen Beitrag bzw. das Rezept des Erstellers zu finden.`:''}${t?`\nText aus dem Beitrag:\n---\n${t.slice(0,6000)}\n---`:''}\nErstelle daraus das Rezept. Fehlen Mengen, schätze sie realistisch und sag das in note. img = URL des Vorschaubildes (og:image) des Beitrags, falls bekannt, sonst null. ${RJSON}`)],tools:url?[{url_context:{}},{google_search:{}}]:undefined,json:!url});}
      const v=parseJSON(r.text);if(!v?.t||!Array.isArray(v.ing)||!v.ing.length)throw{message:(IMP.hlpErr?IMP.hlpErr+' ':'')+'In dem Beitrag war kein Rezept zu finden. Kopiere die Beschreibung des Posts ins Feld „Beschreibung“ oder nutze den Tab „Video“.'};
      IMP.res=normR(v,{url:/^https:\/\//.test(url)?url.slice(0,500):'',src:url?'':'Aus Text'});if(!IMP.res.imgUrl&&IMP.thumb)IMP.res.imgUrl=IMP.thumb;else if(IMP.res.imgUrl&&!(await loadsOk(IMP.res.imgUrl)))IMP.res.imgUrl=IMP.thumb||'';IMP.conf=v?.confidence;IMP.note=String(v?.note||'').slice(0,240)}
    catch(e){IMP.err=aiErr(e)}IMP.busy=false;
    /* straight into the cookbook: save and open it, the people stepper is right there */
    if(IMP.res&&!IMP.err&&S.impAuto!==false){const low=IMP.conf==='niedrig';await ACT.impSave();if(low)toast('Gespeichert – aber unsicher: bitte kurz prüfen');return}
    sheetRender()},
  impVideo:async()=>{if(!needAI()||!IMP.video)return;const t=($('#impT')?.value||'').trim();IMP.text=t;IMP.busy=true;IMP.err='';sheetRender();
    try{IMP.step='Titelbild wird aus dem Video genommen …';sheetRender();IMP.frame=await videoFrame(IMP.video);if(IMP.frame)IMP.frameUrl=URL.createObjectURL(IMP.frame);
      const vp=await videoPart(IMP.video,s=>{IMP.step=s;sheetRender()});IMP.step='KI sieht sich das Video an …';sheetRender();
      const r=await gem({parts:[vp,txt(`Das ist ein Kochvideo (z. B. von Instagram oder TikTok). Sieh dir Bild UND Ton genau an: welche Zutaten werden gezeigt, eingeblendet oder gesagt, in welchen Mengen, und in welchen Schritten wird gekocht? Schreibe das vollständige Rezept auf. Fehlende Mengen realistisch schätzen und in note erwähnen.${t?' Beschreibung des Posts: '+t.slice(0,4000):''} img = null. ${RJSON}`)],json:true});
      const v=parseJSON(r.text);const url=firstUrl(t);IMP.res=normR(v,{vid:1,url:/^https:\/\//.test(url)?url:'',src:'Aus Video erstellt'});IMP.conf=v?.confidence;IMP.note=String(v?.note||'').slice(0,240)}
    catch(e){IMP.err=aiErr(e)}IMP.busy=false;sheetRender()},
  impPhoto:async()=>{if(!needAI()||!IMP.photo)return;IMP.busy=true;IMP.err='';sheetRender();
    try{const img=await shrink(IMP.photo,1600);const{v}=await gemJSON({parts:[{inline_data:{mime_type:'image/jpeg',data:await toB64(img)}},txt(`Auf dem Foto ist entweder ein fertiges Gericht oder eine Rezeptseite (Kochbuch, Screenshot). Ist es eine Rezeptseite, übernimm das Rezept daraus. Ist es ein Gericht, erkenne es und schreibe ein passendes Rezept. img = null. ${RJSON}`)]});IMP.res=normR(v,{src:'Aus Foto erstellt'});IMP.conf=v?.confidence;IMP.note=String(v?.note||'').slice(0,240)}catch(e){IMP.err=aiErr(e)}IMP.busy=false;sheetRender()},
  impFridge:async()=>{if(!needAI())return;const t=$('#impF').value.trim();if(!t)return;const p=prof(),T=targets();IMP.busy=true;IMP.err='';sheetRender();
    try{const{v}=await gemJSON({parts:[txt(`Ich habe diese Zutaten zu Hause: ${t}. Grundzutaten wie Salz, Pfeffer, Öl, Gewürze, Zwiebeln und Knoblauch sind vorhanden. Schlage EIN leckeres, alltagstaugliches Rezept für ${p.people} Personen vor, das möglichst viele davon verwendet. Vorlieben: ${prefText(p)} Ziel ca. ${r0(T.kcal*.33)} kcal pro Portion. img = null. ${RJSON}`)]});IMP.res=normR(v,{src:'Aus Kühlschrank-Zutaten'});IMP.conf='';IMP.note=''}catch(e){IMP.err=aiErr(e)}IMP.busy=false;sheetRender()},
  impManual:async()=>{const t=$('#imN').value.trim();if(!t)return;const srv=Math.max(1,r0(num($('#imSrv').value,1)));
    const tags=[...document.querySelectorAll('input[name=imTag]:checked')].map(x=>x.value);
    const old=IMP.edit?D.recipes[IMP.edit]:null;
    const r={...(old||{}),id:old?.id||'u'+uid(),t:t.slice(0,90),m:$('#imM').value,time:r0(num($('#imTime').value,20)),srv,tags,ing:parseIngLines($('#imI').value,srv),st:$('#imS').value.split('\n').map(x=>x.trim()).filter(Boolean),kcal:r0(num($('#imK').value)),p:r0(num($('#imP').value)),c:r0(num($('#imC').value)),f:r0(num($('#imFt').value)),kind:old?.kind||'plate',col:old?.col||[],created:old?.created||Date.now(),src:old?.src||'Eigenes Rezept'};
    if(!r.kcal&&hasAI()&&r.ing.length){IMP.busy=true;sheetRender();try{const{v}=await gemJSON({parts:[txt(`Schätze realistisch die Nährwerte pro Portion für dieses Rezept (${srv} Portionen): ${t}. Zutaten insgesamt: ${$('#imI').value.replace(/\n/g,'; ')}. Antworte NUR mit JSON: {"kcal":0,"p":0,"c":0,"f":0,"col":["#hex","#hex","#hex"],"kind":"plate"}`)]});r.kcal=r0(num(v.kcal));r.p=r0(num(v.p));r.c=r0(num(v.c));r.f=r0(num(v.f));if(Array.isArray(v.col))r.col=v.col.filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,4);if(['bowl','plate','glass'].includes(v.kind))r.kind=v.kind}catch(e){toast('Nährwerte konnten nicht geschätzt werden.')}IMP.busy=false}
    if(!r.kcal){const e=withNut(r);Object.assign(r,e)}
    if(IMP.photo)await setImg(r.id,await shrink(IMP.photo));
    put('recipes',r.id,r);closeSheet();RT='mine';render();DR={id:r.id,por:srv};openSheet(recipeSheet,true);toast(old?'Rezept aktualisiert':'Rezept gespeichert')},
  addItem:()=>{const t=$('#newItem').value.trim();if(!t)return;const m=t.match(/^([\d.,]+\s*(?:kg|g|ml|l|Stück|Stk|Packungen?|Pck|Dosen?|Flaschen?|Bund|Becher|x)?)\s+(.+)$/i);const n=m?m[2]:t,q=m?m[1]:'';
    const cat=(()=>{for(const r of allR())for(const i of r.ing||[])if(matches(i[0],n))return i[3];return'Sonstiges'})();
    put('list','m-'+uid(),{n,q,cat,done:false,src:'m',ts:Date.now()});render();setTimeout(()=>$('#newItem')?.focus(),0)},
  weight:()=>{const w=num($('#wIn').value,0);if(!(w>20&&w<400)){toast('Bitte ein Gewicht in kg eingeben.');return}setDay(today(),x=>{x.w=w});put('profile','me',{...prof(),w});toast(`${deN(w,1)} kg gespeichert`);render()},
  coach:()=>{const t=$('#coachIn').value.trim();if(t)sendCoach(t)},
  offer:()=>{const item=$('#oI').value.trim();if(!item)return;put('offers','m'+uid(),{store:$('#oS').value,item,price:$('#oP').value.trim(),old:$('#oO').value.trim(),until:$('#oU').value||'',src:'manual',found:today()});closeSheet();render();toast('Angebot gespeichert')}
};

for(const k of['rToList','planToList']){const f=ACT[k];ACT[k]=(...a)=>{const r=f(...a);afterListAdd();return r}}
{const f=FORMS.addItem;FORMS.addItem=(...a)=>{const r=f(...a);afterListAdd();return r}}
Object.assign(ACT,{remSend:()=>sendReminders(),remAll:()=>sendReminders(true),remTest:()=>{location.href=`shortcuts://run-shortcut?name=${encodeURIComponent(remName())}&input=text&text=${encodeURIComponent('Test von Matteo')}`}});
for(const k of['rPlan','fav','rEat']){const f=ACT[k];ACT[k]=(...a)=>{const r=TMP[DR.id];if(r){const{tmp,...c}=r;put('recipes',r.id,{...c,created:Date.now()});delete TMP[r.id]}return f(...a)}}
/* ---------- Apple Reminders: via an iPhone Shortcut (web pages cannot write to Reminders themselves) ---------- */
const remName=()=>S.remName||'Matteo Einkauf';
const remLine=v=>`${v.n}${v.q?' ('+v.q+')':''}`;
function remPending(){return Object.entries(D.list).filter(([,v])=>!v.done&&!v.rem)}
function sendReminders(all){const L=all?Object.entries(D.list).filter(([,v])=>!v.done):remPending();if(!L.length){toast('Alles ist schon in deiner Erinnerungen-Liste.');return}
  const text=L.map(([,v])=>remLine(v)).join('\n');const now=Date.now();for(const[id,v]of L)put('list',id,{...v,rem:now});
  location.href=`shortcuts://run-shortcut?name=${encodeURIComponent(remName())}&input=text&text=${encodeURIComponent(text)}`;
  setTimeout(()=>{if(route==='einkauf')render()},500)}
/* after something lands on the list: send it on if the user switched that on */
const afterListAdd=()=>{if(S.remAuto&&remPending().length)sendReminders()};
/* ---------- coach ---------- */
function coachCtx(){const p=prof(),T=targets(),t=tot(today()),x=day(today());const goals={'-750':'schneller abnehmen','-500':'abnehmen','-250':'sanft abnehmen','0':'Gewicht halten','250':'Muskelaufbau'};
  return `Profil: ${p.sex==='m'?'männlich':p.sex==='w'?'weiblich':'divers'}, ${p.age} Jahre, ${p.h} cm, ${p.w} kg, Zielgewicht ${p.gw} kg, Ziel: ${AIM[p.aim]||goals[p.goal]||'abnehmen'}${p.tgt?.summary?' (Plan: '+p.tgt.summary+')':''}. Haushalt: ${p.people} Personen. ${prefText(p)}${p.name?' Name: '+p.name+'.':''} Tagesziel ${T.kcal} kcal (Eiweiß ${T.p} g, Kohlenhydrate ${T.c} g, Fett ${T.f} g).
Heute (${fmtD(today())}): ${r0(t.kcal)} kcal gegessen, ${r0(t.burn)} kcal durch Bewegung, Eiweiß ${r0(t.p)} g, KH ${r0(t.c)} g, Fett ${r0(t.f)} g, Wasser ${x.water} ml. Einträge: ${x.log.map(e=>`${ML[e.meal]}: ${e.n} (${r0(num(e.kcal))} kcal)`).join('; ')||'noch nichts'}.
Heute geplant: ${MEALS.map(([k,l])=>x.plan[k].map(getR).filter(Boolean).map(r=>`${l}: ${r.t}`).join(', ')).filter(Boolean).join('; ')||'nichts'}.
Rezepte in der App: ${allR().slice(0,60).map(r=>r.t).join(', ')}.
Aktuelle Angebote: ${activeOffers().slice(0,15).map(o=>`${o.item} bei ${o.store} ${o.price}`).join('; ')||'keine gespeichert'}.`}
async function sendCoach(q){if(coachBusy)return;if(!needAI())return;chat.push({role:'user',content:q});coachBusy=true;render();
  const hist=chat.slice(0,-1).slice(-10).map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]}));while(hist.length&&hist[0].role!=='user')hist.shift();
  try{const r=await gem({history:hist,parts:[txt(`Du bist „Matteo“, ein freundlicher, kompetenter Ernährungscoach in einer Essensplaner-App. Antworte auf Deutsch, per du, kurz und konkret (höchstens ca. 150 Wörter). Kein Markdown: keine Sternchen, keine Rauten; Aufzählungen mit „•“. Keine medizinischen Diagnosen; bei gesundheitlichen Fragen an Ärztin oder Arzt verweisen.\n\nKontext:\n${coachCtx()}\n\nNachricht: ${q}`)],temp:.7});chat.push({role:'assistant',content:r.text.replace(/\*\*/g,'').trim()})}
  catch(e){chat.push({role:'assistant',content:aiErr(e)})}
  coachBusy=false;saveChat();render();$('#coachIn')?.focus()}

/* ---------- onboarding: goal → body → activity → food → AI plan ---------- */
const LIKE_CHIPS=Object.keys(LIKES);
const DISLIKE_CHIPS=['Pilze','Oliven','Koriander','Zwiebeln','Knoblauch','Paprika','Aubergine','Zucchini','Brokkoli','Rosenkohl','Spinat','Tomaten','Avocado','Fisch','Meeresfrüchte','Käse','Innereien','Rosinen','Kokos','Scharfes','Rote Bete','Sellerie','Fenchel','Erbsen','Bohnen','Linsen','Kichererbsen','Lamm'];
const AVOID_CHIPS=['Laktose','Gluten','Nüsse','Erdnüsse','Eier','Soja','Sesam','Fleisch','Schweinefleisch','Rindfleisch','Fisch','Meeresfrüchte','Alkohol','Zucker','Weißmehl'];
const ACTS_OB=[[1.2,'Kaum aktiv','Bürojob, wenig Bewegung'],[1.375,'Leicht aktiv','Viel zu Fuß, 1–2× Sport pro Woche'],[1.55,'Aktiv','Auf den Beinen oder 3–5× Sport'],[1.725,'Sehr aktiv','Körperliche Arbeit oder fast täglich Sport'],[1.9,'Extrem aktiv','Leistungssport oder harte Arbeit + Training']];
const DIETS_OB=[['alles','Alles','Fleisch, Fisch, Gemüse'],['flexitarisch','Flexitarisch','Wenig Fleisch'],['pescetarisch','Pescetarisch','Fisch, aber kein Fleisch'],['vegetarisch','Vegetarisch','Kein Fleisch, kein Fisch'],['vegan','Vegan','Nichts vom Tier']];
let OB=null;
const obSteps=()=>OB.mode==='prefs'?['likes','dislikes','avoid']:['hi','name','aim','body',...(['ab','zu','muskel'].includes(OB.d.aim)?['target']:[]),'act','diet','likes','dislikes','avoid','life',...(hasAI()?[]:['ki']),'calc','res'];
function startOnb(mode='full',step){const p=prof();OB={mode,i:0,d:clone({...p,likes:p.likes||[],dislikes:p.dislikes||[],avoid:p.avoid||[]}),err:'',busy:false,res:null};
  if(!D.profile.me){OB.d.age='';OB.d.h='';OB.d.w='';OB.d.gw='';OB.d.aim=''}
  if(step){const k=obSteps().indexOf(step);if(k>=0)OB.i=k}
  $('#onb').hidden=false;document.body.style.overflow='hidden';renderOnb()}
function closeOnb(){$('#onb').hidden=true;$('#onb').innerHTML='';OB=null;document.body.style.overflow=''}
const bmiOf=(w,h)=>h?w/((h/100)**2):0;
const choice=(key,v,label,sub,icon)=>`<button class="obopt" data-act="obSet" data-k="${key}" data-v="${esc(v)}" aria-pressed="${String(OB.d[key])===String(v)}">${icon?`<span class="obi">${ic(icon,24)}</span>`:''}<span><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span><span class="obck">${ic('check',18)}</span></button>`;
const multi=(key,list)=>`<div class="chips wrapc obchips">${list.map(c=>`<button class="chip" data-act="obTog" data-k="${key}" data-v="${esc(c)}" aria-pressed="${OB.d[key].includes(c)}">${esc(c)}</button>`).join('')}</div>`;
const OB_RNG={age:[14,100,1],h:[120,230,1],w:[30,250,.5],gw:[30,250,.5]};
const rngP=(k,v)=>{const[a,b]=OB_RNG[k];return Math.max(0,Math.min(100,(num(v)-a)/(b-a)*100))};
const numIn=(key,label,unit,step=1,ph='')=>{const[a,b,st]=OB_RNG[key]||[0,999,1];const v=OB.d[key];const rv=v===''||v==null?ph:v;
  return `<div class="obdial"><label class="obdl" for="ob-${key}">${label}</label><div class="obdrow"><button type="button" class="obstep" data-act="obNum" data-k="${key}" data-d="-1" aria-label="${label} verringern">−</button><span class="obdv"><input id="ob-${key}" data-ob="${key}" type="number" inputmode="${step<1?'decimal':'numeric'}" step="${step}" min="${a}" max="${b}" value="${esc(v)}" placeholder="${ph}"><i>${unit}</i></span><button type="button" class="obstep" data-act="obNum" data-k="${key}" data-d="1" aria-label="${label} erhöhen">+</button></div><input class="obrange" type="range" data-ob="${key}" min="${a}" max="${b}" step="${st}" value="${esc(rv)}" style="--p:${rngP(key,rv)}%" aria-label="${label}"></div>`};
const OB_PH=['04axct1763793018','o2cd4r1764113576','jvjnoh1780086318','jc6oub1763196663','02s6gc1763799560','wxywrq1468235067','8rfd4q1764112993','zub3s91764110535','pa03n41777540582','dxs5t71782678369','3m8yae1763257951','44bzep1761848278','tbj1bs1764118062','flrajf1762341295','xvsurr1511719182'];
const obMosaic=()=>`<div class="obmos" aria-hidden="true">${[0,1,2].map(c=>`<div class="obcol">${[0,1,2,3,4,0,1,2,3,4].map(i=>`<span><img src="https://www.themealdb.com/images/media/meals/${OB_PH[(c*5+i)%OB_PH.length]}.jpg/large" alt="" ${FI} referrerpolicy="no-referrer" onerror="this.style.display='none'"></span>`).join('')}</div>`).join('')}</div>`;
const obCount=()=>{const st=obSteps().filter(x=>!['hi','calc','res'].includes(x));const k=obSteps()[OB.i];const i=st.indexOf(k);return i<0?'':`<p class="obeye">Schritt ${i+1} von ${st.length}</p>`};
const obHello=n=>n.trim()?`Schön, dich kennenzulernen, <b>${esc(n.trim().split(/\s+/)[0])}</b>.`:'Du kannst das Feld auch leer lassen.';
function obStep(k){const d=OB.d;
  if(k==='hi')return `${obMosaic()}<div class="obwel"><div class="obmark"><img src="icons/icon-192.png" width="44" height="44" alt=""><span>Matteo</span></div><h1>Essen, das zu dir passt.</h1><p>Dein persönlicher Essensplaner – Rezepte, Wochenplan und Einkaufsliste, abgestimmt auf dein Ziel.</p>
    <ul class="obfeat"><li>${ic('chart',20)}<span>Dein Ziel</span></li><li>${ic('book',20)}<span>800+ Rezepte</span></li><li>${ic('spark',20)}<span>KI-Coach</span></li></ul></div>`;
  if(k==='name')return `${obCount()}<h2>Wie dürfen wir dich nennen?</h2><p class="obsub">Damit Matteo dich persönlich begrüßen kann.</p>
    <div class="obnamebox"><input id="ob-name" data-ob="name" value="${esc(d.name||'')}" placeholder="Vorname" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="30" aria-label="Vorname"></div><p class="obhello" id="obHello">${obHello(d.name||'')}</p>`;
  if(k==='aim')return `${obCount()}<h2>Was möchtest du erreichen?</h2><p class="obsub">Wähle dein wichtigstes Ziel. Du kannst es später jederzeit ändern.</p><div class="oblist">${AIMS.map(a=>choice('aim',a[0],a[1],a[2],a[3])).join('')}</div>`;
  if(k==='body')return `${obCount()}<h2>Ein bisschen über dich</h2><p class="obsub">Daraus berechnen wir deinen Energiebedarf.</p>
    <div class="obsex" role="radiogroup" aria-label="Geschlecht">${[['w','Weiblich','♀'],['m','Männlich','♂'],['d','Divers','⚥']].map(([v,l,g])=>`<button role="radio" data-act="obSet" data-k="sex" data-v="${v}" aria-checked="${d.sex===v}"><span>${g}</span>${l}</button>`).join('')}</div>
    <div class="obgrid">${numIn('age','Alter','Jahre',1,'30')}${numIn('h','Größe','cm',1,'170')}${numIn('w','Aktuelles Gewicht','kg',.1,'70')}</div>`;
  if(k==='target'){const ab=d.aim==='ab';const h=num(d.h);const lo=r0(18.5*(h/100)**2*10)/10;
    return `${obCount()}<h2>${ab?'Wo willst du hin?':'Wie viel möchtest du zulegen?'}</h2><p class="obsub">Aktuell: ${deN(num(d.w),1)} kg${h?` · BMI ${deN(bmiOf(num(d.w),h),1)}`:''}${ab&&h?` · gesunder Bereich ab ${deN(lo,1)} kg`:''}</p>
    <div class="obgrid">${numIn('gw','Zielgewicht','kg',.1,ab?String(r0(num(d.w)*.92)):String(r0(num(d.w)*1.06)))}</div>
    <h3 class="obh3">Wie schnell?</h3><div class="oblist">${ab?[[-250,'Gemütlich','≈ 0,25 kg pro Woche – kaum Verzicht'],[-500,'Normal','≈ 0,5 kg pro Woche – empfohlen'],[-750,'Zügig','≈ 0,75 kg pro Woche – braucht Disziplin']].map(x=>choice('goal',x[0],x[1],x[2])).join(''):[[250,'Langsam & sauber','≈ 0,25 kg pro Woche – wenig Fett'],[400,'Normal','≈ 0,4 kg pro Woche'],[600,'Schnell','≈ 0,6 kg pro Woche']].map(x=>choice('goal',x[0],x[1],x[2])).join('')}</div>`}
  if(k==='act')return `${obCount()}<h2>Wie aktiv bist du?</h2><p class="obsub">Denk an eine normale Woche – Job, Alltag und Sport zusammen.</p><div class="oblist">${ACTS_OB.map(a=>choice('act',a[0],a[1],a[2])).join('')}</div>`;
  if(k==='diet')return `${obCount()}<h2>Wie isst du?</h2><div class="oblist">${DIETS_OB.map(a=>choice('diet',a[0],a[1],a[2])).join('')}</div>
    <h3 class="obh3">Besondere Vorliebe?</h3><div class="seg obseg">${[['auto','Passend zum Ziel'],['low','Low Carb'],['pro','Extra Eiweiß'],['bal','Klassisch']].map(([v,l])=>`<button data-act="obSet" data-k="split" data-v="${v}" aria-selected="${d.split===v}">${l}</button>`).join('')}</div>`;
  if(k==='likes')return `${obCount()}<h2>Was isst du gerne?</h2><p class="obsub">Tippe alles an, was dir schmeckt – so findest du passende Rezepte.</p>${multi('likes',LIKE_CHIPS)}<label class="obname">Sonst noch Lieblingsessen?<input id="ob-likeTxt" data-ob="likeTxt" value="${esc(d.likeTxt||'')}" placeholder="z. B. Gnocchi, Halloumi, Ramen"></label>`;
  if(k==='dislikes')return `${obCount()}<h2>Was magst du nicht so?</h2><p class="obsub">Rezepte damit zeigen wir dir seltener und weisen dich darauf hin.</p>${multi('dislikes',DISLIKE_CHIPS)}<label class="obname">Noch etwas?<input id="ob-ex" data-ob="ex" value="${esc(d.ex||'')}" placeholder="z. B. Rucola, Kapern"></label>`;
  if(k==='avoid')return `${obCount()}<h2>Worauf möchtest du verzichten?</h2><p class="obsub">Unverträglichkeiten, Allergien oder Dinge, die du bewusst weglässt. Diese Zutaten kommen nicht in deinen Plan.</p>${multi('avoid',AVOID_CHIPS)}<p class="note">Bei echten Allergien bitte trotzdem jede Zutat selbst prüfen – die Erkennung ist nicht perfekt.</p>`;
  if(k==='life')return `${obCount()}<h2>Dein Alltag</h2><h3 class="obh3">Wie viel Zeit hast du zum Kochen?</h3><div class="seg obseg">${[['15','Schnell'],['30','Normal'],['60','Gern länger']].map(([v,l])=>`<button data-act="obSet" data-k="cook" data-v="${v}" aria-selected="${d.cook===v}">${l}</button>`).join('')}</div>
    <h3 class="obh3">Budget</h3><div class="seg obseg">${[['gunstig','Günstig'],['normal','Normal'],['egal','Egal']].map(([v,l])=>`<button data-act="obSet" data-k="budget" data-v="${v}" aria-selected="${d.budget===v}">${l}</button>`).join('')}</div>
    <h3 class="obh3">Für wie viele Personen kochst du meistens?</h3><div class="people" style="margin-top:6px">${ic('users',26)}<div class="sp"><b>Haushalt</b></div><span class="stepper"><button data-act="obPeople" data-n="-1" aria-label="Weniger">−</button><b>${d.people} ${d.people===1?'Person':'Personen'}</b><button data-act="obPeople" data-n="1" aria-label="Mehr">+</button></span></div>`;
  if(k==='ki')return `${obCount()}<h2>KI verbinden?</h2><p class="obsub">Mit der KI berechnet Matteo deinen Plan persönlicher, gibt dir Tipps und macht aus Instagram- und TikTok-Videos Rezepte. Das ist kostenlos – du brauchst nur einen Schlüssel von Google.</p>
    <ol class="how"><li>Öffne <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> und melde dich mit deinem Google-Konto an.</li><li>Tippe auf <b>„API-Schlüssel erstellen“</b> und kopiere ihn.</li><li>Füge ihn hier ein.</li></ol>
    <form data-form="obKey" style="display:grid;gap:10px;margin-top:10px"><input id="obKeyIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" aria-label="Gemini-API-Schlüssel"><button class="btn acc" ${OB.busy?'disabled':''}>${OB.busy?'<i class="spin"></i> Prüfe …':'Verbinden'}</button></form>
    <p class="note">Ohne KI rechnet Matteo mit einer bewährten Formel – das klappt auch gut. Du kannst die KI später unter Einstellungen verbinden.</p>`;
  if(k==='calc')return `<div class="obcalc"><div class="obpulse">${ic('spark',40)}</div><h2>${hasAI()?'Matteo rechnet deinen Plan aus …':'Dein Plan wird berechnet …'}</h2><ul class="obsteps">${['Grundumsatz und Bedarf','Kalorienziel für dein Ziel','Eiweiß, Kohlenhydrate und Fett','Wasser und Tipps für dich'].map((t,i)=>`<li style="animation-delay:${i*.6}s">${ic('check',18)} ${t}</li>`).join('')}</ul>${OB.err?`<p class="note">${esc(OB.err)}</p>`:''}</div>`;
  if(k==='res')return obResult();
  return ''}
function obResult(){const r=OB.res,d=OB.d;if(!r)return'';const tot=r.p*4+r.c*4+r.f*9||1;const pc=x=>r0(x/tot*100);
  const wk=r.weeks?`<div class="obeta">${ic('chart',22)}<span>Ziel ${deN(num(d.gw),1)} kg in etwa <b>${r.weeks} Wochen</b> – rund um den ${(()=>{const x=new Date();x.setDate(x.getDate()+r.weeks*7);return x.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})})()}.</span></div>`:'';
  const picks=R.filter(x=>dietOk(x,d)).map(x=>[likeScore(x,d),x]).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1]);
  return `<p class="obkick">${d.name?esc(d.name)+', dein':'Dein'} Plan ist fertig${r.by==='ki'?' – von der KI berechnet':''}</p>
  <div class="obbig"><b>${deN(r.kcal)}</b><span>kcal pro Tag</span></div>
  <div class="obmac">${[['Eiweiß',r.p,'p'],['Kohlenhydrate',r.c,'c'],['Fett',r.f,'f']].map(([l,g,k])=>`<div><small>${l}</small><b>${g} g</b><div class="bar"><i class="${k}" style="width:${pc(k==='f'?g*9:g*4)}%"></i></div><small>${pc(k==='f'?g*9:g*4)} %</small></div>`).join('')}</div>
  <div class="obrow"><div>${ic('pot',20)}<span><b>${deN((r.water||d.water)/1000,1)} l</b> Wasser</span></div><div>${ic('scale',20)}<span>BMI <b>${deN(bmiOf(num(d.w),num(d.h)),1)}</b></span></div><div>${ic('walk',20)}<span>Bedarf <b>${deN(r.tdee)}</b> kcal</span></div></div>
  ${wk}
  ${r.summary?`<p class="obsum">${esc(r.summary)}</p>`:''}
  ${r.tips?.length?`<h3 class="obh3">Tipps für dich</h3><ul class="obtips">${r.tips.map(t=>`<li>${ic('check',18)}<span>${esc(t)}</span></li>`).join('')}</ul>`:''}
  ${r.more?.length?`<h3 class="obh3">Davon öfter</h3><div class="chips wrapc">${r.more.map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>`:''}
  ${picks.length?`<h3 class="obh3">Rezepte, die zu dir passen</h3><div class="rgrid">${picks.map(x=>`<div class="rc"><span class="pic">${pic(x)}</span><div class="tx"><b>${esc(x.t)}</b><small>${deN(x.kcal)} kcal · ${deN(x.p)} g Eiweiß</small></div></div>`).join('')}</div>`:''}
  ${r.warn?`<p class="obwarn">${esc(r.warn)}</p>`:''}
  <p class="note">Richtwerte – keine medizinische Beratung. Bei Vorerkrankungen, in Schwangerschaft oder Stillzeit sprich bitte mit deiner Ärztin oder deinem Arzt.</p>`}
function renderOnb(){if(!OB)return;const st=obSteps();OB.i=Math.max(0,Math.min(OB.i,st.length-1));const k=st[OB.i];
  const prog=OB.mode==='prefs'?(OB.i+1)/st.length:OB.i/(st.length-1);
  const last=k==='res'||(OB.mode==='prefs'&&OB.i===st.length-1);
  const nextLbl=k==='hi'?'Los geht’s':k==='name'&&!(OB.d.name||'').trim()?'Ohne Namen weiter':k==='ki'?'Ohne KI weiter':last?(OB.mode==='prefs'?'Speichern':'Plan übernehmen'):'Weiter';
  const a=document.activeElement,aid=a&&a.id&&$('#onb').contains(a)?a.id:null;
  $('#onb').dataset.k=k;
  $('#onb').innerHTML=k==='hi'?`<div class="obbody obhi">${obStep(k)}</div><div class="obfoot"><button class="btn acc obnext" data-act="obNext">Los geht’s</button><button class="obskip2" data-act="obSkip">Erst mal umsehen</button></div>`:`<div class="obtop">${OB.i>0&&k!=='calc'?`<button class="icon" data-act="obBack" aria-label="Zurück">${ic('chevL')}</button>`:'<span class="icon"></span>'}<div class="obprog"><i style="width:${r0(prog*100)}%"></i></div>${k==='res'||k==='calc'?'<span class="icon"></span>':`<button class="obskip" data-act="obSkip">${OB.mode==='prefs'?'Abbrechen':'Überspringen'}</button>`}</div>
  <div class="obbody${OB.lastK!==k?' anim':''}" data-k="${k}">${obStep(k)}${OB.err&&k!=='calc'?`<p class="obwarn">${esc(OB.err)}</p>`:''}</div>
  ${k==='calc'?'':`<div class="obfoot">${k==='res'?`<button class="btn soft" data-act="obAdjust">Werte anpassen</button>`:''}<button class="btn ${k==='ki'?'soft':'acc'} obnext" data-act="obNext">${nextLbl}</button></div>`}`;
  OB.lastK=k;if(aid){const e=document.getElementById(aid);e&&e.focus({preventScroll:true})}}
function obCheck(k){const d=OB.d;
  if(k==='aim'&&!d.aim)return'Bitte wähle ein Ziel.';
  if(k==='body'){const age=num(d.age),h=num(d.h),w=num(d.w);if(!(age>=14&&age<=100))return'Bitte gib dein Alter ein (14–100 Jahre).';if(!(h>=120&&h<=230))return'Bitte gib deine Größe in cm ein (z. B. 172).';if(!(w>=30&&w<=300))return'Bitte gib dein Gewicht in kg ein.'}
  if(k==='target'){const gw=num(d.gw),w=num(d.w),h=num(d.h);if(!(gw>=30&&gw<=300))return'Bitte gib dein Zielgewicht ein.';
    if(d.aim==='ab'){if(gw>=w)return'Zum Abnehmen sollte das Zielgewicht unter deinem aktuellen Gewicht liegen.';if(bmiOf(gw,h)<18.5)return`Das Zielgewicht läge unter dem gesunden Bereich. Wähle bitte mindestens ${deN(Math.ceil(18.5*(h/100)**2*10)/10,1)} kg.`}
    else if(gw<=w)return'Das Zielgewicht sollte über deinem aktuellen Gewicht liegen.';
    if(![-250,-500,-750,250,400,600].includes(num(d.goal)))return'Bitte wähle, wie schnell es gehen soll.'}
  return''}
/* fixed numbers for goal + speed; AI may refine within safe limits */
function obNormalize(){const d=OB.d;['age','h','w','gw'].forEach(k=>d[k]=num(d[k]));d.age=r0(d.age);d.h=r0(d.h);
  if(d.aim==='ab'){if(![-250,-500,-750].includes(num(d.goal)))d.goal=-500}else if(['zu','muskel'].includes(d.aim)){if(![250,400,600].includes(num(d.goal)))d.goal=d.aim==='muskel'?250:400}else{d.goal=0;d.gw=d.w}
  d.goal=num(d.goal);if(d.aim==='ab'&&bmiOf(d.w,d.h)<20)d.goal=Math.max(d.goal,-250);
  d.water=r0(Math.max(1500,Math.min(4000,d.w*35))/250)*250;d.kcalOverride=0}
async function obCalc(){const d=OB.d;obNormalize();const F=formula(d);let res={...F,by:'formel',water:d.water};
  const delta=num(d.goal);const eff=F.kcal-F.tdee;res.weeks=delta&&d.gw!==d.w&&Math.abs(eff)>50&&Math.sign(eff)===Math.sign(d.gw-d.w)?Math.max(1,Math.ceil(Math.abs(d.gw-d.w)*7700/Math.abs(eff)/7)):0;
  if(F.kcal>F.tdee+num(delta)+20&&delta<0)res.warn=`Damit du gesund bleibst, setzt Matteo mindestens ${deN(kcalFloor(d))} kcal an – du nimmst dadurch etwas langsamer ab.`;
  res.tips=localTips(d);
  if(hasAI()){try{const{v}=await gemJSON({parts:[txt(`Du bist eine erfahrene Ernährungsberaterin in der App „Matteo“. Berechne für diese Person den täglichen Bedarf und gib persönliche, alltagstaugliche Tipps. Antworte auf Deutsch, per du.
Person: ${d.name||'ohne Namen'}, ${d.sex==='m'?'männlich':d.sex==='w'?'weiblich':'divers'}, ${d.age} Jahre, ${d.h} cm, ${d.w} kg${['ab','zu','muskel'].includes(d.aim)?`, Zielgewicht ${d.gw} kg`:''}. Ziel: ${AIM[d.aim]}. Aktivitätsfaktor ${d.act} (${(ACTS_OB.find(a=>a[0]==d.act)||[])[1]||''}). Gewünschtes Tempo: ${delta} kcal pro Tag gegenüber dem Bedarf. Haushalt: ${d.people} Personen.
${prefText(d)}
Formel (Mifflin-St-Jeor) ergibt: Grundumsatz ${F.bmr} kcal, Gesamtbedarf ${F.tdee} kcal, Vorschlag ${F.kcal} kcal, Eiweiß ${F.p} g, Kohlenhydrate ${F.c} g, Fett ${F.f} g.
Regeln: kcal mindestens ${kcalFloor(d)}. Bleib nahe an der Formel (höchstens ±10 %), Eiweiß 1,2–2,2 g pro kg. Keine Diagnosen, keine Medikamente.
Antworte NUR mit JSON: {"kcal":0,"p":0,"c":0,"f":0,"water_ml":0,"summary":"2 Sätze: was der Plan für die Person bedeutet","tips":["4–5 konkrete Tipps, passend zu Ziel, Vorlieben und Alltag, je höchstens 20 Wörter"],"more":["4–6 Lebensmittel, von denen sie öfter essen sollte – nur solche, die zu Ernährungsform und Verzicht passen"]}`)],temp:.5});
    const ok=x=>isFinite(num(x))&&num(x)>0;
    if(ok(v.kcal)){let k=r0(Math.min(F.kcal*1.1,Math.max(F.kcal*.9,kcalFloor(d),num(v.kcal)))/10)*10;
      let P=ok(v.p)?Math.min(d.w*2.2,Math.max(d.w*1.1,num(v.p))):F.p,Fa=ok(v.f)?Math.max(k*.2/9,Math.min(k*.45/9,num(v.f))):F.f;let C=Math.max(0,(k-P*4-Fa*9)/4);
      res={...res,kcal:k,p:r0(P),c:r0(C),f:r0(Fa),by:'ki'};const e2=k-F.tdee;if(res.weeks&&Math.abs(e2)>50)res.weeks=Math.max(1,Math.ceil(Math.abs(d.gw-d.w)*7700/Math.abs(e2)/7))}
    if(ok(v.water_ml))res.water=r0(Math.min(4500,Math.max(1500,num(v.water_ml)))/250)*250;
    if(typeof v.summary==='string')res.summary=v.summary.slice(0,400);
    if(Array.isArray(v.tips)&&v.tips.length)res.tips=v.tips.filter(t=>typeof t==='string').slice(0,6).map(t=>t.replace(/\*\*/g,'').slice(0,200));
    if(Array.isArray(v.more))res.more=v.more.filter(t=>typeof t==='string').slice(0,8).map(t=>t.slice(0,40))}
  catch(e){res.note=aiErr(e)}}
  if(!res.summary)res.summary=localSummary(d,res);
  OB.res=res}
function localSummary(d,r){const a=d.aim;return a==='ab'?`Mit ${deN(r.kcal)} kcal pro Tag isst du etwas weniger, als du verbrauchst (${deN(r.tdee)} kcal). Viel Eiweiß hält dich satt und schützt deine Muskeln.`:a==='zu'||a==='muskel'?`Mit ${deN(r.kcal)} kcal pro Tag isst du etwas mehr, als du verbrauchst (${deN(r.tdee)} kcal). Genug Eiweiß sorgt dafür, dass vor allem Muskeln dazukommen.`:`${deN(r.kcal)} kcal pro Tag entsprechen ungefähr deinem Verbrauch. Der Fokus liegt auf ausgewogenen, frischen Mahlzeiten.`}
function localTips(d){const t=[];const a=d.aim;
  if(a==='ab')t.push('Fang jede Hauptmahlzeit mit Gemüse oder Salat an – das füllt den Magen mit wenig Kalorien.','Plane zu jeder Mahlzeit eine Eiweißquelle ein, damit du länger satt bist.');
  if(a==='zu')t.push('Iss lieber 4–5 Mal am Tag als 3 große Portionen – so schaffst du die Kalorien leichter.','Nüsse, Öl, Haferflocken und Smoothies liefern viel Energie in kleinen Mengen.');
  if(a==='muskel')t.push('Verteile dein Eiweiß auf 3–4 Mahlzeiten mit je 25–40 g.','Iss nach dem Training eine Mahlzeit mit Eiweiß und Kohlenhydraten.');
  if(a==='gesund')t.push('Versuch, jeden Tag zwei Handvoll Gemüse und eine Handvoll Obst zu essen.','Koch öfter selbst – dann weißt du genau, was drin ist.');
  if(a==='energie')t.push('Kombiniere Kohlenhydrate mit Eiweiß und Ballaststoffen – das hält deinen Blutzucker stabil.','Ein proteinreiches Frühstück verhindert das Tief am Vormittag.');
  if(a==='halten')t.push('Wieg dich einmal pro Woche zur selben Zeit – so merkst du Veränderungen früh.');
  t.push('Trink über den Tag verteilt Wasser – ein Glas zu jeder Mahlzeit ist ein guter Start.');
  if(d.cook==='15')t.push('Koch am Wochenende einmal mehr vor (Meal Prep) – das spart unter der Woche Zeit.');
  if(d.budget==='gunstig')t.push('Hülsenfrüchte, Haferflocken, Eier und saisonales Gemüse sind günstig und machen satt.');
  return t.slice(0,5)}
function obFinish(){const d=OB.d,r=OB.res;const p={...prof(),...d};
  if(OB.mode!=='prefs'&&r){p.water=r.water||d.water;p.tgt={kcal:r.kcal,p:r.p,c:r.c,f:r.f,water:p.water,by:r.by,summary:r.summary,tips:r.tips||[],more:r.more||[],ts:Date.now()}}
  put('profile','me',p);put('meta','onb',{done:Date.now()});const prefs=OB.mode==='prefs';closeOnb();
  if(!prefs){if(p.w)setDay(today(),x=>{if(x.w==null)x.w=p.w});route='heute';location.hash='heute'}
  render();toast(prefs?'Vorlieben gespeichert':`Los geht’s${p.name?', '+p.name:''}!`)}
Object.assign(ACT,{
  obStart:()=>startOnb('full'),
  obPrefs:()=>startOnb('prefs'),
  obSet:a=>{const k=a.dataset.k;let v=a.dataset.v;if(['act','goal'].includes(k))v=num(v);OB.d[k]=v;OB.err='';
    if(k==='aim'){if(v==='ab')OB.d.goal=-500;else if(v==='zu')OB.d.goal=400;else if(v==='muskel')OB.d.goal=250;else OB.d.goal=0}
    renderOnb();if(['aim','act','diet'].includes(k))setTimeout(()=>ACT.obNext(),180)},
  obTog:a=>{const k=a.dataset.k,v=a.dataset.v,L=OB.d[k];const i=L.indexOf(v);if(i>=0)L.splice(i,1);else L.push(v);
    if(k==='avoid'&&v==='Fleisch'&&i<0&&OB.d.diet==='alles')OB.d.diet='pescetarisch';a.setAttribute('aria-pressed',String(i<0))},
  obNum:a=>{const k=a.dataset.k,[lo,hi,st]=OB_RNG[k];const inp=$('#ob-'+k);let v=num(OB.d[k]);if(!v)v=num(inp?.placeholder)||lo;else v+=num(a.dataset.d)*st;v=Math.max(lo,Math.min(hi,Math.round(v/st)*st));v=String(+v.toFixed(1));OB.d[k]=v;
    $$('#onb [data-ob="'+k+'"]').forEach(x=>{x.value=v;if(x.type==='range')x.style.setProperty('--p',rngP(k,v)+'%')});if(OB.err){OB.err='';const w=$('#onb .obwarn');w&&w.replaceWith()}navigator.vibrate?.(5)},
  obPeople:a=>{OB.d.people=Math.max(1,Math.min(12,(OB.d.people||1)+num(a.dataset.n)));renderOnb()},
  obBack:()=>{OB.err='';OB.i--;if(obSteps()[OB.i]==='calc')OB.i--;renderOnb();$('#onb').scrollTop=0},
  obSkip:()=>{if(OB.mode!=='prefs'&&!D.meta.onb)put('meta','onb',{skipped:Date.now()});closeOnb();render()},
  obAdjust:()=>{obFinish();location.hash='profil'},
  obNext:async()=>{const st=obSteps(),k=st[OB.i];const e=obCheck(k);if(e){OB.err=e;renderOnb();return}OB.err='';
    if(k==='res'||(OB.mode==='prefs'&&OB.i===st.length-1)){obFinish();return}
    OB.i++;$('#onb').scrollTop=0;
    if(st[OB.i]==='calc'){renderOnb();const t0=Date.now();await obCalc();await sleep(Math.max(0,2400-(Date.now()-t0)));if(!OB)return;OB.i=obSteps().indexOf('res');renderOnb();$('#onb').scrollTop=0;return}
    renderOnb();setTimeout(()=>{const f=$('#onb input:not([type=hidden])');if(f&&!f.value&&matchMedia('(pointer:fine)').matches)f.focus()},50)},
  recalcAI:async()=>{startOnb('full','life');ACT.obNext()}
});
FORMS.obKey=async()=>{const k=$('#obKeyIn').value.trim();if(!k)return;OB.busy=true;OB.err='';renderOnb();
  try{const model=await pickModel(k);S={...S,key:k,model};await saveS();OB.busy=false;OB.i=obSteps().indexOf('calc')-1;toast('KI verbunden');ACT.obNext()}
  catch(e){OB.busy=false;OB.err=e?.message||'Schlüssel konnte nicht geprüft werden';renderOnb()}};
/* ---------- events ---------- */
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(!a)return;const f=ACT[a.dataset.act];if(f){e.preventDefault();f(a,e)}});
document.addEventListener('submit',e=>{const f=e.target.dataset.form;if(f&&FORMS[f]){e.preventDefault();FORMS[f](e.target)}});
let pfT;
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.ob&&OB){const k=t.dataset.ob;OB.d[k]=t.value;if(OB_RNG[k])$$('#onb [data-ob="'+k+'"]').forEach(x=>{if(x!==t&&t.value!=='')x.value=t.value;if(x.type==='range')x.style.setProperty('--p',rngP(k,x.value)+'%')});
    if(k==='name'){const h=$('#obHello');if(h)h.innerHTML=obHello(t.value);const b=$('#onb .obnext');if(b)b.textContent=t.value.trim()?'Weiter':'Ohne Namen weiter'}
    if(OB.err){OB.err='';const w=$('#onb .obwarn');w&&w.replaceWith()}return}
  if(t.dataset.pf){const p=prof(),k=t.dataset.pf;p[k]=['ex','sex','diet','split','land','aim','name','cook','budget'].includes(k)?t.value:num(t.value,DEFP[k]);if(k==='people')p.people=Math.max(1,Math.min(12,r0(p.people)||1));if(k==='land')p.stores=p.stores.filter(s=>(STORES[p.land]||[]).includes(s));
    if(['sex','age','h','w','gw','act','goal','split','aim'].includes(k)&&p.tgt){delete p.tgt;toast('Werte geändert – jetzt mit Formel berechnet')}
    clearTimeout(pfT);pfT=setTimeout(()=>{put('profile','me',p);const b=$('#tbox');if(b)b.innerHTML=tbox()},400);return}
  if(t.id==='addQ'){A.q=t.value;$('#addRes').innerHTML=addResults();return}
  if(t.id==='amt'&&A.sel){A.sel.g=num(t.value,0);$('#calcOut').innerHTML=calcFood(A.sel.f,A.sel.g);return}
  if(t.id==='rq'){RQ=t.value;$('#rgrid').innerHTML=rgrid();return}
  if(t.id==='exq'){CAT.q=t.value;CAT.n=30;clearTimeout(window.__exT);window.__exT=setTimeout(()=>render(),250);clearTimeout(window.__spT);if(S.spoon&&CAT.q.trim().length>=3)window.__spT=setTimeout(()=>spSearch(CAT.q),900);return}
  if(t.id==='pq'){PK.q=t.value;$('#pkRes').innerHTML=pickRes();return}
  if(t.id==='impU'){IMP.url=t.value;return}
  if(t.id==='impT'){IMP.text=t.value;return}
  if(t.id==='coachIn'){t.style.height='auto';t.style.height=Math.min(140,t.scrollHeight)+'px'}
});
document.addEventListener('change',async e=>{const t=e.target,file=t.files?.[0];
  if(t.id==='mealPhoto'){A.photo=file||null;if(A.photoUrl)URL.revokeObjectURL(A.photoUrl);A.photoUrl=file?URL.createObjectURL(file):'';A.res=null;A.err='';sheetRender()}
  else if(t.id==='impPh'){IMP.photo=file||null;if(IMP.photoUrl)URL.revokeObjectURL(IMP.photoUrl);IMP.photoUrl=file?URL.createObjectURL(file):'';IMP.err='';sheetRender()}
  else if(t.id==='impVid'){IMP.video=file||null;if(IMP.videoUrl)URL.revokeObjectURL(IMP.videoUrl);IMP.videoUrl=file?URL.createObjectURL(file):'';IMP.err='';sheetRender()}
  else if(t.id==='rPhoto'&&file){await setImg(DR.id,await shrink(file));setPhoto(DR.id,{off:1});DR.ph=null;sheetRender();render();toast('Foto gespeichert')}
  else if(t.id==='remOn'){S={...S,remOn:t.checked,remAuto:t.checked?S.remAuto:false};saveS();render()}
  else if(t.id==='remAuto'){S={...S,remAuto:t.checked};saveS();toast(t.checked?'Neue Artikel gehen automatisch an Erinnerungen':'Automatisch senden aus')}
  else if(t.id==='remNameIn'){S={...S,remName:t.value.trim()||'Matteo Einkauf'};saveS()}
  else if(t.id==='clipBar'){S={...S,clipBar:t.checked};saveS()}
  else if(t.id==='impAuto'){S={...S,impAuto:t.checked};saveS()}
  else if(t.id==='autoPhoto'){S={...S,autoPhoto:t.checked};saveS();if(t.checked)render()}
  else if(t.id==='pkAll'){PK.all=t.checked;$('#pkRes').innerHTML=pickRes()}
  else if(t.id==='bcPhoto'&&file){try{await loadScanLib();stopScan();const L=window.__Html5QrcodeLibrary__;let tmp=document.getElementById('bcTmp');if(!tmp){tmp=document.createElement('div');tmp.id='bcTmp';tmp.hidden=true;document.body.appendChild(tmp)}const s=new L.Html5Qrcode('bcTmp',{formatsToSupport:BC_FORMATS(),verbose:false});const code=await s.scanFile(file,false);s.clear();gotCode(code)}catch(x){A.scanMsg='Kein Barcode erkannt – versuch ein schärferes Foto.';sheetRender()}}
  else if(t.id==="flyer"&&file)readFlyer(file);
  else if(t.id==='impFile'&&file)importBackup(file)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&OB&&e.target.matches?.('#onb input[data-ob]')&&!e.isComposing){e.preventDefault();e.target.blur();ACT.obNext();return}if(e.key==='Escape'){if(!$('#cook').hidden)ACT.cookClose();else if(!$('#sheet').hidden)closeSheet()}
  if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='coachIn'){e.preventDefault();FORMS.coach()}});
async function readFlyer(file){if(!needAI())return;const p=prof();OFS={busy:'photo',err:'',sources:[],note:''};render();
  try{const img=await shrink(file,1600);const{v}=await gemJSON({parts:[{inline_data:{mime_type:'image/jpeg',data:await toB64(img)}},txt(`Das Foto zeigt einen Supermarkt-Prospekt oder ein Angebotsschild${p.stores.length?' (vermutlich von '+p.stores.join(' oder ')+')':''}. Lies alle Lebensmittel-Angebote aus. Antworte NUR mit JSON: {"offers":[{"store":"Marktname oder leer","item":"Artikel mit Packungsgröße","price":"1,99 €","old":"2,79 € oder null","until":"YYYY-MM-DD oder null"}]}`)]});
    let n=0;for(const o of(Array.isArray(v?.offers)?v.offers:[]).slice(0,60)){if(!o?.item)continue;put('offers','f'+uid(),{store:String(o.store||p.stores[0]||'Prospekt').slice(0,40),item:String(o.item).slice(0,100),price:String(o.price||'').slice(0,20),old:o.old?String(o.old).slice(0,20):'',until:/^\d{4}-\d{2}-\d{2}$/.test(o.until||'')?o.until:'',src:'photo',found:today()});n++}
    OFS={busy:false,err:n?'':'Auf dem Foto wurden keine Angebote erkannt.',sources:[],note:n?`${n} Angebote aus dem Prospekt übernommen.`:''}}
  catch(e){OFS={busy:false,err:aiErr(e),sources:[],note:''}}render()}
async function importBackup(file){try{const o=JSON.parse(await file.text());const d=o?.data;if(!['teller','matteo'].includes(o?.app)||!d)throw 0;let n=0;
  for(const col in D)if(d[col]&&typeof d[col]==='object')for(const[id,v]of Object.entries(d[col]))if(v&&typeof v==='object'){D[col][id]=v;n++}
  for(const[k,s]of Object.entries(o.images||{})){const i=s.indexOf(';');const type=s.slice(0,i),b64=s.slice(i+1);const bin=atob(b64);const u=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);await setImg(k,new Blob([u],{type}))}
  persist();render();toast(`${n} Einträge wiederhergestellt`)}catch(e){toast('Das ist keine gültige Matteo-Sicherung.')}}
addEventListener('hashchange',go);
setInterval(()=>{const c=$('#fastCard');if(c&&D.meta.fast?.start)c.outerHTML=fastCard()},30000);
/* when coming back from Instagram/TikTok: offer to paste the copied link */
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=Date.now();return}if(Date.now()-hiddenAt>1500&&$('#sheet').hidden&&$('#cook').hidden){$('#clipX').innerHTML=ic('x',18);$('#clip').hidden=false;clearTimeout(window.__clipT);window.__clipT=setTimeout(()=>{$('#clip').hidden=true},20000)}});

/* ---------- start ---------- */
(async()=>{
  try{const[st,se,ch,imgs]=await Promise.all([idb.get('kv','state'),idb.get('kv','settings'),idb.get('kv','chat'),idb.all('img')]);
    if(st)for(const k in D)if(st[k]&&typeof st[k]==='object')D[k]=st[k];if(se)S=Object.assign(S,se);if(Array.isArray(ch))chat=ch;for(const[k,b]of Object.entries(imgs||{}))IMG[k]=URL.createObjectURL(b)}
  catch(e){console.warn(e);toast('Speicher nicht verfügbar – Daten gehen beim Schließen verloren.')}
  $('#topAi').innerHTML=ic('spark');$('#topMore').innerHTML=ic('menu');
  const q1=new URLSearchParams(location.search);const opened=q1.get('url')||q1.get('text')||q1.get('title');
  if(q1.get('h')){const h=hlpUrl(q1.get('h'));const c=(q1.get('c')||'').slice(0,100);if(/^https:\/\/[\w.-]+(:\d+)?$/.test(h)&&(h!==S.helper||c!==(S.hlpCode||''))){S={...S,helper:h,hlpCode:c,hlpAI:false};await saveS();await refreshHelper(true)}}
  else if(S.helper)refreshHelper();
  go();
  if(!D.profile.me&&!D.meta.onb&&!opened)startOnb();else if(!opened&&S.clipBar!==false)setTimeout(showClip,900);
  /* shared from another app (Android share target) or opened with ?url= */
  const q=new URLSearchParams(location.search);const shared=q.get('url')||firstUrl(q.get('text'))||firstUrl(q.get('title'));
  if(shared||q.get('text')){history.replaceState(null,'',location.pathname+location.hash);route='rezepte';render();openImport('link',shared,!!shared);if(!shared&&q.get('text')){IMP.text=q.get('text');sheetRender()}}
  
  /* online app: no offline copy on the phone. Remove one an older version may have left behind. */
  try{navigator.serviceWorker?.getRegistrations().then(rs=>rs.forEach(x=>x.unregister()));caches?.keys().then(ks=>ks.forEach(k=>caches.delete(k)))}catch(e){}
})();
})();
