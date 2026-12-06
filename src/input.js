import * as THREE from 'three';

export function setupInput(camera, piles, { onDrop, onReset }) {
    window.addEventListener('keydown', (event) => {
        if (event.code === 'KeyA') piles.select(piles.selected + 1);
        if (event.code === 'KeyD') piles.select(piles.selected - 1);
        if (event.code === 'Space') {
            event.preventDefault();
            piles.throwItem(piles.selected);
        }
        if (event.code === 'Enter' || event.code === 'NumpadEnter') {
            event.preventDefault();
            onDrop();
        }
    });

    const raycaster = new THREE.Raycaster();
    window.addEventListener('click', (event) => {
        if (event.target.tagName !== 'CANVAS') return;
        const mouse = new THREE.Vector2(
            (event.clientX / window.innerWidth) * 2 - 1,
            -(event.clientY / window.innerHeight) * 2 + 1
        );
        raycaster.setFromCamera(mouse, camera);
        const hit = raycaster.intersectObjects(piles.clickable)[0];
        if (hit) {
            piles.select(hit.object.userData.pileIndex);
            piles.throwItem(hit.object.userData.pileIndex);
        }
    });

    document.getElementById('reset-btn').addEventListener('click', (event) => {
        event.target.blur();
        onReset();
    });
}
