/* ==============================================================
   GenoMatrix Pro — voice_notes.js
   Módulo: Notas de Voz (Dictado Científico Hands-Free)
   Web Speech API (NLP básico), comandos y parseo a viales
   ============================================================== */

'use strict';

const VozNotes = (() => {
  let isRecording = false;
  let recognition = null;
  let transcripcionActual = '';
  // Historial de notas cargado
  let historial = JSON.parse(localStorage.getItem('genomu_voznotes')) || [];
  let notaPendiente = null;

  // Init de la API de SpeechRecognition (Chrome, Safari, Edge)
  function initSpeech() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      document.getElementById('voz-estado').textContent = 'API de Dictado no soportada en este navegador.';
      document.getElementById('voz-mic-btn').disabled = true;
      return false;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'es-ES'; // Castellano

    recognition.onstart = function() {
      isRecording = true;
      document.getElementById('voz-mic-btn').classList.add('grabando');
      document.getElementById('voz-estado').textContent = 'Escuchando laboratorio...';
      if(typeof registrarActividad === 'function') registrarActividad('Dictado científico iniciado.', 'info');
    };

    recognition.onresult = function(event) {
      let finalStr = '';
      let interimStr = '';
      
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalStr += event.results[i][0].transcript;
        } else {
          interimStr += event.results[i][0].transcript;
        }
      }

      if (finalStr) {
        transcripcionActual += ' ' + finalStr.trim();
        procesarComandos(finalStr); // Parseo de heurísticas locales NLP
      }
      
      const txtBox = document.getElementById('voz-live-text');
      if (txtBox) {
        // Estilización de interinas vs finales
        txtBox.innerHTML = `
          <span style="color:#ffffff;">${transcripcionActual}</span>
          <span style="color:var(--text-secondary);font-style:italic;">${interimStr}</span>
        `;
        txtBox.scrollTop = txtBox.scrollHeight;
      }
    };

    recognition.onerror = function(event) {
      console.error('Speech error:', event.error);
      isRecording = false;
      document.getElementById('voz-mic-btn').classList.remove('grabando');
      document.getElementById('voz-estado').textContent = 'Error de micrófono o detención.';
    };

    recognition.onend = function() {
      if (isRecording) {
        // Reinicio automático para largas sesiones o pausas ("hands-free" real)
        try { recognition.start(); } catch(e) {}
      } else {
        document.getElementById('voz-mic-btn').classList.remove('grabando');
        document.getElementById('voz-estado').textContent = 'Transcriptor pausado.';
        if(typeof registrarActividad === 'function') registrarActividad('Dictado científico detenido.', 'info');
      }
    };
    
    // Cargar options en el select
    actualizarOpcionesVial();
    renderizarHistorial();
    return true;
  }

  function toggleDictado() {
    if (!recognition) {
      if (!initSpeech()) return;
    }
    
    if (isRecording) {
      isRecording = false;
      recognition.stop();
    } else {
      transcripcionActual = '';
      document.getElementById('voz-live-text').innerHTML = 'Iniciando captura de audio...';
      try { recognition.start(); } catch(e) {}
    }
  }

  function limpiarTranscript() {
    transcripcionActual = '';
    document.getElementById('voz-live-text').innerHTML = '<span style="color:var(--text-secondary);">El dictado empezará aquí...</span>';
  }

  // ==== NLP: Procesamiento de comandos mágicos ====
  function procesarComandos(fraseDesc) {
    const frase = fraseDesc.toLowerCase();

    // 0. Comandos en confirmación pendiente
    if (notaPendiente) {
      if (frase.includes('confirmar')) {
        confirmarNota();
        transcripcionActual = '';
        return;
      }
      if (frase.includes('borrar') || frase.includes('cancelar') || frase.includes('descartar')) {
        descartarNota();
        transcripcionActual = '';
        return;
      }
      // Si está pendiente y dice otra cosa, podría añadirse al texto pero aquí ignoramos
      return;
    }

    // 1. NLP Activo: Marcar vial como contaminado (Cuarentena)
    if (frase.includes('vial') && (frase.includes('contaminad') || frase.includes('cuarentena'))) {
      if (VialTracker) {
        const match = extraerVial(frase, 'vial');
        if (match) {
          VialTracker.actualizarVialManual(match.id, { cuarentena: true });
          if(typeof registrarActividad === 'function') registrarActividad(`Vial ${match.id} marcado 'En Cuarentena' por voz.`, 'warn');
          transcripcionActual = transcripcionActual.replace(fraseDesc, '').trim();
          document.getElementById('voz-live-text').innerHTML = `<span style="color:#ff9a3c;">Vial ${match.id} movido a cuarentena.</span>`;
          setTimeout(limpiarTranscript, 3000);
          return;
        }
      }
    }

    // 2. NLP Activo: Añadir nota a log pendiente de validación visual
    const anadirMatch = frase.match(/a[nñ]adir nota:?\s*(.*)/);
    if (anadirMatch) {
      const textoCuerpo = fraseDesc.substring(fraseDesc.toLowerCase().indexOf(anadirMatch[1]?.toLowerCase() || '')).trim();
      if (textoCuerpo && textoCuerpo.length > 3) {
        transcripcionActual = transcripcionActual.replace(fraseDesc, '').trim();
        mostrarConfirmacionNota(textoCuerpo);
        return;
      }
    }

    // 3. Auto-etiquetado clásico
    if (frase.includes('mortalidad')) document.getElementById('voz-categoria').value = 'mortalidad';
    if (frase.includes('contamina')) document.getElementById('voz-categoria').value = 'contaminacion';
    if (frase.includes('fenotipo')) document.getElementById('voz-categoria').value = 'fenotipo';
    if (frase.includes('trasvase')) document.getElementById('voz-categoria').value = 'trasvase';

    // 4. Extracción select de vial en el form
    if (frase.includes('vial') && VialTracker) {
        const match = extraerVial(frase, 'vial');
        if (match) {
            const select = document.getElementById('voz-exp-select');
            if(!Array.from(select.options).some(o => o.value === match.id)){
               select.innerHTML += `<option value="${match.id}">${match.id} - ${match.cepa}</option>`;
            }
            select.value = match.id;
        }
    }

    // 5. Auto-Guardar (Comando final: "Guarda nota")
    if (frase.match(/(guardar? nota)|(fin(alizar?)? nota)/)) {
      transcripcionActual = transcripcionActual.replace(/(guardar? nota)|(fin(alizar?)? nota)/i, '').trim();
      guardarNota();
    }
    
    // 6. Limpiar comando
    if (frase.match(/(limpiar? dictado)|(borrar? todo)/)) {
      limpiarTranscript();
    }
  }

  function extraerVial(frase, trigger) {
    const palabras = frase.split(' ');
    const ix = palabras.indexOf(trigger);
    if (ix > -1 && palabras[ix+1]) {
      let nStr = palabras[ix+1].replace(/[^0-9]/g, '');
      if (!nStr) {
         const numMap = {'uno':'1','dos':'2','tres':'3','cuatro':'4','cinco':'5', 'seis':'6', 'siete':'7', 'ocho':'8', 'nueve':'9'};
         nStr = numMap[palabras[ix+1]] || null;
      }
      if (nStr) {
        const potIds = [`VL-2026-${String(nStr).padStart(3, '0')}`, `VL-${nStr}`];
        const viales = VialTracker.getVialesActivos();
        const match = viales.find(v => potIds.includes(v.id) || v.id.endsWith(nStr)) || viales.find(v => v.id.includes(nStr));
        return match;
      }
    }
    return null;
  }

  // --- Confirmación Visual de Nota
  function mostrarConfirmacionNota(texto) {
    notaPendiente = { texto };
    document.getElementById('voz-confirm-texto').textContent = `"${texto}"`;
    document.getElementById('voz-confirm-card').classList.remove('hidden');
  }

  function confirmarNota() {
    if (!notaPendiente) return;
    
    document.getElementById('voz-confirm-card').classList.add('hidden');
    const prevTrans = transcripcionActual;
    transcripcionActual = notaPendiente.texto; // set it so guardarNota reads it
    guardarNota();
    transcripcionActual = prevTrans;
    notaPendiente = null;
  }

  function descartarNota() {
    notaPendiente = null;
    document.getElementById('voz-confirm-card').classList.add('hidden');
    limpiarTranscript();
  }

  // --- Opciones UI 
  function actualizarOpcionesVial() {
    if (!VialTracker) return;
    const select = document.getElementById('voz-exp-select');
    const actualVal = select.value;
    const viales = VialTracker.getVialesActivos() || [];

    select.innerHTML = '<option value="">-- Sin vincular (nota general) --</option>';
    viales.forEach(v => {
      select.innerHTML += `<option value="${v.id}">${v.id} - ${v.cepa} (${v.nind} ind)</option>`;
    });
    if (actualVal && viales.find(v => v.id === actualVal)) {
      select.value = actualVal;
    }
  }

  // === GUARDADO ===
  function guardarNota() {
    const txt = transcripcionActual.trim();
    if (!txt) return alert("Por favor, inicia el dictado o transcribe algo antes de guardar.");

    const idVial = document.getElementById('voz-exp-select').value;
    const cat = document.getElementById('voz-categoria').value;

    const nota = {
      id: `NT-${Date.now()}`,
      vial: idVial, // Opcional
      categoria: cat,
      texto: txt,
      fecha: new Date().toISOString()
    };

    historial.unshift(nota); // Arriba
    localStorage.setItem('genomu_voznotes', JSON.stringify(historial));

    // Si está vinculada a un vial, la inserto cruzada en VialTracker
    if (idVial && typeof VialTracker !== 'undefined') {
      const v = VialTracker.buscarVial(idVial);
      if (v) {
        v.notas.push({ fecha: nota.fecha, texto: nota.texto, tipo: nota.categoria });
        localStorage.setItem('genomu_viales', JSON.stringify(window._vt_viales)); // Hack interno: VialTracker guarda
      }
    }

    renderizarHistorial();
    limpiarTranscript();
    
    if(typeof registrarActividad === 'function') registrarActividad(`Nota de voz / Texto guardada. Cat: ${cat}`, 'success');
  }

  // === Renderizado ===
  function renderizarHistorial(filtro = '') {
    const cont = document.getElementById('voz-historial');
    if (!cont) return;

    let filterHs = historial;
    if (filtro) {
      filterHs = historial.filter(n => n.texto.toLowerCase().includes(filtro.toLowerCase()));
    }

    if (!filterHs.length) {
      cont.innerHTML = '<div style="color:var(--text-secondary);font-size:12px;text-align:center;padding:20px;">No hay notas guardadas. Dicta algo y pulsa guardar.</div>';
      return;
    }

    cont.innerHTML = filterHs.map(n => {
      const fechaLocal = new Date(n.fecha).toLocaleString();
      let headerText = n.vial ? `Vinculado: <a class="voz-nota-link" onclick="window.showModule('vialtracker'); setTimeout(()=>VialTracker.abrirDetalle('${n.vial}'),200);">${n.vial}</a>` : 'General / Sin vincular';
      
      const colMap = { 'mortalidad':'#ff4f6b', 'contaminacion':'#ff9a3c', 'fenotipo':'#a5b4fc', 'trasvase':'#00d4aa' };
      const colBadge = colMap[n.categoria] || '#6378ff';

      return `
        <div class="voz-nota-card">
          <div class="voz-nota-header">
            <span>${fechaLocal}</span>
            <span>${headerText}</span>
          </div>
          <div class="voz-nota-texto">"${n.texto}"</div>
          <div style="display:flex; justify-content:flex-end;">
            <span class="voz-nota-badge" style="color:${colBadge}; border: 1px solid ${colBadge}66;">${n.categoria}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // Auto-init visual options en el modulo
  setTimeout(() => {
    actualizarOpcionesVial();
    renderizarHistorial();
  }, 200);

  // Exponer API publica
  return {
    toggleDictado, limpiarTranscript, guardarNota, 
    filtrarHistorial: renderizarHistorial,
    actualizarViales: actualizarOpcionesVial,
    confirmarNota, descartarNota
  };
})();
