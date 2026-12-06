import * as THREE from 'three';
import { ParticleSystem } from './ParticleSystem.js';
import { randomSpread } from './utils.js';
import { LIQUID_RADIUS, LIQUID_Y, PILE_CONFIGS, SKULL_EYE_COLOR } from './constants.js';

const RED_CRYSTAL = PILE_CONFIGS[2].pos;
const BLUE_CRYSTAL = PILE_CONFIGS[3].pos;
const SKULL = PILE_CONFIGS[4].pos;
const SKULL_EYES = [
    new THREE.Vector3(SKULL.x - 0.06, SKULL.y + 0.46, SKULL.z + 0.12),
    new THREE.Vector3(SKULL.x + 0.06, SKULL.y + 0.46, SKULL.z + 0.12)
];

function abovePile(pos) {
    return new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * 0.55,
        pos.y + 0.12 + Math.random() * 0.5,
        pos.z + (Math.random() - 0.5) * 0.55
    );
}

export function createParticles(scene) {
    const fire = new ParticleSystem(scene, { size: 0.1, gravity: 0.75, jitter: 0.01 });
    const vapor = new ParticleSystem(scene, { size: 0.09, jitter: 0.01 });
    const spores = new ParticleSystem(scene, { size: 0.13, gravity: -0.3, jitter: 0.015 });
    const sparks = new ParticleSystem(scene, { size: 0.18, gravity: -3.6 });
    const skullFire = new ParticleSystem(scene, { size: 0.04, gravity: 0.28, jitter: 0.004 });
    const electric = new ParticleSystem(scene, { size: 0.06, jitter: 0.04 });
    const crystalFire = new ParticleSystem(scene, { size: 0.07, gravity: 0.45, jitter: 0.005 });

    fire.onUpdate = (p) => {
        if (p.position.y < 0.18) return;
        const wall = Math.min(0.9, 0.55 + (p.position.y - 0.18) * 1.5);
        const r = Math.hypot(p.position.x, p.position.z);
        if (r > 0 && r < wall) {
            p.position.x *= wall / r;
            p.position.z *= wall / r;
        }
    };

    function emitElectric(position, color = '#88e5ff', endColor = '#002266') {
        electric.emit({
            position,
            velocity: randomSpread(0.35),
            color,
            endColor,
            life: 0.1 + Math.random() * 0.08
        });
    }

    function update(dt, cauldron) {
        if (Math.random() < 0.6) {
            emitElectric(abovePile(BLUE_CRYSTAL));
        }

        if (Math.random() < 0.7) {
            crystalFire.emit({
                position: abovePile(RED_CRYSTAL),
                velocity: new THREE.Vector3(0, 0.3, 0),
                color: '#ff5500',
                endColor: '#220000',
                life: 0.2 + Math.random() * 0.2
            });
        }

        if (cauldron.hasBlueCrystal && Math.random() < 0.9) {
            emitElectric(randomSpread(LIQUID_RADIUS * 1.5).setY(LIQUID_Y + Math.random() * 0.4));
        }

        if (Math.random() < 0.5) {
            SKULL_EYES.forEach((eye) => skullFire.emit({
                position: eye,
                velocity: new THREE.Vector3(0, 0.06, 0),
                color: SKULL_EYE_COLOR,
                life: 0.3 + Math.random() * 0.15
            }));
        }

        vapor.emit({
            position: randomSpread(LIQUID_RADIUS * 1.5).setY(LIQUID_Y),
            velocity: new THREE.Vector3(0, 0.25, 0),
            color: cauldron.liquidColor,
            life: 2 + Math.random()
        });

        [fire, vapor, spores, sparks, skullFire, electric, crystalFire].forEach((system) => system.update(dt));
    }

    return { fire, vapor, spores, sparks, skullFire, electric, crystalFire, emitElectric, update };
}
