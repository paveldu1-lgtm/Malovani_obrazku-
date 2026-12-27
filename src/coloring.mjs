const OUTLINE_THRESHOLD = 180

function brightness(pixels, offset) {
  return (pixels[offset] * 299 + pixels[offset + 1] * 587 + pixels[offset + 2] * 114) / 1000
}

export function fillArea(original, painted, width, height, x, y, color) {
  if (x < 0 || y < 0 || x >= width || y >= height) return false

  const start = y * width + x
  if (brightness(original, start * 4) < OUTLINE_THRESHOLD) return false

  const visited = new Uint8Array(width * height)
  const queue = new Int32Array(width * height)
  let head = 0
  let tail = 0
  queue[tail++] = start
  visited[start] = 1

  function enqueue(index) {
    if (!visited[index] && brightness(original, index * 4) >= OUTLINE_THRESHOLD) {
      visited[index] = 1
      queue[tail++] = index
    }
  }

  while (head < tail) {
    const index = queue[head++]
    const offset = index * 4
    const shade = brightness(original, offset) / 255
    painted[offset] = Math.round(color[0] * shade)
    painted[offset + 1] = Math.round(color[1] * shade)
    painted[offset + 2] = Math.round(color[2] * shade)

    const column = index % width
    if (column > 0) enqueue(index - 1)
    if (column < width - 1) enqueue(index + 1)
    if (index >= width) enqueue(index - width)
    if (index < width * (height - 1)) enqueue(index + width)
  }
  return true
}
