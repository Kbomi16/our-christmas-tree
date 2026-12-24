import { useId } from "react";
import { colors, type Decoration } from "../lib/ornaments";

export default function OrnamentIcon({ shape, color }: Decoration) {
  const id = useId();
  const fill = colors[color].hex;
  const ribbon = color === "gold" ? "#ea4c55" : "#ffe2a0";
  return (
    <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".33" cy=".25" r=".82">
          <stop stopColor="white" />
          <stop offset=".24" stopColor={`color-mix(in srgb, ${fill}, white 30%)`} />
          <stop offset=".68" stopColor={fill} />
          <stop offset="1" stopColor={`color-mix(in srgb, ${fill}, black 20%)`} />
        </radialGradient>
      </defs>
      {shape !== "cane" && shape !== "gift" && <g stroke="#ce912c" strokeWidth="2">
        <ellipse cx="32" cy="10" rx="4" ry="6" fill="none" />
        <rect x="26" y="14" width="12" height="6" fill="#ffce60" rx="2" />
      </g>}
      <g fill={`url(#${id})`}>
        {shape === "ball" && <circle cx="32" cy="37" r="21"/>}
        {shape === "heart" && <path d="M32 57C-20 25 23 6 32 24C41 6 84 25 32 57"/>}
        {shape === "star" && <path stroke={fill} strokeWidth="4" strokeLinejoin="round" d="M32 14L39 28L55 30L43 41L46 56L32 49L18 56L21 41L9 30L25 28Z"/>}
        {shape === "gift" && <>
          <path d="M32 24Q3 2 32 37Q61 2 32 24M32 24C0 23 21 -4 32 24C43 -4 64 23 32 24" stroke={ribbon} strokeWidth="4" fill="none"/>
          <rect x="11" y="22" width="42" height="35" rx="5"/>
          <rect x="9" y="20" width="46" height="10" rx="3" fill={fill}/>
          <path d="M32 20V57" stroke={ribbon} strokeWidth="8"/>
        </>}
        {shape === "bell" && <>
          <circle cx="32" cy="52" r="6" fill="#e69f2c"/>
          <path d="M11 48C21 38 11 17 32 17S43 38 53 48Q56 53 49 53H15Q8 53 11 48"/>
          <path d="M16 44H48" stroke={ribbon} strokeWidth="3"/>
        </>}
        {shape === "cane" && <g fill="none" strokeWidth="12">
          <path d="M20 53L32 18C37 3 58 11 51 27" stroke={fill} strokeLinecap="round"/>
          <path d="M20 53L32 18C37 3 58 11 51 27" stroke="#fff3d6" strokeDasharray="6 7"/>
        </g>}
      </g>
    </svg>
  );
}
