/**
 * Handcrafted Kazakh geometric SVG emblems & oyu-ornek filigree
 * designed exclusively for the MyShaqyru.kz showcase atelier.
 */

export function ShanyraqCrest({ className = "w-8 h-8", color = "#B88C3F" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="29"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity="0.9"
      />
      <circle
        cx="32"
        cy="32"
        r="23.5"
        stroke={color}
        strokeWidth="1"
        strokeDasharray="2.5 3.5"
        strokeOpacity="0.6"
      />
      <circle
        cx="32"
        cy="32"
        r="19.5"
        stroke={color}
        strokeWidth="1.25"
      />
      {/* Traditional shanyraq crossed kuldireuish ribs */}
      <path
        d="M15.5 23 C25 27.5 39 27.5 48.5 23 M14 32 C25 32 39 32 50 32 M15.5 41 C25 36.5 39 36.5 48.5 41"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M23 15.5 C27.5 25 27.5 39 23 48.5 M32 14 C32 25 32 39 32 50 M41 15.5 C36.5 25 36.5 39 41 48.5"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* Cardinal diamond accents */}
      <path d="M32 1.5 L34.5 4.5 L32 7.5 L29.5 4.5 Z" fill={color} />
      <path d="M32 56.5 L34.5 59.5 L32 62.5 L29.5 59.5 Z" fill={color} />
      <path d="M1.5 32 L4.5 29.5 L7.5 32 L4.5 34.5 Z" fill={color} />
      <path d="M56.5 32 L59.5 29.5 L62.5 32 L59.5 34.5 Z" fill={color} />
    </svg>
  );
}

export function AtelierOyuDivider({
  className = "w-64 h-7",
  color = "#B88C3F",
}) {
  return (
    <svg
      viewBox="0 0 280 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="6"
        y1="16"
        x2="74"
        y2="16"
        stroke={color}
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <line
        x1="206"
        y1="16"
        x2="274"
        y2="16"
        stroke={color}
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <path
        d="M74 16 C83 16 87 7.5 96 7.5 C102.5 7.5 105 12 101 16 C97.5 19 93 17 94 13.5 M74 16 C83 16 87 24.5 96 24.5 C102.5 24.5 105 20 101 16"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M105 16 C112 16 116 9.5 124 11.5 C127.5 12.5 128 15 125.5 16 C128 17 127.5 19.5 124 20.5 C116 22.5 112 16 105 16 Z"
        stroke={color}
        strokeWidth="1.1"
        fill={color}
        fillOpacity="0.12"
      />
      <path
        d="M140 4.5 L151.5 16 L140 27.5 L128.5 16 Z"
        stroke={color}
        strokeWidth="1.3"
        fill={color}
        fillOpacity="0.14"
      />
      <path d="M140 10 L146 16 L140 22 L134 16 Z" fill={color} />
      <path
        d="M206 16 C197 16 193 7.5 184 7.5 C177.5 7.5 175 12 179 16 C182.5 19 187 17 186 13.5 M206 16 C197 16 193 24.5 184 24.5 C177.5 24.5 175 20 179 16"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M175 16 C168 16 164 9.5 156 11.5 C152.5 12.5 152 15 154.5 16 C152 17 152.5 19.5 156 20.5 C164 22.5 168 16 175 16 Z"
        stroke={color}
        strokeWidth="1.1"
        fill={color}
        fillOpacity="0.12"
      />
      <circle cx="4" cy="16" r="1.8" fill={color} fillOpacity="0.65" />
      <circle cx="276" cy="16" r="1.8" fill={color} fillOpacity="0.65" />
    </svg>
  );
}

export function AtelierCorner({
  className = "w-8 h-8",
  color = "#C8A45D",
  position = "tl",
}) {
  const transforms = {
    tl: undefined,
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
      style={{ transform: transforms[position] }}
      aria-hidden="true"
    >
      <path
        d="M4 44 V14 C4 8 8 4 14 4 H44"
        stroke={color}
        strokeWidth="1.2"
        strokeOpacity="0.72"
      />
      <path
        d="M9 35 V16 C9 11.5 11.5 9 16 9 H35"
        stroke={color}
        strokeWidth="0.8"
        strokeOpacity="0.45"
      />
      <path
        d="M11 11 C16 11 19.5 14 19.5 18.5 C19.5 22 16.5 23.5 14.5 22 C13 21 13.5 19 15.5 19"
        stroke={color}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M11 11 C11 16 14 19.5 18.5 19.5 C22 19.5 23.5 16.5 22 14.5 C21 13 19 13.5 19 15.5"
        stroke={color}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path d="M8 8 L11.5 11.5 L8 15 L4.5 11.5 Z" fill={color} fillOpacity="0.4" />
    </svg>
  );
}

export function BotanicalSprig({
  className = "w-24 h-8",
  color = "#707570",
}) {
  return (
    <svg
      viewBox="0 0 120 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M10 18 C32 18 46 18 60 18 C74 18 88 18 110 18"
        stroke={color}
        strokeWidth="0.85"
        strokeOpacity="0.55"
      />
      <path
        d="M34 18 C38 11 45 9 50 12 C46 16 41 18 34 18 Z"
        stroke={color}
        strokeWidth="0.9"
        fill={color}
        fillOpacity="0.08"
      />
      <path
        d="M34 18 C38 25 45 27 50 24 C46 20 41 18 34 18 Z"
        stroke={color}
        strokeWidth="0.9"
        fill={color}
        fillOpacity="0.08"
      />
      <path
        d="M86 18 C82 11 75 9 70 12 C74 16 79 18 86 18 Z"
        stroke={color}
        strokeWidth="0.9"
        fill={color}
        fillOpacity="0.08"
      />
      <path
        d="M86 18 C82 25 75 27 70 24 C74 20 79 18 86 18 Z"
        stroke={color}
        strokeWidth="0.9"
        fill={color}
        fillOpacity="0.08"
      />
      <circle cx="60" cy="18" r="2.8" stroke={color} strokeWidth="1" />
      <circle cx="60" cy="18" r="1" fill={color} />
    </svg>
  );
}

export function TumarBorderStrip({
  className = "w-full h-4",
  color = "#C8A45D",
}) {
  return (
    <svg
      viewBox="0 0 360 18"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="0"
        y1="2"
        x2="360"
        y2="2"
        stroke={color}
        strokeWidth="0.65"
        strokeOpacity="0.4"
      />
      <line
        x1="0"
        y1="16"
        x2="360"
        y2="16"
        stroke={color}
        strokeWidth="0.65"
        strokeOpacity="0.4"
      />
      {Array.from({ length: 12 }).map((_, idx) => {
        const x = idx * 30;
        return (
          <path
            key={idx}
            d={`M${x + 3} 9 L${x + 15} 3.5 L${x + 27} 9 L${x + 15} 14.5 Z`}
            stroke={color}
            strokeWidth="0.9"
            strokeOpacity="0.55"
            fill={color}
            fillOpacity="0.08"
          />
        );
      })}
    </svg>
  );
}

export function OfferBraceVertical({
  className = "w-full h-full",
  color = "#D8B772",
}) {
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 48 400"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block w-full h-full"
      >
        <line
          x1="0"
          y1="200"
          x2="12"
          y2="200"
          stroke={color}
          strokeWidth="1.2"
          strokeOpacity="0.65"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M45 12 C33 12 29 20 29 40 V170 C29 188 22 197 12 200 C22 203 29 212 29 230 V360 C29 380 33 388 45 388"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M45 20 C37 20 34 26 34 42 V172 C34 186 28 195 20 200 C28 205 34 214 34 228 V358 C34 374 37 380 45 380"
          stroke={color}
          strokeWidth="0.8"
          strokeOpacity="0.38"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Non-distorted center apex Kazakh tumar finial */}
      <svg
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4"
        style={{ left: "25%" }}
      >
        <path
          d="M2 9 L9 2.5 L16 9 L9 15.5 Z"
          fill="#0E3A30"
          stroke={color}
          strokeWidth="1.25"
        />
        <path
          d="M2 9 L9 2.5 L16 9 L9 15.5 Z"
          fill={color}
          fillOpacity="0.14"
        />
        <path d="M5.5 9 L9 5.75 L12.5 9 L9 12.25 Z" fill={color} />
      </svg>

      {/* Non-distorted top & bottom arm diamond caps */}
      <svg
        viewBox="0 0 8 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute translate-x-1/2 -translate-y-1/2 w-2 h-2"
        style={{ top: "3%", right: "6.25%" }}
      >
        <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill={color} />
      </svg>
      <svg
        viewBox="0 0 8 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute translate-x-1/2 translate-y-1/2 w-2 h-2"
        style={{ bottom: "3%", right: "6.25%" }}
      >
        <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill={color} />
      </svg>
    </div>
  );
}

export function OfferBraceHorizontal({
  className = "w-full h-9",
  color = "#D8B772",
}) {
  return (
    <div
      className={`relative w-full max-w-full overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 36"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block w-full h-full"
      >
        <line
          x1="180"
          y1="0"
          x2="180"
          y2="9"
          stroke={color}
          strokeWidth="1.2"
          strokeOpacity="0.65"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M12 31 C12 22 19 19 36 19 H152 C168 19 176 15 180 9 C184 15 192 19 208 19 H324 C341 19 348 22 348 31"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M18 31 C18 25 24 23 37 23 H153 C167 23 175 19.5 180 14.5 C185 19.5 193 23 207 23 H323 C336 23 342 25 342 31"
          stroke={color}
          strokeWidth="0.8"
          strokeOpacity="0.38"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Non-distorted center apex Kazakh tumar finial */}
      <svg
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4"
        style={{ top: "25%" }}
      >
        <path
          d="M9 2 L15.5 9 L9 16 L2.5 9 Z"
          fill="#0E3A30"
          stroke={color}
          strokeWidth="1.25"
        />
        <path
          d="M9 2 L15.5 9 L9 16 L2.5 9 Z"
          fill={color}
          fillOpacity="0.14"
        />
        <path d="M9 5.5 L12.25 9 L9 12.5 L5.75 9 Z" fill={color} />
      </svg>

      {/* Non-distorted left & right arm diamond caps */}
      <svg
        viewBox="0 0 8 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute -translate-x-1/2 translate-y-1/2 w-2 h-2"
        style={{ left: "3.3333%", bottom: "13.8889%" }}
      >
        <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill={color} />
      </svg>
      <svg
        viewBox="0 0 8 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute translate-x-1/2 translate-y-1/2 w-2 h-2"
        style={{ right: "3.3333%", bottom: "13.8889%" }}
      >
        <path d="M4 0.8 L7.2 4 L4 7.2 L0.8 4 Z" fill={color} />
      </svg>
    </div>
  );
}
