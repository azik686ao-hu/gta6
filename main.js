// 3D Sahna, Kamera va Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a0b2e);
scene.fog = new THREE.FogExp2(0x1a0b2e, 0.0045);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('game3d').appendChild(renderer.domElement);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Yorug'lik (Vice City Sunset)
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const dirLight = new THREE.DirectionalLight(0xff77cc, 1.2);
dirLight.position.set(100, 200, 100);
scene.add(dirLight);

// 3D Asfalt va Yo'l chiziqlari
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2000, 2000),
    new THREE.MeshStandardMaterial({ color: 0x181822 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const grid = new THREE.GridHelper(2000, 80, 0x00f3ff, 0x2a2a3d);
grid.position.y = 0.05;
scene.add(grid);

// 3D Neon Osmono'par Binolar
const buildings = [];
for (let i = 0; i < 90; i++) {
    const w = 14 + Math.random() * 18;
    const d = 14 + Math.random() * 18;
    const h = 25 + Math.random() * 75;
    const bx = (Math.random() - 0.5) * 900;
    const bz = (Math.random() - 0.5) * 900;
    if (Math.abs(bx) < 35 && Math.abs(bz) < 35) continue;

    const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: 0x120a24 })
    );
    bMesh.position.set(bx, h / 2, bz);

    // Binoga neon chiziq qo'shish
    const edges = new THREE.EdgesGeometry(bMesh.geometry);
    const neonColor = Math.random() > 0.5 ? 0x00f3ff : 0xff007f;
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: neonColor }));
    bMesh.add(line);

    scene.add(bMesh);
    buildings.push({ x: bx, z: bz, w: w / 2 + 2, d: d / 2 + 2 });
}

// 3D Mashina yaratish funksiyasi
function create3DCar(colorHex, isPolice = false) {
    const carGroup = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.8, 4.6),
        new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.6, roughness: 0.2 })
    );
    body.position.y = 0.7;
    carGroup.add(body);

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.65, 2.3),
        new THREE.MeshStandardMaterial({ color: 0x111111 })
    );
    cabin.position.set(0, 1.35, -0.2);
    carGroup.add(cabin);

    if (isPolice) {
        const siren = new THREE.Mesh(
            new THREE.BoxGeometry(1.2, 0.25, 0.4),
            new THREE.MeshBasicMaterial({ color: 0xff0000 })
        );
        siren.position.set(0, 1.75, -0.2);
        carGroup.add(siren);
        carGroup.siren = siren;
    }
    scene.add(carGroup);
    return carGroup;
}

const carColor = localStorage.getItem('gta6_3d_color') || '#ff007f';
const maxSpeed = parseFloat(localStorage.getItem('gta6_3d_speed')) || 1.4;
let money = parseInt(localStorage.getItem('gta6_money')) || 5000;

const playerCar = create3DCar(carColor);
const policeCar = create3DCar('#ffffff', true);
policeCar.position.set(60, 0, 60);

// 3D Pul tangalari
const cashList = [];
const cashGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 16);
const cashMat = new THREE.MeshBasicMaterial({ color: 0x00ff66 });

function spawnCash() {
    const coin = new THREE.Mesh(cashGeo, cashMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set((Math.random() - 0.5) * 600, 1.2, (Math.random() - 0.5) * 600);
    scene.add(coin);
    cashList.push(coin);
}
for (let i = 0; i < 25; i++) spawnCash();

// Boshqaruv
const keys = {};
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

['btnGas:w', 'btnBrake:s', 'btnLeft:a', 'btnRight:d'].forEach(pair => {
    const [id, k] = pair.split(':');
    const btn = document.getElementById(id);
    btn.addEventListener('touchstart', e => { e.preventDefault(); keys[k] = true; });
    btn.addEventListener('touchend', e => { e.preventDefault(); keys[k] = false; });
    btn.addEventListener('mousedown', () => keys[k] = true);
    btn.addEventListener('mouseup', () => keys[k] = false);
});

let speed = 0, angle = 0, wanted = 0;

function animate() {
    requestAnimationFrame(animate);

    // Harakat fizikasi
    if (keys['w'] || keys['arrowup']) speed += 0.04;
    if (keys['s'] || keys['arrowdown']) speed -= 0.05;
    speed = Math.max(-maxSpeed / 2, Math.min(maxSpeed, speed)) * 0.97;

    if (Math.abs(speed) > 0.02) {
        const dir = speed > 0 ? 1 : -1;
        if (keys['a'] || keys['arrowleft']) angle += 0.04 * dir;
        if (keys['d'] || keys['arrowright']) angle -= 0.04 * dir;
    }

    const nextX = playerCar.position.x + Math.sin(angle) * speed;
    const nextZ = playerCar.position.z + Math.cos(angle) * speed;

    // Binolarga urilishni tekshirish
    const hit = buildings.some(b => Math.abs(nextX - b.x) < b.w && Math.abs(nextZ - b.z) < b.d);
    if (!hit) {
        playerCar.position.x = nextX;
        playerCar.position.z = nextZ;
    } else {
        speed = -speed * 0.5;
    }
    playerCar.rotation.y = angle;

    // Tezlik oshsa politsiya uyg'onadi
    if (Math.abs(speed) > 1.2 && wanted === 0) wanted = 2;

    // 3D Politsiya AI
    if (wanted > 0) {
        const dx = playerCar.position.x - policeCar.position.x;
        const dz = playerCar.position.z - policeCar.position.z;
        const dist = Math.hypot(dx, dz);
        const pAngle = Math.atan2(dx, dz);
        policeCar.rotation.y = pAngle;
        policeCar.position.x += Math.sin(pAngle) * (maxSpeed * 0.85);
        policeCar.position.z += Math.cos(pAngle) * (maxSpeed * 0.85);
        policeCar.siren.material.color.setHex(Date.now() % 300 < 150 ? 0xff0000 : 0x0044ff);

        if (dist < 4.5) {
            money = Math.max(0, money - 1000);
            localStorage.setItem('gta6_money', money);
            wanted = 0;
            speed = 0;
            policeCar.position.set(playerCar.position.x + 120, 0, playerCar.position.z + 120);
        }
    }

    // Pul yig'ish
    cashList.forEach((coin, i) => {
        coin.rotation.z += 0.05;
        if (playerCar.position.distanceTo(coin.position) < 4) {
            scene.remove(coin);
            cashList.splice(i, 1);
            money += 500;
            localStorage.setItem('gta6_money', money);
            spawnCash();
        }
    });

    // Uchinchi shaxs (3D orqa) kamerasi
    const camOffset = new THREE.Vector3(0, 6.5, -13).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    camera.position.lerp(playerCar.position.clone().add(camOffset), 0.15);
    camera.lookAt(playerCar.position.x, playerCar.position.y + 1.5, playerCar.position.z);

    // HUD yangilash
    document.getElementById('money').innerText = money;
    document.getElementById('speed').innerText = Math.round(Math.abs(speed) * 180);
    document.getElementById('stars').innerText = '★'.repeat(wanted) + '☆'.repeat(5 - wanted);

    renderer.render(scene, camera);
}
animate();
