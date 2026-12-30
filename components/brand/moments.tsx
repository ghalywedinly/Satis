import { cn } from "@/lib/utils";

/*
 * Dashboard moments: small flat illustrations for empty states, wins, alerts and errors. Never
 * inside charts or tables. Motion lives in globals.css (.moment) and stops for reduced motion.
 * Decorative only: the text beside each one says what happened. Mirrored in Arabic.
 */

function Art({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 360 220" aria-hidden className={cn("moment block h-auto w-full rtl:-scale-x-100", className)}>
      {children}
    </svg>
  );
}

/** No ratings yet: a QR code lights up a phone and stars fill in. */
export function NoRatingsArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#0FA968" /><rect y="172" width="360" height="48" fill="#0D8B57" />
<path d="M156 102 L230 76 L232 136 L156 122 Z" fill="#FFCF28" className="mo-m1b" />
<g className="mo-sh"><path d="M70 160 L86 74 L154 74 L170 160 Z" fill="#fff" /></g><rect x="99.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="105.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="117.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="123.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="129.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="135.0" y="86.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="92.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="92.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="117.0" y="92.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="123.0" y="92.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="135.0" y="92.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="105.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="123.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="129.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="135.0" y="98.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="104.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="104.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="117.0" y="104.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="123.0" y="104.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="129.0" y="104.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="105.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="117.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="129.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="135.0" y="110.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="116.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="116.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="117.0" y="116.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="129.0" y="116.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="135.0" y="116.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="99.0" y="122.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="105.0" y="122.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="111.0" y="122.0" width="6.3" height="6.3" fill="#0B0D12" /><rect x="104" y="138" width="32" height="7" rx="3.5" fill="#0FA968" />
<rect x="20" y="160" width="320" height="14" rx="3" fill="#0B0D12" />
<g transform="translate(226 38) rotate(-8)"><g className="mo-sh"><rect width="72" height="128" rx="13" fill="#0B0D12" /></g><rect x="5" y="9" width="62" height="110" rx="8" fill="#fff" /><rect x="12" y="20" width="30" height="6" rx="3" fill="#0B0D12" /><rect x="12" y="31" width="44" height="4" rx="2" fill="#DCE0E8" /><rect x="16" y="88" width="40" height="11" rx="5.5" fill="#0B0D12" /></g>
<g transform="rotate(-8 262 102)"><g transform="translate(237 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(248 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(259 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(270 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(281 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(237 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1f" style={{ animationDelay: "0.90s" }} /></g><g transform="translate(248 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1f" style={{ animationDelay: "1.12s" }} /></g><g transform="translate(259 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1f" style={{ animationDelay: "1.34s" }} /></g><g transform="translate(270 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1f" style={{ animationDelay: "1.56s" }} /></g><g transform="translate(281 96) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1f" style={{ animationDelay: "1.78s" }} /></g></g><g transform="translate(300 40) scale(0.5833333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1r" style={{ animationDelay: "0s" }} /></g><g transform="translate(318 64) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1r" style={{ animationDelay: "0.8s" }} /></g><g transform="translate(286 22) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m1r" style={{ animationDelay: "1.6s" }} /></g>
    </Art>
  );
}

/** All caught up: replies get ticks, the coffee steams. */
export function CaughtUpArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#2B3AF3" /><rect y="186" width="360" height="34" fill="#1D28C9" /><g className="mo-m2b" style={{ animationDelay: "0.0s" }}><g className="mo-sh"><rect x="36" y="34" width="176" height="40" rx="13" fill="#fff" /></g>
<rect x="52" y="46" width="79" height="6" rx="3" fill="#0B0D12" /><rect x="52" y="57" width="53" height="5" rx="2.5" fill="#DCE0E8" />
<circle cx="190" cy="54" r="12" fill="#0FA968" className="mo-m2c" style={{ animationDelay: "0.4s" }} /><path d="M184 54 l4 4 l8 -8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="mo-m2k" style={{ animationDelay: "0.55s" }} /></g><g className="mo-m2b" style={{ animationDelay: "0.35s" }}><g className="mo-sh"><rect x="56" y="86" width="156" height="40" rx="13" fill="#fff" /></g>
<rect x="72" y="98" width="70" height="6" rx="3" fill="#0B0D12" /><rect x="72" y="109" width="47" height="5" rx="2.5" fill="#DCE0E8" />
<circle cx="190" cy="106" r="12" fill="#0FA968" className="mo-m2c" style={{ animationDelay: "0.75s" }} /><path d="M184 106 l4 4 l8 -8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="mo-m2k" style={{ animationDelay: "0.9s" }} /></g><g className="mo-m2b" style={{ animationDelay: "0.7s" }}><g className="mo-sh"><rect x="36" y="138" width="168" height="40" rx="13" fill="#fff" /></g>
<rect x="52" y="150" width="76" height="6" rx="3" fill="#0B0D12" /><rect x="52" y="161" width="50" height="5" rx="2.5" fill="#DCE0E8" />
<circle cx="182" cy="158" r="12" fill="#0FA968" className="mo-m2c" style={{ animationDelay: "1.1s" }} /><path d="M176 158 l4 4 l8 -8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="mo-m2k" style={{ animationDelay: "1.25s" }} /></g>
<ellipse cx="284" cy="184" rx="52" ry="8" fill="#0B0D12" />
<g className="mo-sh"><path d="M248 120 L320 120 L312 180 L256 180 Z" fill="#fff" /></g><rect x="251" y="136" width="66" height="12" fill="#FF6B4A" /><path d="M319 132 c 22 0 22 30 -4 30" fill="none" stroke="#fff" strokeWidth="7" /><path d="M268 112 c -6 -8 6 -14 0 -22" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" className="mo-m2s" style={{ animationDelay: "0s" }} /><path d="M284 112 c -6 -8 6 -14 0 -22" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" className="mo-m2s" style={{ animationDelay: "0.8s" }} /><path d="M300 112 c -6 -8 6 -14 0 -22" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" className="mo-m2s" style={{ animationDelay: "1.6s" }} />
    </Art>
  );
}

/** Goal reached: bars pass the goal line, a flag waves, confetti falls. */
export function GoalArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#FFCF28" /><line x1="36" x2="300" y1="96" y2="96" stroke="#fff" strokeWidth="3" strokeDasharray="9 7" /><g className="mo-sh"><rect x="56" y="128" width="38" height="52" rx="6" fill="#0B0D12" className="mo-m3g" style={{ animationDelay: "0.00s" }} /></g><g className="mo-sh"><rect x="106" y="106" width="38" height="74" rx="6" fill="#0B0D12" className="mo-m3g" style={{ animationDelay: "0.18s" }} /></g><g className="mo-sh"><rect x="156" y="118" width="38" height="62" rx="6" fill="#0B0D12" className="mo-m3g" style={{ animationDelay: "0.36s" }} /></g><g className="mo-sh"><rect x="206" y="68" width="38" height="112" rx="6" fill="#0FA968" className="mo-m3g" style={{ animationDelay: "0.54s" }} /></g>
<rect x="30" y="180" width="300" height="8" rx="4" fill="#0B0D12" />
<g className="mo-m3p"><rect x="240" y="26" width="5" height="44" rx="2" fill="#0B0D12" /><path d="M245 28 L286 37 L245 48 Z" fill="#FF6B4A" className="mo-m3f" /></g><rect x="177" y="-12" width="10" height="6.0" fill="#FF6B4A" className="mo-m3c" style={{ animationDelay: "2.94s", animationDuration: "2.79s" }} /><rect x="244" y="-12" width="7" height="4.2" fill="#0FA968" className="mo-m3c" style={{ animationDelay: "2.27s", animationDuration: "2.84s" }} /><rect x="280" y="-12" width="8" height="4.8" fill="#2B3AF3" className="mo-m3c" style={{ animationDelay: "0.12s", animationDuration: "3.67s" }} /><rect x="315" y="-12" width="10" height="6.0" fill="#fff" className="mo-m3c" style={{ animationDelay: "2.37s", animationDuration: "3.91s" }} /><rect x="204" y="-12" width="10" height="6.0" fill="#0B0D12" className="mo-m3c" style={{ animationDelay: "1.05s", animationDuration: "3.39s" }} /><rect x="263" y="-12" width="7" height="4.2" fill="#FF6B4A" className="mo-m3c" style={{ animationDelay: "2.52s", animationDuration: "4.11s" }} /><rect x="272" y="-12" width="10" height="6.0" fill="#0FA968" className="mo-m3c" style={{ animationDelay: "1.99s", animationDuration: "2.70s" }} /><rect x="188" y="-12" width="10" height="6.0" fill="#2B3AF3" className="mo-m3c" style={{ animationDelay: "1.73s", animationDuration: "3.69s" }} /><rect x="258" y="-12" width="8" height="4.8" fill="#fff" className="mo-m3c" style={{ animationDelay: "2.15s", animationDuration: "4.02s" }} /><rect x="207" y="-12" width="7" height="4.2" fill="#0B0D12" className="mo-m3c" style={{ animationDelay: "2.82s", animationDuration: "3.17s" }} /><rect x="89" y="-12" width="8" height="4.8" fill="#FF6B4A" className="mo-m3c" style={{ animationDelay: "0.18s", animationDuration: "3.83s" }} /><rect x="96" y="-12" width="10" height="6.0" fill="#0FA968" className="mo-m3c" style={{ animationDelay: "0.74s", animationDuration: "3.23s" }} /><rect x="284" y="-12" width="7" height="4.2" fill="#2B3AF3" className="mo-m3c" style={{ animationDelay: "0.50s", animationDuration: "3.24s" }} /><rect x="172" y="-12" width="7" height="4.2" fill="#fff" className="mo-m3c" style={{ animationDelay: "2.46s", animationDuration: "3.98s" }} />
    </Art>
  );
}

/** Insight: a magnifier highlights what customers said. */
export function InsightArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#0B0D12" /><rect x="40" y="46" width="206" height="48" rx="14" fill="#232A36" /><rect x="58" y="62" width="120" height="6" rx="3" fill="#8A94A6" /><rect x="58" y="75" width="80" height="5" rx="2.5" fill="#3C4658" />
<g className="mo-sh2"><rect x="96" y="112" width="220" height="56" rx="14" fill="#fff" /></g><rect x="114" y="128" width="150" height="7" rx="3.5" fill="#DCE0E8" /><rect x="114" y="128" width="150" height="7" rx="3.5" fill="#FFCF28" className="mo-m4h" /><rect x="114" y="143" width="96" height="6" rx="3" fill="#DCE0E8" />
<g className="mo-m4l"><circle cx="128" cy="132" r="26" fill="none" stroke="#FFCF28" strokeWidth="8" /><path d="M147 151 L166 170" stroke="#FFCF28" strokeWidth="10" strokeLinecap="round" /></g><path d="M300 28 Q300 40 312 40 Q300 40 300 52 Q300 40 288 40 Q300 40 300 28Z" fill="#FFCF28" className="mo-m4s" style={{ animationDelay: "0s" }} /><path d="M326 67 Q326 74 333 74 Q326 74 326 81 Q326 74 319 74 Q326 74 326 67Z" fill="#fff" className="mo-m4s" style={{ animationDelay: "0.6s" }} /><path d="M44 161 Q44 170 53 170 Q44 170 44 179 Q44 170 35 170 Q44 170 44 161Z" fill="#FFCF28" className="mo-m4s" style={{ animationDelay: "1.1s" }} /><path d="M70 24 Q70 30 76 30 Q70 30 70 36 Q70 30 64 30 Q70 30 70 24Z" fill="#fff" className="mo-m4s" style={{ animationDelay: "1.7s" }} />
    </Art>
  );
}

/** QR codes ready: a QR card prints out. */
export function QrReadyArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#FF6B4A" /><rect y="196" width="360" height="24" fill="#A8321F" />
<rect x="128" y="64" width="104" height="30" rx="7" fill="#0B0D12" />
<g className="mo-sh"><rect x="104" y="86" width="152" height="70" rx="14" fill="#fff" /></g><rect x="122" y="104" width="28" height="7" rx="3.5" fill="#0FA968" /><circle cx="234" cy="107" r="5" fill="#FF6B4A" />
<rect x="124" y="136" width="112" height="8" rx="4" fill="#0B0D12" />
<defs><clipPath id="moment-qr-clip"><rect x="0" y="140" width="360" height="80" /></clipPath></defs>
<g clipPath="url(#moment-qr-clip)"><g className="mo-m5p"><rect x="136" y="96" width="88" height="96" rx="6" fill="#fff" stroke="#0B0D12" strokeWidth="3" /><rect x="150.0" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="155.7" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="184.3" y="106.0" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="111.7" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="111.7" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="111.7" width="6.0" height="6.0" fill="#0B0D12" /><rect x="184.3" y="111.7" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="155.7" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="184.3" y="117.4" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="123.1" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="123.1" width="6.0" height="6.0" fill="#0B0D12" /><rect x="184.3" y="123.1" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="155.7" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="167.1" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="184.3" y="128.9" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="134.6" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="134.6" width="6.0" height="6.0" fill="#0B0D12" /><rect x="167.1" y="134.6" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="134.6" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="134.6" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150.0" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="155.7" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="161.4" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="167.1" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="172.9" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="178.6" y="140.3" width="6.0" height="6.0" fill="#0B0D12" /><rect x="150" y="156" width="40" height="7" rx="3.5" fill="#FFCF28" /><g transform="translate(150 168) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(160 168) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(170 168) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(180 168) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(190 168) scale(0.375)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g></g></g><g transform="translate(70 60) scale(0.75)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m5t" style={{ animationDelay: "0s" }} /></g><g transform="translate(270 52) scale(0.5833333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#fff" className="mo-m5t" style={{ animationDelay: "0.15s" }} /></g><g transform="translate(290 110) scale(0.4583333333333333)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28" className="mo-m5t" style={{ animationDelay: "0.3s" }} /></g><g transform="translate(60 120) scale(0.4166666666666667)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#fff" className="mo-m5t" style={{ animationDelay: "0.45s" }} /></g>
    </Art>
  );
}

/** Branch added: a pin drops on the shop and its windows light up. */
export function BranchAddedArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#F4F5F7" /><path d="M0 170 Q180 140 360 170 L360 220 L0 220Z" fill="#ECEEF2" />
<circle cx="66" cy="160" r="22" fill="#0FA968" /><rect x="63" y="160" width="6" height="28" fill="#0B0D12" /><circle cx="300" cy="150" r="28" fill="#0D8B57" /><rect x="297" y="150" width="6" height="38" fill="#0B0D12" />
<g className="mo-sh"><rect x="110" y="84" width="150" height="104" fill="#fff" /></g>
<path d="M102 76 L268 76 L260 104 L110 104Z" fill="#FFCF28" /><rect x="118" y="76" width="14" height="28" fill="#fff" /><rect x="146" y="76" width="14" height="28" fill="#fff" /><rect x="174" y="76" width="14" height="28" fill="#fff" /><rect x="202" y="76" width="14" height="28" fill="#fff" /><rect x="230" y="76" width="14" height="28" fill="#fff" />
<rect x="122" y="120" width="48" height="40" rx="4" fill="#DCE0E8" className="mo-m6w" /><rect x="214" y="120" width="34" height="40" rx="4" fill="#DCE0E8" className="mo-m6w" style={{ animationDelay: ".35s" }} />
<rect x="180" y="124" width="26" height="64" fill="#0B0D12" /><rect x="198" y="152" width="4" height="12" rx="2" fill="#FFCF28" />
<rect x="40" y="186" width="290" height="6" rx="3" fill="#0B0D12" />
<g className="mo-m6p"><path d="M185 18 c-16 0 -26 12 -26 25 c0 18 26 38 26 38 s26 -20 26 -38 c0 -13 -10 -25 -26 -25z" fill="#FF6B4A" stroke="#0B0D12" strokeWidth="3" /><circle cx="185" cy="43" r="9" fill="#fff" /></g>
    </Art>
  );
}

/** A low rating came in: the bell rings and the rating pops in. */
export function LowRatingArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#FFF0EC" /><circle cx="150" cy="104" r="40" fill="none" stroke="#FF6B4A" strokeWidth="4" className="mo-m7r" />
<g className="mo-m7b"><rect x="146" y="36" width="8" height="14" rx="4" fill="#0B0D12" /><path d="M118 132 L118 94 C118 68 132 52 150 52 C168 52 182 68 182 94 L182 132 L192 144 L108 144 Z" fill="#0B0D12" /><circle cx="150" cy="154" r="10" fill="#0B0D12" /></g>
<circle cx="178" cy="62" r="11" fill="#FF6B4A" stroke="#FFF0EC" strokeWidth="4" className="mo-m7d" />
<path d="M92 82 q-12 22 0 44" fill="none" stroke="#0B0D12" strokeWidth="4" strokeLinecap="round" className="mo-m7a" /><path d="M208 82 q12 22 0 44" fill="none" stroke="#0B0D12" strokeWidth="4" strokeLinecap="round" className="mo-m7a" />
<g className="mo-m7u"><g className="mo-sh"><rect x="214" y="128" width="116" height="46" rx="14" fill="#fff" /></g><g transform="translate(226 140) scale(0.7083333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(245 140) scale(0.7083333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFCF28"   /></g><g transform="translate(264 140) scale(0.7083333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(283 140) scale(0.7083333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g><g transform="translate(302 140) scale(0.7083333333333334)"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#E5DFD5"   /></g></g>
<rect y="196" width="360" height="24" fill="#FFC6B8" />
    </Art>
  );
}

/** Something went wrong: the plug misses the socket. */
export function ErrorArt({ className }: { className?: string }) {
  return (
    <Art className={className}>
      <rect width="360" height="220" fill="#F6F7F9" /><rect y="190" width="360" height="30" fill="#ECEEF2" />
<path d="M-10 160 C 40 160 52 122 96 122" fill="none" stroke="#0B0D12" strokeWidth="9" strokeLinecap="round" />
<g className="mo-m8p"><path d="M92 122 L118 122" stroke="#0B0D12" strokeWidth="9" strokeLinecap="round" /><g className="mo-sh"><rect x="114" y="104" width="50" height="36" rx="8" fill="#FFCF28" /></g><rect x="164" y="111" width="20" height="6" rx="2" fill="#0B0D12" /><rect x="164" y="127" width="20" height="6" rx="2" fill="#0B0D12" /></g>
<g className="mo-sh"><rect x="230" y="72" width="96" height="100" rx="20" fill="#fff" /></g><circle cx="278" cy="122" r="30" fill="#F4F5F7" /><rect x="266" y="106" width="8" height="12" rx="2" fill="#0B0D12" /><rect x="282" y="106" width="8" height="12" rx="2" fill="#0B0D12" /><path d="M268 136 q10 -8 20 0" fill="none" stroke="#0B0D12" strokeWidth="3.5" strokeLinecap="round" />
<path d="M206 98 l-8 12 h10 l-8 12" fill="none" stroke="#FF6B4A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="mo-m8s" />
    </Art>
  );
}
