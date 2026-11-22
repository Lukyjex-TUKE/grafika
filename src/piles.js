import * as THREE from 'three';
import gsap from 'gsap';
import {
    FLOOR_Y,
    ITEM_HEIGHT,
    LIQUID_Y,
    PILE_CONFIGS,
    SKULL_EYES
} from './constants.js';

function normalizeModel(gltfScene, targetHeight = ITEM_HEIGHT) {
    gltfScene.position.set(0, 0, 0);
    gltfScene.scale.set(1, 1, 1);

    const box = new THREE.Box3().setFromObject(gltfScene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    gltfScene.position.x = -center.x;
    gltfScene.position.y = -center.y;
    gltfScene.position.z = -center.z;

    const pivotGroup = new THREE.Group();
    pivotGroup.add(gltfScene);

    const scale = targetHeight / size.y;
    pivotGroup.scale.set(scale, scale, scale);

    return pivotGroup;
}

export function createPiles(scene, gltfLoader, { onReaction, onAddLog }) {
    const interactableObjects = [];
    const piles = [];
    let selectedPileIndex = 0;
    let skullEyePositions = null;

    const selectorRingGeo = new THREE.TorusGeometry(0.42, 0.018, 16, 32);
    const selectorRingMat = new THREE.MeshBasicMaterial({ color: '#00ffaa' });
    const selectorRing = new THREE.Mesh(selectorRingGeo, selectorRingMat);
    selectorRing.rotation.x = Math.PI / 2;
    selectorRing.position.y = FLOOR_Y + 0.01;
    scene.add(selectorRing);

    const selectorArrowGeo = new THREE.ConeGeometry(0.08, 0.20, 4);
    const selectorArrowMat = new THREE.MeshBasicMaterial({ color: '#00ffaa' });
    const selectorArrow = new THREE.Mesh(selectorArrowGeo, selectorArrowMat);
    selectorArrow.rotation.x = Math.PI;
    scene.add(selectorArrow);

    function updateSelection() {
        if (!piles[selectedPileIndex]) return;

        const current = piles[selectedPileIndex];
        const targetColor = new THREE.Color(current.color);

        selectorRingMat.color.copy(targetColor);
        selectorArrowMat.color.copy(targetColor);

        gsap.to(selectorRing.position, {
            x: current.basePos.x,
            z: current.basePos.z,
            duration: 0.25,
            ease: 'power2.out'
        });

        gsap.to(selectorArrow.position, {
            x: current.basePos.x,
            z: current.basePos.z,
            duration: 0.25,
            ease: 'power2.out'
        });
    }

    function createPileFromModel(basePos, normalizedModel, type, color, pileIndex) {
        const group = new THREE.Group();
        group.position.copy(basePos);

        const spawnPos = basePos.clone().add(new THREE.Vector3(0, 0.65, 0));

        const createProjectile = () => {
            const clone = normalizedModel.clone();
            clone.userData = { type, color };
            return clone;
        };

        const offsets = [
            { pos: new THREE.Vector3(-0.16, 0.19,  0.10) },
            { pos: new THREE.Vector3( 0.16, 0.19,  0.10) },
            { pos: new THREE.Vector3( 0.00, 0.19, -0.16) },
            { pos: new THREE.Vector3( 0.00, 0.44,  0.00) }
        ];

        offsets.forEach((offset, idx) => {
            const piece = normalizedModel.clone();
            piece.position.copy(offset.pos);

            piece.rotation.y = Math.random() * Math.PI * 2;
            piece.rotation.x = (Math.random() - 0.5) * 0.15;
            piece.rotation.z = (Math.random() - 0.5) * 0.15;

            piece.traverse((child) => {
                if (child.isMesh) {
                    child.userData = { isPile: true, type, color, spawnPos, createProjectile, pileIndex };
                    interactableObjects.push(child);
                }
            });
            group.add(piece);

            if (type === 'skull' && idx === offsets.length - 1) {
                const leftEye = new THREE.Vector3(-SKULL_EYES.spacing, SKULL_EYES.offsetY, SKULL_EYES.forward)
                    .applyQuaternion(piece.quaternion)
                    .add(piece.position)
                    .add(group.position);
                const rightEye = new THREE.Vector3(SKULL_EYES.spacing, SKULL_EYES.offsetY, SKULL_EYES.forward)
                    .applyQuaternion(piece.quaternion)
                    .add(piece.position)
                    .add(group.position);
                skullEyePositions = { left: leftEye, right: rightEye };
            }
        });

        scene.add(group);
        piles[pileIndex] = { basePos, spawnPos, createProjectile, color };

        if (pileIndex === selectedPileIndex) updateSelection();
    }

    PILE_CONFIGS.forEach((config, index) => {
        gltfLoader.load(
            config.file,
            (gltf) => {
                gltf.scene.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                const normalizedModel = normalizeModel(gltf.scene, ITEM_HEIGHT);
                createPileFromModel(config.pos, normalizedModel, config.type, config.color, index);
            },
            undefined,
            (err) => console.error(`Chyba pri načítaní ${config.file}:`, err)
        );
    });

    function throwItemIntoCauldron(item) {
        const tl = gsap.timeline();

        tl.to(item.position, {
            duration: 0.9,
            x: 0,
            z: 0,
            ease: 'power1.inOut'
        }, 0);

        tl.to(item.position, {
            duration: 0.45,
            y: LIQUID_Y + 0.85,
            ease: 'sine.out'
        }, 0);

        tl.to(item.position, {
            duration: 0.45,
            y: LIQUID_Y,
            ease: 'power2.in',
            onComplete: () => {
                scene.remove(item);
                onReaction(item.userData.color, item.userData.type);
            }
        }, 0.45);

        tl.to(item.rotation, {
            duration: 0.9,
            x: '+=3.5',
            y: '+=3.5',
            ease: 'none'
        }, 0);
    }

    function spawnAndThrow(pileIndex = selectedPileIndex) {
        const pile = piles[pileIndex];
        if (!pile) return;
        if (pile.isLogPile) {
            onAddLog();
            return;
        }
        const projectile = pile.createProjectile();
        projectile.position.copy(pile.spawnPos);
        scene.add(projectile);
        throwItemIntoCauldron(projectile);
    }

    function selectPrevious() {
        if (piles.length === 0) return;
        selectedPileIndex = (selectedPileIndex - 1 + piles.length) % piles.length;
        updateSelection();
    }

    function selectNext() {
        if (piles.length === 0) return;
        selectedPileIndex = (selectedPileIndex + 1) % piles.length;
        updateSelection();
    }

    function selectPile(index) {
        selectedPileIndex = index;
        updateSelection();
    }

    function registerLogPile(basePos, color = '#ff7b00') {
        const logPileIndex = PILE_CONFIGS.length;
        piles[logPileIndex] = {
            basePos,
            color,
            isLogPile: true
        };
        if (logPileIndex === selectedPileIndex) updateSelection();
        return logPileIndex;
    }

    function updateSelectorAnimation(elapsedTime) {
        if (selectorArrow) {
            selectorArrow.rotation.y = elapsedTime * 3.0;
            selectorArrow.position.y = 0.88 + Math.sin(elapsedTime * 6.0) * 0.04;
        }
    }

    updateSelection();

    return {
        interactableObjects,
        get skullEyePositions() {
            return skullEyePositions;
        },
        get pileCount() {
            return piles.length;
        },
        selectPrevious,
        selectNext,
        selectPile,
        spawnAndThrow,
        registerLogPile,
        updateSelectorAnimation
    };
}
