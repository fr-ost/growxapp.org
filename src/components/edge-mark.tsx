"use client";

import { useLayoutEffect } from "react";
import { markEdge } from "@/lib/edge-store";

/**
 * Puts the Edge mark back when React draws the whole page again, which clears what the script in <head> set: after a
 * translator or a browser add-on changed the page's text before React started.
 */
export function EdgeMark(): null {
  useLayoutEffect(markEdge, []);
  return null;
}
