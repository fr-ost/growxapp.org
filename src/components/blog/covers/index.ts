/** Every blog cover, keyed by post slug. Draw a new post's cover in the file that fits its topic. */
import { createCovers } from "@/components/blog/covers/create";
import { followCovers } from "@/components/blog/covers/follow";
import { growCovers } from "@/components/blog/covers/grow";
import type { Covers } from "@/components/blog/covers/kit";
import { measureCovers } from "@/components/blog/covers/measure";

export const COVERS: Covers = { ...growCovers, ...followCovers, ...createCovers, ...measureCovers };
