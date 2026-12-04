import { describe, expect, it } from "vitest";
import { matchJob, locationBucket, seniorityOf, roleFamilyOf, excludedReason } from "./match";

const base = { remote: false, fitTier: "A", category: "Home DTC" };

describe("locationBucket", () => {
  it("keeps LA and OC", () => {
    expect(locationBucket("Los Angeles, CA", false)).toBe("la_oc");
    expect(locationBucket("Irvine, California, United States", false)).toBe("la_oc");
    expect(locationBucket("San Clemente, CA", false)).toBe("la_oc");
    expect(locationBucket("LA / NY HQ", false)).toBe("la_oc");
  });
  it("keeps US remote and drops foreign remote", () => {
    expect(locationBucket("Remote", true)).toBe("remote");
    expect(locationBucket("United States", false)).toBe("remote");
    expect(locationBucket("Remote - Canada", true)).toBeNull();
    expect(locationBucket("US-Remote; London", true)).toBe("remote");
  });
  it("drops other cities and flags Workday multi location", () => {
    expect(locationBucket("Boston, MA", false)).toBeNull();
    expect(locationBucket("3 Locations", false)).toBe("multiple");
  });
});

describe("exclusions and seniority", () => {
  it("drops engineering, design, creative and junior roles", () => {
    expect(excludedReason("Director of Engineering")).toBeTruthy();
    expect(excludedReason("Head of Product Design")).toBeTruthy();
    expect(excludedReason("Art Director")).toBeTruthy();
    expect(excludedReason("Ecommerce Associate")).toBeTruthy();
  });
  it("keeps Associate Director", () => {
    expect(excludedReason("Associate Director, Ecommerce")).toBeNull();
  });
  it("needs a qualifier on General Manager", () => {
    expect(seniorityOf("General Manager", "Restaurant")).toBeNull();
    expect(seniorityOf("General Manager, Digital", "Retail")).toBe("director");
    expect(seniorityOf("GM - Direct to Consumer", "Apparel")).toBe("director");
  });
  it("only counts Senior Manager at big tech", () => {
    expect(seniorityOf("Senior Manager, Shopping Partnerships", "Big tech")).toBe("senior_manager");
    expect(seniorityOf("Senior Manager, Ecommerce", "Apparel DTC")).toBeNull();
  });
  it("does not treat Chief of Staff as C level", () => {
    expect(seniorityOf("Chief of Staff, Commerce", "Big tech")).toBe("director");
    expect(seniorityOf("Chief Digital Officer", "Retail")).toBe("exec");
  });
});

describe("role families", () => {
  it.each([
    ["VP, Ecommerce", "dtc_ecommerce"],
    ["Director of Sales, Amazon", "dtc_ecommerce"],
    ["Director, Product Management, Checkout", "commerce_product"],
    ["Head of Agentic Commerce Partnerships", "ai_commerce"],
    ["Industry Head, Retail", "industry_sales"],
    ["Head of Mid Market Sales", "industry_sales"],
    ["Director, Strategic Partnerships", "partnerships"],
    ["Director, Product Marketing, Merchants", "product_marketing"],
    ["VP of Buying", "merchandising"],
  ])("%s -> %s", (title, fam) => {
    expect(roleFamilyOf(title)).toBe(fam);
  });
});

describe("matchJob score", () => {
  it("scores a top fit role near 100", () => {
    const m = matchJob({ ...base, title: "VP, Ecommerce", location: "Los Angeles, CA" });
    expect(m).toMatchObject({ matched: true, score: 100 });
  });
  it("scores a C tier remote director lower", () => {
    const m = matchJob({ ...base, fitTier: "C", title: "Director, Business Development", location: "Remote", remote: true });
    expect(m).toMatchObject({ matched: true, score: 10 + 20 + 20 + 10 });
  });
  it("keeps a general Product Management opening", () => {
    const m = matchJob({ ...base, title: "Product Management", location: "Remote - Americas", remote: true });
    expect(m).toMatchObject({ matched: true, roleFamily: "commerce_product", seniority: "director" });
  });
  it("explains why a role was dropped", () => {
    expect(matchJob({ ...base, title: "VP, Ecommerce", location: "Chicago, IL" })).toEqual({ matched: false, reason: "location" });
    expect(matchJob({ ...base, title: "Ecommerce Manager", location: "Irvine, CA" })).toEqual({ matched: false, reason: "seniority" });
  });
});
