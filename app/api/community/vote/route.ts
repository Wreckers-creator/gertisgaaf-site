export function POST() {
  return Response.json({ error: 'Stemmen op ideeën is uitgeschakeld' }, { status: 410 })
}
