// Generate the download asset from the master GLB. Only the encodings change.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'

const source = await readFile(new URL('../public/Surya.glb', import.meta.url))
const jsonEnd = 20 + source.readUInt32LE(12)
const gltf = JSON.parse(source.subarray(20, jsonEnd))
const binary = source.subarray(jsonEnd + 8)
const meshopt = 'EXT_meshopt_compression'
const webp = 'EXT_texture_webp'
const chunks = []
let length = 0
const padding = size => (4 - size % 4) % 4
function append(bytes) {
  const range = { buffer: 0, byteOffset: length, byteLength: bytes.length }
  chunks.push(bytes, Buffer.alloc(padding(bytes.length)))
  length += bytes.length + padding(bytes.length)
  return range
}
function original(view) {
  return binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)
}

assert.equal(gltf.images.length, 1)
const image = gltf.images[0]
const png = original(gltf.bufferViews[image.bufferView])
const texture = await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer()
const pixels = bytes => sharp(bytes).raw().toBuffer({ resolveWithObject: true })
assert.deepEqual(await pixels(texture), await pixels(png), 'Portrait pixels changed')
gltf.bufferViews[image.bufferView] = append(texture)
image.mimeType = 'image/webp'
gltf.textures[0] = { extensions: { [webp]: { source: 0 } } }

// Each accessor in the sculpt occupies a separate, tightly packed buffer view.
// INDICES preserves the exact triangle order, including each starting vertex.
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
let decodedSize = 0
for (const { bufferView, count } of gltf.accessors) {
  const view = gltf.bufferViews[bufferView]
  assert.equal(view.buffer, 0)
  const bytes = original(view)
  const byteStride = bytes.length / count
  const mode = view.target === 34963 ? 'INDICES' : 'ATTRIBUTES'
  const encoded = MeshoptEncoder.encodeGltfBuffer(bytes, count, byteStride, mode)
  const decoded = Buffer.alloc(bytes.length)
  MeshoptDecoder.decodeGltfBuffer(decoded, count, byteStride, encoded, mode)
  assert(decoded.equals(bytes), 'Changed vertex or index data in view ' + bufferView)
  view.extensions = { [meshopt]: { ...append(encoded), count, byteStride, mode } }
  view.buffer = 1
  view.byteOffset = decodedSize
  decodedSize += bytes.length + padding(bytes.length)
}
gltf.buffers = [
  { byteLength: length },
  { byteLength: decodedSize, extensions: { [meshopt]: { fallback: true } } },
]
gltf.extensionsUsed.push(meshopt, webp)
gltf.extensionsRequired = [meshopt, webp]

const json = Buffer.from(JSON.stringify(gltf))
const jsonLength = json.length + padding(json.length)
const header = Buffer.from(source.subarray(0, 20))
header.writeUInt32LE(28 + jsonLength + length, 8)
header.writeUInt32LE(jsonLength, 12)
const binHeader = Buffer.from(source.subarray(jsonEnd, jsonEnd + 8))
binHeader.writeUInt32LE(length, 0)
const packed = Buffer.concat([header, json, Buffer.alloc(padding(json.length), 32), binHeader, ...chunks])
const directory = new URL('../src/generated/', import.meta.url)
await mkdir(directory, { recursive: true })
await writeFile(new URL('portrait.glb', directory), packed)
console.log('Verified texture and', gltf.accessors.length, 'geometry buffers.', source.length, '->', packed.length, 'bytes')
