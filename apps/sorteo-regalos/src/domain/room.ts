export const ROOM_STATUSES = ['open', 'drawn', 'reopened'] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const acceptsNewPeople = (status: RoomStatus) => status !== 'drawn';

export const VOTING_STATUSES = ['none', 'open', 'closed'] as const;
export type VotingStatus = (typeof VOTING_STATUSES)[number];
