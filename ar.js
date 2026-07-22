import * as THREE from 'three';

const PAPER_EDGE = '#12384a';

function paperMaterial(color, transparent = false, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
    transparent,
    opacity,
    side: THREE.DoubleSide
  });
}

function addMesh(parent, geometry, color, options = {}) {
  const {
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    scale = [1, 1, 1],
    transparent = false,
    opacity = 1,
    edge = true
  } = options;

  const mesh = new THREE.Mesh(geometry, paperMaterial(color, transparent, opacity));
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  if (edge && geometry.attributes?.position?.count < 1800) {
    const edgeGeometry = new THREE.EdgesGeometry(geometry, 24);
    const line = new THREE.LineSegments(
      edgeGeometry,
      new THREE.LineBasicMaterial({ color: PAPER_EDGE, transparent: true, opacity: 0.42 })
    );
    line.position.copy(mesh.position);
    line.rotation.copy(mesh.rotation);
    line.scale.copy(mesh.scale);
    parent.add(line);
  }

  return mesh;
}

function makeStarGeometry(outerRadius = 0.82, innerRadius = 0.3, depth = 0.16) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1
  });
  geometry.center();
  return geometry;
}

function buildSponge() {
  const group = new THREE.Group();
  const tubes = [
    [-0.38, 0, 0.02, 0.72, 0.32],
    [0.05, 0.15, 0.02, 1.05, 0.38],
    [0.42, -0.05, 0.02, 0.82, 0.28]
  ];
  tubes.forEach(([x, y, z, height, radius], index) => {
    addMesh(group, new THREE.CylinderGeometry(radius * 0.72, radius, height, 10, 2, true), index === 1 ? '#f7ba3e' : '#f5cc60', {
      position: [x, y, z],
      rotation: [0, 0, index === 0 ? 0.12 : index === 2 ? -0.1 : 0]
    });
    addMesh(group, new THREE.TorusGeometry(radius * 0.72, 0.055, 6, 12), '#fff2b5', {
      position: [x, y + height / 2, z],
      rotation: [Math.PI / 2, 0, 0],
      edge: false
    });
  });
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.2;
    addMesh(group, new THREE.SphereGeometry(0.04, 6, 4), '#d99020', {
      position: [Math.sin(a) * 0.58, -0.18 + ((i % 4) * 0.18), 0.29 + Math.cos(a) * 0.05],
      edge: false
    });
  }
  group.position.y = 0.48;
  return group;
}

function buildJellyfish() {
  const group = new THREE.Group();
  const cap = new THREE.SphereGeometry(0.68, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  addMesh(group, cap, '#f58ac4', { rotation: [Math.PI, 0, 0], transparent: true, opacity: 0.9 });
  addMesh(group, new THREE.TorusGeometry(0.49, 0.065, 8, 20), '#ffd0e8', {
    position: [0, 0, 0], rotation: [Math.PI / 2, 0, 0], edge: false
  });
  for (let i = 0; i < 6; i += 1) {
    const x = (i - 2.5) * 0.18;
    const points = [
      new THREE.Vector3(x, -0.05, 0),
      new THREE.Vector3(x + (i % 2 ? 0.15 : -0.12), -0.45, 0.03),
      new THREE.Vector3(x + (i % 2 ? -0.04 : 0.1), -0.9, 0)
    ];
    addMesh(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 12, 0.035, 5, false), i % 2 ? '#f9a8d4' : '#fbcfe8', { edge: false });
  }
  group.position.y = 0.66;
  return group;
}

function buildSnail() {
  const group = new THREE.Group();
  addMesh(group, new THREE.CapsuleGeometry(0.25, 0.95, 5, 12), '#e6b77e', {
    position: [0.1, -0.18, 0], rotation: [0, 0, Math.PI / 2], scale: [1, 0.8, 1]
  });
  addMesh(group, new THREE.SphereGeometry(0.52, 18, 12), '#a78bfa', { position: [-0.1, 0.18, 0.02] });
  [0.12, 0.24, 0.36].forEach((radius, i) => {
    addMesh(group, new THREE.TorusGeometry(radius, 0.035, 6, 18), i % 2 ? '#d8ccff' : '#eee9ff', {
      position: [-0.1, 0.18, 0.52], edge: false
    });
  });
  addMesh(group, new THREE.SphereGeometry(0.28, 12, 8), '#e6b77e', { position: [0.63, -0.02, 0] });
  [-0.12, 0.12].forEach((z) => {
    addMesh(group, new THREE.CylinderGeometry(0.025, 0.035, 0.4, 6), '#c58f59', {
      position: [0.72, 0.25, z], rotation: [0, 0, -0.28], edge: false
    });
    addMesh(group, new THREE.SphereGeometry(0.055, 7, 5), '#18384a', {
      position: [0.78, 0.44, z], edge: false
    });
  });
  group.position.y = 0.4;
  return group;
}

function buildStarfish() {
  const group = new THREE.Group();
  addMesh(group, makeStarGeometry(), '#fb7185', { rotation: [Math.PI / 2, 0, -0.16] });
  for (let i = 0; i < 15; i += 1) {
    const angle = i * 2.37;
    const radius = 0.12 + (i % 5) * 0.11;
    addMesh(group, new THREE.SphereGeometry(0.035, 6, 4), '#ffd4db', {
      position: [Math.cos(angle) * radius, 0.13, Math.sin(angle) * radius], edge: false
    });
  }
  group.position.y = 0.24;
  return group;
}

function buildCrab() {
  const group = new THREE.Group();
  addMesh(group, new THREE.SphereGeometry(0.55, 14, 9), '#f97316', { scale: [1.25, 0.58, 0.9], position: [0, 0.12, 0] });
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i += 1) {
      const y = -0.02 - i * 0.08;
      addMesh(group, new THREE.CylinderGeometry(0.035, 0.05, 0.65, 6), '#ea580c', {
        position: [side * (0.57 + i * 0.06), y, 0],
        rotation: [0, 0, side * (Math.PI / 2.5 + i * 0.12)], edge: false
      });
    }
    const arm = addMesh(group, new THREE.CylinderGeometry(0.08, 0.11, 0.55, 7), '#f97316', {
      position: [side * 0.68, 0.28, 0], rotation: [0, 0, side * -0.75]
    });
    arm.userData.decorative = true;
    addMesh(group, new THREE.SphereGeometry(0.22, 9, 6), '#fb923c', {
      position: [side * 0.94, 0.48, 0], scale: [1.2, 0.8, 1]
    });
  });
  [-0.23, 0.23].forEach((x) => {
    addMesh(group, new THREE.CylinderGeometry(0.025, 0.04, 0.3, 6), '#c2410c', { position: [x, 0.48, 0], edge: false });
    addMesh(group, new THREE.SphereGeometry(0.075, 7, 5), '#143748', { position: [x, 0.66, 0], edge: false });
  });
  group.position.y = 0.3;
  return group;
}

function buildWorm() {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector3(-0.85, 0, 0),
    new THREE.Vector3(-0.45, 0.33, 0.05),
    new THREE.Vector3(-0.08, -0.12, 0),
    new THREE.Vector3(0.32, 0.32, -0.03),
    new THREE.Vector3(0.82, 0.03, 0)
  ];
  addMesh(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 28, 0.16, 9, false), '#4ade80', { edge: false });
  for (let i = 0; i < 14; i += 1) {
    const t = i / 13;
    const p = new THREE.CatmullRomCurve3(points).getPoint(t);
    addMesh(group, new THREE.TorusGeometry(0.165, 0.018, 5, 10), i % 2 ? '#bbf7d0' : '#86efac', {
      position: [p.x, p.y, p.z], rotation: [0, Math.PI / 2, 0], edge: false
    });
  }
  addMesh(group, new THREE.SphereGeometry(0.19, 9, 6), '#34d399', { position: [0.83, 0.03, 0] });
  [-0.065, 0.065].forEach((z) => addMesh(group, new THREE.SphereGeometry(0.025, 6, 4), '#12384a', {
    position: [0.97, 0.1, z], edge: false
  }));
  group.position.y = 0.4;
  return group;
}

export function createAnimalModel(type, scale = 1) {
  const builders = {
    sponges: buildSponge,
    cnidarians: buildJellyfish,
    mollusks: buildSnail,
    echinoderms: buildStarfish,
    arthropods: buildCrab,
    worms: buildWorm
  };
  const model = (builders[type] ?? buildSponge)();
  model.scale.setScalar(scale);
  model.userData.animalId = type;
  model.traverse((child) => {
    if (child.isMesh) child.userData.animalId = type;
  });
  return model;
}

export class ARExperience {
  constructor() {
    this.layer = document.getElementById('arLayer');
    this.host = document.getElementById('arCanvasHost');
    this.video = document.getElementById('arVideo');
    this.status = document.getElementById('arStatus');
    this.modeBadge = document.getElementById('arModeBadge');
    this.closeButton = document.getElementById('arClose');
    this.controls = document.getElementById('arControls');
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.session = null;
    this.hitTestSource = null;
    this.reticle = null;
    this.model = null;
    this.stream = null;
    this.mode = null;
    this.pointerMap = new Map();
    this.lastPinchDistance = 0;
    this.lastPinchCenter = null;
    this.clock = new THREE.Clock();
    this.xrSupported = null;
    this.supportChecked = false;
    this.boundResize = () => this.resizeFallback();
    this.boundSessionEnd = () => this.cleanup();
    this.boundXRSelect = () => this.placeModel();

    this.bindUI();
    this.detectSupport();
  }

  bindUI() {
    this.closeButton.addEventListener('click', () => this.stop());

    this.controls.addEventListener('click', (event) => {
      const action = event.target.closest('[data-ar-action]')?.dataset.arAction;
      if (!action || !this.model) return;

      const amount = this.mode === 'webxr' ? 0.07 : 0.12;
      if (action === 'rotate-left') this.model.rotation.y -= 0.22;
      if (action === 'rotate-right') this.model.rotation.y += 0.22;
      if (action === 'scale-up') this.model.scale.multiplyScalar(1.12);
      if (action === 'scale-down') this.model.scale.multiplyScalar(0.9);
      if (action === 'move-left') this.model.position.x -= amount;
      if (action === 'move-right') this.model.position.x += amount;
      if (action === 'move-up') this.model.position.z -= amount;
      if (action === 'move-down') this.model.position.z += amount;
      this.clampScale();
    });

    this.layer.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    this.layer.addEventListener('pointermove', (event) => this.onPointerMove(event));
    this.layer.addEventListener('pointerup', (event) => this.onPointerUp(event));
    this.layer.addEventListener('pointercancel', (event) => this.onPointerUp(event));

    // يمنع أزرار واجهة DOM من وضع نسخة جديدة من المجسم، مع إبقاء اللمس على المشهد فعالًا.
    this.layer.addEventListener('beforexrselect', (event) => {
      if (event.target.closest?.('button')) event.preventDefault();
    });
  }

  async detectSupport() {
    const secure = window.isSecureContext || ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!secure || !navigator.xr?.isSessionSupported) {
      this.xrSupported = false;
      this.supportChecked = true;
      return false;
    }

    try {
      this.xrSupported = await navigator.xr.isSessionSupported('immersive-ar');
    } catch (error) {
      console.warn('تعذر فحص دعم WebXR.', error);
      this.xrSupported = false;
    }
    this.supportChecked = true;
    return this.xrSupported;
  }

  getCompatibilityReport() {
    const secure = window.isSecureContext || ['localhost', '127.0.0.1'].includes(location.hostname);
    const camera = Boolean(navigator.mediaDevices?.getUserMedia);
    const xrApi = Boolean(navigator.xr);

    if (!secure) {
      return {
        level: 'warning',
        text: 'يلزم تشغيل المشروع عبر HTTPS أو localhost حتى يسمح المتصفح بالكاميرا وWebXR.'
      };
    }
    if (this.xrSupported === true) {
      return { level: 'success', text: 'الجهاز يدعم WebXR AR الحقيقي. سيُستخدم اكتشاف السطح عند توفره.' };
    }
    if (xrApi && !this.supportChecked) {
      return { level: 'pending', text: 'جارٍ فحص دعم WebXR على هذا الجهاز…' };
    }
    if (camera) {
      return { level: 'info', text: 'سيعمل وضع المحاكاة بالكاميرا؛ WebXR الحقيقي غير متاح في هذا المتصفح.' };
    }
    return { level: 'warning', text: 'لا تتوفر واجهة WebXR أو الكاميرا في هذا المتصفح.' };
  }

  openLayer(mode) {
    this.layer.classList.remove('webxr-mode', 'fallback-mode');
    if (mode) this.layer.classList.add(`${mode}-mode`);
    this.layer.classList.add('is-open');
    this.layer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('ar-active');
  }

  async start(animalId) {
    // يجب استدعاء requestSession مباشرة داخل حدث النقر؛ لذلك لا توجد await قبلها.
    this.disposeResources();
    this.openLayer();
    this.status.textContent = 'جاري تشغيل الواقع المعزز…';
    this.modeBadge.textContent = 'XR';

    const secure = window.isSecureContext || ['localhost', '127.0.0.1'].includes(location.hostname);
    const mayTryXR = secure && Boolean(navigator.xr?.requestSession) && this.xrSupported !== false;

    if (mayTryXR) {
      try {
        // إنشاء الوعد نفسه يستهلك تفعيل المستخدم مباشرة قبل فقدانه بسبب أي انتظار.
        const sessionPromise = navigator.xr.requestSession('immersive-ar', {
          requiredFeatures: [],
          optionalFeatures: ['hit-test', 'dom-overlay', 'local-floor', 'anchors'],
          domOverlay: { root: this.layer }
        });
        this.status.textContent = 'وافقي على إذن الواقع المعزز للمتابعة…';
        const session = await sessionPromise;
        await this.startWebXR(animalId, session);
        return;
      } catch (error) {
        console.warn('تعذر بدء WebXR، سيتم تشغيل المحاكاة بالكاميرا.', error);
        const failedSession = this.session;
        if (failedSession) {
          failedSession.removeEventListener('end', this.boundSessionEnd);
          failedSession.removeEventListener('select', this.boundXRSelect);
          try { await failedSession.end(); } catch (endError) { console.warn(endError); }
        }
        this.disposeResources();
        this.openLayer('fallback');
        this.status.textContent = this.describeXRError(error);
      }
    }

    await this.startCameraFallback(animalId);
  }

  describeXRError(error) {
    const name = error?.name || '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'لم يُسمح ببدء WebXR. تحققي من إذن الكاميرا ومن التشغيل عبر HTTPS.';
    }
    if (name === 'NotSupportedError') {
      return 'هذا المتصفح لا يدعم WebXR AR؛ تم الانتقال إلى محاكاة الكاميرا.';
    }
    if (name === 'InvalidStateError') {
      return 'تعذر بدء الجلسة لأن الصفحة ليست نشطة. أعيدي المحاولة بعد لمس الشاشة.';
    }
    return 'تعذر بدء WebXR؛ تم الانتقال إلى محاكاة الكاميرا.';
  }

  setupScene(animalId, transparent = true) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 30);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: transparent,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    if (transparent) {
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setClearAlpha(0);
    }
    this.host.replaceChildren(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xd9fbff, 0x174455, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 4, 2);
    key.castShadow = true;
    this.scene.add(key);

    this.model = createAnimalModel(animalId, 0.42);
    this.model.visible = false;
    this.scene.add(this.model);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 32),
      new THREE.MeshBasicMaterial({ color: 0x062936, transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.72;
    shadow.userData.arShadow = true;
    this.model.add(shadow);
  }

  async startWebXR(animalId, session) {
    this.mode = 'webxr';
    this.openLayer('webxr');
    this.setupScene(animalId, true);
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local');
    this.session = session;

    this.reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.09, 0.115, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x5fffe1, depthTest: false })
    );
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;
    this.reticle.renderOrder = 999;
    this.scene.add(this.reticle);

    this.session.addEventListener('end', this.boundSessionEnd, { once: true });
    this.session.addEventListener('select', this.boundXRSelect);

    await this.renderer.xr.setSession(this.session);
    this.modeBadge.textContent = 'WebXR AR';
    this.status.textContent = 'حرّكي الهاتف ببطء لاكتشاف سطح مستوٍ.';

    this.renderer.setAnimationLoop((time, frame) => {
      if (frame) this.updateHitTest(frame);
      this.renderer.render(this.scene, this.camera);
    });

    this.createHitTestSource();
  }

  async createHitTestSource() {
    if (!this.session) return;
    try {
      const viewerSpace = await this.session.requestReferenceSpace('viewer');
      this.hitTestSource = await this.session.requestHitTestSource({ space: viewerSpace });
    } catch (error) {
      console.warn('تعذر إنشاء مصدر اكتشاف الأسطح.', error);
      this.hitTestSource = null;
      this.status.textContent = 'اكتشاف السطح غير متاح. المس الشاشة لوضع الحيوان أمام الكاميرا.';
    }
  }

  updateHitTest(frame) {
    if (!this.hitTestSource || !this.reticle || !this.renderer) return;
    const referenceSpace = this.renderer.xr.getReferenceSpace();
    if (!referenceSpace) return;

    const results = frame.getHitTestResults(this.hitTestSource);
    if (results.length) {
      const pose = results[0].getPose(referenceSpace);
      if (!pose) return;
      this.reticle.visible = true;
      this.reticle.matrix.fromArray(pose.transform.matrix);
      if (!this.model.visible) this.status.textContent = 'تم العثور على سطح. المس الشاشة لوضع الحيوان.';
    } else {
      this.reticle.visible = false;
      if (!this.model.visible) this.status.textContent = 'حرّكي الهاتف ببطء نحو سطح الطاولة.';
    }
  }

  placeModel() {
    if (!this.model || this.mode !== 'webxr') return;

    if (this.reticle?.visible) {
      const ignoredScale = new THREE.Vector3();
      this.reticle.matrix.decompose(this.model.position, this.model.quaternion, ignoredScale);
      this.model.rotation.x = 0;
      this.model.rotation.z = 0;
      this.model.position.y += 0.02;
    } else {
      this.placeInFrontOfCamera();
    }

    this.model.visible = true;
    this.status.textContent = 'اسحبي للتدوير، واستخدمي إصبعين للتكبير والتحريك.';
  }

  placeInFrontOfCamera() {
    if (!this.renderer || !this.model) return;
    const xrCamera = this.renderer.xr.getCamera(this.camera);
    const position = new THREE.Vector3();
    const direction = new THREE.Vector3();
    xrCamera.getWorldPosition(position);
    xrCamera.getWorldDirection(direction);
    this.model.position.copy(position).add(direction.multiplyScalar(1.15));
    this.model.position.y -= 0.2;
    this.model.quaternion.identity();
  }

  async startCameraFallback(animalId) {
    this.mode = 'fallback';
    this.openLayer('fallback');
    this.setupScene(animalId, true);
    this.modeBadge.textContent = 'محاكاة AR';
    this.camera.position.set(0, 0.2, 4);
    this.model.visible = true;
    this.model.position.set(0, -0.2, 0);
    this.model.scale.setScalar(0.8);

    const secure = window.isSecureContext || ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!secure) {
      this.video.hidden = true;
      this.scene.background = new THREE.Color(0x0a5266);
      this.status.textContent = 'الكاميرا تحتاج HTTPS أو localhost. شغّلي المشروع عبر Live Server.';
    } else if (!navigator.mediaDevices?.getUserMedia) {
      this.video.hidden = true;
      this.scene.background = new THREE.Color(0x0a5266);
      this.status.textContent = 'المتصفح لا يتيح الكاميرا؛ تعمل المعاينة ثلاثية الأبعاد فقط.';
    } else {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        this.video.srcObject = this.stream;
        await this.video.play();
        this.video.hidden = false;
        this.status.textContent = 'محاكاة بالكاميرا: اسحبي للتدوير واستخدمي إصبعين للتكبير والتحريك.';
      } catch (error) {
        console.warn('تعذر فتح الكاميرا.', error);
        this.video.hidden = true;
        this.scene.background = new THREE.Color(0x0a5266);
        this.status.textContent = error?.name === 'NotAllowedError'
          ? 'تم رفض إذن الكاميرا. اسمحي بالكاميرا من إعدادات الموقع ثم أعيدي المحاولة.'
          : 'تعذر فتح الكاميرا. تعمل المعاينة ثلاثية الأبعاد دون كاميرا.';
      }
    }

    window.addEventListener('resize', this.boundResize);
    this.renderer.setAnimationLoop(() => {
      if (this.model) this.model.rotation.z = Math.sin(this.clock.getElapsedTime() * 0.8) * 0.035;
      this.renderer.render(this.scene, this.camera);
    });
  }

  onPointerDown(event) {
    if (!this.model || event.target.closest?.('button')) return;
    this.pointerMap.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.layer.setPointerCapture?.(event.pointerId);
    if (this.pointerMap.size === 2) {
      const [a, b] = [...this.pointerMap.values()];
      this.lastPinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      this.lastPinchCenter = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  }

  onPointerMove(event) {
    if (!this.pointerMap.has(event.pointerId) || !this.model) return;
    const previous = this.pointerMap.get(event.pointerId);
    this.pointerMap.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointerMap.size === 1) {
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      this.model.rotation.y += dx * 0.01;
      this.model.rotation.x = THREE.MathUtils.clamp(this.model.rotation.x + dy * 0.006, -0.7, 0.7);
      return;
    }

    if (this.pointerMap.size >= 2) {
      const [a, b] = [...this.pointerMap.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (this.lastPinchDistance > 0) {
        this.model.scale.multiplyScalar(distance / this.lastPinchDistance);
        this.clampScale();
      }
      if (this.lastPinchCenter) {
        const dx = center.x - this.lastPinchCenter.x;
        const dy = center.y - this.lastPinchCenter.y;
        this.model.position.x += dx * 0.003;
        if (this.mode === 'webxr') this.model.position.z += dy * 0.003;
        else this.model.position.y -= dy * 0.003;
      }
      this.lastPinchDistance = distance;
      this.lastPinchCenter = center;
    }
  }

  onPointerUp(event) {
    this.pointerMap.delete(event.pointerId);
    if (this.pointerMap.size < 2) {
      this.lastPinchDistance = 0;
      this.lastPinchCenter = null;
    }
  }

  clampScale() {
    if (!this.model) return;
    const min = this.mode === 'webxr' ? 0.18 : 0.35;
    const max = this.mode === 'webxr' ? 1.25 : 2.2;
    const current = THREE.MathUtils.clamp(this.model.scale.x, min, max);
    this.model.scale.setScalar(current);
  }

  resizeFallback() {
    if (!this.renderer || !this.camera || this.mode !== 'fallback') return;
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  async stop(endSession = true) {
    if (endSession && this.session) {
      const session = this.session;
      this.session = null;
      try {
        await session.end();
      } catch (error) {
        console.warn('تعذر إنهاء جلسة WebXR.', error);
      } finally {
        this.cleanup();
      }
      return;
    }
    this.cleanup();
  }

  disposeResources() {
    if (this.session) {
      this.session.removeEventListener('end', this.boundSessionEnd);
      this.session.removeEventListener('select', this.boundXRSelect);
    }
    if (this.hitTestSource?.cancel) {
      try { this.hitTestSource.cancel(); } catch (error) { console.warn(error); }
    }
    if (this.scene) {
      this.scene.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material?.dispose?.());
      });
    }
    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
    }
    if (this.stream) this.stream.getTracks().forEach((track) => track.stop());
    window.removeEventListener('resize', this.boundResize);

    this.video.pause();
    this.video.srcObject = null;
    this.video.hidden = true;
    this.host.replaceChildren();
    this.pointerMap.clear();
    this.lastPinchDistance = 0;
    this.lastPinchCenter = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.session = null;
    this.hitTestSource = null;
    this.reticle = null;
    this.model = null;
    this.stream = null;
    this.mode = null;
  }

  cleanup() {
    this.disposeResources();
    this.layer.classList.remove('is-open', 'webxr-mode', 'fallback-mode');
    this.layer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('ar-active');
  }
}
