export type VideoRecord = {
  id: string
  title: string
  description?: string
  dataUrl: string
  createdAt: number
}

const VIDEOS_KEY = 'amira_videos_v1'

export function listVideos(): VideoRecord[] {
  try {
    return JSON.parse(localStorage.getItem(VIDEOS_KEY) || '[]') as VideoRecord[]
  } catch {
    return []
  }
}

export function saveVideo(video: VideoRecord) {
  const all = listVideos()
  all.unshift(video)
  localStorage.setItem(VIDEOS_KEY, JSON.stringify(all))
}

export function getVideo(id: string): VideoRecord | undefined {
  return listVideos().find(v => v.id === id)
}

export function saveComment(videoId: string, author: string, text: string) {
  const key = `comments_${videoId}`
  const comments = JSON.parse(localStorage.getItem(key) || '[]')
  comments.push({ author, text, createdAt: Date.now() })
  localStorage.setItem(key, JSON.stringify(comments))
}

export function listComments(videoId: string) {
  const key = `comments_${videoId}`
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch { return [] }
}
