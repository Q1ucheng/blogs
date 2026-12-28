import snapshot from "@/data/bangumi-snapshot.json";

export type Anime = {
  id: number; status: number; rating: number; name: string; nameCn: string;
  date: string | null; episodes: number; image: string | null;
};
type ApiItem = {
  subject_id: number; type: number; rate: number;
  subject: { name: string; name_cn: string; date: string | null; eps: number; images: { common?: string } | null };
};

/** Fetch public anime collections during static builds. Never persist private data. */
export async function getAnimeCollection(): Promise<{ items: Anime[]; snapshotDate: string | null; snapshotReason: "development" | "unavailable" | null }> {
  if (import.meta.env.DEV) {
    return { items: snapshot.items, snapshotDate: snapshot.updatedAt, snapshotReason: "development" };
  }
  try {
    const items: Anime[] = [];
    const limit = 100;
    for (let offset = 0; ; ) {
      const url = new URL("https://api.bgm.tv/v0/users/1312000/collections");
      url.search = new URLSearchParams({ subject_type: "2", limit: String(limit), offset: String(offset) }).toString();
      const response = await fetch(url, {
        headers: { "User-Agent": "Q1ucheng/blogs (https://github.com/Q1ucheng/blogs)", Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error(`Bangumi returned HTTP ${response.status}`);
      const page = await response.json() as { total: number; data: ApiItem[] };
      if (!Array.isArray(page.data) || !Number.isInteger(page.total) || page.total < 0) throw new Error("Invalid Bangumi response");
      items.push(...page.data.map(item => ({
        id: item.subject_id, status: item.type, rating: item.rate,
        name: item.subject.name, nameCn: item.subject.name_cn,
        date: item.subject.date, episodes: item.subject.eps,
        image: item.subject.images?.common ?? null,
      })));
      offset += page.data.length;
      if (offset >= page.total) break;
      if (!page.data.length || offset > 10000) throw new Error("Incomplete Bangumi pagination");
    }
    return { items, snapshotDate: null, snapshotReason: null };
  } catch (error) {
    console.warn("Bangumi unavailable; using checked-in snapshot:", error);
    return { items: snapshot.items, snapshotDate: snapshot.updatedAt, snapshotReason: "unavailable" };
  }
}
