import './style.css';
import * as THREE from 'three';
import { createScene } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { createParticles } from './particles.js';
import { createCauldron } from './cauldron.js';
import { createCampfire } from './campfire.js';
import { createPiles } from './piles.js';
import { createCrafting } from './crafting.js';
import { createMenu } from './menu.js';
import { setupInput } from './input.js';
import { updateThrownObjects } from './utils.js';

const { scene, camera, controls, composer } = createScene();
const environment = createEnvironment(scene);
const particles = createParticles(scene);
const cauldron = createCauldron(scene);
const menu = createMenu();
const campfire = createCampfire(scene, (stage) => menu.setFireStage(stage));
const crafting = createCrafting(scene, {
    getFireStage: () => campfire.getFireStage(),
    onCraft: (result) => {
        cauldron.react(result, particles);
        menu.recordPotion(result);
    }
});
const piles = createPiles(scene, {
    onPickItem: (mesh, config) => crafting.addItem(mesh, config),
    onAddLog: () => campfire.addLog()
});

setupInput(camera, piles, {
    onDrop: () => crafting.drop(),
    onReset: () => {
        crafting.reset();
        cauldron.reset();
        campfire.reset();
        menu.reset();
    }
});

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const time = clock.elapsedTime;

    const fireRatio = campfire.update(dt, time, particles.fire);
    cauldron.update(dt, time, fireRatio, particles);
    particles.update(dt, cauldron);
    piles.update(dt);
    crafting.update(dt, time);
    updateThrownObjects(dt);
    environment.update(time);

    controls.update();
    composer.render();
}

animate();
