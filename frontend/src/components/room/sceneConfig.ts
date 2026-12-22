// Blender'dan gelen dosyalar (docs/room-assets/blender/export_room.py üretir)
export const ROOM_URL = '/room/room.glb'
export const WOMAN_URL = '/room/woman.glb'

// Oda ışığı dokulara bake edildi; bu ışıklar yalnızca karakteri aydınlatır.
// Konumlar three.js ekseninde (y yukarı); Blender'daki mum ve şömine ışıklarına denk gelir.
export const CHARACTER_LIGHTS = {
  ambient: { color: '#ffd9b0', intensity: 0.9 },
  candle: { color: '#ffb066', intensity: 1.6, position: [-3.02, 1.05, 1.38] as const },
  fire: { color: '#ff8a3a', intensity: 6, position: [0, 0.45, -2.6] as const },
}

// Kamera Blender'daki "main" kameradan başlar; kullanıcı biraz yakınlaşıp hafifçe bakınabilir.
export const VIEW_LIMITS = {
  targetDistance: 9,
  minDistance: 4.5,
  maxDistance: 9,
  azimuth: 0.14,
  polar: 0.08,
}
