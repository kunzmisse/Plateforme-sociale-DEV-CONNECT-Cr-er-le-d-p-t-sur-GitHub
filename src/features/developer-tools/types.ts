export type ToolTab = 'api' | 'playground' | 'snippets' | 'monitor' | 'hosting'

export type CodeSnippet = {
  id: string
  title: string
  language: string
  code: string
  updatedAt: string
}

export type EndpointCheck = {
  id: string
  url: string
  status: 'idle' | 'checking' | 'online' | 'error'
  latency?: number
  statusCode?: number
  checkedAt?: string
  message?: string
}

export type ApiResponse = {
  status: number
  statusText: string
  duration: number
  body: string
  headers: Record<string, string>
  isJson: boolean
}
