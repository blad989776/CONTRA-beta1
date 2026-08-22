// Класс платформы
class Platform {
    constructor(x, y, width, height, type = 'normal') {
        this.rect = new Rect(x, y, width, height);
        this.type = type;
        this.color = '#00ff00';

        if (type === 'spike') {
            this.color = '#ff0000';
        } else if (type === 'moving') {
            this.color = '#00ccff';
            this.moveSpeed = 50;
            this.moveRange = 50;
            this.startX = x;
            this.direction = 1;
        }
    }

    update(deltaTime) {
        if (this.type === 'moving') {
            this.rect.x += this.moveSpeed * this.direction * deltaTime;
            
            if (this.rect.x <= this.startX - this.moveRange || 
                this.rect.x >= this.startX + this.moveRange) {
                this.direction *= -1;
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);

        // Обводка
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.rect.x, this.rect.y, this.rect.width, this.rect.height);

        // Шипы
        if (this.type === 'spike') {
            ctx.fillStyle = '#ff6600';
            const spikesCount = Math.floor(this.rect.width / 10);
            for (let i = 0; i < spikesCount; i++) {
                const spikeX = this.rect.x + i * 10 + 5;
                const spikeY = this.rect.y;
                ctx.beginPath();
                ctx.moveTo(spikeX, spikeY);
                ctx.lineTo(spikeX + 3, spikeY + 5);
                ctx.lineTo(spikeX - 3, spikeY + 5);
                ctx.closePath();
                ctx.fill();
            }
        }
    }
}

// Класс врага-спаунер
class EnemySpawner {
    constructor(x, y, enemyType = 'soldier', spawnInterval = 3) {
        this.pos = new Vec2(x, y);
        this.enemyType = enemyType;
        this.spawnInterval = spawnInterval;
        this.spawnTimer = 0;
        this.maxEnemies = 3;
        this.spawnedCount = 0;
        this.isActive = true;
    }

    update(deltaTime, enemyManager) {
        if (!this.isActive) return;

        this.spawnTimer += deltaTime;

        if (this.spawnTimer >= this.spawnInterval && this.spawnedCount < this.maxEnemies) {
            const enemy = new Enemy(this.pos.x, this.pos.y, this.enemyType);
            enemyManager.addEnemy(enemy);
            this.spawnTimer = 0;
            this.spawnedCount++;

            if (this.spawnedCount >= this.maxEnemies) {
                this.isActive = false;
            }
        }
    }

    draw(ctx) {
        if (!this.isActive) return;
        
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(this.pos.x - 2, this.pos.y - 2, 4, 4);
    }
}

// Класс уровня
class Level {
    constructor(levelNumber = 1) {
        this.levelNumber = levelNumber;
        this.platforms = [];
        this.enemies = new EnemyManager();
        this.powerups = new PowerUpManager();
        this.spawners = [];
        this.width = 800;
        this.height = 600;
        this.cleared = false;

        this.createLevel();
    }

    createLevel() {
        if (this.levelNumber === 1) {
            this.createLevel1();
        } else if (this.levelNumber === 2) {
            this.createLevel2();
        } else {
            this.createLevel1(); // По умолчанию уровень 1
        }
    }

    createLevel1() {
        // Земля
        this.platforms.push(new Platform(0, 550, 800, 50, 'normal'));

        // Платформы
        this.platforms.push(new Platform(50, 480, 150, 20, 'normal'));
        this.platforms.push(new Platform(250, 420, 150, 20, 'normal'));
        this.platforms.push(new Platform(450, 380, 150, 20, 'normal'));
        this.platforms.push(new Platform(600, 450, 150, 20, 'normal'));

        // Шипы
        this.platforms.push(new Platform(350, 500, 100, 20, 'spike'));

        // Движущаяся платформа
        this.platforms.push(new Platform(200, 350, 100, 20, 'moving'));

        // Враги
        this.spawners.push(new EnemySpawner(150, 400, 'soldier', 2));
        this.spawners.push(new EnemySpawner(350, 350, 'turret', 1));
        this.spawners.push(new EnemySpawner(650, 350, 'soldier', 2.5));

        // Усиления
        this.powerups.add(new PowerUp(100, 450, 'health'));
        this.powerups.add(new PowerUp(400, 330, 'ammo'));
        this.powerups.add(new PowerUp(700, 400, 'points'));
    }

    createLevel2() {
        // Земля
        this.platforms.push(new Platform(0, 550, 800, 50, 'normal'));

        // Более сложные платформы
        this.platforms.push(new Platform(0, 480, 100, 20, 'normal'));
        this.platforms.push(new Platform(150, 430, 100, 20, 'normal'));
        this.platforms.push(new Platform(300, 380, 100, 20, 'normal'));
        this.platforms.push(new Platform(450, 430, 100, 20, 'normal'));
        this.platforms.push(new Platform(600, 380, 100, 20, 'normal'));
        this.platforms.push(new Platform(700, 480, 100, 20, 'normal'));

        // Много шипов
        this.platforms.push(new Platform(100, 450, 50, 20, 'spike'));
        this.platforms.push(new Platform(400, 400, 50, 20, 'spike'));

        // Движущиеся платформы
        this.platforms.push(new Platform(200, 350, 80, 20, 'moving'));
        this.platforms.push(new Platform(500, 300, 80, 20, 'moving'));

        // Враги
        this.spawners.push(new EnemySpawner(50, 400, 'soldier', 2));
        this.spawners.push(new EnemySpawner(200, 350, 'alien', 2.5));
        this.spawners.push(new EnemySpawner(350, 300, 'turret', 1.5));
        this.spawners.push(new EnemySpawner(550, 350, 'alien', 2.5));
        this.spawners.push(new EnemySpawner(700, 400, 'soldier', 2));

        // Усиления
        this.powerups.add(new PowerUp(75, 400, 'health'));
        this.powerups.add(new PowerUp(250, 320, 'ammo'));
        this.powerups.add(new PowerUp(400, 350, 'points'));
        this.powerups.add(new PowerUp(650, 320, 'health'));

        // Босс �� конце
        const boss = new Enemy(750, 400, 'boss');
        this.enemies.addEnemy(boss);
    }

    update(deltaTime) {
        // Обновление платформ
        this.platforms.forEach(platform => platform.update(deltaTime));

        // Обновление спаунеров
        this.spawners.forEach(spawner => spawner.update(deltaTime, this.enemies));

        // Обновление врагов
        this.enemies.update(deltaTime, null, this.platforms);

        // Обновление усилений
        this.powerups.update(deltaTime);

        // Проверка завершения уровня (все враги спаунены и побеждены)
        const allSpawnersInactive = this.spawners.every(s => !s.isActive);
        const allEnemiesDefeated = this.enemies.count() === 0;
        
        if (allSpawnersInactive && allEnemiesDefeated && !this.cleared) {
            this.cleared = true;
        }
    }

    draw(ctx) {
        // Рисование платформ
        this.platforms.forEach(platform => platform.draw(ctx));

        // Рисование спаунеров
        this.spawners.forEach(spawner => spawner.draw(ctx));

        // Рисование врагов
        this.enemies.draw(ctx);

        // Рисование усилений
        this.powerups.draw(ctx);
    }

    getPlatforms() {
        return this.platforms;
    }

    getEnemies() {
        return this.enemies;
    }

    getPowerUps() {
        return this.powerups;
    }

    isCleared() {
        return this.cleared;
    }

    static createNextLevel(currentLevel) {
        return new Level(currentLevel + 1);
    }
}
