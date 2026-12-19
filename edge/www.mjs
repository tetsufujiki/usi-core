export default {
  fetch(request) {
    const url = new URL(request.url)
    if (url.hostname !== 'www.united-studio.com') return new Response(null, {status:404})
    url.protocol = 'https:'
    url.host = 'united-studio.com'
    url.port = ''
    return Response.redirect(url.href, 308)
  }
}
