import type { CSSProperties } from 'react';

/** How much of a slider's track is painted, from 0 to 1. */
export const filled = (part: number) => ({ '--p': part }) as CSSProperties;
