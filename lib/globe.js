import {WeatherModelManager} from './weather-models.mjs?v=weather-mesh-20261015';
import {weatherPreviewHtml} from './weather-visuals.mjs?v=weather-terrain-20261015';
import { getMeteoBadge } from './meteo-realtime.js?v=weather-terrain-20261015';
import * as THREE from '../vendor/three/three.mjs';
import { Settings } from './settings.js';
import { applyTextureQuality, applyModelTextureQuality } from './texture-quality.mjs';
import { JanusLayer } from './janus-layer.mjs?v=regression-textures-20261103';
import { SolarOrbitModels } from './solar-orbits.mjs';
import { OrbitControls } from '../vendor/three/examples/jsm/controls/OrbitControls.mjs';
import { GLTFLoader } from '../vendor/three/examples/jsm/loaders/GLTFLoader.mjs';
import { DRACOLoader } from '../vendor/three/examples/jsm/loaders/DRACOLoader.mjs';
import { TIPPING_BOUNDARIES } from '../data/points.js';
import { resolveAssetUrl } from './asset-bridge.js?v=topic-earth-local-solar-mars-20260522-1813';
import { getTopicPreviewMediaUrl } from './media-utils.js';
import { attachCycloneVisual, animateCycloneMarker } from './cyclone-visuals.mjs?v=cyclones-20261013';

const MODEL_ASSET_BASE = './assets/models';
const MAIN_TEXTURE_ASSET_BASE = './assets/textures/main';
const FEVER_TEXTURE_ASSET_BASE = './assets/textures/fever';
const DRACO_DECODER_PATH = './vendor/draco/';
const SOLAR_SYSTEM_MODEL_FILE = 'solar-system.real-orbits.linked.glb';
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(DRACO_DECODER_PATH);

const assetPath = (base, fileName) => resolveAssetUrl(`${base}/${fileName}`);
const createModelLoader = () => {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  loader.register(() => ({ name: 'TopicEarthTextureQuality', afterRoot: asset => applyModelTextureQuality(asset.scene) }));
  return loader;
};
const loadModelWithFallback = async (loader, fileName) => {
  const localPath = `${MODEL_ASSET_BASE}/${fileName}`;
  const paths = [...new Set([assetPath(MODEL_ASSET_BASE, fileName), localPath])];
  let lastError;
  for (const path of paths) {
    try {
      return await new Promise((resolve, reject) => loader.load(path, resolve, undefined, reject));
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
};
const resolveAssetPath = (path, fallbackBase = '') => {
  if (!path) return null;
  if (/^(?:https?:)?\/\//.test(path)) {
    return path;
  }
  if (path.startsWith('./') || path.startsWith('/')) {
    return resolveAssetUrl(path);
  }
  if (path.includes('/')) {
    return resolveAssetUrl(`./${path}`);
  }
  return fallbackBase ? assetPath(fallbackBase, path) : `./${path}`;
};

const SOLAR_SYSTEM_OBJECT_NAMES = [
  'Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'Saturn',
  'Titan', 'Enceladus', 'Uranus', 'Neptune', 'Pluto', 'Planet9', 'Planet 9',
  'Spaceship', 'StarShip', 'Asteroid', 'Asteroid2', 'Astroid', 'Astroid2',
  'Atlas31', 'Atlas32', 'Aura', 'OCO2', 'OCO-2', 'PACE'
];
const SOLAR_SYSTEM_OBJECT_SET = new Set(SOLAR_SYSTEM_OBJECT_NAMES);
const SOLAR_SYSTEM_OBJECT_ALIASES = {
  Astroid: 'Atlas31',
  Asteroid: 'Atlas31',
  Astroid2: 'Atlas32',
  Asteroid2: 'Atlas32',
  StarShip: 'Spaceship',
  'OCO-2': 'OCO2'
};

const PLANET_FOCUS_TEXTURES = {
  Earth: {
    label: 'Earth 2025 Fever texture',
    flipY: true,
    variants: {
      '1k': 'assets/textures/fever/earth_2025_1k.png',
      '4k': 'assets/textures/fever/earth_2025_4k.png'
    }
  },
  Mercury: { label: 'Mercury high texture', map: 'assets/models/mercury/textures/Material.002_diffuse.jpeg' },
  Moon: { label: 'Moon high texture', map: 'assets/models/moon/textures/Material.002_diffuse.jpeg' },
  Mars: { label: 'Mars high texture', map: 'assets/models/mars/textures/lambert3_baseColor.jpeg' },
  Jupiter: {
    label: 'Jupiter high texture',
    map: 'assets/models/jupiter/textures/Planeta_baseColor.png',
    normal: 'assets/models/jupiter/textures/Planeta_normal.png'
  },
  Saturn: { label: 'Saturn high texture', map: 'assets/models/saturn/textures/Material.002_diffuse.jpeg' },
  Neptune: { label: 'Neptune high texture', map: 'assets/models/neptune/textures/neptune1_A_baseColor.png' },
  Pluto: { label: 'Pluto high texture', map: 'assets/models/pluton/textures/material_baseColor.jpeg' }
};

const EARTH_OBSERVATION_SATELLITES = [
  {
    name: 'Aura',
    label: 'Aura / OMI',
    radius: 1.48,
    size: 0.075,
    speed: 0.26,
    inclinationDeg: 98,
    ascendingNodeDeg: 14,
    phaseDeg: 18,
    color: 0x9fdcff
  },
  {
    name: 'OCO2',
    label: 'OCO-2',
    radius: 1.64,
    size: 0.068,
    speed: 0.22,
    inclinationDeg: 83,
    ascendingNodeDeg: 138,
    phaseDeg: 142,
    color: 0xb8ff9f
  },
  {
    name: 'PACE',
    label: 'PACE',
    radius: 1.82,
    size: 0.072,
    speed: 0.19,
    inclinationDeg: 66,
    ascendingNodeDeg: 252,
    phaseDeg: 278,
    color: 0xffd18a
  }
];

function stripGltfNameSuffix(name = '') {
  // GLTFLoader removes dots from Blender suffixes: Earth.001 becomes Earth001.
  return String(name || '').replace(/(?:\.\d+|\d{3})$/, '');
}

function canonicalSolarObjectName(name = '') {
  const stripped = stripGltfNameSuffix(name);
  const alias = SOLAR_SYSTEM_OBJECT_ALIASES[stripped] || stripped;
  if (SOLAR_SYSTEM_OBJECT_SET.has(alias)) return alias;
  const lower = alias.toLowerCase();
  const match = SOLAR_SYSTEM_OBJECT_NAMES.find(valid => lower.includes(valid.toLowerCase()));
  return match ? (SOLAR_SYSTEM_OBJECT_ALIASES[match] || match) : null;
}

/**
 * Globe renderer using Three.js
 * Handles 3D Earth visualization, markers, and camera controls
 */
export class GlobeRenderer {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      earthTexture: options.earthTexture
        ? resolveAssetPath(options.earthTexture, MAIN_TEXTURE_ASSET_BASE)
        : assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_baseColor_1k.jpeg'),
      minDistance: options.minDistance || 1.3,
      maxDistance: options.maxDistance || 6,
      autoRotate: options.autoRotate !== false,
      rotationSpeed: 1,
      ...options
    };
    
    this.markers = [];
    this.cycloneMotionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.activeMarkers = new Set();
    this.currentTopicMarkerId = null;
    this.currentTopicData = null;
    this.currentTopicTooltipVisible = false;
    this.currentTooltipAutoCloseTimer = null;
    this.tooltipPinned = false;
    this.tooltipContentKey = '';
    this.isFocused = false;
    this.markerClickCallback = null;
    this.planetClickCallback = null;
    this.locationMarker = null;
    this.solarSystemLoaded = false;
    this.solarSystemModel = null;
    this.janusLayer = new JanusLayer(this);
    this.solarSystemMixer = null;
    this.inSolarSystemView = false;
    this.inFeverMode = false;
    this.originalEarthPosition = null;
    this.feverTextures = [];
    this.feverCurrentIndex = 0;
    this.feverAnimationTime = 0;
    // Slow is the default so milestone narration has time to finish cleanly.
    this.feverSpeed = 2 / 3;
    this.feverScenario = 'objective';
    this.feverYears = [1950, 1975, 2000, 2025, 2050, 2075, 2100, 2125];
    this.feverScenarioConfig = null;
    this.feverScenarioConfigPromise = null;
    this.feverTextureSets = null;
    this.textureCache = {
      mainBaseColor: new Map(),
      mainNormal: new Map(),
      mainMetallicRoughness: new Map(),
      mainMaterials: new Map(),
      fever: new Map()
    };
    this.solarSystemFocusTextureCache = new Map();
    this.earthObservationSatellitePivots = [];
    this.lastFeverBrightnessBucket = null;
    this.tippingOverlay = null;
    this.tippingOverlayRoot = null;
    this.tippingSegments = {};
    this.tippingLabels = {};
    this.tippingOverlayVisible = true;
    this.amocOverlay = null;
    this.amocOverlayRoot = null;
    this.amocBranches = {};
    // Restore AMOC visibility from localStorage
    const savedAmocVisible = localStorage.getItem('euroearth_amoc_visible');
    this.amocOverlayVisible = savedAmocVisible === 'true';
    this.amocState = null;
    this.interactionMode = 'rotate'; // default mode
    this.cloudLayer = null;
    this.cloudLayerTexture = null;
    this.cloudLayerOptions = { radius: 1.032, opacity: 0.28, rotationSpeed: 0.00012 };

    // Fever sound: simple master toggle, ON by default
    // Persisted in localStorage, controlled only by user toggle
    try {
      const saved = localStorage.getItem('euroearth_fever_sound');
      this.feverSoundEnabled = saved === null ? true : (saved === 'true');
      if (saved === null) {
        localStorage.setItem('euroearth_fever_sound', 'true');
      }
    } catch (err) {
      this.feverSoundEnabled = true;
    }
    console.log('[Fever Sound] Initialized:', this.feverSoundEnabled ? 'ON' : 'OFF');
    
    this.init();
    this.animate();
  }

  init() {
    this.initScene();
    this.initCamera();
    this.initRenderer();
    this.initControls();
    this.initLights();
    this.createEarth();
    this.createAtmosphere();
    this.createStars();
    this.initRaycaster();
    this.createTooltip();
    this.addEventListeners();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0e1a);
  }

  initCamera() {
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(
      45,
      aspect,
      0.1,
      1000
    );
    this.camera.position.set(0, 0, this.options.initialDistance || 2.5);
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true 
    });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = this.options.minDistance;
    this.controls.maxDistance = this.options.maxDistance;
    this.controls.enablePan = true;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.8;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN
    };
    
    // Listen for zoom changes
    this.controls.addEventListener('change', () => {
      this.checkZoomLevel();
    });
  }
  
  checkZoomLevel() {
    // Removed automatic solar system loading on zoom
    // Solar system is now only loaded via explicit toggle
  }
  
  async loadSolarSystem() {
    if (this.solarSystemLoaded) return Promise.resolve();
    
    this.solarSystemLoaded = true;
    console.log('Loading solar system...');
    
    const loader = createModelLoader();
    
    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(
          assetPath(MODEL_ASSET_BASE, SOLAR_SYSTEM_MODEL_FILE),
          resolve,
          undefined,
          reject
        );
      });
      
      this.solarSystemModel = gltf.scene;
      this.solarSystemModel.visible = false;
      this.solarOrbitModels = new SolarOrbitModels(this.solarSystemModel, gltf.animations || []);
      this.installEarthObservationSatellites();
      
      // Setup animation mixer if animations exist
      if (gltf.animations && gltf.animations.length > 0) {
        this.solarSystemMixer = new THREE.AnimationMixer(this.solarSystemModel);
        this.solarOrbitModels.clips.forEach((clip) => {
          const action = this.solarSystemMixer.clipAction(clip);
          action.play();
        });
      }
      
      // Find Earth object by direct name
      this.solarSystemEarthObjects = [];
      this.solarSystemModel.traverse((child) => {
        if (canonicalSolarObjectName(child.name) === 'Earth') {
          this.solarSystemEarthObjects.push(child);
          console.log('Found Earth object:', child.name);
        }
      });
      
      this.scene.add(this.solarSystemModel);
      console.log('Solar system loaded - ready for transition');
      return Promise.resolve();
      
    } catch (error) {
      console.error('Error loading solar system:', error);
      this.solarSystemLoaded = false;
      return Promise.reject(error);
    }
  }

  findSolarSystemNodeByName(name) {
    if (!this.solarSystemModel) return null;
    const target = canonicalSolarObjectName(name);
    let match = null;
    this.solarSystemModel.traverse((child) => {
      if (match || !child.name) return;
      if (canonicalSolarObjectName(child.name) === target) {
        match = child;
      }
    });
    return match;
  }

  installEarthObservationSatellites() {
    if (!this.solarSystemModel || this.earthObservationSatellitePivots.length) return;

    const earthOrbit = this.solarSystemModel.getObjectByName('Orbit_Earth') || this.findSolarSystemNodeByName('Earth')?.parent?.parent;
    if (!earthOrbit) {
      console.warn('[Space Satellites] Could not find Earth orbit pivot; satellite paths skipped.');
      return;
    }

    EARTH_OBSERVATION_SATELLITES.forEach((satellite) => {
      const pivot = new THREE.Group();
      pivot.name = `Orbit_${satellite.name}`;
      pivot.position.set(22, 0, 0);
      pivot.rotation.order = 'ZYX';
      pivot.rotation.z = THREE.MathUtils.degToRad(satellite.ascendingNodeDeg || 0);
      pivot.rotation.x = THREE.MathUtils.degToRad(satellite.inclinationDeg);
      pivot.userData.satelliteOrbitSpeed = satellite.speed;
      earthOrbit.add(pivot);

      const body = new THREE.Mesh(
        new THREE.SphereGeometry(satellite.size, 24, 16),
        new THREE.MeshStandardMaterial({
          color: satellite.color,
          emissive: satellite.color,
          emissiveIntensity: 0.35,
          metalness: 0.25,
          roughness: 0.45
        })
      );
      body.name = satellite.name;
      const phase = THREE.MathUtils.degToRad(satellite.phaseDeg || 0);
      body.position.set(Math.cos(phase) * satellite.radius, Math.sin(phase) * satellite.radius, 0);
      body.userData.isEarthObservationSatellite = true;
      body.userData.displayName = satellite.label;
      pivot.add(body);

      const points = [];
      for (let index = 0; index < 144; index += 1) {
        const angle = (Math.PI * 2 * index) / 144;
        points.push(new THREE.Vector3(Math.cos(angle) * satellite.radius, Math.sin(angle) * satellite.radius, 0));
      }
      const orbitLine = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({
          color: satellite.color,
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        })
      );
      orbitLine.name = `OrbitPath_${satellite.name}`;
      pivot.add(orbitLine);

      this.earthObservationSatellitePivots.push(pivot);
    });
  }
  
  beginCameraTransition() {
    this.cameraTransitionId = (this.cameraTransitionId || 0) + 1;
    this.planetFocusTransitionId = null;
    return this.cameraTransitionId;
  }

  transitionToSolarSystem() {
    if (this.inSolarSystemView) return;
    
    // Safety check - ensure solar system is loaded
    if (!this.solarSystemModel) {
      console.error('Solar system model not loaded');
      this.loadSolarSystem().then(() => {
        this.transitionToSolarSystem();
      }).catch(err => {
        console.error('Failed to load solar system:', err);
      });
      return;
    }
    
    this.inSolarSystemView = true;
    this.isPlanetFocused = false;
    console.log('Transitioning to solar system view...');
    
    // Store original earth position
    this.originalEarthPosition = this.earth.position.clone();
    
    // Show solar system, hide our globe
    this.solarSystemModel.visible = true;
    this.earth.visible = false;
    this.activeMarkers.forEach(marker => marker.visible = false);
    
    // Set max distance to allow viewing entire solar system
    this.controls.minDistance = 0.5;
    this.controls.maxDistance = 150;
    
    // Animate camera to show entire solar system from far away
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    
    // Position camera very far out to see entire solar system
    const targetPos = new THREE.Vector3(0, 30, 80);
    const targetLookAt = new THREE.Vector3(0, 0, 0);
    
    const duration = 2000;
    const transitionId = this.beginCameraTransition();
    const startTime = Date.now();
    
    const animate = () => {
      if (transitionId !== this.cameraTransitionId) return;
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);
      
      this.camera.position.lerpVectors(startPos, targetPos, eased);
      this.controls.target.lerpVectors(startTarget, targetLookAt, eased);
      this.controls.update();
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        console.log('Solar system transition complete - showing full view');
        // Dispatch event for view change
        window.dispatchEvent(new CustomEvent('viewModeChanged', { detail: { mode: 'solar-system' } }));
        
        // Auto-focus on Earth after transition
        setTimeout(() => {
          if (transitionId !== this.cameraTransitionId) return;
          let earthObject = null;
          this.solarSystemModel.traverse((child) => {
            if (child.name === 'Earth') {
              earthObject = child;
            }
          });
          
          if (earthObject) {
            this.focusOnPlanet(earthObject);
            
            // Show Earth detail panel
            if (this.planetClickCallback) {
              const earthInfo = this.getPlanetInfo(earthObject);
              this.planetClickCallback(earthInfo);
            }
          }
        }, 500);
      }
    };
    
    animate();
  }

  setInteractionMode(mode) {
    this.interactionMode = mode;
    if (mode === 'rotate') {
      this.options.autoRotate = true;
      this.isFocused = false;
    } else this.options.autoRotate = false;
    if (this.controls) {
      this.controls.mouseButtons.LEFT = mode === 'interaction' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      this.controls.mouseButtons.RIGHT = mode === 'interaction' ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
      this.controls.touches.ONE = mode === 'interaction' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    }
  }

  initLights() {
    // Slightly stronger ambient for clearer ocean read in Fever mode
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.6);
    this.scene.add(this.ambientLight);

    // Add a cool hemisphere light to brighten ocean blues without overexposing
    // Sky color is a cool cyan, ground color a subtle dark navy for contrast
    this.hemiLight = new THREE.HemisphereLight(0x88eeff, 0x081229, 0.35);
    this.scene.add(this.hemiLight);

    // Keep a low-intensity directional light for subtle highlights (maintain natural look)
    this.keyLight = new THREE.DirectionalLight(0xffffff, 0.6);
    this.keyLight.position.set(5, 3, 5);
    this.scene.add(this.keyLight);
  }
  
  normalizeBoundaryKey(name) {
    // Normalize boundary names: remove prefixes, suffixes, and extra numbers
    return name
      .replace(/^(SEG_|LBL_)/, '')
      .replace(/[_\s]+/g, '_')
      .replace(/\.?\d+$/, '')
      .toLowerCase();
  }
  
  centerFeverOverlay(overlayScene, options = {}) {
    const { includeLabels = true, targetSize = 1.8 } = options;
    
    const meshes = [];
    overlayScene.traverse((child) => {
      if (child.isMesh) {
        const isLabel = child.userData.isAMOCLabel || 
                       child.name?.startsWith('LBL_') ||
                       child.name?.toLowerCase().includes('label');
        
        if (includeLabels || !isLabel) {
          meshes.push(child);
        }
      }
    });
    
    if (meshes.length === 0) return { scale: 1.0, center: new THREE.Vector3() };
    
    const bbox = new THREE.Box3();
    meshes.forEach(mesh => {
      const meshBox = new THREE.Box3().setFromObject(mesh);
      bbox.union(meshBox);
    });
    
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bbox.getSize(size);
    bbox.getCenter(center);
    
    const maxDimension = Math.max(size.x, size.y, size.z);
    const scale = maxDimension > 0 ? targetSize / maxDimension : 1.0;
    
    overlayScene.position.sub(center);
    
    return { scale, center };
  }
  
  async loadAMOCOverlay() {
    if (this.amocOverlay) return Promise.resolve();
    
    const loader = createModelLoader();
    
    try {
      const gltf = await loadModelWithFallback(loader, 'amoc_circular_overlay.glb');
      
      this.amocOverlay = gltf.scene;
      this.amocOverlayRoot = new THREE.Group();
      const amocPivot = new THREE.Group();
      amocPivot.add(this.amocOverlay);
      this.amocOverlayRoot.add(amocPivot);
      
      this.amocOverlay.rotation.x = Math.PI / 2;
      
      const branchMap = new Map();
      this.amocLabels = [];
      
      this.amocOverlay.traverse((child) => {
        if (child.isMesh && child.material) {
          const clonedMaterial = child.material.clone();
          clonedMaterial.transparent = true;
          clonedMaterial.depthWrite = false;
          child.material = clonedMaterial;
        }

        const lname = (child.name || '').toLowerCase();
        const isLabelByName = (child.name && child.name.startsWith('LBL_')) ||
                              lname.includes('label') ||
                              lname.includes('text') ||
                              lname.includes('lbl_');

        if (child.isMesh && isLabelByName) {
          child.userData.isAMOCLabel = true;
          child.userData.baseScale = child.scale.clone();
          this.amocLabels.push(child);
          child.renderOrder = 999;
          return;
        }

        if (!child.userData.isAMOCLabel) {
          if (lname.includes('warm') || lname.includes('gulf')) {
            if (!branchMap.has('warm_branch')) branchMap.set('warm_branch', []);
            branchMap.get('warm_branch').push(child);
          } else if (lname.includes('cold') || lname.includes('deep')) {
            if (!branchMap.has('cold_branch')) branchMap.set('cold_branch', []);
            branchMap.get('cold_branch').push(child);
          } else if (lname.includes('sink') || lname.includes('north')) {
            if (!branchMap.has('north_sink')) branchMap.set('north_sink', []);
            branchMap.get('north_sink').push(child);
          } else if (lname.includes('return') || lname.includes('south')) {
            if (!branchMap.has('south_return')) branchMap.set('south_return', []);
            branchMap.get('south_return').push(child);
          }
        }
      });
      
      this.amocBranches = Object.fromEntries(branchMap);
      
      // Build semantic AMOC label map by branch group
      this.amocLabelsByBranch = {
        warm_branch: [],
        cold_branch: [],
        north_sink: [],
        south_return: []
      };
      
      this.amocLabels.forEach(label => {
        const lname = (label.name || '').toLowerCase();
        if (lname.includes('warm') || lname.includes('gulf')) {
          this.amocLabelsByBranch.warm_branch.push(label);
        } else if (lname.includes('cold') || lname.includes('deep')) {
          this.amocLabelsByBranch.cold_branch.push(label);
        } else if (lname.includes('sink') || lname.includes('north')) {
          this.amocLabelsByBranch.north_sink.push(label);
        } else if (lname.includes('return') || lname.includes('south')) {
          this.amocLabelsByBranch.south_return.push(label);
        }
      });
      
      Object.values(this.amocBranches).forEach(list => {
        list.forEach(mesh => {
          if (!mesh.userData.baseScale) {
            mesh.userData.baseScale = mesh.scale.clone();
          }
        });
      });
      this.amocLabels.forEach(lbl => {
        if (!lbl.userData.baseScale) lbl.userData.baseScale = lbl.scale.clone();
      });

      const { scale } = this.centerFeverOverlay(this.amocOverlay, { includeLabels: true, targetSize: 1.8 });
      this.amocOverlayRoot.scale.setScalar(scale);
      
      this.scene.add(this.amocOverlayRoot);
      this.amocOverlayRoot.visible = false;
      
      console.log('[AMOC] Overlay centered with shared helper');
      return Promise.resolve();
      
    } catch (error) {
      console.error('[AMOC] Error loading overlay:', error);
      return Promise.reject(error);
    }
  }
  
  async loadTippingOverlay() {
    if (this.tippingOverlay) return Promise.resolve();
    
    const loader = createModelLoader();
    
    try {
      const gltf = await loadModelWithFallback(loader, 'tipping_point_circular.glb');
      
      this.tippingOverlay = gltf.scene;
      
      // Create pivot hierarchy: Root (billboarded) -> Pivot -> GLB
      this.tippingOverlayRoot = new THREE.Group();
      this.tippingOverlayPivot = new THREE.Group();
      this.tippingOverlayPivot.add(this.tippingOverlay);
      this.tippingOverlayRoot.add(this.tippingOverlayPivot);
      
      // STEP 1: Apply local correction rotation FIRST
      this.tippingOverlay.rotation.x = Math.PI / 2;
      
      // STEP 2: Parse segments and labels, clone materials
      const segmentMap = new Map();
      const labelMap = new Map();
      const ignoredCurves = [];
      const segmentMeshes = [];
      
      this.tippingOverlay.traverse((child) => {
        // Clone materials for independent control
        if (child.isMesh && child.material) {
          const clonedMaterial = child.material.clone();
          clonedMaterial.transparent = true;
          clonedMaterial.depthWrite = false;
          child.material = clonedMaterial;
        }
        
        if (child.name.startsWith('SEG_')) {
          const normalizedKey = this.normalizeBoundaryKey(child.name.split('_').slice(1, -1).join('_'));
          if (!segmentMap.has(normalizedKey)) {
            segmentMap.set(normalizedKey, []);
          }
          segmentMap.get(normalizedKey).push(child);
          
          // Collect segment meshes for bounding box
          if (child.isMesh) {
            segmentMeshes.push(child);
          }
          
          // Start invisible
          if (child.material) {
            child.material.opacity = 0;
            child.renderOrder = 1;
          }
        } else if (child.name.startsWith('LBL_')) {
          // Ignore curve helper nodes
          if (child.name.includes('_Curve') || child.name.includes('Curve')) {
            ignoredCurves.push(child.name);
            return;
          }
          
          // Real label mesh (may have .001 or numeric suffix)
          const normalizedKey = this.normalizeBoundaryKey(child.name.replace('LBL_', ''));
          
          // Only store if it's an actual mesh (not a helper/empty)
          if (child.isMesh) {
            labelMap.set(normalizedKey, child);
            
            // Start with base color
            if (child.material) {
              child.material.color = new THREE.Color(0x88ccff);
              child.renderOrder = 2;
            }
          }
        }
      });
      
      // Convert maps to objects
      this.tippingSegments = Object.fromEntries(segmentMap);
      this.tippingLabels = Object.fromEntries(labelMap);
      
      // Sort segments numerically for each boundary
      Object.keys(this.tippingSegments).forEach(boundary => {
        this.tippingSegments[boundary].sort((a, b) => {
          const aNum = parseInt(a.name.match(/\d+$/)?.[0] || '0');
          const bNum = parseInt(b.name.match(/\d+$/)?.[0] || '0');
          return aNum - bNum;
        });
      });
      
      // Adjust label positions inward
      Object.values(this.tippingLabels).forEach(label => {
        if (label && label.position) {
          const labelPos = label.position.clone();
          const labelRadius = Math.sqrt(labelPos.x * labelPos.x + labelPos.y * labelPos.y);
          if (labelRadius > 0) {
            const targetRadius = labelRadius * 0.85;
            const relScale = targetRadius / labelRadius;
            label.position.x *= relScale;
            label.position.y *= relScale;
            label.scale.setScalar(1.0);
          }
        }
      });
      
      Object.values(this.tippingSegments).forEach(segments => {
        segments.forEach(seg => {
          if (seg && seg.position) {
            const segPos = seg.position.clone();
            const segRadius = Math.sqrt(segPos.x * segPos.x + segPos.y * segPos.y);
            if (segRadius > 0) {
              const targetRadius = segRadius * 0.95;
              const relScale = targetRadius / segRadius;
              seg.position.x *= relScale;
              seg.position.y *= relScale;
            }
          }
        });
      });
      
      const { scale, center } = this.centerFeverOverlay(this.tippingOverlay, { includeLabels: true, targetSize: 2.0 });
      this.tippingOverlayRoot.scale.setScalar(scale * 0.75);
      
      // Debug logging (report segment-derived scale and final centering)
      console.log('=== Tipping Overlay Debug ===');
      console.log('Ignored curve labels:', ignoredCurves);
      console.log('Segment boundaries found:', Object.keys(this.tippingSegments));
      console.log('Real label boundaries found:', Object.keys(this.tippingLabels));
      console.log('Final fit scale:', scale.toFixed(3), '(from segments only, post-rotation)');
      console.log('Final center offset:', center.toArray().map(v => v.toFixed(3)));
      console.log('=============================');
      
      // Initialize tipping threshold tracking
      this.tippingTriggered = {};
      // Build requiredBoundaries from the parsed tippingSegments to avoid undefined reference
      const requiredBoundaries = Object.keys(this.tippingSegments || {});
      requiredBoundaries.forEach(boundary => {
        this.tippingTriggered[boundary] = { forward: false, reverse: false };
      });
      
      this.scene.add(this.tippingOverlayRoot);
      this.tippingOverlayRoot.visible = false;
      
      console.log('[Tipping] Overlay centered with shared helper');
      return Promise.resolve();
      
    } catch (error) {
      console.error('Error loading tipping overlay:', error);
      return Promise.reject(error);
    }
  }

  detectBrowserFamily() {
    const userAgent = navigator.userAgent.toLowerCase();
    const isIOSWebKit = /iphone|ipad|ipod/.test(userAgent);

    if (!isIOSWebKit && (userAgent.includes('chrome') || userAgent.includes('chromium') || userAgent.includes('edg/') || userAgent.includes('brave') || userAgent.includes('opera'))) {
      return 'chromium';
    } else if (userAgent.includes('firefox') || userAgent.includes('fxios')) {
      return 'firefox';
    } else if (userAgent.includes('safari') || userAgent.includes('crios') || isIOSWebKit) {
      return 'safari';
    }
    return 'unknown';
  }

  getTextureQualitySignals() {
    const userAgent = navigator.userAgent || '';
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) ||
      (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);

    return {
      browserFamily: this.detectBrowserFamily(),
      isMobile,
      isWebGL2: this.renderer?.capabilities?.isWebGL2 === true,
      deviceMemory: navigator.deviceMemory || 4,
      hardwareConcurrency: navigator.hardwareConcurrency || 4,
      maxTextureSize: this.renderer?.capabilities?.maxTextureSize || 0
    };
  }

  async loadFeverScenarioConfig() {
    if (this.feverScenarioConfigPromise) {
      return this.feverScenarioConfigPromise;
    }

    this.feverScenarioConfigPromise = (async () => {
      try {
        const response = await fetch('./fever-scenarios.json?v=fever-intro-1950-v1', { cache: 'force-cache' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const config = await response.json();
        this.feverScenarioConfig = config;
        this.feverTextureSets = config.textureSets || {};

        if (Array.isArray(config.years) && config.years.length > 1) {
          this.feverYears = config.years.map(Number);
        }

        if (config.defaultScenario && config.scenarios && !config.scenarios[this.feverScenario]) {
          this.feverScenario = config.defaultScenario;
        }

        const scenarioKeys = Object.keys(config.scenarios || {}).join(', ');
        console.log(`[Fever Config] JSON loaded successfully from fever-scenarios.json (${this.feverYears.length} years; scenarios: ${scenarioKeys || 'none'})`);
        return config;
      } catch (error) {
        console.warn('[Fever Config] Could not load fever-scenarios.json, using hardcoded fallbacks:', error);
        this.feverScenarioConfig = null;
        this.feverTextureSets = null;
        return null;
      }
    })();

    return this.feverScenarioConfigPromise;
  }

  getFeverYears() {
    return [...this.feverYears];
  }

  getFeverScenarioData(scenario = this.getFeverScenario()) {
    return this.feverScenarioConfig?.scenarios?.[scenario] || null;
  }

  getClosestFeverMilestoneYear(year) {
    const years = this.feverYears.length ? this.feverYears : [1950, 1975, 2000, 2025, 2050, 2075, 2100, 2125];
    return years.reduce((closest, candidate) => {
      return Math.abs(candidate - year) < Math.abs(closest - year) ? candidate : closest;
    }, years[0]);
  }

  getFeverScenarioMilestone(scenario = this.getFeverScenario(), year = this.getFeverCurrentYear()) {
    const milestones = this.getFeverScenarioData(scenario)?.milestones;
    if (!milestones) return null;
    const closestYear = this.getClosestFeverMilestoneYear(Number(year));
    return milestones[String(closestYear)] || null;
  }
  normalizeTextureQualityPreference(preference, allow8k = false) {
    const allowed = allow8k ? ['1k', '4k', '8k'] : ['1k', '4k'];
    return allowed.includes(preference) ? preference : 'auto';
  }

  getAutoTextureQuality(logPrefix = 'Texture Quality', allow8k = false) {
    // Keep Automatic at the smallest packaged resolution. Higher quality is opt-in.
    console.log(`[${logPrefix}] Auto detected: 1k (minimum texture resolution)`);
    return '1k';
  }

  getPreferredFeverLoopQuality() {
    const settings = Settings.get();
    const rawPreference = settings?.feverLoopResolution || 'auto';

    console.log(`[Fever Quality] Setting: ${rawPreference}`);

    if (rawPreference === '8k') {
      console.log('[Fever Quality] Downgraded saved/requested 8k to 4k');
      return '4k';
    }

    const userPreference = this.normalizeTextureQualityPreference(rawPreference, false);
    if (userPreference !== 'auto') {
      console.log(`[Fever Quality] User manual resolved: ${userPreference}`);
      return userPreference;
    }

    const autoQuality = this.getAutoTextureQuality('Fever Quality', false);
    console.log(`[Fever Quality] Resolved: ${autoQuality}`);
    return autoQuality;
  }

  normalizeFeverTextureQuality(quality) {
    if (quality === '8k') {
      console.log('[Fever Quality] Downgraded requested 8k to 4k');
      return '4k';
    }

    const normalized = this.normalizeTextureQualityPreference(quality, false);
    return normalized === 'auto' ? this.getPreferredFeverLoopQuality() : normalized;
  }

  async loadFeverTextures(quality = null) {
    const resolvedQuality = this.normalizeFeverTextureQuality(quality || this.getPreferredFeverLoopQuality());
    console.log(`[Fever Textures] Loading with quality: ${resolvedQuality}`);

    const cached = this.textureCache.fever.get(resolvedQuality);
    if (cached?.textures?.length) {
      this.feverTextures = cached.textures;
      this.feverYears = cached.years;
      this.currentFeverQuality = resolvedQuality;
      console.log(`[Texture Cache] Reused Fever textures (${resolvedQuality}) instead of reloading`);
      return true;
    }

    await this.loadFeverScenarioConfig();

    const textureLoader = new THREE.TextureLoader();
    const years = Array.isArray(this.feverScenarioConfig?.years) && this.feverScenarioConfig.years.length
      ? this.feverScenarioConfig.years.map(Number)
      : [...this.feverYears];
    const textureSet = this.feverTextureSets?.[resolvedQuality] || {};
    const legacyTextureSet = this.feverTextureSets?.legacy || {};

    const loadTexturePaths = async (year) => {
      const configuredPath = resolveAssetPath(textureSet[String(year)], FEVER_TEXTURE_ASSET_BASE);
      const legacyPath = resolveAssetPath(legacyTextureSet[String(year)], FEVER_TEXTURE_ASSET_BASE);
      const paths = [...new Set([
        configuredPath,
        assetPath(FEVER_TEXTURE_ASSET_BASE, `earth_${year}_${resolvedQuality}.png`),
        // Keep the packaged files reachable when a mapped Cloudinary URL fails.
        `${FEVER_TEXTURE_ASSET_BASE}/earth_${year}_${resolvedQuality}.png`,
        legacyPath,
        assetPath(FEVER_TEXTURE_ASSET_BASE, `earth_${year}.png`),
        resolvedQuality !== '1k' ? assetPath(FEVER_TEXTURE_ASSET_BASE, `earth_${year}_1k.png`) : null,
        resolvedQuality !== '1k' ? `${FEVER_TEXTURE_ASSET_BASE}/earth_${year}_1k.png` : null
      ].filter(Boolean))];

      for (const path of paths) {
        try {
          const texture = await new Promise((resolve, reject) => {
            textureLoader.load(
              path,
              (tex) => {
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
                tex.wrapS = THREE.RepeatWrapping;
                tex.repeat.x = -1;
                tex.offset.x = 1;
                console.log(`[Fever Textures] Loaded ${year}: ${path}`);
                resolve(tex);
              },
              undefined,
              reject
            );
          });
          return { year, texture };
        } catch (err) {
          console.log(`[Fever Textures] Fallback ${year}: ${path} not found, trying next...`);
        }
      }
      throw new Error(`No texture found for year ${year}`);
    };

    try {
      const results = await Promise.all(years.map(year => loadTexturePaths(year)));
      this.feverYears = years;
      this.feverTextures = results.map(r => r.texture);
      this.currentFeverQuality = resolvedQuality;
      this.textureCache.fever.set(resolvedQuality, {
        years: [...years],
        textures: [...this.feverTextures]
      });
      console.log(`[Fever Textures] All textures loaded and cached (quality: ${resolvedQuality})`);
      return true;
    } catch (error) {
      console.error('[Fever Textures] Error loading textures:', error);
      return false;
    }
  }

  getBaseColorTexturePath(quality) {
    return this.getMainBaseColorTexturePath(quality);
  }

  getMainBaseColorTexturePath(quality) {
    const path = this.getMainBaseColorTextureCandidates(quality)[0];
    return path;
  }

  getMainBaseColorTextureCandidates(quality) {
    const safeQuality = this.normalizeTextureQualityPreference(quality, true);
    const qualityOrder = safeQuality === '8k' ? ['8k', '4k', '1k'] : safeQuality === '4k' ? ['4k', '1k'] : ['1k'];
    const files = qualityOrder.flatMap(q => q === '8k' ? ['Material.001_baseColor_8k.jpeg'] : [`Material.001_baseColor_${q}.jpeg`, `Material.001_baseColor_${q}.jpg`]);
    files.push('Material.001_baseColor.jpeg');
    return [...new Set(files.flatMap(file => [`${MAIN_TEXTURE_ASSET_BASE}/${file}`, assetPath(MAIN_TEXTURE_ASSET_BASE, file)]))];
  }

  getMainMaterialTexturePaths(quality) {
    const safeQuality = this.normalizeTextureQualityPreference(quality, true);
    const profiles = {
      '1k': {
        quality: '1k',
        baseColor: this.getMainBaseColorTexturePath('1k'),
        normal: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_normal_1k.jpeg'),
        metallicRoughness: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_metallicRoughness_1k.png')
      },
      '4k': {
        quality: '4k',
        baseColor: this.getMainBaseColorTexturePath('4k'),
        normal: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_normal_4k.jpeg'),
        metallicRoughness: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_metallicRoughness_4k.png')
      },
      '8k': {
        quality: '8k',
        baseColor: this.getMainBaseColorTexturePath('8k'),
        normal: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_normal_4k.jpeg'),
        metallicRoughness: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_metallicRoughness_4k.png')
      }
    };
    return profiles[safeQuality] || profiles['1k'];
  }

  async reloadFeverTextures() {
    if (!this.inFeverMode) return;
    
    // Save current state
    const currentYear = this.getFeverCurrentYear();
    const currentScenario = this.getFeverScenario();
    const wasPaused = this.isFeverPaused();
    const wasReversed = this.isFeverReversed();
    const tippingVisible = this.getTippingOverlayVisible();
    const amocVisible = this.getAMOCOverlayVisible();
    const selectedBoundary = this.getSelectedBoundary();
    
    console.log(`[Fever Reload] Reloading textures, preserving year=${currentYear}, scenario=${currentScenario}`);
    
    this.showLoadingBar();
    const loaded = await this.loadFeverTextures();
    this.hideLoadingBar();
    
    if (!loaded) {
      console.error('[Fever Reload] Failed to reload textures');
      return;
    }
    
    // Restore state
    this.feverScenario = currentScenario;
    this.feverPaused = wasPaused;
    this.feverReverse = wasReversed;
    this.tippingOverlayVisible = tippingVisible;
    this.amocOverlayVisible = amocVisible;
    
    if (selectedBoundary) {
      this.selectBoundary(selectedBoundary);
    }
    
    // Re-apply textures and seek to saved year
    this.seekToYear(currentYear);
    
    console.log(`[Fever Reload] Textures reloaded, state restored`);
  }

  detectPreferredQuality() {
    const settings = Settings.get();
    const manualQuality = this.normalizeTextureQualityPreference(settings?.baseTextureQuality || 'auto', true);

    if (manualQuality !== 'auto') {
      const maxSize = this.renderer?.capabilities?.maxTextureSize || 8192;
      if (manualQuality === '8k' && maxSize < 8192) return maxSize >= 4096 ? '4k' : '1k';
      if (manualQuality === '4k' && maxSize < 4096) return '1k';
      return manualQuality;
    }

    return this.getAutoTextureQuality('Texture Quality', true);
  }

  loadCachedTexture(path, cacheMap, cacheKey, label, configureTexture = null) {
    if (cacheMap.has(cacheKey)) return cacheMap.get(cacheKey);
    const paths = [...new Set((Array.isArray(path) ? path : [path]).filter(Boolean))];
    const texture = new THREE.Texture();
    cacheMap.set(cacheKey, texture);
    const loader = new THREE.TextureLoader();
    const attempt = index => {
      if (index >= paths.length) {
        cacheMap.delete(cacheKey);
        console.error(`[${label}] All texture candidates failed`, paths);
        return;
      }
      loader.load(paths[index], loaded => {
        texture.copy(loaded);
        configureTexture?.(texture);
        texture.needsUpdate = true;
        console.log(`[${label}] Loaded: ${paths[index]}`);
      }, undefined, () => attempt(index + 1));
    };
    attempt(0);
    return texture;
  }

  refreshMainTextureQuality() {
    applyModelTextureQuality(this.solarSystemModel);
    applyModelTextureQuality(this.janusLayer?.model);
    if (!this.earth || this.inFeverMode) return;
    const quality = this.detectPreferredQuality();
    if (this.earth.material === this.textureCache.mainMaterials.get(quality)) return;
    this.earth.material = this.createMainEarthMaterial(quality);
    this.earth.material.needsUpdate = true;
  }

  createMainEarthMaterial(qualityOrPath = '1k') {
    const isDirectPath = typeof qualityOrPath === 'string'
      && (/^(?:https?:)?\/\//.test(qualityOrPath) || qualityOrPath.startsWith('./') || qualityOrPath.startsWith('/'));
    const texturePaths = isDirectPath
      ? {
          quality: 'direct',
          baseColor: resolveAssetPath(qualityOrPath, MAIN_TEXTURE_ASSET_BASE),
          normal: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_normal_1k.jpeg'),
          metallicRoughness: assetPath(MAIN_TEXTURE_ASSET_BASE, 'Material.001_metallicRoughness_1k.png')
        }
      : this.getMainMaterialTexturePaths(qualityOrPath);
    const materialKey = isDirectPath ? texturePaths.baseColor : texturePaths.quality;

    if (this.textureCache.mainMaterials.has(materialKey)) {
      return this.textureCache.mainMaterials.get(materialKey);
    }

    console.log(`[Main Textures] Quality resolved: ${texturePaths.quality}`);
    console.log(`[Main Textures] BaseColor selected: ${texturePaths.baseColor}`);

    const baseColorTexture = this.loadCachedTexture(
      isDirectPath ? [texturePaths.baseColor, ...this.getMainBaseColorTextureCandidates('1k')] : this.getMainBaseColorTextureCandidates(texturePaths.quality),
      this.textureCache.mainBaseColor,
      texturePaths.quality === 'direct' ? texturePaths.baseColor : texturePaths.quality,
      'Base Color',
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      }
    );

    const normalTexture = this.loadCachedTexture(
      [...new Set([`${MAIN_TEXTURE_ASSET_BASE}/Material.001_normal_${texturePaths.quality === '1k' || isDirectPath ? '1k' : '4k'}.jpeg`, texturePaths.normal, `${MAIN_TEXTURE_ASSET_BASE}/Material.001_normal_1k.jpeg`])],
      this.textureCache.mainNormal,
      texturePaths.normal,
      'Normal Map',
      (texture) => {
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      }
    );

    const metallicRoughnessTexture = this.loadCachedTexture(
      [...new Set([`${MAIN_TEXTURE_ASSET_BASE}/Material.001_metallicRoughness_${texturePaths.quality === '1k' || isDirectPath ? '1k' : '4k'}.png`, texturePaths.metallicRoughness, `${MAIN_TEXTURE_ASSET_BASE}/Material.001_metallicRoughness_1k.png`])],
      this.textureCache.mainMetallicRoughness,
      texturePaths.metallicRoughness,
      'Metallic/Roughness',
      (texture) => {
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      }
    );

    const material = new THREE.MeshStandardMaterial({
      map: baseColorTexture,
      normalMap: normalTexture,
      normalScale: new THREE.Vector2(1.0, 1.0),
      metalnessMap: metallicRoughnessTexture,
      roughnessMap: metallicRoughnessTexture,
      metalness: 0.1,
      roughness: 0.9
    });

    this.textureCache.mainMaterials.set(materialKey, material);
    return material;
  }

  createEarth() {
    const geometry = new THREE.SphereGeometry(1, 64, 64);

    console.log('[Initial BaseColor] Loading 1k for fast boot');
    const material = this.createMainEarthMaterial('1k');

    this.earth = new THREE.Mesh(geometry, material);
    this.earth.rotation.y = Math.PI;
    this.scene.add(this.earth);

    setTimeout(() => {
      const preferredQuality = this.detectPreferredQuality();
      if (preferredQuality !== '1k' && this.earth) {
        console.log(`[BaseColor Upgrade] Loading ${preferredQuality} using cached material path when available`);
        this.earth.material = this.createMainEarthMaterial(preferredQuality);
        this.earth.material.needsUpdate = true;
        console.log(`[BaseColor Upgraded] Swapped to ${preferredQuality} without full texture rebuild`);
      }
    }, 100);
  }

  createAtmosphere() {
    const geometry = new THREE.SphereGeometry(1.15, 64, 64);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        stressLevel: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float stressLevel;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
          vec3 coolColor = vec3(0.0, 0.83, 1.0);
          vec3 warmColor = vec3(1.0, 0.4, 0.2);
          vec3 color = mix(coolColor, warmColor, stressLevel * 0.5);
          gl_FragColor = vec4(color, 1.0) * intensity;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true
    });

    this.atmosphere = new THREE.Mesh(geometry, material);
    this.scene.add(this.atmosphere);
  }

  createStars() {
    const starsGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 3000; i++) {
      const x = (Math.random() - 0.5) * 2000;
      const y = (Math.random() - 0.5) * 2000;
      const z = (Math.random() - 0.5) * 2000;
      starPositions.push(x, y, z);
    }

    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));

    const starsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1,
      transparent: true,
      opacity: 0.8
    });

    const stars = new THREE.Points(starsGeometry, starsMaterial);
    this.scene.add(stars);
  }

  initRaycaster() {
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
  }

  createTooltip() {
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'globe-tooltip hidden';
    document.body.appendChild(this.tooltip);
    this.tooltip.addEventListener('pointerenter', () => {
      if (!this.tooltipWeather) return;
      this.tooltipHovering = true;
      this.clearCurrentTopicTooltipTimer();
    });
    this.tooltip.addEventListener('pointerleave', () => this.hideTooltip());
  }

  addEventListeners() {
    this.handleAnimationVisibility = () => this.syncAnimationVisibility();
    document.addEventListener('visibilitychange', this.handleAnimationVisibility);
    this.animationVisibilityObserver = new MutationObserver(this.handleAnimationVisibility);
    this.animationVisibilityObserver.observe(this.container, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', () => this.onWindowResize());
    this.viewportObserver = new ResizeObserver(() => this.onWindowResize());
    this.viewportObserver.observe(this.container);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', event => { this.globePointerStart = { x: event.clientX, y: event.clientY }; this.globePointerDragged = false; });
    canvas.addEventListener('pointermove', event => {
      if (event.buttons && this.globePointerStart && Math.hypot(event.clientX - this.globePointerStart.x, event.clientY - this.globePointerStart.y) > 5) this.globePointerDragged = true;
    });
    this.renderer.domElement.addEventListener('click', (e) => this.onMouseClick(e));
    this.renderer.domElement.addEventListener('dblclick', (e) => this.onMouseDoubleClick(e));
    this.renderer.domElement.addEventListener('mousemove', (e) => this.onMouseMove(e));
    canvas.addEventListener('pointerleave', () => this.hideTooltip());
    canvas.addEventListener('pointerdown', () => this.dismissTopicTooltip());
    canvas.addEventListener('wheel', () => this.dismissTopicTooltip(), { passive: true });
  }

  latLonToVector3(lat, lon, radius = 1) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);

    return new THREE.Vector3(x, y, z);
  }

  vector3ToLatLon(vector3) {
    const normalized = vector3.clone().normalize();
    const lat = 90 - (Math.acos(normalized.y) * 180 / Math.PI);
    let lon = ((Math.atan2(normalized.z, -normalized.x) * 180 / Math.PI) - 180);
    
    // Normalize longitude to -180 to 180 range
    while (lon > 180) lon -= 360;
    while (lon < -180) lon += 360;
    
    return { lat, lon };
  }

  ensureCloudLayer(options = {}) {
    this.cloudLayerOptions = { ...this.cloudLayerOptions, ...options };
    if (this.cloudLayer) this.cloudLayer.material.opacity = this.cloudLayerOptions.opacity;
    if (this.cloudLayer) return this.cloudLayer;

    const geometry = new THREE.SphereGeometry(this.cloudLayerOptions.radius, 64, 64);
    const initialTexture = new THREE.CanvasTexture(this.createCloudLayerCanvas([]));
    initialTexture.colorSpace = THREE.SRGBColorSpace;
    this.cloudLayerTexture = initialTexture;

    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: initialTexture,
      transparent: true,
      opacity: this.cloudLayerOptions.opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });

    this.cloudLayer = new THREE.Mesh(geometry, material);
    this.cloudLayer.name = 'meteo-cloud-shell';
    this.cloudLayer.visible = false;
    this.cloudLayer.renderOrder = 1;
    this.cloudLayer.userData.rotationSpeed = this.cloudLayerOptions.rotationSpeed;
    this.earth.add(this.cloudLayer);
    return this.cloudLayer;
  }

  setCloudLayerVisible(visible, options = {}) {
    const layer = this.ensureCloudLayer(options);
    layer.visible = !!visible && !this.inSolarSystemView && !this.inFeverMode;
    return layer.visible;
  }

  updateCloudLayer(samples = [], options = {}) {
    const layer = this.ensureCloudLayer(options);
    const canvas = this.createCloudLayerCanvas(samples);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    if (this.cloudLayerTexture) {
      this.cloudLayerTexture.dispose();
    }

    this.cloudLayerTexture = texture;
    layer.material.map = texture;
    layer.material.opacity = this.cloudLayerOptions.opacity;
    layer.material.needsUpdate = true;
    layer.userData.samples = samples;
    layer.userData.rotationSpeed = this.cloudLayerOptions.rotationSpeed;
    return layer;
  }

  createCloudLayerCanvas(samples = []) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const getCloudTint = (sample = {}) => {
      const severity = String(sample.severity || '').toLowerCase();
      if (severity === 'severe') return { core: [255, 45, 85], mid: [255, 117, 99], edge: [255, 190, 130] };
      if (severity === 'warning') return { core: [255, 143, 0], mid: [255, 179, 64], edge: [255, 214, 125] };
      if (severity === 'notable') return { core: [255, 209, 102], mid: [255, 226, 150], edge: [255, 246, 205] };
      if (Number(sample.precipitation) > 0.05) return { core: [115, 207, 255], mid: [96, 174, 214], edge: [210, 242, 255] };
      return { core: [255, 255, 255], mid: [235, 245, 255], edge: [255, 255, 255] };
    };

    const rgba = ([r, g, b], alpha) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

    const drawBlob = (x, y, radius, alpha, tint) => {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(tint.core, alpha));
      gradient.addColorStop(0.45, rgba(tint.mid, alpha * 0.58));
      gradient.addColorStop(1, rgba(tint.edge, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const safeSamples = samples.length ? samples : [
      { lat: 50, lon: 5, cloudCover: 55, precipitation: 0 },
      { lat: 5, lon: 90, cloudCover: 70, precipitation: 0.3 },
      { lat: -30, lon: 145, cloudCover: 35, precipitation: 0 },
      { lat: 35, lon: -75, cloudCover: 50, precipitation: 0 }
    ];

    const baseCloudCells = [
      { lat: 58, lon: -35, cloudCover: 38, precipitation: 0 },
      { lat: 42, lon: 18, cloudCover: 42, precipitation: 0 },
      { lat: 12, lon: -125, cloudCover: 48, precipitation: 0.1 },
      { lat: 4, lon: 95, cloudCover: 52, precipitation: 0.2 },
      { lat: -24, lon: -30, cloudCover: 45, precipitation: 0 },
      { lat: -42, lon: 130, cloudCover: 55, precipitation: 0.1 }
    ];

    [...baseCloudCells, ...safeSamples].forEach((sample, index) => {
      const cloud = Math.max(0, Math.min(100, Number(sample.cloudCover) || 0)) / 100;
      const x = ((Number(sample.lon) + 180) / 360) * canvas.width;
      const y = ((90 - Number(sample.lat)) / 180) * canvas.height;
      const radius = 52 + cloud * 90;
      const severityBoost = { severe: 0.24, warning: 0.18, notable: 0.1 }[String(sample.severity || '').toLowerCase()] || 0;
      const alpha = Math.min(0.58, 0.10 + cloud * 0.32 + Math.min(Number(sample.precipitation) || 0, 5) * 0.025 + severityBoost * 0.5);
      const drift = ((index % 3) - 1) * 22;
      const tint = getCloudTint(sample);

      [-canvas.width, 0, canvas.width].forEach(offset => {
        drawBlob(x + offset, y, radius, alpha, tint);
        drawBlob(x + offset + drift, y + 18, radius * 0.62, alpha * 0.72, tint);
        drawBlob(x + offset - drift, y - 15, radius * 0.48, alpha * 0.55, tint);
      });
    });

    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let y = 40; y < canvas.height; y += 70) {
      ctx.fillRect(0, y, canvas.width, 2);
    }

    return canvas;
  }

  addAtlanticStormVisual(marker) {
    // Synoptic symbol only: no reported center, pressure field or wind extent implied.
    const normal = marker.position.clone().normalize();
    const size = .048;
    const symbol = new THREE.Group();
    symbol.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), normal);
    symbol.position.copy(normal.clone().multiplyScalar(.012));
    const torus = new THREE.Mesh(new THREE.TorusGeometry(size, .0025, 6, 80),
      new THREE.MeshBasicMaterial({color:'#8ed5ff',transparent:true,opacity:.6,depthWrite:false}));
    symbol.add(torus);
    const armVerts = [];
    for (let k=0;k<3;k++) for(let j=0;j<68;j++){
      for(const z of [j,j+1]){const t=z/68,angle=k*Math.PI*2/3+t*Math.PI*1.5,r=size*(.16+.79*t);
        armVerts.push(Math.cos(angle)*r,Math.sin(angle)*r,0);}
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(armVerts,3));
    symbol.add(new THREE.LineSegments(geom,new THREE.LineBasicMaterial({color:'#83d9ff',transparent:true,opacity:.95,depthWrite:false})));
    const canvas=document.createElement('canvas'); canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext('2d');
    if(ctx){ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.fillStyle='#d5f0ff';ctx.fillText('L',192,86);
      ctx.font='bold 18px sans-serif';ctx.fillText('SCHEMATIC',192,116);
      const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));
      label.position.set(0,.065,0);label.scale.set(.115,.039,1);symbol.add(label);}
    marker.add(symbol);
    marker.userData.atlanticStormSymbol=symbol;
  }

  addMarker(point, color, isCluster = false) {
    const position = this.latLonToVector3(point.lat, point.lon, 1.01);
    
    // Smaller visual size for readability
    const isRealtimeMeteo = !!point.isRealtimeMeteo || point.category === 'meteo-live';
    const isMeteoWarning = !!point.isAutoMeteoEvent;
    const meteoSeverityColors = {
      severe: '#ff2d55',
      warning: '#ffb020',
      notable: '#ffd166',
      watch: '#4fc3f7'
    };
    const markerColor = point.markerColor || (isMeteoWarning
      ? (meteoSeverityColors[String(point.severity || '').toLowerCase()] || meteoSeverityColors.watch)
      : color);
    const visualSize = isCluster ? 0.018 : (isMeteoWarning ? 0.018 : (isRealtimeMeteo ? 0.014 : 0.008));
    const geometry = new THREE.SphereGeometry(visualSize, 12, 12);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(markerColor),
      transparent: true,
      opacity: isCluster ? 1.0 : (point.isTropicalCyclone ? .15 : .85)
    });
    
    const marker = new THREE.Mesh(geometry, material);
    marker.position.copy(position);
    marker.userData = {
      ...point,
      isCluster,
      markerColor
    };
    marker.renderOrder = 4;
    
    // Larger invisible hit area for easier clicking
    const hitAreaSize = isRealtimeMeteo ? 0.045 : 0.035;
    const hitGeometry = new THREE.SphereGeometry(hitAreaSize, 8, 8);
    const hitMaterial = new THREE.MeshBasicMaterial({
      visible: false
    });
    const hitArea = new THREE.Mesh(hitGeometry, hitMaterial);
    hitArea.renderOrder = 4;
    marker.add(hitArea);
    marker.userData.hitArea = hitArea;
    
    if (point.isAtlanticStorm && !isCluster) this.addAtlanticStormVisual(marker);

    if (isRealtimeMeteo && !isCluster) {
      this.weatherModels ||= new WeatherModelManager(THREE,createModelLoader);
      this.weatherModels.attach(marker,point);
    }

    // Cluster badge or subtle glow
    if (point.isTropicalCyclone && !isCluster) {
      attachCycloneVisual(THREE, marker, point, (lat,lon,radius)=>this.latLonToVector3(lat,lon,radius));
    } else if (isCluster) {
      const glowGeometry = new THREE.SphereGeometry(0.028, 12, 12);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.renderOrder = 5;
      marker.add(glow);
      marker.userData.glow = glow;
      marker.userData.glowBaseOpacity = glowMaterial.opacity;
    } else {
      const glowGeometry = new THREE.SphereGeometry(isMeteoWarning ? 0.022 : (isRealtimeMeteo ? 0.014 : 0.012), 8, 8);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color(markerColor),
        transparent: true,
        opacity: isMeteoWarning ? 0.12 : (isRealtimeMeteo ? 0.07 : 0.2),
        blending: THREE.AdditiveBlending
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.renderOrder = 5;
      marker.add(glow);
      marker.userData.glow = glow;
      marker.userData.glowBaseOpacity = glowMaterial.opacity;
    }
    
    marker.userData.pulsePhase = Math.random() * Math.PI * 2;
    marker.userData.visualBaseOpacity = material.opacity;
    marker.userData.isCurrentTopic = String(point?.id || '') === String(this.currentTopicMarkerId || '');
    
    this.earth.add(marker);
    this.markers.push(marker);
    this.activeMarkers.add(marker);
    
    return marker;
  }

  addLocationMarker(lat, lon) {
    // Remove existing location marker if any
    this.removeLocationMarker();
    
    const position = this.latLonToVector3(lat, lon, 1.01);
    
    const geometry = new THREE.SphereGeometry(0.012, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#00d4ff'),
      transparent: true,
      opacity: 0.9
    });
    
    this.locationMarker = new THREE.Mesh(geometry, material);
    this.locationMarker.position.copy(position);
    
    // Add pulsing glow
    const glowGeometry = new THREE.SphereGeometry(0.018, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#00d4ff'),
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.renderOrder = 5;
    this.locationMarker.add(glow);
    
    this.locationMarker.userData.pulsePhase = 0;
    
    this.earth.add(this.locationMarker);
    return this.locationMarker;
  }
  
  removeLocationMarker() {
    if (this.locationMarker) {
      this.earth.remove(this.locationMarker);
      this.locationMarker.geometry.dispose();
      this.locationMarker.material.dispose();
      if (this.locationMarker.children[0]) {
        this.locationMarker.children[0].geometry.dispose();
        this.locationMarker.children[0].material.dispose();
      }
      this.locationMarker = null;
    }
  }

  removeAllMarkers() {
    this.markers.forEach(marker => {
      this.earth.remove(marker);
      marker.traverse(node => {
        node.geometry?.dispose?.();
        const materials=Array.isArray(node.material)?node.material:node.material?[node.material]:[];
        materials.forEach(material=>{material.map?.dispose?.();material.dispose?.()});
      });
    });
    this.markers = [];
    this.activeMarkers.clear();
  }

  updateMarkerVisibility(categoryId, visible) {
    this.markers.forEach(marker => {
      if (marker.userData.category === categoryId) {
        if (visible && (categoryId !== 'meteo-live' || marker.userData.visibleInWorldMeteo !== false)) {
          this.activeMarkers.add(marker);
          marker.visible = true;
        } else {
          this.activeMarkers.delete(marker);
          marker.visible = false;
        }
      }
    });
  }

  focusOnPoint(lat, lon, options = {}) {
    this.isFocused = true;
    
    // Calculate the point's actual 3D position on the globe surface
    const pointPosition = this.latLonToVector3(lat, lon, 1);
    
    // Apply Earth's rotation to get actual position in world space
    const earthRotation = this.earth.rotation.y;
    const rotatedPosition = pointPosition.clone();
    rotatedPosition.applyAxisAngle(new THREE.Vector3(0, 1, 0), earthRotation);
    
    // Calculate camera position: move camera to face the point directly
    // Position camera along the line from center through the point, at zoom distance
    const preferUpperViewport = Boolean(options.preferUpperViewport);
    const zoomDistance = Number(options.zoomDistance) || (preferUpperViewport ? 1.48 : 1.35);
    const cameraPosition = rotatedPosition.clone().normalize().multiplyScalar(zoomDistance);
    
    const startPosition = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const endTarget = rotatedPosition.clone(); // Look at the actual rotated point
    const verticalOffset = Number.isFinite(Number(options.verticalOffset))
      ? Number(options.verticalOffset)
      : (preferUpperViewport ? -0.34 : 0);

    if (verticalOffset) {
      endTarget.y += verticalOffset;
    }
    
    const transitionId = this.beginCameraTransition();
    const startTime = Date.now();
    const duration = 1200;

    const animate = () => {
      if (transitionId !== this.cameraTransitionId) return;
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);

      this.camera.position.lerpVectors(startPosition, cameraPosition, eased);
      this.controls.target.lerpVectors(startTarget, endTarget, eased);
      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // After animation completes, allow user to zoom in further
        // Controls remain enabled for drag and zoom
      }
    };

    animate();
  }

  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  resetView() {
    this.isFocused = false;
    
    const startPosition = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const endPosition = new THREE.Vector3(0, 0, 2.5);
    const endTarget = new THREE.Vector3(0, 0, 0);
    
    const transitionId = this.beginCameraTransition();
    const startTime = Date.now();
    const duration = 1000;

    const animate = () => {
      if (transitionId !== this.cameraTransitionId) return;
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);

      this.camera.position.lerpVectors(startPosition, endPosition, eased);
      this.controls.target.lerpVectors(startTarget, endTarget, eased);
      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  onMouseMove(event) {
    if (event.buttons) { this.dismissTopicTooltip(); return; }
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Check markers first (including invisible hit areas)
    const markerIntersects = this.getTopicMarkerIntersections();

    if (markerIntersects.length > 0) {
      // Find the parent marker
      let marker = markerIntersects[0].object;
      while (marker && !marker.userData.id) {
        marker = marker.parent;
      }
      
      if (marker && marker.userData.id) {
        this.showTooltip(marker.userData, event.clientX, event.clientY);
        document.body.style.cursor = 'pointer';
        return;
      }
    }
    
    // Check earth for country hover only in Interaction mode
    if (this.interactionMode === 'interaction') {
      const earthIntersects = this.raycaster.intersectObject(this.earth, false);
      if (earthIntersects.length > 0) {
        const intersect = earthIntersects[0];
        const localPoint = intersect.point.clone();
        localPoint.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.earth.rotation.y);
        const latLon = this.vector3ToLatLon(localPoint);
        
        // Show country info if we have it
        if (this.countryHoverCallback) {
          this.countryHoverCallback(latLon, event.clientX, event.clientY);
        }
      }
    }
    
    this.hideTooltip();
    document.body.style.cursor = 'default';
  }

  escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
  }

  formatCategoryLabel(value = '') {
    return String(value || 'Topic')
      .trim()
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  getPointDatePrefix(point = {}) {
    const dateValue = point.carbonHistory?.periodStart || point.date || point.year || '';
    const dateText = String(dateValue || '').trim();
    if (!dateText) return '';

    const isoDate = dateText.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoDate) return isoDate[1];

    const year = dateText.match(/^(\d{4})/);
    return year ? year[1] : dateText;
  }

  getPointTitleWithDate(point = {}) {
    const title = String(point.title || 'Untitled topic').trim();
    const prefix = this.getPointDatePrefix(point);
    if (!prefix || title.startsWith(`${prefix}:`) || title.startsWith(`${prefix} -`)) {
      return title;
    }
    return `${prefix}: ${title}`;
  }

  getPointMediaUrl(point = {}) {
    return getTopicPreviewMediaUrl(point);
  }

  formatPointLocation(point = {}) {
    return [point.region, point.country].filter(Boolean).join(', ') || point.location || 'World topic';
  }

  getMarkerByPointId(pointId) {
    const id = String(pointId || '');
    if (!id) return null;
    return this.markers.find(marker => String(marker.userData?.id || '') === id) || null;
  }

  getTopicMarkerIntersections() {
    // Forecast lines use Three.js's wide default line hit threshold; wind areas
    // also cover large parts of Earth. Only a storm's central hit area is interactive.
    const targets = Array.from(this.activeMarkers).filter(marker => marker.visible !== false)
      .map(marker => marker.userData.isTropicalCyclone ? marker.userData.hitArea : marker).filter(Boolean);
    const hits = this.raycaster.intersectObjects(targets, true);
    if (!hits.length) return hits;
    const earthDistance = this.raycaster.intersectObject(this.earth, false)[0]?.distance ?? Infinity;
    return hits.filter(hit => hit.distance <= earthDistance + 0.03);
  }

  setCurrentTopic(point = {}) {
    const pointId = String(point?.id || '');
    this.currentTopicMarkerId = pointId || null;
    this.currentTopicData = pointId ? { ...point } : null;
    // Restoring/selecting a topic should not open a vignette over the globe.
    const liveWeather = Boolean(pointId && !point.isTropicalCyclone && point.category !== 'tropical-cyclones' && point.isLive === true
      && (point.isRealtimeMeteo || point.worldMeteoRuntime || point.isAutoMeteoEvent));
    this.dismissTopicTooltip();
    this.currentTopicTooltipVisible = liveWeather;
    this.tooltipPinned = liveWeather;

    this.markers.forEach(marker => {
      marker.userData.isCurrentTopic = pointId && String(marker.userData?.id || '') === pointId;
    });

    if (liveWeather) {
      this.updateCurrentTopicTooltipPosition(true);
      this.scheduleCurrentTopicTooltipClose(4000);
    }
  }

  clearCurrentTopic() {
    this.currentTopicMarkerId = null;
    this.currentTopicData = null;
    this.currentTopicTooltipVisible = false;
    this.clearCurrentTopicTooltipTimer();
    this.tooltipPinned = false;
    this.markers.forEach(marker => {
      marker.userData.isCurrentTopic = false;
      marker.scale.setScalar(1);
      if (marker.userData.glow) {
        marker.userData.glow.scale.setScalar(1);
        marker.userData.glow.material.opacity = marker.userData.glowBaseOpacity ?? 0.2;
      }
    });
    this.hideTooltip();
  }

  clearCurrentTopicTooltipTimer() {
    if (this.currentTooltipAutoCloseTimer) {
      clearTimeout(this.currentTooltipAutoCloseTimer);
      this.currentTooltipAutoCloseTimer = null;
    }
  }

  scheduleCurrentTopicTooltipClose(delay = 2000) {
    this.clearCurrentTopicTooltipTimer();
    this.currentTooltipAutoCloseTimer = setTimeout(() => {
      this.currentTooltipAutoCloseTimer = null;
      if (this.tooltipWeather && this.tooltipHovering) return;
      this.hoverTooltipExpired = true;
      this.currentTopicTooltipVisible = false;
      this.tooltipPinned = false;
      this.tooltipContentKey = '';
      this.tooltip.classList.add('hidden');
    }, delay);
  }

  getMarkerScreenPosition(marker) {
    if (!marker || !this.camera) return null;
    const worldPosition = new THREE.Vector3();
    marker.getWorldPosition(worldPosition);
    const projected = worldPosition.clone().project(this.camera);
    if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || projected.z > 1) {
      return null;
    }

    return {
      x: (projected.x * 0.5 + 0.5) * window.innerWidth,
      y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
      z: projected.z
    };
  }

  updateCurrentTopicTooltipPosition(force = false) {
    if (!this.currentTopicMarkerId || !this.currentTopicData || this.inSolarSystemView) return;
    if (!force && !this.currentTopicTooltipVisible) return;
    const marker = this.getMarkerByPointId(this.currentTopicMarkerId);
    if (!marker || !marker.visible) {
      if (force) this.tooltip.classList.add('hidden');
      return;
    }

    const position = this.getMarkerScreenPosition(marker);
    if (!position) return;
    this.showTooltip(
      {
        ...this.currentTopicData,
        markerColor: marker.userData.markerColor || this.currentTopicData.markerColor
      },
      position.x,
      position.y,
      { pinned: true }
    );
  }

  positionTooltip(x, y, options = {}) {
    const pad = 12;
    const offset = options.pinned ? 18 : 15;
    const width = this.tooltip.offsetWidth || 300;
    const height = this.tooltip.offsetHeight || 110;
    const viewportWidth = window.innerWidth || this.container.clientWidth || 1024;
    const viewportHeight = window.innerHeight || this.container.clientHeight || 768;

    let left = x + offset;
    let top = y + offset;

    if (options.pinned && y > viewportHeight * 0.48) {
      top = y - height - offset;
    }

    left = Math.max(pad, Math.min(left, viewportWidth - width - pad));
    top = Math.max(82, Math.min(top, viewportHeight - height - pad));

    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  showTooltip(pointData, x, y, options = {}) {
    if (
      this.tooltipPinned
      && !options.pinned
      && String(pointData?.id || '') !== String(this.currentTopicMarkerId || '')
    ) {
      this.dismissTopicTooltip();
    }

    const cyclone = pointData.isTropicalCyclone || pointData.category === 'tropical-cyclones';
    if (cyclone && options.pinned) return;
    const weather = !cyclone && Boolean(pointData.isRealtimeMeteo || pointData.worldMeteoRuntime || pointData.isAutoMeteoEvent || pointData.category === 'meteo-live');
    this.tooltipWeather = weather;
    if (weather && !options.pinned) {
      this.hoverTooltipId = null;
      this.tooltipHovering = true;
      this.currentTopicTooltipVisible = false;
      this.hoverTooltipExpired = false;
      this.clearCurrentTopicTooltipTimer();
    } else if (!options.pinned) {
      const hoverId = String(pointData?.id || pointData?.region || 'cluster');
      if (this.hoverTooltipId !== hoverId) {
        this.clearCurrentTopicTooltipTimer();
        this.hoverTooltipId = hoverId;
        this.hoverTooltipExpired = false;
        this.scheduleCurrentTopicTooltipClose(2000);
      }
      if (this.hoverTooltipExpired) return;
    }

    const categoryColors = {
      'meteo': '#4fc3f7',
      'regional-news': '#81c784',
      'country-news': '#ffb74d',
      'eu': '#64b5f6',
      'world': '#ba68c8',
      'space': '#9575cd',
      'climate': '#ff8a65',
      'extreme': '#ef5350',
      'carbon-history': '#f6c85f'
    };

    const weatherBadge = pointData.isRealtimeMeteo ? getMeteoBadge(pointData) : null;
    const color = weatherBadge?.color || pointData.markerColor || categoryColors[pointData.category] || '#00d4ff';
    const pinnedClass = options.pinned ? ' current-topic-tooltip' : '';
    const tooltipKindClass = pointData.isCluster ? ' cluster-globe-tooltip' : ' topic-globe-tooltip';
    
    let tooltipHtml = '';
    let contentKey = '';

    // Show cluster info or single point info
    if (pointData.isCluster) {
      contentKey = `cluster:${pointData.id || pointData.region || ''}:${pointData.count || ''}:${options.pinned ? 'pinned' : 'hover'}`;
      tooltipHtml = `
        <div class="tooltip-header" style="border-left: 3px solid ${this.escapeHtml(color)}">
          <div class="tooltip-title">${this.escapeHtml(pointData.count)} events in ${this.escapeHtml(pointData.region || 'this area')}</div>
          <div class="tooltip-meta">Click to view details</div>
        </div>
      `;
    } else {
      const mediaUrl = this.getPointMediaUrl(pointData);
      const title = this.getPointTitleWithDate(pointData);
      const location = this.formatPointLocation(pointData);
      const categoryLabel = this.formatCategoryLabel(pointData.category);
      contentKey = [
        'topic',
        pointData.id || '',
        title,
        location,
        mediaUrl,
        color,
        options.pinned ? 'pinned' : 'hover', weatherBadge?.label, weatherBadge?.level, pointData.updatedAt
      ].join('|');
      const vignetteHtml = weatherBadge ? `<div class="tooltip-vignette-media tooltip-weather-vector">${weatherPreviewHtml(pointData,value=>this.escapeHtml(value))}</div>` : mediaUrl ? `
        <div class="tooltip-vignette-media">
          <img src="${this.escapeHtml(mediaUrl)}" alt="${this.escapeHtml(title)}" loading="lazy">
        </div>
      ` : `
        <div class="tooltip-vignette-media tooltip-vignette-generated" style="--tooltip-color: ${this.escapeHtml(color)}">
          <strong>${this.escapeHtml(weatherBadge ? weatherBadge.icon+' '+weatherBadge.label : categoryLabel)}</strong>
        </div>
      `;

      tooltipHtml = `
        <div class="tooltip-vignette${weatherBadge ? ' tooltip-vignette-weather' : ''}">
          ${vignetteHtml}
          <div class="tooltip-header" style="border-left: 3px solid ${this.escapeHtml(color)}">
            <div class="tooltip-kicker">${weatherBadge ? `<span class="meteo-condition-badge" style="--weather-color:${weatherBadge.color}">${this.escapeHtml(weatherBadge.label+' · '+weatherBadge.level)}</span>` : this.escapeHtml(categoryLabel)}</div>
            ${weatherBadge ? `<div class="tooltip-meta">${this.escapeHtml(pointData.isLive ? 'Model data' : 'Offline sample')} · ${this.escapeHtml(pointData.meteo?.time || pointData.updatedAt || '')}</div>` : ''}
            <div class="tooltip-title">${this.escapeHtml(title)}</div>
            <div class="tooltip-meta">${this.escapeHtml(location)}</div>
          </div>
        </div>
      `;
    }
    
    if (this.tooltipContentKey !== contentKey) {
      this.tooltip.innerHTML = tooltipHtml;
      this.tooltipContentKey = contentKey;
    }

    const tooltipClassName = `globe-tooltip${tooltipKindClass}${pinnedClass}${weather ? ' meteo-hover-tooltip' : ''}`;
    if (this.tooltip.className !== tooltipClassName) {
      this.tooltip.className = tooltipClassName;
    }
    this.tooltip.classList.remove('hidden');
    this.tooltipPinned = Boolean(options.pinned);
    this.positionTooltip(x, y, options);
  }

  hideTooltip(options = {}) {
    if (!options.force && this.tooltipWeather && !this.hoverTooltipExpired) {
      this.tooltipHovering = false;
      if (!this.currentTooltipAutoCloseTimer) this.scheduleCurrentTopicTooltipClose(4000);
      return;
    }
    if (this.tooltipPinned && !options.force) return;
    this.clearCurrentTopicTooltipTimer();
    this.hoverTooltipId = null;
    this.hoverTooltipExpired = false;
    if (options.force) {
      this.tooltipWeather = false;
      this.tooltipHovering = false;
      this.tooltipPinned = false;
      this.tooltipContentKey = '';
    }
    this.tooltip.classList.add('hidden');
  }

  dismissTopicTooltip() {
    this.clearCurrentTopicTooltipTimer();
    this.currentTopicTooltipVisible = false;
    this.hideTooltip({ force: true });
    document.body.style.cursor = 'default';
  }

  clearTransientOverlays() {
    this.clearCurrentTopic();
    this.hideTooltip({ force: true });
  }

  onMouseClick(event) {
    if (event.button !== 0 || this.globePointerDragged) return;
    // In fever mode, check for tipping label/segment clicks
    if (this.inFeverMode) {
      const tippingHandled = this.handleFeverModeClick(event);
      if (tippingHandled) return; // Only block if tipping object was actually clicked
    }
    
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // If in solar system view, check for planet clicks
    if (this.inSolarSystemView && this.solarSystemModel) {
      // Check for any planet/mesh click to focus on it
      const solarSystemIntersects = this.raycaster.intersectObjects(this.solarSystemModel.children, true);
      if (solarSystemIntersects.length > 0) {
        const clickedObject = solarSystemIntersects[0].object;
        
        // Resolve to actual planet (handles bezier/orbit nodes)
        const actualPlanet = this.resolveToPlanet(clickedObject);
        
        // Validate this is a real planet
        const isValidPlanet = Boolean(canonicalSolarObjectName(actualPlanet.name));
        
        if (!isValidPlanet) {
          // Not a valid planet - return to full solar system view
          this.focusedPlanet = null;
          this.focusedPlanetOffset = null;
          this.focusedPlanetSize = null;
          this.isPlanetFocused = false;
          return;
        }
        
        // Focus on the planet
        this.focusOnPlanet(actualPlanet);
        
        // Notify about planet click
        if (this.planetClickCallback) {
          const planetInfo = this.getPlanetInfo(actualPlanet);
          this.planetClickCallback(planetInfo);
        }
        return;
      }
    }
    
    // Check markers first (including hit areas) - works in both modes
    const markerIntersects = this.getTopicMarkerIntersections();

    if (markerIntersects.length > 0) {
      // Find parent marker
      let marker = markerIntersects[0].object;
      while (marker && !marker.userData.id) {
        marker = marker.parent;
      }
      
      if (marker && marker.userData.id && this.markerClickCallback) {
        this.markerClickCallback(marker.userData);
        return;
      }
    }
    
    // Fever permits its topic/boundary selection above, never geographic focus.
    if (!this.inFeverMode && this.interactionMode === 'interaction') {
      const earthIntersects = this.raycaster.intersectObject(this.earth, false);
      if (earthIntersects.length > 0 && this.countryClickCallback) {
        const intersect = earthIntersects[0];
        const localPoint = intersect.point.clone();
        localPoint.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.earth.rotation.y);
        const latLon = this.vector3ToLatLon(localPoint);
        this.countryClickCallback(latLon);
      }
    }
  }
  
  getPlanetInfo(planetObject) {
    // Direct planet names from solar-system.glb - including spacecraft and asteroids
    // Support multiple name variations for asteroids and spacecraft
    let planetName = 'Unknown Planet';
    
    // Check if object name is a direct planet name
    const directName = canonicalSolarObjectName(planetObject.name);
    if (directName) {
      planetName = directName;
    } else {
      // Search up the hierarchy
      let current = planetObject;
      while (current && current !== this.solarSystemModel) {
        const parentName = canonicalSolarObjectName(current.name);
        if (parentName) {
          planetName = parentName;
          break;
        }
        current = current.parent;
      }
    }
    
    // Comprehensive planet data with detailed scientific information.
    // Keep source ASCII-safe; JS escapes render as real symbols in the detail panel.
    const degreeC = '\u00B0C';
    const carbonDioxide = 'CO\u2082';
    const planetData = {
      'Sun': { 
        emoji: '\u2600\uFE0F', 
        type: 'Star', 
        description: 'The star at the center of our solar system',
        diameter: '1,391,000 km',
        temperature: `5,500${degreeC} (surface), 15,000,000${degreeC} (core)`,
        composition: 'Hydrogen (73%), Helium (25%), trace elements',
        atmosphere: 'Photosphere, chromosphere, and corona'
      },
      'Mercury': { 
        emoji: '\u263F\uFE0F', 
        type: 'Rocky Planet', 
        description: 'The smallest planet and closest to the Sun',
        diameter: '4,879 km',
        temperature: `-173${degreeC} to 427${degreeC}`,
        composition: 'Iron core (70%), rocky mantle and crust',
        atmosphere: 'Extremely thin exosphere (oxygen, sodium, hydrogen)'
      },
      'Venus': { 
        emoji: '\u2640\uFE0F', 
        type: 'Rocky Planet', 
        description: 'The hottest planet with a toxic atmosphere',
        diameter: '12,104 km',
        temperature: `462${degreeC} (average)`,
        composition: 'Rocky with iron core, similar to Earth',
        atmosphere: `Dense ${carbonDioxide} (96.5%), nitrogen (3.5%), sulfuric acid clouds`
      },
      'Earth': { 
        emoji: '\uD83C\uDF0D', 
        type: 'Rocky Planet', 
        description: 'Our home planet, the only known world with life',
        diameter: '12,742 km',
        temperature: `-88${degreeC} to 58${degreeC} (average 15${degreeC})`,
        composition: 'Iron core, silicate mantle, water-covered crust',
        atmosphere: `Nitrogen (78%), oxygen (21%), argon, water vapor, ${carbonDioxide}`
      },
      'Mars': { 
        emoji: '\u2642\uFE0F', 
        type: 'Rocky Planet', 
        description: 'The red planet, target of future human missions',
        diameter: '6,779 km',
        temperature: `-153${degreeC} to 20${degreeC} (average -63${degreeC})`,
        composition: 'Iron-rich core, rocky mantle with iron oxide surface',
        atmosphere: `Thin ${carbonDioxide} (95%), nitrogen (3%), argon (1.6%)`
      },
      'Jupiter': { 
        emoji: '\u2643', 
        type: 'Gas Giant', 
        description: 'The largest planet, a massive gas giant',
        diameter: '139,820 km',
        temperature: `-108${degreeC} (cloud tops), 24,000${degreeC} (core)`,
        composition: 'Hydrogen (90%), helium (10%), trace methane and ammonia',
        atmosphere: 'Hydrogen and helium with colorful cloud bands'
      },
      'Saturn': { 
        emoji: '\u2644', 
        type: 'Gas Giant', 
        description: 'The ringed planet, famous for its ice rings',
        diameter: '116,460 km',
        temperature: `-178${degreeC} (cloud tops)`,
        composition: 'Hydrogen (96%), helium (3%), trace methane',
        atmosphere: 'Hydrogen and helium with ammonia ice clouds'
      },
      'Titan': {
        emoji: '\uD83E\uDE90',
        type: 'Natural Satellite',
        description: 'Saturn\'s largest moon, with a thick nitrogen atmosphere and methane lakes',
        diameter: '5,149 km',
        temperature: `About -179${degreeC}`,
        composition: 'Ice and rock with hydrocarbon lakes and organic chemistry',
        atmosphere: 'Dense nitrogen atmosphere with methane'
      },
      'Enceladus': {
        emoji: '\uD83E\uDDCA',
        type: 'Natural Satellite',
        description: 'A small icy moon of Saturn with active geysers and a subsurface ocean',
        diameter: '504 km',
        temperature: `About -201${degreeC}`,
        composition: 'Water ice shell over a global ocean and rocky core',
        atmosphere: 'Very thin plume-fed water vapor environment'
      },
      'Uranus': { 
        emoji: '\u2645', 
        type: 'Ice Giant', 
        description: 'An ice giant tilted on its side at 98 degrees',
        diameter: '50,724 km',
        temperature: `-224${degreeC} (coldest planetary atmosphere)`,
        composition: 'Water, methane, ammonia ices over rocky core',
        atmosphere: 'Hydrogen (83%), helium (15%), methane (2%)'
      },
      'Neptune': { 
        emoji: '\u2646', 
        type: 'Ice Giant', 
        description: 'The most distant planet with the fastest winds',
        diameter: '49,244 km',
        temperature: `-214${degreeC} (cloud tops)`,
        composition: 'Water, methane, ammonia ices over rocky core',
        atmosphere: 'Hydrogen (80%), helium (19%), methane (1%)'
      },
      'Moon': { 
        emoji: '\uD83C\uDF19', 
        type: 'Natural Satellite', 
        description: 'Earth\'s only natural satellite',
        diameter: '3,474 km',
        temperature: `-173${degreeC} to 127${degreeC}`,
        composition: 'Rocky body with small iron core',
        atmosphere: 'Virtually none (exosphere with trace elements)'
      },
      'Planet9': {
        emoji: '\uD83E\uDE90',
        type: 'Hypothetical Planet',
        description: 'A hypothetical outer solar-system planet shown with a special compressed orbit',
        diameter: 'Unknown; commonly discussed as super-Earth/sub-Neptune scale',
        temperature: 'Unknown',
        composition: 'Unknown; hypothetical icy super-Earth or sub-Neptune-like body',
        atmosphere: 'Unknown'
      },
      'Planet 9': {
        emoji: '\uD83E\uDE90',
        type: 'Hypothetical Planet',
        description: 'A hypothetical outer solar-system planet shown with a special compressed orbit',
        diameter: 'Unknown; commonly discussed as super-Earth/sub-Neptune scale',
        temperature: 'Unknown',
        composition: 'Unknown; hypothetical icy super-Earth or sub-Neptune-like body',
        atmosphere: 'Unknown'
      },
      'Spaceship': {
        emoji: '\uD83D\uDE80',
        type: 'Spacecraft',
        description: 'SpaceX Starship - Next-generation fully reusable launch vehicle designed for missions to Moon, Mars and beyond',
        diameter: '9 meters (diameter), 50+ meters (height with Super Heavy)',
        temperature: 'Variable (cryogenic fuel tanks to re-entry heat)',
        composition: 'Stainless steel construction (301 alloy), methane/oxygen propulsion',
        atmosphere: 'Pressurized crew compartment with life support systems',
        latestNews: 'Latest developments in Starship program and test flights'
      },
      'StarShip': {
        emoji: '\uD83D\uDE80',
        type: 'Spacecraft',
        description: 'SpaceX Starship - Next-generation fully reusable launch vehicle designed for missions to Moon, Mars and beyond',
        diameter: '9 meters (diameter), 50+ meters (height with Super Heavy)',
        temperature: 'Variable (cryogenic fuel tanks to re-entry heat)',
        composition: 'Stainless steel construction (301 alloy), methane/oxygen propulsion',
        atmosphere: 'Pressurized crew compartment with life support systems',
        latestNews: 'Latest developments in Starship program and test flights'
      },
      'Asteroid': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas31 - Recently discovered near-Earth asteroid under close observation by planetary defense systems',
        diameter: 'Estimated 150-300 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Carbonaceous chondrite with iron-nickel content',
        atmosphere: 'None (too small to retain atmosphere)',
        latestNews: 'Latest tracking data and orbital predictions for Atlas31'
      },
      'Astroid': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas31 - Recently discovered near-Earth asteroid under close observation by planetary defense systems',
        diameter: 'Estimated 150-300 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Carbonaceous chondrite with iron-nickel content',
        atmosphere: 'None (too small to retain atmosphere)',
        latestNews: 'Latest tracking data and orbital predictions for Atlas31'
      },
      'Asteroid2': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas32 - Companion asteroid in similar orbital path',
        diameter: 'Estimated 120-250 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Silicate-based with metallic inclusions',
        atmosphere: 'None (too small to retain atmosphere)'
      },
      'Astroid2': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas32 - Companion asteroid in similar orbital path',
        diameter: 'Estimated 120-250 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Silicate-based with metallic inclusions',
        atmosphere: 'None (too small to retain atmosphere)'
      },
      'Atlas31': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas31 - Recently discovered near-Earth asteroid under close observation by planetary defense systems',
        diameter: 'Estimated 150-300 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Carbonaceous chondrite with iron-nickel content',
        atmosphere: 'None (too small to retain atmosphere)',
        latestNews: 'Latest tracking data and orbital predictions for Atlas31'
      },
      'Atlas32': {
        emoji: '\u2604\uFE0F',
        type: 'Near-Earth Asteroid',
        description: 'Atlas32 - Companion asteroid in similar orbital path',
        diameter: 'Estimated 120-250 meters',
        temperature: `-73${degreeC} to 127${degreeC} (depending on solar distance)`,
        composition: 'Silicate-based with metallic inclusions',
        atmosphere: 'None (too small to retain atmosphere)'
      },
      'Aura': {
        emoji: '\uD83D\uDEF0\uFE0F',
        type: 'Earth Observation Satellite',
        description: 'NASA Aura observes atmospheric chemistry, including ozone, aerosols, and trace gases.',
        diameter: 'Spacecraft topic',
        temperature: 'Low Earth orbit thermal environment',
        composition: 'Aura spacecraft with atmospheric chemistry instruments',
        atmosphere: 'Studies ozone, air quality, aerosols, and climate-related trace gases',
        latestNews: 'Aura and OMI atmospheric monitoring updates'
      },
      'OCO2': {
        emoji: '\uD83D\uDEF0\uFE0F',
        type: 'Carbon Observatory',
        description: 'OCO-2 measures atmospheric carbon dioxide and plant fluorescence to track carbon-cycle signals.',
        diameter: 'Spacecraft topic',
        temperature: 'Low Earth orbit thermal environment',
        composition: 'Orbiting Carbon Observatory-2 spacecraft and spectrometers',
        atmosphere: 'Measures atmospheric carbon dioxide columns and vegetation health',
        latestNews: 'OCO-2 carbon and vegetation monitoring updates'
      },
      'PACE': {
        emoji: '\uD83D\uDEF0\uFE0F',
        type: 'Ocean-Atmosphere Observatory',
        description: 'PACE observes ocean color, aerosols, clouds, and atmosphere-ocean climate connections.',
        diameter: 'Spacecraft topic',
        temperature: 'Low Earth orbit thermal environment',
        composition: 'PACE spacecraft with OCI, SPEXone, and HARP2 instruments',
        atmosphere: 'Measures aerosols, clouds, air particles, and ocean-atmosphere interactions',
        latestNews: 'PACE ocean, cloud, and aerosol monitoring updates'
      }
    };
    
    // Try to find matching planet data
    let matchedData = null;
    for (const [key, data] of Object.entries(planetData)) {
      if (planetName.toLowerCase().includes(key.toLowerCase())) {
        matchedData = { name: key, ...data };
        break;
      }
    }
    
    if (!matchedData) {
      matchedData = {
        name: planetName,
        emoji: '\uD83E\uDE90',
        type: 'Celestial Object',
        description: 'A celestial body in our solar system',
        diameter: 'Unknown',
        temperature: 'Unknown',
        composition: 'Unknown',
        atmosphere: 'Unknown'
      };
    }
    
    return matchedData;
  }
  
  resolveToPlanet(object) {
    // Direct planet names from solar-system.glb - including spacecraft and asteroids
    // Support multiple name variations
    // Check object itself first
    if (canonicalSolarObjectName(object.name)) {
      return object;
    }
    
    // Search up hierarchy for valid planet name
    let current = object;
    while (current && current !== this.solarSystemModel) {
      if (canonicalSolarObjectName(current.name)) {
        return current;
      }
      current = current.parent;
    }
    
    return object; // fallback
  }

  findSolarSystemObject(objectName) {
    if (!this.solarSystemModel || !objectName) return null;

    const aliases = {
      Spaceship: ['Spaceship', 'StarShip'],
      Asteroid: ['Asteroid', 'Astroid', 'Atlas31'],
      Asteroid2: ['Asteroid2', 'Astroid2', 'Atlas32'],
      OCO2: ['OCO2', 'OCO-2'],
      'OCO-2': ['OCO2', 'OCO-2']
    };
    const searchNames = aliases[objectName] || [objectName];
    const normalizedNames = searchNames.map(name => String(name).toLowerCase());
    let exactMatch = null;
    let fallbackMatch = null;

    this.solarSystemModel.traverse((child) => {
      if (!child.name || exactMatch) return;
      const childName = stripGltfNameSuffix(child.name).toLowerCase();
      if (normalizedNames.includes(childName)) {
        exactMatch = child;
        return;
      }
      if (!fallbackMatch && normalizedNames.some(name => childName.startsWith(name) || childName.includes(name))) {
        fallbackMatch = child;
      }
    });

    return exactMatch || fallbackMatch;
  }

  focusSolarSystemObject(objectName) {
    const object = this.findSolarSystemObject(objectName);
    if (!object) return null;

    const actualObject = this.resolveToPlanet(object);
    this.focusOnPlanet(actualObject);
    return this.getPlanetInfo(actualObject);
  }
  
  getPlanetCenter(planetObject) {
    // Get the actual center of the planet using bounding box
    const bbox = new THREE.Box3().setFromObject(planetObject);
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    return center;
  }

  getPlanetFocusTexturePath(canonicalName) {
    const config = PLANET_FOCUS_TEXTURES[canonicalName];
    if (!config) return null;
    if (!config.variants) return config.map || null;

    const quality = this.detectPreferredQuality() === '1k' ? '1k' : '4k';
    return config.variants[quality] || config.variants['4k'] || config.variants['1k'] || null;
  }

  loadSolarSystemFocusTexture(path, label, options = {}) {
    const resolvedPath = resolveAssetPath(path, MODEL_ASSET_BASE);
    if (!resolvedPath) return null;
    const flipY = Boolean(options.flipY);
    const cacheKey = `${resolvedPath}|flipY:${flipY ? '1' : '0'}`;
    if (this.solarSystemFocusTextureCache.has(cacheKey)) {
      return this.solarSystemFocusTextureCache.get(cacheKey);
    }

    const texture = new THREE.TextureLoader().load(
      resolvedPath,
      (loadedTexture) => {
        applyTextureQuality(loadedTexture);
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        loadedTexture.flipY = flipY;
        loadedTexture.needsUpdate = true;
        console.log(`[Space Texture] Loaded ${label}: ${resolvedPath}`);
      },
      undefined,
      (error) => console.warn(`[Space Texture] Could not load ${label}: ${resolvedPath}`, error)
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = flipY;
    this.solarSystemFocusTextureCache.set(cacheKey, texture);
    return texture;
  }

  applyPlanetFocusTexture(planetObject) {
    const canonicalName = canonicalSolarObjectName(planetObject?.name);
    if (!canonicalName) return;
    const config = PLANET_FOCUS_TEXTURES[canonicalName];
    const mapPath = this.getPlanetFocusTexturePath(canonicalName);
    if (!config || !mapPath) return;

    planetObject.traverse((child) => {
      if (!child.isMesh || !child.material || /^(Orbit|Spin|Janus|Scale|S_Rings)/i.test(child.name) || canonicalSolarObjectName(child.name) !== canonicalName) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      // Embedded textures already match this geometry's UVs. Focus changes the camera only.
      if (materials.every(material => material.map)) return;
      const loader = new THREE.TextureLoader();
      loader.load(resolveAssetPath(mapPath, MODEL_ASSET_BASE), map => {
        applyTextureQuality(map);
        map.colorSpace = THREE.SRGBColorSpace;
        map.flipY = Boolean(config.flipY);
        map.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        const nextMaterials = materials.map(material => {
          if (material.map) return material;
          const next = material.clone();
          next.map = map;
          next.needsUpdate = true;
          return next;
        });
        child.material = Array.isArray(child.material) ? nextMaterials : nextMaterials[0];
      }, undefined, error => console.warn(`[Space Texture] Kept original ${canonicalName} material after fallback failed`, error));
    });
  }

  getPlanetFocusTarget(planetCenter, planetSize) {
    const target = planetCenter.clone();
    if (window.innerWidth <= 768) {
      const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
      target.add(cameraUp.multiplyScalar(-Math.max(planetSize * 0.35, 0.55)));
      return target;
    }
    // Keep the focused body in the scene space between the two panels.
    const panel = typeof document !== 'undefined' ? document.getElementById('detail-panel') : null;
    if (!panel || panel.classList.contains('hidden')) return target;
    const detailBounds = panel.getBoundingClientRect();
    const layer = document.getElementById('layer-panel');
    const leftEdge = layer && !layer.classList.contains('closed') ? layer.getBoundingClientRect().right : 0;
    const rightEdge = detailBounds.left;
    if (rightEdge <= leftEdge) return target;
    const center = (leftEdge + rightEdge) / 2;
    const distance = this.focusedPlanetOffset?.length() || Math.max(planetSize * 4, 3);
    const unitsPerPixel = 2 * distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) / Math.max(window.innerHeight, 1);
    const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    return target.add(cameraRight.multiplyScalar((window.innerWidth / 2 - center) * unitsPerPixel));
  }

  focusOnPlanet(planetObject) {
    // Resolve to actual planet (not helper/orbit nodes)
    const actualPlanet = this.resolveToPlanet(planetObject);
    this.applyPlanetFocusTexture(actualPlanet);
    
    // Store reference to focused planet
    this.focusedPlanet = actualPlanet;
    this.isPlanetFocused = true;
    
    // Get planet's center using bounding box (more accurate than world position)
    const planetCenter = this.getPlanetCenter(actualPlanet);
    
    // Calculate appropriate distance based on planet size
    const bbox = new THREE.Box3().setFromObject(actualPlanet);
    const size = bbox.getSize(new THREE.Vector3()).length();
    const isEarthObservationSatellite = Boolean(actualPlanet.userData?.isEarthObservationSatellite);
    const distance = isEarthObservationSatellite ? 4.6 : Math.max(size * 4, 3);
    this.focusedPlanetSize = size;
    console.info(`[Space Focus] ${actualPlanet.name}: size=${size.toFixed(2)}, distance=${distance.toFixed(2)}`);
    
    // Calculate camera offset from planet center
    const cameraOffset = isEarthObservationSatellite
      ? new THREE.Vector3(distance * 0.85, distance * 0.45, distance * 0.85)
      : new THREE.Vector3(distance * 0.7, distance * 0.3, distance * 0.7);
    
    // Store the offset for continuous tracking
    this.focusedPlanetOffset = cameraOffset.clone();
    
    // Enable more freedom when focused on a planet
    const focusOffsetDistance = cameraOffset.length();
    const focusMinDistance = isEarthObservationSatellite
      ? 1.2
      : Math.max(0.8, Math.min(size * 0.85, focusOffsetDistance * 0.55));
    this.controls.minDistance = focusMinDistance;
    this.controls.maxDistance = Math.max(250, focusOffsetDistance * 8);
    this.controls.rotateSpeed = 1.0;
    this.controls.zoomSpeed = isEarthObservationSatellite ? 0.95 : 1.5;
    
    // Animate camera to planet
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    
    const duration = 1500;
    const transitionId = this.beginCameraTransition();
    this.planetFocusTransitionId = transitionId;
    const startTime = Date.now();
    
    const animate = () => {
      if (transitionId !== this.cameraTransitionId) return;
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);
      
      // Get current planet center (updates if planet is animated)
      const currentPlanetCenter = this.getPlanetCenter(actualPlanet);
      const currentTarget = this.getPlanetFocusTarget(currentPlanetCenter, size);
      const currentTargetPos = currentPlanetCenter.clone().add(cameraOffset);
      
      // Update camera position and target
      this.camera.position.lerpVectors(startPos, currentTargetPos, eased);
      this.controls.target.lerpVectors(startTarget, currentTarget, eased);
      this.controls.update();
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.planetFocusTransitionId = null;
        this.focusedPlanetOffset.copy(cameraOffset);
      }
    };
    
    animate();
  }
  
  transitionBackToGlobe() {
    if (!this.inSolarSystemView) return;
    
    const transitionId = this.beginCameraTransition();

    // Clear focused planet and offset
    this.focusedPlanet = null;
    this.focusedPlanetOffset = null;
    this.focusedPlanetSize = null;
    this.isPlanetFocused = false;
    
    // Reset control speeds to default
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.8;
    
    // Show loading bar
    this.showLoadingBar();
    
    // Simulate loading time
    setTimeout(() => {
      if (transitionId !== this.cameraTransitionId) return;
      this.inSolarSystemView = false;
      
      // Hide solar system, show globe
      this.solarSystemModel.visible = false;
      this.earth.visible = true;
      this.activeMarkers.forEach(marker => marker.visible = true);
      
      // Reset camera controls
      this.controls.minDistance = this.options.minDistance;
      this.controls.maxDistance = this.options.maxDistance;
      
      // Animate back to globe view
      const startPos = this.camera.position.clone();
      const startTarget = this.controls.target.clone();
      const endPosition = new THREE.Vector3(0, 0, 2.5);
      const endTarget = new THREE.Vector3(0, 0, 0);
      
      const duration = 1500;
      const startTime = Date.now();
      
      const animate = () => {
      if (transitionId !== this.cameraTransitionId) return;
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = this.easeInOutCubic(progress);
        
        this.camera.position.lerpVectors(startPos, endPosition, eased);
        this.controls.target.lerpVectors(startTarget, endTarget, eased);
        this.controls.update();
        
        // Update loading bar progress
        this.updateLoadingBar(progress);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          this.hideLoadingBar();
          // Dispatch event for view change
          window.dispatchEvent(new CustomEvent('viewModeChanged', { detail: { mode: 'globe' } }));
        }
      };
      
      animate();
    }, 300);
  }
  
  getViewMode() {
    return this.inSolarSystemView ? 'solar-system' : this.inFeverMode ? 'earths-fever' : 'globe';
  }
  
  toggleViewMode() {
    if (this.inSolarSystemView) {
      this.transitionBackToGlobe();
    } else if (this.inFeverMode) {
      this.exitFeverMode();
    } else {
      // Load solar system if not already loaded
      if (!this.solarSystemLoaded) {
        this.loadSolarSystem().then(() => {
          this.transitionToSolarSystem();
        });
      } else {
        this.transitionToSolarSystem();
      }
    }
  }
  
  async toggleFeverMode() {
    if (this.inSolarSystemView) {
      await this.transitionBackToGlobe();
    }
    
    if (this.inFeverMode) {
      // Reinitialize fever mode instead of exiting
      return await this.reinitializeFeverMode();
    } else {
      return await this.enterFeverMode();
    }
  }
  
  async reinitializeFeverMode() {
    // Reset to beginning of simulation
    this.feverCurrentIndex = 0;
    this.feverAnimationTime = 0;
    this.feverPaused = false;
    this.feverReverse = false;
    this.feverTransitionProgress = 0;

    // Clear transient auto-mute (so user can resume sound if enabled). Do NOT override explicit user mute.
    this.feverAutoMuted = false;

    // Reset tipping triggers
    if (this.tippingTriggered) {
      Object.keys(this.tippingTriggered).forEach(boundary => {
        this.tippingTriggered[boundary].forward = false;
        this.tippingTriggered[boundary].reverse = false;
      });
    }
    
    // Reset to first texture
    if (this.earth.material.uniforms) {
      this.earth.material.uniforms.texture1.value = this.feverTextures[0];
      this.earth.material.uniforms.texture2.value = this.feverTextures[1];
      this.earth.material.uniforms.mixFactor.value = 0.0;
      this.earth.material.uniforms.atmosphereIntensity.value = this.getFeverLightingBrightness(0);
    }
    
    console.log('Fever mode reinitialized - starting from 1950, transient auto-mute cleared');
    return Promise.resolve();
  }
  
  createFeverYearOverlay() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 180px "Space Mono", monospace';
    ctx.fillStyle = '#88eeff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1950', canvas.width / 2, canvas.height / 2);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    
    const spriteMaterial = new THREE.SpriteMaterial({ 
      map: texture,
      transparent: true,
      opacity: 0.95
    });
    
    this.feverYearOverlay = new THREE.Sprite(spriteMaterial);
    
    // Scale to 0.33 of original size
    const FEVER_YEAR_SCALE = 0.33;
    this.feverYearOverlay.scale.set(0.8 * FEVER_YEAR_SCALE, 0.4 * FEVER_YEAR_SCALE, 1);
    
    this.feverYearOverlayRoot = new THREE.Group();
    this.feverYearOverlayRoot.add(this.feverYearOverlay);
    this.feverYearOverlayRoot.visible = false;
    
    console.log('[Fever Year] Overlay created at 0.33 scale');
  }
  
  getFeverLightingBrightness(progress = 0) {
    const clampedProgress = Math.max(0, Math.min(1, progress));
    return 1.02 - (clampedProgress * 0.08);
  }

  logFeverLightingBrightness(progress) {
    const bucket = Math.round(Math.max(0, Math.min(1, progress)) * (this.feverYears.length - 1));
    if (this.lastFeverBrightnessBucket === bucket) return;
    this.lastFeverBrightnessBucket = bucket;
    console.log(`[Fever Lighting] Brightness curve applied: ${this.getFeverLightingBrightness(progress).toFixed(2)} at progress ${progress.toFixed(2)}`);
  }
  getFeverYearColor(year) {
    const scenarioColor = this.getFeverScenarioMilestone(this.getFeverScenario(), year)?.color;
    if (scenarioColor) return scenarioColor;

    // Color progression based on climate state
    if (year <= 1975) {
      // 1950-1975: cool pale cyan to white-blue
      const t = (year - 1950) / 25;
      return this.lerpColor('#88eeff', '#ccf5ff', t);
    } else if (year <= 2000) {
      // 1975-2000: white-blue to soft yellow
      const t = (year - 1975) / 25;
      return this.lerpColor('#ccf5ff', '#ffffaa', t);
    } else if (year <= 2025) {
      // 2000-2025: soft yellow to warm amber
      const t = (year - 2000) / 25;
      return this.lerpColor('#ffffaa', '#ffcc66', t);
    } else if (year <= 2050) {
      // 2025-2050: warm amber to orange
      const t = (year - 2025) / 25;
      return this.lerpColor('#ffcc66', '#ff9944', t);
    } else if (year <= 2075) {
      // 2050-2075: orange to hot orange-red
      const t = (year - 2050) / 25;
      return this.lerpColor('#ff9944', '#ff5522', t);
    } else if (year <= 2100) {
      // 2075-2100: hot orange-red to red
      const t = (year - 2075) / 25;
      return this.lerpColor('#ff5522', '#ff0000', t);
    } else {
      // 2100+: red to deep red
      const t = Math.min((year - 2100) / 25, 1);
      return this.lerpColor('#ff0000', '#cc0000', t);
    }
  }
  
  lerpColor(color1, color2, t) {
    const c1 = parseInt(color1.slice(1), 16);
    const c2 = parseInt(color2.slice(1), 16);
    
    const r1 = (c1 >> 16) & 255;
    const g1 = (c1 >> 8) & 255;
    const b1 = c1 & 255;
    
    const r2 = (c2 >> 16) & 255;
    const g2 = (c2 >> 8) & 255;
    const b2 = c2 & 255;
    
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }
  
  updateFeverYearText(year) {
    if (!this.feverYearOverlay) return;
    
    const canvas = this.feverYearOverlay.material.map.image;
    const ctx = canvas.getContext('2d');
    const color = this.getFeverYearColor(year);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 180px "Space Mono", monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(year.toString(), canvas.width / 2, canvas.height / 2);
    
    this.feverYearOverlay.material.map.needsUpdate = true;
    
    console.log(`[Fever Year] Overlay color updated: ${year} -> ${color}`);
  }
  
  showFeverYearOverlay() {
    if (this.feverYearOverlayRoot && this.inFeverMode) {
      this.feverYearOverlayRoot.visible = true;
      console.log('[Fever Year] Overlay shown');
    }
  }
  
  hideFeverYearOverlay() {
    if (this.feverYearOverlayRoot) {
      this.feverYearOverlayRoot.visible = false;
      console.log('[Fever Year] Overlay hidden');
    }
  }
  
  async enterFeverMode() {
    const preferredQuality = this.getPreferredFeverLoopQuality();
    const needsReload = this.feverTextures.length === 0 || this.currentFeverQuality !== preferredQuality;
    
    if (needsReload) {
      this.showLoadingBar();
      const loaded = await this.loadFeverTextures(preferredQuality);
      this.hideLoadingBar();
      
      if (!loaded) {
        console.error('Failed to load fever textures');
        return Promise.reject('Failed to load fever textures');
      }
    }
    
    if (!this.tippingOverlay) {
      await this.loadTippingOverlay();
    }
    
    if (!this.amocOverlay) {
      await this.loadAMOCOverlay();
    }
    
    if (!this.feverYearOverlay) {
      this.createFeverYearOverlay();
    }
    
    this.inFeverMode = true;
    this.setBoundaryOverlayMode('glb');
    this.selectedBoundary = null;
    
    // Save pre-Fever camera state
    this.preFeverCameraPosition = this.camera.position.clone();
    this.preFeverCameraTarget = this.controls.target.clone();
    this.preFeverMinDistance = this.controls.minDistance;
    this.preFeverMaxDistance = this.controls.maxDistance;
    
    // Fever shader approximates the main light family; existing scene lights remain active for overlays.
    console.log('[Fever Lighting] Using main light family with shader ambient/key approximation');

    // Set Fever camera preset - wider framing to fit tipping overlay
    this.applyFeverCameraPreset();
    // Always start at 1950 (index 0)
    this.feverCurrentIndex = 0;
    this.feverAnimationTime = 0;
    this.feverSpeed = 2 / 3;
    this.feverScenario = 'objective';
    this.feverPaused = false;
    this.feverReverse = false;
    this.feverTransitionProgress = 0;
    
    // Create material with two textures for cross-fade - start with 1950 texture
    this.earth.material = new THREE.ShaderMaterial({
      uniforms: {
        texture1: { value: this.feverTextures[0] }, // 1950 texture
        texture2: { value: this.feverTextures[1] }, // 1975 texture
        mixFactor: { value: 0.0 },
        atmosphereIntensity: { value: this.getFeverLightingBrightness(0) }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D texture1;
        uniform sampler2D texture2;
        uniform float mixFactor;
        uniform float atmosphereIntensity;
        varying vec2 vUv;
        varying vec3 vNormal;

        void main() {
          vec4 color1 = texture2D(texture1, vUv);
          vec4 color2 = texture2D(texture2, vUv);
          vec4 baseColor = mix(color1, color2, mixFactor);

          vec3 normal = normalize(vNormal);
          vec3 lightDir = normalize(vec3(0.45, 0.35, 0.82));
          float keyLight = max(dot(normal, lightDir), 0.0);
          float ambient = 0.88;
          float shading = clamp(ambient + keyLight * 0.20, 0.90, 1.08);
          vec3 liftedColor = baseColor.rgb * shading * atmosphereIntensity;

          gl_FragColor = vec4(liftedColor, baseColor.a);
        }
      `
    });
    this.earth.material.needsUpdate = true;
    console.log('[Fever Lighting] Brightness curve applied: 1.02 -> 0.94');
    
    // Keep auto-rotate active
    this.options.autoRotate = true;
    
    // Show tipping overlay if enabled
    if (this.tippingOverlayRoot && this.tippingOverlayVisible) {
      this.tippingOverlayRoot.visible = true;
    }
    
    if (this.amocOverlayRoot) {
      this.amocOverlayRoot.visible = true;
      this.amocOverlayVisible = true;
      try {
        localStorage.setItem('euroearth_amoc_visible', 'true');
      } catch (err) {
        // ignore
      }
      console.log('[AMOC] Overlay enabled by default at Fever start');
      
      window.dispatchEvent(new CustomEvent('amocToggled', { detail: { visible: true, source: 'globe' } }));
    }
    
    // Sound defaults ON from constructor, but entering Fever should not undo an explicit user mute.
    if (this.feverSoundEnabled && window.detailPanel && window.detailPanel.audioContext) {
      const ctx = window.detailPanel.audioContext;
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          console.log('[Fever Sound] AudioContext resumed on Fever mode start');
        });
      }
    }
    
    console.log('[Fever Sound] Fever mode start:', this.feverSoundEnabled ? 'ON' : 'OFF');
    
    window.dispatchEvent(new CustomEvent('viewModeChanged', { detail: { mode: 'earths-fever' } }));
    console.log(`[Scene Swap] Main -> Fever completed without full texture rebuild (quality: ${preferredQuality})`);
    console.log('Entered Earth\'s Fever mode');
    
    return Promise.resolve();
  }
  
  applyFeverCameraPreset() {
    // Fever-specific camera framing to fit tipping overlay
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 8;
    
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    
    const smallScreen = window.matchMedia?.('(max-width: 768px)').matches;
    const targetPos = new THREE.Vector3(0, 0, smallScreen ? 4.15 : 3.5); // Wider framing
    const targetLookAt = new THREE.Vector3(0, 0, 0);
    
    const duration = 1200;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = this.easeInOutCubic(progress);
      
      this.camera.position.lerpVectors(startPos, targetPos, eased);
      this.controls.target.lerpVectors(startTarget, targetLookAt, eased);
      this.controls.update();
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  }
  
  exitFeverMode() {
    this.inFeverMode = false;
    this.feverCurrentIndex = 0;
    this.feverAnimationTime = 0;
    this.feverPaused = false;
    this.selectedBoundary = null;
    
    // Restore pre-Fever camera state
    if (this.preFeverCameraPosition && this.preFeverCameraTarget) {
      const startPos = this.camera.position.clone();
      const startTarget = this.controls.target.clone();
      
      const duration = 1000;
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = this.easeInOutCubic(progress);
        
        this.camera.position.lerpVectors(startPos, this.preFeverCameraPosition, eased);
        this.controls.target.lerpVectors(startTarget, this.preFeverCameraTarget, eased);
        this.controls.update();
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      
      animate();
    }
    
    // Restore pre-Fever zoom limits
    if (this.preFeverMinDistance && this.preFeverMaxDistance) {
      this.controls.minDistance = this.preFeverMinDistance;
      this.controls.maxDistance = this.preFeverMaxDistance;
    }
    
    // Hide tipping overlay
    if (this.tippingOverlayRoot) {
      this.tippingOverlayRoot.visible = false;
    }
    
    // Hide AMOC overlay
    if (this.amocOverlayRoot) {
      this.amocOverlayRoot.visible = false;
    }

    // Main/Space tabs must fully stop the Fever date counter overlay.
    this.hideFeverYearOverlay();
    
    // Reset atmosphere
    if (this.atmosphere && this.atmosphere.material.uniforms) {
      this.atmosphere.material.uniforms.stressLevel.value = 0.0;
    }
    
    // Remove fever lights
    if (this.feverSunLight) {
      this.scene.remove(this.feverSunLight);
      this.feverSunLight = null;
    }
    if (this.feverAmbientLight) {
      this.scene.remove(this.feverAmbientLight);
      this.feverAmbientLight = null;
    }
    
    // Restore original PBR material using helper
    const preferredQuality = this.detectPreferredQuality();
    this.earth.material = this.createMainEarthMaterial(preferredQuality);
    this.earth.material.needsUpdate = true;
    console.log(`[Scene Swap] Fever -> main completed without full texture rebuild (quality: ${preferredQuality})`);    
    // Dispatch event
    window.dispatchEvent(new CustomEvent('viewModeChanged', { detail: { mode: 'globe' } }));
    console.log('Exited Earth\'s Fever mode');
  }
  
  setFeverSpeed(speed) {
    const previousSpeed = this.feverSpeed;
    this.feverAnimationTime *= previousSpeed / speed;
    this.feverEndHold = 0;
    this.feverSpeed = speed;
  }
  
  pauseFeverLoop() {
    if (!this.inFeverMode) return;
    this.feverPaused = true;
    this._lastPausedState = true;
    console.log('[Fever Loop] Paused');
  }
  
  resumeFeverLoop() {
    if (!this.inFeverMode) return;
    this.feverPaused = false;
    this._lastPausedState = false;
    console.log('[Fever Loop] Resumed');
  }
  
  toggleFeverPause() {
    if (!this.inFeverMode) return false;
    const newState = !this.feverPaused;
    this.feverPaused = newState;
    this._lastPausedState = newState;
    console.log('[Fever Pause] Toggled:', this.feverPaused ? 'PAUSED' : 'PLAYING');
    
    window.dispatchEvent(new CustomEvent('feverPauseChanged', { 
      detail: { paused: this.feverPaused } 
    }));
    
    return this.feverPaused;
  }
  
  toggleFeverReverse() {
    if (!this.inFeverMode) return false;
    const newState = !this.feverReverse;
    this.feverReverse = newState;
    this._lastReverseState = newState;
    console.log('Fever reverse toggled:', this.feverReverse);
    
    // Dispatch event for UI updates
    window.dispatchEvent(new CustomEvent('feverReverseChanged', { 
      detail: { reversed: this.feverReverse } 
    }));
    
    return this.feverReverse;
  }
  
  seekToYear(targetYear) {
    if (!this.inFeverMode || !this.feverTextures.length) return;
    
    const yearIndex = this.feverYears.indexOf(targetYear);
    if (yearIndex === -1) return;
    
    // Calculate time for this year
    const baseDuration = 3.0;
    const duration = baseDuration / this.feverSpeed;
    this.feverEndHold = 0;
    this.feverAnimationTime = yearIndex * duration;
    this.feverCurrentIndex = yearIndex;
    
    // Immediately update textures to show this year
    const nextIndex = Math.min(yearIndex + 1, this.feverTextures.length - 1);
    if (this.earth.material.uniforms) {
      this.earth.material.uniforms.texture1.value = this.feverTextures[yearIndex];
      this.earth.material.uniforms.texture2.value = this.feverTextures[nextIndex];
      this.earth.material.uniforms.mixFactor.value = 0.0;
      
      // Update atmosphere intensity
      const globalProgress = yearIndex / (this.feverTextures.length - 1);
      const atmosphereIntensity = this.getFeverLightingBrightness(globalProgress);
      this.earth.material.uniforms.atmosphereIntensity.value = atmosphereIntensity;
      this.logFeverLightingBrightness(globalProgress);
    }
    
    // Immediately update tipping overlay to match
    const yearProgress = yearIndex / (this.feverTextures.length - 1);
    this.updateTippingOverlay(targetYear, targetYear, yearProgress);
    this.updateAMOCOverlay(targetYear, targetYear, yearProgress);
    this.updateFeverYearText(targetYear);
    window.dispatchEvent(new CustomEvent('feverYearChanged', {
      detail: { year: targetYear, milestoneYear: targetYear, progress: yearProgress }
    }));
    
    // Pause at this year
    this.feverPaused = true;

    console.log(`[Fever Seek] Year ${targetYear} - sound state unchanged`);
  }
  
  getFeverSoundEnabled() {
    return this.feverSoundEnabled;
  }

  isFeverAudioAllowed() {
    return this.feverSoundEnabled;
  }
  
  setFeverSoundEnabled(enabled) {
    this.feverSoundEnabled = !!enabled;
    
    try {
      localStorage.setItem('euroearth_fever_sound', this.feverSoundEnabled.toString());
    } catch (err) {
      console.warn('Unable to persist fever sound setting:', err);
    }

    console.log('[Fever Sound] User toggle:', this.feverSoundEnabled ? 'ON' : 'OFF');
    
    // Dispatch event for immediate UI feedback
    window.dispatchEvent(new CustomEvent('feverSoundChanged', { 
      detail: { enabled: this.feverSoundEnabled } 
    }));
  }

  getFeverVoiceEnabled() {
    return this.feverVoiceEnabled !== false;
  }
  
  setFeverVoiceEnabled(enabled) {
    this.feverVoiceEnabled = enabled;
    console.log('Fever voice:', enabled ? 'enabled' : 'disabled');
    // Stop current speech if disabling
    if (!enabled && window.ttsManager) {
      window.ttsManager.stop();
    }
  }
  
  isFeverPaused() {
    return this.feverPaused;
  }
  
  isFeverReversed() {
    return this.feverReverse || false;
  }
  
  setFeverScenario(scenario) {
    this.feverScenario = scenario;
    
    // Keep current year but recompute tipping state for new scenario
    const currentYear = this.getFeverCurrentYear();
    const yearProgress = this.getFeverProgress();
    
    console.log(`[Fever] Scenario changed to ${scenario}, staying at year ${currentYear}`);
    
    // Reset tipping triggers for new scenario
    if (this.tippingTriggered) {
      Object.keys(this.tippingTriggered).forEach(boundary => {
        this.tippingTriggered[boundary].forward = false;
        this.tippingTriggered[boundary].reverse = false;
      });
    }
    
    // Immediately update tipping overlay for current year with new scenario
    this.updateTippingOverlay(currentYear, this.feverYears[this.feverCurrentIndex], yearProgress);
    
    // Trigger event for UI updates
    window.dispatchEvent(new CustomEvent('feverScenarioChanged', { 
      detail: { scenario, year: currentYear } 
    }));
  }
  
  getFeverScenario() {
    return this.feverScenario || 'objective';
  }
  
  getFeverMilestoneYear() {
    return this.feverYears[this.feverCurrentIndex];
  }
  
  getFeverCurrentYear() {
    // Returns interpolated display year
    if (!this.inFeverMode || this.feverYears.length === 0) return this.feverYears[0];
    
    const segmentDuration = (3.0 / this.feverSpeed);
    const segmentIndex = this.feverAnimationTime >= (this.feverYears.length - 1) * segmentDuration ? this.feverYears.length - 1 : Math.floor(this.feverAnimationTime / segmentDuration);
    const localProgress = (this.feverAnimationTime % segmentDuration) / segmentDuration;
    const nextIndex = Math.min(segmentIndex + 1, this.feverYears.length - 1);
    
    const milestoneYear = this.feverYears[segmentIndex];
    const nextMilestoneYear = this.feverYears[nextIndex];
    return Math.round(milestoneYear + (nextMilestoneYear - milestoneYear) * localProgress);
  }
  
  getFeverProgress() {
    const intervalCount = this.feverYears.length - 1;
    const segmentDuration = 3.0 / this.feverSpeed;
    const totalDuration = segmentDuration * intervalCount;
    return this.feverAnimationTime / totalDuration;
  }
  
  setTippingOverlayVisible(visible) {
    if (visible) this.planetaryBoundariesOverlay?.setEnabled(false);
    this.tippingOverlayVisible = visible;
    if (this.tippingOverlayRoot) {
      this.tippingOverlayRoot.visible = visible && this.inFeverMode;
    }
    console.log(`[Tipping] Overlay visibility set to: ${visible}`);
  }
  
  getTippingOverlayVisible() {
    return this.tippingOverlayVisible;
  }

  getBoundaryOverlayMode() {
    return this.planetaryBoundariesOverlay?.enabled ? 'svg' : (this.tippingOverlayVisible ? 'glb' : 'off');
  }

  setBoundaryOverlayMode(mode) {
    if (!['off', 'glb', 'svg'].includes(mode)) return;
    if (mode !== 'off') this.lastBoundaryOverlayMode = mode;
    this.setTippingOverlayVisible(mode === 'glb');
    const svg = this.planetaryBoundariesOverlay;
    if (svg) {
      if (mode === 'svg') { svg.mode = 'fever'; svg.source.value = 'fever'; }
      svg.setEnabled(mode === 'svg');
    }
    window.dispatchEvent(new CustomEvent('boundaryOverlayChanged', { detail: { mode } }));
  }
  
  setAMOCOverlayVisible(visible) {
    this.amocOverlayVisible = visible;
    if (this.amocOverlayRoot) {
      this.amocOverlayRoot.visible = visible && this.inFeverMode;
    }
    try {
      localStorage.setItem('euroearth_amoc_visible', visible.toString());
    } catch (err) {
      // ignore
    }
    console.log(`[AMOC] Overlay ${visible ? 'shown' : 'hidden'}, syncing to layer panel`);
    
    // Sync UI state across both panels (include source to prevent loops)
    window.dispatchEvent(new CustomEvent('amocToggled', { detail: { visible, source: 'globe' } }));
  }
  
  getAMOCOverlayVisible() {
    return this.amocOverlayVisible;
  }
  
  getAMOCState() {
    return this.amocState;
  }
  
  updateAMOCOverlay(year, milestoneYear, progress) {
    if (!this.amocOverlay || !this.amocOverlayVisible) return;
    
    const scenario = this.getFeverScenario();
    
    // AMOC data model
    const amocData = {
      best: {
        1950: { flowStrength: 1.0, warmHeat: 0.0, coldStrength: 1.0, sinkStrength: 1.0, returnStrength: 1.0 },
        1975: { flowStrength: 0.98, warmHeat: 0.1, coldStrength: 0.95, sinkStrength: 0.95, returnStrength: 0.97 },
        2000: { flowStrength: 0.95, warmHeat: 0.2, coldStrength: 0.9, sinkStrength: 0.9, returnStrength: 0.93 },
        2025: { flowStrength: 0.9, warmHeat: 0.3, coldStrength: 0.85, sinkStrength: 0.8, returnStrength: 0.88 },
        2050: { flowStrength: 0.85, warmHeat: 0.4, coldStrength: 0.8, sinkStrength: 0.7, returnStrength: 0.83 },
        2075: { flowStrength: 0.8, warmHeat: 0.5, coldStrength: 0.75, sinkStrength: 0.6, returnStrength: 0.78 },
        2100: { flowStrength: 0.75, warmHeat: 0.6, coldStrength: 0.7, sinkStrength: 0.5, returnStrength: 0.73 },
        2125: { flowStrength: 0.7, warmHeat: 0.7, coldStrength: 0.65, sinkStrength: 0.4, returnStrength: 0.68 }
      },
      objective: {
        1950: { flowStrength: 1.0, warmHeat: 0.0, coldStrength: 1.0, sinkStrength: 1.0, returnStrength: 1.0 },
        1975: { flowStrength: 0.95, warmHeat: 0.15, coldStrength: 0.9, sinkStrength: 0.9, returnStrength: 0.93 },
        2000: { flowStrength: 0.88, warmHeat: 0.3, coldStrength: 0.8, sinkStrength: 0.75, returnStrength: 0.84 },
        2025: { flowStrength: 0.78, warmHeat: 0.5, coldStrength: 0.7, sinkStrength: 0.6, returnStrength: 0.74 },
        2050: { flowStrength: 0.65, warmHeat: 0.7, coldStrength: 0.55, sinkStrength: 0.4, returnStrength: 0.6 },
        2075: { flowStrength: 0.5, warmHeat: 0.85, coldStrength: 0.4, sinkStrength: 0.25, returnStrength: 0.45 },
        2100: { flowStrength: 0.35, warmHeat: 0.95, coldStrength: 0.25, sinkStrength: 0.15, returnStrength: 0.3 },
        2125: { flowStrength: 0.2, warmHeat: 1.0, coldStrength: 0.15, sinkStrength: 0.05, returnStrength: 0.18 }
      },
      high: {
        1950: { flowStrength: 1.0, warmHeat: 0.0, coldStrength: 1.0, sinkStrength: 1.0, returnStrength: 1.0 },
        1975: { flowStrength: 0.9, warmHeat: 0.25, coldStrength: 0.85, sinkStrength: 0.8, returnStrength: 0.88 },
        2000: { flowStrength: 0.75, warmHeat: 0.5, coldStrength: 0.65, sinkStrength: 0.55, returnStrength: 0.7 },
        2025: { flowStrength: 0.55, warmHeat: 0.75, coldStrength: 0.45, sinkStrength: 0.3, returnStrength: 0.5 },
        2050: { flowStrength: 0.35, warmHeat: 0.9, coldStrength: 0.25, sinkStrength: 0.15, returnStrength: 0.3 },
        2075: { flowStrength: 0.2, warmHeat: 1.0, coldStrength: 0.15, sinkStrength: 0.05, returnStrength: 0.18 },
        2100: { flowStrength: 0.1, warmHeat: 1.0, coldStrength: 0.08, sinkStrength: 0.02, returnStrength: 0.09 },
        2125: { flowStrength: 0.05, warmHeat: 1.0, coldStrength: 0.03, sinkStrength: 0.01, returnStrength: 0.04 }
      }
    };
    
    const milestones = [1950, 1975, 2000, 2025, 2050, 2075, 2100, 2125];
    
    let currentMilestoneIndex = 0;
    for (let i = 0; i < milestones.length - 1; i++) {
      if (year >= milestones[i] && year < milestones[i + 1]) {
        currentMilestoneIndex = i;
        break;
      }
      if (year >= milestones[milestones.length - 1]) {
        currentMilestoneIndex = milestones.length - 2;
        break;
      }
    }
    
    const milestone1 = milestones[currentMilestoneIndex];
    const milestone2 = milestones[currentMilestoneIndex + 1];
    const milestoneProgress = (year - milestone1) / (milestone2 - milestone1);
    
    const data1 = amocData[scenario][milestone1];
    const data2 = amocData[scenario][milestone2];
    
    const interpolate = (a, b, t) => a + (b - a) * t;
    
    const currentState = {
      flowStrength: interpolate(data1.flowStrength, data2.flowStrength, milestoneProgress),
      warmHeat: interpolate(data1.warmHeat, data2.warmHeat, milestoneProgress),
      coldStrength: interpolate(data1.coldStrength, data2.coldStrength, milestoneProgress),
      sinkStrength: interpolate(data1.sinkStrength, data2.sinkStrength, milestoneProgress),
      returnStrength: interpolate(data1.returnStrength, data2.returnStrength, milestoneProgress)
    };
    
    this.amocState = currentState;
    
    // Update warm branch
    let warmBranchColor = null;
    if (this.amocBranches.warm_branch) {
      this.amocBranches.warm_branch.forEach(mesh => {
        if (!mesh.material) return;
        mesh.material.opacity = currentState.flowStrength * 0.8;
        const heatColor = new THREE.Color().lerpColors(
          new THREE.Color(0x0088ff),
          new THREE.Color(0xff4400),
          currentState.warmHeat
        );
        warmBranchColor = heatColor;
        mesh.material.color = heatColor;
        if (mesh.material.emissive) {
          mesh.material.emissive = heatColor;
          mesh.material.emissiveIntensity = 0.2 + currentState.warmHeat * 0.4;
        }
        mesh.scale.setScalar(0.5 + currentState.flowStrength * 0.5);
      });
    }
    
    // Update cold branch
    let coldBranchColor = null;
    if (this.amocBranches.cold_branch) {
      this.amocBranches.cold_branch.forEach(mesh => {
        if (!mesh.material) return;
        mesh.material.opacity = currentState.coldStrength * 0.7;
        const coldColor = new THREE.Color().lerpColors(
          new THREE.Color(0x004488),
          new THREE.Color(0x001122),
          1 - currentState.coldStrength
        );
        coldBranchColor = coldColor;
        mesh.material.color = coldColor;
        mesh.scale.setScalar(0.5 + currentState.coldStrength * 0.5);
      });
    }
    
    // Update north sink
    if (this.amocBranches.north_sink) {
      this.amocBranches.north_sink.forEach(mesh => {
        if (!mesh.material) return;
        mesh.material.opacity = currentState.sinkStrength * 0.8;
        mesh.scale.setScalar(0.5 + currentState.sinkStrength * 0.5);
      });
    }
    
    // Update south return
    if (this.amocBranches.south_return) {
      this.amocBranches.south_return.forEach(mesh => {
        if (!mesh.material) return;
        mesh.material.opacity = currentState.returnStrength * 0.7;
        mesh.scale.setScalar(0.5 + currentState.returnStrength * 0.5);
      });
    }
    
    // Sync AMOC labels to match branch colors/emissive
    if (this.amocLabelsByBranch) {
      // Warm branch labels
      if (warmBranchColor && this.amocLabelsByBranch.warm_branch) {
        this.amocLabelsByBranch.warm_branch.forEach(label => {
          if (!label.material) return;
          label.material.color.copy(warmBranchColor);
          label.material.opacity = Math.max(0.85, currentState.flowStrength);
          if (!label.material.emissive) label.material.emissive = new THREE.Color();
          label.material.emissive.copy(warmBranchColor);
          label.material.emissiveIntensity = 0.3 + currentState.warmHeat * 0.5;
          label.material.needsUpdate = true;
        });
      }
      
      // Cold branch labels
      if (coldBranchColor && this.amocLabelsByBranch.cold_branch) {
        this.amocLabelsByBranch.cold_branch.forEach(label => {
          if (!label.material) return;
          label.material.color.copy(coldBranchColor);
          label.material.opacity = Math.max(0.85, currentState.coldStrength);
          if (!label.material.emissive) label.material.emissive = new THREE.Color();
          label.material.emissive.copy(coldBranchColor);
          label.material.emissiveIntensity = 0.2 + (1 - currentState.coldStrength) * 0.3;
          label.material.needsUpdate = true;
        });
      }
      
      // North sink labels
      if (this.amocLabelsByBranch.north_sink) {
        this.amocLabelsByBranch.north_sink.forEach(label => {
          if (!label.material) return;
          const sinkColor = new THREE.Color(0x0088ff);
          label.material.color.copy(sinkColor);
          label.material.opacity = Math.max(0.85, currentState.sinkStrength);
          if (!label.material.emissive) label.material.emissive = new THREE.Color();
          label.material.emissive.copy(sinkColor);
          label.material.emissiveIntensity = 0.25 + currentState.sinkStrength * 0.35;
          label.material.needsUpdate = true;
        });
      }
      
      // South return labels
      if (this.amocLabelsByBranch.south_return) {
        this.amocLabelsByBranch.south_return.forEach(label => {
          if (!label.material) return;
          const returnColor = new THREE.Color(0x004488);
          label.material.color.copy(returnColor);
          label.material.opacity = Math.max(0.85, currentState.returnStrength);
          if (!label.material.emissive) label.material.emissive = new THREE.Color();
          label.material.emissive.copy(returnColor);
          label.material.emissiveIntensity = 0.2 + currentState.returnStrength * 0.3;
          label.material.needsUpdate = true;
        });
      }
    }
  }
  
  updateTippingOverlay(year, milestoneYear, progress) {
    if (!this.tippingOverlay || !this.tippingOverlayVisible) return;
    
    // Milestone years matching Fever textures exactly
    const milestones = [1950, 1975, 2000, 2025, 2050, 2075, 2100, 2125];
    
    const scenario = this.getFeverScenario();
    const isReversing = this.isFeverReversed();
    
    // Derive milestone data from canonical TIPPING_BOUNDARIES
    const boundaryMilestones = {};
    Object.keys(TIPPING_BOUNDARIES).forEach(boundaryKey => {
      const boundary = TIPPING_BOUNDARIES[boundaryKey];
      if (!boundary.scenarios || !boundary.scenarios[scenario]) {
        console.warn(`[Tipping] Missing scenario ${scenario} for boundary ${boundaryKey}`);
        return;
      }
      const scenarioData = boundary.scenarios[scenario];
      boundaryMilestones[boundaryKey] = milestones.map(year => scenarioData[year]?.progress ?? 0);
    });
    
    // Find which milestone range we're in
    let currentMilestoneIndex = 0;
    for (let i = 0; i < milestones.length - 1; i++) {
      if (year >= milestones[i] && year < milestones[i + 1]) {
        currentMilestoneIndex = i;
        break;
      }
      if (year >= milestones[milestones.length - 1]) {
        currentMilestoneIndex = milestones.length - 2;
        break;
      }
    }
    
    const milestone1 = milestones[currentMilestoneIndex];
    const milestone2 = milestones[currentMilestoneIndex + 1];
    const milestoneProgress = (year - milestone1) / (milestone2 - milestone1);
    
    // Log only on milestone or scenario change
    const stateChanged = !this.lastLoggedMilestone || 
                        this.lastLoggedMilestone !== milestone1 || 
                        this.lastLoggedScenario !== scenario;
    if (stateChanged) {
      console.log(`[Tipping] Milestone: ${milestone1} -> ${milestone2}, Scenario: ${scenario}`);
      this.lastLoggedMilestone = milestone1;
      this.lastLoggedScenario = scenario;
    }
    
    let totalStress = 0;
    let boundaryCount = 0;
    
    Object.keys(boundaryMilestones).forEach(boundary => {
      const milestoneValues = boundaryMilestones[boundary];
      const segments = this.tippingSegments[boundary];
      const label = this.tippingLabels[boundary];
      
      if (!segments || segments.length === 0) {
        if (!this.loggedMissingBoundaries) this.loggedMissingBoundaries = {};
        if (!this.loggedMissingBoundaries[boundary]) {
          console.warn(`[Tipping] No segments for boundary: ${boundary}`);
          this.loggedMissingBoundaries[boundary] = true;
        }
        return;
      }
      
      // Interpolate between milestone values
      const value1 = milestoneValues[currentMilestoneIndex];
      const value2 = milestoneValues[currentMilestoneIndex + 1];
      const boundaryProgress = value1 + (value2 - value1) * milestoneProgress;
      
      totalStress += boundaryProgress;
      boundaryCount++;
      
      // Check for tipping threshold crossing
      const direction = isReversing ? 'reverse' : 'forward';
      const wasTriggered = this.tippingTriggered[boundary]?.[direction];
      const nowAtThreshold = boundaryProgress >= 1.0;
      
      if (!wasTriggered && nowAtThreshold && !isReversing) {
        this.emitTippingWarning(boundary, year, scenario);
        if (this.tippingTriggered[boundary]) {
          this.tippingTriggered[boundary].forward = true;
        }
        console.log(`[Tipping] Threshold crossed: ${boundary} at year ${year} (${scenario})`);
      } else if (wasTriggered && !nowAtThreshold && isReversing) {
        if (this.tippingTriggered[boundary]) {
          this.tippingTriggered[boundary].reverse = false;
        }
      }
      
      // Calculate segment activation
      const activeCount = Math.floor(boundaryProgress * segments.length);
      const partialProgress = (boundaryProgress * segments.length) % 1;
      
      segments.forEach((seg, i) => {
        if (!seg.material) return;
        
        if (i < activeCount) {
          seg.material.opacity = 1.0;
          const color = this.getBoundaryColor(boundaryProgress);
          seg.material.color = color;
          if (seg.material.emissive) {
            seg.material.emissive = color;
            seg.material.emissiveIntensity = 0.3 + boundaryProgress * 0.4;
          }
        } else if (i === activeCount) {
          seg.material.opacity = partialProgress;
          const color = this.getBoundaryColor(boundaryProgress);
          seg.material.color = color;
          if (seg.material.emissive) {
            seg.material.emissive = color;
            seg.material.emissiveIntensity = 0.2 * partialProgress;
          }
        } else {
          seg.material.opacity = 0;
        }
      });
      
      // Update labels
      if (label && label.material) {
        const labelColor = this.getBoundaryColor(boundaryProgress);
        label.material.color.copy(labelColor);
        
        if (!label.material.emissive) {
          label.material.emissive = new THREE.Color();
        }
        
        if (boundaryProgress >= 1.0) {
          label.material.emissive.setHex(0xff0000);
          label.material.emissiveIntensity = 0.8;
        } else if (boundaryProgress >= 0.75) {
          label.material.emissive.setHex(0xff8800);
          label.material.emissiveIntensity = 0.4;
        } else if (boundaryProgress >= 0.5) {
          label.material.emissive.setHex(0xffff00);
          label.material.emissiveIntensity = 0.2;
        } else {
          label.material.emissive.setHex(0x00ffcc);
          label.material.emissiveIntensity = 0.1;
        }
        
        label.material.needsUpdate = true;
      }
    });
    
    if (boundaryCount > 0) {
      const avgStress = totalStress / boundaryCount;
      this.updateFeverAtmosphere(avgStress);
    }
  }
  
  emitTippingWarning(boundary, year, scenario) {
    // Emit monitoring-style warning instead of topic creation
    const boundaryTitles = {
      'climate_change': 'Climate Change',
      'novel_entities': 'Novel Entities',
      'stratospheric_ozone_depletion': 'Ozone Depletion',
      'atmospheric_aerosol_loading': 'Aerosol Loading',
      'ocean_acidification': 'Ocean Acidification',
      'biogeochemical_flows': 'Biogeochemical Flows',
      'freshwater_change': 'Freshwater Change',
      'land_system_change': 'Land System Change',
      'biosphere_integrity': 'Biosphere Integrity'
    };
    
    const warningText = `WARNING: ${boundaryTitles[boundary]} tipping threshold reached`;
    
    // Dispatch event for monitoring UI to display
    window.dispatchEvent(new CustomEvent('tippingThresholdCrossed', { 
      detail: { 
        boundary,
        year,
        scenario,
        warningText
      } 
    }));
  }
  
  triggerTippingTopic(boundary, year, scenario) {
    console.log(`[Tipping] Threshold crossed: ${boundary} at year ${year} (${scenario} scenario)`);
    
    // Create or dispatch tipping point event
    const boundaryTitles = {
      'climate_change': 'Climate Change Tipping Point',
      'novel_entities': 'Novel Entities Tipping Point',
      'stratospheric_ozone_depletion': 'Ozone Depletion Tipping Point',
      'atmospheric_aerosol_loading': 'Aerosol Loading Tipping Point',
      'ocean_acidification': 'Ocean Acidification Tipping Point',
      'biogeochemical_flows': 'Biogeochemical Flows Tipping Point',
      'freshwater_change': 'Freshwater Change Tipping Point',
      'land_system_change': 'Land System Change Tipping Point',
      'biosphere_integrity': 'Biosphere Integrity Tipping Point'
    };
    
    const topic = {
      id: `tipping_${boundary}_${scenario}`,
      year: year,
      title: boundaryTitles[boundary] || `${boundary} Tipping Point`,
      category: 'earths-fever',
      date: new Date().toISOString().split('T')[0],
      country: 'Global',
      region: 'Worldwide',
      lat: 0,
      lon: 0,
      summary: `The ${boundary.replace(/_/g, ' ')} planetary boundary has reached its tipping threshold under the ${scenario} scenario.`,
      source: 'Earth\'s Fever Tipping Point System',
      insight: `This tipping point marks a critical threshold where feedback loops may accelerate beyond human control. Immediate action is needed.`,
      level: 'critical',
      scenario: scenario,
      isFeverWarning: true,
      ttsText: `${boundaryTitles[boundary]} reached at year ${year}`
    };
    
    // Dispatch event to create/show topic
    window.dispatchEvent(new CustomEvent('feverWarningCreated', { 
      detail: { warning: topic } 
    }));
  }
  
  getBoundaryColor(progress) {
    // Stronger Fever palette: green/cyan/white -> yellow/orange -> strong red
    if (progress < 0.2) {
      // Safe zone: green to cyan
      return new THREE.Color().lerpColors(
        new THREE.Color(0x00ff88), // Green
        new THREE.Color(0x00ffcc), // Cyan
        progress * 5
      );
    } else if (progress < 0.4) {
      // Low stress: cyan to white
      return new THREE.Color().lerpColors(
        new THREE.Color(0x00ffcc), // Cyan
        new THREE.Color(0xffffff), // White
        (progress - 0.2) * 5
      );
    } else if (progress < 0.6) {
      // Rising stress: white to yellow
      return new THREE.Color().lerpColors(
        new THREE.Color(0xffffff), // White
        new THREE.Color(0xffff00), // Yellow
        (progress - 0.4) * 5
      );
    } else if (progress < 0.8) {
      // Mid stress: yellow to orange
      return new THREE.Color().lerpColors(
        new THREE.Color(0xffff00), // Yellow
        new THREE.Color(0xff8800), // Orange
        (progress - 0.6) * 5
      );
    } else {
      // Tipping zone: orange to strong red
      return new THREE.Color().lerpColors(
        new THREE.Color(0xff8800), // Orange
        new THREE.Color(0xff0000), // Strong red
        (progress - 0.8) * 5
      );
    }
  }
  
  updateFeverAtmosphere(stress) {
    if (this.atmosphere && this.atmosphere.material.uniforms) {
      this.atmosphere.material.uniforms.stressLevel.value = Math.min(stress, 1.0);
    }
  }
  
  showLoadingBar() {
    if (!this.loadingBar) {
      this.loadingBar = document.createElement('div');
      this.loadingBar.className = 'globe-loading-bar';
      this.loadingBar.innerHTML = `
        <div class="loading-bar-container">
          <div class="loading-bar-fill"></div>
          <div class="loading-bar-text">Loading Globe...</div>
        </div>
      `;
      document.body.appendChild(this.loadingBar);
    }
    this.loadingBar.style.display = 'block';
  }
  
  updateLoadingBar(progress) {
    if (this.loadingBar) {
      const fill = this.loadingBar.querySelector('.loading-bar-fill');
      if (fill) {
        fill.style.width = (progress * 100) + '%';
      }
    }
  }
  
  hideLoadingBar() {
    if (this.loadingBar) {
      this.loadingBar.style.display = 'none';
    }
  }

  onMouseDoubleClick(event) {
    // Disable double-clicks in fever mode
    if (this.inFeverMode) return;
    
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Check if double-clicked on Earth
    const earthIntersects = this.raycaster.intersectObject(this.earth, false);
    if (earthIntersects.length > 0 && this.globeClickCallback) {
      // Only use the first intersection that's facing the camera (front face)
      const validIntersect = earthIntersects.find(intersect => {
        const normal = intersect.face.normal.clone();
        const worldNormal = normal.transformDirection(this.earth.matrixWorld);
        const cameraDirection = new THREE.Vector3()
          .subVectors(intersect.point, this.camera.position)
          .normalize();
        // If dot product is negative, surface is facing camera
        return worldNormal.dot(cameraDirection) < 0;
      });
      
      if (validIntersect) {
        // Transform intersection point from world space to Earth's local space
        const localPoint = validIntersect.point.clone();
        localPoint.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.earth.rotation.y);
        const latLon = this.vector3ToLatLon(localPoint);
        this.globeClickCallback(latLon);
      }
    }
  }

  onWindowResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  syncAnimationVisibility() {
    if (this.destroyed || document.hidden || this.container.classList.contains('regional-map-active')) {
      if (this.animationFrame != null) cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
      this.lastRotationFrame = null;
      this.dismissTopicTooltip();
    } else if (this.animationFrame == null) this.animate();
  }

  animate() {
    this.animationFrame = null;
    // Regional and hidden tabs do not schedule a background 3D render loop.
    if (this.destroyed || document.hidden || this.container.classList.contains('regional-map-active')) {
      this.lastRotationFrame = null;
      return;
    }
    this.animationFrame = requestAnimationFrame(() => this.animate());

    const rotationNow = performance.now();
    const rotationDelta = this.lastRotationFrame == null ? 1 / 60 : Math.min((rotationNow - this.lastRotationFrame) / 1000, 0.1);
    this.lastRotationFrame = rotationNow;
    if (this.options.autoRotate && !this.isFocused && !this.inSolarSystemView) {
      this.earth.rotation.y += 0.06 * (this.options.rotationSpeed ?? 1) * rotationDelta;
    }

    const time = Date.now() * 0.001;
    const delta = 0.016;
    
    if (this.inFeverMode) {
      if (!this.feverOverlayAnchor) {
        this.feverOverlayAnchor = new THREE.Group();
        this.scene.add(this.feverOverlayAnchor);
        console.log('[Fever Overlay] Shared anchor created');
      }
      
      this.feverOverlayAnchor.quaternion.copy(this.camera.quaternion);
      const cameraToEarth = new THREE.Vector3().subVectors(this.earth.position, this.camera.position).normalize();
      const offsetDistance = 1.15;
      this.feverOverlayAnchor.position.copy(this.earth.position).add(cameraToEarth.multiplyScalar(-offsetDistance));
      
      if (this.tippingOverlayRoot && this.tippingOverlayRoot.parent !== this.feverOverlayAnchor) {
        this.scene.remove(this.tippingOverlayRoot);
        this.feverOverlayAnchor.add(this.tippingOverlayRoot);
        this.tippingOverlayRoot.position.set(0, 0.03, 0);
        console.log('[Fever Overlay] Tipping parented to shared anchor');
      }
      
      if (this.amocOverlayRoot && this.amocOverlayRoot.parent !== this.feverOverlayAnchor) {
        this.scene.remove(this.amocOverlayRoot);
        this.feverOverlayAnchor.add(this.amocOverlayRoot);
        this.amocOverlayRoot.position.set(0, 0, 0.01);
        console.log('[Fever Overlay] AMOC parented to shared anchor');
      }
      
      if (this.feverYearOverlayRoot && this.feverYearOverlayRoot.parent !== this.feverOverlayAnchor) {
        this.scene.remove(this.feverYearOverlayRoot);
        this.feverOverlayAnchor.add(this.feverYearOverlayRoot);
        this.feverYearOverlayRoot.position.set(0, 0, 0.02);
        console.log('[Fever Overlay] Year parented to shared anchor');
      }
    }
    
    // Update Earth's Fever animation
    if (this.inFeverMode && this.feverTextures.length > 0 && !this.feverPaused) {
      // Apply reverse direction
      const direction = this.feverReverse ? -1 : 1;
      this.feverAnimationTime += delta * this.feverSpeed * direction;
      
      // Compute timeline parameters
      const baseDuration = 3.0; // seconds per segment at speed 1.0
      const segmentDuration = baseDuration / this.feverSpeed;
      const intervalCount = this.feverYears.length - 1; // 7 intervals
      const totalTimelineDuration = segmentDuration * intervalCount;
      // Give the final milestone its own reading time without advancing beyond 100%.
      if (this.feverReverse || this.feverAnimationTime < totalTimelineDuration) {
        this.feverEndHold = 0;
      }

      if (!this.feverReverse && this.feverAnimationTime >= totalTimelineDuration) {
        this.feverEndHold = (this.feverEndHold || 0) + delta;
        this.feverAnimationTime = totalTimelineDuration;
      }

      // Clamp and loop
      if (this.feverAnimationTime < 0) {
        this.feverAnimationTime = 0;
        this.feverReverse = false;
      } else if (this.feverAnimationTime >= totalTimelineDuration &&
                 this.feverEndHold >= segmentDuration / this.feverSpeed) {
        this.feverEndHold = 0;
        // Loop finished -> reset to baseline 2025 (index 3)
        const baselineIndex = 3;
        this.feverAnimationTime = baselineIndex * segmentDuration;
        this.feverCurrentIndex = -1; // Refresh textures on restart.
        
        if (this.tippingTriggered) {
          Object.keys(this.tippingTriggered).forEach(boundary => {
            this.tippingTriggered[boundary].forward = false;
          });
        }
        
        console.log(`[Fever Loop] Baseline reset -> 2025 (index ${baselineIndex})`);
      }
      
      // Determine current segment
      const segmentIndex = this.feverAnimationTime >= (this.feverYears.length - 1) * segmentDuration ? this.feverYears.length - 1 : Math.floor(this.feverAnimationTime / segmentDuration);
      const nextSegmentIndex = Math.min(segmentIndex + 1, this.feverYears.length - 1);
      const localProgress = (this.feverAnimationTime % segmentDuration) / segmentDuration;
      
      const transitionDuration = 0.5;
      const mixFactor = Math.min(localProgress / (transitionDuration / segmentDuration), 1.0);
      
      // Update textures if segment changed
      if (segmentIndex !== this.feverCurrentIndex) {
        this.feverCurrentIndex = segmentIndex;
        if (this.earth.material.uniforms) {
          this.earth.material.uniforms.texture1.value = this.feverTextures[segmentIndex];
          this.earth.material.uniforms.texture2.value = this.feverTextures[nextSegmentIndex];
        }
      }
      
      // Interpolate year within segment
      const milestoneYear = this.feverYears[segmentIndex];
      const nextMilestoneYear = this.feverYears[nextSegmentIndex];
      const interpolatedYear = Math.round(milestoneYear + (nextMilestoneYear - milestoneYear) * localProgress);
      
      // Timeline progress
      const timelineProgress = this.feverAnimationTime / totalTimelineDuration;
      
      // Update overlays
      this.updateTippingOverlay(interpolatedYear, milestoneYear, timelineProgress);
      this.updateAMOCOverlay(interpolatedYear, milestoneYear, timelineProgress);
      
      this.updateFeverYearText(interpolatedYear);
      
      window.dispatchEvent(new CustomEvent('feverYearChanged', { 
        detail: { 
          year: interpolatedYear,
          milestoneYear: milestoneYear,
          progress: timelineProgress
        } 
      }));
      
      // Update shader
      if (this.earth.material.uniforms) {
        this.earth.material.uniforms.mixFactor.value = mixFactor;
        const atmosphereIntensity = this.getFeverLightingBrightness(timelineProgress);
        this.earth.material.uniforms.atmosphereIntensity.value = atmosphereIntensity;
        this.logFeverLightingBrightness(timelineProgress);
      }
      
      // Heartbeat pulse effect - accelerates with progress
      const progress = this.feverCurrentIndex / (this.feverTextures.length - 1);
      const heartbeatSpeed = 1.0 + progress * 3.0; // Speed increases from 1x to 4x
      const pulse = Math.sin(time * heartbeatSpeed * 2) * 0.02 + 1.0;
      this.earth.scale.setScalar(pulse);
    } else if (this.earth.scale.x !== 1.0 && !this.inFeverMode) {
      // Reset scale when not in fever mode
      this.earth.scale.setScalar(1.0);
    }
    
    // Update solar system animations. The GLB already compresses orbital time;
    // keep full Space mode lively, then slow down only when inspecting a planet.
    this.janusLayer.update(delta);
    if (this.solarSystemMixer && this.inSolarSystemView) {
      const speed = this.isPlanetFocused ? 0.12 : 0.35;
      this.solarSystemMixer.update(delta * speed);
      this.solarOrbitModels?.update(this.solarSystemMixer.time);
    }

    if (this.earthObservationSatellitePivots?.length) {
      this.earthObservationSatellitePivots.forEach((pivot) => {
        pivot.rotation.z += (pivot.userData.satelliteOrbitSpeed || 0.1) * delta;
      });
    }
    
    // Keep focused planet centered if one is selected - update every frame to follow planet movement
    if (this.focusedPlanet && this.focusedPlanetOffset && this.inSolarSystemView && !this.planetFocusTransitionId) {
      // Recompute planet center every frame (handles animation)
      const planetCenter = this.getPlanetCenter(this.focusedPlanet);
      const planetTarget = this.getPlanetFocusTarget(planetCenter, this.focusedPlanetSize || 1);
      
      // Update controls target to planet center
      this.controls.target.copy(planetTarget);
      
      // Move camera to maintain stable offset from planet center
      this.camera.position.copy(planetCenter).add(this.focusedPlanetOffset);
    }
    
    if (!this.inSolarSystemView) {
      this.markers.forEach(marker => {
        if (!marker.visible) return;
        if (marker.userData.isTropicalCyclone && animateCycloneMarker(marker,time,this.cycloneMotionPreference?.matches)) return;
        if(marker.userData.atlanticStormSymbol){
          marker.userData.atlanticStormSymbol.rotation.z = this.cycloneMotionPreference?.matches ? 0 : time * .11;
          return;
        }

        const glow = marker.userData.glow;
        const phase = marker.userData.pulsePhase || 0;
        const isCurrentTopic = marker.userData.isCurrentTopic
          || (this.currentTopicMarkerId && String(marker.userData.id || '') === String(this.currentTopicMarkerId));

        if (isCurrentTopic) {
          const flash = Math.sin(time * 8 + phase) * 0.5 + 0.5;
          marker.scale.setScalar(1.06 + flash * 0.14);
          marker.material.opacity = Math.min(1, (marker.userData.visualBaseOpacity || 0.85) + 0.06);

          if (glow) {
            glow.scale.setScalar(1.12 + flash * 0.92);
            glow.material.opacity = 0.24 + flash * 0.22;
          }
        } else {
          marker.scale.setScalar(1);
          marker.material.opacity = marker.userData.visualBaseOpacity || marker.material.opacity;
          if (glow) {
            const pulse = Math.sin(time * 2 + phase) * 0.25 + 1.0;
            glow.scale.setScalar(pulse);
            glow.material.opacity = marker.userData.glowBaseOpacity ?? glow.material.opacity;
          }
        }
      });
      
      // Animate location marker if present
      if (this.locationMarker && this.locationMarker.children[0]) {
        const pulse = Math.sin(time * 3) * 0.3 + 0.7;
        this.locationMarker.children[0].scale.setScalar(pulse);
      }

      if (this.cloudLayer && this.cloudLayer.visible) {
        this.cloudLayer.rotation.y += this.cloudLayer.userData.rotationSpeed || 0.00012;
      }
    }

    this.controls.update();
    this.updateCurrentTopicTooltipPosition();
    
    // After controls update, recalculate offset if user interacted (zoom/rotate)
    if (this.focusedPlanet && this.focusedPlanetOffset && this.inSolarSystemView && !this.planetFocusTransitionId) {
      const planetCenter = this.getPlanetCenter(this.focusedPlanet);
      // Update offset based on where camera ended up after controls.update()
      // This captures user zoom/rotation while maintaining planet tracking
      this.focusedPlanetOffset.copy(this.camera.position).sub(planetCenter);
    }
    
    this.planetaryBoundariesOverlay?.update();
    this.renderer.render(this.scene, this.camera);
  }

  handleFeverModeClick(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    if (!this.tippingOverlayRoot || !this.tippingOverlayVisible) return false;
    
    // Check for label or segment clicks
    const intersects = this.raycaster.intersectObjects(this.tippingOverlayRoot.children, true);
    
    if (intersects.length > 0) {
      const clicked = intersects[0].object;
      const boundaryKey = this.resolveBoundaryFromMesh(clicked);
      
      if (boundaryKey) {
        // Track click timing for single vs double click
        const now = Date.now();
        const isDoubleClick = this.lastBoundaryClickTime && 
                             this.lastBoundaryClickKey === boundaryKey &&
                             (now - this.lastBoundaryClickTime) < 300;
        
        if (isDoubleClick) {
          // Double click - open detail
          window.dispatchEvent(new CustomEvent('boundaryDoubleClick', {
            detail: { boundary: boundaryKey }
          }));
          this.lastBoundaryClickTime = null;
          this.lastBoundaryClickKey = null;
        } else {
          // Single click - select and highlight
          this.selectBoundary(boundaryKey);
          this.lastBoundaryClickTime = now;
          this.lastBoundaryClickKey = boundaryKey;
        }
        return true; // Tipping object was clicked
      }
    }
    
    return false; // No tipping object clicked
  }
  
  resolveBoundaryFromMesh(mesh) {
    // Walk up hierarchy to find boundary name
    let current = mesh;
    while (current) {
      if (current.name) {
        if (current.name.startsWith('SEG_') || current.name.startsWith('LBL_')) {
          return this.normalizeBoundaryKey(current.name.replace(/^(SEG_|LBL_)/, ''));
        }
      }
      current = current.parent;
      if (current === this.tippingOverlayRoot) break;
    }
    return null;
  }
  
  selectBoundary(boundaryKey) {
    this.selectedBoundary = boundaryKey;
    
    // Highlight selected boundary
    this.highlightBoundary(boundaryKey);
    
    console.log(`[Tipping] Selected boundary: ${boundaryKey}`);
    
    // Dispatch event for UI sync
    window.dispatchEvent(new CustomEvent('boundarySelected', {
      detail: { boundary: boundaryKey }
    }));
  }
  
  highlightBoundary(boundaryKey) {
    const NORMAL_INTENSITY = 0.3;
    const SELECTED_INTENSITY = 1.2;
    const DIM_INTENSITY = 0.1;
    
    // Reset all boundaries to normal or dim using absolute values
    Object.keys(this.tippingSegments).forEach(key => {
      const segments = this.tippingSegments[key];
      const intensity = (boundaryKey && key !== boundaryKey) ? DIM_INTENSITY : NORMAL_INTENSITY;
      segments.forEach(seg => {
        if (seg.material && seg.material.emissiveIntensity !== undefined) {
          seg.material.emissiveIntensity = intensity;
        }
      });
    });
    
    Object.keys(this.tippingLabels).forEach(key => {
      const label = this.tippingLabels[key];
      const intensity = (boundaryKey && key !== boundaryKey) ? DIM_INTENSITY : NORMAL_INTENSITY;
      if (label && label.material && label.material.emissiveIntensity !== undefined) {
        label.material.emissiveIntensity = intensity;
      }
    });
    
    // Highlight selected with absolute value
    if (boundaryKey) {
      const selectedSegments = this.tippingSegments[boundaryKey];
      if (selectedSegments) {
        selectedSegments.forEach(seg => {
          if (seg.material && seg.material.emissiveIntensity !== undefined) {
            seg.material.emissiveIntensity = SELECTED_INTENSITY;
          }
        });
      }
      
      const selectedLabel = this.tippingLabels[boundaryKey];
      if (selectedLabel && selectedLabel.material && selectedLabel.material.emissiveIntensity !== undefined) {
        selectedLabel.material.emissiveIntensity = SELECTED_INTENSITY;
      }
    }
  }
  
  getSelectedBoundary() {
    return this.selectedBoundary;
  }
  
  clearBoundarySelection() {
    if (this.selectedBoundary) {
      console.log(`[Tipping] Cleared boundary selection: ${this.selectedBoundary}`);
    }
    this.selectedBoundary = null;
    const NORMAL_INTENSITY = 0.3;
    
    // Reset all to normal intensity using absolute values
    Object.keys(this.tippingSegments).forEach(key => {
      const segments = this.tippingSegments[key];
      segments.forEach(seg => {
        if (seg.material && seg.material.emissiveIntensity !== undefined) {
          seg.material.emissiveIntensity = NORMAL_INTENSITY;
        }
      });
    });
    
    Object.keys(this.tippingLabels).forEach(key => {
      const label = this.tippingLabels[key];
      if (label && label.material && label.material.emissiveIntensity !== undefined) {
        label.material.emissiveIntensity = NORMAL_INTENSITY;
      }
    });
  }
  
  destroy() {
    this.destroyed = true;
    this.planetaryBoundariesOverlay?.destroy();
    if (this.animationFrame != null) cancelAnimationFrame(this.animationFrame);
    this.animationVisibilityObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleAnimationVisibility);
    this.clearCurrentTopicTooltipTimer();
    this.removeAllMarkers();
    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
    this.renderer.dispose();
    this.controls.dispose();
    if (this.tooltip) this.tooltip.remove();
  }
}

