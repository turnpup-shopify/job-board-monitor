import { greenhouse } from "./greenhouse";
import { lever } from "./lever";
import { smartrecruiters } from "./smartrecruiters";
import { workday } from "./workday";
import type { Adapter } from "./types";

export const ADAPTERS: Record<string, Adapter> = {
  greenhouse,
  lever,
  smartrecruiters,
  workday,
};

export type { NormalizedJob } from "./types";
