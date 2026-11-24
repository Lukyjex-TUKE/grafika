import * as THREE from 'three';
import { loadModel, centerModel, randomSpread } from './utils.js';
import { CAULDRON_SCALE, FLOOR_Y, INITIAL_LIQUID_COLOR, LIQUID_RADIUS, LIQUID_Y } from './constants.js';

export function createCauldron(scene) {
    loadModel('/cauldron.glb', (model) => {
        model.traverse((child) => {
            if (child.name === 'Cube002_2') child.visible = false;
            if (child.material) child.material.side = THREE.DoubleSide;
        });
        const { group, size } = centerModel(model);
        group.scale.setScalar(CAULDRON_SCALE);
        group.position.y = FLOOR_Y + (size.y / 2) * CAULDRON_SCALE; 
        scene.add(group);
    });

    const liquidMaterial = new THREE.MeshStandardMaterial({ color: INITIAL_LIQUID_COLOR, roughness: 0.1, metalness: 0.3 });
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(LIQUID_RADIUS, 32), liquidMaterial);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = LIQUID_Y;
    scene.add(liquid);

    const targetColor = new THREE.Color(INITIAL_LIQUID_COLOR);
    const bubbleGeometry = new THREE.SphereGeometry(0.05, 8, 6);
    const bubbles = [];

    const cauldron = {
        liquidColor: liquidMaterial.color,
        hasItems: false,
        hasBlueCrystal: false,
        addItem,
        update,
        reset
    };

    function addItem(color, type, particles) {
        cauldron.hasItems = true;
        if (type === 'sapphire') cauldron.hasBlueCrystal = true;
        targetColor.set(color);

        liquid.position.y = LIQUID_Y + 0.06;

        const surface = new THREE.Vector3(0, LIQUID_Y, 0);
        if (type === 'mushroom') {
            for (let i = 0; i < 60; i++) {
                particles.spores.emit({
                    position: surface,
                    velocity: randomSpread(2).setY(0.4 + Math.random()),
                    color,
                    life: 2 + Math.random() * 2
                });
            }
        } else {
            for (let i = 0; i < 100; i++) {
                particles.sparks.emit({
                    position: surface,
                    velocity: randomSpread(4).setY(1.4 + Math.random() * 3),
                    color,
                    endColor: '#ffffff',
                    life: 0.8 + Math.random() * 0.8
                });
            }
        }
    }

    function spawnBubble(fireRatio, vapor) {
        const bubble = new THREE.Mesh(bubbleGeometry, liquidMaterial);
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * LIQUID_RADIUS * 0.7;
        bubble.position.set(Math.cos(angle) * distance, LIQUID_Y, Math.sin(angle) * distance);
        bubble.scale.setScalar(0.1);
        scene.add(bubble);

        bubbles.push({
            mesh: bubble,
            targetSize: 0.5 + fireRatio + Math.random() * 0.5,
            age: 0,
            life: 0.6
        });

        vapor.emit({
            position: bubble.position,
            velocity: new THREE.Vector3(0, 0.25 + 0.35 * fireRatio, 0),
            color: liquidMaterial.color,
            life: 1 + 0.4 * fireRatio
        });
    }

    function update(dt, fireRatio, vapor) {
        liquidMaterial.color.lerp(targetColor, dt * 3);

        liquid.position.y = THREE.MathUtils.lerp(liquid.position.y, LIQUID_Y, dt * 6);

        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.age += dt;
            if (b.age >= b.life) {
                scene.remove(b.mesh);
                bubbles.splice(i, 1);
                continue;
            }
            b.mesh.scale.setScalar(THREE.MathUtils.lerp(0.1, b.targetSize, b.age / b.life));
        }

        if (cauldron.hasItems && fireRatio > 0 && Math.random() < 0.02 + 0.25 * fireRatio) {
            spawnBubble(fireRatio, vapor);
        }
    }

    function reset() {
        cauldron.hasItems = false;
        cauldron.hasBlueCrystal = false;
        targetColor.set(INITIAL_LIQUID_COLOR);
        bubbles.forEach((b) => scene.remove(b.mesh));
        bubbles.length = 0;
    }

    return cauldron;
}
