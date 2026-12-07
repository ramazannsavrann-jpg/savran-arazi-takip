import { tr } from '@savran/i18n';
import { colors, fontFamily } from '@savran/theme';

/** Faz 0 iskeleti. Tanıtım sayfası Faz 14'te yapılır. */
export function App() {
  return (
    <main
      style={{
        fontFamily: `${fontFamily}, system-ui, sans-serif`,
        minHeight: '100vh',
        background: colors.page,
      }}
    >
      <header style={{ background: colors.navy, color: colors.white, padding: '32px 24px' }}>
        <p style={{ margin: 0, color: colors.bandMuted, fontWeight: 700, letterSpacing: 1.2 }}>
          {tr.plan.title.toLocaleUpperCase('tr-TR')}
        </p>
        <h1 style={{ margin: '12px 0 0', fontSize: 30, fontWeight: 800 }}>{tr.appName}</h1>
      </header>
      <p style={{ padding: 24, fontSize: 18, color: colors.text }}>{tr.common.comingSoon}</p>
    </main>
  );
}
