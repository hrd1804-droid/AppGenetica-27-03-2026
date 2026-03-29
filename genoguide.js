/* ============================================================
   GenoMatrix Pro — genoguide.js
   Motor del Tour Interactivo de Onboarding — "GenoGuide"
   Asistente Contextual Sensible al Estado (State-Aware Help System)
   ============================================================ */

'use strict';

window.GenoGuide = (() => {

  // ─── DEFINICIÓN DEL MAPEO CONTEXTUAL (Route Observer Mapping) ───
  const CONTEXTO_TOUR = {
    'dashboard': [
      {
        selector: '.stats-grid',
        posicion: 'abajo',
        icono: '📊',
        titulo: 'Dashboard de Investigación en Tiempo Real',
        cuerpo: `Estas cuatro tarjetas actúan como tu <strong>panel de control científico</strong>. Reflejan en tiempo real el número de individuos contados, el total de experimentos guardados, el valor χ² del último análisis y el veredicto probabilístico.`
      }
    ],
    'drosophila': [
      {
        selector: '.phenotype-grid',
        posicion: 'derecha',
        icono: '🦟',
        titulo: 'Laboratorio Virtual — Contador Fenotípico',
        cuerpo: `Diseñado para el uso con microscopio estereoscópico. Usa los <strong>atajos de teclado</strong> (teclas 1–8) para incrementar conteos con la mano libre.<br><br>Recuerda el botón de micrófono flotante para dictado de notas en tiempo real.`
      }
    ],
    'estadistica': [
      {
        selector: '.stats-layout',
        posicion: 'arriba',
        icono: '📐',
        titulo: 'Motor Estadístico — Análisis Chi-cuadrado',
        cuerpo: `Implementa la prueba de <strong>bondad de ajuste χ²</strong> según el método de Fischer. Selecciona la proporción mendeliana esperada y la plataforma calcula automáticamente los valores Observados vs. Esperados.`
      }
    ],
    'mapeo3': [
      {
        selector: '.mapeo-cromosoma-card',
        posicion: 'arriba',
        icono: '🗺️',
        titulo: 'Mapeo Cromosómico de Tres Puntos',
        cuerpo: `¡Este es tu mapa de 3 puntos! Analiza frecuencias y recombinaciones.<br><br><strong>Las distancias se actualizan dinámicamente</strong> en <em>centiMorgans</em> según los recombinantes dobles y simples que detectes.`
      }
    ],
    'vialtracker': [
      {
        selector: '#vt-scanner-modal:not(.hidden) #qr-reader, .vt-top-bar button[onclick="VialTracker.escanear()"]',
        posicion: 'abajo',
        icono: '📷',
        titulo: 'Escáner de Stock (Modo Cámara)',
        cuerpo: `<strong>Apunta aquí para escanear el vial y ver su historial de notas de voz</strong>, transferencias y alertas de cuarentena. La vinculación de metadatos es automática.`
      },
      {
        selector: '#vt-modal:not(.hidden) .vt-modal',
        posicion: 'derecha',
        icono: '📦',
        titulo: 'Creación de Nuevos Viales',
        cuerpo: `Al registrar un vial, se calculará su tiempo de caducidad. Si expira el medio (10-14 días), te alertaremos para el trasvase inmediato.`
      }
    ],
    'voznotes': [
      {
        selector: '.voz-recorder-card',
        posicion: 'derecha',
        icono: '🎤',
        titulo: 'Hands-Free Science Log (NLP)',
        cuerpo: `Dictado inteligente. Transcribe tus observaciones al instante.<br><br>Si detecta palabras clave como <em>"Vial 4 contaminado"</em>, ¡modificará el estado del stock automáticamente sin usar el ratón!`
      }
    ],
    'simulator': [
      {
        selector: '.sim-layout',
        posicion: 'derecha',
        icono: '🧬',
        titulo: 'VirtualFly Simulator — Predicción de Cruces',
        cuerpo: `Define genotipos y genera el <em>Cuadro de Punnett</em> multidimensional. Calcula porcentajes fenotípicos y alerta sobre alelos letales homocigotos.`
      }
    ],
    'omnistock': [
      {
        selector: '.omni-grid',
        posicion: 'derecha',
        icono: '📦',
        titulo: 'Inteligencia de Inventario LIMS',
        cuerpo: `Tu stock general es manual para darte libertad total, pero <strong>yo te ayudaré con los tubos Falcon y Tapones</strong> cada vez que crees un QR o inicies un ciclo para ahorrarte tiempo mediante triggers inteligentes.`
      }
    ],
    'publisher': [
      {
        selector: '.pub-layout',
        posicion: 'izquierda',
        icono: '🎓',
        titulo: 'Biblioteca Teórica y GenoPublisher',
        cuerpo: `Genera reportes PDF completos en estilo APA 7ª ed. al instante con tablas de O/E y gráficas construidas en tus sesiones previas.`
      }
    ]
  };

  // Precalcula el 'Tour Completo'
  CONTEXTO_TOUR['completo'] = [
    { selector: null, posicion: 'centro', icono: '🤖', titulo: 'Asistente Contextual Sensible (State-Aware)', cuerpo: `Soy tu <strong>GenoGuide Predictivo</strong>.<br><br>Ahora puedo ofrecerte tutoriales específicos dependiendo de la ventana que visites, o puedes hacer el recorrido clásico. ¡Vamos!` },
    CONTEXTO_TOUR['dashboard'][0],
    CONTEXTO_TOUR['drosophila'][0],
    CONTEXTO_TOUR['mapeo3'][0],
    CONTEXTO_TOUR['vialtracker'][0],
    CONTEXTO_TOUR['voznotes'][0],
    CONTEXTO_TOUR['publisher'][0],
    { selector: null, posicion: 'centro', icono: '🎉', titulo: '¡Tour completado!', cuerpo: `La ciencia del mañana está a un clic. Buena suerte con tus cultivos.` }
  ];

  // ─── ESTADO INTERNO ──────────────────────────────────────
  let pasosActivos = [];
  let pasoActual = 0;
  let activo = false;
  let elementoResaltado = null;
  let animFrame = null;
  let canvasCtx = null;
  let spotlightTarget = { x: 0, y: 0, r: 0 };
  let spotlightCurrent = { x: window.innerWidth / 2, y: window.innerHeight / 2, r: 0 };

  // ─── RASTREADOR DE RUTA E INICIO ─────────────────────────
  function iniciar(forzarCompleto = false) {
    if (activo) return;
    
    // Obtener vista actual (Route Observer lógico)
    const moduloActivo = forzarCompleto ? 'completo' : obtenerModuloActivo() || 'dashboard';
    pasosActivos = CONTEXTO_TOUR[moduloActivo] || CONTEXTO_TOUR['dashboard'];
    
    // Detección de elementos dinámicos (modales) para reordenar o filtrar si aplica
    if (!forzarCompleto && moduloActivo === 'vialtracker') {
      const modalNuevoAbierto = !document.getElementById('vt-modal').classList.contains('hidden');
      const modalScanAbierto = !document.getElementById('vt-scanner-modal').classList.contains('hidden');
      
      if (modalNuevoAbierto) pasosActivos = [CONTEXTO_TOUR['vialtracker'][1]];
      else if (modalScanAbierto) pasosActivos = [CONTEXTO_TOUR['vialtracker'][0]];
      else pasosActivos = CONTEXTO_TOUR['vialtracker']; // todos
    }
    
    if(pasosActivos.length === 0) return;

    activo = true;
    pasoActual = 0;

    ajustarCanvas();
    window.addEventListener('resize', ajustarCanvas);
    window.addEventListener('keydown', onKeydown);

    canvas().classList.add('gg-active');
    
    // Inject "Ver Tour Completo" button into tooltip if not already there
    asegurarBotonTourCompleto();

    startAnimLoop();
    mostrarPaso(0);

    if (typeof registrarActividad === 'function')
      registrarActividad(`Asistente Contextual invocado [Ctx: ${moduloActivo}].`, 'info');
  }

  function obtenerModuloActivo() {
    // Buscamos cuál <section class="module"> no tiene .hidden
    const activeSec = document.querySelector('section.module:not(.hidden)');
    if (activeSec) {
      return activeSec.id.replace('module-', '');
    }
    return null;
  }

  // ─── REFERENCIAS DOM ─────────────────────────────────────
  const canvas  = () => document.getElementById('gg-spotlight-canvas');
  const tooltip = () => document.getElementById('gg-tooltip');

  function asegurarBotonTourCompleto() {
    const footer = document.querySelector('.gg-tooltip-footer');
    if (!document.getElementById('gg-btn-full')) {
      const btn = document.createElement('button');
      btn.className = 'gg-btn-full btn-secondary';
      btn.id = 'gg-btn-full';
      btn.style.marginLeft = 'auto';
      btn.style.marginRight = 'auto';
      btn.style.fontSize = '12px';
      btn.style.padding = '4px 8px';
      btn.innerText = '🗺️ Ver Tour Completo';
      btn.onclick = () => { salir(); setTimeout(() => iniciar(true), 150); };
      // Insértalo antes de "Atrás"
      footer.insertBefore(btn, document.getElementById('gg-btn-back'));
    }
  }

  // ─── NAVEGAR PASOS ───────────────────────────────────────
  function siguiente() { if (pasoActual < pasosActivos.length - 1) { pasoActual++; mostrarPaso(pasoActual); } }
  function anterior() { if (pasoActual > 0) { pasoActual--; mostrarPaso(pasoActual); } }

  function salir() {
    activo = false;
    cancelAnimationFrame(animFrame);
    window.removeEventListener('resize', ajustarCanvas);
    window.removeEventListener('keydown', onKeydown);

    const cv = canvas();
    cv.classList.remove('gg-active');
    if(canvasCtx) canvasCtx.clearRect(0, 0, cv.width, cv.height);

    const tt = tooltip();
    tt.className = 'gg-tooltip';
    tt.style.display = 'none';

    quitarResaltado();
    if (typeof registrarActividad === 'function') registrarActividad('GenoGuide cerrado.', 'info');
  }

  // ─── MOSTRAR UN PASO ─────────────────────────────────────
  function mostrarPaso(idx) {
    const paso = pasosActivos[idx];
    const total = pasosActivos.length;

    quitarResaltado();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById('gg-step-badge').textContent = `Paso ${idx + 1} / ${total}`;
        document.getElementById('gg-icon').textContent = paso.icono;
        document.getElementById('gg-title').textContent = paso.titulo;
        document.getElementById('gg-body').innerHTML = paso.cuerpo;
        document.getElementById('gg-progress-fill').style.width = `${((idx + 1) / total) * 100}%`;

        const btnBack = document.getElementById('gg-btn-back');
        const btnNext = document.getElementById('gg-btn-next');
        const btnFin  = document.getElementById('gg-btn-fin');
        const esUltimo = idx === total - 1;
        
        btnBack.disabled = idx === 0;
        btnBack.style.display = idx === 0 ? 'none' : 'inline-flex';
        btnNext.style.display = esUltimo ? 'none' : 'inline-flex';
        btnFin.style.display  = esUltimo ? 'inline-flex' : 'none';

        // Intentar seleccionar el/los elemento(s)
        let rect = null;
        if (paso.selector) {
          // Si el selector usa múltiple coincidencia (coma), el querySelector pilla el primero válido y VISIBLE
          const elements = document.querySelectorAll(paso.selector);
          for (const el of elements) {
            if (el.offsetWidth > 0 && el.offsetHeight > 0) {
              el.classList.add('gg-highlighted');
              elementoResaltado = el;
              rect = el.getBoundingClientRect();
              break;
            }
          }
        }

        // Posicionar spotlight
        if (rect) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const radio = Math.max(rect.width, rect.height) * 0.62 + 40;
          spotlightTarget = { x: cx, y: cy, r: radio };
        } else {
          spotlightTarget = { x: window.innerWidth / 2, y: window.innerHeight / 2, r: 220 };
        }

        const tt = tooltip();
        tt.style.display = 'none';
        
        // Animación suave fade-in en el tooltip
        tt.className = 'gg-tooltip';
        
        posicionarTooltip(tt, rect, paso.posicion);
        
        void tt.offsetWidth; // forzar reflow
        
        tt.style.display = ''; 
        tt.className = 'gg-tooltip gg-visible';
      });
    });
  }

  // ─── POSICIONAMIENTO DEL TOOLTIP ─────────────────────────
  function posicionarTooltip(tt, rect, posicion) {
    const W = window.innerWidth, H = window.innerHeight;
    const TW = 392, TH = 340;
    const margin = 20;

    let top, left;
    if (!rect || posicion === 'centro') {
      top = H / 2 - TH / 2;
      left = W / 2 - TW / 2;
    } else {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      switch (posicion) {
        case 'abajo': top = rect.bottom + 24; left = clamp(cx - TW/2, margin, W - TW - margin); break;
        case 'arriba': top = rect.top - TH - 24; left = clamp(cx - TW/2, margin, W - TW - margin); break;
        case 'derecha': top = clamp(cy - TH/2, margin, H - TH - margin); left = rect.right + 24; break;
        case 'izquierda': top = clamp(cy - TH/2, margin, H - TH - margin); left = rect.left - TW - 24; break;
        default: top = rect.bottom + 24; left = clamp(cx - TW/2, margin, W - TW - margin);
      }
      if (top + TH > H - margin) top = H - TH - margin;
      if (top < margin) top = margin;
      if (left + TW > W - margin) left = W - TW - margin;
      if (left < margin) left = margin;
    }
    tt.style.top  = `${Math.round(top)}px`;
    tt.style.left = `${Math.round(left)}px`;
  }

  // ─── LOOP DE ANIMACIÓN DEL SPOTLIGHT ─────────────────────
  function startAnimLoop() {
    const cv = canvas();
    canvasCtx = cv.getContext('2d');
    spotlightCurrent = { ...spotlightTarget };

    function loop() {
      if (!activo) return;
      animFrame = requestAnimationFrame(loop);
      const SPEED = 0.15;
      spotlightCurrent.x += (spotlightTarget.x - spotlightCurrent.x) * SPEED;
      spotlightCurrent.y += (spotlightTarget.y - spotlightCurrent.y) * SPEED;
      spotlightCurrent.r += (spotlightTarget.r - spotlightCurrent.r) * SPEED;
      dibujarSpotlight(canvasCtx, cv.width, cv.height, spotlightCurrent);
    }
    loop();
  }

  function dibujarSpotlight(ctx, W, H, spot) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 20, 0.82)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'destination-out';
    const grad = ctx.createRadialGradient(spot.x, spot.y, spot.r * 0.55, spot.x, spot.y, spot.r);
    grad.addColorStop(0,   'rgba(0,0,0,0.98)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(99,120,255,0.5)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(99,120,255,0.8)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ─── UTILIDADES ──────────────────────────────────────────
  function ajustarCanvas() { const cv = canvas(); cv.width = window.innerWidth; cv.height = window.innerHeight; }
  function quitarResaltado() { if (elementoResaltado) { elementoResaltado.classList.remove('gg-highlighted'); elementoResaltado = null; } }
  function onKeydown(e) {
    if (!activo) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); siguiente(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); anterior(); }
    if (e.key === 'Escape') { e.preventDefault(); salir(); }
  }
  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

  function mostrarHintInteractivo(titulo, cuerpo, targetEl) {
    quitarResaltado();
    if(targetEl) {
       targetEl.classList.add('gg-highlighted');
       elementoResaltado = targetEl;
    }
    
    // Draw an ad-hoc modal-like tooltip
    const tt = tooltip();
    document.getElementById('gg-step-badge').textContent = '💡 ALERTA GENOGUIDE';
    document.getElementById('gg-icon').textContent = '🤖';
    document.getElementById('gg-title').textContent = titulo;
    document.getElementById('gg-body').innerHTML = cuerpo;
    
    document.getElementById('gg-btn-back').style.display = 'none';
    document.getElementById('gg-btn-next').style.display = 'none';
    document.getElementById('gg-btn-fin').style.display = 'inline-flex';
    document.getElementById('gg-progress-fill').style.width = '100%';

    tt.className = 'gg-tooltip gg-visible';
    posicionarTooltip(tt, targetEl ? targetEl.getBoundingClientRect() : null, 'centro');
    tt.style.display = '';
    
    if (typeof registrarActividad === 'function') registrarActividad(`💡 GenoGuide Proactivo: ${titulo}`, 'info');
  }

  // API pública
  return { iniciar, siguiente, anterior, salir, mostrarHintInteractivo };

})();
