import * as THREE from 'three';

export class ParticleSystem {
    constructor(scene, updateFunction, maxParticles = 5000) {
        this.scene = scene;
        this.updateFunction = updateFunction;
        this.maxParticles = maxParticles;
        this.particles = [];

        this.positions = new Float32Array(maxParticles * 3);
        this.colors = new Float32Array(maxParticles * 3);
        this.sizes = new Float32Array(maxParticles);

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));

        // Voxel/Pixel-art textúra
        const canvas = document.createElement('canvas');
        canvas.width = 8;
        canvas.height = 8;
        const context = canvas.getContext('2d');

        context.fillStyle = 'rgba(0,0,0,0)';
        context.fillRect(0, 0, 8, 8);
        context.fillStyle = '#ffffff';

        context.fillRect(3, 1, 2, 6);
        context.fillRect(1, 3, 6, 2);

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;

        this.material = new THREE.ShaderMaterial({
            uniforms: {
                pointTexture: { value: texture }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                void main() {
                    vColor = color;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (20.0 / -mvPosition.z); 
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                uniform sampler2D pointTexture;
                varying vec3 vColor;
                void main() {
                    vec4 texColor = texture2D(pointTexture, gl_PointCoord);
                    if (texColor.a < 0.1) discard;
                    gl_FragColor = vec4(vColor, 1.0);
                }
            `,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
        });

        this.points = new THREE.Points(this.geometry, this.material);
        this.scene.add(this.points);
    }

    emit(count, config) {
        for (let i = 0; i < count; i++) {
            if (this.particles.length < this.maxParticles) {
                this.particles.push({
                    position: config.position.clone(),
                    velocity: config.velocity.clone(),
                    color: config.color.clone(),
                    targetColor: config.targetColor ? config.targetColor.clone() : new THREE.Color('#000000'),
                    life: 0,
                    maxLife: config.maxLife || 1.0,
                    baseSize: config.size || 15.0,
                    seed: Math.random(),
                    ...config.extra
                });
            }
        }
    }

    update(deltaTime) {
        let activeCount = 0;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life += deltaTime;

            if (p.life >= p.maxLife) {
                this.particles.splice(i, 1);
                continue;
            }

            this.updateFunction(p, deltaTime);

            p.position.addScaledVector(p.velocity, deltaTime);

            this.positions[activeCount * 3] = p.position.x;
            this.positions[activeCount * 3 + 1] = p.position.y;
            this.positions[activeCount * 3 + 2] = p.position.z;

            const lifeRatio = p.life / p.maxLife;

            // Zmenšovanie častice do stratena
            this.sizes[activeCount] = p.baseSize * (1.0 - lifeRatio);

            const currentColor = p.color.clone().lerp(p.targetColor, lifeRatio);
            this.colors[activeCount * 3] = currentColor.r;
            this.colors[activeCount * 3 + 1] = currentColor.g;
            this.colors[activeCount * 3 + 2] = currentColor.b;

            activeCount++;
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.color.needsUpdate = true;
        this.geometry.attributes.size.needsUpdate = true;

        this.geometry.setDrawRange(0, activeCount);
    }
}