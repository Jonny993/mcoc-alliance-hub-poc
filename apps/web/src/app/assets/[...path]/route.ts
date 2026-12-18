import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const root = resolve(process.cwd(), "../../.data/assets/optimized");
const types: Record<string, string> = { webp: "image/webp", svg: "image/svg+xml" };

/**
 * Serves the private art backup (`pnpm --filter @mcoc/game-data assets:optimize`) from the git-ignored
 * `.data/assets/optimized` folder. Deployed environments do not have it and answer 404, so the app
 * falls back to the source site; set `ASSET_BASE_URL` there to serve from storage instead.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await params;
  const file = resolve(root, ...path);
  const type = types[file.split(".").pop() ?? ""];
  if (!file.startsWith(root + sep) || !type) return new Response(null, { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(new Uint8Array(body), {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
