import * as THREE from 'three';
import { INITIAL_LIQUID_COLOR, LIQUID_Y } from './constants.js';

const TORCH_LIGHT_OFFSET = 0.74;
const TORCH_TILT = 0.36;
const TORCH_OFFSET_Y = TORCH_LIGHT_OFFSET * Math.cos(TORCH_TILT);
const TORCH_OFFSET_OUT = TORCH_LIGHT_OFFSET * Math.sin(TORCH_TILT);

const ROOM_LIGHT_CONFIGS = [
    { kind: 'torch',   color: '#ff842b', intensity: 3.2, distance: 7.5, pos: [0, 1.45 + TORCH_OFFSET_Y, -4.05 + TORCH_OFFSET_OUT] },
    { kind: 'torch',   color: '#ff842b', intensity: 3.2, distance: 7.5, pos: [4.20, 1.32 + TORCH_OFFSET_Y, -4.18 + TORCH_OFFSET_OUT] },
    { kind: 'torch',   color: '#ff842b', intensity: 3.2, distance: 7.5, pos: [-4.05 + TORCH_OFFSET_OUT, 1.45 + TORCH_OFFSET_Y, 0] },
    { kind: 'torch',   color: '#ff842b', intensity: 3.2, distance: 7.5, pos: [-4.05 + TORCH_OFFSET_OUT, 1.45 + TORCH_OFFSET_Y, 4.25] },
    { kind: 'lantern', color: '#ff9a36', intensity: 1.6, distance: 4.5, pos: [1.92, 0.93, -3.96] },
    { kind: 'lantern', color: '#ff9a36', intensity: 1.6, distance: 4.5, pos: [-3.62, 1.28, -3.62] },
    { kind: 'lantern', color: '#ff9a36', intensity: 1.6, distance: 4.5, pos: [-3.86, 0.68, -0.62] },
    { kind: 'lantern', color: '#ff9a36', intensity: 1.6, distance: 4.5, pos: [3.60, 1.18, 1.15] }
];

export function createEnvironment(scene, gltfLoader) {
    gltfLoader.load(
        '/dungeon_room.glb',
        (gltf) => {
            const room = gltf.scene;
            room.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            scene.add(room);
        },
        undefined,
        (error) => {
            console.error('Chyba pri načítaní dungeon_room.glb:', error);
        }
    );

    const roomLights = ROOM_LIGHT_CONFIGS.map((cfg) => {
        const light = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 2);
        light.castShadow = false;
        light.position.set(...cfg.pos);
        scene.add(light);
        return {
            kind: cfg.kind,
            light,
            baseIntensity: cfg.intensity,
            phase: Math.random() * Math.PI * 2
        };
    });

    const ambientLight = new THREE.AmbientLight('#2b3544', 0.5);
    scene.add(ambientLight);

    const moonLight = new THREE.DirectionalLight('#5c85b5', 2.5);
    moonLight.position.set(4.5, 6.5, 4.5);
    moonLight.castShadow = true;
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

    const liquidLight = new THREE.PointLight(INITIAL_LIQUID_COLOR, 0, 5.5, 2);
    liquidLight.position.set(0, LIQUID_Y + 0.25, 0);
    scene.add(liquidLight);

    function updateRoomLights(elapsedTime) {
        for (let i = 0; i < roomLights.length; i++) {
            const entry = roomLights[i];
            const t = elapsedTime + entry.phase;
            if (entry.kind === 'torch') {
                const wave = Math.sin(t * 7.5) * 0.10 + Math.sin(t * 17.3) * 0.05 + Math.cos(t * 3.1) * 0.04;
                entry.light.intensity = entry.baseIntensity * (1.0 + wave);
            } else {
                const gentle = Math.sin(t * 3.8) * 0.04 + Math.sin(t * 9.1) * 0.02;
                entry.light.intensity = entry.baseIntensity * (1.0 + gentle);
            }
        }
    }

    return {
        fireLight,
        liquidLight,
        updateRoomLights
    };
}
