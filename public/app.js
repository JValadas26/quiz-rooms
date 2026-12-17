'use strict';
{
/* ---------- text ---------- */
const T={
 en:{hero:'Make a quiz on <span>anything</span>. Play it live.',create:'Create room',join:'Join',newQuiz:'New quiz',topicPh:'Topic…',gen:'Create quiz',writing:'Claude is writing your quiz',checking:'Checking facts and translating',start:'Start',enter:'Enter',namePh:'Your name',board:'Leaderboard',history:'History',waitHost:'Waiting for the host…',full:'This room is full',kicked:'You were removed from the room',noRoom:'Room not found yet — check the code',copied:'Code copied',solo:'Live rooms need the shared page on claude.ai. You can still play here.',needClaude:'Quiz generation is not available in this view.',genFail:'Could not create the quiz. Try again.',rate:'Too many requests — wait a moment.',correct:'Correct!',wrong:'Not this time',late:'Time’s up',winner:'Winner',again:'Play again',saved:'Saved to history',empty:'No quizzes yet',all:'All',q:'Q',players:'players',noHist:'History needs the shared page on claude.ai.',share:'Share this page so friends can join with the code.',deleted:'Deleted',sec:'s',lTopic:'Topic',lCount:'Questions',lDiff:'Difficulty',or:'or join with a code',images:'Images',imgHelp:'Search, then paste (Ctrl+V), drop or upload a photo for each question. Pick one that does not give the answer away.',imgLocal:'Image upload is not available in this view: images will only show on your screen.',imgFail:'Could not upload the image.',welcome:'Welcome! What should we call you?',profile:'Your profile',save:'Save',signedIn:'Signed in with your Claude account',signedOut:'Not signed in. Log in to save your profile and history.',login:'Log in'},
 pt:{hero:'Cria um quiz sobre <span>qualquer coisa</span>. Joga em direto.',create:'Criar sala',join:'Entrar',newQuiz:'Novo quiz',topicPh:'Tema…',gen:'Criar quiz',writing:'O Claude está a escrever o teu quiz',checking:'A verificar factos e a traduzir',start:'Começar',enter:'Entrar',namePh:'O teu nome',board:'Classificação',history:'Histórico',waitHost:'À espera do anfitrião…',full:'Esta sala está cheia',kicked:'Foste removido da sala',noRoom:'Sala ainda não encontrada — verifica o código',copied:'Código copiado',solo:'As salas ao vivo precisam da página partilhada no claude.ai. Podes jogar aqui na mesma.',needClaude:'A geração de quizzes não está disponível nesta vista.',genFail:'Não foi possível criar o quiz. Tenta outra vez.',rate:'Demasiados pedidos — espera um pouco.',correct:'Certo!',wrong:'Desta vez não',late:'Acabou o tempo',winner:'Vencedor',again:'Jogar outra vez',saved:'Guardado no histórico',empty:'Ainda não há quizzes',all:'Todos',q:'P',players:'jogadores',noHist:'O histórico precisa da página partilhada no claude.ai.',share:'Partilha esta página para os amigos entrarem com o código.',deleted:'Apagado',sec:'s',lTopic:'Tema',lCount:'Perguntas',lDiff:'Dificuldade',or:'ou entra com um código',images:'Imagens',imgHelp:'Pesquisa e depois cola (Ctrl+V), arrasta ou carrega uma foto para cada pergunta. Escolhe uma que não revele a resposta.',imgLocal:'O carregamento de imagens não está disponível nesta vista: as imagens só aparecem no teu ecrã.',imgFail:'Não foi possível carregar a imagem.',welcome:'Bem-vindo! Como te chamamos?',profile:'O teu perfil',save:'Guardar',signedIn:'Sessão iniciada com a tua conta Claude',signedOut:'Sem sessão iniciada. Entra para guardar o perfil e o histórico.',login:'Iniciar sessão'}
};
let lang='en';try{lang=localStorage.getItem('qz.lang')||'en'}catch(e){}
const t=k=>T[lang][k]||T.en[k]||k;
const L=o=>o&&typeof o==='object'?String(o[lang]||o.en||''):String(o??'');

/* ---------- icons (fixed markup) ---------- */
const P={
 plus:'<path d="M12 5v14M5 12h14"/>',note:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',replay:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M10 9l5 3-5 3z"/>',minus:'<path d="M5 12h14"/>',back:'<path d="M15 5l-7 7 7 7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',hist:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
 snd:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',mute:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
 door:'<path d="M14 3h5v18h-5M10 17l5-5-5-5M15 12H3"/>',spark:'<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
 play:'<path d="M7 4l13 8-13 8z"/>',next:'<path d="M5 12h14M13 6l6 6-6 6"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6"/>',
 star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
 shuffle:'<path d="M3 6h4l10 12h4M3 18h4l3-3.6M14 9.6L17 6h4M18 3l3 3-3 3M18 15l3 3-3 3"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
 bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',auto:'<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
 hostp:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path d="M17 3l1.5-1.5M19 6h2"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M4 12l5 5L20 6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
 topic:'<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>',hash:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
 gauge:'<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 inf:'<path d="M7 8.5a3.5 3.5 0 1 0 0 7c2.5 0 7.5-7 10-7a3.5 3.5 0 1 1 0 7c-2.5 0-7.5-7-10-7z"/>',home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',hourglass:'<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 9s-10 3-10 9M17 3c0 6-10 6-10 9"/>',
 img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',login:'<path d="M10 3H5v18h5M14 17l5-5-5-5M19 12H8"/>',
 tv:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',hair:'<path d="M4 14c0-6 3.6-10 8-10s8 4 8 10"/><path d="M4 14c3 0 6-2 7-6 1 3 4 5 9 6"/>',glasses:'<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.5 13L5 8M20.5 13L19 8"/>',brush:'<path d="M18.4 3.6a2 2 0 0 1 2.8 2.8L12 15.6 8.4 12z"/><path d="M8.4 12C5 12 4 15 4 17c0 1.5-1 2.5-2 3 4 1 9 0 10-4.4"/>',pal:'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>',ear:'<circle cx="12" cy="14" r="7"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/>',mouth:'<path d="M5 10q7 9 14 0z"/>',hat:'<path d="M4 18L3 7l5 4 4-7 4 7 5-4-1 11z"/>',frame:'<rect x="4" y="4" width="16" height="16" rx="4"/>',dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
 chev:'<path d="M6 9l6 6 6-6"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
};
const ic=(n,cls='ic')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const SH=['<path d="M12 3l10 18H2z"/>','<path d="M12 2l10 10-10 10L2 12z"/>','<circle cx="12" cy="12" r="10"/>','<rect x="3" y="3" width="18" height="18" rx="3"/>'];
const shape=i=>`<svg viewBox="0 0 24 24" aria-hidden="true">${SH[i]}</svg>`;

/* categories: id, colour, icon path, scene */
const CATS={
 science:{c:'#7c3aed',i:'<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>'},
 history:{c:'#b45309',i:'<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M3 10l9-6 9 6z"/>'},
 geography:{c:'#0891b2',i:P.globe},
 sports:{c:'#dc2626',i:'<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>'},
 music:{c:'#db2777',i:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'},
 arts:{c:'#ea580c',i:'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-3 3-5a9 9 0 0 0-9-7z"/><circle cx="7.5" cy="11" r="1.3"/><circle cx="11" cy="7" r="1.3"/><circle cx="16" cy="8.5" r="1.3"/>'},
 screen:{c:'#4f46e5',i:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 8l3-5 4 5M10 3l4 5M14 3l4 5"/>'},
 tech:{c:'#0d9488',i:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'},
 nature:{c:'#15803d',i:'<path d="M5 19c0-9 6-15 15-15 0 9-6 15-15 15z"/><path d="M5 19l8-8"/>'},
 food:{c:'#ca8a04',i:'<path d="M4 11h16a8 8 0 0 1-16 0zM8 4c0 2 2 2 2 4M12 4c0 2 2 2 2 4"/>'},
 language:{c:'#9333ea',i:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'},
 general:{c:'#475569',i:P.star}
};
const catOf=c=>CATS[c]?c:'general';
const catIc=(c,sz=40)=>`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CATS[catOf(c)].i}</svg>`;
const CATN={science:['Science','Ciência'],history:['History','História'],geography:['Geography','Geografia'],sports:['Sports','Desporto'],music:['Music','Música'],arts:['Arts','Artes'],screen:['Film & TV','Cinema e TV'],tech:['Technology','Tecnologia'],nature:['Nature','Natureza'],food:['Food','Comida'],language:['Language','Línguas'],general:['General','Geral']};
const catName=c=>CATN[catOf(c)][lang==='pt'?1:0];

/* scene art per question: abstract and seeded, never shows the answer */
function scene(cat,seed){
 const col=CATS[catOf(cat)].c;let s=seed*9301+49297;const r=()=>((s=(s*9301+49297)%233280)/233280);
 let g='';for(let k=0;k<9;k++){const x=r()*400,y=r()*260,z=20+r()*70,o=.12+r()*.25,sh=k%3;
  g+=sh===0?`<circle cx="${x|0}" cy="${y|0}" r="${z|0}" fill="#fff" opacity="${o.toFixed(2)}"><animate attributeName="cy" values="${y|0};${(y-14)|0};${y|0}" dur="${(3+r()*3).toFixed(1)}s" repeatCount="indefinite"/></circle>`
  :sh===1?`<rect x="${x|0}" y="${y|0}" width="${z|0}" height="${z|0}" rx="10" fill="#000" opacity="${(o*.7).toFixed(2)}" transform="rotate(${(r()*60)|0} ${x|0} ${y|0})"/>`
  :`<path d="M${x|0} ${y|0}l${z|0} ${(z/2)|0}-${z|0} ${(z/2)|0}z" fill="#fff" opacity="${o.toFixed(2)}"/>`}
 return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="260" fill="${col}"/>${g}<g transform="translate(200 130)"><circle r="62" fill="rgba(0,0,0,.18)"/><g transform="translate(-38 -38) scale(3.2)" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${CATS[catOf(cat)].i}</g><animateTransform attributeName="transform" type="scale" values="1;1.06;1" dur="2.6s" repeatCount="indefinite" additive="sum"/></g></svg>`;
}

/* avatars */
/* Avatars: DiceBear "Big Smile" characters (public/avatar.js). 0-15 are presets; 16 and up encode a
   custom character (skin, hair, hair colour, eyes, mouth, accessory, background) in one number. */
const AVN=QZAV.N;
const AV_MAX=16+AVN.reduce((a,b)=>a*b,1)-1;
const AV_PRE=[[0,2,6,0,0,0,0],[3,6,4,3,7,0,1],[6,12,0,0,4,2,2],[1,10,3,4,0,1,3],[7,8,1,0,2,0,4],[2,1,5,1,4,6,5],[4,3,6,0,7,0,6],[5,4,0,3,0,3,7],[0,9,7,4,4,0,0],[6,7,2,0,0,8,1],[2,0,1,1,7,0,2],[3,11,4,0,2,2,3],[1,5,7,3,4,0,4],[7,10,0,4,0,1,5],[4,2,5,0,6,0,6],[5,6,6,1,7,0,7]];
function avDecode(v){v=Math.abs(v|0);if(v<16)return AV_PRE[v].slice();if(v>AV_MAX)v=AV_MAX;v-=16;return AVN.map(n=>{const r=v%n;v=Math.floor(v/n);return r})}
function avEncode(p){let v=0,m=1;AVN.forEach((n,i)=>{v+=((p[i]|0)%n)*m;m*=n});return 16+v}
function avatar(v){return `<img class="av" alt="" draggable="false" src="${QZAV.uri(Array.isArray(v)?v:avDecode(v))}">`}

/* avatar picker grid: the presets, the person's own character, and a button to build one */
function avGrid(w,cur,pick){
 w.innerHTML='';const add=(v,lbl)=>{const b=el('button',v===cur?'on':'');b.type='button';b.innerHTML=avatar(v);b.setAttribute('aria-label',lbl);b.onclick=()=>{SFX.click();pick(v)};w.append(b)};
 if(cur>=16)add(cur,'My avatar');for(let i=0;i<16;i++)add(i,'Avatar '+(i+1));
 const e=el('button','edit');e.type='button';e.innerHTML=ic('brush');e.setAttribute('aria-label',t('custom'));e.title=t('custom');e.onclick=()=>{SFX.click();openAvEd(cur,pick)};w.append(e);
}
let AVE=null;
const AVTABS=[['drop',0],['hair',1],['pal',2],['eye',3],['mouth',4],['glasses',5],['frame',6]];
const AVSW={0:QZAV.colors.skin,2:QZAV.colors.hairColor,6:QZAV.colors.bg};
function openAvEd(cur,done){AVE={p:avDecode(cur),tab:0,done};paintAvEd();show('sAv')}
function paintAvEd(){
 $('avPrev').innerHTML=avatar(AVE.p);
 const tb=$('avTabs');tb.innerHTML='';AVTABS.forEach(([icn],i)=>{const b=el('button','chip'+(AVE.tab===i?' on':''));b.innerHTML=ic(icn);b.setAttribute('aria-label',icn);b.onclick=()=>{AVE.tab=i;SFX.click();paintAvEd()};tb.append(b)});
 const op=$('avOpts');op.innerHTML='';const part=AVTABS[AVE.tab][1];
 for(let o=0;o<AVN[part];o++){const q=AVE.p.slice();q[part]=o;const b=el('button',AVE.p[part]===o?'on':'');b.type='button';
  if(AVSW[part]){b.className+=' sw';b.style.background='#'+AVSW[part][o]}else b.innerHTML=avatar(q);
  b.setAttribute('aria-label',String(o+1));b.onclick=()=>{AVE.p=q;SFX.click();paintAvEd()};op.append(b)}
}

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
let curSec='sHome';const hist=[];
function show(id,push=true){if(push&&curSec!==id&&!['sLoad','sQ','sRes','sLB','sEnd','sWait'].includes(curSec))hist.push(curSec);document.querySelectorAll('main>section').forEach(s=>s.classList.toggle('show',s.id===id));curSec=id;window.scrollTo(0,0)}
let toastT;function toast(m){const e=$('toast');e.textContent=m;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2600)}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const mkCode=()=>Array.from({length:5},()=>CH[Math.random()*CH.length|0]).join('');
const shuffleArr=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- sound (synth) ---------- */
let snd=true;try{snd=localStorage.getItem('qz.snd')!=='0'}catch(e){}
let ac=null;
function tone(f,d=.12,type='square',v=.06,when=0){if(!snd)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t0);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+d+.02)}catch(e){}}
const SFX={
 click:()=>tone(660,.06,'triangle',.08),
 join:()=>{tone(523,.08,'triangle',.08);tone(784,.12,'triangle',.08,.08)},
 tick:()=>tone(1200,.03,'square',.03),
 go:()=>[392,523,659,784].forEach((f,i)=>tone(f,.14,'square',.05,i*.09)),
 ok:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.16,'triangle',.09,i*.07)),
 bad:()=>{tone(220,.25,'sawtooth',.06);tone(165,.35,'sawtooth',.06,.18)},
 lock:()=>tone(880,.08,'triangle',.08),
 fan:()=>[523,523,523,659,587,659,784,1047].forEach((f,i)=>tone(f,.22,'square',.05,i*.14))
};
let music=null;
function musicOn(on){clearInterval(music);music=null;if(!on||!snd)return;const seq=[262,330,392,330,294,349,440,349];let i=0;music=setInterval(()=>{tone(seq[i%8],.18,'triangle',.025);if(i%2===0)tone(seq[i%8]/2,.2,'sine',.03);i++},260)}

/* ---------- confetti ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let parts=[],raf=0;
function confetti(n=160){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;cv.width=innerWidth;cv.height=innerHeight;const cols=['#f2545b','#3d7bfd','#f2a93b','#1fb877','#ff6a3d','#121318'];for(let i=0;i<n;i++)parts.push({x:innerWidth/2+(Math.random()-.5)*200,y:innerHeight*.35,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,r:Math.random()*6+4,c:cols[i%6],a:Math.random()*6,l:160});if(!raf)loop()}
function loop(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.l-->0&&p.y<cv.height+20);for(const p of parts){p.vy+=.45;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=.2;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillStyle=p.c;cx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);cx.restore()}raf=parts.length?requestAnimationFrame(loop):0;if(!raf)cx.clearRect(0,0,cv.width,cv.height)}


/* ---------- extra text ---------- */
Object.assign(T.en,{preMus:'Quick music quiz',songsLoad:'Picking songs…',pre_pop:'Pop',pre_hiphop:'Hip hop',pre_rock:'Rock',pre_metal:'Metal',pre_classical:'Classical',pre_pt:'Portuguese',e_busy:'The music search is busy. Try again in a moment.',musicQuiz:'Music quiz',musAI:'Music quiz with AI',musMan:'Music quiz · manual',songPh:'Search a song or artist',titlePh:'Quiz title',e_few_songs:'Add at least 3 songs. Songs that could not be found were left out.',e_music_unavailable:'These songs are not available right now. Try again later.',clipLab:'Seconds of music',edit:'Edit quiz',another:'Another photo',noPhoto:'No other photo found',next:'Next',myQuizzes:'Quizzes',myOwn:'Create your own quiz',withAI:'With AI',manual:'Manually',prompt:'Prompt',pastePh:'Paste your AI’s answer here',file:'File',promptCopied:'Prompt copied: paste it in your AI',qTitle:'Quiz title',qPh:'Question',aPh:'Answer',e_bad_image:'That image could not be used. Try a JPEG or PNG photo.',e_incomplete:'Fill in the title, each question and its 4 answers, and tap the right answer.',e_bad_paste:'Could not find a quiz in that text. Paste the AI’s whole answer.',e_ai_not_configured:'Quiz writing is not set up on the server yet (missing API key).',custom:'Make your character',login:'Log in',register:'Create account',user:'Username',pass:'Password',regHint:'3–20 letters, numbers or _. Password at least 8 characters.',guestNote:'Playing as a guest. Create an account to keep your stats.',logout:'Log out',top:'Top players',games:'Games',wins:'Wins',acc:'Accuracy',points:'Points',best:'Best game',needLogin:'Log in to create quizzes.',e_bad_username:'Use 3–20 letters, numbers or _.',e_bad_password:'Password must have at least 8 characters.',e_username_taken:'That username is taken.',e_bad_credentials:'Wrong username or password.',e_rate_limited:'Too many attempts. Wait a few minutes.',e_generation_failed:'Could not create the quiz. Try again.',e_network:'Connection problem. Try again.',e_full:'This room is full',e_started:'This game has already started',e_kicked:'You were removed from the room',e_notfound:'Room not found — check the code',reconnect:'Reconnecting…',photo:'Photo'});
Object.assign(T.pt,{preMus:'Quiz musical rápido',songsLoad:'A escolher músicas…',pre_pop:'Pop',pre_hiphop:'Hip hop',pre_rock:'Rock',pre_metal:'Metal',pre_classical:'Clássica',pre_pt:'Portuguesa',e_busy:'A pesquisa de música está ocupada. Tenta daqui a pouco.',musicQuiz:'Quiz musical',musAI:'Quiz musical com IA',musMan:'Quiz musical · manual',songPh:'Procura uma música ou artista',titlePh:'Título do quiz',e_few_songs:'Junta pelo menos 3 músicas. As músicas que não foram encontradas ficaram de fora.',e_music_unavailable:'Estas músicas não estão disponíveis agora. Tenta mais tarde.',clipLab:'Segundos de música',edit:'Editar quiz',another:'Outra foto',noPhoto:'Não encontrei outra foto',next:'Seguinte',myQuizzes:'Quizzes',myOwn:'Cria o teu próprio quiz',withAI:'Com IA',manual:'Manualmente',prompt:'Prompt',pastePh:'Cola aqui a resposta da tua IA',file:'Ficheiro',promptCopied:'Prompt copiado: cola-o na tua IA',qTitle:'Título do quiz',qPh:'Pergunta',aPh:'Resposta',e_bad_image:'Não foi possível usar essa imagem. Experimenta uma foto JPEG ou PNG.',e_incomplete:'Preenche o título, cada pergunta e as 4 respostas, e toca na resposta certa.',e_bad_paste:'Não encontrei um quiz nesse texto. Cola a resposta completa da IA.',e_ai_not_configured:'A criação de quizzes ainda não está configurada no servidor (falta a chave da API).',custom:'Cria a tua personagem',login:'Iniciar sessão',register:'Criar conta',user:'Utilizador',pass:'Palavra-passe',regHint:'3–20 letras, números ou _. Palavra-passe com pelo menos 8 caracteres.',guestNote:'A jogar como convidado. Cria uma conta para guardar as tuas estatísticas.',logout:'Terminar sessão',top:'Melhores jogadores',games:'Jogos',wins:'Vitórias',acc:'Acerto',points:'Pontos',best:'Melhor jogo',needLogin:'Inicia sessão para criar quizzes.',e_bad_username:'Usa 3–20 letras, números ou _.',e_bad_password:'A palavra-passe precisa de pelo menos 8 caracteres.',e_username_taken:'Esse nome de utilizador já existe.',e_bad_credentials:'Utilizador ou palavra-passe errados.',e_rate_limited:'Demasiadas tentativas. Espera uns minutos.',e_generation_failed:'Não foi possível criar o quiz. Tenta outra vez.',e_network:'Problema de ligação. Tenta outra vez.',e_full:'Esta sala está cheia',e_started:'Este jogo já começou',e_kicked:'Foste removido da sala',e_notfound:'Sala não encontrada — verifica o código',reconnect:'A ligar de novo…',photo:'Foto'});
for(const k of ['writing','checking','welcome'])delete T.en[k];
T.en.writing='Claude is writing your quiz';T.pt.writing='O Claude está a escrever o teu quiz';
T.en.loadSub='Finding photos that do not give the answers away';T.pt.loadSub='A procurar fotos que não revelam as respostas';

/* ---------- api ---------- */
async function api(path,opt={}){
 const o={method:opt.method||'GET',headers:{},credentials:'same-origin'};
 if(opt.body!==undefined){o.headers['content-type']='application/json';o.body=JSON.stringify(opt.body)}
 let r;try{r=await fetch(path,o)}catch(e){throw{code:'network'}}
 let d=null;try{d=await r.json()}catch(e){}
 if(!r.ok)throw{code:(d&&d.error)||'network',status:r.status};
 return d;
}
const errText=e=>t('e_'+(e&&e.code))!=='e_'+(e&&e.code)?t('e_'+e.code):t('e_network');

/* ---------- session ---------- */
let ME=null,STATS=null;
let GUEST={name:'',av:0};try{const s=JSON.parse(localStorage.getItem('qz.guest')||'{}');GUEST={name:String(s.name||'').slice(0,16),av:s.av|0}}catch(e){}
async function loadMe(){try{const d=await api('/api/me');ME=d.user;STATS=d.stats||null}catch(e){ME=null}paintMe()}
function paintMe(){const b=$('bMe');if(ME){b.innerHTML=avatar(ME.avatar)+'<span></span>';b.lastChild.textContent=ME.username;b.style.paddingInlineStart='4px'}else{b.innerHTML=ic('login')+'<span></span>';b.lastChild.textContent=t('login');b.style.paddingInlineStart='12px'}}
$('bMe').onclick=()=>{SFX.click();ME?openMe():openAuth('login')};

/* ---------- auth ---------- */
let aMode='login',aAv=0,afterAuth=null;
function openAuth(mode,then){aMode=mode;afterAuth=then||null;$('aErr').textContent='';paintAuth();show('sAuth');setTimeout(()=>$('aUser').focus(),50)}
function paintAuth(){
 $('aTitle').textContent=aMode==='login'?t('login'):t('register');
 $('tLogin').textContent=t('login');$('tReg').textContent=t('register');
 $('tLogin').classList.toggle('on',aMode==='login');$('tReg').classList.toggle('on',aMode==='reg');
 $('tLogin').setAttribute('aria-selected',String(aMode==='login'));$('tReg').setAttribute('aria-selected',String(aMode==='reg'));
 $('aPass').autocomplete=aMode==='login'?'current-password':'new-password';
 $('aAvWrap').style.display=aMode==='reg'?'':'none';$('aHint').textContent=aMode==='reg'?t('regHint'):'';
 $('aGo').innerHTML=ic(aMode==='login'?'login':'user')+'<span></span>';$('aGo').lastChild.textContent=aMode==='login'?t('login'):t('register');
 avGrid($('aAvs'),aAv,v=>{aAv=v;paintAuth()});
}
$('tLogin').onclick=()=>{aMode='login';$('aErr').textContent='';paintAuth()};
$('tReg').onclick=()=>{aMode='reg';$('aErr').textContent='';paintAuth()};
$('aForm').addEventListener('submit',async e=>{
 e.preventDefault();const u=$('aUser').value.trim(),p=$('aPass').value;
 if(aMode==='reg'){if(!/^[A-Za-z0-9_]{3,20}$/.test(u)){$('aErr').textContent=t('e_bad_username');return}if(p.length<8){$('aErr').textContent=t('e_bad_password');return}}
 $('aGo').disabled=true;$('aErr').textContent='';
 try{const d=await api(aMode==='login'?'/api/login':'/api/register',{method:'POST',body:{username:u,password:p,avatar:aAv}});ME=d.user;$('aPass').value='';SFX.ok();await loadMe();const f=afterAuth;afterAuth=null;if(f)f();else show('sHome',false)}
 catch(err){$('aErr').textContent=errText(err);SFX.bad()}
 finally{$('aGo').disabled=false}
});
document.querySelectorAll('[data-goauth]').forEach(b=>b.onclick=()=>openAuth('reg',()=>{if(pendingJoin)connect(pendingJoin)}));

/* ---------- profile ---------- */
async function openMe(){
 await loadMe();if(!ME){openAuth('login');return}
 $('mName').textContent=ME.username;$('mAv').innerHTML=avatar(ME.avatar);
 $('mOut').innerHTML=ic('login');$('mOut').title=t('logout');
 const s=STATS||{};const acc=s.answered?Math.round(100*s.correct/s.answered)+'%':'—';
 $('mStats').innerHTML='';[[t('games'),s.games|0],[t('wins'),s.wins|0],[t('acc'),acc],[t('points'),s.points|0],[t('best'),s.best|0]].forEach(([k,v])=>{const d=el('div','tile');d.append(el('b',null,String(v)),el('span',null,k));$('mStats').append(d)});
 avGrid($('mAvs'),ME.avatar,async v=>{try{const d=await api('/api/me',{method:'PATCH',body:{avatar:v}});ME=d.user;paintMe();openMe()}catch(e){toast(errText(e))}});
 show('sMe');
 try{const d=await api('/api/leaderboard');const box=$('mTop');box.innerHTML='';(d.rows||[]).forEach((r,i)=>{const row=el('div','lr'+(r.username===ME.username?' me':''));row.append(el('span','rk',String(i+1)));const a=el('span');a.innerHTML=avatar(r.avatar|0);row.append(a,el('span','nm',String(r.username)),el('span','sc',String(r.points|0)));box.append(row)})}catch(e){}
}
$('mOut').onclick=async()=>{try{await api('/api/logout',{method:'POST',body:{}})}catch(e){}ME=null;STATS=null;paintMe();SFX.click();show('sHome',false)};

/* ---------- static UI ---------- */
function paintStatic(){
 document.documentElement.lang=lang==='pt'?'pt-PT':'en';
 document.querySelectorAll('[data-t]').forEach(e=>{const k=e.dataset.t;if(k==='hero')e.innerHTML=T[lang].hero;else e.textContent=t(k)});
 const lab=(id,icn,k)=>{$(id).innerHTML=ic(icn)+'<span></span>';$(id).lastChild.textContent=t(k)};
 lab('goCreate','plus','create');lab('goJoin','door','join');lab('doGen','spark','gen');lab('lStart','play','start');lab('pGo','play','enter');
 document.querySelectorAll('[data-goauth]').forEach(b=>{b.innerHTML=ic('user')+'<span></span>';b.lastChild.textContent=t('register')});
 $('cTopic').placeholder=t('topicPh');$('muQ').placeholder=t('songPh');$('muTitle').placeholder=t('titlePh');lab('muSave','play','start');$('pName').placeholder=t('namePh');
 $('bLang').textContent=lang.toUpperCase();
 $('bSnd').innerHTML=ic(snd?'snd':'mute');
 $('nMinus').innerHTML=ic('minus');$('nPlus').innerHTML=ic('plus');$('lCopy').innerHTML=ic('copy');
 document.querySelectorAll('[data-back]').forEach(b=>b.innerHTML=ic('back'));
 paintGenBtn();$('mClose').innerHTML=ic('x');
 $('hNew').innerHTML=ic('plus')+'<span></span>';$('hNew').lastChild.textContent=t('myOwn');
 $('cPrompt').innerHTML=ic('copy')+'<span></span>';$('cPrompt').lastChild.textContent=t('prompt');$('cPaste').placeholder=t('pastePh');
 $('cFileL').querySelector('span').innerHTML=ic('upload');$('cFileL').setAttribute('aria-label',t('file'));$('cFileL').title=t('file');
 $('cImport').innerHTML=ic('spark')+'<span></span>';$('cImport').lastChild.textContent=t('gen');
 $('eTitle').placeholder=t('qTitle');$('eAdd').innerHTML=ic('plus');$('eAdd').setAttribute('aria-label','Add question');$('eSave').innerHTML=ic('check')+'<span></span>';$('eSave').lastChild.textContent=t('save');
 $('avRnd').innerHTML=ic('dice');$('avOk').innerHTML=ic('check')+'<span></span>';$('avOk').lastChild.textContent=t('save');
 document.querySelectorAll('[data-ic]').forEach(e=>{e.innerHTML=ic(e.dataset.ic);e.style.display='contents'});
 $('lbIc').innerHTML=P.trophy;
 paintDiff();paintMe();if(curSec==='sAuth')paintAuth();
}
let diff=1,nq=10;
const DIFFS=[['easy','fácil'],['medium','média'],['hard','difícil']];
function paintDiff(){const d=$('cDiff');d.innerHTML='';DIFFS.forEach((n,i)=>{const b=el('button','chip'+(i===diff?' on':''));b.setAttribute('aria-label',n[lang==='pt'?1:0]);b.innerHTML=Array.from({length:i+1},()=>ic('bolt')).join('');b.append(el('small',null,n[lang==='pt'?1:0]));b.onclick=()=>{diff=i;SFX.click();paintDiff()};d.append(b)})}

$('bLang').onclick=()=>{lang=lang==='en'?'pt':'en';try{localStorage.setItem('qz.lang',lang)}catch(e){}SFX.click();paintStatic();if(S)render(S,true);if(curSec==='sHist')renderHist()};
$('bSnd').onclick=()=>{snd=!snd;try{localStorage.setItem('qz.snd',snd?'1':'0')}catch(e){}$('bSnd').innerHTML=ic(snd?'snd':'mute');if(!snd)musicOn(false);SFX.click()};
$('home').onclick=()=>{leave();show('sHome',false);hist.length=0};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{SFX.click();stopAud();if(['sLobby','sWait'].includes(curSec))leave();show(hist.pop()||'sHome',false)});
// "Create room" opens the person's quizzes, with "create your own" (with AI or by hand) on top.
const openMine=()=>{loadHist().then(renderHist);renderHist();show('sHist')};
$('goCreate').onclick=()=>{SFX.click();if(!ME){openAuth('login',openMine);toast(t('needLogin'));return}openMine()};
$('hNew').onclick=()=>{SFX.click();show('sNew')};
$('wAI').onclick=()=>{SFX.click();setMode('quiz');$('genErr').textContent='';paintGenBtn();show('sCreate');setTimeout(()=>$('cTopic').focus(),50)};
// Step 1 is the page (topic, questions, difficulty). Without AI on the server, step 2 is a pop-up: copy the prompt, paste the AI's answer.
function paintGenBtn(){const ai=AI&&MODE!=='music';$('doGen').innerHTML=ic(ai?'spark':'next')+'<span></span>';$('doGen').lastChild.textContent=ai?t('gen'):t('next')}
/* MODE 'music': the same two steps (topic, then prompt + paste) make a guess-the-song quiz. */
let MODE='quiz';
function setMode(md){MODE=md;$('cHead').dataset.t=md==='music'?'musicQuiz':'newQuiz';$('cHead').textContent=t($('cHead').dataset.t);if(md==='music'){nq=clamp(nq,3,10);$('nVal').textContent=nq}}
$('hMusB').onclick=()=>{SFX.click();$('hMus').classList.toggle('open')};
$('mAI').onclick=()=>{SFX.click();$('hMus').classList.remove('open');setMode('music');$('genErr').textContent='';paintGenBtn();show('sCreate');setTimeout(()=>$('cTopic').focus(),50)};
$('mMan').onclick=()=>{SFX.click();$('hMus').classList.remove('open');openMusEd()};
function openAiModal(topic){$('mTopic').textContent=topic;$('mMeta').textContent=`${nq} · ${DIFFS[diff][lang==='pt'?1:0]}`;$('cPaste').value='';$('mErr').textContent='';$('cAI').hidden=false;document.body.style.overflow='hidden';setTimeout(()=>$('cPrompt').focus(),50)}
function closeAiModal(){$('cAI').hidden=true;document.body.style.overflow=''}
$('mClose').onclick=()=>{SFX.click();closeAiModal()};
$('cAI').addEventListener('click',e=>{if(e.target===$('cAI'))closeAiModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('cAI').hidden)closeAiModal()});
$('wMan').onclick=()=>{SFX.click();openEditor()};
$('nMinus').onclick=()=>{nq=clamp(nq-1,3,30);$('nVal').textContent=nq;SFX.click()};
$('nPlus').onclick=()=>{nq=clamp(nq+1,3,MODE==='music'?10:30);$('nVal').textContent=nq;SFX.click()};
$('jCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')});
$('jCode').addEventListener('keydown',e=>{if(e.key==='Enter')$('goJoin').click()});
$('cTopic').addEventListener('keydown',e=>{if(e.key==='Enter')$('doGen').click()});

/* ---------- generate ---------- */
/* AI = the server can write quizzes itself (an API key is set). */
let AI=true;fetch('/api/config').then(r=>r.json()).then(d=>{AI=!!d.ai;paintGenBtn()}).catch(()=>{});
/* ---------- with AI: a ready prompt for any AI chat; its answer is pasted back ---------- */
const LEVELS=['easy: well-known facts the general public knows','medium: needs some knowledge of the topic','hard: for enthusiasts, specific but well-documented facts'];
function aiPrompt(topic){return `Create a quiz for a live multiplayer quiz game.

Topic: ${JSON.stringify(topic)}
Number of questions: ${nq}
Difficulty: ${LEVELS[diff]}

Rules:
- Every fact must be correct and verifiable in reliable sources. If you are not sure of a fact, leave that question out. Avoid facts that change often unless you give the year.
- Each question has exactly 4 answers: one correct and three plausible but clearly wrong. No "all/none of the above", no trick wording, no opinions.
- Questions under 120 characters, answers under 40. Vary the question styles and the position of the correct answer.
- Write every text in English ("en") and European Portuguese ("pt", Portugal spelling).
- "c" is the position (0-3) of the correct answer in "a".
- "f" is one short true sentence explaining the answer.
- "s" is 3 titles of English Wikipedia articles whose main photo clearly matches what THIS question is about, WITHOUT showing or naming the correct answer or any option. Use concrete things straight from the question's subject: for a question about a ninja technique use "Ninja", "Shuriken", "Kunai"; for "Which planet is largest?" use "Telescope", "Night sky"; for a question about a university's history use that university's article and its city. For fiction (anime, films, games) use the real-world things the question is about, never side details of the story such as a character's favourite food. Most specific first; the last one a very common subject.
- "category" is one of: ${Object.keys(CATS).join(', ')}.
- Plain text only inside the texts: no links, no HTML, no markdown.

Reply with ONE code block that contains only this JSON, filled in (no file, no zip, nothing before or after):
{"title":{"en":"…","pt":"…"},"category":"…","questions":[{"q":{"en":"…","pt":"…"},"a":[{"en":"…","pt":"…"},{"en":"…","pt":"…"},{"en":"…","pt":"…"},{"en":"…","pt":"…"}],"c":0,"f":{"en":"…","pt":"…"},"s":["…","…","…"]}]}`}
const MLEVELS=['easy: huge hits almost everyone knows','medium: well-known songs, not only the biggest hits','hard: for real fans, album tracks and less obvious songs'];
function musicPrompt(topic){return `Make a "guess the song" music quiz. Players hear a few seconds of each song and pick its title from 4 options.

Theme: ${JSON.stringify(topic)}
Number of songs: ${nq}
Difficulty: ${MLEVELS[diff]}

Rules:
- Only REAL songs that were officially released and are on streaming services. Never invent a song or an artist. If you are not sure a song exists with exactly that title by that artist, leave it out.
- Write the artist name and the song title exactly as they appear on streaming services (original studio version, no "live", "remix" or "remaster").
- For each song give 3 wrong options: other real songs by DIFFERENT artists, from the same genre and era, that sound similar, so the answer is not obvious.
- Do not repeat songs.
- Give the quiz title in English ("en") and European Portuguese ("pt").
- Plain text only: no links, no HTML, no markdown.

Reply with ONE code block that contains only this JSON, filled in (nothing before or after):
{"title":{"en":"…","pt":"…"},"songs":[{"artist":"…","title":"…","wrong":[{"artist":"…","title":"…"},{"artist":"…","title":"…"},{"artist":"…","title":"…"}]}]}`}
async function copyText(x){try{await navigator.clipboard.writeText(x);return true}catch(e){const ta=el('textarea');ta.value=x;ta.style.cssText='position:fixed;opacity:0';document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();return ok}}
$('cPrompt').onclick=async()=>{const topic=$('cTopic').value.trim();if(!topic){$('cTopic').focus();SFX.bad();return}if(await copyText(MODE==='music'?musicPrompt(topic):aiPrompt(topic))){SFX.ok();toast(t('promptCopied'))}else toast(t('e_network'))};
$('cFile').onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(f.size>150000){$('mErr').textContent=t('e_bad_paste');return}$('cPaste').value=await f.text()};
$('cImport').onclick=async()=>{
 const raw=$('cPaste').value.trim();if(!raw){$('cPaste').focus();SFX.bad();return}
 $('cImport').disabled=true;$('mErr').textContent='';
 try{const d=await api(MODE==='music'?'/api/quizzes/music':'/api/quizzes',{method:'POST',body:{topic:$('cTopic').value.trim()||'Quiz',n:nq,diff,raw}});H=[{...d.quiz,mine:true,by:ME&&ME.username},...H];toast(t('saved'));SFX.ok();closeAiModal();await hostRoom(d.quiz.id)}
 catch(e){$('mErr').textContent=errText(e);SFX.bad()}
 finally{$('cImport').disabled=false}
};

/* ---------- manually ---------- */
let ED=null;
const blankQ=()=>({q:'',a:['','','',''],c:-1,img:null});
/* Photos for manual quizzes: shrunk in the browser (max 1280 px, JPEG) before upload. */
async function shrinkImg(file){
 const bmp=await createImageBitmap(file);const k=Math.min(1,1280/Math.max(bmp.width,bmp.height));
 const cv=document.createElement('canvas');cv.width=Math.round(bmp.width*k);cv.height=Math.round(bmp.height*k);cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);
 let qv=.85,u;do{u=cv.toDataURL('image/jpeg',qv);qv-=.15}while(u.length>1000000&&qv>.3);return u;
}
async function setQImg(q,file){
 if(!file||!/^image\//.test(file.type)){SFX.bad();return}
 q.busy=true;paintEd();
 try{const d=await api('/api/img',{method:'POST',body:{data:await shrinkImg(file)}});q.img={url:d.url};SFX.ok()}
 catch(e){toast(errText(e));SFX.bad()}
 q.busy=false;paintEd();
}
function openEditor(){ED={cat:'general',qs:[blankQ(),blankQ(),blankQ()]};$('eHead').textContent=t('manual');$('eTitle').value='';$('eErr').textContent='';paintEd();show('sEdit');setTimeout(()=>$('eTitle').focus(),50)}
/* Edit a saved quiz (the server only allows its creator). Texts are edited in the current language;
   untouched texts keep both languages. */
function editQuiz(z){
 ED={id:z.id,orig:z,cat:catOf(z.cat),qs:z.qs.map(o=>({o,q:L(o.q),a:o.a.map(L),c:o.c,img:o.img&&okImg(o.img.url)?o.img:null,s:o.s||[]}))};
 $('eHead').textContent=t('edit');$('eTitle').value=L(z.title);$('eErr').textContent='';paintEd();show('sEdit');
}
/* Next Wikimedia Commons photo for a question, from its photo search terms. */
async function nextPhoto(q){
 const terms=(q.s&&q.s.length?q.s:[CAT_PHOTO[ED.cat]||CAT_PHOTO.general]);q.busy=true;paintEd();
 const all=await photoCandidates(terms.slice(0,3));const taken=new Set(ED.qs.filter(x=>x!==q&&x.img).map(x=>x.img.url));
 const pool=all.filter(x=>!taken.has(x.url));const at=q.img?pool.findIndex(x=>x.url===q.img.url):-1;
 q.busy=false;if(pool.length){q.img=pool[(at+1)%pool.length];SFX.click()}else{toast(t('noPhoto'));SFX.bad()}paintEd();
}
function paintEd(){
 const cw=$('eCats');cw.innerHTML='';Object.keys(CATS).forEach(c=>{const b=el('button','chip'+(ED.cat===c?' on':''));b.type='button';b.style.background=CATS[c].c;b.innerHTML=catIc(c,24);b.title=catName(c);b.setAttribute('aria-label',catName(c));b.onclick=()=>{ED.cat=c;SFX.click();paintEd()};cw.append(b)});
 const w=$('eQs');w.innerHTML='';
 ED.qs.forEach((q,qi)=>{const card=el('div','eq');const hd=el('div','eh');hd.append(el('b',null,String(qi+1)));
  if(ED.qs.length>1){const del=el('button','ib');del.type='button';del.innerHTML=ic('trash');del.setAttribute('aria-label','Delete');del.onclick=()=>{ED.qs.splice(qi,1);SFX.click();paintEd()};hd.append(del)}
  const qin=el('input','txt');qin.maxLength=120;qin.placeholder=t('qPh');qin.value=q.q;qin.oninput=()=>{q.q=qin.value};
  const ga=el('div','ea');q.a.forEach((a,ai)=>{const row=el('div','ans1 c'+ai);const ok=el('button','ok'+(q.c===ai?' on':''));ok.type='button';ok.innerHTML=q.c===ai?ic('check'):shape(ai);ok.setAttribute('aria-label','Correct');ok.onclick=()=>{q.c=ai;SFX.click();paintEd()};
   const inp=el('input');inp.maxLength=40;inp.placeholder=t('aPh')+' '+(ai+1);inp.value=a;inp.oninput=()=>{q.a[ai]=inp.value};row.append(ok,inp);ga.append(row)});
  const slot=el('div','eimg'+(q.img?' has':'')+(q.busy?' busy':''));
  const pick=(cls,icn,lbl)=>{const lb=el('label',cls);lb.innerHTML=ic(icn);lb.setAttribute('aria-label',lbl);lb.title=lbl;const fi=el('input');fi.type='file';fi.accept='image/*';fi.hidden=true;fi.onchange=()=>setQImg(q,fi.files[0]);lb.append(fi);return lb};
  if(q.img){const im=new Image();im.src=q.img.url;im.alt='';im.referrerPolicy='no-referrer';const tools=el('div','tools');
   const nx=el('button','ib');nx.type='button';nx.innerHTML=ic('auto');nx.setAttribute('aria-label',t('another'));nx.title=t('another');nx.onclick=()=>nextPhoto(q);
   const x=el('button','ib');x.type='button';x.innerHTML=ic('x');x.setAttribute('aria-label','Remove');x.onclick=()=>{q.img=null;SFX.click();paintEd()};
   tools.append(pick('ib',q.busy?'hourglass':'upload',t('file')),nx,x);slot.append(im,tools)}
  else if(q.busy){const lb=el('label');lb.innerHTML=ic('hourglass');slot.append(lb)}
  else{const lb=pick('',  'img','Image');const nx=el('button','web');nx.type='button';nx.innerHTML=ic('search');nx.setAttribute('aria-label',t('another'));nx.title=t('another');nx.onclick=e=>{e.preventDefault();nextPhoto(q)};lb.append(nx);slot.append(lb)}
  card.addEventListener('dragover',e=>{e.preventDefault();card.classList.add('drop')});card.addEventListener('dragleave',()=>card.classList.remove('drop'));
  card.addEventListener('drop',e=>{e.preventDefault();card.classList.remove('drop');const f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f)setQImg(q,f)});
  card.append(hd,slot,qin,ga);w.append(card)});
}
$('eAdd').onclick=()=>{if(ED.qs.length>=30)return;ED.qs.push(blankQ());SFX.click();paintEd();const l=$('eQs').lastChild;l.scrollIntoView({behavior:'smooth',block:'center'});l.querySelector('input').focus()};
const keep=(o,txt)=>o&&L(o)===txt?o:{en:txt,pt:txt};
$('eSave').onclick=async()=>{
 const title=$('eTitle').value.trim();const used=ED.qs.filter(q=>q.q.trim()||q.a.some(a=>a.trim()));
 if(ED.qs.some(q=>q.busy))return;if(!title||!used.length||used.some(q=>!q.q.trim()||q.a.some(a=>!a.trim())||q.c<0)){$('eErr').textContent=t('e_incomplete');SFX.bad();return}
 $('eSave').disabled=true;$('eErr').textContent='';
 try{if(ED.id){await saveEdit(title,used);return}
  const d=await api('/api/quizzes',{method:'POST',body:{topic:title,diff:1,quiz:{title:{en:title},category:ED.cat,questions:used.map(q=>({q:{en:q.q.trim()},a:q.a.map(a=>({en:a.trim()})),c:q.c,f:{en:''},s:[],img:q.img||undefined}))}}});
  H=[{...d.quiz,mine:true,by:ME&&ME.username},...H];toast(t('saved'));SFX.ok();openMine()}
 catch(e){$('eErr').textContent=errText(e);SFX.bad()}
 finally{$('eSave').disabled=false}
};
async function saveEdit(title,used){
 const z=ED.orig;const body={quiz:{title:keep(z.title,title),category:ED.cat,questions:used.map(q=>{const o=q.o||{};return{q:keep(o.q,q.q.trim()),a:q.a.map((a,i)=>keep(o.a&&o.a[i],a.trim())),c:q.c,f:o.f||{en:''},s:q.s||[],img:q.img||undefined}})}};
 const d=await api('/api/quizzes/'+ED.id,{method:'PUT',body});H=H.map(x=>x.id===ED.id?{...x,...d.quiz}:x);toast(t('saved'));SFX.ok();openMine();
}

$('doGen').onclick=async()=>{
 const topic=$('cTopic').value.trim();if(!topic){$('cTopic').focus();SFX.bad();return}
 if(!AI||MODE==='music'){SFX.click();openAiModal(topic);return}
 SFX.go();$('loadTxt').textContent=t('writing');$('loadSub').textContent=t('loadSub');show('sLoad');
 try{const d=await api('/api/quizzes',{method:'POST',body:{topic,n:nq,diff}});H=[{...d.quiz,mine:true,by:ME&&ME.username},...H];toast(t('saved'));await hostRoom(d.quiz.id)}
 catch(e){show('sCreate',false);$('genErr').textContent=errText(e);SFX.bad()}
};

/* ---------- history ---------- */
let H=[],hCat='all';
async function loadHist(){try{const d=await api('/api/quizzes');H=d.quizzes||[]}catch(e){}}
let hOpen={};try{hOpen=JSON.parse(localStorage.getItem('qz.hopen')||'{}')}catch(e){}
const okImg=u=>typeof u==='string'&&(u.startsWith('https://upload.wikimedia.org/')||/^\/api\/img\/[0-9a-f-]{36}$/.test(u));
const coverOf=q=>{const x=(q.qs||[]).find(z=>z.img&&okImg(z.img.url));return x?x.img.url:null};
/* My quizzes: one collapsible row of cover cards per category. */
function renderHist(){
 paintPresets();
 const cats=['all',...Object.keys(CATS).filter(c=>H.some(q=>q.cat===c))];if(!cats.includes(hCat))hCat='all';
 const hc=$('hCats');hc.innerHTML='';
 cats.forEach(c=>{const b=el('button','chip'+(hCat===c?' on':''));if(c==='all')b.textContent=t('all');else{b.innerHTML=catIc(c,24);b.style.background=hCat===c?'':CATS[c].c;b.style.color='#fff';b.setAttribute('aria-label',catName(c));b.title=catName(c);b.append(el('span',null,String(H.filter(q=>q.cat===c).length)))}b.onclick=()=>{hCat=c;SFX.click();renderHist()};hc.append(b)});
 const l=$('hList');l.innerHTML='';
 const groups=(hCat==='all'?Object.keys(CATS):[hCat]).map(c=>[c,H.filter(q=>catOf(q.cat)===c)]).filter(([,a])=>a.length);
 if(!groups.length){l.innerHTML=`<div class="empty">${ic('hist')}<p></p></div>`;l.querySelector('p').textContent=t('empty');return}
 groups.forEach(([c,list])=>{
  const sec=el('div','hsec'+(hOpen[c]===false?' shut':''));
  const hd=el('button','hhead');hd.type='button';hd.innerHTML=`<span class="dot" style="background:${CATS[c].c}">${catIc(c,18)}</span><b></b><small></small>${ic('chev')}`;
  hd.querySelector('b').textContent=catName(c);hd.querySelector('small').textContent=String(list.length);hd.setAttribute('aria-expanded',String(hOpen[c]!==false));
  hd.onclick=()=>{hOpen[c]=hOpen[c]===false;try{localStorage.setItem('qz.hopen',JSON.stringify(hOpen))}catch(e){}sec.classList.toggle('shut',hOpen[c]===false);hd.setAttribute('aria-expanded',String(hOpen[c]!==false));SFX.click()};
  const row=el('div','hrow');
  list.forEach(q=>{const card=el('div','hcard');
   const cv=el('button','cov');cv.type='button';cv.style.background=CATS[c].c;cv.setAttribute('aria-label',t('again')+': '+L(q.title));
   const u=coverOf(q),art=()=>{cv.innerHTML=catIc(c,48)};
   if(u){const im=new Image();im.alt='';im.loading='lazy';im.referrerPolicy='no-referrer';im.onerror=art;im.src=u;cv.append(im)}else art();
   const pl=el('span','pl');pl.innerHTML=ic('play');cv.append(pl);cv.onclick=()=>{SFX.click();hostRoom(q.id)};
   const info=el('div','hinfo');info.append(el('h3',null,L(q.title)));const sm=el('small');sm.innerHTML=ic('hash')+'<span></span>'+ic('bolt')+'<span></span>';const sp=sm.querySelectorAll('span');sp[0].textContent=q.qs.length;sp[1].textContent=(q.diff|0)+1;info.append(sm);if(!q.mine&&q.by){const by=el('small','hby');by.textContent='@'+q.by;info.append(by)}
   if(!q.mine){card.append(cv,info);row.append(card);return}
   const tools=el('div','ctools');
   const ed=el('button');ed.type='button';ed.innerHTML=ic('topic');ed.setAttribute('aria-label',t('edit'));ed.title=t('edit');ed.onclick=()=>{SFX.click();editQuiz(q)};
   const d=el('button');d.type='button';d.innerHTML=ic('trash');d.setAttribute('aria-label','Delete');d.onclick=async()=>{try{await api('/api/quizzes/'+q.id,{method:'DELETE'});H=H.filter(x=>x.id!==q.id);toast(t('deleted'));renderHist()}catch(e){toast(errText(e))}};
   if(q.kind==='music')tools.append(d);else tools.append(ed,d);card.append(cv,info,tools);row.append(card)});
  sec.append(hd,row);l.append(sec)});
 coverSoon();
}
/* Quizzes made with AI get their photos (and so a cover) in the background. */
const coverTried=new Set();let coverBusy=false;
async function coverSoon(){if(coverBusy)return;const q=H.find(x=>!x.manual&&!coverTried.has(x.id)&&!coverOf(x));if(!q)return;coverBusy=true;coverTried.add(q.id);try{await fillPhotos(q)}catch(e){}coverBusy=false;if(curSec==='sHist')renderHist()}

/* ---------- music: one shared player for previews and game clips ---------- */
const AUD=new Audio();AUD.preload='auto';let audT=0,audBtn=null,audF=0;
const AUD_VOL=.3; // song previews are mastered loud: play them well below full volume, with a short fade in and out
function fadeTo(v,ms,done){clearInterval(audF);const from=AUD.volume,st=Date.now();audF=setInterval(()=>{const k=Math.min(1,(Date.now()-st)/ms);AUD.volume=from+(v-from)*k;if(k>=1){clearInterval(audF);done&&done()}},30)}
const okPv=u=>typeof u==='string'&&/^https:\/\/[a-z0-9-]+\.dzcdn\.net\//.test(u);
function stopAud(){clearTimeout(audT);clearInterval(audF);try{AUD.pause()}catch(e){}if(audBtn){audBtn.innerHTML=ic('play');audBtn=null}document.querySelectorAll('.disc.on').forEach(d=>d.classList.remove('on'))}
function playClip(url,secs,onEnd){stopAud();if(!okPv(url))return;musicOn(false);if(AUD.src!==url)AUD.src=url;try{AUD.currentTime=0}catch(e){}
 AUD.volume=0;const p=AUD.play();if(p&&p.catch)p.catch(()=>{onEnd&&onEnd(false)});fadeTo(AUD_VOL,Math.min(250,secs*200));
 audT=setTimeout(()=>fadeTo(0,200,()=>{stopAud();onEnd&&onEnd(true)}),Math.max(0,secs*1000-200))}
// Phones only allow sound after a tap: the first tap anywhere unlocks the player.
document.addEventListener('pointerdown',()=>{if(AUD.dataset.ok)return;AUD.dataset.ok='1';AUD.muted=true;const p=AUD.play();if(p&&p.catch)p.catch(()=>{});setTimeout(()=>{try{AUD.pause()}catch(e){}AUD.muted=false},50)},{once:false,passive:true});

/* ---------- music quiz, manually: search real songs on Deezer and pick them ---------- */
let MU=null,muSeq=0,muT=0;
function openMusEd(){MU={songs:[]};$('muTitle').value='';$('muQ').value='';$('muRes').innerHTML='';$('muErr').textContent='';paintMus();show('sMus');setTimeout(()=>$('muTitle').focus(),50)}
function songRow(tr,cls){const r=el('div','song'+(cls?' '+cls:''));const im=new Image();im.alt='';im.referrerPolicy='no-referrer';if(tr.cover)im.src=tr.cover;r.append(im);
 const st=el('div','st');st.append(el('b',null,tr.title),el('small',null,tr.artist));r.append(st);
 const pb=el('button');pb.type='button';pb.innerHTML=ic('play');pb.setAttribute('aria-label','Play');pb.onclick=()=>{if(audBtn===pb){stopAud();return}playClip(tr.pv,30);audBtn=pb;pb.innerHTML=ic('x')};r.append(pb);return r}
function paintMus(){const l=$('muList');l.innerHTML='';
 MU.songs.forEach((tr,i)=>{const r=songRow(tr,'picked');r.prepend(el('span','n',String(i+1)));const x=el('button');x.type='button';x.innerHTML=ic('trash');x.setAttribute('aria-label','Remove');x.onclick=()=>{MU.songs.splice(i,1);SFX.click();paintMus()};r.append(x);l.append(r)});
 $('muSave').disabled=MU.songs.length<3}
$('muQ').addEventListener('input',()=>{clearTimeout(muT);const q=$('muQ').value.trim();if(!q){$('muRes').innerHTML='';return}muT=setTimeout(()=>muSearch(q),350)});
async function muSearch(q){const my=++muSeq;let d;try{d=await api('/api/music/search?q='+encodeURIComponent(q))}catch(e){toast(errText(e));return}if(my!==muSeq)return;if(d.busy){toast(t('e_busy'))}
 const w=$('muRes');w.innerHTML='';(d.tracks||[]).slice(0,8).forEach(tr=>{const r=songRow(tr);const a=el('button','add');a.type='button';const has=MU.songs.some(x=>x.id===tr.id);a.innerHTML=ic(has?'check':'plus');a.setAttribute('aria-label','Add');
  a.onclick=()=>{if(MU.songs.some(x=>x.id===tr.id)||MU.songs.length>=10){SFX.bad();return}MU.songs.push(tr);a.innerHTML=ic('check');SFX.ok();paintMus()};r.append(a);w.append(r)})}
$('muSave').onclick=async()=>{if(MU.songs.length<3){$('muErr').textContent=t('e_few_songs');SFX.bad();return}
 const title=$('muTitle').value.trim()||MU.songs[0].artist;stopAud();$('muSave').disabled=true;$('muErr').textContent='';
 try{const d=await api('/api/quizzes/music',{method:'POST',body:{title,songs:MU.songs.map(x=>({id:x.id}))}});H=[{...d.quiz,mine:true,by:ME&&ME.username},...H];toast(t('saved'));SFX.ok();await hostRoom(d.quiz.id)}
 catch(e){$('muErr').textContent=errText(e);SFX.bad()}finally{$('muSave').disabled=MU.songs.length<3}};

/* ---------- ready-made music quizzes: one tap, new songs every time ---------- */
const PRESETS=[['70s','80s','90s','00s','10s','20s'],['pop','hiphop','rock','metal','classical'],['pt']];
function paintPresets(){const w=$('hPre');w.innerHTML='';const h=el('div','mph');h.innerHTML=ic('note')+'<span></span>';h.lastChild.textContent=t('preMus');w.append(h);
 PRESETS.forEach(row=>{const r=el('div','mr');row.forEach(k=>{const b=el('button');b.type='button';b.textContent=/^\d/.test(k)?(k==='00s'?'2000':k==='10s'?'2010':k==='20s'?'2020':k):t('pre_'+k);b.onclick=()=>playPreset(k);r.append(b)});w.append(r)})}
async function playPreset(k){SFX.go();$('loadTxt').textContent=t('songsLoad');$('loadSub').textContent='';show('sLoad');
 try{const d=await api('/api/rooms/music',{method:'POST',body:{key:k}});connect(d.code)}catch(e){toast(errText(e));show('sHist',false)}}

/* ---------- room connection ---------- */
let ws=null,S=null,pendingJoin=null,wantOpen=false,retry=0,lastKey='',tickT=0,myPid=null;
const tokKey=c=>'qz.tok.'+c;
/* Real photos from Wikimedia Commons, searched from this browser by phrases that never name the answer. */
const CAT_PHOTO={science:'laboratory',history:'old library',geography:'landscape',sports:'stadium',music:'concert stage',arts:'art museum',screen:'cinema',tech:'computer',nature:'forest',food:'kitchen',language:'books',general:'city street'};
const photoCache=new Map();
function searchPhotos(term){
 const k=String(term).toLowerCase();if(photoCache.has(k))return photoCache.get(k);
 const u=new URL('https://commons.wikimedia.org/w/api.php');
 Object.entries({action:'query',format:'json',origin:'*',generator:'search',gsrsearch:term+' filemime:image/jpeg',gsrnamespace:'6',gsrlimit:'8',prop:'imageinfo',iiprop:'url|extmetadata|size',iiurlwidth:'1280'}).forEach(([a,b])=>u.searchParams.set(a,b));
 const strip=h=>{const d=document.createElement('div');d.innerHTML=String(h||'');return d.textContent.trim().slice(0,120)};
 const pr=fetch(u,{credentials:'omit'}).then(r=>r.ok?r.json():{}).then(d=>Object.values(d&&d.query&&d.query.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).map(p=>p.imageinfo&&p.imageinfo[0])
  .filter(x=>x&&typeof x.thumburl==='string'&&x.thumburl.startsWith('https://upload.wikimedia.org/')&&x.width>=640&&x.width>=x.height*.9)
  .map(x=>({url:x.thumburl,page:x.descriptionurl,by:strip(x.extmetadata&&x.extmetadata.Artist&&x.extmetadata.Artist.value),lic:strip(x.extmetadata&&x.extmetadata.LicenseShortName&&x.extmetadata.LicenseShortName.value)}))).catch(()=>[]);
 photoCache.set(k,pr);return pr;
}
/* The main free photo of a Wikipedia article: hand-picked by editors, so it matches the subject far better than a keyword search. */
const wikiCache=new Map();
function wikiImage(term,lng){
 const k=lng+':'+String(term).toLowerCase();if(wikiCache.has(k))return wikiCache.get(k);
 const base={action:'query',format:'json',origin:'*',prop:'pageimages',piprop:'thumbnail|name',pithumbsize:'1280',pilicense:'free'};
 const get=ps=>fetch(`https://${lng}.wikipedia.org/w/api.php?`+new URLSearchParams({...base,...ps}),{credentials:'omit'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
 const pickPage=d=>Object.values(d&&d.query&&d.query.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).find(p=>p.thumbnail&&p.pageimage&&String(p.thumbnail.source).startsWith('https://upload.wikimedia.org/'));
 const pr=(async()=>{let p=pickPage(await get({titles:term,redirects:'1'}));if(!p)p=pickPage(await get({generator:'search',gsrsearch:term,gsrlimit:'2'}));if(!p)return null;
  const url=p.thumbnail.source.split('?')[0],file='File:'+encodeURIComponent(p.pageimage);
  return{url,page:url.includes('/wikipedia/commons/')?'https://commons.wikimedia.org/wiki/'+file:`https://${lng}.wikipedia.org/wiki/`+file,by:'',lic:''}})();
 wikiCache.set(k,pr);return pr;
}
/* Photo candidates for search terms: Wikipedia article photos first (English, then Portuguese), then Commons search results. */
async function photoCandidates(terms){
 const wiki=(await Promise.all(terms.flatMap(t=>[wikiImage(t,'en'),wikiImage(t,'pt')]))).filter(Boolean);
 const com=(await Promise.all(terms.map(searchPhotos))).flat();
 const seen=new Set();return[...wiki,...com].filter(x=>!seen.has(x.url)&&seen.add(x.url));
}
async function fillPhotos(q){
 if(!q||!Array.isArray(q.qs)||q.manual||q.qs.every(x=>x.img))return q;
 const used=new Set(q.qs.map(x=>x.img&&x.img.url).filter(Boolean)),out=[];
 const lists=await Promise.all(q.qs.map(x=>x.img?null:photoCandidates((Array.isArray(x.s)?x.s:[x.s]).filter(Boolean).slice(0,3))));
 for(let i=0;i<q.qs.length;i++){if(!lists[i])continue;
  let p=lists[i].find(x=>!used.has(x.url));
  if(!p&&q.topic){const w=await wikiImage(q.topic,'en')||await wikiImage(q.topic,'pt');if(w&&!used.has(w.url))p=w}
  if(!p){const fb=await searchPhotos(CAT_PHOTO[q.cat]||CAT_PHOTO.general);p=fb.find(x=>!used.has(x.url))||fb[0]}
  if(p){used.add(p.url);out.push({i,...p})}}
 if(!out.length)return q;
 try{const d=await api('/api/quizzes/'+q.id+'/images',{method:'PUT',body:{imgs:out}});H=H.map(x=>x.id===q.id?{...x,...d.quiz}:x);return d.quiz}catch(e){return q}
}
async function hostRoom(quizId){
 const q=H.find(x=>x.id===quizId);
 if(q&&q.kind!=='music'&&q.qs.some(x=>!x.img)){$('loadTxt').textContent=t('images');$('loadSub').textContent='';show('sLoad');await fillPhotos(q)}
 try{const d=await api('/api/rooms',{method:'POST',body:{quizId}});connect(d.code)}catch(e){toast(errText(e));show('sHome',false)}
}
$('goJoin').onclick=()=>{
 const c=$('jCode').value.trim().toUpperCase();if(c.length!==5){$('jCode').focus();SFX.bad();return}
 SFX.click();pendingJoin=c;
 if(ME){connect(c);return}
 $('nCode').textContent=c;$('pName').value=GUEST.name;paintAvs();show('sName');setTimeout(()=>$('pName').focus(),50);
};
function paintAvs(){avGrid($('pAvs'),GUEST.av,v=>{GUEST.av=v;try{localStorage.setItem('qz.guest',JSON.stringify(GUEST))}catch(e){}paintAvs()})}
$('pName').addEventListener('keydown',e=>{if(e.key==='Enter')$('pGo').click()});
$('pGo').onclick=()=>{const n=$('pName').value.trim().slice(0,16);if(!n){$('pName').focus();SFX.bad();return}GUEST.name=n;try{localStorage.setItem('qz.guest',JSON.stringify(GUEST))}catch(e){}connect(pendingJoin)};

function connect(code){
 leave();pendingJoin=code;wantOpen=true;lastKey='';
 $('wAv').innerHTML=avatar(ME?ME.avatar:GUEST.av);$('wName').textContent=ME?ME.username:GUEST.name;$('wCount').textContent='';$('wNote').textContent=t('waitHost');
 show('sWait');open(code);
}
function open(code){
 const proto=location.protocol==='https:'?'wss:':'ws:';
 const s=new WebSocket(`${proto}//${location.host}/api/rooms/${code}/ws`);ws=s;
 s.onopen=()=>{retry=0;let tok=null;try{tok=sessionStorage.getItem(tokKey(code))}catch(e){}s.send(JSON.stringify({t:'hello',name:GUEST.name,av:ME?ME.avatar:GUEST.av,tok}))};
 s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}
  if(m.t==='welcome'){myPid=m.pid;try{sessionStorage.setItem(tokKey(code),m.tok)}catch(x){}SFX.join();musicOn(true)}
  else if(m.t==='error'){wantOpen=false;$('wNote').textContent=t('e_'+m.e)||t('e_network');show('sWait',false);musicOn(false)}
  else if(m.t==='kicked'){wantOpen=false;S=null;$('wNote').textContent=t('e_kicked');show('sWait',false);musicOn(false)}
  else if(m.t==='state'){S=m;render(m)}};
 s.onclose=ev=>{if(ws!==s)return;ws=null;
  if(ev.code>=4000||!wantOpen)return;
  if(!S){wantOpen=false;$('wNote').textContent=t('e_notfound');return}
  toast(t('reconnect'));setTimeout(()=>{if(wantOpen)open(code)},Math.min(8000,500*2**retry++))};
}
function leave(){wantOpen=false;musicOn(false);stopAud();clearInterval(tickT);if(ws){try{ws.close()}catch(e){}ws=null}S=null;lastKey='';myPid=null}
const sendWs=o=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};

/* ---------- lobby (host) ---------- */
const SETS=[['users','max','step',[2,50,1]],['clock','timer','chips',[0,10,20,30,60]],['star','pts','chips',[0,1,2]],['bolt','speed','tog'],['shuffle','shuf','tog'],['trophy','lb','tog'],['auto','auto','tog'],['hostp','hostPlay','tog'],['img','img','tog'],['tv','big','tog'],['note','clip','chips',[1,3,5]]];
const SETN={max:['Max players','Máximo de jogadores'],timer:['Time per question','Tempo por pergunta'],pts:['Points','Pontos'],speed:['Speed bonus','Bónus de rapidez'],shuf:['Shuffle questions and answers','Baralhar perguntas e respostas'],lb:['Leaderboard between questions','Classificação entre perguntas'],auto:['Auto advance','Avançar sozinho'],hostPlay:['Host also plays','O anfitrião também joga'],big:['Questions only on the host screen','Perguntas só no ecrã do anfitrião'],img:['Photos','Fotos'],clip:['Seconds of music','Segundos de música']};
function setChange(k,v){const s={...S.set,[k]:v};sendWs({t:'settings',set:s});SFX.click()}
function paintSets(){
 const w=$('lSets');w.innerHTML='';const SET=S.set;
 SETS.filter(([,k])=>S.kind==='music'?k!=='img':k!=='clip').forEach(([icn,k,type,opt])=>{
  const r=el('div','set');const lab=SETN[k][lang==='pt'?1:0];r.innerHTML=ic(icn);r.append(el('span',null,lab));let ctl;
  if(type==='tog'){ctl=el('button','tog'+(SET[k]?' on':''));ctl.setAttribute('role','switch');ctl.setAttribute('aria-checked',String(!!SET[k]));ctl.setAttribute('aria-label',lab);ctl.onclick=()=>setChange(k,!SET[k])}
  else if(type==='step'){ctl=el('div','stepS');const m=el('button','ib');m.innerHTML=ic('minus');m.setAttribute('aria-label',lab+' −');const v=el('b',null,String(SET[k]));const p=el('button','ib');p.innerHTML=ic('plus');p.setAttribute('aria-label',lab+' +');m.onclick=()=>setChange(k,clamp(SET[k]-1,opt[0],opt[1]));p.onclick=()=>setChange(k,clamp(SET[k]+1,opt[0],opt[1]));ctl.append(m,v,p)}
  else{ctl=el('div','chips');opt.forEach(o=>{const b=el('button','chip'+(SET[k]===o?' on':''));if(k==='timer'&&o===0)b.innerHTML=ic('inf');else if(k==='timer'||k==='clip')b.textContent=o+t('sec');else if(o===0)b.innerHTML=ic('x');else b.innerHTML=Array.from({length:o},()=>ic('star')).join('');b.setAttribute('aria-label',k==='clip'?o+' s':k==='timer'?(o?o+' s':'No timer'):(o===0?'0':'×'+o));b.onclick=()=>setChange(k,o);ctl.append(b)})}
  r.append(ctl);w.append(r)});
}
function renderLobby(m){
 $('lCode').textContent=m.code;$('lTitle').textContent=L(m.title);$('lCat').style.background=CATS[catOf(m.cat)].c;$('lCat').innerHTML=catIc(m.cat);
 $('lMeta').textContent=`${catName(m.cat)} · ${m.n} · ${DIFFS[m.diff|0][lang==='pt'?1:0]}`;
 const pl=m.players.filter(p=>!p.host);const w=$('lPlayers');w.innerHTML='';
 pl.forEach(p=>{const d=el('div','pl'+(p.on?'':' off'));d.innerHTML=avatar(p.av);d.append(el('span',null,p.name));const x=el('button','x');x.innerHTML=ic('x');x.setAttribute('aria-label','Remove');x.onclick=()=>sendWs({t:'kick',pid:p.pid});d.append(x);w.append(d)});
 $('lCount').innerHTML=ic('users')+'<span></span>';$('lCount').lastChild.textContent=`${pl.length} / ${m.set.max}`;
 $('lNote').textContent=t('share');paintSets();
 const url=location.origin+'/#'+m.code;if($('lQr').dataset.u!==url){$('lQr').dataset.u=url;$('lQr').innerHTML=QZQR(url)}
 if(curSec!=='sLobby')show('sLobby');
}
$('lCopy').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+'/#'+S.code);toast(t('copied'))}catch(e){toast(S.code)}};
$('lQr').onclick=()=>{SFX.click();$('qrBigIn').innerHTML=QZQR(location.origin+'/#'+S.code);$('qrBigCode').textContent=S.code;$('qrBig').hidden=false};
$('qrBig').onclick=()=>{$('qrBig').hidden=true};
$('lStart').onclick=()=>{SFX.go();musicOn(false);sendWs({t:'start'})};

/* ---------- render from server state ---------- */
function render(m,force){
 const key=m.ph+':'+m.qi;const changed=key!==lastKey;lastKey=key;
 if(m.ph==='lobby'){
  if(m.host)return renderLobby(m);
  const pl=m.players.filter(p=>!p.host);$('wCount').innerHTML=ic('users')+'<span></span>';$('wCount').lastChild.textContent=`${pl.length} / ${m.set.max}`;$('wNote').textContent=t('waitHost');if(curSec!=='sWait')show('sWait',false);return;
 }
 if(changed){musicOn(false);stopAud()}
 if(m.ph==='q'){if(changed||force)renderQ(m,!changed);else updQ(m);return}
 if(!changed&&!force)return;
 if(m.ph==='rev')renderRes(m,changed);else if(m.ph==='lb')renderLB(m,changed);else if(m.ph==='end')renderEnd(m,changed);
}
const plays=m=>m.players.some(p=>p.pid===m.you&&p.plays);
function sceneFor(m){
 const box=$('qScene');box.innerHTML='';box.className='scene';
 const mu=m.q&&m.q.mu;
 if(mu&&okPv(mu.pv)){box.classList.add('music');const d=el('div','disc');d.innerHTML=ic('note');const rb=el('button','replay');rb.type='button';rb.innerHTML=ic('replay')+'<span></span>';rb.lastChild.textContent=(mu.clip|0)+t('sec');rb.setAttribute('aria-label','Play again');
  const go=()=>{d.classList.add('on');playClip(mu.pv,mu.clip|0||3,()=>d.classList.remove('on'))};rb.onclick=()=>{SFX.click();go()};box.append(d,rb);setTimeout(go,350);return}
 const im=m.q&&m.q.img;if(!(im&&typeof im.url==='string'&&(im.url.startsWith('https://upload.wikimedia.org/')||/^\/api\/img\/[0-9a-f-]{36}$/.test(im.url)))){box.classList.add('none');return}
 box.classList.add('load');const i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.onerror=()=>{box.className='scene none'};i.onload=()=>{box.classList.remove('load');box.innerHTML='';box.append(i);if(im.page&&String(im.page).startsWith('https://')){const a=el('a','credit',[t('photo'),im.by,im.lic].filter(Boolean).join(' · '));a.href=im.page;a.target='_blank';a.rel='noopener';box.append(a)}};i.src=im.url
}
function renderQ(m,keep){
 clearInterval(tickT);
 $('qNum').textContent=`${m.qi+1} / ${m.n}`;$('qText').textContent=L(m.q.t);
 if(!keep){sceneFor(m);SFX.go()}
 const box=$('qAns');box.innerHTML='';const can=plays(m);$('sQ').classList.toggle('pad',!!(m.set.big&&!m.host));
 m.q.a.forEach((a,i)=>{const b=el('button','an c'+i+(m.my!=null?(m.my===i?' pick':' dim'):''));b.innerHTML=shape(i);b.append(el('span',null,L(a)));
  if(can)b.onclick=()=>{if(S.my!=null)return;S.my=i;SFX.lock();sendWs({t:'answer',qi:m.qi,c:i});box.querySelectorAll('.an').forEach((x,j)=>x.classList.add(j===i?'pick':'dim'))};else b.disabled=true;box.append(b)});
 const hb=$('qHost');hb.innerHTML='';
 if(m.host){const tl=el('div','tally');tl.innerHTML=ic('users')+'<span></span>';hb.append(tl);const sk=el('button','ib');sk.innerHTML=ic('next');sk.setAttribute('aria-label','Skip');sk.onclick=()=>sendWs({t:'skip'});hb.append(sk)}
 const ring=$('qRing'),bar=$('qBar');
 if(!m.set.timer){ring.innerHTML=`<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="none" style="stroke:var(--surf2)" stroke-width="4"/></svg><b>${ic('inf')}</b>`;bar.style.transform='scaleX(1)';bar.style.background='';updQ(m);show('sQ',false);return}
 const total=m.set.timer*1000,endAt=Date.now()+m.left;ring.innerHTML=`<svg viewBox="0 0 64 64" width="52" height="52"><circle cx="32" cy="32" r="28" fill="none" style="stroke:var(--surf2)" stroke-width="4"/><circle id="rc" cx="32" cy="32" r="28" fill="none" style="stroke:var(--ink)" stroke-width="4" stroke-linecap="round" stroke-dasharray="176" transform="rotate(-90 32 32)"/></svg><b></b>`;
 const rc=ring.querySelector('#rc'),rb=ring.querySelector('b');let lastS=-1;
 const tk=()=>{const left=Math.max(0,endAt-Date.now()),f=left/total;bar.style.transform=`scaleX(${f})`;bar.style.background=f<.25?'var(--red)':'';rc.style.stroke=f<.25?'var(--red)':'var(--ink)';rc.setAttribute('stroke-dashoffset',String(176*(1-f)));const s=Math.ceil(left/1000);rb.textContent=s;if(s!==lastS){lastS=s;if(s<=5&&s>0)SFX.tick()}if(left<=0){clearInterval(tickT);box.querySelectorAll('.an').forEach(x=>{if(!x.classList.contains('pick'))x.classList.add('dim');x.disabled=true})}};
 tk();tickT=setInterval(tk,100);updQ(m);show('sQ',false);
}
function updQ(m){const tl=document.querySelector('#qHost .tally span');if(tl)tl.textContent=`${m.na|0} / ${m.np|0}`;
 const w=$('qWait');w.innerHTML='';if(m.set.timer||!Array.isArray(m.wait)||!m.wait.length){w.hidden=true;return}
 w.hidden=false;const h=el('span','wl');h.innerHTML=ic('hourglass');w.append(h);
 m.wait.forEach(pid=>{const p=m.players.find(x=>x.pid===pid);if(!p)return;const c=el('span','wp'+(p.on?'':' off'));c.innerHTML=avatar(p.av);c.append(el('span',null,p.name));w.append(c)})}
function hostNext(box){if(!S||!S.host)return;const b=el('button','big');b.innerHTML=ic('next');b.setAttribute('aria-label','Next');b.onclick=()=>{SFX.click();sendWs({t:'next'})};box.append(b)}
function renderRes(m,fresh){
 clearInterval(tickT);const box=$('rBox');box.innerHTML='';
 if(plays(m)){const ok=m.my!=null&&m.my===m.c,pts=(m.d||{})[m.you]|0;
  const bd=el('div','badge');bd.style.background=ok?'var(--grn)':'var(--red)';bd.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">${ok?P.check:(m.my==null?P.hourglass:P.x)}</svg>`;
  box.append(bd,el('h2','disp',ok?t('correct'):(m.my==null?t('late'):t('wrong'))));if(ok)box.append(el('div','pts','+'+pts));
  if(fresh){ok?(SFX.ok(),confetti(80)):SFX.bad()}}else if(fresh)SFX.ok();
 if(Array.isArray(m.dist)){const ds=el('div','dist');const mx=Math.max(1,...m.dist);m.dist.forEach((n,i)=>{const d=el('div');d.style.background=['var(--red)','var(--blu)','var(--yel)','var(--grn)'][i];d.innerHTML=shape(i);d.append(el('span',null,String(n|0)));ds.append(d);requestAnimationFrame(()=>requestAnimationFrame(()=>d.style.height=(24+110*(n|0)/mx)+'px'))});box.append(ds)}
 const ca=m.q.a[m.c];if(ca){const b=el('div','an c'+m.c+' ok');b.style.minWidth='min(100%,420px)';b.innerHTML=shape(m.c);b.append(el('span',null,L(ca)));box.append(b)}
 if(m.f&&L(m.f))box.append(el('p','fact',L(m.f)));
 const mu=m.q&&m.q.mu;if(mu&&okPv(mu.pv)){if(mu.cover&&/^https:\/\/[a-z0-9-]+\.dzcdn\.net\//.test(mu.cover)){const im=new Image();im.className='rcover';im.alt='';im.referrerPolicy='no-referrer';im.src=mu.cover;box.insertBefore(im,box.firstChild)}if(fresh)setTimeout(()=>playClip(mu.pv,12),600)}
 const hb=$('rHost');hb.innerHTML='';hostNext(hb);show('sRes',false);
}
function ranked(m){return m.players.filter(p=>p.plays).slice().sort((a,b)=>b.score-a.score)}
function lbRows(m,box,limit=10){
 box.innerHTML='';const r=ranked(m);const top=Math.max(1,...r.map(x=>x.score));
 const row=(p,i)=>{const w=el('div','lr'+(p.pid===m.you?' me':''));w.style.animationDelay=(i*.06)+'s';w.append(el('span','rk',String(i+1)));const a=el('span');a.innerHTML=avatar(p.av);w.append(a,el('span','nm',p.name),el('span','sc',String(p.score)));const br=el('div','lbar');const fi=el('i');br.append(fi);w.append(br);requestAnimationFrame(()=>requestAnimationFrame(()=>fi.style.width=(100*p.score/top)+'%'));return w};
 r.slice(0,limit).forEach((p,i)=>box.append(row(p,i)));const mi=r.findIndex(p=>p.pid===m.you);if(mi>=limit)box.append(row(r[mi],mi));
}
function renderLB(m,fresh){clearInterval(tickT);lbRows(m,$('lbList'));const hb=$('lbHost');hb.innerHTML='';hostNext(hb);if(fresh)SFX.join();show('sLB',false)}
function renderEnd(m,fresh){
 clearInterval(tickT);$('eTitle').textContent=t('winner');const r=ranked(m);const pod=$('ePod');pod.innerHTML='';
 [[1,'p2'],[0,'p1'],[2,'p3']].forEach(([i,c])=>{const p=r[i];if(!p)return;const d=el('div','pod '+c);d.innerHTML=avatar(p.av);d.append(el('span','nm',p.name),el('span','pts',String(p.score)),el('div','blk',String(i+1)));pod.append(d)});
 lbRows(m,$('eList'),20);const hb=$('eHost');hb.innerHTML='';
 const h=el('button','big alt');h.innerHTML=ic('home');h.setAttribute('aria-label','Home');h.onclick=()=>{leave();show('sHome',false)};hb.append(h);
 if(m.host){const a=el('button','big');a.innerHTML=ic('auto')+'<span></span>';a.lastChild.textContent=t('again');a.onclick=()=>sendWs({t:'again'});hb.append(a)}
 if(fresh){SFX.fan();confetti(220)}show('sEnd',false);
}

/* ---------- start ---------- */
$('avRnd').onclick=()=>{AVE.p=AVN.map(n=>Math.floor(Math.random()*n));SFX.go();paintAvEd()};
$('avOk').onclick=()=>{const v=avEncode(AVE.p),f=AVE.done;SFX.ok();show(hist.pop()||'sHome',false);if(f)f(v)};

paintStatic();loadMe();
{const h=location.hash.slice(1).toUpperCase();if(/^[A-Z0-9]{5}$/.test(h)){$('jCode').value=h;history.replaceState(null,'',location.pathname)}}
}
