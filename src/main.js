import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { ParticleSystem } from './ParticleSystem.js';

import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'; // <--- TOTO PRIDAJ
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { loadAlchemistEnvironment } from './environment.js';

// ==========================================
// 1. ZÁKLADNÝ SETUP
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color('#101018');
const fbxLoader = new FBXLoader();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 60);
camera.position.set(0, 3.5, 5.0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Jemné okraje tieňov
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.7, 0);
controls.update();

const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.6, 0.4, 0.6
);

// ==========================================
// VLASTNÝ PIXELIZAČNÝ SHADER
// ==========================================
// >>> TUTO MENÍŠ VEĽKOSŤ PIXELOV <<<
// 4.0 = jemný štýlový retro filter
// 6.0 až 8.0 = tvrdý pixel art ako z PS1 / GameBoy Advance
// >>> FYZICKÁ VEĽKOSŤ PIXELU V 3D METROCH <<<
// 0.05 = každý pixel má v 3D priestore presne 5 centimetrov
// Ak chceš hrubšie kocky, daj 0.08, ak jemnejšie, daj 0.03
const WORLD_PIXEL_SIZE = 0.025;

const PixelShader = {
    uniforms: {
        tDiffuse: { value: null }, // Vstupný vyrenderovaný obraz
        resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        pixelSize: { value: 1.0 }
    },
    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 resolution;
        uniform float pixelSize;
        varying vec2 vUv;

        void main() {
            // Kvantovanie UV súradníc (rozsekanie obrazu na bloky)
            vec2 dxy = pixelSize / resolution;
            vec2 coord = dxy * floor(vUv / dxy);
            gl_FragColor = texture2D(tDiffuse, coord);
        }
    `
};

const pixelPass = new ShaderPass(PixelShader);

// Zostavenie reťazca efektov:
const composer = new EffectComposer(renderer);
composer.addPass(renderScene); // 1. Vykreslenie 3D scény
composer.addPass(bloomPass);   // 2. Pridanie žiary (Bloom)
composer.addPass(pixelPass);   // 3. Pixelizácia celej finálnej snímky!

// ==========================================
// 2. OBJEKTY V SCÉNE (PODLAHA & GLTF MODELY)
// ==========================================

const ROOM_SIZE = 9.0;
const HALF_ROOM = ROOM_SIZE / 2;
const FLOOR_Y = 0.02;

// --- NAČÍTANIE PBR TEXTÚR PODLAHY ---
const textureLoader = new THREE.TextureLoader();

const floorColor = textureLoader.load('/stone_floor.jpg');
const floorNormal = textureLoader.load('/stone_normal.jpg');
const floorRoughness = textureLoader.load('/stone_roughness.jpg');
const floorDisplacement = textureLoader.load('/stone_displacement.jpg');

const floorTextures = [floorColor, floorNormal, floorRoughness, floorDisplacement];
floorTextures.forEach(tex => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
});

const floorGeometry = new THREE.PlaneGeometry(ROOM_SIZE, ROOM_SIZE, 64, 64);
const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorColor,
    normalMap: floorNormal,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughnessMap: floorRoughness,
    displacementMap: floorDisplacement,
    displacementScale: 0.04
});

const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;

// ---> TOTO PRIDAJ:
floor.receiveShadow = true;

scene.add(floor);

// ==========================================
// STENY MIESTNOSTI (Kameň + Omietka + Rohové trámy)
// ==========================================

// >>> 1. PREMENNÉ NA ŠKÁLOVANIE TEXTÚR (TUTO MENÍŠ VEĽKOSŤ VZOROV) <<<
// Zmeň čísla podľa seba (vyššie číslo = menšie kachličky/hustejší vzor)
const ROCK_REPEAT    = { x: 2.8, y: 0.7 };   // Škálovanie kameňa
const STUCCO_REPEAT  = { x: 3.0, y: 1.15 };  // Škálovanie bielej omietky
const WOOD_REPEAT    = { x: 0.25, y: 1.0 };  // Škálovanie drevených stĺpov
const FOOTING_REPEAT = { x: 0.17, y: 0.75 }; // ---> TOTO PRIDAJ: 1 veľký balvan na pätku!

// 2. NAČÍTANIE TEXTÚR
const rockColor = textureLoader.load('/rock_wall_16_diff_1k.jpg');
const rockNormal = textureLoader.load('/rock_wall_16_nor_gl_1k.jpg');
const rockRough = textureLoader.load('/rock_wall_16_rough_1k.jpg');
[rockColor, rockNormal, rockRough].forEach(tex => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(ROCK_REPEAT.x, ROCK_REPEAT.y);
});

const stuccoColor = textureLoader.load('/white_stucco_02_diff_1k.jpg');
const stuccoNormal = textureLoader.load('/white_stucco_02_nor_gl_1k.jpg');
const stuccoRough = textureLoader.load('/white_stucco_02_rough_1k.jpg');
[stuccoColor, stuccoNormal, stuccoRough].forEach(tex => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(STUCCO_REPEAT.x, STUCCO_REPEAT.y);
});

const woodColor = textureLoader.load('/wood_table_001_diff_1k.jpg');
const woodNormal = textureLoader.load('/wood_table_001_nor_gl_1k.jpg');
const woodRough = textureLoader.load('/wood_table_001_rough_1k.jpg');
[woodColor, woodNormal, woodRough].forEach(tex => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(WOOD_REPEAT.x, WOOD_REPEAT.y);
});

// Textúry a materiál pre kamenné pätky (samostatné škálovanie)
const footingColor = rockColor.clone();
const footingNormal = rockNormal.clone();
const footingRough = rockRough.clone();

[footingColor, footingNormal, footingRough].forEach(tex => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(FOOTING_REPEAT.x, FOOTING_REPEAT.y);
    tex.needsUpdate = true;
});

// Materiál pre kamenný múr s hlbokým 3D reliéfom:
const rockMat = new THREE.MeshStandardMaterial({
    map: rockColor,
    normalMap: rockNormal,
    normalScale: new THREE.Vector2(3.5, 3.5), // <--- TOTO spraví hlboké 3D škáry (predtým bolo 1.0)
    roughnessMap: rockRough
});

// To isté pridaj aj na pätky stĺpov:
const footingMat = new THREE.MeshStandardMaterial({
    map: footingColor,
    normalMap: footingNormal,
    normalScale: new THREE.Vector2(3.5, 3.5), // <--- Hlboký reliéf aj na pätkách
    roughnessMap: footingRough
});

const stuccoMat = new THREE.MeshStandardMaterial({
    map: stuccoColor,
    normalMap: stuccoNormal,
    roughnessMap: stuccoRough
});

const woodMat = new THREE.MeshStandardMaterial({
    map: woodColor,
    normalMap: woodNormal,
    roughness: 0.95, // <--- 95% matné, drsné neotesané drevo
    metalness: 0.0   // <--- Úplne nulový kovový/zrkadlový odlesk
});

// 4. FUNKCIA NA VYSTAVANIE STENY V MIERKE 1:1
function buildTavernWall(posX, posZ, rotY) {
    const wallGroup = new THREE.Group();

    const TOTAL_HEIGHT = 5.6;
    const ROCK_HEIGHT = 2.2;
    const STUCCO_HEIGHT = TOTAL_HEIGHT - ROCK_HEIGHT; // 3.4 m
    const WALL_WIDTH = ROOM_SIZE; // 9.0 m

    const ROCK_DEPTH = 0.46;
    const STUCCO_DEPTH = 0.32;

    // A) Spodný kamenný múrik
    const rockGeo = new THREE.BoxGeometry(WALL_WIDTH, ROCK_HEIGHT, ROCK_DEPTH);
    const rockBase = new THREE.Mesh(rockGeo, rockMat);
    rockBase.position.set(0, ROCK_HEIGHT / 2, 0);
    rockBase.receiveShadow = true;
    rockBase.castShadow = true;
    wallGroup.add(rockBase);

    // B) Horná biela omietka
    const stuccoGeo = new THREE.BoxGeometry(WALL_WIDTH, STUCCO_HEIGHT, STUCCO_DEPTH);
    const stucco = new THREE.Mesh(stuccoGeo, stuccoMat);
    stucco.position.set(0, ROCK_HEIGHT + (STUCCO_HEIGHT / 2), 0);
    stucco.receiveShadow = true;
    wallGroup.add(stucco);

    // === MASÍVNE TRÁMY ===
    const beamThick = 0.36;
    const beamDepth = 0.56;

    // C) Horizontálne trámy (spodok, stred omietky a strop)
    const hBeamGeo = new THREE.BoxGeometry(WALL_WIDTH, beamThick, beamDepth);

    // 1. Spodný trám (na spoji kameňa a omietky)
    const lowerBeam = new THREE.Mesh(hBeamGeo, woodMat);
    lowerBeam.position.set(0, ROCK_HEIGHT, 0);
    lowerBeam.receiveShadow = true;
    lowerBeam.castShadow = true;
    wallGroup.add(lowerBeam);

    // 2. Stredový trám (rozdeľuje omietku na poschodia)
    const midBeam = new THREE.Mesh(hBeamGeo, woodMat);
    midBeam.position.set(0, ROCK_HEIGHT + (STUCCO_HEIGHT / 2), 0);
    midBeam.receiveShadow = true;
    midBeam.castShadow = true;
    wallGroup.add(midBeam);

    // 3. Vrchný trám pod stropom
    const topBeam = new THREE.Mesh(hBeamGeo, woodMat);
    topBeam.position.set(0, TOTAL_HEIGHT - (beamThick / 2), 0);
    topBeam.receiveShadow = true;
    topBeam.castShadow = true;
    wallGroup.add(topBeam);

    // D) Zvislé nosné stĺpy a masívne kamenné pätky
    const vBeamGeo = new THREE.BoxGeometry(beamThick, TOTAL_HEIGHT, beamDepth);

    const footingWidth = beamThick + 0.18;    // 0.54 m
    const footingHeight = ROCK_HEIGHT + 0.18; // 2.38 m
    const footingDepth = beamDepth + 0.16;    // 0.72 m
    const footingGeo = new THREE.BoxGeometry(footingWidth, footingHeight, footingDepth);

    const columnPositions = [-HALF_ROOM + 0.27, 0, HALF_ROOM - 0.27];

    columnPositions.forEach(x => {
        // Drevený stĺp
        const pillar = new THREE.Mesh(vBeamGeo, woodMat);
        pillar.position.set(x, TOTAL_HEIGHT / 2, 0);
        pillar.receiveShadow = true;
        pillar.castShadow = true;
        wallGroup.add(pillar);

        // Kamenná pätka stĺpa
        const footing = new THREE.Mesh(footingGeo, footingMat);
        footing.position.set(x, footingHeight / 2, 0);
        footing.receiveShadow = true;
        footing.castShadow = true;
        wallGroup.add(footing);
    });

    wallGroup.position.set(posX, 0, posZ);
    wallGroup.rotation.y = rotY;
    scene.add(wallGroup);
}

// 5. POSTAVENIE ZADNEJ A ĽAVEJ STENY
buildTavernWall(0, -HALF_ROOM, 0);           // Zadná stena
buildTavernWall(-HALF_ROOM, 0, Math.PI / 2); // Ľavá stena
const environment = loadAlchemistEnvironment(scene);

const gltfLoader = new GLTFLoader();

// --- NAČÍTANIE NOVÉHO KOTLÍKA (GLTF) ---
let cauldronModel = null;
const CAULDRON_SCALE = 0.20;

gltfLoader.load(
    '/cauldron.glb',
    (gltf) => {
        cauldronModel = gltf.scene;

        const box = new THREE.Box3().setFromObject(cauldronModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        console.log('--- NOVÝ KOTLÍK ---');
        console.log('Veľkosť kotlíka:', size);

        cauldronModel.position.x -= center.x;
        cauldronModel.position.y -= box.min.y;
        cauldronModel.position.z -= center.z;

        const cauldronGroup = new THREE.Group();
        cauldronGroup.add(cauldronModel);

        cauldronModel.traverse((child) => {
            if (child.isMesh) {
                if (child.name === 'Cube002_2') {
                    child.visible = false;
                    return;
                }
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material) {
                    child.material.side = THREE.DoubleSide;
                }
            }
        });

        cauldronGroup.position.set(0, FLOOR_Y, 0);
        cauldronGroup.scale.setScalar(CAULDRON_SCALE);

        scene.add(cauldronGroup);
        console.log('Nový kotlík úspešne osadený do scény!');
    },
    undefined,
    (error) => {
        console.error('Chyba pri načítaní cauldron.glb:', error);
    }
);

// --- NAČÍTANIE POLIENOK (GLTF) ---
const LOG_SCALE = 0.09;

gltfLoader.load(
    '/wood_log.glb',
    (gltf) => {
        const baseLog = gltf.scene;

        const box = new THREE.Box3().setFromObject(baseLog);
        const center = box.getCenter(new THREE.Vector3());

        baseLog.position.x -= center.x;
        baseLog.position.y -= center.y;
        baseLog.position.z -= center.z;

        baseLog.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        const logPivot = new THREE.Group();
        logPivot.add(baseLog);
        logPivot.scale.setScalar(LOG_SCALE);

        const campfireGroup = new THREE.Group();
        campfireGroup.position.set(0, FLOOR_Y + 0.078, 0);

        const logCount = 5;
        for (let i = 0; i < logCount; i++) {
            const logClone = logPivot.clone();
            const angle = (i / logCount) * Math.PI * 2;
            const distance = 0.26;

            logClone.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
            logClone.rotation.y = -angle + Math.PI / 2;

            campfireGroup.add(logClone);
        }

        scene.add(campfireGroup);
    },
    undefined,
    (error) => {
        console.error('Chyba pri načítaní wood_log.glb:', error);
    }
);

// ==========================================
// NÁHĽAD 4 NOVÝCH ITEMOV (VPREDU PRED KOTLÍKOM)
// ==========================================
const SKULL_HEIGHT = 0.30;
const SKULL_BASE = new THREE.Vector3(-1.45, FLOOR_Y, 1.95);

const previewItems = [
    { file: '/low-poly_skull.glb', pos: SKULL_BASE.clone(), height: SKULL_HEIGHT }
];

previewItems.forEach(item => {
    gltfLoader.load(
        item.file,
        (gltf) => {
            const model = gltf.scene;

            // 1. Zmeriame rozmery modelu
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());

            // 2. Vycentrujeme X a Z, ale spodok položíme presne na Y = 0 (podlahu)
            model.position.x = -center.x;
            model.position.z = -center.z;
            model.position.y = -box.min.y;

            const wrapper = new THREE.Group();
            wrapper.add(model);

            // 3. Nastavenie jednotnej výšky v mierke 1:1
            const scale = item.height / (size.y || 1);
            wrapper.scale.set(scale, scale, scale);

            // 4. Umiestnenie na podlahe pred kotlíkom
            wrapper.position.copy(item.pos);

            // 5. Zapnutie tieňov
            model.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            scene.add(wrapper);
            console.log(`Načítaný náhľad: ${item.file}`);
        },
        undefined,
        (err) => console.error(`Chyba pri načítaní ${item.file}:`, err)
    );
});

// ==========================================
// 3. REÁLNA 3D VODA & NASTAVENIE ROZMEROV
// ==========================================
const INITIAL_LIQUID_COLOR = '#8a2be2';

// >>> TUTO MENÍŠ VÝŠKU A POLOMER VODY <<<
const LIQUID_Y = 1.22;      // 4.8 cm pod horným okrajom kotlíka (1.268 m)
const LIQUID_RADIUS = 0.69; // Tesní vnútorný otvor (0.676 m), ostáva vo vnútri vonkajšieho okraja (0.766 m)

const liquidGeometry = new THREE.PlaneGeometry(LIQUID_RADIUS * 2, LIQUID_RADIUS * 2, 48, 48);
const pos = liquidGeometry.attributes.position;

for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const dist = Math.sqrt(x * x + y * y);
    if (dist > LIQUID_RADIUS) {
        pos.setXY(i, (x / dist) * LIQUID_RADIUS, (y / dist) * LIQUID_RADIUS);
    }
}
liquidGeometry.computeVertexNormals();

const liquidBasePositions = new Float32Array(liquidGeometry.attributes.position.array);

const liquidMaterial = new THREE.MeshStandardMaterial({
    color: INITIAL_LIQUID_COLOR,
    roughness: 0.1,
    metalness: 0.3,
    flatShading: true
});

const liquid = new THREE.Mesh(liquidGeometry, liquidMaterial);
liquid.rotation.x = -Math.PI / 2;
liquid.position.y = LIQUID_Y;
scene.add(liquid);

// --- EFEKT DOPADU DO VODY ---
const splashEffect = {
    strength: 0,
    progress: 0
};

// --- BUBLE-SYSTÉM PRI VARENÍ ---
let itemsInCauldron = 0;
const bubbles = [];
let bubbleTimer = 0;

// --- INTERAKTÍVNE KÔPKY SUROVÍN (Z REÁLNYCH MODELOV) ---
const interactableObjects = [];
const piles = [];
let selectedPileIndex = 0;

// Nastavenie výšky itemov v mierke 1:1
const ITEM_HEIGHT = 0.38;

// 1. ZÁCHRANNÁ FUNKCIA: Vycentruje akýkoľvek model a nastaví mu presnú veľkosť!
function normalizeModel(gltfScene, targetHeight = ITEM_HEIGHT) {
    gltfScene.position.set(0, 0, 0);
    gltfScene.scale.set(1, 1, 1);

    const box = new THREE.Box3().setFromObject(gltfScene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    gltfScene.position.x = -center.x;
    gltfScene.position.y = -center.y;
    gltfScene.position.z = -center.z;

    const pivotGroup = new THREE.Group();
    pivotGroup.add(gltfScene);

    const scale = targetHeight / size.y;
    pivotGroup.scale.set(scale, scale, scale);

    return pivotGroup;
}

// 2. FUNKCIA NA STAVANIE KÔPOK
function createPileFromModel(basePos, normalizedModel, type, color, pileIndex) {
    const group = new THREE.Group();
    group.position.copy(basePos);

    // Z tohto bodu hore poletí projektil
    const spawnPos = basePos.clone().add(new THREE.Vector3(0, 0.65, 0));

    const createProjectile = () => {
        const clone = normalizedModel.clone();
        clone.userData = { type, color };
        return clone;
    };

    // Pre 0.38m modely: stred je vo výške 0.19m, aby spodok sedel presne na zemi
    const offsets = [
        { pos: new THREE.Vector3(-0.16, 0.19,  0.10) },
        { pos: new THREE.Vector3( 0.16, 0.19,  0.10) },
        { pos: new THREE.Vector3( 0.00, 0.19, -0.16) },
        { pos: new THREE.Vector3( 0.00, 0.44,  0.00) } // Vrchný kus hríbu/kryštálu
    ];

    offsets.forEach(offset => {
        const piece = normalizedModel.clone();
        piece.position.copy(offset.pos);

        piece.rotation.y = Math.random() * Math.PI * 2;
        piece.rotation.x = (Math.random() - 0.5) * 0.15;
        piece.rotation.z = (Math.random() - 0.5) * 0.15;

        piece.traverse((child) => {
            if (child.isMesh) {
                child.userData = { isPile: true, type, color, spawnPos, createProjectile, pileIndex };
                interactableObjects.push(child);
            }
        });
        group.add(piece);
    });

    scene.add(group);
    piles[pileIndex] = { basePos, spawnPos, createProjectile, color };

    if (pileIndex === selectedPileIndex) updateSelection();
}

// 3. KONFIGURÁCIA KÔPOK A NAČÍTANIE
const pileConfigs = [
    { file: '/crystal_green.glb', pos: new THREE.Vector3( 1.55, FLOOR_Y,  0.05), color: '#00ffaa', type: 'crystal' },
    { file: '/crystal_multi.glb', pos: new THREE.Vector3( 1.15, FLOOR_Y,  1.30), color: '#ffcc00', type: 'amber' },
    { file: '/mushroom_red.glb',  pos: new THREE.Vector3(-1.45, FLOOR_Y,  0.95), color: '#ff0055', type: 'mushroom' },
    { file: '/crystal_blue.glb',  pos: new THREE.Vector3(-1.25, FLOOR_Y, -0.95), color: '#00aaff', type: 'sapphire' }
];

pileConfigs.forEach((config, index) => {
    gltfLoader.load(
        config.file,
        (gltf) => {
            gltf.scene.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            // Model v mierke 1:1
            const normalizedModel = normalizeModel(gltf.scene, ITEM_HEIGHT);

            createPileFromModel(config.pos, normalizedModel, config.type, config.color, index);
        },
        undefined,
        (err) => console.error(`Chyba pri načítaní ${config.file}:`, err)
    );
});

// --- VIZUÁLNY INDIKÁTOR VÝBERU ---
const selectorRingGeo = new THREE.TorusGeometry(0.42, 0.018, 16, 32);
const selectorRingMat = new THREE.MeshBasicMaterial({ color: '#00ffaa' });
const selectorRing = new THREE.Mesh(selectorRingGeo, selectorRingMat);
selectorRing.rotation.x = Math.PI / 2;
selectorRing.position.y = FLOOR_Y + 0.01;
scene.add(selectorRing);

const selectorArrowGeo = new THREE.ConeGeometry(0.08, 0.20, 4);
const selectorArrowMat = new THREE.MeshBasicMaterial({ color: '#00ffaa' });
const selectorArrow = new THREE.Mesh(selectorArrowGeo, selectorArrowMat);
selectorArrow.rotation.x = Math.PI;
scene.add(selectorArrow);

function updateSelection() {
    // POISTKA: Počkáme, kým sa model stiahne z public/ a vloží sa do poľa
    if (!piles[selectedPileIndex]) return;

    const current = piles[selectedPileIndex];
    const targetColor = new THREE.Color(current.color);

    selectorRingMat.color.copy(targetColor);
    selectorArrowMat.color.copy(targetColor);

    gsap.to(selectorRing.position, {
        x: current.basePos.x,
        z: current.basePos.z,
        duration: 0.25,
        ease: "power2.out"
    });

    gsap.to(selectorArrow.position, {
        x: current.basePos.x,
        z: current.basePos.z,
        duration: 0.25,
        ease: "power2.out"
    });
}

updateSelection();

/// ==========================================
// 4. SVETLÁ
// ==========================================
const ambientLight = new THREE.AmbientLight('#2b3544', 0.5); // Zmenili sme na jemnú tmavomodrú
scene.add(ambientLight);

// ---> NOVÉ MESAČNÉ SVETLO (Vrhá tiene)
const moonLight = new THREE.DirectionalLight('#5c85b5', 2.5); // Studená modro-biela farba
moonLight.position.set(4.5, 6.5, 4.5);
moonLight.castShadow = true; // Bude vrhať tiene!

// Nastavenie kvality a rozmerov tieňa
moonLight.shadow.mapSize.width = 2048;
moonLight.shadow.mapSize.height = 2048;
moonLight.shadow.camera.left = -6;
moonLight.shadow.camera.right = 6;
moonLight.shadow.camera.top = 6;
moonLight.shadow.camera.bottom = -6;
moonLight.shadow.camera.near = 0.5;
moonLight.shadow.camera.far = 25;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);

const fireLight = new THREE.PointLight('#ff7b00', 5.0, 10, 2);
fireLight.position.set(0, 0.28, 0);
scene.add(fireLight);

const liquidLight = new THREE.PointLight(INITIAL_LIQUID_COLOR, 2.2, 5.5, 2);
liquidLight.position.set(0, LIQUID_Y + 0.25, 0);
scene.add(liquidLight);

// ==========================================
// 5. ČASTICOVÉ SYSTÉMY
// ==========================================
const fireUpdateFunction = (particle, dt) => {
    particle.velocity.y += 0.65 * dt;
    particle.position.x += Math.sin(particle.life * 10 + particle.seed * 100) * 0.004;
    particle.position.z += Math.cos(particle.life * 10 + particle.seed * 100) * 0.004;
};
const fireParticles = new ParticleSystem(scene, fireUpdateFunction);

const vaporUpdateFunction = (particle, dt) => {
    particle.position.x += Math.sin(particle.life * 2 + particle.seed * Math.PI * 2) * 0.006;
    particle.position.z += Math.cos(particle.life * 2 + particle.seed * Math.PI * 2) * 0.006;
};
const vaporParticles = new ParticleSystem(scene, vaporUpdateFunction);

// ... (fireParticles a vaporParticles ostávajú)

// --- A) Funkcia pre organické SPÓRY (Hríby) ---
const sporeUpdateFunction = (particle, dt) => {
    particle.velocity.y -= 0.3 * dt; // Veľmi slabá gravitácia (padajú pomaly)
    // Vlnenie do strán ako lístie/spóry vo vetre
    particle.position.x += Math.sin(particle.life * 4 + particle.seed * 10) * 0.008;
    particle.position.z += Math.cos(particle.life * 4 + particle.seed * 10) * 0.008;
};
const sporeParticles = new ParticleSystem(scene, sporeUpdateFunction, 1000);

// --- B) Funkcia pre ťažké ISKRY (Kryštály) ---
const sparkUpdateFunction = (particle, dt) => {
    particle.velocity.y -= 3.6 * dt; // Brutálna gravitácia (padajú ako kamene)
};
const sparkParticles = new ParticleSystem(scene, sparkUpdateFunction, 1000);

// ==========================================
// ZELENÝ OHEŇ V OČIACH LEBKY
// ==========================================
const skullFireUpdateFunction = (particle, dt) => {
    // Plamienky stúpajú hore
    particle.velocity.y += 0.28 * dt;
    // Rýchlejšie mihotanie plameňa (flicker)
    particle.position.x += Math.sin(particle.life * 14 + particle.seed * 30) * 0.002;
    particle.position.z += Math.cos(particle.life * 14 + particle.seed * 30) * 0.002;
};
const skullFireParticles = new ParticleSystem(scene, skullFireUpdateFunction, 300);

// >>> TUTO DOLADÍŠ PRESNÚ POLOHU OČÍ, AK BY BOLI KÚSOK VEDĽA <<<
const SKULL_EYES = {
    height:  SKULL_HEIGHT * 0.5417, // 0.1625
    spacing: SKULL_HEIGHT * 0.1583, // 0.0475
    forward: SKULL_HEIGHT * 0.3125  // 0.0938
};

// ==========================================
// ELEKTRICKÉ ISKRY PRE MODRÝ KRYŠTÁL
// ==========================================
const electricUpdateFunction = (particle, dt) => {
    // Rýchle, chaotické trhnutie do náhodného smeru (elektrický výboj)
    particle.position.x += (Math.random() - 0.5) * 0.04;
    particle.position.y += (Math.random() - 0.5) * 0.04;
    particle.position.z += (Math.random() - 0.5) * 0.04;
};
const electricParticles = new ParticleSystem(scene, electricUpdateFunction, 150);

// Pozícia modrej kôpky
const BLUE_CRYSTAL_POS = pileConfigs[3].pos;

// ==========================================
// 6. INTERAKCIA - KLIKANIE A ANIMÁCIE
// ==========================================
function spawnAndThrow(pileIndex) {
    const pile = piles[pileIndex];
    const projectile = pile.createProjectile();
    projectile.position.copy(pile.spawnPos);
    scene.add(projectile);
    throwItemIntoCauldron(projectile);
}

window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowRight' || event.code === 'KeyD') {
        selectedPileIndex = (selectedPileIndex + 1) % piles.length;
        updateSelection();
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
        selectedPileIndex = (selectedPileIndex - 1 + piles.length) % piles.length;
        updateSelection();
    } else if (event.code === 'Space') {
        event.preventDefault();
        spawnAndThrow(selectedPileIndex);
    }
});

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('click', (event) => {
    if (event.target.tagName !== 'CANVAS') return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(interactableObjects);

    if (intersects.length > 0) {
        const clickedPiece = intersects[0].object;
        if (clickedPiece.userData.isPile) {
            selectedPileIndex = clickedPiece.userData.pileIndex;
            updateSelection();
            spawnAndThrow(selectedPileIndex);
        }
    }
});

function throwItemIntoCauldron(item) {
    const tl = gsap.timeline();

    // 1. Horizontálny oblúk do stredu
    tl.to(item.position, {
        duration: 0.9,
        x: 0,
        z: 0,
        ease: "power1.inOut"
    }, 0);

    // 2. Výlet hore (výška prispôsobená novému kotlíku)
    tl.to(item.position, {
        duration: 0.45,
        y: LIQUID_Y + 0.85,
        ease: "sine.out"
    }, 0);

    // 3. Pád dolu presne na novú hladinu LIQUID_Y
    tl.to(item.position, {
        duration: 0.45,
        y: LIQUID_Y,
        ease: "power2.in",
        onComplete: () => {
            scene.remove(item);
            // Pošleme farbu A ZÁROVEŇ aj typ predmetu (mushroom, crystal, amber...)
            triggerReaction(item.userData.color, item.userData.type);
        }
    }, 0.45);

    tl.to(item.rotation, {
        duration: 0.9,
        x: "+=3.5",
        y: "+=3.5",
        ease: "none"
    }, 0);
}

function triggerReaction(colorHex, itemType) {
    itemsInCauldron++;

    const reactionColor = new THREE.Color(colorHex);

    gsap.killTweensOf(splashEffect);
    gsap.fromTo(splashEffect,
        { strength: 0.08, progress: 0 },
        { strength: 0, progress: 1, duration: 1.2, ease: "power2.out" }
    );

    // ROZHODOVANIE PODĽA TYPU PREDMETU
    if (itemType === 'mushroom') {
        // Hríb -> Pomalý, široký oblak spór
        for (let i = 0; i < 60; i++) {
            const vx = (Math.random() - 0.5) * 2.0;
            const vy = Math.random() * 1.1 + 0.4; // Nevyletia moc vysoko
            const vz = (Math.random() - 0.5) * 2.0;

            sporeParticles.emit(1, {
                position: new THREE.Vector3(0, LIQUID_Y, 0),
                velocity: new THREE.Vector3(vx, vy, vz),
                color: reactionColor,
                targetColor: new THREE.Color('#000000'),
                maxLife: 2.0 + Math.random() * 2.0, // Žijú dlhšie
                size: 5.0 + Math.random() * 3.5
            });
        }
    } else {
        // Kryštál/Jantár/Zafír -> Agresívny, rýchly a vysoký výbuch iskier
        for (let i = 0; i < 100; i++) {
            const vx = (Math.random() - 0.5) * 3.8; // Vyletia rýchlo do strán
            const vy = Math.random() * 3.2 + 1.4;     // Vyletia vysoko
            const vz = (Math.random() - 0.5) * 3.8;

            sparkParticles.emit(1, {
                position: new THREE.Vector3(0, LIQUID_Y, 0),
                velocity: new THREE.Vector3(vx, vy, vz),
                color: reactionColor,
                targetColor: new THREE.Color('#ffffff'), // Vyblednú do extrémnej bielej
                maxLife: 0.8 + Math.random() * 0.8, // Zmiznú rýchlo
                size: 7.5 + Math.random() * 4.5
            });
        }
    }

    gsap.to(liquidMaterial.color, { r: reactionColor.r, g: reactionColor.g, b: reactionColor.b, duration: 1 });
    gsap.to(liquidLight.color, { r: reactionColor.r, g: reactionColor.g, b: reactionColor.b, duration: 1 });
}

// ==========================================
// 7. UI LOGIKA (RESET SCÉNY)
// ==========================================
document.getElementById('reset-btn').addEventListener('click', () => {
    itemsInCauldron = 0;
    bubbles.length = 0;

    const baseColor = new THREE.Color(INITIAL_LIQUID_COLOR);
    gsap.to(liquidMaterial.color, { r: baseColor.r, g: baseColor.g, b: baseColor.b, duration: 1 });
    gsap.to(liquidLight.color, { r: baseColor.r, g: baseColor.g, b: baseColor.b, duration: 1 });
});

// ==========================================
// 8. ANIMÁCIA A UPDATE LOOP
// ==========================================
const clock = new THREE.Clock();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    pixelPass.uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    const deltaTime = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    // ==========================================
    // SVETOVÁ PIXELIZÁCIA (ZÁVISLÁ NA ZOOMOVANÍ)
    // ==========================================
    // 1. Zistíme reálnu vzdialenosť kamery od stredu kotlíka
    const distToTarget = camera.position.distanceTo(controls.target);
    
    // 2. Prepočítame, akú výšku scény kamera v tejto vzdialenosti vidí
    const fovInRadians = (camera.fov * Math.PI) / 180;
    const visibleHeightAtTarget = 2.0 * distToTarget * Math.tan(fovInRadians / 2.0);
    
    // 3. Vypočítame presnú veľkosť pixelu na obrazovke, aby zodpovedal 3D rozmeru
    const dynamicPixelSize = (window.innerHeight * WORLD_PIXEL_SIZE) / visibleHeightAtTarget;
    
    // Posielame do shaderu (minimálne 1 pixel, aby obraz nezmizol)
    pixelPass.uniforms.pixelSize.value = Math.max(1.0, dynamicPixelSize);

    // --- ELEKTRICKÉ ISKRY OKOLO MODRÉHO KRYŠTÁLU ---
    // Výboj nastane len občas (v cca 30 % snímkov), aby to len praskalo
    if (Math.random() < 0.3) {
        // Náhodná výška a rozptyl pozdĺž kryštálu
        const sparkY = BLUE_CRYSTAL_POS.y + 0.12 + Math.random() * 0.52;
        const sparkX = BLUE_CRYSTAL_POS.x + (Math.random() - 0.5) * 0.55;
        const sparkZ = BLUE_CRYSTAL_POS.z + (Math.random() - 0.5) * 0.55;

        // Vystrelíme 2 malé bleskové iskričky
        for (let i = 0; i < 2; i++) {
            electricParticles.emit(1, {
                position: new THREE.Vector3(
                    sparkX + (Math.random() - 0.5) * 0.04,
                    sparkY + (Math.random() - 0.5) * 0.04,
                    sparkZ + (Math.random() - 0.5) * 0.04
                ),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.35,
                    (Math.random() - 0.5) * 0.35,
                    (Math.random() - 0.5) * 0.35
                ),
                color: new THREE.Color('#88e5ff'),       // Ostrá elektrická bielo-modrá
                targetColor: new THREE.Color('#002266'), // Rýchlo zhasne do tmavej modrej
                maxLife: 0.1 + Math.random() * 0.08,    // Extrémne krátky život (okamih)
                size: 2.5 + Math.random() * 1.5          // Malé ostré iskry
            });
        }
    }

    // --- MAGICKÁ 3D VODA (S LOKÁLNYM BUBLANÍM) ---
    if (itemsInCauldron > 0) {
        bubbleTimer -= deltaTime;
        if (bubbleTimer <= 0) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random()) * (LIQUID_RADIUS * 0.72);
            const bx = Math.cos(angle) * radius;
            const by = Math.sin(angle) * radius;

            bubbles.push({
                x: bx,
                y: by,
                life: 0,
                maxLife: 0.6 + Math.random() * 0.4,
                strength: 0.035 + Math.random() * 0.03
            });

            // Častica pary priamo z hladiny LIQUID_Y
            vaporParticles.emit(1, {
                position: new THREE.Vector3(bx, LIQUID_Y + 0.04, by),
                velocity: new THREE.Vector3((Math.random() - 0.5) * 0.1, 0.35, (Math.random() - 0.5) * 0.1),
                color: liquidMaterial.color.clone(),
                targetColor: new THREE.Color('#000000'),
                maxLife: 1.2,
                size: 4.5
            });

            bubbleTimer = 0.15 + Math.random() * 0.3;
        }
    }

    for (let b = bubbles.length - 1; b >= 0; b--) {
        bubbles[b].life += deltaTime;
        if (bubbles[b].life >= bubbles[b].maxLife) {
            bubbles.splice(b, 1);
        }
    }

    const positions = liquidGeometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
        const x = liquidBasePositions[i];
        const y = liquidBasePositions[i + 1];

        const dist = Math.sqrt(x * x + y * y);
        const damp = Math.max(0, 1.0 - (dist / LIQUID_RADIUS));

        const baseWave = (
            Math.sin(x * 8.2 + elapsedTime * 4.0) * 0.018 +
            Math.cos(y * 8.2 + elapsedTime * 3.0) * 0.018
        );

        const impactWave = Math.sin(dist * 33.0 - splashEffect.progress * 22.0) * splashEffect.strength;

        let bubbleWave = 0;
        for (let b = 0; b < bubbles.length; b++) {
            const bub = bubbles[b];
            const dx = x - bub.x;
            const dy = y - bub.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < 0.05) {
                const distToBub = Math.sqrt(distSq);
                const progress = bub.life / bub.maxLife;
                const currentStrength = bub.strength * (1.0 - progress);
                const falloff = Math.max(0, 1.0 - (distToBub / 0.224));

                bubbleWave += Math.sin(distToBub * 50.0 - progress * 15.0) * currentStrength * falloff;
            }
        }

        const wave = (baseWave + impactWave + bubbleWave) * damp;
        positions[i + 2] = liquidBasePositions[i + 2] + wave;
    }
    liquidGeometry.attributes.position.needsUpdate = true;
    liquidGeometry.computeVertexNormals();

    // Oheň pod kotlíkom
    fireParticles.emit(2, {
        position: new THREE.Vector3((Math.random() - 0.5) * 0.42, 0.06, (Math.random() - 0.5) * 0.42),
        velocity: new THREE.Vector3(0, 0.35, 0),
        color: new THREE.Color('#ff2a00'),
        targetColor: new THREE.Color('#ffaa00'),
        maxLife: 0.75 + Math.random() * 0.35,
        size: 9.0 + Math.random() * 4.5
    });
// --- ZELENÉ PLAMENE Z OČÍ LEBKY (Decentné a jemné) ---
    // Emitujeme len v 50 % snímkov, aby sa častice nekopili do bielej machule
    if (Math.random() < 0.5) {
        // Ľavé oko
        skullFireParticles.emit(1, {
            position: new THREE.Vector3(
                SKULL_BASE.x - SKULL_EYES.spacing,
                SKULL_BASE.y + SKULL_EYES.height,
                SKULL_BASE.z + SKULL_EYES.forward
            ),
            velocity: new THREE.Vector3(0, 0.06, 0), // Pomalšie stúpanie
            color: new THREE.Color('#109930'),       // Tmavšia zelená (neprepáli Bloom)
            targetColor: new THREE.Color('#000000'), // Zhasne do tmy
            maxLife: 0.30 + Math.random() * 0.15,   // Žijú len chvíľku
            size: 1.6 + Math.random() * 0.8
        });

        // Pravé oko
        skullFireParticles.emit(1, {
            position: new THREE.Vector3(
                SKULL_BASE.x + SKULL_EYES.spacing,
                SKULL_BASE.y + SKULL_EYES.height,
                SKULL_BASE.z + SKULL_EYES.forward
            ),
            velocity: new THREE.Vector3(0, 0.06, 0),
            color: new THREE.Color('#109930'),
            targetColor: new THREE.Color('#000000'),
            maxLife: 0.30 + Math.random() * 0.15,
            size: 1.6 + Math.random() * 0.8
        });
    }

    // Priebežný magický opar priamo z novej hladiny LIQUID_Y
    vaporParticles.emit(1, {
        position: new THREE.Vector3(
            (Math.random() - 0.5) * (LIQUID_RADIUS * 1.5),
            LIQUID_Y,
            (Math.random() - 0.5) * (LIQUID_RADIUS * 1.5)
        ),
        velocity: new THREE.Vector3(0, 0.25, 0),
        color: liquidMaterial.color.clone(),
        targetColor: new THREE.Color('#000000'),
        maxLife: 2.0 + Math.random(),
        size: 3.5 + Math.random() * 2.0
    });

// ... koniec animate()
    if (selectorArrow) {
        selectorArrow.rotation.y = elapsedTime * 3.0;
        selectorArrow.position.y = 0.88 + Math.sin(elapsedTime * 6.0) * 0.04;
    }

    fireParticles.update(deltaTime);
    vaporParticles.update(deltaTime);
    sporeParticles.update(deltaTime); // Nové spóry
    sparkParticles.update(deltaTime); // Nové iskry
    skullFireParticles.update(deltaTime); 
        electricParticles.update(deltaTime);



    environment.update(elapsedTime);
    controls.update();
    composer.render();
}

animate();