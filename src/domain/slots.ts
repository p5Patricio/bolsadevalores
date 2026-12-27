/** First free place at or after `start`, going round. On a full step the newcomer shares a place. */
export function freeSlot(taken: ReadonlySet<number>, start: number, slots: number) {
  for (let i = 0; i < slots; i++) {
    const slot = (start + i) % slots;
    if (!taken.has(slot)) return slot;
  }
  return start;
}
