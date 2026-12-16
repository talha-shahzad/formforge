/**
 * three@0.187's CommonJS entry calls `process.emitWarning` (a Node-only API) as it loads.
 * React Native's `process` has no such function, so `require('three')` from
 * @react-three/fiber threw "undefined is not a function" and the machine page never mounted.
 * Must be imported before anything that pulls in three.
 */
const proc = (globalThis as { process?: { emitWarning?: unknown } }).process;
if (proc && typeof proc.emitWarning !== 'function') proc.emitWarning = () => {};

export {};
