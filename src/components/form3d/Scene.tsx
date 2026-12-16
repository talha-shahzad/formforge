import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber/native';
import type { Motion } from '@/data/motions';
import type { VariationRig } from '@/data/variation-types';
import { DEG } from './kinematics';
import type { Activation } from './Mannequin';
import { createStage } from './Stage';

/** Mutable state shared between the UI and the render loop, so a frame never re-renders React. */
export type Controller = {
  playing: boolean;
  speed: number;
  t: number; // 0..1 progress through the rep
  scrub: number | null; // set while the user drags the scrubber
  // Orbit camera
  az: number; // radians around the figure; 0 looks at its front
  pitch: number;
  dist: number;
  targetY: number;
  spin: number; // rad/s left over when a drag is released
  azGoal: number | null; // view the camera is easing towards
  dragging: boolean;
};

export function defaultView(motion: Motion) {
  return { az: -motion.cameraYaw * DEG, pitch: (motion.view?.pitch ?? 10) * DEG, dist: motion.view?.dist ?? 4, targetY: motion.view?.targetY ?? 0.95 };
}

/**
 * The stage for one exercise, driven by the player's controller. The stage itself is plain three.js
 * (Stage.ts); this only owns its lifetime, the clock and the camera.
 * Memoised: the player re-renders about 12 times a second to move the scrubber, the scene must not.
 */
export const Scene = React.memo(function Scene({
  motion,
  rig,
  ctrl,
  onProgress,
  activation,
  showMuscles,
}: {
  motion: Motion;
  rig: VariationRig;
  ctrl: React.MutableRefObject<Controller>;
  onProgress: (t: number, label: string) => void;
  activation: Activation;
  showMuscles: boolean;
}) {
  const lastReport = useRef(-1);
  /** Earliest time the next frame may start, in performance.now() milliseconds. */
  const nextFrame = useRef(0);
  const { camera, invalidate, gl } = useThree();
  // Draw at 30 frames a second: plenty for a slow rep, and half the GPU work of the default loop.
  useEffect(() => {
    const id = setInterval(() => {
      if (performance.now() >= nextFrame.current) invalidate();
    }, 1000 / 30);
    return () => clearInterval(id);
  }, [invalidate]);

  const stage = useMemo(() => createStage(motion, rig), [motion, rig]);
  useEffect(() => () => stage.dispose(), [stage]);
  useEffect(() => stage.setMuscles(activation, showMuscles), [stage, activation, showMuscles]);

  useFrame((_, delta) => {
    // expo-gl only queues drawing commands; asking it a question waits until the last frame is really drawn.
    // Without this wait a slow phone falls further and further behind what the controls say. When the wait
    // is long, the next frame is held back by as much again, so touches and text still get their turn.
    const asked = performance.now();
    gl.getContext().getError();
    const waited = performance.now() - asked;
    nextFrame.current = performance.now() + Math.min(waited, 500);
    const c = ctrl.current;
    const dt = Math.min(delta, 0.1);
    if (c.scrub != null) c.t = c.scrub;
    else if (c.playing) c.t = (c.t + (dt * c.speed) / motion.duration) % 1;
    const label = stage.setTime(c.t);

    if (c.azGoal != null && !c.dragging) {
      const d = Math.atan2(Math.sin(c.azGoal - c.az), Math.cos(c.azGoal - c.az));
      c.az += d * Math.min(1, dt * 7);
      if (Math.abs(d) < 0.004) c.azGoal = null;
    } else if (!c.dragging && Math.abs(c.spin) > 0.002) {
      c.az += c.spin * dt;
      c.spin *= Math.exp(-4.5 * dt);
    }
    const flat = Math.cos(c.pitch) * c.dist;
    camera.position.set(Math.sin(c.az) * flat, c.targetY + Math.sin(c.pitch) * c.dist, Math.cos(c.az) * flat);
    camera.lookAt(0, c.targetY, 0);
    stage.setCamera(c.az);

    // Report progress about 12 times a second so the cue text follows the rep.
    const bucket = Math.floor(c.t * 12);
    if (bucket !== lastReport.current) {
      lastReport.current = bucket;
      onProgress(c.t, label);
    }
  });

  // eslint-disable-next-line react/no-unknown-property -- react-three-fiber's way to mount a ready-made three.js object
  return <primitive object={stage.object} />;
});
