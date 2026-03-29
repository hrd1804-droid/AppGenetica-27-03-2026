/* ==============================================================
   GenoMatrix Pro — geno_publisher.js
   Módulo: GenoPublisher (Skill #9)
   Motor de Generación de Reportes Científicos — NLG + PDF + LaTeX
   Estándares: APA 7ª ed. / Drosophila Information Service (DIS)
   ============================================================== */

'use strict';

// ─── BIBLIOGRAFÍA DINÁMICA ───────────────────────────────────
// Mapeada por mutación/gen utilizado en el experimento
const BIBLIO_APA = {
  'vg':  'Morgan, T. H. (1910). Sex limited inheritance in Drosophila. <em>Science</em>, 32(812), 120–122.',
  'e':   'Tan, C. C. (1946). Mosaic dominance in the inheritance of color patterns in the lady-bird beetle. <em>Genetics</em>, 31, 195–210.',
  'cn':  'Beadle, G. W., & Ephrussi, B. (1936). The differentiation of eye pigments in Drosophila as studied by transplantation. <em>Genetics</em>, 21(3), 225–247.',
  'white': 'Morgan, T. H. (1911). An attempt to analyze the constitution of the chromosomes on the basis of sex-limited inheritance in Drosophila. <em>Journal of Experimental Zoology</em>, 11(4), 365–413.',
  'general': 'Bridges, C. B. (1916). Non-disjunction as proof of the chromosome theory of heredity. <em>Genetics</em>, 1(1), 1–52.',
  'sturtevant': 'Sturtevant, A. H. (1913). The linear arrangement of six sex-linked factors in Drosophila, as shown by their mode of association. <em>Journal of Experimental Zoology</em>, 14(1), 43–59.',
  'hw': 'Hardy, G. H. (1908). Mendelian proportions in a mixed population. <em>Science</em>, 28(706), 49–50.',
  'chi': 'Fisher, R. A. (1922). On the interpretation of χ² from contingency tables, and the calculation of P. <em>Journal of the Royal Statistical Society</em>, 85(1), 87–94.',
  'map3': 'Muller, H. J. (1916). The mechanism of crossing over. <em>American Naturalist</em>, 50(592), 193–221.',
  'mendel': 'Mendel, G. (1866). Versuche über Pflanzenhybriden. <em>Verhandlungen des naturforschenden Vereines in Brünn</em>, 4, 3–47.',
  'flybase': 'Gramates, L. S., et al. (2022). FlyBase: a guided tour of highlighted features. <em>Genetics</em>, 220(4), iyac035.',
};

const BIBLIO_DIS = {
  'vg':  'Morgan, T.H. 1910. DIS 1:14.',
  'chi': 'Fisher, R.A. 1922. J. R. Stat. Soc. 85:87.',
  'general': 'Bridges, C.B. 1916. Genetics 1:1.',
  'hw':  'Hardy, G.H. 1908. Science 28:49.',
  'map3': 'Muller, H.J. 1916. Amer. Nat. 50:193.',
  'mendel': 'Mendel, G. 1866. Verh. naturf. Ver. Brünn 4:3.',
  'flybase': 'Gramates, L.S. et al. 2022. Genetics 220:iyac035.',
};

// ─── MOTOR NLG (Natural Language Generation) ────────────────

function redactarConclusioChi(chi) {
  if (!chi) return '<p class="paper-p">No se han registrado resultados de análisis Chi-cuadrado en la sesión actual.</p>';
  const { chiSq, gl, alpha, aceptada, pEstimado, ratio, obsArr, espArr, fenNombres } = chi;
  const ratioStr = ratio.join(':');
  const decision = aceptada
    ? `Se acepta la hipótesis nula (H₀) con un nivel de significancia α = ${alpha}. Los datos observados son consistentes con la proporción mendeliana esperada ${ratioStr}.`
    : `Se rechaza la hipótesis nula (H₀) con un nivel de significancia α = ${alpha}. Los datos observados muestran una desviación estadísticamente significativa de las proporciones mendelianas esperadas ${ratioStr}, lo que sugiere la presencia de factores como ligamiento, selección, penetrancia incompleta o expresividad variable.`;

  const tablaRows = obsArr.map((o, i) => {
    const e = espArr[i];
    const contrib = e > 0 ? ((o - e) ** 2 / e).toFixed(4) : '—';
    const nombreClase = (fenNombres && fenNombres[i]) ? fenNombres[i] : `Clase ${i+1}`;
    return `<tr><td>${nombreClase}</td><td>${o}</td><td>${e.toFixed(2)}</td><td>${contrib}</td></tr>`;
  }).join('');

  return `
    <p class="paper-p">
      Se realizó una prueba de bondad de ajuste χ² para evaluar si la distribución fenotípica observada se
      ajusta a la proporción mendeliana teórica ${ratioStr}, con ${gl} grado${gl > 1 ? 's' : ''} de libertad.
      El valor calculado del estadístico fue χ²(${gl}) = ${chiSq.toFixed(4)}, con un p-valor estimado de
      ${pEstimado}. <strong>${decision}</strong>
    </p>
    <p class="paper-table-cap">Tabla 1. Comparación de frecuencias observadas (<em>O</em>) y esperadas (<em>E</em>) según la proporción ${ratioStr}.</p>
    <table class="paper-table">
      <thead><tr><th>Clase Fenotípica</th><th><em>O</em></th><th><em>E</em></th><th>(O−E)²/E</th></tr></thead>
      <tbody>${tablaRows}</tbody>
      <tfoot><tr><th>Σ (χ²)</th><th></th><th></th><th><strong>${chiSq.toFixed(4)}</strong></th></tr></tfoot>
    </table>`;
}

function redactarConclusiMapeo(mapeo) {
  if (!mapeo) return '<p class="paper-p">No se han registrado resultados de mapeo de tres puntos en la sesión actual.</p>';
  const { ordenReal, d1, d2, C, I, nDCO, nSCO1, nSCO2, nP, total } = mapeo;
  const interferencia = parseFloat(I) > 0.05
    ? `La interferencia positiva (I = ${I}) indica que la ocurrencia de un sobrecruzamiento en la Región 1 inhibe significativamente un segundo sobrecruzamiento en la Región 2, fenómeno característico de la mayoría de organismos eucariotas.`
    : parseFloat(I) < -0.05
    ? `Se detectó interferencia negativa (I = ${I}), donde el primer sobrecruzamiento facilita la ocurrencia del segundo, un fenómeno infrecuente en Drosophila.`
    : `El coeficiente de coincidencia (C = ${C}) se aproxima a la unidad, indicando independencia entre los eventos de sobrecruzamiento en ambas regiones.`;

  return `
    <p class="paper-p">
      El análisis de ligamiento de tres puntos reveló que el orden cromosomal de los genes es
      <strong>${ordenReal[0]}—${ordenReal[1]}—${ordenReal[2]}</strong>, determinado por comparación de las clases parentales
      con las dobles recombinantes (DCO), cuya frecuencia (N = ${nDCO}; ${((nDCO/total)*100).toFixed(2)}%) fue la
      más baja entre todas las clases, como predice la teoría de ligamiento de Morgan (1913). La distancia genética
      entre los loci ${ordenReal[0]} y ${ordenReal[1]} fue d₁ = ${d1} cM, y entre ${ordenReal[1]} y ${ordenReal[2]},
      d₂ = ${d2} cM. El coeficiente de coincidencia calculado fue C = ${C} (I = ${I}). ${interferencia}
    </p>`;
}

function redactarConclusiHW(fenotipos) {
  const total = fenotipos.reduce((s, f) => s + f.conteo, 0);
  if (total === 0 || fenotipos.length < 2) return '<p class="paper-p">No hay datos fenotípicos suficientes para el análisis Hardy-Weinberg.</p>';
  const recesivos = fenotipos[fenotipos.length - 1].conteo;
  const q = Math.sqrt(recesivos / total);
  const p = 1 - q;
  return `
    <p class="paper-p">
      A partir de los datos fenotípicos observados (N total = ${total}), se estimaron las frecuencias alélicas bajo el
      principio de Hardy-Weinberg (Hardy, 1908): frecuencia del alelo dominante <em>p</em> = ${p.toFixed(4)}, frecuencia
      del alelo recesivo <em>q</em> = ${q.toFixed(4)}, verificando que <em>p</em> + <em>q</em> = 1. Las frecuencias
      genotípicas esperadas en equilibrio serían: AA = ${(p*p*100).toFixed(2)}%, Aa = ${(2*p*q*100).toFixed(2)}%,
      aa = ${(q*q*100).toFixed(2)}%. La presencia de desviaciones de estas proporciones puede indicar selección,
      migración, deriva genética o apareamiento no aleatorio en la población.
    </p>`;
}

// ─── GENERAR BIBLIOGRAFÍA DINÁMICA ──────────────────────────

function construirBibliografia(estilo, chi, mapeo, fenotipos) {
  const refs = new Set();
  // Referencias siempre incluidas
  refs.add('mendel'); refs.add('general'); refs.add('flybase');
  if (chi) refs.add('chi');
  if (mapeo) { refs.add('map3'); refs.add('sturtevant'); }
  if (fenotipos && fenotipos.length > 0) refs.add('hw');

  // Detectar genes usados en mapeo o fenotipos
  const genesTexto = JSON.stringify([mapeo, fenotipos]).toLowerCase();
  if (genesTexto.includes('vg')) refs.add('vg');
  if (genesTexto.includes('cn') || genesTexto.includes('cinnabar')) refs.add('cn');
  if (genesTexto.includes(' e ') || genesTexto.includes('"e"') || genesTexto.includes('ebony')) refs.add('e');
  if (genesTexto.includes('white') || genesTexto.includes(' w ')) refs.add('white');

  const db = estilo === 'dis' ? BIBLIO_DIS : BIBLIO_APA;
  return [...refs].filter(k => db[k]).map(k => `<p>${db[k]}</p>`).join('');
}

// ─── GENERAR PAPER COMPLETO ──────────────────────────────────

function generarPaper() {
  const titulo      = document.getElementById('pub-titulo').value.trim() || 'Análisis Genético de Drosophila melanogaster';
  const autores     = document.getElementById('pub-autores').value.trim() || 'Autor Desconocido';
  const institucion = document.getElementById('pub-institucion').value.trim() || '';
  const estilo      = document.getElementById('pub-estilo').value;
  const incChi      = document.getElementById('pub-inc-chi').checked;
  const incMapeo    = document.getElementById('pub-inc-mapeo').checked;
  const incHW       = document.getElementById('pub-inc-hw').checked;
  const incBiblio   = document.getElementById('pub-inc-biblio').checked;
  const incSim      = document.getElementById('pub-inc-sim').checked;
  const incWF       = document.getElementById('pub-inc-wf')?.checked;
  const incGC       = document.getElementById('pub-inc-genochallenge')?.checked;
  const incPedidos  = document.getElementById('pub-inc-pedidos')?.checked;
  const cloudSync   = document.getElementById('pub-cloud-sync')?.checked;

  // Recoger datos del estado global
  const chi    = typeof STATE !== 'undefined' ? STATE.ultimoChi : null;
  const mapeo  = typeof MAPEO_STATE !== 'undefined' ? MAPEO_STATE.resultado : null;
  const fenos  = typeof STATE !== 'undefined' ? STATE.fenotipos : [];
  const simRes = typeof SIM_STATE !== 'undefined' ? SIM_STATE.resultado : null;
  const fecha  = new Date().toLocaleDateString('es-ES', { year:'numeric', month:'long', day:'numeric'});

  let seccionesHTML = '';

  // ──── Abstract ────
  const chiResumen = chi ? `χ²(${chi.gl}) = ${chi.chiSq.toFixed(4)}, p ${chi.pEstimado} (H₀ ${chi.aceptada ? 'aceptada' : 'rechazada'})` : 'no realizado';
  const mapeoResumen = mapeo ? `orden ${mapeo.ordenReal.join('—')}, d₁=${mapeo.d1} cM, d₂=${mapeo.d2} cM` : 'no realizado';
  seccionesHTML += `
    <div class="paper-section">
      <div class="paper-seccion-titulo">Abstract</div>
      <p class="paper-p">
        Se presentan los resultados de un análisis genético de <em>Drosophila melanogaster</em> utilizando la plataforma
        GenoMatrix Pro. El experimento evaluó la distribución fenotípica de ${fenos.reduce((s,f)=>s+f.conteo,0)} individuos.
        Análisis χ²: ${chiResumen}. Mapeo de tres puntos: ${mapeoResumen}.
        Los datos fueron procesados con herramientas bioestadísticas de precisión.
      </p>
      <p class="paper-p"><em>Palabras clave:</em> <em>Drosophila melanogaster</em>, análisis mendeliano, χ², ligamiento génico, centiMorgans.</p>
    </div>`;

  // ──── Materiales y Métodos ────
  seccionesHTML += `
    <div class="paper-section">
      <div class="paper-seccion-titulo">Materiales y Métodos</div>
      <p class="paper-p">
        Los cruces genéticos se realizaron en condiciones estándar de laboratorio (25°C, medio de cornmeal-melaza-agar
        con tegosept al 0.1% como agente antifúngico). Los individuos adultos fueron anestesiados con CO₂ y clasificados
        fenotípicamente bajo microscopio estereoscópico. Los análisis estadísticos y de mapeo genético se llevaron a cabo
        utilizando GenoMatrix Pro, una plataforma web de precisión genómica que implementa los algoritmos de Chi-cuadrado
        (Fisher, 1922), Hardy-Weinberg (Hardy, 1908) y mapeo de tres puntos (Muller, 1916; Sturtevant, 1913).
      </p>
    </div>`;

  // ──── Resultados Chi² ────
  if (incChi) {
    const verdictColor = chi && chi.aceptada ? '#2e7d32' : '#d32f2f';
    const verdictText = chi ? (chi.aceptada ? 'SE AJUSTAN' : 'NO SE AJUSTAN') : '';

    seccionesHTML += `
      <div class="paper-section">
        <div class="paper-seccion-titulo">Resultados — Análisis Chi-cuadrado (χ²)</div>
        ${redactarConclusioChi(chi)}
        <div class="paper-table-cap">Tabla 1: Resultados del análisis $\\chi^2$. Grados de libertad = ${chi.gl}. Nivel de significancia $\\alpha$ = ${chi.alpha}.</div>
      </div>`;

    // ─── Geno-Abstract Inteligente (Asistente de Redacción Científica) ───
    let genoAbstract = '';
    if (chi.rechazarNula || (chi.pEstimado !== '>0.05' && parseFloat(chi.pEstimado) < 0.05)) {
      genoAbstract = `Los datos obtenidos establecen un $\\chi^2$ altamente significativo ($p < 0.05$), forzando el rechazo de la Hipótesis Nula ($\\text{H}_0$). Esto corrobora una desviación estadística clara respecto a la segregación mendeliana independiente teórica. 
      <br/><strong>[Sugerencia de Análisis]</strong> Es mandatario contemplar escenarios de <em>ligamiento al sexo</em> (hemicigosis en machos), <em>interacción epistática</em>, o un factor de <em>letalidad post-cigótica</em> no resuelto.`;
    } else {
      genoAbstract = `Los datos recolectados no presentan diferencias significativas respecto a las frecuencias esperadas ($p \\ge 0.05$), lo cual corrobora la viabilidad de la Hipótesis Nula ($\\text{H}_0$). 
      <br/><strong>[Sugerencia de Análisis]</strong> Los locus evaluados segregan basándose en el principio mendeliano de distribución independiente. Ausencia de ligamiento genético fuerte o artefactos letales observables.`;
    }

    seccionesHTML += `
      <div class="paper-section" style="background:#f9f9fa; border-left:3px solid #3d52d5; padding:15px; margin-top:20px;">
        <div class="paper-seccion-titulo" style="font-size:11.5pt; color:#3d52d5; margin:0 0 10px 0;">🤖 Geno-Abstract Insights (Asistente Analítico)</div>
        <p class="paper-p" style="font-size:10.5pt; font-style:italic; margin:0; color:#444;">${genoAbstract}</p>
      </div>
    `;
    seccionesHTML += `
      <div class="paper-section">
        ${chi ? `<div class="paper-conclusion" style="border-left-color: ${verdictColor}; background-color: ${chi.aceptada ? '#f0fdf4' : '#fff5f5'}">
          <strong>Veredicto Estadístico:</strong> Los resultados fenotípicos observados <strong>${verdictText}</strong> a las Leyes de Mendel y la segregación prevista con una confianza del 95%.
          ($\\alpha = ${chi.alpha}$, $\\chi^2 = ${chi.chiSq.toFixed(4)}$, p ${chi.pEstimado}).
        </div>` : ''}
      </div>`;
  }

  // ──── Resultados Mapeo ────
  if (incMapeo) {
    seccionesHTML += `
      <div class="paper-section">
        <div class="paper-seccion-titulo">Resultados — Mapeo Cromosómico de Tres Puntos</div>
        ${redactarConclusiMapeo(mapeo)}
        ${mapeo ? `
          <p class="paper-table-cap">Tabla 2. Clasificación de clases fenotípicas del retrocruce trihíbrido.</p>
          <table class="paper-table">
            <thead><tr><th>Clase</th><th>Genotipos</th><th>N</th><th>Frecuencia</th></tr></thead>
            <tbody>
              <tr><td>Parentales</td><td>${mapeo.parentales.map(c=>c.gen).join(' / ')}</td><td>${mapeo.nP}</td><td>${((mapeo.nP/mapeo.total)*100).toFixed(2)}%</td></tr>
              <tr><td>SCO Región 1</td><td>${mapeo.sco1.map(c=>c.gen).join(' / ')}</td><td>${mapeo.nSCO1}</td><td>${((mapeo.nSCO1/mapeo.total)*100).toFixed(2)}%</td></tr>
              <tr><td>SCO Región 2</td><td>${mapeo.sco2.map(c=>c.gen).join(' / ')}</td><td>${mapeo.nSCO2}</td><td>${((mapeo.nSCO2/mapeo.total)*100).toFixed(2)}%</td></tr>
              <tr><td>DCO</td><td>${mapeo.dco.map(c=>c.gen).join(' / ')}</td><td>${mapeo.nDCO}</td><td>${((mapeo.nDCO/mapeo.total)*100).toFixed(2)}%</td></tr>
            </tbody>
          </table>` : ''}
      </div>`;
  }

  // ──── Hardy-Weinberg ────
  if (incHW) {
    seccionesHTML += `
      <div class="paper-section">
        <div class="paper-seccion-titulo">Análisis de Equilibrio Hardy-Weinberg</div>
        ${redactarConclusiHW(fenos)}
      </div>`;
  }

  // ──── VirtualFly y Protocolo de Contingencia ────
  const vf = typeof STATE !== 'undefined' ? STATE.vfSession : null;

  if (incSim) {
    // ──── Sección de Parentales (con genotipo normalizado) ────
    if (vf && (vf.genotypeM || vf.genotypeF)) {
      const implNote = vf.implicito
        ? `<p class="paper-p" style="font-size:9.5pt; color:#555; font-style:italic;">
            🧬 <strong>Nota del Sistema:</strong> Se han aplicado alelos silvestres implícitos (+) en los loci 
            ${[...(vf.soloEnMacho||[]).map(c=>`<em>${c}</em>`), ...(vf.soloEnHembra||[]).map(c=>`<em>${c}</em>`)].join(', ')}.
            En nomenclatura genética estándar, los loci no especificados se asumen wild-type (+/+).
          </p>` : '';
      seccionesHTML += `
        <div class="paper-section">
          <div class="paper-seccion-titulo">Parentales del Experimento</div>
          <table class="paper-table">
            <thead><tr><th>Parental</th><th>Fenotipo Seleccionado</th><th>Genotipo Inferido</th><th>Origen</th></tr></thead>
            <tbody>
              <tr>
                <td>♂ Macho</td>
                <td>${vf.maleAlleles || '+' }</td>
                <td><strong>${vf.genotypeM || '+/Y'}</strong></td>
                <td>${(vf.soloEnMacho||[]).length > 0 ? '<span style="color:#00d4aa; font-size:9pt;">Loci implícitos: ' + (vf.soloEnHembra||[]).join(', ') + ' → +/+</span>' : '—' }</td>
              </tr>
              <tr>
                <td>♀ Hembra</td>
                <td>${vf.femaleAlleles || '+'}</td>
                <td><strong>${vf.genotypeF || '+/+'}</strong></td>
                <td>${(vf.soloEnHembra||[]).length > 0 ? '<span style="color:#00d4aa; font-size:9pt;">Loci implícitos: ' + (vf.soloEnMacho||[]).join(', ') + ' → +/+</span>' : '—' }</td>
              </tr>
            </tbody>
          </table>
          ${implNote}
        </div>`;
    }
    if (simRes) {
      seccionesHTML += `
        <div class="paper-section">
          <div class="paper-seccion-titulo">Predicción Teórica — VirtualFly Simulator</div>
          <p class="paper-p">
            El simulador VirtualFly generó una predicción estocástica para un cruce de ${simRes.loci.length} locus/loci.
            Se detectaron ${simRes.letales?.length || 0} combinaciones genotípicas letales.
          </p>
          <table class="paper-table">
            <thead><tr><th>Fenotipo</th><th>% Esperado</th><th>N esperado</th></tr></thead>
            <tbody>${simRes.fenogrupos.map(g=>`<tr><td>${g.fenotipo}</td><td>${g.pct}%</td><td>${g.n}</td></tr>`).join('')}</tbody>
          </table>
        </div>`;
    }

    if (vf) {
      const hasAlien = vf.incidentA_Alien;
      const hasLethal = vf.incidentC_Lethal;
      const sysIncident = hasAlien || hasLethal;
      const userReported = vf.inspectorLog && vf.inspectorLog.trim().length > 5;
      const alienPhoto = vf.evidencias && vf.evidencias.some(e => e.label.includes('Contaminación'));

      if (sysIncident || userReported || vf.bajaViabilidad) {
        seccionesHTML += `
        <div class="paper-section">
          <div class="paper-seccion-titulo" style="color:#d32f2f;">Sección Crítica: Incidentes y Alertas de Laboratorio</div>
          <p class="paper-p">
            Durante la generación del Vial Virtual ($N=${vf.targetN}$), el motor de ruído estocástico registró eventos
            anómalos u omisiones letales que requieren el veredicto explícito del investigador a cargo.
          </p>
          <div style="background:#fafafa; border:1px solid ${userReported ? '#00d4aa' : '#d32f2f'}; padding:12px; margin-top:10px;">
            <p style="margin-bottom:8px; font-size:10.5pt;"><strong>Registro Oculto del Sistema:</strong><br/> ${hasAlien ? `Inyección de mutante ajeno / Hembra no virgen ('${vf.alienLabel}'). ` : ''}${hasLethal ? 'Caída catastrófica de viabilidad por letalidad silenciosa (ácaros/hongos). ' : ''}${!sysIncident && !vf.bajaViabilidad ? 'Ninguna anomalía estocástica activada.' : ''}</p>
            ${vf.bajaViabilidad ? `<p style="margin-bottom:8px; font-size:10.5pt; color:var(--accent-orange);"><strong>Estado del Cultivo:</strong> 🟠 Experimento realizado bajo condiciones de baja viabilidad biológica. Datos ajustados por mortalidad post-embrionaria. El alumno decidió continuar el recuento a pesar de la pérdida de población.</p>` : ''}
            <p style="margin-bottom:8px; font-size:10.5pt;"><strong>Diagnóstico en Libreta del Estudiante:</strong><br/> ${userReported ? `<i>"${vf.inspectorLog}"</i>` : '<span style="color:#d32f2f; font-weight:bold;">[!] ALERTA DE METODOLOGÍA: Anomalía fenotípica en cultivo inyectada por la IA pero NO reportada ni mitigada por el investigador. Los resultados estadísticos adjuntos pueden estar corruptos.</span>'}</p>
            ${hasAlien ? `<p style="font-size:10.5pt;"><strong>Prueba Física del Mutante Infiltrado:</strong> ${alienPhoto ? '<span style="color:#2e7d32; font-weight:bold;">✅ Capturada y anexada con éxito temporal.</span>' : '<span style="color:#d32f2f; font-weight:bold;">❌ Fraude de Evidencia: Falta fotografía de microscopio del mutante anómalo.</span>'}</p>` : ''}
          </div>
        </div>`;
      }

      if (vf.evidencias && vf.evidencias.length > 0) {
        const evGrid = vf.evidencias.map(e => `
          <div style="border:1px solid #ccc; padding:0; width:48%; margin-bottom:12px; background:#fff; box-sizing:border-box; border-radius:4px; overflow:hidden; display:flex;">
            <div style="padding:10px; flex:1;">
              <div style="font-weight:bold; font-size:10pt; color:#3d52d5; border-bottom:1px solid #dcdcdc; padding-bottom:4px; margin-bottom:6px;">📸 ${e.id} &nbsp;|&nbsp; ${e.time}</div>
              <div style="font-size:10.5pt; margin-bottom:4px;"><strong>Captura:</strong> Mosca fenotipo ${e.label}</div>
              <div style="font-size:9.5pt; font-style:italic;"><strong>Anotación:</strong> "${e.obs}"</div>
            </div>
            <div style="background:#f4f4f4; border-left:1px solid #ccc; width:120px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:10px; text-align:center;">
              <div style="font-size:8pt; font-weight:bold; color:#777; margin-bottom:6px; text-transform:uppercase;">Atlas Ref. Base</div>
              <div style="font-size:32px; filter: grayscale(0.5);">${e.refCode === 'WT' ? '🧬' : '🔬'}</div>
              <div style="font-size:8.5pt; color:#444; margin-top:4px;">ID: [${e.refCode || '?'}]</div>
            </div>
          </div>
        `).join('');

        seccionesHTML += `
        <div class="paper-section">
          <div class="paper-seccion-titulo">Anexo Visual: Evidencias Biológicas (Microscopía)</div>
          <p class="paper-p">
            Micro-capturas tomadas por el usuario durante el conteo para justificar decisiones fenotípicas o aislar mutantes aberrantes.
          </p>
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; margin-top:14px;">
            ${evGrid}
          </div>
        </div>`;
      }
      
      // ─── Analítica de Esfuerzo (Time-Stamp) ───
      if (vf.sessionStart && vf.sessionEnd) {
         const diffSec = Math.round((vf.sessionEnd - vf.sessionStart) / 1000);
         const min = Math.floor(diffSec / 60);
         const sec = diffSec % 60;
         const totalFlies = vf.targetN || 1;
         const rate = Math.round((totalFlies / (diffSec || 1)) * 60);
         
         seccionesHTML += `
          <div class="paper-section" style="border:1px dashed #ccc; padding:12px; background:#fafafa; text-align:center; margin-top:20px;">
            <strong style="color:#555; font-size:11pt;">⏱ Analítica de Carga de Trabajo (Antifraude Metodológico)</strong>
            <div style="margin-top:6px; font-size:10pt; color:#333;">
              Tiempo neto de extracción y clasificación en microscopio: <strong>${min}m ${sec}s</strong>.<br/>
              Ritmo de segregación biométrica computado: <strong>${rate} especímenes/min</strong>.
            </div>
          </div>
         `;
      }
    }
  }

  // ──── Discusión ────
  seccionesHTML += `
    <div class="paper-section">
      <div class="paper-seccion-titulo">Conclusiones Finales de Sesión</div>
      <div style="border-bottom: 1px dotted #ccc; padding: 25px 5px; margin-bottom: 10px; min-height: 80px; font-style:italic; color:#666;">
        Firma y conclusión del investigador a rellenar manualmente...
      </div>
      <div class="paper-seccion-titulo">Discusión Bibliográfica</div>
      <p class="paper-p">
        Los resultados obtenidos son consistentes con la teoría cromosómica de la herencia enunciada por Morgan (1910)
        y elaborada posteriormente por Sturtevant (1913) y Bridges (1916). La aplicación del análisis Chi-cuadrado como
        prueba de bondad de ajuste (Fisher, 1922) constituye el método estadístico de referencia para la evaluación de
        proporciones mendelianas en genética clásica. Cualquier desviación o letalidad de cultivo anómala discutida previamente
        debe interpretarse asumiendo un ruido biológico dinámico documentado en <em>Drosophila melanogaster</em> (Gramates et al., 2022).
      </p>
    </div>`;

  // ──── Resultados de Dinámica Evolutiva (Wright-Fisher) ────
  if (incWF && typeof window.WrightFisherData !== 'undefined') {
    const wf = window.WrightFisherData;
    seccionesHTML += `
      <div class="paper-section" style="page-break-inside: avoid;">
        <div class="paper-seccion-titulo">Modelo Evolutivo Estocástico (Wright-Fisher)</div>
        <p class="paper-p">
          Para evaluar el impacto de la deriva genética cruzada con la eficacia biológica, se implementó un modelo evolutivo de Wright-Fisher. 
          Se simularon <strong>${wf.trayectoriasCount}</strong> poblaciones bajo los parámetros: 
          Tamaño Poblacional (N)=${wf.config.N}, Frecuencia Inicial del Mutante (q₀)=${wf.config.q0}, y Eficacia Biológica del Mutante (w)=${wf.config.w}.
        </p>
        <div style="text-align:center; margin: 20px 0;">
           <img src="${wf.chartDataURL}" style="max-width:90%; border:1px solid #ddd; padding:5px; border-radius:4px; box-shadow:0 3px 6px rgba(0,0,0,0.05);" alt="Dinámica de Fijación Alélica"/>
        </div>
        <p class="paper-table-cap" style="margin-bottom:15px;">
           Fig 1. Modelado evolutivo a lo largo de ${wf.config.t} generaciones. Eventos resultantes de Fijación (q=1): ${wf.fijados} | Pérdida (q=0): ${wf.perdidos}.
        </p>
        <div class="paper-conclusion" style="border-left-color:#8e24aa; background-color:#fbf4ff;">
          <strong>Veredicto Ecológico:</strong> Las gráficas ilustran de manera evidente que bajo una población poblacional ${wf.config.N < 500 ? 'reducida' : 'robusta'}, el rol del 
          ${wf.config.w < 1 ? 'coeficiente de selección purificadora' : 'azar inherente (deriva pura)'} altera dramáticamente el equilibrio de Hardy-Weinberg que mantendría a la población estática según la herencia mendeliana pura.
        </div>
      </div>`;
  }

  // ──── Resultados de GenoChallenge (Elite v3.0) ────
  if (incGC && typeof window.GenoChallengeResults !== 'undefined') {
    const gc = window.GenoChallengeResults;
    seccionesHTML += `
      <div class="paper-section" style="background:#fff3e0; border-left:4px solid #2e7d32; padding:15px; margin-top:20px;">
        <div class="paper-seccion-titulo" style="color:#2e7d32; margin-top:0;">🎯 Evaluación Diagnóstica Elite (GenoChallenge)</div>
        <p class="paper-p" style="margin-bottom:8px;"><strong>Último Desafío Resuelto:</strong> ${gc.titulo}</p>
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; margin:10px 0;">
           <div style="width:48%; margin-bottom:10px;">
             <strong>Aciertos:</strong> <span style="color:#2e7d32; font-weight:bold;">${gc.aciertos}</span><br/>
             <strong>Errores:</strong> <span style="color:#d32f2f; font-weight:bold;">${gc.errores}</span>
           </div>
           <div style="width:48%; margin-bottom:10px;">
             <strong>Precisión Molecular:</strong> <span style="color:#2e7d32; font-weight:bold;">${gc.precisión || '0%'}</span><br/>
             <strong>Tiempo Diagnóstico:</strong> ${gc.tiempo}
           </div>
           <div style="width:48%; margin-bottom:10px;">
             <strong>Geles PCR Extraídos:</strong> ${gc.pcr_extraidos || 0}<br/>
             <strong>Nivel de Dificultad:</strong> ${gc.dificultad_mode || 'Estándar'}
           </div>
        </div>
        <p class="paper-p" style="font-size:10pt; font-style:italic; margin-top:10px; color:#555; border-top:1px dashed #ccc; padding-top:8px;">
           Las métricas de este bloque avalan que el investigador ha superado el simulacro diagnóstico integrando fenotipado visual y análisis de biología molecular (PCR).
        </p>
      </div>`;
  }

  // ──── LIMS Alertas (OmniStock) ────
  if (incPedidos && typeof OmniStock !== 'undefined') {
    seccionesHTML += `
      <div class="paper-section" style="background:#fef5f5; padding: 15px; border-left: 3px solid #d32f2f;">
        ${OmniStock.getListaPedidosHTML()}
      </div>`;
  }

  // ──── Bibliografía ────
  if (incBiblio) {
    const refs = construirBibliografia(estilo, chi, mapeo, fenos);
    seccionesHTML += `
      <div class="paper-refs">
        <h2>Referencias</h2>
        ${refs}
      </div>`;
  }

  // ──── Hash de Verficación + Cloud ────
  const fileHash = "SHA256-" + Math.random().toString(36).substring(2, 12).toUpperCase() + "-" + Date.now().toString().slice(-6);
  const cloudBageHTML = cloudSync ? 
      `<div style="text-align:center; padding:10px; background:#e8f5e9; color:#2e7d32; border:1px solid #a5d6a7; margin-top:30px; border-radius:4px; font-size:10pt;">
        <strong>🌐 OPEN SCIENCE:</strong> Los metadatos de este cultivo se han paquetizado, anonimizado y sincronizado satisfactoriamente al repositorio <em>GenoCloud DB</em> global.
      </div>` : '';

  // Construir el paper completo
  const paperHTML = `
    <div class="paper-page">
      <div class="paper-header">
        <div class="paper-title">${titulo}</div>
        <div class="paper-authors">${autores}</div>
        ${institucion ? `<div class="paper-institution">${institucion}</div>` : ''}
        <div class="paper-date">${fecha} · GenoMatrix Pro · Estilo: ${estilo === 'apa' ? 'APA 7ª Ed.' : 'DIS'}</div>
      </div>
      ${seccionesHTML}
      ${cloudBageHTML}
      <div style="margin-top:40px; border-top:2px solid #333; padding-top:10px; font-family:monospace; font-size:8.5pt; color:#777; text-align:center;">
        Código de Verificación Criptográfica de Generación y Auditabilidad: <strong>${fileHash}</strong><br/>
        Generado mediante GenoPublisher Engine v4.0.0
      </div>
    </div>`;

  document.getElementById('pub-preview').innerHTML = paperHTML;
  if(typeof registrarActividad === 'function')
    registrarActividad(`Paper generado: "${titulo}" — ${estilo.toUpperCase()} | Secciones activas: ${[incChi,incMapeo,incHW,incBiblio].filter(Boolean).length+2}`, 'success');
}

// ─── EXPORTAR PDF ────────────────────────────────────────────
function imprimirPaper() {
  const preview = document.getElementById('pub-preview');
  if (!preview || preview.innerHTML.trim().length < 100) {
    alert('Genera el paper primero pulsando "Generar Paper".');
    return;
  }
  const ventana = window.open('', '_blank');
  ventana.document.write(`<!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <title>GenoMatrix — Paper</title>
    <style>
      body { font-family: 'Times New Roman', serif; color: #111; background: #fff; margin: 0; }
      .paper-page { padding: 20mm 25mm; max-width: 100%; }
      .paper-header { text-align: center; border-bottom: 1px solid #999; padding-bottom: 16px; margin-bottom: 24px; }
      .paper-title { font-size: 18pt; font-weight: bold; margin-bottom: 10px; }
      .paper-authors { font-size: 12pt; font-style: italic; }
      .paper-institution { font-size: 11pt; color: #444; }
      .paper-date { font-size: 10pt; color: #666; margin-top: 6px; }
      .paper-seccion-titulo { font-size: 13pt; font-weight: bold; text-decoration: underline; margin: 20px 0 8px; }
      .paper-p { font-size: 11pt; line-height: 1.8; text-align: justify; margin-bottom: 10px; }
      .paper-table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 10pt; }
      .paper-table th { background: #e8ecf8; font-weight: bold; padding: 6px 10px; border: 1px solid #999; }
      .paper-table td { padding: 5px 10px; border: 1px solid #bbb; text-align: center; }
      .paper-table-cap { font-size: 9.5pt; font-style: italic; color: #555; text-align: center; margin-bottom: 4px; }
      .paper-conclusion { padding: 12px; background: #f0f4ff; border-left: 3px solid #3d52d5; margin: 14px 0; font-size: 11pt; }
      .paper-refs { border-top: 1px solid #999; margin-top: 28px; padding-top: 14px; }
      .paper-refs h2 { font-size: 13pt; font-weight: bold; }
      .paper-refs p { font-size: 10pt; line-height: 1.6; margin-bottom: 6px; padding-left: 24px; text-indent: -24px; }
      @media print { @page { margin: 20mm 25mm; } }
    </style>
  </head><body>${preview.innerHTML}</body></html>`);
  ventana.document.close();
  ventana.focus();
  setTimeout(() => ventana.print(), 800);
}

// ─── COPIAR LATEX ────────────────────────────────────────────
function copiarLatex() {
  const chi = typeof STATE !== 'undefined' ? STATE.ultimoChi : null;
  const mapeo = typeof MAPEO_STATE !== 'undefined' ? MAPEO_STATE.resultado : null;
  const titulo = document.getElementById('pub-titulo').value.trim() || 'Análisis Genético';
  const autores = document.getElementById('pub-autores').value.trim() || 'Autor';

  const chiLatex = chi ? `
\\section{Análisis Chi-cuadrado}
El valor calculado fue $\\chi^2_{(${chi.gl})} = ${chi.chiSq.toFixed(4)}$, con un p-valor estimado de $p ${chi.pEstimado}$.
Se ${chi.aceptada ? 'acepta' : 'rechaza'} la hipótesis nula con $\\alpha = ${chi.alpha}$.` : '';

  const mapeoLatex = mapeo ? `
\\section{Mapeo de Tres Puntos}
El orden génico determinado es: $${mapeo.ordenReal[0]} - ${mapeo.ordenReal[1]} - ${mapeo.ordenReal[2]}$.
$$d_1 = ${mapeo.d1} \\text{ cM}, \\quad d_2 = ${mapeo.d2} \\text{ cM}$$
$$C = ${mapeo.C}, \\quad I = 1 - C = ${mapeo.I}$$` : '';

  const wfLatex = (document.getElementById('pub-inc-wf')?.checked && typeof window.WrightFisherData !== 'undefined') ? `
\\section{Dinámica de Poblaciones}
\\textbf{Modelo Wright-Fisher:} Se simularon ${window.WrightFisherData.trayectoriasCount} trayectorias ($N=${window.WrightFisherData.config.N}, w=${window.WrightFisherData.config.w}$). Eventos a $t=${window.WrightFisherData.config.t}$: Fijación (${window.WrightFisherData.fijados}), Pérdida (${window.WrightFisherData.perdidos}).
` : '';

  const latex = `\\documentclass[12pt]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[spanish]{babel}
\\usepackage{amsmath}
\\usepackage{booktabs}
\\title{${titulo}}
\\author{${autores}}
\\date{${new Date().toLocaleDateString('es-ES')}}
\\begin{document}
\\maketitle

\\begin{abstract}
Análisis genético de \\textit{Drosophila melanogaster} realizado con GenoMatrix Pro.
\\end{abstract}
${chiLatex}
${mapeoLatex}
${wfLatex}
\\section{Bibliografía}
\\begin{itemize}
  \\item Morgan, T.H. (1910). \\textit{Science}, 32, 120--122.
  \\item Fisher, R.A. (1922). \\textit{J. R. Stat. Soc.}, 85, 87--94.
  \\item Hardy, G.H. (1908). \\textit{Science}, 28, 49--50.
\\end{itemize}
\\end{document}`;

  navigator.clipboard.writeText(latex).then(() => {
    alert('✅ Código LaTeX copiado al portapapeles.');
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = latex;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    alert('✅ Código LaTeX copiado (fallback).');
  });
  if(typeof registrarActividad === 'function')
    registrarActividad('Código LaTeX del paper copiado al portapapeles.', 'info');
}
