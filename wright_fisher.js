/* ==============================================================
   GenoMatrix Pro — wright_fisher.js
   Módulo: Genética de Poblaciones (Simulador Evolutivo Wright-Fisher)
   Estándares: Hardy-Weinberg / Deriva Genética / Eficacia Biológica
   ============================================================== */

'use strict';

const WrightFisher = (() => {
  let wfChart = null;
  let trayectorias = [];

  function initChart() {
    const ctx = document.getElementById('chartWrightFisher').getContext('2d');
    if (wfChart) {
      wfChart.destroy();
    }
    wfChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: []
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 0 // Importante para exportación inmediata a Base64 sin parpadeos
        },
        elements: {
          point: { radius: 0 }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 1,
            title: { display: true, text: 'Frecuencia Alélica (q)', color: '#8892b0' },
            ticks: { color: '#8892b0' },
            grid: { color: 'rgba(255,255,255,0.05)' }
          },
          x: {
            title: { display: true, text: 'Generaciones (t)', color: '#8892b0' },
            ticks: { color: '#8892b0' },
            grid: { color: 'rgba(255,255,255,0.05)' },
            maxTicksLimit: 20
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Generador binomial aproximado (o simple si N es pequeño)
  function randomBinomial(n, p) {
    if (n * p < 10 && n * (1-p) < 10) {
      // Método naive para poblaciones muy pequeñas o colas
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (Math.random() < p) k++;
      }
      return k;
    } else {
      // Aproximación Normal para poblaciones grandes
      const u = n * p;
      const sigma = Math.sqrt(n * p * (1 - p));
      
      // Box-Muller para distribución normal
      let u1 = 0, u2 = 0;
      while (u1 === 0) u1 = Math.random();
      while (u2 === 0) u2 = Math.random();
      const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      
      let k = Math.round(u + z0 * sigma);
      if (k < 0) return 0;
      if (k > n) return n;
      return k;
    }
  }

  function simulatePopulation(N, q0, w, t) {
    let q = [parseFloat(q0)];
    let s = 1.0 - parseFloat(w); // Selección en contra
    
    for (let i = 1; i <= t; i++) {
      let qt = q[i - 1];
      
      // 1. Efecto Selección (Modificación de frecuencia determinista)
      let q_prime = qt;
      if (s > 0) {
         let w_bar = 1.0 - (s * qt * qt);
         if (w_bar > 0) {
           q_prime = (qt * (1.0 - s * qt)) / w_bar;
         }
      }

      // 2. Efecto Deriva Genética (Muestreo Binomial Wright-Fisher)
      let alelosMutantes = randomBinomial(2 * N, q_prime);
      let next_q = alelosMutantes / (2 * N);
      
      // Fijación o pérdida absoluta
      if (next_q < (1/(2 * N))) next_q = 0;
      if (next_q > 1 - (1/(2 * N))) next_q = 1;
      
      q.push(next_q);
      
      // Optimizamos relleno si se congeló la dinámica
      if (next_q === 0 || next_q === 1) {
         for (let j = i + 1; j <= t; j++) {
            q.push(next_q);
         }
         break;
      }
    }
    return q;
  }

  function renderReport(q_final) {
     const p = 1 - q_final;
     const hw_aa = (p * p * 100).toFixed(1);
     const hw_2pq = (2 * p * q_final * 100).toFixed(1);
     const hw_qq = (q_final * q_final * 100).toFixed(1);
     
     let txt = '';
     if (q_final === 0) txt = '<span style="color:var(--accent-red); font-weight:bold;">☠️ PÉRDIDA.</span> El alelo mutante ha desaparecido (q=0) por completo del acervo genético debido a la deriva y/o selección.';
     else if (q_final === 1) txt = '<span style="color:var(--accent-green); font-weight:bold;">✅ FIJACIÓN.</span> El alelo mutante domina el pool (q=1). El alelo silvestre ha sido completamente eliminado por deriva y/o selección.';
     else txt = `<span style="color:#00ffff; font-weight:bold;">🌊 POLIMORFISMO.</span> El sistema se encuentra segregando sin fijación: p=${p.toFixed(3)}, q=${q_final.toFixed(3)}.`;
     
     document.getElementById('wf-report').innerHTML = `
        <div style="margin-bottom:8px;">${txt}</div>
        <strong>Frecuencias Genotípicas H₀ (Última Gen)</strong><br>
        Individuos AA (Homocigotos Dominantes): ${hw_aa}%<br>
        Individuos Aa (Heterocigotos Portadores): ${hw_2pq}%<br>
        Individuos aa (Homocigotos Mutantes): ${hw_qq}%
     `;
  }

  function getRandomColor() {
     const hue = Math.floor(Math.random() * 360);
     return `hsla(${hue}, 80%, 65%, 0.9)`;
  }

  function drawSimulation(trajectories, t) {
     if (!wfChart) initChart();
     
     const labels = Array.from({length: t + 1}, (_, i) => i);
     wfChart.data.labels = labels;
     
     trajectories.forEach((q_data) => {
        wfChart.data.datasets.push({
           data: q_data,
           borderColor: getRandomColor(),
           borderWidth: 2,
           fill: false,
           tension: 0.1
        });
     });
     wfChart.update();
     
     // Update report with the last trajectory drawn
     const lastData = trajectories[trajectories.length - 1];
     renderReport(lastData[lastData.length - 1]);
  }

  function runSimulation() {
     const N = parseInt(document.getElementById('wf-n').value);
     const q0 = parseFloat(document.getElementById('wf-q0').value);
     const w = parseFloat(document.getElementById('wf-w').value);
     const t = parseInt(document.getElementById('wf-t').value);
     
     const data = simulatePopulation(N, q0, w, t);
     trayectorias.push({N, q0, w, t, data});
     
     drawSimulation([data], t);
     if(typeof registrarActividad === 'function') registrarActividad(`WF (1x): Simulación lanzada (N=${N}, t=${t}).`, 'info');
  }

  function runBulkSimulation(times) {
     const N = parseInt(document.getElementById('wf-n').value);
     const q0 = parseFloat(document.getElementById('wf-q0').value);
     const w = parseFloat(document.getElementById('wf-w').value);
     const t = parseInt(document.getElementById('wf-t').value);
     
     const dataSet = [];
     for(let i=0; i<times; i++) {
        const data = simulatePopulation(N, q0, w, t);
        dataSet.push(data);
        trayectorias.push({N, q0, w, t, data});
     }
     
     drawSimulation(dataSet, t);
     if(typeof registrarActividad === 'function') registrarActividad(`WF (${times}x): Dinámica de trayectorias en masa ejecutada.`, 'info');
  }

  function clearChart() {
     trayectorias = [];
     if(wfChart) {
       wfChart.data.datasets = [];
       wfChart.update();
     }
     document.getElementById('wf-report').innerHTML = 'Gráfica limpiada. Esperando nueva iteración estocástica...';
  }

  function loadPreset(id) {
     clearChart();
     if(id === 'fundador') {
        document.getElementById('wf-n').value = 20;
        document.getElementById('wf-q0').value = 0.8;
        document.getElementById('wf-w').value = 1.0;
        document.getElementById('wf-t').value = 50;
     } else if(id === 'purificadora') {
        document.getElementById('wf-n').value = 5000;
        document.getElementById('wf-q0').value = 0.5;
        document.getElementById('wf-w').value = 0.1;
        document.getElementById('wf-t').value = 100;
     } else if(id === 'deriva') {
        document.getElementById('wf-n').value = 100;
        document.getElementById('wf-q0').value = 0.5;
        document.getElementById('wf-w').value = 1.0;
        document.getElementById('wf-t').value = 200;
     }
     
     // Update labels visually
     document.getElementById('wf-n-val').textContent = document.getElementById('wf-n').value;
     document.getElementById('wf-q-val').textContent = document.getElementById('wf-q0').value;
     document.getElementById('wf-w-val').textContent = parseFloat(document.getElementById('wf-w').value).toFixed(2);
     document.getElementById('wf-t-val').textContent = document.getElementById('wf-t').value;
     
     runBulkSimulation(5);
  }
  
  function saveToLIMS() {
     if(trayectorias.length === 0) {
        alert("Acumula primero alguna gráfica de trayectorias evolutivas.");
        return;
     }
     
     const numFijados = trayectorias.filter(tr => tr.data[tr.data.length - 1] === 1).length;
     const numPerdidos = trayectorias.filter(tr => tr.data[tr.data.length - 1] === 0).length;
     
     window.WrightFisherData = {
        trayectoriasCount: trayectorias.length,
        config: trayectorias[trayectorias.length - 1], // última conf
        fijados: numFijados,
        perdidos: numPerdidos,
        chartDataURL: document.getElementById('chartWrightFisher').toDataURL('image/png')
     };
     
     if(typeof OmniStock !== 'undefined' && OmniStock.agregarPeticion) {
        OmniStock.agregarPeticion('Registro Evolutivo LIMS', `Dinámica: ${trayectorias.length} eventos registrados. Fijados: ${numFijados}, Perdidos: ${numPerdidos}.`, 0);
     }
     
     if(typeof registrarActividad === 'function') registrarActividad('Curvas evolutivas exportadas al pool de reportes para GenoPublisher.', 'success');
     alert("✅ ¡Sincronizado! Se han consolidado tus simulaciones poblacionales listas para publicarse en GenoPublisher.");
  }

  return { runSimulation, runBulkSimulation, clearChart, loadPreset, saveToLIMS };
})();
