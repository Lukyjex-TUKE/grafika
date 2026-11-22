import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const FLOOR_Y = 0.02;
const SHELF_Y = [
    FLOOR_Y + 0.1875, // 0.2075 (bottom board top)
    FLOOR_Y + 0.7875, // 0.8075 (middle board top)
    FLOOR_Y + 1.3875  // 1.4075 (top board top)
];
const TABLE_TOP_Y = FLOOR_Y + 0.75;       // 0.77
const STOOL_TOP_Y = FLOOR_Y + 0.50;       // 0.52
const BARREL_TOP_Y = FLOOR_Y + 1.10;      // 1.12
const CRATE_TOP_Y = FLOOR_Y + 1.00;       // 1.02
const SMALL_CRATE_TOP_Y = FLOOR_Y + 0.50; // 0.52
const ANVIL_TOP_Y = FLOOR_Y + 0.45;       // 0.47
const HAMMER_FLAT_Y = 0.045;              // half of Hammer Z-thickness (0.09 m) when laid flat

const POTION_PALETTE = {
    ruby:     { color: '#c92a2a', emissiveIntensity: 0.22 },
    emerald:  { color: '#2b9e5a', emissiveIntensity: 0.22 },
    sapphire: { color: '#2274c4', emissiveIntensity: 0.22 },
    amethyst: { color: '#8b3ec9', emissiveIntensity: 0.22 },
    amber:    { color: '#d98a16', emissiveIntensity: 0.22 },
    teal:     { color: '#369e94', emissiveIntensity: 0.22 }
};

/**
 * Canonical catalog of all 20 FBX assets in public/environment/.
 * All 20 FBX assets are used at their native 1:1 real-world metric scale.
 */
export const ASSET_DEFS = {
    WoodenTable:   { path: '/environment/WoodenTable.fbx',   anchorY: 'bottom' },
    SimpleShelf:   { path: '/environment/SimpleShelf.fbx',   anchorY: 'bottom' },
    WoodenChair:   { path: '/environment/WoodenChair.fbx',   anchorY: 'bottom' },
    WoodenStool:   { path: '/environment/WoodenStool.fbx',   anchorY: 'bottom' },
    WoodenBarrel:  { path: '/environment/WoodenBarrel.fbx',  anchorY: 'bottom' },
    WoodenCrate:   { path: '/environment/WoodenCrate.fbx',   anchorY: 'bottom' },
    SmallCrate:    { path: '/environment/SmallCrate.fbx',    anchorY: 'bottom' },
    SupplyBox:     { path: '/environment/SupplyBox.fbx',     anchorY: 'bottom' },
    TreasureChest: { path: '/environment/TreasureChest.fbx', anchorY: 'bottom' },
    ClothSack:     { path: '/environment/ClothSack.fbx',     anchorY: 'bottom' },
    WoodenBucket:  { path: '/environment/WoodenBucket.fbx',  anchorY: 'bottom' },
    Anvil:         { path: '/environment/Anvil.fbx',         anchorY: 'bottom' },
    WoodenSign:    { path: '/environment/WoodenSign.fbx',    anchorY: 'bottom' },
    Banner:        { path: '/environment/Banner.fbx',        anchorY: 'bottom' },
    Shield:        { path: '/environment/Shield.fbx',        anchorY: 'center' },
    Torch:         { path: '/environment/Torch.fbx',         anchorY: 'bottom' },
    Lantern:       { path: '/environment/Lantern.fbx',       anchorY: 'bottom' },
    PotionBottle:  { path: '/environment/PotionBottle.fbx',  anchorY: 'bottom' },
    Hammer:        { path: '/environment/Hammer.fbx',        anchorY: 'bottom' },
    Axe:           { path: '/environment/Axe.fbx',           anchorY: 'bottom' }
};

/**
 * Clustered workshop prop placements arranged around the central cauldron arena.
 */
export const WORKSHOP_LAYOUT = [
    // --- Zone 1: Main Alchemist Workbench & Study (Back-Right Wall Bay) ---
    { asset: 'SimpleShelf',  pos: [0.95, FLOOR_Y, -3.98], rot: [0, 0, 0] },
    { asset: 'Lantern',      pos: [0.76, SHELF_Y[0], -3.98], rot: [0, -0.25, 0] },
    { asset: 'PotionBottle', pos: [1.04, SHELF_Y[0], -3.96], scale: 0.96, tint: POTION_PALETTE.teal },
    { asset: 'PotionBottle', pos: [1.22, SHELF_Y[0], -4.00], scale: 1.04, tint: POTION_PALETTE.amber },
    { asset: 'PotionBottle', pos: [0.68, SHELF_Y[1], -3.96], scale: 0.95, tint: POTION_PALETTE.ruby },
    { asset: 'PotionBottle', pos: [0.87, SHELF_Y[1], -3.99], scale: 1.06, tint: POTION_PALETTE.emerald },
    { asset: 'PotionBottle', pos: [1.06, SHELF_Y[1], -3.96], scale: 0.92, tint: POTION_PALETTE.amethyst },
    { asset: 'PotionBottle', pos: [1.24, SHELF_Y[1], -3.99], scale: 1.02, tint: POTION_PALETTE.sapphire },
    { asset: 'ClothSack',    pos: [0.84, SHELF_Y[2], -3.98], rot: [0, 0, 0] },
    { asset: 'PotionBottle', pos: [1.20, SHELF_Y[2], -3.96], scale: 1.0,  tint: POTION_PALETTE.ruby },

    { asset: 'WoodenTable',  pos: [2.45, FLOOR_Y, -3.78], rot: [0, 0, 0] },
    { asset: 'Lantern',      pos: [1.92, TABLE_TOP_Y, -3.96], rot: [0, 0.35, 0], lanternLight: { intensity: 1.6, distance: 4.5 } },
    { asset: 'PotionBottle', pos: [2.22, TABLE_TOP_Y, -4.00], scale: 1.05, tint: POTION_PALETTE.ruby },
    { asset: 'PotionBottle', pos: [2.42, TABLE_TOP_Y, -4.04], scale: 0.92, tint: POTION_PALETTE.emerald },
    { asset: 'PotionBottle', pos: [2.44, TABLE_TOP_Y, -3.78], scale: 1.08, tint: POTION_PALETTE.sapphire },
    { asset: 'PotionBottle', pos: [2.66, TABLE_TOP_Y, -3.98], scale: 0.90, tint: POTION_PALETTE.amethyst },
    { asset: 'PotionBottle', pos: [2.88, TABLE_TOP_Y, -4.00], scale: 1.02, tint: POTION_PALETTE.amber },
    { asset: 'Hammer',       pos: [2.52, TABLE_TOP_Y + HAMMER_FLAT_Y, -3.54], rot: [Math.PI / 2, 0, -1.55] },

    { asset: 'WoodenChair',  pos: [2.35, FLOOR_Y, -2.92], rot: [0, Math.PI + 0.22, 0] },
    { asset: 'WoodenStool',  pos: [3.62, FLOOR_Y, -3.45], rot: [0, 0.40, 0] },
    { asset: 'PotionBottle', pos: [3.62, STOOL_TOP_Y, -3.45], scale: 0.96, tint: POTION_PALETTE.teal },
    { asset: 'Shield',       pos: [2.45, 1.48, -4.20], rot: [0, 0, 0] },
    { asset: 'Banner',       pos: [2.45, 2.45, -4.29], rot: [0, 0, 0] },

    // --- Zone 2: Heavy Storage Corner (Back-Left Corner) ---
    { asset: 'WoodenBarrel', pos: [-3.62, FLOOR_Y, -3.62], rot: [0, 0.2, 0] },
    { asset: 'Lantern',      pos: [-3.62, BARREL_TOP_Y, -3.62], rot: [0, 0.2, 0], lanternLight: { intensity: 1.6, distance: 4.5 } },
    { asset: 'WoodenBarrel', pos: [-2.62, FLOOR_Y, -3.52], rot: [0, 0.3, 0] },
    { asset: 'ClothSack',    pos: [-2.62, BARREL_TOP_Y, -3.52], rot: [0, 0.5, 0] },
    { asset: 'WoodenBarrel', pos: [-3.72, FLOOR_Y, -2.58], rot: [0, -0.3, 0] },
    { asset: 'WoodenBucket', pos: [-2.85, FLOOR_Y, -2.65], rot: [0, 0.3, 0] },
    { asset: 'WoodenCrate',  pos: [-1.48, FLOOR_Y, -3.65], rot: [0, 0.06, 0] },
    { asset: 'SmallCrate',   pos: [-1.50, CRATE_TOP_Y, -3.66], rot: [0, 0.35, 0] },
    { asset: 'SupplyBox',    pos: [-0.78, FLOOR_Y, -2.65], rot: [0, -0.18, 0] },
    { asset: 'ClothSack',    pos: [-2.20, FLOOR_Y, -2.62], rot: [0, 0.6, 0] },
    { asset: 'Axe',          pos: [-1.55, FLOOR_Y + 0.012, -2.90], rot: [-0.15, 0.15, 0] },
    { asset: 'Banner',       pos: [-2.15, 2.45, -4.29], rot: [0, 0, 0] },

    // --- Zone 3: Left Wall Apothecary Shelves, Chest & Side Prep Table ---
    { asset: 'TreasureChest', pos: [-3.82, FLOOR_Y, -1.52], rot: [0, Math.PI / 2 + 0.05, 0] },
    { asset: 'SmallCrate',    pos: [-3.86, FLOOR_Y, -0.62], rot: [0, Math.PI / 2 - 0.06, 0] },
    { asset: 'Lantern',       pos: [-3.86, SMALL_CRATE_TOP_Y, -0.62], lanternLight: { intensity: 1.6, distance: 4.5 } },

    { asset: 'SimpleShelf',  pos: [-3.98, FLOOR_Y, 0.92], rot: [0, Math.PI / 2, 0] },
    { asset: 'Lantern',      pos: [-3.98, SHELF_Y[0], 0.72], rot: [0, 0.4, 0] },
    { asset: 'PotionBottle', pos: [-3.96, SHELF_Y[0], 1.00], scale: 0.96, tint: POTION_PALETTE.amber },
    { asset: 'PotionBottle', pos: [-4.00, SHELF_Y[0], 1.18], scale: 1.04, tint: POTION_PALETTE.sapphire },
    { asset: 'PotionBottle', pos: [-3.96, SHELF_Y[1], 0.66], scale: 0.92, tint: POTION_PALETTE.teal },
    { asset: 'PotionBottle', pos: [-3.99, SHELF_Y[1], 0.85], scale: 1.05, tint: POTION_PALETTE.ruby },
    { asset: 'PotionBottle', pos: [-3.96, SHELF_Y[1], 1.04], scale: 0.95, tint: POTION_PALETTE.sapphire },
    { asset: 'PotionBottle', pos: [-3.99, SHELF_Y[1], 1.22], scale: 1.08, tint: POTION_PALETTE.emerald },
    { asset: 'Lantern',      pos: [-3.98, SHELF_Y[2], 0.74], rot: [0, 0.6, 0] },
    { asset: 'PotionBottle', pos: [-3.96, SHELF_Y[2], 1.04], scale: 0.95, tint: POTION_PALETTE.amber },
    { asset: 'PotionBottle', pos: [-3.99, SHELF_Y[2], 1.22], scale: 1.02, tint: POTION_PALETTE.amethyst },

    { asset: 'WoodenTable',  pos: [-3.78, FLOOR_Y, 2.38], rot: [0, Math.PI / 2, 0] },
    { asset: 'PotionBottle', pos: [-3.95, TABLE_TOP_Y, 1.88], scale: 1.05, tint: POTION_PALETTE.amethyst },
    { asset: 'PotionBottle', pos: [-3.76, TABLE_TOP_Y, 1.94], scale: 0.92, tint: POTION_PALETTE.emerald },
    { asset: 'PotionBottle', pos: [-3.98, TABLE_TOP_Y, 2.20], scale: 1.0,  tint: POTION_PALETTE.ruby },
    { asset: 'Lantern',      pos: [-3.56, TABLE_TOP_Y, 2.26], rot: [0, -0.4, 0] },
    { asset: 'SmallCrate',   pos: [-3.78, TABLE_TOP_Y, 2.75], rot: [0, Math.PI / 2, 0] },

    { asset: 'WoodenStool',  pos: [-2.95, FLOOR_Y, 2.38], rot: [0, -0.35, 0] },
    { asset: 'WoodenBarrel', pos: [-3.55, FLOOR_Y, 3.72], rot: [0, 1.1, 0] },
    { asset: 'WoodenBucket', pos: [-2.62, FLOOR_Y, 3.68], rot: [0, -0.5, 0] },
    { asset: 'Banner',       pos: [-4.29, 2.45, -2.15], rot: [0, Math.PI / 2, 0] },
    { asset: 'Banner',       pos: [-4.29, 2.45,  2.15], rot: [0, Math.PI / 2, 0] },

    // --- Zone 4: Right Perimeter Crushing/Forge Nook & Workshop Entrance Sign ---
    { asset: 'WoodenBarrel', pos: [3.75, FLOOR_Y, -2.50], rot: [0, 0.7, 0] },
    { asset: 'SmallCrate',   pos: [3.15, FLOOR_Y, -1.55], rot: [0, -0.3, 0] },
    { asset: 'ClothSack',    pos: [3.92, FLOOR_Y, -1.55], rot: [0, 1.2, 0] },
    { asset: 'Anvil',        pos: [3.42, FLOOR_Y, -0.58], rot: [0, -0.45, 0] },
    { asset: 'Hammer',       pos: [3.20, ANVIL_TOP_Y + HAMMER_FLAT_Y, -0.68], rot: [Math.PI / 2, 0, -1.12] },
    { asset: 'WoodenBucket', pos: [3.85, FLOOR_Y,  0.22], rot: [0, 0.6, 0] },
    { asset: 'WoodenCrate',  pos: [3.60, FLOOR_Y,  1.15], rot: [0, 0.18, 0] },
    { asset: 'Lantern',      pos: [3.60, CRATE_TOP_Y, 1.15], lanternLight: { intensity: 1.6, distance: 4.5 } },
    { asset: 'ClothSack',    pos: [2.65, FLOOR_Y,  1.45], rot: [0, -0.6, 0] },
    { asset: 'WoodenSign',   pos: [3.55, FLOOR_Y,  2.42], rot: [0, -0.65, 0] },

    // --- Zone 5: Wall-Mounted Torches ---
    { asset: 'Torch', pos: [0,     1.45, -4.05], rot: [0.36, 0, 0],  torchFlame: { intensity: 3.2 } },
    //{ asset: 'Torch', pos: [-2.85, 1.32, -4.18], rot: [0.36, 0, 0],  torchFlame: { intensity: 3.2 } },
    { asset: 'Torch', pos: [4.20,  1.32, -4.18], rot: [0.36, 0, 0],  torchFlame: { intensity: 3.2 } },
    { asset: 'Torch', pos: [-4.05, 1.45,  0],    rot: [0, 0, -0.36], torchFlame: { intensity: 3.2 } },
    { asset: 'Torch', pos: [-4.05, 1.45,  4.25],    rot: [0, 0, -0.36], torchFlame: { intensity: 3.2 } }
];

const LANTERN_CORE_MATERIAL = new THREE.MeshStandardMaterial({
    color: '#ffcf66',
    emissive: '#ff9022',
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.0
});

/**
 * Converts a single FBX MeshPhongMaterial to a PBR MeshStandardMaterial that
 * harmonizes with the workshop's lighting and UnrealBloomPass.
 */
function convertMaterialToStandard(srcMat) {
    if (!srcMat) return new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });

    const name = srcMat.name || '';
    const baseColor = srcMat.color ? srcMat.color.clone() : new THREE.Color('#ffffff');

    if (name === 'MAT_Lantern_Amber') {
        return new THREE.MeshStandardMaterial({
            name,
            color: '#d96b1c',
            emissive: new THREE.Color('#ff8822'),
            emissiveIntensity: 0.45,
            roughness: 0.25,
            metalness: 0.0,
            transparent: true,
            opacity: 0.45
        });
    }

    if (name === 'MAT_Crate_Iron_Dark' || name === 'MAT_Iron_WorkSurface') {
        return new THREE.MeshStandardMaterial({
            name,
            color: baseColor,
            roughness: 0.48,
            metalness: 0.65,
            emissive: new THREE.Color('#000000')
        });
    }

    if (name === 'MAT_Potion_Glass') {
        return new THREE.MeshStandardMaterial({
            name,
            color: baseColor,
            roughness: 0.18,
            metalness: 0.1,
            emissive: new THREE.Color('#000000')
        });
    }

    return new THREE.MeshStandardMaterial({
        name,
        color: baseColor,
        roughness: 0.88,
        metalness: 0.0,
        emissive: new THREE.Color('#000000')
    });
}

/**
 * Enables castShadow/receiveShadow on every mesh and converts FBX materials
 * (including multi-material arrays and Lantern_Core) to MeshStandardMaterial.
 */
export function prepareMeshMaterialsAndShadows(root) {
    root.traverse((child) => {
        if (!child.isMesh) return;

        child.castShadow = true;
        child.receiveShadow = true;

        if (child.name === 'Lantern_Core') {
            child.material = LANTERN_CORE_MATERIAL;
            return;
        }

        if (Array.isArray(child.material)) {
            child.material = child.material.map(convertMaterialToStandard);
        } else {
            child.material = convertMaterialToStandard(child.material);
        }
    });
}

/**
 * Centers X/Z and anchors Y to bottom (or center for Shield) while keeping
 * each FBX model at its native 1:1 metric scale.
 */
export function normalizeAsset(rawObject, def) {
    rawObject.position.set(0, 0, 0);
    rawObject.rotation.set(0, 0, 0);
    rawObject.scale.set(1, 1, 1);
    rawObject.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(rawObject);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    rawObject.position.x = -center.x;
    rawObject.position.z = -center.z;
    rawObject.position.y = def.anchorY === 'center' ? -center.y : -box.min.y;

    // Keep an outer root so child attachments (flames, lights) operate in workshop meters.
    const root = new THREE.Group();
    root.add(rawObject);
    root.userData.size = size.clone();

    return root;
}

/**
 * Applies a cloned color/emissive tint only to the glass mesh of a PotionBottle.
 */
function applyBottleTint(bottleGroup, tint) {
    bottleGroup.traverse((child) => {
        if (!child.isMesh || child.name !== 'Potion_Bottle') return;

        const tintMat = (mat) => {
            const cloned = mat.clone();
            cloned.color.set(tint.color);
            cloned.emissive.set(tint.color);
            cloned.emissiveIntensity = tint.emissiveIntensity ?? 0.22;
            return cloned;
        };

        child.material = Array.isArray(child.material)
            ? child.material.map(tintMat)
            : tintMat(child.material);
    });
}

/**
 * Attaches a stylized low-poly flame and flickering warm PointLight to a Torch.
 */
function attachTorchFlame(torchGroup, animatedLights, lightIntensity = 3.2) {
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 0.65, 0);

    const outerGeo = new THREE.ConeGeometry(0.055, 0.17, 6);
    outerGeo.translate(0, 0.085, 0);
    const outerMat = new THREE.MeshBasicMaterial({ color: '#ff5a10' });
    const flameOuter = new THREE.Mesh(outerGeo, outerMat);
    flameOuter.castShadow = false;
    flameOuter.receiveShadow = false;

    const innerGeo = new THREE.ConeGeometry(0.032, 0.10, 5);
    innerGeo.translate(0, 0.05, 0);
    const innerMat = new THREE.MeshBasicMaterial({ color: '#ffd55a' });
    const flameInner = new THREE.Mesh(innerGeo, innerMat);
    flameInner.castShadow = false;
    flameInner.receiveShadow = false;

    flameGroup.add(flameOuter, flameInner);
    torchGroup.add(flameGroup);

    const light = new THREE.PointLight('#ff842b', lightIntensity, 7.5, 2);
    light.castShadow = false;
    light.position.set(0, 0.74, 0);
    torchGroup.add(light);

    animatedLights.push({
        kind: 'torch',
        light,
        flameOuter,
        flameInner,
        baseIntensity: lightIntensity,
        phase: Math.random() * Math.PI * 2
    });
}

/**
 * Attaches a warm subtle PointLight to a focal Lantern.
 */
function attachLanternLight(lanternGroup, animatedLights, lightIntensity = 1.6, distance = 4.5) {
    const light = new THREE.PointLight('#ff9a36', lightIntensity, distance, 2);
    light.castShadow = false;
    light.position.set(0, 0.16, 0);
    lanternGroup.add(light);

    animatedLights.push({
        kind: 'lantern',
        light,
        baseIntensity: lightIntensity,
        phase: Math.random() * Math.PI * 2
    });
}

async function loadAllTemplates(loadAssetFn) {
    const entries = Object.entries(ASSET_DEFS);
    const results = await Promise.allSettled(
        entries.map(async ([key, def]) => {
            const rawObject = await loadAssetFn(def.path);
            prepareMeshMaterialsAndShadows(rawObject);
            const normalized = normalizeAsset(rawObject, def);
            normalized.name = key;
            return [key, normalized];
        })
    );

    const templates = new Map();
    results.forEach((res, idx) => {
        const [key, def] = entries[idx];
        if (res.status === 'fulfilled') {
            templates.set(res.value[0], res.value[1]);
        } else {
            console.error(`Failed to load environment FBX "${key}" (${def.path}):`, res.reason);
        }
    });

    return templates;
}

function spawnProp(templates, item, animatedLights) {
    const template = templates.get(item.asset);
    if (!template) return null;

    const instance = template.clone(true);
    instance.name = item.asset;
    instance.position.set(...item.pos);

    if (item.rot) {
        instance.rotation.set(...item.rot);
    }
    if (item.scale && item.scale !== 1) {
        instance.scale.multiplyScalar(item.scale);
    }

    instance.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    if (item.tint && item.asset === 'PotionBottle') {
        applyBottleTint(instance, item.tint);
    }

    if (item.torchFlame) {
        attachTorchFlame(instance, animatedLights, item.torchFlame.intensity);
    }

    if (item.lanternLight) {
        attachLanternLight(instance, animatedLights, item.lanternLight.intensity, item.lanternLight.distance);
    }

    return instance;
}

/**
 * Loads all alchemist workshop FBX models, normalizes them, arranges them into
 * thematic room clusters around the central cauldron, and returns update/ready handles.
 */
export function loadAlchemistEnvironment(scene, options = {}) {
    const environmentGroup = new THREE.Group();
    environmentGroup.name = 'AlchemistEnvironment';
    scene.add(environmentGroup);

    const fbxLoader = new FBXLoader();
    const loadAssetFn = options.loadAsset || ((path) => fbxLoader.loadAsync(path));
    const animatedLights = [];

    const ready = loadAllTemplates(loadAssetFn).then((templates) => {
        for (const item of WORKSHOP_LAYOUT) {
            const prop = spawnProp(templates, item, animatedLights);
            if (prop) {
                environmentGroup.add(prop);
            }
        }
        return environmentGroup;
    });

    function update(elapsedTime) {
        for (let i = 0; i < animatedLights.length; i++) {
            const entry = animatedLights[i];
            const t = elapsedTime + entry.phase;

            if (entry.kind === 'torch') {
                const wave = Math.sin(t * 7.5) * 0.10 + Math.sin(t * 17.3) * 0.05 + Math.cos(t * 3.1) * 0.04;
                entry.light.intensity = entry.baseIntensity * (1.0 + wave);

                const scaleY = 1.0 + Math.sin(t * 11.0) * 0.12 + Math.cos(t * 19.0) * 0.06;
                const scaleXZ = 1.0 + Math.cos(t * 9.0) * 0.08;
                entry.flameOuter.scale.set(scaleXZ, scaleY, scaleXZ);
                entry.flameInner.scale.set(scaleXZ * 0.98, scaleY * 1.04, scaleXZ * 0.98);
            } else {
                const gentle = Math.sin(t * 3.8) * 0.04 + Math.sin(t * 9.1) * 0.02;
                entry.light.intensity = entry.baseIntensity * (1.0 + gentle);
            }
        }
    }

    return {
        group: environmentGroup,
        ready,
        update
    };
}
