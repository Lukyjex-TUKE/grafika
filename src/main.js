import './style.css';
import * as THREE from 'three';
import { createSceneContext } from './sceneSetup.js';
import { createEnvironment } from './environment.js';
import { createCauldron } from './cauldron.js';
import { createParticleSystems } from './particles.js';
import { createPiles } from './piles.js';
import { createCampfire } from './campfire.js';
import { setupInput } from './input.js';

const {
    scene,
    camera,
    controls,
    composer,
    gltfLoader,
    updatePixelation
} = createSceneContext();

const {
    fireLight,
    liquidLight,
    updateRoomLights
} = createEnvironment(scene, gltfLoader);

const cauldron = createCauldron(scene, gltfLoader, liquidLight);
const particles = createParticleSystems(scene, cauldron.cauldronProfile);

let campfire = null;

const pilesController = createPiles(scene, gltfLoader, {
    onReaction: (colorHex, itemType) => {
        cauldron.triggerReaction(colorHex, itemType, {
            sporeParticles: particles.sporeParticles,
            sparkParticles: particles.sparkParticles
        });
    },
    onAddLog: () => campfire?.addLogToFire()
});

campfire = createCampfire(scene, gltfLoader, pilesController);

setupInput(camera, pilesController, {
    onAddLog: () => {
        pilesController.selectPile(campfire.logPileIndex);
        campfire.addLogToFire();
    },
    onReset: () => {
        cauldron.reset();
        campfire.reset();
    }
});

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const deltaTime = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    updatePixelation();

    particles.updateAmbient(deltaTime, {
        hasBlueCrystalInCauldron: cauldron.hasBlueCrystalInCauldron,
        skullEyePositions: pilesController.skullEyePositions,
        liquidColor: cauldron.liquidMaterial.color
    });

    const { activeLogs, fireRatio } = campfire.update(
        deltaTime,
        elapsedTime,
        fireLight,
        particles.fireParticles
    );

    cauldron.updateLiquid(
        deltaTime,
        elapsedTime,
        activeLogs,
        fireRatio,
        particles.vaporParticles
    );

    pilesController.updateSelectorAnimation(elapsedTime);
    particles.updateAll(deltaTime);
    updateRoomLights(elapsedTime);
    controls.update();
    composer.render();
}

animate();