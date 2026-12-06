import * as THREE from 'three';
import { loadModel, centerModel, randomSpread } from './utils.js';
import { CAULDRON_SCALE, FLOOR_Y, INITIAL_LIQUID_COLOR, LIQUID_RADIUS, LIQUID_Y } from './constants.js';

export function createCauldron(scene) {
    loadModel('/cauldron.glb', (model) => {
        model.traverse((child) => {
            if (child.name === 'Cube002_2') child.visible = false;
            if (child.material) child.material.side = THREE.DoubleSide;
        });
        const { group, size } = centerModel(model);
        group.scale.setScalar(CAULDRON_SCALE);
        group.position.y = FLOOR_Y + (size.y / 2) * CAULDRON_SCALE;
        scene.add(group);
    });

    const liquidMaterial = new THREE.MeshStandardMaterial({
        color: INITIAL_LIQUID_COLOR,
        emissive: INITIAL_LIQUID_COLOR,
        emissiveIntensity: 0.15,
        roughness: 0.1,
        metalness: 0.3
    });
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(LIQUID_RADIUS, 32), liquidMaterial);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = LIQUID_Y;
    scene.add(liquid);

    const reactionLight = new THREE.PointLight(INITIAL_LIQUID_COLOR, 0, 8);
    reactionLight.position.set(0, LIQUID_Y + 0.55, 0);
    scene.add(reactionLight);

    const shockwaveMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
    const shockwave = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 8, 32), shockwaveMaterial);
    shockwave.rotation.x = Math.PI / 2;
    shockwave.position.y = LIQUID_Y + 0.08;
    shockwave.visible = false;
    scene.add(shockwave);

    const artifactGroup = new THREE.Group();
    artifactGroup.position.y = LIQUID_Y + 0.55;
    scene.add(artifactGroup);

    const targetColor = new THREE.Color(INITIAL_LIQUID_COLOR);
    const bubbleGeometry = new THREE.SphereGeometry(0.05, 8, 6);
    const bubbles = [];
    const recipeLabel = document.getElementById('recipe-label');
    const surface = new THREE.Vector3(0, LIQUID_Y, 0);

    let shockwaveTimer = 0;
    let lightBoost = 0;

    const cauldron = {
        liquidColor: liquidMaterial.color,
        hasItems: false,
        hasBlueCrystal: false,
        activeEffect: null,
        react,
        update,
        reset
    };

    function burst(system, count, spread, upMin, upRange, color, endColor, lifeMin, lifeRange) {
        for (let i = 0; i < count; i++) {
            system.emit({
                position: surface,
                velocity: randomSpread(spread).setY(upMin + Math.random() * upRange),
                color,
                endColor,
                life: lifeMin + Math.random() * lifeRange
            });
        }
    }

    function clearArtifact() {
        artifactGroup.children.forEach((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        });
        artifactGroup.clear();
    }

    function addArtifactMesh(geometry, color, rotation = [0, 0, 0]) {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
        mesh.rotation.set(...rotation);
        artifactGroup.add(mesh);
    }

    function setArtifact(effect) {
        clearArtifact();
        if (effect === 'solar') {
            addArtifactMesh(new THREE.IcosahedronGeometry(0.16, 1), '#ffaa22');
        } else if (effect === 'plasma') {
            addArtifactMesh(new THREE.TorusGeometry(0.28, 0.024, 8, 28), '#ff00cc', [Math.PI / 3, 0, 0]);
        } else if (effect === 'prismatic') {
            addArtifactMesh(new THREE.OctahedronGeometry(0.2, 0), '#ffffff');
        } else if (effect === 'blight') {
            addArtifactMesh(new THREE.TorusGeometry(0.25, 0.02, 8, 28), '#33ff88', [Math.PI / 3, 0, 0]);
            addArtifactMesh(new THREE.TorusGeometry(0.25, 0.02, 8, 28), '#aa33ff', [-Math.PI / 3, Math.PI / 2, 0]);
        } else if (effect === 'astral') {
            addArtifactMesh(new THREE.IcosahedronGeometry(0.14, 0), '#ffd866');
            addArtifactMesh(new THREE.TorusGeometry(0.32, 0.018, 8, 32), '#00ccff', [Math.PI / 2.6, 0.4, 0]);
        }
    }

    function triggerShockwave(color) {
        shockwaveTimer = 1;
        shockwave.visible = true;
        shockwave.scale.setScalar(1);
        shockwaveMaterial.color.set(color);
        shockwaveMaterial.opacity = 1;
    }

    function react(result, particles) {
        cauldron.hasItems = true;
        cauldron.activeEffect = result.single ? null : result.effect;
        cauldron.hasBlueCrystal = result.effect === 'sapphire' || result.effect === 'plasma' || result.effect === 'astral';

        targetColor.set(result.color);
        reactionLight.color.set(result.color);
        liquid.position.y = LIQUID_Y + (result.single ? 0.06 : 0.11);
        lightBoost = result.single ? 2 : 7;
        if (recipeLabel) recipeLabel.textContent = result.name || '';

        if (result.single || result.effect === 'unstable') {
            clearArtifact();
        } else {
            triggerShockwave(result.color);
            setArtifact(result.effect);
        }

        if (result.effect === 'toxic') {
            burst(particles.spores, 90, 3.2, 0.6, 1.4, '#66ff00', '#ccff00', 2, 2);
            burst(particles.vapor, 45, 2.2, 0.5, 1.0, '#99ff33', '#003300', 1.6, 1.2);
        } else if (result.effect === 'solar') {
            burst(particles.sparks, 130, 4.5, 2.2, 3.2, '#ffaa00', '#ffffff', 0.9, 0.9);
            burst(particles.crystalFire, 60, 1.8, 1.2, 1.6, '#ff5500', '#ffee00', 0.5, 0.5);
        } else if (result.effect === 'frost') {
            burst(particles.spores, 100, 3.8, 0.2, 0.8, '#88ffff', '#ffffff', 2.2, 1.8);
            for (let i = 0; i < 45; i++) {
                particles.emitElectric(randomSpread(1.1).setY(LIQUID_Y + Math.random() * 0.5), '#ccffff', '#4488ff');
            }
        } else if (result.effect === 'plasma') {
            burst(particles.sparks, 70, 4.2, 1.6, 2.6, '#ff00cc', '#ffffff', 0.8, 0.8);
            burst(particles.sparks, 70, 4.2, 1.6, 2.6, '#00ccff', '#ffffff', 0.8, 0.8);
            for (let i = 0; i < 70; i++) {
                particles.emitElectric(randomSpread(1.4).setY(LIQUID_Y + Math.random() * 0.8), '#ff66ff', '#00aaff');
            }
        } else if (result.effect === 'phantom') {
            burst(particles.crystalFire, 80, 1.0, 1.8, 2.2, '#ff0044', '#440022', 0.7, 0.6);
            burst(particles.skullFire, 80, 1.2, 1.5, 2.0, '#aa33ff', '#220033', 0.9, 0.7);
            burst(particles.sparks, 60, 2.5, 2.0, 2.5, '#ff2266', '#aa33ff', 0.8, 0.7);
        } else if (result.effect === 'prismatic') {
            const rainbow = new THREE.Color();
            for (let i = 0; i < 160; i++) {
                rainbow.setHSL(i / 160, 1, 0.55);
                particles.sparks.emit({
                    position: surface,
                    velocity: randomSpread(5).setY(1.8 + Math.random() * 3.4),
                    color: '#' + rainbow.getHexString(),
                    endColor: '#ffffff',
                    life: 1 + Math.random()
                });
            }
        } else if (result.effect === 'blight') {
            burst(particles.spores, 90, 2.6, 0.8, 1.4, '#33ff88', '#003311', 2, 1.8);
            burst(particles.skullFire, 90, 2.0, 1.2, 1.8, '#aa33ff', '#110022', 1.2, 0.8);
        } else if (result.effect === 'astral') {
            burst(particles.sparks, 60, 4.8, 2.0, 3.0, '#ffd866', '#ffffff', 1, 0.9);
            burst(particles.sparks, 60, 4.8, 2.0, 3.0, '#4411ff', '#00ccff', 1, 0.9);
            for (let i = 0; i < 80; i++) {
                particles.emitElectric(randomSpread(1.5).setY(LIQUID_Y + Math.random() * 1.1), '#aa88ff', '#00ffff');
            }
        } else if (result.effect === 'unstable') {
            burst(particles.vapor, 50, 2.0, 0.5, 1.0, result.color, '#444444', 1.4, 1.0);
            burst(particles.sparks, 35, 2.5, 0.8, 1.4, result.color, '#ffffff', 0.5, 0.5);
        } else if (result.effect === 'mushroom') {
            burst(particles.spores, 60, 2, 0.4, 1, result.color, '#000000', 2, 2);
        } else {
            burst(particles.sparks, 100, 4, 1.4, 3, result.color, '#ffffff', 0.8, 0.8);
        }
    }

    function emitOngoingEffect(time, particles) {
        const effect = cauldron.activeEffect;
        if (!effect || effect === 'unstable') return;

        if (effect === 'toxic' && Math.random() < 0.65) {
            particles.spores.emit({
                position: randomSpread(LIQUID_RADIUS * 1.4).setY(LIQUID_Y + 0.05),
                velocity: randomSpread(0.7).setY(0.45 + Math.random() * 0.4),
                color: Math.random() < 0.5 ? '#66ff00' : '#ccff00',
                life: 1.5 + Math.random()
            });
        } else if (effect === 'solar' && Math.random() < 0.7) {
            particles.crystalFire.emit({
                position: randomSpread(LIQUID_RADIUS * 1.2).setY(LIQUID_Y + 0.1),
                velocity: new THREE.Vector3(0, 0.8 + Math.random() * 0.6, 0),
                color: '#ffaa00',
                endColor: '#ff2200',
                life: 0.4 + Math.random() * 0.3
            });
        } else if (effect === 'frost' && Math.random() < 0.7) {
            const angle = Math.random() * Math.PI * 2;
            particles.spores.emit({
                position: new THREE.Vector3(Math.cos(angle) * LIQUID_RADIUS * 0.85, LIQUID_Y + 0.08, Math.sin(angle) * LIQUID_RADIUS * 0.85),
                velocity: new THREE.Vector3(Math.cos(angle) * 0.45, 0.05, Math.sin(angle) * 0.45),
                color: '#aaffff',
                endColor: '#ffffff',
                life: 1.4 + Math.random() * 0.8
            });
        } else if (effect === 'plasma' && Math.random() < 0.9) {
            particles.emitElectric(
                randomSpread(LIQUID_RADIUS * 1.4).setY(LIQUID_Y + 0.2 + Math.random() * 0.55),
                Math.random() < 0.5 ? '#ff33dd' : '#00ddff',
                '#220066'
            );
        } else if (effect === 'phantom') {
            const a = time * 4.5;
            const r = 0.34;
            particles.crystalFire.emit({
                position: new THREE.Vector3(Math.cos(a) * r, LIQUID_Y + 0.1, Math.sin(a) * r),
                velocity: new THREE.Vector3(0, 1.0, 0),
                color: '#ff0044',
                endColor: '#330011',
                life: 0.6
            });
            particles.skullFire.emit({
                position: new THREE.Vector3(-Math.cos(a) * r, LIQUID_Y + 0.1, -Math.sin(a) * r),
                velocity: new THREE.Vector3(0, 1.0, 0),
                color: '#aa33ff',
                endColor: '#110033',
                life: 0.7
            });
        } else if (effect === 'prismatic' && Math.random() < 0.75) {
            const c = new THREE.Color().setHSL((time * 0.35 + Math.random() * 0.2) % 1, 1, 0.55);
            particles.sparks.emit({
                position: randomSpread(LIQUID_RADIUS).setY(LIQUID_Y + 0.25),
                velocity: randomSpread(1.2).setY(1.4 + Math.random()),
                color: '#' + c.getHexString(),
                endColor: '#ffffff',
                life: 0.6 + Math.random() * 0.4
            });
        } else if (effect === 'blight') {
            const a = time * 3.2;
            const r = 0.38;
            particles.spores.emit({
                position: new THREE.Vector3(Math.cos(a) * r, LIQUID_Y + 0.1, Math.sin(a) * r),
                velocity: new THREE.Vector3(-Math.sin(a) * 0.3, 0.65, Math.cos(a) * 0.3),
                color: '#33ff88',
                life: 1.0
            });
            particles.skullFire.emit({
                position: new THREE.Vector3(Math.cos(-a) * r, LIQUID_Y + 0.1, Math.sin(-a) * r),
                velocity: new THREE.Vector3(Math.sin(-a) * 0.3, 0.75, -Math.cos(-a) * 0.3),
                color: '#aa33ff',
                life: 0.9
            });
        } else if (effect === 'astral') {
            const a = time * 3.8;
            const r = 0.36;
            particles.sparks.emit({
                position: new THREE.Vector3(Math.cos(a) * r, LIQUID_Y + 0.55, Math.sin(a) * r),
                velocity: new THREE.Vector3(-Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8),
                color: Math.random() < 0.5 ? '#ffd866' : '#00ccff',
                endColor: '#4411ff',
                life: 0.45
            });
        }
    }

    function spawnBubble(fireRatio, vapor) {
        const bubble = new THREE.Mesh(bubbleGeometry, liquidMaterial);
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * LIQUID_RADIUS * 0.7;
        bubble.position.set(Math.cos(angle) * distance, LIQUID_Y, Math.sin(angle) * distance);
        bubble.scale.setScalar(0.1);
        scene.add(bubble);

        bubbles.push({
            mesh: bubble,
            targetSize: 0.5 + fireRatio + Math.random() * 0.5,
            age: 0,
            life: 0.6
        });

        vapor.emit({
            position: bubble.position,
            velocity: new THREE.Vector3(0, 0.25 + 0.35 * fireRatio, 0),
            color: liquidMaterial.color,
            life: 1 + 0.4 * fireRatio
        });
    }

    function update(dt, time, fireRatio, particles) {
        if (cauldron.activeEffect === 'prismatic') {
            targetColor.setHSL((time * 0.25) % 1, 0.95, 0.55);
            reactionLight.color.copy(targetColor);
            if (artifactGroup.children[0]) artifactGroup.children[0].material.color.copy(targetColor);
        }

        liquidMaterial.color.lerp(targetColor, dt * 3);
        liquidMaterial.emissive.lerp(targetColor, dt * 3);
        liquidMaterial.emissiveIntensity = THREE.MathUtils.lerp(
            liquidMaterial.emissiveIntensity,
            cauldron.activeEffect && cauldron.activeEffect !== 'unstable' ? 0.45 : 0.15,
            dt * 3
        );

        liquid.position.y = THREE.MathUtils.lerp(liquid.position.y, LIQUID_Y, dt * 6);

        const baseLight = cauldron.activeEffect && cauldron.activeEffect !== 'unstable' ? 2.2 : cauldron.hasItems ? 0.8 : 0;
        lightBoost = THREE.MathUtils.lerp(lightBoost, baseLight, Math.min(1, dt * 3));
        reactionLight.intensity = lightBoost * (1 + Math.sin(time * 6) * 0.08);

        if (shockwaveTimer > 0) {
            shockwaveTimer = Math.max(0, shockwaveTimer - dt * 1.8);
            shockwave.scale.setScalar(1 + (1 - shockwaveTimer) * 4.5);
            shockwaveMaterial.opacity = shockwaveTimer;
            if (shockwaveTimer === 0) shockwave.visible = false;
        }

        if (artifactGroup.children.length > 0) {
            artifactGroup.position.y = LIQUID_Y + 0.55 + Math.sin(time * 2.5) * 0.06;
            artifactGroup.rotation.y += dt * 1.4;
            artifactGroup.children.forEach((child, i) => {
                child.rotation.x += dt * (i % 2 === 0 ? 0.9 : -1.2);
                child.rotation.z += dt * 0.6;
            });
        }

        emitOngoingEffect(time, particles);

        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.age += dt;
            if (b.age >= b.life) {
                scene.remove(b.mesh);
                bubbles.splice(i, 1);
                continue;
            }
            b.mesh.scale.setScalar(THREE.MathUtils.lerp(0.1, b.targetSize, b.age / b.life));
        }

        const bubbleRate = cauldron.activeEffect === 'frost' ? 0.02 : cauldron.activeEffect === 'toxic' ? 0.4 : 0.02 + 0.25 * fireRatio;
        if (cauldron.hasItems && fireRatio > 0 && Math.random() < bubbleRate) {
            spawnBubble(fireRatio, particles.vapor);
        }
    }

    function reset() {
        cauldron.hasItems = false;
        cauldron.hasBlueCrystal = false;
        cauldron.activeEffect = null;
        targetColor.set(INITIAL_LIQUID_COLOR);
        reactionLight.color.set(INITIAL_LIQUID_COLOR);
        lightBoost = 0;
        shockwaveTimer = 0;
        shockwave.visible = false;
        clearArtifact();
        if (recipeLabel) recipeLabel.textContent = '';
        bubbles.forEach((b) => scene.remove(b.mesh));
        bubbles.length = 0;
    }

    return cauldron;
}
