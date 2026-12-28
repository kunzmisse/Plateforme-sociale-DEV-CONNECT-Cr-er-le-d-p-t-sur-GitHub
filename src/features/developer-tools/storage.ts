import type { CodeSnippet } from './types'

const STORAGE_KEY = 'dev-connect:snippets:v1'
const MAX_SNIPPETS = 100
const MAX_CODE_LENGTH = 100_000

export function readSnippets(): CodeSnippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is CodeSnippet =>
      !!item &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.language === 'string' &&
      typeof item.code === 'string' &&
      typeof item.updatedAt === 'string' &&
      item.code.length <= MAX_CODE_LENGTH
    ).slice(0, MAX_SNIPPETS)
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
