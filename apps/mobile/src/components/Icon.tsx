import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Çizgi (stroke) simgeler — TASARIM.md: emoji yok, sade çizgi simgeler. */
export type IconName =
  | 'menu'
  | 'back'
  | 'plan'
  | 'users'
  | 'pin'
  | 'map'
  | 'ban'
  | 'book'
  | 'team'
  | 'shop'
  | 'card'
  | 'text'
  | 'account'
  | 'plus'
  | 'close'
  | 'grid'
  | 'home'
  | 'leaf'
  | 'chevron'
  | 'search'
  | 'send'
  | 'clock'
  | 'language'
  | 'edit'
  | 'settings'
  | 'report'
  | 'drop'
  | 'help'
  | 'play'
  | 'mix';

const P: Record<IconName, React.ReactNode> = {
  menu: <Path d="M4 7h16M4 12h16M4 17h16" />,
  back: <Path d="M15 5l-7 7 7 7" />,
  plan: (
    <>
      <Path d="M7 3h10v18H7z" />
      <Path d="M10 8h4M10 12h4M10 16h2" />
    </>
  ),
  users: (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 010 7M18 14c2 .8 3 2.8 3 6" />
    </>
  ),
  pin: (
    <>
      <Path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
      <Circle cx={12} cy={10} r={2.5} />
    </>
  ),
  map: <Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" />,
  ban: (
    <>
      <Circle cx={12} cy={12} r={8} />
      <Path d="M6.5 6.5l11 11" />
    </>
  ),
  book: <Path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11" />,
  team: (
    <>
      <Circle cx={12} cy={8} r={3.5} />
      <Path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" />
    </>
  ),
  shop: <Path d="M4 9l1-5h14l1 5M4 9v11h16V9M4 9h16" />,
  card: (
    <>
      <Rect x={3} y={6} width={18} height={13} rx={2} />
      <Path d="M3 10h18" />
    </>
  ),
  text: <Path d="M4 7V5h12v2M10 5v14M7 19h6M15 12h6M18 12v7" />,
  account: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Circle cx={12} cy={10} r={3} />
      <Path d="M6.5 18.5c1.3-2 3.2-3 5.5-3s4.2 1 5.5 3" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  grid: (
    <>
      <Rect x={3.5} y={3.5} width={7} height={7} rx={1.5} />
      <Rect x={13.5} y={3.5} width={7} height={7} rx={1.5} />
      <Rect x={3.5} y={13.5} width={7} height={7} rx={1.5} />
      <Rect x={13.5} y={13.5} width={7} height={7} rx={1.5} />
    </>
  ),
  home: <Path d="M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-7h-6v7H4a1 1 0 01-1-1z" />,
  drop: <Path d="M12 3s6.5 6.8 6.5 11.5a6.5 6.5 0 01-13 0C5.5 9.8 12 3 12 3zM9 15.5a3 3 0 003 3" />,
  play: (
    <>
      <Rect x={3} y={5} width={18} height={14} rx={3.5} />
      <Path d="M10.5 9l4.5 3-4.5 3z" />
    </>
  ),
  mix: <Path d="M9 3h6M10 3v6l-5.6 9.4A2 2 0 006.1 21.5h11.8a2 2 0 001.7-3.1L14 9V3M7.2 15h9.6" />,
  leaf: (
    <Path d="M11 20a7 7 0 01-1.2-13.9C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.1-6" />
  ),
  chevron: <Path d="M9 6l6 6-6 6" />,
  search: (
    <>
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-3.5-3.5" />
    </>
  ),
  send: <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />,
  language: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  clock: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </>
  ),
  settings: <Path d="M4 6h9M17 6h3M13 4v4M4 12h3M11 12h9M7 10v4M4 18h11M19 18h1M15 16v4" />,
  help: (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M9.3 9.3a2.8 2.8 0 115 1.8c-.9.9-2.3 1.2-2.3 2.7M12 17v.2" />
    </>
  ),
  report: <Path d="M6 3h9l4 4v14H6zM9.5 12h6M9.5 16h6M9.5 8h2" />,
  edit: <Path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />,
};

export function Icon({
  name,
  size = 26,
  color = 'currentColor',
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {P[name]}
    </Svg>
  );
}
