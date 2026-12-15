(()=>{
'use strict';
/* Conversa: ligação com a personagem (mandarim ou inglês).
   Voz -> texto: reconhecimento de voz do navegador. Texto -> resposta: /api/conversa/turno/ (Claude).
   Resposta -> voz: síntese de fala do navegador, com a boca da personagem mexendo. */
const C=JSON.parse(document.getElementById('cfg').textContent);
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- tons (mesma regra do resto do site) ---------- */
const HANRE=/\p{Script=Han}/u,isHan=c=>HANRE.test(c);
const VW='aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
const SYL_SRC=`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${VW}]+(?:ng(?![${VW}])|n(?![${VW}]))?(?:r(?![${VW}]))?`;
const TONE={};[['āēīōūǖ',1],['áéíóúǘ',2],['ǎěǐǒǔǚ',3],['àèìòùǜ',4]].forEach(([s,t])=>[...s].forEach(c=>{TONE[c]=t;TONE[c.toUpperCase()]=t}));
const sylTone=s=>{for(const c of s){if(TONE[c])return TONE[c]}return 0};
function sylSpans(py){const re=new RegExp(SYL_SRC,'giu');const out=[];let m;const s=String(py||'');while((m=re.exec(s)))out.push({s:m[0],i:m.index});return out}
function toneArr(hz,py){
  const syl=sylSpans(py).map(x=>x.s);let k=0;
  const a=[...hz].map(ch=>{if(!isHan(ch))return -1;if(ch==='儿'&&k>0&&syl[k-1].length>2&&/r$/i.test(syl[k-1]))return 0;if(k>=syl.length){k=Infinity;return -1}return sylTone(syl[k++])});
  return k===syl.length?a:null;
}
function tones(hz,py){const a=toneArr(hz,py);if(!a)return esc(hz);return [...hz].map((c,i)=>a[i]<0?esc(c):`<span class="t${a[i]}">${esc(c)}</span>`).join('')}
function tonePy(py){const s=String(py??'');let out='',i=0;for(const m of sylSpans(s)){out+=esc(s.slice(i,m.i))+`<span class="t${sylTone(m.s)}">${esc(m.s)}</span>`;i=m.i+m.s.length}return out+esc(s.slice(i))}

/* ---------- personagens (desenhos originais em SVG) ---------- */
const EYES=(c)=>`<g class="gaze"><g class="eyes"><ellipse cx="100" cy="119" rx="6.2" ry="7.6" fill="${c}"/><ellipse cx="140" cy="119" rx="6.2" ry="7.6" fill="${c}"/><circle cx="102.2" cy="116" r="2" fill="#fff"/><circle cx="142.2" cy="116" r="2" fill="#fff"/></g></g>`;
const MOUTH=(lip,inside)=>`<path class="m-c" d="M107 149 Q120 158 133 149" fill="none" stroke="${lip}" stroke-width="3.6" stroke-linecap="round"/><g class="m-o"><path d="M106 147 Q120 145 134 147 Q131 164 120 164 Q109 164 106 147 Z" fill="${inside}"/><ellipse cx="120" cy="159" rx="7" ry="3.4" fill="#E27C82"/><path d="M108 148 Q120 146 132 148" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>`;
const AV={
  zh:`<svg class="av" viewBox="0 0 240 262" role="img" aria-label="小雨">
    <path d="M28 262 C30 212 70 190 120 190 C170 190 210 212 212 262 Z" fill="#C93A41"/>
    <path d="M98 190 L120 216 L142 190 Z" fill="#F3E6D6"/>
    <path d="M60 236 Q66 222 74 214" stroke="#A92E35" stroke-width="3" fill="none"/><path d="M180 236 Q174 222 166 214" stroke="#A92E35" stroke-width="3" fill="none"/>
    <g class="head">
      <path d="M62 128 C56 72 86 44 120 44 C154 44 184 72 178 128 L182 182 C170 194 150 190 150 190 L90 190 C90 190 70 194 58 182 Z" fill="#1F1A22"/>
      <circle cx="120" cy="38" r="21" fill="#1F1A22"/><path d="M104 36 Q120 26 136 36" stroke="#C93A41" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="107" y="160" width="26" height="34" rx="10" fill="#EBC3A6"/>
      <ellipse cx="67" cy="121" rx="9" ry="13" fill="#F2CFB4"/><ellipse cx="173" cy="121" rx="9" ry="13" fill="#F2CFB4"/>
      <circle cx="67" cy="137" r="3.6" fill="#E6B24A"/><circle cx="173" cy="137" r="3.6" fill="#E6B24A"/>
      <ellipse cx="120" cy="116" rx="52" ry="60" fill="#F6D8C1"/>
      <path d="M66 114 C60 68 92 50 122 51 C156 52 181 74 175 113 C168 97 152 85 134 80 C124 95 103 106 66 114 Z" fill="#1F1A22"/>
      <g class="brows"><path d="M89 102 Q100 96 110 100" stroke="#2A2026" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M130 100 Q141 96 152 102" stroke="#2A2026" stroke-width="3" fill="none" stroke-linecap="round"/></g>
      ${EYES('#231C22')}
      <ellipse cx="88" cy="137" rx="10" ry="6" fill="#F2A1A0" opacity=".5"/><ellipse cx="152" cy="137" rx="10" ry="6" fill="#F2A1A0" opacity=".5"/>
      <path d="M120 123 Q116 134 121.5 136" stroke="#D7A487" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${MOUTH('#B4454D','#7E2733')}
    </g></svg>`,
  en:`<svg class="av" viewBox="0 0 240 262" role="img" aria-label="Sam">
    <path d="M26 262 C28 210 70 188 120 188 C170 188 212 210 214 262 Z" fill="#2E7A59"/>
    <path d="M84 192 Q120 222 156 192" stroke="#24624A" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M106 208 L104 240 M134 208 L136 240" stroke="#EDEDE6" stroke-width="3" stroke-linecap="round"/>
    <g class="head">
      <rect x="106" y="160" width="28" height="34" rx="10" fill="#B87F55"/>
      <ellipse cx="66" cy="122" rx="9.5" ry="13" fill="#C48B60"/><ellipse cx="174" cy="122" rx="9.5" ry="13" fill="#C48B60"/>
      <ellipse cx="120" cy="117" rx="53" ry="60" fill="#CC9468"/>
      <g fill="#3A281D"><circle cx="76" cy="88" r="15"/><circle cx="92" cy="70" r="16"/><circle cx="112" cy="62" r="17"/><circle cx="134" cy="62" r="17"/><circle cx="153" cy="70" r="16"/><circle cx="167" cy="87" r="15"/><circle cx="70" cy="104" r="10"/><circle cx="171" cy="103" r="10"/><path d="M68 98 C70 82 90 76 120 76 C150 76 170 82 172 98 C160 90 140 86 120 86 C100 86 80 90 68 98 Z"/></g>
      <path d="M68 124 C70 170 98 184 120 184 C142 184 170 170 172 124 C166 152 150 163 120 163 C90 163 74 152 68 124 Z" fill="#3A281D"/>
      <path d="M103 142 Q120 135 137 142 Q120 147 103 142 Z" fill="#3A281D"/>
      <g class="brows"><path d="M87 101 Q99 94 111 99" stroke="#2A1D15" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M129 99 Q141 94 153 101" stroke="#2A1D15" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>
      ${EYES('#1E1712')}
      <path d="M120 122 Q115 134 121.5 136" stroke="#A9734C" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${MOUTH('#7A3B2C','#5A2023')}
    </g></svg>`,
};

/* ---------- dados fixos ---------- */
const LANG={
  zh:{nome:'小雨',py:'Xiǎoyǔ',sr:'zh-CN',tts:/^zh[-_]CN/i,ttsLang:'zh-CN',falar:'fale em chinês'},
  en:{nome:'Sam',py:'',sr:'en-US',tts:/^en[-_]US/i,ttsLang:'en-US',falar:'speak in English'},
};
const TEMAS=[['dia','Meu dia'],['comida','Comida'],['trabalho','Trabalho e estudo'],['fim','Fim de semana'],['familia','Família e amigos'],['viagem','Viagens'],['livre','Papo livre']];
const SR=window.SpeechRecognition||window.webkitSpeechRecognition||null;
const hasTTS='speechSynthesis' in window;
const st={lang:LS.get('cv-lang','zh'),tema:LS.get('cv-tema','dia'),show:Object.assign({leg:true,py:true,tr:false},LS.get('cv-show',{}))};
if(!LANG[st.lang])st.lang='zh';

/* ---------- utilidades ---------- */
function csrf(){const m=document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);return m?decodeURIComponent(m[1]):''}
async function post(url,body){
  let r;
  try{r=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRFToken':csrf(),'Accept':'application/json'},body:JSON.stringify(body)})}
  catch(e){throw new Error('Sem conexão com o site. Confira a internet.')}
  let d={};try{d=await r.json()}catch(e){}
  if(!r.ok)throw new Error(d.erro||(r.status===401||r.status===403?'Sua sessão expirou. Recarregue a página.':`Erro ${r.status}. Tente de novo.`));
  return d;
}
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true},4200)}

/* ================= sala de espera ================= */
function renderPick(){
  document.querySelectorAll('.pc').forEach(b=>{const on=b.dataset.lang===st.lang;b.setAttribute('aria-checked',on);b.classList.toggle('on',on)});
  $('ligar-t').textContent=`Ligar para ${LANG[st.lang].nome}${LANG[st.lang].py?' ('+LANG[st.lang].py+')':''}`;
}
function renderUso(uso,limite){C.uso=uso??C.uso;C.limite=limite??C.limite;$('uso').textContent=`Hoje: ${C.uso} de ${C.limite} falas.`}
function renderMem(){
  const m=C.memoria||[];
  $('mem').innerHTML=m.length?m.map((l,i)=>`<li><span>${esc(l)}</span><button type="button" class="x" data-del="${i}" aria-label="Apagar esta lembrança">✕</button></li>`).join(''):'<li class="empty">Nada ainda. Depois da primeira ligação aparece aqui.</li>';
  $('mem-all').hidden=m.length<2;
}
function initLobby(){
  document.querySelectorAll('[data-av]').forEach(el=>{el.innerHTML=AV[el.dataset.av]});
  const fill=(sel,opts,val)=>{sel.innerHTML=opts.map(([v,t])=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(t)}</option>`).join('')};
  fill($('nv-zh'),C.niveis_mandarim,C.nivel_mandarim);fill($('nv-en'),C.niveis_ingles,C.nivel_ingles);
  const salvarNivel=()=>{C.nivel_mandarim=$('nv-zh').value;C.nivel_ingles=$('nv-en').value;
    post(C.api.perfil,{nivel_mandarim:C.nivel_mandarim,nivel_ingles:C.nivel_ingles}).then(()=>toast('Nível salvo.')).catch(e=>toast(e.message))};
  $('nv-zh').addEventListener('change',salvarNivel);$('nv-en').addEventListener('change',salvarNivel);
  $('temas').innerHTML=TEMAS.map(([k,t])=>`<button type="button" class="chip" data-tema="${k}" aria-pressed="${k===st.tema}">${esc(t)}</button>`).join('');
  $('temas').addEventListener('click',e=>{const b=e.target.closest('[data-tema]');if(!b)return;st.tema=b.dataset.tema;LS.set('cv-tema',st.tema);
    document.querySelectorAll('#temas .chip').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('pick').addEventListener('click',e=>{const b=e.target.closest('.pc');if(!b)return;st.lang=b.dataset.lang;LS.set('cv-lang',st.lang);renderPick()});
  const sobre=$('sobre');sobre.value=C.sobre_mim||'';let tSobre=null,ultimo=sobre.value;
  const salvarSobre=()=>{clearTimeout(tSobre);if(sobre.value===ultimo)return;ultimo=sobre.value;$('sobre-ok').textContent='Salvando…';
    post(C.api.perfil,{sobre_mim:sobre.value}).then(()=>{C.sobre_mim=sobre.value;$('sobre-ok').textContent='Salvo.'}).catch(e=>{$('sobre-ok').textContent=e.message;ultimo=null})};
  sobre.addEventListener('input',()=>{clearTimeout(tSobre);$('sobre-ok').textContent='';tSobre=setTimeout(salvarSobre,1500)});
  sobre.addEventListener('blur',salvarSobre);
  $('mem').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;
    post(C.api.memoria,{apagar:+b.dataset.del}).then(d=>{C.memoria=d.memoria;renderMem()}).catch(e=>toast(e.message))});
  $('mem-all').addEventListener('click',()=>{if(!confirm('Apagar tudo o que a personagem lembra de você?'))return;
    post(C.api.memoria,{apagar:'tudo'}).then(d=>{C.memoria=d.memoria;renderMem()}).catch(e=>toast(e.message))});
  $('ligar').addEventListener('click',startCall);
  $('nosr').hidden=!!SR;$('fake').hidden=!C.falso;
  renderPick();renderUso();renderMem();
}

/* ================= voz da personagem ================= */
let VOICES=[];
function loadVoices(){if(hasTTS)VOICES=speechSynthesis.getVoices()}
if(hasTTS){loadVoices();speechSynthesis.addEventListener?.('voiceschanged',loadVoices)}
function voiceFor(lang){
  const re=LANG[lang].tts,base=lang==='zh'?/^zh/i:/^en/i;
  const good=v=>/Google|Natural|Premium|Enhanced|Neural/i.test(v.name);
  return VOICES.find(v=>re.test(v.lang)&&good(v))||VOICES.find(v=>re.test(v.lang))||VOICES.find(v=>base.test(v.lang)&&!/HK|TW|yue/i.test(v.lang))||null;
}
function rate(){
  if(call.lang==='zh')return {1:.72,2:.8,3:.88,4:.95}[C.nivel_mandarim]||.85;
  return {A1:.8,A2:.88,B1:.95,B2:1,C1:1}[C.nivel_ingles]||.9;
}
function unlockTTS(){if(!hasTTS)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
let mouthT=null;
function mouth(on){
  const av=document.querySelector('#c-av .av');clearTimeout(mouthT);
  if(!av)return;if(!on){av.classList.remove('mo');return}
  const tick=()=>{av.classList.toggle('mo');mouthT=setTimeout(tick,av.classList.contains('mo')?90+Math.random()*90:70+Math.random()*80)};tick();
}
function speakLine(text,slow){
  return new Promise(res=>{
    if(!hasTTS||!text){res();return}
    try{speechSynthesis.cancel()}catch(e){}
    const u=new SpeechSynthesisUtterance(String(text).replace(/[“”"《》「」]/g,''));
    u.lang=LANG[call.lang].ttsLang;const v=voiceFor(call.lang);if(v)u.voice=v;
    u.rate=rate()*(slow?.78:1);if(call.lang==='en')u.pitch=.9;
    let fim=false;const n=call.lang==='zh'?[...text].filter(isHan).length*330:text.split(/\s+/).length*430;
    const tm=setTimeout(()=>acabou(),1800+n/u.rate+2500);
    function acabou(){if(fim)return;fim=true;clearTimeout(tm);mouth(false);res()}
    u.onstart=()=>{mouth(true)};u.onend=acabou;u.onerror=acabou;
    call.speakDone=acabou;setState('speaking');mouth(true);speechSynthesis.speak(u);
  });
}
function cancelSpeech(){if(hasTTS){try{speechSynthesis.cancel()}catch(e){}}mouth(false);if(call&&call.speakDone){const f=call.speakDone;call.speakDone=null;f()}}

/* ================= ligação ================= */
let call=null,wake=null;
function setState(s){
  if(!call)return;call.state=s;
  const av=document.querySelector('#c-av .av'),nome=LANG[call.lang].nome;
  if(av){av.classList.toggle('listening',s.startsWith('listening'));av.classList.toggle('thinking',s==='thinking');av.classList.toggle('speaking',s==='speaking')}
  $('call').dataset.state=s;
  const ouvindo=s.startsWith('listening');
  $('b-mic').setAttribute('aria-pressed',ouvindo);
  $('b-mic').setAttribute('aria-label',ouvindo?'Microfone ligado: toque para enviar o que você falou':'Microfone desligado: toque para falar');
  $('mic-lbl').textContent=!SR?'Use o teclado':ouvindo?'Toque para enviar':s==='speaking'?'Toque para interromper':s==='thinking'||s==='calling'?'Aguarde…':'Toque para falar';
  $('c-status').textContent={
    calling:'Chamando…',thinking:`${nome} está pensando…`,speaking:`${nome} está falando…`,
    listening:`Ouvindo… ${LANG[call.lang].falar}. Pode pensar com calma.`,'listening-pt':'Ouvindo… diga em português o que você quer falar',
    idle:SR?'Toque no microfone para falar':'Escreva sua resposta abaixo',
  }[s]||'';
}
function fmtTime(ms){const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
async function startCall(){
  unlockTTS();loadVoices();
  call={lang:st.lang,hist:[],linhas:[],fatos:[],dicas:[],t0:Date.now(),state:'calling',muted:!SR,misses:0,rec:null,ended:false,kbMode:'user',last:null};
  $('lobby').hidden=true;$('fimv').hidden=true;$('call').hidden=false;window.scrollTo(0,0);
  $('c-av').innerHTML=AV[call.lang];
  $('c-name').textContent=LANG[call.lang].nome+(LANG[call.lang].py?' · '+LANG[call.lang].py:'');
  document.querySelector('[data-opt="py"]').hidden=call.lang!=='zh';
  $('c-sub').innerHTML='';$('c-me').textContent='';$('c-tip').hidden=true;$('c-kb').hidden=!!SR;renderOpts();
  call.timer=setInterval(()=>{$('c-time').textContent=fmtTime(Date.now()-call.t0)},1000);$('c-time').textContent='00:00';
  setState('calling');
  try{wake=await navigator.wakeLock?.request('screen')}catch(e){wake=null}
  history.pushState({ligacao:1},'');
  send('inicio','');
}
async function send(kind,texto){
  if(!call||call.ended||call.busy)return;
  stopListening();cancelSpeech();call.busy=true;setState('thinking');
  if(kind==='user')showMe(texto,false);else if(kind==='como_diz')showMe('Como se diz: '+texto,false);else if(kind==='nao_entendi')showMe('(Não entendi)',false);
  let r;
  try{r=await post(C.api.turno,{lang:call.lang,kind,texto,tema:st.tema,historico:call.hist.slice(-24)})}
  catch(e){call.busy=false;if(!call||call.ended)return;setState('idle');toast(e.message);
    if(kind==='inicio')$('c-status').textContent='Não consegui ligar: '+e.message;return}
  call.busy=false;if(!call||call.ended)return;
  if(kind!=='inicio')call.hist.push({r:'eu',t:texto||'…',k:kind});
  call.hist.push({r:'ela',t:r.fala});
  call.linhas.push({eu:kind==='user'?texto:kind==='como_diz'?'Como se diz: '+texto:kind==='nao_entendi'?'(Não entendi)':null,ela:r});
  (r.fatos||[]).forEach(f=>{if(!call.fatos.includes(f))call.fatos.push(f)});
  if(r.correcao){call.dicas.push({eu:texto,correcao:r.correcao,natural:r.natural});showTip(r)}else $('c-tip').hidden=true;
  renderUso(r.uso,r.limite);
  call.last=r;showSub();
  await speakLine(r.fala);
  if(!call||call.ended||call.state!=='speaking')return;
  if(!call.muted&&SR)listen('alvo');else setState('idle');
}
function showMe(t,interim){const el=$('c-me');el.textContent=t?(interim?t+'…':t):'';el.classList.toggle('interim',!!interim)}
function showTip(r){
  const el=$('c-tip');el.hidden=false;
  el.innerHTML=`<b>💡 Dica</b> ${esc(r.correcao)}${r.natural?`<div class="nat">Mais natural: <span lang="${call.lang==='zh'?'zh-CN':'en'}">${esc(r.natural)}</span></div>`:''}`;
}
function showSub(){
  const r=call&&call.last,el=$('c-sub');if(!r){el.innerHTML='';return}
  if(!st.show.leg){el.innerHTML=`<button type="button" class="s-hidden" data-sub="leg">Legenda desligada · mostrar</button>`;return}
  const main=call.lang==='zh'?`<div class="s-hz" lang="zh-CN">${tones(r.fala,r.pinyin)}</div>${st.show.py&&r.pinyin?`<div class="s-py">${tonePy(r.pinyin)}</div>`:''}`:`<div class="s-en" lang="en">${esc(r.fala)}</div>`;
  const tr=st.show.tr||call.showTr?`<div class="s-tr">${esc(r.traducao)}</div>`:`<button type="button" class="s-btn" data-sub="tr1">Ver tradução</button>`;
  el.innerHTML=`<button type="button" class="s-line" data-sub="again" aria-label="Ouvir de novo, mais devagar">${main}</button>${tr}`;
}
function renderOpts(){document.querySelectorAll('.opt').forEach(b=>b.setAttribute('aria-pressed',!!st.show[b.dataset.opt]))}

/* ---------- microfone ----------
   A pessoa fala o quanto quiser (com pausas para pensar) e toca no microfone para enviar.
   O reconhecimento do navegador às vezes encerra sozinho no silêncio: aí ele é religado sem perder o que já foi dito. */
const SEP=()=>call.ouvir&&call.ouvir.modo!=='pt'&&call.lang==='zh'?'':' ';
function segsText(segs){
  const out=[];
  for(const s0 of segs){const s=(s0||'').trim();if(!s)continue;const last=out[out.length-1];
    if(last&&s.startsWith(last))out[out.length-1]=s;else if(last&&last.startsWith(s))continue;else out.push(s)}
  return out.join(SEP());
}
function juntar(a,b){a=(a||'').trim();b=(b||'').trim();return a&&b?a+SEP()+b:(a||b)}
function textoOuvido(comInterim){const o=call.ouvir;if(!o)return '';const t=juntar(o.buf,segsText(o.segs));return comInterim?juntar(t,o.interim):t}
function mostrarOuvido(){const o=call.ouvir;if(!o)return;const t=textoOuvido(true);
  showMe(t?(o.modo==='pt'?'Como se diz: ':'')+t:'',!!o.interim)}
function listen(modo){
  if(!SR||!call||call.ended){setState('idle');return}
  stopListening();
  call.ouvir={modo,buf:'',segs:[],interim:'',ultimo:Date.now(),enviar:false};
  showMe('',false);setState(modo==='pt'?'listening-pt':'listening');ligarRec();
}
function ligarRec(){
  const o=call.ouvir;if(!o)return;
  const rec=new SR();rec.lang=o.modo==='pt'?'pt-BR':LANG[call.lang].sr;rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
  o.segs=[];o.interim='';
  rec.onresult=e=>{let interim='';for(let i=0;i<e.results.length;i++){const r=e.results[i],t=r[0].transcript;if(r.isFinal)o.segs[i]=t;else interim+=t}
    o.interim=interim;o.ultimo=Date.now();mostrarOuvido()};
  rec.onerror=e=>{
    if(e.error==='not-allowed'||e.error==='service-not-allowed'){o.erro=true;call.muted=true;toast('O navegador não liberou o microfone. Permita o microfone para este site ou use o teclado.');openKb('user')}
    else if(e.error==='network'){o.erro=true;toast('O reconhecimento de voz precisa de internet.')}
    else if(e.error==='language-not-supported'){o.erro=true;call.muted=true;toast('Este navegador não reconhece voz nesse idioma. Use o Chrome ou o teclado.');openKb('user')}
  };
  rec.onend=()=>{
    if(!call||call.rec!==rec)return;call.rec=null;
    if(call.ouvir!==o)return;
    o.buf=juntar(o.buf,segsText(o.segs));o.segs=[];
    if(o.enviar){o.buf=juntar(o.buf,o.interim);o.interim='';return enviarOuvido()}
    o.interim='';
    if(call.ended||o.erro){call.ouvir=null;setState('idle');return}
    if(Date.now()-o.ultimo>120000){call.ouvir=null;call.muted=true;showMe(textoOuvido(false),false);setState('idle');toast('Microfone desligado depois de 2 minutos em silêncio.');return}
    ligarRec();   // encerrou sozinho no silêncio: continua ouvindo
  };
  call.rec=rec;
  try{rec.start()}catch(e){call.rec=null;call.ouvir=null;setState('idle')}
}
function enviarOuvido(){
  const o=call.ouvir;if(!o)return;clearTimeout(o.tm);call.ouvir=null;
  const t=juntar(o.buf,juntar(segsText(o.segs),o.interim)).trim();
  if(t){call.muted=false;send(o.modo==='pt'?'como_diz':'user',t)}
  else{call.muted=true;showMe('',false);setState('idle')}
}
function terminarDeFalar(){
  // toque no microfone verde: fecha o reconhecimento (para ele entregar as últimas palavras) e envia
  const o=call.ouvir;if(!o)return;o.enviar=true;
  if(call.rec){try{call.rec.stop()}catch(e){}o.tm=setTimeout(()=>{if(call&&call.ouvir===o){stopListening(true);enviarOuvido()}},1500)}
  else enviarOuvido();
}
function stopListening(manterTexto){
  if(!call)return;
  if(call.rec){const r=call.rec;call.rec=null;try{r.abort()}catch(e){}}
  if(!manterTexto)call.ouvir=null;
}

/* ---------- teclado ---------- */
function openKb(mode){
  call.kbMode=mode||'user';$('c-kb').hidden=false;const i=$('c-kb-in');
  i.placeholder=call.kbMode==='como_diz'?'Escreva em português o que quer dizer':(call.lang==='zh'?'Escreva em chinês (ou pinyin)':'Write in English');
  i.focus();
}

/* ---------- fim ---------- */
async function endCall(){
  if(!call||call.ended)return;
  call.ended=true;stopListening();cancelSpeech();clearInterval(call.timer);
  try{wake&&wake.release()}catch(e){}wake=null;
  const dur=Date.now()-call.t0,eu=call.linhas.filter(l=>l.eu&&!l.eu.startsWith('(')).length;
  $('call').hidden=true;$('fimv').hidden=false;window.scrollTo(0,0);
  const min=Math.floor(dur/60000),seg=Math.floor(dur/1000)%60;
  $('f-res').textContent=`${min?min+' min ':''}${seg} s · ${eu} fala${eu===1?'':'s'} sua${eu===1?'':'s'} com ${LANG[call.lang].nome}.`;
  $('f-dicas-box').hidden=!call.dicas.length;
  $('f-dicas').innerHTML=call.dicas.map(d=>`<li><div class="d-eu">Você: ${esc(d.eu)}</div><div>${esc(d.correcao)}</div>${d.natural?`<div class="d-nat">Mais natural: <b>${esc(d.natural)}</b></div>`:''}</li>`).join('');
  $('f-fatos-box').hidden=!call.fatos.length;
  $('f-fatos').innerHTML=call.fatos.map(f=>`<li>${esc(f)}</li>`).join('');
  $('f-conv').innerHTML=call.linhas.map(l=>`${l.eu?`<li class="eu">${esc(l.eu)}</li>`:''}<li class="ela"><div class="${call.lang==='zh'?'hz':''}">${call.lang==='zh'?tones(l.ela.fala,l.ela.pinyin):esc(l.ela.fala)}</div>${l.ela.pinyin?`<div class="py">${tonePy(l.ela.pinyin)}</div>`:''}<div class="tr">${esc(l.ela.traducao)}</div></li>`).join('');
  if(call.fatos.length){
    try{const d=await post(C.api.fim,{fatos:call.fatos});C.memoria=d.memoria;renderMem()}catch(e){toast('Não consegui salvar as lembranças: '+e.message)}
  }
}

/* ---------- botões da ligação ---------- */
function initCall(){
  $('b-mic').addEventListener('click',()=>{
    if(!call||call.ended)return;
    if(!SR){openKb('user');return}
    if(call.state.startsWith('listening')){terminarDeFalar();return}
    if(call.state==='thinking'||call.state==='calling')return;
    call.muted=false;cancelSpeech();listen('alvo');
  });
  $('b-help').addEventListener('click',()=>{if(call&&!call.ended&&call.state!=='thinking'&&call.state!=='calling')send('nao_entendi','')});
  $('b-how').addEventListener('click',()=>{
    if(!call||call.ended||call.state==='thinking')return;
    cancelSpeech();if(SR){call.misses=0;listen('pt')}else openKb('como_diz');
  });
  $('b-kb').addEventListener('click',()=>{if($('c-kb').hidden)openKb('user');else $('c-kb').hidden=true});
  $('c-kb').addEventListener('submit',e=>{e.preventDefault();const i=$('c-kb-in'),t=i.value.trim();if(!t||!call||call.state==='thinking')return;
    i.value='';const m=call.kbMode;call.kbMode='user';i.placeholder=call.lang==='zh'?'Escreva em chinês (ou pinyin)':'Write in English';send(m,t)});
  $('b-end').addEventListener('click',()=>{endCall();if(history.state&&history.state.ligacao)history.back()});
  addEventListener('popstate',()=>{if(call&&!call.ended)endCall()});
  document.querySelector('.c-opts').addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b)return;const k=b.dataset.opt;st.show[k]=!st.show[k];LS.set('cv-show',st.show);renderOpts();showSub()});
  $('c-sub').addEventListener('click',e=>{const b=e.target.closest('[data-sub]');if(!b||!call)return;const a=b.dataset.sub;
    if(a==='again'&&call.last&&call.state!=='thinking'){stopListening();speakLine(call.last.fala,true).then(()=>{if(call&&!call.ended&&call.state==='speaking'){if(!call.muted&&SR)listen('alvo');else setState('idle')}})}
    else if(a==='tr1'){call.showTr=true;showSub();call.showTr=false}
    else if(a==='leg'){st.show.leg=true;LS.set('cv-show',st.show);renderOpts();showSub()}});
  $('f-again').addEventListener('click',startCall);
  $('f-back').addEventListener('click',()=>{$('fimv').hidden=true;$('lobby').hidden=false;call=null;window.scrollTo(0,0)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&call&&!call.ended&&call.state.startsWith('listening')){call.muted=true;stopListening();showMe('',false);setState('idle')}});
}

initLobby();initCall();
})();
