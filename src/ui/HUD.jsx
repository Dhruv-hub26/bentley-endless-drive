import { useEffect, useState } from 'react'
import { Camera, Gauge, RotateCcw, Shield, Volume2, VolumeX, Zap } from 'lucide-react'
import { game, resetGame, subscribe } from '../game/store'

function Keycap({ label, active }) {
  return <span className={`keycap${active ? ' on' : ''}`}>{label}</span>
}

export function HUD() {
  const [, setTick] = useState(0)
  useEffect(() => subscribe(() => setTick((n) => n + 1)), [])

  const kmh = Math.abs(game.speed) * 3.6
  const shown = Math.round(kmh)
  const gear = game.speed > 0.6 ? 'D' : game.speed < -0.6 ? 'R' : 'N'
  const arc = Math.PI * 52
  const pct = Math.min(1, kmh / 240)
  const lineOpacity = game.boosting ? 0.62 : Math.max(0, (kmh - 110) / 180) * 0.4

  return (
    <>
      <div className="speedlines" style={{ opacity: lineOpacity }} />
      <div className="vignette" />
      <div className="hitflash" style={{ opacity: game.flash * 0.55 }} />

      <div className="hud">
        <div className="panel speed-panel">
          <div className="brand">
            <Gauge size={16} />
            <span>NIGHT RUN</span>
          </div>
          <div className="speedo">
            <svg viewBox="0 0 140 86" className="arc">
              <path
                d="M14 74 A52 52 0 0 1 126 74"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M14 74 A52 52 0 0 1 126 74"
                fill="none"
                stroke={game.boosting ? '#ffb15a' : '#f2efe6'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={`${arc} ${arc}`}
                strokeDashoffset={arc * (1 - pct)}
              />
            </svg>
            <div className="speed-readout">
              <strong>{shown}</strong>
              <em>KM/H</em>
            </div>
          </div>
          <div className="meta-row">
            <span className="gear">{gear}</span>
            <span>{(game.distance / 1000).toFixed(2)} KM</span>
          </div>
        </div>

        <div className="panel nitro-panel">
          <div className="row-label">
            <Zap size={15} />
            <span>NITRO</span>
            <b>{Math.round(game.nitro * 100)}</b>
          </div>
          <div className={`bar${game.boosting ? ' hot' : ''}`}>
            <i style={{ width: `${game.nitro * 100}%` }} />
          </div>
          <p>Hold space · 240 KM/H</p>
        </div>

        <div className="panel status-panel">
          <div className="row-label">
            <Shield size={15} />
            <span>{game.invuln > 0 ? 'SHIELD' : 'HITS'}</span>
          </div>
          <div className="pips">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < game.hits ? 'lost' : 'ok'} />
            ))}
          </div>
          <small>{game.invuln > 0 ? 'Invulnerable' : `${Math.max(0, 3 - game.hits)} contacts left`}</small>
        </div>

        <div className="hint-wrap">
          {!game.driven && !game.over && <div className="start-hint">Hold W or ↑ to drive</div>}
          <div className="hints">
            <Keycap label="W" active={game.input.f} />
            <Keycap label="A" active={game.input.l} />
            <Keycap label="S" active={game.input.b} />
            <Keycap label="D" active={game.input.r} />
            <Keycap label="SPACE" active={game.input.n} />
            <span className="hint-note">steer · brake · nitro</span>
          </div>
        </div>

        <div className="toggles">
          <button
            type="button"
            onClick={() => {
              game.view = game.view === 'chase' ? 'hood' : 'chase'
              setTick((n) => n + 1)
            }}
          >
            <Camera size={16} />
            {game.view === 'chase' ? 'Chase' : 'Hood'}
            <kbd>C</kbd>
          </button>
          <button
            type="button"
            onClick={() => {
              game.muted = !game.muted
              setTick((n) => n + 1)
            }}
          >
            {game.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {game.muted ? 'Muted' : 'Audio'}
            <kbd>M</kbd>
          </button>
        </div>

        <p className="credit">Blue Train Bentley</p>
      </div>

      {game.over && (
        <div className="modal">
          <div className="modal-card">
            <p className="eyebrow">Bodywork spent</p>
            <h2>Run over</h2>
            <p>
              {(game.distance / 1000).toFixed(2)} km at a best glance of {shown} km/h.
            </p>
            <button
              type="button"
              onClick={(e) => {
                resetGame()
                e.currentTarget.blur()
              }}
            >
              <RotateCcw size={16} />
              Restart
            </button>
            <small>Enter or R</small>
          </div>
        </div>
      )}
    </>
  )
}
