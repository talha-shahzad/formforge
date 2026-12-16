import React from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import type { MuscleId } from '@/data/muscles';
import { fatigueColor, type MuscleState } from '@/lib/recovery';
import { colors } from '@/theme';
import { ABS_LINES, BACK, BASE, BOX, FRONT, HEAD, type MuscleShape } from './body-paths';
import { Label } from './ui';

/** Each half is drawn once and flipped about the midline for the other side. */
const MIRROR = `matrix(-1 0 0 1 ${BOX.width} 0)`;
/** Space between the two figures, in drawing units. */
const GAP = 24;
const VIEW = `0 0 ${BOX.width * 2 + GAP} ${BOX.height}`;

/** One standing figure: the silhouette, then its muscles. A thin line in the card's colour keeps neighbouring muscles apart. */
function Figure({ x, muscles, colour, abs }: { x: number; muscles: MuscleShape[]; colour: (id: MuscleId) => string; abs?: boolean }) {
  const half = (
    <>
      {BASE.map((d) => (
        <Path key={d} d={d} fill={colors.figure} />
      ))}
      {muscles.map((m) => (
        <Path key={m.id} d={m.d} fill={colour(m.id)} stroke={colors.surface} strokeWidth={1.2} strokeLinejoin="round" />
      ))}
    </>
  );
  return (
    <G x={x}>
      <Ellipse cx={HEAD.cx} cy={HEAD.cy} rx={HEAD.rx} ry={HEAD.ry} fill={colors.figure} />
      {half}
      <G transform={MIRROR}>{half}</G>
      {abs ? <Path d={ABS_LINES} stroke={colors.surface} strokeWidth={1.2} fill="none" /> : null}
    </G>
  );
}

/**
 * Front and back views of the body with each muscle coloured by current fatigue, or by `fill`
 * when the caller wants its own colouring (which muscles an exercise works). The outlines are
 * drawn in body-paths.ts. It is meant to sit on a card.
 */
export function BodyMap({ states = [], width = 320, fill }: { states?: MuscleState[]; width?: number; fill?: (id: MuscleId) => string }) {
  const byId = Object.fromEntries(states.map((s) => [s.id, s])) as Record<MuscleId, MuscleState>;
  const colour = fill ?? ((id: MuscleId) => fatigueColor(byId[id]?.fatigue ?? 0));
  const height = (width * BOX.height) / (BOX.width * 2 + GAP);

  return (
    <View style={{ width, gap: 6 }} accessibilityRole="image" accessibilityLabel="Body map, front and back">
      <Svg width={width} height={height} viewBox={VIEW}>
        <Figure x={0} muscles={FRONT} colour={colour} abs />
        <Figure x={BOX.width + GAP} muscles={BACK} colour={colour} />
      </Svg>
      {/* Real text, not drawn text, so the labels use the app's lettering and follow the phone's text size. */}
      <View style={{ flexDirection: 'row' }}>
        <Label style={{ flex: 1, textAlign: 'center' }}>Front</Label>
        <Label style={{ flex: 1, textAlign: 'center' }}>Back</Label>
      </View>
    </View>
  );
}
