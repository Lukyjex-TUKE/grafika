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

// ==========================================
// 1. ZÁKLADNÝ SETUP
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color('#101018');
const fbxLoader = new FBXLoader();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 8, 11);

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
const WORLD_PIXEL_SIZE = 0.06;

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
    tex.repeat.set(1, 1);
});

const floorGeometry = new THREE.PlaneGeometry(20, 20, 64, 64);
const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorColor,
    normalMap: floorNormal,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughnessMap: floorRoughness,
    displacementMap: floorDisplacement,
    displacementScale: 0.1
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
const ROCK_REPEAT   = { x: 1.5, y: 0.8 }; // Škálovanie kameňa
const STUCCO_REPEAT = { x: 2.0, y: 1.0 }; // Škálovanie bielej omietky
const WOOD_REPEAT   = { x: 0.1, y: 0.9 }; // Škálovanie drevených stĺpov
const FOOTING_REPEAT = { x: 0.1, y: 0.9 }; // ---> TOTO PRIDAJ: 1 veľký balvan na pätku!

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

// 4. FUNKCIA NA VYSTAVANIE MASÍVNEJ 15m STENY
function buildTavernWall(posX, posZ, rotY) {
    const wallGroup = new THREE.Group();

    // === 1.5x VYŠŠIE ROZMERY ===
    const TOTAL_HEIGHT = 15.0; // Zvýšené z 10 na 15 m
    const ROCK_HEIGHT = 5.7;   // Zvýšené z 3.8 na 5.7 m
    const STUCCO_HEIGHT = TOTAL_HEIGHT - ROCK_HEIGHT; // 9.3 m
    const WALL_WIDTH = 20.0;

    const ROCK_DEPTH = 1.5;   // Masívna hrúbka kameňa
    const STUCCO_DEPTH = 1.0; // Hrúbka omietky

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
    const beamThick = 1.1;
    const beamDepth = 1.8;

    // C) Horizontálne trámy (spodok, stred omietky a strop)
    const hBeamGeo = new THREE.BoxGeometry(WALL_WIDTH, beamThick, beamDepth);

    // 1. Spodný trám (na spoji kameňa a omietky)
    const lowerBeam = new THREE.Mesh(hBeamGeo, woodMat);
    lowerBeam.position.set(0, ROCK_HEIGHT, 0);
    lowerBeam.receiveShadow = true;
    lowerBeam.castShadow = true;
    wallGroup.add(lowerBeam);

    // 2. Stredový trám (rozdeľuje 9m omietku na poschodia)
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

    const footingWidth = beamThick + 0.6;
    const footingHeight = ROCK_HEIGHT + 0.5; // Pätka siaha tesne nad kamenný múrik
    const footingDepth = beamDepth + 0.6;
    const footingGeo = new THREE.BoxGeometry(footingWidth, footingHeight, footingDepth);

    const columnPositions = [-9.4, 0, 9.4];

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
buildTavernWall(0, -10, 0);           // Zadná stena
buildTavernWall(-10, 0, Math.PI / 2); // Ľavá stena

const gltfLoader = new GLTFLoader();

// --- NAČÍTANIE NOVÉHO KOTLÍKA (GLTF) ---
let cauldronModel = null;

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
        cauldronModel.position.z -= center.z;

        const cauldronGroup = new THREE.Group();
        cauldronGroup.add(cauldronModel);

        cauldronModel.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material) {
                    child.material.side = THREE.DoubleSide;
                }
            }
        });

        cauldronGroup.position.set(0, -0.7, 0);
        cauldronGroup.scale.set(0.8, 0.8, 0.8);

        scene.add(cauldronGroup);
        console.log('Nový kotlík úspešne osadený do scény!');
    },
    undefined,
    (error) => {
        console.error('Chyba pri načítaní cauldron.glb:', error);
    }
);

// --- NAČÍTANIE POLIENOK (GLTF) ---
gltfLoader.load(
    '/wood_log.glb',
    (gltf) => {
        const baseLog = gltf.scene;

        const box = new THREE.Box3().setFromObject(baseLog);
        const center = box.getCenter(new THREE.Vector3());

        baseLog.position.x -= center.x;
        baseLog.position.y -= center.y;
        baseLog.position.z -= center.z;

        const logPivot = new THREE.Group();
        logPivot.add(baseLog);

        const campfireGroup = new THREE.Group();
        campfireGroup.position.set(0, 0.2, 0);

        const logCount = 5;
        for (let i = 0; i < logCount; i++) {
            const logClone = logPivot.clone();
            const angle = (i / logCount) * Math.PI * 2;
            const distance = 0.9;

            logClone.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
            logClone.rotation.y = -angle + Math.PI / 2;

            campfireGroup.add(logClone);
        }

        campfireGroup.scale.set(0.5, 0.5, 0.5);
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
const previewItems = [
    { file: '/low-poly_skull.glb',              pos: new THREE.Vector3(-3.5, 0, 4.5), height: 1.2 }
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

            // 3. Nastavenie jednotnej výšky (ak je nejaký model z Blendera obrí, toto ho skrotí)
            const scale = (item.height / (size.y || 1))*2;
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

// >>> TUTO MENÍŠ VÝŠKU A ŠÍRKU VODY <<<
const LIQUID_Y = 4.9;      // Výška hladiny vody (podľa tvojho nastavenia)
const LIQUID_SCALE = 1.44; // ŠÍRKA VODY: Zmeň napr. na 0.7 (užšia) alebo 1.0 (širšia)

const liquidGeometry = new THREE.PlaneGeometry(3.8, 3.8, 48, 48);
const pos = liquidGeometry.attributes.position;

for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const dist = Math.sqrt(x * x + y * y);
    if (dist > 1.9) {
        pos.setXY(i, (x / dist) * 1.9, (y / dist) * 1.9);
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
liquid.scale.set(LIQUID_SCALE, LIQUID_SCALE, 1); // Škálovanie šírky hladiny!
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

// Nastavenie výšky itemov na 4 metre
const ITEM_HEIGHT = 2.0;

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

    // Z tohto bodu hore poletí projektil (prispôsobené 4m výške)
    const spawnPos = basePos.clone().add(new THREE.Vector3(0, 5.2, 0));

    const createProjectile = () => {
        const clone = normalizedModel.clone();
        clone.userData = { type, color };
        return clone;
    };

    // Pre 4m modely: stred je vo výške 2.0m, aby spodok sedel presne na zemi
    const offsets = [
        { pos: new THREE.Vector3(-1.0, 2.0, 0.6) },
        { pos: new THREE.Vector3(1.0, 2.0, 0.6) },
        { pos: new THREE.Vector3(0, 2.0, -1.0) },
        { pos: new THREE.Vector3(0, 4.8, 0) } // Vrchný kus hríbu/kryštálu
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
    { file: '/crystal_green.glb', pos: new THREE.Vector3(3.0, 0.05, 0), color: '#00ffaa', type: 'crystal' },
    { file: '/crystal_multi.glb', pos: new THREE.Vector3(2.2, 0.05, 2.4), color: '#ffcc00', type: 'amber' },
    { file: '/mushroom_red.glb', pos: new THREE.Vector3(-3.0, 0.05, 1.8), color: '#ff0055', type: 'mushroom' },
    { file: '/crystal_blue.glb', pos: new THREE.Vector3(-2.4, 0.05, -1.8), color: '#00aaff', type: 'sapphire' }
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

            // Model zväčšený na 4 metre
            const normalizedModel = normalizeModel(gltf.scene, ITEM_HEIGHT);

            createPileFromModel(config.pos, normalizedModel, config.type, config.color, index);
        },
        undefined,
        (err) => console.error(`Chyba pri načítaní ${config.file}:`, err)
    );
});

// --- VIZUÁLNY INDIKÁTOR VÝBERU ---
const selectorRingGeo = new THREE.TorusGeometry(0.65, 0.03, 16, 32);
const selectorRingMat = new THREE.MeshBasicMaterial({ color: '#00ffaa' });
const selectorRing = new THREE.Mesh(selectorRingGeo, selectorRingMat);
selectorRing.rotation.x = Math.PI / 2;
selectorRing.position.y = 0.04;
scene.add(selectorRing);

const selectorArrowGeo = new THREE.ConeGeometry(0.12, 0.3, 4);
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
moonLight.position.set(8, 12, 8);
moonLight.castShadow = true; // Bude vrhať tiene!

// Nastavenie kvality a rozmerov tieňa
moonLight.shadow.mapSize.width = 1024;
moonLight.shadow.mapSize.height = 1024;
moonLight.shadow.camera.left = -10;
moonLight.shadow.camera.right = 10;
moonLight.shadow.camera.top = 10;
moonLight.shadow.camera.bottom = -10;
scene.add(moonLight);

const fireLight = new THREE.PointLight('#ff7b00', 25, 25);
fireLight.position.set(0, 0.8, 0);
scene.add(fireLight);

// ==========================================
// 5. ČASTICOVÉ SYSTÉMY
// ==========================================
const fireUpdateFunction = (particle, dt) => {
    particle.velocity.y += 1.5 * dt;
    particle.position.x += Math.sin(particle.life * 10 + particle.seed * 100) * 0.01;
    particle.position.z += Math.cos(particle.life * 10 + particle.seed * 100) * 0.01;
};
const fireParticles = new ParticleSystem(scene, fireUpdateFunction);

const vaporUpdateFunction = (particle, dt) => {
    particle.position.x += Math.sin(particle.life * 2 + particle.seed * Math.PI * 2) * 0.02;
    particle.position.z += Math.cos(particle.life * 2 + particle.seed * Math.PI * 2) * 0.02;
};
const vaporParticles = new ParticleSystem(scene, vaporUpdateFunction);

// ... (fireParticles a vaporParticles ostávajú)

// --- A) Funkcia pre organické SPÓRY (Hríby) ---
const sporeUpdateFunction = (particle, dt) => {
    particle.velocity.y -= 0.8 * dt; // Veľmi slabá gravitácia (padajú pomaly)
    // Vlnenie do strán ako lístie/spóry vo vetre
    particle.position.x += Math.sin(particle.life * 4 + particle.seed * 10) * 0.03;
    particle.position.z += Math.cos(particle.life * 4 + particle.seed * 10) * 0.03;
};
const sporeParticles = new ParticleSystem(scene, sporeUpdateFunction, 1000);

// --- B) Funkcia pre ťažké ISKRY (Kryštály) ---
const sparkUpdateFunction = (particle, dt) => {
    particle.velocity.y -= 9.0 * dt; // Brutálna gravitácia (padajú ako kamene)
};
const sparkParticles = new ParticleSystem(scene, sparkUpdateFunction, 1000);

// ==========================================
// ZELENÝ OHEŇ V OČIACH LEBKY
// ==========================================
const skullFireUpdateFunction = (particle, dt) => {
    // Plamienky stúpajú hore
    particle.velocity.y += 1.2 * dt;
    // Rýchlejšie mihotanie plameňa (flicker)
    particle.position.x += Math.sin(particle.life * 14 + particle.seed * 30) * 0.012;
    particle.position.z += Math.cos(particle.life * 14 + particle.seed * 30) * 0.012;
};
const skullFireParticles = new ParticleSystem(scene, skullFireUpdateFunction, 300);

// Súradnice lebky (zhodné s tvojím náhľadom)
const SKULL_BASE = new THREE.Vector3(-3.5, 0, 4.5);

// >>> TUTO DOLADÍŠ PRESNÚ POLOHU OČÍ, AK BY BOLI KÚSOK VEDĽA <<<
const SKULL_EYES = {
    height: 1.3,   // Výška očí od podlahy
    spacing: 0.38,  // Vzdialenosť očí od seba (do strán)
    forward: 0.75   // Vysunutie dopredu (ak plamene trčia vzadu, zmeň napr. na -0.35)
};

// ==========================================
// ELEKTRICKÉ ISKRY PRE MODRÝ KRYŠTÁL
// ==========================================
const electricUpdateFunction = (particle, dt) => {
    // Rýchle, chaotické trhnutie do náhodného smeru (elektrický výboj)
    particle.position.x += (Math.random() - 0.5) * 0.15;
    particle.position.y += (Math.random() - 0.5) * 0.15;
    particle.position.z += (Math.random() - 0.5) * 0.15;
};
const electricParticles = new ParticleSystem(scene, electricUpdateFunction, 150);

// Pozícia modrej kôpky
const BLUE_CRYSTAL_POS = new THREE.Vector3(-2.4, 0.05, -1.8);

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
        y: LIQUID_Y + 2.2,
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
        { strength: 0.5, progress: 0 },
        { strength: 0, progress: 1, duration: 1.2, ease: "power2.out" }
    );

    // ROZHODOVANIE PODĽA TYPU PREDMETU
    if (itemType === 'mushroom') {
        // Hríb -> Pomalý, široký oblak spór
        for (let i = 0; i < 60; i++) {
            const vx = (Math.random() - 0.5) * 6;
            const vy = Math.random() * 3 + 1; // Nevyletia moc vysoko
            const vz = (Math.random() - 0.5) * 6;

            sporeParticles.emit(1, {
                position: new THREE.Vector3(0, LIQUID_Y, 0),
                velocity: new THREE.Vector3(vx, vy, vz),
                color: reactionColor,
                targetColor: new THREE.Color('#000000'),
                maxLife: 2.0 + Math.random() * 2.0, // Žijú dlhšie
                size: 15.0 + Math.random() * 10
            });
        }
    } else {
        // Kryštál/Jantár/Zafír -> Agresívny, rýchly a vysoký výbuch iskier
        for (let i = 0; i < 100; i++) {
            const vx = (Math.random() - 0.5) * 12; // Vyletia rýchlo do strán
            const vy = Math.random() * 10 + 4;     // Vyletia vysoko
            const vz = (Math.random() - 0.5) * 12;

            sparkParticles.emit(1, {
                position: new THREE.Vector3(0, LIQUID_Y, 0),
                velocity: new THREE.Vector3(vx, vy, vz),
                color: reactionColor,
                targetColor: new THREE.Color('#ffffff'), // Vyblednú do extrémnej bielej
                maxLife: 0.8 + Math.random() * 0.8, // Zmiznú rýchlo
                size: 25.0 + Math.random() * 15 // Sú väčšie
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
        // Náhodná výška a rozptyl pozdĺž 4-metrového kryštálu
        const sparkY = BLUE_CRYSTAL_POS.y + 0.8 + Math.random() * 3.8;
        const sparkX = BLUE_CRYSTAL_POS.x + (Math.random() - 0.5) * 1.5;
        const sparkZ = BLUE_CRYSTAL_POS.z + (Math.random() - 0.5) * 1.5;

        // Vystrelíme 2 malé bleskové iskričky
        for (let i = 0; i < 2; i++) {
            electricParticles.emit(1, {
                position: new THREE.Vector3(
                    sparkX + (Math.random() - 0.5) * 0.15,
                    sparkY + (Math.random() - 0.5) * 0.15,
                    sparkZ + (Math.random() - 0.5) * 0.15
                ),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 1.0,
                    (Math.random() - 0.5) * 1.0,
                    (Math.random() - 0.5) * 1.0
                ),
                color: new THREE.Color('#88e5ff'),       // Ostrá elektrická bielo-modrá
                targetColor: new THREE.Color('#002266'), // Rýchlo zhasne do tmavej modrej
                maxLife: 0.1 + Math.random() * 0.08,    // Extrémne krátky život (okamih)
                size: 7.0 + Math.random() * 3.0          // Malé ostré iskry
            });
        }
    }

    // --- MAGICKÁ 3D VODA (S LOKÁLNYM BUBLANÍM) ---
    if (itemsInCauldron > 0) {
        bubbleTimer -= deltaTime;
        if (bubbleTimer <= 0) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random()) * (1.3 * LIQUID_SCALE);
            const bx = Math.cos(angle) * radius;
            const by = Math.sin(angle) * radius;

            bubbles.push({
                x: bx / LIQUID_SCALE, // Prepocet kvoli scaled hladine
                y: by / LIQUID_SCALE,
                life: 0,
                maxLife: 0.6 + Math.random() * 0.4,
                strength: 0.18 + Math.random() * 0.15
            });

            // Častica pary priamo z hladiny LIQUID_Y
            vaporParticles.emit(1, {
                position: new THREE.Vector3(bx, LIQUID_Y + 0.1, by),
                velocity: new THREE.Vector3((Math.random() - 0.5) * 0.2, 0.6, (Math.random() - 0.5) * 0.2),
                color: liquidMaterial.color.clone(),
                targetColor: new THREE.Color('#000000'),
                maxLife: 1.2,
                size: 12.0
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
        const damp = Math.max(0, 1.0 - (dist / 1.9));

        const baseWave = (
            Math.sin(x * 3.0 + elapsedTime * 4.0) * 0.1 +
            Math.cos(y * 3.0 + elapsedTime * 3.0) * 0.1
        );

        const impactWave = Math.sin(dist * 12.0 - splashEffect.progress * 22.0) * splashEffect.strength;

        let bubbleWave = 0;
        for (let b = 0; b < bubbles.length; b++) {
            const bub = bubbles[b];
            const dx = x - bub.x;
            const dy = y - bub.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < 0.6) {
                const distToBub = Math.sqrt(distSq);
                const progress = bub.life / bub.maxLife;
                const currentStrength = bub.strength * (1.0 - progress);
                const falloff = Math.max(0, 1.0 - (distToBub / 0.77));

                bubbleWave += Math.sin(distToBub * 18.0 - progress * 15.0) * currentStrength * falloff;
            }
        }

        const wave = (baseWave + impactWave + bubbleWave) * damp;
        positions[i + 2] = liquidBasePositions[i + 2] + wave;
    }
    liquidGeometry.attributes.position.needsUpdate = true;
    liquidGeometry.computeVertexNormals();

    // Oheň pod kotlíkom
    fireParticles.emit(2, {
        position: new THREE.Vector3((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5),
        velocity: new THREE.Vector3(0, 0.8, 0),
        color: new THREE.Color('#ff2a00'),
        targetColor: new THREE.Color('#ffaa00'),
        maxLife: 1.0 + Math.random() * 0.5,
        size: 30.0 + Math.random() * 15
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
            velocity: new THREE.Vector3(0, 0.25, 0), // Pomalšie stúpanie
            color: new THREE.Color('#109930'),       // Tmavšia zelená (neprepáli Bloom)
            targetColor: new THREE.Color('#000000'), // Zhasne do tmy
            maxLife: 0.35 + Math.random() * 0.15,   // Žijú len chvíľku
            size: 6.0 + Math.random() * 3.0          // Zmenšené z 16 na 6-9
        });

        // Pravé oko
        skullFireParticles.emit(1, {
            position: new THREE.Vector3(
                SKULL_BASE.x + SKULL_EYES.spacing,
                SKULL_BASE.y + SKULL_EYES.height,
                SKULL_BASE.z + SKULL_EYES.forward
            ),
            velocity: new THREE.Vector3(0, 0.25, 0),
            color: new THREE.Color('#109930'),
            targetColor: new THREE.Color('#000000'),
            maxLife: 0.35 + Math.random() * 0.15,
            size: 6.0 + Math.random() * 3.0
        });
    }

    // Priebežný magický opar priamo z novej hladiny LIQUID_Y
    vaporParticles.emit(1, {
        position: new THREE.Vector3(
            (Math.random() - 0.5) * (2.2 * LIQUID_SCALE),
            LIQUID_Y,
            (Math.random() - 0.5) * (2.2 * LIQUID_SCALE)
        ),
        velocity: new THREE.Vector3(0, 0.4, 0),
        color: liquidMaterial.color.clone(),
        targetColor: new THREE.Color('#000000'),
        maxLife: 2.0 + Math.random(),
        size: 10.0 + Math.random() * 5
    });

// ... koniec animate()
    if (selectorArrow) {
        selectorArrow.rotation.y = elapsedTime * 3.0;
        selectorArrow.position.y = 0.9 + Math.sin(elapsedTime * 6.0) * 0.08;
    }

    fireParticles.update(deltaTime);
    vaporParticles.update(deltaTime);
    sporeParticles.update(deltaTime); // Nové spóry
    sparkParticles.update(deltaTime); // Nové iskry
    skullFireParticles.update(deltaTime); 
        electricParticles.update(deltaTime);



    controls.update();
    composer.render();
}

animate();