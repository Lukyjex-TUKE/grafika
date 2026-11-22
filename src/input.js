import * as THREE from 'three';

export function setupInput(camera, pilesController, { onAddLog, onReset }) {
    window.addEventListener('keydown', (event) => {
        if (pilesController.pileCount === 0) return;
        if (event.code === 'ArrowRight' || event.code === 'KeyD') {
            pilesController.selectPrevious();
        } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
            pilesController.selectNext();
        } else if (event.code === 'Space') {
            event.preventDefault();
            pilesController.spawnAndThrow();
        }
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    window.addEventListener('click', (event) => {
        if (event.target.tagName !== 'CANVAS') return;
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(pilesController.interactableObjects);

        if (intersects.length > 0) {
            const clickedPiece = intersects[0].object;
            if (clickedPiece.userData.isLogPile) {
                onAddLog();
            } else if (clickedPiece.userData.isPile) {
                pilesController.selectPile(clickedPiece.userData.pileIndex);
                pilesController.spawnAndThrow(clickedPiece.userData.pileIndex);
            }
        }
    });

    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', onReset);
    }
}
