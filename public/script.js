/* =====================================================================
   TRIVIA DEV · CLASIFICATORIA + FINAL
   Sincronización en tiempo real con Socket.IO
   + Broadcast de toasts
   + Pantalla de espera automática en ?viewer
   + Selector de grupos por botones
   + Botón “−1” para corregir puntajes
===================================================================== */

/* ---------- Endpoints ---------- */
const URL_PREGUNTAS_INICIAL = 'preguntas.json';
const URL_PREGUNTAS_FINAL   = 'preguntas_final.json';

/* ---------- Constantes ---------- */
const MAX_GRUPOS  = 20;
const PUNTOS_META = 5;
const CONFETTI_COLORS = [
  '#ff595e','#ffca3a','#8ac926','#1982c4','#6a4c93',
  '#ff9f1c','#2ec4b6','#e71d36','#ffc6ff','#bde0fe'
];

/* ---------- Helpers ---------- */
const clamp  = (n,min,max)=>Math.min(Math.max(n,min),max);
const choice = a=>a[Math.floor(Math.random()*a.length)];
const rand   = (min,max)=>Math.random()*(max-min)+min;
const $      = id=>document.getElementById(id);
const shuffle= a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a;};

/* ---------- Toast ---------- */
function showToast(msg, type='info', broadcast=false){
  const wrap=$('toast-wrapper');
  const el=document.createElement('div');
  el.className=`toast ${type}`; el.textContent=msg;
  wrap.appendChild(el); setTimeout(()=>el.remove(),4000);
  if(broadcast && socketReady) socket.emit('toast',{msg,type});
}

/* ====================== DOM refs ====================== */
const numGrupos    = $('numGrupos');
const nombresBox   = $('nombresGruposContainer');
const cfgBox       = $('configContainer');
const gameBox      = $('gameContainer');
const preguntaEl   = $('pregunta');
const opcionesEl   = $('opciones');
const gruposEl     = $('grupos');
const finalistasEl = $('finalistas');
const nextBtn      = document.querySelector('.boton-siguiente');
const campeonBox   = $('campeon');
const campeonName  = $('campeonNombre');
const canvas       = $('confettiCanvas');
const ctx          = canvas.getContext('2d');
const waitEl       = $('waitingScreen');
const grupoBtnsBox = $('grupoButtons');          // contenedor de botones de grupo

/* =================== Viewer / Host =================== */
const viewerMode = new URLSearchParams(location.search).has('viewer');
if(viewerMode){
  cfgBox.style.display='none';
  waitEl.classList.remove('hidden');
}
let isHost=false;                                 // será true en el dispositivo que inicia

/* ==================== WebSocket ====================== */
let socket, socketReady=false;
try{ socket=io(); socketReady=true; }catch{ console.warn('Socket.IO no disponible'); }

/* Relay de toasts */
if(socketReady) socket.on('toast', ({msg,type})=>showToast(msg,type));

/* Wrappers de estado */
const emitUpdate = p=>socketReady&&socket.emit('update',p);
const emitReset  = p=>socketReady&&socket.emit('reset', p);

/* =================== Estado global =================== */
let grupos=[], preguntas={}, pool=[], idx=0;
let grupoActual=null;
let preguntaAct=null, finalistas=JSON.parse(localStorage.getItem('finalistas')||'[]');
let esFinal=false, ganador=null, confettiRun=false;

/* =====================================================================
   SINCRONIZACIÓN – recibe estado
===================================================================== */
if (socketReady) {
  socket.on('state', async s => {
    Object.entries(s.puntos).forEach(([g, p]) => localStorage.setItem(g, p));
    finalistas = [...s.finalistas];
    esFinal    = s.esFinal;
    ganador    = s.ganador;
    preguntaAct = s.pregunta || preguntaAct;

    if (Object.keys(s.puntos).length) {
      grupos = Object.keys(s.puntos);
      grupoActual = grupos[0];
      cfgBox.style.display = 'none';
      gameBox.style.display = 'block';
      if (viewerMode) waitEl.classList.add('hidden');

      if (!Object.keys(preguntas).length) {
        const url = s.esFinal ? URL_PREGUNTAS_FINAL : URL_PREGUNTAS_INICIAL;
        await loadJSON(url);
      }
      buildUI();
    }

    renderScores();
    renderFinalistas();
    if (s.pregunta) showQuestion(s.pregunta);

    /* ---------- ganador ---------- */
    if (ganador) {
      campeonName.textContent = ganador;
      campeonBox.style.display = 'block';

      /* 🔥 aquí la línea nueva */
      if (!confettiRun) playConfetti();    // también en viewers

      nextBtn.disabled = true;             // (en viewers el botón ya está oculto)
    }
  });
}


/* =====================================================================
   CONFIGURACIÓN DE GRUPOS  (solo host)
===================================================================== */
function mostrarCamposNombres(){
  const n=clamp(+numGrupos.value,1,MAX_GRUPOS);
  nombresBox.innerHTML='';
  for(let i=1;i<=n;i++)
    nombresBox.insertAdjacentHTML('beforeend',
      `<input id="grupo-nombre-${i}" placeholder="Nombre del Grupo ${i}" />`);
}

async function configurarGrupos(){
  const n=clamp(+numGrupos.value,1,MAX_GRUPOS);
  grupos=[];
  for(let i=1;i<=n;i++){
    const v=$(`grupo-nombre-${i}`).value.trim();
    if(!v) return showToast(`Falta el nombre del Grupo ${i}`,'error');
    grupos.push(v);
  }

  isHost=true;
  grupoActual=grupos[0];
  finalistas=[]; ganador=null; esFinal=false; preguntaAct=null;
  localStorage.removeItem('finalistas');
  grupos.forEach(g=>localStorage.setItem(g,0));

  cfgBox.style.display='none';
  gameBox.style.display='block';
  campeonBox.style.display='none';
  nextBtn.disabled=false;
  if(viewerMode) waitEl.classList.add('hidden');

  await loadJSON(URL_PREGUNTAS_INICIAL);
  buildUI();
  nextQuestion();

  emitUpdate({
    puntos:Object.fromEntries(grupos.map(g=>[g,0])),
    finalistas, esFinal, ganador, pregunta:null
  });
}

/* ---------------- seleccionar grupo ---------------- */
function selectGroup(g){
  grupoActual=g;
  document.querySelectorAll('.grupo-btn')
          .forEach(b=>b.classList.toggle('selected', b.textContent===g));
}

/* =====================================================================
   CARGA DE PREGUNTAS
===================================================================== */
async function loadJSON(u){
  const r=await fetch(u);
  if(!r.ok) throw new Error('Error cargando '+u);
  preguntas=await r.json();
}

/* =====================================================================
   CONSTRUIR UI
===================================================================== */
function buildUI(){
  /* Botones de grupo */
  grupoBtnsBox.innerHTML='';
  grupos.forEach(g=>{
    const btn=document.createElement('button');
    btn.textContent=g;
    btn.className='grupo-btn'+(g===grupoActual?' selected':'');
    if(!viewerMode) btn.onclick=()=>selectGroup(g);          // viewers no cambian
    grupoBtnsBox.appendChild(btn);
  });

  finalistasEl.style.display=esFinal?'none':'flex';

  pool=[]; Object.values(preguntas).forEach(arr=>pool.push(...arr));
  shuffle(pool); idx=0;

  renderScores(); renderFinalistas();
  if(preguntaAct) showQuestion(preguntaAct);

  if(viewerMode){
    nextBtn.style.display='none';
    opcionesEl.style.pointerEvents='none';
    grupoBtnsBox.style.pointerEvents='none';
  }
}

/* =====================================================================
   PREGUNTAS / RESPUESTAS
===================================================================== */
function nextQuestion(){
  if(!isHost) return;
  if(idx>=pool.length){ showToast('🏁 Fin de preguntas','info',true); return; }
  const q=pool[idx++]; q.opciones=shuffle([...q.opciones]);
  showQuestion(q);
  emitUpdate({pregunta:q});
}

function showQuestion(p){
  preguntaAct=p;
  preguntaEl.textContent=p.pregunta;
  opcionesEl.innerHTML='';
  p.opciones.forEach(op=>{
    const b=document.createElement('button');
    b.textContent=op; b.onclick=()=>checkAnswer(op);
    opcionesEl.appendChild(b);
  });
}

/* ---------- restar punto ---------- */
function restarPunto(grupo){
  if(!isHost) return;                          // viewers no modifican
  const actual=+localStorage.getItem(grupo)||0;
  if(actual===0) return showToast('Ese grupo ya está en 0 pts','error');
  localStorage.setItem(grupo,actual-1);
  renderScores();
  emitUpdate({
    puntos:Object.fromEntries(grupos.map(g=>[g,+localStorage.getItem(g)])),
    finalistas, esFinal, ganador
  });
  showToast(`−1 punto para ${grupo}`,'info',true);
}

/* ---------- comprobar respuesta ---------- */
function checkAnswer(r){
  if(!grupoActual) return showToast('Selecciona un grupo','error');
  const ok=r===preguntaAct.respuesta;
  showToast(ok?'¡Correcto!':`Incorrecto: ${preguntaAct.respuesta}`, ok?'success':'error', isHost);
  if(!ok) return;

  const nuevo=(+localStorage.getItem(grupoActual)||0)+1;
  localStorage.setItem(grupoActual,nuevo);
  if(!esFinal) classify(grupoActual,nuevo);
  else if(!ganador && nuevo>=PUNTOS_META) win(grupoActual);

  renderScores();
  emitUpdate({
    puntos:Object.fromEntries(grupos.map(g=>[g,+localStorage.getItem(g)])),
    finalistas, esFinal, ganador
  });
}

/* ---------------- Clasificación y Final ---------------- */
function classify(g,pts){
  if(pts>=PUNTOS_META && !finalistas.includes(g)){
    finalistas.push(g);
    localStorage.setItem('finalistas',JSON.stringify(finalistas));
    renderFinalistas();
    showToast(`🎉 ${g} a la final`,'success',isHost);
    if(finalistas.length===2) startFinal();
  }
}
async function startFinal(){
  esFinal=true;
  showToast(`🏁 Final: ${finalistas.join(' vs ')}`,'info',isHost);
  grupos=[...finalistas]; grupos.forEach(g=>localStorage.setItem(g,0));
  grupoActual=grupos[0];
  ganador=null; finalistas=[]; localStorage.removeItem('finalistas');

  await loadJSON(URL_PREGUNTAS_FINAL);
  buildUI(); if(isHost) nextQuestion();

  emitUpdate({
    puntos:Object.fromEntries(grupos.map(g=>[g,0])),
    finalistas, esFinal, ganador, pregunta:null
  });
}

/* ---------------- Ganador ---------------- */
function win(g){
  ganador=g; campeonName.textContent=g; campeonBox.style.display='block';
  playConfetti();
  showToast(`🏆 ¡${g} gana!`,'success',true);
  opcionesEl.innerHTML=''; nextBtn.disabled=true;
  emitUpdate({ganador});
}

/* =====================================================================
   CONFETI  (sin cambios originales)
===================================================================== */
function playConfetti(){
  if (confettiRun) return;      // evita que se dispare dos veces
  confettiRun = true;

  /* Ajusta el canvas al tamaño de la ventana y a la densidad de píxeles */
  function resize(){
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = innerWidth  * dpr;
    canvas.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
  }
  resize();
  addEventListener('resize', resize);

  /* Parámetros */
  const GR      = 0.35;      // gravedad
  const DRAG    = 0.998;     // fricción aire
  const SHAPES  = ['rect','circle','stream'];
  const parts   = [];

  /* Generador de partículas */
  const spawn = (x, y, vx, vy) => {
    const sh  = choice(SHAPES);
    const sz  = sh === 'stream' ? rand(10,18) : rand(4,8);
    parts.push({
      x,y,vx,vy,sh,sz,
      rot: rand(0,6.28),
      vr : rand(-.1,.1),
      life: rand(2500,4000)
    });
  };

  /* Explosiones radiales */
  [0, 1200, 2400].forEach((delay,i)=>{
    setTimeout(()=>{
      const L = i % 2 === 0;          // alterna lado izquierdo / derecho
      for(let j=0;j<120;j++){
        const x = L ? 20 : innerWidth-20;
        const y = innerHeight-20;
        const a = (L ? rand(-110,-70) : rand(-110,-70)+180)*Math.PI/180;
        const s = rand(6,12);
        spawn(x,y,Math.cos(a)*s,Math.sin(a)*s);
      }
    },delay);
  });

  /* Lluvia continua 10 s */
  const rainEnd = performance.now() + 10000;
  (function rain(){
    if (performance.now() < rainEnd){
      for(let i=0;i<6;i++) spawn(rand(0,innerWidth), -10, rand(-1,1), rand(3,6));
      setTimeout(rain, 80);
    }
  })();

  /* Animación principal */
  let prev = performance.now();
  (function anim(t){
    const dt = t - prev; prev = t;
    ctx.clearRect(0,0,innerWidth,innerHeight);

    parts.forEach((p,i)=>{
      /* Física básica */
      p.vy += GR * dt/16;
      p.vx *= DRAG; p.vy *= DRAG;
      p.x  += p.vx * dt/16;
      p.y  += p.vy * dt/16;
      p.rot+= p.vr * dt/16;
      p.life-= dt;

      /* Dibujo */
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = choice(CONFETTI_COLORS);
      if (p.sh==='rect')   ctx.fillRect(-p.sz/2,-p.sz/2,p.sz,p.sz);
      if (p.sh==='circle'){ctx.beginPath();ctx.arc(0,0,p.sz/2,0,6.28);ctx.fill();}
      if (p.sh==='stream') ctx.fillRect(-p.sz/8,-p.sz/2,p.sz/4,p.sz);
      ctx.restore();

      /* Retirar partículas muertas o fuera de pantalla */
      if (p.y > innerHeight + 40 || p.life <= 0) parts.splice(i,1);
    });

    /* Seguir mientras haya partículas o lluvia activa */
    if (parts.length || performance.now() < rainEnd + 3000){
      requestAnimationFrame(anim);
    }else{
      ctx.clearRect(0,0,innerWidth,innerHeight);
      confettiRun = false;
    }
  })(performance.now());
}
/* =====================================================================
   REINICIO
===================================================================== */
function reiniciarPuntajes(){
  if(!confirm('¿Seguro de reiniciar?'))return;
  grupos.forEach(g=>localStorage.setItem(g,0));
  finalistas=[]; ganador=null; esFinal=false; preguntaAct=null;
  localStorage.removeItem('finalistas');
  campeonBox.style.display='none'; nextBtn.disabled=false;
  ctx.clearRect(0,0,canvas.width,canvas.height); confettiRun=false;
  renderScores(); renderFinalistas();
  showToast('¡Reiniciado!','info',true);
  emitReset({puntos:{},finalistas:[],esFinal:false,ganador:null,pregunta:null});
}

/* =====================================================================
   RENDERIZADORES
===================================================================== */
function renderScores(){
  gruposEl.innerHTML='';
  grupos.forEach(g=>{
    const pts=+localStorage.getItem(g)||0;
    const cls=!esFinal&&finalistas.includes(g)?'finalista-card':'';
    gruposEl.insertAdjacentHTML('beforeend',
      `<div class="grupo-card ${cls}">
         <h3>${g}</h3>
         <div class="puntos">${pts} pts</div>
         ${isHost ? `<button class="restar" onclick="restarPunto('${g}')">−1</button>` : ''}
       </div>`);
  });
}
function renderFinalistas(){
  finalistasEl.innerHTML='';
  finalistas.forEach(g=>{
    finalistasEl.insertAdjacentHTML('beforeend',
      `<div class="grupo-card finalista-card"><h3>${g}</h3></div>`);
  });
}

/* =====================================================================
   EXPONER BOTONES
===================================================================== */
window.mostrarCamposNombres=mostrarCamposNombres;
window.configurarGrupos   =configurarGrupos;
window.siguientePregunta  =nextQuestion;
window.reiniciarPuntajes  =reiniciarPuntajes;
