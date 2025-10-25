// Home page logic: left menu selection and centered preview; navigate to Pac-Man index with query params
(function(){
  const previewP1 = document.getElementById('preview-p1');
  const previewP2 = document.getElementById('preview-p2');
  const ctxP1 = previewP1.getContext('2d');
  const ctxP2 = previewP2.getContext('2d');

  const ACCESSORY_DEFAULTS = {
    tieColor: '#ff4d4d',
    hatColor: '#3333ff',
    bowColor: '#ff69b4'
  };

  function sanitizeColor(value, fallback) {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (/^#([0-9a-f]{6})$/i.test(trimmed)) {
      return trimmed.toLowerCase();
    }
    return fallback;
  }

  function lightenHex(color, amount = 0.35) {
    if (!/^#([0-9a-f]{6})$/i.test(color)) return color;
    const num = parseInt(color.slice(1), 16);
    let r = (num >> 16) & 255;
    let g = (num >> 8) & 255;
    let b = num & 255;
    r = Math.min(255, Math.round(r + (255 - r) * amount));
    g = Math.min(255, Math.round(g + (255 - g) * amount));
    b = Math.min(255, Math.round(b + (255 - b) * amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
  
  const p2Sidebar = document.getElementById('p2-sidebar');
  const p2PreviewContainer = document.getElementById('p2-preview-container');
  
  let eyeOpen = 1;
  let eyeBlinkActive = false;
  let eyeBlinkClosing = true;
  let eyeNextBlink = Date.now() + 1200 + Math.random()*2000;

  function clear(ctx){ ctx.fillStyle = '#000'; ctx.fillRect(0,0,ctx.canvas.width, ctx.canvas.height); }

  function drawPacmanPreview(ctx, options){
    const {
      skin,
      tie = false,
      tieColor = ACCESSORY_DEFAULTS.tieColor,
      hat = false,
      hatColor = ACCESSORY_DEFAULTS.hatColor,
      bow,
      bowColor = ACCESSORY_DEFAULTS.bowColor
    } = options;
    clear(ctx);
    const cx = ctx.canvas.width / 2;
    const cy = ctx.canvas.height / 2;
    const baseSize = Math.min(ctx.canvas.width, ctx.canvas.height);
    const scale = baseSize / 240;
    const lineScale = Math.max(1, 2 * scale);
    const isMs = skin.startsWith('ms');
    const color = skin === 'mr-blue' ? '#00bfff' : (skin === 'ms-pink' ? '#ff69b4' : '#ffff00');
    const r = 70 * scale;

    // Corpo
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Boca (direita)
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -0.3, 0.3);
    ctx.closePath();
    ctx.fill();

    // Olho com piscar
    const ex = cx + 24 * scale;
    const ey = cy - 32 * scale;
    const scleraW = 10 * scale;
    const scleraH = Math.max(2 * scale, 12 * scale * eyeOpen);
    const pupilW = 4 * scale;
    const pupilH = Math.max(2 * scale, 7 * scale * eyeOpen);
    ctx.fillStyle = '#fff';
    if (ctx.ellipse) {
      ctx.beginPath();
      ctx.ellipse(ex, ey, scleraW, scleraH, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(ex - scleraW, ey - scleraH, scleraW * 2, scleraH * 2);
    }
    ctx.fillStyle = '#000';
    const pupilOffset = 3 * scale;
    if (ctx.ellipse) {
      ctx.beginPath();
      ctx.ellipse(ex + pupilOffset, ey, pupilW, pupilH, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(ex - pupilW + pupilOffset, ey - pupilH, pupilW * 2, pupilH * 2);
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 4 * scale, ey - 4 * scale, 1.8 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelha e cílios
    ctx.strokeStyle = '#000';
    ctx.lineWidth = lineScale;
    ctx.beginPath();
    ctx.moveTo(ex - 14 * scale, ey - scleraH);
    ctx.quadraticCurveTo(ex, ey - scleraH - 6 * scale, ex + 10 * scale, ey - scleraH);
    ctx.stroke();

    ctx.beginPath();
    ctx.lineWidth = Math.max(0.8, 1.2 * scale);
    ctx.moveTo(ex - 8 * scale, ey - scleraH + 6 * scale);
    ctx.lineTo(ex - 12 * scale, ey - scleraH + 2 * scale);
    ctx.moveTo(ex, ey - scleraH);
    ctx.lineTo(ex, ey - scleraH - 5 * scale);
    ctx.moveTo(ex + 8 * scale, ey - scleraH + 6 * scale);
    ctx.lineTo(ex + 12 * scale, ey - scleraH + 2 * scale);
    ctx.stroke();

    // Ms. Pac‑Man: lábios e laço
    if (isMs) {
      const lipColor = '#ff1493';
      const mouthA = 0.30;
      const tipLen = 16 * scale;
      const baseHalf = 9 * scale;
      ctx.fillStyle = lipColor;
      [-1, 1].forEach(s => {
        const ang = s * mouthA;
        const px = cx + Math.cos(ang) * (r - 2 * scale);
        const py = cy + Math.sin(ang) * (r - 2 * scale);
        const vx = Math.cos(ang);
        const vy = Math.sin(ang);
        const pxn = -vy;
        const pyn = vx;
        const p1x = px - vx * tipLen + pxn * baseHalf;
        const p1y = py - vy * tipLen + pyn * baseHalf;
        const p2x = px - vx * tipLen - pxn * baseHalf;
        const p2y = py - vy * tipLen - pyn * baseHalf;
        ctx.beginPath();
        ctx.moveTo(px, py);
        const offset = 8 * scale;
        if (s === 1) {
          const cxm = (p1x + p2x) / 2;
          const cym = (p1y + p2y) / 2 + offset;
          ctx.lineTo(p1x, p1y);
          ctx.quadraticCurveTo(cxm, cym, p2x, p2y);
        } else {
          const cxm = (p1x + p2x) / 2;
          const cym = (p1y + p2y) / 2 - offset;
          ctx.lineTo(p1x, p1y);
          ctx.quadraticCurveTo(cxm, cym, p2x, p2y);
        }
        ctx.closePath();
        ctx.fill();
      });
    }

    const resolvedBow = bow ?? isMs;
    if (resolvedBow) {
      const bowFill = sanitizeColor(bowColor, ACCESSORY_DEFAULTS.bowColor);
      const bowOffset = 12 * scale;
      ctx.fillStyle = bowFill;
      ctx.beginPath();
      ctx.arc(cx, cy - r + bowOffset, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 10 * scale, cy - r + bowOffset);
      ctx.lineTo(cx - 38 * scale, cy - r + bowOffset - 12 * scale);
      ctx.lineTo(cx - 38 * scale, cy - r + bowOffset + 12 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 10 * scale, cy - r + bowOffset);
      ctx.lineTo(cx + 38 * scale, cy - r + bowOffset - 12 * scale);
      ctx.lineTo(cx + 38 * scale, cy - r + bowOffset + 12 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Gravata borboleta
    if (tie) {
      const tieFill = sanitizeColor(tieColor, ACCESSORY_DEFAULTS.tieColor);
      const by = cy + 50 * scale;
      ctx.fillStyle = tieFill;
      ctx.beginPath();
      ctx.arc(cx, by, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 7 * scale, by);
      ctx.lineTo(cx - 38 * scale, by - 12 * scale);
      ctx.lineTo(cx - 38 * scale, by + 12 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 7 * scale, by);
      ctx.lineTo(cx + 38 * scale, by - 12 * scale);
      ctx.lineTo(cx + 38 * scale, by + 12 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Chapéu (boné)
    if (hat) {
      const hatMain = sanitizeColor(hatColor, ACCESSORY_DEFAULTS.hatColor);
      const hatAccent = lightenHex(hatMain, 0.45);
      ctx.fillStyle = hatMain;
      ctx.beginPath();
      ctx.arc(cx, cy - 80 * scale, 40 * scale, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hatAccent;
      ctx.beginPath();
      ctx.arc(cx, cy - 120 * scale, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hatMain;
      ctx.fillRect(cx + 10 * scale, cy - 74 * scale, 70 * scale, 6 * scale);
    }
  }

  function tickBlink(){
    const now = Date.now();
    if (!eyeBlinkActive && now >= eyeNextBlink){
      eyeBlinkActive = true; eyeBlinkClosing = true;
    }
    if (eyeBlinkActive){
      const speed = 0.15;
      if (eyeBlinkClosing){
        eyeOpen = Math.max(0, eyeOpen - speed);
        if (eyeOpen <= 0) eyeBlinkClosing = false;
      } else {
        eyeOpen = Math.min(1, eyeOpen + speed);
        if (eyeOpen >= 1){
          eyeBlinkActive = false;
          eyeNextBlink = now + 1200 + Math.random()*2000;
        }
      }
    }
  }

  // Inputs P1
  const colorSelP1 = document.getElementById('color-select-p1');
  const tieP1 = document.getElementById('tie-p1');
  const tieColorP1 = document.getElementById('tie-color-p1');
  const hatP1 = document.getElementById('hat-p1');
  const hatColorP1 = document.getElementById('hat-color-p1');
  const bowP1 = document.getElementById('bow-p1');
  const bowColorP1 = document.getElementById('bow-color-p1');
  
  // Inputs P2
  const colorSelP2 = document.getElementById('color-select-p2');
  const tieP2 = document.getElementById('tie-p2');
  const tieColorP2 = document.getElementById('tie-color-p2');
  const hatP2 = document.getElementById('hat-p2');
  const hatColorP2 = document.getElementById('hat-color-p2');
  const bowP2 = document.getElementById('bow-p2');
  const bowColorP2 = document.getElementById('bow-color-p2');

  function updateP1(){
    drawPacmanPreview(ctxP1, {
      skin: colorSelP1.value,
      tie: tieP1.checked,
      tieColor: tieColorP1.value,
      hat: hatP1.checked,
      hatColor: hatColorP1.value,
      bow: bowP1.checked,
      bowColor: bowColorP1.value
    });
  }

  function updateP2(){
    drawPacmanPreview(ctxP2, {
      skin: colorSelP2.value,
      tie: tieP2.checked,
      tieColor: tieColorP2.value,
      hat: hatP2.checked,
      hatColor: hatColorP2.value,
      bow: bowP2.checked,
      bowColor: bowColorP2.value
    });
  }

  function syncAccessory(checkbox, select){
    select.disabled = !checkbox.checked;
  }
  
  colorSelP1.addEventListener('change', updateP1);
  tieP1.addEventListener('change', () => { syncAccessory(tieP1, tieColorP1); updateP1(); });
  tieColorP1.addEventListener('change', updateP1);
  hatP1.addEventListener('change', () => { syncAccessory(hatP1, hatColorP1); updateP1(); });
  hatColorP1.addEventListener('change', updateP1);
  bowP1.addEventListener('change', () => { syncAccessory(bowP1, bowColorP1); updateP1(); });
  bowColorP1.addEventListener('change', updateP1);
  
  colorSelP2.addEventListener('change', updateP2);
  tieP2.addEventListener('change', () => { syncAccessory(tieP2, tieColorP2); updateP2(); });
  tieColorP2.addEventListener('change', updateP2);
  hatP2.addEventListener('change', () => { syncAccessory(hatP2, hatColorP2); updateP2(); });
  hatColorP2.addEventListener('change', updateP2);
  bowP2.addEventListener('change', () => { syncAccessory(bowP2, bowColorP2); updateP2(); });
  bowColorP2.addEventListener('change', updateP2);

  syncAccessory(tieP1, tieColorP1);
  syncAccessory(hatP1, hatColorP1);
  syncAccessory(bowP1, bowColorP1);
  syncAccessory(tieP2, tieColorP2);
  syncAccessory(hatP2, hatColorP2);
  syncAccessory(bowP2, bowColorP2);
  
  function loop(){
    tickBlink();
    updateP1();
    if (p2PreviewContainer.style.display !== 'none') {
      updateP2();
    }
    requestAnimationFrame(loop);
  }
  loop();

  // Controle de instância única do jogo entre abas
  const LOCK_KEY = 'pacmanActive';
  const ACTIVE_TTL = 8000; // ms; se não houver batimento neste período, consideramos inativo
  function readLock(){ try { return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch(_) { return null; } }
  function isGameActive(){
    const cur = readLock();
    if (!cur || !cur.lastBeat) return false;
    return (Date.now() - cur.lastBeat) < ACTIVE_TTL;
  }
  function goToGame(mode, record){
    // Bloquear se já existir jogo ativo em outra aba
    if (isGameActive()) {
      alert('Já existe uma partida em andamento em outra aba. Feche a outra aba do jogo para iniciar uma nova.');
      return;
    }
    
    // Preparar parâmetros
    const params = new URLSearchParams();
    params.set('mode', mode);
    params.set('record', record || 'none');
    params.set('skin', colorSelP1.value);
    params.set('tie', tieP1.checked ? '1' : '0');
    params.set('hat', hatP1.checked ? '1' : '0');
    params.set('bow', bowP1.checked ? '1' : '0');
    if (tieP1.checked) params.set('tieColor', tieColorP1.value);
    if (hatP1.checked) params.set('hatColor', hatColorP1.value);
    if (bowP1.checked) params.set('bowColor', bowColorP1.value);
    
    // Se modo local, adicionar parâmetros do jogador 2
    if (mode === 'local') {
      params.set('skin2', colorSelP2.value);
      params.set('tie2', tieP2.checked ? '1' : '0');
      params.set('hat2', hatP2.checked ? '1' : '0');
      params.set('bow2', bowP2.checked ? '1' : '0');
      if (tieP2.checked) params.set('tieColor2', tieColorP2.value);
      if (hatP2.checked) params.set('hatColor2', hatColorP2.value);
      if (bowP2.checked) params.set('bowColor2', bowColorP2.value);
    }
    
  window.location.href = `index.html?${params.toString()}`;
  }

  const startMenu = document.getElementById('start-menu-home');
  const menuTitle = document.getElementById('menu-title');
  const btnCpu = document.getElementById('play-cpu');
  const btnLocal = document.getElementById('play-local');
  const btnOnline = document.getElementById('play-online');
  const btnCancel = document.getElementById('opt-cancel');
  const btnStart = document.getElementById('opt-start');

  let selectedMode = 'cpu'; // cpu, local, online

  btnCpu.addEventListener('click', ()=>{ 
    selectedMode = 'cpu';
    menuTitle.textContent = '1 Jogador vs CPU';
    startMenu.style.display = 'flex'; 
  });
  
  btnLocal.addEventListener('click', ()=>{ 
    selectedMode = 'local';
    menuTitle.textContent = '2 Jogadores (mesmo PC)';
    // Mostrar sidebar e preview do jogador 2
    p2Sidebar.style.display = 'block';
    p2PreviewContainer.style.display = 'block';
    startMenu.style.display = 'flex'; 
  });
  
  btnOnline.addEventListener('click', ()=>{
    selectedMode = 'online';
    menuTitle.textContent = 'Modo Online';
    startMenu.style.display = 'flex';
  });
  
  btnCancel.addEventListener('click', ()=>{ startMenu.style.display = 'none'; });
  
  btnStart.addEventListener('click', ()=>{ 
    startMenu.style.display='none'; 
    goToGame(selectedMode,'none'); 
  });
})();
