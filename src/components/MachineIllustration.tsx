import React from 'react';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

/**
 * Schematic line illustrations of each machine, built from a small set of parts.
 * ViewBox is 200 x 140. Swap any of these for a real photo by rendering an <Image>
 * in place of <MachineIllustration> on the card.
 */

const FRAME = '#8B94A3';
const PAD = colors.accent;
const STACK = '#4B5563';
const ACCENT2 = colors.blue;

type P = { x: number; y: number };

function Stack({ x, y, h = 56, w = 22 }: { x: number; y: number; h?: number; w?: number }) {
  const plates = Math.floor(h / 6);
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={2} fill={STACK} />
      {Array.from({ length: plates }).map((_, i) => (
        <Line key={i} x1={x} y1={y + i * 6 + 3} x2={x + w} y2={y + i * 6 + 3} stroke="#1F242B" strokeWidth={1} />
      ))}
      <Line x1={x + w / 2} y1={y - 10} x2={x + w / 2} y2={y + h} stroke={FRAME} strokeWidth={2} />
    </G>
  );
}

function Post({ x, y1, y2, w = 5 }: { x: number; y1: number; y2: number; w?: number }) {
  return <Rect x={x - w / 2} y={Math.min(y1, y2)} width={w} height={Math.abs(y2 - y1)} rx={2} fill={FRAME} />;
}

function Beam({ a, b, w = 5 }: { a: P; b: P; w?: number }) {
  return <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={FRAME} strokeWidth={w} strokeLinecap="round" />;
}

function Pad({ x, y, w, h, rot = 0 }: { x: number; y: number; w: number; h: number; rot?: number }) {
  return <Rect x={x} y={y} width={w} height={h} rx={4} fill={PAD} transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`} />;
}

function Seat({ x, y }: { x: number; y: number }) {
  return (
    <G>
      <Pad x={x} y={y} w={34} h={9} />
      <Post x={x + 17} y1={y + 9} y2={128} />
    </G>
  );
}

function Floor() {
  return <Line x1={10} y1={128} x2={190} y2={128} stroke="#2A2F37" strokeWidth={2} />;
}

function Cable({ pts }: { pts: P[] }) {
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  return <Path d={d} stroke={ACCENT2} strokeWidth={1.6} fill="none" strokeDasharray="3 2" />;
}

function Pulley({ x, y }: P) {
  return <Circle cx={x} cy={y} r={4} fill="#1F242B" stroke={FRAME} strokeWidth={2} />;
}

function Handle({ x, y, w = 20, vertical }: { x: number; y: number; w?: number; vertical?: boolean }) {
  return vertical ? (
    <Rect x={x - 2} y={y} width={4} height={w} rx={2} fill="#D1D5DB" />
  ) : (
    <Rect x={x} y={y - 2} width={w} height={4} rx={2} fill="#D1D5DB" />
  );
}

function Plates({ x, y, n = 2, r = 10 }: { x: number; y: number; n?: number; r?: number }) {
  return (
    <G>
      {Array.from({ length: n }).map((_, i) => (
        <Circle key={i} cx={x + i * 7} cy={y} r={r} fill="#374151" stroke="#111318" strokeWidth={2} />
      ))}
    </G>
  );
}

const ART: Record<string, React.ReactNode> = {
  pulldown: (
    <G>
      <Post x={150} y1={18} y2={128} />
      <Beam a={{ x: 150, y: 18 }} b={{ x: 80, y: 18 }} />
      <Pulley x={80} y={22} />
      <Cable pts={[{ x: 80, y: 26 }, { x: 80, y: 44 }]} />
      <Handle x={50} y={46} w={60} />
      <Cable pts={[{ x: 145, y: 22 }, { x: 145, y: 60 }]} />
      <Stack x={134} y={60} />
      <Seat x={64} y={92} />
      <Pad x={66} y={78} w={30} h={7} />
      <Post x={100} y1={78} y2={92} />
      <Floor />
    </G>
  ),
  row: (
    <G>
      <Beam a={{ x: 30, y: 110 }} b={{ x: 170, y: 110 }} w={6} />
      <Seat x={110} y={96} />
      <Pad x={40} y={86} w={10} h={28} rot={-15} />
      <Pulley x={56} y={100} />
      <Cable pts={[{ x: 60, y: 100 }, { x: 95, y: 92 }]} />
      <Handle x={95} y={92} w={14} vertical />
      <Post x={22} y1={40} y2={128} />
      <Cable pts={[{ x: 22, y: 44 }, { x: 22, y: 64 }]} />
      <Stack x={11} y={64} h={46} />
      <Floor />
    </G>
  ),
  chestpress: (
    <G>
      <Seat x={80} y={92} />
      <Pad x={66} y={48} w={9} h={46} />
      <Beam a={{ x: 70, y: 50 }} b={{ x: 120, y: 62 }} />
      <Handle x={120} y={54} w={18} vertical />
      <Post x={150} y1={30} y2={128} />
      <Cable pts={[{ x: 150, y: 32 }, { x: 150, y: 60 }]} />
      <Stack x={139} y={60} />
      <Floor />
    </G>
  ),
  incline: (
    <G>
      <Seat x={78} y={96} />
      <Pad x={60} y={50} w={9} h={50} rot={-25} />
      <Beam a={{ x: 70, y: 60 }} b={{ x: 112, y: 36 }} />
      <Handle x={112} y={26} w={18} vertical />
      <Plates x={150} y={42} n={3} r={12} />
      <Post x={140} y1={54} y2={128} />
      <Post x={168} y1={54} y2={128} />
      <Floor />
    </G>
  ),
  pecdeck: (
    <G>
      <Seat x={84} y={94} />
      <Pad x={96} y={44} w={9} h={52} />
      <Pad x={50} y={44} w={9} h={40} />
      <Pad x={140} y={44} w={9} h={40} />
      <Beam a={{ x: 54, y: 44 }} b={{ x: 100, y: 28 }} />
      <Beam a={{ x: 144, y: 44 }} b={{ x: 100, y: 28 }} />
      <Post x={100} y1={28} y2={44} />
      <Post x={170} y1={30} y2={128} />
      <Stack x={159} y={66} />
      <Floor />
    </G>
  ),
  shoulderpress: (
    <G>
      <Seat x={80} y={92} />
      <Pad x={66} y={48} w={9} h={46} />
      <Beam a={{ x: 70, y: 50 }} b={{ x: 120, y: 40 }} />
      <Handle x={120} y={24} w={18} vertical />
      <Handle x={120} y={22} w={20} />
      <Post x={150} y1={24} y2={128} />
      <Cable pts={[{ x: 150, y: 26 }, { x: 150, y: 60 }]} />
      <Stack x={139} y={60} />
      <Floor />
    </G>
  ),
  lateral: (
    <G>
      <Seat x={84} y={96} />
      <Pad x={94} y={50} w={9} h={48} />
      <Pad x={50} y={70} w={30} h={8} rot={-35} />
      <Pad x={122} y={70} w={30} h={8} rot={35} />
      <Beam a={{ x: 60, y: 50 }} b={{ x: 140, y: 50 }} />
      <Post x={100} y1={36} y2={50} />
      <Post x={170} y1={30} y2={128} />
      <Stack x={159} y={66} />
      <Floor />
    </G>
  ),
  legpress: (
    <G>
      <Beam a={{ x: 20, y: 128 }} b={{ x: 160, y: 40 }} w={6} />
      <Pad x={36} y={74} w={9} h={48} rot={-35} />
      <Pad x={60} y={100} w={30} h={9} rot={-15} />
      <Pad x={120} y={30} w={11} h={50} rot={-35} />
      <Plates x={148} y={34} n={3} r={13} />
      <Post x={30} y1={100} y2={128} />
      <Post x={110} y1={75} y2={128} />
      <Floor />
    </G>
  ),
  hacksquat: (
    <G>
      <Beam a={{ x: 30, y: 128 }} b={{ x: 150, y: 24 }} w={6} />
      <Pad x={66} y={56} w={12} h={56} rot={-40} />
      <Pad x={52} y={56} w={20} h={9} rot={-40} />
      <Pad x={88} y={34} w={20} h={9} rot={-40} />
      <Pad x={40} y={110} w={40} h={8} rot={-10} />
      <Plates x={128} y={36} n={3} r={12} />
      <Post x={24} y1={96} y2={128} />
      <Floor />
    </G>
  ),
  smith: (
    <G>
      <Post x={40} y1={14} y2={128} w={6} />
      <Post x={160} y1={14} y2={128} w={6} />
      <Beam a={{ x: 40, y: 14 }} b={{ x: 160, y: 14 }} />
      <Line x1={52} y1={20} x2={52} y2={124} stroke="#2A2F37" strokeWidth={2} />
      <Line x1={148} y1={20} x2={148} y2={124} stroke="#2A2F37" strokeWidth={2} />
      <Rect x={44} y={60} width={112} height={5} rx={2} fill="#D1D5DB" />
      <Plates x={30} y={62} n={2} r={14} />
      <Plates x={163} y={62} n={2} r={14} />
      <Floor />
    </G>
  ),
  legext: (
    <G>
      <Seat x={84} y={88} />
      <Pad x={94} y={44} w={9} h={46} />
      <Beam a={{ x: 90, y: 96 }} b={{ x: 60, y: 120 }} />
      <Pad x={48} y={112} w={26} h={9} rot={-40} />
      <Post x={160} y1={30} y2={128} />
      <Stack x={149} y={66} />
      <Floor />
    </G>
  ),
  legcurl: (
    <G>
      <Seat x={84} y={88} />
      <Pad x={94} y={44} w={9} h={46} />
      <Pad x={80} y={74} w={34} h={8} />
      <Beam a={{ x: 90, y: 96 }} b={{ x: 126, y: 116 }} />
      <Pad x={120} y={108} w={26} h={9} rot={30} />
      <Post x={30} y1={30} y2={128} />
      <Stack x={19} y={66} />
      <Floor />
    </G>
  ),
  lyingcurl: (
    <G>
      <Pad x={40} y={80} w={70} h={9} rot={-6} />
      <Pad x={108} y={88} w={40} h={9} rot={14} />
      <Post x={60} y1={88} y2={128} />
      <Post x={130} y1={96} y2={128} />
      <Beam a={{ x: 140, y: 96 }} b={{ x: 168, y: 116 }} />
      <Pad x={160} y={106} w={22} h={9} rot={35} />
      <Post x={22} y1={40} y2={128} />
      <Stack x={11} y={66} h={46} />
      <Floor />
    </G>
  ),
  hipabd: (
    <G>
      <Seat x={84} y={92} />
      <Pad x={94} y={48} w={9} h={46} />
      <Pad x={56} y={96} w={10} h={28} rot={12} />
      <Pad x={134} y={96} w={10} h={28} rot={-12} />
      <Beam a={{ x: 62, y: 124 }} b={{ x: 138, y: 124 }} />
      <Post x={170} y1={30} y2={128} />
      <Stack x={159} y={66} />
      <Floor />
    </G>
  ),
  calf: (
    <G>
      <Post x={70} y1={20} y2={128} w={6} />
      <Beam a={{ x: 70, y: 20 }} b={{ x: 130, y: 20 }} />
      <Pad x={78} y={40} w={26} h={9} />
      <Pad x={104} y={40} w={26} h={9} />
      <Post x={90} y1={28} y2={40} />
      <Post x={118} y1={28} y2={40} />
      <Rect x={82} y={112} width={44} height={16} rx={2} fill="#374151" />
      <Cable pts={[{ x: 150, y: 24 }, { x: 150, y: 60 }]} />
      <Post x={150} y1={20} y2={128} />
      <Stack x={139} y={60} />
      <Floor />
    </G>
  ),
  preacher: (
    <G>
      <Seat x={84} y={94} />
      <Pad x={102} y={56} w={38} h={10} rot={25} />
      <Post x={132} y1={64} y2={128} />
      <Beam a={{ x: 138, y: 62 }} b={{ x: 150, y: 80 }} />
      <Handle x={150} y={80} w={14} vertical />
      <Post x={170} y1={30} y2={128} />
      <Stack x={159} y={66} />
      <Floor />
    </G>
  ),
  cable: (
    <G>
      <Post x={40} y1={14} y2={128} w={6} />
      <Post x={160} y1={14} y2={128} w={6} />
      <Beam a={{ x: 40, y: 14 }} b={{ x: 160, y: 14 }} />
      <Pulley x={48} y={30} />
      <Pulley x={152} y={30} />
      <Cable pts={[{ x: 48, y: 34 }, { x: 80, y: 70 }]} />
      <Cable pts={[{ x: 152, y: 34 }, { x: 120, y: 70 }]} />
      <Handle x={80} y={70} w={14} vertical />
      <Handle x={120} y={70} w={14} vertical />
      <Stack x={22} y={70} h={46} w={16} />
      <Stack x={162} y={70} h={46} w={16} />
      <Floor />
    </G>
  ),
  assisted: (
    <G>
      <Post x={60} y1={12} y2={128} w={6} />
      <Post x={140} y1={12} y2={128} w={6} />
      <Beam a={{ x: 60, y: 12 }} b={{ x: 140, y: 12 }} />
      <Handle x={70} y={22} w={24} />
      <Handle x={106} y={22} w={24} />
      <Handle x={56} y={60} w={14} vertical />
      <Handle x={144} y={60} w={14} vertical />
      <Pad x={82} y={92} w={36} h={9} />
      <Post x={100} y1={101} y2={128} />
      <Stack x={162} y={66} h={50} w={16} />
      <Floor />
    </G>
  ),
  abcrunch: (
    <G>
      <Seat x={84} y={92} />
      <Pad x={94} y={46} w={9} h={48} />
      <Beam a={{ x: 98, y: 50 }} b={{ x: 70, y: 56 }} />
      <Pad x={56} y={50} w={16} h={28} rot={10} />
      <Pad x={60} y={112} w={10} h={10} />
      <Post x={170} y1={30} y2={128} />
      <Stack x={159} y={66} />
      <Floor />
    </G>
  ),
  backext: (
    <G>
      <Beam a={{ x: 30, y: 128 }} b={{ x: 120, y: 60 }} w={6} />
      <Pad x={92} y={56} w={44} h={11} rot={-38} />
      <Pad x={36} y={104} w={16} h={9} rot={-38} />
      <Post x={110} y1={70} y2={128} />
      <Post x={44} y1={104} y2={128} />
      <Floor />
    </G>
  ),
  treadmill: (
    <G>
      <Rect x={40} y={104} width={120} height={14} rx={7} fill="#374151" />
      <Line x1={48} y1={111} x2={152} y2={111} stroke="#1F242B" strokeWidth={2} strokeDasharray="6 6" />
      <Beam a={{ x: 56, y: 104 }} b={{ x: 56, y: 40 }} />
      <Beam a={{ x: 56, y: 40 }} b={{ x: 96, y: 40 }} />
      <Rect x={44} y={24} width={32} height={18} rx={3} fill={ACCENT2} opacity={0.7} />
      <Line x1={56} y1={56} x2={110} y2={56} stroke={FRAME} strokeWidth={4} strokeLinecap="round" />
      <Floor />
    </G>
  ),
  bike: (
    <G>
      <Circle cx={60} cy={104} r={22} fill="none" stroke={FRAME} strokeWidth={5} />
      <Circle cx={60} cy={104} r={6} fill={STACK} />
      <Beam a={{ x: 60, y: 104 }} b={{ x: 110, y: 50 }} />
      <Beam a={{ x: 60, y: 104 }} b={{ x: 130, y: 100 }} />
      <Beam a={{ x: 130, y: 100 }} b={{ x: 130, y: 60 }} />
      <Pad x={118} y={54} w={26} h={8} />
      <Beam a={{ x: 110, y: 50 }} b={{ x: 100, y: 42 }} />
      <Rect x={84} y={30} width={28} height={12} rx={3} fill={ACCENT2} opacity={0.7} />
      <Beam a={{ x: 130, y: 100 }} b={{ x: 150, y: 128 }} />
      <Beam a={{ x: 130, y: 100 }} b={{ x: 110, y: 128 }} />
      <Floor />
    </G>
  ),
  elliptical: (
    <G>
      <Beam a={{ x: 40, y: 124 }} b={{ x: 160, y: 124 }} w={6} />
      <Circle cx={140} cy={104} r={18} fill="none" stroke={FRAME} strokeWidth={5} />
      <Beam a={{ x: 70, y: 112 }} b={{ x: 130, y: 96 }} />
      <Pad x={64} y={108} w={26} h={8} rot={-10} />
      <Beam a={{ x: 80, y: 108 }} b={{ x: 86, y: 30 }} />
      <Post x={110} y1={40} y2={124} />
      <Rect x={96} y={24} width={28} height={14} rx={3} fill={ACCENT2} opacity={0.7} />
      <Floor />
    </G>
  ),
};

export function MachineIllustration({ art, width = 200, height = 140 }: { art: string; width?: number; height?: number }) {
  const node = ART[art] ?? ART.chestpress;
  return (
    <Svg width={width} height={height} viewBox="0 0 200 140">
      {node}
    </Svg>
  );
}
