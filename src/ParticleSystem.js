import * as THREE from 'three';
import { randomSpread } from './utils.js';

export class ParticleSystem {
    constructor(scene, { size = 0.1, gravity = 0, jitter = 0, max = 1000 }) {
        this.gravity = gravity;
        this.jitter = jitter;
        this.max = max;
        this.particles = [];
        this.onUpdate = null;

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(max * 3), 3));

        const material = new THREE.PointsMaterial({
            size,
            vertexColors: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true
        });
        scene.add(new THREE.Points(this.geometry, material));
    }

    emit({ position, velocity, color, endColor = '#000000', life = 1 }) {
        if (this.particles.length >= this.max) return;
        this.particles.push({
            position: position.clone(),
            velocity: velocity.clone(),
            color: new THREE.Color(color),
            endColor: new THREE.Color(endColor),
            age: 0,
            life
        });
    }

    update(dt) {
        this.particles = this.particles.filter((p) => p.age < p.life);

        const positions = this.geometry.attributes.position;
        const colors = this.geometry.attributes.color;

        this.particles.forEach((p, i) => {
            p.age += dt;
            p.velocity.y += this.gravity * dt;
            p.position.addScaledVector(p.velocity, dt);
            if (this.jitter) p.position.add(randomSpread(this.jitter));
            if (this.onUpdate) this.onUpdate(p);

            const t = p.age / p.life;
            const color = p.color.clone().lerp(p.endColor, t).multiplyScalar(1 - t);

            positions.setXYZ(i, p.position.x, p.position.y, p.position.z);
            colors.setXYZ(i, color.r, color.g, color.b);
        });

        positions.needsUpdate = true;
        colors.needsUpdate = true;
        this.geometry.setDrawRange(0, this.particles.length);
    }
}
