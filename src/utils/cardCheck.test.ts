import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCardSuggestions } from './cardCheck';
import type { ScenarioCardDraft } from '../types/soc';

const baseDraft: ScenarioCardDraft = {
  topicId: 'net-tcp-udp-ip',
  tier: 1,
  scenarioFront: 'Internal laptop sends 500 SYN packets to different ports in 10 seconds.',
  conceptName: 'TCP SYN Scan',
  plainExplanation: 'Knocking on doors without finishing the handshake.',
  interviewAngle: 'Check if it is an authorized scanner.',
  toolOrCommand: 'tcp.flags.syn == 1',
};

test('applyCardSuggestions applies a single chosen field without overwriting others', () => {
  const updated = applyCardSuggestions(
    baseDraft,
    {
      toolOrCommand: 'tcp.flags.syn == 1 && tcp.flags.ack == 0',
      plainExplanation: 'A more detailed analogy.',
      suggestedTier: 2,
    },
    ['toolOrCommand'],
  );

  assert.equal(updated.toolOrCommand, 'tcp.flags.syn == 1 && tcp.flags.ack == 0');
  assert.equal(updated.plainExplanation, baseDraft.plainExplanation);
  assert.equal(updated.tier, 1);
});

test('applyCardSuggestions applies all non-empty suggestions including valid tier', () => {
  const updated = applyCardSuggestions(baseDraft, {
    conceptName: 'TCP SYN Port Scan',
    toolOrCommand: 'tcp.flags.syn == 1 && tcp.flags.ack == 0',
    plainExplanation: '   ',
    suggestedTier: 2,
  });

  assert.equal(updated.conceptName, 'TCP SYN Port Scan');
  assert.equal(updated.toolOrCommand, 'tcp.flags.syn == 1 && tcp.flags.ack == 0');
  assert.equal(updated.plainExplanation, baseDraft.plainExplanation);
  assert.equal(updated.tier, 2);
});
