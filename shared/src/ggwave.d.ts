// ggwave ships without TypeScript types. These cover the parts we use.
declare module 'ggwave' {
  export interface GGWaveSettings {
    sampleRateInp: number
    sampleRateOut: number
  }

  export interface GGWave {
    getDefaultParameters(): GGWaveSettings
    init(settings: GGWaveSettings): number
    free(instance: number): void
    encode(instance: number, text: string, protocol: unknown, volume: number): Int8Array
    decode(instance: number, samples: Int8Array): Int8Array
    ProtocolId: Record<string, unknown>
  }

  export default function factory(options?: {
    print?: (line: string) => void
    printErr?: (line: string) => void
  }): Promise<GGWave>
}
