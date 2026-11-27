import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { CHARACTER_MAP } from '../data/characters';
import { WORLDS } from '../data/worlds';
import {
  ActivePowerUp,
  CustomizationState,
  HUDState,
  PowerUpType,
  WorldConfig,
  WorldId,
} from '../types/game';
import { animateCharacter, buildCharacter, CharacterAnimState, CharacterRig } from './characterBuilder';
import { createBoutiqueFloorTexture, createContactShadowTexture, createSkyDomeTexture } from './textures';
import { buildWorldScene, BuiltWorld } from './worldBuilder';

export type EngineMode =
  | 'showcase'
  | 'shop'
  | 'characterSelect'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HUDState) => void;
  onWorldComplete: (result: {
    worldId: WorldId;
    coins: number;
    stars: number;
    score: number;
  }) => void;
  onGameOver: (result: { worldId: WorldId; coins: number; score: number }) => void;
}

const POWERUP_META: Record<PowerUpType, { label: string; duration: number; color: string }> = {
  invincible: { label: 'Estrela Invencível', duration: 10, color: '#facc15' },
  superJump: { label: 'Superpulo', duration: 12, color: '#22c55e' },
  speed: { label: 'Super Velocidade', duration: 12, color: '#f97316' },
  shield: { label: 'Escudo Mágico', duration: 999, color: '#38bdf8' },
  float: { label: 'Asas de Flutuar', duration: 15, color: '#f472b6' },
  starForm: { label: 'Transformação Estelar', duration: 14, color: '#a855f7' },
};

const _vec3 = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function intersectSegmentAABB(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number
): number | null {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  const checkAxis = (p: number, d: number, minB: number, maxB: number): boolean => {
    if (Math.abs(d) < 1e-6) {
      return p >= minB && p <= maxB;
    }
    let t1 = (minB - p) / d;
    let t2 = (maxB - p) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    return tmin <= tmax;
  };

  if (!checkAxis(ax, dx, minX, maxX)) return null;
  if (!checkAxis(ay, dy, minY, maxY)) return null;
  if (!checkAxis(az, dz, minZ, maxZ)) return null;
  return tmin > 0 && tmin < 1 ? tmin : null;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAniso: number;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private callbacks: EngineCallbacks;
  private mode: EngineMode = 'showcase';
  private customization: CustomizationState;
  private characterName = 'Lira';

  // Lights
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private charFillLight: THREE.PointLight;

  // Player
  private playerRig: CharacterRig;
  private playerPos = new THREE.Vector3(0, 1.5, 0);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private grounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsUsed = 0;
  private onIce = false;
  private hurtTimer = 0;
  private invulnTimer = 0;
  private landTimer = 0;
  private collectTimer = 0;
  private doubleJumpTimer = 0;
  private celebrateTimer = 0;
  private contactShadow: THREE.Mesh;
  private standingPlatformDelta = new THREE.Vector3();

  // Camera
  private camYaw = 0;
  private camLook = new THREE.Vector3(0, 1.5, 0);
  private camFollowY = 1.5;
  private needsCameraAlign = false;
  private showcaseAngle = 0;
  private isDragging = false;
  private lastPointerX = 0;

  // Input
  private keys: Record<string, boolean> = {};
  private joystickVec = { x: 0, y: 0 };
  private touchJumpPressed = false;
  private touchSprint = false;

  // Showcase & Boutique stages
  private showcaseGroup: THREE.Group;
  private boutiqueGroup: THREE.Group;
  private boutiqueStars: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  private shopTargetAngle: number | null = null;
  private shopAutoSpin = false;
  private shopCelebrateTimer = 0;

  // Active World
  private currentWorldCfg: WorldConfig | null = null;
  private builtWorld: BuiltWorld | null = null;
  private respawnPos = new THREE.Vector3(0, 2, 0);

  // Gameplay State
  private lives = 5;
  private maxLives = 5;
  private levelCoins = 0;
  private totalCoinsBank = 0;
  private starsCollected = 0;
  private score = 0;
  private hasShield = false;
  private activePowerUps: Map<PowerUpType, ActivePowerUp> = new Map();
  private checkpointReached = false;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudSyncTimer = 0;

  // Burst FX
  private bursts: BurstParticle[] = [];
  private burstGeo = new THREE.OctahedronGeometry(0.16, 0);

  constructor(
    container: HTMLElement,
    initialCustomization: CustomizationState,
    totalCoins: number,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.customization = { ...initialCustomization };
    this.characterName = CHARACTER_MAP[initialCustomization.characterId ?? 'lira']?.name ?? 'Lira';
    this.totalCoinsBank = totalCoins;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.1, 780);

    // Three-Point Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x4ade80, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.sunLight.position.set(16, 28, 18);
    this.sunLight.castShadow = true;
    const shadowRes = this.isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.width = shadowRes;
    this.sunLight.shadow.mapSize.height = shadowRes;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 85;
    const d = 20;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xfde047, 0.6);
    this.rimLight.position.set(-14, 10, -18);
    this.scene.add(this.rimLight);

    // Soft character key/fill glow so Lira's face, hair & clothes look crisp in every angle
    this.charFillLight = new THREE.PointLight(0xfff1f5, 0.85, 12, 1.3);
    this.charFillLight.position.set(1.2, 2.2, 2.8);
    this.scene.add(this.charFillLight);

    // Contact shadow grounding plane
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.65),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.contactShadow);

    // Build Showcase & Boutique Stages
    this.showcaseGroup = this.createShowcaseStage();
    this.scene.add(this.showcaseGroup);
    this.boutiqueGroup = this.createBoutiqueStage();
    this.boutiqueGroup.visible = false;
    this.scene.add(this.boutiqueGroup);

    // Build Player Character
    this.playerRig = buildCharacter(this.customization);
    this.playerRig.root.scale.setScalar(1.06);
    this.scene.add(this.playerRig.root);

    this.enterShowcase('showcase');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private createShowcaseStage(): THREE.Group {
    const group = new THREE.Group();

    const skyTex = createSkyDomeTexture('#38bdf8', '#fde68a');
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(160, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    group.add(sky);

    // Pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.9, 0.7, 28),
      new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.55 })
    );
    base.position.y = -0.35;
    base.receiveShadow = true;
    group.add(base);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.14, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.02;
    group.add(rim);

    // Decorative flowers around pedestal
    const petalColors = [0xf472b6, 0xfacc15, 0xa855f7, 0xfb7185, 0x38bdf8];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fg = new THREE.Group();
      fg.position.set(Math.cos(a) * 2.1, 0.05, Math.sin(a) * 2.1);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x16a34a })
      );
      stem.position.y = 0.2;
      fg.add(stem);
      const blossom = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        new THREE.MeshStandardMaterial({ color: petalColors[i % petalColors.length], roughness: 0.4 })
      );
      blossom.scale.set(1.2, 0.45, 1.2);
      blossom.position.y = 0.42;
      fg.add(blossom);
      group.add(fg);
    }

    return group;
  }

  private createBoutiqueStage(): THREE.Group {
    const group = new THREE.Group();

    const skyTex = createSkyDomeTexture('#60a5fa', '#fbcfe8');
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(140, 20, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    group.add(sky);

    const floorTex = createBoutiqueFloorTexture(this.maxAniso);
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 13, 0.3, 36),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.28, metalness: 0.12 })
    );
    floor.position.y = -0.35;
    floor.receiveShadow = true;
    group.add(floor);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.2,
      metalness: 0.85,
    });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.38 });
    const purpleGlowMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 0.28,
      roughness: 0.25,
    });
    const lilacMat = new THREE.MeshStandardMaterial({ color: 0xd8b4fe, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });

    // Glowing Turntable Pedestal matching reference
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.16, 36), purpleGlowMat);
    pedBase.position.y = -0.09;
    pedBase.receiveShadow = true;
    group.add(pedBase);

    const pedTopGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.06, 0.02, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfbcfe8,
        emissive: 0xf472b6,
        emissiveIntensity: 0.32,
        roughness: 0.22,
      })
    );
    pedTopGlow.position.y = 0.0;
    pedTopGlow.receiveShadow = true;
    group.add(pedTopGlow);

    const pedGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.065, 14, 42), goldMat);
    pedGoldRim.rotation.x = Math.PI / 2;
    pedGoldRim.position.y = -0.01;
    group.add(pedGoldRim);

    // Grand Sunlit Pink & Gold Boutique Arch framing the vista
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.16, 12, 36, Math.PI), goldMat);
    arch.position.set(0, 1.5, -3.4);
    group.add(arch);

    const archInner = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.12, 10, 36, Math.PI), pinkMat);
    archInner.position.set(0, 1.5, -3.38);
    group.add(archInner);

    [-3.1, 3.1].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.4, 14), whiteMat);
      col.position.set(px, 1.5, -3.4);
      group.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.22, 14), goldMat);
      cap.position.set(px, 3.2, -3.4);
      group.add(cap);
    });

    // Distant Fairytale Castle & Waterfall Vista visible through the arch
    const castleGroup = new THREE.Group();
    castleGroup.position.set(0.35, 0.2, -16);
    const castleWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 })
    );
    castleWall.position.y = 1.4;
    castleGroup.add(castleWall);

    const castleBridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.4, 0.4),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.15,
      })
    );
    castleBridge.position.set(0, 0.2, 1.15);
    castleGroup.add(castleBridge);

    const towerSpecs = [
      { x: -2.2, h: 4.2, r: 0.65 },
      { x: -0.9, h: 5.4, r: 0.72 },
      { x: 0.0, h: 6.6, r: 0.86 },
      { x: 1.0, h: 5.1, r: 0.7 },
      { x: 2.2, h: 4.0, r: 0.62 },
    ];
    for (const ts of towerSpecs) {
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(ts.r * 0.9, ts.r, ts.h, 12),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 })
      );
      tower.position.set(ts.x, ts.h * 0.5, 0);
      castleGroup.add(tower);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(ts.r * 1.2, ts.r * 2.2, 12),
        pinkMat
      );
      roof.position.set(ts.x, ts.h + ts.r * 1.0, 0);
      castleGroup.add(roof);
    }
    group.add(castleGroup);

    // Floating Glowing 3D Golden Stars in Boutique Air
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.24 : 0.11;
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else starShape.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.45,
    });
    const starCoords = [
      { x: -1.65, y: 2.55, z: -1.4, p: 0.2 },
      { x: 0.9, y: 2.85, z: -2.2, p: 1.4 },
      { x: -2.55, y: 2.05, z: -2.4, p: 2.5 },
      { x: 2.35, y: 2.4, z: -1.9, p: 3.6 },
    ];
    this.boutiqueStars = [];
    for (const sc of starCoords) {
      const sm = new THREE.Mesh(starGeo, starMat);
      sm.position.set(sc.x, sc.y, sc.z);
      group.add(sm);
      this.boutiqueStars.push({ mesh: sm, baseY: sc.y, phase: sc.p });
    }

    // Two Boutique Mannequins displaying outfits on left & right
    const buildMannequin = (mx: number, mz: number, dressColor: number, trimColor: number) => {
      const mg = new THREE.Group();
      mg.position.set(mx, -0.2, mz);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.28, 0.85, 12), goldMat);
      stand.position.y = 0.42;
      mg.add(stand);

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.18, 0.45, 14),
        new THREE.MeshStandardMaterial({ color: dressColor, roughness: 0.4 })
      );
      torso.position.y = 1.08;
      mg.add(torso);

      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.42, 0.52, 16),
        new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.45 })
      );
      skirt.position.y = 0.65;
      mg.add(skirt);

      const neckTop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
      neckTop.position.y = 1.38;
      mg.add(neckTop);

      group.add(mg);
    };
    buildMannequin(-2.65, -1.7, 0xec4899, 0xf9a8d4);
    buildMannequin(2.85, -1.7, 0xa855f7, 0xd8b4fe);

    // Display Vitrines with Jewels
    const buildVitrine = (vx: number, vz: number, itemColor: number) => {
      const vg = new THREE.Group();
      vg.position.set(vx, -0.2, vz);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.43, 0.85, 16), lilacMat);
      pedestal.position.y = 0.42;
      vg.add(pedestal);

      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16), pinkMat);
      cushion.position.y = 0.88;
      vg.add(cushion);

      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({ color: itemColor, roughness: 0.2, metalness: 0.6 })
      );
      crown.position.y = 1.12;
      vg.add(crown);

      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.56, 16),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.22,
          roughness: 0.08,
          depthWrite: false,
        })
      );
      glass.position.y = 1.16;
      vg.add(glass);

      group.add(vg);
    };
    buildVitrine(-2.05, -2.5, 0xfacc15);
    buildVitrine(2.15, -2.5, 0x38bdf8);

    return group;
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'Space') {
      this.jumpBufferTimer = 0.14;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    this.lastPointerX = e.clientX;
    if (
      this.mode === 'showcase' ||
      this.mode === 'shop' ||
      this.mode === 'characterSelect' ||
      this.mode === 'victory'
    ) {
      this.showcaseAngle += dx * 0.012;
    } else if (this.mode === 'playing') {
      this.camYaw -= dx * 0.0032;
      this.needsCameraAlign = false;
    }
  };

  private onPointerUp = () => {
    this.isDragging = false;
  };

  public setTouchJoystick(x: number, y: number) {
    this.joystickVec.x = x;
    this.joystickVec.y = y;
  }

  public triggerTouchJump(pressed: boolean) {
    if (pressed && !this.touchJumpPressed) {
      this.jumpBufferTimer = 0.14;
    }
    this.touchJumpPressed = pressed;
  }

  public setTouchSprint(sprinting: boolean) {
    this.touchSprint = sprinting;
  }

  public updateCustomization(config: CustomizationState, celebrate = false) {
    this.customization = { ...config };
    this.characterName = CHARACTER_MAP[config.characterId ?? 'lira']?.name ?? 'Lira';
    const pos = this.playerRig.root.position.clone();
    const rotY = this.playerRig.root.rotation.y;
    const targetScale = this.mode === 'playing' || this.mode === 'victory' ? 1.34 : 1.06;
    this.scene.remove(this.playerRig.root);
    this.playerRig = buildCharacter(this.customization);
    this.playerRig.root.position.copy(pos);
    this.playerRig.root.rotation.y = rotY;
    this.playerRig.root.scale.setScalar(targetScale);
    this.scene.add(this.playerRig.root);

    if (
      celebrate &&
      (this.mode === 'shop' || this.mode === 'characterSelect' || this.mode === 'showcase')
    ) {
      this.triggerShopCelebrate();
    }
  }

  public setShopView(view: 'front' | 'back') {
    this.shopAutoSpin = false;
    this.shopTargetAngle = view === 'front' ? 0 : Math.PI;
  }

  public rotateShopBy(delta: number) {
    this.shopAutoSpin = false;
    this.shopTargetAngle = (this.shopTargetAngle ?? this.showcaseAngle) + delta;
  }

  public setShopAutoSpin(auto: boolean) {
    this.shopAutoSpin = auto;
    if (auto) this.shopTargetAngle = null;
  }

  public triggerShopCelebrate() {
    this.shopCelebrateTimer = 1.65;
    this.spawnBurst(new THREE.Vector3(0, 1.35, 0), 0xfde047, 14);
    this.spawnBurst(new THREE.Vector3(0, 1.15, 0), 0xf472b6, 12);
  }

  public setTotalCoinsBank(coins: number) {
    this.totalCoinsBank = coins;
  }

  public enterShowcase(targetMode: 'showcase' | 'shop' | 'characterSelect' = 'showcase') {
    this.clearActiveWorld();
    this.mode = targetMode;
    const isBoutique = targetMode === 'shop' || targetMode === 'characterSelect';
    this.showcaseGroup.visible = !isBoutique;
    this.boutiqueGroup.visible = isBoutique;

    this.scene.fog = new THREE.FogExp2(isBoutique ? '#f3e8ff' : '#bae6fd', 0.008);
    this.scene.background = new THREE.Color(isBoutique ? '#f3e8ff' : '#bae6fd');
    this.hemiLight.color.set(isBoutique ? '#fbcfe8' : '#7dd3fc');
    this.hemiLight.groundColor.set(isBoutique ? '#c084fc' : '#4ade80');
    this.sunLight.color.set('#fffbeb');
    this.sunLight.position.set(8, 16, 10);
    this.sunLight.target.position.set(0, 1, 0);

    this.playerPos.set(0, 0, 0);
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    this.playerRig.root.scale.setScalar(1.06);
    this.playerRig.shieldMesh.visible = false;
    this.playerRig.starAuraGroup.visible = false;
    this.playerRig.floatWings.visible = false;

    this.charFillLight.position.set(1.2, 2.2, 2.8);
    this.contactShadow.position.set(0, 0.02, 0);
    this.contactShadow.scale.setScalar(1);
    this.showcaseAngle = isBoutique ? 0.12 : 0.2;
    this.shopTargetAngle = isBoutique ? 0.12 : null;
  }

  public setMode(mode: EngineMode) {
    this.mode = mode;
    if (mode === 'showcase' || mode === 'shop' || mode === 'characterSelect') {
      if (this.builtWorld) {
        this.enterShowcase(mode);
      } else {
        const isBoutique = mode === 'shop' || mode === 'characterSelect';
        this.showcaseGroup.visible = mode === 'showcase';
        this.boutiqueGroup.visible = isBoutique;
      }
    }
  }

  private clearActiveWorld() {
    if (this.builtWorld) {
      this.scene.remove(this.builtWorld.worldGroup);
      this.builtWorld = null;
    }
    this.bursts.forEach((b) => this.scene.remove(b.mesh));
    this.bursts = [];
    this.currentWorldCfg = null;
  }

  public startWorld(worldId: WorldId) {
    this.clearActiveWorld();
    this.showcaseGroup.visible = false;
    this.boutiqueGroup.visible = false;

    const cfg = WORLDS[worldId];
    this.currentWorldCfg = cfg;
    this.builtWorld = buildWorldScene(cfg, this.scene, this.maxAniso);

    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.sunLight.color.set(cfg.sunColor);

    this.lives = 5;
    this.levelCoins = 0;
    this.starsCollected = 0;
    this.score = 0;
    this.hasShield = false;
    this.activePowerUps.clear();
    this.checkpointReached = false;
    this.toastMessage = `${cfg.name} — Boa aventura!`;
    this.toastTimer = 2.6;

    this.respawnPos.set(cfg.spawn.x, cfg.spawn.y + 0.5, cfg.spawn.z);
    this.playerPos.copy(this.respawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.needsCameraAlign = false;
    this.grounded = false;
    this.hurtTimer = 0;
    this.invulnTimer = 0;
    this.landTimer = 0;
    this.collectTimer = 0;
    this.doubleJumpTimer = 0;
    this.celebrateTimer = 0;
    this.jumpsUsed = 0;

    this.playerRig.root.scale.setScalar(1.34);
    this.camFollowY = this.playerPos.y;
    this.camera.position.set(this.playerPos.x + 0.45, this.playerPos.y + 3.25, this.playerPos.z + 7.0);
    this.camLook.set(this.playerPos.x + 0.45, this.playerPos.y + 1.82, this.playerPos.z - 2.0);
    this.mode = 'playing';
    this.emitHud();
  }

  private showToast(msg: string, seconds = 2.4) {
    this.toastMessage = msg;
    this.toastTimer = seconds;
    this.emitHud();
  }

  private spawnBurst(pos: THREE.Vector3, colorHex: number, count = 12) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.burstGeo, mat);
      m.position.copy(pos);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 4.5;
      this.scene.add(m);
      this.bursts.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 3.5 + Math.random() * 4.5, Math.sin(a) * spd),
        life: 0.65,
        maxLife: 0.65,
      });
    }
  }

  private activatePowerUp(type: PowerUpType) {
    soundEngine.playPowerUp();
    const meta = POWERUP_META[type];
    if (type === 'shield') {
      this.hasShield = true;
      this.showToast('Escudo Mágico ativado!');
      return;
    }
    this.activePowerUps.set(type, {
      type,
      label: meta.label,
      remaining: meta.duration,
      duration: meta.duration,
      color: meta.color,
    });
    if (type === 'starForm') {
      this.showToast('Transformação Estelar! Superpulo + Flutuar + Invencível!');
    } else {
      this.showToast(`${meta.label} ativado!`);
    }
    this.emitHud();
  }

  private isInvincible(): boolean {
    return this.activePowerUps.has('invincible') || this.activePowerUps.has('starForm');
  }

  private damagePlayer(reason: 'enemy' | 'hazard') {
    if (this.mode !== 'playing') return;
    if (reason === 'enemy' && (this.invulnTimer > 0 || this.isInvincible())) return;

    if (reason === 'enemy' && this.hasShield) {
      this.hasShield = false;
      this.invulnTimer = 1.4;
      soundEngine.playStomp();
      this.spawnBurst(this.playerPos.clone().add(_vec3.set(0, 1, 0)), 0x38bdf8, 16);
      this.showToast(`O Escudo Mágico protegeu ${this.characterName}!`);
      this.emitHud();
      return;
    }

    this.lives = Math.max(0, this.lives - 1);
    soundEngine.playDamage();
    this.hurtTimer = 0.55;
    this.invulnTimer = 1.8;

    if (this.lives <= 0) {
      this.mode = 'defeat';
      this.emitHud();
      if (this.currentWorldCfg) {
        this.callbacks.onGameOver({
          worldId: this.currentWorldCfg.id,
          coins: this.levelCoins,
          score: this.score,
        });
      }
      return;
    }

    if (reason === 'hazard') {
      this.playerPos.copy(this.respawnPos);
      this.playerVel.set(0, 0, 0);
      this.showToast('Ops! Voltando ao ponto seguro!');
    } else {
      this.playerVel.y = 8;
      this.showToast(`Cuidado, ${this.characterName}!`);
    }
    this.emitHud();
  }

  private emitHud() {
    if (!this.currentWorldCfg) return;
    const boss = this.builtWorld?.boss;
    this.callbacks.onHudUpdate({
      lives: this.lives,
      maxLives: this.maxLives,
      coins: this.totalCoinsBank + this.levelCoins,
      levelCoins: this.levelCoins,
      starsCollected: this.starsCollected,
      totalStars: this.currentWorldCfg.stars.length,
      score: this.score,
      activePowerUps: Array.from(this.activePowerUps.values()),
      hasShield: this.hasShield,
      bossName: boss ? boss.def.name : null,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossActive: boss ? boss.active && !boss.defeated : false,
      bossDefeated: boss ? boss.defeated : false,
      checkpointReached: this.checkpointReached,
      toastMessage: this.toastMessage,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.mode === 'showcase' || this.mode === 'shop' || this.mode === 'characterSelect') {
      this.updateShowcase(dt, elapsed);
    } else if (this.mode === 'playing') {
      this.updateGameplay(dt, elapsed);
    } else if (this.mode === 'victory') {
      this.updateVictory(dt, elapsed);
    }

    this.updateBursts(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateShowcase(dt: number, elapsed: number) {
    if (this.shopCelebrateTimer > 0) {
      this.shopCelebrateTimer = Math.max(0, this.shopCelebrateTimer - dt);
    }

    const isBoutique = this.mode === 'shop' || this.mode === 'characterSelect';
    if (isBoutique) {
      if (this.isDragging) {
        this.shopTargetAngle = null;
      } else if (this.shopTargetAngle !== null) {
        this.showcaseAngle = THREE.MathUtils.damp(
          this.showcaseAngle,
          this.shopTargetAngle,
          9,
          dt
        );
      } else if (this.shopAutoSpin) {
        this.showcaseAngle += dt * 0.75;
      }
    } else if (!this.isDragging) {
      this.showcaseAngle += dt * 0.35;
    }

    this.playerRig.root.rotation.y = this.showcaseAngle;
    const animState: CharacterAnimState = isBoutique
      ? this.shopCelebrateTimer > 0
        ? 'dance'
        : 'idle'
      : 'dance';
    animateCharacter(this.playerRig, animState, elapsed);

    if (isBoutique) {
      for (const s of this.boutiqueStars) {
        s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.1 + s.phase) * 0.14;
        s.mesh.rotation.y = elapsed * 0.9 + s.phase;
      }

      // Frame character large & clear in the open left-center pedestal area
      const isMobile = (this.container.clientWidth || window.innerWidth) < 768;
      if (isMobile) {
        _camGoal.set(0, 1.38, 3.85);
        _lookGoal.set(0, 0.94, 0);
      } else {
        _camGoal.set(0.8, 1.28, 3.72);
        _lookGoal.set(0.72, 1.0, 0);
      }
    } else {
      _camGoal.set(0, 1.78, 4.75);
      _lookGoal.set(0, 1.12, 0);
    }
    this.charFillLight.position.set(1.2, 2.2, 2.8);
    this.camera.position.lerp(_camGoal, 1 - Math.exp(-8 * dt));
    this.camLook.lerp(_lookGoal, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(this.camLook);
  }

  private updateVictory(dt: number, elapsed: number) {
    this.showcaseAngle += dt * 1.1;
    this.playerRig.root.rotation.y = this.showcaseAngle;
    animateCharacter(this.playerRig, 'dance', elapsed);

    _camGoal.set(this.playerPos.x + 2.5, this.playerPos.y + 2.2, this.playerPos.z + 5.2);
    _lookGoal.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z);
    this.camera.position.lerp(_camGoal, 1 - Math.exp(-5 * dt));
    this.camLook.lerp(_lookGoal, 1 - Math.exp(-5 * dt));
    this.camera.lookAt(this.camLook);
  }

  private updateBursts(dt: number) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.bursts.splice(i, 1);
      } else {
        b.vel.y -= 14 * dt;
        b.mesh.position.addScaledVector(b.vel, dt);
        b.mesh.scale.setScalar(Math.max(0.05, b.life / b.maxLife));
      }
    }
  }

  private updateGameplay(dt: number, elapsed: number) {
    const world = this.builtWorld;
    const cfg = this.currentWorldCfg;
    if (!world || !cfg) return;

    // 1. Update timers & Power-ups
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);
    if (this.collectTimer > 0) this.collectTimer = Math.max(0, this.collectTimer - dt);
    if (this.doubleJumpTimer > 0) this.doubleJumpTimer = Math.max(0, this.doubleJumpTimer - dt);
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.emitHud();
      }
    }

    let powerExpired = false;
    this.activePowerUps.forEach((p, key) => {
      p.remaining -= dt;
      if (p.remaining <= 0) {
        this.activePowerUps.delete(key);
        powerExpired = true;
      }
    });
    if (powerExpired) this.emitHud();

    // Update Power-Up visuals on Lira
    this.playerRig.shieldMesh.visible = this.hasShield;
    this.playerRig.starAuraGroup.visible = this.isInvincible();
    this.playerRig.floatWings.visible =
      this.activePowerUps.has('float') || this.activePowerUps.has('starForm');

    if (this.invulnTimer > 0 && this.hurtTimer > 0) {
      this.playerRig.root.visible = Math.floor(elapsed * 20) % 2 === 0;
    } else {
      this.playerRig.root.visible = true;
    }

    // 2. Update Moving Platforms & Ambient Scenery
    world.hazardTex.offset.x = (elapsed * 0.045) % 1;
    world.hazardTex.offset.y = (elapsed * 0.03) % 1;
    world.waterfallTex.offset.y = -(elapsed * 1.45) % 1;

    // Drifting fluffy clouds (InstancedMesh, zero GC)
    const cCount = world.cloudData.length;
    for (let i = 0; i < cCount; i++) {
      const c = world.cloudData[i];
      const cx = ((((c.x + elapsed * c.speed) + 180) % 360) + 360) % 360 - 180;
      _dummy.position.set(cx, c.y, c.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(c.sx, c.sy, c.sz);
      _dummy.updateMatrix();
      world.cloudsMesh.setMatrixAt(i, _dummy.matrix);
    }
    world.cloudsMesh.instanceMatrix.needsUpdate = true;

    // Gentle swaying flowers/grass tufts (InstancedMesh, zero GC)
    if (world.foliageMesh) {
      const fCount = world.foliageData.length;
      for (let i = 0; i < fCount; i++) {
        const f = world.foliageData[i];
        _dummy.position.set(f.x, f.y, f.z);
        _dummy.rotation.set(0, f.phase, Math.sin(elapsed * 2.2 + f.phase) * 0.14);
        _dummy.scale.set(f.scale, f.scale * 0.72, f.scale);
        _dummy.updateMatrix();
        world.foliageMesh.setMatrixAt(i, _dummy.matrix);
      }
      world.foliageMesh.instanceMatrix.needsUpdate = true;
    }

    for (const p of world.platforms) {
      p.prevPos.copy(p.mesh.position);
      if (p.def.kind === 'moving' && p.def.moveAxis && p.def.moveRange) {
        const offset = Math.sin(elapsed * (p.def.moveSpeed ?? 1.5)) * p.def.moveRange;
        p.mesh.position.copy(p.basePos);
        p.mesh.position[p.def.moveAxis] += offset;
      }
      if (p.bounceAnim > 0) {
        p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4);
        const s = 1 + Math.sin(p.bounceAnim * Math.PI) * 0.22;
        p.mesh.scale.set(s, 1 / s, s);
      } else {
        p.mesh.scale.set(1, 1, 1);
      }
      p.deltaPos.subVectors(p.mesh.position, p.prevPos);
    }

    // Ambient InstancedMesh Particles
    const pCount = world.particleData.length;
    for (let i = 0; i < pCount; i++) {
      const pd = world.particleData[i];
      const py = ((pd.y - elapsed * pd.speed * (cfg.id === 'ice' ? 1.5 : 0.6)) % 16 + 16) % 16;
      _dummy.position.set(
        pd.x + Math.sin(elapsed * 1.4 + pd.phase) * 0.8,
        py,
        pd.z + Math.cos(elapsed * 1.2 + pd.phase) * 0.8
      );
      _dummy.rotation.set(elapsed + pd.phase, elapsed * 0.8, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      world.ambientParticles.setMatrixAt(i, _dummy.matrix);
    }
    world.ambientParticles.instanceMatrix.needsUpdate = true;

    // 3. Camera yaw keyboard rotation (Q/E)
    if (this.keys['KeyQ']) {
      this.camYaw += 1.25 * dt;
      this.needsCameraAlign = false;
    }
    if (this.keys['KeyE']) {
      this.camYaw -= 1.25 * dt;
      this.needsCameraAlign = false;
    }

    // 4. Player Horizontal Movement
    let inX = 0;
    let inZ = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inX += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inZ += 1;

    if (Math.abs(this.joystickVec.x) > 0.08 || Math.abs(this.joystickVec.y) > 0.08) {
      inX = this.joystickVec.x;
      inZ = this.joystickVec.y;
    }

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
      inX /= inputLen;
      inZ /= inputLen;
    }

    const isSprinting =
      Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touchSprint);
    let maxSpeed = isSprinting ? 17.5 : 12.2;
    if (this.activePowerUps.has('speed') || this.activePowerUps.has('starForm')) {
      maxSpeed *= 1.42;
    }
    if (this.isInvincible()) {
      maxSpeed *= 1.15;
    }

    const cosY = Math.cos(this.camYaw);
    const sinY = Math.sin(this.camYaw);
    const moveWorldX = inX * cosY + inZ * sinY;
    const moveWorldZ = -inX * sinY + inZ * cosY;

    const accel = this.onIce ? 7.5 : this.grounded ? 46 : 24;
    const friction = this.onIce ? 2.6 : this.grounded ? 26 : 7;

    if (inputLen > 0.05) {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, moveWorldX * maxSpeed, accel, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, moveWorldZ * maxSpeed, accel, dt);
      const targetYaw = Math.atan2(moveWorldX, moveWorldZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 18);
      this.needsCameraAlign = true;
    } else {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, friction, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, friction, dt);
    }

    // Smoothly align camera behind wherever the character is looking
    const isPureBackward = inputLen > 0.05 && inZ > 0.65 && Math.abs(inX) < 0.3;
    if (this.needsCameraAlign && !this.isDragging && !isPureBackward) {
      const idealCamYaw = this.playerYaw - Math.PI;
      let camDiff = idealCamYaw - this.camYaw;
      while (camDiff > Math.PI) camDiff -= Math.PI * 2;
      while (camDiff < -Math.PI) camDiff += Math.PI * 2;

      const followRate = inputLen > 0.05 ? 1.05 : 1.25;
      this.camYaw += camDiff * (1 - Math.exp(-followRate * dt));
      if (inputLen <= 0.05 && Math.abs(camDiff) < 0.01) {
        this.needsCameraAlign = false;
      }
    }

    // 5. Jump & Gravity & Float
    if (this.grounded) {
      this.coyoteTimer = 0.14;
      this.jumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const hasSuperJump =
      this.activePowerUps.has('superJump') || this.activePowerUps.has('starForm');
    const jumpPower = hasSuperJump ? 19.8 : 15.2;

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.playerVel.y = jumpPower;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 1;
        soundEngine.playJump(hasSuperJump);
        this.spawnBurst(this.playerPos, 0xffffff, 6);
      } else if (this.jumpsUsed < 2) {
        this.playerVel.y = jumpPower * 0.94;
        this.jumpBufferTimer = 0;
        this.jumpsUsed = 2;
        this.doubleJumpTimer = 0.36;
        soundEngine.playJump(hasSuperJump);
        this.spawnBurst(this.playerPos, 0xfde047, 8);
      }
    }

    // Float power-up when holding Space/Jump in air
    const holdingJump = Boolean(this.keys['Space'] || this.touchJumpPressed);
    const canFloat = this.activePowerUps.has('float') || this.activePowerUps.has('starForm');
    const isFloating = !this.grounded && this.playerVel.y < 0 && holdingJump && canFloat;

    if (isFloating) {
      this.playerVel.y = Math.max(this.playerVel.y - 10 * dt, -2.0);
    } else {
      this.playerVel.y -= 38 * dt;
    }

    // Carry player with moving platform
    if (this.grounded) {
      this.playerPos.add(this.standingPlatformDelta);
    }

    // Integrate Position
    const wasGrounded = this.grounded;
    const prevVelY = this.playerVel.y;
    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;
    this.playerPos.y += this.playerVel.y * dt;

    // 6. Platform Collisions & Contact Shadow Height
    this.grounded = false;
    this.onIce = false;
    this.standingPlatformDelta.set(0, 0, 0);
    let shadowGroundY = -999;

    const pRadius = 0.44;
    const pHeight = 2.05;

    for (const p of world.platforms) {
      const px = p.mesh.position.x;
      const py = p.mesh.position.y;
      const pz = p.mesh.position.z;
      const hw = p.def.w * 0.5 + pRadius;
      const hd = p.def.d * 0.5 + pRadius;
      const topY = py + p.def.h * 0.5;
      const botY = py - p.def.h * 0.5;

      const inXZ =
        Math.abs(this.playerPos.x - px) <= hw && Math.abs(this.playerPos.z - pz) <= hd;

      if (inXZ && topY <= this.playerPos.y + 0.35 && topY > shadowGroundY) {
        shadowGroundY = topY;
      }

      if (inXZ) {
        // Landing on top
        if (this.playerVel.y <= 0 && prevY >= topY - 0.32 && this.playerPos.y <= topY + 0.08) {
          this.playerPos.y = topY;
          if (p.def.kind === 'bouncy') {
            this.playerVel.y = 22.5;
            this.grounded = false;
            this.jumpsUsed = 1;
            p.bounceAnim = 1;
            soundEngine.playBounce();
            this.spawnBurst(this.playerPos, 0xf43f5e, 10);
          } else {
            if (!wasGrounded && prevVelY < -4.0) {
              this.landTimer = 0.22;
            }
            this.playerVel.y = 0;
            this.grounded = true;
            this.onIce = p.def.kind === 'ice';
            this.standingPlatformDelta.copy(p.deltaPos);
          }
        } else if (
          this.playerPos.y + pHeight > botY &&
          this.playerPos.y < topY - 0.25
        ) {
          // Side push-out
          const dx = this.playerPos.x - px;
          const dz = this.playerPos.z - pz;
          const overlapX = hw - Math.abs(dx);
          const overlapZ = hd - Math.abs(dz);
          if (overlapX < overlapZ) {
            this.playerPos.x += dx >= 0 ? overlapX : -overlapX;
            this.playerVel.x = 0;
          } else {
            this.playerPos.z += dz >= 0 ? overlapZ : -overlapZ;
            this.playerVel.z = 0;
          }
        }
      }
    }

    // Mystery Boxes Collision (hit from below OR stand on top)
    for (const mb of world.mysteryBoxes) {
      if (mb.bounceT > 0) {
        mb.bounceT = Math.max(0, mb.bounceT - dt * 5);
        mb.mesh.position.y = mb.baseY + Math.sin(mb.bounceT * Math.PI) * 0.45;
      } else {
        mb.mesh.position.y = mb.baseY;
      }

      const dx = Math.abs(this.playerPos.x - mb.mesh.position.x);
      const dz = Math.abs(this.playerPos.z - mb.mesh.position.z);
      const boxHalf = 0.6 + pRadius * 0.5;
      const boxTop = mb.baseY + 0.575;
      const boxBot = mb.baseY - 0.575;

      if (dx <= boxHalf && dz <= boxHalf) {
        // Hit from below
        if (
          this.playerVel.y > 0 &&
          this.playerPos.y + pHeight >= boxBot &&
          this.playerPos.y < boxBot
        ) {
          this.playerVel.y = -2;
          this.playerPos.y = boxBot - pHeight - 0.02;
          if (!mb.hit) {
            mb.hit = true;
            mb.bounceT = 1;
            soundEngine.playMysteryBox();
            (mb.mesh.material as THREE.MeshStandardMaterial).color.setHex(0x94a3b8);
            this.spawnBurst(mb.mesh.position, 0xfacc15, 14);
            if (mb.def.reward === 'coins') {
              this.levelCoins += 10;
              this.score += 100;
              this.showToast('+10 Moedas da Caixa Misteriosa!');
            } else {
              this.score += 150;
              this.activatePowerUp(mb.def.reward);
            }
            this.emitHud();
          }
        } else if (
          this.playerVel.y <= 0 &&
          prevY >= boxTop - 0.25 &&
          this.playerPos.y <= boxTop + 0.08
        ) {
          this.playerPos.y = boxTop;
          this.playerVel.y = 0;
          this.grounded = true;
          if (boxTop > shadowGroundY) shadowGroundY = boxTop;
        }
      }
    }

    // Hazard Fall Check
    if (this.playerPos.y < cfg.hazardY + 0.5) {
      this.damagePlayer('hazard');
      return;
    }

    // 7. Collectibles: Coins, Stars, Chests, Checkpoints
    for (const c of world.coins) {
      if (c.collected) continue;
      c.mesh.rotation.y = elapsed * 3.2;
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 3.5 + c.mesh.position.x) * 0.14;
      const distSq = c.mesh.position.distanceToSquared(
        _vec3.set(this.playerPos.x, this.playerPos.y + 0.85, this.playerPos.z)
      );
      if (distSq < 2.2) {
        c.collected = true;
        c.mesh.visible = false;
        this.levelCoins += c.value;
        this.score += 25 * c.value;
        this.collectTimer = 0.28;
        soundEngine.playCoin();
        this.spawnBurst(c.mesh.position, 0xfacc15, 7);
        this.emitHud();
      }
    }

    for (const s of world.stars) {
      if (s.collected) continue;
      s.mesh.rotation.y = elapsed * 2.2;
      s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.8) * 0.22;
      const distSq = s.mesh.position.distanceToSquared(
        _vec3.set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z)
      );
      if (distSq < 2.6) {
        s.collected = true;
        s.mesh.visible = false;
        this.starsCollected += 1;
        this.score += 500;
        this.collectTimer = 0.4;
        this.celebrateTimer = 1.0;
        soundEngine.playStar();
        this.spawnBurst(s.mesh.position, 0xfde047, 18);
        this.showToast(`Estrela Mágica encontrada! (${this.starsCollected}/${cfg.stars.length})`);
        this.emitHud();
      }
    }

    for (const ch of world.chests) {
      if (ch.opened) {
        if (ch.openAnim < 1) {
          ch.openAnim = Math.min(1, ch.openAnim + dt * 3.5);
          ch.lid.rotation.x = -ch.openAnim * 1.4;
        }
        continue;
      }
      const dist = ch.group.position.distanceTo(this.playerPos);
      if (dist < 1.85) {
        ch.opened = true;
        this.levelCoins += ch.def.coins;
        this.score += 400;
        this.celebrateTimer = 0.95;
        soundEngine.playChest();
        this.spawnBurst(ch.group.position.clone().add(_vec3.set(0, 1, 0)), 0xfacc15, 22);
        this.showToast(
          `${ch.def.secretHint ?? 'Baú Aberto!'} +${ch.def.coins} Moedas!`
        );
        this.emitHud();
      }
    }

    for (const cp of world.checkpoints) {
      if (cp.activated) {
        cp.orb.rotation.y = elapsed * 3;
        continue;
      }
      const dist = cp.group.position.distanceTo(this.playerPos);
      if (dist < 2.2) {
        cp.activated = true;
        this.checkpointReached = true;
        this.respawnPos.set(cp.def.x, cp.def.y + 0.6, cp.def.z);
        (cp.flag.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
        (cp.orb.material as THREE.MeshStandardMaterial).color.setHex(0xfde047);
        (cp.orb.material as THREE.MeshStandardMaterial).emissive.setHex(0xf59e0b);
        soundEngine.playCheckpoint();
        this.spawnBurst(cp.group.position.clone().add(_vec3.set(0, 2.5, 0)), 0x4ade80, 16);
        this.showToast('Checkpoint ativado!');
        this.emitHud();
      }
    }

    // 8. Enemies AI & Stomp / Collision
    for (const en of world.enemies) {
      if (!en.alive) {
        if (en.squashT > 0) {
          en.squashT -= dt * 3;
          en.group.scale.set(1.3, Math.max(0.05, en.squashT), 1.3);
          if (en.squashT <= 0) en.group.visible = false;
        }
        continue;
      }

      const patrolOffset = Math.sin(elapsed * en.def.speed * 0.65 + en.phase) * en.def.patrolRange;
      en.group.position.copy(en.basePos);
      en.group.position[en.def.patrolAxis] += patrolOffset;
      en.group.scale.set(1, 1, 1);
      en.group.rotation.z = 0;

      if (en.def.kind === 'flyer') {
        en.group.position.y = en.basePos.y + Math.sin(elapsed * 4.5 + en.phase) * 0.5;
        en.group.children.forEach((c) => {
          if (c.name === 'wing') {
            c.rotation.z = Math.sin(elapsed * 16) * 0.45;
          }
        });
      } else if (en.def.kind === 'slime') {
        const hop = Math.abs(Math.sin(elapsed * 4.4 + en.phase));
        en.group.position.y = en.basePos.y + hop * 0.48;
        en.group.scale.set(1.08 - hop * 0.14, 0.84 + hop * 0.28, 1.08 - hop * 0.14);
      } else if (en.def.kind === 'mushroom' || en.def.kind === 'walker') {
        en.group.rotation.z = Math.sin(elapsed * 6.5 + en.phase) * 0.09;
      }

      const dx = this.playerPos.x - en.group.position.x;
      const dz = this.playerPos.z - en.group.position.z;
      const horizDist = Math.hypot(dx, dz);
      const dy = this.playerPos.y - en.group.position.y;

      const hitRadius = en.def.kind === 'guardian' ? 1.15 : 0.9;
      if (horizDist < hitRadius && dy > -0.8 && dy < 1.35) {
        if (this.isInvincible() || (this.playerVel.y < -0.5 && dy > 0.35)) {
          en.hp -= 1;
          this.playerVel.y = 12.2;
          this.jumpsUsed = 1;
          soundEngine.playStomp();
          this.spawnBurst(en.group.position.clone().add(_vec3.set(0, 0.7, 0)), 0xfde047, 12);
          if (en.hp <= 0 || this.isInvincible()) {
            en.alive = false;
            en.squashT = 1;
            this.score += en.def.kind === 'guardian' ? 250 : 120;
            this.levelCoins += 3;
            this.emitHud();
          }
        } else {
          this.damagePlayer('enemy');
        }
      }
    }

    // 9. Boss Arena Logic
    const boss = world.boss;
    if (!boss.defeated) {
      if (!boss.active && this.playerPos.z < boss.def.z + 18) {
        boss.active = true;
        this.showToast(`${boss.def.name} apareceu! Pule em cima dele!`, 3.2);
        this.emitHud();
      }

      if (boss.active) {
        if (boss.invulnTimer > 0) boss.invulnTimer -= dt;
        if (boss.squashT > 0) {
          boss.squashT = Math.max(0, boss.squashT - dt * 4);
          boss.group.scale.set(1.25, 1 - boss.squashT * 0.4, 1.25);
        } else {
          boss.group.scale.set(1, 1, 1);
        }

        // Boss chases Lira inside the expanded arena
        const toPlayerX = this.playerPos.x - boss.group.position.x;
        const toPlayerZ = this.playerPos.z - boss.group.position.z;
        const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);
        if (distToPlayer > 0.5) {
          const bossSpeed = boss.def.kind === 'shadowWizard' ? 5.6 : 4.2;
          boss.group.position.x += (toPlayerX / distToPlayer) * bossSpeed * dt;
          boss.group.position.z += (toPlayerZ / distToPlayer) * bossSpeed * dt;
          boss.group.rotation.y = Math.atan2(toPlayerX, toPlayerZ);
        }

        // Clamp boss inside arena
        boss.group.position.x = THREE.MathUtils.clamp(
          boss.group.position.x,
          boss.def.x - 12,
          boss.def.x + 12
        );
        boss.group.position.z = THREE.MathUtils.clamp(
          boss.group.position.z,
          boss.def.z - 12,
          boss.def.z + 12
        );

        // Boss jump & shockwave attack
        boss.attackTimer -= dt;
        if (boss.attackTimer <= 0 && boss.grounded) {
          boss.velY = 14.0;
          boss.grounded = false;
          boss.attackTimer = 2.1;
        }
        if (!boss.grounded) {
          boss.velY -= 30 * dt;
          boss.group.position.y += boss.velY * dt;
          if (boss.group.position.y <= boss.baseY) {
            boss.group.position.y = boss.baseY;
            boss.velY = 0;
            boss.grounded = true;
            // Emit shockwave ring!
            boss.shockwaveActive = true;
            boss.shockwaveRadius = 1.2;
            boss.shockwaveMesh.position.set(
              boss.group.position.x,
              boss.baseY + 0.15,
              boss.group.position.z
            );
            boss.shockwaveMesh.visible = true;
          }
        }

        if (boss.shockwaveActive) {
          boss.shockwaveRadius += 9.8 * dt;
          boss.shockwaveMesh.scale.setScalar(boss.shockwaveRadius);
          const ringDist = Math.hypot(
            this.playerPos.x - boss.shockwaveMesh.position.x,
            this.playerPos.z - boss.shockwaveMesh.position.z
          );
          if (
            Math.abs(ringDist - boss.shockwaveRadius) < 0.85 &&
            this.playerPos.y < boss.baseY + 0.95
          ) {
            this.damagePlayer('enemy');
          }
          if (boss.shockwaveRadius > 14.0) {
            boss.shockwaveActive = false;
            boss.shockwaveMesh.visible = false;
          }
        }

        // Boss stomp collision
        const bdx = this.playerPos.x - boss.group.position.x;
        const bdz = this.playerPos.z - boss.group.position.z;
        const bHoriz = Math.hypot(bdx, bdz);
        const bdy = this.playerPos.y - boss.group.position.y;

        if (bHoriz < 1.95 && bdy > -0.5 && bdy < 3.4) {
          if (
            boss.invulnTimer <= 0 &&
            (this.isInvincible() || (this.playerVel.y < -0.2 && bdy > 1.35))
          ) {
            boss.hp -= 1;
            boss.invulnTimer = 1.0;
            boss.squashT = 1;
            this.playerVel.y = 14.5;
            this.jumpsUsed = 1;
            soundEngine.playBossHit();
            this.spawnBurst(boss.group.position.clone().add(_vec3.set(0, 2, 0)), 0xfacc15, 20);

            if (boss.hp <= 0) {
              boss.defeated = true;
              boss.group.visible = false;
              boss.shockwaveMesh.visible = false;
              this.score += 1000;
              this.levelCoins += 25;
              this.celebrateTimer = 2.2;
              soundEngine.playStar();
              this.spawnBurst(boss.group.position, 0xfde047, 36);
              this.showToast('Chefe derrotado! Entre no Portal Dourado!', 4.0);
              (world.goalBeacon.material as THREE.MeshPhysicalMaterial).opacity = 0.95;
            } else {
              this.showToast(`Ótimo golpe! Falta ${boss.hp} de vida no chefe!`);
            }
            this.emitHud();
          } else if (boss.invulnTimer <= 0 && bdy <= 1.35) {
            this.damagePlayer('enemy');
          }
        }
      }
    }

    // 10. Goal Portal Check
    world.goalBeacon.rotation.y = elapsed * 2.5;
    if (boss.defeated) {
      world.goalBeacon.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.12);
      const distGoal = world.goalGroup.position.distanceTo(this.playerPos);
      if (distGoal < 2.6) {
        this.mode = 'victory';
        soundEngine.stopMusic();
        soundEngine.playVictory();
        this.spawnBurst(this.playerPos.clone().add(_vec3.set(0, 1.5, 0)), 0xfde047, 30);
        this.emitHud();
        this.callbacks.onWorldComplete({
          worldId: cfg.id,
          coins: this.levelCoins,
          stars: this.starsCollected,
          score: this.score + this.lives * 100,
        });
        return;
      }
    }

    // 11. Sync Character Transform, Animation, Contact Shadow & Camera
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    let animState: CharacterAnimState = 'idle';
    let animProgress = 0;

    if (this.hurtTimer > 0) {
      animState = 'hurt';
    } else if (isFloating) {
      animState = 'float';
    } else if (!this.grounded) {
      if (this.doubleJumpTimer > 0) {
        animState = 'doubleJump';
        animProgress = 1 - this.doubleJumpTimer / 0.36;
      } else {
        animState = this.playerVel.y > 0.5 ? 'jump' : 'fall';
      }
    } else if (this.celebrateTimer > 0) {
      animState = 'celebrate';
    } else if (this.landTimer > 0) {
      animState = 'land';
      animProgress = 1 - this.landTimer / 0.22;
    } else if (this.collectTimer > 0 && horizSpeed < 4.5) {
      animState = 'collect';
      animProgress = 1 - this.collectTimer / 0.34;
    } else if (horizSpeed > 8.5) {
      animState = 'run';
    } else if (horizSpeed > 0.45) {
      animState = 'walk';
    }

    animateCharacter(this.playerRig, animState, elapsed, horizSpeed / 10.5, animProgress);

    // Contact shadow positioning
    if (shadowGroundY > -900) {
      this.contactShadow.visible = true;
      this.contactShadow.position.set(this.playerPos.x, shadowGroundY + 0.025, this.playerPos.z);
      const heightAbove = Math.max(0, this.playerPos.y - shadowGroundY);
      const scale = Math.max(0.45, 1 - heightAbove * 0.08);
      this.contactShadow.scale.setScalar(scale);
      (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.15,
        0.55 - heightAbove * 0.06
      );
    } else {
      this.contactShadow.visible = false;
    }

    // Smooth Cinematic Third-Person Camera (frames Lira large & prominent slightly left-of-center while showing path & Castle ahead)
    this.camFollowY = THREE.MathUtils.damp(
      this.camFollowY,
      this.playerPos.y,
      this.grounded ? 12 : 5.5,
      dt
    );
    const jumpElevation = !this.grounded && this.playerVel.y > 0 ? 0.35 : 0;
    const camDist = 7.0;
    const camHeight = 3.25 + jumpElevation;

    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const shoulderOffset = 0.42;

    _lookGoal.set(
      this.playerPos.x + rightX * shoulderOffset + fwdX * 2.1,
      this.camFollowY + 1.82,
      this.playerPos.z + rightZ * shoulderOffset + fwdZ * 2.1
    );

    _camGoal.set(
      this.playerPos.x + rightX * shoulderOffset + Math.sin(this.camYaw) * camDist,
      this.camFollowY + camHeight,
      this.playerPos.z + rightZ * shoulderOffset + Math.cos(this.camYaw) * camDist
    );

    // Anti-clipping check against platform cliffs/walls
    let minHitT = 1.0;
    const occludeStartY = this.playerPos.y + 1.65;
    for (const p of world.platforms) {
      if (p.def.kind === 'bouncy') continue;
      const px = p.mesh.position.x;
      const py = p.mesh.position.y;
      const pz = p.mesh.position.z;
      const hw = p.def.w * 0.5 + 0.35;
      const hh = p.def.h * 0.5 + 0.35;
      const hd = p.def.d * 0.5 + 0.35;
      const t = intersectSegmentAABB(
        this.playerPos.x,
        occludeStartY,
        this.playerPos.z,
        _camGoal.x,
        _camGoal.y,
        _camGoal.z,
        px - hw,
        py - hh,
        pz - hd,
        px + hw,
        py + hh,
        pz + hd
      );
      if (t !== null && t < minHitT) {
        minHitT = t;
      }
    }
    if (minHitT < 1.0) {
      const safeT = Math.max(0.32, minHitT - 0.06);
      _camGoal.set(
        THREE.MathUtils.lerp(this.playerPos.x, _camGoal.x, safeT),
        THREE.MathUtils.lerp(occludeStartY, _camGoal.y, safeT),
        THREE.MathUtils.lerp(this.playerPos.z, _camGoal.z, safeT)
      );
    }

    this.camera.position.lerp(_camGoal, 1 - Math.exp(-7.5 * dt));
    this.camLook.lerp(_lookGoal, 1 - Math.exp(-9.0 * dt));
    this.camera.lookAt(this.camLook);

    // Dynamic FOV for fast sprint & speed power-ups
    const targetFov = horizSpeed > 13.5 ? 64 : horizSpeed > 9 ? 58 : 56;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // Move shadow light & character fill glow with player so character & shadows stay crisp in all directions
    this.sunLight.position.set(this.playerPos.x + 14, this.playerPos.y + 24, this.playerPos.z + 14);
    this.sunLight.target.position.copy(this.playerPos);
    this.charFillLight.position.set(
      this.playerPos.x + rightX * 1.1 + fwdX * 2.2,
      this.playerPos.y + 2.5,
      this.playerPos.z + rightZ * 1.1 + fwdZ * 2.2
    );

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer > 0.25) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
