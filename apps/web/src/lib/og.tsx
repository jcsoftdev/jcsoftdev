/**
 * Dynamic Open Graph image renderer.
 *
 * Pipeline: JSX → satori (SVG) → @resvg/resvg-js (PNG).
 * Fonts (Inter Regular + Bold WOFF) are served from /public/fonts/ and
 * fetched once per server start, then cached in module scope.
 */

import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

const COLORS = {
  board: '#080d13',
  textPrimary: '#f0f4f7',
  textSecondary: '#b7bfc7',
  accent: '#00a2ff',
};

const TRACE_PATH = 'M0 4H700L748 52H1041';
const TRACE_PAD = { x: 1048, y: 52, radius: 7 };

let cachedFonts: { regular: ArrayBuffer; bold: ArrayBuffer } | null = null;

async function loadFonts(origin: string): Promise<{
  regular: ArrayBuffer;
  bold: ArrayBuffer;
}> {
  if (cachedFonts) return cachedFonts;

  const [regular, bold] = await Promise.all([
    fetch(new URL('/fonts/og-inter-regular.woff', origin)).then((r) => r.arrayBuffer()),
    fetch(new URL('/fonts/og-inter-bold.woff', origin)).then((r) => r.arrayBuffer()),
  ]);

  cachedFonts = { regular, bold };
  return cachedFonts;
}

export interface OgRenderInput {
  title: string;
  description?: string | undefined;
  eyebrow?: string | undefined;
  origin: string;
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

function template({
  title,
  description,
  eyebrow,
}: {
  title: string;
  description: string | null;
  eyebrow: string | null;
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: COLORS.board,
        fontFamily: 'Inter',
        position: 'relative',
        padding: '56px 72px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 26,
          color: COLORS.textSecondary,
        }}
      >
        <span style={{ color: COLORS.textPrimary, fontWeight: 700 }}>jcsoftdev</span>
        {eyebrow && <span>{eyebrow}</span>}
      </div>

      {/* Spacer pushes title block to vertical center-bottom */}
      <div style={{ flex: 1, display: 'flex' }} />

      {/* Title */}
      <div
        style={{
          display: 'flex',
          fontSize: title.length > 60 ? 60 : 72,
          lineHeight: 1.05,
          letterSpacing: '-0.03em',
          fontWeight: 700,
          color: COLORS.textPrimary,
          maxWidth: 960,
        }}
      >
        {title}
      </div>

      {/* Description */}
      {description && (
        <div
          style={{
            display: 'flex',
            marginTop: 22,
            fontSize: 28,
            lineHeight: 1.4,
            color: COLORS.textSecondary,
            maxWidth: 880,
          }}
        >
          {description}
        </div>
      )}

      <svg
        aria-hidden="true"
        width="1056"
        height="64"
        viewBox="0 0 1056 64"
        style={{ marginTop: 28 }}
      >
        <path d={TRACE_PATH} fill="none" stroke={COLORS.accent} strokeWidth="4" />
        <circle
          cx={TRACE_PAD.x}
          cy={TRACE_PAD.y}
          r={TRACE_PAD.radius}
          fill="none"
          stroke={COLORS.accent}
          strokeWidth="4"
        />
      </svg>
      <div style={{ display: 'flex', fontSize: 24, color: COLORS.textSecondary }}>
        Juan Carlos Valencia, Senior Software Engineer
      </div>
    </div>
  );
}

export async function renderOg({
  title,
  description,
  eyebrow,
  origin,
}: OgRenderInput): Promise<Buffer> {
  const fonts = await loadFonts(origin);

  const safeTitle = truncate(title, 110);
  const safeDescription = description ? truncate(description, 180) : null;
  const safeEyebrow = eyebrow ? eyebrow.slice(0, 32) : null;

  const svg = await satori(
    template({
      title: safeTitle,
      description: safeDescription,
      eyebrow: safeEyebrow,
    }),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts: [
        {
          name: 'Inter',
          data: fonts.regular,
          weight: 400,
          style: 'normal',
        },
        {
          name: 'Inter',
          data: fonts.bold,
          weight: 700,
          style: 'normal',
        },
      ],
    }
  );

  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_WIDTH },
  })
    .render()
    .asPng();

  return png;
}
