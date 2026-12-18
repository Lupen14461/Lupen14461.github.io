(() => {
  const preferred = 'st.language.v1'
  const here = document.documentElement.lang
  const alternate = document.querySelector('link[hreflang="zh-CN"]')
  try {
    if (here === 'en' && localStorage.getItem(preferred) === 'zh-CN' && alternate && location.protocol !== 'file:') {
      location.replace(alternate.href + location.search + location.hash)
    }
  } catch {}
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.language a').forEach(link => {
      const page = link.href
      const sync = () => { link.href = page + location.search + location.hash }
      sync()
      addEventListener('hashchange',sync)
      link.addEventListener('click', () => {
        try { localStorage.setItem(preferred,link.lang) } catch {}
      })
    })
  })
})()

