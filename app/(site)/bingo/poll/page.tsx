import { permanentRedirect } from 'next/navigation'

export default function OldPollPage() {
  permanentRedirect('/stemmen')
}
