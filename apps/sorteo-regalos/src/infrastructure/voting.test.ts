import { beforeEach, describe, expect, it } from 'vitest';
import { getAdminView, removeParticipant, reopenRegistration, runDraw } from '../application/admin';
import { AppError, type ErrorCode } from '../application/errors';
import { getMe, joinRoom } from '../application/participants';
import { createRoom } from '../application/rooms';
import { castVote, setVotingStatus } from '../application/voting';
import { createTestContext, type TestContext } from './test-database';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
});

async function expectCode(work: Promise<unknown>, code: ErrorCode) {
  const error = await work.then(
    () => null,
    (caught: unknown) => caught
  );
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

async function drawnRoom() {
  const room = await createRoom(context, 'Tacitas');
  const people = [];
  for (const name of ['Ana', 'Beto', 'Carla', 'Diego']) {
    people.push(await joinRoom(context, room.roomId, name));
  }
  await runDraw(context, room.roomId, room.adminSecret);
  return { ...room, people };
}

describe('voting for the best tacita', () => {
  it('only accepts votes while the admin keeps voting open', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const [ana, beto] = people;
    await expectCode(
      castVote(context, roomId, ana?.token ?? null, beto?.participantId),
      'VOTING_CLOSED'
    );
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await castVote(context, roomId, ana?.token ?? null, beto?.participantId);
    await setVotingStatus(context, roomId, adminSecret, 'closed');
    await expectCode(
      castVote(context, roomId, ana?.token ?? null, beto?.participantId),
      'VOTING_CLOSED'
    );
  });

  it('never lets someone vote for their own tacita', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const [ana] = people;
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await expectCode(
      castVote(context, roomId, ana?.token ?? null, ana?.participantId),
      'SELF_VOTE'
    );
    const me = await getMe(context, roomId, ana?.token ?? null);
    expect(me.candidates.map((person) => person.name)).toEqual(['Beto', 'Carla', 'Diego']);
  });

  it('keeps one vote per person and lets them change it', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const [ana, beto, carla] = people;
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await castVote(context, roomId, ana?.token ?? null, beto?.participantId);
    await castVote(context, roomId, ana?.token ?? null, carla?.participantId);
    const view = await getAdminView(context, roomId, adminSecret);
    expect(view.voting.votedCount).toBe(1);
    expect((await getMe(context, roomId, ana?.token ?? null)).myVoteId).toBe(carla?.participantId);
  });

  it('shows results to everyone only after voting closes, with ties', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const [ana, beto, carla, diego] = people;
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await castVote(context, roomId, ana?.token ?? null, beto?.participantId);
    await castVote(context, roomId, beto?.token ?? null, carla?.participantId);
    await castVote(context, roomId, diego?.token ?? null, beto?.participantId);
    await castVote(context, roomId, carla?.token ?? null, beto?.participantId);
    expect((await getMe(context, roomId, ana?.token ?? null)).results).toBeNull();

    await setVotingStatus(context, roomId, adminSecret, 'closed');
    const results = (await getMe(context, roomId, ana?.token ?? null)).results;
    expect(results?.winners).toEqual(['Beto']);
    expect(results?.tally[0]).toMatchObject({ name: 'Beto', votes: 3 });
  });

  it('rejects voting from a device that is not in the room', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await expectCode(castVote(context, roomId, null, people[0]?.participantId), 'UNAUTHORIZED');
    await expectCode(castVote(context, roomId, 'nope', people[0]?.participantId), 'UNAUTHORIZED');
  });
});

describe('people who join after the draw', () => {
  it('join only to vote, without touching anyone’s draw result', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const before = await Promise.all(
      people.map(async (person) => (await getMe(context, roomId, person.token)).receiverName)
    );

    const elena = await joinRoom(context, roomId, 'Elena');
    expect(elena.voteOnly).toBe(true);
    const me = await getMe(context, roomId, elena.token);
    expect(me.voteOnly).toBe(true);
    expect(me.receiverName).toBeNull();

    const view = await getAdminView(context, roomId, adminSecret);
    expect(view.status).toBe('drawn');
    expect(view.soundCount).toBe(4);
    expect(view.participants.find((person) => person.name === 'Elena')).toMatchObject({
      voteOnly: true,
      pending: false,
    });

    const after = await Promise.all(
      people.map(async (person) => (await getMe(context, roomId, person.token)).receiverName)
    );
    expect(after).toEqual(before);
  });

  it('can vote and receive votes, but not for themselves', async () => {
    const { roomId, adminSecret, people } = await drawnRoom();
    const elena = await joinRoom(context, roomId, 'Elena');
    await setVotingStatus(context, roomId, adminSecret, 'open');
    await expectCode(castVote(context, roomId, elena.token, elena.participantId), 'SELF_VOTE');
    await castVote(context, roomId, elena.token, people[0]?.participantId);
    await castVote(context, roomId, people[1]?.token ?? null, elena.participantId);
    await setVotingStatus(context, roomId, adminSecret, 'closed');
    const view = await getAdminView(context, roomId, adminSecret);
    expect(view.voting.votedCount).toBe(2);
    expect(view.voting.voterCount).toBe(5);
    expect(view.voting.tally.find((entry) => entry.name === 'Elena')?.votes).toBe(1);
  });

  it('stay out of a later draw of newcomers and can be removed freely', async () => {
    const { roomId, adminSecret } = await drawnRoom();
    const elena = await joinRoom(context, roomId, 'Elena');
    await reopenRegistration(context, roomId, adminSecret);
    const fabio = await joinRoom(context, roomId, 'Fabio');
    expect(fabio.voteOnly).toBe(false);
    await runDraw(context, roomId, adminSecret);
    expect((await getMe(context, roomId, elena.token)).receiverName).toBeNull();
    expect((await getMe(context, roomId, fabio.token)).receiverName).not.toBeNull();

    const outcome = await removeParticipant(context, roomId, adminSecret, elena.participantId);
    expect(outcome.existingResultChanged).toBe(false);
  });
});
