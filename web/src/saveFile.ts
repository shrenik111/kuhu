/** Saves a file that we made on this page to the person's downloads. */
export function saveFile(file: File) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** Saves rows as a table that Excel and Google Sheets can open. */
export function saveTable(name: string, rows: string[][]) {
  const table = rows.map((row) => row.map(cell).join(',')).join('\r\n')
  // The first character tells Excel to read Hindi and Telugu names correctly.
  saveFile(new File(['\uFEFF', table], `${name}.csv`, { type: 'text/csv' }))
}

/** Puts a text in quotes. Excel would run a text that starts with = + - or @, so we put a ' in front of it. */
function cell(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}
