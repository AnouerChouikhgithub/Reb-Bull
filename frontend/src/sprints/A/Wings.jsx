const FEATHERS = [
  'M276 198C226 140 156 120 58 130c84 40 166 68 214 82Z',
  'M276 214C230 167 166 150 82 158c72 34 146 58 190 70Z',
  'M276 230C236 192 180 178 108 184c64 28 124 48 164 60Z',
  'M276 246C242 216 196 204 134 208c56 22 104 38 138 50Z',
  'M276 262C250 238 214 228 162 232c46 18 84 30 110 40Z',
];

function Wing({ side }) {
  return (
    <g className={`sa-wing sa-wing--${side}`}>
      {FEATHERS.map((d, index) => (
        <path
          key={d}
          className="sa-wing__feather"
          style={{ '--sa-i': index }}
          d={d}
        />
      ))}
      <path
        className="sa-wing__arm"
        d="M279 188c14 6 22 20 24 40-8-12-18-20-30-24Z"
      />
    </g>
  );
}

/**
 * Original decorative wings. The page heading carries the meaning, so the
 * illustration itself is hidden from assistive technology.
 */
export default function Wings() {
  return (
    <div className="sa-wings" aria-hidden="true">
      <svg
        className="sa-wings__svg"
        viewBox="0 0 560 420"
        fill="none"
        focusable="false"
      >
        <defs>
          <linearGradient
            id="sa-wing-gradient"
            gradientUnits="userSpaceOnUse"
            x1="48"
            y1="132"
            x2="300"
            y2="300"
          >
            <stop offset="0" className="sa-wings__stop-a" />
            <stop offset="0.58" className="sa-wings__stop-b" />
            <stop offset="1" className="sa-wings__stop-c" />
          </linearGradient>
        </defs>

        <circle className="sa-wings__halo" cx="280" cy="206" r="178" />
        <circle className="sa-wings__ring" cx="280" cy="206" r="142" />
        <path className="sa-wings__arc" d="M30 320C130 250 430 250 530 320" />

        <g className="sa-wings__stars">
          <circle cx="96" cy="88" r="2.4" />
          <circle cx="474" cy="72" r="1.8" />
          <circle cx="500" cy="296" r="2.2" />
          <circle cx="64" cy="300" r="1.6" />
        </g>

        <g className="sa-wings__pair">
          <Wing side="left" />
          <g transform="translate(560 0) scale(-1 1)">
            <Wing side="right" />
          </g>
        </g>

        <path className="sa-wings__core" d="M280 188 298 206 280 224 262 206Z" />
        <circle className="sa-wings__beacon" cx="280" cy="206" r="3" />
      </svg>
    </div>
  );
}
