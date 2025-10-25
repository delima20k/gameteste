// Configurações do jogo
const TILE_SIZE = 15;  // Mantido para paredes de 30×30px
const SPACING = 40;    // Novo espaçamento de 40px
const CANVAS_WIDTH = 840;  // Recalculado: 21 colunas * 40px = 840px
const CANVAS_HEIGHT = 920; // Recalculado: 23 linhas * 40px = 920px

// Elementos do labirinto
const WALL = 1;
const PELLET = 2;
const POWER_PELLET = 3;
const EMPTY = 0;
const GHOST_DOOR = 4;

// Direções de movimento
const DIRECTIONS = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

// --- ARCADE-ACCURATE CONSTANTS (ROM-like tables, approximations noted) ---
// Mode schedule: alternates scatter/chase. Values are seconds and follow
// the classic sequence for early levels (source: Pac-Man Dossier). I'll use
// these as a faithful starting point; they can be tuned per-level later.
const MODE_SCHEDULE = [
    { scatter: 7, chase: 20 },
    { scatter: 7, chase: 20 },
    { scatter: 5, chase: 20 },
    { scatter: 5, chase: 9999 } // last entry: effectively permanent chase
];

// Frightened duration (level 1). ROM used frames @ 60Hz; here we approximate
// using milliseconds. Classic level 1 frightened ≈ 7000ms (6~7s).
const FRIGHTENED_MS = 7000;
const FRIGHTENED_FLASH_MS = 2000; // last 2s: flashing white

// Points awarded for sequential ghost-eats during a single energizer
const GHOST_POINTS = [200, 400, 800, 1600];

// Release delays for ghosts leaving the house (ms). Blinky leaves immediately.
// These are reasonable approximations of arcade timings; they can be refined.
const RELEASE_DELAYS_MS = [0, 4000, 7000, 10000];

// Movement speed table (tiles per step). These are tuned to feel like arcade
// speeds relative to the game's stepInterval. We'll apply them to ghost.speed.
const PACMAN_SPEED = 0.10; // tiles per frame (base)
const GHOST_SPEEDS = {
    chase: 0.095,
    scatter: 0.085,
    frightened: 0.045,
    eaten: 0.22,
    inHouse: 0.04,
    tunnel: 0.03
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
let gameSpeed = 150; // ms entre movimentos

// Timers e animações
let gameTimer = 0;
let mouthTimer = 0;
let deathAnimationTimer = 0;
let powerPelletMode = false;
let powerPelletTimer = 0;
// Duração visual do piscar dos power pellets (timer apenas para animação)
// Observação: a duração real de frightened usa FRIGHTENED_MS mais abaixo.
let _powerAudioCtx = null;
let _powerOsc = null;
let _powerGain = null;
let _powerPlaying = false;
function startPowerSound() {
    try {
        if (_powerPlaying) return;
        _powerAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        _powerOsc = _powerAudioCtx.createOscillator();
        _powerGain = _powerAudioCtx.createGain();
        _powerOsc.type = 'sine';
        _powerOsc.frequency.value = 440; // A4 tone
        _powerGain.gain.value = 0.02; // baixo volume
        _powerOsc.connect(_powerGain);
        _powerGain.connect(_powerAudioCtx.destination);
        _powerOsc.start();
        _powerPlaying = true;
    } catch (e) {
        console.warn('Audio not available:', e);
    }
}
function stopPowerSound() {
    try {
        if (!_powerPlaying) return;
        _powerOsc.stop();
        _powerGain.disconnect();
        _powerAudioCtx.close();
        _powerPlaying = false;
        _powerAudioCtx = null; _powerOsc = null; _powerGain = null;
    } catch (e) {
        console.warn('Error stopping audio:', e);
    }
}

// Função para ajustar o tamanho do canvas responsivamente
function resizeCanvas() {
    const maxWidth = window.innerWidth * 0.9;
    const maxHeight = window.innerHeight * 0.7;
    
    // Calcular escala mantendo proporção
    const scaleX = maxWidth / CANVAS_WIDTH;
    const scaleY = maxHeight / CANVAS_HEIGHT;
    const scale = Math.min(scaleX, scaleY, 1); // Não aumentar além do tamanho original
    
    canvas.style.width = (CANVAS_WIDTH * scale) + 'px';
    canvas.style.height = (CANVAS_HEIGHT * scale) + 'px';
}

// Labirinto clássico do Pac-Man (21 colunas x 23 linhas)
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
    ghostDoor: '#ff69b4'
};

// Função para desenhar o labirinto
function drawMaze() {
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            const x = col * SPACING;  // Usando espaçamento de 40px
            const y = row * SPACING;  // Usando espaçamento de 40px
            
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
}

// Função para desenhar parede
function drawWall(x, y) {
    ctx.fillStyle = colors.wall;
    ctx.fillRect(x, y, SPACING, SPACING);  // Parede ocupa todo o espaço de 40×40px
}

// Função para desenhar pellet pequeno
function drawPellet(x, y) {
    ctx.fillStyle = colors.pellet;
    ctx.beginPath();
    ctx.arc(x + SPACING/2, y + SPACING/2, 3, 0, 2 * Math.PI);  // Centralizado no espaço de 40px
    ctx.fill();
}

// Função para desenhar power pellet (pellet grande)
function drawPowerPellet(x, y) {
    ctx.fillStyle = colors.powerPellet;
    ctx.beginPath();
    ctx.arc(x + SPACING/2, y + SPACING/2, 8, 0, 2 * Math.PI);  // Centralizado no espaço de 40px
    ctx.fill();
    
    // Efeito piscante
    ctx.shadowColor = colors.powerPellet;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
}

// Função para desenhar porta dos fantasmas
function drawGhostDoor(x, y) {
    ctx.fillStyle = colors.ghostDoor;
    ctx.fillRect(x, y + SPACING/2, SPACING, 8);  // Largura do espaçamento completo
}

// Função para desenhar uma grade de referência (opcional - para debug)
function drawGrid() {
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    
    // Linhas verticais
    for (let x = 0; x <= CANVAS_WIDTH; x += SPACING) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
    }
    
    // Linhas horizontais
    for (let y = 0; y <= CANVAS_HEIGHT; y += SPACING) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
    }
}

// Função de animação dos power pellets
function animatePowerPellets() {
    powerPelletTimer += 0.1;
    
    for (let row = 0; row < maze.length; row++) {
        for (let col = 0; col < maze[row].length; col++) {
            if (maze[row][col] === POWER_PELLET) {
                const x = col * SPACING;  // Usando espaçamento de 40px
                const y = row * SPACING;  // Usando espaçamento de 40px
                
                // Limpar a área do power pellet
                ctx.fillStyle = colors.background;
                ctx.fillRect(x + SPACING/2 - 12, y + SPACING/2 - 12, 24, 24);  // Centralizado
                
                // Desenhar com efeito piscante
                const alpha = 0.5 + 0.5 * Math.sin(powerPelletTimer * 5);
                ctx.globalAlpha = alpha;
                drawPowerPellet(x, y);
                ctx.globalAlpha = 1;
            }
        }
    }
}

// Posições iniciais dos fantasmas (inclui novo fantasma 'sue')
const GHOST_STARTS = [
    { x: 10, y: 9, color: '#ff0000', id: 'blinky' },
    { x: 9, y: 9, color: '#ffb8ff', id: 'pinky' },
    { x: 10, y: 10, color: '#00ffff', id: 'inky' },
    { x: 11, y: 9, color: '#ffb852', id: 'clyde' },
    { x: 10, y: 8, color: '#ffa500', id: 'sue' }
];

// --- ENTIDADES ---
class Entity {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.dir = {x: 0, y: 0};
        this.nextDir = {x: 0, y: 0};
        this.speed = 0.1;
    }
    move() {
        // Movimento suave
        this.x += this.dir.x * this.speed;
        this.y += this.dir.y * this.speed;
    }
    tileCenter() {
        return Math.abs(this.x - Math.round(this.x)) < 0.1 && Math.abs(this.y - Math.round(this.y)) < 0.1;
    }
}

class PacMan extends Entity {
    constructor(x, y) {
        super(x, y, '#ffff00');
        this.lives = 3;
        this.score = 0;
        this.state = 'normal';
        this.mouthAngle = 0;
        this.mouthSpeed = 0.18;
        this.deathTimer = 0;
        this.deathDuration = 120; // frames para animação de morte mais lenta
        this.invulnerableUntil = 0; // ms timestamp para invulnerabilidade pós-respawn
    }
    update(input) {
        if (this.state === 'dying') {
            this.deathTimer++;
            if (this.deathTimer >= this.deathDuration) {
                // Reset após animação
                this.state = 'normal';
                this.x = 10;
                this.y = 15;
                this.dir = {x: 0, y: 0};
                this.mouthAngle = 0;
                this.deathTimer = 0;
                // pequena janela de invulnerabilidade após renascer
                this.invulnerableUntil = Date.now() + 1500; // 1.5s
                if (typeof game !== 'undefined') { 
                    // Agora que a animação terminou, reposiciona fantasmas
                    game.resetPositions();
                    game.deathTriggered = false;
                }
            }
            return; // Não processa movimento normal durante morte
        }
        // Input: só muda direção se possível e alinhado ao tile
        if (input && this.tileCenter()) {
            const nx = Math.round(this.x) + input.x;
            const ny = Math.round(this.y) + input.y;
            if (isWalkable(nx, ny)) {
                this.dir = input;
            }
        }
    // Pac-Man movement uses PACMAN_SPEED
    this.speed = PACMAN_SPEED;
    this.move();
        // Portais laterais
        if (this.x < 0) this.x = maze[0].length - 1;
        if (this.x >= maze[0].length) this.x = 0;
        // Comer pellets
        const tx = Math.round(this.x), ty = Math.round(this.y);
        if (maze[ty][tx] === PELLET) {
            maze[ty][tx] = EMPTY;
            this.score += 10;
        }
        if (maze[ty][tx] === POWER_PELLET) {
            maze[ty][tx] = EMPTY;
            this.score += 50;
            if (typeof game !== 'undefined') {
                // Start frightened mode using authoritative FRIGHTENED_MS
                game._wasFrightened = true;
                game.powerEndTime = Date.now() + FRIGHTENED_MS;
                // Reset ghost eaten-point indexes for this energizer sequence
                game._eatStreak = 0;
                game.ghosts.forEach(gg => { gg.pointsValueIndex = 0; gg.state = 'frightened';
                    // reverse direction (classic behavior) by negating dir
                    gg.dir = { x: -gg.dir.x, y: -gg.dir.y };
                });
                startPowerSound();
                if (game._powerTimeoutId) clearTimeout(game._powerTimeoutId);
                game._powerTimeoutId = setTimeout(() => {
                    if (game) {
                        game._wasFrightened = false;
                        game.ghosts.forEach(gg=>{ if (gg.state === 'frightened') gg.state='scatter'; });
                        stopPowerSound();
                        game._powerTimeoutId = null;
                        game.powerEndTime = 0;
                    }
                }, FRIGHTENED_MS + 200);
            }
        }
        // Boca animada
        this.mouthAngle += this.mouthSpeed;
        if (this.mouthAngle > Math.PI/6 || this.mouthAngle < 0) this.mouthSpeed = -this.mouthSpeed;
    }
    draw(ctx) {
        if (this.state === 'dying') {
            // Animação de morte: fecha a boca de 180 graus até 0 graus e desaparece
            const progress = this.deathTimer / this.deathDuration;
            const angle = (1 - progress) * Math.PI; // Fecha de 180 para 0 graus
            const radius = 15 * (1 - progress); // Diminui até sumir
            ctx.save();
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2, radius, angle, 2*Math.PI - angle);
            ctx.lineTo(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2);
            ctx.fill();
            ctx.restore();
            return;
        }
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.beginPath();
        let start = this.mouthAngle, end = 2*Math.PI - this.mouthAngle;
        ctx.arc(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2, 15, start, end);
        ctx.lineTo(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2);
        ctx.fill();
        ctx.restore();
    }
}

class Ghost extends Entity {
    constructor(x, y, color, id) {
        super(x, y, color);
        this.id = id;
        this.state = 'inHouse'; // inHouse, leaving, scatter, chase, frightened, eaten
        this.target = {x: 0, y: 0};
        this.modeTimer = 0;
        this.frightened = false;
        this.releaseAt = 0; // timestamp ms when this ghost should leave house
        this.pointsValueIndex = 0; // index for sequential ghost points
    }
    update(pacman) {
        if (pacman.state === 'dying') return; // Fantasmas param durante morte do Pac-Man

        // If we're in the house and not yet released, wait
        if (this.state === 'inHouse') {
            if (Date.now() >= this.releaseAt) {
                this.state = 'leaving';
            } else {
                // slight in-place bounce hint (no movement)
                return;
            }
        }

        // If leaving house, move up until out then switch to scatter
        if (this.state === 'leaving') {
            // move upwards toward the ghost door
            this.dir = DIRECTIONS.UP;
            this.speed = GHOST_SPEEDS.inHouse;
            this.move();
            // If reached door row, switch to scatter
            if (this.tileCenter() && maze[Math.round(this.y)][Math.round(this.x)] !== GHOST_DOOR && Math.round(this.y) < 9) {
                this.state = 'scatter';
            }
            return;
        }

        // Mode selection based on global schedule (Game manages when scatter/chase flip)
        if (typeof game !== 'undefined') {
            if (game.isFrightened()) {
                if (this.state !== 'eaten') this.state = 'frightened';
            } else {
                // don't override eaten state
                if (this.state !== 'eaten') this.state = game.getCurrentMode();
            }
        }
        // Targeting clássico
        if (this.state === 'chase') {
            if (this.id === 'blinky') this.target = {x: Math.round(pacman.x), y: Math.round(pacman.y)};
            else if (this.id === 'pinky') {
                this.target = {x: Math.round(pacman.x + pacman.dir.x*4), y: Math.round(pacman.y + pacman.dir.y*4)};
            } else if (this.id === 'inky') {
                // Inky uses vector: P = two tiles in front of Pac-Man; target = Blinky + 2*(P - Blinky)
                const blinky = game.ghosts.find(g=>g.id==='blinky');
                const P = {x: Math.round(pacman.x + pacman.dir.x*2), y: Math.round(pacman.y + pacman.dir.y*2)};
                if (blinky) {
                    const vx = P.x - Math.round(blinky.x);
                    const vy = P.y - Math.round(blinky.y);
                    this.target = {x: Math.round(blinky.x + 2*vx), y: Math.round(blinky.y + 2*vy)};
                } else this.target = P;
            } else if (this.id === 'clyde') {
                const dist = Math.abs(this.x-pacman.x)+Math.abs(this.y-pacman.y);
                this.target = dist > 8 ? {x: Math.round(pacman.x), y: Math.round(pacman.y)} : {x: 0, y: maze.length-1};
            } else if (this.id === 'sue') {
                // Comportamento simples: mira alguns tiles à frente do Pac-Man
                this.target = {x: Math.round(pacman.x + pacman.dir.x*2), y: Math.round(pacman.y + pacman.dir.y*2)};
            }
        } else if (this.state === 'scatter') {
            if (this.id === 'blinky') this.target = {x: maze[0].length-1, y: 0};
            else if (this.id === 'pinky') this.target = {x: 0, y: 0};
            else if (this.id === 'inky') this.target = {x: maze[0].length-1, y: maze.length-1};
            else if (this.id === 'clyde') this.target = {x: 0, y: maze.length-1};
        } else if (this.state === 'frightened') {
            // frightened: random movement and reduced speed
            this.target = randomTile();
            this.speed = GHOST_SPEEDS.frightened;
        } else if (this.state === 'eaten') {
            // eaten: eyes only go back to house center
            this.target = {x: 10, y: 8}; // approximate house center
            this.speed = GHOST_SPEEDS.eaten;
            // when reached house center, restore to 'leaving' or 'scatter'
            if (this.tileCenter() && Math.round(this.x)===10 && Math.round(this.y)===8) {
                this.state = 'leaving';
            }
        }
        // Movimento por BFS
        if (this.tileCenter()) {
            // choose direction via BFS; ensure ghosts can pass GHOST_DOOR when needed
            const allowDoor = (this.state === 'leaving' || this.state === 'eaten');
            this.dir = bfsDirection(Math.round(this.x), Math.round(this.y), this.target.x, this.target.y, allowDoor);
        }
        // Speed selection by state
        if (this.state === 'scatter') this.speed = GHOST_SPEEDS.scatter;
        else if (this.state === 'chase') this.speed = GHOST_SPEEDS.chase;
        else if (this.state === 'frightened') this.speed = GHOST_SPEEDS.frightened;
        else if (this.state === 'eaten') this.speed = GHOST_SPEEDS.eaten;
        else if (this.state === 'inHouse' || this.state === 'leaving') this.speed = GHOST_SPEEDS.inHouse;

        this.move();
        // Portais
        if (this.x < 0) this.x = maze[0].length - 1;
        if (this.x >= maze[0].length) this.x = 0;
    }
    draw(ctx) {
        if (typeof game !== 'undefined' && game.pacman && game.pacman.state === 'dying') return; // Fantasmas invisíveis durante morte do Pac-Man
        ctx.save();
        // frightened flashing: if within last FRIGHTENED_FLASH_MS render white/blue flash
        if (this.state === 'frightened' && game.isFrightened()) {
            const rem = game.getFrightenedRemainingMs();
            if (rem <= FRIGHTENED_FLASH_MS) {
                ctx.fillStyle = '#ffffff'; // flash white
            } else {
                ctx.fillStyle = '#0000ff'; // frightened blue (simplified)
            }
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2, 15, 0, 2 * Math.PI);
            ctx.fill();
        } else if (this.state === 'eaten') {
            // draw eyes (simple white circle with black pupil)
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x * SPACING + SPACING/2 - 6, this.y * SPACING + SPACING/2, 6, 0, 2*Math.PI);
            ctx.arc(this.x * SPACING + SPACING/2 + 6, this.y * SPACING + SPACING/2, 6, 0, 2*Math.PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(this.x * SPACING + SPACING/2 - 6, this.y * SPACING + SPACING/2, 3, 0, 2*Math.PI);
            ctx.arc(this.x * SPACING + SPACING/2 + 6, this.y * SPACING + SPACING/2, 3, 0, 2*Math.PI);
            ctx.fill();
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x * SPACING + SPACING/2, this.y * SPACING + SPACING/2, 15, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.restore();
    }
}

function randomTile() {
    let x, y;
    do {
        x = Math.floor(Math.random()*maze[0].length);
        y = Math.floor(Math.random()*maze.length);
    } while (!isWalkable(x, y));
    return {x, y};
}

function isWalkable(x, y, allowDoor = false) {
    if (x < 0 || x >= maze[0].length || y < 0 || y >= maze.length) return false;
    // Ghost door is normally blocked; allow if explicitly permitted
    if (maze[y][x] === GHOST_DOOR && !allowDoor) return false;
    return maze[y][x] !== WALL;
}

function bfsDirection(startX, startY, targetX, targetY, allowDoor = false) {
    // BFS simples para direção
    const queue = [{x: startX, y: startY, path: []}];
    const visited = new Set();
    visited.add(`${startX},${startY}`);
    
    // Prefer continuing straight where possible by ordering directions so that
    // the BFS tends to choose the current direction for ties. For simplicity
    // we'll keep a fixed ordering.
    const directions = [DIRECTIONS.UP, DIRECTIONS.LEFT, DIRECTIONS.RIGHT, DIRECTIONS.DOWN];
    
    while (queue.length > 0) {
        const current = queue.shift();
        if (current.x === targetX && current.y === targetY) {
            // Retorna a primeira direção do caminho
            return current.path.length > 0 ? current.path[0] : {x: 0, y: 0};
        }
        for (const dir of directions) {
            const nx = current.x + dir.x;
            const ny = current.y + dir.y;
            if (isWalkable(nx, ny, allowDoor) && !visited.has(`${nx},${ny}`)) {
                visited.add(`${nx},${ny}`);
                queue.push({x: nx, y: ny, path: [dir, ...current.path]});
            }
        }
    }
    return {x: 0, y: 0}; // Sem caminho, para
}

// --- STATE & GAME CLASS ---
class Game {
    constructor() {
        this.pacman = new PacMan(10, 15);
        this.ghosts = GHOST_STARTS.map(s => new Ghost(s.x, s.y, s.color, s.id));
        this.inputDir = { x: 0, y: 0 };
        this.frightenedTimer = 0;
        this.deathTriggered = false;
        this.stepInterval = 16;
        this.running = false;
        this._wasFrightened = false;
        this._powerTimeoutId = null;
        this.powerEndTime = 0;
        this.levelStartTime = Date.now();
        this.modeScheduleIndex = 0; // which entry in MODE_SCHEDULE
    this.modeLastSwitch = Date.now();
    this._eatStreak = 0; // número de fantasmas comidos no energizer atual
        // initialize release times for ghosts (Blinky immediate, others delayed)
        this.ghosts.forEach((g, i) => {
            g.releaseAt = Date.now() + (RELEASE_DELAYS_MS[i] || 0);
            g.state = i===0 ? 'leaving' : 'inHouse';
        });
    }

    start() {
        this.running = true;
        this._step();
    }

    stop() {
        this.running = false;
    }

    resetPositions() {
        this.pacman.x = 10; this.pacman.y = 15; this.pacman.dir = {x:0,y:0};
        this.ghosts.forEach((gg,i)=>{gg.x=GHOST_STARTS[i].x; gg.y=GHOST_STARTS[i].y; gg.state='scatter';});
    }

    _step() {
        if (!this.running) return;

        // Update
        this.pacman.update(this.inputDir);
        this.ghosts.forEach(g => g.update(this.pacman));
        // Frightened timing handled by wall-clock for fidelity
        if (this._wasFrightened && this.powerEndTime && Date.now() >= this.powerEndTime) {
            // end frightened
            this._wasFrightened = false;
            this.ghosts.forEach(g => { if (g.state === 'frightened') g.state = 'scatter'; });
            stopPowerSound();
            if (this._powerTimeoutId) { clearTimeout(this._powerTimeoutId); this._powerTimeoutId = null; }
            this.powerEndTime = 0;
        }

        // Mode schedule (scatter/chase) driven by MODE_SCHEDULE timings
        // We compute which mode should be active globally (scatter or chase)
        // based on elapsed time since level start and the schedule table.
        // getCurrentMode() will provide the string 'scatter' or 'chase'.

        // Collision Pac-Man ↔ Ghost
        if (this.pacman.state !== 'dying') {
            this.ghosts.forEach(g => {
                if (Math.abs(g.x - this.pacman.x) < 0.5 && Math.abs(g.y - this.pacman.y) < 0.5) {
                    const invul = this.pacman.invulnerableUntil && Date.now() < this.pacman.invulnerableUntil;
                    if (invul) return; // sem colisão durante invulnerabilidade
                    if (g.state === 'frightened') {
                        // Pac-Man eats the ghost: set eaten state (eyes)
                        g.state = 'eaten';
                        // Pontuação sequencial baseada na sequência global do energizer
                        const idx = this._eatStreak;
                        const points = GHOST_POINTS[Math.min(idx, GHOST_POINTS.length-1)];
                        this.pacman.score += points;
                        this._eatStreak = Math.min(this._eatStreak + 1, GHOST_POINTS.length);
                        // move ghost immediately toward house center (eyes)
                        g.x = Math.round(g.x); g.y = Math.round(g.y);
                    } else if (!this.deathTriggered && g.state !== 'eaten') {
                        // Normal death
                        this.pacman.state = 'dying';
                        this.pacman.lives--;
                        this.deathTriggered = true;
                        // Aguarda a animação de morte terminar; reset ocorre em PacMan.update
                    }
                }
            });
        }

        // Render
        this.render();

        setTimeout(() => this._step(), this.stepInterval);
    }

    render() {
        drawMaze();
        animatePowerPellets();
        this.pacman.draw(ctx);
        this.ghosts.forEach(g => g.draw(ctx));
        // Efeito visual durante frightened (overlay azul pulsante)
        if (this.frightenedTimer > 0) {
            const t = this.frightenedTimer;
            // pulso suave usando seno
            const alpha = 0.25 + 0.15 * Math.sin((t / 10));
            ctx.save();
            ctx.fillStyle = 'rgba(50,150,255,' + alpha + ')';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.restore();
        }
    }

    init() {
        resizeCanvas();
    }

    // Return whether frightened mode is active
    isFrightened() {
        return !!this._wasFrightened && this.powerEndTime && Date.now() < this.powerEndTime;
    }

    // Milliseconds remaining in frightened mode
    getFrightenedRemainingMs() {
        if (!this.isFrightened()) return 0;
        return Math.max(0, this.powerEndTime - Date.now());
    }

    // Determine current global mode (scatter or chase) based on MODE_SCHEDULE
    getCurrentMode() {
        // Compute elapsed seconds since level start
        const elapsed = Math.floor((Date.now() - this.levelStartTime) / 1000);
        let acc = 0;
        for (let i = 0; i < MODE_SCHEDULE.length; i++) {
            const entry = MODE_SCHEDULE[i];
            acc += entry.scatter + entry.chase;
            if (elapsed < acc) {
                // If within this entry, decide scatter vs chase
                const within = elapsed - (acc - (entry.scatter + entry.chase));
                if (within < entry.scatter) return 'scatter';
                return 'chase';
            }
        }
        // If beyond schedule, default to chase
        return 'chase';
    }
}

// Instanciar o jogo
let game = new Game();

// --- INPUT ---
document.addEventListener('keydown', e => {
    if (!game) return;
    if (e.key === 'ArrowUp') game.inputDir = DIRECTIONS.UP;
    if (e.key === 'ArrowDown') game.inputDir = DIRECTIONS.DOWN;
    if (e.key === 'ArrowLeft') game.inputDir = DIRECTIONS.LEFT;
    if (e.key === 'ArrowRight') game.inputDir = DIRECTIONS.RIGHT;
});

// --- INICIALIZAÇÃO ---
function init() {
    game.init();
    game.start();
}
window.addEventListener('load', init);

// Evitar zoom no mobile
document.addEventListener('touchstart', function(event) {
    if (event.touches.length > 1) {
        event.preventDefault();
    }
}, { passive: false });

let lastTouchEnd = 0;
document.addEventListener('touchend', function(event) {
    const now = (new Date()).getTime();
    if (now - lastTouchEnd <= 300) {
        event.preventDefault();
    }
    lastTouchEnd = now;
}, false);