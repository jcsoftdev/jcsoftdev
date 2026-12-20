'use client';

import { Button } from '@jcsoftdev/ui/atoms';
import { useState } from 'react';
import type { Me } from '../../application/participants';
import { api } from '../_lib/api';
import { loadDeviceToken } from '../_lib/device-storage';
import { describeError, votesText, winnersText } from '../_lib/messages';
import { ErrorNote, GlassPanel } from './GlassPanel';

interface VotingPanelProps {
  readonly roomId: string;
  readonly me: Me;
  readonly onVoted: () => void;
}

export function VotingPanel({ roomId, me, onVoted }: VotingPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function vote(candidateId: string) {
    setBusyId(candidateId);
    setError(null);
    try {
      const token = loadDeviceToken(roomId);
      await api(`/rooms/${roomId}/vote`, {
        method: 'POST',
        headers: token ? { 'x-device-token': token } : {},
        body: { candidateId },
      });
      onVoted();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusyId(null);
    }
  }

  if (me.votingStatus === 'none') {
    return (
      <GlassPanel title="La mejor tacita">
        <p className="text-ink-2">
          La votación aún no empieza. Cuando el administrador la abra, aquí podrás votar por la
          mejor tacita.
        </p>
      </GlassPanel>
    );
  }

  if (me.votingStatus === 'closed' && me.results) {
    const { tally, winners } = me.results;
    return (
      <GlassPanel title="Resultados: la mejor tacita">
        <p className="text-2xl font-bold text-accent-ink">{winnersText(winners)}</p>
        <ol className="flex flex-col gap-1">
          {tally.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between gap-2">
              <span
                className={winners.includes(entry.name) ? 'font-semibold text-ink' : 'text-ink'}
              >
                {entry.name}
                {entry.id === me.participantId ? ' (tú)' : ''}
              </span>
              <span className="text-sm text-ink-2">{votesText(entry.votes)}</span>
            </li>
          ))}
        </ol>
      </GlassPanel>
    );
  }

  const chosen = me.candidates.find((person) => person.id === me.myVoteId);
  return (
    <GlassPanel title="Vota por la mejor tacita">
      <p className="text-ink-2">
        {chosen
          ? `Votaste por la tacita de ${chosen.name}. Puedes cambiar tu voto mientras la votación siga abierta.`
          : 'Elige la tacita que más te gustó. Un voto por persona; tu propia tacita no aparece.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {me.candidates.map((person) => {
          const selected = person.id === me.myVoteId;
          return (
            <Button
              key={person.id}
              size="sm"
              variant={selected ? 'primary' : 'secondary'}
              aria-pressed={selected}
              disabled={busyId !== null}
              onClick={() => void vote(person.id)}
            >
              {busyId === person.id ? 'Votando…' : person.name}
            </Button>
          );
        })}
        {me.candidates.length === 0 ? (
          <p className="text-sm text-ink-3">Aún no hay otras personas por quienes votar.</p>
        ) : null}
      </div>
      <ErrorNote message={error} />
    </GlassPanel>
  );
}
