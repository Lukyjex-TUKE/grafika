import * as THREE from 'three';
import { throwObject } from './utils.js';
import { FLOAT_RADIUS, FLOAT_Y, GRAVITY, LIQUID_Y, MAX_FLOATING } from './constants.js';

export const RECIPES = [
    { ingredients: ['emerald', 'mushroom'],          fire: 1, name: 'Toxic Spore Cloud', color: '#66ff00', effect: 'toxic' },
    { ingredients: ['mushroom', 'sapphire'],         fire: 1, name: 'Frostbite Mist',    color: '#88ffff', effect: 'frost' },
    { ingredients: ['ruby', 'skull'],                fire: 1, name: 'Phantom Flame',     color: '#cc0055', effect: 'phantom' },
    { ingredients: ['emerald', 'mushroom', 'skull'], fire: 1, name: 'Necrotic Blight',   color: '#33ff88', effect: 'blight' },
    { ingredients: ['mushroom', 'ruby'],             fire: 2, name: 'Solar Flare',       color: '#ff8800', effect: 'solar' },
    { ingredients: ['ruby', 'sapphire'],             fire: 2, name: 'Plasma Storm',      color: '#ff00cc', effect: 'plasma' },
    { ingredients: ['emerald', 'ruby', 'sapphire'],  fire: 2, name: 'Prismatic Nova',    color: '#ffffff', effect: 'prismatic' },
    { ingredients: ['ruby', 'sapphire', 'skull'],    fire: 2, name: 'Astral Tempest',    color: '#4411ff', effect: 'astral' }
];

function blendColor(configs) {
    const mixed = new THREE.Color(0, 0, 0);
    configs.forEach((c) => mixed.add(new THREE.Color(c.color)));
    mixed.multiplyScalar(1 / configs.length);
    return '#' + mixed.getHexString();
}

function resolveRecipe(configs, fireStage) {
    if (configs.length === 1) {
        return { name: '', color: configs[0].color, effect: configs[0].type, single: true };
    }

    const key = configs.map((c) => c.type).sort().join('+');
    const match = RECIPES.find((r) => r.ingredients.slice().sort().join('+') === key);
    if (match) {
        if (fireStage === match.fire) return match;
        const name = fireStage === 0 ? 'No Fire' : fireStage < match.fire ? 'Fire Too Low' : 'Fire Too High';
        return { name, color: blendColor(configs), effect: 'unstable' };
    }

    return { name: 'Unstable Mix', color: blendColor(configs), effect: 'unstable' };
}

export function createCrafting(scene, { getFireStage, onCraft }) {
    const incoming = [];
    const floating = [];
    const falling = [];
    let pendingDrop = false;

    function addItem(mesh, config) {
        if (incoming.length + floating.length >= MAX_FLOATING) return;

        scene.add(mesh);
        const entry = { mesh, config };
        incoming.push(entry);

        throwObject(mesh, new THREE.Vector3(0, FLOAT_Y, 0), 0.65, 0.45, () => {
            const index = incoming.indexOf(entry);
            if (index === -1) return;
            incoming.splice(index, 1);
            floating.push(entry);
            if (pendingDrop && incoming.length === 0) drop();
        });
    }

    function drop() {
        if (floating.length === 0 && incoming.length === 0) return;
        if (incoming.length > 0) {
            pendingDrop = true;
            return;
        }

        pendingDrop = false;
        falling.push({
            items: floating.map((entry) => ({ ...entry, vy: 0 })),
            configs: floating.map((entry) => entry.config)
        });
        floating.length = 0;
    }

    function update(dt, time) {
        const count = floating.length;
        const radius = count > 1 ? FLOAT_RADIUS : 0;

        floating.forEach((entry, i) => {
            const angle = time * 0.9 + (i / count) * Math.PI * 2;
            const target = new THREE.Vector3(
                Math.cos(angle) * radius,
                FLOAT_Y + Math.sin(time * 2.8 + i * 1.5) * 0.07,
                Math.sin(angle) * radius
            );
            entry.mesh.position.lerp(target, Math.min(1, dt * 8));
            entry.mesh.rotation.y += dt * 1.4;
            entry.mesh.rotation.x = THREE.MathUtils.lerp(entry.mesh.rotation.x, 0, Math.min(1, dt * 6));
        });

        for (let b = falling.length - 1; b >= 0; b--) {
            const batch = falling[b];
            for (let i = batch.items.length - 1; i >= 0; i--) {
                const item = batch.items[i];
                item.vy += GRAVITY * dt;
                item.mesh.position.y += item.vy * dt;
                item.mesh.position.x = THREE.MathUtils.lerp(item.mesh.position.x, 0, Math.min(1, dt * 2));
                item.mesh.position.z = THREE.MathUtils.lerp(item.mesh.position.z, 0, Math.min(1, dt * 2));
                item.mesh.rotation.x += dt * 4;
                item.mesh.rotation.z += dt * 3;
                if (item.mesh.position.y <= LIQUID_Y) {
                    scene.remove(item.mesh);
                    batch.items.splice(i, 1);
                }
            }
            if (batch.items.length === 0) {
                falling.splice(b, 1);
                onCraft(resolveRecipe(batch.configs, getFireStage()));
            }
        }
    }

    function reset() {
        pendingDrop = false;
        incoming.forEach((entry) => scene.remove(entry.mesh));
        floating.forEach((entry) => scene.remove(entry.mesh));
        falling.forEach((batch) => batch.items.forEach((item) => scene.remove(item.mesh)));
        incoming.length = 0;
        floating.length = 0;
        falling.length = 0;
    }

    return { addItem, drop, update, reset };
}
