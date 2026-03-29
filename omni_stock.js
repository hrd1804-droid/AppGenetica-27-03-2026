/* ==============================================================
   GenoMatrix Pro — omni_stock.js
   Módulo: Omni-Stock Pro & Intelligent QR Trigger
   Gestión LIMS de Laboratorio: Consumibles, Reactivos y Equipo
   ============================================================== */

'use strict';

const OmniStock = (() => {
  // --- BASE DE DATOS MAESTRA (DEFAULT) ---
  const DEFAULT_DB = [
    // === Consumibles Críticos ===
    { id: 'c_falcon_15', cat: 'consumibles', nombre: 'Tubos Falcon (15ml)', stock: 500, max: 1000, critico: 100, unidad: 'uds' },
    { id: 'c_falcon_50', cat: 'consumibles', nombre: 'Tubos Falcon (50ml)', stock: 300, max: 500, critico: 50, unidad: 'uds' },
    { id: 'c_viales_v', cat: 'consumibles', nombre: 'Viales de Vidrio', stock: 1200, max: 2000, critico: 200, unidad: 'uds' },
    { id: 'c_viales_p', cat: 'consumibles', nombre: 'Viales de Plástico', stock: 800, max: 2000, critico: 150, unidad: 'uds' },
    { id: 'c_tapon_a', cat: 'consumibles', nombre: 'Tapones Alcanfor/Algodón', stock: 1500, max: 3000, critico: 300, unidad: 'uds' },
    { id: 'c_tapon_e', cat: 'consumibles', nombre: 'Tapones de Espuma', stock: 1000, max: 2000, critico: 200, unidad: 'uds' },
    { id: 'c_jaulas', cat: 'consumibles', nombre: 'Jaulas de población', stock: 20, max: 50, critico: 5, unidad: 'uds' },
    // === Reactivos y Medios ===
    { id: 'r_agar', cat: 'reactivos', nombre: 'Agar-Agar', stock: 2000, max: 5000, critico: 500, unidad: 'g' },
    { id: 'r_levadura', cat: 'reactivos', nombre: 'Levadura (polvo/extracto)', stock: 1500, max: 3000, critico: 300, unidad: 'g' },
    { id: 'r_harina', cat: 'reactivos', nombre: 'Harina de maíz/avena', stock: 5000, max: 10000, critico: 1000, unidad: 'g' },
    { id: 'r_melaza', cat: 'reactivos', nombre: 'Azúcar/Melaza', stock: 3000, max: 6000, critico: 500, unidad: 'g' },
    { id: 'r_propionico', cat: 'reactivos', nombre: 'Ácido propiónico', stock: 1000, max: 2500, critico: 200, unidad: 'ml' },
    { id: 'r_tegosept', cat: 'reactivos', nombre: 'Tegosept (Nipagín)', stock: 500, max: 1000, critico: 100, unidad: 'g' },
    { id: 'r_fosforico', cat: 'reactivos', nombre: 'Ácido fosfórico', stock: 500, max: 1500, critico: 100, unidad: 'ml' },
    { id: 'r_etanol_70', cat: 'reactivos', nombre: 'Etanol (70%)', stock: 2000, max: 5000, critico: 500, unidad: 'ml' },
    { id: 'r_etanol_abs', cat: 'reactivos', nombre: 'Etanol Absoluto', stock: 1000, max: 2000, critico: 200, unidad: 'ml' },
    { id: 'r_eter', cat: 'reactivos', nombre: 'Éter dietílico', stock: 500, max: 1000, critico: 100, unidad: 'ml' },
    { id: 'r_co2', cat: 'reactivos', nombre: 'Tanques de CO2', stock: 4, max: 10, critico: 1, unidad: 'uds' },
    // === Instrumental y Equipo ===
    { id: 'e_puntas_10', cat: 'equipo', nombre: 'Puntas Pipeta (10µL)', stock: 2000, max: 5000, critico: 500, unidad: 'uds' },
    { id: 'e_puntas_200', cat: 'equipo', nombre: 'Puntas Pipeta (200µL)', stock: 2000, max: 5000, critico: 500, unidad: 'uds' },
    { id: 'e_puntas_1000', cat: 'equipo', nombre: 'Puntas Pipeta (1000µL)', stock: 1000, max: 3000, critico: 250, unidad: 'uds' },
    { id: 'e_placas', cat: 'equipo', nombre: 'Placas de Petri', stock: 400, max: 1000, critico: 100, unidad: 'uds' },
    { id: 'e_pincel', cat: 'equipo', nombre: 'Pinceles (000-2)', stock: 15, max: 30, critico: 3, unidad: 'uds' },
    { id: 'e_pinzas', cat: 'equipo', nombre: 'Pinzas Dumont #5', stock: 10, max: 20, critico: 2, unidad: 'uds' },
    { id: 'e_gradillas', cat: 'equipo', nombre: 'Gradillas / Soportes', stock: 12, max: 20, critico: 4, unidad: 'uds' }
  ];

  let inventario = JSON.parse(localStorage.getItem('genomu_omnistock')) || DEFAULT_DB;
  let movimientos = JSON.parse(localStorage.getItem('genomu_omnimovs')) || [];
  let tabActual = 'consumibles';
  let chartGasto = null;

  function init() {
    renderizarTabs();
    renderizarInventario();
    initChart();
    
    // First time open setup
    if(!localStorage.getItem('genomu_omnistock')) {
      guardarDatos();
    }
    
    verificarPedidosPendientes();
  }

  function guardarDatos() {
    localStorage.setItem('genomu_omnistock', JSON.stringify(inventario));
    localStorage.setItem('genomu_omnimovs', JSON.stringify(movimientos));
    verificarPedidosPendientes();
  }

  // --- LOGICA DE RENDERIZADO UI ---
  function renderizarTabs() {
    const tabs = ['consumibles', 'reactivos', 'equipo'];
    const cont = document.getElementById('omni-tabs');
    if(!cont) return;
    cont.innerHTML = tabs.map(t => 
      `<button class="btn-tab ${tabActual === t ? 'active' : ''}" onclick="OmniStock.setTab('${t}')">
        ${t === 'consumibles' ? '📦 Consumibles' : t === 'reactivos' ? '🧪 Reactivos' : '🔬 Equipo'}
      </button>`
    ).join('');
  }

  function setTab(tab) {
    tabActual = tab;
    renderizarTabs();
    renderizarInventario();
  }

  function renderizarInventario() {
    const cont = document.getElementById('omni-grid');
    if(!cont) return;

    const items = inventario.filter(i => i.cat === tabActual);
    
    cont.innerHTML = items.map(i => {
      const pct = (i.stock / i.max) * 100;
      let colorClass = 'green';
      if(pct <= 50 && pct > 20) colorClass = 'orange';
      if(pct <= 20) colorClass = 'red';
      
      const isCritico = i.stock <= i.critico;

      return `
        <div class="omni-card ${isCritico ? 'critico' : ''}">
          <div class="omni-header">
            <h4>${i.nombre}</h4>
            <span class="badge ${colorClass}">${i.stock} ${i.unidad}</span>
          </div>
          <div class="omni-bar-wrap">
            <div class="omni-bar ${colorClass}" style="width: ${Math.min(pct, 100)}%"></div>
          </div>
          <div class="omni-meta">Crit: ${i.critico} | Max: ${i.max}</div>
          <div class="omni-actions">
            <input type="number" id="omni-qty-${i.id}" value="1" min="1" step="0.1" title="Cantidad" />
            <div class="omni-btn-group">
              <button onclick="OmniStock.ajustarStock('${i.id}', -1)" title="Restar">-</button>
              <button onclick="OmniStock.ajustarStock('${i.id}', 1)" title="Sumar">+</button>
            </div>
            <input type="text" id="omni-motivo-${i.id}" placeholder="Motivo (ej: Prep. medio)..." class="omni-motivo" />
          </div>
        </div>
      `;
    }).join('');
  }

  // --- LOGICA GENERAL DE INVENTARIO ---
  function ajustarStock(id, multiplicador) {
    const inputQty = document.getElementById(`omni-qty-${id}`);
    const inputMotivo = document.getElementById(`omni-motivo-${id}`);
    const qty = parseFloat(inputQty.value) || 0;
    const motivo = inputMotivo.value.trim() || 'Ajuste Manual';
    
    if(qty <= 0) return;

    const item = inventario.find(i => i.id === id);
    if(item) {
      const diff = qty * multiplicador;
      item.stock = Math.max(0, item.stock + diff);
      
      registrarMovimiento(id, item.nombre, diff, motivo);
      guardarDatos();
      renderizarInventario();
      actualizarGrafica();
    }
  }

  function registrarMovimiento(idItem, nombre, diff, motivo, vincVial = null) {
    movimientos.push({
      fecha: new Date().toISOString(),
      item: idItem,
      nombre: nombre,
      diff: diff,
      motivo: motivo,
      vial: vincVial
    });
    // Limitar historial a 500 para rendimiento
    if(movimientos.length > 500) movimientos.shift();
  }

  // --- AUTOMATIZACIÓN TRIGGER QR ---
  let pendingQRAction = null;

  function triggerQR(idVial) {
    // Solo si el usuario quiere asociarlo (lo interceptamos)
    pendingQRAction = idVial;
    setTimeout(() => {
      mostrarSnackbar(`¿Restar 1 unidad (Tubo/Vial + Tapón) por el vial ${idVial}?`, () => confirmarDescuentoQR());
    }, 3000);
  }

  function confirmarDescuentoQR() {
    if(!pendingQRAction) return;
    
    // Buscar y descontar: 1 Vial plastico + 1 Tapon algodon (por defecto)
    const vialItem = inventario.find(i => i.id === 'c_falcon_50' || i.id === 'c_viales_p');
    const taponItem = inventario.find(i => i.id === 'c_tapon_a' || i.id === 'c_tapon_e');
    
    if(vialItem && vialItem.stock >= 1) {
      vialItem.stock -= 1;
      registrarMovimiento(vialItem.id, vialItem.nombre, -1, 'Ciclo QR Automático', pendingQRAction);
    }
    if(taponItem && taponItem.stock >= 1) {
      taponItem.stock -= 1;
      registrarMovimiento(taponItem.id, taponItem.nombre, -1, 'Ciclo QR Automático', pendingQRAction);
    }
    
    guardarDatos();
    renderizarInventario();
    actualizarGrafica();
    if(typeof registrarActividad === 'function') registrarActividad(`Stock descontado autómaticamente por setup de Vial ${pendingQRAction}`, 'success');
    
    pendingQRAction = null;
    ocultarSnackbar();
  }

  // --- SNACKBAR UI ---
  function mostrarSnackbar(mensaje, onConfirm) {
    const sb = document.getElementById('omni-snackbar');
    if(!sb) return;
    document.getElementById('omni-sb-msg').innerText = mensaje;
    const btnConfirm = document.getElementById('omni-sb-btn-si');
    
    // Clonar para limpiar event listeners pasados
    const newBtn = btnConfirm.cloneNode(true);
    btnConfirm.parentNode.replaceChild(newBtn, btnConfirm);
    
    newBtn.addEventListener('click', onConfirm);
    
    sb.classList.remove('hidden');
    sb.classList.add('show');
  }

  function ocultarSnackbar() {
    const sb = document.getElementById('omni-snackbar');
    if(sb) {
      sb.classList.remove('show');
      setTimeout(() => sb.classList.add('hidden'), 350);
    }
  }

  // --- INTEGRACION PEDIDOS (GENOPUBLISHER) ---
  function verificarPedidosPendientes() {
    const criticos = inventario.filter(i => i.stock <= i.critico);
    const badgePub = document.getElementById('pub-pedidos-badge');
    if(badgePub) {
      if(criticos.length > 0) {
        badgePub.textContent = `${criticos.length} items críticos`;
        badgePub.style.display = 'inline-block';
      } else {
        badgePub.style.display = 'none';
      }
    }
  }

  function getListaPedidosHTML() {
    const criticos = inventario.filter(i => i.stock <= i.critico);
    if(criticos.length === 0) return '<p>No hay alertas de stock en el LIMS.</p>';
    
    let html = `<h4>📦 LIMS Alertas de Abastecimiento</h4><table style="width:100%;text-align:left;border-collapse:collapse;margin:10px 0;font-size:10pt;">`;
    html += `<tr><th style="border-bottom:1px solid #ccc;">Ítem</th><th style="border-bottom:1px solid #ccc;">Stock Actual</th><th style="border-bottom:1px solid #ccc;">Sugerido</th></tr>`;
    criticos.forEach(c => {
      html += `<tr><td style="border-bottom:1px solid #eee;color:#d32f2f;">${c.nombre}</td><td style="border-bottom:1px solid #eee;">${c.stock} ${c.unidad}</td><td style="border-bottom:1px solid #eee;">Comprar ${(c.max - c.stock)} ${c.unidad}</td></tr>`;
    });
    html += `</table>`;
    return html;
  }

  // --- GRAFICA DE GASTO MENSAL ---
  function initChart() {
    const canvas = document.getElementById('chartGasto');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    
    chartGasto = new Chart(ctx, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { 
          x: { ticks: { color: '#8892b0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#8892b0' }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });

    actualizarGrafica();
  }

  function actualizarGrafica() {
    if(!chartGasto) return;
    
    // Filtrar solo salidas (diff < 0) de los últimos 7 días
    const hoy = new Date();
    const sieteDias = new Date(hoy.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const salidas = movimientos.filter(m => m.diff < 0 && new Date(m.fecha) >= sieteDias);
    
    // Agrupar por dia (YYYY-MM-DD)
    const agrupado = {};
    salidas.forEach(m => {
      const d = new Date(m.fecha).toLocaleDateString('es-ES', {month:'short', day:'numeric'});
      if(!agrupado[d]) agrupado[d] = 0;
      agrupado[d] += Math.abs(m.diff);
    });
    
    // Rellenar vacias
    const labels = [];
    const data = [];
    for(let i = 6; i >= 0; i--) {
      const d = new Date(hoy.getTime() - i * 24 * 60 * 60 * 1000).toLocaleDateString('es-ES', {month:'short', day:'numeric'});
      labels.push(d);
      data.push(agrupado[d] || 0);
    }
    
    chartGasto.data.labels = labels;
    chartGasto.data.datasets = [{
      label: 'Unidades gastadas',
      data: data,
      backgroundColor: 'rgba(99,120,255,0.2)',
      borderColor: '#6378ff',
      borderWidth: 2,
      tension: 0.3,
      fill: true
    }];
    
    chartGasto.update();
  }

  setTimeout(init, 300);

  return {
    setTab, ajustarStock, triggerQR, ocultarSnackbar,
    getListaPedidosHTML
  };
})();
