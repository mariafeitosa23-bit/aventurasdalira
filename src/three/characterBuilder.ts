import * as THREE from 'three';
import { CustomizationState } from '../types/game';
import { createCheekBlushTexture, createFabricTexture } from './textures';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'doubleJump'
  | 'fall'
  | 'land'
  | 'collect'
  | 'celebrate'
  | 'float'
  | 'dance'
  | 'hurt';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairExtras: THREE.Object3D[];
  bowGroup: THREE.Group | null;
  backpackGroup: THREE.Group | null;
  skirtGroup: THREE.Group | null;
  wingsGroup: THREE.Group | null;
  capeGroup: THREE.Group | null;
  haloGroup: THREE.Group | null;
  tailGroup: THREE.Group | null;
  shieldMesh: THREE.Mesh;
  starAuraGroup: THREE.Group;
  floatWings: THREE.Group;
  eyes: THREE.Group[];
  happyEyes: THREE.Group[];
  mouthSmile: THREE.Object3D;
  mouthOpen: THREE.Object3D;
  mouthSurprise: THREE.Object3D;
  brows: THREE.Mesh[];
  customization: CustomizationState;
}

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createStarMesh(
  outerR: number,
  depth: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(createStarShape(outerR, outerR * 0.46), {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.36,
    bevelSize: outerR * 0.09,
    bevelSegments: 2,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function createWingMesh(scale: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(
    0.35 * scale,
    0.45 * scale,
    0.9 * scale,
    0.48 * scale,
    0.95 * scale,
    0.1 * scale
  );
  shape.bezierCurveTo(
    0.9 * scale,
    -0.25 * scale,
    0.4 * scale,
    -0.32 * scale,
    0,
    -0.08 * scale
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds a smooth tapered tube along a 3D curve so hair locks, bangs, lashes,
 * and brows have organic volume and tapered curled tips.
 */
function createTaperedTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radiusFn: (t: number) => number,
  radialSegments = 10
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = Math.max(0.002, radiusFn(t));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const startCenterIdx = positions.length / 3;
  curve.getPointAt(0, P);
  positions.push(P.x, P.y, P.z);
  const startTan = curve.getTangentAt(0).negate();
  normals.push(startTan.x, startTan.y, startTan.z);
  uvs.push(0.5, 0);
  for (let i = 0; i < radialSegments; i++) {
    indices.push(startCenterIdx, i + 1, i);
  }

  const endCenterIdx = positions.length / 3;
  curve.getPointAt(1, P);
  positions.push(P.x, P.y, P.z);
  const endTan = curve.getTangentAt(1);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 1);
  const lastRingOffset = tubularSegments * (radialSegments + 1);
  for (let i = 0; i < radialSegments; i++) {
    indices.push(endCenterIdx, lastRingOffset + i, lastRingOffset + i + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createWavyLock(
  length: number,
  radius: number,
  ampX: number,
  ampZ: number,
  phase: number,
  mat: THREE.Material,
  outwardFlare = 0
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const waveX = Math.sin(t * Math.PI * 2.4 + phase) * ampX * Math.pow(t, 0.72);
    const waveZ = -Math.sin(t * Math.PI * 2.0 + phase * 0.7) * ampZ - t * 0.095;
    const curlTip = t > 0.72 ? Math.sin((t - 0.72) * Math.PI * 2.2) * 0.052 : 0;
    pts.push(
      new THREE.Vector3(
        waveX + outwardFlare * t * t,
        -t * length + curlTip * 0.35,
        waveZ - curlTip
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = createTaperedTubeGeometry(
    curve,
    24,
    (t) => {
      const swell = Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.52);
      const tip = Math.pow(1 - t, 0.68);
      return radius * (0.36 + 0.76 * swell) * (0.24 + 0.76 * tip);
    },
    10
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function createSculptedHeadGeometry(radius: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 40, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / radius;
    const nz = z / radius;

    // Adorable chubby anime/Pixar cheeks & soft curved jawline
    if (ny < 0.08 && ny > -0.7 && nz > 0) {
      const cheekWeight = Math.sin(((0.08 - ny) / 0.78) * Math.PI) * Math.pow(nz, 0.68);
      x *= 1 + cheekWeight * 0.1;
      z += cheekWeight * radius * 0.05;
    }

    // Dainty chin tuck
    if (ny < -0.58) {
      const chinFactor = (-0.58 - ny) / 0.42;
      x *= 1 - chinFactor * 0.16;
      y += chinFactor * radius * 0.048;
    }

    // Smooth forehead plane for glossy eye & bang placement
    if (ny > 0.1 && nz > 0.55) {
      z -= (nz - 0.55) * radius * 0.042;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createContouredLegGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.02),
    new THREE.Vector2(0.084, 0.0),
    new THREE.Vector2(0.082, -0.1),
    new THREE.Vector2(0.071, -0.2),
    new THREE.Vector2(0.064, -0.27),
    new THREE.Vector2(0.07, -0.35),
    new THREE.Vector2(0.056, -0.46),
    new THREE.Vector2(0.048, -0.54),
    new THREE.Vector2(0.01, -0.55),
  ].reverse();
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedSleeveGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.02),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.074, -0.07),
    new THREE.Vector2(0.082, -0.17),
    new THREE.Vector2(0.086, -0.24),
    new THREE.Vector2(0.066, -0.275),
    new THREE.Vector2(0.01, -0.28),
  ].reverse();
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedPleatMesh(mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-0.024, 0.135);
  shape.lineTo(0.024, 0.135);
  shape.quadraticCurveTo(0.048, 0, 0.056, -0.135);
  shape.quadraticCurveTo(0, -0.145, -0.056, -0.135);
  shape.quadraticCurveTo(-0.048, 0, -0.024, 0.135);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function createSculptedBowGroup(
  scale: number,
  bowMat: THREE.Material,
  knotMat: THREE.Material,
  hasCenterFlower = false,
  flowerMat?: THREE.Material
): THREE.Group {
  const bowGroup = new THREE.Group();

  const loopShape = new THREE.Shape();
  loopShape.moveTo(0, 0.015);
  loopShape.bezierCurveTo(0.08, 0.12, 0.25, 0.19, 0.295, 0.065);
  loopShape.bezierCurveTo(0.315, -0.02, 0.28, -0.135, 0.185, -0.125);
  loopShape.bezierCurveTo(0.1, -0.115, 0.04, -0.05, 0, -0.015);
  loopShape.closePath();

  const loopGeo = new THREE.ExtrudeGeometry(loopShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.026,
    bevelSegments: 4,
    curveSegments: 18,
  });
  loopGeo.translate(0, 0, -0.034);
  loopGeo.computeVertexNormals();

  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.02, 0);
  tailShape.lineTo(0.025, 0);
  tailShape.quadraticCurveTo(0.08, -0.14, 0.115, -0.26);
  tailShape.lineTo(0.032, -0.23);
  tailShape.lineTo(-0.022, -0.28);
  tailShape.quadraticCurveTo(-0.028, -0.14, -0.02, 0);
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  tailGeo.translate(0, 0, -0.01);

  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(loopGeo, bowMat);
    loop.scale.set(side * scale, scale, scale);
    loop.position.set(side * 0.02 * scale, 0.01, 0);
    loop.rotation.z = side * 0.16;
    loop.rotation.y = side * -0.24;
    loop.castShadow = true;
    bowGroup.add(loop);

    const crease = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012 * scale, 0.12 * scale, 4, 8),
      knotMat
    );
    crease.rotation.z = Math.PI / 2 - side * 0.18;
    crease.position.set(side * 0.115 * scale, 0.01, 0.044 * scale);
    bowGroup.add(crease);

    const tail = new THREE.Mesh(tailGeo, bowMat);
    tail.scale.set(side * scale, scale, scale);
    tail.position.set(side * 0.04 * scale, -0.02 * scale, -0.03 * scale);
    tail.rotation.z = side * -0.28;
    tail.rotation.x = 0.24;
    tail.castShadow = true;
    bowGroup.add(tail);
  });

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.072 * scale, 18, 14), knotMat);
  knot.scale.set(0.95, 1.08, 0.9);
  knot.position.set(0, 0.005, 0.015 * scale);
  knot.castShadow = true;
  bowGroup.add(knot);

  if (hasCenterFlower && flowerMat) {
    const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.055 * scale, 0), flowerMat);
    fl.position.set(0, 0.01, 0.068 * scale);
    bowGroup.add(fl);
  }

  return bowGroup;
}

export function buildCharacter(config: CustomizationState): CharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.77;
  root.add(bodyGroup);

  // Soft warm cartoon peach/caramel skin with gentle warmth in shadows
  const skinBaseColor = new THREE.Color(config.skinColor ?? '#ffdfc9');
  const skinEmissive = skinBaseColor.clone().multiplyScalar(0.92);
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinBaseColor,
    emissive: skinEmissive,
    emissiveIntensity: 0.06,
    roughness: 0.52,
    metalness: 0.02,
  });

  const topMat = new THREE.MeshPhysicalMaterial({
    color: config.topColor,
    roughness: 0.45,
    metalness: 0.03,
    sheen: 0.35,
    sheenColor: new THREE.Color(config.topAccentColor),
    sheenRoughness: 0.6,
  });

  const topAccentMat = new THREE.MeshPhysicalMaterial({
    color: config.topAccentColor,
    roughness: 0.36,
    metalness: 0.05,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffffff),
  });

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.03,
  });

  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.02,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.2,
    metalness: 0.75,
  });

  const hairBaseColor = new THREE.Color(config.hairColor);
  const hairSheenColor = hairBaseColor.clone().lerp(new THREE.Color(0xe0844c), 0.6);
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairBaseColor,
    roughness: 0.31,
    metalness: 0.05,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
    sheen: 0.55,
    sheenColor: hairSheenColor,
    sheenRoughness: 0.35,
  });

  // ==================== TORSO & TOPS ====================
  const midriffPts = [
    new THREE.Vector2(0.01, 0.06),
    new THREE.Vector2(0.172, 0.06),
    new THREE.Vector2(0.156, 0.14),
    new THREE.Vector2(0.152, 0.23),
    new THREE.Vector2(0.01, 0.24),
  ];
  const midriff = new THREE.Mesh(
    new THREE.LatheGeometry(midriffPts, 20),
    config.topStyle === 'hoodieStar' ? skinMat : topMat
  );
  midriff.castShadow = true;
  bodyGroup.add(midriff);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.14, 16), skinMat);
  neck.position.y = 0.5;
  bodyGroup.add(neck);

  if (config.topStyle === 'hoodieStar') {
    // Cropped contoured sporty hoodie / blouse (white with pink star & accents by default!)
    const jacketPts = [
      new THREE.Vector2(0.01, 0.155),
      new THREE.Vector2(0.212, 0.16),
      new THREE.Vector2(0.21, 0.25),
      new THREE.Vector2(0.198, 0.38),
      new THREE.Vector2(0.162, 0.465),
      new THREE.Vector2(0.085, 0.48),
    ];
    const jacket = new THREE.Mesh(new THREE.LatheGeometry(jacketPts, 26), topMat);
    jacket.castShadow = true;
    bodyGroup.add(jacket);

    // Ribbed matching hem along bottom of cropped hoodie
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.204, 0.025, 10, 26), topMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.165;
    bodyGroup.add(hem);

    // Rolled matching collar + draped hood behind shoulders (pink on cover)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.044, 12, 24), topMat);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.46, 0.015);
    bodyGroup.add(collar);

    const hoodBack = new THREE.Mesh(
      new THREE.TorusGeometry(0.186, 0.068, 12, 24, Math.PI * 1.25),
      topMat
    );
    hoodBack.rotation.x = Math.PI / 2 + 0.42;
    hoodBack.rotation.z = -Math.PI * 0.125;
    hoodBack.position.set(0, 0.44, -0.075);
    hoodBack.castShadow = true;
    bodyGroup.add(hoodBack);

    // Cute hoodie drawstrings with rounded tips + delicate front zip seam
    [-0.042, 0.042].forEach((dx, idx) => {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx, 0.445, 0.145),
        new THREE.Vector3(dx * 1.15, 0.37, 0.195),
        new THREE.Vector3(dx * 1.1, 0.31 - idx * 0.01, 0.19),
      ]);
      const cord = new THREE.Mesh(
        new THREE.TubeGeometry(cordCurve, 8, 0.01, 6, false),
        topAccentMat
      );
      bodyGroup.add(cord);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), topAccentMat);
      tip.position.set(dx * 1.1, 0.305 - idx * 0.01, 0.19);
      bodyGroup.add(tip);
    });

    const zipSeam = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.25, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.4 })
    );
    zipSeam.position.set(-0.025, 0.31, 0.202);
    bodyGroup.add(zipSeam);

    // Iconic raised 3D white star emblem on the chest matching the cover!
    const starBadge = createStarMesh(0.092, 0.024, topAccentMat);
    starBadge.position.set(0.055, 0.31, 0.204);
    starBadge.rotation.x = -0.14;
    starBadge.rotation.z = -0.12;
    starBadge.castShadow = true;
    bodyGroup.add(starBadge);
  } else {
    const upperPts = [
      new THREE.Vector2(0.01, 0.19),
      new THREE.Vector2(0.188, 0.2),
      new THREE.Vector2(0.184, 0.34),
      new THREE.Vector2(0.162, 0.46),
      new THREE.Vector2(0.085, 0.475),
    ];
    const upperTorso = new THREE.Mesh(new THREE.LatheGeometry(upperPts, 24), topMat);
    upperTorso.castShadow = true;
    bodyGroup.add(upperTorso);

    if (config.topStyle === 'blousePuff') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 10, 20), topAccentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.465;
      bodyGroup.add(collar);

      const ribbon = createStarMesh(0.065, 0.022, topAccentMat);
      ribbon.position.set(0, 0.35, 0.19);
      bodyGroup.add(ribbon);
    } else if (config.topStyle === 'bodicePrincess' || config.topStyle === 'bodiceFairy') {
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.175, 0.026, 8, 20),
        config.topStyle === 'bodicePrincess' ? goldMat : topAccentMat
      );
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.44;
      bodyGroup.add(trim);

      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.058, 0),
        new THREE.MeshPhysicalMaterial({
          color: config.topAccentColor,
          emissive: config.topAccentColor,
          emissiveIntensity: 0.35,
          roughness: 0.1,
          metalness: 0.3,
        })
      );
      gem.position.set(0, 0.34, 0.195);
      bodyGroup.add(gem);
    } else if (config.topStyle === 'jacketWinter') {
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.245, 0.44, 22), topMat);
      coat.position.y = 0.25;
      coat.castShadow = true;
      bodyGroup.add(coat);

      const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.062, 12, 20), whiteMat);
      furCollar.rotation.x = Math.PI / 2;
      furCollar.position.y = 0.47;
      bodyGroup.add(furCollar);

      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf43f8e, roughness: 0.85 });
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.048, 10, 18), scarfMat);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.y = 0.5;
      bodyGroup.add(scarfRing);

      const scarfTail = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.045, 0.22, 6, 10),
        scarfMat
      );
      scarfTail.position.set(0.1, 0.35, 0.215);
      scarfTail.rotation.z = -0.15;
      bodyGroup.add(scarfTail);
    } else if (config.topStyle === 'unicornSweater') {
      const sweater = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.42, 22), topMat);
      sweater.position.y = 0.25;
      sweater.castShadow = true;
      bodyGroup.add(sweater);

      const starBadge = createStarMesh(0.08, 0.025, goldMat);
      starBadge.position.set(0, 0.29, 0.21);
      bodyGroup.add(starBadge);
    } else if (config.topStyle === 'boyJacket') {
      const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.42, 22), topMat);
      jacket.position.y = 0.26;
      jacket.castShadow = true;
      bodyGroup.add(jacket);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 10, 22), topAccentMat);
      collar.rotation.x = Math.PI / 2 + 0.14;
      collar.position.set(0, 0.46, 0.01);
      bodyGroup.add(collar);

      const frontZip = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.3, 4, 8), topAccentMat);
      frontZip.position.set(0, 0.28, 0.198);
      bodyGroup.add(frontZip);

      const chestStar = createStarMesh(0.068, 0.02, topAccentMat);
      chestStar.position.set(0.085, 0.34, 0.195);
      chestStar.rotation.z = -0.1;
      bodyGroup.add(chestStar);
    } else if (config.topStyle === 'princeTunic') {
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.22, 0.46, 22), topMat);
      tunic.position.y = 0.24;
      tunic.castShadow = true;
      bodyGroup.add(tunic);

      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 8, 22), goldMat);
      sash.rotation.x = Math.PI / 2 + 0.42;
      sash.rotation.y = 0.35;
      sash.position.y = 0.32;
      bodyGroup.add(sash);

      const crest = createStarMesh(0.072, 0.022, goldMat);
      crest.position.set(0, 0.35, 0.205);
      bodyGroup.add(crest);
    } else {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.19, 0.08, 18), topAccentMat);
      stripe.position.y = 0.28;
      bodyGroup.add(stripe);
    }
  }

  // ==================== BOTTOMS (SCULPTED PLEATS, GOWNS, SHORTS, JEANS) ====================
  let skirtGroup: THREE.Group | null = null;
  const bColor = config.bottomColor;
  const bAcc = config.bottomAccentColor;

  let bottomTex: THREE.CanvasTexture | null = null;
  if (config.bottomStyle === 'floralSkirt') {
    bottomTex = createFabricTexture('floral', bColor, bAcc);
  } else if (config.bottomStyle === 'starGown') {
    bottomTex = createFabricTexture('stars', bColor, bAcc);
  } else if (config.bottomStyle === 'jeansCasual') {
    bottomTex = createFabricTexture('denim', bColor, bAcc);
  } else if (config.bottomStyle === 'unicornSkirt') {
    bottomTex = createFabricTexture('unicorn', bColor, bAcc);
  } else if (config.bottomStyle === 'winterSkirt') {
    bottomTex = createFabricTexture('winter', bColor, bAcc);
  } else if (config.bottomStyle === 'pleatedSkirt') {
    bottomTex = createFabricTexture('pleats', bColor, bAcc);
    bottomTex.repeat.set(3, 1);
  }

  const bottomMat = new THREE.MeshPhysicalMaterial({
    color: bottomTex ? 0xffffff : bColor,
    map: bottomTex,
    roughness: config.bottomStyle === 'princessGown' || config.bottomStyle === 'starGown' ? 0.34 : 0.55,
    metalness: config.bottomStyle === 'starGown' ? 0.15 : 0.03,
    sheen: 0.35,
    sheenColor: new THREE.Color(bAcc),
    sheenRoughness: 0.65,
  });

  if (
    config.bottomStyle === 'pleatedSkirt' ||
    config.bottomStyle === 'floralSkirt' ||
    config.bottomStyle === 'unicornSkirt' ||
    config.bottomStyle === 'winterSkirt'
  ) {
    skirtGroup = new THREE.Group();
    skirtGroup.position.y = 0.08;

    const waistband = new THREE.Mesh(
      new THREE.TorusGeometry(0.182, 0.034, 10, 26),
      bottomMat
    );
    waistband.rotation.x = Math.PI / 2;
    waistband.position.y = 0.02;
    skirtGroup.add(waistband);

    const safetyShorts = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 16, 12),
      whiteMat
    );
    safetyShorts.scale.set(1.0, 0.65, 0.92);
    safetyShorts.position.y = -0.11;
    skirtGroup.add(safetyShorts);

    // Flared Lathe skirt base
    const skirtPts = [
      new THREE.Vector2(0.175, 0.02),
      new THREE.Vector2(0.23, -0.06),
      new THREE.Vector2(0.32, -0.17),
      new THREE.Vector2(0.385, -0.28),
    ];
    const mainSkirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 32), bottomMat);
    mainSkirt.castShadow = true;
    skirtGroup.add(mainSkirt);

    if (config.bottomStyle === 'pleatedSkirt') {
      // Sculpted rounded overlapping wedge pleats around the skirt!
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const pleat = createSculptedPleatMesh(bottomMat);
        pleat.position.set(Math.cos(a) * 0.275, -0.14, Math.sin(a) * 0.275);
        pleat.rotation.y = -a + Math.PI / 2;
        pleat.rotation.x = -0.52;
        skirtGroup.add(pleat);
      }
      const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.372, 0.016, 8, 32), whiteMat);
      hemRing.rotation.x = Math.PI / 2;
      hemRing.position.y = -0.275;
      skirtGroup.add(hemRing);
    } else if (config.bottomStyle === 'winterSkirt') {
      const furHem = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 10, 24), whiteMat);
      furHem.rotation.x = Math.PI / 2;
      furHem.position.y = -0.28;
      skirtGroup.add(furHem);
    } else if (config.bottomStyle === 'floralSkirt') {
      const fMat = new THREE.MeshStandardMaterial({ color: bAcc, roughness: 0.4 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), fMat);
        fl.position.set(Math.cos(a) * 0.36, -0.24, Math.sin(a) * 0.36);
        skirtGroup.add(fl);
      }
    }

    bodyGroup.add(skirtGroup);
  } else if (config.bottomStyle === 'princessGown' || config.bottomStyle === 'starGown') {
    skirtGroup = new THREE.Group();
    skirtGroup.position.y = 0.06;

    const points = [
      new THREE.Vector2(0.18, 0.02),
      new THREE.Vector2(0.28, -0.12),
      new THREE.Vector2(0.45, -0.35),
      new THREE.Vector2(0.54, -0.58),
      new THREE.Vector2(0.02, -0.58),
    ];
    const gownGeo = new THREE.LatheGeometry(points, 30);
    const gown = new THREE.Mesh(gownGeo, bottomMat);
    gown.castShadow = true;
    skirtGroup.add(gown);

    const peplumMat = new THREE.MeshStandardMaterial({
      color: bAcc,
      roughness: 0.25,
      metalness: 0.5,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), peplumMat);
      petal.scale.set(1.2, 0.85, 0.55);
      petal.position.set(Math.cos(a) * 0.26, -0.1, Math.sin(a) * 0.26);
      petal.rotation.y = -a + Math.PI / 2;
      skirtGroup.add(petal);
    }

    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.025, 8, 32), goldMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = -0.57;
    skirtGroup.add(hemTrim);

    bodyGroup.add(skirtGroup);
  } else if (config.bottomStyle === 'fairyTutu') {
    skirtGroup = new THREE.Group();
    skirtGroup.position.y = 0.06;
    const petalMat = new THREE.MeshPhysicalMaterial({
      color: bColor,
      roughness: 0.25,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 8), petalMat);
      leaf.position.set(Math.cos(a) * 0.24, -0.18, Math.sin(a) * 0.24);
      leaf.rotation.z = -Math.cos(a) * 0.72;
      leaf.rotation.x = Math.sin(a) * 0.72;
      skirtGroup.add(leaf);
    }
    bodyGroup.add(skirtGroup);
  } else {
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.205, 18, 14), bottomMat);
    pelvis.scale.set(1.02, 0.6, 0.94);
    pelvis.position.y = 0.03;
    pelvis.castShadow = true;
    bodyGroup.add(pelvis);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.025, 8, 22), goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.095;
    bodyGroup.add(belt);
  }

  // ==================== CONTOURED LEGS, RIBBED WHITE SOCKS & SHOES ====================
  const isJeans = config.bottomStyle === 'jeansCasual';
  const isShorts = config.bottomStyle === 'shortsAdventure' || config.bottomStyle === 'boyShorts';
  const isWinterTights = config.bottomStyle === 'winterSkirt';

  const legGeo = createContouredLegGeometry();

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: config.shoeColor,
    roughness:
      config.shoeStyle === 'fairySlippers' || config.shoeStyle === 'princessHeels' ? 0.22 : 0.35,
    metalness: config.shoeStyle === 'fairySlippers' ? 0.35 : 0.08,
    clearcoat: 0.2,
  });

  const buildLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.112, 0.0, 0);

    if (isJeans) {
      const jeanLeg = new THREE.Mesh(legGeo, bottomMat);
      jeanLeg.scale.set(1.12, 1.0, 1.12);
      jeanLeg.castShadow = true;
      legGroup.add(jeanLeg);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 16), whiteMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.5;
      legGroup.add(cuff);
    } else {
      if (isShorts) {
        const shortH = config.bottomStyle === 'boyShorts' ? 0.26 : 0.2;
        const shortLeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.102, 0.096, shortH, 16),
          bottomMat
        );
        shortLeg.position.y = -shortH * 0.5;
        shortLeg.castShadow = true;
        legGroup.add(shortLeg);
      }

      const legMesh = new THREE.Mesh(legGeo, isWinterTights ? whiteMat : skinMat);
      legMesh.castShadow = true;
      legGroup.add(legMesh);

      // Tall chunky ribbed white crew socks
      const sockPts = [
        new THREE.Vector2(0.056, -0.55),
        new THREE.Vector2(0.06, -0.44),
        new THREE.Vector2(0.072, -0.35),
        new THREE.Vector2(0.066, -0.34),
      ];
      const sockTube = new THREE.Mesh(new THREE.LatheGeometry(sockPts, 18), sockMat);
      sockTube.castShadow = true;
      legGroup.add(sockTube);

      [0, -0.025, -0.05].forEach((ry, idx) => {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.07 - idx * 0.002, 0.013, 8, 18),
          sockMat
        );
        rib.rotation.x = Math.PI / 2;
        rib.position.y = -0.348 + ry;
        legGroup.add(rib);
      });
    }

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.625, 0.045);

    if (config.shoeStyle === 'starSneakers') {
      // Sculpted high-top pink sneakers with white toe-cap, thick sole, laces & yellow stars
      const midBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.11, 10, 16), shoeMat);
      midBody.rotation.x = Math.PI / 2;
      midBody.position.set(0, -0.024, 0.015);
      midBody.castShadow = true;
      shoeGroup.add(midBody);

      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 14), whiteMat);
      toeCap.scale.set(1.02, 0.86, 1.08);
      toeCap.position.set(0, -0.04, 0.102);
      toeCap.castShadow = true;
      shoeGroup.add(toeCap);

      const ankleCuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.084, 0.08, 0.15, 16),
        shoeMat
      );
      ankleCuff.position.set(0, 0.054, -0.028);
      ankleCuff.castShadow = true;
      shoeGroup.add(ankleCuff);

      const collarPad = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.019, 10, 18), shoeMat);
      collarPad.rotation.x = Math.PI / 2;
      collarPad.position.set(0, 0.125, -0.028);
      shoeGroup.add(collarPad);

      const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.07, 6, 10), shoeMat);
      tongue.scale.set(1.1, 1.0, 0.45);
      tongue.position.set(0, 0.072, 0.042);
      tongue.rotation.x = -0.38;
      shoeGroup.add(tongue);

      const tongueStar = createStarMesh(0.024, 0.008, goldMat);
      tongueStar.position.set(0, 0.11, 0.042);
      tongueStar.rotation.x = -0.35;
      shoeGroup.add(tongueStar);

      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.16, 10, 16), whiteMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.06, 1.06, 0.44);
      sole.position.set(0, -0.105, 0.035);
      sole.castShadow = true;
      shoeGroup.add(sole);

      // Rounded criss-cross shoelaces
      [0.015, 0.052, 0.088].forEach((ly, li) => {
        const lace = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.009, 0.068, 4, 8),
          whiteMat
        );
        lace.position.set(0, 0.022 + ly * 0.48, 0.058 - li * 0.012);
        lace.rotation.z = Math.PI / 2 + (li % 2 === 0 ? 0.18 : -0.18);
        shoeGroup.add(lace);
      });

      const sideStar = createStarMesh(0.046, 0.014, goldMat);
      sideStar.rotation.y = side * (Math.PI / 2);
      sideStar.position.set(side * 0.084, 0.02, -0.005);
      shoeGroup.add(sideStar);
    } else if (config.shoeStyle === 'princessHeels' || config.shoeStyle === 'fairySlippers') {
      const slipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.12, 8, 14), shoeMat);
      slipper.rotation.x = Math.PI / 2;
      slipper.position.set(0, -0.065, 0.03);
      slipper.castShadow = true;
      shoeGroup.add(slipper);

      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 14), goldMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.02, -0.01);
      shoeGroup.add(strap);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldMat);
      gem.position.set(0, -0.01, 0.11);
      shoeGroup.add(gem);
    } else {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.078, 0.24, 16), shoeMat);
      shaft.position.set(0, 0.055, -0.02);
      shaft.castShadow = true;
      shoeGroup.add(shaft);

      const bootTop = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.028, 10, 16),
        config.shoeStyle === 'winterBoots' ? whiteMat : goldMat
      );
      bootTop.rotation.x = Math.PI / 2;
      bootTop.position.set(0, 0.165, -0.02);
      shoeGroup.add(bootTop);

      const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.12, 8, 14), shoeMat);
      bootFoot.rotation.x = Math.PI / 2;
      bootFoot.position.set(0, -0.045, 0.03);
      shoeGroup.add(bootFoot);

      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.14, 6, 12), whiteMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.04, 1.04, 0.4);
      sole.position.set(0, -0.105, 0.03);
      shoeGroup.add(sole);
    }

    legGroup.add(shoeGroup);
    bodyGroup.add(legGroup);
    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // ==================== ARMS, STRIPED SLEEVES & SCULPTED HANDS ====================
  const hoodieSleeveMat =
    config.topStyle === 'hoodieStar'
      ? new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: createFabricTexture('hoodieStripes', config.topColor, config.topAccentColor),
          roughness: 0.45,
          metalness: 0.03,
          sheen: 0.3,
        })
      : topMat;

  const sleeveGeo = createSculptedSleeveGeometry();

  const buildArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.215, 0.42, 0);

    const isPuff = config.topStyle === 'blousePuff' || config.topStyle === 'bodicePrincess';
    const isPrince = config.topStyle === 'princeTunic';
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(isPuff || isPrince ? 0.102 : 0.078, 16, 14),
      isPrince ? goldMat : topMat
    );
    shoulder.castShadow = true;
    armGroup.add(shoulder);

    const isLongSleeve =
      config.topStyle === 'hoodieStar' ||
      config.topStyle === 'jacketWinter' ||
      config.topStyle === 'unicornSweater' ||
      config.topStyle === 'boyJacket' ||
      config.topStyle === 'princeTunic';

    if (isLongSleeve) {
      const sleeve = new THREE.Mesh(sleeveGeo, hoodieSleeveMat);
      sleeve.castShadow = true;
      armGroup.add(sleeve);

      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.022, 10, 18),
        config.topStyle === 'hoodieStar'
          ? new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.55 })
          : topAccentMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.275;
      armGroup.add(cuff);
    } else {
      const armSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 8, 12), skinMat);
      armSkin.position.y = -0.14;
      armSkin.castShadow = true;
      armGroup.add(armSkin);
    }

    // Sculpted cartoon hand (palm + fingers mitten + angled thumb)
    const handGroup = new THREE.Group();
    handGroup.position.y = -0.335;

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), skinMat);
    palm.scale.set(0.95, 1.1, 0.8);
    palm.castShadow = true;
    handGroup.add(palm);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.038, 6, 10), skinMat);
    fingers.scale.set(1.1, 0.85, 0.65);
    fingers.position.set(0, -0.036, 0.008);
    handGroup.add(fingers);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.03, 4, 8), skinMat);
    thumb.position.set(-side * 0.048, 0.008, 0.034);
    thumb.rotation.z = side * 0.62;
    thumb.rotation.x = 0.42;
    handGroup.add(thumb);

    armGroup.add(handGroup);

    if (side === 1 && config.accessoryStyle === 'magicWand') {
      const wandStick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 10), goldMat);
      wandStick.position.set(0, -0.35, 0.18);
      wandStick.rotation.x = Math.PI / 2.6;
      armGroup.add(wandStick);

      const wandTip = createStarMesh(
        0.09,
        0.025,
        new THREE.MeshStandardMaterial({
          color: config.accessoryColor,
          emissive: config.accessoryColor,
          emissiveIntensity: 0.6,
          roughness: 0.2,
        })
      );
      wandTip.position.set(0, -0.27, 0.38);
      armGroup.add(wandTip);
    }

    bodyGroup.add(armGroup);
    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ==================== BACKPACKS, WINGS & CAPES ====================
  let wingsGroup: THREE.Group | null = null;
  let capeGroup: THREE.Group | null = null;
  let backpackGroup: THREE.Group | null = null;
  const packMat = new THREE.MeshPhysicalMaterial({
    color: config.backpackColor,
    roughness: 0.38,
    metalness: 0.06,
    clearcoat: 0.18,
  });

  if (config.backpackStyle === 'starBackpack' || config.backpackStyle === 'unicornPack') {
    backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.24, -0.23);

    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.14, 10, 18), packMat);
    pack.scale.set(1.18, 1.0, 0.72);
    pack.castShadow = true;
    backpackGroup.add(pack);

    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.06, 8, 14), packMat);
    pocket.rotation.z = Math.PI / 2;
    pocket.scale.set(0.85, 1.15, 0.68);
    pocket.position.set(0, -0.075, -0.095);
    backpackGroup.add(pocket);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.015, 8, 14, Math.PI),
      packMat
    );
    handle.position.set(0, 0.21, 0);
    backpackGroup.add(handle);

    [-0.125, 0.125].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 16, Math.PI), packMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.1, 0.17);
      backpackGroup!.add(strap);
    });

    if (config.backpackStyle === 'starBackpack') {
      const packStar = createStarMesh(0.082, 0.022, whiteMat);
      packStar.position.set(0, -0.055, -0.142);
      backpackGroup.add(packStar);
    } else {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 10), goldMat);
      horn.position.set(0, 0.23, 0);
      horn.rotation.x = -0.3;
      backpackGroup.add(horn);
    }

    bodyGroup.add(backpackGroup);
  } else if (config.backpackStyle === 'fairyWings') {
    wingsGroup = new THREE.Group();
    wingsGroup.position.set(0, 0.3, -0.2);
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: config.backpackColor,
      emissive: config.backpackColor,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    [-1, 1].forEach((side) => {
      const topWing = createWingMesh(0.55, wingMat);
      topWing.position.set(side * 0.06, 0.05, 0);
      topWing.scale.x = side;
      topWing.rotation.y = side * -0.4;
      wingsGroup!.add(topWing);

      const botWing = createWingMesh(0.38, wingMat);
      botWing.position.set(side * 0.05, -0.08, 0);
      botWing.scale.x = side;
      botWing.rotation.z = side * -0.45;
      botWing.rotation.y = side * -0.35;
      wingsGroup!.add(botWing);
    });
    bodyGroup.add(wingsGroup);
  } else if (config.backpackStyle === 'starCape') {
    capeGroup = new THREE.Group();
    capeGroup.position.set(0, 0.44, -0.17);
    const capeMat = new THREE.MeshStandardMaterial({
      color: config.backpackColor,
      map: createFabricTexture('stars', config.backpackColor, '#fde047'),
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.48, 0.92, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      capeMat
    );
    cape.position.y = -0.44;
    cape.rotation.x = 0.16;
    capeGroup.add(cape);
    bodyGroup.add(capeGroup);
  } else if (config.backpackStyle === 'adventureSatchel') {
    backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.24, -0.25);

    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.12, 8, 14), packMat);
    pack.scale.set(1.2, 1.05, 0.68);
    pack.castShadow = true;
    backpackGroup.add(pack);

    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })
    );
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, 0.21, 0);
    backpackGroup.add(roll);
    bodyGroup.add(backpackGroup);
  }

  // Animated cute cat tail if character has tailKind === 'cat'
  let tailGroup: THREE.Group | null = null;
  if (config.tailKind === 'cat' || config.characterId === 'mimi') {
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.06, -0.18);
    const tailMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(config.hairColor),
      roughness: 0.42,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xffffff),
    });
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.18),
      new THREE.Vector3(0.06, 0.28, -0.3),
      new THREE.Vector3(0.02, 0.45, -0.24),
    ]);
    const tailMesh = new THREE.Mesh(
      createTaperedTubeGeometry(tailCurve, 16, (t) => 0.036 + Math.sin(t * Math.PI) * 0.022, 10),
      tailMat
    );
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);
    bodyGroup.add(tailGroup);
  }

  // ==================== CHIBI SCULPTED HEAD & APPEALING FACE ====================
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.54;
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(createSculptedHeadGeometry(0.362), skinMat);
  head.scale.set(1.04, 0.97, 0.98);
  head.position.y = 0.315;
  head.castShadow = true;
  headGroup.add(head);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), skinMat);
    ear.scale.set(0.55, 1.0, 0.72);
    ear.position.set(side * 0.36, 0.265, 0.0);
    headGroup.add(ear);
  });

  // Soft feathered radial-gradient rosy cheeks
  const blushMat = new THREE.MeshBasicMaterial({
    map: createCheekBlushTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.105), blushMat);
    cheek.position.set(side * 0.205, 0.2, 0.318);
    cheek.rotation.y = side * 0.42;
    cheek.rotation.x = 0.12;
    headGroup.add(cheek);
  });

  const noseMat = new THREE.MeshStandardMaterial({ color: 0xffcbb0, roughness: 0.5 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 10), noseMat);
  nose.scale.set(1.1, 0.85, 0.9);
  nose.position.set(0, 0.23, 0.365);
  headGroup.add(nose);

  // Large Expressive Glossy Eyes with Cornea Sheen, Dual Catchlights & Happy Wink/Arch Eyes
  const eyes: THREE.Group[] = [];
  const happyEyes: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];
  const isBoyChar = config.characterId === 'leo' || config.characterId === 'theo';
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
  const irisBaseColor = new THREE.Color(config.eyeColor ?? '#4a200c');
  const irisGlowColor = irisBaseColor.clone().lerp(new THREE.Color(0xfef08a), 0.45);
  const irisMat = new THREE.MeshStandardMaterial({ color: irisBaseColor, roughness: 0.1 });
  const irisGlowMat = new THREE.MeshStandardMaterial({ color: irisGlowColor, roughness: 0.14 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x160903 });
  const lashMat = new THREE.MeshBasicMaterial({ color: 0x241008 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });

  [-1, 1].forEach((side) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(side * 0.13, 0.295, 0.315);
    eyeGrp.rotation.y = side * 0.18;
    eyeGrp.rotation.x = -0.04;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.084, 20, 18), eyeWhiteMat);
    sclera.scale.set(0.95, 1.15, 0.38);
    eyeGrp.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 16), irisMat);
    iris.scale.set(0.96, 1.12, 0.42);
    iris.position.set(-side * 0.005, -0.004, 0.019);
    eyeGrp.add(iris);

    const amberCrescent = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), irisGlowMat);
    amberCrescent.scale.set(0.88, 0.65, 0.4);
    amberCrescent.position.set(-side * 0.005, -0.025, 0.026);
    eyeGrp.add(amberCrescent);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), pupilMat);
    pupil.scale.set(1, 1.1, 0.44);
    pupil.position.set(-side * 0.005, 0.0, 0.034);
    eyeGrp.add(pupil);

    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), glintMat);
    glint1.scale.set(1, 1.15, 0.5);
    glint1.position.set(-0.022, 0.029, 0.047);
    eyeGrp.add(glint1);

    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glintMat);
    glint2.scale.set(1, 1, 0.5);
    glint2.position.set(0.02, -0.024, 0.046);
    eyeGrp.add(glint2);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 14), corneaMat);
    cornea.scale.set(0.95, 1.15, 0.42);
    cornea.position.z = 0.005;
    eyeGrp.add(cornea);

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.074, 0.014, 0.024),
      new THREE.Vector3(-side * 0.022, 0.08, 0.038),
      new THREE.Vector3(side * 0.046, 0.074, 0.034),
      new THREE.Vector3(side * 0.092, 0.028, 0.018),
    ]);
    const lash = new THREE.Mesh(
      createTaperedTubeGeometry(lashCurve, 14, (t) => 0.0065 + Math.sin(t * Math.PI) * 0.01, 7),
      lashMat
    );
    eyeGrp.add(lash);

    if (!isBoyChar) {
      const wingTipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.072, 0.044, 0.026),
        new THREE.Vector3(side * 0.105, 0.062, 0.016),
      ]);
      const wingTip = new THREE.Mesh(
        createTaperedTubeGeometry(wingTipCurve, 6, (t) => 0.01 * (1 - t * 0.7), 6),
        lashMat
      );
      eyeGrp.add(wingTip);
    }

    headGroup.add(eyeGrp);
    eyes.push(eyeGrp);

    const happyGrp = new THREE.Group();
    happyGrp.position.set(side * 0.13, 0.295, 0.33);
    happyGrp.rotation.y = side * 0.18;
    const happyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.068, -0.016, 0),
      new THREE.Vector3(0, 0.04, 0.018),
      new THREE.Vector3(0.068, -0.016, 0),
    ]);
    const happyArc = new THREE.Mesh(
      createTaperedTubeGeometry(happyCurve, 12, (t) => 0.0075 + Math.sin(t * Math.PI) * 0.01, 7),
      lashMat
    );
    happyGrp.add(happyArc);
    happyGrp.visible = false;
    headGroup.add(happyGrp);
    happyEyes.push(happyGrp);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.048, -0.008, 0),
      new THREE.Vector3(0, 0.014, 0.009),
      new THREE.Vector3(side * 0.052, -0.004, -0.005),
    ]);
    const brow = new THREE.Mesh(
      createTaperedTubeGeometry(browCurve, 10, (t) => 0.0065 + Math.sin(t * Math.PI) * 0.0075, 6),
      hairMat
    );
    brow.position.set(side * 0.13, 0.425, 0.318);
    brow.rotation.y = side * 0.18;
    headGroup.add(brow);
    brows.push(brow);
  });

  // Expressive Mouths
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
  const darkMouthMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 });

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.018, -0.008),
    new THREE.Vector3(0, -0.008, 0.012),
    new THREE.Vector3(0.056, 0.018, -0.008),
  ]);
  const mouthSmile = new THREE.Mesh(
    createTaperedTubeGeometry(smileCurve, 12, (t) => 0.0065 + Math.sin(t * Math.PI) * 0.0065, 6),
    lipMat
  );
  mouthSmile.position.set(0, 0.155, 0.338);
  headGroup.add(mouthSmile);

  const mouthOpen = new THREE.Group();
  mouthOpen.position.set(0, 0.155, 0.335);
  const mouthDShape = new THREE.Shape();
  mouthDShape.moveTo(-0.062, 0.015);
  mouthDShape.quadraticCurveTo(0, 0.024, 0.062, 0.015);
  mouthDShape.quadraticCurveTo(0.056, -0.052, 0, -0.054);
  mouthDShape.quadraticCurveTo(-0.056, -0.052, -0.062, 0.015);
  const mouthCavity = new THREE.Mesh(
    new THREE.ExtrudeGeometry(mouthDShape, { depth: 0.016, bevelEnabled: false }),
    darkMouthMat
  );
  mouthOpen.add(mouthCavity);

  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.019, 0.018), whiteMat);
  teeth.position.set(0, 0.009, 0.004);
  mouthOpen.add(teeth);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), tongueMat);
  tongue.scale.set(1.15, 0.6, 0.55);
  tongue.position.set(0, -0.028, 0.008);
  mouthOpen.add(tongue);
  mouthOpen.visible = false;
  headGroup.add(mouthOpen);

  const mouthSurprise = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.01, 8, 12), lipMat);
  mouthSurprise.position.set(0, 0.15, 0.34);
  mouthSurprise.visible = false;
  headGroup.add(mouthSurprise);

  // ==================== VOLUMINOUS LAYERED WAVY HAIR ====================
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  hairCap.position.set(0, 0.335, -0.032);
  hairCap.rotation.x = -0.24;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const hairExtras: THREE.Object3D[] = [];

  if (config.hairStyle === 'boySpiky') {
    const spikySpecs = [
      { x: -0.16, y: 0.56, z: 0.25, tx: -0.22, ty: 0.42, tz: 0.34, r: 0.055 },
      { x: -0.04, y: 0.62, z: 0.24, tx: -0.09, ty: 0.45, tz: 0.36, r: 0.062 },
      { x: 0.08, y: 0.63, z: 0.23, tx: 0.13, ty: 0.46, tz: 0.35, r: 0.06 },
      { x: 0.19, y: 0.55, z: 0.24, tx: 0.25, ty: 0.41, tz: 0.33, r: 0.052 },
    ];
    spikySpecs.forEach((sp) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sp.x, sp.y, sp.z),
        new THREE.Vector3((sp.x + sp.tx) * 0.55, (sp.y + sp.ty) * 0.52, sp.tz + 0.02),
        new THREE.Vector3(sp.tx, sp.ty, sp.tz),
      ]);
      const tuft = new THREE.Mesh(
        createTaperedTubeGeometry(c, 10, (t) => sp.r * (1 - t * 0.8), 8),
        hairMat
      );
      tuft.castShadow = true;
      headGroup.add(tuft);
    });

    // Energetic top cowlick tufts
    const topPivot = new THREE.Group();
    topPivot.position.set(0, 0.62, -0.02);
    [-0.14, 0, 0.14].forEach((ox, idx) => {
      const lock = createWavyLock(0.32, 0.082, 0.03, 0.03, idx * 1.1, hairMat, ox * 0.25);
      lock.position.set(ox, -0.18, -0.22);
      topPivot.add(lock);
    });
    headGroup.add(topPivot);
    hairExtras.push(topPivot);
  } else if (config.hairStyle === 'princeSwept') {
    [-1, 1].forEach((side) => {
      const sweepCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.04, 0.63, 0.2),
        new THREE.Vector3(side * 0.18, 0.56, 0.28),
        new THREE.Vector3(side * 0.31, 0.4, 0.23),
        new THREE.Vector3(side * 0.34, 0.24, 0.12),
      ]);
      const sweep = new THREE.Mesh(
        createTaperedTubeGeometry(sweepCurve, 14, (t) => 0.045 + Math.sin(t * Math.PI) * 0.032, 8),
        hairMat
      );
      sweep.castShadow = true;
      headGroup.add(sweep);
    });
    const backSweep = new THREE.Group();
    backSweep.position.set(0, 0.38, -0.22);
    [-0.18, -0.07, 0.07, 0.18].forEach((ox, i) => {
      const lock = createWavyLock(0.38, 0.088, 0.04, 0.04, i, hairMat, ox * 0.3);
      lock.position.set(ox, 0, Math.abs(ox) * 0.16);
      backSweep.add(lock);
    });
    headGroup.add(backSweep);
    hairExtras.push(backSweep);
  } else {
    // Center-parted volumetric crown crests, sweeping curtain bangs & animated shoulder side locks
    [-1, 1].forEach((side) => {
      const crownCrestCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.032, 0.66, 0.16),
        new THREE.Vector3(side * 0.18, 0.63, 0.06),
        new THREE.Vector3(side * 0.31, 0.48, -0.08),
      ]);
      const crownCrest = new THREE.Mesh(
        createTaperedTubeGeometry(crownCrestCurve, 12, (t) => 0.065 + Math.sin(t * Math.PI) * 0.035, 8),
        hairMat
      );
      crownCrest.castShadow = true;
      headGroup.add(crownCrest);

      const bangCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.024, 0.62, 0.225),
        new THREE.Vector3(side * 0.185, 0.555, 0.3),
        new THREE.Vector3(side * 0.315, 0.37, 0.27),
        new THREE.Vector3(side * 0.37, 0.17, 0.17),
        new THREE.Vector3(side * 0.36, -0.02, 0.125),
      ]);
      const bang = new THREE.Mesh(
        createTaperedTubeGeometry(
          bangCurve,
          20,
          (t) => 0.038 + Math.sin(t * Math.PI * 0.85) * 0.052,
          10
        ),
        hairMat
      );
      bang.castShadow = true;
      headGroup.add(bang);

      const innerBangCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.026, 0.63, 0.195),
        new THREE.Vector3(side * 0.14, 0.575, 0.27),
        new THREE.Vector3(side * 0.24, 0.46, 0.29),
        new THREE.Vector3(side * 0.285, 0.33, 0.26),
      ]);
      const innerBang = new THREE.Mesh(
        createTaperedTubeGeometry(innerBangCurve, 12, (t) => 0.034 * (1 - t * 0.55), 8),
        hairMat
      );
      headGroup.add(innerBang);

      // Side-shoulder framing curly locks (added to hairExtras so they bounce naturally!)
      const sideLock = createWavyLock(0.68, 0.095, 0.045, 0.045, side * 0.8, hairMat, side * 0.08);
      sideLock.position.set(side * 0.32, 0.3, -0.02);
      headGroup.add(sideLock);
      hairExtras.push(sideLock);
    });

    if (config.hairStyle === 'longWaves') {
      const crownGather = new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 16), hairMat);
      crownGather.scale.set(1.22, 0.9, 0.95);
      crownGather.position.set(0, 0.58, -0.22);
      crownGather.castShadow = true;
      headGroup.add(crownGather);

      const backHairPivot = new THREE.Group();
      backHairPivot.position.set(0, 0.49, -0.25);

      const outerOffsets = [-0.28, -0.19, -0.1, 0, 0.1, 0.19, 0.28];
      outerOffsets.forEach((ox, i) => {
        const len = 0.98 - Math.abs(ox) * 0.45;
        const flare = ox * 0.4;
        const lock = createWavyLock(len, 0.11, 0.056, 0.06, i * 0.95, hairMat, flare);
        lock.position.set(ox, 0, -0.04 + Math.abs(ox) * 0.22);
        backHairPivot.add(lock);
      });

      const midOffsets = [-0.21, -0.09, 0, 0.09, 0.21];
      midOffsets.forEach((ox, i) => {
        const curl = createWavyLock(0.66, 0.098, 0.055, 0.065, i * 1.3 + 0.4, hairMat, ox * 0.35);
        curl.position.set(ox, 0.04, -0.115 + Math.abs(ox) * 0.12);
        backHairPivot.add(curl);
      });

      headGroup.add(backHairPivot);
      hairExtras.push(backHairPivot);
    } else if (config.hairStyle === 'fairyUpdo') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), hairMat);
      bun.position.set(0, 0.7, -0.08);
      bun.castShadow = true;
      headGroup.add(bun);

      [-1, 1].forEach((side) => {
        const tendril = createWavyLock(0.48, 0.048, 0.03, 0.03, side, hairMat);
        tendril.position.set(side * 0.29, 0.27, 0.02);
        headGroup.add(tendril);
        hairExtras.push(tendril);
      });
    } else if (config.hairStyle === 'royalBraid') {
      const braidPivot = new THREE.Group();
      braidPivot.position.set(0, 0.24, -0.36);
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(0.11 - i * 0.011, 12, 12), hairMat);
        seg.position.set((i % 2 === 0 ? 1 : -1) * 0.018, -i * 0.12, -i * 0.02);
        seg.castShadow = true;
        braidPivot.add(seg);
      }
      headGroup.add(braidPivot);
      hairExtras.push(braidPivot);
    } else if (config.hairStyle === 'twintails') {
      [-1, 1].forEach((side) => {
        const tailPivot = new THREE.Group();
        tailPivot.position.set(side * 0.36, 0.38, -0.06);
        const lock = createWavyLock(0.78, 0.095, 0.055, 0.055, side, hairMat, side * 0.12);
        lock.rotation.z = side * 0.22;
        tailPivot.add(lock);
        headGroup.add(tailPivot);
        hairExtras.push(tailPivot);
      });
    } else if (config.hairStyle === 'spaceBuns') {
      [-1, 1].forEach((side) => {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), hairMat);
        bun.position.set(side * 0.3, 0.61, -0.02);
        bun.castShadow = true;
        headGroup.add(bun);
        hairExtras.push(bun);
      });
    } else {
      const bobPivot = new THREE.Group();
      bobPivot.position.set(0, 0.28, -0.22);
      [-0.22, -0.11, 0, 0.11, 0.22].forEach((ox, i) => {
        const curl = createWavyLock(0.46, 0.102, 0.05, 0.05, i, hairMat, ox * 0.2);
        curl.position.set(ox, 0, Math.abs(ox) * 0.2);
        bobPivot.add(curl);
      });
      headGroup.add(bobPivot);
      hairExtras.push(bobPivot);
    }
  }

  // ==================== SCULPTED SATIN BOWS (GRANDE LAÇO ROSA) ====================
  let bowGroup: THREE.Group | null = null;
  if (config.bowStyle !== 'none') {
    const bowColor = new THREE.Color(config.bowColor);
    const bowKnotColor = bowColor.clone().multiplyScalar(0.84);
    const bowMat = new THREE.MeshPhysicalMaterial({
      color: bowColor,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.32,
      clearcoatRoughness: 0.3,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xfbcfe8),
    });
    const bowKnotMat =
      config.bowStyle === 'goldTwinBows'
        ? goldMat
        : new THREE.MeshPhysicalMaterial({
            color: bowKnotColor,
            roughness: 0.32,
            metalness: 0.08,
          });

    const loopScale = config.bowStyle === 'bigPinkBow' ? 1.34 : 0.96;
    bowGroup = createSculptedBowGroup(
      loopScale,
      bowMat,
      bowKnotMat,
      config.bowStyle === 'floralBow',
      whiteMat
    );
    bowGroup.position.set(0, 0.68, -0.12);
    bowGroup.rotation.x = -0.32;
    headGroup.add(bowGroup);
  }

  // ==================== ACCESSORIES ====================
  let haloGroup: THREE.Group | null = null;
  const accMat = new THREE.MeshStandardMaterial({
    color: config.accessoryColor,
    roughness: 0.25,
    metalness:
      config.accessoryStyle === 'princessCrown' || config.accessoryStyle === 'starHalo'
        ? 0.72
        : 0.1,
  });

  if (config.accessoryStyle === 'princessCrown') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.095, 6), goldMat);
    crown.position.set(0, 0.68, 0.12);
    crown.rotation.x = 0.2;
    headGroup.add(crown);

    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.048, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf43f8e,
        emissive: 0xf43f8e,
        emissiveIntensity: 0.35,
      })
    );
    jewel.position.set(0, 0.7, 0.25);
    headGroup.add(jewel);
  } else if (config.accessoryStyle === 'floralWreath') {
    const cols = [0xf472b6, 0xfacc15, 0xffffff, 0x34d399];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const fl = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.058, 0),
        new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.4 })
      );
      fl.position.set(Math.cos(a) * 0.31, 0.53, Math.sin(a) * 0.31);
      headGroup.add(fl);
    }
  } else if (config.accessoryStyle === 'winterBeanie') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.395, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      accMat
    );
    beanie.position.set(0, 0.39, -0.025);
    headGroup.add(beanie);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), whiteMat);
    pom.position.set(0, 0.79, -0.025);
    headGroup.add(pom);
  } else if (config.accessoryStyle === 'unicornHorn') {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 12), goldMat);
    horn.position.set(0, 0.73, 0.15);
    horn.rotation.x = 0.28;
    headGroup.add(horn);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.068, 0.17, 8),
        new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.4 })
      );
      ear.position.set(side * 0.2, 0.64, 0.08);
      ear.rotation.z = side * -0.35;
      headGroup.add(ear);
    });
  } else if (config.accessoryStyle === 'starHalo') {
    haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.83, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const st = createStarMesh(0.058, 0.016, goldMat);
      st.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      haloGroup.add(st);
    }
    headGroup.add(haloGroup);
  } else if (config.accessoryStyle === 'explorerCap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      accMat
    );
    capDome.position.set(0, 0.4, -0.02);
    capDome.rotation.x = -0.16;
    capDome.castShadow = true;
    headGroup.add(capDome);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.42, 0.04, 18, 1, false, -0.95, 1.9), whiteMat);
    visor.position.set(0, 0.43, 0.22);
    visor.rotation.x = 0.22;
    headGroup.add(visor);

    const capStar = createStarMesh(0.068, 0.018, goldMat);
    capStar.position.set(0, 0.58, 0.34);
    capStar.rotation.x = -0.3;
    headGroup.add(capStar);
  } else if (config.accessoryStyle === 'catEars') {
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.45 });
    [-1, 1].forEach((side) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.23, 0.65, 0.02);
      earGroup.rotation.z = side * -0.35;

      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 14), accMat);
      outerEar.scale.set(1.0, 1.0, 0.62);
      outerEar.castShadow = true;
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.14, 12), innerEarMat);
      innerEar.scale.set(1.0, 1.0, 0.5);
      innerEar.position.set(0, -0.01, 0.036);
      earGroup.add(innerEar);

      headGroup.add(earGroup);
    });

    const bellCollar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 18), accMat);
    bellCollar.rotation.x = Math.PI / 2;
    bellCollar.position.y = 0.49;
    bodyGroup.add(bellCollar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), goldMat);
    bell.position.set(0, 0.47, 0.125);
    bodyGroup.add(bell);
  }

  // ==================== POWER-UP VISUAL FX ====================
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 24, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
      depthWrite: false,
    })
  );
  shieldMesh.position.y = 0.98;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  const starAuraGroup = new THREE.Group();
  starAuraGroup.position.y = 0.98;
  starAuraGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const orb = createStarMesh(
      0.1,
      0.02,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xf472b6 })
    );
    const angle = (i / 6) * Math.PI * 2;
    orb.position.set(Math.cos(angle) * 0.88, Math.sin(i * 1.3) * 0.35, Math.sin(angle) * 0.88);
    starAuraGroup.add(orb);
  }
  root.add(starAuraGroup);

  const floatWings = new THREE.Group();
  floatWings.position.set(0, 0.32, -0.24);
  floatWings.visible = false;
  const floatWingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((side) => {
    const fw = createWingMesh(0.7, floatWingMat);
    fw.scale.x = side;
    fw.position.set(side * 0.08, 0.06, 0);
    fw.rotation.y = side * -0.4;
    floatWings.add(fw);
  });
  bodyGroup.add(floatWings);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairExtras,
    bowGroup,
    backpackGroup,
    skirtGroup,
    wingsGroup,
    capeGroup,
    haloGroup,
    tailGroup,
    shieldMesh,
    starAuraGroup,
    floatWings,
    eyes,
    happyEyes,
    mouthSmile,
    mouthOpen,
    mouthSurprise,
    brows,
    customization: config,
  };
}

export function animateCharacter(
  rig: CharacterRig,
  state: CharacterAnimState,
  elapsed: number,
  speedRatio = 1,
  animProgress = 0
) {
  const {
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairExtras,
    bowGroup,
    backpackGroup,
    skirtGroup,
    wingsGroup,
    capeGroup,
    haloGroup,
    tailGroup,
    eyes,
    happyEyes,
    mouthSmile,
    mouthOpen,
    mouthSurprise,
    brows,
  } = rig;

  const blinkCycle = elapsed % 4.1;
  const eyeScaleY = blinkCycle > 3.96 ? 0.14 : 1.0;

  const isWink = state === 'collect' || (state === 'idle' && Math.sin(elapsed * 0.7) > 0.94);
  const isHappyBoth = state === 'celebrate';

  eyes.forEach((e, idx) => {
    const showHappy = isHappyBoth || (isWink && idx === 1);
    e.visible = !showHappy;
    e.scale.y = eyeScaleY;
  });

  happyEyes.forEach((h, idx) => {
    h.visible = isHappyBoth || (isWink && idx === 1);
  });

  mouthSmile.visible =
    state === 'idle' || state === 'walk' || state === 'float' || state === 'land';
  mouthOpen.visible =
    state === 'run' ||
    state === 'jump' ||
    state === 'doubleJump' ||
    state === 'collect' ||
    state === 'celebrate' ||
    state === 'dance';
  mouthSurprise.visible = state === 'fall' || state === 'hurt';

  brows.forEach((b, idx) => {
    b.rotation.z =
      state === 'hurt'
        ? idx === 0
          ? -0.32
          : 0.32
        : state === 'jump' || state === 'doubleJump' || state === 'celebrate'
        ? idx === 0
          ? 0.16
          : -0.16
        : 0;
  });

  bodyGroup.scale.set(1, 1, 1);

  if (state === 'idle') {
    bodyGroup.position.y = 0.77 + Math.sin(elapsed * 2.5) * 0.022;
    bodyGroup.rotation.set(0, 0, Math.sin(elapsed * 1.3) * 0.018);
    leftArm.rotation.set(Math.sin(elapsed * 2.1) * 0.07, 0, 0.18);
    rightArm.rotation.set(-Math.sin(elapsed * 2.1) * 0.07, 0, -0.18);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    headGroup.rotation.set(Math.sin(elapsed * 1.6) * 0.03, Math.sin(elapsed * 1.1) * 0.055, 0);
  } else if (state === 'walk') {
    const swing = Math.sin(elapsed * 7.8);
    bodyGroup.position.y = 0.77 + Math.abs(swing) * 0.048;
    bodyGroup.rotation.set(0.06, 0, swing * 0.025);
    leftLeg.rotation.set(swing * 0.54, 0, 0);
    rightLeg.rotation.set(-swing * 0.54, 0, 0);
    leftArm.rotation.set(-swing * 0.5, 0, 0.16);
    rightArm.rotation.set(swing * 0.5, 0, -0.16);
    headGroup.rotation.set(-0.03, 0, -swing * 0.025);
  } else if (state === 'run') {
    const freq = 10.8 * Math.max(0.8, speedRatio);
    const swing = Math.sin(elapsed * freq);
    bodyGroup.position.y = 0.77 + Math.abs(swing) * 0.098;
    bodyGroup.rotation.set(0.18 * Math.min(1.45, speedRatio), 0, swing * 0.048);
    leftLeg.rotation.set(swing * 0.96, 0, 0);
    rightLeg.rotation.set(-swing * 0.96, 0, 0);
    leftArm.rotation.set(-swing * 0.92, 0, 0.22);
    rightArm.rotation.set(swing * 0.92, 0, -0.22);
    headGroup.rotation.set(-0.1, 0, -swing * 0.042);
  } else if (state === 'jump') {
    bodyGroup.position.y = 0.81;
    bodyGroup.rotation.set(-0.08, 0, 0);
    leftArm.rotation.set(-2.3, 0, 0.42);
    rightArm.rotation.set(-2.05, 0, -0.42);
    leftLeg.rotation.set(0.55, 0, 0);
    rightLeg.rotation.set(-0.38, 0, 0);
    headGroup.rotation.set(-0.1, 0, 0);
  } else if (state === 'doubleJump') {
    bodyGroup.position.y = 0.83;
    bodyGroup.rotation.set(animProgress * Math.PI * 2, 0, 0);
    leftArm.rotation.set(-2.1, 0, 0.55);
    rightArm.rotation.set(-2.1, 0, -0.55);
    leftLeg.rotation.set(0.68, 0, 0);
    rightLeg.rotation.set(0.52, 0, 0);
    headGroup.rotation.set(-0.14, 0, 0);
  } else if (state === 'fall') {
    bodyGroup.position.y = 0.77;
    bodyGroup.rotation.set(0.14, 0, 0);
    leftArm.rotation.set(-0.95, 0, 0.82 + Math.sin(elapsed * 14) * 0.14);
    rightArm.rotation.set(-0.95, 0, -0.82 - Math.sin(elapsed * 14) * 0.14);
    leftLeg.rotation.set(-0.28, 0, 0.1);
    rightLeg.rotation.set(0.28, 0, -0.1);
    headGroup.rotation.set(0.12, 0, 0);
  } else if (state === 'land') {
    const sq = Math.sin(Math.min(1, animProgress) * Math.PI);
    bodyGroup.position.y = 0.77 - sq * 0.09;
    bodyGroup.scale.set(1 + sq * 0.16, 1 - sq * 0.18, 1 + sq * 0.16);
    bodyGroup.rotation.set(0.12 * sq, 0, 0);
    leftArm.rotation.set(0.3, 0, 0.42);
    rightArm.rotation.set(0.3, 0, -0.42);
    leftLeg.rotation.set(-0.35 * sq, 0, 0);
    rightLeg.rotation.set(-0.35 * sq, 0, 0);
    headGroup.rotation.set(0.08 * sq, 0, 0);
  } else if (state === 'collect') {
    bodyGroup.position.y = 0.79 + Math.sin(animProgress * Math.PI) * 0.08;
    bodyGroup.rotation.set(0, 0, 0);
    leftArm.rotation.set(-0.4, 0, 0.28);
    rightArm.rotation.set(-2.45, 0, -0.35);
    leftLeg.rotation.set(0.12, 0, 0);
    rightLeg.rotation.set(-0.12, 0, 0);
    headGroup.rotation.set(-0.1, 0.14, 0);
  } else if (state === 'float') {
    bodyGroup.position.y = 0.79 + Math.sin(elapsed * 5) * 0.04;
    bodyGroup.rotation.set(0.04, 0, 0);
    leftArm.rotation.set(0, 0, 1.2 + Math.sin(elapsed * 10) * 0.25);
    rightArm.rotation.set(0, 0, -1.2 - Math.sin(elapsed * 10) * 0.25);
    leftLeg.rotation.set(0.2, 0, 0);
    rightLeg.rotation.set(0.3, 0, 0);
    headGroup.rotation.set(-0.08, Math.sin(elapsed * 4) * 0.1, 0);
  } else if (state === 'dance' || state === 'celebrate') {
    const hop = Math.abs(Math.sin(elapsed * 5.5));
    bodyGroup.position.y = 0.77 + hop * 0.18;
    bodyGroup.rotation.set(0, 0, Math.sin(elapsed * 5.5) * 0.1);
    leftArm.rotation.set(-2.35 + Math.sin(elapsed * 10) * 0.25, 0, 0.48);
    rightArm.rotation.set(-2.35 - Math.sin(elapsed * 10) * 0.25, 0, -0.48);
    leftLeg.rotation.set(Math.sin(elapsed * 5.5) * 0.34, 0, 0);
    rightLeg.rotation.set(-Math.sin(elapsed * 5.5) * 0.34, 0, 0);
    headGroup.rotation.set(-0.06, Math.sin(elapsed * 2.8) * 0.18, Math.sin(elapsed * 5.5) * 0.08);
  } else if (state === 'hurt') {
    bodyGroup.position.y = 0.77;
    bodyGroup.rotation.set(-0.2, 0, 0);
    leftArm.rotation.set(-0.8, 0, 0.8);
    rightArm.rotation.set(-0.8, 0, -0.8);
    headGroup.rotation.set(-0.15, Math.sin(elapsed * 24) * 0.15, 0);
  }

  // Secondary motion: flowing hair locks (side curls + back cascade)
  hairExtras.forEach((h, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const isMovingFast = state === 'run' || state === 'doubleJump';
    const baseTilt =
      isMovingFast
        ? 0.42
        : state === 'walk'
        ? 0.2
        : state === 'jump'
        ? 0.28
        : state === 'fall'
        ? -0.26
        : state === 'land'
        ? -0.14
        : 0.05;
    h.rotation.x = baseTilt + Math.sin(elapsed * 5.2 + i * 0.9) * 0.075;
    h.rotation.z = dir * Math.sin(elapsed * 3.8 + i) * 0.052;
  });

  // Secondary motion: Big Pink Bow subtle springy bob & tilt
  if (bowGroup) {
    const bowBounce =
      state === 'run'
        ? Math.sin(elapsed * 11 * Math.max(0.8, speedRatio)) * 0.09
        : state === 'walk'
        ? Math.sin(elapsed * 7.8) * 0.05
        : state === 'dance' || state === 'celebrate'
        ? Math.sin(elapsed * 11) * 0.11
        : Math.sin(elapsed * 2.5) * 0.03;
    bowGroup.rotation.x =
      -0.32 + (state === 'fall' ? -0.14 : state === 'run' ? 0.12 : 0) + bowBounce;
    bowGroup.rotation.z = Math.sin(elapsed * 4.5) * (state === 'run' ? 0.06 : 0.025);
  }

  // Secondary motion: Backpack gentle step bounce
  if (backpackGroup) {
    const stepBounce =
      state === 'run'
        ? Math.abs(Math.sin(elapsed * 10.8 * Math.max(0.8, speedRatio))) * 0.035
        : state === 'walk'
        ? Math.abs(Math.sin(elapsed * 7.8)) * 0.018
        : state === 'dance' || state === 'celebrate'
        ? Math.abs(Math.sin(elapsed * 5.5)) * 0.04
        : 0;
    backpackGroup.position.y = 0.24 + stepBounce;
    backpackGroup.rotation.x = state === 'run' ? -0.08 : state === 'fall' ? 0.1 : 0;
  }

  // Secondary motion: Skirt sway & air flare
  if (skirtGroup) {
    const airFlare = state === 'fall' || state === 'doubleJump' || state === 'float' ? 1.1 : 1.0;
    skirtGroup.scale.set(airFlare, 1, airFlare);
    skirtGroup.rotation.x = state === 'run' ? 0.11 : state === 'walk' ? 0.045 : 0;
    skirtGroup.rotation.z =
      Math.sin(elapsed * 5.0) *
      (state === 'run' || state === 'dance' || state === 'celebrate' ? 0.065 : 0.014);
  }

  if (wingsGroup) {
    wingsGroup.children.forEach((w, idx) => {
      const s = idx < 2 ? -1 : 1;
      w.rotation.y = s * (-0.42 + Math.sin(elapsed * 8) * 0.22);
    });
  }

  if (capeGroup) {
    capeGroup.rotation.x = (state === 'run' ? 0.34 : 0.08) + Math.sin(elapsed * 4.2) * 0.055;
  }

  if (haloGroup) {
    haloGroup.rotation.y = elapsed * 2.2;
  }

  if (tailGroup) {
    const wagSpeed = state === 'run' || state === 'dance' || state === 'celebrate' ? 9.5 : 3.8;
    const wagAmp = state === 'run' || state === 'dance' || state === 'celebrate' ? 0.42 : 0.24;
    tailGroup.rotation.y = Math.sin(elapsed * wagSpeed) * wagAmp;
    tailGroup.rotation.x = state === 'run' ? -0.25 : Math.sin(elapsed * 2.6) * 0.08;
  }

  if (rig.floatWings.visible) {
    rig.floatWings.children.forEach((w, idx) => {
      const s = idx === 0 ? -1 : 1;
      w.rotation.y = s * (-0.35 + Math.sin(elapsed * 14) * 0.35);
    });
  }

  if (rig.starAuraGroup.visible) {
    rig.starAuraGroup.rotation.y = elapsed * 4.5;
  }
}
