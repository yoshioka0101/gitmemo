import { useEffect, useState } from 'react'

// 書体の候補。CSS 側で [data-font="..."] ごとに font-family を切り替える。
const FONTS = [
  { id: 'sans', label: 'ゴシック' },
  { id: 'serif', label: '明朝' },
  { id: 'rounded', label: '丸ゴシック' },
  { id: 'system', label: 'システム' },
] as const

type FontId = (typeof FONTS)[number]['id']
const STORAGE_KEY = 'gitmemo:font'

function savedFont(): FontId {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (FONTS.some((font) => font.id === value)) return value as FontId
  } catch {
    // ストレージが使えないときは既定の書体にする
  }
  return 'sans'
}

export default function FontPicker() {
  const [font, setFont] = useState<FontId>(savedFont)

  useEffect(() => {
    document.documentElement.dataset.font = font
    try {
      localStorage.setItem(STORAGE_KEY, font)
    } catch {
      // 保存できなくても表示は切り替わる
    }
  }, [font])

  return (
    <label className="font-picker">
      <span>書体</span>
      <select value={font} onChange={(e) => setFont(e.target.value as FontId)}>
        {FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
      </select>
    </label>
  )
}
