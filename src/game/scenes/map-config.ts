export const REAL_WORLD_MAP_CONFIG = {
  key: 'real-world-neighborhood',
  tilesetKey: 'neighborhood-tiles',
  tilesetName: 'neighborhood-tiles',
  layerName: 'Ground',
  tileWidth: 16,
  tileHeight: 16,
  width: 40,
  height: 24,
  collisionGids: [2, 5],
  playerStart: {
    x: 376,
    y: 256,
  },
  camera: {
    width: 320,
    height: 180,
  },
} as const
