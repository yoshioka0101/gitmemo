import { useEffect, useState } from 'react'

export type Option<T extends string> = { id: T; label: string }

// 選択肢を localStorage に覚える。保存できない環境でも既定値で動く。
export function usePreference<T extends string>(key: string, options: readonly Option<T>[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(`gitmemo:${key}`)
      if (options.some((option) => option.id === saved)) return saved as T
    } catch {
      // ストレージが使えないときは既定値
    }
    return fallback
  })

  useEffect(() => {
    try {
      localStorage.setItem(`gitmemo:${key}`, value)
    } catch {
      // 保存できなくても表示は切り替わる
    }
  }, [key, value])

  return [value, setValue] as const
}

export const SORT_ORDERS = [
  { id: 'desc', label: '新しい順' },
  { id: 'asc', label: '古い順' },
] as const
