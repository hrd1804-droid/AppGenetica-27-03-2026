/* ==============================================================
   GenoMatrix Pro — splash.js
   Splash Screen "Infestación de Datos" (Particle & Web Audio)
   ============================================================== */

'use strict';

const SplashEngine = (() => {
  let canvas, ctx;
  let width, height;
  let flies = [];
  let tStart = 0;
  let fTime = 0;
  let rafId = null;
  let phase = 0; 
  let audioCtx = null;
  let isMuted = false;
  let lastSpawn = 0;
  let flashAlpha = 0;

  // Audio Nodes
  let brownNoiseNode = null;
  let noiseGain = null;
  let noiseFilter = null;
  let noiseLfo = null;
  let noiseLfoGain = null;

  // Fly Sprite (Pre-rendered for performance)
  let flySprite;

  function init() {
    canvas = document.getElementById('splash-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d', { alpha: false });
    
    // Config inicial
    resize();
    window.addEventListener('resize', resize);
    
    // Botón Iniciar
    const btn = document.getElementById('splash-btn-iniciar');
    btn.addEventListener('mouseenter', playHoverClick);
    btn.addEventListener('click', enterApp);
    
    // Mute toggle
    const btnMute = document.getElementById('splash-mute');
    btnMute.addEventListener('click', toggleMute);
    
    // Iniciar con un click en la pantalla para desbloquear la API de Web Audio
    const startHandler = () => {
      window.removeEventListener('pointerdown', startHandler);
      window.removeEventListener('keydown', startHandler);
      
      const promptEl = document.getElementById('splash-start-prompt');
      if (promptEl) promptEl.style.opacity = '0';
      
      unlockAudio();
      
      tStart = performance.now();
      fTime = tStart;
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener('pointerdown', startHandler);
    window.addEventListener('keydown', startHandler);

    createFlySprite();
    
    // Fill initial black screen
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  // --- AUDIO ENGINE ---
  function initAudio() {
    if (audioCtx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    } catch(e) { console.warn("Web Audio no soportado"); return; }
  }

  function unlockAudio() {
    initAudio();
    if(audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function generateBrownNoise(bufferSize) {
    let buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    let output = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      let white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // Compensate gain
    }
    return buffer;
  }

  function startSwarmSound() {
    if(!audioCtx || isMuted) return;
    if(audioCtx.state === 'suspended') audioCtx.resume();

    // Noise Source
    const bufferSize = audioCtx.sampleRate * 2; // 2 seconds buffer, looped
    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = generateBrownNoise(bufferSize);
    noiseSource.loop = true;

    // Filter to simulate buzzing (bandpass around 200-400Hz)
    noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 250;
    noiseFilter.Q.value = 2.0;

    // LFO for the buzzing beating
    noiseLfo = audioCtx.createOscillator();
    noiseLfo.type = 'sine';
    noiseLfo.frequency.value = 45; // 45 Hz Wing beating roughly
    
    noiseLfoGain = audioCtx.createGain();
    noiseLfoGain.gain.value = 0.5;
    
    noiseLfo.connect(noiseLfoGain);
    
    // Master Gain for this sound (Fade in)
    noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0, audioCtx.currentTime);
    
    // Connections
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    
    // Connect LFO to a post-gain to pulse the volume rapidly
    const tremolo = audioCtx.createGain();
    tremolo.gain.value = 0.5; // base
    noiseLfoGain.connect(tremolo.gain);
    
    noiseGain.connect(tremolo);
    tremolo.connect(audioCtx.destination);

    noiseSource.start();
    noiseLfo.start();
    brownNoiseNode = noiseSource;

    noiseGain.gain.setValueAtTime(0, audioCtx.currentTime);
  }

  function stopSwarmSound() {
    if(noiseGain) {
      noiseGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.5);
      setTimeout(() => {
        if(brownNoiseNode) { brownNoiseNode.stop(); brownNoiseNode.disconnect(); }
        if(noiseLfo) { noiseLfo.stop(); noiseLfo.disconnect(); }
      }, 1600);
    }
  }

  function playImpactPing() {
    if(!audioCtx || isMuted) return;
    if(audioCtx.state === 'suspended') audioCtx.resume();
    
    // Shimmer / Ping
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    
    osc1.frequency.setValueAtTime(1400, audioCtx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 1.5);
    
    osc2.frequency.setValueAtTime(2800, audioCtx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(1600, audioCtx.currentTime + 2.0);

    filter.type = 'highpass';
    filter.frequency.value = 1000;

    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(filter);
    filter.connect(audioCtx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(audioCtx.currentTime + 2.6);
    osc2.stop(audioCtx.currentTime + 2.6);
  }

  function playHoverClick() {
    if(!audioCtx || isMuted) return;
    if(audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  }

  function toggleMute() {
    isMuted = !isMuted;
    document.getElementById('splash-mute-icon').textContent = isMuted ? '🔇' : '🔊';
    if(isMuted && noiseGain) {
      noiseGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
    } else if(!isMuted && noiseGain && phase < 3) {
      noiseGain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 0.1);
    }
  }

  // --- PARTICLES (FLIES) ---
  class Fly {
    constructor(isFirst = false) {
      this.reset(isFirst);
    }
    reset(isFirst) {
      // Base size around 0.5, with +/- 20% variation
      let baseSize = 0.5;
      this.size = baseSize * (0.8 + Math.random() * 0.4); 
      this.opacity = Math.random() * 0.6 + 0.4; // 0.4 to 1.0 para sensación de profundidad
      
      this.y = Math.random() * height;
      this.x = width + Math.random() * 50; // Más cerca del borde para aparecer instantáneamente
      
      if(isFirst) { 
        this.size = 1.0; 
        this.opacity = 1.0;
        this.y = height / 2; 
        this.x = width + 50; 
        this.baseSpeedX = -12; // La exploradora ahora es un rayo
      } else {
        // Velocidad supersónica garantizada: de -14 a -24 px por frame
        this.baseSpeedX = -(Math.random() * 10 + 14); 
      }

      this.speedY = 0;
      this.angle = 0;
      this.flapSpeed = Math.random() * 0.3 + 0.3; // Alas offset
      this.tOffset = Math.random() * 1000;
      this.accelerated = false;
      this.isBackground = false;
    }
    
    update(dt, t) {
      // Normalización por delta time (basada en 60fps ~ 16.6ms)
      const d = dt / 16.67; 

      if (this.isLost) {
        const titleEl = document.querySelector('.splash-title');
        if (titleEl && this.state !== 'landed') {
          const rect = titleEl.getBoundingClientRect();
          // Target different spots for each fly
          let targetX = rect.left + rect.width * (this.landingOffsetX || 0.85); 
          let targetY = rect.top - 5; 

          if (this.state === 'wandering') {
             let dx = targetX - this.x;
             let dy = targetY - this.y;
             let dist = Math.hypot(dx, dy);
             
             let speed = Math.min(dist * 0.05, 5) * d; 
             if (speed < 1) speed = 1;

             this.x += (dx / dist) * speed + Math.cos(t * 0.005) * 3 * d;
             this.y += (dy / dist) * speed + Math.sin(t * 0.007) * 4 * d;
             
             let targetAngle = Math.atan2(dy, -dx);
             
             // Wrap angle trick for smooth shortest path rotation
             while (targetAngle - this.angle > Math.PI) targetAngle -= Math.PI * 2;
             while (targetAngle - this.angle < -Math.PI) targetAngle += Math.PI * 2;
             
             this.angle += (targetAngle - this.angle) * 0.1 * d;
             this.flap = (Math.cos((t + this.tOffset) * this.flapSpeed) + 1) / 2;
             
             if (dist < 15) {
                this.state = 'landed';
             }
          } 
        } else if (this.state === 'landed') {
           const rect = titleEl.getBoundingClientRect();
           this.x = rect.left + rect.width * (this.landingOffsetX || 0.85);
           this.y = rect.top - 5;
           this.flap = 0; 
           this.angle = 0; // Look left
        }
        return;
      }

      // Erratic Y slightly more subtle for fast flies
      let erraticY = (Math.sin((t + this.tOffset) * 0.002) * 1.5 + Math.sin((t + this.tOffset) * 0.007) * 1.0) * d;
      
      let modX = Math.cos((t + this.tOffset) * 0.003) * 1.0;
      let spX = (this.baseSpeedX + modX) * d;
      
      if(this.accelerated) {
        spX -= 60 * d; // Sprint final masivo
      }
      
      this.x += spX;
      this.y += erraticY;
      
      // Wing flap value
      this.flap = (Math.cos((t + this.tOffset) * this.flapSpeed) + 1) / 2;
      this.angle = (erraticY / 8) + (spX < -10 ? 0.05 : 0);
    }
    
    draw(ctx) {
      // Motion blur simulado escalando en X según la aceleración
      let stretchX = this.accelerated ? 3.5 : 1;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.scale(this.size * stretchX, this.size);
      ctx.globalAlpha = this.opacity;
      
      // Body
      const bw = 8, bh = 3;
      ctx.fillStyle = '#cccccc';
      ctx.beginPath();
      ctx.ellipse(0, 0, bw, bh, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Head
      ctx.fillStyle = '#888888';
      ctx.beginPath();
      ctx.arc(-bw, 0, 2, 0, Math.PI * 2);
      ctx.fill();

      // Wings (flapping using Y scale)
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      
      ctx.save();
      ctx.translate(-2, -bh);
      ctx.rotate(0.3);
      ctx.scale(1, 0.1 + this.flap * 1.5);
      ctx.beginPath();
      ctx.ellipse(0, -3, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      
      ctx.save();
      ctx.translate(-2, bh);
      ctx.rotate(-0.3);
      ctx.scale(1, 0.1 + this.flap * 1.5);
      ctx.beginPath();
      ctx.ellipse(0, 3, 5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }
  }

  function createFlySprite() {
    // Para simplificar, la dibujamos proceduralmente en el draw de forma muy optimizada
    // Se podrían usar OffscreenCanvas pero con ellipse nativo vuela igual a 60fps
  }

  // --- GAMELOOP ---
  function loop(now) {
    if (!rafId) return;
    rafId = requestAnimationFrame(loop);
    
    const dt = now - fTime;
    fTime = now;
    const uptime = now - tStart;
    
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    
    // Audio Gain update dynamically based on density
    let currentDensity = phase >= 3 ? flies.filter(f => !f.accelerated && !f.isBackground).length : flies.length;
    if(noiseGain && !isMuted && phase >= 1 && phase < 4) {
      let calcGain = Math.min(0.65, 0.15 + (currentDensity / 4500) * 0.5); 
      noiseGain.gain.setTargetAtTime(calcGain, audioCtx.currentTime, 0.1);
    }
    
    // Timeline Logic
    updateTimeline(uptime);
    
    // Update and Draw
    for (let i = flies.length - 1; i >= 0; i--) {
      let f = flies[i];
      f.update(dt, uptime);
      f.draw(ctx);
      
      if(f.x < -200 || f.x > width + 300 || f.y < -200 || f.y > height + 200) {
        if (f.isLost) {
          // just let it fly back
        } else if ((phase >= 3 || phase >= 4) && !f.isBackground && f.accelerated) {
          flies.splice(i, 1); 
        } else if (f.isBackground) {
          f.reset(false);
          f.isBackground = true;
          f.opacity = 0.2;
          f.y = Math.random() * height;
        } else if (phase === 1 || phase === 2 || (phase === 3 && !f.accelerated)) {
          // Re-spawn while swarming or retreating
          f.reset(false);
        } else {
          flies.splice(i, 1);
        }
      }
    }
    
    // Flash overlay
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
      ctx.fillRect(0, 0, width, height);
      flashAlpha = Math.max(0, flashAlpha - 0.05);
    }
  }

  function updateTimeline(time) {
    // Fase 1: (0-1s) Mosca inicial exploradora
    if(phase === 0 && time > 0) {
      flies.push(new Fly(true));
      initAudio(); 
      phase = 0.5;
    }
    
    // Fase 2: (1-3s) El Goteo (2 cada 500ms)
    if(phase === 0.5 && time > 1000) {
      phase = 1;
      startSwarmSound();
      lastSpawn = time;
    }
    
    if(phase === 1) {
      if(time > 3000) {
        phase = 2; // Invasión masiva
        lastSpawn = time;
      } else if (time - lastSpawn > 500) {
        flies.push(new Fly(false));
        flies.push(new Fly(false));
        lastSpawn = time;
      }
    }
    
    // Fase 2: (3-5.5s) Invasión Masiva Exponencial
    if(phase === 2) {
      if(time > 5500) {
        phase = 3;
        lastSpawn = time;
      } else {
        // Enjambre Masivo (Target: 4000+ moscas a los 5.5s)
        let progreso = (time - 3000) / 2500; 
        
        // Multiplicador agresivo x400
        let targetFlies = Math.floor( 10 * Math.pow(400, progreso) ); 
        targetFlies = Math.min(4500, targetFlies);
        
        while(flies.length < targetFlies) {
          let nf = new Fly(false);
          // Rellenado dinámico para que no haya huecos
          if(progreso > 0.4) nf.x = width - Math.random() * (width * 0.4);
          if(progreso > 0.7) nf.x = Math.random() * width; 
          flies.push(nf);
        }
      }
    }

    // Fase 3: (5.5-8s) Disminución Exponencial
    if(phase === 3) {
      if(time > 8000) {
        phase = 4;
        stopSwarmSound();
        playImpactPing();
        
        flashAlpha = 1.0; // Flash effect
        
        let activeFlies = flies.filter(f => !f.accelerated && !f.isBackground);
        let lostFlies = [];
        
        if (activeFlies.length >= 2) {
          lostFlies = [activeFlies[0], activeFlies[1]];
        } else {
          while (lostFlies.length < 2) {
            let nf = activeFlies[lostFlies.length] || new Fly(false);
            if (!activeFlies[lostFlies.length]) flies.push(nf);
            lostFlies.push(nf);
          }
        }
        
        flies.forEach(f => {
           if (!lostFlies.includes(f) && !f.isBackground) f.accelerated = true;
        });

        lostFlies.forEach((f, idx) => {
          f.accelerated = false;
          f.isLost = true;
          f.size = 1.1 + (idx * 0.2); // slight size difference
          f.state = 'wandering';
          // Position them separately on the title
          f.landingOffsetX = idx === 0 ? 0.85 : 0.15; 
        });
        
        // Background flies persistentes
        for(let i=0; i<3; i++) {
          let pf = new Fly();
          pf.isBackground = true;
          pf.opacity = 0.2;
          flies.push(pf);
        }
        
        document.getElementById('splash-text-cont').classList.add('visible');
        setTimeout(() => {
          document.getElementById('splash-btn-iniciar').classList.add('visible');
        }, 1000);
        
        document.getElementById('splash-mute').style.display = 'none';
      } else {
        let progreso = (time - 5500) / 2500; 
        let targetFlies = Math.floor( 4500 * Math.pow(1/4500, progreso) ); 
        targetFlies = Math.max(1, targetFlies);
        
        let activeCount = 0;
        for(let i=0; i<flies.length; i++) {
          if (!flies[i].accelerated && !flies[i].isBackground) {
            activeCount++;
            if (activeCount > targetFlies) {
               flies[i].accelerated = true;
            }
          }
        }
      }
    }
  }

  function enterApp() {
    playHoverClick();
    
    const ui = document.getElementById('splash-screen');
    ui.style.opacity = '0';
    ui.style.pointerEvents = 'none';
    
    if(audioCtx) {
      // Suspend audio content to save battery as per user requirements
      setTimeout(() => {
        audioCtx.suspend();
        cancelAnimationFrame(rafId);
        rafId = null;
        ui.style.display = 'none';
      }, 1500);
    }
    
    // Init app modules or specific guided tours if needed
    if(typeof registrarActividad === 'function') registrarActividad('Laboratorio principal iniciado.', 'info');
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => {
  // Solo arrancar si existe el canvas
  if(document.getElementById('splash-canvas')) {
    SplashEngine.init();
  }
});
