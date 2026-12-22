import { canManageAlliance } from "@/features/alliance/permissions";
import { getAlliance } from "@/features/alliance/queries";

export const dynamic = "force-dynamic";

/** The alliance and its members as JSON (a backup, or input for other tools). */
export async function GET() {
  if (!(await canManageAlliance())) return new Response("Forbidden", { status: 403 });
  const overview = await getAlliance().catch(() => null);
  if (!overview) return new Response("No alliance", { status: 404 });
  const { alliance, members } = overview;
  const body = {
    alliance: { name: alliance.name },
    members: members.map((member) => ({
      inGameName: member.inGameName,
      telegramName: member.telegramName,
      battlegroup: member.battlegroup,
      role: member.role,
    })),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="alliance-members.json"',
    },
  });
}
