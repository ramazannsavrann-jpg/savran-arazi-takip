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
  | 'close';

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
};

export function Icon({
  name,
  size = 26,
  color = 'currentColor',
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {P[name]}
    </Svg>
  );
}
