import { VOTING_STATUSES, type VotingStatus } from '../domain/room';
import type { AppContext } from './context';
import { AppError } from './errors';
import type { ParticipantRecord, VoteRecord } from './records';
import { lockAdminRoom } from './rooms';
import { hashSecret } from './security';
import { parseId } from './validation';

export interface TallyEntry {
  readonly id: string;
  readonly name: string;
  readonly votes: number;
}

export interface VotingResults {
  readonly tally: readonly TallyEntry[];
  readonly winners: readonly string[];
}

export interface VotingSummary extends VotingResults {
  readonly status: VotingStatus;
  readonly votedCount: number;
  readonly voterCount: number;
}

export function tallyVotes(
  people: readonly ParticipantRecord[],
  votes: readonly VoteRecord[]
): VotingResults {
  const counts = new Map<string, number>();
  for (const vote of votes) counts.set(vote.candidateId, (counts.get(vote.candidateId) ?? 0) + 1);
  const tally = people
    .map((person) => ({ id: person.id, name: person.name, votes: counts.get(person.id) ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, 'es'));
  const top = tally[0]?.votes ?? 0;
  const winners = top > 0 ? tally.filter((entry) => entry.votes === top).map((e) => e.name) : [];
  return { tally, winners };
}

export function summarizeVoting(
  status: VotingStatus,
  people: readonly ParticipantRecord[],
  votes: readonly VoteRecord[]
): VotingSummary {
  return {
    status,
    votedCount: votes.length,
    voterCount: people.length,
    ...tallyVotes(people, votes),
  };
}

export async function castVote(
  context: AppContext,
  roomId: string,
  token: string | null,
  rawCandidateId: unknown
): Promise<{ readonly candidateId: string }> {
  const candidateId = parseId(rawCandidateId);
  if (!token) throw new AppError('UNAUTHORIZED');
  const session = await context.store.findDeviceSession(roomId, hashSecret(token), context.now());
  if (!session) throw new AppError('UNAUTHORIZED');
  const voterId = session.participant.id;
  if (candidateId === voterId) throw new AppError('SELF_VOTE');

  await context.store.transaction(async (operations) => {
    const room = await operations.lockRoom(roomId, context.now());
    if (!room) throw new AppError('ROOM_NOT_FOUND');
    if (room.votingStatus !== 'open') throw new AppError('VOTING_CLOSED');
    const people = await operations.listParticipants(roomId);
    if (!people.some((person) => person.id === voterId)) throw new AppError('UNAUTHORIZED');
    if (!people.some((person) => person.id === candidateId)) throw new AppError('NOT_FOUND');
    await operations.saveVote(roomId, voterId, candidateId);
  });

  return { candidateId };
}

export async function setVotingStatus(
  context: AppContext,
  roomId: string,
  adminSecret: string | null,
  rawStatus: unknown
): Promise<void> {
  const status = VOTING_STATUSES.find((each) => each === rawStatus);
  if (!status || status === 'none') throw new AppError('INVALID_INPUT');
  await context.store.transaction(async (operations) => {
    await lockAdminRoom(operations, context, roomId, adminSecret);
    await operations.setVotingStatus(roomId, status);
  });
}
