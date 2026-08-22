// Система оружия
class Weapon {
    constructor(type = 'machinegun') {
        this.type = type;
        this.ammo = Infinity;
        this.fireRate = 0.1;
        this.cooldown = 0;

        if (type === 'machinegun') {
            this.name = 'ПУЛЕМЕТ';
            this.fireRate = 0.08;
            this.damage = 10;
        } else if (type === 'spread') {
            this.name = 'РАЗБРОС';
            this.fireRate = 0.15;
            this.damage = 8;
        } else if (type === 'laser') {
            this.name = 'ЛАЗЕР';
            this.fireRate = 0.12;
            this.damage = 20;
        }
    }

    canFire() {
        return this.cooldown <= 0 && this.ammo > 0;
    }

    update(deltaTime) {
        this.cooldown -= deltaTime;
    }

    fire() {
        if (this.canFire()) {
            this.cooldown = this.fireRate;
            if (this.ammo !== Infinity) {
                this.ammo--;
            }
            return true;
        }
        return false;
    }

    addAmmo(amount) {
        if (this.ammo !== Infinity) {
            this.ammo += amount;
        }
    }
}

// Класс усиления
class PowerUp {
    constructor(x, y, type = 'health') {
        this.pos = new Vec2(x, y);
        this.type = type;
        this.width = 8;
        this.height = 8;
        this.isActive = true;
        this.floatTimer = 0;
        this.floatSpeed = 2;

        if (type === 'health') {
            this.color = '#00ff00';
            this.value = 25;
        } else if (type === 'ammo') {
            this.color = '#ffff00';
            this.value = 50;
        } else if (type === 'points') {
            this.color = '#ff00ff';
            this.value = 500;
        }
    }

    update(deltaTime) {
        this.floatTimer += deltaTime;
        this.pos.y -= Math.sin(this.floatTimer * this.floatSpeed) * 0.5;
    }

    draw(ctx) {
        const x = Math.round(this.pos.x);
        const y = Math.round(this.pos.y);

        ctx.fillStyle = this.color;
        ctx.fillRect(x, y, this.width, this.height);

        // Обводка
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, this.width, this.height);
    }

    getRect() {
        return new Rect(this.pos.x, this.pos.y, this.width, this.height);
    }
}

// Менеджер усилений
class PowerUpManager {
    constructor() {
        this.powerups = [];
    }

    add(powerup) {
        this.powerups.push(powerup);
    }

    update(deltaTime) {
        this.powerups.forEach(pu => pu.update(deltaTime));
        this.powerups = this.powerups.filter(pu => pu.isActive && pu.pos.y < 650);
    }

    draw(ctx) {
        this.powerups.forEach(pu => pu.draw(ctx));
    }

    checkCollisions(playerRect) {
        const collected = [];
        this.powerups = this.powerups.filter(pu => {
            if (pu.getRect().intersects(playerRect)) {
                collected.push(pu);
                return false;
            }
            return true;
        });
        return collected;
    }

    clear() {
        this.powerups = [];
    }
}
