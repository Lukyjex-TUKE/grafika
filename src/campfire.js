import * as THREE from 'three';
import { loadModel, centerModel, throwObject } from './utils.js';
import { FLOOR_Y, INITIAL_LOGS, LOG_BURN_INTERVAL, LOG_PILE_POS, LOG_SCALE, MAX_LOGS } from './constants.js';

export function createCampfire(scene) {
    const logs = [];
    let logModel = null;
    let activeLogs = INITIAL_LOGS;
    let burnTimer = 0;
    const counter = document.getElementById('log-count');

    const fireLight = new THREE.PointLight('#ff7b00', 5, 10);
    fireLight.position.set(0, 0.28, 0);
    scene.add(fireLight);

    function showLogs() {
        counter.textContent = activeLogs;
        logs.forEach((log, i) => (log.visible = i < activeLogs));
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
        if (activeLogs >= MAX_LOGS) return;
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

        const fireRatio = activeLogs / MAX_LOGS;
        fireLight.intensity = (1.5 + 4.6 * fireRatio) * (1 + Math.sin(time * 9) * 0.1);
        if (activeLogs === 0) fireLight.intensity = 0;

        const count = Math.ceil(6 * fireRatio);
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * 0.3;
            fireParticles.emit({
                position: new THREE.Vector3(Math.cos(angle) * distance, FLOOR_Y + 0.05, Math.sin(angle) * distance),
                velocity: new THREE.Vector3(Math.cos(angle) * 0.1, 0.22 + 0.28 * fireRatio, Math.sin(angle) * 0.1),
                color: '#ff2a00',
                endColor: '#ff9900',
                life: 0.5 + 0.3 * fireRatio + Math.random() * 0.3
            });
        }

        return fireRatio;
    }

    function reset() {
        activeLogs = INITIAL_LOGS;
        burnTimer = 0;
        showLogs();
    }

    return { addLog, update, reset };
}
