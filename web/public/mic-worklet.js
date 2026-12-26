// Runs next to the microphone. It collects the tiny pieces the browser gives
// (128 samples) into blocks of 1024, and hands each block to the page.
class MicBlocks extends AudioWorkletProcessor {
  block = new Float32Array(1024)
  filled = 0

  process(inputs) {
    const piece = inputs[0][0]
    if (!piece) return true
    for (const sample of piece) {
      this.block[this.filled++] = sample
      if (this.filled === this.block.length) {
        this.port.postMessage(this.block, [this.block.buffer])
        this.block = new Float32Array(1024)
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('mic-blocks', MicBlocks)
