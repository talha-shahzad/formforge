import React from 'react';
import { Image } from 'expo-image';
import { machinePhoto } from '@/data/catalog';
import type { Machine } from '@/data/machines';
import { radius } from '@/theme';
import { MachineIllustration } from './MachineIllustration';

/** A real photo of the machine in use; falls back to the line drawing when there is none. */
export function MachineThumb({ machine, width, height }: { machine: Machine; width: number; height: number }) {
  const photo = machinePhoto(machine.id);
  if (photo == null) return <MachineIllustration art={machine.art} width={width} height={height} />;
  return <Image source={photo} style={{ width, height, borderRadius: radius.md }} contentFit="cover" transition={150} />;
}
