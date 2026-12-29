import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const reduceMotion = window.HILSET_FORCE_MOTION ? false : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const canPointer = !isTouch;
const assetBase = window.HILSET_BASE || './';
const pointer = { x: 0, y: 0 };
const smooth = { x: 0, y: 0 };
/* The 3D scene is intentional content. It has its own visible pause control. */
let motion3D = true;

/* Legacy standalone files can still contain data-URI videos. */
const mediaBlobUrls = new Map();
function mediaUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('data:video/')) return url;
  if (mediaBlobUrls.has(url)) return mediaBlobUrls.get(url);
  try {
    const comma = url.indexOf(',');
    const mime = url.slice(5, url.indexOf(';', 5)) || 'video/mp4';
    const binary = atob(url.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
    mediaBlobUrls.set(url, blobUrl);
    return blobUrl;
  } catch { return url; }
}

function initReveals() {
  const reveals = document.querySelectorAll('[data-reveal]');
  if (!reduceMotion) document.documentElement.classList.add('reveal-ready');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(element => element.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  reveals.forEach(element => observer.observe(element));
}

function initBackgroundVideo() {
  const nav = document.getElementById('nav');
  const video = document.getElementById('bgVideo');
  const bgSource = video?.querySelector('source');
  if (bgSource && bgSource.src.startsWith('data:video/')) {
    bgSource.src = mediaUrl(bgSource.src);
    video.load();
  }
  const onScroll = () => nav?.classList.toggle('is-scrolled', window.scrollY > 32);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (!video) return;

  /* The background is intentional motion, not a reduced-motion fallback. */
  video.muted = true;
  video.defaultMuted = true;
  video.autoplay = true;
  video.loop = true;
  const playBackground = () => {
    const result = video.play();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  };
  const retry = () => playBackground();
  video.addEventListener('canplay', retry);
  video.addEventListener('loadeddata', retry);
  window.addEventListener('pointerdown', retry, { once: true });
  window.addEventListener('keydown', retry, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) retry();
  });
  playBackground();
}

function initPointer() {
  if (!canPointer) return;
  window.addEventListener('pointermove', event => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  const hero = document.querySelector('.hero');
  const titleWrap = document.querySelector('[data-title-parallax]');
  hero?.addEventListener('pointermove', event => {
    if (!titleWrap) return;
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    titleWrap.style.transform = `perspective(1000px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg) translate3d(${x * 10}px,${y * 8}px,0)`;
  }, { passive: true });
  hero?.addEventListener('pointerleave', () => { if (titleWrap) titleWrap.style.transform = ''; });
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(1000px) rotateX(${-y * 10}deg) rotateY(${x * 10}deg) translate3d(0,-6px,0)`;
    }, { passive: true });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    const gif = card.querySelector('[data-gif]');
    const loadGif = () => {
      if (gif && gif.dataset.gif && gif.src !== gif.dataset.gif) gif.src = gif.dataset.gif;
    };
    card.addEventListener('pointerenter', loadGif, { once: true });
    card.addEventListener('focusin', loadGif, { once: true });
  });
}

/* Existing wireframe sphere, retained as the procedural fallback. */
function createScene() {
  const canvas = document.getElementById('webgl');
  if (!canvas) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch { canvas.style.display = 'none'; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7);
  const ambient = new THREE.AmbientLight(0xbfdda4, 0.65);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xe0f0d2, 1.4);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x6f8f5e, 1.8, 24);
  rimLight.position.set(-4, -2, 4);
  scene.add(rimLight);
  const group = new THREE.Group();
  scene.add(group);
  let baseX = window.innerWidth < 760 ? 0 : 2.25;
  let baseY = window.innerWidth < 760 ? 0.8 : 0;
  let baseOpacity = window.innerWidth < 760 ? 0.65 : 1;
  group.position.set(baseX, baseY, 0);
  const fadeMaterials = [];
  const registerFade = material => {
    material.userData.baseOpacity = material.opacity;
    fadeMaterials.push(material);
    return material;
  };
  const geometry = new THREE.IcosahedronGeometry(1.45, 1);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.42, 2), registerFade(new THREE.MeshStandardMaterial({
    color: 0x1d2b18, metalness: 0.45, roughness: 0.35, transparent: true, opacity: 0.2,
    side: THREE.DoubleSide, depthWrite: false
  })));
  group.add(core);
  const edges = new THREE.LineSegments(geometry, registerFade(new THREE.LineBasicMaterial({ color: 0xbfdda4, transparent: true, opacity: 0.88 })));
  group.add(edges);
  const inner = new THREE.Mesh(geometry, registerFade(new THREE.MeshBasicMaterial({ color: 0x6f8f5e, wireframe: true, transparent: true, opacity: 0.13 })));
  group.add(inner);
  const vertices = new THREE.Points(geometry, registerFade(new THREE.PointsMaterial({ color: 0xe0f0d2, size: 0.045, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })));
  group.add(vertices);
  const shell = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.05, 0)), registerFade(new THREE.LineBasicMaterial({ color: 0x6f8f5e, transparent: true, opacity: 0.32 })));
  group.add(shell);
  const makeOrbit = (radius, color, opacity) => {
    const points = [];
    for (let i = 0; i < 160; i += 1) {
      const angle = (i / 160) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
    }
    const orbit = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      registerFade(new THREE.LineBasicMaterial({ color, transparent: true, opacity }))
    );
    group.add(orbit);
    return orbit;
  };
  const orbitA = makeOrbit(1.9, 0xbfdda4, 0.52);
  orbitA.rotation.set(1.15, 0.25, 0.35);
  const orbitB = makeOrbit(2.15, 0x6f8f5e, 0.34);
  orbitB.rotation.set(0.45, 1.1, -0.55);
  const shards = [];
  const shardData = [
    { position: [2.7, 1.3, 0.4], size: 0.38, color: 0xbfdda4, speed: 0.7 },
    { position: [-2.0, 1.0, -0.5], size: 0.28, color: 0x6f8f5e, speed: -0.9 },
    { position: [1.7, -1.8, 0.2], size: 0.32, color: 0x9fbd88, speed: 0.5 },
    { position: [-2.2, -1.3, 0.4], size: 0.24, color: 0xbfdda4, speed: -0.6 }
  ];
  shardData.forEach(data => {
    const shard = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(data.size, 0)), registerFade(new THREE.LineBasicMaterial({ color: data.color, transparent: true, opacity: 0.72 })));
    shard.position.set(...data.position);
    shard.userData.speed = data.speed;
    group.add(shard);
    shards.push(shard);
  });
  const satellites = [];
  [[1.9, 0.65, 0, 0xbfdda4], [2.15, -0.48, 2.1, 0x9fbd88]].forEach(([radius, speed, phase, color]) => {
    const satellite = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.12, 0)),
      registerFade(new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }))
    );
    satellite.userData = { radius, speed, phase };
    group.add(satellite);
    satellites.push(satellite);
  });
  const particleCount = window.innerWidth < 760 ? 100 : 220;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 11;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(particleGeometry, registerFade(new THREE.PointsMaterial({ color: 0xbfdda4, size: 0.025, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })));
  scene.add(particles);
  const grid = new THREE.GridHelper(14, 24, 0x4c6340, 0x26331f);
  grid.position.set(0, -2.25, -1);
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  registerFade(grid.material);
  scene.add(grid);
  const onResize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    baseX = width < 760 ? 0 : 2.25;
    baseY = width < 760 ? 0.8 : 0;
    baseOpacity = width < 760 ? 0.65 : 1;
  };
  window.addEventListener('resize', onResize);
  const render = (time, mouse, scroll) => {
    const t = time * 0.001;
    group.position.x = baseX + mouse.x * 0.55;
    group.position.y = baseY - Math.min(scroll, 4) * 0.12 - mouse.y * 0.35;
    group.rotation.y = t * 0.32 + mouse.x * 0.55;
    group.rotation.x = -0.08 + Math.sin(t * 0.31) * 0.12 + mouse.y * 0.34;
    group.rotation.z = Math.sin(t * 0.23) * 0.08;
    group.scale.setScalar(1 + Math.sin(t * 0.8) * 0.025);
    core.rotation.y = t * 0.08;
    core.rotation.x = -t * 0.06;
    inner.rotation.y = -t * 0.42;
    inner.rotation.x = t * 0.24;
    inner.rotation.z = t * 0.1;
    vertices.rotation.copy(inner.rotation);
    shell.rotation.y = -t * 0.22;
    shell.rotation.x = t * 0.14;
    shell.rotation.z = -t * 0.08;
    orbitA.rotation.x = 1.15 + Math.sin(t * 0.4) * 0.16;
    orbitA.rotation.z = 0.35 + t * 0.38;
    orbitB.rotation.y = 1.1 + Math.cos(t * 0.33) * 0.18;
    orbitB.rotation.z = -0.55 - t * 0.29;
    shards.forEach((shard, index) => {
      shard.rotation.x = t * 0.35 * shard.userData.speed + index;
      shard.rotation.y = t * 0.5 * shard.userData.speed;
      shard.position.x = shardData[index].position[0] + Math.sin(t * 0.4 + index) * 0.12;
      shard.position.y = shardData[index].position[1] + Math.sin(t * 0.7 + index) * 0.12;
    });
    satellites.forEach((satellite, index) => {
      const data = satellite.userData;
      const angle = t * data.speed + data.phase;
      satellite.position.set(Math.cos(angle) * data.radius, Math.sin(angle) * data.radius, Math.sin(angle * 1.7) * 0.45);
      satellite.rotation.x = t * 0.8 + index;
      satellite.rotation.y = t * 1.1;
    });
    particles.rotation.y = t * 0.06;
    particles.rotation.x = Math.sin(t * 0.1) * 0.04;
    fadeMaterials.forEach(material => { material.opacity = material.userData.baseOpacity; });
    canvas.style.opacity = String(baseOpacity);
    camera.position.x = mouse.x * 0.28;
    camera.position.y = -mouse.y * 0.28;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  return { render };
}

/* Colored GLB forest: a separate 3D layer with strong mouse parallax. */
function createGlbScene() {
  const canvas = document.getElementById('glb');
  if (!canvas) return null;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  } catch { canvas.style.display = 'none'; return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x080a07, 24, 80);
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 3, 20);
  const group = new THREE.Group();
  scene.add(group);

  const addForest = object => {
    object.traverse(node => {
      if (!node.isPoints) return;
      node.material.vertexColors = true;
      node.material.sizeAttenuation = false;
      node.material.size = 0.8;
      node.material.transparent = true;
      node.material.opacity = 0.5;
      node.material.depthWrite = false;
      node.material.fog = true;
      node.material.needsUpdate = true;
    });
    const bounds = new THREE.Box3().setFromObject(object);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    object.position.sub(center);
    const normalized = new THREE.Group();
    normalized.add(object);
    normalized.scale.setScalar(30 / Math.max(size.x, size.y, size.z));
    group.add(normalized);
  };

  const parseEmbedded = () => {
    if (!window.HILSET_FOREST_DATA) return;
    try {
      const binary = atob(window.HILSET_FOREST_DATA);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      new GLTFLoader().parse(bytes.buffer, '', gltf => addForest(gltf.scene), () => { /* Keep the procedural fallback. */ });
    } catch { /* Keep the procedural fallback. */ }
  };

  const loadForest = () => {
    if (location.protocol === 'file:') {
      if (window.HILSET_FOREST_DATA) { parseEmbedded(); return; }
      /* Classic scripts can load a local data file when ES modules cannot. */
      const script = document.createElement('script');
      script.src = `${assetBase}assets/forest-data.js`;
      script.async = true;
      script.onload = parseEmbedded;
      script.onerror = () => { /* Keep the procedural fallback. */ };
      document.head.append(script);
      return;
    }
    new GLTFLoader().load(`${assetBase}assets/forest.glb`, gltf => addForest(gltf.scene), undefined, () => { /* Keep the procedural fallback. */ });
  };
  if (location.protocol === 'file:') window.setTimeout(loadForest, 250);
  else if ('requestIdleCallback' in window) window.requestIdleCallback(loadForest, { timeout: 1800 });
  else window.setTimeout(loadForest, 700);
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  };
  window.addEventListener('resize', onResize);
  const render = (time, mouse, scroll) => {
    const t = time * 0.001;
    group.rotation.y = mouse.x * 0.38 + Math.sin(t * 0.08) * 0.04;
    group.rotation.x = mouse.y * 0.18;
    group.rotation.z = Math.sin(t * 0.12) * 0.025;
    group.position.x = mouse.x * 0.8;
    group.position.y = -scroll * 0.12 - mouse.y * 0.28;
    camera.position.x = mouse.x * 0.45;
    camera.position.y = 3 - mouse.y * 0.28;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  return { render };
}

const scene = createScene();
const glbScene = createGlbScene();
initReveals();
initBackgroundVideo();
initPointer();

let frameId = null;
let lastFrameTime = 0;
function frame(time) {
  if (document.hidden || !motion3D) { frameId = null; return; }
  lastFrameTime = time;
  smooth.x += (pointer.x - smooth.x) * 0.055;
  smooth.y += (pointer.y - smooth.y) * 0.055;
  const scroll = window.scrollY / window.innerHeight;
  const video = document.getElementById('bgVideo');
  if (video && !reduceMotion) {
    video.style.transform = `translate3d(${smooth.x * -12}px,${smooth.y * -8 + window.scrollY * 0.045}px,0) scale(1.08)`;
  }
  glbScene?.render(time, smooth, scroll);
  scene?.render(time, smooth, scroll);
  frameId = requestAnimationFrame(frame);
}
function startFrame() {
  if (motion3D && frameId === null && !document.hidden) frameId = requestAnimationFrame(frame);
}
function stopFrame() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
}
function renderStaticFrame() {
  const scroll = window.scrollY / window.innerHeight;
  glbScene?.render(lastFrameTime, smooth, scroll);
  scene?.render(lastFrameTime, smooth, scroll);
}
function setMotion3D(enabled) {
  motion3D = Boolean(enabled);
  const toggle = document.getElementById('motionToggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(motion3D));
    toggle.title = motion3D ? 'Пауза 3D / Pause 3D' : 'Запустить 3D / Play 3D';
  }
  if (motion3D) startFrame();
  else { stopFrame(); renderStaticFrame(); }
}
function initMotionToggle() {
  if ((!scene && !glbScene) || document.getElementById('motionToggle')) return;
  const toggle = document.createElement('button');
  toggle.id = 'motionToggle';
  toggle.className = 'motion-toggle';
  toggle.type = 'button';
  toggle.textContent = '3D';
  toggle.setAttribute('aria-pressed', 'true');
  toggle.setAttribute('aria-label', 'Пауза 3D-анимации / Pause 3D animation');
  toggle.title = 'Пауза 3D / Pause 3D';
  toggle.addEventListener('click', () => setMotion3D(!motion3D));
  document.body.append(toggle);
}
initMotionToggle();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopFrame();
  else startFrame();
});
startFrame();
window.HilsetI18n?.init();
