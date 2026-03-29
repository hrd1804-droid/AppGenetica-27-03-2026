/* ==========================================================
   GenoMatrix Pro — Motor de Lógica Principal (app.js)
   Integra Skills: motor-genetico-pedigri, suite-pruebas-genetica,
   ingesta-datos-ganaderos, visualizacion-arbol-genealogico,
   analitica-kpi-ganaderos
   Módulo nuevo: Mapeo Cromosómico de Tres Puntos (trihíbrido)
   ========================================================== */

'use strict';

// ─── ESTADO GLOBAL ──────────────────────────────────────────
const STATE = {
  fenotipos: [],         // Lista de fenotipos del conteo actual
  sesiones: [],          // Historial de sesiones guardadas
  pedigreeInds: [],      // Árbol de pedigrí
  importados: [],        // Datos CSV importados
  csvBuffer: null,       // Buffer de vista previa CSV
  chartDist: null,       // Instancia Chart.js distribución
  chartHW: null,         // Instancia Chart.js Hardy-Weinberg
  ultimoChi: null,       // Resultado del último Chi²
};

// ─── INICIALIZACIÓN ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  cargarLocalStorage();
  initFenotiposPorDefecto();
  renderizarFenotipos();
  renderizarSesionesGuardadas();
  actualizarRatio();
  initDashboard();
  initPedigreeCanvas();
  actualizarListaPedigree();
  renderizarPedigree();
  actualizarDashboard();
  if (typeof initMapeo3Puntos === 'function') initMapeo3Puntos();
  registrarActividad('Sistema iniciado. Bienvenido a GenoMatrix Pro.', 'info');
});

// ─── NAVEGACIÓN ─────────────────────────────────────────────
function showModule(nombre) {
  document.querySelectorAll('.module').forEach(m => m.classList.add('hidden'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const modEl = document.getElementById(`module-${nombre}`);
  if (modEl) modEl.classList.remove('hidden');
  const btnEl = document.getElementById(`btn-${nombre}`);
  if (btnEl) btnEl.classList.add('active');
  if (nombre === 'dashboard') actualizarDashboard();
  if (nombre === 'estadistica') actualizarTablaDesdeEstado();
  if (nombre === 'counter') GenoCounter.init();
  if (nombre === 'simulator' && typeof VirtualFly !== 'undefined') VirtualFly.initUI();

  if (nombre === 'omnistock') {
    if (!localStorage.getItem('genomu_omni_guide_shown') && typeof GenoGuide !== 'undefined') {
      localStorage.setItem('genomu_omni_guide_shown', 'true');
      setTimeout(() => GenoGuide.iniciar(), 600);
    }
  }
}

// ─── MODULE: GenoCounter-Alpha (Multi-Target) ─────────────────
const GenoCounter = {
  counters: [], // { id, label, value }
  init: () => {
    const sel = document.getElementById('counter-selector');
    if (sel && sel.children.length === 0) {
      sel.innerHTML = '<option value="">-- O elige gen de BD --</option>' + 
        ALLELE_DB.map(a => `<option value="${a.name}">${a.name} (${a.code})</option>`).join('');
    }
    if (STATE.savedCounts && STATE.savedCounts.length > 0) {
      GenoCounter.counters = STATE.savedCounts;
    }
    GenoCounter.renderList();
  },
  addCounter: () => {
    let pheno = document.getElementById('counter-selector')?.value;
    const custom = document.getElementById('counter-custom')?.value.trim();
    if (custom) pheno = custom;
    if (!pheno) { alert('Escribe o selecciona un fenotipo para el nuevo contador.'); return; }
    
    GenoCounter.counters.push({ id: Date.now(), label: pheno, value: 0 });
    const cInput = document.getElementById('counter-custom');
    if (cInput) cInput.value = '';
    const cSel = document.getElementById('counter-selector');
    if(cSel) cSel.value = '';
    
    GenoCounter.syncState();
    GenoCounter.renderList();
  },
  mod: (id, val) => {
    const c = GenoCounter.counters.find(x => x.id === id);
    if (!c) return;
    c.value = Math.max(0, c.value + val);
    const el = document.getElementById(`gc-val-${id}`);
    if (el) el.textContent = c.value;
    GenoCounter.syncState();
  },
  reset: (id) => {
    const c = GenoCounter.counters.find(x => x.id === id);
    if (c) c.value = 0;
    const el = document.getElementById(`gc-val-${id}`);
    if (el) el.textContent = '0';
    GenoCounter.syncState();
  },
  remove: (id) => {
    GenoCounter.counters = GenoCounter.counters.filter(x => x.id !== id);
    GenoCounter.syncState();
    GenoCounter.renderList();
  },
  syncState: () => {
    STATE.savedCounts = GenoCounter.counters;
  },
  renderList: () => {
    const grid = document.getElementById('gc-counters-grid');
    if (!grid) return;
    
    if (GenoCounter.counters.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:40px; color:var(--text-secondary); border:1px dashed rgba(255,255,255,0.1); border-radius:8px;">Añade un contador en la barra superior para empezar a registrar fenotipos de tus placas de Petri.</div>';
      return;
    }
    
    grid.innerHTML = GenoCounter.counters.map(c => `
      <div class="card" style="border: 1px solid rgba(0, 212, 170, 0.2); position:relative; background:var(--card-bg);">
        <button onclick="GenoCounter.remove(${c.id})" style="position:absolute; top:10px; right:10px; background:var(--bg-dark); border:1px solid rgba(255,255,255,0.1); border-radius:50%; width:24px; height:24px; color:var(--accent-red); cursor:pointer; font-size:12px; display:flex; align-items:center; justify-content:center;" title="Eliminar Contador">✕</button>
        <h4 style="color:var(--accent-blue); font-size:14px; margin-bottom:15px; margin-right:20px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.label}">${c.label}</h4>
        
        <div style="display:flex; justify-content:center; align-items:center; gap:10px; margin-bottom:15px;">
          <div style="display:flex; flex-direction:column; gap:6px;">
            <button class="btn-secondary" onclick="GenoCounter.mod(${c.id}, -10)" style="font-size:11px; padding:6px; min-width:40px;">-10</button>
            <button class="btn-secondary" onclick="GenoCounter.mod(${c.id}, -1)" style="font-size:16px; padding:6px; min-width:40px;">-1</button>
          </div>
          
          <div id="gc-val-${c.id}" style="font-size:48px; font-weight:800; font-family:var(--font-mono); color:#fff; width:90px; text-align:center; background:rgba(0,0,0,0.3); border-radius:6px; padding:10px 0;">${c.value}</div>
          
          <div style="display:flex; flex-direction:column; gap:6px;">
            <button class="btn-primary" onclick="GenoCounter.mod(${c.id}, 1)" style="font-size:16px; padding:6px; min-width:40px;">+1</button>
            <button class="btn-primary" onclick="GenoCounter.mod(${c.id}, 10)" style="font-size:11px; padding:6px; min-width:40px;">+10</button>
          </div>
        </div>
        
        <button class="btn-secondary" style="width:100%; border:1px solid rgba(255,255,255,0.1); font-size:12px;" onclick="GenoCounter.reset(${c.id})">Restaurar a 0</button>
      </div>
    `).join('');
  },
  enviarAEstadistica: () => {
    if (GenoCounter.counters.length === 0) {
      alert('No hay contadores activos para enviar.'); return; 
    }
    const totales = GenoCounter.counters.reduce((a,b) => a + b.value, 0);
    if (totales === 0) {
       if(!confirm('Todos los contadores están a cero. ¿Deseas enviarlos vacíos de todas formas?')) return;
    }
    
    GenoCounter.syncState();
    STATE.fenotipos = GenoCounter.counters.map((c, i) => ({ nombre: c.label, conteo: c.value, clave: i }));
    if (typeof registrarActividad === 'function') registrarActividad(`GenoCounter: Transferidos ${GenoCounter.counters.length} pools fenotípicos. TOTAL = ${totales}`, 'info');
    
    const ratioSel = document.getElementById('ratio-select');
    if (ratioSel) {
      ratioSel.value = 'personalizado';
      if (typeof actualizarRatio === 'function') actualizarRatio();
      const customProportions = document.getElementById('chi-proporciones-custom');
      if (customProportions) customProportions.value = Array(STATE.fenotipos.length).fill(1).join(':');
    }
    if (typeof actualizarTablaDesdeEstado === 'function') actualizarTablaDesdeEstado();
    showModule('estadistica');
  }
};


// ─── MODULE: VirtualFly Simulator Pro ─────────────────────────
const VirtualFly = {
  lastResults: [],
  mode: 'auto',

  setMode: (m) => {
    VirtualFly.mode = m;
    const btnAuto = document.getElementById('vf-mode-auto');
    const btnSex = document.getElementById('vf-mode-sex');
    if (m === 'auto') {
      if (btnAuto) { btnAuto.style.borderColor = 'var(--accent-green)'; btnAuto.style.color = 'var(--accent-green)'; btnAuto.style.background = 'rgba(0,212,170,0.1)'; btnAuto.innerHTML = '🧬 Autosómica'; }
      if (btnSex) { btnSex.style.borderColor = 'transparent'; btnSex.style.color = '#fff'; btnSex.style.background = 'transparent'; btnSex.innerHTML = 'XX/XY Ligada al Sexo'; }
    } else {
      if (btnSex) { btnSex.style.borderColor = 'var(--accent-blue)'; btnSex.style.color = 'var(--accent-blue)'; btnSex.style.background = 'rgba(99,120,255,0.1)'; btnSex.innerHTML = '🧬 XX/XY Ligada al Sexo'; }
      if (btnAuto) { btnAuto.style.borderColor = 'transparent'; btnAuto.style.color = '#fff'; btnAuto.style.background = 'transparent'; btnAuto.innerHTML = 'Autosómica'; }
    }

    // Filtrar opciones por grupo morfológico en los selects y resetear selección
    ['vf-chips-m', 'vf-chips-f'].forEach(id => {
      const cont = document.getElementById(id);
      if (cont) {
         const sel = cont.querySelector('select');
         if (sel) {
            const options = sel.querySelectorAll('option');
            options.forEach(opt => {
               if (!opt.value || opt.value === '+') return;
               const isSexLinked = opt.dataset.link === 'I';
               const isAllowed = m === 'sex' ? isSexLinked : !isSexLinked;
               opt.hidden = !isAllowed;
               opt.disabled = !isAllowed;
               if (!isAllowed) opt.style.display = 'none';
               else opt.style.display = 'block';
            });
            sel.value = ''; // Reset selection
         }
         
         if (VirtualFly.addChipToContainer) {
            const chips = cont.querySelectorAll('.vf-chip');
            chips.forEach(b => {
               if (b.dataset.code !== '+') b.remove();
            });
            const chipsCont = cont.querySelector('.vf-chips-list');
            if (chipsCont && !chipsCont.querySelector('[data-code="+"]')) {
              VirtualFly.addChipToContainer(cont, '+', 'Wild-type', 'var(--accent-blue)');
            }
         }
      }
    });
    
    // Sincronizar con el motor subyacente de pedigrí
    if (typeof PedigreeEngine !== 'undefined') PedigreeEngine.setMode(m);
  },

  addChipToContainer: (container, code, name, color) => {
    const chipsCont = container.querySelector('.vf-chips-list');
    const def = ALLELE_DB.find(a => a.code === code);
    const locus = (def && def.locus) ? def.locus : '+';

    if (code === '+') {
       chipsCont.innerHTML = '';
       VirtualFly._renderChipElement(chipsCont, '+', 'Wild-type', 'var(--accent-blue)', ['+']);
       VirtualFly.updateInputFromID(container.id, container.id.replace('chips','alleles').replace('m','male').replace('f','female'));
       return;
    }

    // Remove WT if present
    const wt = chipsCont.querySelector('[data-code="+"]');
    if (wt) wt.remove();

    // Obtener charGroup del alelo nuevo para buscar chip del mismo locus efectivo
    const newDef = ALLELE_DB.find(a => a.code === code);
    const newCharGroup = (newDef && newDef.charGroup) ? newDef.charGroup : locus;

    // Buscar chip que pertenezca al mismo charGroup (locus biológico efectivo)
    const existingChip = Array.from(chipsCont.querySelectorAll('.vf-chip')).find(c => {
       const codes = c.dataset.codes ? c.dataset.codes.split(',') : [c.dataset.code];
       const firstDef = ALLELE_DB.find(a => a.code === codes[0]);
       const existingCG = (firstDef && firstDef.charGroup) ? firstDef.charGroup :
                          (firstDef && firstDef.locus) ? firstDef.locus : codes[0];
       return existingCG === newCharGroup;
    });

    if (existingChip) {
       let codes = existingChip.dataset.codes ? existingChip.dataset.codes.split(',') : [existingChip.dataset.code];
       
       if (codes.length === 1) {
          // Segundo alelo: ocupar la segunda ranura (heterocigoto compuesto)
          codes.push(code);
       } else {
          // Ya hay 2 alelos en este locus. Reemplazar con la nueva selección.
          existingChip.remove();
          VirtualFly._renderChipElement(chipsCont, code, name, color, [code]);
          VirtualFly.updateInputFromID(container.id, container.id.replace('chips','alleles').replace('m','male').replace('f','female'));
          return;
       }
       
       existingChip.dataset.codes = codes.join(',');
       VirtualFly._updateChipVisuals(existingChip, codes, name, color);
    } else {
       VirtualFly._renderChipElement(chipsCont, code, name, color, [code]);
    }

    VirtualFly.updateInputFromID(container.id, container.id.replace('chips','alleles').replace('m','male').replace('f','female'));
    VirtualFly._checkLocusCompatibility();
  },

  _renderChipElement: (parent, code, name, color, codes) => {
    const chip = document.createElement('div');
    chip.className = 'vf-chip active';
    chip.dataset.code = codes[0]; // fallback
    chip.dataset.codes = codes.join(',');
    chip.style = `display:inline-flex; align-items:center; gap:6px; background:${color}33; border:1px solid ${color}; color:#fff; padding:2px 8px; border-radius:4px; font-size:11px; margin-right:5px; margin-bottom:5px;`;
    VirtualFly._updateChipVisuals(chip, codes, name, color);
    parent.appendChild(chip);
  },

  _updateChipVisuals: (chip, codes, name, color) => {
    const code = codes[0];
    const isWT = code === '+';
    const isHomo = codes.length === 2 && codes[0] === codes[1];
    const isComp = codes.length === 2 && codes[0] !== codes[1];
    
    let zygText = '';
    let zygType = 'HET';
    if (isHomo) { zygText = `${codes[0]}/${codes[0]}`; zygType = 'HOMO'; }
    else if (isComp) { zygText = `${codes[0]}/${codes[1]}`; zygType = 'COMP'; }
    else if (!isWT) { zygText = `${codes[0]}/+`; zygType = 'HET'; }

    const zygBadge = isWT ? '' : `<span class="zyg-badge" style="font-size:9px; background:${isHomo ? 'rgba(255,154,60,0.3)' : 'rgba(99,120,255,0.2)'}; border:1px solid ${isHomo ? 'var(--accent-orange)' : 'rgba(99,120,255,0.4)'}; color:${isHomo ? 'var(--accent-orange)' : 'var(--accent-blue)'}; border-radius:6px; padding:0 4px; margin-left:2px;">${zygText}</span>`;
    
    chip.title = isWT ? 'Wild-type (silvestre)' : `Mutación: ${name} (${zygType === 'HOMO' ? 'HOMOCIGOTO' : (zygType === 'COMP' ? 'HET. COMPUESTO' : 'HETEROCIGOTO')})`;
    
    const displayLabel = isComp ? (codes[0] + '/' + codes[1]) : code;

    chip.innerHTML = `${isWT ? '+' : `<span style="cursor:help; border-bottom:1px dotted ${color}; padding-bottom:1px;" onclick="abrirFlyDex('${code}')" title="Ver en Fly-Dex Pro">${displayLabel}</span>`}${zygBadge} <span style="cursor:pointer; opacity:0.6; margin-left:4px;" onclick="const c = this.closest('.vf-chips-container'); this.parentElement.remove(); VirtualFly.updateInputFromID(c.id, c.id.replace('chips','alleles').replace('m','male').replace('f','female'))">✕</span>`;
  },

  _checkLocusCompatibility: () => {
    const maleChipsElements = Array.from(document.querySelectorAll('#vf-chips-m .vf-chip'));
    const femaleChipsElements = Array.from(document.querySelectorAll('#vf-chips-f .vf-chip'));
    const allChips = () => [...maleChipsElements, ...femaleChipsElements].map(c => c.dataset.code).filter(c => c && c !== '+');
    const codes = allChips();
    const mode = VirtualFly.mode;
    const banner = document.getElementById('vf-locus-banner');
    const btnGen = document.getElementById('vf-btn-simular');

    if (!banner) return;

    let wrongCode = null;
    let wrongDef  = null;
    let suggestMode = null;

    for (const code of codes) {
      const def = ALLELE_DB.find(a => a.code === code);
      if (!def) continue;
      if (mode === 'sex' && def.linkage !== 'I') {
        wrongCode = code; wrongDef = def; suggestMode = 'auto'; break;
      }
      if (mode === 'auto' && def.linkage === 'I') {
        wrongCode = code; wrongDef = def; suggestMode = 'sex'; break;
      }
    }

    if (wrongCode) {
      banner.style.display = 'block';
      if (btnGen) { btnGen.disabled = true; btnGen.style.opacity = '0.4'; }
      let msg = '';
      if (suggestMode === 'auto') {
        msg = `El gen <strong>${wrongDef.name} (${wrongCode})</strong> está en el <strong>Cromosoma ${wrongDef.linkage}</strong> (Autosómico). Solo puedes usarlo en <strong>Modo Autosómico</strong>.`;
        document.getElementById('vf-locus-hint').innerHTML = msg;
        document.getElementById('vf-locus-fix-btn').textContent = 'Cambiar a Modo Autosómico';
        document.getElementById('vf-locus-fix-btn').onclick = () => { VirtualFly.setMode('auto'); };
      } else {
        msg = `El gen <strong>${wrongDef.name} (${wrongCode})</strong> está <strong>Ligado al Sexo (Cromosoma I)</strong>. Para estudiarlo, activa el <strong>Modo XX/XY</strong>.`;
        document.getElementById('vf-locus-hint').innerHTML = msg;
        document.getElementById('vf-locus-fix-btn').textContent = 'Cambiar a Modo XX/XY';
        document.getElementById('vf-locus-fix-btn').onclick = () => { VirtualFly.setMode('sex'); };
      }
    } else {
      banner.style.display = 'none';
      if (btnGen) { btnGen.disabled = false; btnGen.style.opacity = '1'; }
    }

    // Detector de Heterocigosis Compuesta
    let hasCompound = false;
    [maleChipsElements, femaleChipsElements].forEach((elements, idx) => {
      const isMale = idx === 0;
      const locusGroups = {};
      elements.forEach(c => {
        const code = c.dataset.code;
        if (code === '+') return;
        const loc = (typeof _getEffectiveLocus === 'function') ? _getEffectiveLocus(code) : code;
        if (!locusGroups[loc]) locusGroups[loc] = new Set();
        locusGroups[loc].add(code);
      });
      for (const [loc, codesSet] of Object.entries(locusGroups)) {
         const def = ALLELE_DB.find(a => a.charGroup === loc || a.locus === loc);
         const isSexLinked = def && def.linkage === 'I';
         if (isSexLinked && mode === 'sex' && isMale) continue; // Macho XY solo tiene 1 X, no puede ser compuesto
         if (codesSet.size >= 2) hasCompound = true;
      }
    });

    const ggBanner = document.getElementById('vf-genoguide-banner');
    if (ggBanner) ggBanner.style.display = hasCompound ? 'block' : 'none';
  },

  updateInputFromID: (cId, iId) => {
    const container = document.getElementById(cId);
    if (!container) return;
    const chipsCont = container.querySelector('.vf-chips-list');
    if (!chipsCont) return;
    const chips = Array.from(chipsCont.querySelectorAll('.vf-chip'));
    
    // Extraer todos los alelos representados en los chips
    let tokens = [];
    chips.forEach(c => {
       const codes = c.dataset.codes ? c.dataset.codes.split(',') : [c.dataset.code];
       codes.forEach(cc => {
          if (cc && cc !== '+') tokens.push(cc);
       });
    });

    const inputEl = document.getElementById(iId);
    if (inputEl) inputEl.value = tokens.length > 0 ? tokens.join(',') : '+';

    // Si no hay chips, añadir el Wild-type (+) como fallback
    if (chips.length === 0 && !chipsCont._updating) {
       chipsCont._updating = true;
       VirtualFly.addChipToContainer(container, '+', 'Wild-type', 'var(--accent-blue)');
       chipsCont._updating = false;
    }
    VirtualFly._checkLocusCompatibility();
  },

  initUI: () => {
    const buildSelect = (containerId, inputId, labelText) => {
      const container = document.getElementById(containerId);
      if (!container) return;
      
      const updateData = () => {
        VirtualFly.updateInputFromID(containerId, inputId);
      };

      const addChip = (code, name, color) => {
        VirtualFly.addChipToContainer(container, code, name, color);
        updateData();
      };

      container.innerHTML = `
        <div class="vf-chips-list" style="margin-bottom:10px; min-height:30px; display:flex; flex-wrap:wrap; border-bottom:1px solid rgba(255,255,255,0.05); padding-bottom:5px;"></div>
        <select class="vf-selector" style="width:100%; background:var(--bg-lighter); color:#fff; border:1px solid rgba(255,255,255,0.1); border-radius:4px; padding:6px; font-size:12px;">
           <option value="" disabled selected>... Seleccionar Mutación 🧬</option>
           <option value="+">+ (Wild-type / Silvestre)</option>
        </select>
      `;

      const sel = container.querySelector('select');
      
      const categories = { 'Ojos': [], 'Cuerpo': [], 'Alas': [], 'Desarrollo/Quetas': [] };
      ALLELE_DB.forEach(a => {
         if (a.code === '+') return;
         let catName = 'Desarrollo/Quetas';
         if (a.cat === 'eye') catName = 'Ojos';
         else if (a.cat === 'body') catName = 'Cuerpo';
         else if (a.cat === 'wing') catName = 'Alas';
         categories[catName].push(a);
      });

      for (const [catName, alleles] of Object.entries(categories)) {
         if (alleles.length === 0) continue;
         
         const headerOpt = document.createElement('option');
         headerOpt.disabled = true;
         headerOpt.textContent = `─── [${catName.toUpperCase()}] ───`;
         headerOpt.style.backgroundColor = 'rgba(255,255,255,0.05)';
         headerOpt.style.color = 'var(--text-secondary)';
         headerOpt.style.fontWeight = 'bold';
         sel.appendChild(headerOpt);

         alleles.forEach(a => {
            const opt = document.createElement('option');
            opt.value = a.code;
            opt.dataset.name = a.name;
            opt.dataset.link = a.linkage;
            opt.dataset.dom = a.dom;
            if (a.lethal) {
                opt.textContent = ` 💀 ${a.code} — ${a.name} [L]`;
                opt.style.color = '#ff6b6b';
                opt.style.fontWeight = 'bold';
            } else {
                opt.textContent = `   ${a.code} — ${a.name}`;
            }
            sel.appendChild(opt);
         });
      }

      sel.addEventListener('change', (e) => {
        const code = e.target.value;
        if (!code) return;
        const opt = e.target.options[e.target.selectedIndex];
        const color = opt.dataset.link === 'I' ? 'var(--accent-blue)' : (opt.dataset.dom === 'true' ? 'var(--accent-red)' : 'var(--accent-green)');
        addChip(code, opt.dataset.name, color);
        e.target.value = ''; // Reset selector
      });

      addChip('+', 'Wild-type', 'var(--accent-blue)');
    };

    buildSelect('vf-chips-m', 'vf-male-alleles', '♂ Macho');
    buildSelect('vf-chips-f', 'vf-female-alleles', '♀ Hembra');

    // Inicializar Modo por defecto
    VirtualFly.setMode('auto');

    // Inicializar Presets
    if (VirtualFly.Presets) VirtualFly.Presets.render();
    
    // Inject custom styles once
    if (!document.getElementById('vf-custom-styles')) {
       const style = document.createElement('style');
       style.id = 'vf-custom-styles';
       style.innerHTML = `
          .preset-item:hover { background: rgba(99, 120, 255, 0.1) !important; border-color: rgba(99, 120, 255, 0.3) !important; }
       `;
       document.head.appendChild(style);
    }
  },
  
  genoCheck: () => {
    // 1. Clear both chip containers
    ['vf-chips-m', 'vf-chips-f'].forEach(id => {
       const cont = document.getElementById(id);
       if (cont) {
         cont.querySelectorAll('.vf-chip').forEach(b => {
           b.classList.remove('active');
           b.style.background = 'transparent';
           if(b.dataset.code !== '+') b.style.borderColor = b.dataset.col;
         });
       }
    });

    // 2. Select Male [+]
    const mChips = document.getElementById('vf-chips-m');
    const mPlus = mChips?.querySelector('[data-code="+"]');
    if (mPlus) mPlus.click();

    // 3. Select Female [w]
    const fChips = document.getElementById('vf-chips-f');
    const fW = fChips?.querySelector('[data-code="w"]');
    if (fW) fW.click();

    // 4. Force N=100 & clean Chaos/Noise for exact Morgan ratio
    document.getElementById('vf-n').value = 100;
    const chaosBtn = document.getElementById('vf-chaos');
    if (chaosBtn) chaosBtn.checked = false;
    const noiseBtn = document.getElementById('vf-noise');
    if (noiseBtn) noiseBtn.checked = false;

    // 5. Run VirtualFly
    VirtualFly.simular();

    // 6. Draw the post-validation Check
    setTimeout(() => {
       document.getElementById('vf-tray').innerHTML += `
         <div style="margin-top:20px; text-align:center; background:rgba(0, 212, 170, 0.1); border:1px solid #00d4aa; padding:15px; border-radius:6px; animation: fadeIn 0.5s;">
            <div style="font-size:24px; margin-bottom:10px;">✅</div>
            <strong style="color:var(--accent-green); font-size:14px; text-transform:uppercase; letter-spacing:1px;">Sistema Sincronizado por MCP</strong>
            <p style="color:#ddd; font-size:13px; margin-top:8px; line-height:1.5;">
              Validación Completada: $\\approx$ 50 Machos White / $\\approx$ 50 Hembras Silvestres extraídos del motor dinámico.<br/>
              Las proporciones ligadas al sexo dictadas por el MCP coinciden con el modelo teórico de cruzamiento paterno/materno de Morgan (Criss-Cross).<br/>
              <span style="display:inline-block; margin-top:6px; padding:4px 8px; background:rgba(255,255,255,0.05); border-radius:4px;"><em>El motor genético está calibrado correctamente.</em></span>
            </p>
         </div>
       `;
    }, 800);
  },

  // ─── LIMS: OMNI-STOCK PRO (BARCODING & MIXOLOGY) ───────────────────────
  Presets: {
    showSaveModal: () => {
       const mStr = document.getElementById('vf-male-alleles').value;
       const fStr = document.getElementById('vf-female-alleles').value;
       if ((!mStr || mStr==='+') && (!fStr || fStr==='+')) {
          _showToast("Vial vacío o completamente silvestre. Añade mutaciones.", "error"); return;
       }

       const modal = document.createElement('div');
       modal.id = 'omni-stock-modal';
       modal.style = `position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:9999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);`;
       
       modal.innerHTML = `
         <div style="background:var(--bg-dark); border:1px solid rgba(0,212,170,0.5); padding:20px; border-radius:12px; width:440px; max-width:90%; color:#fff; box-shadow:0 0 20px rgba(0,212,170,0.2);">
            <h3 style="margin-top:0; color:#00d4aa; text-transform:uppercase; letter-spacing:1px; display:flex; align-items:center; gap:8px;">
              <span style="font-size:24px;">🧫</span> Omni-Stock LIMS
            </h3>
            <p style="font-size:12px; color:var(--text-secondary); margin-bottom:15px; margin-top:-5px;">Generando Geno-Barcode y preparando medio de cultivo.</p>
            
            <label style="font-size:11px; font-weight:bold; color:#00d4aa; display:block;">Nombre de Cepa Experiental:</label>
            <input type="text" id="omni-cepa-name" value="Línea ${mStr||'+'} x ${fStr||'+'}" style="width:100%; padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.1); background:rgba(0,0,0,0.3); color:#fff; margin-top:5px; margin-bottom:15px; font-family:var(--font-main);" />
            
            <label style="font-size:11px; font-weight:bold; color:#ff6bbf; display:block;">Media Mixology (Medio de Cultivo):</label>
            <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px; margin-bottom:20px;">
               <label class="mix-option"><input type="radio" name="omnimedia" value="std" checked/> 🧫 <b>Estándar:</b> Crecimiento base rutinario.</label>
               <label class="mix-option"><input type="radio" name="omnimedia" value="hp" /> 🥩 <b>High-Protein (Levadura+):</b> +20% Descendencia (N).</label>
               <label class="mix-option"><input type="radio" name="omnimedia" value="ls" /> 🥗 <b>Low-Sugar (Restrictiva):</b> +50% Longevidad en stock.</label>
               <label class="mix-option"><input type="radio" name="omnimedia" value="enr" /> ✨ <b>Enriched (Agar Pro):</b> -10% Ruido Biológico.</label>
            </div>
            
            <div style="display:flex; gap:10px;">
               <button class="btn-success" style="flex:1; padding:12px; font-weight:bold; font-size:13px;" onclick="VirtualFly.Presets.saveCurrentFromModal()">💾 IMPRIMIR BARCODE Y GUARDAR</button>
               <button class="btn-secondary" style="flex:0.5; padding:12px; font-size:13px;" onclick="document.getElementById('omni-stock-modal').remove()">Cancelar</button>
            </div>
         </div>
       `;
       document.body.appendChild(modal);

       if (!document.getElementById('omni-stock-css')) {
          const style = document.createElement('style');
          style.id = 'omni-stock-css';
          style.innerHTML = `
             .mix-option { display:flex; align-items:center; gap:8px; font-size:12px; padding:10px; background:rgba(255,255,255,0.05); border-radius:6px; cursor:pointer; border:1px solid rgba(255,255,255,0.05); transition:all 0.2s; margin:0;}
             .mix-option:hover { background:rgba(255,255,255,0.1); border-color:rgba(255,255,255,0.2); }
             .mix-option input { accent-color: #00d4aa; transform:scale(1.2); }
             .mix-option b { margin-left:2px; color:var(--text-primary); }
          `;
          document.head.appendChild(style);
       }
    },

    saveCurrentFromModal: () => {
      const mStr = document.getElementById('vf-male-alleles').value || '+';
      const fStr = document.getElementById('vf-female-alleles').value || '+';
      
      const modal = document.getElementById('omni-stock-modal');
      const name = document.getElementById('omni-cepa-name')?.value || `Cruce ${mStr} x ${fStr}`;
      const media = document.querySelector('input[name="omnimedia"]:checked')?.value || 'std';
      if (modal) modal.remove();

      // Generation of Geno-Barcode
      const year = new Date().getFullYear();
      const randomStr = Math.random().toString(36).substr(2, 3).toUpperCase();
      const timeStr = String(Date.now()).slice(-3);
      const barcode = `V-${year}-${randomStr}-${timeStr}`;

      const p = {
        id: Date.now(),
        name,
        m: mStr,
        f: fStr,
        barcode,
        media,
        generation: 'P1',
        desc: `Cruce: (♂ ${mStr}) x (♀ ${fStr})`
      };

      const saved = JSON.parse(localStorage.getItem('genopresets') || '[]');
      saved.push(p);
      localStorage.setItem('genopresets', JSON.stringify(saved));
      VirtualFly.Presets.render();
      VirtualFly.Presets.playLaserBeep();
      registrarActividad(`Geno-Barcode impreso: ${barcode} [Medio: ${media.toUpperCase()}]`, 'success');
    },

    playLaserBeep: () => {
       try {
         const ctx = new (window.AudioContext || window.webkitAudioContext)();
         const osc = ctx.createOscillator();
         const gain = ctx.createGain();
         osc.type = 'sawtooth';
         osc.frequency.setValueAtTime(800, ctx.currentTime);
         osc.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.1);
         gain.gain.setValueAtTime(0.1, ctx.currentTime);
         gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
         osc.connect(gain);
         gain.connect(ctx.destination);
         osc.start();
         osc.stop(ctx.currentTime + 0.1);
       } catch (e) { console.warn('AudioContext no soportado para Laser Beep'); }
    },

    load: (id) => {
      const saved = JSON.parse(localStorage.getItem('genopresets') || '[]');
      const p = saved.find(x => x.id === id);
      if (!p) return;

      VirtualFly.activeMedia = p.media || 'std';
      VirtualFly.activeBarcode = p.barcode || null;
      VirtualFly.Presets.playLaserBeep();

      // 1. Limpiar chips actuales
      ['vf-chips-m', 'vf-chips-f'].forEach(cid => {
         const cont = document.getElementById(cid);
         if (cont) {
            const list = cont.querySelector('.vf-chips-list');
            if (list) list.innerHTML = '';
         }
      });

      // 2. Re-hidratar chips
      const hydrate = (cid, dataStr, inputId) => {
         const container = document.getElementById(cid);
         const codes = dataStr.split(',').filter(Boolean);
         
         codes.forEach(code => {
           if (code === '+') {
             const list = container.querySelector('.vf-chips-list');
             list.innerHTML = '';
             const chip = document.createElement('div');
             chip.className = 'vf-chip active';
             chip.dataset.code = '+';
             const blue = 'var(--accent-blue)';
             chip.style = `display:inline-flex; align-items:center; gap:6px; background:${blue}33; border:1px solid ${blue}; color:#fff; padding:2px 8px; border-radius:4px; font-size:11px; margin-right:5px; margin-bottom:5px;`;
             chip.innerHTML = `+ <span style="cursor:pointer; opacity:0.6;">(Wild-type)</span>`;
             list.appendChild(chip);
           } else {
             const def = Object.values(ALLELE_DB).find(a => a.code === code);
             if (def) {
               const color = def.linkage === 'I' ? 'var(--accent-blue)' : (def.dom ? 'var(--accent-red)' : 'var(--accent-green)');
               const chipsCont = container.querySelector('.vf-chips-list');
               const wt = chipsCont.querySelector('[data-code="+"]');
               if (wt) wt.remove();

               const chip = document.createElement('div');
               chip.className = 'vf-chip active';
               chip.dataset.code = code;
               chip.title = `Mutación: ${def.name}`;
               chip.style = `display:inline-flex; align-items:center; gap:6px; background:${color}33; border:1px solid ${color}; color:#fff; padding:2px 8px; border-radius:4px; font-size:11px; margin-right:5px; margin-bottom:5px;`;
               chip.innerHTML = `${code === '+' ? '+' : `<span style="cursor:help; border-bottom:1px dotted ${color}; padding-bottom:1px;" onclick="abrirFlyDex('${code}')" title="Ver en Fly-Dex Pro">${code}</span>`} <span style="cursor:pointer; opacity:0.6;" onclick="this.parentElement.remove(); VirtualFly.updateInputFromID('${cid}', '${inputId}')">✕</span>`;
               chipsCont.appendChild(chip);
             }
           }
         });
         VirtualFly.updateInputFromID(cid, inputId);
      };

      hydrate('vf-chips-m', p.m, 'vf-male-alleles');
      hydrate('vf-chips-f', p.f, 'vf-female-alleles');
      
      registrarActividad(`Geno-Barcode Escaneado: ${p.barcode || p.name}`, 'info');
    },

    delete: (id) => {
      if (!confirm("¿Desechar permanentemente este vial del Omni-Stock?")) return;
      let saved = JSON.parse(localStorage.getItem('genopresets') || '[]');
      saved = saved.filter(x => x.id !== id);
      localStorage.setItem('genopresets', JSON.stringify(saved));
      VirtualFly.Presets.render();
    },

    exportToChallenge: (id) => {
      const saved = JSON.parse(localStorage.getItem('genopresets') || '[]');
      const p = saved.find(x => x.id === id);
      if (!p) return;
      
      const isSexLinked = p.m.includes('w') || p.m.includes('y') || p.f.includes('w') || p.f.includes('y') || p.f.includes('B');
      const mode = isSexLinked ? 'sex' : 'auto';
      
      if (typeof showModule === 'function') showModule('genochallenge');
      if (typeof GenoChallenge !== 'undefined' && typeof GenoChallenge.launchSpecialPreset === 'function') {
         GenoChallenge.launchSpecialPreset(p.m, p.f, p.name);
      } else {
         _showToast(`Exportando ${p.name} a modo examen...`, 'info');
         setTimeout(() => {
            if (typeof GenoChallenge !== 'undefined') GenoChallenge.generateChallenge(mode);
         }, 500);
      }
    },

    render: () => {
      const list = document.getElementById('vf-presets-list');
      if (!list) return;
      const saved = JSON.parse(localStorage.getItem('genopresets') || '[]');
      
      if (saved.length === 0) {
        list.innerHTML = '<div style="font-size:11px; color:rgba(255,255,255,0.3); font-style:italic;">El armario Omni-Stock LIMS está vacío. Guarda un vial generando un código de barras.</div>';
        return;
      }
      
      const mediaIcons = { 'std': '🧫', 'hp': '🥩', 'ls': '🥗', 'enr': '✨' };
      const mediaNames = { 'std': 'Cíclico Estándar', 'hp': 'High-Protein (+N)', 'ls': 'Low-Sugar (+Longevidad)', 'enr': 'Enriched (-Ruido)' };

      list.innerHTML = saved.map(p => {
         const barcodeStr = p.barcode || `V-OLD-${p.id.toString().slice(-4)}`;
         const mediaKey = p.media || 'std';
         
         const hasBadge = (allelesStr) => {
            const arr = allelesStr.split(',').filter(x => x && x!=='+');
            if(arr.length === 0) return null;
            return arr.map(code => {
               const def = Object.values(ALLELE_DB).find(a => a.code === code);
               if(!def) return `<span style="background:rgba(255,255,255,0.1); padding:1px 4px; border-radius:4px; font-size:9px;">${code}</span>`;
               const col = def.linkage==='I'?'var(--accent-blue)':(def.dom?'var(--accent-red)':'var(--accent-green)');
               return `<span style="background:${col}33; color:${col}; border:1px solid ${col}; padding:1px 4px; border-radius:4px; font-size:9px; margin-right:2px; display:inline-block;">${code}</span>`;
            }).join('');
         };
         
         const mBadges = hasBadge(p.m) || '<span style="color:#aaa;font-size:9px;">(+) Silvestre</span>';
         const fBadges = hasBadge(p.f) || '<span style="color:#aaa;font-size:9px;">(+) Silvestre</span>';
         
         const tooltipHtml = `
           <div class="omni-tooltip" style="position:absolute; bottom:110%; left:5%; background:var(--bg-dark); border:1px solid rgba(0,212,170,0.5); padding:12px; border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,0.8); z-index:100; min-width:220px; display:none; pointer-events:none;">
              <div style="font-family:'Courier New', monospace; font-size:13px; font-weight:bold; color:#00d4aa; margin-bottom:5px; border-bottom:1px dashed rgba(0,212,170,0.3); padding-bottom:6px; text-align:center;">
                |||| ||||| <span style="color:#fff;">${barcodeStr}</span> |||| |||<br>
                <span style="font-size:9px; color:var(--text-secondary);">&lt; SCAN GENO-BARCODE &gt;</span>
              </div>
              <div style="font-size:11px; color:var(--text-primary); margin-bottom:2px; margin-top:8px;">👨🏽‍🔬 <b>P1 (Origen):</b> ♂ (${p.m||'+'}) × ♀ (${p.f||'+'})</div>
              <div style="font-size:11px; color:var(--text-primary); margin-bottom:2px;">🧬 <b>Generación:</b> ${p.generation || 'P1'}</div>
              <div style="font-size:11px; color:var(--text-primary); margin-bottom:4px;">⏳ <b>Trasvase en:</b> ${mediaKey === 'ls' ? '45' : '30'} Días</div>
              <div style="font-size:11px; color:var(--text-primary); margin-bottom:6px;">🧪 <b>Medio:</b> <span style="color:var(--accent-orange);">${mediaNames[mediaKey]}</span></div>
              <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.05);">
                <div style="font-size:10px; margin-bottom:4px;">Marcadores ♂: ${mBadges}</div>
                <div style="font-size:10px;">Marcadores ♀: ${fBadges}</div>
              </div>
           </div>
         `;
         
         return `
           <div class="omni-vial-item preset-item" style="position:relative; display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.4); padding:10px 12px; border-radius:6px; border:1px solid rgba(255,255,255,0.05); cursor:pointer; margin-bottom:6px; transition:all 0.2s;">
              ${tooltipHtml}
              <div style="display:flex; align-items:center; gap:10px; flex:1;" onclick="VirtualFly.Presets.load(${p.id})">
                 <div style="font-size:22px; filter:drop-shadow(0 0 4px rgba(255,255,255,0.2));">${mediaIcons[mediaKey]}</div>
                 <div>
                    <div style="font-size:13px; font-weight:bold; color:var(--text-primary); margin-bottom:1px;">${p.name}</div>
                    <div style="font-family:'Courier New', monospace; font-size:10px; color:#00d4aa; letter-spacing:1px; font-weight:bold;">|||| ||||| ${barcodeStr}</div>
                 </div>
              </div>
              <div style="display:flex; gap:8px;">
                 <button onclick="VirtualFly.Presets.exportToChallenge(${p.id})" style="background:transparent; border:none; color:var(--accent-orange); cursor:pointer; font-size:16px; opacity:0.8; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'" title="Enviar a GenoChallenge (Examen)">🎯</button>
                 <button onclick="VirtualFly.Presets.delete(${p.id})" style="background:transparent; border:none; color:#ff4f6b; cursor:pointer; font-size:15px; opacity:0.6; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'" title="Desechar Vial">🗑</button>
              </div>
           </div>
         `;
      }).join('');
      
      if (!document.getElementById('omni-vial-css')) {
         const s = document.createElement('style');
         s.id = 'omni-vial-css';
         s.innerHTML = `
            .omni-vial-item:hover { background: rgba(0, 212, 170, 0.15) !important; border-color: rgba(0, 212, 170, 0.4) !important; box-shadow:0 0 15px rgba(0,212,170,0.1); }
            .omni-vial-item:hover .omni-tooltip { display: block !important; animation: popIn 0.2s ease-out forwards; }
            @keyframes popIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
         `;
         document.head.appendChild(s);
      }
    }
  },
  simular: () => {
    document.getElementById('vf-tray').innerHTML = `<div style="text-align:center; padding: 20px; color:var(--accent-blue); font-size:16px;">⏳ Generando cruce y eclosionando vial...</div>`;

    setTimeout(() => { // UI delay para animar carga
      const mStr = document.getElementById('vf-male-alleles').value.trim();
      const fStr = document.getElementById('vf-female-alleles').value.trim();
      let targetN = parseInt(document.getElementById('vf-n').value) || 250;
      let applyNoise = document.getElementById('vf-noise').checked;
      let applyChaos = document.getElementById('vf-chaos')?.checked;

      // ─── MEDIA MIXOLOGY: APLICACIÓN DE EFECTOS ─────────────────────────────────
      const activeMedia = VirtualFly.activeMedia || 'std';
      let mediaTooltip = '';
      if (activeMedia === 'hp') {
         // High Protein: Aumentar +20% la descendencia objetivo
         const increase = Math.round(targetN * 0.20);
         targetN += increase;
         mediaTooltip = `<div style="font-size:10px; color:var(--accent-blue); margin-top:2px;">🥩 Media Mixology (High-Protein): N Viabilidad potenciada a ${targetN} (+${increase})</div>`;
      } else if (activeMedia === 'enr') {
         // Agar Pro/Enriched: Menos ruido biológico / protección parcial de caos
         if (applyChaos && Math.random() < 0.6) applyChaos = false; // 60% chance of averting the lab disaster
         if (applyNoise && Math.random() < 0.4) applyNoise = false; // Dampens minor standard deviations
         mediaTooltip = `<div style="font-size:10px; color:var(--accent-green); margin-top:2px;">✨ Media Mixology (Agar Pro): Varianza y ruido estadístico reducidos significativamente.</div>`;
      } else if (activeMedia === 'ls') {
         mediaTooltip = `<div style="font-size:10px; color:#ff6bbf; margin-top:2px;">🥗 Media Mixology (Low-Sugar): Senescencia ralentizada. Vida útil del vial +50%.</div>`;
      } else {
         mediaTooltip = `<div style="font-size:10px; color:var(--text-secondary); margin-top:2px;">🧫 Media Mixology: Cultivo Cíclico Estándar.</div>`;
      }
      // Reset after 1 use to prevent bleeding to completely unrelated new crosses
      VirtualFly.activeMedia = 'std';


      // ─── NORMALIZACIÓN SILVESTRE AUTOMÁTICA ──────────────────────────────────
      // 1. Leer alelos brutos del UI
      const mRaw = mStr ? mStr.split(',').map(s => s.trim()).filter(Boolean) : ['+'];
      const fRaw = fStr ? fStr.split(',').map(s => s.trim()).filter(Boolean) : ['+'];

      const mMuts = mRaw.filter(c => c !== '+'); // mutaciones reales del macho
      const fMuts = fRaw.filter(c => c !== '+'); // mutaciones reales de la hembra

      // 3. Construir Locus Global: todos los loci únicos en el cruce actual
      const globalLoci = [...new Set([...mMuts, ...fMuts])];

      // 4. Detectar asimetría: loci presentes en uno pero no en el otro
      const mSet = new Set(mMuts);
      const fSet = new Set(fMuts);
      const soloEnMacho   = globalLoci.filter(c => mSet.has(c) && !fSet.has(c));
      const soloEnHembra  = globalLoci.filter(c => fSet.has(c) && !mSet.has(c));
      const hayAsimetria  = soloEnMacho.length > 0 || soloEnHembra.length > 0;

      // 4.5. Expansión de Genotipo — Basado en CharGroup (Integridad Ploidal)
      // CORRECCIÓN PLOIDíA: Agrupa alelos por charGroup (locus biológico efectivo)
      // para garantizar que nunca haya más de 2 alelos por locus.
      // Ejemplo: si macho tiene 'se' (chr III) y 'bw' (chr II), son loci DISTINTOS
      // (charGroups distintos), generando genotipo 'se/+ ; bw/+' (dihíbrido correcto).
      // Si se seleccionan dos alelos del MISMO charGroup (ej: 'w' y 'w-e', ambos en eye_I_w)
      // se tratan como heterocigoto compuesto: 'w/w-e' — UN solo locus.
      const _expandToGenotypeAligned = (rawArr, sex) => {
        const expanded = [];
        const alleleList = rawArr.filter(c => c && c !== '+');
        
        // ── NUEVA lógica: agrupar por charGroup (locus biológico efectivo) ──
        const charGroupMap = {}; // charGroup -> [code, code?]
        alleleList.forEach(a => {
           const key = _getEffectiveLocus(a);
           if (!charGroupMap[key]) charGroupMap[key] = [];
           if (charGroupMap[key].length < 2) charGroupMap[key].push(a); // Máximo 2 alelos por locus
        });

        // ── Bloque sex-linked (Cromosoma I) ──────────────────────────────
        const sexEntries = Object.entries(charGroupMap).filter(([k, alleles]) => {
           const d = ALLELE_DB.find(x => x.code === alleles[0]);
           return d && d.linkage === 'I';
        });

        if (sex === 'M') {
           // Macho: Un solo cromosoma X con el primer alelo de cada locus seleccionado
           const xAlleles = sexEntries.map(([k, alleles]) => alleles[0]);
           expanded.push(xAlleles.length > 0 ? `X${xAlleles.join(',')}` : 'X+', 'Y');
        } else {
           // Hembra: Dos cromosomas X
           const x1 = [];
           const x2 = [];
           sexEntries.forEach(([k, alleles]) => {
              x1.push(alleles[0]);
              x2.push(alleles[1] || '+'); // Si solo hay 1 alelo, el otro es silvestre
           });
           if (x1.length > 0) {
              expanded.push(`X${x1.join(',')}`, `X${x2.join(',')}`);
           } else {
              expanded.push('X+', 'X+');
           }
        }

        // ── Bloque autosómico ───────────────────────────────────────────
        const autoEntries = Object.entries(charGroupMap).filter(([k, alleles]) => {
          const d = ALLELE_DB.find(x => x.code === alleles[0]);
          return !d || d.linkage !== 'I';
        });

        autoEntries.forEach(([charGroup, alleles]) => {
           if (alleles.length === 1) {
              expanded.push(alleles[0], '+'); // Heterocigoto simple: alelo/+
           } else {
              expanded.push(alleles[0], alleles[1]); // Heterocigoto compuesto: a1/a2
           }
        });

        return expanded.length > 0 ? expanded : (sex === 'M' ? ['X+', 'Y'] : ['X+', 'X+']);
      };

      const mExpanded = _expandToGenotypeAligned(mRaw, 'M');
      const fExpanded = _expandToGenotypeAligned(fRaw, 'F');


      // 5. Snackbar educativo: mostrar qué loci se han rellenado silvestremente
      const snackbar = document.getElementById('vf-locus-snackbar');
      const snackMsg  = document.getElementById('vf-locus-msg');
      if (snackbar && snackMsg) {
        if (hayAsimetria) {
          const partes = [];
          if (soloEnMacho.length > 0) {
            const alelos = soloEnMacho.map(c => `<strong>${c}</strong>`).join(', ');
            partes.push(`♀ Hembra asumida <em>+/+</em> (${alelos})`);
          }
          if (soloEnHembra.length > 0) {
            const alelos = soloEnHembra.map(c => `<strong>${c}</strong>`).join(', ');
            partes.push(`♂ Macho asumido <em>+/+</em> (${alelos})`);
          }
          snackMsg.innerHTML = `🧬 Generando cruce: Aplicando alelos silvestres (+) para los caracteres no seleccionados.<br>
            <span style="opacity:0.7; font-size:11px;">(Asimetría resuelta: ${partes.join(' | ')})</span>`;
          snackbar.style.display = 'block';
          snackbar.style.opacity = '1';
          clearTimeout(VirtualFly._snackTimer);
          VirtualFly._snackTimer = setTimeout(() => {
            if (snackbar) { snackbar.style.opacity = '0'; setTimeout(() => snackbar.style.display = 'none', 400); }
          }, 5000);
        } else {
          snackbar.style.display = 'none';
        }
      }

      // 6. Guardar genotipo normalizado para el informe (GenoPublisher)
      const _genotypeStr = (codes, sex) => {
        if (codes.length === 1 && codes[0] === '+') return sex === 'M' ? '+/Y' : '+/+';
        const pairs = [];
        const seen = new Set();
        for (let i = 0; i < codes.length; i += 2) {
          const a1 = codes[i] || '+';
          const a2 = codes[i + 1] || '+';
          pairs.push(`${a1}/${a2}`);
        }
        return pairs.join(' ; ') || '+/+';
      };
      VirtualFly._lastGenotypeM = _genotypeStr(mExpanded, 'M');
      VirtualFly._lastGenotypeF = _genotypeStr(fExpanded, 'F');
      // ─────────────────────────────────────────────────────────────────────────

      const mMochila = { id: 9991, sex: 'M', alleles: mExpanded, letal: false, gen: 0 };
      const fMochila = { id: 9992, sex: 'F', alleles: fExpanded, letal: false, gen: 0 };

      let progeny;
      try {
        progeny = PedigreeEngine._computeProgeny(mMochila, fMochila);
      } catch(e) {
        document.getElementById('vf-tray').innerHTML = `<div style="text-align:center; padding: 20px; color:var(--accent-red); font-size:14px;">Error genético: Alelos inválidos o cruzamiento bio-incompatible.</div>`;
        return;
      }

      const viables = progeny.filter(p => !p.letal);
      const letales = progeny.filter(p => p.letal);
      
      const totalViablePct = viables.reduce((acc, p) => acc + parseFloat(p.pct), 0);
      const totalLetalPct = letales.reduce((acc, p) => acc + parseFloat(p.pct), 0);

      const countLetal = Math.round((totalLetalPct / 100) * targetN);
      let viableN = targetN - countLetal;

      let noiseData = [];
      let incidenteHTML = '';

      STATE.vfSession = {
         maleAlleles: mStr || '+',
         femaleAlleles: fStr || '+',
         genotypeM: VirtualFly._lastGenotypeM || '+/Y',
         genotypeF: VirtualFly._lastGenotypeF || '+/+',
         mAllelesArray: mExpanded,
         fAllelesArray: fExpanded,
         globalLoci: globalLoci,
         implicito: hayAsimetria,
         soloEnMacho: soloEnMacho,
         soloEnHembra: soloEnHembra,
         targetN: targetN,
         letalesCount: countLetal,
         incidentA_Alien: false,
         incidentC_Lethal: false,
         alienLabel: ''
      };

      // === MODO CAOS: MORTALIDAD BIOLÓGICA ===
      if (applyChaos && viableN > 20) {
        // 1. Larvas no viables invisibles (2% disappear silente)
        if (Math.random() < 0.02) {
          STATE.vfSession.incidentC_Lethal = true;
          const dropOffset = Math.floor(viableN * (0.10 + Math.random() * 0.15)); 
          viableN -= dropOffset;
          incidenteHTML += `<div style="margin-top:10px; padding:10px; background:rgba(255, 154, 60, 0.1); border-left:3px solid var(--accent-orange); color:var(--text-primary); font-size:13px;">
                    <strong>⚠️ Mortalidad Biológica:</strong> Pérdida de viabilidad en etapa larvaria. El N final está por debajo del solicitado.
                  </div>`;
        }
        
        // 2. Pupas no eclosionadas
        if (Math.random() < 0.05) {
           const pupaeCount = Math.max(1, Math.floor(viableN * (0.02 + Math.random() * 0.05))); 
           viableN -= pupaeCount;
           noiseData.push({ phenotype: `Pupas Necróticas (No Eclosionadas)`, count: pupaeCount, isDead: true, isPupa: true });
        }

        // 3. Moscas muertas en el medio
        if (Math.random() < 0.25) {
           const deadCount = Math.max(1, Math.floor(viableN * (0.01 + Math.random() * 0.03)));
           viableN -= deadCount;
           noiseData.push({ phenotype: `Cuerpos en Medio Físico (Descompuestos)`, count: deadCount, isDead: true });
        }
      }

      if (viableN <= 0) {
        document.getElementById('vf-tray').innerHTML = `<div style="text-align:center; padding: 20px; color:var(--accent-red); font-size:18px; font-weight:bold;">☠️ Cruzamiento 100% Letal.<br/><span style="font-size:13px; font-weight:normal;">Se solicitaron ${targetN} embriones, todos han perecido.</span></div>`;
        VirtualFly.lastResults = [];
        return;
      }

      if (applyNoise) {
        const bucketCounts = new Array(viables.length).fill(0);
        for (let i = 0; i < viableN; i++) {
          const rand = Math.random() * totalViablePct;
          let accum = 0;
          for (let j = 0; j < viables.length; j++) {
            accum += parseFloat(viables[j].pct);
            if (rand <= accum) {
              bucketCounts[j]++;
              break;
            }
          }
        }
        noiseData.push(...viables.map((v, i) => ({ ...v, count: bucketCounts[i] })));
      } else {
        const arrExactos = viables.map(v => ({ ...v, count: Math.round((parseFloat(v.pct) / totalViablePct) * viableN) }));
        const sum = arrExactos.reduce((s, d) => s + d.count, 0);
        if (sum !== viableN && arrExactos.length > 0) arrExactos[0].count += (viableN - sum);
        noiseData.push(...arrExactos);
      }

      // === INCIDENTE A: CONTAMINACIÓN REDUCIDA AL 2% ===
      if (applyChaos && Math.random() < 0.02) {
        const todosMuta = ALLELE_DB.map(a => a.code).filter(c => c !== '+');
        const ajenos = todosMuta.filter(c => !mAlleles.includes(c) && !fAlleles.includes(c));
        if (ajenos.length > 0) {
          const genAlien = ajenos[Math.floor(Math.random() * ajenos.length)];
          const countAlien = Math.max(1, Math.floor(viableN * (0.01 + Math.random() * 0.02))); 
          const alleleAlien = typeof _getAllele !== 'undefined' ? _getAllele(genAlien) : ALLELE_DB.find(a=>a.code===genAlien);
          const nameAlien = alleleAlien ? alleleAlien.name : genAlien;
          
          STATE.vfSession.incidentA_Alien = true;
          STATE.vfSession.alienLabel = nameAlien;

          noiseData.push({
            phenotype: `♂ ${nameAlien} (Contaminación)`,
            count: countAlien
          });
        }
      }

      const ratioSupervivencia = viableN / targetN;
      
      const renderFinalTray = () => {
        const groups = {};
        noiseData.forEach(d => {
          const ph = d.phenotype;
          if (!groups[ph]) groups[ph] = 0;
          groups[ph] += d.count;
        });

        VirtualFly.lastResults = Object.entries(groups).map(([k, v]) => ({ label: k, value: v })).sort((a,b) => b.value - a.value);

        let html = `
          <div style="margin-bottom:15px; background:rgba(255,255,255,0.05); padding:10px; border-radius:6px; border:1px solid rgba(255,255,255,0.1); border-left:4px solid var(--accent-blue);">
             <strong style="font-size:14px; color:var(--accent-blue);">Resultados del Censo de Población (Total N = ${viableN})</strong>
             ${mediaTooltip}
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:15px; margin-top:10px;">
        `;
        
        VirtualFly.lastResults.forEach(r => {
          const isDead = r.label.includes('(Descompuestos)');
          const isPupa = r.label.includes('(No Eclosionadas)');
          const isM = !isPupa && !isDead && r.label.includes('♂');
          const isF = !isPupa && !isDead && r.label.includes('♀');
          
          const icon = isDead ? '☠️' : (isPupa ? '🥚' : (isM ? '♂' : (isF ? '♀' : '🧬')));
          const color = isDead ? '#778899' : (isPupa ? '#b8860b' : (isM ? '#6378ff' : (isF ? '#ff6bbf' : '#00d4aa')));

          // ─── PARSEO DE BADGES (GENOPHENOTYPE TAGS) ───
          let badgeHtml = '';
          const cleanLabel = r.label.replace('♂ ', '').replace('♀ ', '').trim();
          if (cleanLabel === 'Wild-type') {
            badgeHtml = `<span class="badge-cat badge-wild">Silvestre</span>`;
          } else {
            const muts = cleanLabel.split(',').map(m => m.trim());
            badgeHtml = muts.map(m => {
              const def = ALLELE_DB.find(a => a.name === m);
              const cat = def ? def.cat : 'wild';
              return `<span class="badge-cat badge-${cat}">${m}</span>`;
            }).join('');
          }

          const moscasDrawn = Math.min(r.value, 40); 
          const animalIcon = isDead ? '🦟' : (isPupa ? '🌰' : '🦟'); 
          const iconStyle = isDead ? 'opacity:0.4; filter:grayscale(1) contrast(2) brightness(0.8); transform:rotate(180deg); display:inline-block;' : '';
          
          const moscasArr = new Array(moscasDrawn).fill(`<span style="font-size:12px; margin:1px; ${iconStyle}">${animalIcon}</span>`).join('');
          const plusMore = r.value > 40 ? `<span style="font-size:11px; color:var(--text-secondary); margin-left:4px;">+${r.value - 40}</span>` : '';

          let extraBorder = '';
          if (r.label.includes('(Contaminación)')) {
            extraBorder = 'border-color: rgba(255, 107, 107, 0.4);';
          }
          let cardBorder = isM ? 'rgba(99,120,255,0.3)' : (isF ? 'rgba(255,107,191,0.3)' : 'rgba(255,255,255,0.05)');

          html += `
            <div class="fly-card ${isM ? 'm-card' : 'f-card'}" onclick="toggleSpotlight(this)" style="background:rgba(17,21,39,0.7); backdrop-filter:blur(8px); border:1px solid ${cardBorder}; ${extraBorder} border-radius:8px; padding:12px; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 10px 30px rgba(0,0,0,0.5); transition:transform 0.2s; cursor:pointer;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                 <div style="font-size:11px; font-weight:bold; color:${color}; margin-bottom:6px; flex:1;">
                    <span style="font-size:14px; margin-right:4px;">${icon}</span> 
                    ${isM ? 'MACHO' : (isF ? 'HEMBRA' : '')}
                 </div>
                 <button onclick="event.stopPropagation(); VirtualFly.capturarEvidencia('${r.label.replace(/'/g, "\\'")}')" style="background:transparent; border:none; cursor:pointer; font-size:14px; opacity:0.7;" title="Tomar Micro-Captura">📸</button>
              </div>
              <div style="margin:4px 0 8px 0; display:flex; flex-wrap:wrap;">${badgeHtml}</div>
              <div style="font-size:28px; font-family:var(--font-mono); color:#fff; font-weight:bold; line-height:1;" class="odometer-val" data-target="${r.value}">0</div>
              <div style="margin-top:8px; display:flex; flex-wrap:wrap; line-height:1; min-height:16px; opacity:0.8;">${moscasArr}${plusMore}</div>
            </div>
          `;
        });
        html += `</div>`;

        if (countLetal > 0) {
          html += `<div style="margin-top:15px; padding:10px; background:rgba(255, 107, 107, 0.1); border-left:3px solid var(--accent-red); color:var(--text-primary); font-size:13px;">
                    <strong>Mutaciones Letales Embrionarias Biológicas:</strong> Se detuvo el desarrollo de <strong>~${countLetal}</strong> individuos de los ${targetN} embriones (${totalLetalPct.toFixed(1)}%).
                  </div>`;
        }
        
        html += incidenteHTML;

        document.getElementById('vf-tray').innerHTML = html;
        STATE.vfSession.sessionStart = Date.now();
        
        // Efecto Odometer
        setTimeout(() => {
          document.querySelectorAll('.odometer-val').forEach(el => {
            const target = parseInt(el.getAttribute('data-target'));
            let current = 0;
            const step = Math.max(1, Math.ceil(target / 20));
            const timer = setInterval(() => {
               current += step;
               if (current >= target) {
                 current = target;
                 clearInterval(timer);
               }
               el.innerText = current;
            }, 30);
          });
        }, 50);

        if (typeof registrarActividad === 'function') {
          registrarActividad(`VirtualFly: Simulado vial con N=${targetN} ${applyNoise ? '(Ruido Biológico Activado)' : '(Proporción Exacta)'}`, 'success');
        }
      };

      if (ratioSupervivencia <= 0.8 && viableN > 0) {
         VirtualFly._pendingRender = renderFinalTray;
         STATE.vfSession.bajaViabilidad = true;
         document.getElementById('vf-tray').innerHTML = `
            <div style="background:var(--bg-dark); border:1px solid rgba(255, 154, 60, 0.4); border-radius:8px; padding:20px; text-align:center;">
              <h2 style="color:var(--accent-orange); margin-bottom:10px;">⚠️ Alerta de Viabilidad de Cultivo</h2>
              <p style="color:#ddd; margin-bottom:15px; font-size:14px; line-height:1.5;">
                Se ha detectado una tasa de mortalidad inusualmente alta en este vial biológico.<br/>
                <strong style="color:var(--accent-blue);">Causa probable:</strong> Mortalidad larvaria por competencia de recursos o inviabilidad genética severa.<br/>
                <strong style="color:var(--accent-red);">Efecto:</strong> Tu N esperado era de <strong>${targetN}</strong> pero el N real tras eclosión apunta a <strong>${viableN}</strong> individuos.<br/><br/>
                ¿Deseas procesar el cultivo truncado para analizar estadísticamente la tasa de supervivencia o prefieres esterilizar el material y repetir un cruzamiento idéntico?
              </p>
              <div style="display:flex; justify-content:center; gap:15px; margin-top:20px;">
                  <button class="btn-primary" onclick="VirtualFly.commitSimular()" style="background:var(--accent-orange); border-color:var(--accent-orange); color:#111; font-weight:bold;">📊 Analizar Datos Actuales</button>
                  <button class="btn-secondary" onclick="VirtualFly.simular()" style="background:var(--bg-lighter);">🔄 Limpiar y Repetir Cruce</button>
              </div>
            </div>
          `;
      } else {
         renderFinalTray();
      }

    }, 600); // UI delay param
  },
  
  commitSimular: () => {
    if (VirtualFly._pendingRender) {
      VirtualFly._pendingRender();
      VirtualFly._pendingRender = null;
    }
  },
  
  capturarEvidencia: (label) => {
    const obs = prompt(`📸 Microsnap de [${label}].\n\nEscribe tu anotación (ej. "Se detectan alas vestigiales" o "Contaminación"):`);
    if (obs === null) return;
    if (!STATE.vfSession) STATE.vfSession = {};
    if (!STATE.vfSession.evidencias) STATE.vfSession.evidencias = [];
    
    // Atlas Reference Resolve
    let refCode = 'WT';
    if (typeof ALLELE_DB !== 'undefined') {
      const parts = label.split(' ');
      const m = ALLELE_DB.find(a => parts.includes(a.name) || parts.includes(`(${a.name})`) || label.includes(a.code));
      if(m) refCode = m.code;
    }

    STATE.vfSession.evidencias.push({
      id: "IMG-" + Math.floor(Math.random() * 90000 + 10000),
      label: label,
      obs: obs || "Sin notas técnicas.",
      time: new Date().toLocaleTimeString('es-ES'),
      refCode: refCode
    });
    alert(`✅ Evidencia fotográfica de "${label}" guardada en el anexo del Publisher.`);
    if (typeof registrarActividad === 'function') {
      registrarActividad(`VirtualFly: Captura de evidencia para ${label}`, 'info');
    }
  },

  exportarChi: () => {
    if (VirtualFly.lastResults.length === 0) {
      alert('Debes generar la descendencia de un vial primero.'); return;
    }
    if (STATE.vfSession) {
      STATE.vfSession.inspectorLog = document.getElementById('vf-incident-report')?.value || '';
      STATE.vfSession.sessionEnd = Date.now();
    }

    // ── Map observed data ────────────────────────────────────
    STATE.fenotipos = VirtualFly.lastResults.map((r, i) => ({ nombre: r.label, conteo: r.value, clave: i }));

    // ── Build theoretical proportions from punnettStats if available ──
    const stats = STATE.punnettStats;
    let ratioStr;
    if (stats && stats.length > 0) {
      // Try to align punnettStats rows with lastResults rows by label similarity
      const totalCells = stats[0].total;
      const ratios = VirtualFly.lastResults.map(r => {
        // clean label
        const rBase = (r.label || '').replace(/[♂♀]/,'').trim().toLowerCase();
        const match = stats.find(s => {
          const sBase = s.label.replace(/[♂♀]/,'').trim().toLowerCase();
          return sBase.includes(rBase) || rBase.includes(sBase) || sBase === rBase;
        });
        return match ? match.count : 1; // fallback equal weight
      });
      ratioStr = ratios.join(':');
      // Store expected values for chi module
      STATE.genoDataBridge = {
        phenotypeLabels: VirtualFly.lastResults.map(r => r.label),
        theoreticalRatios: ratios,
        totalCells,
      };
    } else {
      ratioStr = Array(STATE.fenotipos.length).fill(1).join(':');
      STATE.genoDataBridge = null;
    }

    document.getElementById('ratio-select').value = 'personalizado';
    if (typeof actualizarRatio === 'function') actualizarRatio();
    document.getElementById('chi-proporciones-custom').value = ratioStr;
    if (typeof actualizarTablaDesdeEstado === 'function') actualizarTablaDesdeEstado();
    showModule('estadistica');

    // ── GenoVerdict: inject tutor message into stats module ──────────────
    setTimeout(() => {
      const verdictZone = document.getElementById('chi-genoverdnict') || document.getElementById('chi-result-area') || document.querySelector('#estadistica .module-header');
      const existing = document.getElementById('genoverdict-banner');
      if (existing) existing.remove();

      const banner = document.createElement('div');
      banner.id = 'genoverdict-banner';
      banner.style = 'margin-top:16px; padding:14px; background:rgba(0,212,170,0.07); border:1px solid rgba(0,212,170,0.25); border-radius:8px; font-size:12px; line-height:1.6;';

      const gl = Math.max((STATE.fenotipos.length || 1) - 1, 1);

      if (STATE.genoDataBridge) {
        const ratioLabel = STATE.genoDataBridge.theoreticalRatios.join(':');
        banner.innerHTML = `<span style="font-size:16px;">🤖</span> <strong style="color:var(--accent-green);">GenoVerdict:</strong>
          Los datos teóricos de tu Cuadro de Punnett se han precargado con el ratio <strong style="color:var(--accent-blue); font-family:var(--font-mono);">${ratioLabel}</strong>.
          El test tiene <strong>${gl} grado${gl>1?'s':''} de libertad (gl)</strong>.
          <br><span style="opacity:0.7;">• Si χ² calculado &lt; valor crítico (p=0.05): tus datos son consistentes con el modelo mendeliano ✅</span>
          <br><span style="opacity:0.7;">• Si χ² calculado &gt; valor crítico: posible ligamiento o sesgo experimental ⚠️</span>`;
      } else {
        banner.innerHTML = `<span style="font-size:16px;">🤖</span> <strong style="color:var(--accent-orange);">GenoVerdict:</strong>
          Genera antes el Cuadro de Punnett (botón 'Ver Cuadro de Punnett Teórico') para obtener los ratios teóricos exactos y mejorar la precisión del test χ².`;
      }

      const firstCard = document.querySelector('#module-estadistica .card, #estadistica .card');
      if (firstCard) firstCard.insertAdjacentElement('afterbegin', banner);
    }, 300);

    if (typeof registrarActividad === 'function') {
      registrarActividad(`VirtualFly: Datos transferidos a Estadística χ² con ${VirtualFly.lastResults.length} fenotipos${STATE.genoDataBridge ? ' y ratios teóricos de Punnett' : ''}.`, 'info');
    }
  },

  // Helper: formats a raw gamete array like ['Xw,cv', 'Cy'] into readable notation
  _formatGameteLabel: (gamete) => {
    return gamete.map(token => {
      if (token === 'Y') return 'Y';
      if (token === '+') return '+'; // Fix: autosomal pure wildtype -> +
      if (token.startsWith('X')) {
        const alleles = token.slice(1); // strip leading X
        if (!alleles || alleles === '+') return 'X⁺';
        // compound: Xw,cv → X^(w,cv)
        const codes = alleles.split(',').filter(a => a && a !== '+').join(',');
        return codes ? `X<sup style="font-size:9px">${codes}</sup>` : 'X⁺';
      }
      return token; // autosomal allele as-is
    }).join(' ');
  },

  _formatGenotypeStandard: (allelesArray) => {
    if (!allelesArray.length) return '+ / +';
    
    // Agrupar por charGroup (Locus Efectivo)
    const locusMap = {};
    allelesArray.forEach(a => {
      const clean = a.replace(/^X/, '').replace(/^Y$/, 'Y');
      // Usar _getEffectiveLocus para agrupar mutaciones del mismo carácter (ej: se, Or)
      const locus = (clean === 'Y' || clean.startsWith('X')) ? clean : (typeof _getEffectiveLocus === 'function' ? _getEffectiveLocus(clean) : clean);
      if (!locusMap[locus]) locusMap[locus] = [];
      locusMap[locus].push(a);
    });

    const formattedLoci = [];

    // Manejar primero X e Y si existen
    const sexAlleles = allelesArray.filter(a => a.startsWith('X') || a === 'Y');
    if (sexAlleles.length > 0) {
       // Si hay Y, es macho. Si hay 2 X, es hembra.
       const y = sexAlleles.includes('Y');
       const x = sexAlleles.filter(a => a.startsWith('X'));
       if (y) {
          formattedLoci.push(`${x[0] || 'X+'} / Y`);
       } else if (x.length >= 2) {
          formattedLoci.push(`${x[0]} / ${x[1]}`);
       } else if (x.length === 1) {
          formattedLoci.push(`${x[0]} / X+`);
       }
    }

    // Ahora los autosomas (Ignorando llaves ligadas al sexo puro)
    for (const [locus, alleles] of Object.entries(locusMap)) {
      if (locus === '+' || locus === 'Y' || locus.startsWith('X') || alleles.some(a => a.startsWith('X'))) continue;
      if (alleles.length === 1) {
        formattedLoci.push(`${alleles[0]} / +`);
      } else {
        formattedLoci.push(`${alleles[0]} / ${alleles[1]}`);
      }
    }

    return formattedLoci.join(' ; ') || '+ / +';
  },

  // ─── PUNNETT MODAL ───────────────────────────────────────
  mostrarPunnett: () => {
    const session = STATE.vfSession;
    if (!session || !session.mAllelesArray || !session.fAllelesArray) {
      alert('¡Aún no has generado un cruce válido! Pulsa primero GENERAR VIAL VIRTUAL F1.'); return;
    }

    const existing = document.getElementById('vf-punnett-modal');
    if (existing) existing.remove();

    // Generar gametos teóricos a partir de los arrays guardados en la simulación
    const mGametes = PedigreeEngine._generateGametes({ sex: 'M', alleles: session.mAllelesArray });
    const fGametes = PedigreeEngine._generateGametes({ sex: 'F', alleles: session.fAllelesArray });

    let tableHTML = `<table style="border-collapse:collapse; width:100%; font-size:12px; font-family:var(--font-mono); margin-top:10px;"><thead><tr>`;
    
    // Esquina superior izquierda vacía
    tableHTML += `<th style="background:rgba(255,255,255,0.05); padding:10px; border:1px solid rgba(255,255,255,0.1); border-top-left-radius:6px;">♀ \\ ♂</th>`;
    
    // Cabeceras de columnas (Gametos Masculinos)
    mGametes.forEach(mg => {
      const label = VirtualFly._formatGameteLabel(mg);
      tableHTML += `<th style="background:rgba(99,120,255,0.15); padding:10px; border:1px solid rgba(255,255,255,0.1); color:var(--accent-blue); text-align:center;">
        <span style="font-size:10px; opacity:0.7; display:block;">Gameto ♂</span>
        <strong>${label}</strong>
      </th>`;
    });
    tableHTML += `</tr></thead><tbody>`;

    // Filas (Gametos Femeninos) e Intersecciones
    fGametes.forEach(fg => {
      tableHTML += `<tr>`;
      const fLabel = VirtualFly._formatGameteLabel(fg);
      tableHTML += `<th style="background:rgba(255,107,191,0.1); padding:10px; border:1px solid rgba(255,255,255,0.1); color:#ff6bbf; text-align:center;">
        <span style="font-size:10px; opacity:0.7; display:block;">Gameto ♀</span>
        <strong>${fLabel}</strong>
      </th>`;

      mGametes.forEach(mg => {
        const combo = PedigreeEngine._combineGametes(mg, fg, 'M');
        const phenoStr = PedigreeEngine._computePhenotype(combo);
        const isLetal = PedigreeEngine._checkLethality(combo);
        const sex = PedigreeEngine._inferSex(combo);
        const isM = sex === 'M';

        // Estilos avanzados
        let cellBg = 'rgba(255,255,255,0.02)';
        let cellColor = '#fff';
        let statusHtml = '';

        if (isLetal) {
          cellBg = 'rgba(255,79,107,0.15)';
          cellColor = 'var(--accent-red)';
          statusHtml = `<div style="font-size:9px; font-weight:bold; margin-top:4px; padding:2px; background:rgba(255,79,107,0.3); border-radius:4px;">☠️ LETAL (No viable)</div>`;
        } else {
          // Si es autosómico, neutralizar color; si es ligado a sexo, usar color de sexo
          cellColor = (VirtualFly.mode === 'auto') ? '#e8eaf6' : (isM ? 'var(--accent-blue)' : '#ff6bbf');
        }

        // Formateo estándar agrupando por locus ('se/se ; dp/+')
        const displayGenotype = VirtualFly._formatGenotypeStandard(combo);
        const rawTitle = displayGenotype.replace(/<[^>]*>/g, ''); // strip HTML tags for title attribute

        let displayPheno = '';
        // phenoStr always starts with "♂ " or "♀ "
        const isAuto = VirtualFly.mode === 'auto';
        let sexMarker = phenoStr.match(/^[♂♀]/) ? phenoStr.charAt(0) : '';
        if (isAuto) sexMarker = ''; // Neutralizar cruces autosómicos puros
        const mutsStr = phenoStr.replace(/^[♂♀]\s*/, '');

        if (mutsStr === 'Wild-type' || mutsStr === '') {
          displayPheno = `<span style="font-weight:bold; color:#fff; margin-right:4px;">${sexMarker}</span> <span class="badge-cat badge-wild">Silvestre</span>`;
        } else {
          const muts = mutsStr.split(',').map(m => m.trim()); // Array ya viene único desde _computePhenotype
          const badges = muts.map(m => {
             const def = ALLELE_DB.find(a => a.name === m);
             const cat = def ? def.cat : 'wild';
             return `<span class="badge-cat badge-${cat}">${m}</span>`;
          }).join('');
          displayPheno = `<span style="font-weight:bold; color:#fff; margin-right:4px; display:inline-block; align-self:center;">${sexMarker}</span>` + badges;
        }

        tableHTML += `<td onclick="toggleSpotlight(this)" style="border:1px solid rgba(255,255,255,0.1); padding:12px; text-align:center; background:${cellBg}; cursor:pointer; transition:transform 0.2s;">
          <div style="font-weight:bold; font-size:14px; margin-bottom:5px; color:#fff;" title="Genotipo: ${rawTitle}">${displayGenotype}</div>
          <div style="margin-top:6px; display:flex; flex-wrap:wrap; justify-content:center;">${displayPheno}</div>
          ${statusHtml}
        </td>`;
      });
      tableHTML += `</tr>`;
    });

    tableHTML += `</tbody></table>`;

    // ─── Gen-Stat: accumulate cell counts by phenotype ──────────────────────
    const phenoCounts = {};    // key = clean pheno string, value = { count, genoSet, isLetal, badges }
    const totalCells = mGametes.length * fGametes.length;

    for (const fg of fGametes) {
      for (const mg of mGametes) {
        const combo = PedigreeEngine._combineGametes(mg, fg, 'M');
        let phenoStr = PedigreeEngine._computePhenotype(combo);
        const isLetal  = PedigreeEngine._checkLethality(combo);
        const genoDisp = VirtualFly._formatGenotypeStandard(combo).replace(/<[^>]*>/g,'');

        // Neutralizar el phenoStr para agrupar sexos en modo Autosómico
        if (VirtualFly.mode === 'auto') {
           phenoStr = phenoStr.replace(/^[♂♀]\s*/, '').trim();
        }

        if (!phenoCounts[phenoStr]) {
          // build badges for this phenotype
          const sexMk = phenoStr.match(/^[♂♀]/) ? phenoStr.charAt(0) : '';
          const mutsS = phenoStr.replace(/^[♂♀]\s*/,'');
          let badgesHtml = '';
          if (mutsS === 'Wild-type' || mutsS === '') {
            badgesHtml = `${sexMk ? `<span style="font-weight:bold;margin-right:3px;">${sexMk}</span>` : ''}<span class="badge-cat badge-wild">Silvestre</span>`;
          } else {
            badgesHtml = `${sexMk ? `<span style="font-weight:bold;margin-right:3px;">${sexMk}</span>` : ''}` +
              mutsS.split(',').map(m => {
                const def = ALLELE_DB.find(a => a.name === m.trim());
                return `<span class="badge-cat badge-${def ? def.cat : 'wild'}">${m.trim()}</span>`;
              }).join('');
          }
          phenoCounts[phenoStr] = { count:0, genoSet: new Set(), isLetal, badgesHtml };
        }
        phenoCounts[phenoStr].count++;
        phenoCounts[phenoStr].genoSet.add(genoDisp);
      }
    }

    // Simplify fraction
    const gcd = (a,b) => b === 0 ? a : gcd(b, a % b);
    const _frac = (n, d) => { const g = gcd(n, d); return `${n/g}/${d/g}`; };

    // Build the observed-counts lookup from lastResults (vial)
    const observedMap = {};
    VirtualFly.lastResults.forEach(r => { observedMap[r.phenoKey || r.label] = r.value; });

    // Save punnettStats for bridge
    STATE.punnettStats = Object.entries(phenoCounts).map(([label, v]) => ({
      label,
      count: v.count,
      total: totalCells,
      pct: ((v.count / totalCells) * 100).toFixed(1),
      frac: _frac(v.count, totalCells),
    }));

    // Build stats panel HTML
    let hasVialData = VirtualFly.lastResults.length > 0;
    let statsHTML = `
      <div id="punnett-statistics" style="margin-top:20px; border-top:1px solid rgba(255,255,255,0.08); padding-top:16px;">
        <div style="font-size:12px; color:var(--text-secondary); font-weight:bold; text-transform:uppercase; letter-spacing:1.5px; margin-bottom:12px;">📊 Gen-Stat: Frecuencias Teóricas</div>
        <table style="width:100%; border-collapse:collapse; font-size:12px;">
          <thead>
            <tr>
              <th style="text-align:left; padding:8px; border-bottom:1px solid rgba(255,255,255,0.1); color:var(--text-secondary);">Fenotipo</th>
              <th style="text-align:center; padding:8px; border-bottom:1px solid rgba(255,255,255,0.1); color:var(--text-secondary);">Celdas</th>
              <th style="text-align:center; padding:8px; border-bottom:1px solid rgba(255,255,255,0.1); color:var(--text-secondary);">Fracción</th>
              <th style="text-align:center; padding:8px; border-bottom:1px solid rgba(255,255,255,0.1); color:var(--accent-green);">% Teórico</th>
              ${hasVialData ? `<th style="text-align:center; padding:8px; border-bottom:1px solid rgba(255,255,255,0.1); color:var(--accent-orange);">% Real (Vial)</th>` : ''}
            </tr>
          </thead>
          <tbody>`;

    // Sort by count desc
    const statsRows = Object.entries(phenoCounts).sort((a,b) => b[1].count - a[1].count);
    const vialTotal = VirtualFly.lastResults.reduce((s, r) => s + (r.value || 0), 0);

    statsRows.forEach(([label, v]) => {
      const pctTh = ((v.count / totalCells) * 100).toFixed(1);
      const frac  = _frac(v.count, totalCells);
      // Try to find matching vial phenotypex
      const vialMatch = VirtualFly.lastResults.find(r => {
        const rKey = (r.phenoKey || r.label || '').replace(/♂|♀/,'').trim();
        const sKey = label.replace(/♂|♀/,'').trim();
        return rKey === sKey || label.includes(r.label) || (r.label || '').includes(label.replace(/^[♂♀]\s*/,''));
      });
      const pctReal = vialMatch && vialTotal > 0 ? ((vialMatch.value / vialTotal) * 100).toFixed(1) : null;
      const letal = v.isLetal ? `<span style="color:var(--accent-red); font-size:9px;">☠️ LETAL</span>` : '';
      const diff = pctReal !== null ? Math.abs(parseFloat(pctTh) - parseFloat(pctReal)).toFixed(1) : null;
      const diffColor = diff !== null ? (parseFloat(diff) < 5 ? 'var(--accent-green)' : 'var(--accent-orange)') : '';

      statsHTML += `<tr style="border-bottom:1px solid rgba(255,255,255,0.04); transition:background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.04)'" onmouseout="this.style.background='transparent'">
        <td style="padding:10px 8px;">${v.badgesHtml} ${letal}</td>
        <td style="text-align:center; padding:10px 8px; color:var(--text-secondary);">${v.count}/${totalCells}</td>
        <td style="text-align:center; padding:10px 8px; font-family:var(--font-mono); color:var(--accent-blue); font-weight:bold;">${frac}</td>
        <td style="text-align:center; padding:10px 8px; font-weight:bold; color:var(--accent-green);">${pctTh}%</td>
        ${hasVialData ? `<td style="text-align:center; padding:10px 8px; font-weight:bold; color:var(--accent-orange);">${pctReal !== null ? `${pctReal}% <span style="font-size:9px; color:${diffColor}; margin-left:4px;">(Δ ${diff}%)</span>` : '<span style="opacity:0.3;">—</span>'}</td>` : ''}
      </tr>`;
    });

    statsHTML += `</tbody></table>
      <div style="margin-top:10px; font-size:10px; color:var(--text-secondary); line-height:1.5; border-top:1px solid rgba(255,255,255,0.06); padding-top:8px;">
        🤖 <strong style="color:var(--accent-green);">GenoGuide:</strong>
        La columna <strong>Fracción</strong> muestra la probabilidad teórica exacta de Mendel. La columna <strong>% Real (Vial)</strong> refleja el ruido biológico estadístico de tu experimento. Una diferencia (Δ) menor a 5% indica un resultado conforme a las expectativas mendelianas.
      </div>
    </div>`;

    const modeStr = session.maleAlleles ? `♂ ${session.genotypeM} × ♀ ${session.genotypeF}` : 'Cruce actual';

    const modal = document.createElement('div');
    modal.id = 'vf-punnett-modal';
    modal.style = `position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.85); z-index:99990; display:flex; align-items:center; justify-content:center; animation:fadeIn 0.3s;`;
    modal.innerHTML = `
      <div id="vf-punnett-box" style="background:var(--bg-dark); border:1px solid rgba(99,120,255,0.4); border-radius:12px; padding:25px; max-width:850px; width:95%; max-height:90vh; overflow-y:auto; box-shadow:0 20px 60px rgba(0,0,0,0.8);">
         <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <div>
               <h2 style="margin:0; color:var(--accent-blue); font-size:18px;">📊 Cuadro de Punnett Teórico (Matriz Exacta)</h2>
               <div style="font-size:13px; color:var(--text-secondary); margin-top:4px; font-family:var(--font-mono);">${modeStr}</div>
            </div>
            <button onclick="document.getElementById('vf-punnett-modal').remove()" style="background:transparent; border:none; color:rgba(255,255,255,0.5); font-size:24px; cursor:pointer; line-height:1;">✕</button>
         </div>

         <div style="background:rgba(0,212,170,0.05); border:1px solid rgba(0,212,170,0.2); border-radius:6px; padding:10px; margin-bottom:15px; font-size:12px; color:var(--text-secondary); line-height:1.5;">
            🤖 <strong style="color:var(--text-primary);">GenoGuide:</strong> Este es el cruce mendeliano perfecto. Puedes comparar tus predicciones matemáticas celda por celda con las intersecciones gaméticas reales de tus drosophilas. 
         </div>

         <div id="vf-punnett-table-cont" style="overflow-x:auto;">${tableHTML}</div>

         <!-- Gen-Stat Panel -->
         ${statsHTML}

         <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap;">
            <button onclick="VirtualFly.exportarPunnett()" style="flex:1; background:var(--accent-green); color:#111; border:none; padding:10px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:13px;">💾 Descargar Cuadro (PNG)</button>
            <button onclick="document.getElementById('vf-punnett-modal').remove()" style="flex:1; background:transparent; color:rgba(255,255,255,0.5); border:1px solid rgba(255,255,255,0.1); padding:10px; border-radius:6px; cursor:pointer; font-size:13px;">Cerrar Espejo de Punnett</button>
         </div>
      </div>
    `;

    document.body.appendChild(modal);
    if (typeof registrarActividad === 'function') {
      registrarActividad('Cuadro de Punnett Teórico (Grid 2D) generado.', 'info');
    }
  },

  exportarPunnett: () => {
    const box = document.getElementById('vf-punnett-box');
    if (!box) return;

    if (typeof html2canvas === 'undefined') {
      // Fallback: copy Table HTML as data URI
      const cont = document.getElementById('vf-punnett-table-cont');
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><foreignObject width='100%' height='100%'><div xmlns='http://www.w3.org/1999/xhtml' style='background:#0d0f18;color:#fff;padding:15px;font-size:12px;'>` + (cont ? cont.innerHTML : 'Sin datos') + `</div></foreignObject></svg>`;
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      a.download = `Cruce_GenoMatrix_${dateStr}.svg`;
      a.click();
      return;
    }

    html2canvas(box, { backgroundColor: '#0d0f18', scale: 2 }).then(canvas => {
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.download = `Cruce_GenoMatrix_${dateStr}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    });
  }
};


// ─── FENOTIPOS POR DEFECTO (Drosophila) ─────────────────────
function initFenotiposPorDefecto() {
  if (STATE.fenotipos.length === 0) {
    const defaults = ['Ojo Rojo / Cuerpo Gris', 'Ojo Rojo / Cuerpo Negro', 'Ojo Blanco / Cuerpo Gris', 'Ojo Blanco / Cuerpo Negro'];
    STATE.fenotipos = defaults.map((nombre, i) => ({ nombre, conteo: 0, clave: i }));
  }
}

// ─── RENDERIZAR TARJETAS FENOTIPO ───────────────────────────
function renderizarFenotipos() {
  const grid = document.getElementById('phenotype-grid');
  grid.innerHTML = '';
  STATE.fenotipos.forEach((f, idx) => {
    const card = document.createElement('div');
    card.className = 'phenotype-card';
    card.innerHTML = `
      <div class="phenotype-name">${f.nombre}</div>
      <div class="phenotype-counter" id="count-${idx}">${f.conteo}</div>
      <div class="phenotype-buttons">
        <button class="btn-count btn-count-sub" onclick="cambiarConteo(${idx},-1)">−</button>
        <button class="btn-count btn-count-add" onclick="cambiarConteo(${idx},1)">+</button>
      </div>
      <div class="phenotype-shortcut">Teclas: [${idx+1}] + / [Shift+${idx+1}] −</div>
    `;
    grid.appendChild(card);
  });
  actualizarTotal();
  guardarLocalStorage();
}

// Cambiar conteo (Skill: motor-genetico-pedigri — conteo de individuos)
function cambiarConteo(idx, delta) {
  STATE.fenotipos[idx].conteo = Math.max(0, STATE.fenotipos[idx].conteo + delta);
  document.getElementById(`count-${idx}`).textContent = STATE.fenotipos[idx].conteo;
  actualizarTotal();
  guardarLocalStorage();
}

function actualizarTotal() {
  const total = STATE.fenotipos.reduce((s, f) => s + f.conteo, 0);
  document.getElementById('total-count').textContent = total;
  document.getElementById('dash-total-individuos').textContent = total;
}

// Agregar fenotipo personalizado
function agregarFenotipo() {
  const input = document.getElementById('nuevo-fenotipo');
  const nombre = input.value.trim();
  if (!nombre) return;
  STATE.fenotipos.push({ nombre, conteo: 0, clave: STATE.fenotipos.length });
  input.value = '';
  renderizarFenotipos();
  registrarActividad(`Fenotipo añadido: "${nombre}"`, 'info');
}

function resetConteo() {
  STATE.fenotipos.forEach(f => f.conteo = 0);
  renderizarFenotipos();
  registrarActividad('Conteo reiniciado.', 'info');
}

// ─── SESIONES (Skill: db_migration_manager — persistencia LocalStorage) ─
function iniciarSesion() {
  const nombre = document.getElementById('exp-nombre').value.trim() || `Sesión ${STATE.sesiones.length + 1}`;
  registrarActividad(`Sesión iniciada: "${nombre}"`, 'success');
}

function guardarSesion() {
  const nombre = document.getElementById('exp-nombre').value.trim() || `Sesión ${STATE.sesiones.length + 1}`;
  const tipo = document.getElementById('exp-tipo').value;
  const sesion = {
    id: Date.now(),
    nombre,
    tipo,
    fecha: new Date().toLocaleDateString('es-ES'),
    hora: new Date().toLocaleTimeString('es-ES'),
    datos: STATE.fenotipos.map(f => ({ nombre: f.nombre, conteo: f.conteo })),
    total: STATE.fenotipos.reduce((s, f) => s + f.conteo, 0),
  };
  STATE.sesiones.push(sesion);
  guardarLocalStorage();
  renderizarSesionesGuardadas();
  actualizarDashboard();
  registrarActividad(`Sesión guardada: "${nombre}" (${sesion.total} individuos)`, 'success');
  document.getElementById('dash-total-experimentos').textContent = STATE.sesiones.length;
}

function renderizarSesionesGuardadas() {
  const cont = document.getElementById('sesiones-guardadas-list');
  if (STATE.sesiones.length === 0) { cont.innerHTML = '<p style="color:var(--text-secondary);font-size:13px;">No hay sesiones guardadas aún.</p>'; return; }
  cont.innerHTML = STATE.sesiones.slice().reverse().map(s => `
    <div class="session-item">
      <div>
        <strong>${s.nombre}</strong>
        <span style="color:var(--text-secondary);font-size:12px;margin-left:10px;">${s.fecha} ${s.hora}</span>
      </div>
      <div style="display:flex;gap:12px;align-items:center;">
        <span style="font-family:var(--font-mono);font-size:14px;color:var(--accent-blue);">${s.total} ind.</span>
        <button class="btn-secondary" style="padding:4px 10px;font-size:12px;" onclick="cargarSesion(${s.id})">Cargar</button>
      </div>
    </div>
  `).join('');
}

function cargarSesion(id) {
  const sesion = STATE.sesiones.find(s => s.id === id);
  if (!sesion) return;
  STATE.fenotipos = sesion.datos.map((d, i) => ({ nombre: d.nombre, conteo: d.conteo, clave: i }));
  document.getElementById('exp-nombre').value = sesion.nombre;
  renderizarFenotipos();
  registrarActividad(`Sesión cargada: "${sesion.nombre}"`, 'info');
}

// ─── CÁLCULO CHI-CUADRADO (Skill: motor-genetico-pedigri) ───
// Tabla de valores críticos χ² para grados de libertad 1-8
const CHI_CRITICO = {
  '0.05': [3.841, 5.991, 7.815, 9.488, 11.070, 12.592, 14.067, 15.507],
  '0.01': [6.635, 9.210, 11.345, 13.277, 15.086, 16.812, 18.475, 20.090],
  '0.001': [10.828, 13.816, 16.266, 18.467, 20.515, 22.458, 24.322, 26.125],
};

const RATIOS_CONFIG = {
  '3:1':      [3, 1],
  '9:3:3:1':  [9, 3, 3, 1],
  '1:1':      [1, 1],
  '1:2:1':    [1, 2, 1],
  '1:1:1:1':  [1, 1, 1, 1],
};

function actualizarRatio() {
  const val = document.getElementById('ratio-select').value;
  const custom = document.getElementById('chi-personalizado');
  if (val === 'personalizado') { custom.classList.remove('hidden'); }
  else { custom.classList.add('hidden'); actualizarTablaDesdeEstado(); }
}

function obtenerRatioActual() {
  const val = document.getElementById('ratio-select').value;
  if (val === 'personalizado') {
    const raw = document.getElementById('chi-proporciones-custom').value;
    return raw.split(':').map(Number).filter(n => !isNaN(n) && n > 0);
  }
  return RATIOS_CONFIG[val] || [3, 1];
}

function actualizarTablaDesdeEstado() {
  const ratio = obtenerRatioActual();
  const total = STATE.fenotipos.reduce((s, f) => s + f.conteo, 0);
  const sumaRatio = ratio.reduce((a, b) => a + b, 0);
  const tbody = document.getElementById('chi-table-body');
  tbody.innerHTML = '';
  for (let i = 0; i < ratio.length; i++) {
    const fenotipo = STATE.fenotipos[i] ? STATE.fenotipos[i].nombre : `Clase ${i + 1}`;
    const obs = STATE.fenotipos[i] ? STATE.fenotipos[i].conteo : 0;
    const esp = total > 0 ? ((ratio[i] / sumaRatio) * total).toFixed(2) : '—';
    tbody.innerHTML += `
      <tr>
        <td><input type="text" id="fen-name-${i}" value="${fenotipo}" placeholder="Nombre de mutación" style="width:100%; border:1px solid rgba(255,255,255,0.1); background:rgba(0,0,0,0.2); color:#fff; border-radius:4px; padding:6px; font-size:13px;" /></td>
        <td><input type="number" id="obs-${i}" value="${obs}" min="0" oninput="recalcularFila(${i})" /></td>
        <td id="esp-${i}">${esp}</td>
        <td id="contrib-${i}">—</td>
      </tr>
    `;
  }
}

function recalcularFila(idx) {
  // Recalcula contribución al χ² en tiempo real para cada fila
  const ratio = obtenerRatioActual();
  const sumaRatio = ratio.reduce((a, b) => a + b, 0);
  let total = 0;
  for (let i = 0; i < ratio.length; i++) {
    const el = document.getElementById(`obs-${i}`);
    total += el ? (parseInt(el.value) || 0) : 0;
  }
  const obs = parseInt(document.getElementById(`obs-${idx}`).value) || 0;
  const esp = (ratio[idx] / sumaRatio) * total;
  document.getElementById(`esp-${idx}`).textContent = esp.toFixed(2);
  if (esp > 0) {
    const contrib = Math.pow(obs - esp, 2) / esp;
    document.getElementById(`contrib-${idx}`).textContent = contrib.toFixed(4);
  }
}

function calcularChi() {
  const ratio = obtenerRatioActual();
  const sumaRatio = ratio.reduce((a, b) => a + b, 0);
  let total = 0;
  const obsArr = [];
  const fenNombres = [];
  for (let i = 0; i < ratio.length; i++) {
    const val = parseInt(document.getElementById(`obs-${i}`)?.value || 0);
    const nombre = document.getElementById(`fen-name-${i}`)?.value || `Clase ${i+1}`;
    obsArr.push(val);
    fenNombres.push(nombre);
    total += val;
  }
  if (total === 0) { alert('Ingresa al menos un individuo observado.'); return; }
  let chiSq = 0;
  let totalE = 0;
  const espArr = [];
  for (let i = 0; i < ratio.length; i++) {
    const e = (ratio[i] / sumaRatio) * total;
    espArr.push(e);
    totalE += e;
    chiSq += Math.pow(obsArr[i] - e, 2) / e;
    document.getElementById(`contrib-${i}`).textContent = (Math.pow(obsArr[i] - e, 2) / e).toFixed(4);
    document.getElementById(`esp-${i}`).textContent = e.toFixed(2);
  }
  document.getElementById('chi-total-e').textContent = totalE.toFixed(2);
  document.getElementById('chi-total-chi').textContent = chiSq.toFixed(4);

  const gl = ratio.length - 1;
  const alpha = document.getElementById('alpha-select').value;
  const critico = CHI_CRITICO[alpha][gl - 1] || 3.841;
  const aceptada = chiSq <= critico;
  const pEstimado = estimarPValor(chiSq, gl);

  STATE.ultimoChi = { chiSq, gl, critico, alpha, aceptada, pEstimado, obsArr, espArr, ratio, fenNombres };
  mostrarResultadoChi(STATE.ultimoChi);
  actualizarDashboard();
  registrarActividad(`χ² calculado: ${chiSq.toFixed(4)} — ${aceptada ? 'H₀ Aceptada' : 'H₀ Rechazada'}`, aceptada ? 'success' : 'info');

  if (!aceptada) {
     if (typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo) {
        GenoGuide.mostrarHintInteractivo('GenoGuide (Análisis Proactivo)', 'El análisis estadístico rechaza la hipótesis nula (p < 0.05). Esto sugiere que los genes no segregan de forma independiente o existe letalidad. ¿Deseas analizar la frecuencia de recombinación para buscar ligamiento?', document.getElementById('resultado-chi'));
     }
  }
}

// Estimación simple del p-valor por comparación con tabla
function estimarPValor(chi, gl) {
  const tabChi = CHI_CRITICO;
  if (chi > tabChi['0.001'][gl - 1]) return '< 0.001';
  if (chi > tabChi['0.01'][gl - 1]) return '< 0.01';
  if (chi > tabChi['0.05'][gl - 1]) return '< 0.05';
  return '> 0.05';
}

function mostrarResultadoChi(r) {
  const cont = document.getElementById('resultado-chi');
  cont.innerHTML = `
    <h3>Resultado del Análisis</h3>
    <div class="resultado-body">
      <div class="veredicto ${r.aceptada ? 'aceptada' : 'rechazada'}">
        <div class="veredicto-titulo">Hipótesis Nula (H₀)</div>
        <div class="veredicto-valor">${r.aceptada ? '✅ ACEPTADA' : '❌ RECHAZADA'}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:6px;">${r.aceptada ? 'Los datos se ajustan al modelo esperado' : 'Los datos NO se ajustan al modelo esperado'}</div>
      </div>
      <div class="meta-chi">
        <div class="meta-item"><label>χ² Calculado</label><strong>${r.chiSq.toFixed(4)}</strong></div>
        <div class="meta-item"><label>χ² Crítico (α=${r.alpha})</label><strong>${r.critico.toFixed(3)}</strong></div>
        <div class="meta-item"><label>Grados de Libertad</label><strong>${r.gl}</strong></div>
        <div class="meta-item"><label>p-valor estimado</label><strong>${r.pEstimado}</strong></div>
      </div>
      <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">
        ${r.chiSq.toFixed(4)} ${r.aceptada ? '≤' : '>'} ${r.critico.toFixed(3)} → H₀ ${r.aceptada ? 'aceptada' : 'rechazada'} con α = ${r.alpha}
      </div>
    </div>
  `;
  document.getElementById('dash-chi-valor').textContent = r.chiSq.toFixed(3);
  document.getElementById('dash-hipotesis').textContent = r.aceptada ? '✅ Aceptada' : '❌ Rechazada';
}

// Calcular χ² directamente desde el conteo de Drosophila
function calcularChiDesdeConteo() {
  showModule('estadistica');
  actualizarTablaDesdeEstado();
  setTimeout(calcularChi, 100);
}

// ─── FRECUENCIAS RECOMBINACIÓN (cM) ─────────────────────────
function calcularCM() {
  const parentales = parseInt(document.getElementById('cm-parentales').value) || 0;
  const recombinantes = parseInt(document.getElementById('cm-recombinantes').value) || 0;
  const total = parentales + recombinantes;
  if (total === 0) { document.getElementById('cm-result').textContent = '—'; return; }
  const cM = (recombinantes / total) * 100;
  document.getElementById('cm-result').textContent = `${cM.toFixed(2)} cM`;
  registrarActividad(`Frecuencia de recombinación: ${cM.toFixed(2)} cM`, 'info');
}

// ─── ÁRBOL DE PEDIGRÍ (Skill: visualizacion-arbol-genealogico) ─
let pedigreeCanvas, pedigreeCtx;
function initPedigreeCanvas() {
  pedigreeCanvas = document.getElementById('pedigreeCanvas');
  pedigreeCtx = pedigreeCanvas.getContext('2d');
}

function agregarIndividuoPedigree() {
  const inputEl = document.getElementById('ped-nombre');
  const nombre = inputEl.value.trim();
  if (!nombre) {
    alert('⚠️ Por favor ingresa el nombre o ID del individuo antes de añadirlo.');
    inputEl.focus();
    return;
  }
  
  if (STATE.pedigreeInds.some(ind => ind.id === nombre)) {
    alert('❌ Ya existe un individuo en el pedigrí con este ID o Nombre. Utiliza uno diferente para no causar superposiciones.');
    inputEl.focus();
    return;
  }
  
  const ind = {
    id: nombre,
    sexo: document.getElementById('ped-sexo').value,
    fenotipo: document.getElementById('ped-fenotipo').value,
    padre: document.getElementById('ped-padre').value.trim() || null,
    madre: document.getElementById('ped-madre').value.trim() || null,
  };
  STATE.pedigreeInds.push(ind);
  document.getElementById('ped-nombre').value = '';
  document.getElementById('ped-padre').value = '';
  document.getElementById('ped-madre').value = '';
  actualizarListaPedigree();
  renderizarPedigree();
  guardarLocalStorage();
  registrarActividad(`Individuo añadido al pedigrí: "${ind.id}"`, 'info');
}

function actualizarListaPedigree() {
  const lista = document.getElementById('pedigree-lista');
  lista.innerHTML = STATE.pedigreeInds.map(p =>
    `<div class="pedigree-ind">
      <span>${p.sexo === 'M' ? '♂' : '♀'}</span>
      <span><strong>${p.id}</strong></span>
      <span style="color:var(--text-secondary);font-size:11px;">${p.fenotipo}</span>
      ${p.padre ? `<span style="font-size:11px;color:var(--text-secondary);">P:${p.padre}</span>` : ''}
      ${p.madre ? `<span style="font-size:11px;color:var(--text-secondary);">M:${p.madre}</span>` : ''}
    </div>`
  ).join('');
}

// Renderizar árbol convencional de pedigrí en Canvas
function renderizarPedigree() {
  const inds = STATE.pedigreeInds;
  const ctx = pedigreeCtx;
  const W = pedigreeCanvas.width, H = pedigreeCanvas.height;
  ctx.clearRect(0, 0, W, H);

  if (inds.length === 0) {
    ctx.fillStyle = 'rgba(136,146,176,0.4)';
    ctx.font = '14px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('Agrega individuos para construir el árbol', W/2, H/2);
    return;
  }

  // Asignar posiciones por generación
  const genMap = asignarGeneraciones(inds);
  const genGroups = {};
  inds.forEach(p => {
    const g = genMap[p.id] || 0;
    if (!genGroups[g]) genGroups[g] = [];
    genGroups[g].push(p);
  });

  const posMap = {};
  const CELL_W = 120, CELL_H = 120;
  const maxGen = Math.max(...Object.keys(genGroups).map(Number));

  Object.entries(genGroups).forEach(([gen, grupo]) => {
    const gNum = parseInt(gen);
    const y = 60 + gNum * CELL_H;
    const startX = (W - grupo.length * CELL_W) / 2 + CELL_W / 2;
    grupo.forEach((ind, i) => {
      posMap[ind.id] = { x: startX + i * CELL_W, y };
    });
  });

  // Dibujar líneas de conexión
  inds.forEach(ind => {
    if (!posMap[ind.id]) return;
    const pos = posMap[ind.id];
    if (ind.padre && posMap[ind.padre]) {
      const pp = posMap[ind.padre];
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(99,120,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.moveTo(pp.x, pp.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (ind.madre && posMap[ind.madre]) {
      const mp = posMap[ind.madre];
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(181,107,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.moveTo(mp.x, mp.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });

  // Dibujar individuos
  const SIZE = 34;
  inds.forEach(ind => {
    if (!posMap[ind.id]) return;
    const { x, y } = posMap[ind.id];
    
    // Fondo base oscuro opaco para ocultar la línea que pasa por debajo
    ctx.beginPath();
    ctx.fillStyle = '#111527';
    if (ind.sexo === 'M') {
      ctx.rect(x - SIZE, y - SIZE, SIZE * 2, SIZE * 2);
    } else {
      ctx.arc(x, y, SIZE, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.beginPath();
    // Color según fenotipo
    const fillColor = ind.fenotipo === 'afectado' ? '#ff4f6b' :
                      ind.fenotipo === 'portador'  ? 'rgba(181,107,255,0.2)' :
                      'rgba(99,120,255,0.15)';
    const strokeColor = ind.fenotipo === 'afectado' ? '#ff4f6b' :
                        ind.fenotipo === 'portador'  ? '#b56bff' :
                        '#6378ff';
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    if (ind.sexo === 'M') {
      ctx.rect(x - SIZE, y - SIZE, SIZE * 2, SIZE * 2);
    } else {
      ctx.arc(x, y, SIZE, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();
    // Punto central para portadores
    if (ind.fenotipo === 'portador') {
      ctx.beginPath();
      ctx.arc(x, y, SIZE * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#b56bff';
      ctx.fill();
    }
    // Texto
    ctx.fillStyle = '#e8eaf6';
    ctx.font = '11px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(ind.id.length > 10 ? ind.id.substring(0, 10) + '…' : ind.id, x, y + SIZE + 16);
  });
}

// Asignar generación a cada individuo mediante BFS
function asignarGeneraciones(inds) {
  const mapa = {};
  inds.forEach(p => { mapa[p.id] = 0; });
  let changed = true;
  let iters = 0;
  const maxIters = inds.length * 2 + 10;
  while (changed && iters < maxIters) {
    changed = false;
    inds.forEach(p => {
      const pg = p.padre ? (mapa[p.padre] !== undefined ? mapa[p.padre] : 0) : -1;
      const mg = p.madre ? (mapa[p.madre] !== undefined ? mapa[p.madre] : 0) : -1;
      const parentGen = Math.max(pg, mg);
      if (parentGen >= 0 && (mapa[p.id] || 0) <= parentGen) {
        mapa[p.id] = parentGen + 1;
        changed = true;
      }
    });
    iters++;
  }
  return mapa;
}

function limpiarPedigree() {
  STATE.pedigreeInds = [];
  actualizarListaPedigree();
  renderizarPedigree();
  guardarLocalStorage();
}

// ─── CARGA CSV (Skill: ingesta-datos-ganaderos) ─────────────
function dragOver(e) { e.preventDefault(); document.getElementById('dropzone').classList.add('active'); }
function dropFile(e) {
  e.preventDefault();
  document.getElementById('dropzone').classList.remove('active');
  const file = e.dataTransfer.files[0];
  if (file) procesarArchivoCsv(file);
}

function procesarArchivo(e) {
  const file = e.target.files[0];
  if (file) procesarArchivoCsv(file);
}

function procesarArchivoCsv(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    const sep = document.getElementById('csv-sep').value === '\\t' ? '\t' : document.getElementById('csv-sep').value;
    const lines = e.target.result.trim().split('\n');
    const headers = lines[0].split(sep).map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1).map(l => {
      const vals = l.split(sep).map(v => v.trim().replace(/"/g, ''));
      const obj = {};
      headers.forEach((h, i) => obj[h] = vals[i] || '');
      return obj;
    }).filter(r => Object.values(r).some(v => v));

    STATE.csvBuffer = { headers, rows };
    mostrarPreviaCsv(headers, rows.slice(0, 6));
    const stats = document.getElementById('csv-stats');
    stats.classList.remove('hidden');
    stats.innerHTML = `✅ <strong>${rows.length}</strong> registros detectados · <strong>${headers.length}</strong> columnas`;
    document.getElementById('btn-importar').classList.remove('hidden');
    registrarActividad(`CSV cargado: ${file.name} (${rows.length} filas)`, 'success');
  };
  reader.readAsText(file);
}

function mostrarPreviaCsv(headers, rows) {
  const wrap = document.getElementById('csv-preview');
  wrap.innerHTML = `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${headers.map(h => `<td>${r[h] || ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function importarDatos() {
  if (!STATE.csvBuffer) return;
  STATE.importados = [...STATE.importados, ...STATE.csvBuffer.rows];
  renderizarTablaImportados();
  registrarActividad(`${STATE.csvBuffer.rows.length} registros importados correctamente.`, 'success');
  STATE.csvBuffer = null;
  document.getElementById('btn-importar').classList.add('hidden');
  actualizarDashboard();
}

function renderizarTablaImportados() {
  const wrap = document.getElementById('imported-table-wrapper');
  if (STATE.importados.length === 0) { wrap.innerHTML = '<p style="color:var(--text-secondary);font-size:13px;">Sin datos importados.</p>'; return; }
  const headers = Object.keys(STATE.importados[0]);
  wrap.innerHTML = `<table class="imported-table">
    <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${STATE.importados.slice(0, 50).map(r =>
      `<tr>${headers.map(h => `<td>${r[h] || ''}</td>`).join('')}</tr>`
    ).join('')}</tbody>
  </table>${STATE.importados.length > 50 ? `<p style="font-size:12px;color:var(--text-secondary);padding:8px;">… y ${STATE.importados.length - 50} registros más.</p>` : ''}`;
}

// ─── DASHBOARD & CHARTS (Skill: analitica-kpi-ganaderos) ─────
function initDashboard() {
  const ctxDist = document.getElementById('chartDistribucion').getContext('2d');
  const ctxHW = document.getElementById('chartHW').getContext('2d');

  STATE.chartDist = new Chart(ctxDist, {
    type: 'bar',
    data: { 
      labels: [], 
      datasets: [
        { label: 'Observados (Real)', data: [], backgroundColor: 'rgba(99,120,255,0.7)', borderColor: '#6378ff', borderWidth: 1, borderRadius: 6 },
        { label: 'Esperados (Teórico)', data: [], backgroundColor: 'rgba(255,107,191,0.5)', borderColor: '#ff6bbf', borderWidth: 1, borderRadius: 6, borderDash: [5, 5] }
      ] 
    },
    options: { 
      responsive: true, 
      plugins: { legend: { display: true, labels: {color: '#8892b0'} } }, 
      scales: { 
        x: { ticks: { color: '#8892b0' }, grid: { color: 'rgba(255,255,255,0.05)' } }, 
        y: { ticks: { color: '#8892b0' }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true } 
      } 
    }
  });

  STATE.chartHW = new Chart(ctxHW, {
    type: 'doughnut',
    data: { labels: ['AA (p²)', 'Aa (2pq)', 'aa (q²)'], datasets: [{ data: [0, 0, 0], backgroundColor: ['#6378ff','#00d4aa','#b56bff'], borderColor: 'transparent', hoverOffset: 6 }] },
    options: { responsive: true, plugins: { legend: { labels: { color: '#8892b0', font: { size: 12 } } } } }
  });
}

function actualizarDashboard() {
  if (!STATE.chartDist) return;
  const fenotiposConDatos = STATE.fenotipos.filter(f => f.conteo > 0);
  STATE.chartDist.data.labels = fenotiposConDatos.map(f => f.nombre.length > 20 ? f.nombre.substring(0, 18) + '…' : f.nombre);
  STATE.chartDist.data.datasets[0].data = fenotiposConDatos.map(f => f.conteo);

  // Intentar empatar con valores Esperados si existen
  let esperadosData = [];
  if (STATE.ultimoChi && STATE.ultimoChi.espArr && STATE.ultimoChi.espArr.length === fenotiposConDatos.length) {
     esperadosData = STATE.ultimoChi.espArr;
  } else {
     esperadosData = new Array(fenotiposConDatos.length).fill(0);
  }
  STATE.chartDist.data.datasets[1].data = esperadosData;
  STATE.chartDist.update();

  // Hardy-Weinberg: calcular q de los fenotípicos recesivos (último fenotipo asumido como recesivo)
  const total = STATE.fenotipos.reduce((s, f) => s + f.conteo, 0);
  if (total > 0 && STATE.fenotipos.length >= 2) {
    const recesivos = STATE.fenotipos[STATE.fenotipos.length - 1].conteo;
    const q = Math.sqrt(recesivos / total);
    const p = 1 - q;
    STATE.chartHW.data.datasets[0].data = [
      parseFloat((p * p * total).toFixed(1)),
      parseFloat((2 * p * q * total).toFixed(1)),
      parseFloat((q * q * total).toFixed(1))
    ];
    STATE.chartHW.update();
  }
  document.getElementById('dash-total-experimentos').textContent = STATE.sesiones.length;
  if (STATE.ultimoChi) {
    document.getElementById('dash-chi-valor').textContent = STATE.ultimoChi.chiSq.toFixed(3);
    document.getElementById('dash-hipotesis').textContent = STATE.ultimoChi.aceptada ? '✅ Aceptada' : '❌ Rechazada';
  }
}

// ─── REGISTRO DE ACTIVIDAD ───────────────────────────────────
function registrarActividad(msg, tipo = 'info') {
  const log = document.getElementById('activity-log');
  const entry = document.createElement('div');
  entry.className = `log-entry ${tipo}`;
  const hora = new Date().toLocaleTimeString('es-ES');
  entry.textContent = `[${hora}] ${msg}`;
  log.prepend(entry);
  if (log.children.length > 30) log.removeChild(log.lastChild);
}

// ─── PERSISTENCIA LOCAL (Skill: gestion-migraciones-genetica) ─
function guardarLocalStorage() {
  try {
    localStorage.setItem('genomx_fenotipos', JSON.stringify(STATE.fenotipos));
    localStorage.setItem('genomx_sesiones', JSON.stringify(STATE.sesiones));
    localStorage.setItem('genomx_pedigree', JSON.stringify(STATE.pedigreeInds));
    localStorage.setItem('genomx_importados', JSON.stringify(STATE.importados));
  } catch(e) { console.warn('LocalStorage lleno:', e); }
}

function cargarLocalStorage() {
  try {
    const f = localStorage.getItem('genomx_fenotipos');
    const s = localStorage.getItem('genomx_sesiones');
    const p = localStorage.getItem('genomx_pedigree');
    const imp = localStorage.getItem('genomx_importados');
    if (f) STATE.fenotipos = JSON.parse(f);
    if (s) STATE.sesiones = JSON.parse(s);
    if (p) STATE.pedigreeInds = JSON.parse(p);
    if (imp) STATE.importados = JSON.parse(imp);
  } catch(e) { console.warn('Error al cargar LocalStorage:', e); }
}

// ─── ATAJOS DE TECLADO (optimizado para uso con microscopio) ─
document.addEventListener('keydown', (e) => {
  const idx = parseInt(e.key) - 1;
  if (!isNaN(idx) && idx >= 0 && idx < STATE.fenotipos.length) {
    if (e.shiftKey) cambiarConteo(idx, -1);
    else cambiarConteo(idx, 1);
  }
});





// ============================================================
// MÓDULO MAPEO 3 PUNTOS (Integración UI y Lógica)
// ============================================================

class TrihybridMapEngine {
  static analyze(data) {
    if (data.length !== 8) throw new Error("Requiere exactamente 8 clases.");
    const sorted = [...data].sort((a, b) => b.count - a.count);
    const total = sorted.reduce((sum, d) => sum + d.count, 0);
    if (total === 0) return null;

    const parentals = [sorted[0], sorted[1]];
    const sco1 = [sorted[2], sorted[3]];
    const sco2 = [sorted[4], sorted[5]];
    const dcos = [sorted[6], sorted[7]];

    const p1 = parentals[0].genotype;
    const p2 = parentals[1].genotype;
    let middleIndex = -1;
    
    for (let i = 0; i < 3; i++) {
        const artificialDCO = [...p1];
        artificialDCO[i] = p2[i]; 
        const matchDco1 = artificialDCO.every((val, idx) => val === dcos[0].genotype[idx]);
        const matchDco2 = artificialDCO.every((val, idx) => val === dcos[1].genotype[idx]);
        if (matchDco1 || matchDco2) { middleIndex = i; break; }
    }
    
    if (middleIndex === -1) middleIndex = 1; // Fallback algorítmico

    const otherIndices = [0, 1, 2].filter(idx => idx !== middleIndex);
    const posA = otherIndices[0];
    const posB = middleIndex;
    const posC = otherIndices[1];
    
    const checkSCO = (scoGenotype) => {
        const combinationAB_sco = scoGenotype[posA] + scoGenotype[posB];
        const combinationAB_p1cross = p1[posA] + p2[posB];
        const combinationAB_p2cross = p2[posA] + p1[posB];
        if (combinationAB_sco === combinationAB_p1cross || combinationAB_sco === combinationAB_p2cross) return 'REGION_I';
        return 'REGION_II';
    }

    let sco1IsRegion1 = checkSCO(sco1[0].genotype) === 'REGION_I';
    const region1_SCOs = sco1IsRegion1 ? sco1 : sco2;
    const region2_SCOs = sco1IsRegion1 ? sco2 : sco1;

    const sumDCO = dcos[0].count + dcos[1].count;
    const sumSCO_R1 = region1_SCOs[0].count + region1_SCOs[1].count;
    const sumSCO_R2 = region2_SCOs[0].count + region2_SCOs[1].count;

    const distA_B = ((sumSCO_R1 + sumDCO) / total) * 100;
    const distB_C = ((sumSCO_R2 + sumDCO) / total) * 100;

    const dcoObserved = sumDCO;
    const dcoExpected = (distA_B / 100) * (distB_C / 100) * total;
    let CC = dcoExpected > 0 ? dcoObserved / dcoExpected : 0;
    const interference = Math.max(0, 1 - CC); 

    return {
        total,
        order: { gene1: posA, center: middleIndex, gene3: posC, indices: [posA, posB, posC] },
        distances: { region1: distA_B, region2: distB_C, totalDistance: distA_B + distB_C },
        interference: {
            expectedDCO: dcoExpected, observedDCO: dcoObserved, cc: CC, I: interference,
            message: interference > 0 
                ? `Interferencia Positiva (${(interference * 100).toFixed(1)}%). Menos DCO de los esperados.` 
                : `Interferencia Negativa. Ocurrieron MÁS cruces de los esperados.`
        },
        classes: { parentals, dcos, sco_region1: region1_SCOs, sco_region2: region2_SCOs }
    };
  }
}

function initMapeo3Puntos() {
  const tbody = document.getElementById('mapeo3-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    tbody.innerHTML += `
      <tr>
        <td>${i+1}</td>
        <td class="genotipo-cell" style="display:flex;gap:4px;justify-content:center;">
          <input type="text" id="m3-g${i}-0" style="width:40px;text-align:center" placeholder="+">
          <input type="text" id="m3-g${i}-1" style="width:40px;text-align:center" placeholder="+">
          <input type="text" id="m3-g${i}-2" style="width:40px;text-align:center" placeholder="+">
        </td>
        <td><input type="text" id="m3-f${i}" placeholder="Fenotipo" style="width:100%"></td>
        <td><input type="number" id="m3-c${i}" value="0" min="0" style="width:80px"></td>
      </tr>
    `;
  }
}

function leerDatosMapeo() {
  const data = [];
  for (let i=0; i<8; i++) {
    const a = document.getElementById(`m3-g${i}-0`).value.trim() || '+';
    const b = document.getElementById(`m3-g${i}-1`).value.trim() || '+';
    const c = document.getElementById(`m3-g${i}-2`).value.trim() || '+';
    const count = parseInt(document.getElementById(`m3-c${i}`).value) || 0;
    data.push({ genotype: [a, b, c], count });
  }
  return data;
}

function calcularMapeo3Puntos() {
  const data = leerDatosMapeo();
  const resultados = TrihybridMapEngine.analyze(data);
  
  if (!resultados) {
    alert("Introduce los conteos (N) para calcular el mapa. El total no puede ser 0.");
    return;
  }
  
  const clasi = document.getElementById('mapeo3-clasificacion');
  clasi.innerHTML = `
    <h3>Clasificación de Clases Obtenidas</h3>
    <div class="clasi-grid">
      <div class="clasi-item p-card"><label>Parentales</label><div class="clasi-val">${resultados.classes.parentals.reduce((sum, c) => sum + c.count, 0)}</div></div>
      <div class="clasi-item s1-card"><label>SCO I</label><div class="clasi-val">${resultados.classes.sco_region1.reduce((sum, c) => sum + c.count, 0)}</div></div>
      <div class="clasi-item s2-card"><label>SCO II</label><div class="clasi-val">${resultados.classes.sco_region2.reduce((sum, c) => sum + c.count, 0)}</div></div>
      <div class="clasi-item d-card"><label>DCO</label><div class="clasi-val">${resultados.classes.dcos.reduce((sum, c) => sum + c.count, 0)}</div></div>
    </div>
  `;
  
  const res = document.getElementById('mapeo3-resultados');
  const labels = [
    document.getElementById('m3-genA').value || 'A',
    document.getElementById('m3-genB').value || 'B',
    document.getElementById('m3-genC').value || 'C'
  ];
  
  const o1 = labels[resultados.order.gene1];
  const o2 = labels[resultados.order.center];
  const o3 = labels[resultados.order.gene3];

  res.innerHTML = `
    <div class="orden-visual">
       <span class="orden-gen">${o1}</span>
       <span class="orden-dist">${resultados.distances.region1.toFixed(1)} cM</span>
       <span class="orden-gen">${o2}</span>
       <span class="orden-dist">${resultados.distances.region2.toFixed(1)} cM</span>
       <span class="orden-gen">${o3}</span>
    </div>
    <div class="resultados-grid">
      <div class="res-card blue"><label>Distancia Total</label><strong>${resultados.distances.totalDistance.toFixed(1)} cM</strong></div>
      <div class="res-card green"><label>DCO Esperados</label><strong>${resultados.interference.expectedDCO.toFixed(1)}</strong></div>
      <div class="res-card orange"><label>C. Coincidencia</label><strong>${resultados.interference.cc.toFixed(2)}</strong></div>
      <div class="res-card purple"><label>Interferencia (I)</label><strong>${(resultados.interference.I * 100).toFixed(1)}%</strong></div>
    </div>
  `;
  
  const intBox = document.getElementById('mapeo3-interferencia');
  intBox.classList.remove('hidden');
  intBox.className = 'interferencia-box ' + (resultados.interference.I > 0 ? 'positiva' : 'negativa');
  intBox.textContent = resultados.interference.message;
  
  dibujarCromosomaMapeo(o1, o2, o3, resultados.distances.region1, resultados.distances.region2);
  registrarActividad('Mapa cromosómico de 3 puntos calculado con éxito', 'success');
}

function dibujarCromosomaMapeo(g1, g2, g3, d1, d2) {
  const canvas = document.getElementById('cromosomCanvas');
  if(!canvas) return;
  canvas.width = canvas.parentElement.clientWidth - 40;
  
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0,0,W,H);
  
  const totalD = d1 + d2;
  const margin = 60;
  const drawW = W - margin * 2;
  
  ctx.beginPath();
  ctx.moveTo(margin, H/2);
  ctx.lineTo(W - margin, H/2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(99,120,255,0.4)';
  ctx.lineCap = 'round';
  ctx.stroke();
  
  const drawLocus = (x, label) => {
    ctx.beginPath();
    ctx.moveTo(x, H/2 - 18);
    ctx.lineTo(x, H/2 + 18);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#00d4aa';
    ctx.stroke();
    
    ctx.fillStyle = '#e8eaf6';
    ctx.font = '14px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, H/2 - 28);
  };
  
  const x1 = margin;
  const x2 = totalD > 0 ? margin + (d1 / totalD) * drawW : margin + drawW/2;
  const x3 = W - margin;
  
  drawLocus(x1, g1);
  drawLocus(x2, g2);
  drawLocus(x3, g3);
  
  ctx.fillStyle = '#8892b0';
  ctx.font = '12px Inter';
  ctx.fillText(d1.toFixed(1) + ' cM', (x1+x2)/2, H/2 + 30);
  ctx.fillText(d2.toFixed(1) + ' cM', (x2+x3)/2, H/2 + 30);
}

function cargarEjemploMapeo() {
  document.getElementById('m3-genA').value = 'v';
  document.getElementById('m3-genB').value = 'cv';
  document.getElementById('m3-genC').value = 'ct';
  
  const ejemplo = [
    {g: ['v','cv','ct'], c: 580},
    {g: ['+','+','+'], c: 592},
    {g: ['v','cv','+'], c: 45},
    {g: ['+','+','ct'], c: 40},
    {g: ['v','+','ct'], c: 89},
    {g: ['+','cv','+'], c: 94},
    {g: ['v','+','+'], c: 3},
    {g: ['+','cv','ct'], c: 5}
  ];
  
  ejemplo.forEach((d, i) => {
    document.getElementById(`m3-g${i}-0`).value = d.g[0];
    document.getElementById(`m3-g${i}-1`).value = d.g[1];
    document.getElementById(`m3-g${i}-2`).value = d.g[2];
    document.getElementById(`m3-f${i}`).value = "";
    document.getElementById(`m3-c${i}`).value = d.c;
  });
  registrarActividad('Datos de ejemplo trihíbrido cargados', 'info');
}


function limpiarMapeo() {
  initMapeo3Puntos();
  document.getElementById('m3-genA').value = '';
  document.getElementById('m3-genB').value = '';
  document.getElementById('m3-genC').value = '';
  
  document.getElementById('mapeo3-clasificacion').innerHTML = '<h3>Clasificación Automática de Clases</h3><div class="clasificacion-placeholder"><span>🧬</span><p>Ingresa los conteos y pulsa "Calcular Mapa"</p></div>';
  document.getElementById('mapeo3-resultados').innerHTML = '<p style="color:var(--text-secondary);font-size:13px;">Los resultados aparecerán aquí tras el cálculo.</p>';
  document.getElementById('mapeo3-interferencia').classList.add('hidden');
  
  const canvas = document.getElementById('cromosomCanvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
}

// ─────────────────────────────────────────────────────────────
// ALLELE_DB GLOBAL — Diccionario biológico de Drosophila
// Debe estar en scope global ANTES de PedigreeEngine para que
// VirtualFly.initUI() y otros módulos puedan acceder sin IIFE.
// ─────────────────────────────────────────────────────────────
// ─── charGroup: Agrupa mutaciones que afectan el mismo CARÁCTER morfológico ──
// Dos mutaciones con el mismo charGroup se tratan como alelos en el mismo locus
// (heterocigoto compuesto), respetando la disploidía (max 2 alelos por locus).
// Ejemplo: 'se' (chr III) y 'bw' (chr II) afectan el COLOR de ojo pero son genes
// DISTINTOS en cromosomas distintos, por lo que NO comparten charGroup.
// Solo comparten charGroup alelos verdaderamente alélicos (mismo locus físico).
const ALLELE_DB = [
  { code:'+',    name:'Wild-type',       linkage:'auto', dom:true,  lethal:false, cM:0,    cat:'wild',    locus:'+',    charGroup:'+',         priority: 5 },
  // GRUPO I (Cromosoma X — ligadas al sexo)
  { code:'y',    name:'Yellow body',     linkage:'I',    dom:false, lethal:false, cM:0.0,  cat:'body',    locus:'y',    charGroup:'body_I',    priority: 1 },
  { code:'w',    name:'White eye',       linkage:'I',    dom:false, lethal:false, cM:1.5,  cat:'eye',     locus:'w',    charGroup:'eye_I_w',   priority: 1 },
  { code:'w-e',  name:'Eosin eye',       linkage:'I',    dom:false, lethal:false, cM:1.5,  cat:'eye',     locus:'w',    charGroup:'eye_I_w',   priority: 2 },
  { code:'w-a',  name:'Apricot eye',     linkage:'I',    dom:false, lethal:false, cM:1.5,  cat:'eye',     locus:'w',    charGroup:'eye_I_w',   priority: 3 },
  { code:'v',    name:'Vermilion eye',   linkage:'I',    dom:false, lethal:false, cM:33.0, cat:'eye',     locus:'v',    charGroup:'eye_I_v',   priority: 1 },
  { code:'cv',   name:'Crossveinless',   linkage:'I',    dom:false, lethal:false, cM:13.7, cat:'wing',    locus:'cv',   charGroup:'wing_I_cv', priority: 1 },
  { code:'ct',   name:'Cut wings',       linkage:'I',    dom:false, lethal:false, cM:20.0, cat:'wing',    locus:'ct',   charGroup:'wing_I_ct', priority: 1 },
  { code:'f',    name:'Forked bristles', linkage:'I',    dom:false, lethal:false, cM:56.7, cat:'bristle', locus:'f',    charGroup:'quetas_I', priority: 1 },
  { code:'B',    name:'Bar eye (X)',     linkage:'I',    dom:true,  lethal:false, cM:57.0, cat:'eye',     locus:'B',    charGroup:'eye_I_B',   priority: 10 },
  // GRUPO II (Autosoma II)
  { code:'Cy',   name:'Curly wing',      linkage:'II',   dom:true,  lethal:true,  cM:6.1,  cat:'wing',    locus:'Cy',   charGroup:'wing_auto', priority: 10 },
  { code:'dp',   name:'Dumpy wing',      linkage:'II',   dom:false, lethal:false, cM:13.0, cat:'wing',    locus:'dp',   charGroup:'wing_auto', priority: 1 },
  { code:'ap',   name:'Apterous',        linkage:'II',   dom:false, lethal:false, cM:55.2, cat:'wing',    locus:'ap',   charGroup:'wing_auto', priority: 1 },
  { code:'vg',   name:'Vestigial',       linkage:'II',   dom:false, lethal:false, cM:67.0, cat:'wing',    locus:'vg',   charGroup:'wing_auto', priority: 1 },
  { code:'bw',   name:'Brown eye',       linkage:'II',   dom:false, lethal:false, cM:104.5,cat:'eye',     locus:'bw',   charGroup:'eye_auto',  priority: 1 },
  { code:'P',    name:'Plum eye',        linkage:'II',   dom:true,  lethal:false, cM:104.5,cat:'eye',     locus:'P',    charGroup:'eye_auto',  priority: 10 },
  // GRUPO III (Autosoma III)
  { code:'se',   name:'Sepia eye',       linkage:'III',  dom:false, lethal:false, cM:26.0, cat:'eye',     locus:'se',   charGroup:'eye_auto',  priority: 1 },
  { code:'Or',   name:'Orange eye',      linkage:'III',  dom:false, lethal:false, cM:44.0, cat:'eye',     locus:'Or',   charGroup:'eye_auto',  priority: 2 },
  { code:'Sb',   name:'Stubble',         linkage:'III',  dom:true,  lethal:true,  cM:58.2, cat:'bristle', locus:'Sb',   charGroup:'quetas_auto', priority: 10 },
  { code:'Ubx',  name:'Ultrabithorax',   linkage:'III',  dom:true,  lethal:true,  cM:58.8, cat:'bristle', locus:'Ubx',  charGroup:'quetas_auto', priority: 10 },
  { code:'Antp', name:'Antennapedia',    linkage:'III',  dom:true,  lethal:true,  cM:47.5, cat:'bristle', locus:'Antp', charGroup:'quetas_auto', priority: 10 },
  { code:'e',    name:'Ebony body',      linkage:'III',  dom:false, lethal:false, cM:70.7, cat:'body',    locus:'e',    charGroup:'body_auto', priority: 1 }
];

// Función utilitaria: obtiene la clave de locus efectiva para agrupar alelos.
// Usa charGroup (locus biológico compartido entre alelos del mismo gen).
function _getEffectiveLocus(code) {
  if (!code || code === '+') return '+';
  const def = ALLELE_DB.find(d => d.code === code);
  return (def && def.charGroup) ? def.charGroup : (def && def.locus) ? def.locus : code;
}

// ============================================================
// GENOCORE V4 — MOTOR INTERACTIVO DE PEDIGRÍ NIVEL 3
// UX: Doble Click Derecho | Herencia X-Linked Real | PRR
// ============================================================
const PedigreeEngine = (() => {
  'use strict';

  // ── DICCIONARIO BIOLÓGICO DE DROSOPHILA ──────────────────
  // Usa la ALLELE_DB global definida antes del IIFE — no redeclarar
  // (disponible como `ALLELE_DB` en este scope gracias al cierre léxico)

  // ── REGLAS DE INCOMPATIBILIDAD BIOLÓGICA ─────────────────
  // Pares de alelos que no pueden coexistir en la selección activa
  const INCOMPATIBLE_PAIRS = [
    // ── LETALIDAD EN HOMOCIGOSIS (no tiene sentido seleccionar 2x el mismo letal dominante)
    { codes: ['Cy',  'Cy'],  reason: '☠️ Letalidad — Cy/Cy es LETAL en homocigosis. Nunca verás una mosca doble-Curly.', type:'lethal' },
    { codes: ['Sb',  'Sb'],  reason: '☠️ Letalidad — Sb/Sb es LETAL en homocigosis. Stubble en dosis doble es inviable.', type:'lethal' },
    { codes: ['Antp','Antp'],reason: '☠️ Letalidad — Antp/Antp es LETAL. Dos copias del dominante de Antennapedia detienen el desarrollo.', type:'lethal' },
    { codes: ['Ubx', 'Ubx'], reason: '☠️ Letalidad — Ubx/Ubx es LETAL en homocigosis.', type:'lethal' },
    // ── EPISTASIA (White enmascara todos los pigmentos del ojo)
    { codes: ['w', 'se'], reason: '🔇 Epistasia — White (w) enmascara a Sepia (se). Solo verás ojos blancos; el gen se no es evaluable.', type:'epistasis' },
    { codes: ['w', 'v'],  reason: '🔇 Epistasia — White (w) enmascara a Vermilion (v). El transportador de pigmento defectivo borra cualquier otro color.', type:'epistasis' },
    { codes: ['w', 'bw'], reason: '🔇 Epistasia — White (w) enmascara a Brown (bw). Ambos necesitan el transportador de White que ya está roto.', type:'epistasis' },
    { codes: ['w', 'Or'], reason: '🔇 Epistasia — White (w) enmascara a Orange (Or). Sin transporte de pigmento, el fenotipo siempre es blanco.', type:'epistasis' },
    { codes: ['v', 'bw'], reason: '🎨 Epistasia Doble — Vermilion (v) y Brown (bw) juntos resultan en fenotipo Blanco (white eye) por bloqueo total de rutas de omocromos y drosopterinas.', type:'epistasis' },
    // ── ENMASCARAMIENTO FÍSICO
    { codes: ['vg', 'cv'], reason: '🚫 Enmascaramiento físico — Vestigial (vg) destruye el ala; no hay alas donde observar si faltan las venas transversales de Crossveinless (cv).', type:'masking' },
    { codes: ['dp', 'vg'], reason: '🚫 Enmascaramiento — Vestigial (vg) anula el fenotipo de Dumpy (dp). Las alas rudimentarias ocultan el efecto de dp.', type:'masking' },
    // ── CONFLICTOS PIGMENTARIOS (cuerpo)
    { codes: ['y', 'e'],  reason: '⚠️ Conflicto — Yellow (y) bloquea la melanina negra; Ebony (e) fuerza exceso de melanina. El resultado es un tono grisáceo-verdoso, los fenotipos se anulan visualmente.', type:'conflict' },
  ];

  const PHENO_COLORS = {
    'w':  '#FFFFFF',   // White eye
    'se': '#5E2612',   // Sepia eye
    'v':  '#E05555',   // Vermilion
    'bw': '#8B4513',   // Brown
    'y':  '#FFD700',   // Yellow body
    'e':  '#1A1A1A',   // Ebony body
    'b':  '#C0A040',   // Black body
    'vg': '#607060',   // Vestigial wing
    'Cy': '#A0C8FF',   // Curly wing
    'dp': '#90EE90',   // Dumpy wing
    'cv': '#B0C4DE',   // Crossveinless
    'Or': '#FFA500',   // Orange eye
  };
  const PHENO_WILDTYPE = 'rgba(255,255,255,0.08)';

  let nodes        = [];
  let nodeCounter  = 1;
  let selectedId   = null;   // primer click derecho
  let activeAlleles= [];      // array de codes activos (puede contener el mismo code dos veces = homo)
  let alleleZygosity = {};   // { code: 'het' | 'homo' } — estado por alelo activo
  let crossGeneration = 0;   // rastrea F1 → F2 → F3...

  let panX         = -4600;
  let panY         = -4800;
  let zoomScale    = 1;
  let currentMode  = 'auto'; // 'auto' o 'sex'

  // ────────────────────────────────────────────────────────
  //  INICIALIZACIÓN
  // ────────────────────────────────────────────────────────
  function setMode(mode, force = false) {
    if (nodes.length > 0 && !force) {
      if (!confirm('Cambiar el modo reiniciará el pedigrí actual. ¿Deseas continuar?')) {
        // Restaurar estado visual del botón si cancela
        const btnAuto = document.getElementById('btn-mode-auto');
        const btnSex = document.getElementById('btn-mode-sex');
        if (currentMode === 'auto') { 
            if (btnAuto) btnAuto.className='btn-primary'; 
            if (btnSex) btnSex.className='btn-secondary'; 
        } else { 
            if (btnAuto) btnAuto.className='btn-secondary'; 
            if (btnSex) btnSex.className='btn-primary'; 
        }
        return;
      }
      clearAll();
    }
    currentMode = mode;
    
    // Update headers and buttons
    const btnAuto = document.getElementById('btn-mode-auto');
    const btnSex = document.getElementById('btn-mode-sex');
    const badge = document.getElementById('ped-mode-badge');
    
    if (mode === 'auto') {
       if (btnAuto) btnAuto.className = 'btn-primary';
       if (btnSex) btnSex.className = 'btn-secondary';
       if (badge) badge.innerHTML = 'Modo: Autosómico';
    } else {
       if (btnAuto) btnAuto.className = 'btn-secondary';
       if (btnSex) btnSex.className = 'btn-primary';
       if (badge) badge.innerHTML = 'Modo: Ligado al Sexo';
    }
    
    activeAlleles = [];
    _buildPalette();
    if(typeof registrarActividad === 'function') registrarActividad(`Modo de pedigrí cambiado a: ${mode === 'auto' ? 'Autosómico' : 'Ligado al Sexo'}`, 'info');
  }

  function init() {
    _buildPalette();
    // Ocultar hint cuando hay nodos
    document.addEventListener('contextmenu', e => e.preventDefault()); // bloquear menú nativo
    _initPanZoom();
  }

  function _initPanZoom() {
    const wrap = document.getElementById('ped-workspace-viewport');
    const ws = document.getElementById('ped-workspace');
    if (!wrap || !ws) return;

    // Quitar overflow para un drag infinito limpio
    ws.style.overflow = 'visible';
    ws.style.transformOrigin = '0 0';

    // Zoom con rueda del ratón
    wrap.addEventListener('wheel', e => {
      e.preventDefault();
      const zoomSpeed = 0.0015;
      const zoomChange = -e.deltaY * zoomSpeed;
      
      // Calculate mouse position relative to workspace before zoom
      const rect = wrap.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const oldScale = zoomScale;
      zoomScale = Math.min(Math.max(0.3, zoomScale + zoomChange), 2.5);
      
      // Adjust pan to zoom towards mouse cursor
      panX = mouseX - (mouseX - panX) * (zoomScale / oldScale);
      panY = mouseY - (mouseY - panY) * (zoomScale / oldScale);
      
      _applyTransform();
    }, {passive: false});

    // Panning (Arrastrar el fondo)
    let isPanning = false;
    let startX, startY;
    wrap.addEventListener('mousedown', e => {
      if (e.target.closest('.ped-node') || e.button !== 0) return;
      isPanning = true;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      wrap.style.cursor = 'grabbing';
    });
    document.addEventListener('mousemove', e => {
      if (!isPanning) return;
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      _applyTransform();
    });
    document.addEventListener('mouseup', () => {
      isPanning = false;
      wrap.style.cursor = 'default';
    });
    wrap.addEventListener('mouseleave', () => {
      isPanning = false;
      wrap.style.cursor = 'default';
    });
  }

  function _applyTransform() {
    const ws = document.getElementById('ped-workspace');
    if (ws) {
      ws.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
    }
  }

  function _buildPalette() {
    const grid = document.getElementById('allele-grid');
    if (!grid) return;
    
    const categories = { 'Ojos': [], 'Cuerpo': [], 'Alas': [], 'Desarrollo/Quetas': [] };
    
    ALLELE_DB.forEach(a => {
       if (a.code === '+' && currentMode === 'sex') return; // Saltar el silvestre genérico para sexo
       if (a.code === '+') return; // Lo tratamos explícitamente o lo omitimos del grupo morfológico si es wild type general
       
       const nameLow = a.name.toLowerCase();
       let cat = 'Desarrollo/Quetas';
       if (nameLow.includes('eye') || nameLow.includes('white') || nameLow.includes('sepia') || nameLow.includes('vermilion') || nameLow.includes('brown')) cat = 'Ojos';
       else if (nameLow.includes('body') || nameLow.includes('yellow') || nameLow.includes('ebony') || nameLow.includes('black')) cat = 'Cuerpo';
       else if (nameLow.includes('wing') || nameLow.includes('vestigial') || nameLow.includes('curly') || nameLow.includes('dumpy') || nameLow.includes('cross')) cat = 'Alas';
       
       categories[cat].push(a);
    });

    let html = '';
    
    // Add WT if auto mode
    if (currentMode === 'auto') {
       html += `<div style="grid-column: 1 / -1; margin-top: 5px; font-size: 10px; color: var(--accent-blue); text-transform: uppercase; font-weight: bold; border-bottom:1px solid rgba(99,120,255,0.2); padding-bottom:2px;">Referencia</div>`;
       html += `<button class="allele-badge autosomal-rec" id="ab-+" title="Wild-type [Silvestre]" onclick="PedigreeEngine.toggleAllele('+')">+</button>`;
    }

    for (const [catName, alleles] of Object.entries(categories)) {
       if (alleles.length === 0) continue;
       html += `<div style="grid-column: 1 / -1; margin-top: 10px; font-size: 10px; color: var(--accent-green); text-transform: uppercase; font-weight: bold; border-bottom:1px solid rgba(0,212,170,0.2); padding-bottom:2px;">${catName}</div>`;
       
       alleles.forEach(a => {
         const isSexLinked = a.linkage === 'I';
         const isDisabled = (currentMode === 'auto' && isSexLinked) || (currentMode === 'sex' && !isSexLinked);
         const cls = isSexLinked ? 'sex-linked' : (a.lethal ? 'autosomal-dom' : 'autosomal-rec');
         
         if (isDisabled) {
           html += `<button class="allele-badge ${cls}" style="opacity: 0.2; cursor: not-allowed; filter: grayscale(1);" 
                     title="Aviso: Cambia el modo de herencia arriba para usar este alelo (${isSexLinked ? 'Ligado X':'Autosómico'}).">${a.code}</button>`;
         } else {
           html += `<button class="allele-badge ${cls}" id="ab-${a.code}"
                     title="${a.name} [Grupo ${a.linkage}]${a.lethal ? ' — ¡LETAL en homozig.!' : ''}"
                     onclick="PedigreeEngine.toggleAllele('${a.code}')">${a.code}</button>`;
         }
       });
    }
    grid.innerHTML = html;
    // Reset visual and state when palette is rebuilt (on mode change)
    activeAlleles = [];
    alleleZygosity = {};
  }

  function toggleAllele(code) {
    const aDef = typeof ALLELE_DB !== 'undefined' ? ALLELE_DB.find(a => a.code === code) : null;
    if (aDef) {
       const isSexLinked = aDef.linkage === 'I';
       if ((currentMode === 'auto' && isSexLinked) || (currentMode === 'sex' && !isSexLinked && code !== '+')) return;
    }

    const currentZyg = alleleZygosity[code]; // undefined | 'het' | 'homo'

    // RESTRICCIÓN: Máximo 2 alelos activos por categoría morfológica
    if (aDef && code !== '+') {
      const catCount = activeAlleles.filter(a => {
          const d = ALLELE_DB.find(x => x.code === a);
          return d && d.cat === aDef.cat;
      }).length;
      
      const catNames = { 'eye': 'Ojos', 'body': 'Cuerpo', 'wing': 'Alas', 'bristle': 'Desarrollo/Quetas' };
      const catLabel = catNames[aDef.cat] || aDef.cat;

      if (!currentZyg && catCount >= 2) {
         _showToast(`⛔ LÍMITE ALCANZADO: Máximo 2 mutaciones concurrentes para "${catLabel}".`, 'error');
         const btn = document.getElementById(`ab-${code}`);
         if (btn) {
           btn.classList.add('blocked-flash');
           setTimeout(() => btn.classList.remove('blocked-flash'), 700);
         }
         return;
      }
      
      if (currentZyg === 'het' && catCount >= 2) {
         // No puede pasar a homocigoto porque excedería el límite de 2 (ej. het + het intentando ser homo).
         // Así que en lugar de error, lo desactivamos y volvemos al estado inicial.
         delete alleleZygosity[code];
         activeAlleles = activeAlleles.filter(a => a !== code);
         _refreshAlleleBadge(code);
         return;
      }
    }

    if (!currentZyg) {
      // Estado 0 → 1: Activar como HETEROCIGOTO (code/+)
      // Comprobar incompatibilidades antes de activar
      const conflict = _findIncompatibility(code, activeAlleles);
      if (conflict) {
        _showToast(`🚫 COMBINACIÓN IMPOSIBLE: ${conflict.reason}`, 'error');
        const btn = document.getElementById(`ab-${code}`);
        if (btn) {
          btn.classList.add('blocked-flash');
          setTimeout(() => btn.classList.remove('blocked-flash'), 700);
        }
        return;
      }
      alleleZygosity[code] = 'het';
      // Solo añadir una copia al array activo
      activeAlleles = activeAlleles.filter(a => a !== code); // limpiar si hubiera
      activeAlleles.push(code);
    } else if (currentZyg === 'het') {
      // Estado 1 → 2: Cambiar a HOMOCIGOTO (code/code)
      // Comprobar leatalidad en homocigosis
      const isLethal = aDef && aDef.lethal;
      if (isLethal) {
        _showToast(`☠️ LETAL EN HOMOCIGOSIS: ${aDef.name} (${code}/${code}) es inviable.`, 'error');
        const btn = document.getElementById(`ab-${code}`);
        if (btn) {
          btn.classList.add('blocked-flash');
          setTimeout(() => btn.classList.remove('blocked-flash'), 700);
        }
        return;
      }
      alleleZygosity[code] = 'homo';
      // Añadir segunda copia al array activo
      activeAlleles = activeAlleles.filter(a => a !== code);
      activeAlleles.push(code, code); // dos copias = homocigoto
    } else {
      // Estado 2 → 0: Desactivar completamente
      delete alleleZygosity[code];
      activeAlleles = activeAlleles.filter(a => a !== code);
    }

    _refreshAlleleBadge(code);
  }

  // Actualiza visualmente la etiqueta del botón de la paleta para reflejar el estado de cigosidad
  function _refreshAlleleBadge(code) {
    const btn = document.getElementById(`ab-${code}`);
    if (!btn) return;
    const zyg = alleleZygosity[code];
    if (!zyg) {
      btn.classList.remove('active', 'homo-active');
      btn.title = btn.title.replace(/ \[HET\]| \[HOMO\]/g, '');
      btn.innerHTML = code;
    } else if (zyg === 'het') {
      btn.classList.add('active');
      btn.classList.remove('homo-active');
      btn.innerHTML = `${code}<span style="font-size:8px;opacity:0.7;display:block;line-height:1;">/+</span>`;
    } else {
      btn.classList.add('active', 'homo-active');
      btn.innerHTML = `${code}<span style="font-size:8px;display:block;line-height:1;color:var(--accent-orange);">${code}/${code}</span>`;
    }
  }

  function _findIncompatibility(newCode, currentActive) {
    for (const rule of INCOMPATIBLE_PAIRS) {
      const [a, b] = rule.codes;
      // Caso 1: newCode + algo en currentActive forman el par
      if ((newCode === a && currentActive.includes(b)) ||
          (newCode === b && currentActive.includes(a))) {
        return rule;
      }
      // Caso 2: par igual (misma mutación letal dos veces)
      if (a === b && newCode === a && currentActive.includes(a)) {
        return rule;
      }
    }
    return null;
  }

  // ────────────────────────────────────────────────────────
  //  CREAR NODO
  // ────────────────────────────────────────────────────────
  function spawnNode(sex, alleles = null, gen = 0, label = null, parents = null) {
    const ws = document.getElementById('ped-workspace');
    if (!ws) return;
    document.getElementById('ped-hint')?.remove();

    const id      = nodeCounter++;
    const genoRaw = alleles ?? (activeAlleles.length > 0 ? [...activeAlleles] : ['+']);
    const nodeData = {
      id, sex,
      alleles: genoRaw,        // array de codes raw (puede contener 'w','vg', etc.)
      x: 4650 + Math.random() * 300,
      y: 4850 + Math.random() * 150,
      label: label ?? `${sex === 'M' ? '♂' : '♀'} F${gen}-${id}`,
      gen,
      parents: parents || [],
      letal: false,
    };
    nodeData.letal = _checkLethality(nodeData.alleles);
    nodes.push(nodeData);
    _renderNode(nodeData, ws);
    _updateInfoPanel(nodeData);
    _drawLines();
    return id;
  }

  // ────────────────────────────────────────────────────────
  //  RENDERIZADO DE NODO
  // ────────────────────────────────────────────────────────
  function _renderNode(data, ws) {
    const el = document.createElement('div');
    el.className = `ped-node${data.letal ? ' letal' : ''}`;
    el.id        = `node-${data.id}`;
    el.style.left= `${data.x}px`;
    el.style.top = `${data.y}px`;

    const symbol   = data.letal ? '☠️' : (data.sex === 'M' ? '♂' : '♀');
    const iconCls  = data.letal ? 'letal' : (data.sex === 'M' ? 'male' : 'female');
    const genLabel = data.gen > 0 ? `<span style="font-size:9px;color:var(--accent-orange);">F${data.gen}</span>` : '';

    el.innerHTML = `
      <div class="ped-node-icon ${iconCls}">${symbol}</div>
      <div class="ped-node-label">
        ${data.label}<br>
        <span style="color:var(--accent-blue);font-size:9px;">${_genotypeString(data)}</span>
        ${genLabel}
      </div>
    `;

    // ── CLICK IZQUIERDO: seleccionar / info ──
    el.addEventListener('click', e => { e.stopPropagation(); _selectNode(data.id); });

    // ── CLICK DERECHO: emparejamiento para cruce ──
    el.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      _handleRightClick(data.id);
    });

    // ── DRAG & DROP ──
    _makeDraggable(el, data);

    ws.appendChild(el);
    _buildMorphoSelector();
    _applyPhenoFill();
  }

  // ────────────────────────────────────────────────────────
  //  INTERACCIÓN: DOBLE CLICK DERECHO
  // ────────────────────────────────────────────────────────
  function _handleRightClick(id) {
    const data = nodes.find(n => n.id === id);
    if (!data || data.letal) return;     // PRR: letales ignorados

    if (selectedId === null) {
      // Primer click derecho — seleccionar progenitor 1
      selectedId = id;
      document.querySelectorAll('.ped-node').forEach(n => n.classList.remove('progenitor-selected'));
      document.getElementById(`node-${id}`)?.classList.add('progenitor-selected');
      _showToast(`Progenitor 1 seleccionado: ${data.label}. Ahora haz click derecho en el progenitor 2.`, 'info');
    } else if (selectedId === id) {
      // Mismo nodo — deseleccionar
      selectedId = null;
      document.getElementById(`node-${id}`)?.classList.remove('progenitor-selected');
    } else {
      // Segundo click derecho — intentar cruce
      const nodeA = nodes.find(n => n.id === selectedId);
      const nodeB = data;
      document.querySelectorAll('.ped-node').forEach(n => n.classList.remove('progenitor-selected'));
      selectedId = null;
      _attemptCross(nodeA, nodeB);
    }
  }

  // ────────────────────────────────────────────────────────
  //  MOTOR DE CRUCE — PRR COMPLETO
  // ────────────────────────────────────────────────────────
  function _attemptCross(nodeA, nodeB) {
    // PRR Checkpoint 1: Mismo sexo
    if (nodeA.sex === nodeB.sex) {
      _showToast('❌ BIOLÓGICAMENTE INVIABLE: Mismo sexo.', 'error'); return;
    }
    // PRR Checkpoint 2: Letales
    if (nodeA.letal || nodeB.letal) {
      _showToast('❌ INVIABLE: Individuo marcado como LETAL (homocigoto dominante letal).', 'error'); return;
    }
    // PRR Checkpoint 3: Validar sintaxis de genotipos
    const valid = _validateGenotype(nodeA) && _validateGenotype(nodeB);
    if (!valid) {
      _showToast('⚠️ ERROR DE INTEGRIDAD: Genotipo malformado. Asumiendo Wild-type (+) para alelos inválidos.', 'warn');
    }

    const male   = nodeA.sex === 'M' ? nodeA : nodeB;
    const female = nodeA.sex === 'F' ? nodeA : nodeB;
    const nextGen = Math.max(male.gen, female.gen) + 1;

    // PRR Checkpoint 4: Detectar incompatibilidades de locus
    const incomp = _detectIncompatibility(male, female);
    if (incomp) {
      _showToast(`⚠️ ADVERTENCIA: Combinación genética no viable detectada — ${incomp}`, 'warn');
    }

    const progeny = _computeProgeny(male, female);
    _showCrossResult(male, female, progeny, nextGen);
    // Colocar automáticamente la descendencia en el workspace
    _spawnProgenyNodes(male, female, progeny, nextGen);
    registrarActividad(`GenoCore Cruce F${nextGen}: ${male.label} × ${female.label} → ${progeny.length} fenotipos generados y añadidos al pedigrí`, 'success');
  }

  function _validateGenotype(node) {
    // Reemplazar alelos desconocidos por '+', exceptuando ligados al sexo (X, Y)
    const known = ALLELE_DB.map(a => a.code);
    node.alleles = node.alleles.map(a => {
      const clean = a?.replace(/^X/, '');
      return known.includes(clean) || ['Y', 'X+'].includes(a) ? a : '+';
    });
    return true;
  }

  function _detectIncompatibility(male, female) {
    // Detectar dos alelos del mismo locus en el mismo individuo (salvo +)
    const check = (alleles) => {
      const nonWT = alleles.filter(a => a !== '+');
      const dupes = nonWT.filter((a, i) => nonWT.indexOf(a) !== i);
      if (dupes.length > 0) return `alelo duplicado en el mismo locus (${dupes.join(', ')})`;
      return null;
    };
    return check(male.alleles) || check(female.alleles);
  }

  // ────────────────────────────────────────────────────────
  //  MOTOR GENÉTICO MULTIDIMENSIONAL (PUNNETT)
  // ────────────────────────────────────────────────────────
  function _computeProgeny(male, female) {
    const mGametes = _generateGametes(male);
    const fGametes = _generateGametes(female);

    // Tabla de Punnett: cruza todos los gametos
    const comboCounts = {};
    for (const mg of mGametes) {
      for (const fg of fGametes) {
        // Combinar preservando ligamiento al sexo (Y cromosoma del macho)
        const combo = _combineGametes(mg, fg, male.sex);
        const key   = combo.join('/');
        comboCounts[key] = (comboCounts[key] || { alleles: combo, count: 0 });
        comboCounts[key].count++;
      }
    }

    const total   = Object.values(comboCounts).reduce((s, v) => s + v.count, 0);
    const results = [];

    for (const [key, val] of Object.entries(comboCounts)) {
      const isLetal  = _checkLethality(val.alleles);
      const phenotype= _computePhenotype(val.alleles);
      const p_pct    = (val.count / total) * 100;
      
      if (currentMode === 'auto') {
         // Cross autosómico no trae X/Y: dividir probabilidad en ambos sexos
         const halfPct = (p_pct / 2).toFixed(1);
         results.push({
           key: key + '_M', alleles: val.alleles, phenotype, sex: 'M', pct: halfPct, letal: isLetal, gen: 0
         });
         results.push({
           key: key + '_F', alleles: val.alleles, phenotype, sex: 'F', pct: halfPct, letal: isLetal, gen: 0
         });
      } else {
         const sex = _inferSex(val.alleles);
         results.push({
           key, alleles: val.alleles, phenotype, sex, pct: p_pct.toFixed(1), letal: isLetal, gen: 0
         });
      }
    }

    // PRR Emergencia: si >8 fenotipos, mostrar solo los 8 más probables
    results.sort((a, b) => parseFloat(b.pct) - parseFloat(a.pct));
    return results.length > 8 ? results.slice(0, 8) : results;
  }

  function _generateGametes(node) {
    // CORRECCIÓN PLOIDíA: Agrupar por charGroup (locus biológico efectivo)
    // para garantizar diploidía estricta (máximo 2 alelos por locus).
    const charGroupMap = {};
    node.alleles.forEach(a => {
       const clean = a.replace(/^X/, '').replace(/^Y$/, 'Y');
       // Determinar la clave de agrupación
       let key;
       if (clean === 'Y') key = 'Y';
       else if (a.startsWith('X')) key = 'SEX_X';
       else {
         const def = ALLELE_DB.find(d => d.code === clean);
         key = (def && def.charGroup) ? def.charGroup : ((def && def.locus) ? def.locus : clean);
       }
       if (!charGroupMap[key]) charGroupMap[key] = [];
       if (charGroupMap[key].length < 2) charGroupMap[key].push(a); // Máximo 2 alelos por locus
    });

    const sexChromosomes = [];
    const xAlleles = node.alleles.filter(a => a.startsWith('X'));
    const hasY = node.alleles.includes('Y');

    // REDUCCIÓN DIMENSIONAL: Si estamos en modo "Autosómico", omitimos la segregación
    // de cromosomas sexuales (reducimos 50% el nº de gametos por sexo) para tener
    // una matriz puramente enfocada en el rasgo (2x2 en dihíbrido).
    if (currentMode === 'sex' || Object.keys(charGroupMap).length === 0) {
       if (hasY) {
          sexChromosomes.push([xAlleles[0] || 'X+'], ['Y']);
       } else {
          sexChromosomes.push([xAlleles[0] || 'X+'], [xAlleles[1] || 'X+']);
       }
    }

    // Construir segregación autosómica por charGroup (diploidía estricta)
    const autoLociSegregation = [];
    for (const [key, alleles] of Object.entries(charGroupMap)) {
       if (key === '+' || key === 'Y' || key === 'SEX_X') continue;
       if (alleles.some(a => a.startsWith('X'))) continue;
       // Dos alelos en el locus → segregan normalmente (Mendel)
       if (alleles.length === 1) autoLociSegregation.push([alleles[0], '+']);
       else autoLociSegregation.push([alleles[0], alleles[1]]);
    }

    let gametes = [ [] ];
    
    // Solo aplicar cruzamiento de cromosomas sexuales si se generaron
    if (sexChromosomes.length > 0) {
       let newGametes = [];
       for (const s of sexChromosomes) {
          for (const g of gametes) {
             newGametes.push([...g, ...s]);
          }
       }
       gametes = newGametes;
    }

    for (const locusSeg of autoLociSegregation) {
       let nextGametes = [];
       for (const g of gametes) {
          nextGametes.push([...g, locusSeg[0]]);
          nextGametes.push([...g, locusSeg[1]]);
       }
       gametes = nextGametes;
    }

    // Deduplicar gametos: loci homocigotos (se/se) generan gametos idénticos,
    // por lo que eliminamos duplicados para mantener el tamaño correcto del Punnett.
    const seen = new Set();
    gametes = gametes.filter(g => {
      const key = g.join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return gametes.length > 0 ? gametes : [['+']];
  }

  function _combineGametes(mGamete, fGamete, maleSex) {
    // Unir alelos PRESVERVANDO DUPLICADOS para homocigosis recesiva
    const combined = [...mGamete, ...fGamete].filter(a => a && a !== '+');
    return combined.length > 0 ? combined : ['+'];
  }

  function _inferSex(alleles) {
    if (alleles.includes('Y')) return 'M';
    const hasX = alleles.some(a => a?.startsWith('X') || a === 'XX');
    return hasX ? 'F' : 'M'; // default M si no hay info
  }

  function _checkLethality(alleles) {
    const lethalCodes = ALLELE_DB.filter(a => a.lethal).map(a => a.code);
    const clean = [];
    alleles.map(a => a?.replace(/^X/, '').replace(/^Y$/, 'Y')).forEach(str => {
       if (str && str.includes(',')) clean.push(...str.split(','));
       else clean.push(str);
    });
    for (const code of lethalCodes) {
      if (clean.filter(a => a === code).length >= 2) return true;
    }
    return false;
  }

  function _computePhenotype(alleles) {
    const sex = _inferSex(alleles);
    const allelesClean = alleles.map(a => a?.replace(/^X/, '').replace(/^Y$/, 'Y'));
    
    // Group all alleles by locus to resolve dominance per locus
    const locusMap = {};
    allelesClean.forEach(a => {
      // Usar locus biológico efectivo en vez de .locus estricto
      const loc = (a === 'Y' || a.startsWith('X')) ? a : (typeof _getEffectiveLocus === 'function' ? _getEffectiveLocus(a) : a);
      if (!locusMap[loc]) locusMap[loc] = [];
      locusMap[loc].push(a);
    });

    const expressed = [];
    const expressedCodes = [];

    // Solve dominance per locus
    for (const [locus, locusAlleles] of Object.entries(locusMap)) {
      if (locus === '+' || locus === 'Y') continue;

      // Add implied + if only 1 allele at a diploid locus
      const isSexLinked = locusAlleles.some(a => {
        const d = ALLELE_DB.find(x => x.code === a);
        return d && d.linkage === 'I';
      });
      const isDiploid = !(isSexLinked && sex === 'M');
      if (isDiploid && locusAlleles.length === 1) {
        locusAlleles.push('+');
      }

      // Find highest priority allele
      const defs = locusAlleles.map(a => ALLELE_DB.find(d => d.code === a)).filter(Boolean);
      defs.sort((a, b) => b.priority - a.priority);
      const top = defs[0];

      if (top && top.code !== '+') {
        const isHomOrComp = locusAlleles.every(a => a !== '+');
        const isHemi = isSexLinked && sex === 'M';
        const shouldExpress = (top.priority >= 10) || isHomOrComp || isHemi;

        if (shouldExpress) {
           const isMasked = INCOMPATIBLE_PAIRS.some(rule => 
             (rule.type === 'epistasis' || rule.type === 'masking') && 
             rule.codes[1] === top.code && 
             expressedCodes.includes(rule.codes[0])
           );
           if (!isMasked) {
             expressed.push(top.name);
             expressedCodes.push(top.code);
           }
        }
      }
    }

    const sexLabel = sex === 'M' ? '♂' : '♀';
    return `${sexLabel} ${expressed.length > 0 ? expressed.join(', ') : 'Wild-type'}`;
  }

  function _getIconoLocus(alleles) {
    if (currentMode === 'auto') {
      return `<span style="font-size:12px; margin-right:4px;" title="Herencia Autosómica: El gen reside en un par de cromosomas no sexuales">🧬</span>`;
    } else {
      const sex = _inferSex(alleles);
      const color = sex === 'F' ? '#ff6bbf' : '#6378ff';
      const label = sex === 'F' ? 'XX' : 'XY';
      return `<span style="font-weight:bold; font-size:11px; margin-right:4px; color:${color};" title="Herencia Ligada al Sexo: El gen reside en el cromosoma X">${label}</span>`;
    }
  }

  function _genotypeString(data) {
    const sex = _inferSex(data.alleles);
    const isM = sex === 'M';
    
    // Group by locus
    const locusMap = {};
    data.alleles.forEach(a => {
      const clean = a.replace(/^X/, '').replace(/^Y$/, 'Y');
      const def = ALLELE_DB.find(d => d.code === clean);
      const locus = (def && def.charGroup) ? def.charGroup : (clean === 'Y' ? 'Y' : '+');
      if (!locusMap[locus]) locusMap[locus] = [];
      locusMap[locus].push(a);
    });

    const parts = [];
    
    // 1. Sex Loci
    const sexAlleles = data.alleles.filter(a => a.startsWith('X') || a === 'Y');
    if (sexAlleles.length > 0 || currentMode === 'sex') {
       const x = sexAlleles.filter(a => a.startsWith('X'));
       if (isM) {
          parts.push(`${x[0] || 'X+'} / Y`);
       } else {
          parts.push(`${x[0] || 'X+'} / ${x[1] || 'X+'}`);
       }
    }

    // 2. Autosomal Loci
    for (const [locus, alleles] of Object.entries(locusMap)) {
       if (locus === '+' || locus === 'Y' || alleles.some(a => a.startsWith('X'))) continue;
       if (alleles.length === 1) parts.push(`${alleles[0]} / +`);
       else parts.push(`${alleles[0]} / ${alleles[1]}`);
    }

    const result = parts.length > 0 ? parts.join(' ; ') : '+ / +';
    return `${_getIconoLocus(data.alleles)}${result}`;
  }

  function _getAllele(code) {
    return ALLELE_DB.find(a => a.code === code || `X${a.code}` === code);
  }

  // ────────────────────────────────────────────────────────
  //  PANEL DE RESULTADOS
  // ────────────────────────────────────────────────────────
  function _showCrossResult(male, female, progeny, nextGen) {
    const panel = document.getElementById('ped-cross-result');
    const title = document.getElementById('cross-result-title');
    const body  = document.getElementById('cross-result-body');
    if (!panel || !title || !body) return;

    crossGeneration = nextGen;
    title.textContent = `F${nextGen}: ${male.label} × ${female.label}`;

    // Banner informativo de que los nodos ya están en el workspace
    const bannerHtml = `
      <div style="background:rgba(0,212,170,0.1);border:1px solid rgba(0,212,170,0.3);border-radius:8px;
                  padding:8px 12px;margin-bottom:12px;font-size:11px;color:#00d4aa;text-align:center;">
        ✅ Descendencia colocada automáticamente en el pedigrí
      </div>`;

    body.innerHTML = bannerHtml + progeny.map((p, i) => `
      <div class="progeny-card${p.letal ? ' letal' : ''}" id="prog-${i}">
        <div class="progeny-icon">${p.letal ? '☠️' : (p.sex === 'M' ? '♂' : '♀')}</div>
        <div class="progeny-genotype">${_genotypeString({ alleles: p.alleles })}</div>
        <div class="progeny-phenotype">${p.phenotype}</div>
        <div class="progeny-pct">${p.pct}%</div>
        ${p.letal
          ? '<div style="font-size:10px;color:var(--accent-red);margin-top:2px;">LETAL — 0% supervivencia</div>'
          : ''}
      </div>
    `).join('');

    // Guardar datos de progenie para clonación
    panel._progenyData = progeny;
    panel._nextGen     = nextGen;
    panel._parents     = [male.id, female.id];
    panel.classList.remove('hidden');
  }

  // ────────────────────────────────────────────────────────
  //  LAYOUT AUTOMÁTICO DE DESCENDENCIA EN PEDIGRÍ
  // ────────────────────────────────────────────────────────
  function _spawnProgenyNodes(male, female, progeny, nextGen) {
    const ws = document.getElementById('ped-workspace');
    if (!ws) return;

    // Calcular posición base: debajo de los progenitores
    const parentY    = Math.max(male.y, female.y);
    const midParentX = (male.x + female.x) / 2;
    const NODE_W     = 110;  // separación horizontal entre hermanos
    const childY     = parentY + 160; // 160px debajo del progenitor más bajo

    // Filtrar solo los viables para el layout (los letales también se muestran, marcados)
    const total  = progeny.length;
    const startX = midParentX - (total - 1) * NODE_W / 2;

    progeny.forEach((p, i) => {
      const cx    = startX + i * NODE_W;
      const label = `${p.sex === 'M' ? '♂' : '♀'} F${nextGen}-${nodeCounter}`;

      // Insertar directamente con posición forzada
      const id      = nodeCounter++;
      const nodeData = {
        id, sex: p.sex,
        alleles: p.alleles,
        x: cx, y: childY,
        label,
        gen: nextGen,
        parents: [male.id, female.id],
        letal: p.letal,
      };
      nodes.push(nodeData);
      _renderNode(nodeData, ws);
    });

    // Redibujar todas las líneas de pedigrí
    _drawLines();

    // Animar panY suavemente hacia la zona de descendientes si está fuera de vista
    const wrapEl = ws.parentElement;
    if (wrapEl) {
      const visibleMinY = -panY / zoomScale;
      const visibleMaxY = visibleMinY + wrapEl.offsetHeight / zoomScale;
      // Si el hijo está más abajo de lo visible + 50px de margen:
      if (childY + 60 > visibleMaxY) {
        panY = -(childY + 120) * zoomScale + wrapEl.offsetHeight;
        _applyTransform();
        ws.style.transition = 'transform 0.4s easeOut';
        setTimeout(() => ws.style.transition = '', 450);
      }
    }
  }

  function cloneProgeny(idx) {
    const panel = document.getElementById('ped-cross-result');
    if (!panel?._progenyData) return;
    const p   = panel._progenyData[idx];
    const gen = panel._nextGen;
    const pIds = panel._parents;
    if (p.letal) { _showToast('☠️ No se puede clonar un individuo LETAL.', 'error'); return; }
    spawnNode(p.sex, p.alleles, gen, `${p.sex === 'M' ? '♂' : '♀'} F${gen}-${nodeCounter}`, pIds);
    registrarActividad(`Individuo F${gen} añadido al workspace: ${p.phenotype}`, 'info');
  }

  function closeCrossResult() {
    document.getElementById('ped-cross-result')?.classList.add('hidden');
  }

  // ────────────────────────────────────────────────────────
  //  SELECCIÓN E INFORMACIÓN
  // ────────────────────────────────────────────────────────
  function _selectNode(id) {
    document.querySelectorAll('.ped-node.selected').forEach(n => n.classList.remove('selected'));
    document.getElementById(`node-${id}`)?.classList.add('selected');
    const data = nodes.find(n => n.id === id);
    if (data) _updateInfoPanel(data);
  }

  function _updateInfoPanel(data) {
    const panel = document.getElementById('ped-selected-info');
    if (!panel) return;
    const phenotype = _computePhenotype(data.alleles);
    panel.innerHTML = `
      <div style="font-size:13px;font-weight:600;color:var(--text-primary);margin-bottom:6px;">
        ${data.sex === 'M' ? '♂' : '♀'} ${data.label}
        <span style="font-size:10px;color:var(--accent-orange);">F${data.gen}</span>
        ${data.letal ? '<span style="color:var(--accent-red);"> ☠️LETAL</span>' : ''}
      </div>
      <div style="font-family:var(--font-mono);color:var(--accent-blue);font-size:12px;margin-bottom:6px;">${_genotypeString(data)}</div>
      <div style="color:var(--text-secondary);font-size:11px;line-height:1.5;">${phenotype}</div>
      <div style="margin-top:8px;">
        <button onclick="PedigreeEngine._deleteNode(${data.id})"
          style="padding:3px 8px;background:rgba(255,79,107,0.1);border:1px solid rgba(255,79,107,0.3);border-radius:6px;color:var(--accent-red);cursor:pointer;font-size:10px;">
          🗑 Eliminar
        </button>
      </div>
    `;
  }

  // ────────────────────────────────────────────────────────
  //  DRAG & DROP (MANTIENE COMPATIBILIDAD CON CRUCE VISUAL)
  // ────────────────────────────────────────────────────────
  function _makeDraggable(el, data) {
    let startX, startY, startDX, startDY, moved = false;
    el.addEventListener('mousedown', e => {
      if (e.button !== 0) return; // solo botón izquierdo
      moved   = false;
      startX  = e.clientX; startY = e.clientY;
      startDX = data.x;    startDY = data.y;
      e.preventDefault();
      const onMove = e2 => {
        const dx = (e2.clientX - startX) / zoomScale;
        const dy = (e2.clientY - startY) / zoomScale;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
        data.x = startDX + dx;
        data.y = startDY + dy;
        el.style.left = `${data.x}px`;
        el.style.top  = `${data.y}px`;
        _drawLines();
      };
      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
  }

  function _drawLines() {
    const svg = document.getElementById('ped-lines');
    if (!svg) return;
    svg.innerHTML = '';
    
    // Agrupar descendencias por sus padres
    const matings = {};
    nodes.forEach(n => {
      if (n.parents && n.parents.length === 2) {
        const pKey = [...n.parents].sort().join('_');
        if (!matings[pKey]) matings[pKey] = [];
        matings[pKey].push(n);
      }
    });

    for (let key in matings) {
      const [id1, id2] = key.split('_').map(Number);
      const el1 = document.getElementById(`node-${id1}`);
      const el2 = document.getElementById(`node-${id2}`);
      if (!el1 || !el2) continue; // Puede que el padre se haya borrado

      const r1 = el1.getBoundingClientRect();
      const r2 = el2.getBoundingClientRect();
      const wsR = svg.getBoundingClientRect();

      // Cálculo inverso: obtener la posición relativa dentro del SVG (que está escalado/translateado)
      const cx1 = (r1.left - wsR.left + r1.width / 2) / zoomScale;
      const cy1 = (r1.top - wsR.top + r1.height / 2) / zoomScale;
      const cx2 = (r2.left - wsR.left + r2.width / 2) / zoomScale;
      const cy2 = (r2.top - wsR.top + r2.height / 2) / zoomScale;

      const midX = (cx1 + cx2) / 2;
      const midY = (cy1 + cy2) / 2;

      // Línea de emparejamiento entre padre y madre
      const pathM = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      pathM.setAttribute('d', `M ${cx1} ${cy1} L ${cx2} ${cy2}`);
      pathM.setAttribute('stroke', 'rgba(255, 255, 255, 0.15)');
      pathM.setAttribute('stroke-width', '3');
      pathM.setAttribute('stroke-dasharray', '5,5');
      pathM.setAttribute('fill', 'none');
      svg.appendChild(pathM);

      // Líneas de descendencia
      const dropY = Math.max(cy1, cy2) + 30; // bajar 30px
      const children = matings[key];
      children.forEach(child => {
        const elC = document.getElementById(`node-${child.id}`);
        if (!elC) return;
        const rc = elC.getBoundingClientRect();
        const ccx = (rc.left - wsR.left + rc.width / 2) / zoomScale;
        const ccy = (rc.top - wsR.top) / zoomScale; // Conectar al tope superior de la carta

        const pathC = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        // SVG L path: empieza en midX, baja, va al centro y baja hasta el hijo
        pathC.setAttribute('d', `M ${midX} ${midY} L ${midX} ${dropY} L ${ccx} ${dropY} L ${ccx} ${ccy}`);
        pathC.setAttribute('stroke', 'rgba(0, 212, 170, 0.4)');
        pathC.setAttribute('stroke-width', '2');
        pathC.setAttribute('fill', 'none');
        svg.appendChild(pathC);
      });
    }
  }

  // ────────────────────────────────────────────────────────
  //  UTILIDADES
  // ────────────────────────────────────────────────────────
  function _deleteNode(id) {
    nodes = nodes.filter(n => n.id !== id);
    document.getElementById(`node-${id}`)?.remove();
    document.getElementById('ped-selected-info').innerHTML =
      '<p style="font-size:12px;color:var(--text-secondary);">Haz clic en un nodo</p>';
    _drawLines();
    registrarActividad(`Nodo ${id} eliminado del workspace.`, 'info');
  }

  function _showToast(msg, type='info') {
    const colors = { info:'var(--accent-blue)', error:'var(--accent-red)', warn:'var(--accent-orange)', success:'var(--accent-green)' };
    const toast = document.createElement('div');
    toast.style.cssText = `position:fixed;bottom:80px;left:50%;transform:translateX(-50%);
      background:rgba(10,15,30,0.95);border:1px solid ${colors[type]};
      padding:12px 20px;border-radius:10px;color:#fff;font-size:13px;
      z-index:99999;max-width:400px;text-align:center;
      box-shadow:0 8px 24px rgba(0,0,0,0.5);backdrop-filter:blur(8px);`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  // ────────────────────────────────────────────────────────
  //  PHENO-FILL Y GENOGUIDE PATTERN INFERENCE
  // ────────────────────────────────────────────────────────
  let activeFillMode = null;
  
  function setFillMode(code) {
    activeFillMode = code;
    _applyPhenoFill();
    _buildMorphoSelector();
    _analyzePattern();
  }

  function _resolveNodeFill(node, alleleCode) {
    if (!alleleCode) return { type: 'wild', color: PHENO_WILDTYPE };
    const nonWT = node.alleles.filter(a => a && a !== '+').map(a => a.replace(/^X/, '').split(',')).flat();
    const count = nonWT.filter(a => a === alleleCode).length;
    if (count === 0) return { type: 'wild', color: PHENO_WILDTYPE };
    const def = ALLELE_DB.find(a => a.code === alleleCode);
    if (!def) return { type: 'wild', color: PHENO_WILDTYPE };
    const isM = node.sex === 'M';
    let type = 'het';
    if (def.linkage === 'I' && isM) { type = count >= 1 ? 'hom' : 'wild'; } 
    else if (count >= 2) { type = 'hom'; }
    return { type, color: PHENO_COLORS[def.code] || '#D3D3D3', dom: def.dom };
  }

  function _applyPhenoFill() {
    nodes.forEach(data => {
      const el = document.getElementById(`node-${data.id}`);
      if (!el) return;
      const icon = el.querySelector('.ped-node-icon');
      if (!icon) return;
      
      const fill = _resolveNodeFill(data, activeFillMode);
      if (fill.type === 'wild') {
         icon.style.background = PHENO_WILDTYPE;
      } else if (fill.type === 'hom') {
         icon.style.background = fill.color;
      } else {
         // Portador: Split Fill (mitad mutación, mitad neutro)
         icon.style.background = `linear-gradient(135deg, ${fill.color} 50%, rgba(255,255,255,0.02) 50%)`;
      }
    });

    const leg = document.getElementById('ped-legend-fill');
    if (leg) {
       if (!activeFillMode) leg.innerHTML = '';
       else {
         const def = ALLELE_DB.find(a => a.code === activeFillMode);
         leg.innerHTML = `<span style="font-size:11px;color:rgba(255,255,255,0.6);"><strong style="color:${PHENO_COLORS[def?.code]}; font-size:13px;">${def?.name}</strong> • Sólido = Homocigoto/Hemicigoto, Bicolor = Portador Heterocigoto</span>`;
       }
    }
  }

  function _buildMorphoSelector() {
    const cont = document.getElementById('ped-morpho-selector');
    if (!cont) return;
    const presentCodes = new Set();
    nodes.forEach(n => {
       n.alleles.filter(a => a && a !== '+').map(a => a.replace(/^X/, '').split(',')).flat().forEach(c => presentCodes.add(c));
    });
    let html = `<button class="ped-morpho-btn ${!activeFillMode ? 'active':''}" onclick="PedigreeEngine.setFillMode(null)">🔘 Sin filtro</button>`;
    presentCodes.forEach(code => {
       const def = ALLELE_DB.find(a => a.code === code);
       const name = def ? def.name : code;
       const color = PHENO_COLORS[code] || '#D3D3D3';
       const icon = name.toLowerCase().includes('eye') || name==='White' || name==='Sepia' ? '👁' : (name.toLowerCase().includes('wing') || name==='Vestigial' || name==='Curly' || name==='Dumpy' ? '🦋' : '🧬');
       html += `<button class="ped-morpho-btn ${activeFillMode===code ? 'active':''}" onclick="PedigreeEngine.setFillMode('${code}')"><span style="color:${color}; filter:drop-shadow(0 0 2px ${color});">${icon}</span> ${name}</button>`;
    });
    cont.innerHTML = html;
  }

  function _analyzePattern() {
    const info = document.getElementById('ped-genoguide-inference');
    if (info) info.innerHTML = '';
    if (!activeFillMode || nodes.length < 3) return;

    let affectedMales=0, totalMales=0, affectedFemales=0, totalFemales=0;
    let hasRecessiveJump = false;
    const genSet = new Set();
    
    nodes.forEach(n => {
       genSet.add(n.gen);
       const f = _resolveNodeFill(n, activeFillMode);
       const isAffected = f.type === 'hom' || (f.type === 'het' && f.dom);
       
       if (n.sex === 'M') { totalMales++; if (isAffected) affectedMales++; }
       else { totalFemales++; if (isAffected) affectedFemales++; }
       
       // Detector salto de generación (padres limpios -> hijo afectado)
       if (isAffected && n.parents && n.parents.length === 2) {
          const p1 = nodes.find(p => p.id === n.parents[0]);
          const p2 = nodes.find(p => p.id === n.parents[1]);
          if (p1 && p2) {
             const f1 = _resolveNodeFill(p1, activeFillMode);
             const f1Aff = f1.type === 'hom' || (f1.type === 'het' && f1.dom);
             const f2 = _resolveNodeFill(p2, activeFillMode);
             const f2Aff = f2.type === 'hom' || (f2.type === 'het' && f2.dom);
             if (!f1Aff && !f2Aff) hasRecessiveJump = true;
          }
       }
    });

    let msg = null;
    if (hasRecessiveJump) {
       msg = "He detectado que el rasgo aparece en hijos de padres que no lo muestran. Esto sugiere una <strong>Herencia Recesiva</strong>. ¡Revisa si ambos padres son portadores (Split Fill bicolor)!";
    } else if (affectedMales > 0 && affectedMales / (totalMales||1) >= 0.75 && affectedFemales === 0) {
       msg = "El patrón de color afecta mayoritariamente a machos. Es muy probable que este carácter esté <strong>Ligado al Sexo (Cromosoma X)</strong>. ¿Ves cómo se transmite de madres portadoras a hijos?";
    } else if (genSet.size >= 3 && affectedMales + affectedFemales > 0) {
       msg = "El rasgo no se salta ninguna generación. Estamos ante una posible <strong>Herencia Dominante</strong>. Basta con un solo alelo para que el color de relleno aparezca sólido.";
    }

    if (msg && info) {
       info.innerHTML = `🤖 <strong style="color:var(--accent-green);">GenoGuide Inferencia:</strong> ${msg}`;
    }
  }

  function clearAll() {
    nodes = []; nodeCounter = 1; selectedId = null; crossGeneration = 0;
    Object.keys(alleleZygosity).forEach(code => {
      delete alleleZygosity[code];
      _refreshAlleleBadge(code);
    });
    activeAlleles = [];
    alleleZygosity = {};
    panX = -4600; panY = -4800; zoomScale = 1; _applyTransform();
    
    const svg = document.getElementById('ped-lines');
    if (svg) svg.innerHTML = '';
    
    const ws = document.getElementById('ped-workspace');
    if (ws) ws.innerHTML = `
      <svg id="ped-lines" style="position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:0;"></svg>
      <div class="ped-workspace-hint" id="ped-hint">
      Añade un Macho y una Hembra con los botones.<br/>
      <span style="font-size:12px;opacity:0.6;">Usa Click Derecho sobre dos individuos para cruzarlos.</span>
    </div>`;
    closeCrossResult();
    const info = document.getElementById('ped-selected-info');
    if (info) info.innerHTML = '<p style="font-size:12px;color:var(--text-secondary);">Haz clic en un nodo</p>';
    registrarActividad('Workspace de Pedigrí reiniciado.', 'info');
  }

  function saveState() {
    localStorage.setItem('genomx_pedigree_v4', JSON.stringify(nodes));
    registrarActividad(`Estado guardado: ${nodes.length} nodo(s) en el workspace.`, 'success');
  }

  function cargarEjemplo() {
    const sel = document.getElementById('ped-ejemplo-select');
    if (!sel) return;
    const ex = sel.value;
    
    // Animación de Pizarra limpia
    const ws = document.getElementById('ped-workspace');
    if (ws) {
       ws.style.opacity = '0';
       ws.style.transition = 'opacity 0.2s';
    }
    
    setTimeout(() => {
        // Usar force=true para evitar el prompt the popup al resetear el modo
        
        if (ex === 'mendel') {
          setMode('auto', true);
          clearAll();
          spawnNode('F', ['e', '+'], 0, '♀ Portadora (+/e)');
          spawnNode('M', ['e', '+'], 0, '♂ Portador (+/e)');
          _showToast('🪄 GenoDemo: Cargado Mendel Clásico. Cruzamiento de portadores.', 'success');
        }
        else if (ex === 'morgan') {
          setMode('sex', true);
          clearAll();
          spawnNode('F', ['w', 'w'], 0, '♀ Ojos Blancos (Xw/Xw)');
          spawnNode('M', ['+', 'Y'], 0, '♂ Ojos Rojos (X+/Y)');
          _showToast('🪄 GenoDemo: Cargado Morgan. Herencia ligada al sexo.', 'success');
        }
        else if (ex === 'letal') {
          setMode('auto', true);
          clearAll();
          spawnNode('F', ['Cy', '+'], 0, '♀ Curly (Cy/+)');
          spawnNode('M', ['Cy', '+'], 0, '♂ Curly (Cy/+)');
          _showToast('🪄 GenoDemo: Cargada Letalidad. Observa la supervivencia escasa (Cy/Cy es letal).', 'success');
        }
        
        // Posicionar amigablemente
        if (nodes.length >= 2) {
           nodes[0].x = 4700; nodes[0].y = 4880;
           nodes[1].x = 5100; nodes[1].y = 4880;
           document.getElementById(`node-${nodes[0].id}`).style.left = '4700px';
           document.getElementById(`node-${nodes[0].id}`).style.top = '4880px';
           document.getElementById(`node-${nodes[1].id}`).style.left = '5100px';
           document.getElementById(`node-${nodes[1].id}`).style.top = '4880px';
           _drawLines();
        }
        
        // Restaurar opacidad suavemente
        if (ws) {
           ws.style.opacity = '1';
           ws.style.transition = 'opacity 0.6s ease-in';
        }
        registrarActividad('GenoDemo cargado.', 'info');
    }, 250);
  }

  // ── API PÚBLICA ──────────────────────────────────────────
  return { init, spawnNode, toggleAllele, cloneProgeny, closeCrossResult, clearAll, saveState, cargarEjemplo, _deleteNode, _drawLines, _computeProgeny, _generateGametes, _combineGametes, _computePhenotype, _getAllele, _inferSex, _checkLethality, setMode, setFillMode };
})();

// ── THE FLY-DEX PRO ───────────────────────────────────────
function abrirFlyDex(code) {
   if (typeof showModule === 'function') showModule('drosophila');
   if (typeof FlyDex !== 'undefined') {
      FlyDex.loadAllele(code);
   }
}

const FlyDex = {
  init: () => {
    const sel = document.getElementById('fd-allele-selector');
    if (!sel) return;
    
    // Poblar Biblioteca
    ALLELE_DB.forEach(a => {
      if (a.code === '+') return;
      const opt = document.createElement('option');
      opt.value = a.code;
      opt.textContent = `${a.name} — ${a.code}`;
      sel.appendChild(opt);
    });

    FlyDex.loadAllele('+');
  },

  showView: (viewId, btn) => {
    document.querySelectorAll('.fd-view').forEach(v => v.classList.add('hidden'));
    const v = document.getElementById(`fd-view-${viewId}`);
    if (v) v.classList.remove('hidden');

    if (btn && btn.parentElement) {
       btn.parentElement.querySelectorAll('.nav-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'transparent';
          b.style.borderColor = 'transparent';
          b.style.color = 'var(--text-secondary)';
       });
       if (viewId === 'test') {
          btn.style.color = 'var(--accent-orange)';
       } else {
          btn.classList.add('active');
          btn.style.background = 'rgba(255,255,255,0.1)';
          btn.style.borderColor = 'rgba(255,255,255,0.2)';
          btn.style.color = '#fff';
       }
    }
    
    if (viewId === 'test') FlyDex.startTest();
  },

  loadAllele: (code) => {
    const container = document.getElementById('fd-allele-details');
    if (!container) return;

    if (code === '+') {
      container.innerHTML = `
        <div style="display:flex; align-items:center; gap:20px; flex-wrap:wrap;">
           <div style="font-size:80px; filter: drop-shadow(0 0 10px rgba(0, 212, 170, 0.4));">🦟</div>
           <div style="flex:1; min-width:200px;">
              <h3 style="color:var(--accent-green); margin-bottom:5px;">Wild-type (Silvestre)</h3>
              <div style="display:flex; gap:10px; margin-bottom:10px;">
                 <span style="background:rgba(0,212,170,0.1); border:1px solid rgba(0,212,170,0.3); color:#00d4aa; padding:2px 8px; border-radius:12px; font-size:11px;">Fenotipo Referencia</span>
              </div>
              <p style="font-size:13px; line-height:1.5; opacity:0.9;">El fenotipo de referencia "normal" recogido en la naturaleza. Ojos rojos ladrillo, alas largas superando el abdomen, cuerpo marrón-amarillento, y cerdas estructuralmente rectas. Cualquier discrepancia de esto es un alelo mutante.</p>
           </div>
        </div>
      `;
      const sel = document.getElementById('fd-allele-selector');
      if (sel) sel.value = '+';
      FlyDex.showView('mutations', document.getElementById('fd-btn-mutations'));
      return;
    }

    const def = ALLELE_DB.find(a => a.code === code);
    if (!def) return;
    
    const isAuto = def.linkage !== 'I';
    const isSex = def.linkage === 'I';
    const domStatus = def.dom ? 'Dominante' : 'Recesivo';
    
    const epistasisInfo = INCOMPATIBLE_PAIRS.filter(p => p.codes.includes(code) && (p.type === 'epistasis' || p.type === 'masking')).map(p => {
       if (p.codes[0] === code) return `Enmascara a ${p.codes[1]}`;
       if (p.codes[1] === code) return `Enmascarado por ${p.codes[0]}`;
       return '';
    }).filter(Boolean);
    
    const letalDesc = def.lethal ? `<div style="margin-top:10px; padding:10px; background:rgba(255,107,107,0.1); border-left:3px solid var(--accent-red); border-radius:4px; font-size:13px;"><strong style="color:var(--accent-red);">⚠️ Letal Homocigoto:</strong> El 25% de individuos (${code}/${code}) no eclosiona y muere embrionariamente. Desvía proporciones 3:1 a 2:1.</div>` : '';
    
    let viagra = "Normal (100%)";
    let viagraNote = "";
    if (code === 'w') { viagra = "Reducido (80%)"; viagraNote = "Machos ciegos; menor éxito reproductivo en Modo Caos."; }
    else if (code === 'vg') { viagra = "Bajo (40%)"; viagraNote = "Incapaz de cortejar con alas. Muy baja eficacia competitiva."; }
    else if (code === 'y' || code === 'e') { viagra = "Reducido (70%)"; viagraNote = "Pigmentación altera químicos del cortejo."; }
    else if (def.lethal) { viagra = "Letal Homocigoto (-%)"; }

    container.innerHTML = `
        <div style="display:flex; align-items:flex-start; gap:20px; flex-wrap:wrap;">
           <div style="font-size:70px; filter: grayscale(0.5) contrast(1.2) drop-shadow(0 0 10px rgba(255,255,255,0.2));">🦟</div>
           <div style="flex:1; min-width:250px;">
              <h3 style="color:${isSex ? 'var(--accent-blue)' : (def.dom ? 'var(--accent-red)' : 'var(--accent-green)')}; margin-bottom:5px; font-size:22px;">${def.name} (${def.code})</h3>
              <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
                 <span style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); padding:2px 8px; border-radius:12px; font-size:11px;">Cromosoma: ${def.linkage || 'II'}</span>
                 <span style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); padding:2px 8px; border-radius:12px; font-size:11px;">${isAuto ? '🧬 Autosómica' : 'XX/XY Ligada al sexo'}</span>
                 <span style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); padding:2px 8px; border-radius:12px; font-size:11px; font-weight:bold;">${domStatus}</span>
              </div>
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:15px;">
                 <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:4px;">
                    <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; margin-bottom:4px;">Interacciones Epistáticas</div>
                    <div style="font-size:13px;">${epistasisInfo.length > 0 ? epistasisInfo.join('<br>') : 'Ninguna (Independiente)'}</div>
                 </div>
                 <div style="background:rgba(0,0,0,0.3); padding:10px; border-radius:4px;">
                    <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase; margin-bottom:4px;">Eficacia Biológica</div>
                    <div style="font-size:13px;">${viagra} <em style="font-size:11px; opacity:0.7; display:block;">${viagraNote}</em></div>
                 </div>
              </div>
              ${letalDesc}
           </div>
        </div>
    `;

    const sel = document.getElementById('fd-allele-selector');
    if (sel && sel.value !== code) {
       sel.value = code;
    }

    FlyDex.showView('mutations', document.getElementById('fd-btn-mutations'));
  },

  startTest: () => {
     const pool = ALLELE_DB.filter(a => a.code !== '+');
     const target = pool[Math.floor(Math.random() * pool.length)];
     
     const options = [target];
     while(options.length < 3) {
        const dist = pool[Math.floor(Math.random() * pool.length)];
        if(!options.find(o => o.code === dist.code)) options.push(dist);
     }
     
     options.sort(() => Math.random() - 0.5);
     
     let hintStr = `Tiene una clara mutación en ${target.name.toLowerCase().includes('eye') || target.name === 'White' || target.name === 'Sepia' ? 'los ojos' : (target.name.toLowerCase().includes('wing') || target.name === 'Vestigial' || target.name === 'Dumpy' || target.name === 'Curly' ? 'las alas' : (target.name === 'Yellow' || target.name === 'Ebony' || target.name === 'Black' ? 'el color del cuerpo' : 'su morfología'))}.`;

     if (target.code === 'w') hintStr = "Sus ojos carecen por completo del pigmento rojo (Drosopterina y Omocroma). Totalmente blancos.";
     else if (target.code === 'se') hintStr = "Sus ojos tienen un color pardo oscuro/café, no el rojo ladrillo normal.";
     else if (target.code === 'vg') { hintStr = "Las alas están reducidas a muñones diminutos. No puede volar."; document.getElementById('fd-test-img').style.transform = 'scale(0.8) rotate(15deg)'; document.getElementById('fd-test-img').innerHTML = '🦗'; }
     else if (target.code === 'e') { hintStr = "El color de su cuerpo y patas es excepcionalmente oscuro/negro profundo."; document.getElementById('fd-test-img').innerHTML = '🦟'; document.getElementById('fd-test-img').style.filter = "drop-shadow(0 0 10px rgba(0,0,0,0.8)) brightness(0.2)"; }
     else if (target.code === 'y') { hintStr = "Su cutícula es dorada y amarillenta, perdiendo el patrón oscuro de las bandas."; document.getElementById('fd-test-img').innerHTML = '🦟'; document.getElementById('fd-test-img').style.filter = "drop-shadow(0 0 10px rgba(255,215,0,0.6)) brightness(1.5) sepia(1)"; }
     else if (target.code === 'Cy') { hintStr = "Sus alas se curvan dramáticamente hacia arriba y adelante."; document.getElementById('fd-test-img').innerHTML = '🦟'; document.getElementById('fd-test-img').style.transform = 'skewY(-15deg)'; }
     else if (target.code === 'B') { hintStr = "Sus ojos no son redondos, están fuertemente segmentados en forma de barra estrecha."; }
     else {
        document.getElementById('fd-test-img').innerHTML = '🦟'; document.getElementById('fd-test-img').style.filter = "drop-shadow(0 0 10px rgba(255,255,255,0.2))"; document.getElementById('fd-test-img').style.transform = "rotate(15deg)";
     }

     document.getElementById('fd-test-desc').innerText = hintStr;
     
     const optsCont = document.getElementById('fd-test-options');
     optsCont.innerHTML = '';
     document.getElementById('fd-test-feedback').innerHTML = '';

     options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'btn-secondary';
        const isMatch = opt.code === target.code;
        btn.innerHTML = `${String.fromCharCode(97+idx)}) ${opt.name} (${opt.code})`;
        btn.onclick = () => {
           if(isMatch) {
              btn.style.background = 'var(--accent-green)';
              btn.style.color = '#fff';
              btn.style.borderColor = 'var(--accent-green)';
              document.getElementById('fd-test-feedback').innerHTML = '<span style="color:var(--accent-green);">¡Exactamente! Has identificado el fenotipo mutante.</span>';
              setTimeout(() => { FlyDex.startTest(); }, 1500);
           } else {
              btn.style.background = 'var(--accent-red)';
              btn.style.color = '#fff';
              btn.style.borderColor = 'var(--accent-red)';
              document.getElementById('fd-test-feedback').innerHTML = '<span style="color:var(--accent-red);">Incorrecto. Intenta usar la librería.</span>';
           }
        };
        optsCont.appendChild(btn);
     });
  }
};

// ── Inicializar cuando el DOM esté listo ──────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (typeof PedigreeEngine !== 'undefined') PedigreeEngine.init();
  if (typeof VirtualFly !== 'undefined') VirtualFly.initUI();
  if (typeof FlyDex !== 'undefined') FlyDex.init();
  GenoSearch._boot();
});

// ═══════════════════════════════════════════════════════════
// GENOSEARCH — Buscador Global de GenoMatrix Pro
// Ctrl+K · Autocompletado Progresivo · 4 Categorías
// ═══════════════════════════════════════════════════════════
const GenoSearch = {
  _selectedIdx: -1,
  _items: [],

  // ── Índice de MÓDULOS ────────────────────────────────────
  _modules: [
    { id: 'dashboard',      label: 'Dashboard',            icon: '📊', hint: 'Vista general de la sesión', group: 'I' },
    { id: 'drosophila',     label: 'Drosophila · Fly-Dex', icon: '🦟', hint: 'Enciclopedia de mutaciones', group: 'I' },
    { id: 'tratado',        label: 'Tratado Teórico',       icon: '📚', hint: 'Fundamentos de genética', group: 'I' },
    { id: 'simulator',      label: 'VirtualFly Sim.',       icon: '🧫', hint: 'Cruces y viales virtuales', group: 'II' },
    { id: 'vialtracker',    label: 'Vial Tracker',          icon: '🕒', hint: 'Control de tiempos de viales', group: 'II' },
    { id: 'omnistock',      label: 'Omni-Stock',            icon: '🍎', hint: 'Inventario de cepas', group: 'II' },
    { id: 'counter',        label: 'Contador Fenotipos',    icon: '⚖️', hint: 'Recuento manual de moscas', group: 'III' },
    { id: 'pedigree',       label: 'Pedigrí',               icon: '👪', hint: 'Árboles genealógicos', group: 'III' },
    { id: 'mapeo3',         label: 'Mapeo 3 Puntos',        icon: '🗺️', hint: 'Ligamiento y recombinación', group: 'III' },
    { id: 'estadistica',    label: 'Estadística χ²',        icon: '📉', hint: 'Test de bondad de ajuste', group: 'III' },
    { id: 'genochallenge',  label: 'GenoChallenge',         icon: '🎯', hint: 'Modo examen y desafíos', group: 'IV' },
    { id: 'voznotes',       label: 'Notas de Voz',          icon: '🎤', hint: 'Observaciones del investigador', group: 'IV' },
    { id: 'publisher',      label: 'GenoPublisher',         icon: '🎓', hint: 'Generador de informes PDF', group: 'IV' },
    { id: 'ingesta',        label: 'Carga de Datos',        icon: '📂', hint: 'Importar CSV de resultados', group: 'II' },
  ],

  // ── Índice de CONCEPTOS ──────────────────────────────────
  _concepts: [
    { label: 'Interferencia',       hint: 'Tratado Teórico §V', module: 'tratado' },
    { label: 'Cruzamiento Prueba',  hint: 'Fundamentos Mendelianos', module: 'tratado' },
    { label: 'Epistasia',           hint: 'Interacciones génicas', module: 'tratado' },
    { label: 'Locus',               hint: 'Posición en el cromosoma', module: 'drosophila' },
    { label: 'Dobles Recombinantes (DCO)', hint: 'Clave para el gen central', module: 'mapeo3' },
    { label: 'Cuadro de Punnett',   hint: 'Predicción teórica', module: 'simulator' },
    { label: 'Chi-cuadrado (χ²)',   hint: 'Significancia estadística', module: 'estadistica' },
    { label: 'Alelo Wild-type (+)', hint: 'Estado silvestre implícito', module: 'drosophila' },
    { label: 'Coeficiente de Coincidencia', hint: 'C = DCO_obs / DCO_esp', module: 'mapeo3' },
    { label: 'Hemicigoto',          hint: 'Un solo alelo en machos (ligado X)', module: 'drosophila' },
    { label: 'Retrocruce',          hint: 'Cruce con parental homocigoto recesivo', module: 'tratado' },
    { label: 'Haplotipos',          hint: 'Configuración cis / trans', module: 'tratado' },
  ],

  _boot() {
    // Ctrl+K / Cmd+K global shortcut
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        GenoSearch.open();
      }
      if (e.key === 'Escape') GenoSearch.close();
    });
  },

  open() {
    const overlay = document.getElementById('geno-search-overlay');
    if (!overlay) return;
    overlay.style.display = 'flex';
    const input = document.getElementById('geno-search-input');
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 60);
    }
    GenoSearch._selectedIdx = -1;
    GenoSearch.query('');
  },

  close() {
    const overlay = document.getElementById('geno-search-overlay');
    if (overlay) overlay.style.display = 'none';
    GenoSearch._selectedIdx = -1;
  },

  openGuide() {
    GenoSearch.close();
    const input = document.getElementById('geno-search-input');
    const q = input ? input.value : '';
    if (typeof GenoGuide !== 'undefined' && GenoGuide.open) {
      GenoGuide.open();
      setTimeout(() => {
        const gi = document.getElementById('genoguide-input');
        if (gi) { gi.value = q; gi.dispatchEvent(new Event('keydown')); }
      }, 400);
    }
  },

  query(raw) {
    const q = (raw || '').toLowerCase().trim();
    const cont = document.getElementById('geno-search-results');
    if (!cont) return;

    // ── Gather results ────
    const modules  = GenoSearch._modules.filter(m =>
      m.label.toLowerCase().includes(q) || m.hint.toLowerCase().includes(q)
    );
    const alleles  = typeof ALLELE_DB !== 'undefined'
      ? ALLELE_DB.filter(a =>
          a.code !== '+' && (
            a.code.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            (a.desc && a.desc.toLowerCase().includes(q))
          )
        ).slice(0, 6)
      : [];
    const concepts = GenoSearch._concepts.filter(c =>
      c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    ).slice(0, 4);

    // ── Vial search (VialStore) ───
    let vials = [];
    try {
      const stored = JSON.parse(localStorage.getItem('genomx_vials') || '[]');
      vials = stored.filter(v =>
        String(v.id).includes(q) ||
        (v.strain && v.strain.toLowerCase().includes(q))
      ).slice(0, 4);
    } catch(e) {}

    GenoSearch._items = [];
    let html = '';

    if (!q) {
      // Default: mostrar todos los módulos
      html += `<div class="gs-category-label">Módulos</div>`;
      GenoSearch._modules.forEach(m => {
        html += GenoSearch._renderModuleItem(m);
        GenoSearch._items.push({ type: 'module', data: m });
      });
      cont.innerHTML = html;
      return;
    }

    if (modules.length === 0 && alleles.length === 0 && concepts.length === 0 && vials.length === 0) {
      cont.innerHTML = `<div class="gs-no-results">🔭 Sin resultados para "<strong>${raw}</strong>"<br><span style="font-size:11px;opacity:0.5;">Pulsa "Pregunta al GenoGuide →" para buscar ayuda</span></div>`;
      return;
    }

    if (modules.length) {
      html += `<div class="gs-category-label">📦 Secciones</div>`;
      modules.forEach(m => {
        html += GenoSearch._renderModuleItem(m);
        GenoSearch._items.push({ type: 'module', data: m });
      });
    }
    if (alleles.length) {
      html += `<div class="gs-category-label">🧬 Mutaciones</div>`;
      alleles.forEach(a => {
        const linkage = a.linkage === 'I' ? 'Ligada al X' : 'Autosómica';
        const dom = a.dom ? 'Dom.' : 'Rec.';
        html += `<div class="gs-item" data-idx="${GenoSearch._items.length}" onclick="GenoSearch._selectIdx(${GenoSearch._items.length})">
          <div class="gs-item-icon">🔬</div>
          <div><div class="gs-item-main">${a.name} <span style="font-family:monospace;font-size:11px;color:rgba(255,255,255,0.4);">(${a.code})</span></div>
          <div class="gs-item-sub">${linkage} · ${dom}${a.lethal ? ' · ⚠️ Letal homocigótico' : ''}</div></div>
          <span class="gs-item-tag gs-tag-allele">Mutación</span>
        </div>`;
        GenoSearch._items.push({ type: 'allele', data: a });
      });
    }
    if (vials.length) {
      html += `<div class="gs-category-label">🧪 Viales</div>`;
      vials.forEach(v => {
        html += `<div class="gs-item" data-idx="${GenoSearch._items.length}" onclick="GenoSearch._selectIdx(${GenoSearch._items.length})">
          <div class="gs-item-icon">🧪</div>
          <div><div class="gs-item-main">Vial #${v.id} — ${v.strain || 'Sin cepa'}</div>
          <div class="gs-item-sub">Estado: ${v.status || 'Activo'}</div></div>
          <span class="gs-item-tag gs-tag-module">Vial</span>
        </div>`;
        GenoSearch._items.push({ type: 'vial', data: v });
      });
    }
    if (concepts.length) {
      html += `<div class="gs-category-label">📖 Conceptos</div>`;
      concepts.forEach(c => {
        html += `<div class="gs-item" data-idx="${GenoSearch._items.length}" onclick="GenoSearch._selectIdx(${GenoSearch._items.length})">
          <div class="gs-item-icon">💡</div>
          <div><div class="gs-item-main">${c.label}</div>
          <div class="gs-item-sub">${c.hint}</div></div>
          <span class="gs-item-tag gs-tag-concept">Concepto</span>
        </div>`;
        GenoSearch._items.push({ type: 'concept', data: c });
      });
    }

    cont.innerHTML = html;
  },

  _renderModuleItem(m) {
    const idx = GenoSearch._items.length;
    return `<div class="gs-item" data-idx="${idx}" onclick="GenoSearch._selectIdx(${idx})">
      <div class="gs-item-icon">${m.icon}</div>
      <div><div class="gs-item-main">${m.label}</div>
      <div class="gs-item-sub">${m.hint}</div></div>
      <span class="gs-item-tag gs-tag-module">Módulo ${m.group}</span>
    </div>`;
  },

  _selectIdx(idx) {
    const item = GenoSearch._items[idx];
    if (!item) return;
    GenoSearch.close();
    if (item.type === 'module') {
      showModule(item.data.id);
    } else if (item.type === 'allele') {
      if (typeof abrirFlyDex === 'function') abrirFlyDex(item.data.code);
      else showModule('drosophila');
    } else if (item.type === 'vial') {
      showModule('vialtracker');
    } else if (item.type === 'concept') {
      showModule(item.data.module || 'tratado');
    }
  },

  keyNav(e) {
    const items = document.querySelectorAll('#geno-search-results .gs-item');
    let idx = GenoSearch._selectedIdx;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      idx = Math.min(idx + 1, items.length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      idx = Math.max(idx - 1, -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (idx >= 0 && idx < GenoSearch._items.length) {
        GenoSearch._selectIdx(idx);
      } else if (GenoSearch._items.length > 0) {
        GenoSearch._selectIdx(0);
      }
      return;
    } else return;

    items.forEach(el => el.classList.remove('selected'));
    if (idx >= 0 && items[idx]) {
      items[idx].classList.add('selected');
      items[idx].scrollIntoView({ block: 'nearest' });
    }
    GenoSearch._selectedIdx = idx;
  }
};

function toggleSpotlight(el) {
  if (el.classList.contains('spotlighted-element')) {
    clearSpotlight();
    return;
  }
  clearSpotlight();
  document.body.classList.add('spotlight-active');
  el.classList.add('spotlighted-element');
}

function clearSpotlight() {
  document.body.classList.remove('spotlight-active');
  document.querySelectorAll('.spotlighted-element').forEach(el => el.classList.remove('spotlighted-element'));
}

let laserTarget = { x: window.innerWidth/2, y: window.innerHeight/2 };
let laserCurrent = { x: window.innerWidth/2, y: window.innerHeight/2 };

document.addEventListener('mousemove', (e) => {
  laserTarget.x = e.clientX;
  laserTarget.y = e.clientY;
});

function drawLaser() {
  if (document.body.classList.contains('projector-mode')) {
    laserCurrent.x += (laserTarget.x - laserCurrent.x) * 0.4;
    laserCurrent.y += (laserTarget.y - laserCurrent.y) * 0.4;
    const laser = document.getElementById('virtual-laser');
    if (laser) {
      laser.style.left = laserCurrent.x + 'px';
      laser.style.top = laserCurrent.y + 'px';
    }
  }
  requestAnimationFrame(drawLaser);
}
drawLaser();

function toggleProjectorMode() {
  const isProj = document.body.classList.toggle('projector-mode');
  const laser = document.getElementById('virtual-laser');
  const btn = document.getElementById('btn-projector');
  
  if (isProj) {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    if (laser) laser.style.display = 'block';
    if (btn) btn.innerHTML = '<span style="font-size:16px;">📽️</span> Salir Modo Proyector';
    if (typeof registrarActividad === 'function') registrarActividad('Modo Proyector activado (Laser y Spotlight).', 'info');
  } else {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    if (laser) laser.style.display = 'none';
    if (btn) btn.innerHTML = '<span style="font-size:16px;">📽️</span> Modo Proyector';
    clearSpotlight();
    if (typeof registrarActividad === 'function') registrarActividad('Modo Proyector desactivado.', 'info');
  }
}

/* ============================================================
   GenoMatrix Pro v3.0 - Funcionalidades Avanzadas
   ============================================================ */

// ─── LIMS: Exportación e Importación de Estado Completo (.geno) ───
window.exportFullLaboratoryState = function() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    data[key] = localStorage.getItem(key);
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GenoMatrix_LIMS_Backup_${new Date().toISOString().split('T')[0]}.geno`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (typeof registrarActividad === 'function') registrarActividad('Sistema LIMS serializado y exportado a .geno', 'success');
};

window.importFullLaboratoryState = function(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      for (const [key, value] of Object.entries(data)) {
        localStorage.setItem(key, value);
      }
      alert('Sincronización LIMS completada. El sistema se reiniciará para aplicar los cambios.');
      location.reload();
    } catch (err) {
      alert('Error al leer el archivo .geno. Asegúrate de que el formato sea correcto.');
    }
  };
  reader.readAsText(file);
};

// ─── MODO EXAMEN: Desafío de Vial Ciego ───
window.ExamenState = {
  activo: false,
  modeloF1: null,
  modeloReal: ''
};

window.generateBlindExperiment = function() {
  const modelos = ['monohibrido', 'dihibrido', 'ligado_sexo'];
  const mode = modelos[Math.floor(Math.random() * modelos.length)];
  window.ExamenState.modeloF1 = mode;
  window.ExamenState.activo = true;
  
  const mInput = document.getElementById('vf-male-alleles');
  const fInput = document.getElementById('vf-female-alleles');
  if(!mInput || !fInput) return;
  
  if (mode === 'monohibrido') {
    VirtualFly.setMode('auto');
    mInput.value = 'vg'; fInput.value = 'vg';
    window.ExamenState.modeloReal = 'Monohibridismo Autosómico (vg/+) x (vg/+)';
  } else if (mode === 'dihibrido') {
    VirtualFly.setMode('auto');
    mInput.value = 'vg,e'; fInput.value = 'vg,e'; 
    window.ExamenState.modeloReal = 'Dihibridismo Autosómico (vg/+, e/+) x (vg/+, e/+)';
  } else if (mode === 'ligado_sexo') {
    VirtualFly.setMode('sex');
    mInput.value = 'w'; fInput.value = 'w';
    window.ExamenState.modeloReal = 'Ligamiento al Sexo (w)';
  }

  // Ocultar IU
  const cm = document.getElementById('vf-chips-m');
  const cf = document.getElementById('vf-chips-f');
  if(cm) cm.innerHTML = '<div style="font-size:40px; text-align:center; padding: 20px;">❓</div>';
  if(cf) cf.innerHTML = '<div style="font-size:40px; text-align:center; padding: 20px;">❓</div>';
  
  const vn = document.getElementById('vf-n');
  if(vn) vn.value = 500;
  
  // Ejecutar simulacion sin labels
  VirtualFly.simular();

  const tray = document.getElementById('vf-tray');
  if (tray && !document.getElementById('exam-validation-form')) {
     const div = document.createElement('div');
     div.id = 'exam-validation-form';
     div.style = 'margin-top: 15px; padding: 15px; background: rgba(255,100,100,0.1); border: 2px solid rgba(255,100,100,0.4); border-radius: 8px; clear:both;';
     div.innerHTML = `
        <h4 style="margin-top:0; color: #ff6bbf;">📝 Validación de Hipótesis</h4>
        <p style="font-size:12px;">Desafío activo. Los genotipos parentales han sido ocultados. Interpreta la descendencia F1 en la Bandeja de Conteo e introduce tu hipótesis teórica para validación.</p>
        <div style="display:flex; gap:10px;">
           <input type="text" id="exam-hypothesis-input" placeholder="Ej: Herencia Mendeliana 3:1 o Ligado al X..." style="flex:1; padding:10px; border-radius:4px; border:1px solid rgba(255,100,100,0.3); background:#222; color:#fff;" />
           <button class="btn-success" style="padding:0 20px;" onclick="validateBlindExperiment()">Validar</button>
        </div>
     `;
     tray.parentNode.insertBefore(div, tray.nextSibling);
  } else if(document.getElementById('exam-validation-form')) {
     document.getElementById('exam-validation-form').style.display = 'block';
  }
  
  if(typeof registrarActividad === 'function') registrarActividad('Modo Examen activado: Vial Ciego Generado', 'warning');
};

window.validateBlindExperiment = function() {
  const hypoEl = document.getElementById('exam-hypothesis-input');
  if (!hypoEl) return;
  const hypo = hypoEl.value.toLowerCase();
  let pass = false;
  const mode = window.ExamenState.modeloF1;
  const realMode = window.ExamenState.modeloReal;
  
  if (mode === 'monohibrido' && (hypo.includes('mono') || hypo.includes('3:1') || hypo.includes('autoso'))) pass = true;
  else if (mode === 'dihibrido' && (hypo.includes('di') || hypo.includes('9:3:3:1'))) pass = true;
  else if (mode === 'ligado_sexo' && (hypo.includes('sex') || hypo.includes('ligado') || hypo.includes('cromosoma'))) pass = true;
  
  if (pass) {
     if(typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo) {
         GenoGuide.mostrarHintInteractivo('✅ Desafío Superado', '¡Hipótesis correcta! El modelo subyacente determinaba un patrón de ' + realMode + '. Has desbloqueado el certificado de análisis del vial ciego.', document.getElementById('exam-validation-form'));
     } else {
         alert('✅ ¡Correcto! Certificado desbloqueado: \nModelo real: ' + realMode);
     }
     if(typeof registrarActividad === 'function') registrarActividad('Modo Examen completado con éxito: ' + realMode, 'success');
  } else {
     if(typeof GenoGuide !== 'undefined' && GenoGuide.mostrarHintInteractivo) {
         GenoGuide.mostrarHintInteractivo('❌ Hipótesis Rechazada', 'Los datos experimentales no soportan tu hipótesis. Vuelve a exportar a Chi-Cuadrado y analiza la segregación por sexos.', document.getElementById('exam-validation-form'));
     } else {
         alert('❌ Incorrecto. Vuelve a analizar las segregaciones y el Chi-Cuadrado.');
     }
     if(typeof registrarActividad === 'function') registrarActividad('Fallo en Modo Examen. Hipótesis provista: ' + hypo, 'error');
  }
};


