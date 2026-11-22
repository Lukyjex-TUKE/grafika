import * as THREE from 'three';
import { ParticleSystem } from './ParticleSystem.js';
import { LIQUID_RADIUS, LIQUID_Y, PILE_CONFIGS, SKULL_EYE_COLOR } from './constants.js';

const BLUE_CRYSTAL_POS = PILE_CONFIGS[3].pos;
const RED_CRYSTAL_POS = PILE_CONFIGS[2].pos;

export function createParticleSystems(scene, cauldronProfile) {
    const fireUpdateFunction = (particle, dt) => {
        particle.velocity.y += 0.75 * dt;
        particle.position.x += Math.sin(particle.life * 10 + particle.seed * 100) * 0.005;
        particle.position.z += Math.cos(particle.life * 10 + particle.seed * 100) * 0.005;

        const cauldronR = cauldronProfile.getRadiusAtY(particle.position.y);
        if (cauldronR > 0.03) {
            const r = Math.hypot(particle.position.x, particle.position.z);
            const targetR = cauldronR + 0.045 + particle.seed * 0.06;
            if (r < targetR) {
                const angle = r > 0.001
                    ? Math.atan2(particle.position.z, particle.position.x)
                    : particle.seed * Math.PI * 2;
                particle.position.x = Math.cos(angle) * targetR;
                particle.position.z = Math.sin(angle) * targetR;
                particle.velocity.x += Math.cos(angle) * 0.35 * dt;
                particle.velocity.z += Math.sin(angle) * 0.35 * dt;
            }
        }
    };
    const fireParticles = new ParticleSystem(scene, fireUpdateFunction);

    const vaporUpdateFunction = (particle, dt) => {
        particle.position.x += Math.sin(particle.life * 2 + particle.seed * Math.PI * 2) * 0.006;
        particle.position.z += Math.cos(particle.life * 2 + particle.seed * Math.PI * 2) * 0.006;
    };
    const vaporParticles = new ParticleSystem(scene, vaporUpdateFunction);

    const sporeUpdateFunction = (particle, dt) => {
        particle.velocity.y -= 0.3 * dt;
        particle.position.x += Math.sin(particle.life * 4 + particle.seed * 10) * 0.008;
        particle.position.z += Math.cos(particle.life * 4 + particle.seed * 10) * 0.008;
    };
    const sporeParticles = new ParticleSystem(scene, sporeUpdateFunction, 1000);

    const sparkUpdateFunction = (particle, dt) => {
        particle.velocity.y -= 3.6 * dt;
    };
    const sparkParticles = new ParticleSystem(scene, sparkUpdateFunction, 1000);

    const skullFireUpdateFunction = (particle, dt) => {
        particle.velocity.y += 0.28 * dt;
        particle.position.x += Math.sin(particle.life * 14 + particle.seed * 30) * 0.002;
        particle.position.z += Math.cos(particle.life * 14 + particle.seed * 30) * 0.002;
    };
    const skullFireParticles = new ParticleSystem(scene, skullFireUpdateFunction, 300);

    const electricUpdateFunction = (particle, dt) => {
        particle.position.x += (Math.random() - 0.5) * 0.04;
        particle.position.y += (Math.random() - 0.5) * 0.04;
        particle.position.z += (Math.random() - 0.5) * 0.04;
    };
    const electricParticles = new ParticleSystem(scene, electricUpdateFunction, 150);

    function emitElectricSparks(sparkX, sparkY, sparkZ, count = 2, sizeBase = 2.5) {
        for (let i = 0; i < count; i++) {
            electricParticles.emit(1, {
                position: new THREE.Vector3(
                    sparkX + (Math.random() - 0.5) * 0.04,
                    sparkY + (Math.random() - 0.5) * 0.04,
                    sparkZ + (Math.random() - 0.5) * 0.04
                ),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.35,
                    (Math.random() - 0.5) * 0.35,
                    (Math.random() - 0.5) * 0.35
                ),
                color: new THREE.Color('#88e5ff'),
                targetColor: new THREE.Color('#002266'),
                maxLife: 0.1 + Math.random() * 0.08,
                size: sizeBase + Math.random() * 1.5
            });
        }
    }

    const redCrystalFireUpdateFunction = (particle, dt) => {
        particle.velocity.y += 0.45 * dt;
        particle.position.x += Math.sin(particle.life * 16 + particle.seed * 30) * 0.0025;
        particle.position.z += Math.cos(particle.life * 16 + particle.seed * 30) * 0.0025;
    };
    const redCrystalFireParticles = new ParticleSystem(scene, redCrystalFireUpdateFunction, 150);

    function emitRedCrystalFire(fireX, fireY, fireZ, count = 2, sizeBase = 2.6) {
        for (let i = 0; i < count; i++) {
            redCrystalFireParticles.emit(1, {
                position: new THREE.Vector3(
                    fireX + (Math.random() - 0.5) * 0.04,
                    fireY + (Math.random() - 0.5) * 0.04,
                    fireZ + (Math.random() - 0.5) * 0.04
                ),
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.15,
                    0.18 + Math.random() * 0.22,
                    (Math.random() - 0.5) * 0.15
                ),
                color: new THREE.Color('#ff5500'),
                targetColor: new THREE.Color('#220000'),
                maxLife: 0.22 + Math.random() * 0.18,
                size: sizeBase + Math.random() * 1.6
            });
        }
    }

    function updateAmbient(deltaTime, { hasBlueCrystalInCauldron, skullEyePositions, liquidColor }) {
        if (Math.random() < 0.3) {
            const sparkY = BLUE_CRYSTAL_POS.y + 0.12 + Math.random() * 0.52;
            const sparkX = BLUE_CRYSTAL_POS.x + (Math.random() - 0.5) * 0.55;
            const sparkZ = BLUE_CRYSTAL_POS.z + (Math.random() - 0.5) * 0.55;
            emitElectricSparks(sparkX, sparkY, sparkZ, 2);
        }

        if (Math.random() < 0.35) {
            const fireY = RED_CRYSTAL_POS.y + 0.12 + Math.random() * 0.52;
            const fireX = RED_CRYSTAL_POS.x + (Math.random() - 0.5) * 0.55;
            const fireZ = RED_CRYSTAL_POS.z + (Math.random() - 0.5) * 0.55;
            emitRedCrystalFire(fireX, fireY, fireZ, 2);
        }

        if (hasBlueCrystalInCauldron && Math.random() < 0.45) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.sqrt(Math.random()) * (LIQUID_RADIUS * 1.12);
            const sparkX = Math.cos(angle) * radius;
            const sparkZ = Math.sin(angle) * radius;
            const sparkY = LIQUID_Y - 0.08 + Math.random() * 0.48;
            emitElectricSparks(sparkX, sparkY, sparkZ, 2, 3.0);
        }

        if (skullEyePositions && Math.random() < 0.5) {
            skullFireParticles.emit(1, {
                position: skullEyePositions.left.clone(),
                velocity: new THREE.Vector3(0, 0.06, 0),
                color: new THREE.Color(SKULL_EYE_COLOR),
                targetColor: new THREE.Color('#000000'),
                maxLife: 0.30 + Math.random() * 0.15,
                size: 1.6 + Math.random() * 0.8
            });

            skullFireParticles.emit(1, {
                position: skullEyePositions.right.clone(),
                velocity: new THREE.Vector3(0, 0.06, 0),
                color: new THREE.Color(SKULL_EYE_COLOR),
                targetColor: new THREE.Color('#000000'),
                maxLife: 0.30 + Math.random() * 0.15,
                size: 1.6 + Math.random() * 0.8
            });
        }

        vaporParticles.emit(1, {
            position: new THREE.Vector3(
                (Math.random() - 0.5) * (LIQUID_RADIUS * 1.5),
                LIQUID_Y,
                (Math.random() - 0.5) * (LIQUID_RADIUS * 1.5)
            ),
            velocity: new THREE.Vector3(0, 0.25, 0),
            color: liquidColor.clone(),
            targetColor: new THREE.Color('#000000'),
            maxLife: 2.0 + Math.random(),
            size: 3.5 + Math.random() * 2.0
        });
    }

    function updateAll(deltaTime) {
        fireParticles.update(deltaTime);
        vaporParticles.update(deltaTime);
        sporeParticles.update(deltaTime);
        sparkParticles.update(deltaTime);
        skullFireParticles.update(deltaTime);
        electricParticles.update(deltaTime);
        redCrystalFireParticles.update(deltaTime);
    }

    return {
        fireParticles,
        vaporParticles,
        sporeParticles,
        sparkParticles,
        updateAmbient,
        updateAll
    };
}
