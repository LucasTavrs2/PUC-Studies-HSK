(()=>{
'use strict';
/* ================= helpers ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a).slice(0,n);
const HANRE=/\p{Script=Han}/u;
const isHan=c=>HANRE.test(c);
const LETTERS='ABCDEF';
const GRID_SVG='<svg class="g" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"><line x1="50" y1="0" x2="50" y2="100"/><line x1="0" y1="50" x2="100" y2="50"/><line x1="0" y1="0" x2="100" y2="100"/><line x1="100" y1="0" x2="0" y2="100"/></g></svg>';
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const cssVar=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let interacted=false;
const markInteract=()=>{interacted=true};
addEventListener('pointerdown',markInteract,{capture:true});
addEventListener('keydown',markInteract,{capture:true});
function toast(msg){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true},4200)}
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[\s'’-]/g,'').toLowerCase();

/* ================= tones ================= */
const VW='aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const SYL_SRC=`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${VW}]+(?:ng(?![${VW}])|n(?![${VW}]))?(?:r(?![${VW}]))?`;
const TONE={};[['āēīōūǖ',1],['áéíóúǘ',2],['ǎěǐǒǔǚ',3],['àèìòùǜ',4]].forEach(([s,t])=>[...s].forEach(c=>{TONE[c]=t;TONE[c.toUpperCase()]=t}));
const sylTone=s=>{for(const c of s){if(TONE[c])return TONE[c]}return 0};
function sylSpans(py){const re=new RegExp(SYL_SRC,'giu');const out=[];let m;const s=String(py||'');while((m=re.exec(s)))out.push({s:m[0],i:m.index});return out}
function toneArr(hz,py){
  const syl=sylSpans(String(py||'').replace(/\[[^\]]*\]/g,'')).map(x=>x.s);let k=0;
  const a=[...hz].map(ch=>{
    if(!isHan(ch))return -1;
    if(ch==='儿'&&k>0&&syl[k-1].length>2&&/r$/i.test(syl[k-1]))return 0;
    if(k>=syl.length){k=Infinity;return -1}
    return sylTone(syl[k++]);
  });
  return k===syl.length?a:null;
}
function tones(hz,py){const a=toneArr(hz,py);if(!a)return esc(hz);return [...hz].map((c,i)=>a[i]<0?esc(c):`<span class="t${a[i]}">${esc(c)}</span>`).join('')}
function tonePy(py){const s=String(py??'');let out='',i=0;for(const m of sylSpans(s)){out+=esc(s.slice(i,m.i))+`<span class="t${sylTone(m.s)}">${esc(m.s)}</span>`;i=m.i+m.s.length}return out+esc(s.slice(i))}
const TV={a:'aāáǎà',e:'eēéěè',i:'iīíǐì',o:'oōóǒò',u:'uūúǔù','ü':'üǖǘǚǜ'};
function setTone(s,t){for(const arr of Object.values(TV)){for(let k=1;k<=4;k++){if(s.includes(arr[k]))return s.replace(arr[k],arr[t])}}return s}
function variant(py,ch){let res=py;const sp=sylSpans(py);for(let j=sp.length-1;j>=0;j--){if(ch[j]!=null){const ns=setTone(sp[j].s,ch[j]);res=res.slice(0,sp[j].i)+ns+res.slice(sp[j].i+sp[j].s.length)}}return res}

/* ================= speech ================= */
let ZH=null;const hasTTS='speechSynthesis' in window;
function pickVoice(){if(!hasTTS)return;const v=speechSynthesis.getVoices();ZH=v.find(x=>/^zh[-_]CN/i.test(x.lang))||v.find(x=>/^zh/i.test(x.lang)&&!/HK|TW|yue/i.test(x.lang))||v.find(x=>/^zh/i.test(x.lang))||null}
if(hasTTS){pickVoice();speechSynthesis.onvoiceschanged=pickVoice}
const cleanTTS=t=>String(t).replace(/……|…/g,'，').replace(/（\s*）/g,'，');
function speak(text,o={}){
  if(!hasTTS){toast('Este navegador não fala em voz alta. Abra no Chrome, Safari ou Edge.');return}
  if(!o.queue)speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(cleanTTS(text));u.lang='zh-CN';if(ZH)u.voice=ZH;
  u.rate=S.prefs.slow?0.6:0.88;u.pitch=o.pitch||1;speechSynthesis.speak(u);
  if(!ZH&&speechSynthesis.getVoices().length)toast('Não encontrei voz em chinês neste aparelho. Instale "Chinês (China)" nas configurações de fala.');
}
function speakDialog(lines,q){if(!hasTTS){speak('');return}speechSynthesis.cancel();lines.forEach(l=>speak(l[1],{queue:true,pitch:l[0]==='女'?1.25:0.8}));if(q)speak('问：'+q,{queue:true})}

/* ================= state & sync ================= */
const APP=(()=>{try{return JSON.parse(document.getElementById('app-config').textContent)||{}}catch(e){return {}}})();
const KEY='hsk'+(APP.nivel||'2')+'-u'+(APP.uid||0)+'-v1';
const S={cards:{},ex:{},plan:{},exam:{d:CURSO.prova,t:0},prefs:{deck:CURSO.deckPadrao,mode:'ler',tones:true,py:true,slow:false,auto:true,typy:true}};
function mergeInto(dst,src){
  if(!src||typeof src!=='object')return false;let ch=false;
  for(const k of ['cards','ex','plan']){const a=dst[k],b=src[k];if(!b||typeof b!=='object')continue;
    for(const id in b){const x=b[id];if(x&&typeof x==='object'&&(!a[id]||(x.t||0)>(a[id].t||0))){a[id]=x;ch=true}}}
  if(src.exam&&src.exam.d&&(src.exam.t||0)>(dst.exam.t||0)){dst.exam=src.exam;ch=true}
  return ch;
}
function loadLocal(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j){mergeInto(S,j);if(j.prefs)Object.assign(S.prefs,j.prefs)}}catch(e){}}
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
/* Sincronização com o site: cada mudança vai para a conta (só o que mudou),
   e o que está no servidor volta quando a página reabre ou ganha foco. */
let SRV={},writing=false,dirty=false,wT=null,fails=0,expired=false;
const MSG={ok:'Progresso salvo na sua conta: entre de qualquer aparelho e continue de onde parou.',
  off:'Sem conexão com o site agora. O progresso fica guardado neste aparelho e sobe sozinho quando a conexão voltar.',
  out:'Sua sessão expirou. Entre de novo para continuar salvando na conta (o que você fez está guardado neste aparelho).'};
function setSync(st){
  const el=$('sync');if(el){el.textContent=MSG[st]||MSG.ok;if(st==='out'&&APP.entrar){el.innerHTML=esc(MSG.out)+' <a href="'+esc(APP.entrar+'?next='+encodeURIComponent(location.pathname))+'">Entrar</a>'}}
  const m=$('sync-mini');if(m){m.dataset.s=st;const t=m.querySelector('span');if(t)t.textContent={ok:'Salvo na conta',off:'Sem conexão',out:'Sessão expirou',busy:'Salvando…'}[st]||''}
}
function csrf(){const m=document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);return m?decodeURIComponent(m[1]):''}
const tOf=x=>(x&&typeof x.t==='number')?x.t:0;
function delta(){
  const out={};let n=0;
  for(const k of ['cards','ex','plan']){const a=S[k],b=SRV[k]||{};const o={};
    for(const id in a){if(tOf(a[id])>tOf(b[id])){o[id]=a[id];n++}}
    if(Object.keys(o).length)out[k]=o}
  if(S.exam&&tOf(S.exam)>tOf(SRV.exam)){out.exam=S.exam;n++}
  return n?out:null;
}
function absorb(d){if(!d||typeof d!=='object')return;SRV=d;if(mergeInto(S,d)){saveLocal();refreshAll()}}
async function send(body,keep){
  return fetch(APP.api,{method:'PUT',credentials:'same-origin',keepalive:!!keep,
    headers:{'Content-Type':'application/json','X-CSRFToken':csrf(),'Accept':'application/json'},body:JSON.stringify(body)});
}
function persist(){saveLocal();if(!APP.api)return;dirty=true;clearTimeout(wT);wT=setTimeout(flush,1200)}
async function flush(){
  if(!APP.api||writing||expired)return;
  const d=delta();dirty=false;if(!d){if(!fails)setSync('ok');return}
  writing=true;setSync('busy');
  try{
    const r=await send(d);
    if(r.status===401||r.status===403){expired=true;setSync('out');writing=false;return}
    if(!r.ok)throw new Error('http '+r.status);
    const j=await r.json();fails=0;absorb(j.dados);setSync('ok');
  }catch(e){fails++;dirty=true;setSync('off')}
  writing=false;
  if(dirty||delta()){clearTimeout(wT);wT=setTimeout(flush,fails?Math.min(60000,4000*fails):800)}
}
function flushNow(){
  if(!APP.api||expired)return;const d=delta();if(!d)return;
  try{send(d,JSON.stringify(d).length<60000)}catch(e){}
}
async function pull(){
  if(!APP.api||writing||expired)return;
  try{
    const r=await fetch(APP.api,{credentials:'same-origin',headers:{'Accept':'application/json'}});
    if(r.status===401||r.status===403){expired=true;setSync('out');return}
    if(!r.ok)throw 0;const j=await r.json();absorb(j.dados);
    if(delta())flush();else{fails=0;setSync('ok')}
  }catch(e){setSync('off')}
}
function initSync(){
  if(!APP.api){setSync('off');return}
  if(APP.progresso)absorb(APP.progresso);
  if(delta())flush();else setSync('ok');
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow();else pull()});
  addEventListener('pagehide',flushNow);
  addEventListener('online',()=>{fails=0;flush()});
}

/* ================= words & decks ================= */
const GMAP=Object.fromEntries(GRUPOS.map(g=>[g.id,g]));
const GD=CURSO.grupoDeck||{};
const W=PALAVRAS.map((w,i)=>Object.assign({},w,{i,les:(w.g in GD)?GD[w.g]:w.g}));
const BYH=new Map(W.map(w=>[w.h,w]));
const FORA=new Set((CURSO.fora||[]).map(String));
const inCourse=w=>!FORA.has(String(w.les))||(w.ls||[]).some(l=>!FORA.has(String(l)));
const pyOf=x=>(BYH.get(x)||{}).p||(typeof OPY!=='undefined'&&OPY[x])||'';
const DECK_CHIPS=CURSO.decks;
function deckFilter(k){
  if(k==='all')return inCourse;
  if(k==='errei')return w=>{const c=S.cards[w.h];return !!c&&(c.r===0||c.r===1)};
  const parts=String(k).split('+');return w=>parts.includes(String(w.les))||(w.ls||[]).some(l=>parts.includes(String(l)));
}
function deckTitle(k){
  const chip=DECK_CHIPS.find(c=>c[0]===k);if(chip)return chip[1];
  const parts=String(k).split('+'),ls=parts.filter(p=>/^\d+$/.test(p)),rest=parts.filter(p=>!/^\d+$/.test(p));
  const a=ls.length?(ls.length>1?CURSO.unidades+' '+ls.join(' e '):CURSO.unidade+' '+ls[0]):'';
  return [a,...rest.map(p=>{const c=DECK_CHIPS.find(x=>x[0]===p);return c?c[1]:p})].filter(Boolean).join(' + ');
}
const deckWords=()=>W.filter(deckFilter(S.prefs.deck));
function status(w){const c=S.cards[w.h];if(!c||!c.s)return 'new';if(c.b>=3)return 'ok';return c.r===0?'bad':'mid'}
const dotCls=w=>({new:'',ok:'b3',mid:'b2',bad:'b1'}[status(w)]);
const MIN=60e3,DAY=864e5;const IV=[0,10*MIN,DAY,2*DAY,4*DAY,8*DAY];
function gradeCard(w,r){
  const now=Date.now(),c=Object.assign({b:0,d:0,s:0,w:0},S.cards[w.h]);
  c.s++;c.r=r;c.t=now;
  if(r===0){c.b=0;c.w++;c.d=now+MIN}
  else if(r===1){c.b=Math.max(1,c.b);c.d=now+10*MIN}
  else{c.b=Math.min(5,c.b+1);c.d=now+IV[c.b]}
  S.cards[w.h]=c;persist();
}
function rel(ts){const d=ts-Date.now();if(d<60*MIN)return 'em '+Math.max(1,Math.round(d/MIN))+' min';if(d<20*60*MIN)return 'em '+Math.round(d/(60*MIN))+' h';const days=Math.round(d/DAY);return days<=1?'amanhã':'em '+days+' dias'}

/* ================= header ================= */
const WD=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const pad=n=>String(n).padStart(2,'0');
function todayISO(){const n=new Date();return `${n.getFullYear()}-${pad(n.getMonth()+1)}-${pad(n.getDate())}`}
const examDate=()=>S.exam.d||CURSO.prova;
function addDays(iso,n){const [y,m,d]=iso.split('-').map(Number);const t=new Date(y,m-1,d+n);return `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`}
/* plano com datas fixas (d) ou contadas a partir da prova (o = dias antes) */
const planDays=()=>PLANO.map(p=>p.d?Object.assign({k:p.d},p):Object.assign({},p,{d:addDays(examDate(),-p.o),k:'o'+p.o}));
function dayDiff(iso){const [y,m,d]=iso.split('-').map(Number);const t=new Date(y,m-1,d),n=new Date();return Math.round((t-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/DAY)}
function fmtDay(iso){const [y,m,d]=iso.split('-').map(Number);const t=new Date(y,m-1,d);return `${WD[t.getDay()]}, ${pad(d)}/${pad(m)}`}
function renderHeader(){
  const n=dayDiff(examDate());$('cd-d').textContent=fmtDay(examDate());
  const N=$('cd-n'),L=$('cd-l');
  if(n>1){N.textContent=n;L.textContent='dias para a prova'}
  else if(n===1){N.textContent='1';L.textContent='dia: a prova é amanhã'}
  else if(n===0){N.textContent='今天';L.textContent='a prova é hoje. 加油！'}
  else{N.textContent='✓';L.textContent='a prova já passou'}
  const iso=todayISO(),day=planDays().find(p=>p.d===iso),el=$('today');
  if(day){const done=day.it.filter((_,i)=>S.plan[day.k+':'+i]&&S.plan[day.k+':'+i].v).length;
    el.innerHTML=`<span>Hoje:</span> <b>${esc(day.t)}</b> <span>· ${done} de ${day.it.length} feitos</span> <a href="#plano">ver o plano →</a>`}
  else el.innerHTML=`<a href="#plano">Plano de estudo →</a>`;
}

/* ================= router ================= */
const VIEWS=['cartoes','gramatica','exercicios','simulado','videos','plano'];
let gramDone=false,vidDone=false;
function route(){
  const h=location.hash.slice(1);
  const curV=(document.querySelector('.view:not([hidden])')||{id:'v-cartoes'}).id.slice(2);
  const v=VIEWS.includes(h)?h:curV;
  VIEWS.forEach(x=>{$('v-'+x).hidden=x!==v});
  document.querySelectorAll('.tab').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(v==='gramatica'&&!gramDone)renderGram();
  if(v==='videos'&&!vidDone)renderVideos();
  if(v==='plano')renderPlan();
  if(v==='exercicios'&&$('x-run').hidden)renderHub();
  if(v==='simulado'&&$('s-run').hidden)renderSimIntro();
  const top=document.querySelector('main').getBoundingClientRect().top+scrollY-64;
  if(scrollY>top)scrollTo(0,Math.max(0,top));
}
addEventListener('hashchange',route);
function go(v){if(location.hash!=='#'+v)location.hash=v;else route()}

/* ================= flashcards ================= */
let Q=[],cur=null,flipped=false,LIST=[],pyRes=null;
function renderDeckChips(){
  $('decks').innerHTML=DECK_CHIPS.map(([k,t])=>{const n=W.filter(deckFilter(k)).length;
    return `<button type="button" class="chip" data-deck="${k}" aria-pressed="${S.prefs.deck===k}">${esc(t)}<small>${n}</small></button>`}).join('');
}
function startDeck(force){buildQueue(force);showCard();renderDeckStats();renderWordList()}
function buildQueue(force){
  const ws=deckWords(),now=Date.now();
  if(force||S.prefs.deck==='errei'){Q=shuffle(ws);return}
  const due=ws.filter(w=>{const c=S.cards[w.h];return c&&c.s&&c.d<=now}).sort((a,b)=>S.cards[a.h].d-S.cards[b.h].d);
  const fresh=ws.filter(w=>{const c=S.cards[w.h];return !c||!c.s});
  Q=due.concat(fresh);
}
function cellsHTML(w,plain){
  const ta=plain?null:toneArr(w.h,w.p),chars=[...w.h],n=chars.filter(isHan).length;
  return `<div class="cells${n>3?' long':''}">${chars.map((c,i)=>isHan(c)?`<span class="cell">${GRID_SVG}<span class="${ta&&ta[i]>=0?'t'+ta[i]:''}">${esc(c)}</span></span>`:'').join('')}</div>`;
}
function picHTML(w,big){
  if(w.sw)return `<span class="sw" style="background:${w.sw}${big?';width:84px;height:84px':''}" role="img" aria-label="cor"></span>`;
  if(w.e)return `<span class="pic"${big?' style="font-size:84px"':''} role="img" aria-label="figura">${w.e}</span>`;
  return '';
}
const sayBtn=(t,cls)=>`<button type="button" class="say ${cls||'sm'}" data-say="${esc(t)}" aria-label="Ouvir">${SPK}</button>`;
function exampleHTML(x){return `<div class="exline">${sayBtn(x[0])}<div><div class="zh">${tones(x[0],x[1])}</div><div class="p">${tonePy(x[1])}</div><div class="t">${esc(x[2])}</div></div></div>`}
function topHTML(w){
  const g=GMAP[w.g],dk=Number(S.prefs.deck),ln=(w.ls||[]).includes(dk)?dk:typeof w.les==='number'?w.les:(w.ls||[])[0],les=ln&&!/^l\d/.test(w.g)?CURSO.unidade+' '+ln+' · ':'';
  return `<div class="ctop"><span>${esc(les+g.t)}${w.c?' <span class="tag book">complemento</span>':''}${w.g==='of'?' <span class="tag book">lista oficial</span>':''}</span><span>${Q.length} na fila</span></div>`;
}
function frontHTML(w){
  const m=S.prefs.mode;let face='';
  if(m==='ler'&&S.prefs.typy!==false){
    return topHTML(w)+`<div class="face" style="cursor:default"><p class="prompt">Qual é o pinyin? Digite e confira; o significado vem depois.</p>${cellsHTML(w,true)}
      <div class="pyin fc-pyin"><input type="text" id="fc-py" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ex.: hao3 → hǎo" aria-label="Digite o pinyin com tons"></div>
      <p class="kbd" style="margin-top:8px">Número do tom depois da sílaba: <b>hao3</b> vira <b>hǎo</b>, <b>lv4</b> vira <b>lǜ</b>. Enter confere.</p></div>
      <div class="acts"><button type="button" class="btn" data-act="pycheck">Conferir</button><button type="button" class="btn ghost small" data-act="flip">Não sei, virar</button></div>`;
  }
  if(m==='ler')face=`<p class="prompt">O que significa? Diga também o pinyin.</p>${cellsHTML(w)}`;
  else if(m==='ouvir')face=`<p class="prompt">Ouça. Qual é o hanzi e o que significa?</p><button type="button" class="say big" data-act="play" aria-label="Ouvir a palavra">${SPK}</button>`;
  else face=`<p class="prompt">Escreva em hanzi e pinyin (no papel ou na folha de escrita).</p><div class="ptbig">${esc(w.t)}</div>${picHTML(w)}`;
  return topHTML(w)+`<div class="face" data-act="flip" role="button" tabindex="0" aria-label="Virar o cartão">${face}</div><div class="acts"><button type="button" class="btn" data-act="flip">Virar o cartão</button>${m==='escrever'?'<button type="button" class="btn ghost" data-act="write">✍ Folha de escrita</button>':''}</div>`;
}
function pyResHTML(r){return r?`<ul class="autoc fc-res"><li class="${r.ok?'ok':'bad'}"><b>Pinyin:</b> ${esc(r.ok?'certo!'+(r.notes&&r.notes.length?' '+r.notes.join(' '):''):r.msg)}</li></ul>`:''}
function midHTML(w,r){
  return topHTML(w)+`<div class="face" style="cursor:default">${cellsHTML(w)}<div class="back-py">${tonePy(w.p)}</div>${pyResHTML(r)}<p class="prompt" style="margin-top:14px">E o significado? Pense antes de revelar.</p></div>
  <div class="acts"><div style="display:flex;gap:8px;justify-content:center;width:100%"><button type="button" class="say" data-act="play" aria-label="Ouvir a palavra">${SPK}</button><button type="button" class="btn" data-act="flip">Ver o significado</button></div></div>`;
}
function pyCheck(){
  const inp=$('fc-py');if(!cur||!inp)return;const v=inp.value.trim();
  if(!v){toast('Digite o pinyin primeiro (ou toque em "Não sei, virar").');inp.focus();return}
  pyRes=checkPinyin(v,[{h:cur.h,p:cur.p}]);
  $('card').innerHTML=midHTML(cur,pyRes);
  if(S.prefs.auto!==false&&interacted)speak(cur.h);
  const b=$('card').querySelector('[data-act="flip"]');if(b)b.focus({preventScroll:true});
}
function backHTML(w){
  return topHTML(w)+`<div class="face" style="cursor:default">${cellsHTML(w)}<div class="back-py">${tonePy(w.p)}</div>${S.prefs.mode==='ler'?pyResHTML(pyRes):''}<div class="back-pt">${esc(w.t)}</div>${picHTML(w)}${w.n?`<div class="back-note">${esc(w.n)}</div>`:''}${w.x?exampleHTML(w.x):''}</div>
  <div class="acts"><div style="display:flex;gap:8px;justify-content:center;width:100%"><button type="button" class="say" data-act="play" aria-label="Ouvir a palavra">${SPK}</button><button type="button" class="btn ghost small" data-act="write">✍ Folha de escrita</button></div>
  <div class="grade"><button type="button" class="g-bad" data-g="0">Errei<small>tecla 1</small></button><button type="button" class="g-mid" data-g="1">Quase<small>tecla 2</small></button><button type="button" class="g-ok" data-g="2">Acertei<small>tecla 3</small></button></div></div>`;
}
function emptyHTML(){
  const ws=deckWords();
  if(!ws.length)return `<div class="face" style="cursor:default"><p class="ptbig">${S.prefs.deck==='errei'?'Nenhuma palavra marcada como "errei" ou "quase".':'Nenhuma palavra aqui.'}</p><p class="prompt">${S.prefs.deck==='errei'?'Quando você errar um cartão, ele aparece aqui para revisar antes da prova.':''}</p></div>`;
  const next=ws.map(w=>(S.cards[w.h]||{}).d||0).filter(d=>d>Date.now()).sort((a,b)=>a-b)[0];
  return `<div class="face" style="cursor:default"><p class="ptbig">Tudo em dia nesta seleção.</p><p class="prompt">${next?'A próxima revisão fica disponível '+rel(next)+'.':''} Você pode revisar de novo agora ou escolher outra lição.</p></div><div class="acts"><button type="button" class="btn" data-act="again">Revisar todas agora</button></div>`;
}
function showCard(){
  flipped=false;pyRes=null;cur=Q[0]||null;const el=$('card');
  if(!cur){el.innerHTML=emptyHTML();return}
  el.innerHTML=frontHTML(cur);
  const inp=$('fc-py');
  if(inp){inp.addEventListener('input',()=>liveTone(inp));inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();pyCheck()}});
    if(!COARSE.matches&&!document.querySelector('.view:not([hidden]) input:focus'))setTimeout(()=>{if($('fc-py')&&!$('v-cartoes').hidden)try{$('fc-py').focus({preventScroll:true})}catch(e){}},30)}
  if(S.prefs.mode==='ouvir'&&interacted)setTimeout(()=>{if(cur&&!flipped)speak(cur.h)},180);
}
function flip(){if(!cur||flipped)return;flipped=true;$('card').innerHTML=backHTML(cur);if(S.prefs.mode!=='ouvir'&&S.prefs.auto!==false&&interacted&&!pyRes)speak(cur.h)}
function doGrade(r){
  if(!cur||!flipped)return;const w=cur;gradeCard(w,r);Q.shift();
  if(r===0)Q.splice(Math.min(3,Q.length),0,w);else if(r===1)Q.splice(Math.min(7,Q.length),0,w);
  showCard();renderDeckStats();updateDots();
  if(S.prefs.deck!=='errei')renderDeckChipsCount();
}
function renderDeckChipsCount(){const b=document.querySelector('[data-deck="errei"] small');if(b)b.textContent=W.filter(deckFilter('errei')).length}
function renderDeckStats(){
  const ws=deckWords(),now=Date.now();let due=0,neu=0,ok=0,mid=0,bad=0;
  ws.forEach(w=>{const c=S.cards[w.h];if(!c||!c.s){neu++;return}if(c.d<=now)due++;if(c.b>=3)ok++;else if(c.r===0)bad++;else mid++});
  const n=ws.length||1,all=W.filter(inCourse),allOk=all.filter(w=>status(w)==='ok').length;
  $('deckstats').innerHTML=`<h3>${esc(deckTitle(S.prefs.deck))} · ${ws.length} palavras</h3>
  <div class="stats"><div class="stat"><b>${due}</b><span>para revisar agora</span></div><div class="stat"><b>${neu}</b><span>ainda não vistas</span></div><div class="stat"><b>${ok}</b><span>dominadas</span></div></div>
  <div class="bar" aria-hidden="true"><i class="b-ok" style="width:${ok/n*100}%"></i><i class="b-mid" style="width:${mid/n*100}%"></i><i class="b-bad" style="width:${bad/n*100}%"></i></div>
  <p class="kbd" style="margin:8px 0 0">No curso todo: <b>${allOk}</b> de ${all.length} palavras dominadas.</p>`;
}
function renderWordList(){
  const q=$('q').value.trim();let ws;
  if(q){const qn=norm(q),ql=q.toLowerCase();ws=W.filter(w=>w.h.includes(q)||norm(w.p).includes(qn)||w.t.toLowerCase().includes(ql));$('wl-title').textContent=`Busca: ${ws.length} resultado${ws.length===1?'':'s'}`}
  else{ws=deckWords();$('wl-title').textContent='Palavras · '+deckTitle(S.prefs.deck)}
  LIST=ws;
  $('wlist').innerHTML=ws.length?ws.map((w,k)=>`<button type="button" class="w" data-k="${k}" aria-label="${esc(w.h+' '+w.t)}: abrir folha de escrita"><span class="h${[...w.h].length>=4?' long':''}">${tones(w.h,w.p)}</span><span class="m"><span class="pt">${esc(w.t)}</span></span><span class="dot ${dotCls(w)}" style="margin-left:auto" aria-hidden="true"></span></button>`).join(''):'<p class="empty">Nada encontrado.</p>';
}
function updateDots(){document.querySelectorAll('#wlist .w').forEach(b=>{const w=LIST[+b.dataset.k];const d=b.querySelector('.dot');if(w&&d)d.className='dot '+dotCls(w)})}
function applyPrefs(){
  document.body.classList.toggle('tones',S.prefs.tones!==false);
  $('t-tones').checked=S.prefs.tones!==false;$('t-py').checked=S.prefs.py!==false;$('t-auto').checked=S.prefs.auto!==false;$('t-typy').checked=S.prefs.typy!==false;$('t-typy').closest('label').hidden=S.prefs.mode!=='ler';
  document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.prefs.mode));
  document.querySelectorAll('.t-slow').forEach(x=>{x.checked=!!S.prefs.slow});
}
$('decks').addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(!b)return;S.prefs.deck=b.dataset.deck;saveLocal();renderDeckChips();$('q').value='';startDeck()});
$('modes').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;S.prefs.mode=b.dataset.m;saveLocal();applyPrefs();showCard()});
$('t-tones').addEventListener('change',e=>{S.prefs.tones=e.target.checked;saveLocal();applyPrefs()});
$('t-py').addEventListener('change',e=>{S.prefs.py=e.target.checked;saveLocal()});
$('t-auto').addEventListener('change',e=>{S.prefs.auto=e.target.checked;saveLocal()});
$('t-typy').addEventListener('change',e=>{S.prefs.typy=e.target.checked;saveLocal();if(!flipped)showCard()});
document.addEventListener('change',e=>{if(e.target.classList.contains('t-slow')){S.prefs.slow=e.target.checked;saveLocal();applyPrefs()}});
$('q').addEventListener('input',()=>renderWordList());
$('wlist').addEventListener('click',e=>{const b=e.target.closest('.w');if(b)openSheet(LIST,+b.dataset.k,false)});
$('card').addEventListener('click',e=>{
  const g=e.target.closest('[data-g]');if(g){doGrade(+g.dataset.g);return}
  const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='play'){if(cur)speak(cur.h);return}
  if(act==='flip')flip();
  else if(act==='pycheck')pyCheck();
  else if(act==='write'&&cur)openSheet([cur],0,S.prefs.mode==='escrever'&&!flipped);
  else if(act==='again')startDeck(true);
});

/* ================= writing sheet ================= */
let SH={list:[],k:0,quiz:false,revealed:false},HWS='idle',STROKES=null,writers=[];
function ensureHW(){
  if(HWS!=='idle')return;HWS='loading';
  const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.3/dist/hanzi-writer.min.js';s.async=true;
  const pS=new Promise((res,rej)=>{s.onload=res;s.onerror=rej});document.head.appendChild(s);
  const pD=fetch(APP.tracos||'tracos.json').then(r=>{if(!r.ok)throw new Error('tracos');return r.json()});
  Promise.all([pS,pD]).then(([,d])=>{STROKES=d;HWS='ready';if(!$('sheet').hidden)mountWriters()}).catch(()=>{HWS='fail'});
}
function openSheet(list,k,quiz){
  SH={list,k,quiz:!!quiz,revealed:false};$('sheet').hidden=false;$('scrim').hidden=false;document.body.style.overflow='hidden';
  renderSheet();$('sh-close').focus();ensureHW();
}
function closeSheet(){$('sheet').hidden=true;$('scrim').hidden=true;document.body.style.overflow='';writers=[]}
function renderSheet(keep){
  const w=SH.list[SH.k],hide=SH.quiz&&!SH.revealed,ta=toneArr(w.h,w.p);
  const items=[...w.h].map((c,i)=>({c,t:ta?ta[i]:-1})).filter(x=>isHan(x.c));
  $('sh-big').innerHTML=hide?'？':tones(w.h,w.p);$('sh-py').innerHTML=hide?'':tonePy(w.p);$('sh-pt').textContent=w.t;
  $('sh-mdbg').href='https://www.mdbg.net/chinese/dictionary?page=worddict&wdrst=0&wdqb='+encodeURIComponent(w.h);
  $('sh-reveal').hidden=!hide;$('sh-anim').hidden=true;$('sh-quiz').hidden=true;
  $('sh-prev').hidden=$('sh-next').hidden=SH.list.length<2;
  $('sh-rows').innerHTML=items.map(x=>`<div class="srow">
    <div class="scell">${GRID_SVG}<div class="model ${hide?'q':(x.t>=0?'t'+x.t:'')}">${hide?'?':esc(x.c)}</div><div class="hw" data-c="${esc(x.c)}"></div></div>
    <div class="scell">${GRID_SVG}${hide?'':`<div class="model ghost">${esc(x.c)}</div>`}<canvas></canvas></div>
    <div class="scell">${GRID_SVG}<canvas></canvas></div>
    <div class="scell">${GRID_SVG}<canvas></canvas></div></div>`).join('');
  requestAnimationFrame(()=>{
    const cvs=[...$('sh-rows').querySelectorAll('canvas')];
    cvs.forEach((cv,i)=>{setupCanvas(cv);if(keep&&keep[i]){const img=new Image();img.onload=()=>{const ctx=cv.getContext('2d');ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(img,0,0,cv.width,cv.height);ctx.restore()};img.src=keep[i]}});
    mountWriters();
  });
}
function mountWriters(){
  writers=[];
  if(HWS!=='ready'||!window.HanziWriter||$('sheet').hidden)return;
  if(SH.quiz&&!SH.revealed)return;
  document.querySelectorAll('#sh-rows .hw').forEach(el=>{
    const c=el.dataset.c;if(!STROKES[c])return;
    const box=el.parentElement,size=Math.floor(box.clientWidth),model=box.querySelector('.model');
    const col=getComputedStyle(model).color;model.style.visibility='hidden';el.innerHTML='';
    try{
      const wr=HanziWriter.create(el,c,{width:size,height:size,padding:Math.round(size*.07),showOutline:true,strokeColor:col,outlineColor:cssVar('--line2'),drawingColor:cssVar('--ink'),highlightColor:cssVar('--gold'),drawingWidth:Math.max(8,Math.round(size/16)),strokeAnimationSpeed:1.1,delayBetweenStrokes:160,
        charDataLoader:(ch,ok,bad)=>{STROKES[ch]?ok(STROKES[ch]):bad(new Error('sem dados'))}});
      writers.push({wr,el,c,model});
    }catch(e){model.style.visibility=''}
  });
  $('sh-anim').hidden=$('sh-quiz').hidden=!writers.length;
}
async function animAll(){for(const x of writers){x.wr.showCharacter();await new Promise(r=>x.wr.animateCharacter({onComplete:r}))}}
function quizAll(i=0){
  if(i>=writers.length){toast('Muito bem! Agora escreva sozinho nas casas ao lado.');return}
  if(i===0)toast('Desenhe cada traço na casa Modelo, na ordem certa. Errou 3 vezes, ele mostra a dica.');
  writers[i].wr.quiz({showHintAfterMisses:3,onComplete:()=>setTimeout(()=>quizAll(i+1),350)});
}
const COARSE=window.matchMedia?matchMedia('(pointer:coarse)'):{matches:false};
function setupCanvas(cv,opt){
  opt=opt||{};
  const r=cv.getBoundingClientRect(),d=window.devicePixelRatio||1;
  cv.width=Math.max(1,Math.round(r.width*d));cv.height=Math.max(1,Math.round(r.height*d));
  const ctx=cv.getContext('2d');ctx.scale(d,d);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=cssVar('--ink')||'#141A22';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=Math.max(4,r.width/20);
  /* no celular, o quadradinho é pequeno demais: um toque abre o quadro em tela cheia */
  if(!opt.big&&COARSE.matches){
    cv.style.touchAction='manipulation';if(cv.parentElement)cv.parentElement.style.touchAction='manipulation';
    cv.onclick=()=>openPad(cv);cv.setAttribute('aria-label','Abrir quadro grande para escrever');
    return;
  }
  let drawing=false,last=null;const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  cv.onpointerdown=e=>{if(opt.onStart)opt.onStart(ctx);drawing=true;last=pos(e);try{cv.setPointerCapture(e.pointerId)}catch(x){}ctx.beginPath();ctx.arc(last[0],last[1],ctx.lineWidth/2,0,Math.PI*2);ctx.fill();e.preventDefault()};
  cv.onpointermove=e=>{if(!drawing)return;const p=pos(e);ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();last=p;e.preventDefault()};
  cv.onpointerup=cv.onpointercancel=()=>{drawing=false};
  if(!opt.big){
    cv.ondblclick=()=>openPad(cv);
    const cell=cv.parentElement;
    if(cell&&!cell.querySelector('.expand')){
      const b=document.createElement('button');b.type='button';b.className='expand';b.title='Abrir o quadro grande';b.setAttribute('aria-label','Abrir o quadro grande para escrever');
      b.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.onclick=e=>{e.stopPropagation();const c=cell.querySelector('canvas');if(c)openPad(c)};
      cell.appendChild(b);
    }
  }
}
/* ---------- quadro grande (tela cheia) ---------- */
let PAD=null;
function clearCv(cv){const c=cv.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.restore()}
function copyCv(from,to){clearCv(to);const c=to.getContext('2d');c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(from,0,0,from.width,from.height,0,0,to.width,to.height);c.restore()}
function openPad(cv){
  const scope=cv.closest('#sh-rows,.minicanvas'),list=scope?[...scope.querySelectorAll('canvas')]:[cv];
  PAD={list,i:Math.max(0,list.indexOf(cv)),show:null};
  $('pad').hidden=false;document.body.style.overflow='hidden';loadPad();
}
function loadPad(){
  const cv=PAD.list[PAD.i],cell=cv.parentElement,row=cv.closest('.srow'),inSheet=!!cv.closest('#sh-rows');
  const hidden=inSheet&&SH.quiz&&!SH.revealed,hw=row&&row.querySelector('.hw');
  const c=(!hidden&&hw)?hw.dataset.c:'';
  if(PAD.show===null)PAD.show=!!cell.querySelector('.model.ghost');
  const w=inSheet?SH.list[SH.k]:null;
  $('pad-c').innerHTML=w&&!hidden?tones(w.h,w.p):(inSheet?'？':'');
  $('pad-py').innerHTML=w&&!hidden?tonePy(w.p)+' · '+esc(w.t):(w?esc(w.t):'Escreva no quadro');
  const area=$('pad-area').getBoundingClientRect(),sz=Math.max(160,Math.min(760,Math.floor(Math.min(area.width,area.height)-4)));
  const box=$('pad-box');box.style.width=box.style.height=sz+'px';
  box.innerHTML=GRID_SVG+(c?`<div class="model ghost" id="pad-model" style="font-size:${Math.round(sz*.82)}px"${PAD.show?'':' hidden'}>${esc(c)}</div>`:'')+'<canvas></canvas>';
  const big=box.querySelector('canvas');PAD.big=big;PAD.undo=[];
  setupCanvas(big,{big:true,onStart:ctx=>{try{PAD.undo.push(ctx.getImageData(0,0,big.width,big.height));if(PAD.undo.length>30)PAD.undo.shift()}catch(e){}}});
  copyCv(cv,big);
  $('pad-ghost').hidden=!c;$('pad-ghost').textContent=PAD.show?'Esconder modelo':'Mostrar modelo';$('pad-ghost').setAttribute('aria-pressed',PAD.show?'true':'false');
  $('pad-next').hidden=PAD.list.length<2;
  $('pad-pos').textContent=PAD.list.length>1?`Quadrado ${PAD.i+1} de ${PAD.list.length}`:'';
}
function savePad(){if(PAD&&PAD.big)copyCv(PAD.big,PAD.list[PAD.i])}
function closePad(){savePad();PAD=null;$('pad').hidden=true;if($('sheet').hidden)document.body.style.overflow=''}
$('pad-done').onclick=closePad;$('pad-close').onclick=closePad;
$('pad-clear').onclick=()=>{if(PAD){PAD.undo.push(PAD.big.getContext('2d').getImageData(0,0,PAD.big.width,PAD.big.height));clearCv(PAD.big)}};
$('pad-undo').onclick=()=>{if(PAD&&PAD.undo.length)PAD.big.getContext('2d').putImageData(PAD.undo.pop(),0,0)};
$('pad-next').onclick=()=>{if(!PAD)return;savePad();PAD.i=(PAD.i+1)%PAD.list.length;PAD.show=null;loadPad()};
$('pad-ghost').onclick=()=>{if(!PAD)return;PAD.show=!PAD.show;const m=$('pad-model');if(m)m.hidden=!PAD.show;$('pad-ghost').textContent=PAD.show?'Esconder modelo':'Mostrar modelo';$('pad-ghost').setAttribute('aria-pressed',PAD.show?'true':'false')};
let padRz=null;addEventListener('resize',()=>{if(!PAD)return;clearTimeout(padRz);padRz=setTimeout(()=>{if(PAD){savePad();loadPad()}},200)});
function resetCanvas(cv){const n=cv.cloneNode();cv.replaceWith(n);setupCanvas(n)}
$('sh-close').onclick=closeSheet;$('scrim').onclick=closeSheet;
$('sh-say').innerHTML=SPK;$('sh-say').onclick=()=>speak(SH.list[SH.k].h);
$('sh-clear').onclick=()=>$('sh-rows').querySelectorAll('canvas').forEach(resetCanvas);
$('sh-reveal').onclick=()=>{const keep=[...$('sh-rows').querySelectorAll('canvas')].map(c=>c.toDataURL());SH.revealed=true;renderSheet(keep);speak(SH.list[SH.k].h)};
$('sh-anim').onclick=()=>animAll();
$('sh-quiz').onclick=()=>quizAll(0);
function sheetStep(d){if(SH.list.length<2)return;SH.k=(SH.k+d+SH.list.length)%SH.list.length;SH.revealed=false;renderSheet()}
$('sh-prev').onclick=()=>sheetStep(-1);$('sh-next').onclick=()=>sheetStep(1);

/* ================= grammar ================= */
const pureZh=s=>/^[\p{Script=Han}·、？。！，：\s〇]+$/u.test(s);
function cellHTML(t,py){
  if(/^\d+$/.test(t))return `<span style="font-variant-numeric:tabular-nums">${esc(t)}</span>`;
  if(/\p{Script=Han}/u.test(t)){const a=py&&toneArr(t,py);return a?tones(t,py):esc(t)}
  return esc(t);
}
function videoRows(list){return list.map(v=>`<a class="vid" href="${esc(v.u)}" target="_blank" rel="noopener"><span class="lang ${esc(v.l)}">${esc(v.l)}</span><span><span class="vt">${esc(v.t)}</span><br><span class="vc">${esc(v.c)}${v.d?' · '+esc(v.d):''}</span></span><span class="go">YouTube ↗</span></a>`).join('')}
function fonteTag(s){const f=(CURSO.fontes||{})[s];return f?`<span class="tag${f[0]?' book':''}">${esc(f[1])}</span>`:''}
function gboxHTML(g){
  const vids=VIDEOS.filter(v=>v.g.includes(g.id));
  const tb=g.tb?`<div class="tbl"><table>${g.tb.map(r=>{const say=[r[0],r[2],r[1]].find(x=>x&&pureZh(x));const c1py=/\p{Script=Han}/u.test(r[0])&&!/\p{Script=Han}/u.test(r[1])?r[1]:'';
      return `<tr><td>${cellHTML(r[0],c1py)}${say?' '+sayBtn(say):''}</td><td class="${/\p{Script=Han}/u.test(r[1])?'hz':'py'}">${/\p{Script=Han}/u.test(r[1])?esc(r[1]):tonePy(r[1])}</td><td${pureZh(r[2])?' class="hz" style="font-size:18px"':''}>${esc(r[2])}</td></tr>`}).join('')}</table></div>`:'';
  return `<article class="gbox" id="gp-${esc(g.id)}">
    <h3><span class="hz">${esc(g.zh)}</span><span>${esc(g.t.startsWith(g.zh)?g.t.slice(g.zh.length).replace(/^[:：\s]+/,''):g.t)}</span>${fonteTag(g.src)}</h3>
    <p class="r">${esc(g.r)}</p>
    ${g.f?`<div class="form">${g.f.map(x=>`<code>${esc(x)}</code>`).join('')}</div>`:''}
    ${g.b?`<ul>${g.b.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
    ${tb}
    ${g.ex?`<div class="exs">${g.ex.map(e=>`<div class="ex">${sayBtn(e[0])}<div><span class="zh">${tones(e[0],e[1])}</span><span class="p">${tonePy(e[1])}</span><span class="t">${esc(e[2])}</span></div></div>`).join('')}</div>`:''}
    ${g.c?`<div class="care"><b>Atenção:</b> ${esc(g.c)}</div>`:''}
    ${vids.length?`<div class="vids">${videoRows(vids)}</div>`:''}
  </article>`;
}
function renderGram(){
  gramDone=true;
  $('gnav').innerHTML=LICOES.map(l=>`<a href="#gramatica" data-gl="${l.n}">${esc(CURSO.unidade)} ${l.n}<span>${esc(l.zh)}</span></a>`).join('');
  $('glist').innerHTML=LICOES.map(l=>{const gs=GRAMATICA.filter(g=>g.l===l.n);
    return `<section class="lesson" id="gl-${l.n}"><header><span class="ln">${esc(CURSO.unidade)} ${l.n}</span><span class="zh">${esc(l.zh)}</span><span class="pt">${esc(l.pt)}${l.nota?' · '+esc(l.nota):''}</span></header>${gs.map(gboxHTML).join('')}</section>`}).join('');
}
$('gnav').addEventListener('click',e=>{const a=e.target.closest('[data-gl]');if(!a)return;e.preventDefault();const s=$('gl-'+a.dataset.gl);if(s)s.scrollIntoView({behavior:'smooth',block:'start'})});

/* ================= videos ================= */
function renderVideos(){
  vidDone=true;const groups=[];
  VIDEO_TEMAS.filter(t=>t.id==='v-prova').forEach(t=>groups.push({id:t.id,t:t.t,s:t.s,v:VIDEOS.filter(v=>v.g.includes(t.id))}));
  GRAMATICA.forEach(g=>{const v=VIDEOS.filter(x=>x.g[0]===g.id);if(v.length)groups.push({id:'vg-'+g.id,t:`${g.zh} · ${g.t}`,s:CURSO.unidade+' '+g.l,v})});
  VIDEO_TEMAS.filter(t=>t.id!=='v-prova').forEach(t=>groups.push({id:t.id,t:t.t,s:t.s,v:VIDEOS.filter(v=>v.g.includes(t.id))}));
  $('vlist').innerHTML=`<div class="vgroups">${groups.map(g=>`<div class="vgroup" id="${esc(g.id)}"><h3>${esc(g.t)}</h3><p>${esc(g.s)}</p><div class="vlist">${videoRows(g.v)}</div></div>`).join('')}</div>`;
}

/* ================= exercises: building blocks ================= */
const PYON=()=>S.prefs.py!==false;
const playBig='<div style="display:flex;justify-content:center;margin:6px 0 2px"><button type="button" class="say big" data-r="play" aria-label="Ouvir de novo">'+SPK+'</button></div>';
const zhLine=(zh,py)=>`<div class="qzh">${tones(zh,py)}</div>${PYON()?`<div class="qpy">${tonePy(py)}</div>`:''}`;
const trans=(zh,py,pt)=>`<div style="display:flex;gap:8px;align-items:flex-start">${sayBtn(zh)}<div><div class="zh">${tones(zh,py)}</div><div style="font-size:14px">${tonePy(py)}</div>${pt?`<div style="font-size:14px">${esc(pt)}</div>`:''}</div></div>`;
const dlgTrans=(d,q,qp)=>`<div class="dlg">${d.map(l=>`<div class="ln"><b>${l[0]==='女'?'女 mulher':'男 homem'}</b>${tones(l[1],l[2])}<div style="font-size:13px;color:var(--muted);font-family:var(--f-body)">${tonePy(l[2])}</div></div>`).join('')}${q?`<div class="ln"><b>问 pergunta</b>${tones(q,qp)}</div>`:''}</div>`;
const optZh=x=>`<span><span class="hz">${esc(x)}</span>${PYON()&&pyOf(x)?`<br><small style="color:var(--muted)">${esc(pyOf(x))}</small>`:''}</span>`;
const pic=e=>`<span class="pic">${e}</span>`;
function bigPic(w){return `<div style="display:flex;justify-content:center;margin:4px 0">${picHTML(w,true)}</div>`}
const PIC_EXCL=new Set(CURSO.picExcl||[]);
const PICS=W.filter(w=>inCourse(w)&&(w.e||w.sw)&&!PIC_EXCL.has(w.h));
const zhSum=(zh,py)=>`<span class="zh">${tones(zh,py)}</span> <span style="color:var(--muted)">${esc(py)}</span>`;

const MK={
  'aud-frase':n=>sample(FRASE_IMG,n||8).map(f=>{const opts=shuffle([f.e,...sample(FRASE_IMG.filter(x=>x.e!==f.e),2).map(x=>x.e)]);
    return {type:'mc',ins:'<span class="hz">听录音，选择对应的图片。</span> Ouça a frase e escolha a figura.',prompt:playBig,audio:()=>speak(f.s),opts:opts.map(pic),a:opts.indexOf(f.e),cls:'pics',after:trans(f.s,f.p),sum:`${zhSum(f.s,f.p)} → ${f.e}`}}),
  'aud-dlgimg':n=>{const all=sample(DIALOGO_IMG,Math.min(n||10,DIALOGO_IMG.length)),out=[];
    for(let i=0;i<all.length;i+=5){const ds=all.slice(i,i+5),used=new Set(ds.map(d=>d.e));const pics=shuffle([...ds.map(d=>d.e),...sample(DIALOGO_IMG.map(f=>f.e).filter(e=>!used.has(e)),1)]);
      ds.forEach(d=>out.push({type:'mc',ins:'<span class="hz">听对话，选择对应的图片。</span> Ouça o diálogo e escolha a figura (sobra uma).',prompt:playBig,audio:()=>speakDialog(d.d),opts:pics.map(pic),a:pics.indexOf(d.e),cls:'pics6',after:dlgTrans(d.d),sum:`${d.d.map(l=>esc(l[1])).join(' ')} → ${d.e}`}))}
    return out},
  'aud-resp':n=>{const all=PARES.flatMap(s=>s.it);return sample(all,n||8).map(r=>{const opts=shuffle([r,...sample(all.filter(x=>x[2]!==r[2]),2)]);
    return {type:'mc',ins:'<span class="hz">听句子，选择正确的回答。</span> Ouça a frase e escolha a resposta certa.',prompt:playBig,audio:()=>speak(r[0]),opts:opts.map(o=>`<span><span class="hz">${tones(o[2],o[3])}</span>${PYON()?`<br><small style="color:var(--muted)">${tonePy(o[3])}</small>`:''}</span>`),a:opts.indexOf(r),after:trans(r[0],r[1])+trans(r[2],r[3]),sum:`${zhSum(r[0],r[1])} → <span class="zh">${esc(r[2])}</span>`}})},
  'aud-texto':n=>sample(ESCUTA,n||6).map(o=>({type:'mc',ins:'<span class="hz">听短文，回答问题。</span> Ouça o trecho e a pergunta (问), depois responda.',prompt:playBig,audio:()=>{speak(o.s);speak('问：'+o.q,{queue:true})},opts:o.o.map(optZh),a:o.a,after:trans(o.s,o.p)+`<div class="qzh" style="font-size:18px;margin-top:8px">问：${tones(o.q,o.qp)}</div>`,sum:`${zhSum(o.q,o.qp)} → <span class="zh">${esc(o.o[o.a])}</span>`})),
  'frase-palavra':n=>sample(W.filter(w=>inCourse(w)&&w.x),n||5).map(w=>({type:'self',ins:'<span class="hz">用词造句。</span> Escreva uma frase com esta palavra (no papel).',prompt:`<div class="qzh" style="text-align:center;font-size:40px">${tones(w.h,w.p)}</div><div style="text-align:center">${tonePy(w.p)} · ${esc(w.t)}</div>`,answer:`<div class="kbd" style="margin-bottom:6px">Um exemplo de frase certa:</div>${trans(w.x[0],w.x[1],w.x[2])}`,sum:`${zhSum(w.h,w.p)}: <span class="zh">${esc(w.x[0])}</span>`})),
  'aud-dlg':n=>sample(DIALOGOS,n||8).map(d=>({type:'mc',ins:'<span class="hz">听对话，选择正确答案。</span> Ouça o diálogo e a pergunta (问), depois responda.',prompt:playBig,audio:()=>speakDialog(d.d,d.q),opts:d.o.map(optZh),a:d.a,after:dlgTrans(d.d,d.q,d.qp),sum:`${zhSum(d.q,d.qp)} → <span class="zh">${esc(d.o[d.a])}</span>`})),
  'tons':n=>{const pool=W.filter(w=>inCourse(w)&&!/[A-Z]/.test(w.p)&&[...w.h].filter(isHan).length<=3&&sylSpans(w.p).some(x=>sylTone(x.s)>0));
    return sample(pool,n||12).map(w=>{const sp=sylSpans(w.p),mk=sp.map((x,j)=>sylTone(x.s)>0?j:-1).filter(j=>j>=0);const opts=new Set([w.p]);let g=0;
      while(opts.size<4&&g++<80){const ch={};sample(mk,1+(mk.length>1&&Math.random()<.5?1:0)).forEach(j=>{const t=sylTone(sp[j].s);const c=[1,2,3,4].filter(x=>x!==t);ch[j]=c[Math.floor(Math.random()*c.length)]});opts.add(variant(w.p,ch))}
      const arr=shuffle([...opts]);
      return {type:'mc',ins:'Ouça e escolha o pinyin com os tons certos.',prompt:playBig,audio:()=>speak(w.h),opts:arr.map(p=>`<span style="font-size:19px;font-weight:600">${esc(p)}</span>`),a:arr.indexOf(w.p),after:`<span class="zh" style="font-size:22px">${tones(w.h,w.p)}</span> ${tonePy(w.p)} · ${esc(w.t)}`,sum:zhSum(w.h,w.p)}})},
  'fig-certo':n=>sample(PICS,n||12).map(w=>{const match=Math.random()<.5,heard=match?w:sample(PICS.filter(x=>x.h!==w.h&&(x.e||x.sw)!==(w.e||w.sw)),1)[0];
    return {type:'mc',ins:'<span class="hz">听录音，判断对错。</span> A figura combina com o que você ouviu?',prompt:bigPic(w)+playBig,audio:()=>speak(heard.h),opts:['<span style="font-size:22px">✓</span>&nbsp;Combina','<span style="font-size:22px">✗</span>&nbsp;Não combina'],a:match?0:1,
      after:`Você ouviu <span class="zh">${tones(heard.h,heard.p)}</span> ${tonePy(heard.p)} (${esc(heard.t)}).${match?'':` A figura é <span class="zh">${tones(w.h,w.p)}</span> (${esc(w.t)}).`}`,sum:`ouviu ${zhSum(heard.h,heard.p)}; figura: ${esc(w.t)}`}}),
  'ditado':n=>sample(W.filter(w=>inCourse(w)&&[...w.h].filter(isHan).length<=2&&!/[A-Z]/.test(w.p)),n||10).map(w=>({type:'self',ins:'Ditado de pinyin'+(CURSO.ditado?', '+CURSO.ditado:'')+': ouça e digite o pinyin com o tom.',prompt:playBig,audio:()=>speak(w.h),py:[{h:w.h,p:w.p}],answer:`<div class="ansp">${tonePy(w.p)}</div><div class="ans">${tones(w.h,w.p)}</div><div>${esc(w.t)}</div>`,sum:zhSum(w.h,w.p)})),
  'lei-fig':()=>{const fs=sample(FRASE_IMG,5),used=new Set(fs.map(f=>f.e));const pics=shuffle([...fs.map(f=>f.e),...sample(FRASE_IMG.map(f=>f.e).filter(e=>!used.has(e)),1)]);
    return fs.map(f=>({type:'mc',ins:'<span class="hz">根据句子，选择对应的图片。</span> Leia a frase e escolha a figura (sobra uma).',prompt:zhLine(f.s,f.p),audio:null,opts:pics.map(pic),a:pics.indexOf(f.e),cls:'pics6',after:trans(f.s,f.p),sum:`${zhSum(f.s,f.p)} → ${f.e}`}))},
  'leitura':n=>sample(LEITURA,n||8).map(o=>({type:'mc',ins:'<span class="hz">阅读句子，回答问题。</span> Leia e responda a pergunta da ★.',prompt:zhLine(o.s,o.p)+`<div class="qzh" style="font-size:20px">★ ${tones(o.q,o.qp)}</div>`,opts:o.o.map(optZh),a:o.a,after:trans(o.s,o.p),sum:`${zhSum(o.q,o.qp)} → <span class="zh">${esc(o.o[o.a])}</span>`})),
  'ligar':()=>{const rounds=[sample(PICS,6),sample(PICS,6)];return rounds.map(ws=>({type:'match',weight:6,ins:'Ligue cada figura ao hanzi certo.',prompt:'',left:ws.map((w,i)=>({key:i,html:picHTML(w)})),right:ws.map((w,i)=>({key:i,html:`<span><span class="hz" style="font-size:20px">${tones(w.h,w.p)}</span><br><small>${tonePy(w.p)}</small></span>`})),after:ws.map(w=>`${w.e||''} ${tones(w.h,w.p)} ${esc(w.t)}`).join(' · '),sum:ws.map(w=>esc(w.h)).join(' · ')}))},
  'fig-escrever':n=>sample(PICS,n||10).map(w=>({type:'self',ins:'<span class="hz">看图，写汉字和拼音。</span> Veja a figura e escreva o hanzi e o pinyin.',prompt:bigPic(w),canvas:[...w.h].filter(isHan).length,py:[{h:w.h,p:w.p}],hz:w.h,answer:`<div class="ans">${tones(w.h,w.p)}</div><div class="ansp">${tonePy(w.p)}</div><div>${esc(w.t)}</div>${w.alt?`<div class="kbd">Também vale: <span class="hz">${esc(w.alt)}</span></div>`:''}`,sum:zhSum(w.h,w.p)})),
  'escrever':n=>sample(ESCREVER,n||8).map(e=>({type:'self',ins:'<span class="hz">写汉字。</span> Escreva o caractere do pinyin entre parênteses.',prompt:`<div class="qzh">${esc(e.s).replace(/（([^）]+)）/g,'<span class="blank">$1</span>')}</div>`,canvas:1,hz:e.a,answer:`<div class="ans">${esc(e.a)}</div>${trans(e.s.replace(/（[^）]+）/g,e.a),e.p)}${strokeBtn(e.a,'')}`,sum:`${esc(e.s)} → <span class="zh">${esc(e.a)}</span>`})),
  'componentes':n=>sample(COMPONENTES,n||8).map(c=>{const full=c.s.replace(/（[^）]+）/,c.c);
    return {type:'mc',ins:'Qual parte completa o caractere? (como na Escrita, parte 1)',prompt:`<div class="qzh">${esc(c.s).replace(/（([^）]+)）/,'<span class="blank">$1</span>')}</div><div class="qzh" style="font-size:44px;text-align:center">？ ＋ ${esc(c.r)}</div>`,opts:c.o.map(x=>`<span class="hz" style="font-size:30px">${esc(x)}</span>`),a:c.a,after:`<span class="zh" style="font-size:24px">${esc(c.c)}</span> = ${esc(c.o[c.a])} + ${esc(c.r)} · ${trans(full,c.p)}`,sum:`<span class="zh">${esc(c.c)}</span> = ${esc(c.o[c.a])} + ${esc(c.r)}`}}),
  'ordenar':n=>sample(ORDENAR,n||8).map(o=>({type:'order',ins:'<span class="hz">连词成句。</span> Toque nas palavras para montar esta frase:',prompt:`<div class="qpt">${esc(o.t)}</div>`,chips:o.w,accepted:o.a,answer:trans(o.a[0]+(o.p.trim().endsWith('?')?'？':'。'),o.p,o.t),sum:`<span class="zh">${esc(o.a[0])}</span>`}))
};
const strokeBtn=(c,py)=>`<p style="margin-top:10px"><button type="button" class="btn ghost small" data-stroke="${esc(c)}" data-py="${esc(py)}">✍ Ordem dos traços de ${esc(c)}</button></p>`;
if(typeof CADERNO!=='undefined')CADERNO.forEach((lc,k)=>{MK['caderno-'+k]=()=>lc.it.map(it=>{const q=esc(it.s).split(esc(it.c)).join(`<span class="blank">${esc(it.cp)}</span>`);
  return {type:'self',ins:`<span class="hz">书写练习。</span> Lição ${lc.l} · <span class="hz">${esc(lc.zh)}</span>. Escreva o caractere do pinyin (todas as lacunas são o mesmo caractere).`,
    prompt:`<div class="qzh">${q}</div><p class="kbd" style="margin-top:6px">Palavra: <b>${esc(it.wp)}</b></p>`,canvas:1,hz:it.c,
    answer:`<div class="ans">${esc(it.c)}</div><div class="ansp">${tonePy(it.cp)} · palavra <span class="hz">${tones(it.w,it.wp)}</span> ${tonePy(it.wp)}</div>${trans(it.s,it.p,it.pt)}${strokeBtn(it.c,it.cp)}`,
    sum:`<span class="zh">${esc(it.c)}</span> ${esc(it.cp)} · ${esc(it.w)}`}})});
document.addEventListener('click',e=>{const b=e.target.closest('[data-stroke]');if(!b)return;const c=b.dataset.stroke,w=BYH.get(c);
  openSheet([w||{h:c,p:b.dataset.py||'',t:''}],0)});
PREENCHER.forEach((set,k)=>{MK['preencher-'+k]=()=>set.it.map(it=>{const parts=it.s.split('（ ）'),full=it.s.replace('（ ）',set.w[it.a]);
  return {type:'mc',ins:'<span class="hz">选词填空。</span> Escolha a palavra que completa a frase (cada palavra serve para uma só frase).',prompt:`<div class="qzh">${esc(parts[0])}<span class="blank">　</span>${esc(parts[1]||'')}</div>`,opts:set.w.map(optZh),a:it.a,after:trans(full,it.p),sum:zhSum(full,it.p)}})});
PARES.forEach((set,k)=>{MK['pares-'+k]=()=>[{type:'match',weight:set.it.length,ins:'<span class="hz">为每个句子选择合适的回答。</span> Toque numa frase e depois na resposta certa (sobra uma).',prompt:'',
  left:set.it.map((r,i)=>({key:i,html:`<span><span class="hz">${tones(r[0],r[1])}</span>${PYON()?`<br><small>${tonePy(r[1])}</small>`:''}</span>`})),
  right:shuffle(set.it.map((r,i)=>({key:i,html:`<span><span class="hz">${tones(r[2],r[3])}</span>${PYON()?`<br><small>${tonePy(r[3])}</small>`:''}</span>`})).concat([{key:'x',html:`<span><span class="hz">${tones(set.x[0],set.x[1])}</span>${PYON()?`<br><small>${tonePy(set.x[1])}</small>`:''}</span>`}])),
  after:set.it.map(r=>`${esc(r[0])} → ${esc(r[2])}`).join('<br>'),sum:set.it.map(r=>`${esc(r[0])} → ${esc(r[2])}`).join('<br>')}]});
TEXTOS.forEach((tx,k)=>{MK['texto-'+k]=()=>tx.q.map(q=>({type:'mc',ins:'<span class="hz">阅读短文，回答问题。</span> Leia o texto e responda.',
  prompt:`<div class="textbox">${tones(tx.s,tx.p)}</div>${PYON()?`<details style="margin-top:6px"><summary style="cursor:pointer;font-size:14px">pinyin e tradução</summary><p style="font-size:14px">${tonePy(tx.p)}</p><p style="font-size:14px">${esc(tx.pt)}</p></details>`:`<details style="margin-top:6px"><summary style="cursor:pointer;font-size:14px">tradução</summary><p style="font-size:14px">${esc(tx.pt)}</p></details>`}<div class="qzh" style="font-size:21px;margin-top:12px">${tones(q.q,q.qp)}</div>`,
  opts:q.o.map(optZh),a:q.a,after:`Resposta completa: <span class="zh">${esc(q.r)}</span>`,sum:`${zhSum(q.q,q.qp)} → <span class="zh">${esc(q.r)}</span>`}))});
LISTAS.forEach((l,k)=>{MK['lista-'+k]=()=>l.it.map((it,i)=>({type:'self',ins:'<span class="hz">根据中文或英文提示，写出拼音或汉字。</span> '+(it.k==='py'?'Digite o pinyin (com tons).':'Escreva os caracteres e digite o pinyin.'),
  prompt:`<div class="qpt" style="font-size:24px"><span style="color:var(--muted)">${i+1}.</span> <span${/\p{Script=Han}/u.test(it.q)?' class="hz"':''}>${esc(it.q)}</span></div>`,canvas:it.k==='hz'?Math.min(4,[...it.h.split(' / ')[0]].filter(isHan).length):0,
  py:it.h.split(' / ').map((h,j)=>({h,p:it.p.split(' / ')[j]||it.p})),hz:it.k==='hz'&&[...it.h.split(' / ')[0]].filter(isHan).length<=4?it.h.split(' / ')[0]:null,
  answer:`<div class="ans">${it.h.split(' / ').map((h,j)=>tones(h,it.p.split(' / ')[j]||'')).join(' / ')}</div><div class="ansp">${tonePy(it.p)}</div>`,sum:`${esc(it.q)} → <span class="zh">${esc(it.h)}</span> ${esc(it.p)}`}))});
TRADUCAO.forEach((set,k)=>{MK['trad-'+k]=()=>set.it.map(it=>set.dir==='zh'
  ?{type:'self',ins:'<span class="hz">翻译句子。</span> Traduza para o português.',prompt:zhLine(it.q,it.p),answer:`<div class="ansp">${esc(it.h)}</div><div class="kbd">${esc(it.d)}</div>`,sum:`${esc(it.q)} → ${esc(it.h)}`}
  :{type:'self',ins:'<span class="hz">翻译句子。</span> Traduza para o chinês (escreva no papel).',prompt:`<div class="qpt" style="font-size:21px">${esc(it.q)}</div>`,answer:`<div class="ans">${tones(it.h,it.p)}</div><div class="ansp">${tonePy(it.p)}</div><div class="kbd">Ponto-chave: ${esc(it.d)}</div>`,sum:`${esc(it.q)} → <span class="zh">${esc(it.h)}</span>`})});

function scoreTxt(id){const x=S.ex[id];return x?`Melhor: ${x.best}% · última: ${x.last}%`:'Ainda não feito'}
function renderHub(){
  $('x-hub').hidden=false;$('x-run').hidden=true;
  $('xsecs').innerHTML=HUB.map(h=>Object.assign({},h,{cards:h.cards.filter(c=>c.sets?c.sets.length:MK[c.id])})).filter(h=>h.cards.length).map(h=>`<section class="xsec"><header><h3>${esc(h.sec)}</h3><span class="hz">${esc(h.zh)}</span><p>${esc(h.s)}</p></header><div class="xgrid">${h.cards.map(c=>c.sets
    ?`<div class="xcard"><b>${esc(c.t)}</b><span>${esc(c.s)}</span><div class="chips" style="margin-top:4px">${c.sets.map((t,k)=>`<button type="button" class="chip" data-ex="${c.id}-${k}" title="${esc(scoreTxt(c.id+'-'+k))}">${esc(t)}${S.ex[c.id+'-'+k]?`<small>${S.ex[c.id+'-'+k].best}%</small>`:''}</button>`).join('')}</div></div>`
    :`<button type="button" class="xcard" data-ex="${c.id}"><b>${esc(c.t)}</b><span>${esc(c.s)}</span><span class="meta"><span>${esc(scoreTxt(c.id))}</span><span class="btn small">Começar</span></span></button>`).join('')}</div></section>`).join('')
    +`<p class="kbd"><label class="tog"><input type="checkbox" class="t-slow"${S.prefs.slow?' checked':''}> Áudio mais devagar</label></p>`;
}
const EX_TITLE=id=>{for(const h of HUB)for(const c of h.cards){if(c.id===id)return c.t;if(c.sets&&id.startsWith(c.id+'-')){const k=+id.slice(c.id.length+1);return c.t+' · '+c.sets[k]}}return 'Exercício'};
function startEx(id){
  if(!MK[id])return;
  $('x-hub').hidden=true;
  runSet($('x-run'),{title:EX_TITLE(id),id,items:MK[id](),back:()=>{renderHub();scrollTo(0,0)},again:()=>startEx(id)});
}
$('xsecs').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)startEx(b.dataset.ex)});

/* ================= runner ================= */
let RUN=null;
function runSet(host,cfg){
  const items=cfg.items;let k=0,score=0;const total=items.reduce((s,it)=>s+(it.weight||1),0),log=[];
  host.hidden=false;RUN={host,cfg,pick:null,next:null};
  function show(){
    if(k>=items.length)return finish();
    const it=items[k];RUN.pick=null;RUN.next=null;
    host.innerHTML=`<div class="run-top"><h2>${esc(cfg.title)}</h2><button type="button" class="btn ghost small" data-r="exit">← Sair</button></div>
      <div class="prog"><i style="width:${k/items.length*100}%"></i></div>
      <div class="item">${it.sec?`<p class="ins" style="color:var(--ink)"><b>${esc(it.sec)}</b></p>`:''}<p class="ins">${it.ins||''} · ${k+1} de ${items.length}</p><div>${it.prompt||''}</div><div class="body"></div><div class="fbx"></div></div>
      <div class="run-foot"><span class="kbd">Pontos: ${score} de ${total}</span><span class="nx"></span></div>`;
    const body=host.querySelector('.body'),fbx=host.querySelector('.fbx'),nx=host.querySelector('.nx');
    const next=()=>{nx.innerHTML='<button type="button" class="btn" data-r="next">Próxima →</button>';RUN.next=()=>{k++;show()};const b=nx.querySelector('button');if(b)b.focus({preventScroll:true})};
    if(it.audio&&interacted)setTimeout(it.audio,300);
    if(it.type==='mc')renderMC(it,body,fbx,ok=>{if(ok)score++;log.push({it,ok,pts:ok?1:0});next()});
    else if(it.type==='self')renderSelf(it,body,fbx,ok=>{if(ok)score++;log.push({it,ok,pts:ok?1:0});k++;show()});
    else if(it.type==='order')renderOrder(it,body,fbx,ok=>{if(ok)score++;log.push({it,ok,pts:ok?1:0});next()});
    else if(it.type==='match')renderMatch(it,body,fbx,pts=>{score+=pts;log.push({it,ok:pts===it.weight,pts});next()});
  }
  host.onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const r=b.dataset.r;
    if(r==='exit'){if(hasTTS)speechSynthesis.cancel();RUN=null;host.hidden=true;cfg.back()}
    else if(r==='next'&&RUN&&RUN.next)RUN.next();
    else if(r==='play'){const it=items[k];if(it&&it.audio)it.audio()}
    else if(r==='again'){RUN=null;cfg.again()}};
  function finish(){
    RUN={host,cfg,pick:null,next:null};
    const pct=total?Math.round(score/total*100):0;
    if(cfg.id){const p=S.ex[cfg.id]||{};S.ex[cfg.id]={best:Math.max(p.best||0,pct),last:pct,n:(p.n||0)+1,t:Date.now()};persist()}
    let secs='';
    if(cfg.sections){const by={};log.forEach(x=>{const s=x.it.sec||'';by[s]=by[s]||{p:0,t:0};by[s].p+=x.pts;by[s].t+=x.it.weight||1});
      secs=`<div class="secbar">${Object.entries(by).map(([s,v])=>`<div class="stat"><b>${v.p}/${v.t}</b><span>${esc(s)}</span></div>`).join('')}</div>`}
    const miss=log.filter(x=>!x.ok);
    host.innerHTML=`<div class="run-top"><h2>${esc(cfg.title)}</h2><button type="button" class="btn ghost small" data-r="exit">← Voltar</button></div>
      <div class="item"><div class="score"><div class="big">${score}<span style="font-size:34px;color:var(--muted)"> / ${total}</span></div>
      <p>${pct}% de acerto. ${pct>=60?'Na régua do HSK (60% para passar), você passaria.':'A meta é passar de 60%, como no HSK.'}</p></div>${secs}
      ${miss.length?`<h3 style="margin:18px 0 6px;font-size:17px">Para revisar</h3><div class="misslist">${miss.map(x=>`<div class="missi">${x.it.sum||''}</div>`).join('')}</div>`:'<p style="text-align:center">Nenhum erro. 太棒了！</p>'}
      <div class="run-foot"><button type="button" class="btn" data-r="again">Fazer de novo</button><button type="button" class="btn ghost" data-r="exit">Voltar</button></div></div>`;
    renderHeader();
  }
  show();scrollTo(0,Math.min(scrollY,document.querySelector('main').getBoundingClientRect().top+scrollY-64));
}
function renderMC(it,body,fbx,done){
  const isPic=it.cls&&it.cls.startsWith('pics');
  body.innerHTML=`<div class="opts ${it.cls||''}">${it.opts.map((o,i)=>`<button type="button" class="opt${isPic?' pic':''}" data-i="${i}"><span class="k">${LETTERS[i]}</span>${o}</button>`).join('')}</div>`;
  const choose=i=>{if(body.dataset.done)return;body.dataset.done='1';const ok=i===it.a;
    body.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(+x.dataset.i===it.a)x.classList.add('right');if(+x.dataset.i===i&&!ok)x.classList.add('wrong')});
    fbx.innerHTML=`<div class="fb ${ok?'ok':'bad'}">${ok?'Certo!':'Não foi dessa vez. A certa está em verde.'}${it.after?`<div class="tr">${it.after}</div>`:''}</div>`;done(ok)};
  body.onclick=e=>{const b=e.target.closest('.opt');if(b)choose(+b.dataset.i)};
  RUN.pick=i=>{if(i<it.opts.length)choose(i)};
}
/* ===== conferência automática: pinyin digitado e hanzi traço a traço ===== */
const TONE_V={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù','ü':'ǖǘǚǜ'};
const MARK_OF={};Object.entries(TONE_V).forEach(([v,cs])=>[...cs].forEach((c,k)=>{MARK_OF[c]=[v,k+1];MARK_OF[c.toUpperCase()]=[v,k+1]}));
function markSyl(s,t){
  if(!(t>=1&&t<=4))return s;
  const low=s.toLowerCase();let i=low.indexOf('a');if(i<0)i=low.indexOf('e');if(i<0&&low.includes('ou'))i=low.indexOf('o');
  if(i<0)for(let k=low.length-1;k>=0;k--)if('iouü'.includes(low[k])){i=k;break}
  if(i<0)return s;const m=TONE_V[low[i]][t-1];
  return s.slice(0,i)+(s[i]!==low[i]?m.toUpperCase():m)+s.slice(i+1);
}
/* "hao3" vira "hǎo" enquanto a pessoa digita; v e u: viram ü */
function toneDigits(str){
  return String(str).replace(/u:/g,'ü').replace(/U:/g,'Ü').replace(/v/g,'ü').replace(/V/g,'Ü').replace(/([A-Za-zÀ-ɏ]+)([0-5])/g,(m,run,d)=>{
    const sp=sylSpans(run);if(!sp.length)return m;const last=sp[sp.length-1];
    if(last.i+last.s.length!==run.length||[...last.s].some(c=>MARK_OF[c]))return m;
    return run.slice(0,last.i)+markSyl(last.s,+d);
  });
}
function liveTone(inp){
  const v=inp.value,c=inp.selectionStart??v.length,nv=toneDigits(v);if(nv===v)return;
  const nc=toneDigits(v.slice(0,c)).length;inp.value=nv;try{inp.setSelectionRange(nc,nc)}catch(e){}
}
function pyTokens(str){
  str=toneDigits(String(str).normalize('NFC'));let base='';const tn=[];
  for(const ch of str){
    if(MARK_OF[ch]){base+=MARK_OF[ch][0];tn.push(MARK_OF[ch][1])}
    else if(/[a-zü]/i.test(ch)){base+=ch.toLowerCase();tn.push(0)}
  }
  return {base,tn};
}
function cmpPy(user,exp,hz){
  const U=pyTokens(user),E=pyTokens(exp);
  if(U.base!==E.base)return {ok:false,score:0,msg:U.base.replace(/ü/g,'u')===E.base.replace(/ü/g,'u')?'faltou o ü (em lǜ, nǚ digite v: lv4, nv3).':'as letras não batem com a resposta.'};
  const sy=sylSpans(String(exp).normalize('NFC'));let pos=0;
  const rg=sy.map(x=>{const b=pyTokens(x.s).base;const r=[pos,pos+b.length,sylTone(x.s),x.s];pos+=b.length;return r});
  if(pos!==E.base.length){const same=U.tn.every((t,i)=>t===E.tn[i]);return same?{ok:true,score:1,notes:[]}:{ok:false,score:.5,msg:'algum tom está diferente.'}}
  let hzs=hz?[...hz].filter(isHan):[];if(hzs.length!==rg.length)hzs=hzs.filter(c=>c!=='儿');if(hzs.length!==rg.length)hzs=[];
  const bad=[],notes=[];
  rg.forEach(([a,b,te,syl],i)=>{
    const ut=U.tn.slice(a,b).find(t=>t>0)||0;if(ut===te)return;
    const ch=hzs[i]||'';
    if((ch==='一'&&[1,2,4].includes(ut)&&[1,2,4].includes(te))||(ch==='不'&&[2,4].includes(ut)&&[2,4].includes(te))){notes.push(`${ch} muda de tom conforme a sílaba seguinte: aqui é ${syl}.`);return}
    if(te===0&&ut){notes.push(`${syl} é tom neutro, mas o tom cheio também se ouve.`);return}
    bad.push(`${E.base.slice(a,b)}: ${ut?`você pôs ${ut}º tom`:'faltou o tom'}, é ${te?te+'º':'neutro'} (${syl})`);
  });
  return bad.length?{ok:false,score:.5,msg:'tom errado em '+bad.join('; ')+'.'}:{ok:true,score:1,notes};
}
function checkPinyin(user,variants){
  let best=null;
  for(const v of variants){const r=cmpPy(user,v.p,v.h);if(r.ok)return r;if(!best||r.score>best.score)best=r}
  return best||{ok:false,msg:''};
}
function hwReady(){ensureHW();return new Promise(res=>{const t0=Date.now();(function w(){if(HWS==='ready')return res(true);if(HWS==='fail'||Date.now()-t0>15000)return res(false);setTimeout(w,120)})()})}
let CHK=null;
function chkEl(){
  let el=$('chk');if(el)return el;
  el=document.createElement('div');el.className='pad';el.id='chk';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Conferir o hanzi');
  el.innerHTML=`<div class="pad-top"><div class="pad-info"><div class="chk-t">Conferir o hanzi</div><div class="pad-py">Escreva traço por traço, na ordem certa. Traço que não confere some; depois de 3 erros no mesmo traço aparece a dica.</div></div><button type="button" class="xbtn" id="chk-close" aria-label="Fechar">✕</button></div>
  <div class="pad-bar"><span id="chk-pos"></span><span class="spacer"></span><span id="chk-st" class="chk-st" role="status" aria-live="polite"></span></div>
  <div class="pad-area"><div class="pad-box" id="chk-box"></div></div>
  <div class="pad-acts"><button type="button" class="btn small ghost" id="chk-redo">Recomeçar este</button><button type="button" class="btn small ghost" id="chk-skip">Pular</button></div>`;
  document.body.appendChild(el);return el;
}
function checkHanzi(chars){
  return new Promise(resolve=>{
    const el=chkEl(),box=$('chk-box'),st=$('chk-st'),res=[];let k=0,hinted=false,fim=false;
    const finish=v=>{if(fim)return;fim=true;el.hidden=true;document.body.style.overflow='';box.innerHTML='';CHK=null;resolve(v)};
    CHK={close:()=>finish(null)};
    el.hidden=false;document.body.style.overflow='hidden';box.innerHTML='';st.textContent='Carregando os traços…';st.className='chk-st';$('chk-pos').textContent='';
    $('chk-close').onclick=()=>finish(null);
    $('chk-skip').onclick=()=>{res.push({c:chars[k],skip:true});k++;start()};
    $('chk-redo').onclick=()=>start();
    const area=el.querySelector('.pad-area');
    const start=()=>{
      if(fim)return;if(k>=chars.length)return summary();
      hinted=false;const sz=Math.max(200,Math.floor(Math.min(area.clientWidth,area.clientHeight,560)));
      box.style.width=box.style.height=sz+'px';box.innerHTML=GRID_SVG+'<div class="chk-hw"></div>';
      $('chk-pos').textContent=chars.length>1?`Caractere ${k+1} de ${chars.length}`:'';st.textContent='';st.className='chk-st';
      const wr=HanziWriter.create(box.querySelector('.chk-hw'),chars[k],{width:sz,height:sz,padding:Math.round(sz*.06),showCharacter:false,showOutline:false,
        strokeColor:cssVar('--ink'),drawingColor:cssVar('--gold'),highlightColor:cssVar('--gold'),drawingWidth:Math.max(10,Math.round(sz/18)),
        charDataLoader:(ch,ok,bad)=>{STROKES[ch]?ok(STROKES[ch]):bad(new Error('sem dados'))}});
      wr.quiz({showHintAfterMisses:3,leniency:1.3,
        onCorrectStroke:d=>{st.textContent=`Traço ${d.strokeNum+1} ✓`;st.className='chk-st ok'},
        onMistake:d=>{if(d.mistakesOnStroke>=3)hinted=true;st.textContent=d.mistakesOnStroke>=3?'Siga a dica que pisca.':'Esse traço não confere. Tente de novo.';st.className='chk-st bad'},
        onComplete:sum=>{res.push({c:chars[k],m:sum.totalMistakes,hint:hinted});k++;st.textContent='Pronto ✓';st.className='chk-st ok';setTimeout(start,650)}});
    };
    const summary=()=>{
      if(res.some(r=>r.skip))return finish(null);
      const det=res.map(r=>r.hint?`${r.c} precisou de dica (${r.m} traços errados)`:r.m===0?`${r.c} perfeito`:`${r.c} com ${r.m} traço${r.m>1?'s':''} errado${r.m>1?'s':''}`);
      finish({ok:res.every(r=>!r.hint&&r.m<=2),det});
    };
    hwReady().then(ok=>{
      if(fim)return;
      if(!ok||chars.some(c=>!STROKES||!STROKES[c])){finish(null);toast('Não deu para conferir o hanzi agora (os traços não carregaram). Compare com a resposta.');return}
      start();
    });
  });
}
function renderSelf(it,body,fbx,done){
  const auto=!!(it.py||it.hz);
  body.innerHTML=`${it.canvas?`<div class="minicanvas">${Array.from({length:it.canvas},()=>`<div class="mc">${GRID_SVG}<canvas></canvas></div>`).join('')}</div>`:''}
    ${it.py?`<div class="pyin"><label><span>Pinyin</span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ex.: hao3 → hǎo" aria-label="Digite o pinyin com tons"></label><p class="kbd">Digite o número do tom depois da sílaba: <b>hao3</b> vira <b>hǎo</b>, <b>lv4</b> vira <b>lǜ</b>. Tom neutro fica sem número.</p></div>`:''}
    <div class="run-foot" style="justify-content:flex-start">${auto?'<button type="button" class="btn" data-s="check">Conferir</button>':''}<button type="button" class="btn${auto?' ghost small':''}" data-s="show">Mostrar resposta</button>${it.canvas?'<button type="button" class="btn ghost small" data-s="clear">Apagar</button>':''}</div>
    ${it.hz?`<p class="kbd" style="margin-top:8px">Em <b>Conferir</b>, o site confere o hanzi traço a traço num quadro grande${it.py?' e corrige o pinyin':''}.</p>`:''}`;
  requestAnimationFrame(()=>body.querySelectorAll('canvas').forEach(setupCanvas));
  const inp=body.querySelector('.pyin input');let busy=false,checked=false;
  if(inp){inp.addEventListener('input',()=>liveTone(inp));inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();check()}});if(!COARSE.matches)setTimeout(()=>{try{inp.focus({preventScroll:true})}catch(e){}},50)}
  const check=async()=>{
    if(busy||checked)return;const out=[];
    if(it.py){const v=inp.value.trim();if(!v){toast('Digite o pinyin primeiro.');inp.focus();return}
      const r=checkPinyin(v,it.py);inp.classList.add(r.ok?'ok':'bad');inp.readOnly=true;
      out.push({k:'Pinyin',ok:r.ok,txt:r.ok?'certo!'+(r.notes&&r.notes.length?' '+r.notes.join(' '):''):r.msg})}
    if(it.hz){busy=true;const r=await checkHanzi([...it.hz].filter(isHan));busy=false;
      out.push(r?{k:'Hanzi',ok:r.ok,txt:(r.ok?'certo! ':'não passou: ')+r.det.join(' · ')+'.'}:{k:'Hanzi',ok:null,txt:'não conferido. Compare seu desenho com a resposta.'})}
    checked=true;reveal(out);
  };
  const reveal=out=>{
    body.querySelectorAll('[data-s="check"],[data-s="show"]').forEach(b=>b.remove());
    const anyBad=out.some(o=>o.ok===false),pend=out.some(o=>o.ok===null);
    const lines=out.length?`<ul class="autoc">${out.map(o=>`<li class="${o.ok===true?'ok':o.ok===false?'bad':'pend'}"><b>${o.k}:</b> ${esc(o.txt)}</li>`).join('')}</ul>`:'';
    let acts;
    if(!out.length||(pend&&!anyBad)){acts=`<p class="ins" style="margin-top:12px">${out.length?'Falta o que o site não conferiu: você acertou?':'Você acertou? Seja honesto: tom errado conta como erro.'}</p><div class="selfg"><button type="button" class="btn okb" data-s="ok">Acertei</button><button type="button" class="btn badb" data-s="bad">Errei</button></div>`;RUN.pick=i=>{if(i===0)done(true);if(i===1)done(false)};RUN.next=null}
    else{acts=`<div class="selfg" style="margin-top:12px"><button type="button" class="btn ${anyBad?'badb':'okb'}" data-s="${anyBad?'bad':'ok'}">Continuar →</button>${anyBad?'<button type="button" class="btn ghost small" data-s="ok">Na verdade acertei</button>':''}</div>`;RUN.pick=null;RUN.next=()=>done(!anyBad)}
    fbx.innerHTML=`${lines}<div class="reveal">${it.answer}</div>${acts}`;
  };
  const h=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;
    if(s==='clear')body.querySelectorAll('canvas').forEach(resetCanvas);
    else if(s==='check')check();
    else if(s==='show'){checked=true;if(inp)inp.readOnly=true;reveal([])}
    else if(s==='ok')done(true);else if(s==='bad')done(false)};
  body.onclick=h;fbx.onclick=h;
  RUN.next=()=>{const b=body.querySelector(auto?'[data-s="check"]':'[data-s="show"]');if(b)b.click()};
}
function renderOrder(it,body,fbx,done){
  const chips=shuffle(it.chips.map((c,i)=>({c,i})));let picked=[];
  const draw=()=>{body.innerHTML=`<div class="chipbox" aria-label="Sua frase">${picked.length?picked.map((p,j)=>`<button type="button" class="wchip" data-p="${j}">${esc(p.c)}</button>`).join(''):'<span class="kbd">Toque nas palavras abaixo, na ordem certa.</span>'}</div>
    <div class="chips">${chips.map((p,j)=>`<button type="button" class="wchip${picked.includes(p)?' used':''}" data-c="${j}"${picked.includes(p)?' disabled':''}>${esc(p.c)}</button>`).join('')}</div>
    <div class="run-foot" style="justify-content:flex-start"><button type="button" class="btn" data-o="check"${picked.length===chips.length?'':' disabled'}>Verificar</button><button type="button" class="btn ghost small" data-o="undo">Desfazer</button></div>`};
  draw();
  body.onclick=e=>{const b=e.target.closest('button');if(!b||body.dataset.done)return;
    if(b.dataset.c!==undefined){const p=chips[+b.dataset.c];if(!picked.includes(p))picked.push(p)}
    else if(b.dataset.p!==undefined)picked.splice(+b.dataset.p,1);
    else if(b.dataset.o==='undo')picked.pop();
    else if(b.dataset.o==='check'){const s=picked.map(p=>p.c).join('');const ok=it.accepted.includes(s);body.dataset.done='1';draw();body.querySelectorAll('button').forEach(x=>{x.disabled=true});
      fbx.innerHTML=`<div class="fb ${ok?'ok':'bad'}">${ok?'Certo!':'Quase. A ordem certa é:'}<div class="tr">${it.answer}</div></div>`;done(ok);return}
    draw()};
}
function renderMatch(it,body,fbx,done){
  let sel=null,miss=0;const matched=new Set();
  body.innerHTML=`<div class="match"><div class="col">${it.left.map((x,i)=>`<button type="button" class="mi" data-l="${i}">${x.html}</button>`).join('')}</div><div class="col">${it.right.map((x,i)=>`<button type="button" class="mi" data-rr="${i}">${x.html}</button>`).join('')}</div></div>`;
  body.onclick=e=>{const b=e.target.closest('.mi');if(!b||b.classList.contains('done'))return;
    if(b.dataset.l!==undefined){body.querySelectorAll('[data-l]').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=+b.dataset.l;return}
    if(sel===null){toast('Toque primeiro num item da coluna da esquerda.');return}
    const r=it.right[+b.dataset.rr],lb=body.querySelector(`[data-l="${sel}"]`);
    if(it.left[sel].key===r.key){lb.classList.remove('sel');lb.classList.add('done');b.classList.add('done');matched.add(sel);sel=null;
      if(matched.size===it.left.length){const pts=Math.max(0,it.left.length-miss);fbx.innerHTML=`<div class="fb ${miss?'bad':'ok'}">${miss?`Completo, com ${miss} erro${miss>1?'s':''}.`:'Perfeito!'}${it.after?`<div class="tr">${it.after}</div>`:''}</div>`;done(pts)}}
    else{miss++;b.classList.add('miss');setTimeout(()=>b.classList.remove('miss'),350)}};
}

/* ================= mock exam ================= */
function buildSim(){
  const out=[];
  SIM.partes.forEach(([id,n,label,max])=>{
    let items=[];
    if(id.endsWith('-*')){const base=id.slice(0,-1);shuffle(Object.keys(MK).filter(k=>k.startsWith(base))).slice(0,n).forEach(k=>items.push(...MK[k]()))}
    else if(MK[id])items=MK[id](n);
    if(max)items=items.slice(0,max);
    items.forEach(x=>{x.sec=label;out.push(x)});
  });
  return out;
}
function renderSimIntro(){
  $('s-run').hidden=true;$('s-intro').hidden=false;const x=S.ex['simulado'];
  $('s-intro').innerHTML=`<div class="vhead"><div><h2>${esc(SIM.titulo)}</h2><p>${esc(SIM.intro)}</p></div></div>
  <div class="secbar" style="max-width:780px">${SIM.resumo.map(s=>`<div class="stat"><b class="hz" style="font-family:var(--f-han)">${esc(s[0])}</b><span>${esc(s[1])} · ${esc(s[2])}</span></div>`).join('')}</div>
  <p style="margin:16px 0">${x?`Seu melhor resultado: <b>${x.best}%</b> · último: ${x.last}%`:'Você ainda não fez o simulado.'}</p>
  <button type="button" class="btn" id="s-go">Começar o simulado</button>`;
  $('s-go').onclick=startSim;
}

function startSim(){$('s-intro').hidden=true;runSet($('s-run'),{title:SIM.titulo,id:'simulado',sections:true,items:buildSim(),back:()=>renderSimIntro(),again:startSim})}

/* ================= plan ================= */
function renderPlan(){
  $('examd').value=examDate();const t=todayISO();
  $('plan').innerHTML=planDays().map(day=>{const isExam=day.d===examDate(),cls=day.d===t?' is-today':(day.d<t?' past':'');
    return `<div class="day${cls}${isExam?' exam':''}"><h3>${esc(day.t)}<small>${esc(fmtDay(day.d))}${day.d===t?' · hoje':''}</small></h3>${day.it.map((it,i)=>{const key=day.k+':'+i,on=S.plan[key]&&S.plan[key].v,id='pk-'+day.d+'-'+i;
      return `<div class="task"><input type="checkbox" id="${id}" data-pk="${key}"${on?' checked':''}><label for="${id}">${esc(it.x)}</label>${it.f?`<a href="#" data-go='${esc(JSON.stringify(it.f))}'>ir →</a>`:''}</div>`}).join('')}</div>`}).join('');
}
$('plan').addEventListener('change',e=>{const c=e.target.closest('[data-pk]');if(!c)return;S.plan[c.dataset.pk]={v:c.checked,t:Date.now()};persist();renderHeader()});
$('plan').addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(!a)return;e.preventDefault();let f;try{f=JSON.parse(a.dataset.go)}catch(x){return}shortcut(f)});
$('examd').addEventListener('change',e=>{if(!e.target.value)return;S.exam={d:e.target.value,t:Date.now()};persist();renderHeader();renderPlan()});
function shortcut(f){
  const [kind,arg]=f;
  if(kind==='cards'){S.prefs.deck=arg;saveLocal();renderDeckChips();$('q').value='';startDeck();go('cartoes')}
  else if(kind==='gram'){go('gramatica');setTimeout(()=>{const s=$('gl-'+arg);if(s)s.scrollIntoView({block:'start'})},60)}
  else if(kind==='ex'){go('exercicios');startEx(arg)}
  else if(kind==='sim'){go('simulado')}
  else if(kind==='vid'){go('videos');setTimeout(()=>{const s=$(arg);if(s)s.scrollIntoView({block:'start'})},60)}
}

/* ================= keyboard ================= */
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return;
  if(CHK){if(e.key==='Escape')CHK.close();return}
  if(PAD){if(e.key==='Escape')closePad();return}
  if(!$('sheet').hidden){if(e.key==='Escape')closeSheet();else if(e.key==='ArrowRight')sheetStep(1);else if(e.key==='ArrowLeft')sheetStep(-1);return}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const view=(document.querySelector('.view:not([hidden])')||{}).id;
  if(view==='v-cartoes'){
    if(e.key===' '||e.key==='Enter'){if(e.target.closest('button,a')&&e.target.closest('button,a').dataset.act!=='flip')return;e.preventDefault();flip()}
    else if(['1','2','3'].includes(e.key))doGrade(+e.key-1);
    else if(e.key==='p'||e.key==='P'){if(cur)speak(cur.h)}
    else if(e.key==='e'||e.key==='E'){if(cur)openSheet([cur],0,S.prefs.mode==='escrever'&&!flipped)}
  }else if(RUN&&(view==='v-exercicios'||view==='v-simulado')){
    const k=e.key.toLowerCase();const n='123456'.indexOf(k),l='abcdef'.indexOf(k);
    if(n>=0&&RUN.pick)RUN.pick(n);else if(l>=0&&RUN.pick)RUN.pick(l);
    else if(e.key==='Enter'&&RUN.next&&!e.target.closest('button')){e.preventDefault();RUN.next()}
  }
});
document.addEventListener('click',e=>{const s=e.target.closest('[data-say]');if(s){e.stopPropagation();speak(s.dataset.say)}},true);

/* ================= sky ================= */
function drawSky(){
  const svg=$('sky');const Wd=1200,H=84;let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  let bld='',win='';let x=0;
  while(x<Wd){const w=18+rnd()*46,h=14+rnd()*46;if(x>700&&x<830){x+=w;continue}
    bld+=`<rect x="${x.toFixed(1)}" y="${(H-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    for(let yy=H-h+5;yy<H-4;yy+=7)for(let xx=x+4;xx<x+w-4;xx+=7)if(rnd()<.22)win+=`<rect x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" width="2.4" height="2.4"/>`;
    x+=w+1}
  const cx=765;const tower=`<g><rect x="${cx-52}" y="${H-16}" width="104" height="16"/><rect x="${cx-30}" y="${H-30}" width="60" height="14"/><path d="M${cx-46} ${H-30} Q${cx} ${H-40} ${cx+46} ${H-30} L${cx+36} ${H-38} L${cx-36} ${H-38}Z"/><rect x="${cx-22}" y="${H-48}" width="44" height="10"/><path d="M${cx-36} ${H-48} Q${cx} ${H-56} ${cx+36} ${H-48} L${cx+26} ${H-56} L${cx-26} ${H-56}Z"/><rect x="${cx-14}" y="${H-64}" width="28" height="8"/><path d="M${cx-26} ${H-64} Q${cx} ${H-72} ${cx+26} ${H-64} L${cx+4} ${H-80} L${cx-4} ${H-80}Z"/><rect x="${cx-1}" y="${H-84}" width="2" height="5"/></g>`;
  svg.setAttribute('viewBox',`0 0 ${Wd} ${H}`);
  svg.innerHTML=`<g fill="rgba(4,14,32,.42)">${bld}${tower}</g><g fill="#F2B530" opacity=".55">${win}</g><g fill="#F2B530" opacity=".8"><rect x="${cx-9}" y="${H-27}" width="4" height="5"/><rect x="${cx+5}" y="${H-27}" width="4" height="5"/><rect x="${cx-3}" y="${H-46}" width="6" height="5"/></g>`;
}

/* ================= init ================= */
function refreshAll(){renderHeader();renderDeckChips();renderDeckStats();updateDots();if(!$('v-plano').hidden)renderPlan();if(!$('v-exercicios').hidden&&$('x-run').hidden)renderHub();if(!$('v-simulado').hidden&&$('s-run').hidden)renderSimIntro()}
loadLocal();
if(S.prefs.deck!=='errei'&&!W.some(deckFilter(S.prefs.deck)))S.prefs.deck=CURSO.deckPadrao;
applyPrefs();renderDeckChips();startDeck();renderHeader();drawSky();
if(!location.hash){try{history.replaceState(null,'','#cartoes')}catch(e){}}
route();
initSync();
})();
