import fs from 'fs';
import path from 'path';

const glbPath = path.resolve('public/dungeon_room.glb');
const backupPath = path.resolve('public/dungeon_room.backup.glb');
const outputPath = path.resolve('public/dungeon_room.glb');

console.log('Reading GLB from:', glbPath);
const srcBuf = fs.readFileSync(glbPath);

if (!fs.existsSync(backupPath)) {
    fs.writeFileSync(backupPath, srcBuf);
    console.log('Created backup at:', backupPath);
}

const magic = srcBuf.readUInt32LE(0);
if (magic !== 0x46546C67) {
    throw new Error('Not a valid GLB file');
}
const version = srcBuf.readUInt32LE(4);
const totalLength = srcBuf.readUInt32LE(8);
const jsonChunkLen = srcBuf.readUInt32LE(12);
const jsonChunkType = srcBuf.readUInt32LE(16);

if (jsonChunkType !== 0x4E4F534A) {
    throw new Error('Expected JSON chunk at offset 12');
}

const gltf = JSON.parse(srcBuf.toString('utf8', 20, 20 + jsonChunkLen));

const binChunkOffset = 20 + jsonChunkLen;
const binChunkLen = srcBuf.readUInt32LE(binChunkOffset);
const binChunkType = srcBuf.readUInt32LE(binChunkOffset + 4);

if (binChunkType !== 0x004E4942) {
    throw new Error('Expected BIN chunk after JSON chunk');
}

const existingBinData = srcBuf.subarray(binChunkOffset + 8, binChunkOffset + 8 + binChunkLen);
console.log('Existing BIN length:', existingBinData.length);

const floorColorBuf = fs.readFileSync(path.resolve('public/stone_floor.jpg'));
const floorNormalBuf = fs.readFileSync(path.resolve('public/stone_normal.jpg'));
const floorRoughnessBuf = fs.readFileSync(path.resolve('public/stone_roughness.jpg'));

const positions = new Float32Array([
    -4.5, 0, -4.5,
     4.5, 0, -4.5,
    -4.5, 0,  4.5,
     4.5, 0,  4.5
]);

const normals = new Float32Array([
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0
]);

const uvs = new Float32Array([
    0, 0,
    3, 0,
    0, 3,
    3, 3
]);

const indices = new Uint16Array([
    0, 2, 1,
    2, 3, 1
]);

function padTo4(buffer) {
    const rem = buffer.length % 4;
    if (rem === 0) return buffer;
    const pad = 4 - rem;
    return Buffer.concat([buffer, Buffer.alloc(pad, 0)]);
}

const posBuf = padTo4(Buffer.from(positions.buffer));
const normBuf = padTo4(Buffer.from(normals.buffer));
const uvBuf = padTo4(Buffer.from(uvs.buffer));
const idxBuf = padTo4(Buffer.from(indices.buffer));

const paddedColorBuf = padTo4(floorColorBuf);
const paddedNormalBuf = padTo4(floorNormalBuf);
const paddedRoughnessBuf = padTo4(floorRoughnessBuf);

let currentOffset = existingBinData.length;

const bvPos = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: positions.byteLength,
    target: 34962
};
currentOffset += posBuf.length;

const bvNorm = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: normals.byteLength,
    target: 34962
};
currentOffset += normBuf.length;

const bvUv = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: uvs.byteLength,
    target: 34962
};
currentOffset += uvBuf.length;

const bvIdx = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: indices.byteLength,
    target: 34963
};
currentOffset += idxBuf.length;

const bvImgColor = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: floorColorBuf.length
};
currentOffset += paddedColorBuf.length;

const bvImgNormal = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: floorNormalBuf.length
};
currentOffset += paddedNormalBuf.length;

const bvImgRoughness = {
    buffer: 0,
    byteOffset: currentOffset,
    byteLength: floorRoughnessBuf.length
};
currentOffset += paddedRoughnessBuf.length;

const bvPosIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvPos);

const bvNormIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvNorm);

const bvUvIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvUv);

const bvIdxIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvIdx);

const bvImgColorIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvImgColor);

const bvImgNormalIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvImgNormal);

const bvImgRoughnessIdx = gltf.bufferViews.length;
gltf.bufferViews.push(bvImgRoughness);

const accPosIdx = gltf.accessors.length;
gltf.accessors.push({
    bufferView: bvPosIdx,
    byteOffset: 0,
    componentType: 5126,
    count: 4,
    type: 'VEC3',
    max: [4.5, 0, 4.5],
    min: [-4.5, 0, -4.5]
});

const accNormIdx = gltf.accessors.length;
gltf.accessors.push({
    bufferView: bvNormIdx,
    byteOffset: 0,
    componentType: 5126,
    count: 4,
    type: 'VEC3',
    max: [0, 1, 0],
    min: [0, 1, 0]
});

const accUvIdx = gltf.accessors.length;
gltf.accessors.push({
    bufferView: bvUvIdx,
    byteOffset: 0,
    componentType: 5126,
    count: 4,
    type: 'VEC2',
    max: [3, 3],
    min: [0, 0]
});

const accIdxIdx = gltf.accessors.length;
gltf.accessors.push({
    bufferView: bvIdxIdx,
    byteOffset: 0,
    componentType: 5123,
    count: 6,
    type: 'SCALAR',
    max: [3],
    min: [0]
});

if (!gltf.images) gltf.images = [];
const imgColorIdx = gltf.images.length;
gltf.images.push({
    bufferView: bvImgColorIdx,
    mimeType: 'image/jpeg',
    name: 'stone_floor'
});

const imgNormalIdx = gltf.images.length;
gltf.images.push({
    bufferView: bvImgNormalIdx,
    mimeType: 'image/jpeg',
    name: 'stone_normal'
});

const imgRoughnessIdx = gltf.images.length;
gltf.images.push({
    bufferView: bvImgRoughnessIdx,
    mimeType: 'image/jpeg',
    name: 'stone_roughness'
});

let samplerIdx = 0;
if (!gltf.samplers || gltf.samplers.length === 0) {
    gltf.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }];
    samplerIdx = 0;
}

if (!gltf.textures) gltf.textures = [];
const texColorIdx = gltf.textures.length;
gltf.textures.push({ sampler: samplerIdx, source: imgColorIdx });

const texNormalIdx = gltf.textures.length;
gltf.textures.push({ sampler: samplerIdx, source: imgNormalIdx });

const texRoughnessIdx = gltf.textures.length;
gltf.textures.push({ sampler: samplerIdx, source: imgRoughnessIdx });

if (!gltf.materials) gltf.materials = [];
const matIdx = gltf.materials.length;
gltf.materials.push({
    name: 'MAT_Dungeon_Floor',
    pbrMetallicRoughness: {
        baseColorTexture: { index: texColorIdx },
        metallicRoughnessTexture: { index: texRoughnessIdx },
        metallicFactor: 0.0,
        roughnessFactor: 1.0
    },
    normalTexture: {
        index: texNormalIdx,
        scale: 1.5
    }
});

if (!gltf.meshes) gltf.meshes = [];
const meshIdx = gltf.meshes.length;
gltf.meshes.push({
    name: 'Dungeon_Floor',
    primitives: [
        {
            attributes: {
                POSITION: accPosIdx,
                NORMAL: accNormIdx,
                TEXCOORD_0: accUvIdx
            },
            indices: accIdxIdx,
            material: matIdx,
            mode: 4
        }
    ]
});

if (!gltf.nodes) gltf.nodes = [];
const nodeIdx = gltf.nodes.length;
gltf.nodes.push({
    name: 'Dungeon_Floor',
    mesh: meshIdx
});

gltf.scenes[0].nodes.push(nodeIdx);

gltf.buffers[0].byteLength = currentOffset;

let newJsonStr = JSON.stringify(gltf);
let newJsonBuf = Buffer.from(newJsonStr, 'utf8');
const jsonPadding = (4 - (newJsonBuf.length % 4)) % 4;
if (jsonPadding > 0) {
    newJsonBuf = Buffer.concat([newJsonBuf, Buffer.alloc(jsonPadding, 0x20)]);
}

const newBinChunk = Buffer.concat([
    existingBinData,
    posBuf,
    normBuf,
    uvBuf,
    idxBuf,
    paddedColorBuf,
    paddedNormalBuf,
    paddedRoughnessBuf
]);

const newTotalLength = 12 + 8 + newJsonBuf.length + 8 + newBinChunk.length;

const headerBuf = Buffer.alloc(12);
headerBuf.writeUInt32LE(0x46546C67, 0);
headerBuf.writeUInt32LE(2, 4);
headerBuf.writeUInt32LE(newTotalLength, 8);

const jsonHeaderBuf = Buffer.alloc(8);
jsonHeaderBuf.writeUInt32LE(newJsonBuf.length, 0);
jsonHeaderBuf.writeUInt32LE(0x4E4F534A, 4);

const binHeaderBuf = Buffer.alloc(8);
binHeaderBuf.writeUInt32LE(newBinChunk.length, 0);
binHeaderBuf.writeUInt32LE(0x004E4942, 4);

const finalGlbBuf = Buffer.concat([
    headerBuf,
    jsonHeaderBuf,
    newJsonBuf,
    binHeaderBuf,
    newBinChunk
]);

fs.writeFileSync(outputPath, finalGlbBuf);
console.log('Successfully wrote combined GLB to:', outputPath);
console.log('Original size:', (srcBuf.length / (1024 * 1024)).toFixed(2), 'MB');
console.log('New size:', (finalGlbBuf.length / (1024 * 1024)).toFixed(2), 'MB');
