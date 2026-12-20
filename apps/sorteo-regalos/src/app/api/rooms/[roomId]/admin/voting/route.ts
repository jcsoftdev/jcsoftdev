import { setVotingStatus } from '../../../../../../application/voting';
import {
  json,
  type RoomRouteContext,
  readAdminSecret,
  readBody,
  respond,
} from '../../../../../../infrastructure/http';
import { getContext } from '../../../../../../infrastructure/runtime';

export function PUT(request: Request, route: RoomRouteContext) {
  return respond(async () => {
    const { roomId } = await route.params;
    const body = await readBody(request);
    await setVotingStatus(getContext(), roomId, readAdminSecret(request), body.status);
    return json({ ok: true });
  });
}
