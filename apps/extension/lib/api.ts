const API_BASE = "http://localhost:3000"

export interface AuthStatus {
  authenticated: boolean
  hasReferenceCv: boolean
  plan?: "FREE" | "STANDARD" | "PREMIUM"
  user?: { id: string; email: string }
}

export interface ProfileCompleteness {
  hasContact: boolean
  hasAddress: boolean
  hasProfileLink: boolean
  isComplete: boolean
}

export interface GenerateSummary {
  matchScore: number
  fitScore?: number
  strengths?: string[]
  gaps?: string[]
  targetRoleTitle: string
  notesForUser: string[]
  summary: string
}

export interface GenerateResult {
  success: boolean
  jobRecordId: string
  generatedCvId: string
  cached: boolean
  summary?: GenerateSummary
}

export async function checkAuthStatus(
  signal?: AbortSignal
): Promise<AuthStatus> {
  const res = await fetch(`${API_BASE}/api/auth/status`, {
    credentials: "include",
    signal
  })

  if (!res.ok) {
    if (res.status === 401) {
      return { authenticated: false, hasReferenceCv: false }
    }
    throw new Error(`Auth check failed: ${res.statusText}`)
  }

  return res.json()
}

export async function generateCv(
  data: { url: string; pageTitle?: string; jobText: string },
  signal?: AbortSignal
): Promise<GenerateResult> {
  const res = await fetch(`${API_BASE}/api/cv/generate`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || "Generation failed")
  }

  return res.json()
}

export function getDownloadUrl(generatedCvId: string): string {
  return `${API_BASE}/api/cv/download/${generatedCvId}`
}

export function getJobDetailUrl(jobRecordId: string): string {
  return `${API_BASE}/app/job/${jobRecordId}`
}

export function getLoginUrl(): string {
  return `${API_BASE}/login`
}

export function getUploadCvUrl(): string {
  return `${API_BASE}/app/upload-cv`
}

export function getSettingsUrl(): string {
  return `${API_BASE}/app/settings`
}

export async function checkProfileCompleteness(
  signal?: AbortSignal
): Promise<ProfileCompleteness> {
  const res = await fetch(`${API_BASE}/api/profile/completeness`, {
    credentials: "include",
    signal
  })

  if (!res.ok) {
    return { hasContact: false, hasAddress: false, hasProfileLink: false, isComplete: false }
  }

  return res.json()
}
