import { Card } from '../../components/Card'
import { useTheme, FOCUS_ACCENTS } from '../../context/ThemeProvider'
import type { FocusAccentId, UiLayoutId } from '../../ui/layoutMode'
import { CINEMATIC_APP_ICON_SRC } from '../../ui/cinematicBrand'
import { CinematicCharacterPicker } from './CinematicCharacterPicker'

const LAYOUT_OPTIONS: Array<{
  id: UiLayoutId
  name: string
  tagline: string
  thumb?: string
}> = [
  {
    id: 'focus',
    name: 'Diseño A · Focus',
    tagline: 'Óxido / dark gym actual. Se mantiene intacto.',
  },
  {
    id: 'cinematic',
    name: 'Diseño B · Cinematic',
    tagline: 'Azul eléctrico, glass e ilustraciones Ippo / Asta.',
    thumb: CINEMATIC_APP_ICON_SRC,
  },
]

export function ThemePicker() {
  const { focusAccent, setFocusAccent, uiLayout, setUiLayout } = useTheme()

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold">Diseño de la app</h2>
          <p className="mt-1 text-sm text-muted">
            Cambia entre Focus y Cinematic cuando quieras. Tu progreso, rutinas
            y PRs no se tocan.
          </p>
        </div>
        <div className="b-layout-picker">
          {LAYOUT_OPTIONS.map((opt) => {
            const active = uiLayout === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                className={[
                  'b-layout-picker__option',
                  active ? 'b-layout-picker__option--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => setUiLayout(opt.id)}
              >
                {opt.thumb ? (
                  <img
                    src={opt.thumb}
                    alt=""
                    className="b-layout-picker__thumb"
                  />
                ) : (
                  <span
                    className="b-layout-picker__thumb"
                    style={{
                      background:
                        'linear-gradient(135deg, #1a1410, #ea580c)',
                    }}
                    aria-hidden
                  />
                )}
                <span className="b-layout-picker__copy">
                  <p className="b-layout-picker__title">{opt.name}</p>
                  <p className="b-layout-picker__sub">{opt.tagline}</p>
                </span>
                {active ? (
                  <span className="b-layout-picker__badge">Activo</span>
                ) : null}
              </button>
            )
          })}
        </div>
      </Card>

      <CinematicCharacterPicker />

      {uiLayout === 'focus' ? (
        <Card className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">Acento Focus</h2>
            <p className="mt-1 text-sm text-muted">
              Por defecto: Óxido (dark gym). También lima, dark, blue, red,
              violet o teal. Solo aplica al Diseño A.
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(Object.keys(FOCUS_ACCENTS) as FocusAccentId[]).map((id) => {
              const accent = FOCUS_ACCENTS[id]
              const active = focusAccent === id
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setFocusAccent(id)}
                    className={[
                      'w-full rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                      active
                        ? 'border-brand ring-2 ring-brand/30 bg-brand-soft/30'
                        : 'border-line bg-surface hover:border-brand/40',
                    ].join(' ')}
                  >
                    <div className="mb-2 flex gap-1">
                      {accent.swatch.map((color) => (
                        <span
                          key={color}
                          className="h-6 flex-1 rounded-lg ring-1 ring-line"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="font-display font-bold text-fg">
                      {accent.name}
                    </p>
                    <p className="text-xs text-muted">{accent.tagline}</p>
                    {active ? (
                      <p className="mt-1 text-xs font-semibold text-brand">
                        Activo
                      </p>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
      ) : null}
    </div>
  )
}
