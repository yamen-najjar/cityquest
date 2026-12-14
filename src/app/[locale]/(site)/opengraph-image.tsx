import { ImageResponse } from 'next/og';

// Generated once at build time as a PNG, the format link previews accept.
// The preview is language-neutral. Localized headings and descriptions come from the page metadata.
export const alt = 'CityQuest';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 90px',
          background: 'linear-gradient(180deg, #060B16 0%, #0B1324 60%, #1C2E4A 100%)',
          color: '#F8F4EC',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: 120,
            top: 60,
            width: 220,
            height: 220,
            borderRadius: 9999,
            background: 'radial-gradient(circle, #F6E6C2 0%, #F6E6C2 22%, rgba(221,182,106,.45) 40%, rgba(221,182,106,0) 70%)',
          }}
        />
        <div style={{ display: 'flex', fontSize: 104, fontWeight: 700, letterSpacing: -2 }}>
          City<span style={{ color: '#DDB66A' }}>Quest</span>
        </div>
        <svg width="780" height="155" viewBox="0 0 780 155">
          <path d="M25 92 H151 L225 18 H336 L445 127 H562 L640 49 H742" fill="none" stroke="#DDB66A" strokeWidth="5" strokeDasharray="12 10" />
          {[ [25, 92], [225, 18], [445, 127], [640, 49], [742, 49] ].map(([x, y]) =>
            <circle key={x} cx={x} cy={y} r={13} fill="#101A2D" stroke="#F8F4EC" strokeWidth="6" />)}
        </svg>
      </div>
    ),
    size,
  );
}
