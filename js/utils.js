// Утилиты для игры CONTRA

class Vec2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(other) {
        this.x += other.x;
        this.y += other.y;
        return this;
    }

    subtract(other) {
        this.x -= other.x;
        this.y -= other.y;
        return this;
    }

    multiply(scalar) {
        this.x *= scalar;
        this.y *= scalar;
        return this;
    }

    clone() {
        return new Vec2(this.x, this.y);
    }

    distance(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
}

class Rect {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    intersects(other) {
        return this.x < other.x + other.width &&
               this.x + this.width > other.x &&
               this.y < other.y + other.height &&
               this.y + this.height > other.y;
    }

    contains(point) {
        return point.x >= this.x &&
               point.x <= this.x + this.width &&
               point.y >= this.y &&
               point.y <= this.y + this.height;
    }

    clone() {
        return new Rect(this.x, this.y, this.width, this.height);
    }
}

// Функция для рисования спрайта (простая версия)
function drawSprite(ctx, spriteData, x, y, width, height, flipped = false) {
    if (spriteData) {
        ctx.save();
        if (flipped) {
            ctx.scale(-1, 1);
            ctx.drawImage(spriteData, -x - width, y, width, height);
        } else {
            ctx.drawImage(spriteData, x, y, width, height);
        }
        ctx.restore();
    }
}

// Простой рендер пиксельного персонажа
function drawPixelSprite(ctx, x, y, width, height, color, pattern = 'player') {
    ctx.fillStyle = color;

    if (pattern === 'player') {
        // Голова
        ctx.fillRect(x + 3, y, 6, 4);
        // Туловище
        ctx.fillRect(x + 2, y + 4, 8, 6);
        // Ноги
        ctx.fillRect(x + 3, y + 10, 2, 4);
        ctx.fillRect(x + 7, y + 10, 2, 4);
        // Оружие
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(x + 10, y + 5, 2, 3);
    } else if (pattern === 'enemy') {
        // Враг - робот
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x + 2, y + 2, 6, 6);
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(x + 3, y + 3, 1, 1);
        ctx.fillRect(x + 7, y + 3, 1, 1);
    } else if (pattern === 'boss') {
        // Босс - большой враг
        ctx.fillStyle = '#ff0080';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(x + 2, y + 2, 4, 4);
        ctx.fillRect(x + width - 6, y + 2, 4, 4);
    }
}

// Простой таймер
class Timer {
    constructor(duration) {
        this.duration = duration;
        this.elapsed = 0;
        this.finished = false;
    }

    update(deltaTime) {
        if (!this.finished) {
            this.elapsed += deltaTime;
            if (this.elapsed >= this.duration) {
                this.finished = true;
            }
        }
        return this.finished;
    }

    reset() {
        this.elapsed = 0;
        this.finished = false;
    }

    getProgress() {
        return Math.min(this.elapsed / this.duration, 1);
    }
}

// Генератор частиц для эффектов
class Particle {
    constructor(x, y, vx, vy, life, color = '#ffff00') {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(vx, vy);
        this.life = life;
        this.maxLife = life;
        this.color = color;
        this.size = 2;
    }

    update(deltaTime) {
        this.pos.add(this.vel);
        this.vel.multiply(0.98); // Затухание
        this.life -= deltaTime;
        return this.life > 0;
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(this.pos.x, this.pos.y, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

// Система частиц
class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emit(x, y, vx, vy, count = 5, color = '#ffff00', life = 0.3) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 30 + Math.random() * 30;
            const velocityX = Math.cos(angle) * speed * vx;
            const velocityY = Math.sin(angle) * speed * vy;
            this.particles.push(new Particle(x, y, velocityX, velocityY, life, color));
        }
    }

    update(deltaTime) {
        this.particles = this.particles.filter(p => p.update(deltaTime));
    }

    draw(ctx) {
        this.particles.forEach(p => p.draw(ctx));
    }

    clear() {
        this.particles = [];
    }
}

// Функция для отображения текстового сообщения
function showMessage(text, duration = 1) {
    const messageEl = document.getElementById('message');
    if (messageEl) {
        messageEl.textContent = text;
        messageEl.style.opacity = '1';
        messageEl.style.animation = 'none';
        setTimeout(() => {
            messageEl.style.animation = 'messageAnimation 1s ease-out';
        }, 10);
    }
}

// Звуки (простая версия)
class SoundManager {
    constructor() {
        this.sounds = {};
        this.enabled = true;
    }

    play(soundName) {
        if (!this.enabled) return;
        // Простой звук через Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.playTone(audioContext, soundName);
        } catch (e) {
            console.log('Audio not available');
        }
    }

    playTone(ctx, soundType) {
        try {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            let frequency, duration;
            
            if (soundType === 'shoot') {
                frequency = 800;
                duration = 0.05;
            } else if (soundType === 'hit') {
                frequency = 200;
                duration = 0.1;
            } else if (soundType === 'jump') {
                frequency = 400;
                duration = 0.15;
            } else if (soundType === 'powerup') {
                frequency = 1000;
                duration = 0.2;
            }

            oscillator.frequency.value = frequency;
            gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + duration);
        } catch (e) {
            // Молчим
        }
    }

    toggle() {
        this.enabled = !this.enabled;
    }
}

// Экспорт для использования в других модулях
window.Vec2 = Vec2;
window.Rect = Rect;
window.Timer = Timer;
window.Particle = Particle;
window.ParticleSystem = ParticleSystem;
window.SoundManager = SoundManager;
window.showMessage = showMessage;
window.drawPixelSprite = drawPixelSprite;
