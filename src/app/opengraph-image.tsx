import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "GrowX: the Chrome extension for X (Twitter) growth";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function OgImage() {
  return ogImage({ title: "The Ultimate X (Twitter) Growth Tool", subtitle: "One Chrome extension to grow, post, engage and measure on X.", paces: true });
}
