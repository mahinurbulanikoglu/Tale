// Blender'dan gelen dosyalar (docs/room-assets/blender/export_room.py üretir)
export const ROOM_URL = '/room/room.glb'
export const WOMAN_URL = '/room/woman.glb'

// Oda ışığı dokulara bake edildi; bu ışıklar yalnızca karakteri aydınlatır.
// Konumlar three.js ekseninde (y yukarı); Blender'daki mum ve şömine ışıklarına denk gelir.
export const CHARACTER_LIGHTS = {
  ambient: { color: '#ffd9b0', intensity: 1.9 },
  candle: { color: '#ffb066', intensity: 2.8, position: [-3.02, 1.05, 1.38] as const },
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

// Raf kitapları ışıksız çizilir; yüz başına sabit gölge oranı bake edilmiş odayla uyum sağlar.
// Eksenler slot boşluğunun yerel ekseni: x kalınlık, y yükseklik, +z odaya bakan sırt.
export const SHELF_BOOKS = {
  shade: 0.7,
  faces: { side: 0.55, top: 0.8, bottom: 0.3, spine: 1, back: 0.3 },
  thickness: [0.6, 0.85] as const, // slot genişliğinin oranı
  height: [0.27, 0.36] as const,
  depth: [0.22, 0.27] as const,
  frontOffset: 0.02,
  freshMs: 3200,
}
