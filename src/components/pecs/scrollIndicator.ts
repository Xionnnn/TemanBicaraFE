const MIN_THUMB_WIDTH = 40;
const SCROLL_TOLERANCE = 4;

export type ScrollIndicator = { visible: boolean; width: number; offset: number };

export function getScrollIndicator(scrollX: number, contentWidth: number, viewportWidth: number): ScrollIndicator {
  const maxScroll = contentWidth - viewportWidth;
  if (viewportWidth <= 0 || maxScroll <= SCROLL_TOLERANCE) return { visible: false, width: 0, offset: 0 };
  const width = Math.max(MIN_THUMB_WIDTH, viewportWidth * viewportWidth / contentWidth);
  // scrollX can lag behind the content width right after a card is removed.
  const progress = Math.max(0, Math.min(1, scrollX / maxScroll));
  return { visible: true, width, offset: progress * (viewportWidth - width) };
}
