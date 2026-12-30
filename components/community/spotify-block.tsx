export const SPOTIFY_PLAYLIST_URL = 'https://open.spotify.com/playlist/0oTQUlODy0C4IZu6565NgN'

export function SpotifyBlock() {
  return (
    <section aria-labelledby="spotify-title" className="rounded-2xl border border-border bg-card p-4 lg:col-span-12">
      <h2 id="spotify-title" className="font-display text-2xl uppercase leading-none tracking-wide">
        🎵 Onze stream muziek
      </h2>
      <iframe
        src="https://open.spotify.com/embed/playlist/0oTQUlODy0C4IZu6565NgN?utm_source=generator&theme=0"
        width="100%"
        height="152"
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        title="Onze stream muziek op Spotify"
        className="mt-3 w-full rounded-xl"
        style={{ border: 0 }}
      />
    </section>
  )
}
