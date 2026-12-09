import { useEffect, useRef, useState } from 'react';
import type { DayPeriod } from '../lib/time';
import { ROOM_PALETTE } from './roomPalette';

export type RabbitMood = 'sleeping' | 'awake' | 'petted' | 'treating' | 'staring';
export type FishMood = 'swimming' | 'feeding' | 'petted';

interface BurrowRabbitSceneProps {
  period: DayPeriod;
  className?: string;
  onInteract?: (message: string) => void;
  onToggleDayNight?: () => void;
}

export function BurrowRabbitScene({
  period,
  className = '',
  onInteract,
  onToggleDayNight,
}: BurrowRabbitSceneProps) {
  const isNightRoom = period === 'evening' || period === 'night';

  const [mood, setMood] = useState<RabbitMood>(() =>
    isNightRoom ? 'sleeping' : 'awake',
  );
  const [fishMood, setFishMood] = useState<FishMood>('swimming');
  const [nextFishAction, setNextFishAction] = useState<'feeding' | 'petted'>('feeding');
  const [lampOverride, setLampOverride] = useState<boolean | null>(null);

  const timerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const fishTimerRef = useRef<number | null>(null);

  const p = ROOM_PALETTE[period];
  const isLampOn = lampOverride !== null ? lampOverride : isNightRoom;
  const isDayRoom = !isNightRoom;
  const showClouds = period === 'afternoon';
  const showStars = period === 'night' || period === 'evening';

  // Sync rabbit location/sleep & auto lamp state when switching day <-> night
  useEffect(() => {
    setLampOverride(null);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
    setMood(isNightRoom ? 'sleeping' : 'awake');
  }, [isNightRoom]);

  // Periodically have the daytime rabbit pause and stare curiously at the 2 fish
  useEffect(() => {
    if (!isDayRoom) return;
    const interval = window.setInterval(() => {
      setMood((cur) => {
        if (cur !== 'awake') return cur;
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setMood((m) => (m === 'staring' ? 'awake' : m));
        }, 4800);
        return 'staring';
      });
    }, 18000);
    return () => window.clearInterval(interval);
  }, [isDayRoom]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
      if (fishTimerRef.current) window.clearTimeout(fishTimerRef.current);
    };
  }, []);

  const scheduleSleep = () => {
    if (!isNightRoom) return;
    if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
    sleepTimerRef.current = window.setTimeout(() => {
      setMood('sleeping');
    }, 15000);
  };

  const handleRabbitClick = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (isNightRoom && mood === 'sleeping') {
      setMood('awake');
      onInteract?.('Your rabbit woke up on the couch!');
    } else {
      setMood('petted');
      onInteract?.('Soft ears & happy purrs ♥');
      timerRef.current = window.setTimeout(() => {
        setMood('awake');
      }, 2600);
    }
    scheduleSleep();
  };

  const handleTreatClick = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setMood('treating');
    onInteract?.('Crunchy carrot treat!');
    timerRef.current = window.setTimeout(() => {
      setMood('awake');
    }, 2800);
    scheduleSleep();
  };

  const handleFishBowlClick = () => {
    if (fishTimerRef.current) window.clearTimeout(fishTimerRef.current);
    const action = nextFishAction;
    setFishMood(action);
    setNextFishAction(action === 'feeding' ? 'petted' : 'feeding');

    if (isDayRoom) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setMood('staring');
      timerRef.current = window.setTimeout(() => {
        setMood('awake');
      }, 4200);
    }

    onInteract?.(
      action === 'feeding'
        ? 'Sprinkled fish food — your rabbit is watching!'
        : 'Tapped & petted the fish bowl ♥',
    );

    fishTimerRef.current = window.setTimeout(() => {
      setFishMood('swimming');
    }, 3000);
  };

  const handleToggleLamps = () => {
    const next = !isLampOn;
    setLampOverride(next);
    onInteract?.(next ? 'Lamps turned on' : 'Lamps turned off');
  };

  const handleCelestialClick = () => {
    onToggleDayNight?.();
    onInteract?.(
      isDayRoom
        ? 'Night mode · rabbit hopped onto the couch'
        : 'Day mode · rabbit is hopping around!',
    );
  };

  const isAwake = !isNightRoom || mood !== 'sleeping';
  const isHappy = mood === 'petted' || mood === 'treating';
  const isDayHopping = isDayRoom && mood === 'awake';
  const isStaring = isDayRoom && mood === 'staring';

  const renderRabbitBody = (onFloor: boolean) => (
    <g
      role="button"
      tabIndex={0}
      aria-label={
        isNightRoom && mood === 'sleeping'
          ? 'Wake up the sleeping rabbit on the couch'
          : 'Pet the rabbit'
      }
      onClick={handleRabbitClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleRabbitClick();
        }
      }}
      className="cursor-pointer focus:outline-none"
    >
      <ellipse
        cx="48"
        cy={isAwake ? 50 : 46}
        rx="38"
        ry="6"
        fill={onFloor ? '#000000' : '#3D5945'}
        fillOpacity={onFloor ? '0.12' : '0.32'}
      />
      <circle cx="80" cy="36" r="8.5" fill="#FFFFFF" />

      <g className={isHappy ? 'rabbit-wiggle' : 'rabbit-breathe'}>
        <ellipse cx="52" cy="34" rx="29" ry="16" fill="#FAF7F2" />
        <ellipse cx="62" cy="36" rx="17" ry="11.5" fill="#F1EADF" />
      </g>

      <ellipse cx="24" cy="44" rx="10" ry="5" fill="#F2ECE1" />
      <ellipse cx="38" cy="45" rx="8" ry="4.5" fill="#FAF7F2" />

      {mood === 'treating' && (
        <g transform="translate(8, 39)">
          <polygon points="0,5 12,2 12,8" fill="#E3904F" />
          <ellipse cx="13" cy="5" rx="2.5" ry="3" fill="#5E8C6A" />
        </g>
      )}

      <g transform={isAwake ? 'translate(0, -3)' : undefined}>
        <g className="rabbit-ear-twitch">
          <ellipse
            cx="34"
            cy="7"
            rx="5.4"
            ry="15.5"
            transform={`rotate(${isStaring ? -2 : isAwake ? -6 : -14} 34 7)`}
            fill="#EFE7DA"
          />
          <ellipse
            cx="34.2"
            cy="7.5"
            rx="2.6"
            ry="10"
            transform={`rotate(${isStaring ? -2 : isAwake ? -6 : -14} 34.2 7.5)`}
            fill="#E5C8BE"
          />
        </g>
        <ellipse
          cx="42"
          cy="9"
          rx="5.6"
          ry="15.5"
          transform={`rotate(${isStaring ? 20 : isAwake ? 16 : 10} 42 9)`}
          fill="#FAF7F2"
        />
        <ellipse
          cx="41.8"
          cy="9.5"
          rx="2.7"
          ry="10"
          transform={`rotate(${isStaring ? 20 : isAwake ? 16 : 10} 41.8 9.5)`}
          fill="#EBD2CA"
        />
        <ellipse cx="29" cy="27" rx="15" ry="13.5" fill="#FAF7F2" />
        <ellipse
          cx="23.5"
          cy="31"
          rx={isHappy ? 4.8 : 4}
          ry="2.6"
          fill="#E5B0A8"
          fillOpacity={isHappy ? '0.9' : '0.72'}
        />
        <ellipse cx="15" cy="28" rx="2.4" ry="1.8" fill="#D9988E" />

        {isNightRoom && mood === 'sleeping' && (
          <path
            d="M22.5 24.8 Q25.5 22.4 28.5 24.8 Q25.5 23.9 22.5 24.8 Z"
            fill="#4A453F"
          />
        )}
        {(isDayRoom || mood === 'awake') && !isHappy && (
          <g>
            <circle cx="25" cy="23.5" r={isStaring ? 3 : 2.7} fill="#3B3632" />
            <circle cx="24.1" cy="22.5" r="1" fill="#FFFFFF" />
          </g>
        )}
        {isHappy && (
          <path
            d="M21.5 24.5 Q25 20.5 28.5 24.5"
            stroke="#4A453F"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>

      {isNightRoom && mood === 'sleeping' && (
        <text
          x="28"
          y="0"
          fill="#5D564E"
          fontSize="11"
          fontWeight="600"
          className="rabbit-zzz"
        >
          z
        </text>
      )}

      {isHappy && (
        <g className="rabbit-heart" transform="translate(18, -12)">
          <path
            d="M6 10.5 C6 10.5 0 6.8 0 3.2 C0 1.4 1.4 0 3.1 0 C4.2 0 5.3 0.7 6 1.7 C6.7 0.7 7.8 0 8.9 0 C10.6 0 12 1.4 12 3.2 C12 6.8 6 10.5 6 10.5 Z"
            fill="#D98A7A"
          />
        </g>
      )}
    </g>
  );

  return (
    <svg
      viewBox="0 0 760 300"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Cozy living room nook in ${period} light`}
      className={className}
    >
      <defs>
        <linearGradient id="brw-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.wallTop} className="rabbit-sky-transition" />
          <stop offset="100%" stopColor={p.wallBottom} className="rabbit-sky-transition" />
        </linearGradient>
        <linearGradient id="brw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} className="rabbit-sky-transition" />
          <stop offset="100%" stopColor={p.skyBottom} className="rabbit-sky-transition" />
        </linearGradient>
        <linearGradient id="brw-lamp-cone" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#F8D286" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#F8D286" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="brw-sunbeam" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FFF7DC" stopOpacity="0" />
        </linearGradient>
        <pattern id="brw-rug-weave" width="12" height="8" patternUnits="userSpaceOnUse">
          <rect width="12" height="8" fill="#EAE2D2" />
          <rect x="2" y="2" width="4" height="2" rx="1" fill="#DED3BE" />
          <rect x="8" y="5" width="4" height="2" rx="1" fill="#DED3BE" />
        </pattern>
        <clipPath id="brw-win-clip">
          <path d="M398 88 C398 42 434 12 480 12 C526 12 562 42 562 88 V170 H398 V88 Z" />
        </clipPath>
        <clipPath id="brw-bowl-clip">
          <circle cx="305" cy="215" r="20.5" />
        </clipPath>
      </defs>

      {/* Wall & baseboard */}
      <rect width="760" height="226" fill="url(#brw-wall)" className="rabbit-sky-transition" />
      <rect y="218" width="760" height="8" fill={p.wallBottom} opacity="0.7" />

      {/* Wooden floorboards */}
      <rect y="226" width="760" height="74" fill={p.floor} className="rabbit-sky-transition" />
      <rect y="246" width="760" height="1.5" fill={p.plank} opacity="0.55" />
      <rect y="272" width="760" height="1.5" fill={p.plank} opacity="0.55" />

      {/* Textured woven rug */}
      <rect x="335" y="236" width="400" height="58" rx="10" fill="url(#brw-rug-weave)" />
      <rect x="335" y="236" width="400" height="5" rx="2" fill="#D5C8B2" opacity="0.6" />

      {/* Framed landscape art */}
      <g>
        <rect x="242" y="22" width="54" height="66" rx="4" fill="#B59B7E" />
        <rect x="247" y="27" width="44" height="56" rx="2" fill="#FBF7F0" />
        <rect x="252" y="32" width="34" height="46" rx="2" fill="#DCE8DF" />
        <circle cx="269" cy="44" r="6" fill="#E3A857" />
        <path d="M252 64 Q265 52 276 60 T286 58 V78 H252 Z" fill="#5E8C6A" />
        <path d="M252 70 Q268 64 286 70 V78 H252 Z" fill="#8C84B8" opacity="0.45" />
      </g>

      {/* Left clickable floor lamp */}
      <g
        role="button"
        tabIndex={0}
        aria-label={isLampOn ? 'Turn lamps off' : 'Turn lamps on'}
        onClick={handleToggleLamps}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggleLamps();
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        <polygon
          points="86,90 136,90 158,236 64,236"
          fill="url(#brw-lamp-cone)"
          style={{ opacity: isLampOn ? 0.9 : 0 }}
          className="rabbit-sky-transition"
        />
        <rect x="108" y="88" width="4" height="142" rx="2" fill="#9E8266" />
        <ellipse cx="110" cy="230" rx="18" ry="4" fill="#8E7257" />
        <path
          d="M86 32 C86 28 89 25 93 25 H127 C131 25 134 28 134 32 L140 88 C140.5 91 138 93 135 93 H85 C82 93 79.5 91 80 88 L86 32 Z"
          fill={isLampOn ? '#FAE2AD' : '#EFE8DB'}
          className="rabbit-sky-transition"
        />
      </g>

      {/* Glass Fish Bowl on floor between lamp & potted plant (2 fish inside!) */}
      <g
        role="button"
        tabIndex={0}
        aria-label="Feed or pet the two fish in the fish bowl"
        onClick={handleFishBowlClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFishBowlClick();
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        {/* Floor shadow */}
        <ellipse cx="305" cy="238" rx="18" ry="4.2" fill="#000000" fillOpacity="0.12" />

        {/* Outer glass bowl */}
        <circle cx="305" cy="215" r="22" fill="#E8F4FA" fillOpacity="0.65" />
        <g clipPath="url(#brw-bowl-clip)">
          {/* Water */}
          <rect x="283" y="206" width="44" height="32" fill="#B6DDF0" fillOpacity="0.72" />
          <ellipse cx="305" cy="206" rx="21" ry="3.2" fill="#D9EFF9" />

          {/* Tiny gravel & sea plants */}
          <ellipse cx="305" cy="235" rx="18" ry="4" fill="#D2BFA3" />
          <ellipse cx="296" cy="227" rx="2.5" ry="7" transform="rotate(-12 296 227)" fill="#5E8C6A" />
          <ellipse cx="300" cy="228" rx="2" ry="6" transform="rotate(14 300 228)" fill="#78A884" />

          {/* Fish 1 (Coral goldfish) */}
          <g transform={`translate(301, ${fishMood === 'feeding' ? 209 : 216})`}>
            <g className="fish-swim-a">
              <polygon points="-8,0 -13,-3.5 -13,3.5" fill="#E3904F" />
              <ellipse cx="-2" cy="0" rx="6" ry="3.6" fill="#EB9B5C" />
              <circle cx="1.8" cy="-0.8" r="0.9" fill="#2B2A28" />
            </g>
          </g>

          {/* Fish 2 (Golden-sky minnow) */}
          <g transform={`translate(309, ${fishMood === 'feeding' ? 213 : 223})`}>
            <g className="fish-swim-b">
              <polygon points="-7,0 -11.5,-3 -11.5,3" fill="#E3A857" />
              <ellipse cx="-1.5" cy="0" rx="5.2" ry="3.2" fill="#F2C464" />
              <circle cx="1.5" cy="-0.6" r="0.85" fill="#2B2A28" />
            </g>
          </g>

          {/* Food flakes when feeding */}
          {fishMood === 'feeding' && (
            <g className="fish-flake">
              <circle cx="299" cy="207" r="1.4" fill="#B87A45" />
              <circle cx="305" cy="209" r="1.3" fill="#C98D52" />
              <circle cx="311" cy="206" r="1.4" fill="#A66A38" />
            </g>
          )}

          {/* Tiny bubbles */}
          <g className="fish-bubble">
            <circle cx="302" cy="212" r="1.2" fill="#FFFFFF" fillOpacity="0.85" />
            <circle cx="310" cy="215" r="1" fill="#FFFFFF" fillOpacity="0.75" />
          </g>
        </g>

        {/* Glass rim & highlight */}
        <ellipse cx="305" cy="194" rx="11.5" ry="2.6" fill="#FFFFFF" fillOpacity="0.8" />
        <ellipse cx="305" cy="194" rx="9" ry="1.6" fill="#CBE4F2" fillOpacity="0.7" />
        <path
          d="M290 205 Q288 215 292 224"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />

        {/* Heart above fish bowl when petted */}
        {fishMood === 'petted' && (
          <g className="rabbit-heart" transform="translate(299, 174)">
            <path
              d="M5 8.8 C5 8.8 0 5.6 0 2.7 C0 1.2 1.2 0 2.6 0 C3.5 0 4.4 0.6 5 1.4 C5.6 0.6 6.5 0 7.4 0 C8.8 0 10 1.2 10 2.7 C10 5.6 5 8.8 5 8.8 Z"
              fill="#D98A7A"
            />
          </g>
        )}
      </g>

      {/* Potted plant */}
      <g>
        <ellipse cx="358" cy="238" rx="28" ry="6" fill="#000000" fillOpacity="0.08" />
        <ellipse cx="336" cy="136" rx="10" ry="30" transform="rotate(-32 336 136)" fill="#558262" />
        <ellipse cx="380" cy="136" rx="10" ry="30" transform="rotate(32 380 136)" fill="#5E8C6A" />
        <ellipse cx="346" cy="126" rx="9" ry="34" transform="rotate(-14 346 126)" fill="#6D9B79" />
        <ellipse cx="370" cy="126" rx="9" ry="34" transform="rotate(14 370 126)" fill="#78A884" />
        <ellipse cx="358" cy="122" rx="8.5" ry="36" fill="#639370" />
        <path
          d="M334 166 H382 L375 232 C374.5 235.5 371.5 238 368 238 H348 C344.5 238 341.5 235.5 341 232 L334 166 Z"
          fill="#C89E79"
        />
        <rect x="330" y="159" width="56" height="9" rx="4.5" fill="#D5AE8B" />
      </g>

      {/* Arched window with clickable Sun / Moon */}
      <g>
        <path
          d="M390 88 C390 36 430 4 480 4 C530 4 570 36 570 88 V176 H390 V88 Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <g clipPath="url(#brw-win-clip)">
          <rect x="398" y="10" width="164" height="162" fill="url(#brw-sky)" className="rabbit-sky-transition" />

          {isDayRoom && (
            <g
              role="button"
              tabIndex={0}
              aria-label="Switch to night and dark theme"
              onClick={handleCelestialClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCelestialClick();
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <circle cx="480" cy="40" r="24" fill="transparent" />
              <circle cx="480" cy="40" r="19" fill="#FFF3C4" fillOpacity="0.35" />
              <circle cx="480" cy="40" r="14" fill="#F9D57B" />
            </g>
          )}

          <g style={{ opacity: showClouds ? 0.85 : 0 }} className="rabbit-sky-transition pointer-events-none">
            <rect x="412" y="42" width="44" height="14" rx="7" fill="#FFFFFF" />
            <circle cx="428" cy="41" r="9" fill="#FFFFFF" />
            <circle cx="442" cy="42" r="7" fill="#FFFFFF" />
            <rect x="502" y="54" width="38" height="12" rx="6" fill="#FFFFFF" />
            <circle cx="516" cy="53" r="8" fill="#FFFFFF" />
          </g>

          {showStars && (
            <g>
              <circle cx="420" cy="42" r="1.8" fill="#FFF7DF" />
              <circle cx="454" cy="30" r="1.4" fill="#FFF7DF" />
              <circle cx="532" cy="46" r="1.6" fill="#FFF7DF" />
              <circle cx="542" cy="70" r="1.2" fill="#FFF7DF" />
              <circle cx="412" cy="74" r="1.3" fill="#FFF7DF" />
              <g
                role="button"
                tabIndex={0}
                aria-label="Switch to day and light theme"
                onClick={handleCelestialClick}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCelestialClick();
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx="502" cy="38" r="22" fill="transparent" />
                <circle cx="502" cy="38" r="10.5" fill="#FBEAC2" />
                <circle cx="507.5" cy="35" r="8.8" fill={p.skyTop} />
              </g>
            </g>
          )}

          <path d="M398 122 Q446 76 488 114 T562 102 V150 H398 Z" fill={p.hillFar} className="rabbit-sky-transition pointer-events-none" />
          <path d="M398 134 Q448 120 496 132 T562 126 V152 H398 Z" fill={p.hillNear} className="rabbit-sky-transition pointer-events-none" />
          <rect x="398" y="144" width="164" height="28" fill={p.water} className="rabbit-sky-transition pointer-events-none" />
          <rect x="422" y="128" width="5" height="22" rx="2" fill="#7D5D46" className="pointer-events-none" />
          <circle cx="424" cy="108" r="22" fill={p.treeA} className="rabbit-sky-transition pointer-events-none" />
          <circle cx="409" cy="116" r="14" fill={p.treeB} className="rabbit-sky-transition pointer-events-none" />
          <rect x="538" y="120" width="5" height="28" rx="2" fill="#7D5D46" className="pointer-events-none" />
          <circle cx="540" cy="100" r="24" fill={p.treeB} className="rabbit-sky-transition pointer-events-none" />
          <circle cx="522" cy="112" r="14" fill={p.treeA} className="rabbit-sky-transition pointer-events-none" />
          <rect x="452" y="12" width="5" height="160" fill="#FFFFFF" fillOpacity="0.92" className="pointer-events-none" />
          <rect x="508" y="12" width="5" height="160" fill="#FFFFFF" fillOpacity="0.92" className="pointer-events-none" />
          <rect x="398" y="92" width="164" height="5" fill="#FFFFFF" fillOpacity="0.92" className="pointer-events-none" />
        </g>
        <rect x="382" y="170" width="196" height="8" rx="4" fill="#EFE8DC" />
      </g>

      {/* Daytime sunbeam */}
      <polygon
        points="380,178 548,178 615,285 415,285"
        fill="url(#brw-sunbeam)"
        style={{ opacity: isDayRoom ? 0.7 : 0 }}
        className="rabbit-sky-transition pointer-events-none"
      />

      {/* Right clickable floor lamp */}
      <g
        role="button"
        tabIndex={0}
        aria-label={isLampOn ? 'Turn lamps off' : 'Turn lamps on'}
        onClick={handleToggleLamps}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggleLamps();
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        <polygon
          points="666,90 716,90 738,236 644,236"
          fill="url(#brw-lamp-cone)"
          style={{ opacity: isLampOn ? 0.95 : 0 }}
          className="rabbit-sky-transition"
        />
        <rect x="689" y="88" width="4" height="142" rx="2" fill="#9E8266" />
        <ellipse cx="691" cy="230" rx="18" ry="4" fill="#8E7257" />
        <path
          d="M667 32 C667 28 670 25 674 25 H708 C712 25 715 28 715 32 L721 88 C721.5 91 719 93 716 93 H666 C663 93 660.5 91 661 88 L667 32 Z"
          fill={isLampOn ? '#FAE2AD' : '#EFE8DB'}
          className="rabbit-sky-transition"
        />
      </g>

      {/* Cozy sage armchair (rabbit sleeps here at night) */}
      <g>
        <ellipse cx="536" cy="258" rx="84" ry="10" fill="#000000" fillOpacity="0.1" />
        <path d="M472 238 H482 L478 258 H470 Z" fill="#6B5341" />
        <path d="M590 238 H600 L602 258 H594 Z" fill="#6B5341" />
        <rect x="464" y="106" width="144" height="96" rx="16" fill="#5D8468" />
        <rect x="534" y="130" width="50" height="42" rx="10" transform="rotate(6 559 151)" fill="#EDE5D7" />
        <rect x="541" y="138" width="36" height="26" rx="6" transform="rotate(6 559 151)" fill="#E0D5C3" opacity="0.6" />
        <rect x="472" y="176" width="128" height="44" rx="12" fill="#709A7B" />
        <rect x="454" y="156" width="28" height="82" rx="12" fill="#4E7358" />
        <rect x="590" y="156" width="28" height="82" rx="12" fill="#4E7358" />
        <rect x="460" y="216" width="152" height="24" rx="8" fill="#5D8468" />

        {isNightRoom && (
          <g transform={`translate(486, ${isAwake ? 130 : 134})`}>
            {renderRabbitBody(false)}
          </g>
        )}
      </g>

      {/* Side table with books, treat jar, and mug */}
      <g>
        <ellipse cx="690" cy="258" rx="28" ry="5" fill="#000000" fillOpacity="0.08" />
        <path d="M674 190 H680 L672 256 H667 Z" fill="#8C6E52" />
        <path d="M700 190 H706 L713 256 H708 Z" fill="#8C6E52" />
        <rect x="688" y="190" width="5" height="62" rx="2" fill="#7D6147" />
        <ellipse cx="690" cy="188" rx="36" ry="6.5" fill="#9E7E5F" />
        <ellipse cx="690" cy="186" rx="36" ry="5.5" fill="#B29172" />

        <rect x="658" y="177" width="22" height="5.5" rx="2" fill="#8C84B8" />
        <rect x="660" y="171.5" width="19" height="5.5" rx="2" fill="#E3A857" />

        <g
          role="button"
          tabIndex={0}
          aria-label="Give the rabbit a treat from the jar"
          onClick={handleTreatClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTreatClick();
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <rect x="683" y="165" width="15" height="19" rx="4" fill="#FAF6EF" fillOpacity="0.9" />
          <rect x="684.5" y="167" width="12" height="15" rx="3" fill="#EFE4D2" />
          <circle cx="688" cy="178" r="2.2" fill="#E3904F" />
          <circle cx="693" cy="177" r="2.1" fill="#D98A7A" />
          <circle cx="690.5" cy="173" r="2" fill="#E3A857" />
          <rect
            x="685"
            y={mood === 'treating' ? 158 : 161.5}
            width="11"
            height="4"
            rx="1.5"
            fill="#B98E68"
          />
        </g>

        <rect x="702" y="168" width="15" height="15" rx="3.5" fill="#FAF6F0" />
        <path d="M717 172 C722 172 722 180 717 180" stroke="#FAF6F0" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="709.5" cy="168.5" rx="6" ry="1.6" fill="#9E6E52" />
        <path d="M707 164 Q705 159 708 155" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M712 163 Q714 159 711 154" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Daytime rabbit: hops around the floor or sits by the plant staring at the fish bowl */}
      {isDayRoom && (
        isStaring ? (
          <g transform="translate(382, 218)">{renderRabbitBody(true)}</g>
        ) : (
          <g transform="translate(440, 218)">
            <g className={isDayHopping ? 'rabbit-day-roam' : undefined}>
              <g className={isDayHopping ? 'rabbit-day-hop' : undefined}>
                {renderRabbitBody(true)}
              </g>
            </g>
          </g>
        )
      )}
    </svg>
  );
}
