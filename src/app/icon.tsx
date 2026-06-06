import { ImageResponse } from 'next/og';

/**
 * Dynamic favicon — Next.js App Router convention.
 *
 * Renders the AgencyOS brand mark (pink "A" on black) as the site
 * favicon. Saves us from shipping a favicon.ico binary asset and
 * matches the look of `AuthLayout`'s brand panel.
 *
 * Docs: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
 */

export const runtime = 'edge';
export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#FF1493',
          color: 'white',
          fontSize: 24,
          fontWeight: 900,
          letterSpacing: '-0.05em',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        A
      </div>
    ),
    { ...size },
  );
}
