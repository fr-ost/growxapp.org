"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Moves keyboard (and screen reader) focus after the next render, for the inline confirm steps: the element that had
 * focus (Review, Buy, Go back) unmounts when a step opens or closes, and focus would otherwise drop to <body>.
 * `focusAfterRender("#some-id")` focuses the first match once the new step is on screen. Each call is a new request,
 * so asking for the same element twice works.
 */
export function useFocusAfterRender(): (selector: string) => void {
  const [request, setRequest] = useState<{ selector: string } | null>(null);
  useEffect(() => {
    if (request) document.querySelector<HTMLElement>(request.selector)?.focus();
  }, [request]);
  return useCallback((selector: string) => setRequest({ selector }), []);
}
