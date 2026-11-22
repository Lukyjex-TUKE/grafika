import * as THREE from 'three';
import gsap from 'gsap';
import {
    FLOOR_Y,
    INITIAL_LOGS,
    LOG_BURN_INTERVAL,
    LOG_PILE_POS,
    LOG_SCALE,
    MAX_LOGS,
    PILE_CONFIGS
} from './constants.js';

export function createCampfire(scene, gltfLoader, pilesController) {
    let activeLogs = INITIAL_LOGS;
    let logBurnTimer = 0;
    let logTemplate = null;
    const campfireLogs = [];
    const logCountEl = document.getElementById('log-count');

    function updateLogDisplay() {
        if (logCountEl) {
            logCountEl.textContent = String(activeLogs);
        }
        for (let i = 0; i < campfireLogs.length; i++) {
            campfireLogs[i].visible = i < activeLogs;
        }
    }

    gltfLoader.load(
        '/wood_log.glb',
        (gltf) => {
            const baseLog = gltf.scene;

            const box = new THREE.Box3().setFromObject(baseLog);
            const center = box.getCenter(new THREE.Vector3());

            baseLog.position.x -= center.x;
            baseLog.position.y -= center.y;
            baseLog.position.z -= center.z;

            baseLog.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            const logPivot = new THREE.Group();
            logPivot.add(baseLog);
            logPivot.scale.setScalar(LOG_SCALE);
            logTemplate = logPivot;

            const campfireGroup = new THREE.Group();
            campfireGroup.position.set(0, FLOOR_Y + 0.078, 0);

            for (let i = 0; i < MAX_LOGS; i++) {
                const logClone = logPivot.clone();
                if (i < 6) {
                    const angle = (i / 6) * Math.PI * 2;
                    const distance = 0.26;
                    logClone.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
                    logClone.rotation.y = -angle + Math.PI / 2;
                } else {
                    const topIndex = i - 6;
                    const angle = (topIndex / 3) * Math.PI * 2 + 0.5;
                    const distance = 0.19;
                    logClone.position.set(Math.cos(angle) * distance, 0.055, Math.sin(angle) * distance);
                    logClone.rotation.y = -angle + Math.PI / 2;
                    logClone.rotation.z = 0.18;
                }
                campfireLogs.push(logClone);
                campfireGroup.add(logClone);
            }

            scene.add(campfireGroup);
            updateLogDisplay();

            const logPileGroup = new THREE.Group();
            logPileGroup.position.copy(LOG_PILE_POS);
            logPileGroup.rotation.y = -0.45;

            const pileLayout = [
                { pos: [-0.14, 0.06,  0.00], rot: [0, 0.05, 0] },
                { pos: [ 0.00, 0.06,  0.02], rot: [0, -0.04, 0] },
                { pos: [ 0.14, 0.06, -0.01], rot: [0, 0.08, 0] },
                { pos: [-0.07, 0.16,  0.00], rot: [0, -0.06, 0] },
                { pos: [ 0.07, 0.16,  0.01], rot: [0, 0.03, 0] },
                { pos: [ 0.00, 0.26,  0.00], rot: [0, 0.02, 0] }
            ];

            pileLayout.forEach((slot) => {
                const pileLog = logPivot.clone();
                pileLog.position.set(...slot.pos);
                pileLog.rotation.set(...slot.rot);
                pileLog.traverse((child) => {
                    if (child.isMesh) {
                        child.userData = { isLogPile: true };
                        pilesController.interactableObjects.push(child);
                    }
                });
                logPileGroup.add(pileLog);
            });

            scene.add(logPileGroup);
            pilesController.registerLogPile(LOG_PILE_POS, '#ff7b00');
        },
        undefined,
        (error) => {
            console.error('Chyba pri načítaní wood_log.glb:', error);
        }
    );

    function addLogToFire() {
        if (activeLogs >= MAX_LOGS) return;

        activeLogs++;
        updateLogDisplay();

        if (!logTemplate) return;
        const tossedLog = logTemplate.clone();
        tossedLog.position.copy(LOG_PILE_POS).add(new THREE.Vector3(0, 0.28, 0));
        scene.add(tossedLog);

        const tl = gsap.timeline({
            onComplete: () => scene.remove(tossedLog)
        });
        tl.to(tossedLog.position, {
            duration: 0.42,
            x: 0,
            z: 0,
            ease: 'power1.inOut'
        }, 0);
        tl.to(tossedLog.position, {
            duration: 0.21,
            y: FLOOR_Y + 0.48,
            ease: 'sine.out'
        }, 0);
        tl.to(tossedLog.position, {
            duration: 0.21,
            y: FLOOR_Y + 0.08,
            ease: 'power2.in'
        }, 0.21);
        tl.to(tossedLog.rotation, {
            duration: 0.42,
            x: '+=2.2',
            y: '+=2.8',
            ease: 'none'
        }, 0);
    }

    function update(deltaTime, elapsedTime, fireLight, fireParticles) {
        if (activeLogs > 0) {
            logBurnTimer += deltaTime;
            if (logBurnTimer >= LOG_BURN_INTERVAL) {
                logBurnTimer -= LOG_BURN_INTERVAL;
                activeLogs = Math.max(0, activeLogs - 1);
                updateLogDisplay();
            }
        } else {
            logBurnTimer = 0;
        }

        const fireRatio = activeLogs / MAX_LOGS;

        const flicker = 1.0 + Math.sin(elapsedTime * 8.5) * 0.11 + Math.cos(elapsedTime * 19.0) * 0.05;
        fireLight.intensity = activeLogs === 0 ? 0 : (1.5 + 4.6 * fireRatio) * flicker;

        const emitCount = activeLogs === 0 ? 0 : Math.max(1, Math.round(6 * fireRatio));
        for (let f = 0; f < emitCount; f++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * (0.22 + 0.10 * fireRatio);
            const radialSpeed = 0.06 + 0.073 * fireRatio;
            fireParticles.emit(1, {
                position: new THREE.Vector3(
                    Math.cos(angle) * dist,
                    FLOOR_Y + 0.05,
                    Math.sin(angle) * dist
                ),
                velocity: new THREE.Vector3(
                    Math.cos(angle) * radialSpeed,
                    0.22 + 0.28 * fireRatio,
                    Math.sin(angle) * radialSpeed
                ),
                color: new THREE.Color('#ff2a00'),
                targetColor: new THREE.Color('#ff9900'),
                maxLife: 0.48 + 0.33 * fireRatio + Math.random() * 0.3,
                size: 3.0 + 2.7 * fireRatio + Math.random() * 3.0
            });
        }

        return { activeLogs, fireRatio };
    }

    function reset() {
        activeLogs = INITIAL_LOGS;
        logBurnTimer = 0;
        updateLogDisplay();
    }

    return {
        logPileIndex: PILE_CONFIGS.length,
        addLogToFire,
        update,
        reset
    };
}
