import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ANIMALS, GAME_CONFIG, getAnimalById } from './questions.js';
import { ARExperience, createAnimalModel } from './ar.js';

const state = {
  started: false,
  score: 0,
  stars: 0,
  discovered: new Set(),
  selectedId: null,
  elapsedSeconds: 0,
  timerId: null,
  musicEnabled: false,
  finished: false
};

const dom = {
  startScreen: document.getElementById('startScreen'),
  gameScreen: document.getElementById('gameScreen'),
  startButton: document.getElementById('startButton'),
  instructionsButton: document.getElementById('instructionsButton'),
  musicButton: document.getElementById('musicButton'),
  startArButton: document.getElementById('startArButton'),
  gameArButton: document.getElementById('gameArButton'),
  sceneHost: document.getElementById('sceneHost'),
  score: document.getElementById('scoreValue'),
  stars: document.getElementById('starsValue'),
  timer: document.getElementById('timerValue'),
  discovered: document.getElementById('discoveredValue'),
  progressBar: document.getElementById('progressBar'),
  progressText: document.getElementById('progressText'),
  infoModal: document.getElementById('infoModal'),
  modalClose: document.getElementById('modalClose'),
  animalIcon: document.getElementById('animalIcon'),
  animalTitle: document.getElementById('animalTitle'),
  animalFact: document.getElementById('animalFact'),
  animalHabitat: document.getElementById('animalHabitat'),
  animalFeature: document.getElementById('animalFeature'),
  infoStage: document.getElementById('infoStage'),
  questionStage: document.getElementById('questionStage'),
  startQuestion: document.getElementById('startQuestion'),
  questionText: document.getElementById('questionText'),
  choices: document.getElementById('choices'),
  feedback: document.getElementById('feedback'),
  instructionsModal: document.getElementById('instructionsModal'),
  instructionsClose: document.getElementById('instructionsClose'),
  arPicker: document.getElementById('arPicker'),
  arPickerGrid: document.getElementById('arPickerGrid'),
  arCompatibility: document.getElementById('arCompatibility'),
  arPickerClose: document.getElementById('arPickerClose'),
  finishOverlay: document.getElementById('finishOverlay'),
  treasureChest: document.getElementById('treasureChest'),
  finishBefore: document.getElementById('finishBefore'),
  medalCard: document.getElementById('medalCard'),
  finalScore: document.getElementById('finalScore'),
  finalTime: document.getElementById('finalTime'),
  replayButton: document.getElementById('replayButton'),
  toast: document.getElementById('toast'),
  confetti: document.getElementById('confettiLayer'),
  bootOverlay: document.getElementById('bootOverlay'),
  bootMessage: document.getElementById('bootMessage'),
  bootRetry: document.getElementById('bootRetry')
};

class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicTimer = null;
    this.step = 0;
  }

  ensureContext() {
    if (!this.context) {
      this.context = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  tone(frequency, duration = 0.18, type = 'sine', volume = 0.22, delay = 0) {
    this.ensureContext();
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      this.tone(frequency, 0.24, 'triangle', 0.28, index * 0.08);
    });
  }

  error() {
    this.tone(210, 0.2, 'sawtooth', 0.16);
    this.tone(160, 0.24, 'sawtooth', 0.13, 0.12);
  }

  click() {
    this.tone(620, 0.08, 'sine', 0.1);
  }

  treasure() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((frequency, index) => {
      this.tone(frequency, 0.35, 'triangle', 0.24, index * 0.09);
    });
  }

  startMusic() {
    this.ensureContext();
    if (this.musicTimer) return;
    const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
    const playStep = () => {
      if (!state.musicEnabled) return;
      const frequency = melody[this.step % melody.length];
      this.tone(frequency, 0.42, 'sine', 0.06);
      this.tone(frequency / 2, 0.58, 'triangle', 0.035, 0.02);
      this.step += 1;
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, 560);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}

const sounds = new SoundEngine();
const arExperience = new ARExperience();

let scene;
let camera;
let renderer;
let controls;
let raycaster;
let pointer;
let clock;
let bubbles;
let animalObjects = [];
let selectedObject = null;
let hoveredObject = null;

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x062f46);
  scene.fog = new THREE.FogExp2(0x0a5870, 0.045);

  camera = new THREE.PerspectiveCamera(46, dom.sceneHost.clientWidth / dom.sceneHost.clientHeight, 0.1, 80);
  camera.position.set(0, 3.7, 10.5);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(dom.sceneHost.clientWidth, dom.sceneHost.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  dom.sceneHost.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 7.5;
  controls.maxDistance = 13;
  controls.minPolarAngle = 0.85;
  controls.maxPolarAngle = 1.35;
  controls.target.set(0, -0.1, 0);
  controls.update();

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  clock = new THREE.Clock();

  addLighting();
  addOceanFloor();
  addPaperCorals();
  addAnimals();
  addBubbles();
  addFishSchool();

  renderer.domElement.addEventListener('pointermove', onScenePointerMove);
  renderer.domElement.addEventListener('pointerleave', clearHover);
  renderer.domElement.addEventListener('click', onSceneClick);
  window.addEventListener('resize', resizeScene);

  animate();
}

function addLighting() {
  scene.add(new THREE.HemisphereLight(0xbef8ff, 0x0c3a4b, 2.7));

  const sun = new THREE.DirectionalLight(0xd9ffff, 3.4);
  sun.position.set(-4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  scene.add(sun);

  const turquoise = new THREE.PointLight(0x37f5dd, 16, 18, 2);
  turquoise.position.set(4, 1, 2);
  scene.add(turquoise);

  const pink = new THREE.PointLight(0xff8bd6, 9, 12, 2);
  pink.position.set(-4, 0, -2);
  scene.add(pink);
}

function paperMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.94,
    metalness: 0.01,
    flatShading: true,
    transparent: Boolean(options.transparent),
    opacity: options.opacity ?? 1,
    side: THREE.DoubleSide
  });
}

function addOceanFloor() {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(13, 64),
    paperMaterial('#d8c38e')
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.34;
  floor.receiveShadow = true;
  scene.add(floor);

  const rings = [4.7, 7.5, 10.2];
  rings.forEach((radius, index) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius, radius + 0.2, 64),
      paperMaterial(index % 2 ? '#0b7891' : '#0a6a83', { transparent: true, opacity: 0.4 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.31;
    scene.add(ring);
  });

  for (let i = 0; i < 28; i += 1) {
    const angle = i * 2.47;
    const radius = 3 + (i % 7) * 1.15;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.15 + (i % 4) * 0.045, 0),
      paperMaterial(i % 3 === 0 ? '#b79d74' : '#cbb58d')
    );
    rock.position.set(Math.cos(angle) * radius, -1.17, Math.sin(angle) * radius);
    rock.scale.y = 0.55;
    rock.rotation.set(i * 0.2, i * 0.33, 0);
    rock.castShadow = true;
    scene.add(rock);
  }

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(35, 20, 16, 8),
    new THREE.MeshBasicMaterial({ color: 0x58e3ef, transparent: true, opacity: 0.05, wireframe: true })
  );
  surface.position.set(0, 6, -4);
  surface.rotation.x = Math.PI / 2;
  scene.add(surface);
}

function addPaperCorals() {
  const coralColors = ['#ff7aa8', '#ffb347', '#9a7cf8', '#45d6a7', '#f36b5c'];
  for (let i = 0; i < 20; i += 1) {
    const group = new THREE.Group();
    const angle = (i / 20) * Math.PI * 2;
    const radius = 5.2 + (i % 4) * 0.8;
    const branches = 3 + (i % 3);
    for (let branch = 0; branch < branches; branch += 1) {
      const height = 0.55 + ((branch + i) % 4) * 0.18;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.11, height, 5),
        paperMaterial(coralColors[(i + branch) % coralColors.length])
      );
      stem.position.set((branch - branches / 2) * 0.16, height / 2, 0);
      stem.rotation.z = (branch - branches / 2) * 0.15;
      stem.castShadow = true;
      group.add(stem);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 6, 4),
        paperMaterial(coralColors[(i + branch + 1) % coralColors.length])
      );
      tip.position.set(stem.position.x + Math.sin(stem.rotation.z) * height / 2, height, 0);
      tip.castShadow = true;
      group.add(tip);
    }
    group.position.set(Math.cos(angle) * radius, -1.27, Math.sin(angle) * radius);
    group.rotation.y = -angle;
    scene.add(group);
  }

  for (let i = 0; i < 18; i += 1) {
    const seaweed = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 1.1 + (i % 4) * 0.2, 1, 4),
      paperMaterial(i % 2 ? '#1fbd86' : '#2ad39a', { transparent: true, opacity: 0.94 })
    );
    const angle = i * 2.13;
    const radius = 4.3 + (i % 6) * 0.62;
    seaweed.position.set(Math.cos(angle) * radius, -0.7, Math.sin(angle) * radius);
    seaweed.rotation.y = -angle;
    seaweed.userData.baseRotation = seaweed.rotation.z;
    seaweed.userData.waveOffset = i * 0.43;
    seaweed.userData.seaweed = true;
    scene.add(seaweed);
  }
}

function makeLabelSprite(animal) {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 150;
  const context = canvas.getContext('2d');
  context.direction = 'rtl';
  context.fillStyle = 'rgba(5, 45, 62, 0.92)';
  roundRect(context, 8, 8, 504, 134, 34);
  context.fill();
  context.lineWidth = 7;
  context.strokeStyle = animal.accent;
  context.stroke();
  context.font = '700 44px Tahoma, Arial';
  context.fillStyle = '#ffffff';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`${animal.icon} ${animal.name}`, 260, 76);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(2.35, 0.68, 1);
  sprite.position.y = 1.65;
  sprite.renderOrder = 10;
  return sprite;
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function addAnimals() {
  const placements = [
    [-3.25, -0.85, 1.75],
    [0, -0.85, 1.55],
    [3.25, -0.85, 1.75],
    [-3.25, -0.85, -1.7],
    [0, -0.85, -1.85],
    [3.25, -0.85, -1.7]
  ];

  ANIMALS.forEach((animal, index) => {
    const wrapper = new THREE.Group();
    wrapper.userData.animalId = animal.id;
    wrapper.userData.baseY = placements[index][1];
    wrapper.userData.floatOffset = index * 0.78;
    wrapper.position.set(...placements[index]);

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.32, 0.18, 24),
      paperMaterial(index % 2 ? '#0e8294' : '#11758b')
    );
    platform.position.y = -0.42;
    platform.castShadow = true;
    platform.receiveShadow = true;
    wrapper.add(platform);

    const innerPlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.09, 24),
      paperMaterial(animal.color)
    );
    innerPlatform.position.y = -0.29;
    innerPlatform.castShadow = true;
    wrapper.add(innerPlatform);

    const model = createAnimalModel(animal.id, 0.82);
    model.userData.mainModel = true;
    wrapper.add(model);

    const label = makeLabelSprite(animal);
    wrapper.add(label);

    const statusStar = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createEmojiTexture('⭐'),
      transparent: true,
      opacity: 0
    }));
    statusStar.scale.set(0.62, 0.62, 1);
    statusStar.position.set(0.88, 1.22, 0.15);
    statusStar.userData.statusStar = true;
    wrapper.add(statusStar);

    wrapper.traverse((child) => {
      child.userData.animalId = animal.id;
    });

    animalObjects.push(wrapper);
    scene.add(wrapper);
  });
}

function createEmojiTexture(emoji) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.font = '92px serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(emoji, 64, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addBubbles() {
  const count = 180;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = Math.random() * 10 - 3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 13;
    sizes[i] = 0.4 + Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  bubbles = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xc8fbff, size: 0.075, transparent: true, opacity: 0.65, depthWrite: false })
  );
  scene.add(bubbles);
}

function addFishSchool() {
  for (let i = 0; i < 11; i += 1) {
    const fish = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 5),
      paperMaterial(i % 2 ? '#74e4f2' : '#f8d06b', { transparent: true, opacity: 0.62 })
    );
    body.scale.set(1.7, 0.75, 0.35);
    fish.add(body);
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(-0.24, 0.17);
    tailShape.lineTo(-0.24, -0.17);
    tailShape.closePath();
    const tail = new THREE.Mesh(new THREE.ShapeGeometry(tailShape), paperMaterial(i % 2 ? '#74e4f2' : '#f8d06b'));
    tail.position.x = -0.23;
    fish.add(tail);
    fish.position.set(-8 + i * 1.4, 2 + (i % 4) * 0.5, -4 - (i % 3));
    fish.scale.setScalar(0.7 + (i % 3) * 0.15);
    fish.userData.fish = true;
    fish.userData.speed = 0.003 + (i % 4) * 0.0008;
    scene.add(fish);
  }
}

function onScenePointerMove(event) {
  if (!state.started || dom.infoModal.classList.contains('is-open')) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(animalObjects, true);
  const wrapper = intersections.length ? findAnimalWrapper(intersections[0].object) : null;

  if (hoveredObject !== wrapper) {
    if (hoveredObject && hoveredObject !== selectedObject) hoveredObject.userData.hovered = false;
    hoveredObject = wrapper;
    if (hoveredObject) hoveredObject.userData.hovered = true;
    renderer.domElement.style.cursor = hoveredObject ? 'pointer' : 'grab';
  }
}

function clearHover() {
  if (hoveredObject && hoveredObject !== selectedObject) hoveredObject.userData.hovered = false;
  hoveredObject = null;
  renderer.domElement.style.cursor = 'grab';
}

function onSceneClick(event) {
  if (!state.started || event.target !== renderer.domElement) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(animalObjects, true);
  if (!intersections.length) return;
  const wrapper = findAnimalWrapper(intersections[0].object);
  if (wrapper) selectAnimal(wrapper.userData.animalId);
}

function findAnimalWrapper(object) {
  let current = object;
  while (current && !animalObjects.includes(current)) current = current.parent;
  return current;
}

function selectAnimal(id) {
  sounds.click();
  state.selectedId = id;
  selectedObject = animalObjects.find((object) => object.userData.animalId === id);
  selectedObject.userData.selected = true;
  showAnimalInfo(id);
}

function showAnimalInfo(id) {
  const animal = getAnimalById(id);
  dom.animalIcon.textContent = animal.icon;
  dom.animalTitle.textContent = animal.name;
  dom.animalTitle.style.setProperty('--animal-color', animal.color);
  dom.animalFact.textContent = animal.fact;
  dom.animalHabitat.textContent = animal.habitat;
  dom.animalFeature.textContent = animal.feature;
  dom.infoStage.hidden = false;
  dom.questionStage.hidden = true;
  dom.feedback.textContent = '';
  dom.feedback.className = 'feedback';
  dom.infoModal.classList.add('is-open');
  dom.infoModal.setAttribute('aria-hidden', 'false');
}

function closeAnimalModal() {
  dom.infoModal.classList.remove('is-open');
  dom.infoModal.setAttribute('aria-hidden', 'true');
  if (selectedObject) selectedObject.userData.selected = false;
  selectedObject = null;
}

function showQuestion() {
  const animal = getAnimalById(state.selectedId);
  dom.infoStage.hidden = true;
  dom.questionStage.hidden = false;
  dom.questionText.textContent = animal.question;
  dom.feedback.textContent = '';
  dom.feedback.className = 'feedback';
  dom.choices.replaceChildren();

  animal.choices.forEach((choice, index) => {
    const button = document.createElement('button');
    button.className = 'choice-button';
    button.type = 'button';
    button.innerHTML = `<span class="choice-letter">${['أ', 'ب', 'ج', 'د'][index]}</span><span>${choice}</span>`;
    button.addEventListener('click', () => answerQuestion(index, button));
    dom.choices.appendChild(button);
  });
}

function answerQuestion(choiceIndex, button) {
  const animal = getAnimalById(state.selectedId);
  const buttons = [...dom.choices.querySelectorAll('button')];

  if (choiceIndex === animal.correct) {
    buttons.forEach((item) => { item.disabled = true; });
    button.classList.add('is-correct');
    dom.feedback.className = 'feedback success';

    if (!state.discovered.has(animal.id)) {
      state.discovered.add(animal.id);
      state.score += GAME_CONFIG.pointsPerCorrectAnswer;
      state.stars += 1;
      dom.feedback.textContent = `إجابة رائعة! أضيفت ${GAME_CONFIG.pointsPerCorrectAnswer} نقاط واكتشفتِ ${animal.name}.`;
      markAnimalDiscovered(animal.id);
      updateHUD();
      launchConfetti(42);
      sounds.success();
      showToast(`+${GAME_CONFIG.pointsPerCorrectAnswer} نقاط ⭐`);
    } else {
      dom.feedback.textContent = 'إجابة صحيحة! سبق أن اكتشفتِ هذا الحيوان.';
      sounds.success();
    }

    if (state.discovered.size === GAME_CONFIG.totalAnimals && !state.finished) {
      state.finished = true;
      window.setTimeout(() => {
        closeAnimalModal();
        showFinish();
      }, 1350);
    } else {
      window.setTimeout(closeAnimalModal, 1500);
    }
  } else {
    button.classList.add('is-wrong');
    button.disabled = true;
    dom.feedback.className = 'feedback error';
    dom.feedback.textContent = `حاولي مرة أخرى. تلميح: ${animal.hint}`;
    sounds.error();
    dom.questionStage.classList.remove('shake');
    void dom.questionStage.offsetWidth;
    dom.questionStage.classList.add('shake');
  }
}

function markAnimalDiscovered(id) {
  const object = animalObjects.find((item) => item.userData.animalId === id);
  if (!object) return;
  object.userData.discovered = true;
  const star = object.children.find((child) => child.userData.statusStar);
  if (star) star.material.opacity = 1;
}

function updateHUD() {
  dom.score.textContent = state.score;
  dom.stars.textContent = state.stars;
  dom.discovered.textContent = `${state.discovered.size}/${GAME_CONFIG.totalAnimals}`;
  const progress = Math.round((state.discovered.size / GAME_CONFIG.totalAnimals) * 100);
  dom.progressBar.style.width = `${progress}%`;
  dom.progressText.textContent = `${progress}%`;
}

function startGame() {
  sounds.click();
  state.started = true;
  dom.startScreen.classList.add('is-hidden');
  dom.gameScreen.classList.add('is-active');
  dom.gameScreen.setAttribute('aria-hidden', 'false');
  startTimer();
  window.setTimeout(() => showToast('اختاري مجسمًا لبدء الاكتشاف 🐠'), 650);
}

function startTimer() {
  if (state.timerId) window.clearInterval(state.timerId);
  state.timerId = window.setInterval(() => {
    state.elapsedSeconds += 1;
    dom.timer.textContent = formatTime(state.elapsedSeconds);
  }, 1000);
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function toggleMusic() {
  state.musicEnabled = !state.musicEnabled;
  dom.musicButton.classList.toggle('is-on', state.musicEnabled);
  dom.musicButton.setAttribute('aria-pressed', String(state.musicEnabled));
  dom.musicButton.querySelector('.button-label').textContent = state.musicEnabled ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى';
  dom.musicButton.querySelector('.button-icon').textContent = state.musicEnabled ? '🔊' : '🔇';
  if (state.musicEnabled) sounds.startMusic();
  else sounds.stopMusic();
}

function openInstructions() {
  sounds.click();
  dom.instructionsModal.classList.add('is-open');
  dom.instructionsModal.setAttribute('aria-hidden', 'false');
}

function closeInstructions() {
  dom.instructionsModal.classList.remove('is-open');
  dom.instructionsModal.setAttribute('aria-hidden', 'true');
}

function buildARPicker() {
  dom.arPickerGrid.replaceChildren();
  ANIMALS.forEach((animal) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ar-animal-button';
    button.style.setProperty('--animal-color', animal.color);
    button.innerHTML = `<span>${animal.icon}</span><strong>${animal.name}</strong>`;
    button.addEventListener('click', () => {
      dom.arPicker.classList.remove('is-open');
      dom.arPicker.setAttribute('aria-hidden', 'true');
      arExperience.start(animal.id).catch((error) => {
        console.error('فشل تشغيل وضع AR.', error);
        showToast('تعذر تشغيل الكاميرا أو الواقع المعزز. تحققي من الأذونات.');
      });
    });
    dom.arPickerGrid.appendChild(button);
  });
}

function updateARCompatibility() {
  const report = arExperience.getCompatibilityReport();
  dom.arCompatibility.className = `ar-compatibility is-${report.level}`;
  dom.arCompatibility.textContent = report.text;
}

function openARPicker() {
  sounds.click();
  updateARCompatibility();
  dom.arPicker.classList.add('is-open');
  dom.arPicker.setAttribute('aria-hidden', 'false');
  arExperience.detectSupport().finally(updateARCompatibility);
}

function closeARPicker() {
  dom.arPicker.classList.remove('is-open');
  dom.arPicker.setAttribute('aria-hidden', 'true');
}

function showFinish() {
  window.clearInterval(state.timerId);
  dom.finishBefore.hidden = false;
  dom.medalCard.hidden = true;
  dom.treasureChest.classList.remove('is-open');
  dom.finishOverlay.classList.add('is-open');
  dom.finishOverlay.setAttribute('aria-hidden', 'false');
  launchConfetti(70);
}

function openTreasure() {
  if (dom.treasureChest.classList.contains('is-open')) return;
  dom.treasureChest.classList.add('is-open');
  sounds.treasure();
  launchConfetti(120);
  window.setTimeout(() => {
    dom.finishBefore.hidden = true;
    dom.medalCard.hidden = false;
    dom.finalScore.textContent = state.score;
    dom.finalTime.textContent = formatTime(state.elapsedSeconds);
    saveBestResult();
  }, 900);
}

function saveBestResult() {
  try {
    const previous = JSON.parse(localStorage.getItem('invertebratesXRBest') || 'null');
    const current = { score: state.score, time: state.elapsedSeconds, date: new Date().toISOString() };
    if (!previous || current.score > previous.score || (current.score === previous.score && current.time < previous.time)) {
      localStorage.setItem('invertebratesXRBest', JSON.stringify(current));
    }
  } catch (error) {
    console.warn('تعذر حفظ أفضل نتيجة.', error);
  }
}

function resetGame() {
  window.clearInterval(state.timerId);
  state.score = 0;
  state.stars = 0;
  state.discovered.clear();
  state.selectedId = null;
  state.elapsedSeconds = 0;
  state.finished = false;
  dom.timer.textContent = '00:00';
  dom.finishOverlay.classList.remove('is-open');
  dom.finishOverlay.setAttribute('aria-hidden', 'true');
  dom.medalCard.hidden = true;
  animalObjects.forEach((object) => {
    object.userData.discovered = false;
    object.userData.selected = false;
    const star = object.children.find((child) => child.userData.statusStar);
    if (star) star.material.opacity = 0;
  });
  updateHUD();
  startTimer();
  showToast('بدأت رحلة جديدة! 🌊');
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => dom.toast.classList.remove('is-visible'), 2400);
}

function launchConfetti(amount = 50) {
  const symbols = ['⭐', '✨', '💫', '🫧', '🐚'];
  for (let i = 0; i < amount; i += 1) {
    const particle = document.createElement('span');
    particle.className = 'confetti-particle';
    particle.textContent = symbols[i % symbols.length];
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.setProperty('--drift', `${(Math.random() - 0.5) * 38}vw`);
    particle.style.setProperty('--spin', `${Math.random() * 900 - 450}deg`);
    particle.style.animationDelay = `${Math.random() * 0.35}s`;
    particle.style.animationDuration = `${1.6 + Math.random() * 1.5}s`;
    dom.confetti.appendChild(particle);
    particle.addEventListener('animationend', () => particle.remove());
  }
}

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();
  controls.update();

  animalObjects.forEach((object) => {
    const targetScale = object.userData.selected ? 1.3 : object.userData.hovered ? 1.1 : 1;
    object.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);
    object.position.y = object.userData.baseY + Math.sin(time * 1.35 + object.userData.floatOffset) * 0.07;
    if (object.userData.discovered) object.rotation.y = Math.sin(time * 0.8 + object.userData.floatOffset) * 0.05;
  });

  scene.traverse((object) => {
    if (object.userData.seaweed) {
      object.rotation.z = Math.sin(time * 1.2 + object.userData.waveOffset) * 0.12;
    }
    if (object.userData.fish) {
      object.position.x += object.userData.speed * 10;
      if (object.position.x > 9) object.position.x = -9;
      object.position.y += Math.sin(time * 1.8 + object.position.z) * 0.0015;
    }
  });

  if (bubbles) {
    bubbles.rotation.y = time * 0.018;
    bubbles.position.y = (time * 0.12) % 1.5;
  }

  renderer.render(scene, camera);
}

function resizeScene() {
  const width = dom.sceneHost.clientWidth;
  const height = dom.sceneHost.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function hideBootOverlay() {
  if (!dom.bootOverlay) return;
  dom.bootOverlay.classList.add('is-ready');
  window.setTimeout(() => { dom.bootOverlay.hidden = true; }, 220);
}

function showBootError(message) {
  if (window.XRShowFatal) window.XRShowFatal(message);
  if (dom.bootRetry) dom.bootRetry.hidden = false;
}

function bindEvents() {
  dom.startButton.addEventListener('click', startGame);
  dom.instructionsButton.addEventListener('click', openInstructions);
  dom.instructionsClose.addEventListener('click', closeInstructions);
  dom.musicButton.addEventListener('click', toggleMusic);
  dom.startArButton.addEventListener('click', openARPicker);
  dom.gameArButton.addEventListener('click', openARPicker);
  dom.arPickerClose.addEventListener('click', closeARPicker);
  dom.modalClose.addEventListener('click', closeAnimalModal);
  dom.startQuestion.addEventListener('click', showQuestion);
  dom.treasureChest.addEventListener('click', openTreasure);
  dom.replayButton.addEventListener('click', resetGame);
  dom.bootRetry?.addEventListener('click', () => window.location.reload());

  [dom.infoModal, dom.instructionsModal, dom.arPicker].forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target !== modal) return;
      if (modal === dom.infoModal) closeAnimalModal();
      if (modal === dom.instructionsModal) closeInstructions();
      if (modal === dom.arPicker) closeARPicker();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeAnimalModal();
    closeInstructions();
    closeARPicker();
  });
}

function bootstrap() {
  try {
    buildARPicker();
    initScene();
    bindEvents();
    updateHUD();
    hideBootOverlay();
  } catch (error) {
    console.error('تعذر تهيئة اللعبة.', error);
    showBootError('تعذر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز. جرّبي متصفح Chrome محدثًا وفعّلي تسريع الرسومات.');
  }
}

bootstrap();
