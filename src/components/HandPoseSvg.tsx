import React from 'react';

interface PoseConfig {
  thumb: 'up' | 'down' | 'out' | 'tucked' | 'pinch';
  index: 'up' | 'spread' | 'curled' | 'pinch';
  middle: 'up' | 'spread' | 'curled';
  ring: 'up' | 'spread' | 'curled';
  pinky: 'up' | 'spread' | 'curled';
  labelText?: string;
}

const POSE_MAP: Record<string, PoseConfig> = {
  hello: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' },
  yes: { thumb: 'tucked', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' },
  no: { thumb: 'pinch', index: 'pinch', middle: 'curled', ring: 'curled', pinky: 'curled' },
  good: { thumb: 'up', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' },
  bad: { thumb: 'down', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' },
  ily: { thumb: 'out', index: 'up', middle: 'curled', ring: 'curled', pinky: 'spread' },
  peace: { thumb: 'tucked', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' },
  ok: { thumb: 'pinch', index: 'pinch', middle: 'spread', ring: 'spread', pinky: 'spread' },
  b: { thumb: 'tucked', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
  i: { thumb: 'tucked', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up' },
  l: { thumb: 'out', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' },
  u: { thumb: 'tucked', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled' },
  y: { thumb: 'out', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread' },
  one: { thumb: 'tucked', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' },
  three: { thumb: 'tucked', index: 'spread', middle: 'up', ring: 'spread', pinky: 'curled' },
  four: { thumb: 'tucked', index: 'spread', middle: 'up', ring: 'spread', pinky: 'spread' },
};

/**
 * Clean schematic hand-pose landmark diagram styled to match MediaPipe's 21-point skeleton.
 */
export const HandPoseSvg: React.FC<{ poseKey: string; className?: string }> = ({
  poseKey,
  className = 'w-28 h-28',
}) => {
  const cfg: PoseConfig = POSE_MAP[poseKey.toLowerCase()] ?? POSE_MAP.hello;
  const flipDown = cfg.thumb === 'down';

  const drawFinger = (
    baseX: number,
    baseY: number,
    state: 'up' | 'spread' | 'curled' | 'pinch',
    spreadX: number,
    length: number,
    key: string
  ) => {
    let tipX = baseX;
    let tipY = baseY - length;
    let midX = baseX;
    let midY = baseY - length * 0.55;

    if (state === 'spread') {
      tipX = baseX + spreadX;
      tipY = baseY - length * 0.96;
      midX = baseX + spreadX * 0.55;
      midY = baseY - length * 0.52;
    } else if (state === 'curled') {
      tipX = baseX;
      tipY = baseY + 10;
      midX = baseX;
      midY = baseY - 4;
    } else if (state === 'pinch') {
      tipX = 50;
      tipY = 66;
      midX = baseX - 5;
      midY = baseY - 12;
    }

    const active = state !== 'curled';
    return (
      <g key={key}>
        <line
          x1={baseX}
          y1={baseY}
          x2={midX}
          y2={midY}
          className={active ? 'stroke-blue-600 dark:stroke-blue-400' : 'stroke-slate-300 dark:stroke-slate-600'}
          strokeWidth={active ? 3 : 2.5}
          strokeLinecap="round"
        />
        <line
          x1={midX}
          y1={midY}
          x2={tipX}
          y2={tipY}
          className={active ? 'stroke-violet-600 dark:stroke-violet-400' : 'stroke-slate-300 dark:stroke-slate-600'}
          strokeWidth={active ? 3 : 2.5}
          strokeLinecap="round"
        />
        <circle cx={baseX} cy={baseY} r={2.6} className="fill-slate-400 dark:fill-slate-500" />
        <circle cx={midX} cy={midY} r={2.3} className={active ? 'fill-blue-600 dark:fill-blue-400' : 'fill-slate-400 dark:fill-slate-600'} />
        <circle cx={tipX} cy={tipY} r={3.4} className={active ? 'fill-violet-600 dark:fill-violet-400' : 'fill-slate-400 dark:fill-slate-600'} />
      </g>
    );
  };

  // Thumb geometry
  let thumbMid = { x: 34, y: 74 };
  let thumbTip = { x: 26, y: 60 };
  let thumbActive = true;
  if (cfg.thumb === 'out') {
    thumbMid = { x: 30, y: 72 };
    thumbTip = { x: 18, y: 58 };
  } else if (cfg.thumb === 'up' || cfg.thumb === 'down') {
    thumbMid = { x: 36, y: 60 };
    thumbTip = { x: 36, y: 36 };
  } else if (cfg.thumb === 'tucked') {
    thumbMid = { x: 42, y: 78 };
    thumbTip = { x: 56, y: 76 };
    thumbActive = false;
  } else if (cfg.thumb === 'pinch') {
    thumbMid = { x: 38, y: 74 };
    thumbTip = { x: 50, y: 66 };
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-label={`${poseKey} hand pose diagram`}
      role="img"
    >
      <g transform={flipDown ? 'rotate(180 60 60)' : undefined}>
        {/* Palm polygon */}
        <path
          d="M44 96 L42 64 L56 60 L70 62 L82 68 L74 96 Z"
          className="fill-blue-500/8 stroke-slate-300 dark:fill-violet-400/10 dark:stroke-slate-600"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {/* Wrist anchor */}
        <circle cx={59} cy={96} r={3.5} className="fill-blue-700 dark:fill-blue-400" />
        {/* Palm rays */}
        <line x1={59} y1={96} x2={44} y2={64} className="stroke-slate-300/80 dark:stroke-slate-600/80" strokeWidth={1.2} />
        <line x1={59} y1={96} x2={57} y2={60} className="stroke-slate-300/80 dark:stroke-slate-600/80" strokeWidth={1.2} />
        <line x1={59} y1={96} x2={70} y2={62} className="stroke-slate-300/80 dark:stroke-slate-600/80" strokeWidth={1.2} />
        <line x1={59} y1={96} x2={82} y2={68} className="stroke-slate-300/80 dark:stroke-slate-600/80" strokeWidth={1.2} />

        {/* Thumb */}
        <line
          x1={44}
          y1={86}
          x2={thumbMid.x}
          y2={thumbMid.y}
          className={thumbActive ? 'stroke-blue-600 dark:stroke-blue-400' : 'stroke-slate-300 dark:stroke-slate-600'}
          strokeWidth={thumbActive ? 3 : 2.4}
          strokeLinecap="round"
        />
        <line
          x1={thumbMid.x}
          y1={thumbMid.y}
          x2={thumbTip.x}
          y2={thumbTip.y}
          className={thumbActive ? 'stroke-violet-600 dark:stroke-violet-400' : 'stroke-slate-300 dark:stroke-slate-600'}
          strokeWidth={thumbActive ? 3 : 2.4}
          strokeLinecap="round"
        />
        <circle cx={thumbMid.x} cy={thumbMid.y} r={2.3} className={thumbActive ? 'fill-blue-600 dark:fill-blue-400' : 'fill-slate-400 dark:fill-slate-600'} />
        <circle cx={thumbTip.x} cy={thumbTip.y} r={3.4} className={thumbActive ? 'fill-violet-600 dark:fill-violet-400' : 'fill-slate-400 dark:fill-slate-600'} />

        {/* Four fingers */}
        {drawFinger(44, 64, cfg.index, -9, 34, 'index')}
        {drawFinger(57, 60, cfg.middle, -1, 40, 'middle')}
        {drawFinger(70, 62, cfg.ring, 9, 36, 'ring')}
        {drawFinger(82, 68, cfg.pinky, 17, 29, 'pinky')}

        {/* Pinch contact highlight ring */}
        {(cfg.thumb === 'pinch' || cfg.index === 'pinch') && (
          <circle
            cx={50}
            cy={66}
            r={6.5}
            className="fill-none stroke-violet-600/70 dark:stroke-violet-400/80"
            strokeWidth={1.6}
            strokeDasharray="2 2"
          />
        )}
      </g>
    </svg>
  );
};
