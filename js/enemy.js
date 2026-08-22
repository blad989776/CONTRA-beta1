// Класс врага
class Enemy {
    constructor(x, y, type = 'soldier') {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(0, 0);
        this.type = type;
        this.isAlive = true;
        this.health = 10;

        // Типы врагов
        if (type === 'soldier') {
            this.width = 10;
            this.height = 12;
            this.speed = 50;
            this.shootFreq = 2;
            this.color = '#ff0000';
            this.health = 10;
            this.points = 100;
        } else if (type === 'turret') {
            this.width = 12;
            this.height = 12;
            this.speed = 0;
            this.shootFreq = 1.5;
            this.color = '#ff4400';
            this.health = 20;
            this.points = 200;
        } else if (type === 'alien') {
            this.width = 14;
            this.height = 10;
            this.speed = 80;
            this.shootFreq = 1;
            this.color = '#00ff00';
            this.health = 15;
            this.points = 150;
        } else if (type === 'boss') {
            this.width = 30;
            this.height = 30;
            this.speed = 60;
            this.shootFreq = 3;
            this.color = '#ff00ff';
            this.health = 100;
            this.points = 1000;
        }

        this.direction = 1;
        this.shootCooldown = 1 / this.shootFreq;
        this.bullets = [];
        this.gravity = 400;
        this.isGrounded = false;

        // Поведение
        this.patrolTimer = 0;
        this.patrolRange = 100;
        this.aggroRange = 200;
        this.isAggro = false;
        this.particles = new ParticleSystem();
    }

    update(deltaTime, player, platforms = []) {
        if (!this.isAlive) return;

        // Проверка расстояния до игрока
        const distToPlayer = this.pos.distance(player.pos);
        this.isAggro = distToPlayer < this.aggroRange;

        // Поведение
        if (this.type === 'turret') {
            // Турель только стреляет
            this.shootCooldown -= deltaTime;
            if (this.shootCooldown <= 0) {
                this.shootAtPlayer(player);
                this.shootCooldown = 1 / this.shootFreq;
            }
        } else if (this.type === 'boss') {
            // Босс - сложный враг
            this.updateBoss(deltaTime, player);
        } else {
            // Обычный враг - патруль и погоня
            this.updatePatrol(deltaTime, player);
        }

        // Гравитация
        this.vel.y += this.gravity * deltaTime;
        if (this.vel.y > 300) {
            this.vel.y = 300;
        }

        // Применение скорости
        this.pos.x += this.vel.x * deltaTime;
        this.pos.y += this.vel.y * deltaTime;

        // Коллизия с платформами
        this.isGrounded = false;
        const enemyRect = new Rect(this.pos.x, this.pos.y, this.width, this.height);

        platforms.forEach(platform => {
            if (enemyRect.intersects(platform.rect)) {
                const prevY = this.pos.y - this.vel.y * deltaTime;
                if (prevY + this.height <= platform.rect.y) {
                    this.pos.y = platform.rect.y - this.height;
                    this.vel.y = 0;
                    this.isGrounded = true;
                }
            }
        });

        // Падение за край
        if (this.pos.y > 650) {
            this.isAlive = false;
        }

        // Обновление пуль
        this.bullets = this.bullets.filter(bullet => {
            bullet.update(deltaTime);
            return bullet.isActive;
        });

        this.particles.update(deltaTime);
    }

    updatePatrol(deltaTime, player) {
        if (this.isAggro) {
            // Погоня за игроком
            if (player.pos.x > this.pos.x) {
                this.vel.x = this.speed;
                this.direction = 1;
            } else {
                this.vel.x = -this.speed;
                this.direction = -1;
            }

            // Прыжок если слишком низко
            if (player.pos.y < this.pos.y - 30 && this.isGrounded) {
                this.vel.y = -200;
            }

            // Стрельба
            this.shootCooldown -= deltaTime;
            if (this.shootCooldown <= 0) {
                this.shootAtPlayer(player);
                this.shootCooldown = 1 / this.shootFreq;
            }
        } else {
            // Патруль
            this.patrolTimer += deltaTime;
            this.vel.x = this.speed * this.direction;

            if (this.patrolTimer > 2) {
                this.direction *= -1;
                this.patrolTimer = 0;
            }
        }
    }

    updateBoss(deltaTime, player) {
        // Поведение босса
        if (player.pos.x > this.pos.x) {
            this.vel.x = this.speed;
            this.direction = 1;
        } else {
            this.vel.x = -this.speed;
            this.direction = -1;
        }

        // Прыжок
        if (player.pos.y < this.pos.y - 50 && this.isGrounded && Math.random() < 0.02) {
            this.vel.y = -250;
        }

        // Частые выстрелы
        this.shootCooldown -= deltaTime;
        if (this.shootCooldown <= 0) {
            this.shootAtPlayer(player);
            this.shootCooldown = 1 / this.shootFreq;
        }
    }

    shootAtPlayer(player) {
        const bulletSpeed = 150;
        const bulletX = this.pos.x + this.width / 2;
        const bulletY = this.pos.y + this.height / 2;

        const dx = player.pos.x - this.pos.x;
        const dy = player.pos.y - this.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            const vx = (dx / dist) * bulletSpeed;
            const vy = (dy / dist) * bulletSpeed;
            this.bullets.push(new EnemyBullet(bulletX, bulletY, vx, vy));
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        this.particles.emit(this.pos.x + this.width / 2, this.pos.y + this.height / 2, 0, 0, 5, '#ff8800', 0.3);

        if (this.health <= 0) {
            this.isAlive = false;
        }
    }

    draw(ctx) {
        if (!this.isAlive) return;

        const x = Math.round(this.pos.x);
        const y = Math.round(this.pos.y);

        ctx.fillStyle = this.color;

        if (this.type === 'soldier') {
            // Голова
            ctx.fillRect(x + 2, y, 6, 4);
            // Туловище
            ctx.fillRect(x + 1, y + 4, 8, 6);
            // Ноги
            ctx.fillRect(x + 2, y + 10, 2, 2);
            ctx.fillRect(x + 6, y + 10, 2, 2);
            // Оружие
            ctx.fillStyle = '#ff8800';
            if (this.direction > 0) {
                ctx.fillRect(x + 9, y + 5, 2, 2);
            } else {
                ctx.fillRect(x - 1, y + 5, 2, 2);
            }
        } else if (this.type === 'turret') {
            // Основание
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(x + 2, y + 8, 8, 4);
            // Ствол
            ctx.fillRect(x + 3, y + 4, 2, 4);
            // Глазок
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(x + 5, y + 5, 2, 2);
        } else if (this.type === 'alien') {
            // Инопланетянин
            ctx.fillStyle = '#00ff00';
            // Голова (треугольник)
            ctx.fillRect(x + 3, y + 2, 8, 4);
            // Туловище
            ctx.fillRect(x + 2, y + 6, 10, 4);
            // Глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(x + 4, y + 4, 2, 2);
            ctx.fillRect(x + 8, y + 4, 2, 2);
        } else if (this.type === 'boss') {
            // Босс
            ctx.fillStyle = '#ff00ff';
            // Туловище
            ctx.fillRect(x + 5, y + 5, 20, 20);
            // Глаза
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(x + 8, y + 8, 4, 4);
            ctx.fillRect(x + 18, y + 8, 4, 4);
            // Рот
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(x + 12, y + 18, 6, 2);
        }

        // Рисование пуль врага
        this.bullets.forEach(bullet => bullet.draw(ctx));

        // Частицы
        this.particles.draw(ctx);
    }

    getRect() {
        return new Rect(this.pos.x, this.pos.y, this.width, this.height);
    }

    getBullets() {
        return this.bullets;
    }

    die() {
        this.isAlive = false;
        for (let i = 0; i < 10; i++) {
            this.particles.emit(
                this.pos.x + this.width / 2,
                this.pos.y + this.height / 2,
                Math.random() - 0.5,
                Math.random() - 0.5,
                1,
                this.color,
                0.5
            );
        }
    }
}

// Класс пули врага
class EnemyBullet {
    constructor(x, y, vx, vy) {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(vx, vy);
        this.isActive = true;
        this.lifetime = 3;
        this.age = 0;
        this.width = 3;
        this.height = 3;
    }

    update(deltaTime) {
        this.pos.add(this.vel.clone().multiply(deltaTime));
        this.age += deltaTime;

        if (this.pos.x < -10 || this.pos.x > 810 || this.pos.y < -10 || this.pos.y > 610) {
            this.isActive = false;
        }

        if (this.age > this.lifetime) {
            this.isActive = false;
        }
    }

    draw(ctx) {
        ctx.fillStyle = '#ff6600';
        ctx.fillRect(Math.round(this.pos.x), Math.round(this.pos.y), this.width, this.height);
    }

    getRect() {
        return new Rect(this.pos.x, this.pos.y, this.width, this.height);
    }
}

// Класс для группы врагов
class EnemyManager {
    constructor() {
        this.enemies = [];
    }

    addEnemy(enemy) {
        this.enemies.push(enemy);
    }

    update(deltaTime, player, platforms) {
        this.enemies = this.enemies.filter(enemy => enemy.isAlive);

        this.enemies.forEach(enemy => {
            enemy.update(deltaTime, player, platforms);
        });
    }

    draw(ctx) {
        this.enemies.forEach(enemy => enemy.draw(ctx));
    }

    getEnemies() {
        return this.enemies;
    }

    getAllBullets() {
        let bullets = [];
        this.enemies.forEach(enemy => {
            bullets = bullets.concat(enemy.getBullets());
        });
        return bullets;
    }

    clear() {
        this.enemies = [];
    }

    count() {
        return this.enemies.length;
    }
}
