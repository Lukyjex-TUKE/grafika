import * as THREE from 'three';
import { loadModel, centerModel, throwObject } from './utils.js';
import { ITEM_HEIGHT, LIQUID_Y, PILE_CONFIGS } from './constants.js';

export function createPiles(scene, { onReaction, onAddLog }) {
    const models = [];

    const piles = {
        selected: 0,
        clickable: [],
        select,
        throwItem,
        update
    };

    const selectorMaterial = new THREE.MeshBasicMaterial();
    const selector = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 8, 32), selectorMaterial);
    selector.rotation.x = Math.PI / 2;
    selector.position.copy(PILE_CONFIGS[0].pos);
    selector.position.y = 0.03;
    scene.add(selector);

    const targetPos = selector.position.clone();

    PILE_CONFIGS.forEach((config, index) => {
        loadModel(config.file, (model) => {
            const { group, size } = centerModel(model);
            const scale = config.scale || ITEM_HEIGHT / size.y;
            group.scale.setScalar(scale);
            const height = size.y * scale;
            models[index] = group;

            const offsets = [[-0.16, 0, 0.1], [0.16, 0, 0.1], [0, 0, -0.16], [0, height * 0.66, 0]];
            offsets.forEach(([x, y, z], i) => {
                const piece = group.clone();
                piece.position.set(config.pos.x + x, config.pos.y + y + height / 2, config.pos.z + z);
                if (i < 3) piece.rotation.y = Math.random() * Math.PI * 2;
                piece.traverse((child) => {
                    if (child.isMesh) {
                        child.userData.pileIndex = index;
                        piles.clickable.push(child);
                    }
                });
                scene.add(piece);
            });
        });
    });

    function select(index) {
        piles.selected = (index + PILE_CONFIGS.length) % PILE_CONFIGS.length;
        const config = PILE_CONFIGS[piles.selected];
        selectorMaterial.color.set(config.color);
        targetPos.set(config.pos.x, selector.position.y, config.pos.z);
    }

    function update(dt) {
        selector.position.lerp(targetPos, Math.min(1, dt * 12));
    }

    function throwItem(index) {
        const config = PILE_CONFIGS[index];
        if (config.type === 'log') {
            onAddLog();
            return;
        }
        if (!models[index]) return;

        const item = models[index].clone();
        item.position.set(config.pos.x, config.pos.y + 0.65, config.pos.z);
        scene.add(item);
        throwObject(item, new THREE.Vector3(0, LIQUID_Y, 0), 0.85, 0.9, () => {
            scene.remove(item);
            onReaction(config.color, config.type);
        });
    }

    select(0);
    return piles;
}
