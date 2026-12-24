const flakes = [
  [5, 32, 34], [29, 13, 23], [47, 23, 44], [57, 75, 28],
  [92, 28, 33], [93, 67, 46], [32, 84, 40], [11, 68, 22],
];
const sparks = [[55,31,24],[84,21,18],[88,48,32],[52,56,17],[82,72,15],[60,18,14]];
const nightSparks = [[18,22,18],[72,16,22],[86,38,16],[40,18,14],[64,28,20],[28,48,12]];

function Forest({ side }: { side: string }) {
  return (
    <svg className={`forest ${side}`} viewBox="0 0 410 300" fill="none">
      {[[0, 28, 1.35], [152, 115, 0.72], [215, 165, 0.55], [290, 197, 0.37], [88, 110, 0.96]].map(([x,y,s]) =>
        <g key={x} transform={`translate(${x - 35},${y}) scale(${s})`} opacity={s > 1 ? 0.7 : 0.52}>
          <path fill="#fffdf8" d="M60 1 Q54 1 23 65 Q20 72 34 71 L9 117 Q6 126 24 125 L0 169 Q-5 182 53 180 V215 H67 V180 Q125 182 120 169 L96 125 Q114 126 111 117 L86 71 Q100 72 97 65 Q66 1 60 1"/>
        </g>)}
    </svg>
  );
}

function Snow({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => {
    const size = 3 + i * 17 % 8;
    return <i key={i} style={{
      left: `${(i * 73.6 + 1) % 100}%`, top: `${(i * i * 7.7 + i * 13) % 92}%`,
      width: size, height: size, animationDelay: `-${i * 0.73}s`, filter: `blur(${i % 3}px)`,
    }} />;
  });
}

export default function Winter({ festive }: { festive: boolean }) {
  return (
    <div className={`winter ${festive ? "festive" : ""}`} aria-hidden="true">
      <div className="scene-day">
        <Forest side="left" /><Forest side="right" />
        <svg className="drifts" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path d="M0 10C228 9 370 192 792 119Q1281 34 1440 58V240H0Z" fill="#fffdf9" opacity=".68"/>
          <path d="M0 124Q328 51 716 138T1440 4V240H0Z" fill="#fffdfa" opacity=".83"/>
        </svg>
        <Snow count={76} />
        {flakes.map(([x,y,size]) =>
          <svg key={x} className="flake" style={{ left: `${x}%`, top: `${y}%`, width: size, rotate: `${x * 7}deg` }}
            viewBox="-20 -20 40 40" stroke="white" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            {[0,60,120,180,240,300].map(a => <path key={a} transform={`rotate(${a})`} d="M0 0V-17M-5 -13L0 -9L5 -13"/>)}
          </svg>)}
        {sparks.map(([x,y,size]) =>
          <svg key={x} className="spark" style={{ left: `${x}%`, top: `${y}%`, width: size, animationDelay: `-${y}s` }} viewBox="0 0 30 36">
            <path fill="#ffca5b" d="M15 0C17 12 19 15 30 18C19 20 17 24 15 36C13 24 11 20 0 18C11 15 13 12 15 0"/>
          </svg>)}
      </div>
      <div className="scene-night">
        <div className="glow" />
        <Forest side="left" /><Forest side="right" />
        <svg className="drifts" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path d="M0 40C260 10 520 170 860 96Q1240 28 1440 70V240H0Z" fill="#f7efe4" opacity=".28"/>
          <path d="M0 130Q360 70 760 150T1440 40V240H0Z" fill="#fff8ee" opacity=".42"/>
        </svg>
        <Snow count={110} />
        {nightSparks.map(([x,y,size]) =>
          <svg key={x} className="spark" style={{ left: `${x}%`, top: `${y}%`, width: size, animationDelay: `-${y}s` }} viewBox="0 0 30 36">
            <path fill="#ffe08a" d="M15 0C17 12 19 15 30 18C19 20 17 24 15 36C13 24 11 20 0 18C11 15 13 12 15 0"/>
          </svg>)}
      </div>
    </div>
  );
}
