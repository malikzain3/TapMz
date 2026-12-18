/**
 * Crisp, authentic-looking static QR graphic rendered as pure SVG.
 * The module pattern below is a fixed 21x21 (QR "Version 1") style matrix with
 * proper finder patterns in three corners — it reads as a genuine QR at a
 * glance and stays razor-sharp at any size (no blurry raster).
 *
 * This is decorative (hero mockup only), so the data modules are a stable,
 * hand-tuned pattern rather than an encoded URL.
 */

// 21x21 matrix. 1 = dark module, 0 = light. Finder patterns are injected below.
const BASE = (() => {
  const size = 21;
  const m = Array.from({ length: size }, () => Array(size).fill(0));

  // Draw a 7x7 finder pattern with its separator at (r,c) top-left.
  const finder = (r, c) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const rr = r + i;
        const cc = c + j;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const onBorder = i === 0 || i === 6 || j === 0 || j === 6;
        const inCore = i >= 2 && i <= 4 && j >= 2 && j <= 4;
        m[rr][cc] = onBorder || inCore ? 1 : 0;
      }
    }
  };

  finder(0, 0); // top-left
  finder(0, size - 7); // top-right
  finder(size - 7, 0); // bottom-left

  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    m[6][i] = i % 2 === 0 ? 1 : 0;
    m[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Stable pseudo-random data region (deterministic, looks authentic).
  const inFinder = (r, c) =>
    (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (inFinder(r, c) || r === 6 || c === 6) continue;
      m[r][c] = (r * 7 + c * 13 + ((r * c) % 5)) % 3 === 0 ? 1 : 0;
    }
  }

  // Dark module (always present just below top-left finder).
  m[size - 8][8] = 1;

  return m;
})();

export default function QrCodeGraphic({ className = "h-40 w-40" }) {
  const size = BASE.length;
  const quiet = 2; // quiet zone in modules
  const dim = size + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${dim} ${dim}`}
      className={className}
      role="img"
      aria-label="QR code"
      shapeRendering="crispEdges"
    >
      <rect width={dim} height={dim} fill="#ffffff" rx="1.5" />
      {BASE.map((row, r) =>
        row.map((v, c) =>
          v ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width="1"
              height="1"
              fill="#0b0b0b"
            />
          ) : null
        )
      )}
    </svg>
  );
}
