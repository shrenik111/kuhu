/** Something the person can understand and fix. The message is shown to them as it is. */
export class Problem extends Error {
  readonly status: number
  /** The form field to point at, such as "en.title". */
  readonly field: string | undefined

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}
