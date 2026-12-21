import { submit } from "../../../server/enquiry";
import { handle } from "../../../server/http";
export function POST(request: Request) {
  return handle(() => submit(request));
}
