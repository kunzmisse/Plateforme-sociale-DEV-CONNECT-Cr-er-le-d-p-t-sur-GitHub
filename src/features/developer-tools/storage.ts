import type { CodeSnippet } from './types'

const STORAGE_KEY = 'dev-connect:snippets:v1'
const LEGACY_STORAGE_KEY = 'dc-dev-snippets'
const MAX_SNIPPETS = 100
const MAX_CODE_LENGTH = 100_000

export function readSnippets(): CodeSnippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const snippets = parsed.flatMap((entry): CodeSnippet[] => {
      if (!entry || typeof entry !== 'object') return []
      const item = entry as Record<string, unknown>
      const updatedAt = typeof item.updatedAt === 'string'
        ? item.updatedAt
        : typeof item.createdAt === 'string' ? item.createdAt : null
      if (
        typeof item.id !== 'string' ||
        typeof item.title !== 'string' ||
        typeof item.language !== 'string' ||
        typeof item.code !== 'string' ||
        !updatedAt ||
        item.code.length > MAX_CODE_LENGTH
      ) return []
      return [{ id: item.id, title: item.title, language: item.language, code: item.code, updatedAt }]
    }).slice(0, MAX_SNIPPETS)

    // Keep the old key intact; copy validated records to the new versioned key.
    if (!localStorage.getItem(STORAGE_KEY) && snippets.length) writeSnippets(snippets)
    return snippets
  } catch {
    return []
  }
}

export function writeSnippets(snippets: CodeSnippet[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snippets.slice(0, MAX_SNIPPETS)))
    return true
  } catch {
    return false
  }
}
