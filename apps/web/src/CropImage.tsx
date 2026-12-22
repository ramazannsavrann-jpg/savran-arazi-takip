import { cropKind, splitCrops, type CropKind } from '@savran/shared';
import { useId, type ReactElement } from 'react';

/** Ürün resimleri: uygulamadakiyle aynı çizimler (apps/mobile/src/components/CropImage.tsx); biri değişirse ikisi de değişir. */
const ART: Record<CropKind, (id: string) => ReactElement> = {
  tomato: (id) => (
    <>
      <defs>
        <radialGradient id={id} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#FF8A66" />
          <stop offset="0.42" stopColor="#E4402B" />
          <stop offset="1" stopColor="#A81E17" />
        </radialGradient>
      </defs>
      <circle cx="43" cy="33" r="14.5" fill="#B5281C" />
      <path d="M43 19c2-5 1-8-2-11" stroke="#2E8240" strokeWidth="3" strokeLinecap="round" fill="none" />
      <g transform="translate(43 21) scale(.72)">
        <path
          d="M0 0C-2-4-7-6-12-4c4 0 6 2 8 4-4 0-7 2-9 6 3-2 6-3 9-2-1 3-1 6 1 9 0-3 1-6 3-7 2 2 4 5 4 8 2-3 2-7 0-9 3-1 6 0 9 2-2-4-5-6-9-6 2-3 5-4 8-4-5-2-10-1-12 3z"
          fill="#2E8240"
        />
      </g>
      <ellipse cx="25" cy="39" rx="19" ry="17.5" fill={`url(#${id})`} />
      <path d="M25 23c0-6 3-10 8-13" stroke="#2E8240" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <g transform="translate(25 24)">
        <path
          d="M0 0C-2-4-7-6-12-4c4 0 6 2 8 4-4 0-7 2-9 6 3-2 6-3 9-2-1 3-1 6 1 9 0-3 1-6 3-7 2 2 4 5 4 8 2-3 2-7 0-9 3-1 6 0 9 2-2-4-5-6-9-6 2-3 5-4 8-4-5-2-10-1-12 3z"
          fill="#2E8240"
        />
      </g>
      <path
        d="M11 38c.5-4 2.5-7 5.5-8.5"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  pepper: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#B9E35B" />
          <stop offset="0.45" stopColor="#74B22A" />
          <stop offset="1" stopColor="#3C7A1C" />
        </linearGradient>
      </defs>
      <path
        d="M37 20c9-2 16 3 16 12 0 12-14 24-37 27-3 .4-4-3.2-1.2-4.4C27 49.5 30 43 27 36c-3-7 1-14 10-16z"
        fill={`url(#${id})`}
      />
      <path d="M44 24c5 8-1 20-17 29 15-5 24-15 23-23-.4-3.5-3-6-6-6z" fill="#3C7A1C" fillOpacity=".45" />
      <path
        d="M33 27c-1.5 2.5-1.5 5 0 8"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M31 22c3-4 12-6 17-1-3 1-5 1-7 3-3-2-6-2-10-2z" fill="#2F6E22" />
      <path d="M39 20c0-6 3-10 9-12" stroke="#2F6E22" strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </>
  ),
  cucumber: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5DB36B" />
          <stop offset="0.45" stopColor="#2C7D45" />
          <stop offset="1" stopColor="#14532D" />
        </linearGradient>
      </defs>
      <g transform="rotate(-38 32 32)">
        <rect x="3" y="20" width="56" height="20" rx="10" fill={`url(#${id})`} />
        <path
          d="M12 25.5h30M16 33h30"
          stroke="#A9DDB0"
          strokeOpacity="0.55"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="9 5"
        />
        <path d="M59 30h5" stroke="#86A93C" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="44" cy="46" r="13.5" fill="#1F6B3A" />
      <circle cx="44" cy="46" r="11.3" fill="#DDF3C4" />
      <circle cx="44" cy="46" r="7" fill="#B9E29A" />
      <g fill="#F7FCE9">
        <ellipse cx="44" cy="41.5" rx="1.3" ry="2.4" />
        <ellipse cx="44" cy="50.5" rx="1.3" ry="2.4" />
        <ellipse cx="39.5" cy="46" rx="2.4" ry="1.3" />
        <ellipse cx="48.5" cy="46" rx="2.4" ry="1.3" />
      </g>
    </>
  ),
  eggplant: (id) => (
    <>
      <defs>
        <radialGradient id={id} cx="0.32" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#A583DE" />
          <stop offset="0.4" stopColor="#5E3799" />
          <stop offset="1" stopColor="#331A5E" />
        </radialGradient>
      </defs>
      <path
        d="M42 19c9 4 14 14 10 25-5 13-19 18-31 14C8 53.5 5 43 12 36c7-6 14-6 18-12 3-4.5 7-7 12-5z"
        fill={`url(#${id})`}
      />
      <path
        d="M15 43c1-4 5-6 10-7.5"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M31 23c-1-8 5-14 13-13 8 .8 13 7 12 15-4-3-8-2.5-11 1-4-4-9-5-14-3z" fill="#3B8A4A" />
      <path d="M47 12c0-4 2-7 6-8" stroke="#2B6B39" strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </>
  ),
  zucchini: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D6EC9C" />
          <stop offset="0.5" stopColor="#9CC655" />
          <stop offset="1" stopColor="#668F2B" />
        </linearGradient>
      </defs>
      <g transform="rotate(-38 32 32)">
        <path
          d="M14 19c12 0 24 2 38 6 4 1.2 6 3.5 6 7s-2 5.8-6 7c-14 4-26 6-38 6C6 45 1 40 1 32s5-13 13-13z"
          fill={`url(#${id})`}
        />
        <path
          d="M12 25c11-1 22 .6 34 3.5"
          stroke="#F3FBDD"
          strokeOpacity="0.75"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M57 32h6" stroke="#4F7A2C" strokeWidth="7" strokeLinecap="round" />
      </g>
    </>
  ),
  bean: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8FD36B" />
          <stop offset="1" stopColor="#3B8A3A" />
        </linearGradient>
      </defs>
      <path
        d="M9 50C11 30 24 13 46 9c3.2-.5 4.3 3 1.7 4.6C31 23 21 34 15 51c-1.6 3.5-6.4 2.5-6-1z"
        fill="#2F7D3B"
      />
      <path
        d="M20 56c5-19 17-31 34-36 3-.8 4.3 2.7 1.8 4.4C43 33 34 43 26 57.5c-1.8 3.2-6.9 2.2-6-1.5z"
        fill={`url(#${id})`}
      />
      <g fill="#D7F2BE" fillOpacity=".85">
        <circle cx="30" cy="46" r="2.6" />
        <circle cx="37" cy="37.5" r="2.6" />
        <circle cx="45.5" cy="30" r="2.6" />
      </g>
      <path d="M47 9l5-4" stroke="#2F6E22" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  other: (id) => (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6CC06A" />
          <stop offset="1" stopColor="#1F6E3C" />
        </linearGradient>
      </defs>
      <path d="M31 58c0-9 0-14 1-22" stroke="#1F6E3C" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M31 41C16 41 8 32 7 18c14 0 23 7 24 23z" fill="#2E8240" />
      <path d="M31 36C31 20 41 10 58 9c0 17-10 27-27 27z" fill={`url(#${id})`} />
      <path
        d="M13 23c6 3 12 8 16 15M52 14c-8 4-15 11-19 19"
        stroke="#C9EBC0"
        strokeOpacity="0.7"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
};
const BG: Record<CropKind, string> = {
  tomato: '#FFDCD3',
  pepper: '#E9F5C9',
  cucumber: '#D3EEDA',
  eggplant: '#E6DAF6',
  zucchini: '#EEF5D3',
  bean: '#DDF3D6',
  other: '#D8EFDC',
};

/** Renkli zeminde ürün resmi; arazide birden çok ürün varsa ilkinin resmi ve "+1". Hep ürün adıyla birlikte durur. */
export function CropBox({
  crop,
  size = 48,
  className = '',
  plain = false,
}: {
  crop: string | null | undefined;
  size?: number;
  className?: string;
  plain?: boolean;
}) {
  const id = `urun${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const crops = splitCrops(crop);
  const kind = cropKind(crops[0]);
  return (
    <span
      className={`crop-box ${className}`}
      style={plain ? undefined : { background: BG[kind] }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 64 64">
        {ART[kind](id)}
      </svg>
      {crops.length > 1 ? <span className="crop-more">+{crops.length - 1}</span> : null}
    </span>
  );
}

export function RowArrow() {
  return (
    <svg className="row-arrow" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 5l7 7-7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
