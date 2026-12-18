import { currentUser } from "@/server/auth";
import { json } from "@/server/http";
import { listProfiles } from "@/server/library";

export async function GET() {
  const account = await currentUser();
  return json({ account, profiles: account ? listProfiles(account.id) : [] });
}
