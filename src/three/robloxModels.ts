import * as THREE from 'three';
import type { BuildingInfo, NamedNpcInfo, PowerPointDeck } from '../data/aralin7Data';
import type { ProceduralTexturePack } from './textures';
import { getElevatedSignY, type AdminRole, type AvatarAppearance } from '../game/logic';

export interface ArticulatedAvatar {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  torsoMesh: THREE.Mesh;
  leftArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  headGroup: THREE.Group;
  mouthMesh: THREE.Mesh;
  tahoCupMesh: THREE.Group;
  equippedRifleGroup: THREE.Group;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshBasicMaterial;
  angryExtrasGroup: THREE.Group;
  windowMats?: THREE.MeshStandardMaterial[];
}

export const CAR_WORLD_SCALE = 1.75;
export const TRICYCLE_WORLD_SCALE = 1.85;

export interface DriveableCarModel {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  hoodPivot: THREE.Group;
  hoodSniperRifle: THREE.Group;
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  frontLeftWheel: THREE.Mesh;
  frontRightWheel: THREE.Mesh;
  rearLeftWheel: THREE.Mesh;
  rearRightWheel: THREE.Mesh;
  seatAnchor: THREE.Group;
  leftHeadSpot: THREE.SpotLight;
  rightHeadSpot: THREE.SpotLight | null;
  headlightGlowMat: THREE.MeshStandardMaterial;
  taillightGlowMat: THREE.MeshStandardMaterial;
}

export interface RideableTricycleModel {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  frontWheelPivot: THREE.Group;
  wheels: THREE.Mesh[];
  sidecarSeatAnchor: THREE.Group;
  headlightSpot: THREE.SpotLight;
  headlightGlowMat: THREE.MeshStandardMaterial;
}

export interface MovingVehicle {
  group: THREE.Group;
  route: Array<{ x: number; z: number }>;
  progress: number;
  speed: number;
  headlightMat?: THREE.MeshStandardMaterial;
}

export interface WalkInBuildingMeshes {
  buildingId: number;
  group: THREE.Group;
  roofGroup: THREE.Group;
  leftDoorPivot?: THREE.Group;
  rightDoorPivot?: THREE.Group;
  flagMesh?: THREE.Mesh;
  windowMats: THREE.MeshStandardMaterial[];
}

export interface FlyingBirdModel {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  angle: number;
  angularSpeed: number;
  flapPhase: number;
  respawnTimer: number;
  alive: boolean;
}

export interface HorseModel {
  group: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  legPivots: THREE.Group[];
}

export interface CarabaoModel {
  group: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  legPivots: THREE.Group[];
  walkCenterX: number;
  walkCenterZ: number;
  walkRadius: number;
  angle: number;
  speed: number;
}

function makePlasticMat(
  color: number,
  tex: ProceduralTexturePack,
  opts: {
    roughness?: number;
    metalness?: number;
    map?: THREE.Texture;
    emissive?: number;
    emissiveIntensity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : color,
    map: opts.map ?? null,
    bumpMap: tex.studBump,
    bumpScale: 0.04,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

export function createBlockySniperRifle(tex: ProceduralTexturePack): THREE.Group {
  const rifle = new THREE.Group();
  const bodyMat = makePlasticMat(0x1e293b, tex, { roughness: 0.35, metalness: 0.5 });
  const barrelMat = makePlasticMat(0x475569, tex, { roughness: 0.28, metalness: 0.72 });
  const accentMat = makePlasticMat(0x059669, tex, { roughness: 0.45 });

  // Stock & Receiver (points along -Z)
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.75), accentMat);
  stock.position.set(0, 0, 0.32);
  rifle.add(stock);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.65), bodyMat);
  receiver.position.set(0, 0.04, -0.15);
  rifle.add(receiver);

  // Long Precision Barrel + Muzzle Brake
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.35, 8), barrelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.07, -1.05);
  rifle.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.22), bodyMat);
  muzzle.position.set(0, 0.07, -1.75);
  rifle.add(muzzle);

  // Optical Scope
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10), bodyMat);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.23, -0.18);
  rifle.add(scopeTube);

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.04, 10),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.1,
    })
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.23, -0.46);
  rifle.add(lens);

  return rifle;
}

export function createAdminCrownMesh(role: AdminRole): THREE.Group {
  const crown = new THREE.Group();
  const isMai = role === 'mai';
  const bandMat = new THREE.MeshStandardMaterial({
    color: isMai ? 0xfde047 : 0xfacc15,
    emissive: isMai ? 0xf472b6 : 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.78,
    roughness: 0.18,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: isMai ? 0xec4899 : 0x38bdf8,
    emissive: isMai ? 0xf472b6 : 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.1,
  });

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.43, 0.18, 12), bandMat);
  crown.add(ring);

  const prongCount = isMai ? 5 : 4;
  for (let i = 0; i < prongCount; i++) {
    const a = (i / prongCount) * Math.PI * 2;
    const isCenterFront = isMai && i === 0;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(isCenterFront ? 0.13 : 0.095, isCenterFront ? 0.42 : 0.3, 4),
      bandMat
    );
    spire.position.set(Math.sin(a) * 0.36, isCenterFront ? 0.27 : 0.22, -Math.cos(a) * 0.36);
    crown.add(spire);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(isCenterFront ? 0.09 : 0.06, 0), gemMat);
    gem.position.set(Math.sin(a) * 0.44, 0.04, -Math.cos(a) * 0.44);
    crown.add(gem);
  }

  return crown;
}

export function createRobloxAvatar(
  tex: ProceduralTexturePack,
  config: {
    isPlayer?: boolean;
    appearance?: AvatarAppearance;
    adminRole?: AdminRole;
    shirtColor?: number;
    pantsColor?: number;
    skinColor?: number;
    hatColor?: number;
    hatStyle?: AvatarAppearance['hatStyle'];
    hasBackpack?: boolean;
    hasHardHat?: boolean;
    hasGlasses?: boolean;
    hasBlueprint?: boolean;
    scale?: number;
    castShadows?: boolean;
  } = {}
): ArticulatedAvatar {
  const scale = config.scale ?? 1;
  const castSh = config.castShadows ?? true;
  const app = config.appearance;
  const shirtColor = app?.shirtColor ?? config.shirtColor ?? 0x2563eb;
  const pantsColor = app?.pantsColor ?? config.pantsColor ?? 0x1e293b;
  const skinColor = app?.skinColor ?? config.skinColor ?? 0xf5cd30;
  const hatColor = app?.hairColor ?? config.hatColor;
  const hatStyle = app?.hatStyle ?? config.hatStyle ?? (hatColor !== undefined ? 'cap' : 'none');
  const hasGlasses = app?.hasGlasses ?? config.hasGlasses ?? false;
  const hasBackpack = app?.hasBackpack ?? config.hasBackpack ?? false;

  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.45,
    metalness: 0.04,
  });

  const shirtMat =
    config.isPlayer && !app
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex.barongShirt,
          roughness: 0.68,
          metalness: 0.02,
        })
      : new THREE.MeshStandardMaterial({
          color: shirtColor,
          roughness: 0.58,
          metalness: 0.04,
        });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Ground contact shadow disc
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 16),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  group.add(shadowPlane);

  // Articulated Upper Thigh + Lower Shin Legs (hip at y=0.95)
  const thighGeo = new THREE.BoxGeometry(0.46, 0.5, 0.48);
  thighGeo.translate(0, -0.24, 0);
  const shinGeo = new THREE.BoxGeometry(0.44, 0.49, 0.46);
  shinGeo.translate(0, -0.235, 0);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.26, 0.95, 0);
  const leftThigh = new THREE.Mesh(thighGeo, pantsMat);
  leftThigh.castShadow = castSh;
  leftLegPivot.add(leftThigh);
  const leftKneePivot = new THREE.Group();
  leftKneePivot.position.set(0, -0.48, 0);
  const leftShin = new THREE.Mesh(shinGeo, pantsMat);
  leftShin.castShadow = castSh;
  leftKneePivot.add(leftShin);
  leftLegPivot.add(leftKneePivot);
  bodyRoot.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.26, 0.95, 0);
  const rightThigh = new THREE.Mesh(thighGeo, pantsMat);
  rightThigh.castShadow = castSh;
  rightLegPivot.add(rightThigh);
  const rightKneePivot = new THREE.Group();
  rightKneePivot.position.set(0, -0.48, 0);
  const rightShin = new THREE.Mesh(shinGeo, pantsMat);
  rightShin.castShadow = castSh;
  rightKneePivot.add(rightShin);
  rightLegPivot.add(rightKneePivot);
  bodyRoot.add(rightLegPivot);

  // Articulated Waist / Torso Group (pivots at hip y=0.95!)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.95, 0);
  bodyRoot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.52), shirtMat);
  torsoMesh.position.set(0, 0.5, 0); // World y=1.45 when neutral
  torsoMesh.castShadow = castSh;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Articulated Upper Arm + Forearm Elbow Pivots (+X rotation swings IN FRONT toward -Z!)
  const upperArmGeo = new THREE.BoxGeometry(0.42, 0.5, 0.44);
  upperArmGeo.translate(0, -0.22, 0);
  const forearmGeo = new THREE.BoxGeometry(0.39, 0.48, 0.41);
  forearmGeo.translate(0, -0.22, 0);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.74, 0.93, 0);
  const leftUpper = new THREE.Mesh(upperArmGeo, skinMat);
  leftUpper.castShadow = castSh;
  leftArmPivot.add(leftUpper);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.46), shirtMat);
  leftSleeve.position.y = -0.14;
  leftArmPivot.add(leftSleeve);
  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.46, 0);
  const leftForearm = new THREE.Mesh(forearmGeo, skinMat);
  leftForearm.castShadow = castSh;
  leftElbowPivot.add(leftForearm);
  leftArmPivot.add(leftElbowPivot);
  torsoGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.74, 0.93, 0);
  const rightUpper = new THREE.Mesh(upperArmGeo, skinMat);
  rightUpper.castShadow = castSh;
  rightArmPivot.add(rightUpper);
  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.46), shirtMat);
  rightSleeve.position.y = -0.14;
  rightArmPivot.add(rightSleeve);
  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -0.46, 0);
  const rightForearm = new THREE.Mesh(forearmGeo, skinMat);
  rightForearm.castShadow = castSh;
  rightElbowPivot.add(rightForearm);
  rightArmPivot.add(rightElbowPivot);
  torsoGroup.add(rightArmPivot);

  // Taho Cup Prop held in left hand
  const tahoCupMesh = new THREE.Group();
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.11, 0.32, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  const syrupTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.2 })
  );
  syrupTop.position.y = 0.15;
  tahoCupMesh.add(cupBody, syrupTop);
  tahoCupMesh.position.set(0, -0.44, -0.18);
  tahoCupMesh.visible = false;
  leftElbowPivot.add(tahoCupMesh);

  // Equipped Sniper Rifle held in right hand (with +X forward arm lift, -PI*0.48 aims forward -Z!)
  const equippedRifleGroup = createBlockySniperRifle(tex);
  equippedRifleGroup.position.set(-0.08, -0.36, -0.15);
  equippedRifleGroup.rotation.x = -Math.PI * 0.48;
  equippedRifleGroup.visible = false;
  rightElbowPivot.add(equippedRifleGroup);

  // Rolled Breakwater Blueprint held by Leah Grace L. Delgado
  if (config.hasBlueprint) {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
    );
    roll.rotation.x = Math.PI / 2;
    roll.position.set(0, -0.42, -0.2);
    rightElbowPivot.add(roll);
  }

  // Backpack
  if (hasBackpack) {
    const packMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.65,
      metalness: 0.08,
    });
    const packAccent = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.2,
    });
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.32), packMat);
    backpack.position.set(0, 0.49, 0.42);
    backpack.castShadow = castSh;
    torsoGroup.add(backpack);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.1), packAccent);
    pocket.position.set(0, 0.35, 0.6);
    torsoGroup.add(pocket);
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.37, 0);
  torsoGroup.add(headGroup);

  const headCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.68, 16),
    skinMat
  );
  headCyl.castShadow = castSh;
  headGroup.add(headCyl);

  const headTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, 0.12, 16),
    skinMat
  );
  headTop.position.y = 0.38;
  headGroup.add(headTop);

  const faceMat = new THREE.MeshBasicMaterial({ map: tex.happyFace });
  const facePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.56),
    faceMat
  );
  facePlate.position.set(0, 0, -0.425);
  facePlate.rotation.y = Math.PI;
  headGroup.add(facePlate);

  // Hidden Angry Red-and-Black Transformation Overlays (crimson glowing eyes + chest armor + danger ring)
  const angryExtrasGroup = new THREE.Group();
  angryExtrasGroup.visible = false;
  const angryEyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const chestArmor = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.42, 0.6),
    makePlasticMat(0xb91c1c, tex, { emissive: 0x7f1d1d, emissiveIntensity: 0.45 })
  );
  chestArmor.position.set(0, 1.5, 0);
  angryExtrasGroup.add(chestArmor);

  const dangerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.2, 24),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.position.y = 0.08;
  angryExtrasGroup.add(dangerRing);
  bodyRoot.add(angryExtrasGroup);
  // Store the head eye overlays directly under angryExtrasGroup userData so we hide/show cleanly without double head transforms
  const headEyeGroup = new THREE.Group();
  headEyeGroup.visible = false;
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), angryEyeMat);
    eye.position.set(ex, 0.04, -0.442);
    headEyeGroup.add(eye);
  });
  headGroup.add(headEyeGroup);
  angryExtrasGroup.userData.headEyeGroup = headEyeGroup;

  // Expressive talking mouth overlay
  const mouthMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x18181b })
  );
  mouthMesh.position.set(0, -0.14, -0.436);
  mouthMesh.visible = false;
  headGroup.add(mouthMesh);

  if (hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.3,
      metalness: 0.5,
    });
    [-0.14, 0.14].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.05), frameMat);
      rim.position.set(gx, 0.04, -0.44);
      headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.05), frameMat);
    bridge.position.set(0, 0.05, -0.44);
    headGroup.add(bridge);
  }

  // Secret Admin Crown (JTINSULLEN gold crown or MAI rose-pink/gold tiara)
  if (config.adminRole) {
    const crown = createAdminCrownMesh(config.adminRole);
    crown.position.y = 0.54;
    headGroup.add(crown);
  } else if (config.hasHardHat || (hatStyle !== 'none' && hatColor !== undefined)) {
    const chosenHatColor = config.hasHardHat ? 0xfacc15 : hatColor ?? 0x1e293b;
    const hatMat = new THREE.MeshStandardMaterial({
      color: chosenHatColor,
      roughness: 0.35,
      metalness: 0.08,
    });

    if (config.hasHardHat || hatStyle === 'cap') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.47, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hatMat
      );
      dome.position.y = 0.26;
      dome.castShadow = castSh;
      headGroup.add(dome);

      const brim = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.07, 0.42),
        hatMat
      );
      brim.position.set(0, 0.28, -0.36);
      headGroup.add(brim);

      if (config.hasHardHat) {
        const badge = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.18, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
        );
        badge.position.set(0, 0.44, -0.43);
        headGroup.add(badge);
      }
    } else if (hatStyle === 'fedora') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 14), hatMat);
      brim.position.y = 0.32;
      headGroup.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.38, 12), hatMat);
      crown.position.y = 0.52;
      headGroup.add(crown);
    } else if (hatStyle === 'beanie') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.47, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hatMat
      );
      dome.position.y = 0.26;
      headGroup.add(dome);
      const pom = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.2, 0.2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
      );
      pom.position.y = 0.74;
      headGroup.add(pom);
    } else if (hatStyle === 'spiky') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.88), hatMat);
      base.position.y = 0.38;
      headGroup.add(base);
      [-0.22, 0, 0.22].forEach((sx) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), hatMat);
        spike.position.set(sx, 0.62, 0);
        headGroup.add(spike);
      });
    }
  }

  group.scale.setScalar(scale);

  return {
    group,
    bodyRoot,
    torsoGroup,
    torsoMesh,
    leftArmPivot,
    leftElbowPivot,
    rightArmPivot,
    rightElbowPivot,
    leftLegPivot,
    leftKneePivot,
    rightLegPivot,
    rightKneePivot,
    headGroup,
    mouthMesh,
    tahoCupMesh,
    equippedRifleGroup,
    shirtMat,
    pantsMat,
    skinMat,
    faceMat,
    angryExtrasGroup,
  };
}

export function setAvatarAngryAttackerAppearance(
  av: ArticulatedAvatar,
  tex: ProceduralTexturePack,
  angry: boolean,
  origShirtHex: number,
  origPantsHex: number,
  origSkinHex: number
) {
  const headEyeGroup = av.angryExtrasGroup.userData.headEyeGroup as THREE.Group | undefined;
  if (angry) {
    av.shirtMat.color.setHex(0x09090b);
    av.pantsMat.color.setHex(0x18181b);
    av.skinMat.color.setHex(0x991b1b);
    av.faceMat.map = tex.angryFace;
    av.faceMat.needsUpdate = true;
    av.angryExtrasGroup.visible = true;
    if (headEyeGroup) headEyeGroup.visible = true;
  } else {
    av.shirtMat.color.setHex(origShirtHex);
    av.pantsMat.color.setHex(origPantsHex);
    av.skinMat.color.setHex(origSkinHex);
    av.faceMat.map = tex.happyFace;
    av.faceMat.needsUpdate = true;
    av.angryExtrasGroup.visible = false;
    if (headEyeGroup) headEyeGroup.visible = false;
  }
}

export function createNamedScholarNpc(
  tex: ProceduralTexturePack,
  npc: NamedNpcInfo
): ArticulatedAvatar {
  const av = createRobloxAvatar(tex, {
    shirtColor: npc.shirtColor,
    pantsColor: npc.pantsColor,
    hatColor: npc.hairOrHatColor,
    hatStyle: npc.id === 'npc-delgado' ? 'spiky' : 'beanie',
    hasGlasses: npc.hasGlasses,
    hasBlueprint: npc.hasBlueprint,
    scale: 0.96,
  });
  av.group.position.set(npc.pos.x, 0.14, npc.pos.z);
  av.group.rotation.y = npc.pos.rotY;
  return av;
}

export function createWalkInBuilding(
  tex: ProceduralTexturePack,
  b: BuildingInfo,
  palette: { wall: number; trim: number; roof: number; floor: number }
): WalkInBuildingMeshes {
  const group = new THREE.Group();
  const roofGroup = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];

  const w = b.width;
  const d = b.depth;
  const cx = b.center.x;
  const cz = b.center.z;
  const wallH = 6.6;
  const roofPeakH = 3.2;
  const wallT = 0.55;
  const doorW = b.doorWidth;
  const doorH = 4.6;
  const frontDir = b.doorSide === 'south' ? 1 : -1;

  const wallMat = makePlasticMat(palette.wall, tex, { roughness: 0.62 });
  const trimMat = makePlasticMat(palette.trim, tex, { roughness: 0.38 });
  const roofMat = makePlasticMat(palette.roof, tex, { roughness: 0.36 });
  const floorMat = makePlasticMat(palette.floor, tex, { roughness: 0.55 });
  const woodMat = makePlasticMat(0x78350f, tex, { roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfef08a,
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.62,
  });
  windowMats.push(glassMat);

  // Foundation plinth + Interior floor slab
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.4, 0.24, d + 1.4),
    makePlasticMat(0x64748b, tex, { roughness: 0.75 })
  );
  foundation.position.set(cx, 0.04, cz);
  foundation.receiveShadow = true;
  group.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), floorMat);
  floor.position.set(cx, 0.11, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const doorZ = b.doorSide === 'south' ? cz + d / 2 : cz - d / 2;
  const backZ = b.doorSide === 'south' ? cz - d / 2 : cz + d / 2;

  // Wrap-around Front Porch, Railings, Cobblestone Walkway & Steps outside doorway
  const porchW = b.id > 0 ? w - 1.2 : doorW + 3.4;
  const porch = new THREE.Mesh(
    new THREE.BoxGeometry(porchW, 0.18, 2.8),
    makePlasticMat(0xe2e8f0, tex, { roughness: 0.5 })
  );
  porch.position.set(cx, 0.09, doorZ + frontDir * 1.5);
  porch.receiveShadow = true;
  group.add(porch);

  if (b.id > 0) {
    const railMat = makePlasticMat(0xf8fafc, tex, { roughness: 0.42 });
    const sideWingW = Math.max(1.5, (porchW - doorW - 1.4) / 2);
    [-1, 1].forEach((side) => {
      const rx = cx + side * (doorW / 2 + 0.7 + sideWingW / 2);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(sideWingW, 0.14, 0.16), railMat);
      topBar.position.set(rx, 1.05, doorZ + frontDir * 2.78);
      group.add(topBar);
      for (let p = 0; p < 3; p++) {
        const px = rx - sideWingW * 0.38 + p * (sideWingW * 0.38);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.14), railMat);
        post.position.set(px, 0.56, doorZ + frontDir * 2.78);
        group.add(post);
      }
    });

    // Cobblestone pathway pavers from porch to spawn pad
    const paverMat = makePlasticMat(0x94a3b8, tex, { roughness: 0.72 });
    for (let s = 0; s < 3; s++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.76, 0.05, 0.75), paverMat);
      slab.position.set(cx, 0.04, doorZ + frontDir * (3.15 + s * 0.95));
      slab.receiveShadow = true;
      group.add(slab);
    }

    // Glowing Wall Lanterns flanking entrance portico
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    [-doorW / 2 - 0.65, doorW / 2 + 0.65].forEach((lx) => {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.42), woodMat);
      bracket.position.set(cx + lx, 3.65, doorZ + frontDir * 0.42);
      const globe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.32), lanternMat);
      globe.position.set(cx + lx, 3.35, doorZ + frontDir * 0.52);
      group.add(bracket, globe);
    });

    // Exterior corner greenery bushes
    const bushMat = makePlasticMat(0x15803d, tex, { roughness: 0.75 });
    [-w / 2 + 0.8, w / 2 - 0.8].forEach((bx) => {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), bushMat);
      bush.position.set(cx + bx, 0.62, doorZ + frontDir * 3.3);
      group.add(bush);
    });

    // Building 3 Plaza Props: Community Bulletin Board & Courtyard Benches
    if (b.id === 3) {
      const boardPostMat = makePlasticMat(0x475569, tex, { roughness: 0.45 });
      const boardX = cx - 8.2;
      const boardZ = doorZ + frontDir * 3.9;
      [-0.9, 0.9].forEach((ox) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), boardPostMat);
        post.position.set(boardX + ox, 1.2, boardZ);
        group.add(post);
      });
      const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.16), woodMat);
      boardFrame.position.set(boardX, 1.9, boardZ);
      const boardPin = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.2, 0.19),
        makePlasticMat(0xfef3c7, tex, { roughness: 0.6 })
      );
      boardPin.position.set(boardX, 1.9, boardZ);
      group.add(boardFrame, boardPin);

      const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.75), woodMat);
      benchSeat.position.set(cx + 8.2, 0.55, boardZ);
      const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.14), woodMat);
      benchBack.position.set(cx + 8.2, 0.88, boardZ - frontDir * 0.3);
      group.add(benchSeat, benchBack);
    }

    // Building 4 Plaza Props: Outdoor Miniature Breakwater & Blueprint Stand
    if (b.id === 4) {
      const standX = cx - 8.2;
      const standZ = doorZ + frontDir * 3.9;
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.95, 1.4),
        makePlasticMat(0x475569, tex, { roughness: 0.55 })
      );
      plinth.position.set(standX, 0.48, standZ);
      const miniRiver = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.08, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 })
      );
      miniRiver.position.set(standX, 0.98, standZ);
      const miniWall = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.34, 0.24),
        makePlasticMat(0xe2e8f0, tex, { roughness: 0.45 })
      );
      miniWall.position.set(standX, 1.15, standZ - frontDir * 0.18);
      group.add(plinth, miniRiver, miniWall);
    }
  }

  // Glowing Welcome Threshold Mat
  const accentNum = parseInt(b.accentHex.replace('#', ''), 16);
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(doorW - 0.4, 0.04, 1.5),
    new THREE.MeshStandardMaterial({
      color: accentNum,
      emissive: accentNum,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    })
  );
  matMesh.position.set(cx, 0.19, doorZ);
  group.add(matMesh);

  // Articulated Hinged Double Doors for Buildings 1-4
  let leftDoorPivot: THREE.Group | undefined;
  let rightDoorPivot: THREE.Group | undefined;
  if (b.id > 0) {
    const leafW = doorW / 2 - 0.06;
    const leafH = doorH - 0.18;
    const doorWoodMat = makePlasticMat(0x92400e, tex, { roughness: 0.48 });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.72,
      roughness: 0.25,
    });

    leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(cx - doorW / 2, 0.18, doorZ);
    const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.16), doorWoodMat);
    leftLeaf.position.set(leafW / 2, leafH / 2, 0);
    const leftGlass = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.58, 1.4, 0.2), glassMat);
    leftGlass.position.set(leafW / 2, leafH * 0.66, 0);
    const leftKnob = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.28), brassMat);
    leftKnob.position.set(leafW - 0.28, leafH * 0.44, 0);
    leftDoorPivot.add(leftLeaf, leftGlass, leftKnob);
    group.add(leftDoorPivot);

    rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(cx + doorW / 2, 0.18, doorZ);
    const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.16), doorWoodMat);
    rightLeaf.position.set(-leafW / 2, leafH / 2, 0);
    const rightGlass = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.58, 1.4, 0.2), glassMat);
    rightGlass.position.set(-leafW / 2, leafH * 0.66, 0);
    const rightKnob = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.28), brassMat);
    rightKnob.position.set(-leafW + 0.28, leafH * 0.44, 0);
    rightDoorPivot.add(rightLeaf, rightGlass, rightKnob);
    group.add(rightDoorPivot);
  }

  // Side walls (West & East)
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, d), wallMat);
  westWall.position.set(cx - w / 2, wallH / 2, cz);
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  group.add(westWall);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, d), wallMat);
  eastWall.position.set(cx + w / 2, wallH / 2, cz);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  group.add(eastWall);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallT, wallH, wallT), wallMat);
  backWall.position.set(cx, wallH / 2, backZ);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Front wall split around wide open doorway
  const sidePanelW = (w - doorW) / 2;
  const frontLeft = new THREE.Mesh(
    new THREE.BoxGeometry(sidePanelW, wallH, wallT),
    wallMat
  );
  frontLeft.position.set(cx - doorW / 2 - sidePanelW / 2, wallH / 2, doorZ);
  frontLeft.castShadow = true;
  group.add(frontLeft);

  const frontRight = new THREE.Mesh(
    new THREE.BoxGeometry(sidePanelW, wallH, wallT),
    wallMat
  );
  frontRight.position.set(cx + doorW / 2 + sidePanelW / 2, wallH / 2, doorZ);
  frontRight.castShadow = true;
  group.add(frontRight);

  // Front doorway lintel header + Decorative Portico Awning & Columns
  const lintelH = wallH - doorH;
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + 0.6, lintelH, wallT + 0.25),
    trimMat
  );
  lintel.position.set(cx, doorH + lintelH / 2, doorZ);
  lintel.castShadow = true;
  group.add(lintel);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + 2.8, 0.35, 2.2),
    trimMat
  );
  awning.position.set(cx, doorH + 0.25, doorZ + frontDir * 1.15);
  awning.rotation.x = frontDir * 0.16;
  awning.castShadow = true;
  group.add(awning);

  // Front Portico Pillars & Corner Architectural Pilasters
  [-doorW / 2 - 0.5, doorW / 2 + 0.5].forEach((px) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, doorH + 0.15, 10),
      makePlasticMat(0xf8fafc, tex, { roughness: 0.35 })
    );
    col.position.set(cx + px, doorH / 2, doorZ + frontDir * 1.85);
    col.castShadow = true;
    group.add(col);
  });

  [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [w / 2, d / 2],
  ].forEach(([px, pz]) => {
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, wallH + 0.2, 0.85),
      trimMat
    );
    pilaster.position.set(cx + px, wallH / 2, cz + pz);
    pilaster.castShadow = true;
    group.add(pilaster);
  });

  // Multi-paned Glass Windows + Flower Boxes (Front panels + East/West side walls)
  [-doorW / 2 - sidePanelW / 2, doorW / 2 + sidePanelW / 2].forEach((wx, wIdx) => {
    const winW = Math.max(2.0, sidePanelW * 0.62);
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(winW, 2.3, wallT + 0.12),
      glassMat
    );
    win.position.set(cx + wx, 3.1, doorZ);
    group.add(win);

    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(winW + 0.35, 0.22, wallT + 0.32),
      trimMat
    );
    sill.position.set(cx + wx, 1.88, doorZ);
    group.add(sill);

    const mullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.3, wallT + 0.2),
      trimMat
    );
    mullion.position.set(cx + wx, 3.1, doorZ);
    group.add(mullion);

    // Exterior Flower Box with colorful blossoms under each front window
    if (b.id > 0) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.86, 0.38, 0.48), woodMat);
      box.position.set(cx + wx, 1.62, doorZ + frontDir * 0.44);
      group.add(box);
      const bloomMat = makePlasticMat(wIdx === 0 ? 0xf43f5e : 0xfacc15, tex, { roughness: 0.55 });
      for (let f = -1; f <= 1; f++) {
        const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), bloomMat);
        bloom.position.set(cx + wx + f * 0.62, 1.88, doorZ + frontDir * 0.46);
        group.add(bloom);
      }
    }
  });

  // Side wall windows
  [-d * 0.24, d * 0.24].forEach((wz) => {
    [-w / 2, w / 2].forEach((wx) => {
      const sideWin = new THREE.Mesh(
        new THREE.BoxGeometry(wallT + 0.12, 2.2, 2.8),
        glassMat
      );
      sideWin.position.set(cx + wx, 3.2, cz + wz);
      group.add(sideWin);
    });
  });

  // Rich Furnished Interior for Buildings 1-4 (Center aisle stays wide open!)
  if (b.id > 0) {
    // 1. Patterned Center Rug + Trim Runner
    const rugBase = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.46, 0.04, d * 0.64),
      makePlasticMat(palette.trim, tex, { roughness: 0.85 })
    );
    rugBase.position.set(cx, 0.19, cz);
    const rugInner = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.36, 0.05, d * 0.52),
      makePlasticMat(0xfef3c7, tex, { roughness: 0.88 })
    );
    rugInner.position.set(cx, 0.195, cz);
    group.add(rugBase, rugInner);

    // 2. Raised Presentation Stage / Dais along Back Wall under Screens
    const stageMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.24, 3.6),
      makePlasticMat(0x334155, tex, { roughness: 0.5 })
    );
    stageMesh.position.set(cx, 0.24, backZ + frontDir * 2.1);
    const stageTrim = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.73, 0.08, 3.72),
      trimMat
    );
    stageTrim.position.set(cx, 0.34, backZ + frontDir * 2.1);
    group.add(stageMesh, stageTrim);

    // 3. Scholar Lectern beside Presentation Stage
    const lecternBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 0.65), woodMat);
    lecternBase.position.set(cx + 4.4, 0.72, backZ + frontDir * 3.1);
    const lecternTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.12, 0.8),
      makePlasticMat(palette.trim, tex)
    );
    lecternTop.position.set(cx + 4.4, 1.32, backZ + frontDir * 3.1);
    lecternTop.rotation.x = -frontDir * 0.22;
    group.add(lecternBase, lecternTop);

    // 4. Stocked Bookshelves in Back Corners
    [-w / 2 + 2.2, w / 2 - 2.2].forEach((bx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.7), woodMat);
      shelf.position.set(cx + bx, 1.64, backZ + frontDir * 0.75);
      shelf.castShadow = true;
      group.add(shelf);

      [0.9, 1.7, 2.5].forEach((by, rIdx) => {
        const books = new THREE.Mesh(
          new THREE.BoxGeometry(1.85, 0.42, 0.5),
          makePlasticMat(rIdx === 0 ? 0x2563eb : rIdx === 1 ? 0xdc2626 : 0x16a34a, tex)
        );
        books.position.set(cx + bx, by, backZ + frontDir * 0.72);
        group.add(books);
      });
    });

    // 5. Wooden Study Tables & Chairs tucked cleanly along West & East interior walls
    const chairMat = makePlasticMat(palette.trim, tex, { roughness: 0.55 });
    [-w / 2 + 2.5, w / 2 - 2.5].forEach((tx) => {
      const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 3.2), woodMat);
      tableTop.position.set(cx + tx, 1.0, cz);
      const tableLeg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.82, 2.6), woodMat);
      tableLeg.position.set(cx + tx, 0.56, cz);
      group.add(tableTop, tableLeg);

      [-0.9, 0.9].forEach((czOff) => {
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.56, 0.65), chairMat);
        const inwardShift = tx < 0 ? 1.25 : -1.25;
        chair.position.set(cx + tx + inwardShift, 0.44, cz + czOff);
        group.add(chair);
      });
    });

    // 6. Framed Aralin 7 Wall Posters mounted along Interior Side Walls + Back Wall Emblem
    const posterFrameMat = makePlasticMat(0x1e293b, tex, { roughness: 0.4 });
    const posterArtMat = new THREE.MeshStandardMaterial({
      color: accentNum,
      emissive: accentNum,
      emissiveIntensity: 0.3,
      roughness: 0.35,
    });
    [-1, 1].forEach((side) => {
      const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 3.4), posterFrameMat);
      pFrame.position.set(cx + side * (w / 2 - 0.34), 3.4, cz);
      const pArt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 3.0), posterArtMat);
      pArt.position.set(cx + side * (w / 2 - 0.36), 3.4, cz);
      group.add(pFrame, pArt);
    });

    const backBannerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.7, 0.14), posterFrameMat);
    backBannerFrame.position.set(cx, 4.1, backZ + frontDir * 0.28);
    const backBannerArt = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.35, 0.16), posterArtMat);
    backBannerArt.position.set(cx, 4.1, backZ + frontDir * 0.3);
    group.add(backBannerFrame, backBannerArt);

    // 7. Potted corner plants inside entrance
    [-w / 2 + 1.5, w / 2 - 1.5].forEach((px) => {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.34, 0.65, 8),
        makePlasticMat(0xb45309, tex)
      );
      pot.position.set(cx + px, 0.48, doorZ - frontDir * 1.4);
      group.add(pot);

      const shrub = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.58, 0),
        makePlasticMat(0x16a34a, tex)
      );
      shrub.position.set(cx + px, 1.15, doorZ - frontDir * 1.4);
      group.add(shrub);
    });

    // 8. Warm Hanging Chandeliers (roofGroup) + Interior Wall Sconces (stay visible when roof hides)
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    [-w * 0.22, w * 0.22].forEach((lx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), woodMat);
      rod.position.set(cx + lx, wallH - 0.6, cz);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 8), trimMat);
      shade.position.set(cx + lx, wallH - 1.2, cz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lampGlowMat);
      bulb.position.set(cx + lx, wallH - 1.42, cz);
      roofGroup.add(rod, shade, bulb);
    });
    [-1, 1].forEach((side) => {
      [-d * 0.2, d * 0.2].forEach((sz) => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), woodMat);
        bracket.position.set(cx + side * (w / 2 - 0.38), 3.9, cz + sz);
        const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.26), lampGlowMat);
        sconce.position.set(cx + side * (w / 2 - 0.44), 4.18, cz + sz);
        group.add(bracket, sconce);
      });
    });
  }

  // Separate Roof Group (Multi-tiered roof + cornice + hanging chandeliers + signboard)
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.8, 0.68, d + 1.8),
    roofMat
  );
  roofCap.position.set(cx, wallH + 0.32, cz);
  roofCap.castShadow = true;
  roofGroup.add(roofCap);

  if (b.id > 0) {
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(w + 2.1, 0.24, d + 2.1),
      trimMat
    );
    cornice.position.set(cx, wallH + 0.02, cz);
    roofGroup.add(cornice);

    const upperTier = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.52, 0.85, d * 0.48),
      trimMat
    );
    upperTier.position.set(cx, wallH + 1.05, cz);
    roofGroup.add(upperTier);
  }

  const roofPyramid = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.6, roofPeakH, 4),
    roofMat
  );
  roofPyramid.position.set(cx, wallH + 0.6 + roofPeakH / 2, cz);
  roofPyramid.rotation.y = Math.PI / 4;
  roofPyramid.castShadow = true;
  roofGroup.add(roofPyramid);

  group.add(roofGroup);

  // Elevated Double-Sided Canvas Title Signboard (+4.0 units clear above roof peak!)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 960;
  signCanvas.height = 192;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#18181b';
  sCtx.fillRect(0, 0, 960, 192);
  sCtx.strokeStyle = b.accentHex;
  sCtx.lineWidth = 14;
  sCtx.strokeRect(7, 7, 946, 178);
  sCtx.fillStyle = '#ffffff';
  sCtx.font = 'bold 42px sans-serif';
  sCtx.textAlign = 'center';
  sCtx.fillText(b.id > 0 ? `${b.id}. ${b.name}` : b.name, 480, 82);
  sCtx.fillStyle = '#fde047';
  sCtx.font = 'bold 28px sans-serif';
  sCtx.fillText(b.lessonTitle, 480, 142);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;

  const signY = getElevatedSignY(wallH, roofPeakH);
  const signZ = cz + frontDir * 2.2;
  const signW = Math.min(w * 0.88, 16.5);
  const signH = 2.3;
  const sideFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.25,
  });
  const faceSignMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.32,
  });

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, 0.38), [
    sideFrameMat,
    sideFrameMat,
    sideFrameMat,
    sideFrameMat,
    faceSignMat,
    faceSignMat,
  ]);
  signBoard.position.set(cx, signY, signZ);
  signBoard.castShadow = true;
  roofGroup.add(signBoard);

  const postBottomY = wallH + 0.5;
  const postHeight = signY - signH / 2 - postBottomY + 0.2;
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.3,
  });
  [-signW * 0.32, signW * 0.32].forEach((px) => {
    const truss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, postHeight, 8),
      postMat
    );
    truss.position.set(cx + px, postBottomY + postHeight / 2, signZ);
    truss.castShadow = true;
    roofGroup.add(truss);
  });

  // Classic Roblox SpawnLocation Pad outside doorway
  const spawnPad = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.14, 3.2),
    new THREE.MeshStandardMaterial({
      map: tex.spawnDecal,
      roughness: 0.35,
      metalness: 0.1,
    })
  );
  const spawnZ = b.doorSide === 'south' ? doorZ + 4.0 : doorZ - 4.0;
  spawnPad.position.set(cx, 0.08, spawnZ);
  spawnPad.receiveShadow = true;
  group.add(spawnPad);

  // Philippine Flag beside City Hall (Building 3)
  let flagMesh: THREE.Mesh | undefined;
  if (b.id === 3) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 8.8, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 })
    );
    pole.position.set(cx + w / 2 + 1.8, 4.4, doorZ - 1.2);
    pole.castShadow = true;
    group.add(pole);

    const flagGeo = new THREE.PlaneGeometry(2.8, 1.4, 8, 2);
    flagGeo.translate(1.4, 0, 0);
    flagMesh = new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({
        map: tex.phFlag,
        side: THREE.DoubleSide,
        roughness: 0.7,
      })
    );
    flagMesh.position.set(cx + w / 2 + 1.85, 7.8, doorZ - 1.2);
    group.add(flagMesh);
  }

  return {
    buildingId: b.id,
    group,
    roofGroup,
    leftDoorPivot,
    rightDoorPivot,
    flagMesh,
    windowMats,
  };
}

export function createPowerPointScreen(
  tex: ProceduralTexturePack,
  deck: PowerPointDeck
): { group: THREE.Group; glowMesh: THREE.Mesh } {
  const g = new THREE.Group();

  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.15, 0.75),
    makePlasticMat(0x1e293b, tex, { roughness: 0.45 })
  );
  stand.position.y = 0.58;
  stand.castShadow = true;
  g.add(stand);

  const accentNum = parseInt(deck.accentHex.replace('#', ''), 16);
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.0, 0.28),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: accentNum,
      emissiveIntensity: 0.24,
      roughness: 0.35,
    })
  );
  frame.position.y = 2.6;
  frame.castShadow = true;
  g.add(frame);

  const sc = document.createElement('canvas');
  sc.width = 640;
  sc.height = 384;
  const ctx = sc.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 640, 384);
  ctx.fillStyle = deck.accentHex;
  ctx.fillRect(0, 0, 640, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`${deck.screenCode} · POWERPOINT`, 28, 52);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  const words = deck.title.split(' ');
  let line = '';
  let ly = 152;
  for (const w of words) {
    const testLine = line + w + ' ';
    if (ctx.measureText(testLine).width > 580) {
      ctx.fillText(line, 28, ly);
      line = w + ' ';
      ly += 44;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, 28, ly);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`▶ Pindutin ang [E] upang buksan (${deck.slides.length} Slides)`, 28, 336);

  const screenTex = new THREE.CanvasTexture(sc);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const glowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.65),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.38,
      roughness: 0.2,
    })
  );
  glowMesh.position.set(0, 2.6, 0.16);
  g.add(glowMesh);

  g.position.set(deck.screenPos.x, 0.14, deck.screenPos.z);
  g.rotation.y = deck.screenPos.rotY;

  return { group: g, glowMesh };
}

export function createBreakwaterScaleModel(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.0, 2.8),
    makePlasticMat(0x475569, tex, { roughness: 0.55 })
  );
  table.position.y = 0.5;
  table.castShadow = true;
  g.add(table);

  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(4.1, 0.12, 2.5),
    makePlasticMat(0x65a30d, tex, { roughness: 0.7 })
  );
  grass.position.y = 1.06;
  g.add(grass);

  const river = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.14, 2.52),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 })
  );
  river.position.set(0, 1.08, 0);
  g.add(river);

  [-0.68, 0.68].forEach((bx) => {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.36, 2.45),
      makePlasticMat(0xe2e8f0, tex, { roughness: 0.5 })
    );
    wall.position.set(bx, 1.26, 0);
    g.add(wall);
  });

  const miniHouse = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.45, 0.65),
    makePlasticMat(0xf472b6, tex, { roughness: 0.55 })
  );
  miniHouse.position.set(-1.35, 1.32, 0.35);
  g.add(miniHouse);

  return g;
}

export function createDirectionalSignpost(
  tex: ProceduralTexturePack,
  lines: string[],
  rotY = 0
): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.18, 3.4, 8),
    makePlasticMat(0x78350f, tex, { roughness: 0.75 })
  );
  post.position.y = 1.7;
  post.castShadow = true;
  g.add(post);

  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 192;
  const ctx = sc.getContext('2d')!;
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  lines.forEach((l, i) => {
    ctx.fillText(l, 24, 56 + i * 48);
  });
  const sTex = new THREE.CanvasTexture(sc);
  sTex.colorSpace = THREE.SRGBColorSpace;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.2, 0.18),
    new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45 })
  );
  board.position.y = 2.75;
  board.castShadow = true;
  g.add(board);

  g.rotation.y = rotY;
  return g;
}

export function createBreakwaterSite(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const concMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.concreteWall,
    roughness: 0.68,
    metalness: 0.06,
  });

  // Concrete breakwater walls lining all river segments between the 3 widened bridges (Z = -72, 0, +72)
  const segments = [
    { z: -105.5, len: 49 },
    { z: -36, len: 54 },
    { z: 36, len: 54 },
    { z: 105.5, len: 49 },
  ];
  segments.forEach((seg) => {
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, seg.len), concMat);
    wallW.position.set(-5.8, 1.0, seg.z);
    wallW.castShadow = true;
    wallW.receiveShadow = true;
    g.add(wallW);

    const wallE = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, seg.len), concMat);
    wallE.position.set(5.8, 1.0, seg.z);
    wallE.castShadow = true;
    wallE.receiveShadow = true;
    g.add(wallE);
  });

  // Three wide river bridges at Z = -72, 0, and +72 (18.0m wide along Z for 16m avenues)
  [-72, 0, 72].forEach((bz) => {
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(15.6, 0.72, 18.0),
      makePlasticMat(0x64748b, tex, { roughness: 0.58 })
    );
    bridgeDeck.position.set(0, 0.4, bz);
    bridgeDeck.receiveShadow = true;
    bridgeDeck.castShadow = true;
    g.add(bridgeDeck);

    [-8.6, 8.6].forEach((rz) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(15.6, 0.85, 0.45),
        makePlasticMat(0xe2e8f0, tex, { roughness: 0.38 })
      );
      rail.position.set(0, 1.12, bz + rz);
      rail.castShadow = true;
      g.add(rail);
    });
  });

  return g;
}

export function createStarterHouseProps(
  tex: ProceduralTexturePack,
  cx: number,
  cz: number
): THREE.Group {
  const g = new THREE.Group();

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.05, 5.0),
    makePlasticMat(0xf59e0b, tex, { roughness: 0.85 })
  );
  rug.position.set(cx, 0.19, cz);
  rug.receiveShadow = true;
  g.add(rug);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.6, 2.4),
    makePlasticMat(0x78350f, tex, { roughness: 0.7 })
  );
  frame.position.set(cx - 5.4, 0.45, cz + 4.4);
  frame.castShadow = true;
  g.add(frame);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.38, 2.1),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.75 })
  );
  mattress.position.set(cx - 5.4, 0.88, cz + 4.4);
  g.add(mattress);

  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.4, 2.12),
    makePlasticMat(0xdc2626, tex, { roughness: 0.72 })
  );
  blanket.position.set(cx - 4.7, 0.9, cz + 4.4);
  g.add(blanket);

  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.26, 1.4),
    makePlasticMat(0xbae6fd, tex, { roughness: 0.65 })
  );
  pillow.position.set(cx - 6.4, 1.14, cz + 4.4);
  g.add(pillow);

  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.95, 1.1),
    makePlasticMat(0x92400e, tex, { roughness: 0.68 })
  );
  stand.position.set(cx - 6.0, 0.6, cz + 2.0);
  stand.castShadow = true;
  g.add(stand);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.5, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  shade.position.set(cx - 6.0, 1.5, cz + 2.0);
  g.add(shade);

  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.05, 1.7),
    makePlasticMat(0x475569, tex, { roughness: 0.55 })
  );
  desk.position.set(cx + 5.2, 0.68, cz + 4.4);
  desk.castShadow = true;
  g.add(desk);

  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.95, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    })
  );
  monitor.position.set(cx + 5.2, 1.72, cz + 4.6);
  g.add(monitor);

  return g;
}

export function createDriveableCar(tex: ProceduralTexturePack): DriveableCarModel {
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  // Lower glossy red Roblox car body (rear/cab section; front hood is articulated!)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.74, 3.25),
    makePlasticMat(0xef4444, tex, { roughness: 0.26, metalness: 0.25 })
  );
  body.position.set(0, 0.74, 0.85);
  body.castShadow = true;
  body.receiveShadow = true;
  chassisGroup.add(body);

  // Lower engine bay under the hinged hood
  const engineBay = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.42, 1.75),
    makePlasticMat(0x1e293b, tex, { roughness: 0.5 })
  );
  engineBay.position.set(0, 0.58, -1.62);
  chassisGroup.add(engineBay);

  // Sniper Rifle stored inside the car hood compartment!
  const hoodSniperRifle = createBlockySniperRifle(tex);
  hoodSniperRifle.rotation.y = Math.PI / 2;
  hoodSniperRifle.position.set(0, 0.92, -1.6);
  chassisGroup.add(hoodSniperRifle);

  // Articulated Front Hood Pivot (hinged near windshield z=-0.78)
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 1.06, -0.78);
  const hoodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 0.2, 1.78),
    makePlasticMat(0xef4444, tex, { roughness: 0.26, metalness: 0.25 })
  );
  hoodMesh.position.set(0, -0.05, -0.89);
  hoodMesh.castShadow = true;
  hoodPivot.add(hoodMesh);

  const hoodStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.22, 1.79),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.3 })
  );
  hoodStripe.position.set(0, -0.05, -0.89);
  hoodPivot.add(hoodStripe);
  chassisGroup.add(hoodPivot);

  // Front Bumper & Grille
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.32, 0.28),
    makePlasticMat(0x334155, tex, { roughness: 0.35, metalness: 0.4 })
  );
  frontBumper.position.set(0, 0.52, -2.52);
  chassisGroup.add(frontBumper);

  // White twin racing stripe on trunk/rear
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.76, 3.26),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.3 })
  );
  stripe.position.set(0, 0.74, 0.85);
  chassisGroup.add(stripe);

  // Sporty Roadster Windshield + Rear Rollbar (open-top so driver's head & hat never clip!)
  const windshieldMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.56,
    roughness: 0.1,
    metalness: 0.2,
  });
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.78, 0.12), windshieldMat);
  windshield.position.set(0, 1.48, -0.78);
  windshield.rotation.x = 0.3;
  chassisGroup.add(windshield);

  const windshieldTopBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.12, 0.16),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.3 })
  );
  windshieldTopBar.position.set(0, 1.85, -0.66);
  chassisGroup.add(windshieldTopBar);

  [-1.02, 1.02].forEach((px) => {
    const frontPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.82, 0.14),
      makePlasticMat(0x1e293b, tex, { roughness: 0.4 })
    );
    frontPillar.position.set(px, 1.48, -0.72);
    frontPillar.rotation.x = 0.3;
    chassisGroup.add(frontPillar);

    const rearPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.85, 0.18),
      makePlasticMat(0xf8fafc, tex, { roughness: 0.35 })
    );
    rearPillar.position.set(px, 1.48, 1.25);
    chassisGroup.add(rearPillar);
  });

  const rollBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.16, 0.2),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.3 })
  );
  rollBar.position.set(0, 1.9, 1.25);
  rollBar.castShadow = true;
  chassisGroup.add(rollBar);

  const seatBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.78, 0.22),
    makePlasticMat(0x1e293b, tex, { roughness: 0.65 })
  );
  seatBack.position.set(0, 1.26, 0.88);
  chassisGroup.add(seatBack);

  const steeringWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.045, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  steeringWheel.position.set(0, 1.3, -0.35);
  steeringWheel.rotation.x = Math.PI * 0.35;
  chassisGroup.add(steeringWheel);

  // Working Bright Headlights + Taillights + Three.js SpotLight beams
  const headlightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const taillightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  [-0.86, 0.86].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.12), headlightGlowMat);
    hl.position.set(lx, 0.82, -2.5);
    chassisGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.12), taillightGlowMat);
    tl.position.set(lx, 0.82, 2.49);
    chassisGroup.add(tl);
  });

  // Combined Single Headlight SpotLight beam for crisp road illumination & minimal shader light count
  const leftHeadSpot = new THREE.SpotLight(0xfff4c2, 225, 76, Math.PI * 0.28, 0.52, 1.05);
  leftHeadSpot.position.set(0, 0.96, -2.55);
  leftHeadSpot.castShadow = false;
  leftHeadSpot.visible = false;
  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, 0.1, -24);
  chassisGroup.add(headTarget);
  leftHeadSpot.target = headTarget;
  chassisGroup.add(leftHeadSpot);
  const rightHeadSpot = null;

  // Driver seat anchor
  const seatAnchor = new THREE.Group();
  seatAnchor.position.set(0, 0.26, 0.35);
  chassisGroup.add(seatAnchor);

  // 4 Articulated Wheels
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.6,
    roughness: 0.25,
  });
  const makeWheel = () => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.38, 16), tireMat);
    w.rotation.z = Math.PI / 2;
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 12), rimMat);
    w.add(hub);
    return w;
  };

  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-1.32, 0.48, -1.62);
  const frontLeftWheel = makeWheel();
  frontLeftPivot.add(frontLeftWheel);
  group.add(frontLeftPivot);

  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(1.32, 0.48, -1.62);
  const frontRightWheel = makeWheel();
  frontRightPivot.add(frontRightWheel);
  group.add(frontRightPivot);

  const rearLeftWheel = makeWheel();
  rearLeftWheel.position.set(-1.32, 0.48, 1.62);
  group.add(rearLeftWheel);

  const rearRightWheel = makeWheel();
  rearRightWheel.position.set(1.32, 0.48, 1.62);
  group.add(rearRightWheel);

  group.scale.setScalar(CAR_WORLD_SCALE);

  return {
    group,
    chassisGroup,
    hoodPivot,
    hoodSniperRifle,
    frontLeftPivot,
    frontRightPivot,
    frontLeftWheel,
    frontRightWheel,
    rearLeftWheel,
    rearRightWheel,
    seatAnchor,
    leftHeadSpot,
    rightHeadSpot,
    headlightGlowMat,
    taillightGlowMat,
  };
}

export function createRiceFieldsAndNipa(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const plot = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.24, 3.0),
        makePlasticMat(row === 1 ? 0xa3e635 : 0x65a30d, tex, { roughness: 0.72 })
      );
      plot.position.set((col - 1) * 3.7, 0.12, (row - 0.5) * 3.3);
      plot.receiveShadow = true;
      g.add(plot);
    }
  }
  return g;
}

export function createRobloxTree(tex: ProceduralTexturePack, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 2.0, 8),
    makePlasticMat(0x78350f, tex, { roughness: 0.78 })
  );
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = makePlasticMat(0x16a34a, tex, { roughness: 0.62 });
  const leafDarkMat = makePlasticMat(0x15803d, tex, { roughness: 0.65 });
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.1, 7), leafDarkMat);
  cone1.position.y = 2.5;
  cone1.castShadow = true;
  g.add(cone1);

  const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 7), leafMat);
  cone2.position.y = 3.7;
  cone2.castShadow = true;
  g.add(cone2);

  const cone3 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.3, 7), leafMat);
  cone3.position.y = 4.75;
  cone3.castShadow = true;
  g.add(cone3);

  g.scale.setScalar(scale);
  return g;
}

export function createPalmTree(tex: ProceduralTexturePack, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = makePlasticMat(0x92400e, tex, { roughness: 0.8 });
  const frondMat = makePlasticMat(0x22c55e, tex, { roughness: 0.55 });

  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.02, 0.28 - i * 0.02, 1.25, 7), trunkMat);
    seg.position.set(i * 0.14, 0.6 + i * 1.15, 0);
    seg.rotation.z = -0.09;
    seg.castShadow = true;
    g.add(seg);
  }

  const topX = 0.48;
  const topY = 4.85;
  for (let a = 0; a < 5; a++) {
    const ang = (a * Math.PI * 2) / 5;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 2.3), frondMat);
    frond.position.set(topX + Math.sin(ang) * 1.1, topY + 0.15, Math.cos(ang) * 1.1);
    frond.rotation.y = ang;
    frond.rotation.x = 0.26;
    frond.castShadow = true;
    g.add(frond);
  }

  g.scale.setScalar(scale);
  return g;
}

export interface StreetLampRig {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  coneMat: THREE.MeshBasicMaterial;
  haloMat: THREE.MeshBasicMaterial;
  poolMat: THREE.MeshBasicMaterial;
  coneMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  poolMesh: THREE.Mesh;
  worldSpotX: number;
  worldSpotZ: number;
}

export function createStreetLamp(tex: ProceduralTexturePack): StreetLampRig {
  const g = new THREE.Group();
  const poleMat = makePlasticMat(0x1e293b, tex, { roughness: 0.4, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5.4, 8), poleMat);
  pole.position.y = 2.7;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.14), poleMat);
  arm.position.set(0.45, 5.25, 0);
  g.add(arm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.44), bulbMat);
  lantern.position.set(0.92, 4.98, 0);
  g.add(lantern);

  // Soft volumetric halo around the glowing lantern
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), haloMat);
  haloMesh.position.set(0.92, 4.95, 0);
  haloMesh.visible = false;
  g.add(haloMesh);

  // Subtle translucent light cone beam
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const coneMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 2.65, 4.85, 16, 1, true), coneMat);
  coneMesh.position.set(0.92, 2.48, 0);
  coneMesh.visible = false;
  g.add(coneMesh);

  // Soft warm golden light pool hugging the road/sidewalk ground
  const poolMat = new THREE.MeshBasicMaterial({
    map: tex.lightPool,
    color: 0xfde68a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    blending: THREE.AdditiveBlending,
  });
  const poolMesh = new THREE.Mesh(new THREE.CircleGeometry(4.8, 24), poolMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.set(0.92, 0.228, 0);
  poolMesh.visible = false;
  g.add(poolMesh);

  return {
    group: g,
    bulbMat,
    coneMat,
    haloMat,
    poolMat,
    coneMesh,
    haloMesh,
    poolMesh,
    worldSpotX: 0,
    worldSpotZ: 0,
  };
}

export function createParkBench(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const wood = makePlasticMat(0x92400e, tex, { roughness: 0.72 });
  const iron = makePlasticMat(0x1e293b, tex, { roughness: 0.4, metalness: 0.5 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.85), wood);
  seat.position.y = 0.62;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.14), wood);
  back.position.set(0, 1.05, 0.36);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(back);

  [-1.05, 1.05].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.8), iron);
    leg.position.set(lx, 0.31, 0);
    g.add(leg);
  });

  return g;
}

export function createMarketStall(tex: ProceduralTexturePack, canopyColor: number): THREE.Group {
  const g = new THREE.Group();
  const wood = makePlasticMat(0x78350f, tex, { roughness: 0.75 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 1.8), wood);
  counter.position.y = 0.58;
  counter.castShadow = true;
  g.add(counter);

  [-1.7, 1.7].forEach((px) => {
    [-0.75, 0.75].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 0.18), wood);
      post.position.set(px, 1.4, pz);
      g.add(post);
    });
  });

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.25, 2.5),
    makePlasticMat(canopyColor, tex, { roughness: 0.45 })
  );
  canopy.position.set(0, 2.85, 0);
  canopy.rotation.x = 0.14;
  canopy.castShadow = true;
  g.add(canopy);

  return g;
}

export function createHorseAndStable(tex: ProceduralTexturePack): {
  group: THREE.Group;
  horse: HorseModel;
} {
  const group = new THREE.Group();
  const wood = makePlasticMat(0x78350f, tex, { roughness: 0.78 });
  const roofMat = makePlasticMat(0xb45309, tex, { roughness: 0.6 });
  const hayMat = makePlasticMat(0xfacc15, tex, { roughness: 0.88 });

  // Open-front wooden stable shelter
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.16, 7.2),
    makePlasticMat(0x92400e, tex, { roughness: 0.85 })
  );
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.0, 0.45), wood);
  backWall.position.set(0, 2.0, 3.4);
  backWall.castShadow = true;
  group.add(backWall);

  [-4.3, 4.3].forEach((wx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.0, 7.0), wood);
    side.position.set(wx, 2.0, 0);
    side.castShadow = true;
    group.add(side);

    const frontPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.0, 0.45), wood);
    frontPost.position.set(wx, 2.0, -3.4);
    group.add(frontPost);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.45, 8.0), roofMat);
  roof.position.set(0, 4.25, 0);
  roof.rotation.x = 0.1;
  roof.castShadow = true;
  group.add(roof);

  // Hay bales inside corner
  const hay1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.2), hayMat);
  hay1.position.set(-2.9, 0.66, 2.2);
  hay1.castShadow = true;
  group.add(hay1);

  const hay2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.1), hayMat);
  hay2.position.set(-2.9, 1.55, 2.2);
  group.add(hay2);

  // Blocky Roblox Horse
  const horseGroup = new THREE.Group();
  horseGroup.position.set(0.8, 0.16, 0);
  const coatMat = makePlasticMat(0x854d0e, tex, { roughness: 0.58 });
  const maneMat = makePlasticMat(0x18181b, tex, { roughness: 0.72 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 2.5), coatMat);
  body.position.set(0, 1.55, 0);
  body.castShadow = true;
  horseGroup.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.9, -1.05);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.68), coatMat);
  neck.position.set(0, 0.48, -0.15);
  neck.rotation.x = 0.35;
  headPivot.add(neck);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 1.15), coatMat);
  snout.position.set(0, 0.95, -0.62);
  snout.rotation.x = 0.25;
  headPivot.add(snout);

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.22), maneMat);
  mane.position.set(0, 0.58, 0.16);
  mane.rotation.x = 0.35;
  headPivot.add(mane);

  [-0.2, 0.2].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.14), coatMat);
    ear.position.set(ex, 1.32, -0.22);
    headPivot.add(ear);
  });
  horseGroup.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.85, 1.25);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.24), maneMat);
  tail.position.set(0, -0.48, 0.12);
  tail.rotation.x = 0.24;
  tailPivot.add(tail);
  horseGroup.add(tailPivot);

  const legGeo = new THREE.BoxGeometry(0.32, 1.05, 0.32);
  legGeo.translate(0, -0.525, 0);
  const legPivots: THREE.Group[] = [];
  [
    [-0.42, -0.92],
    [0.42, -0.92],
    [-0.42, 0.92],
    [0.42, 0.92],
  ].forEach(([lx, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, 1.05, lz);
    const lMesh = new THREE.Mesh(legGeo, coatMat);
    lMesh.castShadow = true;
    lp.add(lMesh);
    horseGroup.add(lp);
    legPivots.push(lp);
  });

  group.add(horseGroup);

  return {
    group,
    horse: { group: horseGroup, headPivot, tailPivot, legPivots },
  };
}

export function createVolcano(
  tex: ProceduralTexturePack,
  baseRadius: number,
  height: number
): { group: THREE.Group; lavaMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
    flatShading: true,
  });
  const lowerRockMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.92,
    flatShading: true,
  });
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.lavaTexture,
    emissive: 0xff5500,
    emissiveMap: tex.lavaTexture,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  // Main truncated volcanic cone
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.26, baseRadius, height, 10),
    rockMat
  );
  cone.position.y = height / 2;
  cone.castShadow = true;
  cone.receiveShadow = true;
  group.add(cone);

  // Rugged base skirt
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.82, baseRadius * 1.15, height * 0.28, 9),
    lowerRockMat
  );
  skirt.position.y = height * 0.14;
  group.add(skirt);

  // Glowing Crater Pool at Summit
  const crater = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 0.22, baseRadius * 0.22, 0.8, 12),
    lavaMat
  );
  crater.position.y = height - 0.15;
  group.add(crater);

  // Glowing lava fissure streams running down the slope
  for (let i = 0; i < 3; i++) {
    const ang = i * 2.1 + 0.5;
    const vein = new THREE.Mesh(new THREE.BoxGeometry(1.6, height * 0.72, 1.2), lavaMat);
    const midR = baseRadius * 0.5;
    vein.position.set(Math.sin(ang) * midR, height * 0.45, Math.cos(ang) * midR);
    vein.rotation.y = ang;
    vein.rotation.x = -0.38;
    group.add(vein);
  }

  return { group, lavaMat };
}

export function createRobloxTntBomb(tex: ProceduralTexturePack): {
  group: THREE.Group;
  blinkMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Pedestal pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.2, 3.2),
    makePlasticMat(0x334155, tex, { roughness: 0.6 })
  );
  pad.position.y = 0.1;
  group.add(pad);

  // Classic Roblox Red TNT Crate
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.75, 1.75),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.tntTexture,
      roughness: 0.45,
    })
  );
  crate.position.y = 1.08;
  crate.castShadow = true;
  group.add(crate);

  // Fuse & Blinking Warning Beacon
  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8),
    makePlasticMat(0x0f172a, tex)
  );
  fuse.position.y = 2.22;
  group.add(fuse);

  const blinkMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), blinkMat);
  beacon.position.y = 2.58;
  group.add(beacon);

  return { group, blinkMat };
}

export function createMagtatahoVendor(tex: ProceduralTexturePack): ArticulatedAvatar {
  const av = createRobloxAvatar(tex, {
    shirtColor: 0xf8fafc,
    pantsColor: 0x1d4ed8,
    skinColor: 0xe8b57c,
    hatStyle: 'none',
    scale: 0.98,
  });

  // Classic woven Filipino Salakot Cone Hat
  const salakot = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 0.42, 12),
    makePlasticMat(0xd97706, tex, { roughness: 0.65 })
  );
  salakot.position.y = 0.48;
  salakot.castShadow = true;
  av.headGroup.add(salakot);

  // Bamboo Shoulder Pole (Pingga) + Two Shiny Aluminum Taho Buckets attached to torsoGroup
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8),
    makePlasticMat(0xb45309, tex, { roughness: 0.7 })
  );
  pole.rotation.z = Math.PI / 2;
  pole.position.set(0, 1.03, 0);
  av.torsoGroup.add(pole);

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.78,
    roughness: 0.22,
  });
  [-1.18, 1.18].forEach((bx) => {
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6),
      makePlasticMat(0x78350f, tex)
    );
    rope.position.set(bx, 0.67, 0);
    av.torsoGroup.add(rope);

    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.65, 12), metalMat);
    bucket.position.set(bx, 0.13, 0);
    bucket.castShadow = true;
    av.torsoGroup.add(bucket);
  });

  return av;
}

export function createFlyingBird(colorHex: number): {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.45,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.3), bodyMat);
  body.castShadow = true;
  group.add(body);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 4), beakMat);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, 0.05, -0.82);
  group.add(beak);

  const leftWing = new THREE.Group();
  leftWing.position.set(-0.35, 0.14, 0);
  const lwMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.65), wingMat);
  lwMesh.position.set(-0.58, 0, 0);
  leftWing.add(lwMesh);
  group.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.35, 0.14, 0);
  const rwMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.65), wingMat);
  rwMesh.position.set(0.58, 0, 0);
  rightWing.add(rwMesh);
  group.add(rightWing);

  return { group, leftWing, rightWing };
}

export function createCelestialRig(): {
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  stars: THREE.Points;
  starMat: THREE.PointsMaterial;
} {
  const sunMesh = new THREE.Mesh(
    new THREE.BoxGeometry(14, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );

  const moonMesh = new THREE.Mesh(
    new THREE.BoxGeometry(11, 11, 11),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );

  const starCount = 240;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 240;
    positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    positions[i * 3 + 1] = Math.sin(phi) * r + 25;
    positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 2.4,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);

  return { sunMesh, moonMesh, stars, starMat };
}

export function createJeepney(
  tex: ProceduralTexturePack,
  color: number
): { group: THREE.Group; headlightMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.0, 3.8),
    makePlasticMat(color, tex, { roughness: 0.35, metalness: 0.2 })
  );
  chassis.position.y = 0.8;
  chassis.castShadow = true;
  g.add(chassis);

  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.72, 1.05),
    makePlasticMat(0xfacc15, tex, { roughness: 0.3, metalness: 0.25 })
  );
  hood.position.set(0, 0.72, -2.25);
  hood.castShadow = true;
  g.add(hood);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.45, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.2 })
  );
  windshield.position.set(0, 1.28, -1.78);
  g.add(windshield);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.26, 3.9),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.3 })
  );
  roof.position.set(0, 1.56, 0);
  g.add(roof);

  // Glowing Headlights (+Z in local group because lookAt aligns +Z to target direction!)
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  [-0.55, 0.55].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.1), headlightMat);
    hl.position.set(hx, 0.72, 1.92);
    g.add(hl);
    const hlFront = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.1), headlightMat);
    hlFront.position.set(hx, 0.72, -2.78);
    g.add(hlFront);
  });

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  [
    [-0.95, -1.5],
    [0.95, -1.5],
    [-0.95, 1.3],
    [0.95, 1.3],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    g.add(w);
  });

  g.scale.setScalar(1.85);
  return { group: g, headlightMat };
}

export function createTricycle(
  tex: ProceduralTexturePack,
  color: number
): { group: THREE.Group; headlightMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const bike = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.8, 1.9),
    makePlasticMat(0x1e293b, tex, { roughness: 0.4 })
  );
  bike.position.set(-0.48, 0.6, 0);
  bike.castShadow = true;
  g.add(bike);

  const sidecar = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.9, 1.6),
    makePlasticMat(color, tex, { roughness: 0.35 })
  );
  sidecar.position.set(0.48, 0.7, 0.1);
  sidecar.castShadow = true;
  g.add(sidecar);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.2, 1.75),
    makePlasticMat(0xfef08a, tex, { roughness: 0.45 })
  );
  canopy.position.set(0.22, 1.4, 0.05);
  g.add(canopy);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.1), headlightMat);
  hl.position.set(-0.48, 0.88, 0.96);
  g.add(hl);

  g.scale.setScalar(TRICYCLE_WORLD_SCALE);
  return { group: g, headlightMat };
}

export function createRideableTricycle(
  tex: ProceduralTexturePack,
  accentColor = 0x10b981
): RideableTricycleModel {
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const chromeMat = makePlasticMat(0xe2e8f0, tex, { roughness: 0.25, metalness: 0.65 });
  const bikeMat = makePlasticMat(0x1e293b, tex, { roughness: 0.38, metalness: 0.25 });
  const sidecarMat = makePlasticMat(accentColor, tex, { roughness: 0.34, metalness: 0.15 });
  const roofMat = makePlasticMat(0xfacc15, tex, { roughness: 0.36 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.25 });

  // Left Motorcycle Frame (-Z forward!)
  const bikeBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 1.65), bikeMat);
  bikeBody.position.set(-0.66, 0.62, 0.05);
  bikeBody.castShadow = true;
  chassisGroup.add(bikeBody);

  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.55), sidecarMat);
  tank.position.set(-0.66, 0.98, -0.25);
  chassisGroup.add(tank);

  const bikeSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.18, 0.72),
    makePlasticMat(0x0f172a, tex, { roughness: 0.7 })
  );
  bikeSeat.position.set(-0.66, 0.94, 0.35);
  chassisGroup.add(bikeSeat);

  // Handlebars + Headlight (Forward = -Z)
  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 0.12), chromeMat);
  handlebar.position.set(-0.66, 1.24, -0.58);
  chassisGroup.add(handlebar);

  const headlightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.12), headlightGlowMat);
  hlMesh.position.set(-0.66, 1.12, -0.78);
  chassisGroup.add(hlMesh);

  const headlightSpot = new THREE.SpotLight(0xfff4c2, 165, 65, Math.PI * 0.24, 0.45, 1.05);
  headlightSpot.position.set(-0.66, 1.12, -0.84);
  headlightSpot.castShadow = false;
  headlightSpot.visible = false;
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(-0.66, 0.1, -22);
  chassisGroup.add(spotTarget);
  headlightSpot.target = spotTarget;
  chassisGroup.add(headlightSpot);

  // TODA Driver NPC seated on motorcycle (slightly compact so passenger stands out clearly)
  const driver = createRobloxAvatar(tex, {
    shirtColor: 0x059669,
    pantsColor: 0x1e293b,
    skinColor: 0xf1c27d,
    hatStyle: 'cap',
    hatColor: 0xfacc15,
    scale: 0.66,
  });
  driver.group.position.set(-0.66, 0.48, 0.36);
  driver.leftLegPivot.rotation.x = Math.PI / 2.6;
  driver.rightLegPivot.rotation.x = Math.PI / 2.6;
  driver.leftKneePivot.rotation.x = -Math.PI / 2.4;
  driver.rightKneePivot.rotation.x = -Math.PI / 2.4;
  driver.leftArmPivot.rotation.x = 1.05;
  driver.rightArmPivot.rotation.x = 1.05;
  driver.leftElbowPivot.rotation.x = 0.25;
  driver.rightElbowPivot.rotation.x = 0.25;
  chassisGroup.add(driver.group);

  // Passenger Sidecar on the right (x = +0.58) with spacious open boarding interior
  const sidecarFloor = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.62), sidecarMat);
  sidecarFloor.position.set(0.58, 0.36, 0.08);
  sidecarFloor.castShadow = true;
  chassisGroup.add(sidecarFloor);

  const sidecarBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.92, 0.18), sidecarMat);
  sidecarBack.position.set(0.58, 0.86, 0.82);
  sidecarBack.castShadow = true;
  chassisGroup.add(sidecarBack);

  const sidecarCowlFront = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 0.34), sidecarMat);
  sidecarCowlFront.position.set(0.58, 0.68, -0.58);
  sidecarCowlFront.castShadow = true;
  chassisGroup.add(sidecarCowlFront);

  const sidecarRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 1.54), sidecarMat);
  sidecarRightWall.position.set(1.1, 0.72, 0.08);
  sidecarRightWall.castShadow = true;
  chassisGroup.add(sidecarRightWall);

  const seatCushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.18, 0.72),
    makePlasticMat(0x1e293b, tex, { roughness: 0.75 })
  );
  seatCushion.position.set(0.56, 0.48, 0.3);
  chassisGroup.add(seatCushion);

  const sidecarWindshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.56, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.55,
      roughness: 0.12,
    })
  );
  sidecarWindshield.position.set(0.58, 1.24, -0.68);
  sidecarWindshield.rotation.x = 0.18;
  chassisGroup.add(sidecarWindshield);

  // Canopy struts & bright Filipino Tricycle yellow canopy roof (tall enough for seated avatar!)
  [
    [1.08, -0.64],
    [1.08, 0.8],
    [0.06, 0.8],
    [-0.08, -0.64],
  ].forEach(([px, pz]) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.08), chromeMat);
    strut.position.set(px, 1.48, pz);
    chassisGroup.add(strut);
  });

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 1.72), roofMat);
  canopy.position.set(0.28, 2.18, 0.08);
  canopy.castShadow = true;
  chassisGroup.add(canopy);

  const todaSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.24, 0.14),
    makePlasticMat(0xef4444, tex, { roughness: 0.35 })
  );
  todaSign.position.set(0.54, 2.34, -0.64);
  chassisGroup.add(todaSign);

  // Passenger Seat Anchor inside the sidecar
  const sidecarSeatAnchor = new THREE.Group();
  sidecarSeatAnchor.position.set(0.56, 0.32, 0.22);
  chassisGroup.add(sidecarSeatAnchor);

  // Articulated Wheels
  const makeWheel = () => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 10), rimMat);
    w.add(hub);
    return w;
  };

  const frontWheelPivot = new THREE.Group();
  frontWheelPivot.position.set(-0.66, 0.35, -0.78);
  const frontWheel = makeWheel();
  frontWheelPivot.add(frontWheel);
  group.add(frontWheelPivot);

  const rearWheel = makeWheel();
  rearWheel.position.set(-0.66, 0.35, 0.78);
  group.add(rearWheel);

  const sideWheel = makeWheel();
  sideWheel.position.set(1.24, 0.35, 0.16);
  group.add(sideWheel);

  group.scale.setScalar(TRICYCLE_WORLD_SCALE);

  return {
    group,
    chassisGroup,
    frontWheelPivot,
    wheels: [frontWheel, rearWheel, sideWheel],
    sidecarSeatAnchor,
    headlightSpot,
    headlightGlowMat,
  };
}

export function createMotorcycle(
  tex: ProceduralTexturePack,
  color: number
): { group: THREE.Group; headlightMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.56, 1.85),
    makePlasticMat(color, tex, { roughness: 0.3, metalness: 0.25 })
  );
  body.position.y = 0.68;
  body.castShadow = true;
  g.add(body);

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.1, 0.12),
    makePlasticMat(0xe2e8f0, tex, { metalness: 0.6 })
  );
  handle.position.set(0, 1.06, 0.64);
  g.add(handle);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  [-0.68, 0.68].forEach((wz) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.32, wz);
    g.add(w);
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.1), headlightMat);
  hl.position.set(0, 0.88, 0.92);
  g.add(hl);

  g.scale.setScalar(1.85);
  return { group: g, headlightMat };
}

export function createLowPolyCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
  });
  const puffs = [
    [0, 0, 0, 1.6],
    [-1.4, -0.25, 0.2, 1.2],
    [1.4, -0.2, -0.2, 1.25],
    [0.3, 0.4, 0.6, 1.1],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

/**
 * Red & Black Hostile Attacker NPC (spawns every 20 mins or manually via HUD / Admin)
 */
export function createAttackerNpc(tex: ProceduralTexturePack): ArticulatedAvatar {
  const av = createRobloxAvatar(tex, {
    shirtColor: 0x09090b,
    pantsColor: 0x18181b,
    skinColor: 0x991b1b,
    hatColor: 0xdc2626,
    hatStyle: 'spiky',
    scale: 1.08,
  });

  // Glowing sinister crimson eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), eyeMat);
    eye.position.set(ex, 0.05, -0.44);
    av.headGroup.add(eye);
  });

  // Red chest armor trim + danger aura ring at feet
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.42, 0.62),
    makePlasticMat(0xb91c1c, tex, { emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
  );
  plate.position.set(0, 0.56, 0);
  av.torsoGroup.add(plate);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 24),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  av.group.add(ring);

  return av;
}

/**
 * Towering Giant Waving Philippine Flag Monument at Central Esplanade Plaza (0, 0)
 */
export function createGiantFlagpole(tex: ProceduralTexturePack): {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Grand Stone Esplanade Deck bridging across the river center (24 x 24)
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.42, 24),
    makePlasticMat(0xe2e8f0, tex, { roughness: 0.55 })
  );
  deck.position.y = 0.21;
  deck.receiveShadow = true;
  group.add(deck);

  const inlay = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 0.48, 24),
    makePlasticMat(0x1e3a8a, tex, { roughness: 0.45 })
  );
  inlay.position.y = 0.26;
  inlay.receiveShadow = true;
  group.add(inlay);

  // Monument pedestal steps
  const step1 = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.9, 6.8),
    makePlasticMat(0xf8fafc, tex, { roughness: 0.4 })
  );
  step1.position.y = 0.92;
  step1.castShadow = true;
  group.add(step1);

  const step2 = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.4, 4.4),
    makePlasticMat(0xcbd5e1, tex, { roughness: 0.35 })
  );
  step2.position.y = 2.05;
  step2.castShadow = true;
  group.add(step2);

  // 26m Towering Steel Flagpole + Golden Sun Finial
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 26, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.72, roughness: 0.24 })
  );
  pole.position.y = 14.5;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  finial.position.y = 27.6;
  group.add(finial);

  // Giant 14m x 7.5m Philippine Flag with dense 24x10 mesh for fluid vertex waves
  const flagGeo = new THREE.PlaneGeometry(14, 7.5, 24, 10);
  flagGeo.translate(7, 0, 0);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({
      map: tex.phFlag,
      side: THREE.DoubleSide,
      roughness: 0.62,
    })
  );
  flagMesh.position.set(0.26, 23.0, 0);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  return { group, flagMesh };
}

export function createSariSariStore(
  tex: ProceduralTexturePack,
  accentColor: number
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 3.6, 3.8),
    makePlasticMat(0xfef3c7, tex, { roughness: 0.65 })
  );
  body.position.y = 1.8;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Painted lower apron
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(4.68, 1.35, 3.86),
    makePlasticMat(accentColor, tex, { roughness: 0.45 })
  );
  apron.position.y = 0.68;
  g.add(apron);

  // Stocked candy/snack shelf window
  const shelfWin = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.45),
    new THREE.MeshStandardMaterial({ map: tex.sariSariShelf, roughness: 0.45 })
  );
  shelfWin.position.set(0, 2.25, 1.94);
  g.add(shelfWin);

  // Serving ledge
  const ledge = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.16, 0.72),
    makePlasticMat(0x78350f, tex)
  );
  ledge.position.set(0, 1.42, 2.18);
  g.add(ledge);

  // Slanted striped awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.2, 2.1),
    makePlasticMat(accentColor, tex, { roughness: 0.4 })
  );
  awning.position.set(0, 3.25, 2.45);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  g.add(awning);

  // Corrugated roof + Signboard
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.3, 4.4),
    makePlasticMat(0x64748b, tex, { roughness: 0.55, metalness: 0.3 })
  );
  roof.position.y = 3.72;
  roof.castShadow = true;
  g.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.15, 0.24),
    new THREE.MeshStandardMaterial({ map: tex.sariSariSign, roughness: 0.35 })
  );
  sign.position.set(0, 4.5, 1.8);
  g.add(sign);

  return g;
}

export function createPalengke(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.28, 13),
    makePlasticMat(0xcbd5e1, tex, { roughness: 0.75 })
  );
  base.position.y = 0.14;
  base.receiveShadow = true;
  g.add(base);

  const pillarMat = makePlasticMat(0x334155, tex);
  [-8.2, 0, 8.2].forEach((px) => {
    [-5.6, 5.6].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), pillarMat);
      col.position.set(px, 2.7, pz);
      col.castShadow = true;
      g.add(col);
    });
  });

  // Twin-pitch green/gold Barangay Market roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.55, 14.6),
    makePlasticMat(0x059669, tex, { roughness: 0.45 })
  );
  roof.position.y = 5.6;
  roof.castShadow = true;
  g.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 2.1, 0.35),
    new THREE.MeshStandardMaterial({ map: tex.palengkeSign, roughness: 0.35 })
  );
  sign.position.set(0, 6.9, 7.1);
  g.add(sign);

  // Market tables inside
  [0xef4444, 0xf59e0b, 0x0284c7, 0x10b981].forEach((c, idx) => {
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.0, 1.8),
      makePlasticMat(c, tex)
    );
    tbl.position.set(-5.8 + idx * 3.85, 0.78, 0);
    tbl.castShadow = true;
    g.add(tbl);
  });

  return g;
}

export function createCoveredBasketballCourt(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const courtFloor = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.22, 12),
    makePlasticMat(0x2563eb, tex, { roughness: 0.55 })
  );
  courtFloor.position.y = 0.11;
  courtFloor.receiveShadow = true;
  g.add(courtFloor);

  // Red center key & circle
  const key = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.24, 9.2),
    makePlasticMat(0xdc2626, tex, { roughness: 0.55 })
  );
  key.position.y = 0.12;
  g.add(key);

  const innerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.26, 8.4),
    makePlasticMat(0x3b82f6, tex, { roughness: 0.55 })
  );
  innerFloor.position.y = 0.13;
  g.add(innerFloor);

  // 6 Steel columns + Arched Barangay Covered Court canopy
  const steelMat = makePlasticMat(0x1e293b, tex, { metalness: 0.5 });
  [-8.4, 0, 8.4].forEach((px) => {
    [-5.6, 5.6].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.42), steelMat);
      post.position.set(px, 3.1, pz);
      post.castShadow = true;
      g.add(post);
    });
  });

  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.2, 19.2, 12, 1, false, 0, Math.PI),
    makePlasticMat(0x0284c7, tex, { roughness: 0.4 })
  );
  roof.rotation.z = Math.PI / 2;
  roof.position.y = 5.4;
  roof.scale.set(0.32, 1, 0.88);
  roof.castShadow = true;
  g.add(roof);

  // Basketball hoops at West & East ends
  [-7.2, 7.2].forEach((hx) => {
    const dir = hx < 0 ? 1 : -1;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.24), steelMat);
    pole.position.set(hx, 1.8, 0);
    g.add(pole);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.4, 2.0),
      makePlasticMat(0xf8fafc, tex)
    );
    board.position.set(hx + dir * 0.4, 3.55, 0);
    g.add(board);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 6, 12),
      makePlasticMat(0xf97316, tex)
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx + dir * 0.88, 3.2, 0);
    g.add(rim);
  });

  return g;
}

export function createChapel(tex: ProceduralTexturePack): {
  group: THREE.Group;
  windowMats: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const wallMat = makePlasticMat(0xfef9c3, tex, { roughness: 0.65 });
  const roofMat = makePlasticMat(0x9a3412, tex, { roughness: 0.45 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  windowMats.push(winMat);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.8, 12.5), wallMat);
  nave.position.y = 2.9;
  nave.castShadow = true;
  nave.receiveShadow = true;
  g.add(nave);

  const bellTower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9.2, 3.4), wallMat);
  bellTower.position.set(0, 4.6, 5.4);
  bellTower.castShadow = true;
  g.add(bellTower);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.3;
  roof.scale.set(0.92, 1, 1.24);
  g.add(roof);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 4), roofMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 10.8, 5.4);
  g.add(spire);

  // Golden Cross on spire
  const gold = makePlasticMat(0xfacc15, tex, { metalness: 0.7, emissive: 0xca8a04, emissiveIntensity: 0.25 });
  const cV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 0.28), gold);
  cV.position.set(0, 12.9, 5.4);
  g.add(cV);
  const cH = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.28), gold);
  cH.position.set(0, 13.2, 5.4);
  g.add(cH);

  // Stained windows & Door
  [-4.82, 4.82].forEach((wx) => {
    [-2.5, 1.5].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.2), winMat);
      w.position.set(wx, 3.2, wz);
      g.add(w);
    });
  });

  const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.25), makePlasticMat(0x78350f, tex));
  door.position.set(0, 1.8, 7.12);
  g.add(door);

  return { group: g, windowMats };
}

export function createHealthClinic(tex: ProceduralTexturePack): {
  group: THREE.Group;
  windowMats: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const wallMat = makePlasticMat(0xf8fafc, tex, { roughness: 0.55 });
  const trimMat = makePlasticMat(0x10b981, tex, { roughness: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfef08a,
    emissiveIntensity: 0.12,
    roughness: 0.15,
  });
  windowMats.push(winMat);

  const main = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.8, 8.8), wallMat);
  main.position.y = 2.4;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.65, 9.6), trimMat);
  roof.position.y = 5.12;
  roof.castShadow = true;
  g.add(roof);

  // Red Medical Cross Emblem
  const red = makePlasticMat(0xef4444, tex);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.25), red);
  crossV.position.set(0, 3.8, 4.48);
  g.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.25), red);
  crossH.position.set(0, 3.8, 4.48);
  g.add(crossH);

  [-3.4, 3.4].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.18), winMat);
    win.position.set(wx, 2.3, 4.45);
    g.add(win);
  });

  return { group: g, windowMats };
}

export function createTownhouse(
  tex: ProceduralTexturePack,
  wallColor: number,
  roofColor: number
): { group: THREE.Group; windowMats: THREE.MeshStandardMaterial[] } {
  const g = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0xfef08a,
    emissiveIntensity: 0.14,
    roughness: 0.18,
  });
  windowMats.push(winMat);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 7.6, 7.6),
    makePlasticMat(wallColor, tex, { roughness: 0.6 })
  );
  body.position.y = 3.8;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.8, 2.6, 4),
    makePlasticMat(roofColor, tex, { roughness: 0.4 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 8.9;
  roof.castShadow = true;
  g.add(roof);

  [-2.3, 2.3].forEach((wx) => {
    [2.1, 5.4].forEach((wy) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 0.18), winMat);
      w.position.set(wx, wy, 3.85);
      g.add(w);
    });
  });

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.8, 0.2),
    makePlasticMat(0x78350f, tex)
  );
  door.position.set(0, 1.4, 3.86);
  g.add(door);

  return { group: g, windowMats };
}

export function createWelcomeArch(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = makePlasticMat(0xe2e8f0, tex, { map: tex.heritageStone, roughness: 0.72 });
  [-9.6, 9.6].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.9, 8.2, 1.9), stoneMat);
    col.position.set(px, 4.1, 0);
    col.castShadow = true;
    g.add(col);
  });

  const span = new THREE.Mesh(
    new THREE.BoxGeometry(22.2, 2.4, 1.4),
    makePlasticMat(0x1e3a8a, tex, { roughness: 0.4 })
  );
  span.position.y = 8.2;
  span.castShadow = true;
  g.add(span);

  const bannerFront = new THREE.Mesh(
    new THREE.PlaneGeometry(18.6, 1.9),
    new THREE.MeshStandardMaterial({ map: tex.welcomeBanner, roughness: 0.35 })
  );
  bannerFront.position.set(0, 8.2, 0.74);
  g.add(bannerFront);

  const bannerBack = new THREE.Mesh(
    new THREE.PlaneGeometry(18.6, 1.9),
    new THREE.MeshStandardMaterial({ map: tex.welcomeBanner, roughness: 0.35 })
  );
  bannerBack.position.set(0, 8.2, -0.74);
  bannerBack.rotation.y = Math.PI;
  g.add(bannerBack);

  return g;
}

export function createFiestaBanderitas(length = 26): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xef4444, 0xfacc15, 0x2563eb, 0x10b981, 0xec4899, 0xf97316];
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, length, 6),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  cord.rotation.z = Math.PI / 2;
  g.add(cord);

  const count = Math.floor(length / 1.4);
  const startX = -length / 2 + 0.7;
  for (let i = 0; i < count; i++) {
    const sag = Math.sin(((i + 0.5) / count) * Math.PI) * -0.55;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.95, 3),
      new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        roughness: 0.45,
      })
    );
    flag.rotation.x = Math.PI;
    flag.position.set(startX + i * 1.4, -0.45 + sag, 0);
    g.add(flag);
  }
  return g;
}

export function createUndergroundRiverKarst(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    flatShading: true,
  });
  const mossMat = makePlasticMat(0x15803d, tex, { roughness: 0.78 });

  // Left & Right Limestone Karst Pillars forming a dark cave arch
  [-7.5, 7.5].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 16, 7), cliffMat);
    col.position.set(cx, 8, 0);
    col.castShadow = true;
    g.add(col);
  });

  const archTop = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 11), cliffMat);
  archTop.position.set(0, 13.5, 0);
  archTop.castShadow = true;
  g.add(archTop);

  const jungleCap = new THREE.Mesh(new THREE.BoxGeometry(19, 1.8, 10), mossMat);
  jungleCap.position.set(0, 17.2, 0);
  g.add(jungleCap);

  // Dark cave interior backdrop
  const caveVoid = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 9.5, 6),
    new THREE.MeshBasicMaterial({ color: 0x090d16 })
  );
  caveVoid.position.set(0, 4.7, 2.2);
  g.add(caveVoid);

  // Emerald Underground Lagoon Pool extending forward (-Z)
  const pool = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.25, 18),
    new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      map: tex.waterTexture,
      roughness: 0.14,
      transparent: true,
      opacity: 0.9,
    })
  );
  pool.position.set(0, 0.14, -4);
  g.add(pool);

  // Small wooden tourist outrigger boat
  const boat = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.55, 4.2),
    makePlasticMat(0x92400e, tex)
  );
  boat.position.set(0, 0.42, -7);
  g.add(boat);

  return g;
}

export function createWaterfallWithPool(tex: ProceduralTexturePack): {
  group: THREE.Group;
  cascadeMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const cliffMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
    flatShading: true,
  });

  const cliff = new THREE.Mesh(new THREE.BoxGeometry(22, 20, 10), cliffMat);
  cliff.position.set(0, 10, -4);
  cliff.castShadow = true;
  group.add(cliff);

  const cascadeMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    map: tex.waterTexture,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.15,
    transparent: true,
    opacity: 0.88,
  });

  const fall = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 19), cascadeMat);
  fall.position.set(0, 9.6, 1.25);
  group.add(fall);

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.2, 0.3, 18),
    cascadeMat
  );
  basin.position.set(0, 0.18, 6.5);
  group.add(basin);

  return { group, cascadeMat };
}

export function createChocolateHills(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const chocoMat = makePlasticMat(0x78350f, tex, { roughness: 0.86 });
  const skirtMat = makePlasticMat(0x65a30d, tex, { roughness: 0.82 });

  const hills = [
    [0, 0, 7.2, 8.8],
    [-11, -5, 6.0, 7.2],
    [11, -4, 6.5, 7.8],
    [-8, 9, 5.5, 6.6],
    [9, 8, 5.8, 6.8],
    [-17, 4, 4.8, 5.6],
    [17, 5, 5.0, 6.0],
  ];
  hills.forEach(([x, z, r, h]) => {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      chocoMat
    );
    mound.scale.set(1, h / r, 1);
    mound.position.set(x, 0, z);
    mound.castShadow = true;
    mound.receiveShadow = true;
    g.add(mound);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.85, r * 1.08, 1.1, 12),
      skirtMat
    );
    collar.position.set(x, 0.55, z);
    g.add(collar);
  });

  return g;
}

export function createBanaueRiceTerraces(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const colors = [0x65a30d, 0x84cc16, 0x4d7c0f, 0xa3e635, 0x15803d, 0x22c55e];
  for (let i = 0; i < 6; i++) {
    const w = 24 - i * 3.1;
    const d = 20 - i * 2.5;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(w, 1.9, d),
      makePlasticMat(colors[i % colors.length], tex, { roughness: 0.72 })
    );
    step.position.set(i * 1.1, 0.95 + i * 1.85, i * 0.9);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);

    // Thin shimmering water edge on each rice terrace
    const edgeWater = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.5, 0.08, d - 0.5),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.15,
        transparent: true,
        opacity: 0.35,
      })
    );
    edgeWater.position.set(i * 1.1, 1.92 + i * 1.85, i * 0.9);
    g.add(edgeWater);
  }
  return g;
}

export function createViganHeritageHouse(tex: ProceduralTexturePack): {
  group: THREE.Group;
  windowMats: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde047,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  windowMats.push(winMat);

  // Spanish colonial stone ground floor
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 3.6, 8.2),
    makePlasticMat(0x94a3b8, tex, { map: tex.heritageStone, roughness: 0.85 })
  );
  lower.position.y = 1.8;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Overhanging Hardwood Upper Story (Bahay na Bato)
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 3.8, 9.0),
    makePlasticMat(0x78350f, tex, { roughness: 0.72 })
  );
  upper.position.y = 5.4;
  upper.castShadow = true;
  g.add(upper);

  // Clay Tile Roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(8.2, 2.8, 4),
    makePlasticMat(0xb91c1c, tex, { roughness: 0.5 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 8.7;
  roof.castShadow = true;
  g.add(roof);

  // Capiz-shell style upper windows
  [-3.2, 0, 3.2].forEach((wx) => {
    const capiz = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 0.2), winMat);
    capiz.position.set(wx, 5.5, 4.55);
    g.add(capiz);
  });

  // Heavy arched wooden door
  const archDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2.8, 0.24),
    makePlasticMat(0x451a03, tex)
  );
  archDoor.position.set(0, 1.4, 4.15);
  g.add(archDoor);

  return { group: g, windowMats };
}

export function createIntramurosGate(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = makePlasticMat(0x94a3b8, tex, {
    map: tex.heritageStone,
    roughness: 0.85,
  });

  // Left & Right Stone Bastion Walls placed outside widened 16m road
  [-12.2, 12.2].forEach((bx) => {
    const bastion = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 6.2), stoneMat);
    bastion.position.set(bx, 4.1, 0);
    bastion.castShadow = true;
    bastion.receiveShadow = true;
    g.add(bastion);

    // Watchtower Garita on corner
    const garita = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.2, 8), stoneMat);
    garita.position.set(bx * 1.05, 9.6, 2.2);
    g.add(garita);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), stoneMat);
    dome.position.set(bx * 1.05, 11.2, 2.2);
    g.add(dome);
  });

  // Center Stone Arch Span above widened walkable road
  const span = new THREE.Mesh(new THREE.BoxGeometry(17.4, 3.6, 5.8), stoneMat);
  span.position.set(0, 8.0, 0);
  span.castShadow = true;
  g.add(span);

  // Decorative Spanish colonial crest & lanterns
  const crest = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.8, 0.3),
    makePlasticMat(0xfacc15, tex, { roughness: 0.4 })
  );
  crest.position.set(0, 7.7, 3.0);
  g.add(crest);

  return g;
}

export function createRizalMonument(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const marble = makePlasticMat(0xf1f5f9, tex, { roughness: 0.35 });
  const granite = makePlasticMat(0x64748b, tex, { roughness: 0.65 });
  const bronze = makePlasticMat(0x451a03, tex, { metalness: 0.55, roughness: 0.45 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.9, 8.5), granite);
  base.position.y = 0.45;
  base.receiveShadow = true;
  g.add(base);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 4.2), marble);
  plinth.position.y = 2.5;
  plinth.castShadow = true;
  g.add(plinth);

  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.35, 11.5, 4), marble);
  obelisk.rotation.y = Math.PI / 4;
  obelisk.position.y = 9.8;
  obelisk.castShadow = true;
  g.add(obelisk);

  // Jose Rizal statue in bronze overcoat on front pedestal
  const rizalBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.7), bronze);
  rizalBody.position.set(0, 2.6, 2.6);
  rizalBody.castShadow = true;
  g.add(rizalBody);

  const rizalHead = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.65, 10), bronze);
  rizalHead.position.set(0, 4.0, 2.6);
  g.add(rizalHead);

  return g;
}

export function createHundredIslands(tex: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const rockMat = makePlasticMat(0x64748b, tex, { roughness: 0.85 });
  const leafMat = makePlasticMat(0x16a34a, tex, { roughness: 0.65 });
  const reefMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    roughness: 0.25,
    transparent: true,
    opacity: 0.52,
  });

  const islets = [
    [172, -62, 11, 8.5],
    [195, -20, 14, 10.5],
    [168, 22, 9.5, 7.2],
    [198, 66, 12.5, 9.5],
    [-176, -34, 11, 8.0],
    [-184, 48, 13, 9.5],
    [45, -172, 14, 10.0],
    [-55, 174, 12, 8.8],
  ];
  islets.forEach(([ix, iz, r, h]) => {
    const reef = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * 1.4, 0.4, 14), reefMat);
    reef.position.set(ix, -7.75, iz);
    g.add(reef);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 8), rockMat);
    base.position.set(ix, -7.8 + h / 2, iz);
    g.add(base);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 8, 6), leafMat);
    cap.scale.set(1, 0.55, 1);
    cap.position.set(ix, -7.8 + h + 0.6, iz);
    g.add(cap);
  });

  return g;
}

export function createCarabao(
  tex: ProceduralTexturePack,
  walkCenterX: number,
  walkCenterZ: number,
  walkRadius: number,
  angle: number,
  speed: number
): CarabaoModel {
  const group = new THREE.Group();
  const coatMat = makePlasticMat(0x334155, tex, { roughness: 0.75 });
  const hornMat = makePlasticMat(0x1e293b, tex, { roughness: 0.45 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.25, 2.7), coatMat);
  body.position.y = 1.45;
  body.castShadow = true;
  group.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.72, -1.35);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 1.15), coatMat);
  head.position.set(0, 0, -0.45);
  head.castShadow = true;
  headPivot.add(head);

  // Wide sweeping Carabao Horns
  [-0.62, 0.62].forEach((hx) => {
    const hornBase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.18), hornMat);
    hornBase.position.set(hx, 0.36, -0.2);
    hornBase.rotation.z = hx < 0 ? -0.35 : 0.35;
    headPivot.add(hornBase);

    const hornTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), hornMat);
    hornTip.position.set(hx * 1.45, 0.56, -0.05);
    hornTip.rotation.x = 0.35;
    headPivot.add(hornTip);
  });
  group.add(headPivot);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.75, 1.35);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), hornMat);
  tail.position.set(0, -0.42, 0.08);
  tailPivot.add(tail);
  group.add(tailPivot);

  const legGeo = new THREE.BoxGeometry(0.36, 0.95, 0.36);
  legGeo.translate(0, -0.475, 0);
  const legPivots: THREE.Group[] = [];
  [
    [-0.48, -0.95],
    [0.48, -0.95],
    [-0.48, 0.95],
    [0.48, 0.95],
  ].forEach(([lx, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, 0.95, lz);
    const lMesh = new THREE.Mesh(legGeo, coatMat);
    lMesh.castShadow = true;
    lp.add(lMesh);
    group.add(lp);
    legPivots.push(lp);
  });

  group.position.set(
    walkCenterX + Math.cos(angle) * walkRadius,
    0,
    walkCenterZ + Math.sin(angle) * walkRadius
  );

  return {
    group,
    headPivot,
    tailPivot,
    legPivots,
    walkCenterX,
    walkCenterZ,
    walkRadius,
    angle,
    speed,
  };
}

export function createMangoTree(tex: ProceduralTexturePack, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.48, 2.2, 8),
    makePlasticMat(0x78350f, tex, { roughness: 0.78 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = makePlasticMat(0x16a34a, tex, { roughness: 0.62 });
  [
    [0, 3.2, 0, 1.9],
    [-1.1, 2.9, 0.6, 1.35],
    [1.1, 2.9, -0.6, 1.35],
    [0.3, 4.1, 0.3, 1.4],
  ].forEach(([cx, cy, cz, r]) => {
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    ball.position.set(cx, cy, cz);
    ball.castShadow = true;
    g.add(ball);
  });

  // Bright Ripe Yellow Mangoes hanging from branches
  const mangoMat = makePlasticMat(0xfacc15, tex, { roughness: 0.35 });
  [
    [-1.25, 2.1, 0.95],
    [1.3, 2.2, 0.85],
    [0.45, 2.0, -1.2],
    [-0.75, 2.4, -1.05],
    [0.9, 3.1, 1.35],
  ].forEach(([mx, my, mz]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mangoMat);
    m.scale.set(0.85, 1.25, 0.85);
    m.position.set(mx, my, mz);
    g.add(m);
  });

  g.scale.setScalar(scale);
  return g;
}

