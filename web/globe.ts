import land from './land.json' with { type: 'json' }
export function globe() {
  const canvas = document.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!
  const r = 305,
    cx = 429,
    cy = 254,
    rad = Math.PI / 180
  ctx.scale(2, 2)
  const mask = document.createElement('canvas')
  mask.width = 720
  mask.height = 360
  const m = mask.getContext('2d')!
  for (const f of land.features) {
    m.beginPath()
    for (const ring of f.geometry.coordinates) {
      ring.forEach(([x, y], i) =>
        i ? m.lineTo(x * 2 + 360, 180 - y * 2) : m.moveTo(x * 2 + 360, 180 - y * 2),
      )
      m.closePath()
    }
    m.fill('evenodd')
  }
  const px = m.getImageData(0, 0, 720, 360).data
  const project = (lon: number, lat: number) => {
    const a = (lon - 51) * rad,
      b = lat * rad,
      t = 12 * rad
    return [
      cx + r * Math.cos(b) * Math.sin(a),
      cy - r * (Math.sin(b) * Math.cos(t) - Math.cos(b) * Math.cos(a) * Math.sin(t)),
      Math.sin(b) * Math.sin(t) + Math.cos(b) * Math.cos(t) * Math.cos(a),
    ]
  }
  const circle = (x: number, y: number, size: number, fill: string) => {
    ctx.beginPath()
    ctx.arc(x, y, size, 0, 2 * Math.PI)
    ctx.fillStyle = fill
    ctx.fill()
  }
  const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, r)
  glow.addColorStop(0, '#104691')
  glow.addColorStop(0.77, '#164d92')
  glow.addColorStop(1, '#316cca')
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, 2 * Math.PI)
  ctx.fillStyle = glow
  ctx.fill()
  for (let lat = 0; lat < 90; lat += 12) {
    ctx.beginPath()
    for (let lon = -62; lon < 163; lon++) {
      const [x, y, z] = project(lon, lat)
      if (z > 0) ctx.lineTo(x, y)
    }
    ctx.strokeStyle = '#92c5ff24'
    ctx.stroke()
  }
  for (let lon = -40; lon < 151; lon += 15) {
    ctx.beginPath()
    for (let lat = 0; lat <= 90; lat++) {
      const [x, y, z] = project(lon, lat)
      if (z > 0) ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  for (let lat = 7; lat <= 83; lat += 0.95)
    for (let lon = -90; lon < 175; lon += 0.96 / Math.cos(lat * rad)) {
      const [x, y, z] = project(lon, lat)
      if (z > 0 && px[4 * (Math.floor(180 - lat * 2) * 720 + Math.floor(lon * 2 + 360)) + 3] > 100)
        circle(x, y, 1.24, '#88c5ffac')
    }
  const [x, y] = project(51.4, 35.7)
  for (const [lon, lat, bend] of [
    [-1, 51, 58],
    [2, 35, 68],
    [17, 19, 59],
    [37, 55, 43],
    [78, 29, 46],
    [104, 15, 85],
    [120, 40, 82],
    [90, 55, 42],
  ]) {
    const [tx, ty] = project(lon, lat)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo((x + tx) / 2, Math.min(y, ty) - bend, tx, ty)
    ctx.strokeStyle = '#a6f9ecce'
    ctx.lineWidth = 1.15
    ctx.stroke()
    circle(tx, ty, 8, '#63f6de44')
    circle(tx, ty, 3, '#a5ffed')
  }
  circle(x, y, 18, '#6cfde739')
  circle(x, y, 10, '#65f2d8')
  circle(x, y, 5, '#fff')
}
