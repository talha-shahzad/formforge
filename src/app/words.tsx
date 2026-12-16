import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Body, Card, H3, Screen, Small } from '@/components/ui';
import { GLOSSARY } from '@/data/glossary';
import { space } from '@/theme';

/** Gym words in plain language. Opened from the Workout tab and from an exercise page in simple mode. */
export default function WordsScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.page}>
        <Body>The words this app and most gyms use, each in a sentence or two.</Body>
        {GLOSSARY.map((term) => (
          <Card key={term.word} style={{ gap: space.xs }}>
            <H3>{term.word}</H3>
            <Small style={styles.means}>{term.means}</Small>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.md, paddingBottom: 48 },
  means: { fontSize: 15, lineHeight: 22 },
});
