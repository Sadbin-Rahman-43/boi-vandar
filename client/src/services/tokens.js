/**
 * Tokens service — wraps /api/tokens* and chapter-unlock endpoints.
 */
import api from './api'

export async function getTokenBalance() {
  const { data } = await api.get('/tokens/balance')
  return data.data
}

export async function purchaseTokens(amount) {
  const { data } = await api.post('/tokens/purchase', { amount })
  return data.data
}

export async function getUnlockedChapters() {
  const { data } = await api.get('/tokens/unlocked', { skipErrorToast: true })
  return data.data
}

export async function unlockChapter(chapterId) {
  const { data } = await api.post(`/chapters/${chapterId}/unlock`)
  return data.data
}

export async function checkChapterAccess(chapterId) {
  const { data } = await api.get(`/chapters/${chapterId}/access`)
  return data.data
}

/** Full chapter fetch for the Reader page (content, prev/next, access info). */
export async function getChapter(chapterId) {
  const { data } = await api.get(`/chapters/${chapterId}`, { skipErrorToast: true })
  return data.data
}
