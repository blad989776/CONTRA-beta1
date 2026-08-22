// Класс Игрока
class Player {
    constructor(x, y, gameWidth, gameHeight) {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(0, 0);
        this.width = 12;
        this.height = 14;
        this.gameWidth = gameWidth;
        this.gameHeight = gameHeight;

        // Параметры движения
        this.moveSpeed = 120; // пиксели в секунду
        this.jumpPower = 250;
        this.gravity = 400;
        this.maxFallSpeed = 300;

        // Состояние
        this.isJumping = false;
        this.isGrounded = false;
        this.direction = 1; // 1 = вправо, -1 = влево
        this.isAlive = true;
        this.canJump = true;

        // Здоровье
        this.health = 100;
        this.maxHealth = 100;
        this.invulnerableTimer = 0;
        this.invulnerableTime = 1; // секунды

        // Управление
        this.input = {
            left: false,
            right: false,
            jump: false,
            shoot: false,
            weaponUp: false,
            weaponDown: false
        };

        // Оружие
        this.currentWeapon = 0;
        this.weapons = ['machinegun', 'spread', 'laser'];
        this.weaponNames = ['ПУЛЕМЕТ', 'РАЗБРОС', 'ЛАЗЕР'];
        this.bullets = [];
        this.shootCooldown = 0;
        this.shootDelay = 0.08;

        // Анимация
        this.animFrame = 0;
        this.animTimer = 0;

        // Эффекты
        this.particles = new ParticleSystem();
        this.sounds = new SoundManager();

        // Набор очков за врагов
        this.score = 0;
    }

    handleInput(keys) {
        this.input.left = keys['a'] || keys['ArrowLeft'];
        this.input.right = keys['d'] || keys['ArrowRight'];
        this.input.jump = keys['w'] || keys[' '];
        this.input.shoot = keys['x'];
        this.input.weaponUp = keys['q'];
        this.input.weaponDown = keys['e'];
    }

    update(deltaTime, platforms = []) {
        if (!this.isAlive) return;

        // Обновление неуязвимости
        if (this.invulnerableTimer > 0) {
            this.invulnerableTimer -= deltaTime;
        }

        // Горизонтальное движение
        let moveX = 0;
        if (this.input.left) {
            moveX = -this.moveSpeed;
            this.direction = -1;
        }
        if (this.input.right) {
            moveX = this.moveSpeed;
            this.direction = 1;
        }

        this.vel.x = moveX;

        // Прыжок
        if (this.input.jump && this.isGrounded && this.canJump) {
            this.vel.y = -this.jumpPower;
            this.isJumping = true;
            this.isGrounded = false;
            this.canJump = false;
            this.sounds.play('jump');
        }
        
        // Сброс возможности прыжка при отпускании клавиши
        if (!this.input.jump) {
            this.canJump = true;
        }

        // Гравитация
        this.vel.y += this.gravity * deltaTime;
        if (this.vel.y > this.maxFallSpeed) {
            this.vel.y = this.maxFallSpeed;
        }

        // Применение скорости
        this.pos.x += this.vel.x * deltaTime;
        this.pos.y += this.vel.y * deltaTime;

        // Границы уровня (по горизонтали)
        if (this.pos.x < 0) {
            this.pos.x = 0;
            this.vel.x = 0;
        }
        if (this.pos.x + this.width > this.gameWidth) {
            this.pos.x = this.gameWidth - this.width;
            this.vel.x = 0;
        }

        // Проверка коллизии с платформами
        this.isGrounded = false;
        const playerRect = new Rect(this.pos.x, this.pos.y, this.width, this.height);

        platforms.forEach(platform => {
            if (playerRect.intersects(platform.rect)) {
                // Проверяем, падает ли игрок с верху
                const prevY = this.pos.y - this.vel.y * deltaTime;
                if (prevY + this.height <= platform.rect.y + 2) {
                    this.pos.y = platform.rect.y - this.height;
                    this.vel.y = 0;
                    this.isGrounded = true;
                    this.isJumping = false;
                } else if (prevY >= platform.rect.y + platform.rect.height - 2) {
                    // Удар головой в потолок
                    this.pos.y = platform.rect.y + platform.rect.height;
                    this.vel.y = 0;
                } else {
                    // Боковые столкновения
                    if (this.vel.x > 0) {
                        this.pos.x = platform.rect.x - this.width;
                    } else if (this.vel.x < 0) {
                        this.pos.x = platform.rect.x + platform.rect.width;
                    }
                    this.vel.x = 0;
                }
            }
        });

        // Падение за край
        if (this.pos.y > this.gameHeight + 50) {
            this.takeDamage(100);
        }

        // Стрельба
        this.shootCooldown -= deltaTime;
        if (this.input.shoot && this.shootCooldown <= 0) {
            this.shoot();
            this.shootCooldown = this.shootDelay;
        }

        // Переключение оружия
        if (this.input.weaponUp) {
            this.currentWeapon = (this.currentWeapon + 1) % this.weapons.length;
            this.input.weaponUp = false;
        }
        if (this.input.weaponDown) {
            this.currentWeapon = (this.currentWeapon - 1 + this.weapons.length) % this.weapons.length;
            this.input.weaponDown = false;
        }

        // Обновление пуль
        this.bullets = this.bullets.filter(bullet => {
            bullet.update(deltaTime);
            return bullet.isActive;
        });

        // Обновление частиц
        this.particles.update(deltaTime);

        // Анимация
        this.animTimer += deltaTime;
        if (this.animTimer > 0.1) {
            this.animFrame = (this.animFrame + 1) % 4;
            this.animTimer = 0;
        }
    }

    shoot() {
        const bulletSpeed = 300;
        const bulletX = this.pos.x + (this.direction > 0 ? this.width : 0);
        const bulletY = this.pos.y + this.height / 2;

        const weapon = this.weapons[this.currentWeapon];

        if (weapon === 'machinegun') {
            this.bullets.push(new Bullet(bulletX, bulletY, this.direction * bulletSpeed, 0, 'machinegun'));
        } else if (weapon === 'spread') {
            for (let i = -1; i <= 1; i++) {
                const angle = (Math.PI / 6) * i;
                const vx = Math.cos(angle) * bulletSpeed * this.direction;
                const vy = Math.sin(angle) * bulletSpeed;
                this.bullets.push(new Bullet(bulletX, bulletY, vx, vy, 'spread'));
            }
        } else if (weapon === 'laser') {
            this.bullets.push(new Bullet(bulletX, bulletY, this.direction * bulletSpeed * 1.5, 0, 'laser'));
        }

        this.particles.emit(bulletX, bulletY, this.direction * 0.5, 0, 3, '#ffff00', 0.2);
        this.sounds.play('shoot');
    }

    takeDamage(amount) {
        if (this.invulnerableTimer > 0) return;

        this.health -= amount;
        this.invulnerableTimer = this.invulnerableTime;
        this.particles.emit(this.pos.x + this.width / 2, this.pos.y + this.height / 2, 0, 0, 8, '#ff0000', 0.3);
        this.sounds.play('hit');

        if (this.health <= 0) {
            this.isAlive = false;
            this.health = 0;
        }
    }

    heal(amount) {
        this.health = Math.min(this.health + amount, this.maxHealth);
        this.particles.emit(this.pos.x + this.width / 2, this.pos.y + this.height / 2, 0, -1, 5, '#00ff00', 0.3);
        this.sounds.play('powerup');
    }

    draw(ctx) {
        // Эффект мигания при неуязвимости
        if (this.invulnerableTimer > 0 && Math.sin(this.invulnerableTimer * 10) < 0) {
            return;
        }

        const x = Math.round(this.pos.x);
        const y = Math.round(this.pos.y);

        // Рисование персонажа
        ctx.fillStyle = '#00ff00';
        
        // Голова
        ctx.fillRect(x + 3, y, 6, 4);
        // Туловище
        ctx.fillStyle = '#00cc00';
        ctx.fillRect(x + 2, y + 4, 8, 6);
        // Ноги
        ctx.fillStyle = '#009900';
        ctx.fillRect(x + 3, y + 10, 2, 4);
        ctx.fillRect(x + 7, y + 10, 2, 4);
        // Оружие
        ctx.fillStyle = '#ffcc00';
        if (this.direction > 0) {
            ctx.fillRect(x + 10, y + 5, 2, 3);
        } else {
            ctx.fillRect(x, y + 5, 2, 3);
        }

        // Полоса здоровья
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x - 2, y - 5, this.width + 4, 2);
        ctx.fillStyle = '#00ff00';
        const healthWidth = (this.health / this.maxHealth) * (this.width + 4);
        ctx.fillRect(x - 2, y - 5, healthWidth, 2);

        // Рисование пуль
        this.bullets.forEach(bullet => bullet.draw(ctx));

        // Рисование частиц
        this.particles.draw(ctx);
    }

    getRect() {
        return new Rect(this.pos.x, this.pos.y, this.width, this.height);
    }

    getBullets() {
        return this.bullets;
    }

    addScore(points) {
        this.score += points;
    }

    getWeaponName() {
        return this.weaponNames[this.currentWeapon];
    }

    getHealth() {
        return this.health;
    }

    getMaxHealth() {
        return this.maxHealth;
    }
}

// Класс пули
class Bullet {
    constructor(x, y, vx, vy, type = 'machinegun') {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(vx, vy);
        this.type = type;
        this.isActive = true;
        this.lifetime = 5; // секунды
        this.age = 0;

        if (type === 'machinegun') {
            this.width = 4;
            this.height = 2;
            this.color = '#ffff00';
            this.damage = 10;
        } else if (type === 'spread') {
            this.width = 3;
            this.height = 3;
            this.color = '#ffcc00';
            this.damage = 8;
        } else if (type === 'laser') {
            this.width = 6;
            this.height = 1;
            this.color = '#00ff00';
            this.damage = 20;
        }
    }

    update(deltaTime) {
        this.pos.add(this.vel.clone().multiply(deltaTime));
        this.age += deltaTime;

        // Применение гравитации (только для разброса)
        if (this.type === 'spread') {
            this.vel.y += 150 * deltaTime; // Гравитация для разброса
        }

        // Деактивация пули за границами
        if (this.pos.x < -10 || this.pos.x > 810 || this.pos.y < -10 || this.pos.y > 610) {
            this.isActive = false;
        }

        if (this.age > this.lifetime) {
            this.isActive = false;
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(Math.round(this.pos.x), Math.round(this.pos.y), this.width, this.height);
    }

    getRect() {
        return new Rect(this.pos.x, this.pos.y, this.width, this.height);
    }

    getDamage() {
        return this.damage;
    }
}
