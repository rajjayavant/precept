// Injected into every page of the demo recording: a caption bar, a full-screen title card and a
// visible mouse pointer (headless video has none). State lives in sessionStorage so it survives
// page navigations. Plain DOM on <html>, outside the React root, so hydration never sees it.
export const OVERLAY_SCRIPT = `
(() => {
  const KEY = 'demo-overlay'
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}') } catch { return {} } }
  const css = \`
    #demo-cap { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 2147483646;
      max-width: 980px; width: max-content; padding: 14px 22px; border-radius: 14px;
      background: rgba(7,8,10,0.92); border: 1px solid rgba(255,255,255,0.14); color: #f9f9f9;
      font: 500 21px/30px Inter, system-ui, sans-serif; letter-spacing: -0.005em; text-align: center;
      box-shadow: 0 10px 40px rgba(0,0,0,0.45); transition: opacity 180ms ease; pointer-events: none; }
    #demo-cap[data-empty="1"] { opacity: 0; }
    #demo-cap b { color: #55b3ff; font-weight: 600; }
    #demo-cap .step { display: block; font: 600 12px/16px Inter, system-ui, sans-serif; letter-spacing: 0.08em;
      text-transform: uppercase; color: #ff6363; margin-bottom: 4px; }
    #demo-card { position: fixed; inset: 0; z-index: 2147483645; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 18px; background: rgba(7,8,10,0.96); color: #f9f9f9;
      font-family: Inter, system-ui, sans-serif; text-align: center; transition: opacity 300ms ease; pointer-events: none; }
    #demo-card[data-empty="1"] { opacity: 0; }
    #demo-card h1 { font-size: 76px; line-height: 1; font-weight: 600; letter-spacing: -0.03em; margin: 0; }
    #demo-card p { font-size: 28px; line-height: 40px; color: #cecece; margin: 0; max-width: 900px; }
    #demo-card small { font-size: 18px; color: #9c9c9d; margin-top: 10px; }
    #demo-card .bars { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
    #demo-card .bars i { display: block; height: 16px; border-radius: 99px; background: #6b6f75; width: 70px; }
    #demo-card .bars i:first-child { background: #ff6363; width: 104px; }
    #demo-cursor { position: fixed; left: 0; top: 0; width: 22px; height: 22px; z-index: 2147483647; pointer-events: none;
      transform: translate(-100px, -100px); }
    #demo-cursor svg { filter: drop-shadow(0 1px 2px rgba(0,0,0,0.6)); }
    #demo-cursor.down::after { content: ''; position: absolute; left: -14px; top: -14px; width: 28px; height: 28px;
      border-radius: 50%; background: rgba(85,179,255,0.35); }
  \`
  function mount() {
    if (document.getElementById('demo-cap')) return
    const style = document.createElement('style'); style.textContent = css
    const cap = document.createElement('div'); cap.id = 'demo-cap'
    const card = document.createElement('div'); card.id = 'demo-card'
    const cursor = document.createElement('div'); cursor.id = 'demo-cursor'
    cursor.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.6-6.9L4 20z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>'
    document.documentElement.append(style, card, cap, cursor)
    const s = read()
    window.__demoSet(s)
    if (s.x != null) cursor.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px)'
    addEventListener('mousemove', (e) => {
      cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'
      const cur = read(); cur.x = e.clientX; cur.y = e.clientY; sessionStorage.setItem(KEY, JSON.stringify(cur))
    }, true)
    addEventListener('mousedown', () => cursor.classList.add('down'), true)
    addEventListener('mouseup', () => setTimeout(() => cursor.classList.remove('down'), 150), true)
  }
  window.__demoSet = (patch) => {
    const s = Object.assign(read(), patch); sessionStorage.setItem(KEY, JSON.stringify(s))
    const cap = document.getElementById('demo-cap'), card = document.getElementById('demo-card')
    if (!cap || !card) return
    cap.innerHTML = s.caption ? (s.step ? '<span class="step">' + s.step + '</span>' : '') + s.caption : ''
    cap.dataset.empty = s.caption ? '0' : '1'
    card.innerHTML = s.card ? '<div class="bars"><i></i><i></i><i></i></div><h1>' + s.card.title + '</h1><p>' + s.card.text + '</p>' + (s.card.small ? '<small>' + s.card.small + '</small>' : '') : ''
    card.dataset.empty = s.card ? '0' : '1'
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount()
})()
`
