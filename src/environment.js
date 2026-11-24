import * as THREE from 'three';
import { loadModel } from './utils.js';

const TORCHES = [[0, 2.14, -3.79], [4.2, 2.01, -3.92], [-3.79, 2.14, 0], [-3.79, 2.14, 4.25]];
const LANTERNS = [[1.92, 0.93, -3.96], [-3.62, 1.28, -3.62], [-3.86, 0.68, -0.62], [3.6, 1.18, 1.15]];

export function createEnvironment(scene) {
    loadModel('/dungeon_room.glb', (room) => scene.add(room));

    const lights = [];
    function addLight(color, intensity, distance, position) {
        const light = new THREE.PointLight(color, intensity, distance);
        light.position.set(...position);
        light.userData.baseIntensity = intensity;
        scene.add(light);
        lights.push(light);
    }
    TORCHES.forEach((position) => addLight('#ff842b', 3.2, 7.5, position));
    LANTERNS.forEach((position) => addLight('#ff9a36', 1.6, 4.5, position));

    scene.add(new THREE.AmbientLight('#2b3544', 0.5));

    const moonLight = new THREE.DirectionalLight('#5c85b5', 2.5);
    moonLight.position.set(4.5, 6.5, 4.5);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    function update(time) {
        lights.forEach((light, i) => {
            light.intensity = light.userData.baseIntensity * (1 + Math.sin(time * 8 + i * 2) * 0.08);
        });
    }

    return { update };
}
