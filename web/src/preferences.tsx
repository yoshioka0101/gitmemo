import { useEffect } from 'react'
import { type Option, usePreference } from './usePreference'

export function Select<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
}) {
  return (
    <label className="picker">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </label>
  )
}

// 書体と配色は <html data-font / data-theme> に出し、CSS 側で切り替える。
// index.html の先頭のスクリプトも同じキーを読んで、読み込み時のちらつきを防ぐ。
const FONTS = [
  { id: 'sans', label: 'ゴシック' },
  { id: 'serif', label: '明朝' },
  { id: 'rounded', label: '丸ゴシック' },
  { id: 'system', label: 'システム' },
] as const

const THEMES = [
  { id: 'auto', label: '自動' },
  { id: 'light', label: 'ライト' },
  { id: 'dark', label: 'ダーク' },
] as const

export function DisplaySettings() {
  const [font, setFont] = usePreference('font', FONTS, 'sans')
  const [theme, setTheme] = usePreference('theme', THEMES, 'auto')

  useEffect(() => {
    document.documentElement.dataset.font = font
  }, [font])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <>
      <Select label="書体" value={font} options={FONTS} onChange={setFont} />
      <Select label="配色" value={theme} options={THEMES} onChange={setTheme} />
    </>
  )
}
