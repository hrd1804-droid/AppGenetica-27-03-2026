const GenoChallenge = (() => {
  let timerId = null;
  let seconds = 0;
  let currentTest = null;
  let aciertos = 0;
  let errores = 0;
  let pcrUsados = 0;
  let pistasUsadas = 0;

  const AUTO_CASES = [
    {
      titulo: 'Misterio Autosómico: El gen Ebony (e)',
      pista: 'Ebony (e) es recesivo autosómico. Si un hijo tiene fenotipo mutante, ¿qué debe haber aportado CADA padre?',
      hintBioquimico: 'La mutación ebony afecta la enzima N-B-alanil dopamina sintetasa, impidiendo la esclerotización normal y acumulando melanina.',
      mode: 'auto',
      options: ['e/e', 'e/+', '+/e', '+/+'],
      nodes: [
        { id: 'p1', sex: 'M', x: 200, y: 50, pheno: '🪰 Macho Normal', realGenotype: '+/e', answer: ['e/+', '+/e'] },
        { id: 'p2', sex: 'F', x: 400, y: 50, pheno: '🪰 Hembra Ebony', realGenotype: 'e/e', answer: ['e/e'] },
        { id: 'f1', sex: 'M', x: 200, y: 220, pheno: '🪰 Macho Ebony', realGenotype: 'e/e', answer: ['e/e'] },
        { id: 'f2', sex: 'F', x: 400, y: 220, pheno: '🪰 Hembra Normal', realGenotype: '+/e', answer: ['e/+', '+/e'] }
      ]
    },
    {
      titulo: 'Letalidad Categórica: El gen Curly (Cy)',
      pista: 'Curly (Cy) es dominante para las alas, pero letal en homocigosis (Cy/Cy nunca nacen).',
      hintBioquimico: 'La mutación Curly causa una alteración en la conformación de queratina de las alas, pero dos copias interrumpen funciones esenciales gástricas en la larva.',
      mode: 'auto',
      options: ['Cy/Cy', 'Cy/+', '+/Cy', '+/+'],
      nodes: [
        { id: 'p1', sex: 'M', x: 200, y: 50, pheno: '🪰 Macho Curly', realGenotype: 'Cy/+', answer: ['Cy/+', '+/Cy'] },
        { id: 'p2', sex: 'F', x: 400, y: 50, pheno: '🪰 Hembra Curly', realGenotype: 'Cy/+', answer: ['Cy/+', '+/Cy'] },
        { id: 'f1', sex: 'M', x: 150, y: 220, pheno: '🪰 Macho Curly', realGenotype: 'Cy/+', answer: ['Cy/+', '+/Cy'] },
        { id: 'f2', sex: 'F', x: 300, y: 220, pheno: '🪰 Hembra Normal', realGenotype: '+/+', answer: ['+/+'] },
        { id: 'f3', sex: 'F', x: 450, y: 220, pheno: '☠️ No nace (Letal)', realGenotype: 'Cy/Cy', answer: ['Cy/Cy'] }
      ]
    }
  ];

  const SEX_CASES = [
    {
      titulo: 'Misterio Sexual: Ojos Blancos (w)',
      pista: 'Morgan probó que w reside en el cromosoma X. Las hembras tienen XX, los machos XY.',
      hintBioquimico: 'El gen white (w) codifica un transportador ABC necesario para importar precursores de pigmentación (omocromos y pteridinas).',
      mode: 'sex',
      options: ['Xw/Xw', 'Xw/X+', 'X+/X+', 'Xw/Y', 'X+/Y'],
      nodes: [
        { id: 'p1', sex: 'M', x: 200, y: 50, pheno: '🪰 Macho Ojos Rojos', realGenotype: 'X+/Y', answer: ['X+/Y'] },
        { id: 'p2', sex: 'F', x: 400, y: 50, pheno: '🪰 Hembra Ojos Blc.', realGenotype: 'Xw/Xw', answer: ['Xw/Xw'] },
        { id: 'f1', sex: 'M', x: 200, y: 220, pheno: '🪰 Macho Ojos Blc.', realGenotype: 'Xw/Y', answer: ['Xw/Y'] },
        { id: 'f2', sex: 'F', x: 400, y: 220, pheno: '🪰 Hembra Ojos Rojos', realGenotype: 'Xw/X+', answer: ['Xw/X+', 'X+/Xw'] }
      ]
    },
    {
      titulo: 'Misterio Sexual: Yellow (y)',
      pista: 'Una hembra portadora cruza con un macho mutante (y).',
      hintBioquimico: 'El gen yellow codifica una proteína estructural secretada a la cutícula antes de la pigmentación final.',
      mode: 'sex',
      options: ['Xy/Xy', 'Xy/X+', 'X+/X+', 'Xy/Y', 'X+/Y'],
      nodes: [
        { id: 'p1', sex: 'M', x: 200, y: 50, pheno: '🪰 Macho Yellow', realGenotype: 'Xy/Y', answer: ['Xy/Y'] },
        { id: 'p2', sex: 'F', x: 400, y: 50, pheno: '🪰 Hembra Normal', realGenotype: 'Xy/X+', answer: ['Xy/X+', 'X+/Xy'] },
        { id: 'f1', sex: 'M', x: 100, y: 220, pheno: '🪰 Macho Yellow', realGenotype: 'Xy/Y', answer: ['Xy/Y'] },
        { id: 'f2', sex: 'M', x: 300, y: 220, pheno: '🪰 Macho Normal', realGenotype: 'X+/Y', answer: ['X+/Y'] },
        { id: 'f3', sex: 'F', x: 500, y: 220, pheno: '🪰 Hembra Yellow', realGenotype: 'Xy/Xy', answer: ['Xy/Xy'] }
      ]
    }
  ];

  function generateLinesForNodes(nodes) {
     const parents = nodes.filter(n => n.y < 100);
     const children = nodes.filter(n => n.y > 100);
     const p1 = parents[0];
     const p2 = parents[1];
     if(!p1 || !p2) return [];

     const lines = [];
     const midX = (p1.x + p2.x) / 2;
     const pY = p1.y + 40;
     const junY = pY + 40;
     
     lines.push({x1: p1.x, y1: pY, x2: p2.x, y2: pY});
     lines.push({x1: midX, y1: pY, x2: midX, y2: junY});
     
     if (children.length > 0) {
        const firstC = children[0];
        const lastC = children[children.length-1];
        lines.push({x1: firstC.x, y1: junY, x2: lastC.x, y2: junY});
        children.forEach(c => {
           lines.push({x1: c.x, y1: junY, x2: c.x, y2: c.y - 10});
        });
     }
     return lines;
  }

  function startTimer() {
    clearInterval(timerId);
    seconds = 0;
    pcrUsados = 0;
    pistasUsadas = 0;
    document.getElementById('gc-timer').textContent = '00:00';
    timerId = setInterval(() => {
      seconds++;
      const m = String(Math.floor(seconds / 60)).padStart(2, '0');
      const s = String(seconds % 60).padStart(2, '0');
      document.getElementById('gc-timer').textContent = `${m}:${s}`;
    }, 1000);
  }

  window.generateMolecularGel = function(nodeId) {
    if (!currentTest) return;
    const node = currentTest.nodes.find(n => n.id === nodeId);
    if (!node) return;
    
    pcrUsados++;
    // Get real genotype safely
    const parts = node.realGenotype.replace(/X|Y/g,'').split('/');
    const isHomozygous = parts.length < 2 || parts[0] === parts[1];
    
    let bands = '';
    // Representación visual en gel (WT arriba, Mutante abajo)
    if (isHomozygous) {
      const isWT = parts[0] === '+';
      bands = `<rect x="25" y="${isWT ? 60 : 100}" width="40" height="4" fill="#00ffff" opacity="0.8" rx="2" filter="blur(1px)"/>`;
    } else {
      bands = `
        <rect x="25" y="60" width="40" height="4" fill="#00ffff" opacity="0.8" rx="2" filter="blur(1px)"/>
        <rect x="25" y="100" width="40" height="4" fill="#00ffff" opacity="0.8" rx="2" filter="blur(1px)"/>
      `;
    }
    
    const svgGel = `
      <div style="background:#050510; border:2px solid #222; border-radius:6px; padding:10px; width:90px; height:150px; position:relative; margin: 10px auto;">
         <svg width="100%" height="100%">
           <text x="35" y="15" fill="#555" font-size="10" font-family="monospace">Gel PCR</text>
           <line x1="10" y1="25" x2="10" y2="125" stroke="#333" stroke-width="2"/>
           <line x1="5" y1="62" x2="15" y2="62" stroke="#444" stroke-width="1"/>
           <line x1="5" y1="102" x2="15" y2="102" stroke="#444" stroke-width="1"/>
           ${bands}
         </svg>
      </div>
    `;
    
    const fb = document.getElementById(`gcfb-${nodeId}`);
    if(fb) {
       fb.innerHTML = svgGel;
       fb.style.height = 'auto';
    }
  };

  function requestPista() {
     if(!currentTest) return;
     pistasUsadas++;
     if(typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo) {
        GenoGuide.mostrarHintInteractivo('BBDD Molecular', currentTest.hintBioquimico, document.getElementById('gc-workspace'));
     } else {
        alert("Pista Bioquímica:n" + currentTest.hintBioquimico);
     }
  }

  function generateChallenge(type) {
    const list = type === 'auto' ? AUTO_CASES : SEX_CASES;
    currentTest = list[Math.floor(Math.random() * list.length)];
    
    document.getElementById('gc-pista-box').innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div><strong>⚠️ ESTACIÓN DE DIAGNÓSTICO:</strong> ${currentTest.titulo}</div>
        <button class="btn-secondary" style="font-size:11px; padding:4px 8px; border-color:#00d4aa; color:#00d4aa;" onclick="GenoChallenge.requestPista()">🔬 Base Datos Molecular (-2 pts)</button>
      </div>
    `;
    const btnCorregir = document.getElementById('btn-corregir-gc');
    if(btnCorregir) btnCorregir.disabled = false;
    
    const ws = document.getElementById('gc-workspace');
    ws.innerHTML = '';
    
    const lines = generateLinesForNodes(currentTest.nodes);
    let svgHtml = `<svg width="100%" height="100%" style="position:absolute; top:0; left:0; pointer-events:none; z-index:0;">`;
    lines.forEach(l => {
       svgHtml += `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="rgba(0,212,170,0.5)" stroke-width="2"/>`;
    });
    svgHtml += `</svg>`;
    ws.innerHTML += svgHtml;

    // Build Select Options safely
    let optionsHtml = '<option value="" disabled selected>Bio-Chip...</option>';
    currentTest.options.forEach(opt => {
       optionsHtml += `<option value="${opt}">${opt}</option>`;
    });

    currentTest.nodes.forEach(n => {
       const badge = currentTest.mode === 'auto' ? '🧬 Aut' : (n.sex === 'F' ? 'XX' : 'XY');
       const nHtml = `
         <div class="gc-node" id="gcnode-${n.id}" style="position:absolute; left:${n.x}px; top:${n.y}px; transform:translate(-50%, 0); width:130px; background:var(--card-bg); border:1px solid rgba(255,255,255,0.1); border-radius:8px; display:flex; flex-direction:column; align-items:center; z-index:1; box-shadow:0 4px 15px rgba(0,0,0,0.6);">
            <div style="background:rgba(0,212,170,0.1); width:100%; text-align:center; padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.05); font-size:14px; font-weight:bold; color:var(--text-primary);">
               ${n.pheno}
            </div>
            <div style="padding:10px; text-align:center; width:100%;">
               <div style="display:flex; align-items:center; gap:4px; width:100%; margin-bottom:6px;">
                 <span style="font-size:10px; color:var(--text-secondary); background:rgba(255,255,255,0.05); padding:2px 4px; border-radius:3px;">${badge}</span>
                 <select id="gcsel-${n.id}" style="width:100%; border:1px solid rgba(99,120,255,0.4); background:#111; color:#00d4aa; text-align:center; font-family:monospace; border-radius:4px; padding:4px; cursor:pointer;">
                    ${optionsHtml}
                 </select>
               </div>
               <button onclick="generateMolecularGel('${n.id}')" style="background:transparent; border:1px solid rgba(255,255,255,0.2); color:rgba(255,255,255,0.6); font-size:9px; padding:2px 6px; border-radius:4px; cursor:pointer;" title="Extraer ADN y Correr Gel">🧬 Correr PCR</button>
               <div id="gcfb-${n.id}" style="font-size:10px; margin-top:5px; transition:all 0.3s;"></div>
            </div>
         </div>
       `;
       ws.innerHTML += nHtml;
    });

    startTimer();
    if(typeof registrarActividad === 'function') registrarActividad(`GenoChallenge Elite iniciado: ${currentTest.titulo}`, 'info');
  }

  function corregirExamen() {
    if (!currentTest) return;
    
    let allCorrect = true;
    let fallbackText = '';
    
    currentTest.nodes.forEach(n => {
       const inp = document.getElementById(`gcsel-${n.id}`);
       const fb = document.getElementById(`gcfb-${n.id}`);
       const val = inp.value;
       
       if (!val) {
          allCorrect = false;
          inp.style.borderColor = 'var(--accent-orange)';
          return;
       }

       // Quitar espacios para comparar
       const validOpts = n.answer.map(a => a.replace(/\s+/g, ''));
       const cleanVal = val.replace(/\s+/g, '');
       
       if (validOpts.includes(cleanVal)) {
          inp.style.borderColor = 'var(--accent-green)';
          inp.style.backgroundColor = 'rgba(0, 212, 170, 0.1)';
          if(!fb.innerHTML.includes('<svg')) fb.innerHTML = '<span style="color:var(--accent-green);">✓ Verificado</span>';
       } else {
          allCorrect = false;
          inp.style.borderColor = 'var(--accent-red)';
          inp.style.backgroundColor = 'rgba(255, 107, 107, 0.1)';
          
          // Pedagogy Feedback Injection
          if (currentTest.mode === 'sex' && n.sex === 'M' && cleanVal.includes('X') && !cleanVal.includes('Y')) {
             fallbackText = 'Error. Recuerda que los machos en Drosophila son hemicigóticos para el cromosoma X (XY); no pueden portar dos alelos asociados al X.';
          } else if (currentTest.titulo.includes('Curly') && cleanVal.includes('Cy/Cy')) {
             fallbackText = 'Incorrecto. Los individuos con fenotipo Curly (alas rizadas) viables en este pedigrí solo pueden ser heterocigotos, ya que el homocigoto dominante es letal antes de eclosionar.';
          } else if (!fallbackText) {
             fallbackText = `Inconsistencia detectada en ${n.pheno}. Identificaste ${val}, pero esto viola las reglas de segregación paterna o la presencia de letalidad.`;
          }
          if(!fb.innerHTML.includes('<svg')) fb.innerHTML = `<span style="color:var(--accent-red);">✗ Rechazado</span>`;
       }
    });

    if (allCorrect) {
       clearInterval(timerId);
       aciertos++;
       document.getElementById('gc-aciertos').textContent = aciertos;
       const btnCorregir = document.getElementById('btn-corregir-gc');
       if(btnCorregir) btnCorregir.disabled = true;
       
       if(typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo) {
          GenoGuide.mostrarHintInteractivo('¡Diagnóstico Excelente!', `Resolviste el pedigrí a la perfección en ${document.getElementById('gc-timer').textContent}. Has demostrado sólidas bases moleculares.`, document.getElementById('gc-workspace'));
       } else {
          document.getElementById('gc-pista-box').innerHTML = `<strong>¡EXCELENTE!</strong> Diagnóstico preciso en ${document.getElementById('gc-timer').textContent}.`;
       }
    } else {
       errores++;
       document.getElementById('gc-errores').textContent = errores;
       if(typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo && fallbackText) {
          GenoGuide.mostrarHintInteractivo('Atención Pedagógica (GenoGuide)', fallbackText, document.getElementById('gc-workspace'));
       } else {
          document.getElementById('gc-pista-box').innerHTML = `<strong>⚠️ OBSERVACIÓN CLÍNICA:</strong><br>${fallbackText}`;
       }
    }
  }

  function sendToPublisher() {
    if (!currentTest) return;
    window.GenoChallengeResults = {
       titulo: currentTest.titulo,
       aciertos: aciertos,
       errores: errores,
       tiempo: document.getElementById('gc-timer').textContent || "No culminado",
       pcr_extraidos: pcrUsados,
       dificultad_mode: currentTest.mode === 'auto' ? 'Mendeliana Crítica' : 'Interacción Sexual',
       precisión: aciertos > 0 ? ((aciertos / (aciertos + errores)) * 100).toFixed(1) + '%' : '0%'
    };

    const cb = document.getElementById('pub-inc-genochallenge');
    if (cb) cb.checked = true;

    if(typeof showModule === 'function') showModule('publisher');
    if(typeof generarPaper === 'function') generarPaper();
    if(typeof registrarActividad === 'function') registrarActividad(`Resultados de nivel universitario traspasados a GenoPublisher.`, 'success');
  }

  function launchSpecialPreset(mStr, fStr, title) {
     // For Elite version, dynamic integration from presets remains simplified but forces the Bio-Chip interface
     const parseToGenotype = (str, sex) => {
        const codes = str.split(',').map(s => s.trim()).filter(Boolean);
        if (codes.length === 0 || codes[0] === '+') return sex === 'M' ? ['X+', 'Y'] : ['+', '+'];
        
        const isSexLinked = codes.some(c => {
           const a = typeof ALLELE_DB !== 'undefined' ? ALLELE_DB.find(x => x.code === c) : { linkage: '' };
           return a && a.linkage === 'I';
        });

        if (isSexLinked) {
           const x = codes.find(c => {
               const a = typeof ALLELE_DB !== 'undefined' ? ALLELE_DB.find(o => o.code === c) : null;
               return a && a.linkage === 'I';
           }) || '+';
           if (sex === 'M') return [`X${x}`, 'Y'];
           else return [`X${x}`, 'X+'];
        } else {
           const g = codes[0];
           return [g, '+']; // simplified
        }
     };

     const mAlleles = parseToGenotype(mStr, 'M');
     const fAlleles = parseToGenotype(fStr, 'F');
     const mode = (mStr + fStr).includes('w') || (mStr + fStr).includes('y') ? 'sex' : 'auto';

     let p1Pheno = '🪰 Macho Mutante';
     let p2Pheno = '🪰 Hembra Mutante';
     if(typeof PedigreeEngine !== 'undefined') {
         p1Pheno = PedigreeEngine._computePhenotype(mAlleles);
         p2Pheno = PedigreeEngine._computePhenotype(fAlleles);
     }

     currentTest = {
        titulo: `Cepa LIMS: ${title}`,
        pista: `Estás analizando la herencia desde tu cepa guardada.`,
        hintBioquimico: 'Análisis customizado por usuario. Revisa las leyes de Mendel.',
        mode: mode,
        options: ['+/+', '+/Y', 'Mut/Mut', 'Mut/+', 'Mut/Y'], // Simplified for custom preset fallback
        nodes: [
          { id:'p1', sex:'M', x:200, y:50, pheno: p1Pheno, realGenotype: typeof PedigreeEngine !== 'undefined' ? PedigreeEngine._genotypeString({sex:'M', alleles: mAlleles}) : 'WT', answer: [''] },
          { id:'p2', sex:'F', x:400, y:50, pheno: p2Pheno, realGenotype: typeof PedigreeEngine !== 'undefined' ? PedigreeEngine._genotypeString({sex:'F', alleles: fAlleles}) : 'WT', answer: [''] }
        ]
     };

     document.getElementById('gc-pista-box').innerHTML = `<strong>🎯 DIAGNÓSTICO EN CAMPO:</strong> ${currentTest.titulo}`;
     const btnCorregir = document.getElementById('btn-corregir-gc');
     if(btnCorregir) btnCorregir.disabled = false;
     
     const ws = document.getElementById('gc-workspace');
     ws.innerHTML = '<div style="background:rgba(255,255,255,0.05); padding:20px; border-radius:8px; text-align:center; position:absolute; top:20%; width:80%; left:10%;">El entorno Elite requiere genotipos pre-estructurados completos para la simulación de geles. Usa los casos de misterios precargados para la experiencia de Bioquímica completa.</div>';
  }

  return { generateChallenge, corregirExamen, sendToPublisher, launchSpecialPreset, requestPista };
})();
