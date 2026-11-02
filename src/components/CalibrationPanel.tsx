import { RotateCcw } from 'lucide-react'
import type { Ref } from 'react'
import type { CalibrationProfile } from '../types'

type Props = {
  panelRef?: Ref<HTMLElement>
  profile: CalibrationProfile
  twoPointMode: boolean
  anchorCount: number
  twoPointHint: string | null
  onOffsetChange: (delta: number) => void
  onSpeedChange: (delta: number) => void
  onToggleTwoPoint: () => void
  onClearAnchors: () => void
  onResetCalibration: () => void
  onResetTimer: () => void
}

const TWO_POINT_STEPS = [
  'Нажмите SYNC на строке, которую поёте сейчас.',
  'Спойте дальше и нажмите SYNC ещё раз — темп посчитается сам.'
]

export default function CalibrationPanel({
  panelRef,
  profile,
  twoPointMode,
  anchorCount,
  twoPointHint,
  onOffsetChange,
  onSpeedChange,
  onToggleTwoPoint,
  onClearAnchors,
  onResetCalibration,
  onResetTimer
}: Props) {
  return (
    <section className="calibration-panel" ref={panelRef}>
      <div className="calibration-head">
        <div>
          <div className="panel-title">Calibration</div>
          <div className="panel-subtitle">
            Профиль «{profile.name}» — сохраняется автоматически
          </div>
        </div>
        <button
          className="pill-button reset-calibration"
          aria-label="Сбросить калибровку"
          onClick={onResetCalibration}
        >
          <RotateCcw size={16} />
          Сбросить
        </button>
      </div>

      <div className="metric">
        <div>
          <div className="metric-label">Offset</div>
          <div className="metric-value">
            {profile.offset >= 0 ? '+' : ''}
            {profile.offset.toFixed(2)} s
          </div>
        </div>
        <div className="step-buttons">
          <button onClick={() => onOffsetChange(-0.2)}>−0.2</button>
          <button onClick={() => onOffsetChange(0.2)}>+0.2</button>
        </div>
      </div>

      <div className="metric">
        <div>
          <div className="metric-label">Text speed</div>
          <div className="metric-value">{(profile.speed * 100).toFixed(1)}%</div>
        </div>
        <div className="step-buttons">
          <button onClick={() => onSpeedChange(-0.001)}>−0.1%</button>
          <button onClick={() => onSpeedChange(0.001)}>+0.1%</button>
        </div>
      </div>

      <div className="two-point">
        <label className="two-point-toggle">
          <input type="checkbox" checked={twoPointMode} onChange={onToggleTwoPoint} />
          <span>Калибровка по двум точкам</span>
        </label>

        {twoPointMode && (
          <div className="two-point-body">
            <ol className="two-point-steps">
              {TWO_POINT_STEPS.map((step, index) => (
                <li key={step} className={anchorCount > index ? 'done' : undefined}>
                  {step}
                </li>
              ))}
            </ol>
            {twoPointHint && <div className="two-point-hint">{twoPointHint}</div>}
            <button
              className="pill-button"
              onClick={onClearAnchors}
              disabled={!anchorCount}
            >
              Сбросить точки
            </button>
          </div>
        )}
      </div>

      <button className="reset-timer" onClick={onResetTimer}>
        Reset song timer
      </button>
    </section>
  )
}
