import * as THREE from 'three';
import {
  BossDef,
  CheckpointDef,
  ChestDef,
  CoinDef,
  EnemyDef,
  MysteryBoxDef,
  PlatformDef,
  PropDef,
  StarDef,
  WorldConfig,
} from '../types/game';
import {
  createCliffSideTexture,
  createHazardTexture,
  createMysteryBoxTexture,
  createPlatformTexture,
  createSkyDomeTexture,
  createWaterfallTexture,
} from './textures';

export interface RuntimePlatform {
  def: PlatformDef;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  prevPos: THREE.Vector3;
  deltaPos: THREE.Vector3;
  bounceAnim: number;
}

export interface RuntimeCoin {
  mesh: THREE.Group;
  baseY: number;
  collected: boolean;
  value: number;
}

export interface RuntimeStar {
  id: string;
  mesh: THREE.Group;
  baseY: number;
  collected: boolean;
}

export interface RuntimeMysteryBox {
  def: MysteryBoxDef;
  mesh: THREE.Mesh;
  baseY: number;
  hit: boolean;
  bounceT: number;
}

export interface RuntimeChest {
  def: ChestDef;
  group: THREE.Group;
  lid: THREE.Group;
  opened: boolean;
  openAnim: number;
}

export interface RuntimeCheckpoint {
  def: CheckpointDef;
  group: THREE.Group;
  flag: THREE.Mesh;
  orb: THREE.Mesh;
  activated: boolean;
}

export interface RuntimeEnemy {
  def: EnemyDef;
  group: THREE.Group;
  basePos: THREE.Vector3;
  hp: number;
  alive: boolean;
  squashT: number;
  dir: number;
  phase: number;
}

export interface RuntimeBoss {
  def: BossDef;
  group: THREE.Group;
  hp: number;
  maxHp: number;
  active: boolean;
  defeated: boolean;
  invulnTimer: number;
  attackTimer: number;
  velY: number;
  grounded: boolean;
  baseY: number;
  shockwaveMesh: THREE.Mesh;
  shockwaveRadius: number;
  shockwaveActive: boolean;
  squashT: number;
}

export interface BuiltWorld {
  worldGroup: THREE.Group;
  platforms: RuntimePlatform[];
  coins: RuntimeCoin[];
  stars: RuntimeStar[];
  mysteryBoxes: RuntimeMysteryBox[];
  chests: RuntimeChest[];
  checkpoints: RuntimeCheckpoint[];
  enemies: RuntimeEnemy[];
  boss: RuntimeBoss;
  goalGroup: THREE.Group;
  goalBeacon: THREE.Mesh;
  hazardMesh: THREE.Mesh;
  hazardTex: THREE.CanvasTexture;
  waterfallTex: THREE.CanvasTexture;
  ambientParticles: THREE.InstancedMesh;
  particleData: { x: number; y: number; z: number; speed: number; phase: number }[];
  cloudsMesh: THREE.InstancedMesh;
  cloudData: { x: number; y: number; z: number; sx: number; sy: number; sz: number; speed: number }[];
  foliageMesh: THREE.InstancedMesh | null;
  foliageData: { x: number; y: number; z: number; scale: number; phase: number }[];
}

function createStarGeometry(outerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : outerR * 0.46;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: outerR * 0.1,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildCompositeProp(
  prop: PropDef,
  waterfallMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const s = prop.scale ?? 1;
  g.position.set(prop.x, prop.y, prop.z);
  g.scale.setScalar(s);
  if (prop.rotY) g.rotation.y = prop.rotY;

  if (prop.kind === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 2.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85 })
    );
    trunk.position.y = 1.15;
    trunk.castShadow = true;
    g.add(trunk);

    const leafDark = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.62 });
    const leafLight = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.58 });
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.22, 16, 14), leafLight);
    c1.position.y = 2.75;
    c1.castShadow = true;
    g.add(c1);

    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 12), leafDark);
    c2.position.set(0.7, 2.25, 0.25);
    c2.castShadow = true;
    g.add(c2);

    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 12), leafDark);
    c3.position.set(-0.68, 2.35, -0.22);
    c3.castShadow = true;
    g.add(c3);

    const c4 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12), leafLight);
    c4.position.set(0.05, 3.45, 0.1);
    g.add(c4);
  } else if (prop.kind === 'bush') {
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    [
      [0, 0.48, 0, 0.58],
      [-0.45, 0.36, 0.12, 0.42],
      [0.45, 0.38, -0.1, 0.44],
    ].forEach(([bx, by, bz, br]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bushMat);
      b.position.set(bx, by, bz);
      b.castShadow = true;
      g.add(b);
    });
    const berryMat = new THREE.MeshStandardMaterial({ color: prop.color ?? 0xf472b6, roughness: 0.35 });
    [
      [0.2, 0.72, 0.46],
      [-0.28, 0.55, 0.42],
      [0.42, 0.52, 0.28],
    ].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), berryMat);
      fl.position.set(fx, fy, fz);
      g.add(fl);
    });
  } else if (prop.kind === 'giantFlower') {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, 1.85, 10),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 })
    );
    stem.position.y = 0.92;
    g.add(stem);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    [-1, 1].forEach((side) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), leafMat);
      leaf.scale.set(1.4, 0.22, 0.7);
      leaf.position.set(side * 0.3, 0.75, 0);
      leaf.rotation.z = side * 0.35;
      g.add(leaf);
    });

    const petalMat = new THREE.MeshStandardMaterial({
      color: prop.color ?? 0xf472b6,
      roughness: 0.42,
    });
    const head = new THREE.Group();
    head.position.set(0, 1.9, 0);
    head.rotation.x = 0.35;
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), petalMat);
      p.scale.set(1, 0.32, 1.35);
      const a = (i / 6) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      p.rotation.y = -a;
      head.add(p);
    }
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
    );
    head.add(center);
    g.add(head);
  } else if (prop.kind === 'mushroom' || prop.kind === 'glowLotus') {
    const isLotus = prop.kind === 'glowLotus';
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.36, 1.15, 14),
      new THREE.MeshStandardMaterial({ color: isLotus ? 0xa5f3fc : 0xfef3c7, roughness: 0.65 })
    );
    stem.position.y = 0.57;
    g.add(stem);

    const capColor = prop.color ?? 0xef4444;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({
        color: capColor,
        roughness: 0.35,
        emissive: isLotus ? capColor : 0x000000,
        emissiveIntensity: isLotus ? 0.45 : 0,
      })
    );
    cap.position.y = 1.05;
    cap.castShadow = true;
    g.add(cap);

    const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    for (let i = 0; i < 5; i++) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), spotMat);
      spot.scale.set(1, 0.55, 1);
      const a = (i / 5) * Math.PI * 2;
      spot.position.set(Math.cos(a) * 0.52, 1.48, Math.sin(a) * 0.52);
      g.add(spot);
    }
  } else if (prop.kind === 'waterfall') {
    // Rocky cliff chute + animated cascading water + white splash foam
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const backCliff = new THREE.Mesh(new THREE.BoxGeometry(4.2, 8.5, 2.2), cliffMat);
    backCliff.position.set(0, 4.0, -1.0);
    g.add(backCliff);

    const topGrass = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.6, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 })
    );
    topGrass.position.set(0, 8.2, -1.0);
    g.add(topGrass);

    const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 8.4), waterfallMat);
    fall.position.set(0, 4.1, 0.14);
    g.add(fall);

    const foamMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    });
    for (let i = -2; i <= 2; i++) {
      const foam = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), foamMat);
      foam.scale.set(1.2, 0.55, 1.1);
      foam.position.set(i * 0.6, 0.15, 0.35 + (Math.abs(i) % 2) * 0.25);
      g.add(foam);
    }
  } else if (prop.kind === 'floatingIsland') {
    const turf = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.1, 0.85, 16),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 })
    );
    turf.position.y = 0;
    g.add(turf);

    const rock = new THREE.Mesh(
      new THREE.ConeGeometry(3.0, 4.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
    );
    rock.rotation.x = Math.PI;
    rock.position.y = -2.45;
    g.add(rock);

    // Small scenic tree + waterfall ribbon on floating island
    const miniTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    miniTrunk.position.set(-0.8, 1.1, 0);
    g.add(miniTrunk);
    const miniCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.62 })
    );
    miniCrown.position.set(-0.8, 2.2, 0);
    g.add(miniCrown);

    const miniFall = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 4.5), waterfallMat);
    miniFall.position.set(1.2, -2.1, 2.75);
    g.add(miniFall);
  } else if (prop.kind === 'pinkCastle') {
    // Grand Fairytale Pink & White Magic Castle on the Horizon!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.45 });
    const pinkRoofMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.35 });
    const softPinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.78 });

    // Castle green hillside base
    const hill = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 17, 7, 16),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 })
    );
    hill.position.y = 3.2;
    g.add(hill);

    // Waterfall cascading down front of castle hill
    const castleFall = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 10), waterfallMat);
    castleFall.position.set(0, 2.5, 13.5);
    castleFall.rotation.x = -0.22;
    g.add(castleFall);

    // Main Keep
    const keep = new THREE.Mesh(new THREE.BoxGeometry(12, 7.5, 7), stoneMat);
    keep.position.set(0, 10.2, 0);
    g.add(keep);

    // Arched Golden Gate
    const gate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 0.5, 16),
      goldMat
    );
    gate.rotation.x = Math.PI / 2;
    gate.position.set(0, 8.6, 3.55);
    g.add(gate);

    // Towers & Pink Conical Roofs
    const towers = [
      { x: -6.2, z: 2.5, r: 1.5, h: 10 },
      { x: 6.2, z: 2.5, r: 1.5, h: 10 },
      { x: -3.2, z: -1.2, r: 1.65, h: 13.5 },
      { x: 3.2, z: -1.2, r: 1.65, h: 13.5 },
      { x: 0, z: -2.0, r: 2.1, h: 17.5 },
    ];
    towers.forEach((tw, idx) => {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tw.r * 0.92, tw.r, tw.h, 14),
        idx % 2 === 0 ? stoneMat : softPinkMat
      );
      body.position.set(tw.x, 6.5 + tw.h * 0.5, tw.z);
      g.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(tw.r * 1.24, tw.r * 2.5, 14), pinkRoofMat);
      roof.position.set(tw.x, 6.5 + tw.h + tw.r * 1.15, tw.z);
      g.add(roof);

      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
      spire.position.set(tw.x, 6.5 + tw.h + tw.r * 2.55, tw.z);
      g.add(spire);
    });
  } else if (prop.kind === 'volcanoRock') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.88 });
    const base = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 6), rockMat);
    base.position.y = 1.1;
    base.castShadow = true;
    g.add(base);

    const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), rockMat);
    sideRock.position.set(0.75, 0.5, 0.2);
    g.add(sideRock);

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.8 })
    );
    ember.position.set(0, 2.1, 0);
    g.add(ember);
  } else if (prop.kind === 'pineSnow') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    trunk.position.y = 0.7;
    g.add(trunk);

    const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    [1.4, 2.2, 2.9].forEach((py, idx) => {
      const r = 1.15 - idx * 0.25;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.1, 10), pineMat);
      cone.position.y = py;
      cone.castShadow = true;
      g.add(cone);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.7, 0.45, 10), snowMat);
      cap.position.y = py + 0.36;
      g.add(cap);
    });
  } else if (prop.kind === 'crystal') {
    const crysMat = new THREE.MeshPhysicalMaterial({
      color: prop.color ?? 0x38bdf8,
      emissive: prop.color ?? 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.25,
    });
    const main = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crysMat);
    main.scale.set(0.65, 1.9, 0.65);
    main.position.y = 1.2;
    g.add(main);

    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crysMat);
    sub.scale.set(0.6, 1.5, 0.6);
    sub.position.set(0.5, 0.75, 0.2);
    sub.rotation.z = -0.35;
    g.add(sub);
  } else if (prop.kind === 'castleTower') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.7 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 3.6, 12), stoneMat);
    body.position.y = 1.8;
    body.castShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 12), roofMat);
    roof.position.y = 4.35;
    g.add(roof);

    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), goldMat);
    spire.position.y = 5.35;
    g.add(spire);
  } else if (prop.kind === 'arch') {
    const mat = new THREE.MeshStandardMaterial({ color: prop.color ?? 0x16a34a, roughness: 0.7 });
    [-1.2, 1.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 2.8, 10), mat);
      col.position.set(px, 1.4, 0);
      g.add(col);
    });
    const top = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.25, 10, 18, Math.PI), mat);
    top.position.set(0, 2.8, 0);
    g.add(top);
  } else if (prop.kind === 'lantern') {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.12, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.4 })
    );
    post.position.y = 1.1;
    g.add(post);

    const glow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: prop.color ?? 0xfacc15,
        emissive: prop.color ?? 0xfacc15,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    glow.position.y = 2.35;
    g.add(glow);
  }

  return g;
}

function buildEnemyMesh(def: EnemyDef): THREE.Group {
  const g = new THREE.Group();
  g.position.set(def.x, def.y, def.z);

  const mainMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.42 });
  const accMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.38 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  if (def.kind === 'walker') {
    // Grumpy cute brown chestnut creature (matching splash image bottom-right!)
    const stemBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.46, 14), accMat);
    stemBody.position.y = 0.34;
    stemBody.castShadow = true;
    g.add(stemBody);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      mainMat
    );
    cap.scale.set(1.12, 0.9, 1.0);
    cap.position.y = 0.56;
    cap.castShadow = true;
    g.add(cap);

    [-0.22, 0.22].forEach((fx, idx) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mainMat);
      foot.scale.set(1, 0.72, 1.3);
      foot.position.set(fx, 0.12, 0.14);
      g.add(foot);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      eye.scale.set(0.85, 1.15, 0.6);
      eye.position.set(fx * 0.85, 0.64, 0.48);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
      pupil.position.set(0, 0, 0.05);
      eye.add(pupil);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), darkMat);
      brow.position.set(fx * 0.85, 0.76, 0.51);
      brow.rotation.z = idx === 0 ? -0.28 : 0.28;
      g.add(brow);
    });
  } else if (def.kind === 'mushroom') {
    // Cute Living Spotted Mushroom!
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.55, 14), accMat);
    stem.position.y = 0.28;
    stem.castShadow = true;
    g.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mainMat
    );
    cap.position.y = 0.52;
    cap.castShadow = true;
    g.add(cap);

    for (let i = 0; i < 4; i++) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), whiteMat);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      spot.position.set(Math.cos(a) * 0.36, 0.82, Math.sin(a) * 0.36);
      g.add(spot);
    }

    [-0.14, 0.14].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), darkMat);
      eye.scale.set(0.8, 1.3, 0.8);
      eye.position.set(ex, 0.34, 0.33);
      g.add(eye);
    });
  } else if (def.kind === 'slime') {
    // Glossy Colorful Bouncy Slime!
    const slimeMat = new THREE.MeshPhysicalMaterial({
      color: def.color,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      slimeMat
    );
    dome.scale.set(1.15, 0.95, 1.15);
    dome.position.y = 0.08;
    dome.castShadow = true;
    g.add(dome);

    [-0.18, 0.18].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), whiteMat);
      eye.position.set(ex, 0.38, 0.48);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
      pupil.position.set(0, 0, 0.06);
      eye.add(pupil);
    });
  } else if (def.kind === 'flyer') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), mainMat);
    body.position.y = 0.45;
    body.castShadow = true;
    g.add(body);

    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.CircleGeometry(0.44, 12), wingMat);
      wing.position.set(side * 0.46, 0.62, 0);
      wing.scale.set(1.35, 0.72, 1);
      wing.rotation.y = side * 0.4;
      wing.name = 'wing';
      g.add(wing);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), whiteMat);
      eye.position.set(side * 0.18, 0.5, 0.39);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkMat);
      pupil.position.set(0, 0, 0.06);
      eye.add(pupil);
    });
  } else {
    // guardian (horned cute monster protecting secret treasure)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.0, 14), mainMat);
    body.position.y = 0.58;
    body.castShadow = true;
    g.add(body);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.75), accMat);
    crest.position.y = 1.08;
    g.add(crest);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 8), accMat);
      horn.position.set(side * 0.36, 1.32, 0);
      horn.rotation.z = side * -0.35;
      g.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), whiteMat);
      eye.position.set(side * 0.22, 0.72, 0.54);
      g.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), darkMat);
      pupil.position.set(0, 0, 0.07);
      eye.add(pupil);
    });
  }

  return g;
}

function buildBossMesh(def: BossDef): THREE.Group {
  const g = new THREE.Group();
  g.position.set(def.x, def.y, def.z);

  const mainMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.4 });
  const accMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.3, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.75 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.45, 22, 18), mainMat);
  torso.position.y = 1.45;
  torso.castShadow = true;
  g.add(torso);

  if (def.kind === 'mushroomKing') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.85, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mainMat
    );
    cap.position.y = 2.15;
    cap.castShadow = true;
    g.add(cap);
  } else if (def.kind === 'magmaDragon') {
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 4), accMat);
      wing.position.set(side * 1.5, 2.1, -0.4);
      wing.rotation.z = side * -0.9;
      g.add(wing);
    });
  } else if (def.kind === 'snowGolem') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 18), mainMat);
    head.position.y = 2.8;
    g.add(head);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.22, 10, 18), accMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.25;
    g.add(scarf);
  } else if (def.kind === 'enchantedFlora') {
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 12), accMat);
      p.scale.set(1, 0.35, 1.4);
      const a = (i / 8) * Math.PI * 2;
      p.position.set(Math.cos(a) * 1.55, 2.35, Math.sin(a) * 1.55);
      p.rotation.y = -a;
      g.add(p);
    }
  } else {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.3, 16), mainMat);
    hat.position.y = 3.2;
    g.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.14, 20), accMat);
    brim.position.y = 2.3;
    g.add(brim);
  }

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.52, 0.45, 6), goldMat);
  crown.position.y = def.kind === 'shadowWizard' ? 4.3 : 3.25;
  g.add(crown);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), whiteMat);
    eye.position.set(side * 0.52, 1.65, 1.28);
    g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), darkMat);
    pupil.position.set(0, 0, 0.16);
    eye.add(pupil);
  });

  return g;
}

export function buildWorldScene(
  world: WorldConfig,
  scene: THREE.Scene,
  maxAniso: number
): BuiltWorld {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Sky dome & Fog
  const skyTex = createSkyDomeTexture(world.skyTop, world.skyBottom);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(580, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  worldGroup.add(skyDome);

  scene.background = new THREE.Color(world.skyBottom);
  scene.fog = new THREE.FogExp2(world.fogColor, world.fogDensity);

  // Soft Fluffy Drifting Clouds (InstancedMesh)
  const cloudGeo = new THREE.SphereGeometry(1, 12, 10);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: world.id === 'volcano' ? 0xfed7aa : world.id === 'enchanted' ? 0xe9d5ff : 0xffffff,
    roughness: 0.9,
    emissive: 0xffffff,
    emissiveIntensity: world.id === 'flowers' || world.id === 'ice' ? 0.28 : 0.08,
    fog: false,
  });
  const cloudPuffs: { x: number; y: number; z: number; sx: number; sy: number; sz: number; speed: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const cx = (i % 2 === 0 ? 1 : -1) * (28 + ((i * 29) % 130));
    const cy = 32 + ((i * 9) % 24);
    const cz = 20 - i * 14;
    const spd = 1.4 + (i % 4) * 0.55;
    cloudPuffs.push({ x: cx, y: cy, z: cz, sx: 6.4, sy: 3.0, sz: 4.2, speed: spd });
    cloudPuffs.push({ x: cx - 4.8, y: cy - 0.6, z: cz + 0.6, sx: 4.5, sy: 2.3, sz: 3.4, speed: spd });
    cloudPuffs.push({ x: cx + 5.0, y: cy - 0.5, z: cz - 0.5, sx: 4.6, sy: 2.4, sz: 3.5, speed: spd });
  }
  const cloudsMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudPuffs.length);
  cloudsMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  cloudPuffs.forEach((c, idx) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.scale.set(c.sx, c.sy, c.sz);
    dummy.updateMatrix();
    cloudsMesh.setMatrixAt(idx, dummy.matrix);
  });
  cloudsMesh.instanceMatrix.needsUpdate = true;
  cloudsMesh.computeBoundingSphere();
  worldGroup.add(cloudsMesh);

  // Distant Mountain Range Horizon (Natural Outdoor Perimeter)
  const horizonMat = new THREE.MeshStandardMaterial({
    color: world.id === 'flowers' ? 0x4ade80 : world.groundColor,
    roughness: 0.85,
  });
  const cliffHorizonMat = new THREE.MeshStandardMaterial({
    color: world.id === 'flowers' ? 0x16a34a : world.platformColor,
    roughness: 0.85,
  });
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    const dist = 280 + (i % 3) * 42;
    const h = 44 + (i % 4) * 20;
    const mound = new THREE.Mesh(
      new THREE.ConeGeometry(46 + (i % 3) * 14, h, 8),
      i % 2 === 0 ? horizonMat : cliffHorizonMat
    );
    mound.position.set(Math.cos(angle) * dist, world.hazardY + h * 0.42, -135 + Math.sin(angle) * dist);
    worldGroup.add(mound);
  }

  // Shimmering Hazard Plane (Water / Lava / IceWater / Mist / StarVoid)
  const hazardTex = createHazardTexture(world.hazardType, maxAniso);
  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: world.hazardType === 'lava' ? 0.45 : 0.16,
    metalness: world.hazardType === 'water' || world.hazardType === 'iceWater' ? 0.35 : 0.05,
    emissive: world.hazardType === 'lava' ? 0xea580c : 0x000000,
    emissiveIntensity: world.hazardType === 'lava' ? 0.45 : 0,
  });
  const hazardMesh = new THREE.Mesh(new THREE.PlaneGeometry(920, 920), hazardMat);
  hazardMesh.rotation.x = -Math.PI / 2;
  hazardMesh.position.set(0, world.hazardY, -135);
  hazardMesh.receiveShadow = true;
  worldGroup.add(hazardMesh);

  // Waterfall Texture (Shared & Animated)
  const waterfallTex = createWaterfallTexture(maxAniso);
  const waterfallMat = new THREE.MeshStandardMaterial({
    map: waterfallTex,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.25,
    roughness: 0.18,
    transparent: true,
    opacity: 0.9,
  });

  // Platforms with Layered Grass Top + Sculpted Cliff Sides + Wooden Bridge Railings + Bouncy Mushroom Stems
  const platTexCache = new Map<string, THREE.CanvasTexture>();
  const getPlatTex = (kind: string) => {
    if (!platTexCache.has(kind)) {
      platTexCache.set(kind, createPlatformTexture(world.id, kind, maxAniso));
    }
    return platTexCache.get(kind)!;
  };
  const cliffSideTex = createCliffSideTexture(world.id, maxAniso);
  const cliffSideMat = new THREE.MeshStandardMaterial({ map: cliffSideTex, roughness: 0.8 });
  const bottomEarthMat = new THREE.MeshStandardMaterial({
    color: world.id === 'flowers' ? 0x78350f : world.groundColor,
    roughness: 0.9,
  });
  const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const woodRailMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.72 });

  const platforms: RuntimePlatform[] = world.platforms.map((def) => {
    const isBouncy = def.kind === 'bouncy';
    const isIce = def.kind === 'ice';
    const isBridge = def.kind === 'bridge';
    const tex = getPlatTex(def.kind);
    const topMat = new THREE.MeshStandardMaterial({
      map: isBouncy ? null : tex,
      color: isBouncy ? def.color ?? 0xf43f5e : 0xffffff,
      roughness: isIce ? 0.14 : isBouncy ? 0.35 : 0.7,
      metalness: isIce ? 0.18 : 0.04,
    });

    const geo = isBouncy
      ? new THREE.CylinderGeometry(def.w * 0.52, def.w * 0.44, def.h * 0.65, 22)
      : new THREE.BoxGeometry(def.w, def.h, def.d);

    const meshMat =
      isBouncy || isIce || isBridge || def.kind === 'secret'
        ? topMat
        : [cliffSideMat, cliffSideMat, topMat, bottomEarthMat, cliffSideMat, cliffSideMat];

    const mesh = new THREE.Mesh(geo, meshMat);
    mesh.position.set(def.x, def.y, def.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (isBouncy) {
      const capSpot = new THREE.Mesh(
        new THREE.TorusGeometry(def.w * 0.36, 0.13, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      capSpot.rotation.x = Math.PI / 2;
      capSpot.position.y = def.h * 0.34;
      mesh.add(capSpot);

      const mushStem = new THREE.Mesh(
        new THREE.CylinderGeometry(def.w * 0.24, def.w * 0.3, 1.8, 14),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
      );
      mushStem.position.y = -1.05;
      mesh.add(mushStem);
    } else if (isBridge) {
      // Wooden posts and side railings along Z edges so front/back stay open
      [-def.w * 0.46, def.w * 0.46].forEach((rx) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, def.d),
          woodRailMat
        );
        rail.position.set(rx, def.h * 0.5 + 0.7, 0);
        mesh.add(rail);

        const steps = Math.max(2, Math.round(def.d / 3));
        for (let s = 0; s <= steps; s++) {
          const pz = -def.d * 0.45 + (s / steps) * def.d * 0.9;
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.13, 0.9, 8),
            woodPostMat
          );
          post.position.set(rx, def.h * 0.5 + 0.42, pz);
          post.castShadow = true;
          mesh.add(post);
        }
      });
    } else if (def.kind === 'solid' || def.kind === 'arena') {
      // Tapered rocky/earthen island belly under elevated platforms
      const rockUnderside = new THREE.Mesh(
        new THREE.ConeGeometry(Math.min(def.w, def.d) * 0.48, Math.min(4.2, Math.max(2.0, def.w * 0.35)), 8),
        bottomEarthMat
      );
      rockUnderside.rotation.x = Math.PI;
      rockUnderside.position.y = -def.h * 0.5 - 1.2;
      mesh.add(rockUnderside);
    }

    worldGroup.add(mesh);
    return {
      def,
      mesh,
      basePos: new THREE.Vector3(def.x, def.y, def.z),
      prevPos: new THREE.Vector3(def.x, def.y, def.z),
      deltaPos: new THREE.Vector3(),
      bounceAnim: 0,
    };
  });

  // Scatter Voluminous Swaying Flowers / Grass Tufts across solid & arena platforms (InstancedMesh)
  const foliageItems: { x: number; y: number; z: number; scale: number; phase: number; color: number }[] = [];
  const flowerPalette =
    world.id === 'flowers'
      ? [0xf472b6, 0xfacc15, 0xffffff, 0x34d399, 0xfb7185]
      : world.id === 'enchanted'
      ? [0xe879f9, 0x67e8f9, 0xc084fc]
      : world.id === 'ice'
      ? [0xe0f2fe, 0xbae6fd]
      : [];

  if (flowerPalette.length > 0) {
    world.platforms.forEach((p, pIdx) => {
      if (p.kind !== 'solid' && p.kind !== 'arena') return;
      const count = Math.min(28, Math.max(8, Math.round((p.w * p.d) / 11)));
      for (let i = 0; i < count; i++) {
        // Place along edges so the center running lane looks clean & scenic
        const side = i % 2 === 0 ? 1 : -1;
        const rx = side * (p.w * (0.28 + ((i * 37) % 18) * 0.01));
        const rz = (((i * 71 + pIdx * 19) % 100) / 100 - 0.5) * (p.d * 0.8);
        foliageItems.push({
          x: p.x + rx,
          y: p.y + p.h * 0.5 + 0.18,
          z: p.z + rz,
          scale: 0.75 + ((i * 23) % 5) * 0.14,
          phase: i * 0.9 + pIdx,
          color: flowerPalette[(i + pIdx) % flowerPalette.length],
        });
      }
    });
  }

  let foliageMesh: THREE.InstancedMesh | null = null;
  if (foliageItems.length > 0) {
    const fGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const fMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    foliageMesh = new THREE.InstancedMesh(fGeo, fMat, foliageItems.length);
    foliageMesh.frustumCulled = false;
    const tmpColor = new THREE.Color();
    foliageItems.forEach((fi, idx) => {
      dummy.position.set(fi.x, fi.y, fi.z);
      dummy.scale.set(fi.scale, fi.scale * 0.72, fi.scale);
      dummy.updateMatrix();
      foliageMesh!.setMatrixAt(idx, dummy.matrix);
      tmpColor.setHex(fi.color);
      foliageMesh!.setColorAt(idx, tmpColor);
    });
    foliageMesh.instanceMatrix.needsUpdate = true;
    if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
    foliageMesh.computeBoundingSphere();
    worldGroup.add(foliageMesh);
  }

  // Props
  world.props.forEach((p) => {
    worldGroup.add(buildCompositeProp(p, waterfallMat));
  });

  // Coins
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.88,
  });
  const coinInnerMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.22,
    metalness: 0.75,
  });
  const coins: RuntimeCoin[] = world.coins.map((c: CoinDef) => {
    const cg = new THREE.Group();
    cg.position.set(c.x, c.y, c.z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.12, 20), coinMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    cg.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), coinInnerMat);
    cg.add(rim);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.15), coinInnerMat);
    cg.add(inner);
    worldGroup.add(cg);
    return { mesh: cg, baseY: c.y, collected: false, value: c.value ?? 1 };
  });

  // 3D Extruded Golden Stars with Cute Eyes
  const starGeo = createStarGeometry(0.62, 0.22);
  const starMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.48,
    roughness: 0.15,
    metalness: 0.65,
    clearcoat: 1,
  });
  const starEyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const stars: RuntimeStar[] = world.stars.map((s: StarDef) => {
    const sg = new THREE.Group();
    sg.position.set(s.x, s.y, s.z);
    const body = new THREE.Mesh(starGeo, starMat);
    body.castShadow = true;
    sg.add(body);
    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), starEyeMat);
      eye.scale.set(0.75, 1.5, 0.5);
      eye.position.set(ex, 0.04, 0.15);
      sg.add(eye);
    });
    worldGroup.add(sg);
    return { id: s.id, mesh: sg, baseY: s.y, collected: false };
  });

  // Mystery Boxes
  const mbTex = createMysteryBoxTexture(maxAniso);
  const mysteryBoxes: RuntimeMysteryBox[] = world.mysteryBoxes.map((mb) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.18, 1.18),
      new THREE.MeshStandardMaterial({ map: mbTex, roughness: 0.32, metalness: 0.18 })
    );
    mesh.position.set(mb.x, mb.y, mb.z);
    mesh.castShadow = true;
    worldGroup.add(mesh);
    return { def: mb, mesh, baseY: mb.y, hit: false, bounceT: 0 };
  });

  // Treasure Chests
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 });
  const chests: RuntimeChest[] = world.chests.map((ch: ChestDef) => {
    const group = new THREE.Group();
    group.position.set(ch.x, ch.y, ch.z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.9), woodMat);
    base.position.y = 0.35;
    base.castShadow = true;
    group.add(base);

    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.08), trimGoldMat);
    lock.position.set(0, 0.56, 0.46);
    group.add(lock);

    const lid = new THREE.Group();
    lid.position.set(0, 0.7, -0.45);
    const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.32, 12, 1, false, 0, Math.PI), woodMat);
    lidMesh.rotation.z = Math.PI / 2;
    lidMesh.position.set(0, 0, 0.45);
    lid.add(lidMesh);
    group.add(lid);

    worldGroup.add(group);
    return { def: ch, group, lid, opened: false, openAnim: 0 };
  });

  // Checkpoints
  const checkpoints: RuntimeCheckpoint[] = world.checkpoints.map((cp) => {
    const group = new THREE.Group();
    group.position.set(cp.x, cp.y, cp.z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 3.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 })
    );
    pole.position.y = 1.6;
    pole.castShadow = true;
    group.add(pole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.65, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    flag.position.set(0.55, 2.75, 0);
    group.add(flag);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, emissive: 0x000000 })
    );
    orb.position.y = 3.32;
    group.add(orb);

    worldGroup.add(group);
    return { def: cp, group, flag, orb, activated: false };
  });

  // Enemies
  const enemies: RuntimeEnemy[] = world.enemies.map((def, idx) => {
    const group = buildEnemyMesh(def);
    worldGroup.add(group);
    return {
      def,
      group,
      basePos: new THREE.Vector3(def.x, def.y, def.z),
      hp: def.hp,
      alive: true,
      squashT: 0,
      dir: 1,
      phase: idx * 1.3,
    };
  });

  // Boss
  const bossGroup = buildBossMesh(world.boss);
  worldGroup.add(bossGroup);
  const shockwaveMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.1, 32),
    new THREE.MeshBasicMaterial({
      color: world.boss.accentColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    })
  );
  shockwaveMesh.rotation.x = -Math.PI / 2;
  shockwaveMesh.position.set(world.boss.x, world.boss.y + 0.15, world.boss.z);
  shockwaveMesh.visible = false;
  worldGroup.add(shockwaveMesh);

  const boss: RuntimeBoss = {
    def: world.boss,
    group: bossGroup,
    hp: world.boss.hp,
    maxHp: world.boss.hp,
    active: false,
    defeated: false,
    invulnTimer: 0,
    attackTimer: 1.8,
    velY: 0,
    grounded: true,
    baseY: world.boss.y,
    shockwaveMesh,
    shockwaveRadius: 1,
    shockwaveActive: false,
    squashT: 0,
  };

  // Goal Portal
  const goalGroup = new THREE.Group();
  goalGroup.position.set(world.goal.x, world.goal.y, world.goal.z);

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.28, 12, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 })
  );
  arch.position.y = 1.8;
  goalGroup.add(arch);

  [-2.1, 2.1].forEach((px) => {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 2.2, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    pillar.position.set(px, 0.8, 0);
    goalGroup.add(pillar);
  });

  const goalBeacon = new THREE.Mesh(
    starGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.1,
      metalness: 0.5,
      transparent: true,
      opacity: 0.35,
    })
  );
  goalBeacon.scale.setScalar(1.45);
  goalBeacon.position.y = 2.0;
  goalGroup.add(goalBeacon);
  worldGroup.add(goalGroup);

  // InstancedMesh Ambient Particles (petals, snow, embers, fireflies, sparkles)
  const particleCount = 150;
  const pGeo = new THREE.OctahedronGeometry(0.16, 0);
  const pMat = new THREE.MeshBasicMaterial({
    color:
      world.id === 'ice'
        ? 0xffffff
        : world.id === 'volcano'
        ? 0xf97316
        : world.id === 'flowers'
        ? 0xf9a8d4
        : 0xfde047,
    transparent: true,
    opacity: 0.85,
  });
  const ambientParticles = new THREE.InstancedMesh(pGeo, pMat, particleCount);
  ambientParticles.frustumCulled = false;
  const particleData: { x: number; y: number; z: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < particleCount; i++) {
    const px = (Math.random() - 0.5) * 96;
    const py = Math.random() * 18 + 0.5;
    const pz = -Math.random() * 270 + 14;
    particleData.push({
      x: px,
      y: py,
      z: pz,
      speed: 1.0 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    });
    dummy.position.set(px, py, pz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    ambientParticles.setMatrixAt(i, dummy.matrix);
  }
  ambientParticles.instanceMatrix.needsUpdate = true;
  ambientParticles.computeBoundingSphere();
  worldGroup.add(ambientParticles);

  return {
    worldGroup,
    platforms,
    coins,
    stars,
    mysteryBoxes,
    chests,
    checkpoints,
    enemies,
    boss,
    goalGroup,
    goalBeacon,
    hazardMesh,
    hazardTex,
    waterfallTex,
    ambientParticles,
    particleData,
    cloudsMesh,
    cloudData: cloudPuffs,
    foliageMesh,
    foliageData: foliageItems.map(({ x, y, z, scale, phase }) => ({ x, y, z, scale, phase })),
  };
}
