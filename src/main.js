import './style.css';
import * as THREE from 'three';
import { createScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { createParticles } from './particles.js';
import { createCauldron } from './cauldron.js';
import { createCampfire } from './campfire.js';
import { createPiles } from './piles.js';
import { setupInput } from './input.js';
import { updateThrownObjects } from './utils.js';

const { scene, camera, controls, composer } = createScene();
const environment = createEnvironment(scene);
const particles = createParticles(scene);
const cauldron = createCauldron(scene);
const campfire = createCampfire(scene);
const piles = createPiles(scene, {
    onReaction: (color, type) => cauldron.addItem(color, type, particles),
    onAddLog: () => campfire.addLog()
});

setupInput(camera, piles, () => {
    cauldron.reset();
    campfire.reset();
});

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const time = clock.elapsedTime;

    const fireRatio = campfire.update(dt, time, particles.fire);
    cauldron.update(dt, fireRatio, particles.vapor);
    particles.update(dt, cauldron);
    piles.update(dt);
    updateThrownObjects(dt);
    environment.update(time);

    controls.update();
    composer.render();
}

animate();