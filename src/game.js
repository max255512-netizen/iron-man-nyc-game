import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

const mount = document.querySelector("#viewport");
const isMobile = matchMedia("(max-width: 720px), (pointer: coarse)").matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab4cb);
scene.fog = new THREE.FogExp2(0x9ab4cb, 0.00155);

const camera = new THREE.PerspectiveCamera(63, innerWidth / innerHeight, 0.1, 1500);
const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1 : 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8eeff, 0x4a5361, 2.0));
const sunlight = new THREE.DirectionalLight(0xffe6c6, 3.2);
sunlight.position.set(-110, 180, 90);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -180;
sunlight.shadow.camera.right = 180;
sunlight.shadow.camera.top = 180;
sunlight.shadow.camera.bottom = -180;
scene.add(sunlight);

const mats = {
  road: new THREE.MeshStandardMaterial({ color: 0x252c34, roughness: 0.92 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x9a9b91, roughness: 1 }),
  grass: new THREE.MeshStandardMaterial({ color: 0x627b5d, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: 0x467c98, roughness: 0.28, metalness: 0.12 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x969da1, roughness: 0.95 }),
  armor: new THREE.MeshStandardMaterial({ color: 0x1b4159, metalness: 0.78, roughness: 0.3 }),
  armorLight: new THREE.MeshStandardMaterial({ color: 0x49b8cb, metalness: 0.66, roughness: 0.25, emissive: 0x07313a }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe9b657, metalness: 0.7, roughness: 0.25 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x14202a, metalness: 0.42, roughness: 0.48 }),
  glow: new THREE.MeshBasicMaterial({ color: 0x9af5ff }),
};
const facadeTextures = Array.from({ length: 5 }, (_, i) => makeWindowTexture(i));

const box = (parent, material, size, pos, cast = true) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};
const sphere = (parent, material, size, pos, scale = [1, 1, 1]) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), material);
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
};

function makeWindowTexture(seed) {
  const canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = ["#737d83", "#9d9990", "#5e707b", "#9b8a76", "#6f7a7c"][seed % 5];
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = "rgba(25,34,41,.65)";
  ctx.fillRect(0, 0, 64, 5);
  const warm = ["#f1d59a", "#b8d5dc", "#d4c195", "#65818c"];
  for (let y = 10; y < 122; y += 14) {
    for (let x = 5; x < 60; x += 12) {
      ctx.fillStyle = Math.random() > 0.35 ? warm[(x * 3 + y + seed) % warm.length] : "#42535e";
      ctx.globalAlpha = 0.4 + Math.random() * 0.55;
      ctx.fillRect(x, y, 7, 8);
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeBuilding(x, z, width, depth, height, index) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const texture = facadeTextures[index % facadeTextures.length];
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: new THREE.Color().setHSL(0.54 + Math.random() * 0.08, 0.08 + Math.random() * 0.12, 0.62 + Math.random() * 0.15),
    roughness: 0.83,
  });
  box(group, mats.sidewalk, [width + 2.2, 0.65, depth + 2.2], [0, 0.32, 0], false);
  const body = box(group, material, [width, height, depth], [0, height / 2 + 0.65, 0]);
  body.material = material;

  const roofY = height + 0.7;
  if (height > 32) {
    box(group, mats.concrete, [width * .53, 3.4, depth * .53], [0, roofY + 1.7, 0]);
    box(group, mats.dark, [width * .31, 4.5, depth * .31], [0, roofY + 5.65, 0]);
  } else {
    box(group, mats.concrete, [width * .38, 1.3, depth * .38], [width * .18, roofY + .65, -depth * .12]);
  }
  if (index % 7 === 0) {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(width * .55, 1.7, .22),
      new THREE.MeshBasicMaterial({ color: index % 2 ? 0x51cde3 : 0xe09b66 }));
    sign.position.set(0, Math.min(height - 3, 12), depth / 2 + .14);
    group.add(sign);
  }
}

function buildCity() {
  box(scene, mats.road, [1020, .8, 1020], [0, -.55, 0], false);
  const water = box(scene, mats.water, [180, .5, 1050], [590, -0.5, 0], false);
  water.receiveShadow = false;

  const park = new THREE.Mesh(new THREE.BoxGeometry(130, .25, 200),
    new THREE.MeshStandardMaterial({ color: 0x536d50, roughness: 1 }));
  park.position.set(-2, -.05, -5); park.receiveShadow = true; scene.add(park);
  const rng = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < (isMobile ? 44 : 100); i++) {
    const x = rng(-65, 65), z = rng(-95, 95);
    if (i % 3 !== 0) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.28, .4, 3.2, 7),
        new THREE.MeshStandardMaterial({ color: 0x62523b }));
      trunk.position.set(x, 1.4, z); scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(rng(1.7, 3), 9, 7),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x597c58 : 0x748663, roughness: 1 }));
      crown.position.set(x, 3.7, z); crown.castShadow = true; scene.add(crown);
    }
  }

  const block = 44;
  let buildingIndex = 0;
  const cityLimit = isMobile ? 360 : 450;
  for (let x = -cityLimit; x <= cityLimit; x += block) {
    for (let z = -cityLimit; z <= cityLimit; z += block) {
      if (Math.abs(x) < 70 && Math.abs(z) < 105) continue;
      const w = rng(18, 30), d = rng(17, 29);
      let h = rng(12, 58);
      const distanceFromCenter = Math.hypot(x - 15, z + 10);
      if (distanceFromCenter < 180) h += rng(12, 42);
      if (distanceFromCenter < 80) h += rng(25, 55);
      makeBuilding(x + rng(-4, 4), z + rng(-4, 4), w, d, h, buildingIndex++);
    }
  }

  // A distinctive Midtown tower gives the skyline a recognizable focal point.
  const tower = new THREE.Group();
  tower.position.set(15, 0, -12);
  scene.add(tower);
  const towerMaterial = new THREE.MeshStandardMaterial({ color: 0x677985, metalness: .36, roughness: .32 });
  box(tower, towerMaterial, [26, 105, 26], [0, 52.5, 0]);
  box(tower, mats.concrete, [20, 35, 20], [0, 122, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(8, 45, 4), towerMaterial);
  spire.position.set(0, 162, 0); tower.add(spire);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(.15, .55, 48, 6), mats.gold);
  needle.position.set(0, 207, 0); tower.add(needle);

  for (let x = -cityLimit; x < cityLimit; x += isMobile ? 88 : 44) {
    for (let z = -cityLimit; z < cityLimit; z += isMobile ? 88 : 44) {
      if (Math.abs(x) < 70 && Math.abs(z) < 105) continue;
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xe4cf99, transparent: true, opacity: .7 });
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.3, .035, 5), lineMat);
      dash.position.set(x, -.12, z); scene.add(dash);
    }
  }
}
buildCity();

function makeHero() {
  const root = new THREE.Group();
  scene.add(root);
  const body = new THREE.Group();
  root.add(body);
  box(body, mats.armor, [1.25, 1.55, .72], [0, 0, 0]);
  box(body, mats.armorLight, [.66, .72, .12], [0, .12, .39]);
  sphere(body, mats.glow, .15, [0, .14, .47]);
  box(body, mats.gold, [.3, .2, .74], [0, -.55, 0]);

  const head = new THREE.Group(); head.position.set(0, 1.05, 0); body.add(head);
  sphere(head, mats.armor, .38, [0, 0, 0], [.88, 1, .88]);
  box(head, mats.armorLight, [.42, .075, .49], [0, .02, .29]);
  box(head, mats.glow, [.24, .035, .045], [0, -.06, .48]);

  const limbs = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * .77, .44, 0); body.add(arm);
    sphere(arm, mats.gold, .25, [0, 0, 0], [1, 1.15, 1]);
    box(arm, mats.armor, [.4, .72, .44], [side * .02, -.42, 0]);
    box(arm, mats.armorLight, [.44, .24, .48], [side * .02, -.79, .01]);
    sphere(arm, mats.glow, .11, [side * .02, -.8, .27]);
    limbs.push(arm);
    const leg = new THREE.Group(); leg.position.set(side * .32, -.88, 0); body.add(leg);
    box(leg, mats.armor, [.48, .82, .53], [0, -.34, 0]);
    box(leg, mats.gold, [.49, .19, .58], [0, -.77, .06]);
    limbs.push(leg);
  }
  const thrusters = [];
  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.15, .75, 12),
      new THREE.MeshBasicMaterial({ color: 0x78eaff, transparent: true, opacity: .8 }));
    flame.rotation.x = Math.PI;
    flame.position.set(side * .32, -1.35, 0);
    root.add(flame); thrusters.push(flame);
  }
  return { root, body, limbs, thrusters };
}
const hero = makeHero();
hero.root.position.set(0, 22, 100);

const keys = new Set();
let active = false;
let health = 100;
let kills = 0;
let yaw = 0;
let pitch = -0.12;
let firing = false;
let lastShot = 0;
let lastDamage = 0;
const velocity = new THREE.Vector3();
const projectiles = [];
const enemies = [];
const particles = [];
const touchState = { x: 0, forward: 0, ascend: false, descend: false, boost: false };

function makeEnemy(type, position) {
  const heavy = type === "heavy";
  const root = new THREE.Group();
  root.position.copy(position);
  scene.add(root);
  const scale = heavy ? 1.75 : 0.9;
  const shell = new THREE.MeshStandardMaterial({
    color: heavy ? 0x653f48 : 0x5d747d, metalness: .62, roughness: .36,
    emissive: heavy ? 0x270b14 : 0x10232a,
  });
  const core = new THREE.MeshStandardMaterial({ color: heavy ? 0xff744e : 0xffad5b, emissive: heavy ? 0xb92812 : 0x80310a });
  const group = new THREE.Group(); group.scale.setScalar(scale); root.add(group);
  box(group, shell, [1.2, 1.55, .7], [0, 0, 0]);
  sphere(group, shell, .37, [0, 1.02, 0]);
  box(group, core, [.33, .1, .08], [0, 1.05, .34]);
  sphere(group, core, heavy ? .23 : .15, [0, .1, .42]);
  for (const side of [-1, 1]) {
    box(group, shell, [.4, .98, .42], [side * .84, -.15, 0]);
    box(group, shell, [.48, .85, .48], [side * .34, -1.1, 0]);
    sphere(group, core, .12, [side * .86, -.55, .25]);
  }
  const maxHealth = heavy ? 260 : 85;
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(heavy ? 2.5 : 1.55, .12),
    new THREE.MeshBasicMaterial({ color: heavy ? 0xff784f : 0xffbd70, side: THREE.DoubleSide }));
  bar.position.y = heavy ? 2.35 : 1.65;
  root.add(bar);
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(heavy ? 2.65 : 1.7, .2),
    new THREE.MeshBasicMaterial({ color: 0x17202a, side: THREE.DoubleSide }));
  backing.position.y = bar.position.y; root.add(backing); root.remove(bar); root.add(backing, bar);
  const enemy = { root, group, bar, maxHealth, health: maxHealth, speed: heavy ? 4.2 : 7, damage: heavy ? 20 : 10, heavy, phase: Math.random() * 7 };
  enemies.push(enemy);
  return enemy;
}

function spawnEnemy() {
  if (enemies.length >= 12) return;
  const angle = Math.random() * Math.PI * 2;
  const distance = 55 + Math.random() * 90;
  const position = hero.root.position.clone().add(new THREE.Vector3(Math.sin(angle) * distance, 0, Math.cos(angle) * distance));
  position.y = 2;
  position.x = THREE.MathUtils.clamp(position.x, -440, 440);
  position.z = THREE.MathUtils.clamp(position.z, -440, 440);
  const heavy = Math.random() < 0.24;
  makeEnemy(heavy ? "heavy" : "light", position);
}
for (let i = 0; i < 8; i++) spawnEnemy();

const tempV = new THREE.Vector3();
const forward = new THREE.Vector3();
const cameraForward = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const aimPoint = new THREE.Vector3();

function setHealth(value) {
  health = THREE.MathUtils.clamp(value, 0, 100);
  document.querySelector("#health-value").textContent = `${Math.ceil(health)}%`;
  document.querySelector("#health-bar").style.width = `${health}%`;
  document.querySelector("#health-bar").style.background = health < 30 ? "#ff726d" : "#77e7cb";
  if (health <= 0) {
    active = false;
    firing = false;
    if (document.pointerLockElement) document.exitPointerLock();
    document.querySelector("#pause").classList.remove("hidden");
    document.querySelector(".pause-card .eyebrow").textContent = "AEGIS SYSTEMS // CRITICAL";
    document.querySelector(".pause h2").innerHTML = "SUIT<br /><span>DISABLED</span>";
    document.querySelector(".pause p").textContent = `Mission ended. ${kills} hostile units neutralized.`;
    document.querySelector("#resume-button").textContent = "REDEPLOY SUIT";
  }
}

function addBurst(position, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.08 + Math.random() * .1, 6, 5),
      new THREE.MeshBasicMaterial({ color, transparent: true }));
    mesh.position.copy(position);
    scene.add(mesh);
    particles.push({ mesh, velocity: new THREE.Vector3((Math.random() - .5) * 9, Math.random() * 8, (Math.random() - .5) * 9), life: .55 + Math.random() * .5 });
  }
}

function shoot(now) {
  if (now - lastShot < 170) return;
  lastShot = now;
  camera.getWorldDirection(cameraForward);
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const candidates = enemies.map(e => e.group.children[0]).filter(Boolean);
  const intersections = raycaster.intersectObjects(candidates, true);
  aimPoint.copy(hero.root.position).addScaledVector(cameraForward, 160);
  if (intersections.length) aimPoint.copy(intersections[0].point);
  const origin = hero.root.position.clone().add(new THREE.Vector3(0, .1, 0)).addScaledVector(cameraForward, 1.25);
  const direction = aimPoint.clone().sub(origin).normalize();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), mats.glow);
  mesh.position.copy(origin);
  scene.add(mesh);
  const trail = new THREE.PointLight(0x74edff, 3, 7);
  mesh.add(trail);
  projectiles.push({ mesh, direction, speed: 105, life: 1.8, damage: 42 });
}

function activate() {
  if (health <= 0) {
    setHealth(100);
    kills = 0;
    document.querySelector("#kills").textContent = "00";
    document.querySelector("#threat-level").textContent = "01";
    enemies.forEach(enemy => scene.remove(enemy.root));
    enemies.length = 0;
    for (let i = 0; i < 8; i++) spawnEnemy();
  }
  active = true;
  document.querySelector("#intro").classList.add("hidden");
  document.querySelector("#pause").classList.add("hidden");
  document.querySelector(".pause-card .eyebrow").textContent = "AEGIS SYSTEMS // STANDBY";
  document.querySelector(".pause h2").innerHTML = "MISSION<br /><span>PAUSED</span>";
  document.querySelector(".pause p").textContent = "Click to return to the city.";
  document.querySelector("#resume-button").innerHTML = "RESUME MISSION <b>↗</b>";
  if (!isMobile) renderer.domElement.requestPointerLock?.();
}
document.querySelector("#pause-button").addEventListener("click", () => {
  if (!active) return;
  active = false;
  document.querySelector("#pause").classList.remove("hidden");
  if (document.pointerLockElement) document.exitPointerLock();
});
document.querySelector("#start-button").addEventListener("click", activate);
document.querySelector("#resume-button").addEventListener("click", activate);
renderer.domElement.addEventListener("click", () => { if (!active && document.querySelector("#intro").classList.contains("hidden")) activate(); });
document.addEventListener("pointerlockchange", () => {
  if (isMobile) return;
  if (!document.pointerLockElement && active) {
    active = false;
    document.querySelector("#pause").classList.remove("hidden");
  }
});
document.addEventListener("mousemove", event => {
  if (!active || isMobile || !document.pointerLockElement) return;
  yaw -= event.movementX * .0024;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * .0018, -.55, .32);
});
document.addEventListener("keydown", event => {
  keys.add(event.code);
  if (["Space", "ArrowUp", "ArrowDown"].includes(event.code)) event.preventDefault();
  if (event.code === "Escape" && active) {
    active = false;
    document.querySelector("#pause").classList.remove("hidden");
  }
});
document.addEventListener("keyup", event => keys.delete(event.code));
document.addEventListener("mousedown", event => { if (event.button === 0) firing = true; });
document.addEventListener("mouseup", event => { if (event.button === 0) firing = false; });
window.addEventListener("blur", () => { keys.clear(); firing = false; });

const stick = document.querySelector(".touch-stick");
const stickKnob = document.querySelector("#stick-knob");
let stickPointer = null;
function moveStick(event) {
  if (event.pointerId !== stickPointer) return;
  const bounds = stick.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + (bounds.height - 18) / 2;
  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;
  const max = bounds.width * .34;
  const magnitude = Math.min(max, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const x = Math.cos(angle) * magnitude;
  const y = Math.sin(angle) * magnitude;
  stickKnob.style.transform = `translate(${x}px, ${y}px)`;
  touchState.x = x / max;
  touchState.forward = -y / max;
}
stick.addEventListener("pointerdown", event => {
  event.preventDefault();
  stickPointer = event.pointerId;
  stick.setPointerCapture(event.pointerId);
  moveStick(event);
});
stick.addEventListener("pointermove", moveStick);
function releaseStick(event) {
  if (event.pointerId !== stickPointer) return;
  stickPointer = null;
  touchState.x = 0;
  touchState.forward = 0;
  stickKnob.style.transform = "translate(0, 0)";
}
stick.addEventListener("pointerup", releaseStick);
stick.addEventListener("pointercancel", releaseStick);
stick.addEventListener("lostpointercapture", releaseStick);

const lookPad = document.querySelector("#look-pad");
let lookPointer = null;
let lastTouchX = 0;
let lastTouchY = 0;
lookPad.addEventListener("pointerdown", event => {
  if (!active) return;
  event.preventDefault();
  lookPointer = event.pointerId;
  lastTouchX = event.clientX;
  lastTouchY = event.clientY;
  lookPad.setPointerCapture(event.pointerId);
});
lookPad.addEventListener("pointermove", event => {
  if (event.pointerId !== lookPointer || !active) return;
  const dx = event.clientX - lastTouchX;
  const dy = event.clientY - lastTouchY;
  lastTouchX = event.clientX;
  lastTouchY = event.clientY;
  yaw -= dx * .004;
  pitch = THREE.MathUtils.clamp(pitch - dy * .003, -.55, .32);
});
const releaseLook = event => {
  if (event.pointerId === lookPointer) lookPointer = null;
};
lookPad.addEventListener("pointerup", releaseLook);
lookPad.addEventListener("pointercancel", releaseLook);
lookPad.addEventListener("lostpointercapture", releaseLook);
const bindTouchButton = (id, on, off) => {
  const button = document.querySelector(`#${id}`);
  const press = event => {
    event.preventDefault();
    button.classList.add("pressed");
    button.setPointerCapture(event.pointerId);
    on();
  };
  const release = event => {
    event.preventDefault();
    button.classList.remove("pressed");
    off();
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
};
bindTouchButton("ascend-button", () => { touchState.ascend = true; }, () => { touchState.ascend = false; });
bindTouchButton("descend-button", () => { touchState.descend = true; }, () => { touchState.descend = false; });
bindTouchButton("boost-button", () => { touchState.boost = true; }, () => { touchState.boost = false; });
bindTouchButton("fire-button", () => { firing = true; }, () => { firing = false; });

function update(dt, now) {
  const heroPos = hero.root.position;
  forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = tempV.set(Math.cos(yaw), 0, -Math.sin(yaw));
  const desired = new THREE.Vector3();
  if (active) {
    if (keys.has("KeyW")) desired.add(forward);
    if (keys.has("KeyS")) desired.sub(forward);
    if (keys.has("KeyD")) desired.add(right);
    if (keys.has("KeyA")) desired.sub(right);
    desired.addScaledVector(right, touchState.x);
    desired.addScaledVector(forward, touchState.forward);
    if (keys.has("Space") || keys.has("ArrowUp") || touchState.ascend) desired.y += 1;
    if (keys.has("ControlLeft") || keys.has("ControlRight") || keys.has("ArrowDown") || touchState.descend) desired.y -= 1;
    if (desired.lengthSq()) desired.normalize();
    const boosting = keys.has("ShiftLeft") || keys.has("ShiftRight") || touchState.boost;
    const maxSpeed = boosting ? 62 : 34;
    velocity.lerp(desired.multiplyScalar(maxSpeed), 1 - Math.exp(-3.5 * dt));
    if (!desired.lengthSq()) velocity.multiplyScalar(Math.exp(-2.2 * dt));
    heroPos.addScaledVector(velocity, dt);
    heroPos.x = THREE.MathUtils.clamp(heroPos.x, -465, 465);
    heroPos.z = THREE.MathUtils.clamp(heroPos.z, -465, 465);
    heroPos.y = THREE.MathUtils.clamp(heroPos.y, 3, 100);
    if (firing) shoot(now);
    hero.body.rotation.z = THREE.MathUtils.lerp(hero.body.rotation.z, -velocity.x * .008, .08);
    hero.body.rotation.x = THREE.MathUtils.lerp(hero.body.rotation.x, velocity.z * .006, .08);
    hero.root.rotation.y = yaw;
    hero.thrusters.forEach((f, i) => {
      f.visible = heroPos.y > 4 || desired.lengthSq() > .1;
      f.scale.y = .8 + Math.random() * .6;
      f.material.opacity = .58 + Math.random() * .38;
    });
  } else {
    velocity.multiplyScalar(Math.exp(-5 * dt));
  }

  const look = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  cameraOffset.set(-look.x * 9, 3.3 - look.y * 5, -look.z * 9);
  const desiredCamera = heroPos.clone().add(cameraOffset);
  camera.position.lerp(desiredCamera, 1 - Math.exp(-5 * dt));
  camera.lookAt(heroPos.clone().add(new THREE.Vector3(0, .2, 0)).addScaledVector(look, 15));

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    const delta = heroPos.clone().sub(enemy.root.position);
    const distance = delta.length();
    if (distance > 2.6) {
      delta.normalize();
      enemy.root.position.addScaledVector(delta, enemy.speed * dt);
      enemy.root.position.y = 2 + Math.sin(now * .003 + enemy.phase) * .45;
      enemy.group.rotation.y = Math.atan2(delta.x, delta.z);
    } else if (now - lastDamage > 550) {
      lastDamage = now;
      setHealth(health - enemy.damage);
      addBurst(heroPos.clone().add(new THREE.Vector3(0, .3, 0)), 0xff775d, 5);
    }
    enemy.bar.lookAt(camera.position);
    enemy.bar.scale.x = Math.max(.02, enemy.health / enemy.maxHealth);
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const projectile = projectiles[i];
    projectile.mesh.position.addScaledVector(projectile.direction, projectile.speed * dt);
    projectile.life -= dt;
    let hit = false;
    for (let e = enemies.length - 1; e >= 0; e--) {
      const enemy = enemies[e];
      if (projectile.mesh.position.distanceTo(enemy.root.position.clone().add(new THREE.Vector3(0, .5, 0))) < (enemy.heavy ? 2.5 : 1.5)) {
        enemy.health -= projectile.damage;
        addBurst(projectile.mesh.position, 0x92efff, 4);
        hit = true;
        if (enemy.health <= 0) {
          addBurst(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)), enemy.heavy ? 0xff7750 : 0xffb562, enemy.heavy ? 24 : 14);
          scene.remove(enemy.root);
          enemies.splice(e, 1);
          kills++;
          document.querySelector("#kills").textContent = String(kills).padStart(2, "0");
          document.querySelector("#threat-level").textContent = String(1 + Math.floor(kills / 5)).padStart(2, "0");
          if (enemies.length < 8) setTimeout(spawnEnemy, 900);
        }
        break;
      }
    }
    if (hit || projectile.life <= 0) {
      scene.remove(projectile.mesh);
      projectiles.splice(i, 1);
    }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.mesh.position.addScaledVector(p.velocity, dt);
    p.velocity.y -= 11 * dt;
    p.life -= dt;
    p.mesh.material.opacity = Math.max(0, p.life);
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }
  const lat = (40.7549 + (heroPos.z / 111000)).toFixed(4);
  const lon = (73.984 - (heroPos.x / 85000)).toFixed(4);
  document.querySelector("#coords").textContent = `${lat}° N  ${lon}° W`;
}

let previous = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - previous) / 1000, .04);
  previous = now;
  update(dt, now);
  renderer.render(scene, camera);
  const time = new Date();
  document.querySelector("#clock").textContent = time.toLocaleTimeString("en-US", { hour12: false });
}
requestAnimationFrame(animate);

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
