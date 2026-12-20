import { castVote } from '../../../../../application/voting';
import {
  json,
  type RoomRouteContext,
  readBody,
  readDeviceToken,
  respond,
} from '../../../../../infrastructure/http';
import { getContext } from '../../../../../infrastructure/runtime';

export function POST(request: Request, route: RoomRouteContext) {
  return respond(async () => {
    const { roomId } = await route.params;
    const body = await readBody(request);
    return json(
      await castVote(getContext(), roomId, readDeviceToken(request, roomId), body.candidateId)
    );
  });
}
