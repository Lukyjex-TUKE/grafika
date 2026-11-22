import * as THREE from 'three';

export const WORLD_PIXEL_SIZE = 0.025;

export const ROOM_SIZE = 9.0;
export const HALF_ROOM = ROOM_SIZE / 2;
export const FLOOR_Y = 0.02;

export const CAULDRON_SCALE = 0.20;

export const LOG_SCALE = 0.09;
export const INITIAL_LOGS = 3;
export const MAX_LOGS = 9;
export const LOG_BURN_INTERVAL = 30.0;
export const LOG_PILE_POS = new THREE.Vector3(1.35, FLOOR_Y, -1.15);

export const SKULL_EYE_COLOR = '#9922ff';
export const INITIAL_LIQUID_COLOR = '#8a2be2';

export const LIQUID_Y = 1.22;
export const LIQUID_RADIUS = 0.69;

export const ITEM_HEIGHT = 0.38;

export const SKULL_EYES = {
    offsetY: ITEM_HEIGHT * 0.0417,
    spacing: ITEM_HEIGHT * 0.1583,
    forward: ITEM_HEIGHT * 0.3125
};

export const PILE_CONFIGS = [
    { file: '/crystal_green.glb',   pos: new THREE.Vector3( 1.72, FLOOR_Y, -0.30), color: '#00ffaa', type: 'crystal' },
    { file: '/mushroom_yellow.glb', pos: new THREE.Vector3( 1.62, FLOOR_Y,  0.66), color: '#ffcc00', type: 'mushroom' },
    { file: '/crystal_red.glb',     pos: new THREE.Vector3( 1.03, FLOOR_Y,  1.42), color: '#ff0055', type: 'crystal' },
    { file: '/crystal_blue.glb',    pos: new THREE.Vector3( 0.12, FLOOR_Y,  1.75), color: '#00aaff', type: 'sapphire' },
    { file: '/low-poly_skull.glb',  pos: new THREE.Vector3(-0.82, FLOOR_Y,  1.55), color: '#aa33ff', type: 'skull' }
];
