import type { IsoDay } from './scale.ts';

/**
 * How a stretch of a row is drawn. Charts are ink only (DESIGN.md), so stretches differ by weight and pattern, never
 * colour: a thin line, a thick bar, an outlined bar, a dotted line.
 */
export type SegmentStyle = 'thin' | 'thick' | 'hollow' | 'dotted';

export type TimelineSegment = { from: IsoDay; to: IsoDay; style: SegmentStyle };

/** One track, its segments in order and end to end (at least one). A station marks where each segment starts. */
export type TimelineRow = { id: string; label: string; segments: TimelineSegment[] };

export type LegendEntry = { style: SegmentStyle; label: string };
