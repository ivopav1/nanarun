const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- SLIKE (POPRAVLJENI PLACEHLODERI) ---
const nanaImg1 = new Image();
nanaImg1.src = 'img/nana1.png';

const nanaImg2 = new Image();
nanaImg2.src = 'img/nana2.png';

// --- KONFIGURACIJA ZNAMENITOSTI ---
// Ovdje dodaješ nove zgrade. Samo kopiraj red, promijeni src i dimenzije.
const sightsData = [
    { src: 'img/rathaus.png', width: 60, height: 60 },
    { src: 'img/townhall.png', width: 80, height: 60 },
    { src: 'img/leibniz.png', width: 61, height: 120 },
    { src: 'img/oval.png', width: 49, height: 70 },
    { src: 'img/uni.png', width: 150, height: 65 },
    { src: 'img/gramofon.png', width: 59, height: 100 }
    // Dodaj koliko god želiš...
];

// --- UČITAVANJE SLIKA (Automatski se vrti po gornjoj listi) ---
const loadedSights = [];

sightsData.forEach(data => {
    const img = new Image();
    img.src = data.src;

    // Spremamo učitanu sliku ZAJEDNO s njenim dimenzijama u novu listu
    loadedSights.push({
        img: img,
        width: data.width,
        height: data.height
    });
});

// --- KONFIGURACIJA IGRE ---
let gameSpeed = 5; // Brzina kojom se svijet kreće lijevo
let score = 0;
let isGameOver = false;
let animationId; // Za zaustavljanje igre
let lastTime = 0;

// --- LIK (NANA) ---
const nana = {
    x: 50,              // Fiksna pozicija lijevo
    y: 300,             // Početna visina (na podu)
    width: 87,
    height: 99,
    dy: 0,              // Vertikalna brzina (delta y)
    jumpPower: -13,     // Jačina skoka (negativno je gore)
    gravity: 0.6,       // Gravitacija koja vuče dolje
    isGrounded: false,  // Je li na podu?

    runTimer: 0,        // Brojač
    runInterval: 10,    // Brzina animacije (manji broj = brže mahanje nogama)
    useFirstFrame: true,// Koja se slika trenutno prikazuje
    jumpCount: 0,

    draw: function() {
        // Odaberi sliku ovisno o frame-u
        let sprite;

        if (!this.isGrounded) {
            // Ako skače, koristi prvu sliku (ili dodaj treću sliku za skok!)
            sprite = nanaImg1;
        } else {
            // Ako je na podu, izmjenjuj slike (trčanje)
            sprite = this.useFirstFrame ? nanaImg1 : nanaImg2;
        }

        // CRTANJE SLIKE umjesto kvadrata
        // ctx.drawImage(slika, x, y, širina, visina);
        if (!sprite.complete || sprite.naturalWidth == 0) return;
        ctx.drawImage(sprite, this.x, this.y, this.width, this.height);
    },

    update: function(correction) {
        if (isNaN(correction)) return;
        // Primjena skoka i gravitacije
        this.y += this.dy * correction;

        if (!this.isGrounded) {
            this.dy += this.gravity * correction;
        } else {
            this.dy = 0;
        }

        // Provjera poda (sprječavanje propadanja)
        if (this.y + this.height >= canvas.height) {
            this.y = canvas.height - this.height;
            this.isGrounded = true;
            this.jumpCount = 0;
        } else {
            this.isGrounded = false;
        }

        if (this.isGrounded) {
            this.runTimer+=correction;
            if (this.runTimer > this.runInterval) {
                this.useFirstFrame = !this.useFirstFrame; // Obrni true u false i obratno
                this.runTimer = 0;
            }
        }
    },

    jump: function() {
        if (this.jumpCount < 2) {
            this.jumpCount += 1;
            this.dy = this.jumpPower;
            this.isGrounded = false;
       }
    }
};

// --- PREPREKE (HANOVER ZNAMENITOSTI) ---
const obstacles = [];
const obstacleTimer = { count: 0, minInterval: 60, randomFactor: 50 };

function handleObstacles(correction) {
    if (isNaN(correction)) return;
    obstacleTimer.count+=(gameSpeed / 7)*correction;

    // Stvaranje nove prepreke nasumično
    if (obstacleTimer.count > obstacleTimer.minInterval + Math.random() * obstacleTimer.randomFactor) {
        // Visina i širina prepreke mogu varirati (npr. zgrade vs klupe)
        const randomSight = loadedSights[Math.floor(Math.random() * loadedSights.length)];
        console.log(randomSight);

        // 2. Kreiraj prepreku koristeći dimenzije specifične za tu sliku
        obstacles.push({
            x: canvas.width,
            // Bitno: Y se računa tako da slika uvijek "sjedi" na dnu, bez obzira na visinu
            y: canvas.height - randomSight.height,
            width: randomSight.width,
            height: randomSight.height,
            img: randomSight.img, // Slika koju crtamo
            passed: false
        });

        obstacleTimer.count = 0;
    }

    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        obs.x -= gameSpeed * correction; // Pomakni prepreku lijevo

        // Crtanje prepreke
        //ctx.fillStyle = '#2ed573'; // Zelena boja za znamenitosti
        //ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.drawImage(obs.img, obs.x, obs.y, obs.width, obs.height);

        // Detekcija sudara (AABB - Axis-Aligned Bounding Box)
        if (
            nana.x < obs.x + obs.width &&
            nana.x + nana.width > obs.x &&
            nana.y < obs.y + obs.height &&
            nana.y + nana.height > obs.y
        ) {
            console.log(nana.x, nana.y, obs.x, obs.y, obs.widht, obs.height);
            isGameOver = true;
        }

        // Brojanje bodova
        if (obs.x + obs.width < nana.x && !obs.passed) {
            score++;
            obs.passed = true;
            // Malo ubrzaj igru kako napredujemo
            gameSpeed += 0.5;
        }

        // Brisanje prepreka koje su izašle s ekrana
        if (obs.x + obs.width < 0) {
            obstacles.splice(i, 1);
            i--;
        }
    }
}

// --- TEKST I REZULTAT ---
function drawScore() {
    ctx.fillStyle = 'black';
    ctx.font = '20px Arial';
    ctx.fillText('Znamenitosti: ' + score, 20, 30);
}

function drawGameOver() {
    ctx.fillStyle = 'black';
    ctx.font = '30px Arial';
    ctx.fillText('Kraj igre!', canvas.width/2 - 70, canvas.height/2);
    ctx.font = '20px Arial';
    ctx.fillText('Pritisni Enter za ponovo', canvas.width/2 - 100, canvas.height/2 + 40);
}

// --- GLAVNA PETLJA (GAME LOOP) ---
function animate(timestamp) {
    if (isGameOver) {
        drawGameOver();
        return; // Prekini petlju
    }

    if (!lastTime) lastTime = timestamp;

    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    const correction = deltaTime / 16.67;

    // Očisti ekran
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ažuriraj i nacrtaj Nanu
    nana.update(correction);
    nana.draw();

    // Ažuriraj prepreke
    handleObstacles(correction);

    // Ažuriraj rezultat
    drawScore();

    // Ponovi funkciju za sljedeći frame (cca 60 puta u sekundi)
    animationId = requestAnimationFrame(animate);
}

// --- INPUT (TIPKOVNICA/MIŠ) ---
window.addEventListener('keydown', function(e) {
    if (e.code === 'Space') {
        nana.jump();
    }
    if (e.code === 'Enter' && isGameOver) {
        restartGame();
    }
});

// Dodano i za klik mišem/tap na mobitelu
canvas.addEventListener('click', function() {
    if (isGameOver) {
        restartGame();
    } else {
        nana.jump();
    }
});

function restartGame() {
    nana.y = 300;
    nana.dy = 0;
    obstacles.length = 0;
    score = 0;
    gameSpeed = 5;
    isGameOver = false;
    animate();
}

// Pokreni igru
animate();
