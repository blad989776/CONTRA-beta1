// Главный класс игры CONTRA
class ContraGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;

        // Состояние игры
        this.gameState = 'playing'; // playing, paused, gameOver
        this.currentLevel = 1;
        this.totalScore = 0;
        this.lives = 3;

        // Игровые объекты
        this.player = new Player(100, 400, this.width, this.height);
        this.level = new Level(this.currentLevel);

        // Управление
        this.keys = {};
        this.setupInputHandlers();

        // Время
        this.lastTime = Date.now();
        this.deltaTime = 0;

        // Анимация
        this.animationFrameId = null;

        // Запуск игры
        this.start();
    }

    setupInputHandlers() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;

            // Пауза
            if (e.key === 'Escape') {
                this.togglePause();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    }

    start() {
        this.gameLoop();
    }

    gameLoop() {
        // Расчет времени между кадрами
        const currentTime = Date.now();
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Ограничение максимального deltaTime
        if (this.deltaTime > 0.05) {
            this.deltaTime = 0.05;
        }

        // Обновление
        if (this.gameState === 'playing') {
            this.update(this.deltaTime);
        }

        // Рендеринг
        this.render();

        // Продолжение цикла
        this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
    }

    update(deltaTime) {
        // Обновление управления игрока
        this.player.handleInput(this.keys);

        // Обновление игрока
        this.player.update(deltaTime, this.level.getPlatforms());

        // Обно��ление уровня
        this.level.update(deltaTime);

        // Получение врагов
        const enemies = this.level.getEnemies().getEnemies();

        // Обновляем врагов с информацией об игроке
        enemies.forEach(enemy => {
            enemy.update(deltaTime, this.player, this.level.getPlatforms());
        });

        // Проверка коллизий пуль игрока с врагами
        this.checkPlayerBulletCollisions();

        // Проверка коллизий пуль врагов с игроком
        this.checkEnemyBulletCollisions();

        // Проверка коллизий врагов с игроком
        this.checkEnemyCollisions();

        // Проверка коллизий шипов
        this.checkSpikeCollisions();

        // Проверка сбора усилений
        this.checkPowerUpCollisions();

        // Проверка завершения уровня
        if (this.level.isCleared()) {
            this.levelCleared();
        }

        // Проверка смерти игрока
        if (!this.player.isAlive) {
            this.playerDied();
        }

        // Обновление UI
        this.updateUI();
    }

    checkPlayerBulletCollisions() {
        const playerBullets = this.player.getBullets();
        const enemies = this.level.getEnemies().getEnemies();

        playerBullets.forEach((bullet, bulletIndex) => {
            enemies.forEach((enemy, enemyIndex) => {
                if (bullet.getRect().intersects(enemy.getRect())) {
                    enemy.takeDamage(bullet.type === 'laser' ? 20 : 10);
                    bullet.isActive = false;

                    if (!enemy.isAlive) {
                        this.player.addScore(enemy.points);
                        this.totalScore += enemy.points;
                    }
                }
            });
        });
    }

    checkEnemyBulletCollisions() {
        const enemies = this.level.getEnemies().getEnemies();
        const playerRect = this.player.getRect();

        enemies.forEach(enemy => {
            enemy.getBullets().forEach((bullet) => {
                if (bullet.getRect().intersects(playerRect)) {
                    this.player.takeDamage(5);
                    bullet.isActive = false;
                }
            });
        });
    }

    checkEnemyCollisions() {
        const playerRect = this.player.getRect();
        const enemies = this.level.getEnemies().getEnemies();

        enemies.forEach(enemy => {
            if (enemy.getRect().intersects(playerRect)) {
                this.player.takeDamage(10);
                enemy.takeDamage(5); // Враг тоже получает урон при столкновении
            }
        });
    }

    checkSpikeCollisions() {
        const playerRect = this.player.getRect();
        const platforms = this.level.getPlatforms();

        platforms.forEach(platform => {
            if (platform.type === 'spike' && platform.rect.intersects(playerRect)) {
                this.player.takeDamage(20);
            }
        });
    }

    checkPowerUpCollisions() {
        const playerRect = this.player.getRect();
        const powerups = this.level.getPowerUps().checkCollisions(playerRect);

        powerups.forEach(powerup => {
            if (powerup.type === 'health') {
                this.player.heal(powerup.value);
                showMessage('+' + powerup.value + ' HP');
            } else if (powerup.type === 'ammo') {
                this.totalScore += powerup.value;
                showMessage('+' + powerup.value + ' ОЧКОВ');
            } else if (powerup.type === 'points') {
                this.totalScore += powerup.value;
                this.player.addScore(powerup.value);
                showMessage('+' + powerup.value + ' ОЧКОВ');
            }
        });
    }

    levelCleared() {
        this.gameState = 'paused';
        const message = 'УРОВЕНЬ ' + this.currentLevel + ' ПРОЙДЕН!';
        showMessage(message, 2);

        setTimeout(() => {
            this.nextLevel();
        }, 2000);
    }

    playerDied() {
        this.lives--;

        if (this.lives <= 0) {
            this.gameOver();
        } else {
            this.gameState = 'paused';
            showMessage('ЖИЗНЬ ПОТЕРЯНА! ' + this.lives + ' осталось');

            setTimeout(() => {
                this.restartLevel();
            }, 2000);
        }
    }

    nextLevel() {
        this.currentLevel++;
        this.level = new Level(this.currentLevel);
        this.player = new Player(100, 400, this.width, this.height);
        this.gameState = 'playing';
    }

    restartLevel() {
        this.level = new Level(this.currentLevel);
        this.player = new Player(100, 400, this.width, this.height);
        this.gameState = 'playing';
    }

    gameOver() {
        this.gameState = 'gameOver';
        const gameOverMenu = document.getElementById('gameOverMenu');
        document.getElementById('finalScore').textContent = this.totalScore;
        gameOverMenu.classList.remove('hidden');
    }

    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            document.getElementById('pauseMenu').classList.remove('hidden');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            document.getElementById('pauseMenu').classList.add('hidden');
        }
    }

    updateUI() {
        document.getElementById('lives').textContent = Math.max(0, this.lives);
        document.getElementById('score').textContent = this.totalScore;
        document.getElementById('level').textContent = this.currentLevel;
        document.getElementById('weapon').textContent = this.player.getWeaponName();
    }

    render() {
        // Очистка холста
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Рисование уровня
        this.level.draw(this.ctx);

        // Рисование игрока
        this.player.draw(this.ctx);

        // Простая сетка для ретро эффекта
        this.drawGrid();
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 255, 0, 0.05)';
        this.ctx.lineWidth = 1;

        // Вертикальные линии
        for (let x = 0; x < this.width; x += 20) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }

        // Горизонтальные линии
        for (let y = 0; y < this.height; y += 20) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    stop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
    }
}

// Инициализация игры при загрузке страницы
let game;

window.addEventListener('load', () => {
    game = new ContraGame();
});

// Остановка игры при выгрузке страницы
window.addEventListener('beforeunload', () => {
    if (game) {
        game.stop();
    }
});
