/**
 * Reusable Kazakh oyu-ornek (қошқар мүйіз & тұмарша) vector ornaments
 * crafted specifically for the `kazakh-royal` template.
 */

export function OyuDivider({ className = "w-56 h-7", color = "#B68D40" }) {
  return (
    <svg
      viewBox="0 0 280 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Extending hairlines */}
      <line x1="6" y1="16" x2="72" y2="16" stroke={color} strokeWidth="0.9" strokeOpacity="0.55" />
      <line x1="208" y1="16" x2="274" y2="16" stroke={color} strokeWidth="0.9" strokeOpacity="0.55" />

      {/* Left Qoshqar Muyiz (ram's horn) spiral scroll */}
      <path
        d="M72 16 C82 16 86 7 95 7 C102 7 105 12 101 16 C97 19 92 17 93 13 M72 16 C82 16 86 25 95 25 C102 25 105 20 101 16"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M104 16 C111 16 115 9 123 11 C127 12 128 15 125 16 C128 17 127 20 123 21 C115 23 111 16 104 16 Z"
        stroke={color}
        strokeWidth="1.1"
        fill={color}
        fillOpacity="0.1"
      />

      {/* Center Tumarsha diamond jewel */}
      <path
        d="M140 4 L152 16 L140 28 L128 16 Z"
        stroke={color}
        strokeWidth="1.35"
        fill={color}
        fillOpacity="0.14"
      />
      <path
        d="M140 9.5 L146.5 16 L140 22.5 L133.5 16 Z"
        fill={color}
      />

      {/* Right mirrored Qoshqar Muyiz spiral scroll */}
      <path
        d="M208 16 C198 16 194 7 185 7 C178 7 175 12 179 16 C183 19 188 17 187 13 M208 16 C198 16 194 25 185 25 C178 25 175 20 179 16"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M176 16 C169 16 165 9 157 11 C153 12 152 15 155 16 C152 17 153 20 157 21 C165 23 169 16 176 16 Z"
        stroke={color}
        strokeWidth="1.1"
        fill={color}
        fillOpacity="0.1"
      />

      {/* Outer accent dots */}
      <circle cx="4" cy="16" r="2" fill={color} fillOpacity="0.65" />
      <circle cx="276" cy="16" r="2" fill={color} fillOpacity="0.65" />
    </svg>
  );
}

export function OyuCorner({
  className = "w-10 h-10",
  color = "#B68D40",
  position = "tl",
}) {
  const transforms = {
    tl: "",
    tr: "scale(-1, 1)",
    bl: "scale(1, -1)",
    br: "scale(-1, -1)",
  };

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ transform: transforms[position] || undefined }}
      aria-hidden="true"
    >
      <path
        d="M4 44 V14 C4 8 8 4 14 4 H44"
        stroke={color}
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      <path
        d="M9 36 V16 C9 11.5 11.5 9 16 9 H36"
        stroke={color}
        strokeWidth="0.85"
        strokeOpacity="0.45"
      />
      {/* Corner horn scroll */}
      <path
        d="M11 11 C16 11 20 14 20 19 C20 22.5 17 24.5 14.5 23 C13 22 13.5 19.5 15.5 19.5"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M11 11 C11 16 14 20 19 20 C22.5 20 24.5 17 23 14.5 C22 13 19.5 13.5 19.5 15.5"
        stroke={color}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path d="M8 8 L12 12 L8 16 L4 12 Z" fill={color} fillOpacity="0.35" />
    </svg>
  );
}

export function OyuMedallion({
  monogram = "М",
  sizeClass = "w-32 h-32",
  variant = "ivory",
}) {
  const isEmerald = variant === "emerald";
  const ringColor = isEmerald ? "#D8B772" : "#B68D40";
  const fillBg = isEmerald ? "#0F3D34" : "#FAF5EB";
  const textColor = isEmerald ? "#F6E7C1" : "#0F3D34";

  return (
    <div
      className={`relative inline-flex items-center justify-center ${sizeClass}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Outer octagonal Kazakh star */}
        <polygon
          points="70,4 94,16 124,16 124,46 136,70 124,94 124,124 94,124 70,136 46,124 16,124 16,94 4,70 16,46 16,16 46,16"
          fill={fillBg}
          fillOpacity="0.88"
          stroke={ringColor}
          strokeWidth="1.35"
        />
        {/* Inner scalloped circle */}
        <circle
          cx="70"
          cy="70"
          r="50"
          stroke={ringColor}
          strokeWidth="1"
          strokeDasharray="3 3"
          strokeOpacity="0.7"
        />
        <circle
          cx="70"
          cy="70"
          r="43"
          stroke={ringColor}
          strokeWidth="1.25"
        />
        {/* Four cardinal oyu petals */}
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={`rotate(${angle} 70 70)`}>
            <path
              d="M70 12 C74 17 78 20 74 24 C71.5 26 68.5 26 66 24 C62 20 66 17 70 12 Z"
              fill={ringColor}
              fillOpacity="0.75"
            />
          </g>
        ))}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-royal font-semibold tracking-wider text-2xl sm:text-3xl select-none"
        style={{ color: textColor }}
      >
        {monogram}
      </span>
    </div>
  );
}

export function OyuBorderStrip({ className = "w-full h-5", color = "#B68D40" }) {
  return (
    <svg
      viewBox="0 0 360 20"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <line x1="0" y1="2" x2="360" y2="2" stroke={color} strokeWidth="0.7" strokeOpacity="0.45" />
      <line x1="0" y1="18" x2="360" y2="18" stroke={color} strokeWidth="0.7" strokeOpacity="0.45" />
      {Array.from({ length: 12 }).map((_, idx) => {
        const x = idx * 30;
        return (
          <path
            key={idx}
            d={`M${x + 3} 10 L${x + 15} 4 L${x + 27} 10 L${x + 15} 16 Z`}
            stroke={color}
            strokeWidth="0.95"
            strokeOpacity="0.6"
            fill={color}
            fillOpacity="0.08"
          />
        );
      })}
    </svg>
  );
}
