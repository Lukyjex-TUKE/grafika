import * as THREE from 'three';
import gsap from 'gsap';
import { createCauldronProfile } from './VolumetricFire.js';
import {
    CAULDRON_SCALE,
    FLOOR_Y,
    INITIAL_LIQUID_COLOR,
    LIQUID_RADIUS,
    LIQUID_Y
} from './constants.js';

export function createCauldron(scene, gltfLoader, liquidLight) {
    const cauldronProfile = createCauldronProfile(FLOOR_Y);
    let cauldronModel = null;

    gltfLoader.load(
        '/cauldron.glb',
        (gltf) => {
            cauldronModel = gltf.scene;

            const box = new THREE.Box3().setFromObject(cauldronModel);
            const center = box.getCenter(new THREE.Vector3());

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
            cauldronProfile.updateFromModel(cauldronGroup);
            console.log('Nový kotlík úspešne osadený do scény!');
        },
        undefined,
        (error) => {
            console.error('Chyba pri načítaní cauldron.glb:', error);
        }
    );

    const liquidGeometry = new THREE.PlaneGeometry(LIQUID_RADIUS * 2, LIQUID_RADIUS * 2, 48, 48);
    const pos = liquidGeometry.attributes.position;

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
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

    const splashEffect = {
        strength: 0,
        progress: 0
    };

    let itemsInCauldron = 0;
    let hasBlueCrystalInCauldron = false;
    const bubbles = [];
    let bubbleTimer = 0;

    function triggerReaction(colorHex, itemType, { sporeParticles, sparkParticles }) {
        itemsInCauldron++;
        if (itemType === 'sapphire') {
            hasBlueCrystalInCauldron = true;
        }

        const reactionColor = new THREE.Color(colorHex);

        gsap.killTweensOf(splashEffect);
        gsap.fromTo(
            splashEffect,
            { strength: 0.08, progress: 0 },
            { strength: 0, progress: 1, duration: 1.2, ease: 'power2.out' }
        );

        if (itemType === 'mushroom') {
            for (let i = 0; i < 60; i++) {
                const vx = (Math.random() - 0.5) * 2.0;
                const vy = Math.random() * 1.1 + 0.4;
                const vz = (Math.random() - 0.5) * 2.0;

                sporeParticles.emit(1, {
                    position: new THREE.Vector3(0, LIQUID_Y, 0),
                    velocity: new THREE.Vector3(vx, vy, vz),
                    color: reactionColor,
                    targetColor: new THREE.Color('#000000'),
                    maxLife: 2.0 + Math.random() * 2.0,
                    size: 5.0 + Math.random() * 3.5
                });
            }
        } else {
            for (let i = 0; i < 100; i++) {
                const vx = (Math.random() - 0.5) * 3.8;
                const vy = Math.random() * 3.2 + 1.4;
                const vz = (Math.random() - 0.5) * 3.8;

                sparkParticles.emit(1, {
                    position: new THREE.Vector3(0, LIQUID_Y, 0),
                    velocity: new THREE.Vector3(vx, vy, vz),
                    color: reactionColor,
                    targetColor: new THREE.Color('#ffffff'),
                    maxLife: 0.8 + Math.random() * 0.8,
                    size: 7.5 + Math.random() * 4.5
                });
            }
        }

        gsap.to(liquidMaterial.color, { r: reactionColor.r, g: reactionColor.g, b: reactionColor.b, duration: 1 });
        gsap.to(liquidLight.color, { r: reactionColor.r, g: reactionColor.g, b: reactionColor.b, duration: 1 });
    }

    function updateLiquid(deltaTime, elapsedTime, activeLogs, fireRatio, vaporParticles) {
        if (itemsInCauldron > 0 && activeLogs > 0) {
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
                    strength: (0.02 + 0.055 * fireRatio) + Math.random() * (0.015 + 0.04 * fireRatio)
                });

                vaporParticles.emit(1, {
                    position: new THREE.Vector3(bx, LIQUID_Y + 0.04, by),
                    velocity: new THREE.Vector3(
                        (Math.random() - 0.5) * (0.08 + 0.08 * fireRatio),
                        0.25 + 0.35 * fireRatio,
                        (Math.random() - 0.5) * (0.08 + 0.08 * fireRatio)
                    ),
                    color: liquidMaterial.color.clone(),
                    targetColor: new THREE.Color('#000000'),
                    maxLife: 1.0 + 0.4 * fireRatio,
                    size: 3.5 + 3.0 * fireRatio
                });

                const minDelay = 0.03 + (1.0 - fireRatio) * 0.32;
                const randDelay = 0.06 + (1.0 - fireRatio) * 0.34;
                bubbleTimer = minDelay + Math.random() * randDelay;
            }
        }

        for (let b = bubbles.length - 1; b >= 0; b--) {
            bubbles[b].life += deltaTime;
            if (bubbles[b].life >= bubbles[b].maxLife) {
                bubbles.splice(b, 1);
            }
        }

        const positions = liquidGeometry.attributes.position.array;
        const baseWaveAmp = 0.014 + 0.016 * fireRatio;
        for (let i = 0; i < positions.length; i += 3) {
            const x = liquidBasePositions[i];
            const y = liquidBasePositions[i + 1];

            const dist = Math.sqrt(x * x + y * y);
            const damp = Math.max(0, 1.0 - (dist / LIQUID_RADIUS));

            const baseWave = (
                Math.sin(x * 8.2 + elapsedTime * 4.0) * baseWaveAmp +
                Math.cos(y * 8.2 + elapsedTime * 3.0) * baseWaveAmp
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
    }

    function reset() {
        itemsInCauldron = 0;
        hasBlueCrystalInCauldron = false;
        bubbles.length = 0;

        const baseColor = new THREE.Color(INITIAL_LIQUID_COLOR);
        gsap.to(liquidMaterial.color, { r: baseColor.r, g: baseColor.g, b: baseColor.b, duration: 1 });
        gsap.to(liquidLight.color, { r: baseColor.r, g: baseColor.g, b: baseColor.b, duration: 1 });
    }

    return {
        cauldronProfile,
        liquidMaterial,
        get hasBlueCrystalInCauldron() {
            return hasBlueCrystalInCauldron;
        },
        triggerReaction,
        updateLiquid,
        reset
    };
}
