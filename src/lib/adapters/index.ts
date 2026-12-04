import { greenhouse } from "./greenhouse";
import { lever } from "./lever";
import { shopify } from "./shopify";
import { smartrecruiters } from "./smartrecruiters";
import { workday } from "./workday";
import type { Adapter } from "./types";

export const ADAPTERS: Record<string, Adapter> = {
  greenhouse,
  lever,
  shopify,
  smartrecruiters,
  workday,
};

export type { NormalizedJob } from "./types";
