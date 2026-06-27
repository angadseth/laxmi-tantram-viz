// ================================================================
// LAKSHMI TANTRAM — Three.js 3D Cosmic Hierarchy
// Parabrahma at center → Vyuhas orbiting → Lakshmi → Srishti expanding
// ================================================================

(function() {

let scene, camera, renderer, controls;
let spheres = {}, orbits = [], particles;
let clock, animId;
let isInited = false;

const HIERARCHY = [
  { id: 'parabrahma', name: 'परब्रह्म',  color: 0xFFD700, emissive: 0xCC8800, size: 1.6,  distance: 0,    speed: 0,     y: 0,   ring: false },
  { id: 'lakshmi',    name: 'श्री',       color: 0xFF4488, emissive: 0xCC0055, size: 1.0,  distance: 4.5,  speed: 0.15,  y: 0,   ring: false },
  { id: 'vasudev',    name: 'वासुदेव',   color: 0x4488FF, emissive: 0x002288, size: 0.7,  distance: 7,    speed: 0.22,  y: 1,   ring: true },
  { id: 'sankarsha',  name: 'सङ्कर्षण', color: 0xFF4444, emissive: 0x880000, size: 0.7,  distance: 7,    speed: 0.22,  y: -1,  ring: true },
  { id: 'pradyumna',  name: 'प्रद्युम्न',color: 0x44AAFF, emissive: 0x002244, size: 0.65, distance: 9,    speed: 0.18,  y: 0.5, ring: true },
  { id: 'aniruddha',  name: 'अनिरुद्ध', color: 0xFF8800, emissive: 0x884400, size: 0.65, distance: 9,    speed: 0.18,  y: -0.5,ring: true },
  { id: 'mahamaya',   name: 'महामाया',   color: 0x8833CC, emissive: 0x440088, size: 0.55, distance: 12,   speed: 0.12,  y: 0,   ring: false },
  { id: 'srishti',    name: 'सृष्टि',    color: 0x44CCFF, emissive: 0x004488, size: 0.5,  distance: 15,   speed: 0.08,  y: 0,   ring: false },
  { id: 'manava',     name: 'मानव',      color: 0xFFAA44, emissive: 0x884400, size: 0.35, distance: 18,   speed: 0.05,  y: 0,   ring: false },
];

function initThree() {
  const container = document.getElementById('three-container');
  if (!container || isInited) return;
  isInited = true;

  const W = container.clientWidth || 800;
  const H = container.clientHeight || 600;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020108);
  scene.fog = new THREE.Fog(0x020108, 30, 80);

  camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 200);
  camera.position.set(0, 12, 28);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  renderer.domElement.id = 'three-canvas';

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 60;

  clock = new THREE.Clock();

  // Ambient + directional light
  scene.add(new THREE.AmbientLight(0xFFD700, 0.15));
  const dir = new THREE.DirectionalLight(0xFFD700, 0.4);
  dir.position.set(5, 10, 5);
  scene.add(dir);

  // Stars
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 3000; i++) {
    starPos.push((Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.2, transparent: true, opacity: 0.5 })));

  // Ecliptic plane hint
  const planeGeo = new THREE.RingGeometry(1, 20, 64);
  const planeMat = new THREE.MeshBasicMaterial({ color: 0xFFD700, transparent: true, opacity: 0.03, side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(planeGeo, planeMat));

  // Build each body
  const initialAngles = [0, Math.PI * 0.7, 0, Math.PI, Math.PI * 0.3, Math.PI * 1.3, Math.PI * 0.5, Math.PI * 1.1, Math.PI * 1.8];
  HIERARCHY.forEach((body, bi) => {
    const geo = new THREE.SphereGeometry(body.size, 32, 32);
    const mat = new THREE.MeshStandardMaterial({
      color: body.color,
      emissive: body.emissive,
      emissiveIntensity: body.id === 'parabrahma' ? 2.5 : 0.8,
      metalness: 0.3,
      roughness: 0.4,
    });
    const mesh = new THREE.Mesh(geo, mat);

    // Glow sprite
    const glowMat = new THREE.SpriteMaterial({
      color: body.color,
      transparent: true,
      opacity: body.id === 'parabrahma' ? 0.4 : 0.2,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.setScalar(body.size * 4.5);

    const group = new THREE.Group();
    group.add(mesh);
    group.add(glow);

    if (body.distance > 0) {
      const a = initialAngles[bi];
      group.position.set(
        Math.cos(a) * body.distance,
        body.y,
        Math.sin(a) * body.distance
      );
    }

    scene.add(group);
    spheres[body.id] = { group, mesh, mat, body, angle: initialAngles[bi] };

    // Orbit ring
    if (body.distance > 0) {
      const ringGeo = new THREE.RingGeometry(body.distance - 0.03, body.distance + 0.03, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: body.color,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2 + body.y * 0.05;
      scene.add(ring);
      orbits.push(ring);
    }

    // Point light for Parabrahma
    if (body.id === 'parabrahma') {
      const pLight = new THREE.PointLight(0xFFD700, 3, 30);
      group.add(pLight);
    }
    if (body.id === 'lakshmi') {
      const pLight = new THREE.PointLight(0xFF4488, 1.5, 20);
      group.add(pLight);
    }

    // Label (HTML overlay)
    const label = document.createElement('div');
    label.className = 'sphere-label';
    label.textContent = body.name;
    label.style.cssText = `position:absolute;color:${body.color.toString(16).padStart(6,'0').replace(/^/, '#')};font-family:'Noto Sans Devanagari',serif;font-size:11px;pointer-events:none;white-space:nowrap;text-shadow:0 0 8px currentColor;`;
    container.style.position = 'relative';
    container.appendChild(label);
    spheres[body.id].label = label;
  });

  // Particle system — 36 Tattvas
  const tatGeo = new THREE.BufferGeometry();
  const tatPos = [];
  for (let i = 0; i < 36; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const r = 12 + Math.random() * 8;
    tatPos.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }
  tatGeo.setAttribute('position', new THREE.Float32BufferAttribute(tatPos, 3));
  particles = new THREE.Points(tatGeo, new THREE.PointsMaterial({
    color: 0xFFAA00,
    size: 0.3,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending
  }));
  scene.add(particles);

  window.addEventListener('resize', onResize);
  animate();
}

function updateLabels() {
  const container = document.getElementById('three-container');
  if (!container) return;
  const W = container.clientWidth;
  const H = container.clientHeight;

  HIERARCHY.forEach(body => {
    const obj = spheres[body.id];
    if (!obj || !obj.label) return;
    const pos = obj.group.position.clone();
    pos.project(camera);
    const x = (pos.x * 0.5 + 0.5) * W;
    const y = (1 - (pos.y * 0.5 + 0.5)) * H;
    if (pos.z < 1) {
      obj.label.style.left = (x - 30) + 'px';
      obj.label.style.top = (y + obj.mesh.geometry.parameters.radius * 30) + 'px';
      obj.label.style.display = 'block';
    } else {
      obj.label.style.display = 'none';
    }
  });
}

function animate() {
  animId = requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  controls.update();

  HIERARCHY.forEach(body => {
    const obj = spheres[body.id];
    if (!obj) return;
    if (body.distance > 0) {
      obj.angle += body.speed * 0.01;
      obj.group.position.set(
        Math.cos(obj.angle) * body.distance,
        body.y + Math.sin(t * 0.5 + obj.angle) * 0.3,
        Math.sin(obj.angle) * body.distance
      );
    }
    // Parabrahma pulsing
    if (body.id === 'parabrahma') {
      const pulse = 1 + 0.08 * Math.sin(t * 2);
      obj.mesh.scale.setScalar(pulse);
      obj.mat.emissiveIntensity = 2 + Math.sin(t * 2) * 0.8;
    }
    // Lakshmi gentle float
    if (body.id === 'lakshmi') {
      obj.mat.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 1.5);
    }
  });

  // Rotate particle tattvas slowly
  if (particles) {
    particles.rotation.y = t * 0.05;
    particles.rotation.x = Math.sin(t * 0.03) * 0.2;
  }

  updateLabels();
  renderer.render(scene, camera);
}

function onResize() {
  const container = document.getElementById('three-container');
  if (!container || !renderer) return;
  const W = container.clientWidth;
  const H = container.clientHeight;
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  renderer.setSize(W, H);
}

function destroyScene() {
  if (animId) cancelAnimationFrame(animId);
  isInited = false;
  spheres = {}; orbits = [];
  const container = document.getElementById('three-container');
  if (container) container.innerHTML = '';
}

document.addEventListener('click', e => {
  if (e.target.dataset?.tab === 'triaayam') {
    setTimeout(initThree, 100);
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(initThree, 300));
} else {
  setTimeout(initThree, 300);
}

})();
