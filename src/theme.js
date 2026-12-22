// Giao diện sáng hoặc tối. Lựa chọn lưu trên trình duyệt; mặc định là tối.
const KEY = 'estateone-theme'
const read = () => { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark' } catch { return 'dark' } }
const listeners = new Set()
export const theme = {
  value: read(),
  set(next) {
    this.value = next === 'light' ? 'light' : 'dark'
    try { localStorage.setItem(KEY, this.value) } catch { /* trình duyệt chặn lưu thì vẫn đổi cho phiên này */ }
    document.documentElement.dataset.theme = this.value
    listeners.forEach(tell => tell())
  },
  toggle() { this.set(this.value === 'light' ? 'dark' : 'light') },
  subscribe(tell) { listeners.add(tell); return () => listeners.delete(tell) }
}
document.documentElement.dataset.theme = theme.value
