const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let width = 512;
let height = 512;
let grid = [];
let turmiteGrid = [];
let turmites = [];
let running = false;
let speed = 10;
let steps = 0;
let lastTime = Date.now();
let fps = 0;
let blurAmount = 0;

const directions = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }
];

const colorSchemes = {
    wood: [[139, 90, 43], [160, 110, 60], [180, 130, 70], [120, 80, 40], [100, 70, 35]],
    stone: [[120, 120, 120], [140, 140, 140], [100, 100, 100], [160, 160, 160], [90, 90, 90]],
    organic: [[85, 107, 47], [107, 142, 35], [124, 158, 60], [143, 188, 87], [70, 90, 40]],
    sand: [[237, 201, 175], [244, 220, 181], [225, 190, 160], [210, 180, 140], [194, 178, 128]],
    grayscale: [[50, 50, 50], [100, 100, 100], [150, 150, 150], [200, 200, 200], [250, 250, 250]]
};

let currentColors = colorSchemes.wood;
let currentRule = 'RL';

class Turmite {
    constructor(x, y, dir, rule, id) {
        this.x = x;
        this.y = y;
        this.dir = dir;
        this.rule = rule;
        this.id = id;
    }

    step() {
        const cellState = grid[this.y][this.x];
        const ruleChar = this.rule[cellState % this.rule.length];

        if (ruleChar === 'L') {
            this.dir = (this.dir + 3) % 4;
        } else if (ruleChar === 'R') {
            this.dir = (this.dir + 1) % 4;
        }

        grid[this.y][this.x] = (cellState + 1) % currentColors.length;
        turmiteGrid[this.y][this.x] = this.id;

        const d = directions[this.dir];
        this.x = (this.x + d.dx + width) % width;
        this.y = (this.y + d.dy + height) % height;
    }
}

function initGrid() {
    grid = Array(height).fill().map(() => Array(width).fill(0));
    turmiteGrid = Array(height).fill().map(() => Array(width).fill(0));
}

function initTurmites(count) {
    turmites = [];
    for (let i = 0; i < count; i++) {
        const x = Math.floor(Math.random() * width);
        const y = Math.floor(Math.random() * height);
        const dir = Math.floor(Math.random() * 4);
        turmites.push(new Turmite(x, y, dir, currentRule, i));
    }
}

function applyColorVariation(color, turmiteId, numTurmites) {
    if (numTurmites <= 1) return color;

    const variation = (turmiteId / Math.max(numTurmites - 1, 1)) * 2 - 1;
    const shift = variation * 20;

    return [
        Math.max(0, Math.min(255, color[0] + shift)),
        Math.max(0, Math.min(255, color[1] + shift)),
        Math.max(0, Math.min(255, color[2] + shift))
    ];
}

function drawGrid() {
    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    const numTurmites = turmites.length;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const state = grid[y][x];
            const turmiteId = turmiteGrid[y][x];
            let color = currentColors[state];

            color = applyColorVariation(color, turmiteId, numTurmites);

            const idx = (y * width + x) * 4;
            data[idx] = Math.floor(color[0]);
            data[idx + 1] = Math.floor(color[1]);
            data[idx + 2] = Math.floor(color[2]);
            data[idx + 3] = 255;
        }
    }

    ctx.putImageData(imageData, 0, 0);

    if (blurAmount > 0) {
        ctx.filter = `blur(${blurAmount}px)`;
        ctx.drawImage(canvas, 0, 0);
        ctx.filter = 'none';
    }
}

function simulate() {
    for (let i = 0; i < speed; i++) {
        turmites.forEach(t => t.step());
        steps++;
    }
    drawGrid();

    const now = Date.now();
    const delta = now - lastTime;
    if (delta > 1000) {
        fps = Math.round(1000 / delta * speed);
        lastTime = now;
        document.getElementById('stats').textContent = `Steps: ${steps} | FPS: ${fps} | Turmites: ${turmites.length}`;
    }

    if (running) {
        requestAnimationFrame(simulate);
    }
}

function toggleSimulation() {
    running = !running;
    if (running) {
        lastTime = Date.now();
        simulate();
    }
}

function reset() {
    running = false;
    steps = 0;
    initGrid();
    initTurmites(parseInt(document.getElementById('turmiteCount').value));
    drawGrid();
    document.getElementById('stats').textContent = `Steps: 0 | FPS: 0 | Turmites: ${turmites.length}`;
}

function updateSpeed() {
    speed = parseInt(document.getElementById('speed').value);
    document.getElementById('speedValue').textContent = speed;
}

function updateTurmiteCount() {
    const count = parseInt(document.getElementById('turmiteCount').value);
    document.getElementById('countValue').textContent = count;
    if (!running) {
        initTurmites(count);
        drawGrid();
    }
}

function updateColorScheme() {
    const scheme = document.getElementById('colorScheme').value;
    const customGroup = document.getElementById('customColorsGroup');

    if (scheme === 'custom') {
        customGroup.style.display = 'block';
        for (let i = 0; i < 5; i++) {
            const color = currentColors[i];
            const hexColor = rgbToHex(color[0], color[1], color[2]);
            document.getElementById(`color${i}`).value = hexColor;
        }
    } else {
        customGroup.style.display = 'none';
        currentColors = colorSchemes[scheme];
    }
    drawGrid();
}

function updateBlur() {
    blurAmount = parseInt(document.getElementById('blur').value);
    document.getElementById('blurValue').textContent = blurAmount;
    drawGrid();
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
    ] : [0, 0, 0];
}

function rgbToHex(r, g, b) {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function updateCustomColor(index) {
    const hexColor = document.getElementById(`color${index}`).value;
    currentColors[index] = hexToRgb(hexColor);
    drawGrid();
}

function randomizeColors() {
    for (let i = 0; i < 5; i++) {
        const r = Math.floor(Math.random() * 256);
        const g = Math.floor(Math.random() * 256);
        const b = Math.floor(Math.random() * 256);
        const hexColor = rgbToHex(r, g, b);
        document.getElementById(`color${i}`).value = hexColor;
        currentColors[i] = [r, g, b];
    }
    drawGrid();
}

function saveCustomPalette() {
    const paletteName = prompt("Enter a name for this color palette:", "MyPalette");
    if (!paletteName) return;

    const safeName = paletteName.replace(/[^a-zA-Z0-9]/g, '');
    if (!safeName) {
        alert("Please enter a valid palette name.");
        return;
    }

    colorSchemes[safeName] = currentColors.map(c => [...c]);

    const select = document.getElementById('colorScheme');
    const exists = Array.from(select.options).some(opt => opt.value === safeName);

    if (!exists) {
        const option = document.createElement('option');
        option.value = safeName;
        option.textContent = paletteName;
        select.insertBefore(option, select.querySelector('option[value="custom"]'));
    }

    select.value = safeName;
    updateColorScheme();

    alert(`Palette "${paletteName}" saved! (Note: Will be lost on page refresh)`);
}

function loadPreset(preset) {
    running = false;

    const presets = {
        wood: { colors: 'wood', turmites: 5, speed: 20, blur: 1 },
        stone: { colors: 'stone', turmites: 8, speed: 15, blur: 2 },
        organic: { colors: 'organic', turmites: 6, speed: 15, blur: 1 },
        sand: { colors: 'sand', turmites: 7, speed: 20, blur: 3 }
    };

    const p = presets[preset];
    if (p) {
        currentColors = colorSchemes[p.colors];

        document.getElementById('colorScheme').value = p.colors;
        document.getElementById('turmiteCount').value = p.turmites;
        document.getElementById('speed').value = p.speed;
        document.getElementById('blur').value = p.blur;

        document.getElementById('countValue').textContent = p.turmites;
        document.getElementById('speedValue').textContent = p.speed;
        document.getElementById('blurValue').textContent = p.blur;

        speed = p.speed;
        blurAmount = p.blur;

        reset();
        toggleSimulation();
    }
}

function exportTexture() {
    const link = document.createElement('a');
    link.download = `turmite-texture-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
}

initGrid();
initTurmites(5);
drawGrid();
