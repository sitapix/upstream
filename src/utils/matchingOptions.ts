type Choice = { label: string; value: string }

const aliases: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  ai: 'artificial intelligence',
  go: 'go',
}

// Keep exact matches first for Enter, and separate from related results for bulk edits.
export function matchingOptions<T extends Choice>(
  items: T[],
  input: string,
  category?: (item: T) => string
) {
  const term = input.trim().toLowerCase()
  const exact: T[] = []
  const starts: T[] = []
  const contains: T[] = []
  for (const item of items) {
    const name = item.label.toLowerCase()
    const value = item.value.toLowerCase()
    const initials = item.label.match(/[A-Z]/g)?.join('').toLowerCase()
    if (
      term &&
      (name === term ||
        value === term ||
        value === aliases[term] ||
        (term.length > 1 && initials === term))
    )
      exact.push(item)
    else if (name.startsWith(term) || value.startsWith(term)) starts.push(item)
    else if (
      name.includes(term) ||
      value.includes(term) ||
      category?.(item).toLowerCase().includes(term)
    )
      contains.push(item)
  }
  return { exact, all: [...exact, ...starts, ...contains] }
}
