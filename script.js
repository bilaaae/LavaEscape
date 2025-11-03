const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
    

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        let currentUsername = '';
        let gameStarted = false;
        let gameRunning = false;
        let camera = { y: 0 };
        let lavaHeight = canvas.height;
        let lavaSpeed = 0.1;
        let startTime = Date.now();
        let gameTime = 0;
        let score = 0;

        const player = {
            x: canvas.width / 2,
            y: canvas.height - 200,
            width: 20,
            height: 40,
            velX: 0,
            velY: 0,
            speed: 5,
            jumpPower: 25,
            onGround: false,
            color: '#228B22',
            hasJetpack: false,
            jetpackTime: 0
        };

        let platforms = [];
        let jetpacks = [];
        let particles = [];
        let lavaParticles = [];
        let smokeParticles = [];
        const keys = {};

        const PLATFORM_TYPES = {
            NORMAL: 'normal',
            CRUMBLING: 'crumbling',
            MOVING: 'moving',
            TRAP: 'trap'
        };

        // Navigation functions
        function showHome() {
            hideAllScreens();
            document.getElementById('homeScreen').classList.remove('hidden');
        }

        function showTutorial() {
            hideAllScreens();
            document.getElementById('tutorialScreen').classList.remove('hidden');
        }

        function showUsernameScreen() {
            hideAllScreens();
            document.getElementById('usernameScreen').classList.remove('hidden');
            document.getElementById('usernameInput').value = '';
            document.getElementById('usernameInput').focus();
            document.getElementById('startGameBtn').disabled = true;
        }

        function showLeaderboardScreen() {
            hideAllScreens();
            displayFullLeaderboard();
            document.getElementById('leaderboardScreen').classList.remove('hidden');
        }

        function hideAllScreens() {
            document.getElementById('homeScreen').classList.add('hidden');
            document.getElementById('tutorialScreen').classList.add('hidden');
            document.getElementById('usernameScreen').classList.add('hidden');
            document.getElementById('leaderboardScreen').classList.add('hidden');
        }

        function backToHome() {
            document.getElementById('gameOver').style.display = 'none';
            document.querySelector('.ui').classList.add('hidden');
            document.querySelector('.controls').classList.add('hidden');
            showHome();
            gameStarted = false;
            gameRunning = false;
        }

        // Event listeners
        document.getElementById('btnStart').addEventListener('click', showTutorial);
        document.getElementById('btnLeaderboard').addEventListener('click', showLeaderboardScreen);
        document.getElementById('btnContinue').addEventListener('click', showUsernameScreen);
        document.getElementById('btnBackToHome1').addEventListener('click', showHome);
        document.getElementById('btnBackToTutorial').addEventListener('click', showTutorial);
        document.getElementById('btnBackToHome2').addEventListener('click', showHome);
        document.getElementById('btnHomeFromGameOver').addEventListener('click', backToHome);

        const usernameInput = document.getElementById('usernameInput');
        const startGameBtn = document.getElementById('startGameBtn');

        usernameInput.addEventListener('input', () => {
            startGameBtn.disabled = usernameInput.value.trim().length === 0;
        });

        usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && usernameInput.value.trim().length > 0) {
                startGame();
            }
        });

        startGameBtn.addEventListener('click', startGame);

        function startGame() {
            const username = usernameInput.value.trim();
            if (username.length === 0) return;
            
            currentUsername = username;
            document.getElementById('currentPlayer').textContent = currentUsername;
            hideAllScreens();
            document.querySelector('.ui').classList.remove('hidden');
            document.querySelector('.controls').classList.remove('hidden');
            gameStarted = true;
            gameRunning = true;
            
            player.x = canvas.width / 2;
            player.y = canvas.height - 200;
            player.velX = 0;
            player.velY = 0;
            player.onGround = false;
            player.hasJetpack = false;
            player.jetpackTime = 0;
            camera.y = 0;
            lavaHeight = canvas.height;
            lavaSpeed = 0.1;
            startTime = Date.now();
            gameTime = 0;
            score = 0;
            particles = [];
            lavaParticles = [];
            smokeParticles = [];
            
            initPlatforms();
        }

        class Platform {
            constructor(x, y, width, type = PLATFORM_TYPES.NORMAL) {
                this.x = x;
                this.y = y;
                this.width = width;
                this.height = 15;
                this.type = type;
                this.health = type === PLATFORM_TYPES.CRUMBLING ? 200 : 2000;
                this.moveDirection = Math.random() > 0.5 ? 1 : -1;
                this.moveSpeed = 5;
                this.trapActive = false;
                this.trapTimer = 5;
            }

            update() {
                if (this.type === PLATFORM_TYPES.MOVING) {
                    this.x += this.moveDirection * this.moveSpeed;
                    if (this.x <= 0 || this.x + this.width >= canvas.width) {
                        this.moveDirection *= -1;
                    }
                }

                if (this.type === PLATFORM_TYPES.CRUMBLING && this.health < 100) {
                    this.health -= 2;
                    if (this.health <= 0) {
                        this.crumble();
                    }
                }

                if (this.type === PLATFORM_TYPES.TRAP) {
                    this.trapTimer++;
                    if (this.trapTimer > 260) {
                        this.trapActive = !this.trapActive;
                        this.trapTimer = 0;
                    }
                }
            }

            crumble() {
                for (let i = 0; i < 500; i++) {
                    particles.push({
                        x: this.x + Math.random() * this.width,
                        y: this.y,
                        velX: (Math.random() - 0.5) * 8,
                        velY: Math.random() * -5,
                        life: 100,
                        color: '#4B3621'
                    });
                }
            }

            draw() {
                let color;
                switch (this.type) {
                    case PLATFORM_TYPES.NORMAL:
                        color = '#4A4A4A';
                        break;
                    case PLATFORM_TYPES.CRUMBLING:
                        if (this.health > 100) color = '#8B4513';
                        else if (this.health > 50) color = '#A0522D';
                        else color = '#CD853F';
                        break;
                    case PLATFORM_TYPES.MOVING:
                        color = '#4169E1';
                        break;
                    case PLATFORM_TYPES.TRAP:
                        color = this.trapActive ? '#FF0000' : '#32CD32';
                        break;
                }

                ctx.fillStyle = color;
                ctx.fillRect(this.x, this.y - camera.y, this.width, this.height);

                if (this.type === PLATFORM_TYPES.CRUMBLING && this.health < 100) {
                    ctx.fillStyle = '#FF4500';
                    ctx.fillRect(this.x, this.y - camera.y, this.width, 2);
                }

                if (this.type === PLATFORM_TYPES.TRAP && this.trapActive) {
                    ctx.fillStyle = '#FF6B35';
                    for (let i = 0; i < this.width; i += 10) {
                        ctx.fillRect(this.x + i, this.y - camera.y - 5, 5, 5);
                    }
                }
            }
        }

        class Jetpack {
            constructor(x, y) {
                this.x = x;
                this.y = y;
                this.width = 30;
                this.height = 30;
                this.collected = false;
            }

            draw() {
                if (!this.collected) {
                    ctx.fillStyle = "gold";
                    ctx.beginPath();
                    ctx.rect(this.x, this.y - camera.y, this.width, this.height);
                    ctx.fill();

                    ctx.fillStyle = "black";
                    ctx.font = "16px Arial";
                    ctx.fillText("🚀", this.x + 5, this.y - camera.y + 22);
                }
            }
        }

        function initPlatforms() {
            platforms = [];
            jetpacks = [];

            platforms.push(new Platform(canvas.width / 2 - 100, canvas.height - 100, 200, PLATFORM_TYPES.NORMAL));

            for (let i = 1; i < 50; i++) {
                const x = Math.random() * (canvas.width - 150);
                const y = canvas.height - 100 - (i * 80);
                const width = 100 + Math.random() * 100;

                let type = PLATFORM_TYPES.NORMAL;
                const rand = Math.random();
                if (rand < 0.2) type = PLATFORM_TYPES.CRUMBLING;
                else if (rand < 0.35) type = PLATFORM_TYPES.MOVING;
                else if (rand < 0.45) type = PLATFORM_TYPES.TRAP;

                const platform = new Platform(x, y, width, type);
                platforms.push(platform);

                if (Math.random() < 0.1) {
                    jetpacks.push(new Jetpack(platform.x + platform.width / 2, platform.y - 40));
                }
            }
        }

        window.addEventListener('keydown', (e) => {
            if (!gameStarted) return;
            keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') {
                e.preventDefault();
                if (player.onGround) {
                    player.velY = -player.jumpPower;
                    player.onGround = false;
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            keys[e.key.toLowerCase()] = false;
        });

        function spawnLavaParticles() {
            if (Math.random() < 0.3) {
                lavaParticles.push({
                    x: Math.random() * canvas.width,
                    y: lavaHeight,
                    velX: (Math.random() - 0.5) * 2,
                    velY: -(Math.random() * 5 + 3),
                    life: 60,
                    color: Math.random() > 0.5 ? "#FFA500" : "#FFD700"
                });
            }
        }

        function updateLavaParticles() {
            for (let i = lavaParticles.length - 1; i >= 0; i--) {
                let p = lavaParticles[i];
                p.x += p.velX;
                p.y += p.velY;
                p.velY += 0.2;
                p.life--;
                if (p.life <= 0) lavaParticles.splice(i, 1);
            }
        }

        function drawLavaParticles() {
            lavaParticles.forEach(p => {
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.life / 60;
                ctx.beginPath();
                ctx.arc(p.x, p.y - camera.y, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            });
        }

        function spawnSmoke() {
            if (Math.random() < 0.1) {
                smokeParticles.push({
                    x: Math.random() * canvas.width,
                    y: lavaHeight,
                    velY: -(Math.random() * 1 + 0.5),
                    life: 100,
                    size: Math.random() * 20 + 10
                });
            }
        }

        function updateSmoke() {
            for (let i = smokeParticles.length - 1; i >= 0; i--) {
                let s = smokeParticles[i];
                s.y += s.velY;
                s.life--;
                if (s.life <= 0) smokeParticles.splice(i, 1);
            }
        }

        function drawSmoke() {
            smokeParticles.forEach(s => {
                ctx.fillStyle = "rgba(50, 50, 50, " + (s.life / 100) + ")";
                ctx.beginPath();
                ctx.arc(s.x, s.y - camera.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        function lavaExplosion() {
            if (Math.random() < 0.005) {
                for (let i = 0; i < 40; i++) {
                    lavaParticles.push({
                        x: Math.random() * canvas.width,
                        y: lavaHeight,
                        velX: (Math.random() - 0.5) * 6,
                        velY: -(Math.random() * 8 + 5),
                        life: 80,
                        color: Math.random() > 0.5 ? "#FF4500" : "#FFD700"
                    });
                }
            }
        }

        function updateParticles() {
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.velX;
                p.y += p.velY;
                p.velY += 0.3;
                p.life--;
                if (p.life <= 0) particles.splice(i, 1);
            }
        }

        function drawParticles() {
            particles.forEach(p => {
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.life / 60;
                ctx.fillRect(p.x, p.y - camera.y, 3, 3);
                ctx.globalAlpha = 1;
            });
        }

        function checkCollisions() {
            player.onGround = false;
            
            platforms.forEach((platform, index) => {
                if (platform.health <= 0) {
                    platforms.splice(index, 1);
                    return;
                }

                if (player.x < platform.x + platform.width &&
                    player.x + player.width > platform.x &&
                    player.y < platform.y + platform.height &&
                    player.y + player.height > platform.y) {
                    
                    if (player.velY > 0 && player.y < platform.y) {
                        player.y = platform.y - player.height;
                        player.velY = 0;
                        player.onGround = true;
                        stopJetpackWarningSound();

                        if (platform.type === PLATFORM_TYPES.CRUMBLING) {
                            platform.health -= 5;
                        }
                        
                        if (platform.type === PLATFORM_TYPES.TRAP && platform.trapActive) {
                            for (let i = 0; i < 20; i++) {
                                particles.push({
                                    x: player.x + player.width/2,
                                    y: player.y + player.height/2,
                                    velX: (Math.random() - 0.5) * 12,
                                    velY: (Math.random() - 0.5) * 12,
                                    life: 45,
                                    color: '#FF0000'
                                });

                            
                            }
                            gameOver();
                            return;
                        }

                        if (platform.type === PLATFORM_TYPES.MOVING) {
                            player.x += platform.moveDirection * platform.moveSpeed;
                        }
                    }
                }
            });

            jetpacks.forEach(jetpack => {
                if (!jetpack.collected &&
                    player.x < jetpack.x + jetpack.width &&
                    player.x + player.width > jetpack.x &&
                    player.y < jetpack.y + jetpack.height &&
                    player.y + player.height > jetpack.y) {
                    
                    jetpack.collected = true;
                    player.hasJetpack = true;
                    player.jetpackTime = 500;
                }
            });
        }

        function update() {
            if (!gameRunning) return;

            if (keys['a'] || keys['arrowleft']) {
                player.velX = -player.speed;
            } else if (keys['d'] || keys['arrowright']) {
                player.velX = player.speed;
            } else {
                player.velX *= 0.8;
            }

            player.x += player.velX;
            player.y += player.velY;

            if (player.x < 0) player.x = 0;
            if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

            checkCollisions();
            platforms.forEach(platform => platform.update());

            const targetCameraY = player.y - canvas.height / 2;
            camera.y += (targetCameraY - camera.y) * 0.1;

            lavaHeight -= lavaSpeed;
            lavaSpeed += 0.001;

            if (gameRunning) {
                gameTime = Math.floor((Date.now() - startTime) / 1000);
            }

            if (player.y + player.height >= lavaHeight) {
                for (let i = 0; i < 30; i++) {
                    particles.push({
                        x: player.x + player.width/2,
                        y: player.y + player.height/2,
                        velX: (Math.random() - 0.5) * 15,
                        velY: (Math.random() - 0.5) * 15,
                        life: 60,
                        color: Math.random() > 0.5 ? '#FF0000' : '#FF6B35'
                    });
                }
                gameOver();
                return;
            }

            const currentHeight = Math.max(0, Math.floor((canvas.height - 150 - player.y) / 10));
            if (currentHeight > score) {
                score = currentHeight;
            }

            updateParticles();

            const highestPlatform = Math.min(...platforms.map(p => p.y));
            if (highestPlatform > player.y - 1000) {
                const newY = highestPlatform - 80;
                const newX = Math.random() * (canvas.width - 150);
                const newWidth = 100 + Math.random() * 100;
                
                let type = PLATFORM_TYPES.NORMAL;
                const rand = Math.random();
                if (rand < 0.25) type = PLATFORM_TYPES.CRUMBLING;
                else if (rand < 0.4) type = PLATFORM_TYPES.MOVING;
                else if (rand < 0.5) type = PLATFORM_TYPES.TRAP;
                
                const newPlatform = new Platform(newX, newY, newWidth, type);
                platforms.push(newPlatform);

                if (Math.random() < 0.03) {
                    jetpacks.push(new Jetpack(newPlatform.x + newPlatform.width / 2, newPlatform.y - 40));
                }
            }

            if (player.hasJetpack) {
                player.velY = -5;
                player.jetpackTime--;

            // 🚨 PERINGATAN JETPACK MAU HABIS (AMAN)
    if (player.jetpackTime <= 100 && !jetpackWarningPlayed && !jetpackCooldown) {
        jetpackWarningPlayed = true;
        jetpackWarningSound.pause();
        jetpackWarningSound.currentTime = 0;
        jetpackWarningSound.play().catch(() => {});
        
        // kasih jeda 3 detik biar gak bunyi lagi selama itu
        jetpackCooldown = true;
        setTimeout(() => jetpackCooldown = false, 3000);
    }


                for (let i = 0; i < 3; i++) {
                    particles.push({
                        x: player.x + player.width / 2 + (Math.random() - 0.5) * 10,
                        y: player.y + player.height,
                        velX: (Math.random() - 0.5) * 2,
                        velY: Math.random() * 2 + 1,
                        life: 30,
                        color: Math.random() > 0.5 ? '#FFA500' : (Math.random() > 0.5 ? '#FF4500' : '#CCCCCC')
                    });
                }

                
    if (player.jetpackTime <= 0) {
        player.hasJetpack = false;
        jetpackWarningPlayed = false;
    }
            } else {
                player.velY += 0.8;
            }

            spawnLavaParticles();
            spawnSmoke();
            lavaExplosion();
            updateLavaParticles();
            updateSmoke();
        }

        function drawPlayer() {
            const px = player.x;
            const py = player.y - camera.y;
            const centerX = px + player.width / 2;
            const centerY = py + player.height / 2;

            ctx.fillStyle = player.color;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, 35, 32, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#A5D6A7";
            ctx.beginPath();
            ctx.ellipse(centerX, centerY + 8, 22, 20, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = player.color;
            ctx.beginPath();
            ctx.arc(centerX - 20, centerY - 28, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "white";
            ctx.beginPath();
            ctx.arc(centerX - 20, centerY - 28, 11, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "black";
            ctx.beginPath();
            ctx.arc(centerX - 20, centerY - 28, 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = player.color;
            ctx.beginPath();
            ctx.arc(centerX + 20, centerY - 28, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "white";
            ctx.beginPath();
            ctx.arc(centerX + 20, centerY - 28, 11, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "black";
            ctx.beginPath();
            ctx.arc(centerX + 20, centerY - 28, 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "pink";
            ctx.beginPath();
            ctx.arc(centerX - 18, centerY - 5, 5, 0, Math.PI * 2);
            ctx.arc(centerX + 18, centerY - 5, 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "black";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 12, 0, Math.PI);
            ctx.stroke();
        }

        function draw() {
            ctx.fillStyle = '#87CEEB';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const lavaScreenY = lavaHeight - camera.y;
            if (lavaScreenY < canvas.height) {
                const lavaGradient = ctx.createLinearGradient(0, lavaScreenY, 0, canvas.height);
                lavaGradient.addColorStop(0, '#FF4500');
                lavaGradient.addColorStop(0.5, '#FF6B35');
                lavaGradient.addColorStop(1, '#DC143C');
                ctx.fillStyle = lavaGradient;
                ctx.fillRect(0, Math.max(0, lavaScreenY), canvas.width, canvas.height - Math.max(0, lavaScreenY));

                for (let i = 0; i < 20; i++) {
                    ctx.fillStyle = `rgba(255, 255, 0, ${Math.random() * 0.5})`;
                    const bubbleX = Math.random() * canvas.width;
                    const bubbleY = Math.max(lavaScreenY, 0) + Math.random() * (canvas.height - Math.max(lavaScreenY, 0));
                    ctx.beginPath();
                    ctx.arc(bubbleX, bubbleY, Math.random() * 10 + 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            platforms.forEach(platform => {
                if (platform.y - camera.y < canvas.height + 50 && platform.y - camera.y > -50) {
                    platform.draw();
                }
            });

            drawParticles();
            drawPlayer();
            jetpacks.forEach(j => j.draw());
            drawLavaParticles();
            drawSmoke();
        }

        function gameOver() {
             gameRunning = false;

            // 🔊 Mainkan suara kematian
            deathSound.currentTime = 0;
            deathSound.play();

            document.getElementById('finalPlayer').textContent = currentUsername;
            document.getElementById('finalScore').textContent = score;
            document.getElementById('finalTime').textContent = gameTime;
            updateLeaderboard(currentUsername, score, gameTime);
            document.getElementById('gameOver').style.display = 'block';
        }

        function getLeaderboard() {
            const saved = localStorage.getItem('lavaEscapeLeaderboard');
            return saved ? JSON.parse(saved) : [];
        }

        function updateLeaderboard(username, newScore, newTime) {
            let leaderboard = getLeaderboard();
            leaderboard.push({ username: username, score: newScore, time: newTime });
            leaderboard.sort((a, b) => {
                if (b.score === a.score) {
                    return b.time - a.time;
                }
                return b.score - a.score;
            });
            leaderboard = leaderboard.slice(0, 10);
            localStorage.setItem('lavaEscapeLeaderboard', JSON.stringify(leaderboard));
            displayLeaderboard();
        }

        function displayLeaderboard() {
            const leaderboard = getLeaderboard();
            const list = document.getElementById('leaderboardList');
            list.innerHTML = '';
            
            if (leaderboard.length === 0) {
                list.innerHTML = '<div class="leaderboard-item">No records yet!</div>';
                return;
            }

            const topFive = leaderboard.slice(0, 5);
            topFive.forEach((entry, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅';
                item.innerHTML = `${medal} <span class="username">${entry.username}</span> - ${entry.score}m (${entry.time}s)`;
                list.appendChild(item);
            });
        }

        function displayFullLeaderboard() {
            const leaderboard = getLeaderboard();
            const list = document.getElementById('leaderboardListFull');
            list.innerHTML = '';
            
            if (leaderboard.length === 0) {
                list.innerHTML = '<div class="leaderboard-item">No records yet! Be the first to play!</div>';
                return;
            }

            leaderboard.forEach((entry, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : (index + 1);
                item.innerHTML = `${medal}. <span class="username">${entry.username}</span> - ${entry.score}m (${entry.time}s)`;
                list.appendChild(item);
            });
        }

        function restart() {
            showUsernameScreen();
            document.getElementById('gameOver').style.display = 'none';
            document.querySelector('.ui').classList.add('hidden');
            document.querySelector('.controls').classList.add('hidden');
        }

        document.getElementById('restartBtn').addEventListener('click', restart);

        function updateUI() {
            document.getElementById('score').textContent = score;
            document.getElementById('time').textContent = gameTime;
        }

        function gameLoop() {
            update();
            draw();
            if (gameStarted) updateUI();
            requestAnimationFrame(gameLoop);
        }

        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });

        function gameLoop() {
    update();
    draw();
    updateUI();
    requestAnimationFrame(gameLoop);
}
let musicStarted = false;

function startMusicOnce() {
    if (!musicStarted) {
        bgMusic.volume = 0.5;
        bgMusic.play();
        musicStarted = true;
    }
}

// Saat pemain pencet tombol apapun → mulai musik
window.addEventListener("keydown", startMusicOnce);


const jetpackWarningSound = new Audio("bgSound/warningSound.mp3");
jetpackWarningSound.volume = 0.6;
jetpackWarningSound.preload = "auto"; // biar dimuat duluan
let jetpackWarningPlayed = false;
let jetpackCooldown = false; // biar bisa main lagi nanti tanpa spam

function stopJetpackWarningSound() {
    if (!jetpackWarningSound.paused) {
        jetpackWarningSound.pause();
        jetpackWarningSound.currentTime = 0; // reset ke awal
    }
    jetpackWarningPlayed = false; // biar bisa bunyi lagi nanti kalau aktif lagi
}

const deathSound = new Audio("bgSound/deathSound.mp3");
deathSound.volume = 0.7;

        displayLeaderboard();
        gameLoop();