import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface Shared {
  label: string
  /** A short tip under the label. */
  hint?: string
  /** What is wrong, in words that say how to fix it. */
  problem?: string
}

type FieldProps = Shared &
  (
    | ({ long?: false } & InputHTMLAttributes<HTMLInputElement>)
    | ({ long: true } & TextareaHTMLAttributes<HTMLTextAreaElement>)
  )

const BOX =
  'w-full rounded-key border-2 bg-paper px-4 py-3 text-[1.05rem] text-koel placeholder:text-ash/85 focus:border-ink focus:outline-none'

/** A labelled box to type in. Set long for several lines. */
export function Field({ label, hint, problem, className = '', ...rest }: FieldProps) {
  const id = useId()
  const describedBy = [hint && `${id}hint`, problem && `${id}problem`].filter(Boolean).join(' ') || undefined
  const shared = {
    id,
    'aria-invalid': problem ? true : undefined,
    'aria-describedby': describedBy,
    className: `${BOX} ${problem ? 'border-eye' : 'border-ash/70'}`,
  }
  const { long, ...box } = rest
  return (
    <div className={`grid gap-1.5 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}hint`} className="-mt-1 text-[0.95rem] text-ash">
          {hint}
        </p>
      )}
      {long ? (
        <textarea rows={6} {...(box as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : (
        <input {...(box as InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
      {problem && (
        <p id={`${id}problem`} role="alert" className="font-medium text-eye">
          {problem}
        </p>
      )}
    </div>
  )
}
