
// ═══════════════════════════════════════════════════════════
// MÓDULO: MAPEO CROMOSÓMICO DE TRES PUNTOS
// Skill: motor-genetico-pedigri — Análisis de ligamiento complejo
// Retrocruce trihíbrido de Drosophila melanogaster
// ═══════════════════════════════════════════════════════════

const MAPEO_STATE = { clases: [], resultado: null, historial: [] };

const GENOTIPOS_BASE = [
  { gen: 'ABC', fenotipo: 'Silvestre (A B C)' },
  { gen: 'ABc', fenotipo: 'A B c' },
  { gen: 'AbC', fenotipo: 'A b C' },
  { gen: 'Abc', fenotipo: 'A b c' },
  { gen: 'aBC', fenotipo: 'a B C' },
  { gen: 'aBc', fenotipo: 'a B c' },
  { gen: 'abC', fenotipo: 'a b C' },
  { gen: 'abc', fenotipo: 'a b c' },
];

function initMapeo3Tabla() {
  const tbody = document.getElementById('mapeo3-tbody');
  if (!tbody || tbody.children.length > 0) { renderizarHistorialMapeo(); return; }
  tbody.innerHTML = GENOTIPOS_BASE.map((g, i) => `
    <tr>
      <td style="color:var(--text-secondary);font-size:12px;">${i + 1}</td>
      <td class="genotipo-cell">${g.gen}</td>
      <td style="font-size:13px;">${g.fenotipo}</td>
      <td><input type="number" id="m3-conteo-${i}" value="0" min="0" style="width:90px;" /></td>
    </tr>`).join('');
  try {
    const saved = localStorage.getItem('genomx_mapeos');
    if (saved) MAPEO_STATE.historial = JSON.parse(saved);
  } catch(e) {}
  renderizarHistorialMapeo();
  limpiarCromosoma();
}

function cargarEjemploMapeo() {
  const vals = [440, 89, 93, 3, 5, 95, 85, 410];
  vals.forEach((v, i) => { const el = document.getElementById(`m3-conteo-${i}`); if (el) el.value = v; });
  document.getElementById('m3-genA').value = 'vg (vestigial)';
  document.getElementById('m3-genB').value = 'b (black)';
  document.getElementById('m3-genC').value = 'cn (cinnabar)';
  if (typeof registrarActividad === 'function') registrarActividad('Ejemplo clásico cargado (vg · b · cn)', 'info');
}

function limpiarMapeo() {
  for (let i = 0; i < 8; i++) { const el = document.getElementById(`m3-conteo-${i}`); if (el) el.value = 0; }
  document.getElementById('mapeo3-clasificacion').innerHTML =
    '<h3>Clasificación Automática de Clases</h3><div class="clasificacion-placeholder"><span>🧬</span><p>Ingresa los conteos y pulsa "Calcular Mapa"</p></div>';
  document.getElementById('mapeo3-resultados').innerHTML =
    '<p style="color:var(--text-secondary);font-size:13px;">Los resultados aparecerán aquí tras el cálculo.</p>';
  const ibox = document.getElementById('mapeo3-interferencia');
  if (ibox) ibox.classList.add('hidden');
  limpiarCromosoma();
}

// Motor principal — Skill: motor-genetico-pedigri
function calcularMapeo3Puntos() {
  const clases = GENOTIPOS_BASE.map((g, i) => ({
    gen: g.gen, fenotipo: g.fenotipo,
    n: parseInt(document.getElementById(`m3-conteo-${i}`)?.value || 0),
  }));
  const total = clases.reduce((s, c) => s + c.n, 0);
  if (total < 10) { alert('Ingresa al menos 10 individuos.'); return; }

  const gA = document.getElementById('m3-genA').value.trim() || 'A';
  const gB = document.getElementById('m3-genB').value.trim() || 'B';
  const gC = document.getElementById('m3-genC').value.trim() || 'C';

  // Ordenar: P = 2 mayores, DCO = 2 menores, SCO = 4 medias
  const ord = [...clases].sort((a, b) => b.n - a.n);
  const parentales = [ord[0], ord[1]];
  const dco        = [ord[6], ord[7]];
  const sco        = ord.slice(2, 6);

  // Determinar gen central de forma rigurosa comparando los alelos literales de P1 vs DCO1
  const pG   = parentales[0].gen;
  const dcoG = dco[0].gen;
  const diff = [0, 1, 2].filter(i => pG[i] !== dcoG[i]);
  const genes = [gA, gB, gC];
  
  let centralIdx = 1;
  if (diff.length === 1) centralIdx = diff[0];
  else if (diff.length === 2) centralIdx = [0, 1, 2].find(x => !diff.includes(x)) ?? 1;

  const genCentral = genes[centralIdx];
  const laterales  = [0, 1, 2].filter(i => i !== centralIdx);
  const idxIzq = laterales[0];
  const idxDer = laterales[1];
  const genIzq = genes[idxIzq];
  const genDer = genes[idxDer];

  // Clasificar SCO en Región 1 o Región 2 según recombinación entre Izquierdo y Central
  const sco1 = [];
  const sco2 = [];
  
  sco.forEach(s => {
    const izqIgualP1 = s.gen[idxIzq] === pG[idxIzq];
    const centroIgualP1 = s.gen[centralIdx] === pG[centralIdx];
    // Si la relación Izq-Centro se rompió respecto al Parental, es SCO en la Región 1
    if (izqIgualP1 !== centroIgualP1) {
      sco1.push(s);
    } else {
      sco2.push(s); // Sino, la recombinación debe ser en la Región 2 (Centro-Der)
    }
  });

  const nSCO1 = sco1.reduce((s,c) => s + c.n, 0);
  const nSCO2 = sco2.reduce((s,c) => s + c.n, 0);
  const nDCO  = dco.reduce((s,c) => s + c.n, 0);
  const nP    = parentales.reduce((s,c) => s + c.n, 0);

  // Distancias cM
  const d1 = ((nSCO1 + nDCO) / total) * 100;
  const d2 = ((nSCO2 + nDCO) / total) * 100;

  // Coeficiente de Coincidencia e Interferencia
  const dcoEsp = (d1 / 100) * (d2 / 100) * total;
  const C = dcoEsp > 0 ? nDCO / dcoEsp : 0;
  const I = 1 - C;

  const resultado = {
    total, nP, nSCO1, nSCO2, nDCO,
    parentales, dco, sco1, sco2,
    d1: d1.toFixed(2), d2: d2.toFixed(2),
    C: C.toFixed(4), I: I.toFixed(4),
    ordenReal: [genIzq, genCentral, genDer],
    gA, gB, gC,
    fecha: new Date().toLocaleDateString('es-ES'),
    hora: new Date().toLocaleTimeString('es-ES'),
  };

  MAPEO_STATE.resultado = resultado;
  mostrarClasificacion(resultado);
  mostrarResultadosMapeo(resultado);
  dibujarCromosoma(resultado);
  mostrarInterferencia(resultado);
  guardarMapeoEnHistorial(resultado);
  if (typeof registrarActividad === 'function') {
    registrarActividad(
      `Mapa genético: ${genIzq}──${d1.toFixed(1)}cM──${genCentral}──${d2.toFixed(1)}cM──${genDer}`, 'success');
  }
}

function mostrarClasificacion(r) {
  document.getElementById('mapeo3-clasificacion').innerHTML = `
    <h3>Clasificación Automática de Clases</h3>
    <div class="clasi-grid">
      <div class="clasi-item p-card">
        <label>🔵 Parentales (P)</label>
        <div class="clasi-val">${r.parentales.map(c=>c.gen).join(' / ')}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">N = ${r.nP} (${((r.nP/r.total)*100).toFixed(1)}%)</div>
      </div>
      <div class="clasi-item s1-card">
        <label>🟢 SCO Región 1</label>
        <div class="clasi-val">${r.sco1.map(c=>c.gen).join(' / ')}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">N = ${r.nSCO1} (${((r.nSCO1/r.total)*100).toFixed(1)}%)</div>
      </div>
      <div class="clasi-item s2-card">
        <label>🟠 SCO Región 2</label>
        <div class="clasi-val">${r.sco2.map(c=>c.gen).join(' / ')}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">N = ${r.nSCO2} (${((r.nSCO2/r.total)*100).toFixed(1)}%)</div>
      </div>
      <div class="clasi-item d-card">
        <label>🔴 Dobles Recombinantes (DCO)</label>
        <div class="clasi-val">${r.dco.map(c=>c.gen).join(' / ')}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">N = ${r.nDCO} (${((r.nDCO/r.total)*100).toFixed(1)}%)</div>
      </div>
    </div>
    <div style="margin-top:14px;font-size:12px;color:var(--text-secondary);">
      <strong style="color:var(--accent-blue);">Gen central detectado:</strong>
      <span style="font-family:var(--font-mono);color:var(--accent-blue);font-size:14px;margin-left:8px;">${r.ordenReal[1]}</span>
    </div>`;
}

function mostrarResultadosMapeo(r) {
  document.getElementById('mapeo3-resultados').innerHTML = `
    <div class="orden-visual">
      <div class="orden-gen">${r.ordenReal[0]}</div>
      <span class="orden-dist">──${r.d1} cM──</span>
      <div class="orden-gen">${r.ordenReal[1]}</div>
      <span class="orden-dist">──${r.d2} cM──</span>
      <div class="orden-gen">${r.ordenReal[2]}</div>
    </div>
    <div class="resultados-grid">
      <div class="res-card blue"><label>Distancia (${r.ordenReal[0]} – ${r.ordenReal[1]})</label><strong>${r.d1} cM</strong></div>
      <div class="res-card green"><label>Distancia (${r.ordenReal[1]} – ${r.ordenReal[2]})</label><strong>${r.d2} cM</strong></div>
      <div class="res-card orange"><label>Coef. Coincidencia (C)</label><strong>${r.C}</strong></div>
      <div class="res-card purple"><label>Interferencia (I)</label><strong>${r.I}</strong></div>
    </div>
    <table class="chi-table" style="margin-top:8px;">
      <thead><tr><th>Clase</th><th>Genotipos</th><th>N obs.</th><th>Frecuencia</th></tr></thead>
      <tbody>
        <tr><td><span class="clase-badge parental">Parental</span></td>
            <td style="font-family:var(--font-mono);">${r.parentales.map(c=>c.gen).join(' / ')}</td>
            <td>${r.nP}</td><td>${((r.nP/r.total)*100).toFixed(2)}%</td></tr>
        <tr><td><span class="clase-badge sco1">SCO Reg.1</span></td>
            <td style="font-family:var(--font-mono);">${r.sco1.map(c=>c.gen).join(' / ')}</td>
            <td>${r.nSCO1}</td><td>${((r.nSCO1/r.total)*100).toFixed(2)}%</td></tr>
        <tr><td><span class="clase-badge sco2">SCO Reg.2</span></td>
            <td style="font-family:var(--font-mono);">${r.sco2.map(c=>c.gen).join(' / ')}</td>
            <td>${r.nSCO2}</td><td>${((r.nSCO2/r.total)*100).toFixed(2)}%</td></tr>
        <tr><td><span class="clase-badge dco">DCO</span></td>
            <td style="font-family:var(--font-mono);">${r.dco.map(c=>c.gen).join(' / ')}</td>
            <td>${r.nDCO}</td><td>${((r.nDCO/r.total)*100).toFixed(2)}%</td></tr>
        <tr style="font-weight:700;"><td colspan="2">TOTAL</td><td>${r.total}</td><td>100%</td></tr>
      </tbody>
    </table>`;
}

function dibujarCromosoma(r) {
  const canvas = document.getElementById('cromosomCanvas');
  if (!canvas) return;
  canvas.width = canvas.offsetWidth || 860;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;

  if (MAPEO_STATE.reverseTruth) {
     const H = 220;
     canvas.height = H;
     ctx.clearRect(0, 0, W, H);
     
     const tD1 = parseFloat(MAPEO_STATE.reverseTruth.d1);
     const tD2 = parseFloat(MAPEO_STATE.reverseTruth.d2);
     const tTotal = tD1 + tD2 || 1;
     
     const sD1 = parseFloat(r.d1);
     const sD2 = parseFloat(r.d2);
     const sTotal = sD1 + sD2 || 1;
     
     const margen = 100;
     const anchoL = W - margen * 2;
     
     let sA, sB, sC;
     const o = r.ordenReal;
     const isFlipped = (o[0] === r.gC && o[2] === r.gA);
     if (isFlipped) {
         sA = sD1 + sD2; sB = sD2; sC = 0;
     } else {
         const posMap = {};
         posMap[o[0]] = 0;
         posMap[o[1]] = sD1;
         posMap[o[2]] = sD1 + sD2;
         sA = posMap[r.gA]; sB = posMap[r.gB]; sC = posMap[r.gC];
     }
     
     const maxC = Math.max(tTotal, sA || 0, sB || 0, sC || 0);
     const esc = (val) => margen + (val / maxC) * anchoL;
     
     const tA_x = esc(0), tB_x = esc(tD1), tC_x = esc(tD1 + tD2);
     const sA_x = esc(sA), sB_x = esc(sB), sC_x = esc(sC);
     
     const yT = 50, yS = 160;
     
     ctx.beginPath(); ctx.strokeStyle = '#6378ff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
     ctx.moveTo(margen, yT); ctx.lineTo(esc(tTotal), yT); ctx.stroke();
     ctx.beginPath(); ctx.strokeStyle = '#00d4aa'; ctx.lineWidth = 6; ctx.lineCap = 'round';
     ctx.moveTo(margen, yS); ctx.lineTo(esc(Math.max(sA,sB,sC)), yS); ctx.stroke();
     
     ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = 'bold 11px Inter'; ctx.textAlign = 'right';
     ctx.fillText('Teórico (Ideal)', margen - 15, yT + 4);
     ctx.fillText('Observado (Alumno)', margen - 15, yS + 4);

     const errD1 = sD1 - tD1;
     const errD2 = sD2 - tD2;
     const isWrongOrder = (o[1] !== r.gB);
     
     let d1Col = Math.abs(errD1) > (tD1*0.02) ? (Math.abs(errD1) > (tD1*0.1) ? '#ff4f6b' : '#ff9a3c') : '#00d4aa';
     let d2Col = Math.abs(errD2) > (tD2*0.02) ? (Math.abs(errD2) > (tD2*0.1) ? '#ff4f6b' : '#ff9a3c') : '#00d4aa';
     if(isWrongOrder) { d1Col = '#ff4f6b'; d2Col = '#ff4f6b'; }
     
     const drawTensionLine = (x1, y1, x2, y2, col, label) => {
        ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([4,4]);
        ctx.moveTo(x1, y1 + 8); ctx.lineTo(x2, y2 - 8); ctx.stroke(); ctx.setLineDash([]);
        if (label && col !== '#00d4aa' && !isWrongOrder) {
           const mx = (x1+x2)/2, my = (y1+y2)/2;
           ctx.fillStyle = col; ctx.font = 'bold 11px JetBrains Mono'; ctx.textAlign = 'center';
           ctx.fillText(label, mx, my);
        }
     };

     drawTensionLine(tA_x, yT, sA_x, yS, isWrongOrder ? '#ff4f6b' : '#00d4aa', '');
     drawTensionLine(tB_x, yT, sB_x, yS, isWrongOrder ? '#ff4f6b' : d1Col, errD1 !== 0 ? `${errD1>0?'+':''}${errD1.toFixed(1)}cM` : '');
     drawTensionLine(tC_x, yT, sC_x, yS, isWrongOrder ? '#ff4f6b' : d2Col, errD2 !== 0 ? `${errD2>0?'+':''}${errD2.toFixed(1)}cM` : '');
     
     const drawPunto = (x, y, col, str) => {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI*2); ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(str, x, y - 14);
     };

     drawPunto(tA_x, yT, '#6378ff', r.gA); drawPunto(tB_x, yT, '#00d4aa', r.gB); drawPunto(tC_x, yT, '#b56bff', r.gC);
     drawPunto(sA_x, yS, '#6378ff', r.gA); drawPunto(sB_x, yS, '#00d4aa', r.gB); drawPunto(sC_x, yS, '#b56bff', r.gC);
     
     if (isWrongOrder) {
        ctx.fillStyle = '#ff4f6b'; ctx.font = 'bold 12px Inter'; ctx.textAlign = 'center';
        ctx.fillText('❌ ORDEN DE GENES INCORRECTO', W/2, H - 10);
     } else {
        ctx.fillStyle = 'rgba(136,146,176,0.8)'; ctx.font = '12px Inter'; ctx.textAlign = 'center';
        ctx.fillText(`Cálculo de distancias: ${sD1.toFixed(1)} cM y ${sD2.toFixed(1)} cM`, W/2, H - 10);
     }

     const pId = 'mapeo-genoguide-feedback';
     let guideEl = document.getElementById(pId);
     if(!guideEl && canvas.parentElement) {
        guideEl = document.createElement('div');
        guideEl.id = pId;
        guideEl.style = "margin-top:15px; padding:12px; border-radius:6px; background:rgba(99,120,255,0.08); border:1px solid rgba(99,120,255,0.3); font-size:13px; color:var(--text-secondary);";
        canvas.parentElement.insertBefore(guideEl, canvas.nextSibling);
     }
     
     if(guideEl) {
        if(isWrongOrder) {
           guideEl.innerHTML = `🤖 <strong>GenoGuide:</strong> ¡Ojo! Las líneas de tensión se cruzan formando una 'X'. Esto indica visualmente un error grave en la jerarquía de ligamiento. Revisa cuál es el gen central comparando los Parentales con los Dobles Recombinantes (DCO).`;
        } else if (Math.abs(errD1) > (tD1*0.02) || Math.abs(errD2) > (tD2*0.02)) {
           guideEl.innerHTML = `🤖 <strong>GenoGuide:</strong> Mira tu gráfico. Las líneas naranjas/rojas indican que la distancia que has calculado se desvía de la realidad biológica. ¿Has sumado correctamente la frecuencia de los <em>DCO</em> a tus SCO?`;
        } else {
           guideEl.innerHTML = `🤖 <strong>GenoGuide:</strong> ¡Excelente trabajo Cartógrafo! Las líneas verdes perfectamente verticales demuestran que tus cálculos coinciden con la ubicación física real de los genes en el cromosoma.`;
        }
     }
  } else {
     const H = 160;
     canvas.height = H;
     ctx.clearRect(0, 0, W, H);

     const d1 = parseFloat(r.d1), d2 = parseFloat(r.d2);
     const totalcM = d1 + d2 || 1;
     const margen = 80, anchoL = W - margen * 2;
     const y = 68;

     ctx.beginPath(); ctx.strokeStyle = '#6378ff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
     ctx.moveTo(margen, y); ctx.lineTo(W - margen, y); ctx.stroke();

     const xA = margen, xB = margen + (d1 / totalcM) * anchoL, xC = W - margen;
     const genesVis = [
       { x: xA, n: r.ordenReal[0], c: '#6378ff' },
       { x: xB, n: r.ordenReal[1], c: '#00d4aa' },
       { x: xC, n: r.ordenReal[2], c: '#b56bff' },
     ];
     genesVis.forEach(g => {
       ctx.beginPath(); ctx.strokeStyle = g.c; ctx.lineWidth = 2.5;
       ctx.moveTo(g.x, y - 22); ctx.lineTo(g.x, y + 22); ctx.stroke();
       ctx.beginPath(); ctx.arc(g.x, y, 9, 0, Math.PI*2); ctx.fillStyle = g.c; ctx.fill();
       ctx.fillStyle = '#e8eaf6'; ctx.font = 'bold 13px Inter'; ctx.textAlign = 'center';
       ctx.fillText(g.n, g.x, y - 34);
     });

     const flechaDoble = (x1, x2, dist, col, dy) => {
       const yf = y + 42 + dy;
       ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([5,3]);
       ctx.moveTo(x1, yf); ctx.lineTo(x2, yf); ctx.stroke(); ctx.setLineDash([]);
       ctx.fillStyle = col; ctx.font = '12px JetBrains Mono'; ctx.textAlign = 'center';
       ctx.fillText(`${dist} cM`, (x1+x2)/2, yf - 6);
     };
     flechaDoble(xA, xB, r.d1, '#00d4aa', 0);
     flechaDoble(xB, xC, r.d2, '#ff9a3c', 18);

     ctx.fillStyle = 'rgba(136,146,176,0.6)'; ctx.font = '11px Inter'; ctx.textAlign = 'center';
     ctx.fillText(`Total: ${(d1+d2).toFixed(2)} cM`, W/2, H - 6);
     
     const existing = document.getElementById('mapeo-genoguide-feedback');
     if(existing) existing.remove();
  }
}


function limpiarCromosoma() {
  const canvas = document.getElementById('cromosomCanvas');
  if (!canvas) return;
  canvas.width = canvas.offsetWidth || 860;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, 160);
  ctx.fillStyle = 'rgba(136,146,176,0.3)'; ctx.font = '14px Inter'; ctx.textAlign = 'center';
  ctx.fillText('El mapa cromosómico aparecerá aquí tras el cálculo', canvas.width/2, 80);
}

function mostrarInterferencia(r) {
  const box = document.getElementById('mapeo3-interferencia');
  box.classList.remove('hidden', 'positiva', 'negativa', 'nula');
  const I = parseFloat(r.I);
  let cls, titulo, msg;
  if (Math.abs(I) < 0.05) {
    cls = 'nula'; titulo = 'Interferencia Nula (I ≈ 0)';
    msg = `C = ${r.C} — Los sobrecruzamientos en ambas regiones son independientes.`;
  } else if (I > 0) {
    cls = 'positiva'; titulo = '⚠️ Interferencia Positiva (I > 0)';
    msg = `C = ${r.C} | I = ${r.I} — Un sobrecruzamiento en la Región 1 inhibe un segundo sobrecruzamiento en la Región 2. Los DCO observados (${r.nDCO}) son inferiores a los esperados. Fenómeno típico en eucariotas.`;
  } else {
    cls = 'negativa'; titulo = 'Interferencia Negativa (I < 0)';
    msg = `C = ${r.C} | I = ${r.I} — Un sobrecruzamiento en la Región 1 favorece uno en la Región 2. Los DCO observados superan los esperados.`;
  }
  box.className = `interferencia-box ${cls}`;
  box.innerHTML = `<strong>${titulo}</strong><br/><span style="font-size:13px;opacity:0.9;">${msg}</span>`;
}

function guardarMapeoEnHistorial(r) {
  MAPEO_STATE.historial.push(r);
  try { localStorage.setItem('genomx_mapeos', JSON.stringify(MAPEO_STATE.historial)); } catch(e) {}
  renderizarHistorialMapeo();
}

function renderizarHistorialMapeo() {
  const cont = document.getElementById('mapeo3-historial');
  if (!cont) return;
  if (MAPEO_STATE.historial.length === 0) {
    cont.innerHTML = '<p style="color:var(--text-secondary);font-size:13px;">No hay mapeos guardados aún.</p>';
    return;
  }
  cont.innerHTML = MAPEO_STATE.historial.slice().reverse().map(r => `
    <div class="mapeo-hist-item">
      <div>
        <span style="font-family:var(--font-mono);color:var(--accent-blue);">
          ${r.ordenReal[0]}──${r.d1}cM──${r.ordenReal[1]}──${r.d2}cM──${r.ordenReal[2]}
        </span>
        <span style="color:var(--text-secondary);font-size:12px;margin-left:12px;">${r.fecha} ${r.hora}</span>
      </div>
      <div style="font-size:12px;display:flex;gap:10px;">
        <span style="color:var(--accent-orange);">I = ${r.I}</span>
        <span style="color:var(--text-secondary);">N = ${r.total}</span>
      </div>
    </div>`).join('');
}

// Hook: extiende showModule para activar el módulo de mapeo
const _origShowModule = showModule;
// Reemplazar con versión extendida que inicialice el módulo mapeo3
(function() {
  const orig = window.showModule;
  window.showModule = function(nombre) {
    if (orig) orig(nombre);
    if (nombre === 'mapeo3') initMapeo3Tabla();
    // initUI del simulator ya se llama en app.js o aquí si orig no lo hiciera
  };
})();

// ═══════════════════════════════════════════════════════════
// REVERSE MAPPING & DATA GENERATOR (Simulador Inverso)
// ═══════════════════════════════════════════════════════════
const ReverseMap = {
  generarDatos: () => {
    // 1. Inputs
    const genesRaw = document.getElementById('rm-genes').value.split(',').map(s => s.trim());
    if (genesRaw.length < 3) { alert('Debes introducir 3 genes separados por coma.'); return; }
    
    // Asignar genes al input de la UI principal
    document.getElementById('m3-genA').value = genesRaw[0];
    document.getElementById('m3-genB').value = genesRaw[1];
    document.getElementById('m3-genC').value = genesRaw[2];

    const d1 = parseFloat(document.getElementById('rm-d1').value);
    const d2 = parseFloat(document.getElementById('rm-d2').value);
    const I = parseFloat(document.getElementById('rm-i').value);
    const N = parseInt(document.getElementById('rm-n').value);

    // 2. Lógica Matemática Inversa
    const r1 = d1 / 100;
    const r2 = d2 / 100;
    const cc = 1 - I; // Coeficiente de Coincidencia

    const probDCO = r1 * r2 * cc;
    const probSCO1 = r1 - probDCO;
    const probSCO2 = r2 - probDCO;
    const probP = 1 - probSCO1 - probSCO2 - probDCO;

    // Repartir probabilidad en los 2 cromosomas de cada clase (dividir por 2)
    const baseP = probP / 2;
    const baseSCO1 = probSCO1 / 2;
    const baseSCO2 = probSCO2 / 2;
    const baseDCO = probDCO / 2;

    // Crear un arreglo base para los 8 genotipos
    // 0:ABC, 1:ABc(SCO2), 2:AbC(DCO), 3:Abc(SCO1), 4:aBC(SCO1), 5:aBc(DCO), 6:abC(SCO2), 7:abc(P)
    const teorico = [
      baseP,      // 0: ABC (P)
      baseSCO2,   // 1: ABc (SCO2)
      baseDCO,    // 2: AbC (DCO)
      baseSCO1,   // 3: Abc (SCO1)
      baseSCO1,   // 4: aBC (SCO1)
      baseDCO,    // 5: aBc (DCO)
      baseSCO2,   // 6: abC (SCO2)
      baseP       // 7: abc (P)
    ];

    // 3. Fluctuación Estocástica (Ruido Biológico +/- 3%)
    let remaining = N;
    const conteos = new Array(8).fill(0);

    // Iteración para darles el raw count
    for(let i = 0; i < 8; i++) {
        let expectedCount = teorico[i] * N;
        // Fluctuación Gaussiana leve
        let ruido = expectedCount * ((Math.random() - 0.5) * 0.08); // +/- 4% del valor esperado
        let finalCount = Math.max(0, Math.round(expectedCount + ruido));
        conteos[i] = finalCount;
    }

    // El redondeo jode la N total. Corregir discretamente a los parentales (siempre son los más grandes).
    const suma = conteos.reduce((a,b) => a+b, 0);
    const diff = N - suma;
    conteos[0] += Math.floor(diff / 2);
    conteos[7] += Math.ceil(diff / 2);

    // 4. Inyectar a la UI del Mapeador Normal
    for(let i = 0; i < 8; i++) {
        const input = document.getElementById(`m3-conteo-${i}`);
        if(input) input.value = conteos[i];
    }

    // 5. Verificación Oculta para el GenoGuide
    MAPEO_STATE.reverseTruth = {
        d1: d1,
        d2: d2,
        interferencia: I,
        n: N
    };

    if (typeof registrarActividad === 'function') {
      registrarActividad(`Generador Inverso: Vial estocástico N=${N} (d1=${d1}cM, d2=${d2}cM, I=${I}) inyectado.`, 'success');
    }

    // Flash Highlight a la tabla para indicar que se llenó The Magic Effect
    document.getElementById('mapeo3-tbody').style.transition = 'all 0.3s';
    document.getElementById('mapeo3-tbody').style.backgroundColor = 'rgba(230, 184, 0, 0.2)';
    setTimeout(() => {
        document.getElementById('mapeo3-tbody').style.backgroundColor = 'transparent';
    }, 600);
  }
};

window.descargarMapaCromosomico = function() {
    const canvas = document.getElementById('cromosomCanvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `Precision_Cartografica_GenoMatrix_${new Date().toISOString().slice(0,10)}.png`;
    
    // Si queremos el fondo negro porque canvas puede ser transparente
    const ctx = canvas.getContext('2d');
    const oldCtxData = ctx.getImageData(0,0, canvas.width, canvas.height);
    
    // Create temporary canvas to add dark background
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width; tmp.height = canvas.height;
    const tCtx = tmp.getContext('2d');
    tCtx.fillStyle = '#1e1e2d';
    tCtx.fillRect(0,0, tmp.width, tmp.height);
    tCtx.putImageData(oldCtxData, 0, 0);
    
    a.href = tmp.toDataURL('image/png');
    a.click();
};
