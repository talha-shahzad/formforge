import '@/lib/polyfills'; // must stay first: patches process.emitWarning before three loads
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Canvas, GLProps } from '@react-three/fiber/native';
import * as THREE from 'three';
import { MOTIONS, type MotionId } from '@/data/motions';
import type { VariationRig } from '@/data/variation-types';
import { colors, radius, space, type } from '@/theme';
import type { Activation } from './form3d/Mannequin';
import { defaultView, Scene, type Controller } from './form3d/Scene';
import { H3, Small } from './ui';

export type { Activation } from './form3d/Mannequin';

const MIN_DIST = 2.2;
const MAX_DIST = 7;
const MIN_PITCH = -0.12;
const MAX_PITCH = 1.25;
const NO_RIG: VariationRig = {};
const NO_ACTIVATION: Activation = {};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

type RendererDefaults = Parameters<Extract<GLProps, (...args: never[]) => unknown>>[0];

/** How many dead GL contexts in a row we replace before showing the fallback instead. */
const MAX_DEAD_CONTEXTS = 3;

/**
 * Android destroys a GLView's native context as soon as the view leaves the window, which can
 * happen before JS has used it. expo-gl then answers every call on that context with `undefined`
 * (three died on it with "Cannot read property 'precision' of undefined"). A live context
 * always answers getError() with a number.
 */
function isContextAlive(gl: { getError(): unknown } | null) {
  return gl != null && typeof gl.getError() === 'number';
}

/** Keeps a failure inside the 3D view from unmounting the rest of the app. */
class StageBoundary extends React.Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function FormPlayer({
  motionId,
  rig = NO_RIG,
  activation = NO_ACTIVATION,
  height = 360,
}: {
  motionId: MotionId;
  /** Grip, handle and stance of the variation being shown. */
  rig?: VariationRig;
  /** Muscles to light up on the figure. */
  activation?: Activation;
  height?: number;
}) {
  const motion = MOTIONS[motionId];
  const ctrl = useRef<Controller>({ playing: true, speed: 1, t: 0, scrub: null, spin: 0, azGoal: null, dragging: false, ...defaultView(motion) });
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showMuscles, setShowMuscles] = useState(true);
  const [progress, setProgress] = useState({ t: 0, label: motion.keyframes[0].label ?? '' });
  const [canvasW, setCanvasW] = useState(0);
  // `attempt` keys the canvas: bumping it mounts a new GLView, which gets a new native context.
  const [stage, setStage] = useState({ attempt: 0, failed: false });
  const deadContexts = useRef(0);
  const releaseWait = useRef<(() => void) | null>(null);

  useEffect(() => {
    Object.assign(ctrl.current, defaultView(motion), { t: 0, spin: 0, azGoal: null });
  }, [motion]);

  const createRenderer = useCallback((defaults: RendererDefaults) => {
    const context = (defaults.canvas as HTMLCanvasElement).getContext('webgl2', { antialias: true });
    if (isContextAlive(context)) {
      deadContexts.current = 0;
      return new THREE.WebGLRenderer({ ...defaults, antialias: true });
    }
    // Dead on arrival. Leave this canvas waiting for a renderer and swap in a fresh one; the wait
    // is released below once this canvas has unmounted, so react-three-fiber can dispose its root.
    return new Promise<THREE.WebGLRenderer>((_, reject) => {
      releaseWait.current = () => reject(new Error('GL context was destroyed before it could be used'));
      const giveUp = ++deadContexts.current >= MAX_DEAD_CONTEXTS;
      setStage((s) => (giveUp ? { ...s, failed: true } : { attempt: s.attempt + 1, failed: false }));
    });
  }, []);

  useEffect(
    // Runs after the commit that removed the waiting canvas, and on unmount.
    () => () => {
      releaseWait.current?.();
      releaseWait.current = null;
    },
    [stage]
  );

  const retry = useCallback(() => {
    deadContexts.current = 0;
    setStage((s) => ({ attempt: s.attempt + 1, failed: false }));
  }, []);

  const onStageError = useCallback(() => setStage((s) => ({ ...s, failed: true })), []);
  const onProgress = useCallback((t: number, label: string) => setProgress({ t, label }), []);

  /**
   * One finger dragged sideways orbits the camera (and tilts it once the drag has started); two fingers
   * pinch to zoom. A vertical swipe is left alone so the page underneath still scrolls.
   */
  const orbit = useMemo(() => {
    let from = { x: 0, y: 0, az: 0, pitch: 0 };
    let pinch = { gap: 0, dist: 0 };
    const gap = (t: readonly { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    return PanResponder.create({
      onStartShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2,
      onMoveShouldSetPanResponder: (e, g) => e.nativeEvent.touches.length >= 2 || (Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (_, g) => {
        const c = ctrl.current;
        Object.assign(c, { dragging: true, spin: 0, azGoal: null });
        from = { x: g.dx, y: g.dy, az: c.az, pitch: c.pitch };
        pinch = { gap: 0, dist: c.dist };
      },
      onPanResponderMove: (e, g) => {
        const c = ctrl.current;
        const touches = e.nativeEvent.touches;
        if (touches.length >= 2) {
          const d = gap(touches);
          if (!pinch.gap) pinch = { gap: d, dist: c.dist };
          else c.dist = clamp((pinch.dist * pinch.gap) / Math.max(d, 1), MIN_DIST, MAX_DIST);
          from = { x: g.dx, y: g.dy, az: c.az, pitch: c.pitch };
          return;
        }
        if (pinch.gap) {
          // Back to one finger: carry on from where the pinch left the camera.
          pinch.gap = 0;
          from = { x: g.dx, y: g.dy, az: c.az, pitch: c.pitch };
        }
        c.az = from.az - (g.dx - from.x) * 0.011;
        c.pitch = clamp(from.pitch + (g.dy - from.y) * 0.007, MIN_PITCH, MAX_PITCH);
      },
      onPanResponderRelease: (_, g) => {
        const c = ctrl.current;
        c.dragging = false;
        c.spin = pinch.gap ? 0 : clamp(-g.vx * 9, -8, 8);
      },
      onPanResponderTerminate: () => {
        ctrl.current.dragging = false;
      },
    });
  }, []);

  const scrubPan = useMemo(() => {
    const at = (x: number) => Math.min(0.999, Math.max(0, x / Math.max(1, canvasW)));
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        ctrl.current.scrub = at(e.nativeEvent.locationX);
      },
      onPanResponderMove: (e) => {
        ctrl.current.scrub = at(e.nativeEvent.locationX);
      },
      onPanResponderRelease: () => {
        ctrl.current.scrub = null;
      },
      onPanResponderTerminate: () => {
        ctrl.current.scrub = null;
      },
    });
  }, [canvasW]);

  const lookFrom = (az: number) => Object.assign(ctrl.current, { azGoal: az, spin: 0 });
  const cue = motion.phaseCues.find((c) => progress.t >= c.from && progress.t < c.to) ?? motion.phaseCues[0];
  const hasMuscles = Object.keys(activation).length > 0;

  return (
    <View style={styles.wrap}>
      <View style={[styles.canvasWrap, { height }]} onLayout={(e) => setCanvasW(e.nativeEvent.layout.width)} {...orbit.panHandlers}>
        {stage.failed ? (
          <View style={styles.fallback}>
            <Small style={{ textAlign: 'center' }}>The 3D preview could not start. The written steps below still apply.</Small>
            <Pressable onPress={retry} accessibilityRole="button" style={styles.ctlBtn}>
              <Text style={styles.ctlText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <StageBoundary key={stage.attempt} onError={onStageError}>
            {/* Touches go to the orbit handler above, not to react-three-fiber's own pointer layer. */}
            <Canvas frameloop="demand" camera={{ fov: 36, near: 0.1, far: 60 }} style={{ flex: 1 }} gl={createRenderer as GLProps} pointerEvents="none">
              <Scene motion={motion} rig={rig} ctrl={ctrl} onProgress={onProgress} activation={activation} showMuscles={showMuscles} />
            </Canvas>
            <View style={styles.labelBadge} pointerEvents="none">
              <Text style={styles.labelText}>{progress.label || motion.name}</Text>
            </View>
            {hasMuscles && showMuscles ? (
              <View style={styles.legend} pointerEvents="none">
                <View style={[styles.dot, { backgroundColor: colors.muscleMain }]} />
                <Text style={styles.hintText}>Main</Text>
                <View style={[styles.dot, { backgroundColor: colors.muscleAssist, marginLeft: 8 }]} />
                <Text style={styles.hintText}>Assisting</Text>
              </View>
            ) : null}
            <View style={styles.hint} pointerEvents="none">
              <Text style={styles.hintText}>Drag to turn · pinch to zoom</Text>
            </View>
          </StageBoundary>
        )}
      </View>

      {/* Scrubber */}
      <View style={[styles.scrub, stage.failed && styles.inert]} pointerEvents={stage.failed ? 'none' : 'auto'} {...scrubPan.panHandlers}>
        <View style={styles.scrubTrack}>
          <View style={[styles.scrubFill, { width: `${Math.round(progress.t * 100)}%` }]} />
        </View>
      </View>

      <View style={[styles.controls, stage.failed && styles.inert]} pointerEvents={stage.failed ? 'none' : 'auto'}>
        <Pressable
          onPress={() => {
            ctrl.current.playing = !ctrl.current.playing;
            setPlaying(ctrl.current.playing);
          }}
          accessibilityRole="button" style={styles.ctlBtn}>
          <Text style={styles.ctlText}>{playing ? 'Pause' : 'Play'}</Text>
        </Pressable>
        {[0.5, 1].map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              ctrl.current.speed = s;
              setSpeed(s);
            }}
            accessibilityRole="button" accessibilityState={{ selected: speed === s }} style={[styles.ctlBtn, speed === s && styles.ctlActive]}>
            <Text style={[styles.ctlText, speed === s && { color: colors.accentText }]}>{s === 1 ? 'Normal' : 'Slow'}</Text>
          </Pressable>
        ))}
        <View style={styles.rowBreak} />
        <Pressable onPress={() => lookFrom(0)} accessibilityRole="button" style={styles.ctlBtn}>
          <Text style={styles.ctlText}>Front</Text>
        </Pressable>
        <Pressable onPress={() => lookFrom(-Math.PI / 2)} accessibilityRole="button" style={styles.ctlBtn}>
          <Text style={styles.ctlText}>Side</Text>
        </Pressable>
        <Pressable onPress={() => lookFrom(Math.PI)} accessibilityRole="button" style={styles.ctlBtn}>
          <Text style={styles.ctlText}>Back</Text>
        </Pressable>
        <Pressable onPress={() => Object.assign(ctrl.current, defaultView(motion), { spin: 0, azGoal: null })} accessibilityRole="button" style={styles.ctlBtn}>
          <Text style={styles.ctlText}>Reset</Text>
        </Pressable>
        {hasMuscles ? (
          <Pressable onPress={() => setShowMuscles((v) => !v)} accessibilityRole="button" accessibilityState={{ selected: showMuscles }} style={[styles.ctlBtn, showMuscles && styles.ctlActive]}>
            <Text style={[styles.ctlText, showMuscles && { color: colors.accentText }]}>Muscles</Text>
          </Pressable>
        ) : null}
      </View>

      <H3 style={{ marginTop: space.md }}>Technique cue</H3>
      <View style={styles.cueBox}>
        <Text style={styles.cueText}>{cue?.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  canvasWrap: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.stage, borderWidth: 1, borderColor: colors.border },
  labelBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: colors.scrim, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.sm },
  labelText: { ...type.label, color: colors.text },
  legend: { position: 'absolute', bottom: 8, left: 8, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.scrim, borderRadius: radius.sm, paddingVertical: 4, paddingHorizontal: 8 },
  dot: { width: 8, height: 8 },
  hint: { position: 'absolute', bottom: 8, right: 8, backgroundColor: colors.scrim, borderRadius: radius.sm, paddingVertical: 4, paddingHorizontal: 8 },
  hintText: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.lg },
  inert: { opacity: 0.4 },
  scrub: { paddingVertical: 10 },
  scrubTrack: { height: 6, backgroundColor: colors.surface2, overflow: 'hidden' },
  scrubFill: { height: 6, backgroundColor: colors.accent },
  controls: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  /** Ends the playback row so the view buttons start on their own line. */
  rowBreak: { width: '100%', height: 0 },
  ctlBtn: { minHeight: 44, minWidth: 56, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  ctlActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  ctlText: { ...type.label, color: colors.text },
  cueBox: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border, minHeight: 68, justifyContent: 'center' },
  cueText: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
