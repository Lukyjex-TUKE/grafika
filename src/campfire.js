import * as THREE from 'three';
import { loadModel, centerModel, throwObject } from './utils.js';
import { FLOOR_Y, HIGH_FIRE_LOGS, INITIAL_LOGS, LOG_BURN_INTERVAL, LOG_PILE_POS, LOG_SCALE, MAX_LOGS } from './constants.js';

export function createCampfire(scene, onStageChange) {
    const logs = [];
    let logModel = null;
    let activeLogs = INITIAL_LOGS;
    let burnTimer = 0;
    const counter = document.getElementById('log-count');

    const fireLight = new THREE.PointLight('#ff7b00', 5, 10);
    fireLight.position.set(0, 0.28, 0);
    scene.add(fireLight);

    function getFireStage() {
        if (activeLogs === 0) return 0;
        return activeLogs < HIGH_FIRE_LOGS ? 1 : 2;
    }

    function showLogs() {
        counter.textContent = activeLogs;
        logs.forEach((log, i) => (log.visible = i < activeLogs));
        if (onStageChange) onStageChange(getFireStage());
    }

    loadModel('/wood_log.glb', (model) => {
        logModel = centerModel(model).group;
        logModel.scale.setScalar(LOG_SCALE);

        for (let i = 0; i < MAX_LOGS; i++) {
            const onTop = i >= 6;
            const angle = onTop ? ((i - 6) / 3) * Math.PI * 2 + 0.5 : (i / 6) * Math.PI * 2;
            const distance = onTop ? 0.19 : 0.26;

            const log = logModel.clone();
            log.position.set(Math.cos(angle) * distance, FLOOR_Y + (onTop ? 0.133 : 0.078), Math.sin(angle) * distance);
            log.rotation.set(0, Math.PI / 2 - angle, onTop ? 0.18 : 0);
            scene.add(log);
            logs.push(log);
        }
        showLogs();
    });

    function addLog() {
        if (activeLogs >= MAX_LOGS || !logModel) return;
        activeLogs++;
        showLogs();

        const log = logModel.clone();
        log.position.set(LOG_PILE_POS.x, LOG_PILE_POS.y + 0.28, LOG_PILE_POS.z);
        scene.add(log);
        throwObject(log, new THREE.Vector3(0, FLOOR_Y + 0.08, 0), 0.4, 0.42, () => scene.remove(log));
    }

    function update(dt, time, fireParticles) {
        if (activeLogs > 0) burnTimer += dt;
        if (burnTimer >= LOG_BURN_INTERVAL) {
            burnTimer = 0;
            activeLogs--;
            showLogs();
        }

        const stage = getFireStage();
        const fireRatio = activeLogs / MAX_LOGS;
        const flicker = 1 + Math.sin(time * (stage === 2 ? 12 : 8)) * 0.1;

        if (stage === 0) {
            fireLight.intensity = 0;
        } else if (stage === 1) {
            fireLight.intensity = (1.4 + 2.4 * fireRatio) * flicker;
        } else {
            fireLight.intensity = (3.4 + 4.4 * fireRatio) * flicker;
        }

        const count = stage === 0 ? 0 : stage === 1 ? Math.ceil(4 * fireRatio) : Math.ceil(9 * fireRatio);
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * (stage === 2 ? 0.34 : 0.26);
            fireParticles.emit({
                position: new THREE.Vector3(Math.cos(angle) * distance, FLOOR_Y + 0.05, Math.sin(angle) * distance),
                velocity: new THREE.Vector3(
                    Math.cos(angle) * 0.1,
                    stage === 2 ? 0.36 + 0.34 * fireRatio : 0.18 + 0.18 * fireRatio,
                    Math.sin(angle) * 0.1
                ),
                color: stage === 2 ? '#ff2200' : '#ff4400',
                endColor: stage === 2 ? '#ffee44' : '#ff9900',
                life: (stage === 2 ? 0.65 : 0.45) + 0.3 * fireRatio + Math.random() * 0.3
            });
        }

        return fireRatio;
    }

    function reset() {
        activeLogs = INITIAL_LOGS;
        burnTimer = 0;
        showLogs();
    }

    showLogs();
    return { addLog, getFireStage, update, reset };
}
