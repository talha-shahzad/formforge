import React from 'react';
import { View } from 'react-native';
import type { Machine } from '@/data/machines';
import { kg } from '@/lib/format';
import { nextStep, settingText, type Feel, type Step, type Trial } from '@/lib/starting-weight';
import { space } from '@/theme';
import { Body, Button, H2, Label, LinkText, Row, Small } from './ui';

/** Where the guide is for one exercise. Held by the page, so it survives switching exercises and back. */
export type GuideState = {
  phase: 'closed' | 'open' | 'done';
  trials: Trial[];
  /** The weight it settled on, once done. */
  weight: number | null;
  /** Why it stopped, when it stopped short of "hard at the end". */
  note?: Step['note'];
};

export const guideAt = (phase: GuideState['phase']): GuideState => ({ phase, trials: [], weight: null });

/**
 * Finds a first weight for an exercise with no history: try a light one, say how it felt, repeat.
 * Lives on the platform above the set logger, which the page hides while a try is in progress, so
 * there is one thing to do at a time.
 */
export function StartGuide({ machine, reps, state, onChange }: { machine: Machine; reps: number; state: GuideState; onChange: (next: GuideState) => void }) {
  const assisted = machine.load === 'assisted';

  if (state.phase === 'closed') {
    return (
      <Row>
        <LinkText title="Help me find a starting weight" onPress={() => onChange(guideAt('open'))} />
      </Row>
    );
  }

  if (state.phase === 'done' && state.weight != null) {
    const w = state.weight;
    return (
      <View style={{ gap: 6 }}>
        <H2>{assisted ? `Start with ${w} kg of help` : machine.load === 'plate' && w === 0 ? 'Start with no plates' : `Start at ${kg(w)}`}</H2>
        <Small>
          {state.note === 'lightest'
            ? `This is the ${assisted ? 'most help the app asks for' : 'lightest setting'} and it was still too hard. Do as many clean reps as you can in each set and log them, or pick an easier way from the list further down.`
            : state.note === 'light'
              ? `It may still be light. Log each set of ${reps} below; when every set reaches ${reps}, the app ${assisted ? 'takes some help away' : 'raises the weight'} for next time.`
              : `Hard at the end is right. Log each set of ${reps} below. When every set reaches ${reps}, the app ${assisted ? 'takes some help away' : 'raises the weight'}.`}
        </Small>
        <Row>
          <LinkText title="Try again" onPress={() => onChange(guideAt('open'))} />
        </Row>
      </View>
    );
  }

  const step = nextStep(machine, state.trials);
  const last = state.trials[state.trials.length - 1];
  const answer = (feel: Feel) => {
    const trials = [...state.trials, { weight: step.weight, feel }];
    const next = nextStep(machine, trials);
    onChange(next.done ? { phase: 'done', trials, weight: next.weight, note: next.note } : { phase: 'open', trials, weight: null });
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: 6 }}>
        <H2>Find your starting weight</H2>
        <Label>Try {state.trials.length + 1}</Label>
        <Body>
          {last ? `${kg(last.weight)} was ${last.feel === 'easy' ? 'easy' : 'too hard'}. Rest for a minute. ` : ''}
          {settingText(machine, step.weight)}. Do {reps} slow reps, and stop early if you cannot keep the movement clean.
        </Body>
      </View>
      <View style={{ gap: space.sm }}>
        <Label>How was it?</Label>
        <Button title="Easy, plenty left" variant="secondary" onPress={() => answer('easy')} />
        <Button title="Hard, but I finished" variant="secondary" onPress={() => answer('right')} />
        <Button title="Too hard to finish" variant="secondary" onPress={() => answer('hard')} />
      </View>
      <Row>
        <LinkText title="I know my weight" onPress={() => onChange(guideAt('closed'))} />
      </Row>
    </View>
  );
}
