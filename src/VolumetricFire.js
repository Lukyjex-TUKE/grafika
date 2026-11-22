import * as THREE from 'three';

const PROFILE_BINS = 32;
const PROFILE_HEIGHT = 1.24;

/**
 * Tracks the cauldron's outer radial silhouette across height so fire particles
 * can burn underneath the bowl and flow upward around its outer wall.
 */
export function createCauldronProfile(floorY = 0.02) {
    const minY = floorY + 0.02;
    const maxY = minY + PROFILE_HEIGHT;

    const profile = new Float32Array(PROFILE_BINS);
    for (let i = 0; i < PROFILE_BINS; i++) {
        const t = i / (PROFILE_BINS - 1);
        if (t < 0.16) {
            profile[i] = 0.0;
        } else {
            const bowlT = (t - 0.16) / 0.84;
            profile[i] = 0.38 + Math.sin(bowlT * Math.PI * 0.78) * 0.39;
        }
    }

    function updateFromModel(cauldronRoot) {
        cauldronRoot.updateMatrixWorld(true);

        const sectors = 16;
        const binSectorMax = Array.from({ length: PROFILE_BINS }, () => new Float32Array(sectors));
        const binSectorHas = Array.from({ length: PROFILE_BINS }, () => new Uint8Array(sectors));
        const v = new THREE.Vector3();

        cauldronRoot.traverse((child) => {
            if (!child.isMesh || !child.visible) return;
            const posAttr = child.geometry.attributes.position;
            if (!posAttr) return;

            for (let i = 0; i < posAttr.count; i++) {
                v.fromBufferAttribute(posAttr, i).applyMatrix4(child.matrixWorld);
                const t = (v.y - minY) / (maxY - minY);
                if (t < 0 || t > 1) continue;

                const bin = Math.min(PROFILE_BINS - 1, Math.max(0, Math.floor(t * (PROFILE_BINS - 1))));
                const r = Math.hypot(v.x, v.z);
                const angle = Math.atan2(v.z, v.x) + Math.PI;
                const sector = Math.min(sectors - 1, Math.floor((angle / (Math.PI * 2)) * sectors));

                binSectorHas[bin][sector] = 1;
                if (r > binSectorMax[bin][sector]) {
                    binSectorMax[bin][sector] = r;
                }
            }
        });

        const rawProfile = new Float32Array(PROFILE_BINS);
        for (let b = 0; b < PROFILE_BINS; b++) {
            let activeSectors = 0;
            const radii = [];
            for (let s = 0; s < sectors; s++) {
                if (binSectorHas[b][s]) {
                    activeSectors++;
                    radii.push(binSectorMax[b][s]);
                }
            }

            if (activeSectors >= 10) {
                radii.sort((a, c) => a - c);
                rawProfile[b] = radii[Math.floor(radii.length * 0.5)];
            } else {
                rawProfile[b] = 0.0;
            }
        }

        let lastBowlBin = -1;
        for (let b = PROFILE_BINS - 1; b >= 0; b--) {
            if (rawProfile[b] > 0.0) {
                lastBowlBin = b;
                break;
            }
        }
        if (lastBowlBin >= 0) {
            for (let b = lastBowlBin + 1; b < PROFILE_BINS; b++) {
                rawProfile[b] = rawProfile[lastBowlBin];
            }
        }

        for (let b = 0; b < PROFILE_BINS; b++) {
            if (rawProfile[b] === 0.0) {
                profile[b] = 0.0;
                continue;
            }
            let sum = rawProfile[b] * 2.0;
            let weight = 2.0;
            if (b > 0 && rawProfile[b - 1] > 0) {
                sum += rawProfile[b - 1];
                weight += 1.0;
            }
            if (b < PROFILE_BINS - 1 && rawProfile[b + 1] > 0) {
                sum += rawProfile[b + 1];
                weight += 1.0;
            }
            profile[b] = sum / weight;
        }
    }

    function getRadiusAtY(y) {
        const t = Math.min(1, Math.max(0, (y - minY) / (maxY - minY)));
        const fIdx = t * (PROFILE_BINS - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(i0 + 1, PROFILE_BINS - 1);
        const frac = fIdx - i0;
        return profile[i0] * (1 - frac) + profile[i1] * frac;
    }

    return {
        updateFromModel,
        getRadiusAtY
    };
}
