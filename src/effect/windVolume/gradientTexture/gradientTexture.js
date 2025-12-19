const THREE = window.ftcity;

export class GradientTexture extends THREE.Texture {
  constructor(steps, width = 128, height = 1) {
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height

    super(canvas)

    this.canvas = canvas
    this._colorStops = [
      [0.0, "#00ff00ff"], // 纯绿
      [0.5, "#ffff00ff"], // 纯黄
      [1.0, "#ff0000ff"], // 纯红
    ]
    
    if (steps) {
      this._colorStops = steps
    }
    this.build()
    this.needsUpdate = true
  }

  get colorStops() {
    return this._colorStops
  }

  set colorStops(stops) {
    this._colorStops = stops
    this.build()
  }

  get _context() {
    return this.canvas.getContext("2d")
  }

  build() {
    if (this._context) {
      const gradient = this._context.createLinearGradient(
        0,
        0,
        this.canvas.width,
        0
      )
      let stops = this._colorStops
      if(!(stops instanceof Array)) {
        stops = Object.entries(stops).values()
      }

      stops.forEach(([offset, color]) => {
        gradient.addColorStop(Number(offset) , color)
      })

      this._context.fillStyle = gradient
      this._context.fillRect(0, 0, this.canvas.width, this.canvas.height)
      this.needsUpdate = true
    }
  }

  dispose() {
    super.dispose()
    if (this.canvas) {
      this.canvas.remove()
      this.canvas = null
    }
  }
}

export function createGradientTexture(width = 32, height = 1) {
  return new GradientTexture()
} 