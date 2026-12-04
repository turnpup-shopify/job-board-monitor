import { describe, expect, it, vi } from "vitest";
import { greenhouse } from "./greenhouse";
import { lever } from "./lever";
import { shopify } from "./shopify";
import { workday, workdaySearch, parsePostedOn, parseWorkdayKey } from "./workday";
import { isSuspect } from "../run";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("greenhouse", () => {
  it("normalizes jobs", async () => {
    const f = vi.fn(async () =>
      jsonResponse({
        jobs: [{ id: 1, title: " VP Ecommerce ", absolute_url: "https://x/1", location: { name: "Remote, US" }, first_published: "2026-11-01T00:00:00Z" }],
      }),
    );
    const [j] = await greenhouse("ruggable", f as unknown as typeof fetch);
    expect(j).toMatchObject({ externalId: "1", title: "VP Ecommerce", remote: true, url: "https://x/1" });
    expect(j.postedAt?.toISOString()).toBe("2026-11-01T00:00:00.000Z");
  });
});

describe("lever", () => {
  it("reads workplaceType remote", async () => {
    const f = vi.fn(async () =>
      jsonResponse([{ id: "a", text: "Head of Growth", hostedUrl: "https://l/a", workplaceType: "remote", categories: { location: "New York" } }]),
    );
    const [j] = await lever("x", f as unknown as typeof fetch);
    expect(j.remote).toBe(true);
  });
});

describe("workday", () => {
  it("skips postings with no title", async () => {
    const f = vi.fn(async () =>
      jsonResponse({ total: 2, jobPostings: [{ bulletFields: ["R-1"] }, { title: "Director, Digital", externalPath: "/job/a", bulletFields: ["R-2"] }] }),
    );
    const jobs = await workdaySearch("nordstrom|wd501|nordstrom_careers", "chief", f as unknown as typeof fetch);
    expect(jobs.map((j) => j.title)).toEqual(["Director, Digital"]);
  });
  it("parses keys and posted dates", () => {
    expect(parseWorkdayKey("nike|wd1|nke").base).toBe("https://nike.wd1.myworkdayjobs.com");
    const now = new Date("2026-12-03T12:00:00Z");
    expect(parsePostedOn("Posted Today", now)).toEqual(now);
    expect(parsePostedOn("Posted 30+ Days Ago", now)?.toISOString()).toBe("2026-11-03T12:00:00.000Z");
  });

  it("runs each search, dedupes and builds URLs", async () => {
    const posting = {
      title: "Director, Ecommerce",
      externalPath: "/job/Irvine-CA/Director--Ecommerce_R123",
      locationsText: "Irvine, CA",
      postedOn: "Posted Yesterday",
      bulletFields: ["R123"],
    };
    const f = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      return jsonResponse({ total: 1, jobPostings: [posting] });
    });
    const jobs = await workday("vfc|wd5|vfc_careers", f as unknown as typeof fetch);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      externalId: "R123",
      url: "https://vfc.wd5.myworkdayjobs.com/vfc_careers/job/Irvine-CA/Director--Ecommerce_R123",
    });
    expect(f.mock.calls[0][0]).toBe("https://vfc.wd5.myworkdayjobs.com/wday/cxs/vfc/vfc_careers/jobs");
  });

  it("opens senior multi location postings to get real locations", async () => {
    const posting = { title: "VP, Digital Commerce", externalPath: "/job/x/VP_R9", locationsText: "3 Locations", bulletFields: ["R9"] };
    const f = vi.fn(async (url: string) =>
      url.endsWith("/jobs")
        ? jsonResponse({ total: 1, jobPostings: [posting] })
        : jsonResponse({ jobPostingInfo: { location: "Costa Mesa, CA", additionalLocations: ["Remote, US"], jobDescription: "<p>Lead DTC</p>" } }),
    );
    const [j] = await workday("vfc|wd5|vfc_careers", f as unknown as typeof fetch);
    expect(j.location).toBe("Costa Mesa, CA; Remote, US");
    expect(j.remote).toBe(true);
    expect(j.descriptionSnippet).toBe("Lead DTC");
    expect(f.mock.calls.at(-1)?.[0]).toBe("https://vfc.wd5.myworkdayjobs.com/wday/cxs/vfc/vfc_careers/job/x/VP_R9");
  });

  it("throws on a non JSON block page", async () => {
    const f = vi.fn(async () => new Response("<html>blocked</html>", { status: 200, headers: { "content-type": "text/html" } }));
    await expect(workday("vfc|wd5|vfc_careers", f as unknown as typeof fetch)).rejects.toThrow(/Expected JSON/);
  });
});

describe("health", () => {
  it("flags zero jobs from a usually busy board", () => {
    expect(isSuspect(0, 40)).toBe(true);
    expect(isSuspect(0, 3)).toBe(false);
    expect(isSuspect(0, null)).toBe(false);
    expect(isSuspect(12, 40)).toBe(false);
  });
});

describe("shopify", () => {
  it("decodes the careers turbo-stream", async () => {
    const payload = JSON.stringify([
      { _1: 2 }, "($locale)/careers", { _3: 4 }, "data", { _5: 6 }, "roles", [7],
      { _8: 9, _10: 11, _12: 13, _14: 15 }, "id", "abc", "title", " Director, Product ", "locations", [16], "href", "/careers/director_abc",
      "Remote - Americas",
    ]);
    const f = vi.fn(async () => new Response(payload + "\n", { status: 200 }));
    const [j] = await shopify("careers", f as unknown as typeof fetch);
    expect(j).toMatchObject({
      externalId: "abc",
      title: "Director, Product",
      location: "Remote - Americas",
      remote: true,
      url: "https://www.shopify.com/careers/director_abc",
      postedAt: null,
    });
  });
});
