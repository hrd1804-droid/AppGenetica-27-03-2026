/* ==============================================================
   GenoMatrix Pro — vial_tracker.js
   Módulo: Vial Tracker — Gestión de Stock con QR
   Generación de QR únicos, control de caducidad y cuaderno por cepa
   ============================================================== */

'use strict';

const VialTracker = (() => {
  // Estado local
  let viales = JSON.parse(localStorage.getItem('genomu_viales')) || [];
  let qrGenerador = null;
  let vialSeleccionado = null;

  // Inicialización (llamado al cargar el script o abir el módulo)
  function init() {
    renderizarGrid();
    verificarAlertasCicloVida();
  }

  function verificarAlertasCicloVida() {
    // Comprobar viales caducados para lanzar "notificación push" (alert en app web)
    const caducados = viales.filter(v => evaluarEstado(v.fechaInicio, v.diasCaducidad, v.cuarentena).estado === 'expired' && !v.alertaEnviada);
    if (caducados.length > 0) {
      setTimeout(() => {
        caducados.forEach(v => {
          alert(`Vial ${v.id}: El medio de cultivo está agotado, trasvasar moscas inmediatamente`);
          v.alertaEnviada = true;
          if(typeof registrarActividad === 'function') registrarActividad(`Alerta Ciclo de Vida: Trasvasar ${v.id}`, 'warn');
        });
        guardarDatos();
      }, 1500);
    }
  }

  // Guardar en localStorage
  function guardarDatos() {
    localStorage.setItem('genomu_viales', JSON.stringify(viales));
  }

  function renderizarGrid(filtroTexto = '', filtroEstado = 'all') {
    const cont = document.getElementById('vt-grid');
    if (!cont) return;

    let vialesFiltrados = viales.filter(v => {
      const matchTexto = v.id.toLowerCase().includes(filtroTexto.toLowerCase()) || 
                         v.cepa.toLowerCase().includes(filtroTexto.toLowerCase());
      
      const { estado } = evaluarEstado(v.fechaInicio, v.diasCaducidad, v.cuarentena);
      const matchEstado = filtroEstado === 'all' || estado === filtroEstado;
      
      return matchTexto && matchEstado;
    });

    if (vialesFiltrados.length === 0) {
      cont.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: var(--text-secondary); padding: 40px;">No se encontraron viales.</div>`;
      return;
    }

    cont.innerHTML = vialesFiltrados.map(v => {
      const { estado, diasRestantes } = evaluarEstado(v.fechaInicio, v.diasCaducidad, v.cuarentena);
      
      let badgeTexto = 'Activo';
      if (estado === 'cuarentena') badgeTexto = 'En Cuarentena';
      else if (estado === 'warn') badgeTexto = `Expira en ${diasRestantes}d`;
      else if (estado === 'expired') badgeTexto = `Caducado hace ${Math.abs(diasRestantes)}d`;

      return `
        <div class="vt-card" onclick="VialTracker.abrirDetalle('${v.id}')" style="position:relative;">
          <button onclick="event.stopPropagation(); VialTracker.eliminarVial('${v.id}')" style="position:absolute; top:8px; right:8px; background:rgba(255,107,107,0.15); border:1px solid rgba(255,107,107,0.4); color:#ff6b6b; border-radius:4px; cursor:pointer; padding:2px 8px; font-size:13px; line-height:1.4; transition:all 0.2s;" onmouseenter="this.style.background='rgba(255,107,107,0.35)'" onmouseleave="this.style.background='rgba(255,107,107,0.15)'" title="Eliminar vial">🗑</button>
          <div class="vt-card-estado ${estado}">${badgeTexto}</div>
          <div class="vt-card-id">${v.id}</div>
          <div class="vt-card-cepa">${v.cepa}</div>
          <div class="vt-card-meta">
            <span>N: ${v.nind} ind.</span>
            <span>Temp: ${v.temp}°C</span>
            <span>Inicio: ${new Date(v.fechaInicio).toLocaleDateString()}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function filtrar() {
    const texto = document.getElementById('vt-search').value;
    const estado = document.getElementById('vt-filtro-estado').value;
    renderizarGrid(texto, estado);
  }

  // Evaluación de estado
  function evaluarEstado(fechaStr, diasMax, esCuarentena) {
    if (esCuarentena) return { estado: 'cuarentena', diasRestantes: 0 };
    const fec = new Date(fechaStr);
    const limite = new Date(fec.getTime() + diasMax * 24 * 60 * 60 * 1000);
    const hoy = new Date();
    
    // Normalizar a inicio del día
    limite.setHours(0,0,0,0);
    hoy.setHours(0,0,0,0);

    const msRestantes = limite.getTime() - hoy.getTime();
    const diasRestantes = Math.ceil(msRestantes / (1000 * 60 * 60 * 24));

    let estado = 'ok';
    if (diasRestantes < 0) estado = 'expired';
    else if (diasRestantes <= 3) estado = 'warn';

    return { estado, diasRestantes };
  }

  // --- Modal de Nuevo Vial ---
  function nuevoVial() {
    document.getElementById('vt-modal').classList.remove('hidden');
    document.getElementById('vt-id').value = `VL-${new Date().getFullYear()}-${String(viales.length + 1).padStart(3, '0')}`;
    document.getElementById('vt-cepa').value = '';
    document.getElementById('vt-fecha-inicio').valueAsDate = new Date();
    document.getElementById('vt-notas-ini').value = '';
    document.getElementById('vt-qr-preview').innerHTML = '';
    
    // Default values for new fields
    document.getElementById('vt-nind-m').value = '10';
    document.getElementById('vt-feno-m').value = '';
    document.getElementById('vt-nind-f').value = '10';
    document.getElementById('vt-feno-f').value = '';
  }

  function cerrarModal() {
    document.getElementById('vt-modal').classList.add('hidden');
  }

  function guardarVial() {
    const id = document.getElementById('vt-id').value.trim();
    if (!id) return alert('El ID es obligatorio');
    
    // Verificar duplicado
    if (viales.find(v => v.id === id)) return alert('Ya existe un vial con ese ID.');

    const nuevo = {
      id: id,
      cepa: document.getElementById('vt-cepa').value.trim() || 'Desconocida',
      nindM: parseInt(document.getElementById('vt-nind-m').value) || 0,
      fenoM: document.getElementById('vt-feno-m').value.trim(),
      nindF: parseInt(document.getElementById('vt-nind-f').value) || 0,
      fenoF: document.getElementById('vt-feno-f').value.trim(),
      get nind() { return this.nindM + this.nindF; },
      fechaInicio: document.getElementById('vt-fecha-inicio').value,
      diasCaducidad: parseInt(document.getElementById('vt-dias').value) || 14,
      temp: parseInt(document.getElementById('vt-temp').value) || 25,
      notas: []
    };

    const notaIni = document.getElementById('vt-notas-ini').value.trim();
    if (notaIni) {
      nuevo.notas.push({ fecha: new Date().toISOString(), texto: notaIni, tipo: 'inicial' });
    }

    viales.push(nuevo);
    guardarDatos();
    renderizarGrid();
    
    // Omni-Stock Trigger Inteligente
    if (typeof OmniStock !== 'undefined') OmniStock.triggerQR(nuevo.id);

    // Generar QR para previsualizar antes de cerrar (o cerrarlo directamente)
    const qrCont = document.getElementById('vt-qr-preview');
    qrCont.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrCont, { text: `genomatrix:vial:${nuevo.id}`, width: 128, height: 128 });
    }
    
    setTimeout(() => {
      cerrarModal();
      if(typeof registrarActividad === 'function') registrarActividad(`Vial creado: ${nuevo.id}`, 'success');
    }, 1000);
  }

  // --- Modal de Detalle (Cuaderno) ---
  function abrirDetalle(id) {
    vialSeleccionado = viales.find(v => v.id === id);
    if (!vialSeleccionado) return;

    document.getElementById('vt-detail-modal').classList.remove('hidden');
    document.getElementById('vt-detail-titulo').innerText = `Vial: ${vialSeleccionado.id}`;
    
    const { estado, diasRestantes } = evaluarEstado(vialSeleccionado.fechaInicio, vialSeleccionado.diasCaducidad, vialSeleccionado.cuarentena);
    
    document.getElementById('vt-detail-info').innerHTML = `
      <p><strong>Cepa:</strong> ${vialSeleccionado.cepa}</p>
      <div style="background:rgba(0,0,0,0.2); padding:10px; border-radius:6px; margin:10px 0;">
        <p style="margin:0 0 5px 0;"><strong>Población Total:</strong> ~${vialSeleccionado.nind || (vialSeleccionado.nindM + vialSeleccionado.nindF)} individuos</p>
        <ul style="margin:0; padding-left:20px; font-size:13px; color:var(--text-secondary);">
          <li><strong>Machos (♂):</strong> ${vialSeleccionado.nindM !== undefined ? vialSeleccionado.nindM : (vialSeleccionado.nind || 0)} ${vialSeleccionado.fenoM ? ` - <i>${vialSeleccionado.fenoM}</i>` : ''}</li>
          <li><strong>Hembras (♀):</strong> ${vialSeleccionado.nindF !== undefined ? vialSeleccionado.nindF : 0} ${vialSeleccionado.fenoF ? ` - <i>${vialSeleccionado.fenoF}</i>` : ''}</li>
        </ul>
      </div>
      <p><strong>Establecido:</strong> ${new Date(vialSeleccionado.fechaInicio).toLocaleDateString()}</p>
      <p><strong>Incubación:</strong> ${vialSeleccionado.temp}°C</p>
      <p><strong>Estado:</strong> ${estado === 'ok' ? '<span style="color:var(--accent-green)">Activo</span>' : estado === 'cuarentena' ? '<span style="color:var(--accent-orange)">En Cuarentena</span>' : estado === 'warn' ? `<span style="color:var(--accent-orange)">Expira en ${diasRestantes} días</span>` : '<span style="color:var(--accent-red)">Caducado (Necesita trasvase urgente)</span>'}</p>
    `;

    // Generar QR
    const qrCont = document.getElementById('vt-detail-qr');
    qrCont.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrCont, { text: `genomatrix:vial:${vialSeleccionado.id}`, width: 128, height: 128 });
    }

    renderizarNotas();
  }

  function cerrarDetalle() {
    document.getElementById('vt-detail-modal').classList.add('hidden');
    vialSeleccionado = null;
  }

  function renderizarNotas() {
    const list = document.getElementById('vt-notas-log-list');
    if (!vialSeleccionado.notas.length) {
      list.innerHTML = `<div style="color:var(--text-secondary);font-size:12px;">Sin notas registradas.</div>`;
      return;
    }

    list.innerHTML = [...vialSeleccionado.notas].reverse().map(n => `
      <div class="vt-nota-item">
        <div class="vt-nota-meta">
          <span>${new Date(n.fecha).toLocaleString()}</span>
          ${n.tipo !== 'general' ? `<span style="color:var(--accent-blue);text-transform:uppercase;font-size:9px;">${n.tipo}</span>` : ''}
        </div>
        <div style="font-size: 13.5px; color: rgba(255,255,255,0.9);">${n.texto}</div>
      </div>
    `).join('');
  }

  function agregarNota(textoArg, tipoArg = 'general') {
    if (!vialSeleccionado) return;
    
    const txtInput = document.getElementById('vt-nueva-nota-txt');
    const texto = textoArg || txtInput?.value.trim() || '';
    if (!texto) return;

    vialSeleccionado.notas.push({
      fecha: new Date().toISOString(),
      texto: texto,
      tipo: tipoArg
    });

    guardarDatos();
    renderizarNotas();
    if(txtInput) txtInput.value = '';
    
    if(typeof registrarActividad === 'function' && !textoArg) registrarActividad(`Nota añadida al vial ${vialSeleccionado.id}`, 'info');
  }

  let html5QrcodeScanner = null;

  function escanear() {
    document.getElementById('vt-scanner-modal').classList.remove('hidden');
    if (typeof Html5Qrcode === 'undefined') {
        alert("La biblioteca del escáner QR no se cargó correctamente.");
        return;
    }
    
    const qrReaderId = "qr-reader";
    html5QrcodeScanner = new Html5Qrcode(qrReaderId);
    
    html5QrcodeScanner.start(
      { facingMode: "environment" }, 
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decodedText, decodedResult) => {
        // En caso de éxito
        html5QrcodeScanner.stop().then(() => {
          cerrarScanner();
          // El texto suele ser 'genomatrix:vial:[ID]'
          const id = decodedText.replace('genomatrix:vial:', '');
          if (viales.find(v => v.id === id)) {
            abrirDetalle(id);
          } else {
            alert(`Vial ${id} no encontrado en la base de datos.`);
          }
        });
      },
      (errorMessage) => {
        // Ignorar errores continuos de lectura mientras escanea
      }
    ).catch(err => {
      alert("Error al iniciar la cámara: " + err);
    });
  }

  function cerrarScanner() {
    document.getElementById('vt-scanner-modal').classList.add('hidden');
    if (html5QrcodeScanner && html5QrcodeScanner.isScanning) {
        html5QrcodeScanner.stop().catch(console.error);
    }
  }

  function imprimirEtiqueta() {
    if (!vialSeleccionado) return;
    
    const ventana = window.open('', '_blank');
    ventana.document.write(`
      <html><head><title>Etiquetas PDF de Laboratorio - ${vialSeleccionado.id}</title>
      <style>
        body { font-family: Helvetica, sans-serif; background: #fff; margin: 0; padding: 10mm; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10mm; }
        .tag { border: 1px dashed #ccc; padding: 10px; width: 60mm; height: 35mm; position: relative; display: flex; align-items: center; justify-content: space-between; page-break-inside: avoid; }
        .tag-info { flex: 1; padding-right: 10px; }
        .tag-info h2 { margin: 0 0 5px 0; font-size: 14px; }
        .tag-info p { margin: 0 0 3px 0; font-size: 10px; color: #333; }
        .qr-box { width: 30mm; height: 30mm; flex-shrink: 0; }
        @media print { body { padding: 0; } }
      </style>
      </head>
      <body>
        <div class="grid">
          ${Array(21).fill(`
          <div class="tag">
            <div class="tag-info">
              <h2>${vialSeleccionado.id}</h2>
              <p><b>Cepa:</b> ${vialSeleccionado.cepa}</p>
              <p><b>Estab:</b> ${new Date(vialSeleccionado.fechaInicio).toLocaleDateString()}</p>
              <p><b>Expira:</b> ${new Date(new Date(vialSeleccionado.fechaInicio).getTime() + vialSeleccionado.diasCaducidad*86400000).toLocaleDateString()}</p>
            </div>
            <div class="qr-box"></div>
          </div>
          `).join('')}
        </div>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
        <script>
          const qrs = document.querySelectorAll('.qr-box');
          qrs.forEach(box => {
            new QRCode(box, { text: "genomatrix:vial:${vialSeleccionado.id}", width: 110, height: 110 });
          });
          setTimeout(() => window.print(), 800);
        </script>
      </body></html>
    `);
    ventana.document.close();
  }

  function eliminarVial(id) {
    if (!confirm(`¿Eliminar el vial "${id}" de forma permanente? Esta acción no se puede deshacer.`)) return;
    viales = viales.filter(v => v.id !== id);
    guardarDatos();
    renderizarGrid();
    if (typeof registrarActividad === 'function') registrarActividad(`Vial eliminado: ${id}`, 'warn');
  }

  // Auto-init al renderizar scripts
  setTimeout(init, 100);

  // Expone API global
  return {
    nuevoVial,
    cerrarModal,
    guardarVial,
    filtrar,
    abrirDetalle,
    cerrarDetalle,
    agregarNota,
    escanear,
    imprimirEtiqueta,
    cerrarScanner,
    eliminarVial,
    // Permite al dictado de voz acceder
    buscarVial: (id) => viales.find(v => v.id.toLowerCase() === id.toLowerCase() || v.id.includes(id)),
    getVialesActivos: () => viales.filter(v => evaluarEstado(v.fechaInicio, v.diasCaducidad, v.cuarentena).estado !== 'expired'),
    actualizarVialManual: (id, updates) => {
      const v = viales.find(v => v.id.toLowerCase() === id.toLowerCase() || v.id.includes(id));
      if (v) { Object.assign(v, updates); guardarDatos(); renderizarGrid(); return v; }
      return null;
    }
  };

})();
