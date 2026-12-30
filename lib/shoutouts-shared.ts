export const SHOUTOUT_NAME_MAX = 30
export const SHOUTOUT_TEXT_MAX = 140

export type Shoutout = { id: number; name: string; text: string }

export type AdminShoutout = Shoutout & {
  status: 'pending' | 'approved'
  createdAt: string
}
