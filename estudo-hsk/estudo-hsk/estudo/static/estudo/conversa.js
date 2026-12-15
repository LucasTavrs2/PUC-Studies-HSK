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

/* ---------- personagens (desenhos originais em SVG, montados por partes) ---------- */
const EYES=(c)=>`<g class="gaze"><g class="eyes"><ellipse cx="100" cy="119" rx="6.2" ry="7.6" fill="${c}"/><ellipse cx="140" cy="119" rx="6.2" ry="7.6" fill="${c}"/><circle cx="102.2" cy="116" r="2" fill="#fff"/><circle cx="142.2" cy="116" r="2" fill="#fff"/></g></g>`;
const MOUTH=(lip,inside)=>`<path class="m-c" d="M107 149 Q120 158 133 149" fill="none" stroke="${lip}" stroke-width="3.6" stroke-linecap="round"/><g class="m-o"><path d="M106 147 Q120 145 134 147 Q131 164 120 164 Q109 164 106 147 Z" fill="${inside}"/><ellipse cx="120" cy="159" rx="7" ry="3.4" fill="#E27C82"/><path d="M108 148 Q120 146 132 148" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>`;
const BODY={
  decote:c=>`<path d="M28 262 C30 212 70 190 120 190 C170 190 210 212 212 262 Z" fill="${c}"/><path d="M98 190 L120 216 L142 190 Z" fill="#F3E6D6"/>`,
  moletom:c=>`<path d="M26 262 C28 210 70 188 120 188 C170 188 212 210 214 262 Z" fill="${c}"/><path d="M84 192 Q120 222 156 192" stroke="rgba(0,0,0,.18)" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M106 208 L104 240 M134 208 L136 240" stroke="#EDEDE6" stroke-width="3" stroke-linecap="round"/>`,
  cardigan:c=>`<path d="M28 262 C30 210 70 188 120 188 C170 188 210 210 212 262 Z" fill="${c}"/><path d="M100 189 L120 236 L140 189 Z" fill="#F4F1EA"/><path d="M100 189 L112 206 L120 195 L128 206 L140 189" fill="#FFFFFF" stroke="#D8D2C6" stroke-width="1.5"/><path d="M120 236 L120 262" stroke="rgba(0,0,0,.25)" stroke-width="2"/><circle cx="126" cy="244" r="3" fill="#4A3826"/><circle cx="126" cy="256" r="3" fill="#4A3826"/>`,
  camiseta:c=>`<path d="M28 262 C30 210 70 188 120 188 C170 188 210 210 212 262 Z" fill="${c}"/><path d="M100 190 Q120 206 140 190" stroke="rgba(0,0,0,.22)" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  blazer:c=>`<path d="M28 262 C30 210 70 188 120 188 C170 188 210 210 212 262 Z" fill="${c}"/><path d="M102 189 L120 226 L138 189 Z" fill="#FFFFFF"/><path d="M102 189 L92 236 L120 226 Z M138 189 L148 236 L120 226 Z" fill="rgba(0,0,0,.22)"/>`,
  jaqueta:c=>`<path d="M28 262 C30 210 70 188 120 188 C170 188 210 210 212 262 Z" fill="${c}"/><path d="M104 189 Q120 200 136 189 L134 198 Q120 206 106 198 Z" fill="#F2F2F2"/><path d="M120 204 L120 262" stroke="#9A9A9A" stroke-width="2.5"/><path d="M90 194 Q100 200 104 189 M150 194 Q140 200 136 189" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none"/>`,
};
const HAIR={
  coque:{back:c=>`<path d="M62 128 C56 72 86 44 120 44 C154 44 184 72 178 128 L182 182 C170 194 150 190 150 190 L90 190 C90 190 70 194 58 182 Z" fill="${c}"/><circle cx="120" cy="38" r="21" fill="${c}"/><path d="M104 36 Q120 26 136 36" stroke="#C93A41" stroke-width="4" fill="none" stroke-linecap="round"/>`,
         front:c=>`<path d="M66 114 C60 68 92 50 122 51 C156 52 181 74 175 113 C168 97 152 85 134 80 C124 95 103 106 66 114 Z" fill="${c}"/>`},
  cacheado:{front:c=>`<g fill="${c}"><circle cx="76" cy="88" r="15"/><circle cx="92" cy="70" r="16"/><circle cx="112" cy="62" r="17"/><circle cx="134" cy="62" r="17"/><circle cx="153" cy="70" r="16"/><circle cx="167" cy="87" r="15"/><circle cx="70" cy="104" r="10"/><circle cx="171" cy="103" r="10"/><path d="M68 98 C70 82 90 76 120 76 C150 76 170 82 172 98 C160 90 140 86 120 86 C100 86 80 90 68 98 Z"/></g>`},
  raspado:{front:c=>`<path d="M68 104 C66 64 92 50 120 50 C148 50 174 64 172 104 C168 88 150 78 120 78 C90 78 72 88 68 104 Z" fill="${c}"/><path d="M70 104 L70 118 M170 104 L170 118" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`},
  grisalho:{front:c=>`<path d="M66 112 C60 70 90 48 122 48 C154 48 180 70 174 112 C172 96 166 86 156 80 C140 72 112 72 96 80 C84 86 72 98 66 112 Z" fill="${c}"/><path d="M104 52 Q110 64 100 78" stroke="rgba(0,0,0,.18)" stroke-width="2.5" fill="none"/><path d="M68 108 L70 126 M172 108 L170 126" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`},
  liso:{back:c=>`<path d="M60 120 C56 70 88 46 120 46 C152 46 184 70 180 120 L186 214 C166 222 150 214 150 214 L90 214 C90 214 74 222 54 214 Z" fill="${c}"/>`,
        front:c=>`<path d="M66 106 C64 66 92 50 120 50 C148 50 176 66 174 106 C152 98 88 98 66 106 Z" fill="${c}"/>`},
  ondulado:{front:c=>`<path d="M64 112 C56 70 86 44 122 46 C160 48 184 74 176 112 C170 96 162 88 152 84 C148 96 136 98 128 90 C122 100 108 102 100 90 C92 100 78 104 64 112 Z" fill="${c}"/><path d="M84 66 Q96 58 104 70 M118 56 Q132 50 140 62 M152 68 Q162 66 166 78" stroke="rgba(0,0,0,.15)" stroke-width="3" fill="none" stroke-linecap="round"/>`},
  natural:{back:c=>`<ellipse cx="120" cy="84" rx="74" ry="62" fill="${c}"/>`,
           front:c=>`<path d="M60 116 C56 64 90 46 120 46 C150 46 184 64 180 116 C176 98 166 88 150 86 C130 82 110 82 90 86 C74 88 64 98 60 116 Z" fill="${c}"/>`},
  bone:{front:(c,p)=>`<path d="M68 112 C68 94 72 86 78 82 L162 82 C168 86 172 94 172 112 C166 102 160 98 150 96 L90 96 C80 98 74 102 68 112 Z" fill="${c}"/><path d="M62 96 C62 58 90 40 120 40 C150 40 178 58 178 96 C160 86 140 82 120 82 C100 82 80 86 62 96 Z" fill="${p.bone}"/><path d="M104 94 Q120 76 136 94 Z" fill="${c}"/><path d="M104 94 L136 94" stroke="rgba(0,0,0,.35)" stroke-width="3"/><circle cx="120" cy="44" r="4" fill="rgba(0,0,0,.25)"/>`},
};
function avatar(p,id){
  const sk=p.pele,sh=p.sombra,hc=p.cabelo,cab=HAIR[p.estilo];
  const beard=p.barba==='cheia'?`<path d="M68 124 C70 170 98 184 120 184 C142 184 170 170 172 124 C166 152 150 163 120 163 C90 163 74 152 68 124 Z" fill="${hc}"/><path d="M103 142 Q120 135 137 142 Q120 147 103 142 Z" fill="${hc}"/>`
    :p.barba==='rala'?`<path d="M70 126 C72 168 98 180 120 180 C142 180 168 168 170 126 C164 150 150 160 120 160 C90 160 76 150 70 126 Z" fill="${hc}" opacity=".35"/>`:'';
  const glasses=p.oculos?`<g fill="none" stroke="${p.oculos}" stroke-width="3"><circle cx="100" cy="119" r="13.5"/><circle cx="140" cy="119" r="13.5"/><path d="M113.5 117 Q120 113 126.5 117"/><path d="M86.5 115 L70 111 M153.5 115 L170 111"/></g>`:'';
  const phones=p.fones?`<path d="M62 120 C58 60 90 38 120 38 C150 38 182 60 178 120" stroke="${p.fones}" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="52" y="104" width="20" height="32" rx="9" fill="${p.fones}"/><rect x="168" y="104" width="20" height="32" rx="9" fill="${p.fones}"/>`:'';
  const ears=`<ellipse cx="67" cy="121" rx="9" ry="13" fill="${sh}"/><ellipse cx="173" cy="121" rx="9" ry="13" fill="${sh}"/>`;
  const earrings=p.brincos?`<circle cx="67" cy="137" r="3.6" fill="${p.brincos}"/><circle cx="173" cy="137" r="3.6" fill="${p.brincos}"/>`:'';
  const cheeks=p.bochechas?`<ellipse cx="88" cy="137" rx="10" ry="6" fill="${p.bochechas}" opacity=".5"/><ellipse cx="152" cy="137" rx="10" ry="6" fill="${p.bochechas}" opacity=".5"/>`:'';
  const bw=p.sobrancelha||3;
  return `<svg class="av" viewBox="0 0 240 262" role="img" aria-label="${esc(id)}">
    ${BODY[p.roupa](p.cor)}
    <g class="head">
      ${cab.back?cab.back(hc,p):''}
      <rect x="107" y="160" width="26" height="34" rx="10" fill="${sh}"/>
      ${ears}${earrings}
      <ellipse cx="120" cy="116" rx="52" ry="60" fill="${sk}"/>
      ${cab.front(hc,p)}${beard}${phones}
      <g class="brows"><path d="M89 102 Q100 96 110 100" stroke="${p.sobrancelhaCor||'#2A2026'}" stroke-width="${bw}" fill="none" stroke-linecap="round"/><path d="M130 100 Q141 96 152 102" stroke="${p.sobrancelhaCor||'#2A2026'}" stroke-width="${bw}" fill="none" stroke-linecap="round"/></g>
      ${EYES(p.olhos||'#231C22')}${cheeks}
      <path d="M120 123 Q116 134 121.5 136" stroke="${p.nariz||'#C98F70'}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${MOUTH(p.labio||'#A9444B',p.boca||'#6E2430')}${glasses}
    </g></svg>`;
}

/* ---------- elenco ---------- */
const CHARS={
  xiaoyu:{pref:/Xiaoxiao|Huihui|Ting-?Ting|Mei-?Jia/i,bg:'radial-gradient(circle at 50% 35%,#FFE9C9 0%,#F4C98E 70%)',lang:'zh',nome:'小雨',py:'Xiǎoyǔ',desc:'Calorosa e curiosa · Pequim',min:null,pitch:1.05,rate:1,vozes:['zh-CN'],sexo:'f',
    av:{pele:'#F6D8C1',sombra:'#EBC3A6',cabelo:'#1F1A22',estilo:'coque',roupa:'decote',cor:'#C93A41',brincos:'#E6B24A',bochechas:'#F2A1A0',nariz:'#D7A487',labio:'#B4454D',boca:'#7E2733'}},
  dazhuang:{pref:/Yunjian|Yunxi|Kangkang|Li-?mu/i,bg:'radial-gradient(circle at 50% 35%,#FFE2C2 0%,#F2A66B 70%)',lang:'zh',nome:'大壮',py:'Dàzhuàng',desc:'Brincalhão do nordeste · Harbin',min:null,pitch:.78,rate:.97,vozes:['zh-CN'],sexo:'m',
    av:{pele:'#EFC7A2',sombra:'#DDAF88',cabelo:'#1B1714',estilo:'raspado',roupa:'camiseta',cor:'#E0782E',sobrancelha:5,bochechas:'#E8957F',barba:'rala',nariz:'#C98F70',labio:'#9A4038',boca:'#5E2026'}},
  wang:{pref:/Yunyang|Yunze|Kangkang|Li-?mu/i,bg:'radial-gradient(circle at 50% 35%,#E9F0E3 0%,#B9CBA8 70%)',lang:'zh',nome:'王老师',py:'Wáng lǎoshī',desc:'Professor aposentado, sério · Pequim',min:null,pitch:.82,rate:.92,vozes:['zh-CN'],sexo:'m',
    av:{pele:'#EDCDB0',sombra:'#DDB696',cabelo:'#BDBDBD',estilo:'grisalho',roupa:'cardigan',cor:'#7A5C40',oculos:'#3B3B3B',sobrancelhaCor:'#8F8F8F',sobrancelha:3.5,nariz:'#C59273',labio:'#94504B',boca:'#5E2026'}},
  tangtang:{pref:/Xiaoyi|Yaoyao|Xiaomeng|Shan-?Shan/i,bg:'radial-gradient(circle at 50% 35%,#FBE3F4 0%,#D6B4F2 70%)',lang:'zh',nome:'糖糖',py:'Tángtang',desc:'Gamer de Xangai, cheia de gíria',min:'3',pitch:1.22,rate:1.05,vozes:['zh-CN'],sexo:'f',
    av:{pele:'#F7DCC8',sombra:'#ECC6AC',cabelo:'#C58BE0',estilo:'liso',roupa:'moletom',cor:'#6C55D8',fones:'#2B2B3A',bochechas:'#F59AB8',nariz:'#D9A68A',labio:'#C2456A',boca:'#7A2440'}},
  sam:{pref:/Liam|Guy|Christopher|Eric|David|Alex\b/i,bg:'radial-gradient(circle at 50% 35%,#E1F1E6 0%,#A9D3B6 70%)',lang:'en',nome:'Sam',py:'',desc:'Tranquilo e curioso · Toronto',min:null,pitch:.9,rate:1,vozes:['en-US','en-CA'],sexo:'m',
    av:{pele:'#CC9468',sombra:'#C48B60',cabelo:'#3A281D',estilo:'cacheado',roupa:'moletom',cor:'#2E7A59',barba:'cheia',sobrancelha:4.5,sobrancelhaCor:'#2A1D15',olhos:'#1E1712',nariz:'#A9734C',labio:'#7A3B2C',boca:'#5A2023'}},
  jack:{pref:/William|Darren|Ken\b|Lee\b/i,bg:'radial-gradient(circle at 50% 35%,#D8F4F6 0%,#86D2DA 70%)',lang:'en',nome:'Jack',py:'',desc:'Surfista brincalhão · Sydney',min:null,pitch:.95,rate:1.02,vozes:['en-AU','en-GB','en-US'],sexo:'m',
    av:{pele:'#E9B98E',sombra:'#DCA77A',cabelo:'#E0B055',estilo:'ondulado',roupa:'camiseta',cor:'#2A9FA6',barba:'rala',sobrancelhaCor:'#B88A3A',sobrancelha:3.5,olhos:'#2C4A6B',nariz:'#C08660',labio:'#A04A3E',boca:'#5E2026'}},
  eleanor:{pref:/Sonia|Libby|Hazel|Kate\b|Serena|UK English Female/i,bg:'radial-gradient(circle at 50% 35%,#E6E9F2 0%,#AEB8D2 70%)',lang:'en',nome:'Eleanor',py:'',desc:'Diretora financeira, séria · Londres',min:null,pitch:1,rate:.95,vozes:['en-GB','en-US'],sexo:'f',
    av:{pele:'#8A5A3C',sombra:'#7A4E33',cabelo:'#17110E',estilo:'natural',roupa:'blazer',cor:'#22304D',brincos:'#E6C76A',sobrancelhaCor:'#1A120E',olhos:'#1A120E',nariz:'#6A432B',labio:'#6E2E2A',boca:'#3E1518'}},
  kai:{pref:/Thomas|Ryan|Elliot|Alfie|George|Daniel|Arthur|Oliver|UK English Male/i,bg:'radial-gradient(circle at 50% 35%,#F4E1DE 0%,#D99A92 70%)',lang:'en',nome:'Kai',py:'',desc:'Skatista de Londres, cheio de gíria',min:'B1',pitch:1,rate:1.05,vozes:['en-GB','en-US'],sexo:'m',
    av:{pele:'#D9A983',sombra:'#CC9A72',cabelo:'#231A15',estilo:'bone',roupa:'jaqueta',cor:'#1E1E22',bone:'#C23A3A',sobrancelha:4,sobrancelhaCor:'#1E1611',nariz:'#B07B58',labio:'#8E4036',boca:'#55201F'}},
};
const AV={};for(const id in CHARS)AV[id]=avatar(CHARS[id].av,CHARS[id].nome);
const ORDEM={zh:['1','2','3','4'],en:['A1','A2','B1','B2','C1']};
function nivelOk(id){const c=CHARS[id];if(!c.min)return true;const o=ORDEM[c.lang],n=c.lang==='zh'?C.nivel_mandarim:C.nivel_ingles;return o.indexOf(n)>=o.indexOf(c.min)}
function minTxt(c){return c.lang==='zh'?'a partir do HSK '+c.min:'a partir do '+c.min}

/* ---------- dados fixos ---------- */
const LANG={zh:{sr:'zh-CN',falar:'fale em chinês'},en:{sr:'en-US',falar:'speak in English'}};
const TEMAS=[['dia','Meu dia'],['comida','Comida'],['trabalho','Trabalho e estudo'],['fim','Fim de semana'],['familia','Família e amigos'],['viagem','Viagens'],['livre','Papo livre']];
const SR=window.SpeechRecognition||window.webkitSpeechRecognition||null;
const hasTTS='speechSynthesis' in window;
const st={char:LS.get('cv-char','xiaoyu'),tema:LS.get('cv-tema','dia'),show:Object.assign({leg:true,py:true,tr:false},LS.get('cv-show',{}))};
if(!CHARS[st.char])st.char='xiaoyu';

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
  if(!nivelOk(st.char))st.char=CHARS[st.char].lang==='zh'?'xiaoyu':'sam';
  const grupo=(lang,titulo)=>`<h2 class="pick-h">${titulo}</h2><div class="pick" role="radiogroup" aria-label="${titulo}">${Object.entries(CHARS).filter(([,c])=>c.lang===lang).map(([id,c])=>{
    const ok=nivelOk(id),on=id===st.char;
    return `<button type="button" class="pc${on?' on':''}${ok?'':' lock'}" data-char="${id}" role="radio" aria-checked="${on}"${ok?'':' aria-disabled="true"'}>
      <span class="pc-av">${AV[id]}</span><span class="pc-t"><b>${esc(c.nome)}${c.py?` <span class="pc-py">${esc(c.py)}</span>`:''}</b><span>${esc(c.desc)}</span>${ok?'':`<span class="pc-lock">🔒 ${esc(minTxt(c))}</span>`}</span></button>`}).join('')}</div>`;
  $('pick').innerHTML=grupo('zh','Mandarim')+grupo('en','Inglês');
  const c=CHARS[st.char];$('ligar-t').textContent=`Ligar para ${c.nome}${c.py?' ('+c.py+')':''}`;
}
function renderUso(uso,limite){C.uso=uso??C.uso;C.limite=limite??C.limite;$('uso').textContent=`Hoje: ${C.uso} de ${C.limite} falas.`}
function renderMem(){
  const m=C.memoria||[];
  $('mem').innerHTML=m.length?m.map((l,i)=>`<li><span>${esc(l)}</span><button type="button" class="x" data-del="${i}" aria-label="Apagar esta lembrança">✕</button></li>`).join(''):'<li class="empty">Nada ainda. Depois da primeira ligação aparece aqui.</li>';
  $('mem-all').hidden=m.length<2;
}
function initLobby(){
  const fill=(sel,opts,val)=>{sel.innerHTML=opts.map(([v,t])=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(t)}</option>`).join('')};
  fill($('nv-zh'),C.niveis_mandarim,C.nivel_mandarim);fill($('nv-en'),C.niveis_ingles,C.nivel_ingles);
  const salvarNivel=()=>{C.nivel_mandarim=$('nv-zh').value;C.nivel_ingles=$('nv-en').value;
    renderPick();post(C.api.perfil,{nivel_mandarim:C.nivel_mandarim,nivel_ingles:C.nivel_ingles}).then(()=>toast('Nível salvo.')).catch(e=>toast(e.message))};
  $('nv-zh').addEventListener('change',salvarNivel);$('nv-en').addEventListener('change',salvarNivel);
  $('temas').innerHTML=TEMAS.map(([k,t])=>`<button type="button" class="chip" data-tema="${k}" aria-pressed="${k===st.tema}">${esc(t)}</button>`).join('');
  $('temas').addEventListener('click',e=>{const b=e.target.closest('[data-tema]');if(!b)return;st.tema=b.dataset.tema;LS.set('cv-tema',st.tema);
    document.querySelectorAll('#temas .chip').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('pick').addEventListener('click',e=>{const b=e.target.closest('.pc');if(!b)return;const id=b.dataset.char;
    if(!nivelOk(id)){toast(`${CHARS[id].nome} fala com muita gíria: libera ${minTxt(CHARS[id])}. Dá para mudar o nível em "Seu nível".`);return}
    st.char=id;LS.set('cv-char',id);renderPick()});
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
const VF=/female|feminin|女|Samantha|Karen|Moira|Tessa|Serena|Kate|Martha|Catherine|Ting-?Ting|Mei-?Jia|Xiaoxiao|Xiaoyi|Huihui|Yaoyao|Zira|Hazel|Susan|Libby|Sonia|Natasha|Jenny|Aria|Ava|Allison|Fiona/i,
  VM=/\bmale\b|masculin|男|Daniel|Alex|Fred|Arthur|Oliver|Gordon|Aaron|Rishi|Thomas|Kangkang|Yunxi|Yunyang|David|Mark|Guy|Ryan|George|William|Lee/i;
function voiceFor(id){
  const c=CHARS[id],isF=v=>VF.test(v.name),isM=v=>!isF(v)&&VM.test(v.name);
  const want=c.sexo==='m'?isM:isF,other=c.sexo==='m'?isF:isM,good=v=>/Google|Natural|Premium|Enhanced|Neural|Online/i.test(v.name);
  const base=c.lang==='zh'?(v=>/^zh/i.test(v.lang)&&!/HK|TW|yue/i.test(v.lang)):(v=>/^en/i.test(v.lang));
  const doTag=tag=>{const re=new RegExp('^'+tag.replace('-','[-_]'),'i');return VOICES.filter(v=>re.test(v.lang))};
  const p=c.pref&&VOICES.find(v=>base(v)&&c.pref.test(v.name));if(p)return p;
  for(const tag of c.vozes){const vs=doTag(tag),v=vs.find(v=>want(v)&&good(v))||vs.find(want);if(v)return v}
  const m=VOICES.find(v=>base(v)&&want(v));if(m)return m;          // ex.: voz masculina britânica para o Sam
  for(const tag of c.vozes){const vs=doTag(tag),v=vs.find(v=>!other(v)&&good(v))||vs.find(v=>!other(v));if(v)return v}
  for(const tag of c.vozes){const v=doTag(tag)[0];if(v)return v}
  return VOICES.find(base)||null;
}
function rate(){
  const c=CHARS[call.char];
  const b=c.lang==='zh'?({1:.72,2:.8,3:.88,4:.95}[C.nivel_mandarim]||.85):({A1:.8,A2:.88,B1:.95,B2:1,C1:1}[C.nivel_ingles]||.9);
  return b*(c.rate||1);
}
function unlockTTS(){if(!hasTTS)return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
let mouthT=null;
function mouth(on){
  const av=document.querySelector('#c-av .av');clearTimeout(mouthT);
  if(!av)return;if(!on){av.classList.remove('mo');return}
  const tick=()=>{av.classList.toggle('mo');mouthT=setTimeout(tick,av.classList.contains('mo')?90+Math.random()*90:70+Math.random()*80)};tick();
}
/* ---------- voz neural (Azure, pelo servidor) com a boca seguindo o som; reserva: voz do navegador ---------- */
let AC=null,AN=null,SRC=null,lipRAF=0;
const VOZCACHE=new Map();
function audioUnlock(){
  if(!C.voz)return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    if(AC.state==='suspended')AC.resume();
    const s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,22050);s.connect(AC.destination);s.start(0);
    if(!AN){AN=AC.createAnalyser();AN.fftSize=512;AN.connect(AC.destination)}
  }catch(e){AC=null}
}
async function vozBuffer(text,slow){
  const k=call.char+'|'+(slow?1:0)+'|'+text;
  if(VOZCACHE.has(k))return VOZCACHE.get(k);
  let r;
  try{r=await fetch(C.api.voz,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRFToken':csrf()},body:JSON.stringify({personagem:call.char,texto:text,devagar:!!slow})})}
  catch(e){const x=new Error('sem conexão');x.status=0;throw x}
  if(!r.ok){const x=new Error('voz '+r.status);x.status=r.status;throw x}
  const buf=await AC.decodeAudioData(await r.arrayBuffer());
  VOZCACHE.set(k,buf);if(VOZCACHE.size>10)VOZCACHE.delete(VOZCACHE.keys().next().value);
  return buf;
}
function lipStart(){
  const av=document.querySelector('#c-av .av');if(!av||!AN)return;
  const d=new Uint8Array(AN.fftSize);let open=false,pico=4;
  // limiar relativo ao volume da própria voz: abre nas sílabas, fecha nas pausas
  const f=()=>{AN.getByteTimeDomainData(d);let q=0;for(let i=0;i<d.length;i++){const x=d[i]-128;q+=x*x}const rms=Math.sqrt(q/d.length);
    pico=Math.max(rms,pico*.995);
    if(!open&&rms>Math.max(1.5,pico*.45))open=true;else if(open&&rms<pico*.22)open=false;
    av.classList.toggle('mo',open);lipRAF=requestAnimationFrame(f)};
  f();
}
function lipStop(){cancelAnimationFrame(lipRAF);lipRAF=0;const av=document.querySelector('#c-av .av');if(av)av.classList.remove('mo')}
function tocar(buf){
  return new Promise(res=>{
    if(AC.state==='suspended')AC.resume();
    const s=AC.createBufferSource();s.buffer=buf;s.connect(AN);SRC=s;
    let fim=false;
    const acabou=()=>{if(fim)return;fim=true;clearTimeout(tm);lipStop();if(SRC===s)SRC=null;res()};
    const tm=setTimeout(acabou,buf.duration*1000+1500);
    s.onended=acabou;call.speakDone=acabou;setState('speaking');lipStart();s.start(0);
  });
}
async function speakLine(text,slow){
  if(!text||!call)return;
  const id=call.fala=(call.fala||0)+1;
  if(C.voz&&AC&&!call.semVoz){
    setState('speaking');
    try{
      const buf=await vozBuffer(text,slow);
      if(!call||call.ended||call.fala!==id)return;   // interrompida enquanto baixava
      call.vozFalhas=0;
      return await tocar(buf);
    }catch(e){
      if(!call||call.ended||call.fala!==id)return;
      // sem voz neural nesta ligação (cota, chave, fora do ar): segue com a do navegador
      call.vozFalhas=(call.vozFalhas||0)+1;
      if([403,429,503].includes(e.status)||call.vozFalhas>=2)call.semVoz=true;
    }
  }
  return speakBrowser(text,slow);
}
function speakBrowser(text,slow){
  return new Promise(res=>{
    if(!hasTTS||!text){res();return}
    try{speechSynthesis.cancel()}catch(e){}
    const u=new SpeechSynthesisUtterance(String(text).replace(/[“”"《》「」]/g,''));
    const v=voiceFor(call.char);u.lang=v?v.lang:(call.lang==='zh'?'zh-CN':CHARS[call.char].vozes[0]);if(v)u.voice=v;
    u.rate=rate()*(slow?.78:1);u.pitch=CHARS[call.char].pitch||1;
    let fim=false;const n=call.lang==='zh'?[...text].filter(isHan).length*330:text.split(/\s+/).length*430;
    const tm=setTimeout(()=>acabou(),1800+n/u.rate+2500);
    function acabou(){if(fim)return;fim=true;clearTimeout(tm);mouth(false);res()}
    u.onstart=()=>{mouth(true)};u.onend=acabou;u.onerror=acabou;
    call.speakDone=acabou;setState('speaking');mouth(true);speechSynthesis.speak(u);
  });
}
function cancelSpeech(){if(call)call.fala=(call.fala||0)+1;if(SRC){try{SRC.onended=null;SRC.stop()}catch(e){}SRC=null}lipStop();if(hasTTS){try{speechSynthesis.cancel()}catch(e){}}mouth(false);if(call&&call.speakDone){const f=call.speakDone;call.speakDone=null;f()}}

/* ================= ligação ================= */
let call=null,wake=null;
function setState(s){
  if(!call)return;call.state=s;
  const av=document.querySelector('#c-av .av'),nome=CHARS[call.char].nome;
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
  unlockTTS();audioUnlock();loadVoices();
  if(!nivelOk(st.char)){toast('Essa personagem é liberada em níveis mais altos.');return}
  call={char:st.char,lang:CHARS[st.char].lang,hist:[],linhas:[],fatos:[],dicas:[],girias:[],t0:Date.now(),state:'calling',muted:!SR,misses:0,rec:null,ended:false,kbMode:'user',last:null};
  $('lobby').hidden=true;$('fimv').hidden=true;$('call').hidden=false;window.scrollTo(0,0);
  $('c-av').innerHTML=AV[call.char];
  $('c-name').textContent=CHARS[call.char].nome+(CHARS[call.char].py?' · '+CHARS[call.char].py:'');
  $('c-av').style.background=CHARS[call.char].bg||'';
  if(LS.get('cv-cam',false))await camOn(true);else camOff();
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
  const imagem=kind==='nao_entendi'?'':frame();
  try{r=await post(C.api.turno,{personagem:call.char,lang:call.lang,kind,texto,tema:st.tema,historico:call.hist.slice(-24),camera:camAtiva(),imagem})}
  catch(e){call.busy=false;if(!call||call.ended)return;setState('idle');toast(e.message);
    if(kind==='inicio')$('c-status').textContent='Não consegui ligar: '+e.message;return}
  call.busy=false;if(!call||call.ended)return;
  // passou do limite: não guarda o que foi dito no histórico (para não contaminar as próximas falas)
  if(kind!=='inicio')call.hist.push({r:'eu',t:r.fora?'[Something off-limits was said here and you already declined. Do not bring it up again.]':(texto||'…'),k:r.fora?'user':kind});
  if(r.fora)call.foras=(call.foras||0)+1;
  call.hist.push({r:'ela',t:r.fala});
  call.linhas.push({eu:kind==='user'?texto:kind==='como_diz'?'Como se diz: '+texto:kind==='nao_entendi'?'(Não entendi)':null,ela:r});
  (r.fatos||[]).forEach(f=>{if(!call.fatos.includes(f))call.fatos.push(f)});
  if(r.correcao){call.dicas.push({eu:texto,correcao:r.correcao,natural:r.natural});showTip(r)}else $('c-tip').hidden=true;
  if(r.giria&&!call.girias.includes(r.giria))call.girias.push(r.giria);
  renderUso(r.uso,r.limite);
  call.last=r;showSub();
  await speakLine(r.fala);
  if(!call||call.ended)return;
  // na 3ª vez que passa do limite na mesma ligação, a personagem desliga
  if(call.foras>=3){toast(CHARS[call.char].nome+' desligou a ligação.');endCall();return}
  if(call.state!=='speaking')return;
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
  const gi=r.giria?`<div class="s-giria"><b>Gíria</b> ${esc(r.giria)}</div>`:'';
  el.innerHTML=`<button type="button" class="s-line" data-sub="again" aria-label="Ouvir de novo, mais devagar">${main}</button>${tr}${gi}`;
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

/* ---------- câmera frontal (chamada de vídeo) ----------
   Mostra você num quadrinho no canto e, a cada fala sua, manda uma foto pequena (512 px) para a personagem comentar.
   A foto não é salva em lugar nenhum. */
let camStream=null;
function camAtiva(){return !!(camStream&&camStream.active)}
async function camOn(silencioso){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){if(!silencioso)toast('Este navegador não deixa usar a câmera.');return}
  try{
    camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
    const v=$('selfie');v.srcObject=camStream;$('selfie-w').hidden=false;try{await v.play()}catch(e){}
    // espera o primeiro quadro (até 1,5 s) para a 1ª fala já ir com foto
    for(let i=0;i<15&&v.readyState<2;i++)await new Promise(r=>setTimeout(r,100));
    LS.set('cv-cam',true);$('b-cam').setAttribute('aria-pressed','true');$('b-cam').textContent='📷 Câmera ligada';
  }catch(e){camOff();if(!silencioso)toast('O navegador não liberou a câmera. Permita a câmera para este site.')}
}
function camOff(lembrar){
  if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}
  const v=$('selfie');if(v)v.srcObject=null;$('selfie-w').hidden=true;
  if(lembrar)LS.set('cv-cam',false);
  $('b-cam').setAttribute('aria-pressed','false');$('b-cam').textContent='📷 Câmera';
}
function frame(){
  const v=$('selfie');if(!camAtiva()||!v.videoWidth||v.readyState<2)return '';
  const w=Math.min(512,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth);
  const cv=frame.cv||(frame.cv=document.createElement('canvas'));cv.width=w;cv.height=h;
  cv.getContext('2d').drawImage(v,0,0,w,h);
  let url='';try{url=cv.toDataURL('image/jpeg',.62)}catch(e){return ''}
  if(!url.startsWith('data:image/jpeg'))return '';
  const c=$('call');c.classList.remove('snap');void c.offsetWidth;c.classList.add('snap');
  return url;
}

/* ---------- fim ---------- */
async function endCall(){
  if(!call||call.ended)return;
  call.ended=true;stopListening();cancelSpeech();clearInterval(call.timer);camOff();
  try{wake&&wake.release()}catch(e){}wake=null;
  const dur=Date.now()-call.t0,eu=call.linhas.filter(l=>l.eu&&!l.eu.startsWith('(')).length;
  $('call').hidden=true;$('fimv').hidden=false;window.scrollTo(0,0);
  const min=Math.floor(dur/60000),seg=Math.floor(dur/1000)%60;
  $('f-res').textContent=`${min?min+' min ':''}${seg} s · ${eu} fala${eu===1?'':'s'} sua${eu===1?'':'s'} com ${CHARS[call.char].nome}.`;
  $('f-girias-box').hidden=!call.girias.length;
  $('f-girias').innerHTML=call.girias.map(g=>`<li>${esc(g)}</li>`).join('');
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
  $('b-cam').addEventListener('click',()=>{if(camAtiva())camOff(true);else camOn(false)});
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
