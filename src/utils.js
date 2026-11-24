import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const thrownObjects = [];

export function loadModel(file, onLoad) {
    loader.load(file, (gltf) => {
        gltf.scene.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        onLoad(gltf.scene);
    }, undefined, (error) => console.error(error));
}

export function centerModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));

    const group = new THREE.Group();
    group.add(model);
    return { group, size: box.getSize(new THREE.Vector3()) };
}

export function randomSpread(amount) {
    return new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(amount);
}

export function throwObject(object, target, arcHeight, duration, onLand) {
    thrownObjects.push({
        object,
        start: object.position.clone(),
        target: target.clone(),
        arcHeight,
        duration,
        u: 0,
        onLand
    });
}

export function updateThrownObjects(dt) {
    for (let i = thrownObjects.length - 1; i >= 0; i--) {
        const item = thrownObjects[i];
        item.u += dt / item.duration;

        if (item.u >= 1) {
            item.object.position.copy(item.target);
            item.onLand();
            thrownObjects.splice(i, 1);
            continue;
        }

        item.object.position.lerpVectors(item.start, item.target, item.u);
        item.object.position.y += 4 * item.u * (1 - item.u) * item.arcHeight;
        item.object.rotation.x += dt * 3;
        item.object.rotation.y += dt * 3;
    }
}
