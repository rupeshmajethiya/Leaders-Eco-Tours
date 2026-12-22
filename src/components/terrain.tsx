type TerrainProps = { variant?: number; hero?: boolean; mobile?: boolean; className?: string; label?: string };

const palettes = [
  ["#d5e9e8", "#8db7b4", "#548982", "#31685b", "#1b4535"],
  ["#dce9ed", "#9bb7c3", "#658e9b", "#3c6d77", "#214b52"],
  ["#e3e9dc", "#adbd98", "#798e69", "#506e4d", "#294b38"],
  ["#e8e3d6", "#c2ad88", "#9a8866", "#736b4d", "#45533a"]
];
export function Terrain({ variant = 0, hero = false, mobile = false, className, label }: TerrainProps) {
  const p = palettes[variant % palettes.length];
  return <svg className={className} viewBox={hero ? (mobile ? "730 0 710 800" : "0 0 1440 800") : "0 0 480 600"} preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {hero ? <>
      <rect width="1440" height="800" fill="#d7eaed" />
      <circle cx="1130" cy="128" r="51" fill="#f4f3dc" />
      <g fill="none" stroke="#93b7ba" strokeWidth="1.5" opacity=".65">
        <path d="M 855 98 Q 925 88 1000 99 M 905 110 Q 967 103 1035 111 M 1194 167 Q 1275 155 1360 165" />
      </g>
      <path d="M0 410 L100 366 175 381 272 320 350 357 435 304 518 340 620 279 698 312 790 252 846 277 950 190 1007 237 1094 157 1145 205 1207 172 1300 253 1372 214 1440 258 V800 H0Z" fill="#9dbdc0" />
      <path d="M0 448 L120 389 199 401 309 349 389 372 477 315 556 361 646 308 718 337 806 271 876 298 969 220 1015 245 1094 157 1116 208 1151 221 1207 172 1261 235 1320 264 1372 214 1440 269 V800 H0Z" fill="#77a5a5" />
      <path d="M806 271 L876 298 969 220 1015 245 1094 157 1052 245 1010 270 978 265 925 312 883 325Z M1094 157 L1116 208 1151 221 1207 172 1170 238 1130 251Z" fill="#dceae4" />
      <path d="M0 485 L115 437 195 451 280 387 357 413 470 352 550 394 634 351 715 383 809 313 880 352 965 289 1028 315 1094 239 1153 270 1213 221 1295 301 1355 266 1440 324 V800 H0Z" fill="#548581" />
      <path d="M0 528 L90 481 168 495 250 439 314 460 419 401 509 433 606 394 686 420 780 362 847 393 940 329 1000 346 1096 274 1158 306 1212 257 1302 329 1368 305 1440 351 V800 H0Z" fill="#386e63" />
      <g fill="none" stroke="#b2ccc0" strokeWidth="1.3" opacity=".48">
        {Array.from({length: 13}, (_, i) => <path key={i} d={"M " + (490-i*17) + " " + (483+i*10) + " Q 710 " + (425+i*10) + " 815 " + (375+i*11) + " T 1050 " + (322+i*12) + " T 1440 " + (362+i*13)} />)}
      </g>
      <path d="M0 506 Q110 478 221 507 T438 496 Q550 463 672 489 T895 480 Q1020 440 1134 477 T1440 450 V800 H0Z" fill="#1b4535" />
      <g fill="none" stroke="#60816b" strokeWidth="1.2" opacity=".58">
        {Array.from({length: 8}, (_, i) => <path key={i} d={"M 680 " + (550+i*17) + " Q 920 " + (490+i*18) + " 1100 " + (527+i*18) + " T 1440 " + (501+i*19)} />)}
      </g>
      <g fill="none" stroke="#527f81" strokeWidth="2" strokeLinecap="round">
        <path d="M 955 149 q 8 -8 16 0 q 8 -8 16 0 M 990 132 q 6 -6 12 0 q 6 -6 12 0" />
      </g>
    </> : <>
      <rect width="480" height="600" fill={p[0]} />
      <circle cx={350 - (variant%3)*38} cy="100" r="32" fill="#f5f0da" />
      <path d="M0 290 L65 225 105 245 190 135 245 201 308 159 395 240 450 195 480 218 V600 H0Z" fill={p[1]} />
      <path d="M0 329 L70 270 120 290 202 190 261 253 320 205 390 270 448 226 480 250 V600 H0Z" fill={p[2]} />
      <path d="M0 398 L75 335 138 353 220 275 280 311 365 255 431 295 480 277 V600 H0Z" fill={p[3]} />
      <g fill="none" stroke={p[0]} strokeWidth="1.2" opacity=".5">
        {Array.from({length: 12}, (_, i) => <path key={i} d={"M 0 " + (402+i*14) + " Q 85 " + (343+i*14) + " 155 " + (361+i*14) + " T 320 " + (320+i*15) + " T 480 " + (300+i*16)} />)}
      </g>
      <path d="M0 465 Q92 411 188 456 T380 430 Q435 403 480 410 V600 H0Z" fill={p[4]} />
      <g fill="none" stroke={p[1]} strokeWidth="1.2" opacity=".55">
        {Array.from({length: 6}, (_, i) => <path key={i} d={"M 0 " + (490+i*18) + " Q 110 " + (440+i*18) + " 215 " + (484+i*18) + " T 480 " + (440+i*20)} />)}
      </g>
    </>}
  </svg>;
}

