/* ==============================================================
   GenoMatrix Pro — virtual_fly.js
   Módulo: VirtualFly Simulator
   Motor estocástico de cruces genéticos · Punnett multidimensional
   Skill: genetic_computation + suite-pruebas-genetica-cientifica
   ============================================================== */

'use strict';

// Alelos letales conocidos — detectados automáticamente
const ALELOS_LETALES = ['Cy', 'D', 'TM3', 'FM7', 'CyO', 'Bal'];

// Estado del simulador
const SIM_STATE = {
  loci: [],          // [{nombre, p1, p2, letal}]
  resultado: null,
};

// ─── INICIALIZACIÓN DINÁMICA DE LOCI ────────────────────────
function initSimulador() {
  const n = parseInt(document.getElementById('sim-nloci')?.value || 2);
  const cont = document.getElementById('sim-loci-config');
  if (!cont) return;
  SIM_STATE.loci = [];

  const ejemplos = [
    { nombre: 'vg (vestigial)', p1a1: 'vg', p1a2: '+', p2a1: 'vg', p2a2: '+' },
    { nombre: 'e (ebony)',      p1a1: 'e',  p1a2: '+', p2a1: 'e',  p2a2: '+' },
    { nombre: 'cn (cinnabar)',  p1a1: 'cn', p1a2: '+', p2a1: 'cn', p2a2: '+' },
  ];

  cont.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const ej = ejemplos[i] || { nombre: `Gen ${i+1}`, p1a1: 'a', p1a2: '+', p2a1: 'a', p2a2: '+' };
    cont.innerHTML += `
      <div class="locus-block">
        <h4>Locus ${i + 1}</h4>
        <div class="locus-row">
          <div class="form-group">
            <label>Nombre del gen</label>
            <input type="text" id="sim-gen-${i}" value="${ej.nombre}" />
          </div>
          <div class="form-group">
            <label>P1 alelo 1</label>
            <input type="text" id="sim-p1a1-${i}" value="${ej.p1a1}" maxlength="8" />
          </div>
          <div class="form-group">
            <label>P1 alelo 2</label>
            <input type="text" id="sim-p1a2-${i}" value="${ej.p1a2}" maxlength="8" />
          </div>
        </div>
        <div class="locus-row">
          <div class="form-group">
            <label>Tipo de dominancia</label>
            <select id="sim-dom-${i}">
              <option value="completa">Dominancia Completa</option>
              <option value="incompleta">Dominancia Incompleta</option>
              <option value="codominancia">Codominancia</option>
            </select>
          </div>
          <div class="form-group">
            <label>P2 alelo 1</label>
            <input type="text" id="sim-p2a1-${i}" value="${ej.p2a1}" maxlength="8" />
          </div>
          <div class="form-group">
            <label>P2 alelo 2</label>
            <input type="text" id="sim-p2a2-${i}" value="${ej.p2a2}" maxlength="8" />
          </div>
        </div>
        <label style="font-size:12px;color:var(--accent-red);display:flex;align-items:center;gap:8px;margin-top:6px;">
          <input type="checkbox" id="sim-letal-${i}" /> Combinación homocigótica es letal (ej: Curly/Curly)
        </label>
      </div>`;
  }
}

function cargarEjemploSimulador() {
  document.getElementById('sim-nloci').value = '2';
  initSimulador();
  document.getElementById('sim-gen-0').value = 'vg (vestigial)';
  document.getElementById('sim-p1a1-0').value = 'vg';
  document.getElementById('sim-p1a2-0').value = '+';
  document.getElementById('sim-p2a1-0').value = 'vg';
  document.getElementById('sim-p2a2-0').value = '+';
  document.getElementById('sim-gen-1').value = 'e (ebony)';
  document.getElementById('sim-p1a1-1').value = 'e';
  document.getElementById('sim-p1a2-1').value = '+';
  document.getElementById('sim-p2a1-1').value = 'e';
  document.getElementById('sim-p2a2-1').value = '+';
  if(typeof registrarActividad === 'function')
    registrarActividad('Ejemplo VirtualFly cargado: vg · e dihibrido', 'info');
}

// ─── MOTOR PRINCIPAL ─────────────────────────────────────────
function ejecutarSimulacion() {
  const n = parseInt(document.getElementById('sim-nloci')?.value || 2);
  const tipo = document.getElementById('sim-tipo-cruce').value;
  const nTotal = parseInt(document.getElementById('sim-n-total').value || 400);

  // Leer configuración de cada locus
  const loci = [];
  for (let i = 0; i < n; i++) {
    loci.push({
      nombre:  document.getElementById(`sim-gen-${i}`)?.value || `Gen ${i+1}`,
      p1a: [document.getElementById(`sim-p1a1-${i}`)?.value || 'A',
            document.getElementById(`sim-p1a2-${i}`)?.value || 'a'],
      p2a: [document.getElementById(`sim-p2a1-${i}`)?.value || 'A',
            document.getElementById(`sim-p2a2-${i}`)?.value || 'a'],
      dom:  document.getElementById(`sim-dom-${i}`)?.value || 'completa',
      letal: document.getElementById(`sim-letal-${i}`)?.checked || false,
    });
  }

  // Generar gametos para cada parental — para cada locus
  const gametosP1 = loci.map(l => generarGametos(l.p1a[0], l.p1a[1], tipo, 'p1'));
  const gametosP2 = loci.map(l => generarGametos(l.p2a[0], l.p2a[1], tipo, 'p2'));

  // Combinar gametos de todos los loci (producto cartesiano)
  const combinaciones = productoCruce(gametosP1, gametosP2, loci);

  // Detectar letales y calcular viabilidad
  const { viables, letales, alertas } = filtrarLetales(combinaciones, loci);

  // Calcular frecuencias fenotípicas
  const totalFrecuencia = viables.reduce((s, c) => s + c.freq, 0);
  const fenogrupos = agruparFenotipos(viables, loci, totalFrecuencia, nTotal);

  // Renderizar resultados
  renderizarPunnett(loci, gametosP1, gametosP2, combinaciones);
  renderizarResultadosF1(fenogrupos, nTotal, totalFrecuencia);
  renderizarAlertas(alertas, letales, totalFrecuencia);
  renderizarViales(fenogrupos, nTotal);

  SIM_STATE.resultado = { loci, fenogrupos, nTotal, alertas, letales };
  if(typeof registrarActividad === 'function')
    registrarActividad(`Simulación completada: ${fenogrupos.length} clases fenotípicas · N=${nTotal}`, 'success');
}

// Genera los gametos posibles de un genotipo diploide
function generarGametos(a1, a2, tipo, cual) {
  if (tipo === 'f1xf1') {
    // Ambos parentales son heterocigotos para el alelo recesivo
    return [{ alelo: a1, freq: 0.5 }, { alelo: a2, freq: 0.5 }];
  } else if (tipo === 'retro') {
    if (cual === 'p1') return [{ alelo: a1, freq: 0.5 }, { alelo: a2, freq: 0.5 }];
    return [{ alelo: a2, freq: 1.0 }]; // recesivo homocigoto
  } else {
    // manual-p1xp2: tal como están definidos
    return [{ alelo: a1, freq: 0.5 }, { alelo: a2, freq: 0.5 }];
  }
}

// Producto cartesiano de gametos de todos los loci
function productoCruce(gametosP1, gametosP2, loci) {
  // Comenzar con un único estado vacío
  let estados = [{ genotipos: [], freq: 1.0 }];

  for (let i = 0; i < loci.length; i++) {
    const nuevosEstados = [];
    for (const estado of estados) {
      for (const g1 of gametosP1[i]) {
        for (const g2 of gametosP2[i]) {
          nuevosEstados.push({
            genotipos: [...estado.genotipos, [g1.alelo, g2.alelo]],
            freq: estado.freq * g1.freq * g2.freq,
          });
        }
      }
    }
    estados = nuevosEstados;
  }
  return estados;
}

// Detectar letales
function filtrarLetales(combinaciones, loci) {
  const alertas = [];
  const letales = [];
  const viables = [];

  for (const comb of combinaciones) {
    let esLetal = false;
    for (let i = 0; i < loci.length; i++) {
      const [a1, a2] = comb.genotipos[i];
      // Letal si: el locus está marcado como letal y el individuo es homocigótico
      if (loci[i].letal && a1 === a2) {
        esLetal = true;
        const msg = `Combinación homoCC letal detectada en ${loci[i].nombre}: ${a1}/${a2}`;
        if (!alertas.includes(msg)) alertas.push(msg);
      }
      // También detectar alelos letales conocidos en homocigosis
      if (ALELOS_LETALES.includes(a1) && a1 === a2) {
        esLetal = true;
        const msg = `⚠️ Alelo balanceador letal en homocigosis: ${a1}/${a2} (${loci[i].nombre})`;
        if (!alertas.includes(msg)) alertas.push(msg);
      }
    }
    if (esLetal) letales.push(comb);
    else viables.push(comb);
  }
  return { viables, letales, alertas };
}

// Agrupar por fenotipo según dominancia
function agruparFenotipos(viables, loci, totalFreq, nTotal) {
  const grupos = {};
  for (const comb of viables) {
    const fenoKey = comb.genotipos.map((par, i) => {
      const [a1, a2] = par;
      const dom = loci[i].dom;
      const nombreRecesivo = a1 === a2 && a1 !== '+' && !a1.startsWith('+') ? a1 : null;
      if (dom === 'completa') {
        const tieneRec = (a1 === loci[i].p1a?.[0] && a1 === a2) || (a2 === loci[i].p1a?.[0] && a2 === a1);
        // Si ambos son el mismo alelo no silvestre → recesivo
        if (a1 === a2 && a1 !== '+' && !a1.startsWith('+')) return `${a1}/${a1}`;
        return 'silvestre';
      } else if (dom === 'incompleta') {
        if (a1 === a2) return `${a1}/${a2}`;
        return `${a1}+${a2}`;
      } else {
        return `${a1}/${a2}`;
      }
    }).join(' ; ');

    if (!grupos[fenoKey]) grupos[fenoKey] = { fenotipo: fenoKey, freq: 0, genotipos: [], letal: false };
    grupos[fenoKey].freq += comb.freq / totalFreq;
    grupos[fenoKey].genotipos.push(comb.genotipos.map(p => p.join('/')).join(' ; '));
  }

  // Convertir a array y calcular N esperado
  return Object.values(grupos).map(g => ({
    ...g,
    pct: (g.freq * 100).toFixed(2),
    n: Math.round(g.freq * nTotal),
  })).sort((a, b) => b.freq - a.freq);
}

// ─── RENDERIZADO ─────────────────────────────────────────────

function renderizarPunnett(loci, gamentosP1, gamentosP2, combinaciones) {
  const cont = document.getElementById('sim-punnett-grid');
  if (!cont) return;
  if (loci.length > 2) {
    cont.innerHTML = '<p style="color:var(--text-secondary);font-size:13px;">El cuadro de Punnett visual está disponible para 1 y 2 loci. Para trihíbrido, consulta la tabla de resultados.</p>';
    return;
  }

  // Gametos únicos de P1 y P2
  const gP1 = gamentosP1.flatMap((lG, i) => lG.map(g => ({ l: i, a: g.alelo, f: g.freq })));
  const gP2 = gamentosP2.flatMap((lG, i) => lG.map(g => ({ l: i, a: g.alelo, f: g.freq })));

  // Para mono/di, construir tabla simple
  // Filas = gametos P1, Columnas = gametos P2
  let th = '<tr><th>P1 \\ P2</th>' + gP2.map(g => `<th>${g.a}</th>`).join('') + '</tr>';
  let trs = gP1.map(g1 => {
    const celdas = gP2.map(g2 => {
      const par = [g1.a, g2.a].sort().join('/');
      const clase = g1.a === g2.a
        ? (ALELOS_LETALES.includes(g1.a) ? 'hom-letal' : 'hom-dom')
        : 'het';
      return `<td class="${clase}">${g1.a}/${g2.a}</td>`;
    }).join('');
    return `<tr><th>${g1.a}</th>${celdas}</tr>`;
  }).join('');

  cont.innerHTML = `<table class="punnett-table"><thead>${th}</thead><tbody>${trs}</tbody></table>`;
}

function renderizarResultadosF1(grupos, nTotal, totalFreq) {
  const cont = document.getElementById('sim-resultados-body');
  if (!cont) return;
  const viabilidad = (totalFreq * 100).toFixed(1);
  cont.innerHTML = `
    <div style="margin-bottom:12px;font-size:13px;color:var(--text-secondary);">
      Viabilidad total de la descendencia: <strong style="color:var(--accent-green);">${viabilidad}%</strong>
      de las combinaciones son viables.
    </div>
    <div class="sim-fenotipo-grid">
      ${grupos.map((g, idx) => {
        const color = ['var(--accent-blue)','var(--accent-green)','var(--accent-orange)','var(--accent-purple)','var(--accent-red)'][idx % 5];
        return `
          <div class="sim-fen-card">
            <div class="sim-fen-fenotipo">${g.fenotipo}</div>
            <div class="sim-fen-bar-wrap">
              <div class="sim-fen-bar" style="width:${g.pct}%;background:${color};"></div>
            </div>
            <div class="sim-fen-pct" style="color:${color};">${g.pct}%</div>
            <div class="sim-fen-n">≈ ${g.n} individuos de ${nTotal}</div>
            <div style="font-size:10px;color:var(--text-secondary);margin-top:4px;">${g.genotipos.slice(0,2).join(', ')}${g.genotipos.length > 2 ? '…' : ''}</div>
          </div>
        `;
      }).join('')}
    </div>`;
}

function renderizarAlertas(alertas, letales, totalFreq) {
  const cont = document.getElementById('sim-alertas-body');
  if (!cont) return;
  let html = '';
  if (alertas.length === 0) {
    html = '<div class="alerta-viab ok"><span>✅</span><span>No se detectaron combinaciones letales. Todos los genotipos son viables.</span></div>';
  } else {
    const pctLetal = (letales.reduce((s,c) => s + c.freq, 0) * 100).toFixed(1);
    html += `<div class="alerta-viab danger"><span>🚨</span><span><strong>Alerta de Viabilidad:</strong> El ${pctLetal}% de la descendencia teórica porta combinaciones letales y será eliminada de los totales.</span></div>`;
    alertas.forEach(a => {
      html += `<div class="alerta-viab warn"><span>⚠️</span><span>${a}</span></div>`;
    });
  }
  cont.innerHTML = html;
}

function renderizarViales(grupos, nTotal) {
  const cont = document.getElementById('sim-viales-body');
  if (!cont) return;

  // Ley de los grandes números: para detectar fenotipo raro con α=0.05 necesitamos E≥5
  // Regla de Cochran: cada clase esperada ≥ 5 individuos
  const menorClase = Math.min(...grupos.map(g => g.n));
  const claseMasRara = grupos[grupos.length - 1];

  // N mínimo para que la clase más rara tenga E≥30 (potencia estadística 0.8)
  const nMin = claseMasRara ? Math.ceil(30 / (claseMasRara.freq || 0.01)) : 400;
  const nVialesBase = Math.ceil(nMin / 25); // ~25 individuos por vial
  const nVialesRecomendado = Math.ceil(nVialesBase * 1.3); // +30% margen
  const nVialesSeguridad = Math.ceil(nVialesBase * 1.8); // +80% máxima seguridad

  cont.innerHTML = `
    <p style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">
      Para obtener muestras estadísticamente significativas (E ≥ 30 en la clase más rara: <strong>${claseMasRara?.fenotipo}</strong>
      = ${claseMasRara?.pct}%) según la Ley de los Grandes Números, se recomienda:
    </p>
    <div class="viales-grid">
      <div class="vial-card">
        <div class="vial-count" style="color:var(--accent-orange);">${nVialesBase}</div>
        <div class="vial-label">Viales mínimos (N=${nMin})</div>
      </div>
      <div class="vial-card">
        <div class="vial-count" style="color:var(--accent-green);">${nVialesRecomendado}</div>
        <div class="vial-label">Viales recomendados (+30% margen)</div>
      </div>
      <div class="vial-card">
        <div class="vial-count" style="color:var(--accent-blue);">${nVialesSeguridad}</div>
        <div class="vial-label">Viales máxima potencia (+80%)</div>
      </div>
      <div class="vial-card">
        <div class="vial-count" style="color:var(--accent-purple);">${Math.ceil(nVialesRecomendado * 25)}</div>
        <div class="vial-label">Individuos totales esperados</div>
      </div>
    </div>
    <p style="font-size:11px;color:var(--text-secondary);margin-top:10px;">
      * Cálculo basado en el criterio de Cochran (E≥5) y potencia estadística 0.8 para χ² a α=0.05.
      Cada vial contiene ≈25 individuos adultos. Ajusta según tu cepa y temperatura de incubación.
    </p>`;
}

// Hook para showModule
(function() {
  const orig = window.showModule;
  window.showModule = function(nombre) {
    if (orig) orig(nombre);
    if (nombre === 'simulator') {
       if (typeof initSimulador === 'function') initSimulador();
       // Si VirtualFly.initUI existe, lo llama app.js (orig)
    }
    if (nombre === 'tratado') {
       if (typeof initTratado === 'function') { window._tratadoHTML = ''; setTimeout(initTratado, 50); }
    }
  };
})();
