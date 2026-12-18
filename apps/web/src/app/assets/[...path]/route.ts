import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

import { get } from "@vercel/blob";

const root = resolve(process.cwd(), "../../.data/assets/optimized");
const types: Record<string, string> = { webp: "image/webp", svg: "image/svg+xml" };
const cacheControl = "public, max-age=3600";

function notFound(): Response {
  return new Response(null, { status: 404 });
}

/**
 * Serves the art from `.data/assets/optimized` (local development). Where a Vercel Blob store is
 * connected (`BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN`), files that are not on disk are read from
 * the private store (`pnpm --filter @mcoc/game-data assets:upload`) and streamed through here, so
 * the Blob URLs stay closed. Champions missing from the store fall back to the source site in the UI.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await params;
  if (path.some((segment) => segment === "" || segment === "." || segment === "..")) {
    return notFound();
  }
  const pathname = path.join("/");
  const type = types[pathname.split(".").pop() ?? ""];
  if (!type) return notFound();

  const file = resolve(root, ...path);
  if (file.startsWith(root + sep)) {
    try {
      const body = await readFile(file);
      return new Response(new Uint8Array(body), {
        headers: { "Content-Type": type, "Cache-Control": cacheControl, "X-Asset-Source": "disk" },
      });
    } catch {
      // Not on disk: try the store below.
    }
  }

  if (!process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) return notFound();
  try {
    const result = await get(pathname, { access: "private" });
    if (result?.statusCode !== 200) return notFound();
    return new Response(result.stream, {
      headers: {
        "Content-Type": type,
        "Cache-Control": cacheControl,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
