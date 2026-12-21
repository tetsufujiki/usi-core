if (location.origin === 'https://united-studio.com' && window.self === window.top) {
  const statusText = document.getElementById('status')
  const enable = document.getElementById('enable')
  const disable = document.getElementById('disable')
  function show(expected) {
    const active = /(?:^|;\s*)usi_staff_optout=1(?:;|$)/.test(document.cookie)
    enable.disabled = active
    disable.disabled = !active
    statusText.textContent = typeof expected === 'boolean' && active !== expected
      ? '変更できませんでした。Cookieの設定をご確認ください。'
      : active ? '常時除外はオンです。' : '常時除外はオフです。'
  }
  function update(active) {
    document.cookie = 'usi_staff_optout=1; Domain=united-studio.com; Path=/; Max-Age=' +
      (active ? 31536000 : 0) + '; Secure; SameSite=Lax'
    show(active)
  }
  enable.onclick = () => update(true)
  disable.onclick = () => update(false)
  window.addEventListener('pageshow', show)
  show()
}
