import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'

export function Loader() {
  const { progress, active } = useProgress()
  const [phase, setPhase] = useState('loading')

  useEffect(() => {
    if (phase !== 'loading') return undefined
    if (progress >= 100 && !active) {
      const timer = setTimeout(() => setPhase('out'), 280)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [progress, active, phase])

  useEffect(() => {
    if (phase !== 'out') return undefined
    const timer = setTimeout(() => setPhase('gone'), 520)
    return () => clearTimeout(timer)
  }, [phase])

  if (phase === 'gone') return null

  const value = Math.min(100, Math.max(0, progress))

  return (
    <div className={`loader ${phase === 'out' ? 'out' : ''}`}>
      <div className="loader-card">
        <p className="eyebrow">Chassis</p>
        <h1>Blue Train</h1>
        <p className="loader-copy">Warming the Bentley for the night highway.</p>
        <div className="loader-bar">
          <i style={{ width: `${value}%` }} />
        </div>
        <div className="loader-meta">
          <span>{value.toFixed(0)}%</span>
          <span>28 MB model</span>
        </div>
      </div>
    </div>
  )
}
