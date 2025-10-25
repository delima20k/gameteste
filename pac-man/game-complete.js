// ========================================
// PAC-MAN GAME - VERSÃO COMPLETA
// ========================================

// Configurações do jogo
const TILE_SIZE = 35; // Aumentado de 25 para 35
const SPACING = 87; // Aumentado de 67 para 87
const CANVAS_WIDTH = 2000; // Aumentado de 1600 para 2000
const CANVAS_HEIGHT = 2100; // Aumentado de 1633 para 2100

// Elementos do labirinto
const WALL = 1;
const PELLET = 2;
const POWER_PELLET = 3;
const EMPTY = 0;
const GHOST_DOOR = 4;
const FRUIT = 5;
const EXTRA_LIFE_FRUIT = 6;

// Direções de movimento
const DIRECTIONS = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

// Estados do jogo
const GAME_STATES = {
    PLAYING: 'playing',
    GAME_OVER: 'game_over',
    PAUSED: 'paused',
    VICTORY: 'victory'
};

// Canvas e contexto
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Variáveis globais do jogo
let gameState = GAME_STATES.PLAYING;
let score = 0;
let lives = 3;
let level = 1;
let pelletsRemaining = 0;
let gameSpeed = 150;
let fruitTimer = 0;
let fruitActive = false;
// Posição da fruta em um tile de corredor (abaixo da porta dos fantasmas)
let fruitPosition = { x: 10, y: 9 };
let currentFruitType = FRUIT;
// Contadores de pellets e controle de fruta
let pelletTotal = 0;
let pelletsEaten = 0;
let fruitsSpawnedThisLevel = 0; // no máximo 2 por nível
let secondFruitTriggerRemaining = 7; // definido por nível: 5 ou 7 ou 3
// Extra life por frutas comidas (ciclo 10 -> 8 -> 6 -> 10 ...)
let totalFruitsEaten = 0;
const extraLifeCycle = [10, 8, 6];
let extraLifeIdx = 0; // índice no ciclo
let nextExtraLifeAt = extraLifeCycle[0]; // frutas totais necessárias para próxima vida
// Sequência de pontos ao comer fantasmas no mesmo energizer
let ghostEatStreak = 0;

// Timers e animações
let gameTimer = 0;
let mouthTimer = 0;
let deathAnimationTimer = 0;
let powerPelletMode = false;
let powerPelletTimer = 0;
let powerPelletDuration = 5000; // 5 segundos de poder
let powerPelletAnimationTimer = 0;
let powerPelletEndAt = 0; // timestamp ms quando o poder termina

// Áudio
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const sounds = {};
// Expor um destino de media stream para permitir gravar o áudio do jogo
// O index.html vai coletar esta trilha de áudio e anexar ao MediaRecorder
try {
    window.__gameAudioDest = audioContext.createMediaStreamDestination();
} catch (_) {
    window.__gameAudioDest = null;
}
// Loop de música durante o modo power (frightened)
let frightLoopInterval = null;
let frightLoopBeat = 0;
function startFrightenedLoop() {
    if (frightLoopInterval) return; // já tocando
    frightLoopBeat = 0;
    // Padrão simples alternando tons baixos (aproximação do arcade)
    // Duração curta para ficar contínuo; volume controlado em createOscillatorSound
    frightLoopInterval = setInterval(() => {
        const seq = [420, 360, 420, 330];
        const f = seq[frightLoopBeat % seq.length];
        createOscillatorSound(f, 0.09, 'square');
        frightLoopBeat++;
    }, 160);
}
function stopFrightenedLoop() {
    if (frightLoopInterval) {
        clearInterval(frightLoopInterval);
        frightLoopInterval = null;
    }
}

// Sirene normal removida para manter apenas sons de comer e de poder
function startNormalSiren() {}
function stopNormalSiren() {}

// Temas de cores por nível
const levelThemes = [
    { background: '#000000', wall: '#0000ff' },
    { background: '#001018', wall: '#2e6aff' },
    { background: '#0a0010', wall: '#9a00ff' },
    { background: '#001000', wall: '#00b35c' },
    { background: '#120a00', wall: '#ff8a00' },
];
function themeForLevel(lvl) {
    return levelThemes[(lvl - 1) % levelThemes.length];
}

// Labirinto clássico do Pac-Man
const maze = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
    [1,3,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,3,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,1,2,1],
    [1,2,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,2,1],
    [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
    [0,0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0,0],
    [1,1,1,1,1,2,1,0,1,1,4,1,1,0,1,2,1,1,1,1,1],
    [0,0,0,0,0,2,0,0,1,0,0,0,1,0,0,2,0,0,0,0,0],
    [1,1,1,1,1,2,1,0,1,0,0,0,1,0,1,2,1,1,1,1,1],
    [0,0,0,0,1,2,1,0,1,1,1,1,1,0,1,2,1,0,0,0,0],
    [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,2,1],
    [1,3,2,2,1,2,2,2,2,2,2,2,2,2,2,2,1,2,2,3,1],
    [1,1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1,1],
    [1,2,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,2,1],
    [1,2,1,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

// Cores
const colors = {
    wall: '#0000ff',
    pellet: '#ffff00',
    powerPellet: '#ffff00',
    background: '#000000',
    ghostDoor: '#ff69b4',
    pacman: '#ffff00',
    fruit: '#ff0000',
    extraLifeFruit: '#00ff00',
    ghost: {
        red: '#ff0000',
        pink: '#ffb8ff',
        cyan: '#00ffff',
        orange: '#ffb852',
        scared: '#0000ff',
        flash: '#ffffff'
    }
};

// Frutas clássicas do Pac-Man
const classicFruits = [
    { name: 'Cereja', points: 100, color: '#ff0000', symbol: '🍒' },
    { name: 'Morango', points: 300, color: '#ff1493', symbol: '🍓' },
    { name: 'Pêssego', points: 500, color: '#ffb347', symbol: '🍑' },
    { name: 'Maçã', points: 700, color: '#ff0000', symbol: '🍎' },
    { name: 'Uva', points: 1000, color: '#8b008b', symbol: '🍇' },
    { name: 'Galaxian', points: 2000, color: '#00ffff', symbol: '👾' },
    { name: 'Sino', points: 3000, color: '#ffd700', symbol: '🔔' },
    { name: 'Chave', points: 5000, color: '#ffd700', symbol: '🗝️' }
];

// ========================================
// CLASSE PAC-MAN
// ========================================
class Pacman {
    constructor(playerNum = 1) {
        this.playerNum = playerNum;
        this.x = playerNum === 1 ? 10 : 12; // Posições iniciais diferentes
        this.y = playerNum === 1 ? 15 : 15;
        this.direction = DIRECTIONS.RIGHT;
        this.nextDirection = DIRECTIONS.RIGHT;
        this.mouthAngle = 0;
        this.mouthSpeed = 0.16;
        this.isDying = false;
        this.deathAnimation = 0;
        this.invulnerableUntil = 0; // ms timestamp para invulnerabilidade pós-respawn
        // Estado do olho com efeito de piscar
        this.eyeOpen = 1; // 1 = aberto, 0 = fechado
        this.eyeBlinkActive = false;
        this.eyeBlinkClosing = true;
        this.eyeNextBlink = Date.now() + 1500 + Math.random() * 2500; // entre 1.5s e 4s
    }

    update() {
        if (this.isDying) {
            this.deathAnimation += 0.1;
            return;
        }

        // Atualizar animação da boca
        this.mouthAngle += this.mouthSpeed;
        if (this.mouthAngle > Math.PI / 6 || this.mouthAngle < 0) {
            this.mouthSpeed = -this.mouthSpeed;
        }

        // Atualizar piscar do olho (abrindo/fechando)
        const now = Date.now();
        if (!this.eyeBlinkActive && now >= this.eyeNextBlink) {
            this.eyeBlinkActive = true;
            this.eyeBlinkClosing = true;
        }
        if (this.eyeBlinkActive) {
            const speed = 0.25; // quanto fecha/abre por update
            if (this.eyeBlinkClosing) {
                this.eyeOpen = Math.max(0, this.eyeOpen - speed);
                if (this.eyeOpen <= 0) this.eyeBlinkClosing = false;
            } else {
                this.eyeOpen = Math.min(1, this.eyeOpen + speed);
                if (this.eyeOpen >= 1) {
                    this.eyeBlinkActive = false;
                    this.eyeNextBlink = now + 1500 + Math.random() * 2500;
                }
            }
        }

        // Verificar se pode mudar de direção
        if (this.canMove(this.nextDirection)) {
            this.direction = this.nextDirection;
        }

        // Mover se possível
        if (this.canMove(this.direction)) {
            this.x += this.direction.x;
            this.y += this.direction.y;

            // Túnel nas laterais
            if (this.x < 0) this.x = maze[0].length - 1;
            if (this.x >= maze[0].length) this.x = 0;

            // Comer pellet
            this.eatPellet();
        }
    }

    canMove(direction) {
        const newX = this.x + direction.x;
        const newY = this.y + direction.y;

        // Verificar limites
        if (newY < 0 || newY >= maze.length) return false;
        if (newX < 0 || newX >= maze[0].length) return true; // Túnel

        // Verificar parede
        return maze[newY][newX] !== WALL;
    }

    eatPellet() {
        const currentTile = maze[this.y][this.x];
        
        if (currentTile === PELLET) {
            maze[this.y][this.x] = EMPTY;
            score += 10;
            pelletsRemaining--;
            pelletsEaten++;
            playSound('chomp');
            
            if (pelletsRemaining === 0) {
                gameState = GAME_STATES.VICTORY;
                const overlay = document.getElementById('level-complete');
                const text = document.getElementById('level-complete-text');
                if (overlay && text) {
                    text.textContent = `NÍVEL ${level} CONCLUÍDO!`;
                    overlay.style.display = 'flex';
                }
                return;
            }
        } else if (currentTile === POWER_PELLET) {
            maze[this.y][this.x] = EMPTY;
            score += 50;
            pelletsRemaining--;
            pelletsEaten++;
            activatePowerMode();
            playSound('powerPellet');
            ghostEatStreak = 0; // reset sequência de fantasmas por energizer
        }
        // Comer fruta: usar posição e flag, sem depender do tile do labirinto
        else if (fruitActive && this.x === fruitPosition.x && this.y === fruitPosition.y) {
            if (currentFruitType === FRUIT) {
                const currentFruit = getCurrentFruit();
                score += currentFruit.points;
                fruitActive = false;
                // Som de fruta removido
                showFruitScore(currentFruit.points);
                handleFruitEatenForExtraLife();
            } else if (currentFruitType === EXTRA_LIFE_FRUIT) {
                lives++;
                score += 10000;
                fruitActive = false;
                // Som de vida extra removido
                showFruitScore('1UP');
                handleFruitEatenForExtraLife();
            }
        }
    }

    draw() {
        const x = this.x * SPACING + SPACING/2;
        const y = this.y * SPACING + SPACING/2;

        if (this.isDying) {
            this.drawDeathAnimation(x, y);
        } else {
            this.drawNormal(x, y);
        }
    }

    drawNormal(x, y) {
        const r = 35; // 40% maior que 25 = 35
        // Cor do corpo por skin (usa playerNum para pegar skin correto)
        const playerKey = this.playerNum === 1 ? 'p1' : 'p2';
        const playerConfig = selectedPlayers?.[playerKey] || {};
        const skin = playerConfig.skin || (this.playerNum === 1 ? 'mr-yellow' : 'ms-pink');
        const isMs = skin === 'ms-yellow' || skin === 'ms-pink';
        const tieEnabled = !!playerConfig.tie;
        const hatEnabled = !!playerConfig.hat;
        const bowEnabled = playerConfig.bow !== undefined ? !!playerConfig.bow : isMs;
        const tieColor = sanitizeColor(playerConfig.tieColor || ACCESSORY_DEFAULTS.tieColor, ACCESSORY_DEFAULTS.tieColor);
        const hatColor = sanitizeColor(playerConfig.hatColor || ACCESSORY_DEFAULTS.hatColor, ACCESSORY_DEFAULTS.hatColor);
        const bowColor = sanitizeColor(playerConfig.bowColor || ACCESSORY_DEFAULTS.bowColor, ACCESSORY_DEFAULTS.bowColor);
        const hatAccent = lightenHex(hatColor, 0.45);
        const bodyColor = skin === 'mr-blue' ? '#00bfff' : (skin === 'ms-pink' ? '#ff69b4' : '#ffff00');
        ctx.fillStyle = bodyColor;
        ctx.beginPath();

        // Calcular ângulo da boca baseado na direção
        let startAngle = this.mouthAngle;
        let endAngle = Math.PI * 2 - this.mouthAngle;
        let baseAngle = 0; // direção da boca
        if (this.direction === DIRECTIONS.RIGHT) {
            startAngle = this.mouthAngle;
            endAngle = Math.PI * 2 - this.mouthAngle;
            baseAngle = 0;
        } else if (this.direction === DIRECTIONS.LEFT) {
            startAngle = Math.PI + this.mouthAngle;
            endAngle = Math.PI - this.mouthAngle;
            baseAngle = Math.PI;
        } else if (this.direction === DIRECTIONS.UP) {
            startAngle = Math.PI * 1.5 + this.mouthAngle;
            endAngle = Math.PI * 1.5 - this.mouthAngle;
            baseAngle = -Math.PI / 2;
        } else if (this.direction === DIRECTIONS.DOWN) {
            startAngle = Math.PI * 0.5 + this.mouthAngle;
            endAngle = Math.PI * 0.5 - this.mouthAngle;
            baseAngle = Math.PI / 2;
        }

        ctx.arc(x, y, r, startAngle, endAngle);
        ctx.lineTo(x, y);
        ctx.fill();

        // Brilho
        ctx.fillStyle = '#ffff99';
        ctx.beginPath();
        ctx.arc(x - 7, y - 7, 7, 0, Math.PI * 2); // 40% maior
        ctx.fill();

        // Olho: esclera branca + pupila preta + brilho, com piscar variando altura. Cílio e sobrancelha acima.
        {
            let ex = x, ey = y - r * 0.6;
            let rot = 0;
            if (this.direction === DIRECTIONS.RIGHT) { ex = x + r * 0.35; rot = 0; }
            else if (this.direction === DIRECTIONS.LEFT) { ex = x - r * 0.35; rot = Math.PI; }
            else if (this.direction === DIRECTIONS.UP) { ey = y - r * 0.65; rot = -Math.PI/2; }
            else if (this.direction === DIRECTIONS.DOWN) { ey = y - r * 0.55; rot = Math.PI/2; }

            const scleraW = 5.18; // 40% maior
            const scleraH = Math.max(2.34, 6.54 * this.eyeOpen); // 40% maior
            const pupilW = 2.34; // 40% maior
            const pupilH = Math.max(2.34, 3.74 * this.eyeOpen); // 40% maior

            // Sclera (branca)
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(0);
            if (ctx.ellipse) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(0, 0, scleraW, scleraH, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-scleraW, -scleraH, scleraW * 2, scleraH * 2);
            }
            // Pupila (preta)
            ctx.fillStyle = '#000000';
            if (ctx.ellipse) {
                ctx.beginPath();
                ctx.ellipse(0.6, 0, pupilW, pupilH, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillRect(-pupilW + 0.6, -pupilH, pupilW * 2, pupilH * 2);
            }
            // Brilho (bolinha branca menor dentro da branca: highlight na pupila)
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(2.8, -1.4, 1.16, 0, Math.PI * 2); // 40% maior
            ctx.fill();
            ctx.restore();

            // Cílio e sobrancelha: traços acima do olho, orientados à direção
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(rot);
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2.8; // 40% maior
            // sobrancelha curva (meia lua), ainda menor
            ctx.beginPath();
            ctx.lineWidth = 2.1; // 40% maior
            const browY = 9.34 - (1 - this.eyeOpen) * 4.67; // 40% maior
            ctx.moveTo(-7, browY); // 40% maior
            ctx.quadraticCurveTo(0, browY - 4.67, 7, browY); // 40% maior
            ctx.stroke();
            // 3 cílios inclinados (menores; o do meio mais alto e +5px acima)
            ctx.beginPath();
            ctx.lineWidth = 1.64; // 40% maior
            // esquerdo (mais curto)
            ctx.moveTo(-4.67, 13.54); // 40% maior
            ctx.lineTo(-6.54, 11.44); // 40% maior
            // meio (mais alto)
            ctx.moveTo(0, 0.46); // 40% maior
            ctx.lineTo(0, -3.26); // 40% maior
            // direito (mais curto)
            ctx.moveTo(4.67, 13.54); // 40% maior
            ctx.lineTo(6.54, 11.44); // 40% maior
            ctx.stroke();
            ctx.restore();
        }

        // Ms. Pac‑Man: batom nas duas pontas da boca e laço no topo
        if (isMs) {
            const lipColor = '#ff1493';
            const tipLen = 5; // mais volume
            const baseHalf = 3;
            ctx.fillStyle = lipColor;
            const mouthA = this.mouthAngle; // abertura atual
            // pontas em baseAngle ± mouthA
            for (const s of [-1, 1]) {
                const ang = baseAngle + s * mouthA;
                const px = x + Math.cos(ang) * (r - 1);
                const py = y + Math.sin(ang) * (r - 1);
                const vx = Math.cos(ang), vy = Math.sin(ang);
                const pxn = -vy, pyn = vx;
                const p1x = px - vx * tipLen + pxn * baseHalf;
                const p1y = py - vy * tipLen + pyn * baseHalf;
                const p2x = px - vx * tipLen - pxn * baseHalf;
                const p2y = py - vy * tipLen - pyn * baseHalf;
                // Lábio superior (s=+1) e inferior (s=-1) com ponta oposta arredondada
                ctx.beginPath();
                ctx.moveTo(px, py);
                if (s === 1) {
                    // superior: arredondar a ponta de baixo (mais arredondado)
                    ctx.lineTo(p1x, p1y);
                    const cxm = (p1x + p2x) / 2;
                    const cym = (p1y + p2y) / 2 + 5.0;
                    ctx.quadraticCurveTo(cxm, cym, p2x, p2y);
                } else {
                    // inferior: arredondar a ponta de cima (mais arredondado)
                    ctx.lineTo(p1x, p1y);
                    const cxm = (p1x + p2x) / 2;
                    const cym = (p1y + p2y) / 2 - 5.0;
                    ctx.quadraticCurveTo(cxm, cym, p2x, p2y);
                }
                ctx.closePath();
                ctx.fill();
            }
        }

        // Gravata borboleta opcional
        if (tieEnabled) {
            ctx.fillStyle = tieColor;
            const by = y + r - 4.67; // 40% maior
            // nó central
            ctx.beginPath();
            ctx.arc(x, by, 5.14, 0, Math.PI * 2); // 40% maior
            ctx.fill();
            // asas
            ctx.beginPath();
            ctx.moveTo(x - 5.14, by); // 40% maior
            ctx.lineTo(x - 21, by - 7); // 40% maior
            ctx.lineTo(x - 21, by + 7); // 40% maior
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 5.14, by); // 40% maior
            ctx.lineTo(x + 21, by - 7); // 40% maior
            ctx.lineTo(x + 21, by + 7); // 40% maior
            ctx.closePath();
            ctx.fill();
        }

        // Chapéu opcional (formato boné: topo arredondado + aba fina)
        if (hatEnabled) {
            ctx.fillStyle = hatColor;
            // topo arredondado (semicírculo acima da cabeça) - mais baixo, próximo da cabeça
            ctx.beginPath();
            ctx.arc(x, y - r + 14, 21, Math.PI, 0); // 40% maior
            ctx.closePath();
            ctx.fill();

            // ponto vermelho no topo do boné
            ctx.fillStyle = hatAccent;
            ctx.beginPath();
            ctx.arc(x, (y - r + 14) - 21, 4.67, 0, Math.PI * 2); // 40% maior
            ctx.fill();
            ctx.fillStyle = hatColor;

            // aba fina orientada para a direção atual
            const angle = this.direction === DIRECTIONS.RIGHT ? 0 :
                           this.direction === DIRECTIONS.LEFT  ? Math.PI :
                           this.direction === DIRECTIONS.UP    ? -Math.PI/2 :
                                                                  Math.PI/2;
            ctx.save();
            ctx.translate(x, y);
            ctx.translate(0, -r + 19.84); // 40% maior
            ctx.rotate(angle);
            // retângulo fino projetando para a frente
            ctx.fillRect(4.67, -3.5, 37.34, 7); // 40% maior
            ctx.restore();
        }

        if (bowEnabled) {
            const by = y - r + 3; // levemente acima
            ctx.fillStyle = bowColor;
            // nó central
            ctx.beginPath();
            ctx.arc(x, by, 2.5, 0, Math.PI * 2);
            ctx.fill();
            // asas esquerda/direita
            ctx.beginPath();
            ctx.moveTo(x - 3, by);
            ctx.lineTo(x - 12, by - 4);
            ctx.lineTo(x - 12, by + 4);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 3, by);
            ctx.lineTo(x + 12, by - 4);
            ctx.lineTo(x + 12, by + 4);
            ctx.closePath();
            ctx.fill();
        }
    }

    drawDeathAnimation(x, y) {
        const skin = selectedPlayers?.p1?.skin || 'mr-yellow';
        const bodyColor = skin === 'mr-blue' ? '#00bfff' : (skin === 'ms-pink' ? '#ff69b4' : '#ffff00');
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        
        const maxAngle = Math.PI * this.deathAnimation;
        ctx.arc(x, y, 15, 0, Math.min(maxAngle, Math.PI * 2));
        ctx.lineTo(x, y);
        ctx.fill();

        if (this.deathAnimation >= 2) {
            this.respawn();
        }
    }

    die() {
        if (this.isDying) return; // já morrendo, ignora
        this.isDying = true;
        this.deathAnimation = 0;
        // Som de morte do Pac-Man
        playSound('death');
        // Deixar o jogo mais lento temporariamente enquanto morre
        gameSpeed = Math.min(gameSpeed + 120, 400);
        // interromper música de frightened
        stopFrightenedLoop();
        // interromper sirene normal
        stopNormalSiren();
    }

    respawn() {
        this.isDying = false;
        this.deathAnimation = 0;
        this.x = 10;
        this.y = 15;
        this.direction = DIRECTIONS.RIGHT;
        this.nextDirection = DIRECTIONS.RIGHT;
        lives--;
        // Janela curta de invulnerabilidade após renascer
        this.invulnerableUntil = Date.now() + 1500; // 1.5s
        
        if (lives <= 0) {
            gameState = GAME_STATES.GAME_OVER;
        }
        // Restaurar velocidade base do nível após respawn
        gameSpeed = Math.max(100, 150 - (level - 1) * 10);
    // Não retomar sirene: mantendo apenas sons de comer e de poder
    }

    setDirection(direction) {
        this.nextDirection = direction;
    }
}

// ========================================
// CLASSE FANTASMA
// ========================================
class Ghost {
    constructor(x, y, color, personality) {
        this.startX = x;
        this.startY = y;
        this.x = x;
        this.y = y;
        this.color = color;
        this.personality = personality;
        this.direction = DIRECTIONS.UP;
        this.mode = 'scatter'; // scatter, chase, scared, dead
        this.modeTimer = 0;
        this.animationFrame = 0;
        this.moveDelay = 2; // Fantasma só anda a cada 2 updates
        this.moveCounter = 0;
        this.prevMode = 'scatter';
        this.frightenedUntil = 0; // timestamp ms até quando fica frightened
    }

    update() {
        // Se o Pac-Man está morrendo, pausar comportamento do fantasma
        if (pacman && pacman.isDying) {
            return;
        }
        this.animationFrame += 0.2;
        this.modeTimer++;

        // Alternar entre modos (não durante frightened ou quando morto)
        if (this.mode === 'scared') {
            if (Date.now() >= this.frightenedUntil) {
                // fim do frightened deste fantasma: retorna ao modo anterior
                this.mode = this.prevMode || 'chase';
                this.frightenedUntil = 0;
            }
        } else if (!powerPelletMode && this.mode !== 'dead') {
            if (this.modeTimer > 600) {
                this.mode = this.mode === 'scatter' ? 'chase' : 'scatter';
                this.modeTimer = 0;
            }
        }

        // Movimento: só anda a cada N updates
        this.moveCounter++;
        if (this.moveCounter >= this.moveDelay) {
            this.move();
            this.moveCounter = 0;
        }

        // Verificar colisão com Pac-Man a cada update (não apenas quando o fantasma se move)
        if (pacman) {
            const invul = pacman.invulnerableUntil && Date.now() < pacman.invulnerableUntil;
            if (!pacman.isDying && !invul && this.x === pacman.x && this.y === pacman.y) {
                if (this.mode === 'scared') {
                    // Fantasma morre e vira "olhos"; pontuação por sequência
                    this.die();
                    const ghostPoints = [200, 400, 800, 1600];
                    const pts = ghostPoints[Math.min(ghostEatStreak, ghostPoints.length - 1)];
                    score += pts;
                    ghostEatStreak = Math.min(ghostEatStreak + 1, ghostPoints.length);
                    // Som de comer fantasma
                    playSound('eatGhost');
                } else if (this.mode !== 'dead') {
                    pacman.die();
                }
            }
        }
        
        // Verificar colisão com Pac-Man 2
        if (isLocalMultiplayer && pacman2) {
            const invul2 = pacman2.invulnerableUntil && Date.now() < pacman2.invulnerableUntil;
            if (!pacman2.isDying && !invul2 && this.x === pacman2.x && this.y === pacman2.y) {
                if (this.mode === 'scared') {
                    this.die();
                    const ghostPoints = [200, 400, 800, 1600];
                    const pts = ghostPoints[Math.min(ghostEatStreak, ghostPoints.length - 1)];
                    score += pts;
                    ghostEatStreak = Math.min(ghostEatStreak + 1, ghostPoints.length);
                    playSound('eatGhost');
                } else if (this.mode !== 'dead') {
                    pacman2.die();
                }
            }
        }
    }

    move() {
        const possibleDirections = this.getPossibleDirections();
        let targetDirection;

        // Movimento por modo
        if (this.mode === 'scared') {
            // Movimento aleatório e mais lento
            targetDirection = this.getRandomDirection(possibleDirections);
            this.moveDelay = 3; // diminuir velocidade em frightened
        } else if (this.mode === 'chase' || this.mode === 'scatter') {
            targetDirection = this.getChaseDirection();
            this.moveDelay = 2; // velocidade normal
        } else if (this.mode === 'dead') {
            // Usar BFS para garantir rota até a casa, podendo atravessar a porta
            const step = nextStepTowards(this.x, this.y, this.startX, this.startY, true);
            targetDirection = step || this.getHomeDirection();
            this.moveDelay = 1; // voltar mais rápido para a casa
        }

        // Escolher melhor direção disponível
        if (this.mode === 'dead' && targetDirection) {
            // Em modo dead, forçar direção calculada via BFS, ignorando regra de não voltar
            this.direction = targetDirection;
        } else if (targetDirection && possibleDirections.includes(targetDirection)) {
            this.direction = targetDirection;
        } else if (possibleDirections.length > 0) {
            this.direction = possibleDirections[0];
        }

        // Mover (passo curto)
        this.x += this.direction.x;
        this.y += this.direction.y;

        // Túnel
        if (this.x < 0) this.x = maze[0].length - 1;
        if (this.x >= maze[0].length) this.x = 0;

        // Se morto e atingiu a sua casa específica, reviver
        if (this.mode === 'dead' && this.x === this.startX && this.y === this.startY) {
            this.mode = 'scatter';
            this.prevMode = 'scatter';
            this.modeTimer = 0;
        }

        // Verificar colisão com Pac-Man (jogador 1)
        if (this.x === pacman.x && this.y === pacman.y) {
            // Sem colisões se Pac-Man morrendo ou invulnerável
            const invul = pacman.invulnerableUntil && Date.now() < pacman.invulnerableUntil;
            if (!pacman.isDying && !invul) {
                if (this.mode === 'scared') {
                    this.die();
                    // Pontuação sequencial: 200, 400, 800, 1600
                    const ghostPoints = [200, 400, 800, 1600];
                    const pts = ghostPoints[Math.min(ghostEatStreak, ghostPoints.length - 1)];
                    score += pts;
                    ghostEatStreak = Math.min(ghostEatStreak + 1, ghostPoints.length);
                    playSound('eatGhost'); // Som de comer fantasma
                } else if (this.mode !== 'dead') {
                    pacman.die();
                }
            }
        }
        
        // Verificar colisão com Pac-Man 2 (se modo local multiplayer)
        if (isLocalMultiplayer && pacman2 && this.x === pacman2.x && this.y === pacman2.y) {
            const invul2 = pacman2.invulnerableUntil && Date.now() < pacman2.invulnerableUntil;
            if (!pacman2.isDying && !invul2) {
                if (this.mode === 'scared') {
                    this.die();
                    const ghostPoints = [200, 400, 800, 1600];
                    const pts = ghostPoints[Math.min(ghostEatStreak, ghostPoints.length - 1)];
                    score += pts;
                    ghostEatStreak = Math.min(ghostEatStreak + 1, ghostPoints.length);
                    playSound('eatGhost');
                } else if (this.mode !== 'dead') {
                    pacman2.die();
                }
            }
        }
    }

    getPossibleDirections() {
        const directions = [];
        const opposite = this.getOpposite(this.direction);

        for (const dir of Object.values(DIRECTIONS)) {
            if (dir === opposite) continue; // Não voltar
            
            const newX = this.x + dir.x;
            const newY = this.y + dir.y;

            if (newY >= 0 && newY < maze.length) {
                if (newX < 0 || newX >= maze[0].length || maze[newY][newX] !== WALL) {
                    directions.push(dir);
                }
            }
        }

        return directions.length > 0 ? directions : [this.getOpposite(this.direction)];
    }

    getOpposite(direction) {
        if (direction === DIRECTIONS.UP) return DIRECTIONS.DOWN;
        if (direction === DIRECTIONS.DOWN) return DIRECTIONS.UP;
        if (direction === DIRECTIONS.LEFT) return DIRECTIONS.RIGHT;
        if (direction === DIRECTIONS.RIGHT) return DIRECTIONS.LEFT;
    }

    getChaseDirection() {
        // IA simples: perseguir Pac-Man
        const dx = pacman.x - this.x;
        const dy = pacman.y - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT;
        } else {
            return dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP;
        }
    }

    getScatterDirection() {
        // Ir para os cantos
        const corners = {
            red: { x: 0, y: 0 },
            pink: { x: 20, y: 0 },
            cyan: { x: 0, y: 20 },
            orange: { x: 20, y: 20 }
        };

        const target = corners[this.personality] || corners.red;
        const dx = target.x - this.x;
        const dy = target.y - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT;
        } else {
            return dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP;
        }
    }

    getRandomDirection(possibleDirections) {
        return possibleDirections[Math.floor(Math.random() * possibleDirections.length)];
    }

    getHomeDirection() {
        // Cada fantasma retorna ao seu ponto de casa (startX,startY)
        const homeX = this.startX, homeY = this.startY;
        const dx = homeX - this.x;
        const dy = homeY - this.y;

        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT;
        } else {
            return dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP;
        }
    }

    die() {
        this.mode = 'dead';
        this.modeTimer = 0;
    }

    draw() {
        const x = this.x * SPACING + SPACING/2;
        const y = this.y * SPACING + SPACING/2;

        // Modo "dead": desenhar apenas olhos piscando (sem corpo)
        if (this.mode === 'dead') {
            const blink = Math.floor(this.animationFrame * 2) % 2 === 0; // pisca 2Hz
            ctx.save();
            ctx.globalAlpha = blink ? 0.6 : 1;
            // olhos brancos
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x - 14, y - 11.67, 9.34, 0, Math.PI * 2); // 40% maior
            ctx.arc(x + 14, y - 11.67, 9.34, 0, Math.PI * 2); // 40% maior
            ctx.fill();
            // pupilas
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(x - 14 + this.direction.x * 2.34, y - 11.67 + this.direction.y * 2.34, 4.67, 0, Math.PI * 2); // 40% maior
            ctx.arc(x + 14 + this.direction.x * 2.34, y - 11.67 + this.direction.y * 2.34, 4.67, 0, Math.PI * 2); // 40% maior
            ctx.fill();
            ctx.restore();
            return;
        }

        // Modos normais: corpo + olhos
        let ghostColor = colors.ghost[this.color];
        if (this.mode === 'scared') {
            ghostColor = powerPelletTimer < 3000 ?
                (Math.floor(this.animationFrame) % 2 ? colors.ghost.scared : colors.ghost.flash) :
                colors.ghost.scared;
        }

        // Corpo do fantasma
        ctx.fillStyle = ghostColor;
        ctx.beginPath();
        ctx.arc(x, y - 11.67, 28, Math.PI, 0); // 40% maior
        ctx.fillRect(x - 28, y - 11.67, 56, 35); // 40% maior
        
        // Ondulações na base
        const wave = Math.sin(this.animationFrame) * 4.67; // 40% maior
        ctx.moveTo(x - 28, y + 23.33); // 40% maior
        ctx.lineTo(x - 18.67, y + 23.33 + wave); // 40% maior
        ctx.lineTo(x - 9.33, y + 23.33 - wave); // 40% maior
        ctx.lineTo(x, y + 23.33 + wave);
        ctx.lineTo(x + 9.33, y + 23.33 - wave); // 40% maior
        ctx.lineTo(x + 18.67, y + 23.33 + wave); // 40% maior
        ctx.lineTo(x + 28, y + 23.33); // 40% maior
        ctx.lineTo(x + 28, y - 11.67); // 40% maior
        ctx.fill();

        // Olhos
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x - 14, y - 11.67, 7, 0, Math.PI * 2); // 40% maior
        ctx.arc(x + 14, y - 11.67, 7, 0, Math.PI * 2); // 40% maior
        ctx.fill();

        if (this.mode !== 'scared') {
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(x - 14 + this.direction.x * 2.34, y - 11.67 + this.direction.y * 2.34, 3.5, 0, Math.PI * 2); // 40% maior
            ctx.arc(x + 14 + this.direction.x * 2.34, y - 11.67 + this.direction.y * 2.34, 3.5, 0, Math.PI * 2); // 40% maior
            ctx.fill();
        }
    }
}

// ========================================
// SISTEMA DE ÁUDIO
// ========================================
function createOscillatorSound(frequency, duration, type = 'square') {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    // Saída normal (alto-falantes)
    gainNode.connect(audioContext.destination);
    // Saída adicional para gravação (se disponível)
    try { if (window.__gameAudioDest) gainNode.connect(window.__gameAudioDest); } catch (_) {}
    
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    oscillator.type = type;
    
    // Levemente mais baixo para não incomodar
    gainNode.gain.setValueAtTime(0.07, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playSound(soundName) {
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    switch (soundName) {
        case 'chomp':
            createOscillatorSound(800, 0.1);
            break;
        case 'powerPellet':
            // Efeito mais próximo do arcade: duas notas descendentes e um pulso grave
            createOscillatorSound(300, 0.08, 'square');
            setTimeout(() => createOscillatorSound(240, 0.08, 'square'), 60);
            setTimeout(() => createOscillatorSound(180, 0.1, 'square'), 120);
            break;
        case 'death':
            for (let i = 0; i < 10; i++) {
                setTimeout(() => createOscillatorSound(800 - i * 50, 0.1), i * 100);
            }
            break;
        case 'eatGhost':
            // Whoop ascendente rápido, mais próximo do clássico
            createOscillatorSound(440, 0.06, 'square');
            setTimeout(() => createOscillatorSound(520, 0.06, 'square'), 60);
            setTimeout(() => createOscillatorSound(620, 0.08, 'square'), 120);
            break;
        case 'eatFruit':
            for (let i = 0; i < 3; i++) {
                setTimeout(() => createOscillatorSound(600 + i * 200, 0.2), i * 100);
            }
            break;
        case 'extraLife':
            for (let i = 0; i < 8; i++) {
                setTimeout(() => createOscillatorSound(400 + i * 100, 0.1), i * 50);
            }
            break;
        case 'siren':
            createOscillatorSound(200, 0.2, 'sawtooth');
            setTimeout(() => createOscillatorSound(150, 0.2, 'sawtooth'), 200);
            break;
    }
}

// ========================================
// FUNÇÕES DO JOGO
// ========================================
function resizeCanvas() {
    const maxWidth = window.innerWidth * 0.9;
    const maxHeight = window.innerHeight * 0.7;
    
    const scaleX = maxWidth / CANVAS_WIDTH;
    const scaleY = maxHeight / CANVAS_HEIGHT;
    const scale = Math.min(scaleX, scaleY, 1);
    
    canvas.style.width = (CANVAS_WIDTH * scale) + 'px';
    canvas.style.height = (CANVAS_HEIGHT * scale) + 'px';
}

function drawWall(x, y) {
    ctx.fillStyle = colors.wall;
    ctx.fillRect(x, y, SPACING, SPACING);
}

function drawPellet(x, y) {
    ctx.fillStyle = colors.pellet;
    ctx.beginPath();
    ctx.arc(x + SPACING/2, y + SPACING/2, 7, 0, 2 * Math.PI); // 40% maior
    ctx.fill();
}

function drawPowerPellet(x, y) {
    ctx.fillStyle = colors.powerPellet;
    ctx.beginPath();
    ctx.arc(x + SPACING/2, y + SPACING/2, 18.67, 0, 2 * Math.PI); // 40% maior
    ctx.fill();
    
    ctx.shadowColor = colors.powerPellet;
    ctx.shadowBlur = 23.33; // 40% maior
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawGhostDoor(x, y) {
    ctx.fillStyle = colors.ghostDoor;
    ctx.fillRect(x, y + SPACING/2, SPACING, 18.67); // 40% maior
}

function drawFruit(x, y) {
    const currentFruit = getCurrentFruit();
    
    // Desenhar fruta com emoji/símbolo
    ctx.font = '56px Arial'; // 40% maior
    ctx.textAlign = 'center';
    ctx.fillText(currentFruit.symbol, x + SPACING/2, y + SPACING/2 + 18.67); // 40% maior
    
    // Brilho ao redor da fruta
    ctx.shadowColor = currentFruit.color;
    ctx.shadowBlur = 18.67; // 40% maior
    ctx.fillText(currentFruit.symbol, x + SPACING/2, y + SPACING/2 + 18.67);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
}

function drawExtraLifeFruit(x, y) {
    // Fruta de vida extra (coração piscante)
    ctx.font = '56px Arial'; // 40% maior
    ctx.textAlign = 'center';
    
    const pulse = 0.8 + 0.2 * Math.sin(Date.now() / 200);
    ctx.globalAlpha = pulse;
    ctx.fillText('💚', x + SPACING/2, y + SPACING/2 + 18.67); // 40% maior
    ctx.globalAlpha = 1;
    
    ctx.shadowColor = colors.extraLifeFruit;
    ctx.shadowBlur = 10;
    ctx.fillText('💚', x + SPACING/2, y + SPACING/2 + 8);
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
}

function drawMaze() {
    // Aplicar tema de cores baseado no nível atual
    if (typeof themeForLevel === 'function') {
        const th = themeForLevel(level);
        if (th) {
            colors.background = th.background;
            colors.wall = th.wall;
        }
    }
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            const x = col * SPACING;
            const y = row * SPACING;
            
            switch (maze[row][col]) {
                case WALL:
                    drawWall(x, y);
                    break;
                case PELLET:
                    drawPellet(x, y);
                    break;
                case POWER_PELLET:
                    drawPowerPellet(x, y);
                    break;
                case GHOST_DOOR:
                    drawGhostDoor(x, y);
                    break;
            }
        }
    }
    
    // Desenhar fruta se ativa
    if (fruitActive) {
        const x = fruitPosition.x * SPACING;
        const y = fruitPosition.y * SPACING;
        
        if (currentFruitType === FRUIT) {
            drawFruit(x, y);
        } else if (currentFruitType === EXTRA_LIFE_FRUIT) {
            drawExtraLifeFruit(x, y);
        }
    }
}

function animatePowerPellets() {
    powerPelletAnimationTimer += 0.1;
    
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            if (maze[row][col] === POWER_PELLET) {
                const x = col * SPACING;
                const y = row * SPACING;
                
                ctx.fillStyle = colors.background;
                ctx.fillRect(x + SPACING/2 - 12, y + SPACING/2 - 12, 24, 24);
                
                const alpha = 0.5 + 0.5 * Math.sin(powerPelletAnimationTimer * 5);
                ctx.globalAlpha = alpha;
                drawPowerPellet(x, y);
                ctx.globalAlpha = 1;
            }
        }
    }
}

function activatePowerMode() {
    powerPelletMode = true;
    powerPelletTimer = powerPelletDuration;
    powerPelletEndAt = Date.now() + powerPelletDuration;
    
    ghosts.forEach(ghost => {
        if (ghost.mode !== 'dead') {
            ghost.prevMode = ghost.mode;
            ghost.mode = 'scared';
            ghost.modeTimer = 0;
            // duração por nível (pode ser ajustada por tabela); por ora usa powerPelletDuration
            ghost.frightenedUntil = Date.now() + powerPelletDuration;
        }
    });
    // reset sequência global de fantasmas por energizer
    ghostEatStreak = 0;
    // iniciar música de frightened
    startFrightenedLoop();
    // pausar sirene normal
    stopNormalSiren();
}

function updatePowerMode() {
    if (powerPelletMode) {
        const remaining = Math.max(0, (powerPelletEndAt || 0) - Date.now());
        powerPelletTimer = remaining;
        // Encerramento global
        if (remaining <= 0) {
            powerPelletMode = false;
            powerPelletEndAt = 0;
            stopFrightenedLoop();
            // retomar sirene normal
            startNormalSiren();
        }
        // Encerramento individual por tempo
        ghosts.forEach(ghost => {
            if (ghost.mode === 'scared' && Date.now() >= ghost.frightenedUntil) {
                ghost.mode = ghost.prevMode || 'chase';
                ghost.modeTimer = 0;
                ghost.frightenedUntil = 0;
            }
        });
    }
}

function countPellets() {
    let count = 0;
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            if (maze[row][col] === PELLET || maze[row][col] === POWER_PELLET) {
                count++;
            }
        }
    }
    return count;
}

function updateScore() {
    document.getElementById('score').textContent = score;
}

function getCurrentFruit() {
    const fruitIndex = Math.min(level - 1, classicFruits.length - 1);
    return classicFruits[fruitIndex];
}

function spawnFruit() {
    // Regras: 2 frutas por nível
    if (fruitActive) return;
    if (fruitsSpawnedThisLevel >= 2) return;

    // 1ª fruta: após comer mais da metade dos pellets do nível
    const firstTrigger = pelletsEaten > Math.floor(pelletTotal / 2);
    // 2ª fruta: quando restarem N ou menos pellets (N = 5, 7 ou 3 definido no início do nível)
    const secondTrigger = pelletsRemaining <= secondFruitTriggerRemaining;

    const shouldSpawn = (fruitsSpawnedThisLevel === 0 && firstTrigger) ||
                        (fruitsSpawnedThisLevel === 1 && secondTrigger);
    if (!shouldSpawn) return;

    fruitActive = true;
    fruitTimer = 600; // 10 segundos
    fruitPosition = pickRandomCorridorTile();
    // Chance de fruta de vida extra em níveis 10+
    if (level >= 10 && Math.random() < 0.3) {
        currentFruitType = EXTRA_LIFE_FRUIT;
    } else {
        currentFruitType = FRUIT;
    }
    fruitsSpawnedThisLevel++;
}

function updateFruit() {
    if (fruitActive) {
        fruitTimer--;
        if (fruitTimer <= 0) {
            fruitActive = false;
        }
    }
}

let fruitScoreDisplay = null;
let fruitScoreTimer = 0;

function showFruitScore(points) {
    fruitScoreDisplay = points;
    fruitScoreTimer = 120; // 2 segundos
}

function drawFruitScore() {
    if (fruitScoreDisplay && fruitScoreTimer > 0) {
        ctx.fillStyle = '#ffff00';
        ctx.font = '14px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        
        const alpha = fruitScoreTimer / 120;
        ctx.globalAlpha = alpha;
        
        const x = fruitPosition.x * SPACING + SPACING/2;
        const y = fruitPosition.y * SPACING - 10;
        
        ctx.fillText(fruitScoreDisplay.toString(), x, y);
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
        
        fruitScoreTimer--;
        if (fruitScoreTimer <= 0) {
            fruitScoreDisplay = null;
        }
    }
}

function drawUI() {
    // Removido: todos os textos sobrepostos na área do jogo
    if (powerPelletMode) {
        const timeLeft = Math.ceil(powerPelletTimer / 1000);
        ctx.fillStyle = '#ff0000';
        ctx.font = '14px "Press Start 2P", monospace';
        ctx.fillText(`POWER: ${timeLeft}S`, CANVAS_WIDTH - 140, 30);
    }
    if (gameState === GAME_STATES.GAME_OVER) {
        // garantir que o som de poder esteja parado
        stopFrightenedLoop();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.save();
        ctx.font = '32px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff0000';
        if (Math.floor(Date.now() / 500) % 2 === 0) ctx.globalAlpha = 1; else ctx.globalAlpha = 0.2;
        ctx.fillText('GAME OVER', CANVAS_WIDTH/2, CANVAS_HEIGHT/2 - 40);
        ctx.globalAlpha = 1;
        ctx.restore();
        ctx.fillStyle = '#ffff00';
        ctx.font = '16px "Press Start 2P", monospace';
        ctx.fillText(`PONTUACAO FINAL: ${score}`, CANVAS_WIDTH/2, CANVAS_HEIGHT/2);
        ctx.font = '12px "Press Start 2P", monospace';
        ctx.fillText('PRESSIONE R PARA REINICIAR', CANVAS_WIDTH/2, CANVAS_HEIGHT/2 + 40);
        ctx.textAlign = 'left';
    }
    // Tela de vitória removida: níveis avançam automaticamente
}

function updateStatusBar() {
    document.getElementById('vidas').textContent = `VIDAS: ${lives}`;
    document.getElementById('nivel').textContent = `NIVEL: ${level}`;
    const fruit = getCurrentFruit();
    let fruitSymbol = fruit.symbol;
    if (fruitActive && currentFruitType === EXTRA_LIFE_FRUIT) fruitSymbol = '💚';
    document.getElementById('fruta').textContent = `FRUTA: ${fruitSymbol}`;
    const frutasElem = document.getElementById('frutasComidas');
    if (frutasElem) frutasElem.textContent = `FRUTAS: ${totalFruitsEaten}`;
    document.getElementById('pts').textContent = `PTS: ${score}`;
}

// ========================================
// CONTROLES
// ========================================
function handleKeyPress(event) {
    if (gameState === GAME_STATES.PLAYING) {
        // Jogador 1: Setas ou WASD
        switch (event.code) {
            case 'ArrowUp':
            case 'KeyW':
                pacman.setDirection(DIRECTIONS.UP);
                break;
            case 'ArrowDown':
            case 'KeyS':
                pacman.setDirection(DIRECTIONS.DOWN);
                break;
            case 'ArrowLeft':
            case 'KeyA':
                pacman.setDirection(DIRECTIONS.LEFT);
                break;
            case 'ArrowRight':
            case 'KeyD':
                pacman.setDirection(DIRECTIONS.RIGHT);
                break;
            case 'Space':
                gameState = gameState === GAME_STATES.PAUSED ? GAME_STATES.PLAYING : GAME_STATES.PAUSED;
                break;
        }
        
        // Jogador 2: IJKL ou Teclado Numérico (se modo local multiplayer estiver ativo)
        if (isLocalMultiplayer && pacman2) {
            switch (event.code) {
                case 'KeyI':
                case 'Numpad8':
                    pacman2.setDirection(DIRECTIONS.UP);
                    break;
                case 'KeyK':
                case 'Numpad2':
                case 'Numpad5':
                    pacman2.setDirection(DIRECTIONS.DOWN);
                    break;
                case 'KeyJ':
                case 'Numpad4':
                    pacman2.setDirection(DIRECTIONS.LEFT);
                    break;
                case 'KeyL':
                case 'Numpad6':
                    pacman2.setDirection(DIRECTIONS.RIGHT);
                    break;
            }
        }
    }
    
    if (event.code === 'KeyR') {
        if (gameState === GAME_STATES.GAME_OVER) {
            restartGame();
        }
    }
}

function restartGame() {
    gameState = GAME_STATES.PLAYING;
    score = 0;
    lives = 3;
    level = 1;
    powerPelletMode = false;
    powerPelletTimer = 0;
    stopFrightenedLoop();
    stopNormalSiren();
    fruitActive = false;
    fruitTimer = 0;
    fruitScoreDisplay = null;
    fruitScoreTimer = 0;
    // Reset fruit/life tracking
    totalFruitsEaten = 0;
    extraLifeIdx = 0;
    nextExtraLifeAt = extraLifeCycle[0];
    fruitsSpawnedThisLevel = 0;
    secondFruitTriggerRemaining = [5,7,3][Math.floor(Math.random()*3)];
    pelletsEaten = 0;
    
    // Reinicializar labirinto
    initializeMaze();
    
    // Reinicializar personagens
    pacman = new Pacman(1);
    if (isLocalMultiplayer) {
        pacman2 = new Pacman(2);
    }
    ghosts = [
        new Ghost(10, 9, 'red', 'red'),
        new Ghost(9, 9, 'pink', 'pink'),
        new Ghost(10, 10, 'cyan', 'cyan'),
        new Ghost(11, 9, 'orange', 'orange')
    ];
    
    pelletsRemaining = countPellets();
    pelletTotal = pelletsRemaining;
    // Não iniciar sirene normal: mantendo apenas sons de comer e de poder
}

function nextLevel() {
    level++;
    gameSpeed = Math.max(100, gameSpeed - 10);
    gameState = GAME_STATES.PLAYING;
    powerPelletMode = false;
    powerPelletTimer = 0;
    stopFrightenedLoop();
    stopNormalSiren();
    fruitActive = false;
    fruitTimer = 0;
    fruitScoreDisplay = null;
    fruitScoreTimer = 0;
    pelletsEaten = 0;
    ghostEatStreak = 0;
    fruitsSpawnedThisLevel = 0;
    secondFruitTriggerRemaining = [5,7,3][Math.floor(Math.random()*3)];
    
    // Reinicializar labirinto
    initializeMaze();
    
    // Reinicializar posições
    pacman = new Pacman();
    ghosts.forEach(ghost => {
        ghost.x = ghost.startX;
        ghost.y = ghost.startY;
        ghost.mode = 'scatter';
        ghost.modeTimer = 0;
    });
    
    pelletsRemaining = countPellets();
    pelletTotal = pelletsRemaining;
    // Não iniciar sirene normal: mantendo apenas sons de comer e de poder
}

function handleFruitEatenForExtraLife() {
    totalFruitsEaten++;
    if (totalFruitsEaten >= nextExtraLifeAt) {
        lives++;
    // Som de vida extra removido
        // preparar próximo limiar cumulativo
        extraLifeIdx = (extraLifeIdx + 1) % extraLifeCycle.length;
        nextExtraLifeAt += extraLifeCycle[extraLifeIdx];
    }
}

function isWalkableTile(x, y) {
    if (y < 0 || y >= maze.length || x < 0 || x >= maze[0].length) return false;
    const t = maze[y][x];
    return t !== WALL && t !== GHOST_DOOR;
}

function pickRandomCorridorTile() {
    // Escolhe um tile de corredor válido onde Pac-Man e fantasmas se movem
    const candidates = [];
    for (let y = 0; y < maze.length; y++) {
        for (let x = 0; x < maze[0].length; x++) {
            if (isWalkableTile(x, y)) {
                candidates.push({x, y});
            }
        }
    }
    if (candidates.length === 0) return { x: 10, y: 9 };
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// BFS para obter o próximo passo em direção a um alvo; permite porta opcionalmente
function nextStepTowards(sx, sy, tx, ty, allowDoor = false) {
    const q = [{ x: sx, y: sy, path: [] }];
    const seen = new Set([`${sx},${sy}`]);
    while (q.length) {
        const cur = q.shift();
        if (cur.x === tx && cur.y === ty) {
            return cur.path[0] || { x: 0, y: 0 };
        }
        const dirs = [DIRECTIONS.UP, DIRECTIONS.DOWN, DIRECTIONS.LEFT, DIRECTIONS.RIGHT];
        for (const d of dirs) {
            const nx = cur.x + d.x;
            const ny = cur.y + d.y;
            if (ny < 0 || ny >= maze.length || nx < 0 || nx >= maze[0].length) continue;
            const t = maze[ny][nx];
            const walkable = allowDoor ? (t !== WALL) : (t !== WALL && t !== GHOST_DOOR);
            if (!walkable) continue;
            const key = `${nx},${ny}`;
            if (seen.has(key)) continue;
            seen.add(key);
            q.push({ x: nx, y: ny, path: cur.path.length ? cur.path : [d] });
        }
    }
    return { x: 0, y: 0 };
}

function initializeMaze() {
    // Restaurar pellets originais
    const originalMaze = [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
        [1,3,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,3,1],
        [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
        [1,2,1,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,1,2,1],
        [1,2,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,2,1],
        [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
        [0,0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0,0],
        [1,1,1,1,1,2,1,0,1,1,4,1,1,0,1,2,1,1,1,1,1],
        [0,0,0,0,0,2,0,0,1,0,0,0,1,0,0,2,0,0,0,0,0],
        [1,1,1,1,1,2,1,0,1,0,0,0,1,0,1,2,1,1,1,1,1],
        [0,0,0,0,1,2,1,0,1,1,1,1,1,0,1,2,1,0,0,0,0],
        [1,1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1,1],
        [1,2,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,2,1],
        [1,2,1,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,1,2,1],
        [1,3,2,2,1,2,2,2,2,2,2,2,2,2,2,2,1,2,2,3,1],
        [1,1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1,1],
        [1,2,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,2,1],
        [1,2,1,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,1,2,1],
        [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ];
    
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            maze[row][col] = originalMaze[row][col];
        }
    }
}

// ========================================
// LOOP PRINCIPAL
// ========================================
let lastTime = 0;

function gameLoop(currentTime) {
    if (currentTime - lastTime >= gameSpeed) {
        if (gameState === GAME_STATES.PLAYING) {
            pacman.update();
            if (isLocalMultiplayer && pacman2) {
                pacman2.update();
            }
            ghosts.forEach(ghost => ghost.update());
            updatePowerMode();
            updateScore();
            spawnFruit();
            updateFruit();
        }
        
        drawMaze();
        animatePowerPellets();
        pacman.draw();
        if (isLocalMultiplayer && pacman2) {
            pacman2.draw();
        }
        ghosts.forEach(ghost => ghost.draw());
        drawFruitScore();
        drawUI();
        updateStatusBar();
        
        lastTime = currentTime;
    }
    
    requestAnimationFrame(gameLoop);
}

// ========================================
// INICIALIZAÇÃO
// ========================================
let pacman;
let pacman2; // Segundo jogador
let ghosts = [];
let isLocalMultiplayer = false; // Modo 2 jogadores
// Seleção de personagens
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

let selectedPlayers = {
    p1: {
        skin: 'mr-yellow',
        tie: false,
        tieColor: ACCESSORY_DEFAULTS.tieColor,
        hat: false,
        hatColor: ACCESSORY_DEFAULTS.hatColor,
        bow: false,
        bowColor: ACCESSORY_DEFAULTS.bowColor
    },
    p2: {
        skin: 'ms-pink',
        tie: false,
        tieColor: ACCESSORY_DEFAULTS.tieColor,
        hat: false,
        hatColor: ACCESSORY_DEFAULTS.hatColor,
        bow: true,
        bowColor: ACCESSORY_DEFAULTS.bowColor
    }
};

function drawPacmanPreview(ctx, options = {}) {
    const {
        skin = 'mr-yellow',
        tie = false,
        tieColor = ACCESSORY_DEFAULTS.tieColor,
        hat = false,
        hatColor = ACCESSORY_DEFAULTS.hatColor,
        bow,
        bowColor = ACCESSORY_DEFAULTS.bowColor
    } = options;

    // Fundo
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    // Cores base por skin
    const isMs = skin === 'ms-yellow' || skin === 'ms-pink';
    const bodyColor = skin === 'mr-blue' ? '#00bfff' : (skin === 'ms-pink' ? '#ff69b4' : '#ffff00');
    // Corpo Pac-Man
    const cx = ctx.canvas.width/2, cy = ctx.canvas.height/2;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI*2);
    ctx.fill();
    // Boca (abertura para a direita)
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 32, -0.3, 0.3, false);
    ctx.closePath();
    ctx.fill();
    // Batom (Ms): duas pontas da boca com rosa
    if (isMs) {
        const lipColor = '#ff1493';
        const r = 32;
        const mouthA = 0.32; // ~18°
        const tipLen = 8;
        const baseHalf = 4;
        ctx.fillStyle = lipColor;
        for (const s of [-1, 1]) {
            const ang = s * mouthA;
            const px = cx + Math.cos(ang) * (r - 1);
            const py = cy + Math.sin(ang) * (r - 1);
            // vetor normalizado para fora (do centro até a ponta)
            const vx = Math.cos(ang);
            const vy = Math.sin(ang);
            // perpendicular para base
            const pxn = -vy, pyn = vx;
            // triângulo: ponta → base esquerda → base direita
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - vx * tipLen + pxn * baseHalf, py - vy * tipLen + pyn * baseHalf);
            ctx.lineTo(px - vx * tipLen - pxn * baseHalf, py - vy * tipLen - pyn * baseHalf);
            ctx.closePath();
            ctx.fill();
        }
    }
    const resolvedBow = bow ?? isMs;
    if (resolvedBow) {
        const bowFill = sanitizeColor(bowColor, ACCESSORY_DEFAULTS.bowColor);
        const r = 32;
        const by = cy - r + 6; // levemente sobre a cabeça
        // nó central
        ctx.fillStyle = bowFill;
        ctx.beginPath();
        ctx.arc(cx, by, 4.5, 0, Math.PI*2);
        ctx.fill();
        // laço esquerdo
        ctx.beginPath();
        ctx.moveTo(cx - 5, by);
        ctx.lineTo(cx - 22, by - 8);
        ctx.lineTo(cx - 22, by + 8);
        ctx.closePath();
        ctx.fill();
        // laço direito
        ctx.beginPath();
        ctx.moveTo(cx + 5, by);
        ctx.lineTo(cx + 22, by - 8);
        ctx.lineTo(cx + 22, by + 8);
        ctx.closePath();
        ctx.fill();
    }
    // Gravata
    if (tie) {
        ctx.fillStyle = sanitizeColor(tieColor, ACCESSORY_DEFAULTS.tieColor);
        ctx.fillRect(cx-6, cy+20, 12, 14);
        ctx.beginPath();
        ctx.moveTo(cx-6, cy+34);
        ctx.lineTo(cx, cy+52);
        ctx.lineTo(cx+6, cy+34);
        ctx.closePath();
        ctx.fill();
    }
    // Chapéu (boné) na preview: topo arredondado, aba fina à direita e ponto vermelho
    if (hat) {
        const r = 32;
        const hatMain = sanitizeColor(hatColor, ACCESSORY_DEFAULTS.hatColor);
        const hatAccent = lightenHex(hatMain, 0.45);
        ctx.fillStyle = hatMain;
        // topo arredondado - mais baixo 10px
        ctx.beginPath();
        ctx.arc(cx, cy - r + 6, 9, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        // ponto vermelho no topo
        ctx.fillStyle = hatAccent;
        ctx.beginPath();
        ctx.arc(cx, (cy - r + 6) - 9, 2, 0, Math.PI*2);
        ctx.fill();
        // aba fina para a direita
        ctx.fillStyle = hatMain;
        ctx.fillRect(cx + 4, cy - r + 8.5, 16, 3);
    }
}

function init() {
    console.log('Iniciando Pac-Man completo...');
    
    resizeCanvas();
    pelletsRemaining = countPellets();
    pelletTotal = pelletsRemaining;
    fruitsSpawnedThisLevel = 0;
    secondFruitTriggerRemaining = [5,7,3][Math.floor(Math.random()*3)];

    // Ler skin/acessórios e modo vindos do home.html (query params)
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode');
    const skinParam = params.get('skin');
    const tieParam = params.get('tie');
    const hatParam = params.get('hat');
    const bowParam = params.get('bow');
    const tieColorParam = params.get('tieColor');
    const hatColorParam = params.get('hatColor');
    const bowColorParam = params.get('bowColor');
    
    // Parâmetros do jogador 2
    const skin2Param = params.get('skin2');
    const tie2Param = params.get('tie2');
    const hat2Param = params.get('hat2');
    const bow2Param = params.get('bow2');
    const tieColor2Param = params.get('tieColor2');
    const hatColor2Param = params.get('hatColor2');
    const bowColor2Param = params.get('bowColor2');
    
    // Detectar modo 2 jogadores
    isLocalMultiplayer = modeParam === 'local';
    
    // Configurar Jogador 1
    if (skinParam) selectedPlayers.p1.skin = skinParam;
    if (tieParam !== null) selectedPlayers.p1.tie = tieParam === '1';
    if (hatParam !== null) selectedPlayers.p1.hat = hatParam === '1';
    if (bowParam !== null) selectedPlayers.p1.bow = bowParam === '1';
    if (tieColorParam) selectedPlayers.p1.tieColor = sanitizeColor(tieColorParam, ACCESSORY_DEFAULTS.tieColor);
    if (hatColorParam) selectedPlayers.p1.hatColor = sanitizeColor(hatColorParam, ACCESSORY_DEFAULTS.hatColor);
    if (bowColorParam) selectedPlayers.p1.bowColor = sanitizeColor(bowColorParam, ACCESSORY_DEFAULTS.bowColor);
    
    // Configurar Jogador 2
    if (isLocalMultiplayer) {
        if (skin2Param) selectedPlayers.p2.skin = skin2Param;
        if (tie2Param !== null) selectedPlayers.p2.tie = tie2Param === '1';
        if (hat2Param !== null) selectedPlayers.p2.hat = hat2Param === '1';
        if (bow2Param !== null) selectedPlayers.p2.bow = bow2Param === '1';
        if (tieColor2Param) selectedPlayers.p2.tieColor = sanitizeColor(tieColor2Param, ACCESSORY_DEFAULTS.tieColor);
        if (hatColor2Param) selectedPlayers.p2.hatColor = sanitizeColor(hatColor2Param, ACCESSORY_DEFAULTS.hatColor);
        if (bowColor2Param) selectedPlayers.p2.bowColor = sanitizeColor(bowColor2Param, ACCESSORY_DEFAULTS.bowColor);
    }
    
    // Criar Pac-Men
    pacman = new Pacman(1);
    if (isLocalMultiplayer) {
        pacman2 = new Pacman(2);
    }
    
    ghosts = [
        new Ghost(10, 9, 'red', 'red'),
        new Ghost(9, 9, 'pink', 'pink'),
        new Ghost(10, 10, 'cyan', 'cyan'),
        new Ghost(11, 9, 'orange', 'orange')
    ];
    
    document.addEventListener('keydown', handleKeyPress);
    window.addEventListener('resize', resizeCanvas);
    
    // Iniciar áudio no primeiro clique
    document.addEventListener('click', () => {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        // Não iniciar sirene: mantendo apenas sons de comer e de poder
    }, { once: true });
    
    // A seleção de Pac-Man agora acontece apenas na Home (home.html).
    // Aqui, usamos apenas os parâmetros de consulta já lidos acima.

    // Se veio da home, exibir animação curta de progresso com Pac‑Man escolhido, então iniciar jogo
    const cameFromHome = ['skin','tie','hat','bow','skin2','tie2','hat2','bow2','tieColor','hatColor','bowColor','tieColor2','hatColor2','bowColor2']
        .some(key => params.has(key));
    if (cameFromHome) {
        showStartupProgressThenStart();
    }
}

// Barra de progresso inicial com o Pac‑Man escolhido
function showStartupProgressThenStart(){
    const overlay = document.getElementById('level-complete');
    const text = document.getElementById('level-complete-text');
    const track = document.getElementById('progress-track');
    const pac = document.getElementById('progress-pacman');
    if (!overlay || !text || !track || !pac) { gameLoop(0); return; }
    text.textContent = 'PREPARANDO NIVEL...';
    overlay.style.display = 'flex';
    track.innerHTML = '';
    const pelletsCount = 16;
    for (let i=0;i<pelletsCount;i++){ const d=document.createElement('div'); d.className='pellet'; track.appendChild(d); }
    pac.style.left = '0%';
    // colorir pacman da barra conforme skin
    // usamos filter via CSS? aqui manteremos padrão e focamos no movimento
    let eaten=0; const stepMs=70;
    const it = setInterval(()=>{
        eaten++;
        const dots=track.querySelectorAll('.pellet');
        if (dots[eaten-1]) dots[eaten-1].style.visibility='hidden';
        pac.style.left = Math.min(100, (eaten/pelletsCount)*100) + '%';
        if (eaten>=pelletsCount){ clearInterval(it); setTimeout(()=>{ overlay.style.display='none'; gameLoop(0); }, 200); }
    }, stepMs);
}

window.addEventListener('load', () => {
    // Não chamar init() automaticamente - será chamado após loading
    // init();
    const instructions = document.getElementById('game-instructions');
    const p2Controls = document.getElementById('p2-controls');
    
    // Mostrar controles do jogador 2 se modo multiplayer
    if (isLocalMultiplayer && p2Controls) {
        p2Controls.style.display = 'inline';
    }
    
    if (instructions) {
        instructions.style.display = 'block';
        setTimeout(() => {
            instructions.style.display = 'none';
        }, 10000);
    }
    const btn = document.getElementById('btn-next-level');
    if (btn) {
        btn.addEventListener('click', () => {
            // Animação de progresso: Pac-Man comendo pellets na barra
            const track = document.getElementById('progress-track');
            const pac = document.getElementById('progress-pacman');
            const overlay = document.getElementById('level-complete');
            if (!track || !pac) { if (overlay) overlay.style.display = 'none'; nextLevel(); return; }

            // Preparar trilha de pellets
            track.innerHTML = '';
            const pelletsCount = 16; // número de pellets na barra
            for (let i = 0; i < pelletsCount; i++) {
                const dot = document.createElement('div');
                dot.className = 'pellet';
                track.appendChild(dot);
            }
            // Reiniciar posição do Pac-Man na barra
            pac.style.left = '0%';

            // Executar animação comendo pellets
            let eaten = 0;
            const stepMs = 90;
            const interval = setInterval(() => {
                eaten++;
                const dots = track.querySelectorAll('.pellet');
                if (dots[eaten - 1]) dots[eaten - 1].style.visibility = 'hidden';
                const pct = Math.min(100, (eaten / pelletsCount) * 100);
                pac.style.left = pct + '%';
                if (eaten >= pelletsCount) {
                    clearInterval(interval);
                    setTimeout(() => {
                        if (overlay) overlay.style.display = 'none';
                        nextLevel();
                    }, 200);
                }
            }, stepMs);
        });
    }
});

// Exportar init para ser chamado após loading
window.startGame = init;