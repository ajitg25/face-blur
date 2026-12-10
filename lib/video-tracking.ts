import {
  DEFAULT_VIDEO_EFFECT,
  DEFAULT_VIDEO_EMOJI,
  DEFAULT_VIDEO_INTENSITY,
  DEFAULT_VIDEO_SOLID_COLOR,
} from "@/lib/mask-presets";
import type {
  FrameFaceDetection,
  SampledFrameDetections,
} from "@/lib/video-face-detection";
import type { FaceMaskItem } from "@/lib/image-processing";
import type { FaceBox } from "@/types/face";
import type {
  TrackedObservation,
  TrackedPerson,
  TrackingInterval,
} from "@/types/video";

export const DEFAULT_MIN_FACE_CONFIDENCE = 0.7;

const MAX_SHORT_OCCLUSION_GAP_S = 0.85;
const MAX_ACTIVE_TRACK_GAP_S = 1.25;
const MAX_REENTRY_GAP_S = 15.0;
const EDGE_HOLD_S = 0.22;

interface InternalTrack {
  tempId: number;
  observations: TrackedObservation[];
  lastBox: FaceBox;
  lastTimestamp: number;
  velocity: { vx: number; vy: number; vw: number; vh: number };
  appearance: Float32Array;
  bestConfidence: number;
  bestThumbnail: string;
}

function boxIoU(a: FaceBox, b: FaceBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) return 0;
  const inter = (x2 - x1) * (y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function normalizedCenterDistance(a: FaceBox, b: FaceBox): number {
  const ax = a.x + a.width / 2;
  const ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2;
  const by = b.y + b.height / 2;
  const diagA = Math.hypot(a.width, a.height);
  const diagB = Math.hypot(b.width, b.height);
  return Math.hypot(ax - bx, ay - by) / Math.max(1, Math.max(diagA, diagB));
}

function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

function predictBox(track: InternalTrack, timestamp: number): FaceBox {
  const rawDt = Math.max(0, timestamp - track.lastTimestamp);
  // Damp prediction over longer gaps so boxes don't drift across the screen.
  const dampedDt = Math.min(rawDt, 0.75);
  return {
    x: track.lastBox.x + track.velocity.vx * dampedDt,
    y: track.lastBox.y + track.velocity.vy * dampedDt,
    width: Math.max(12, track.lastBox.width + track.velocity.vw * dampedDt),
    height: Math.max(12, track.lastBox.height + track.velocity.vh * dampedDt),
  };
}

function lerpBox(a: FaceBox, b: FaceBox, t: number): FaceBox {
  return {
    x: Math.round(a.x + (b.x - a.x) * t),
    y: Math.round(a.y + (b.y - a.y) * t),
    width: Math.max(12, Math.round(a.width + (b.width - a.width) * t)),
    height: Math.max(12, Math.round(a.height + (b.height - a.height) * t)),
  };
}

/** Merge raw observations into continuous presence intervals & uncertain review intervals. */
export function buildTrackingIntervals(
  observations: TrackedObservation[],
  maxGapS = MAX_SHORT_OCCLUSION_GAP_S + 0.1
): {
  intervals: TrackingInterval[];
  uncertainIntervals: TrackingInterval[];
} {
  if (observations.length === 0) {
    return { intervals: [], uncertainIntervals: [] };
  }

  const sorted = [...observations].sort((a, b) => a.timestamp - b.timestamp);
  const intervals: TrackingInterval[] = [];
  const uncertainIntervals: TrackingInterval[] = [];

  let curStart = sorted[0].timestamp;
  let curEnd = sorted[0].timestamp + EDGE_HOLD_S;

  let uncStart: number | null = sorted[0].isUncertain
    ? sorted[0].timestamp
    : null;
  let uncEnd: number | null = sorted[0].isUncertain
    ? sorted[0].timestamp + EDGE_HOLD_S
    : null;

  for (let i = 1; i < sorted.length; i++) {
    const obs = sorted[i];
    const prev = sorted[i - 1];
    const gap = obs.timestamp - prev.timestamp;

    if (gap <= maxGapS) {
      curEnd = obs.timestamp + EDGE_HOLD_S;
    } else {
      intervals.push({ start: curStart, end: curEnd });
      curStart = obs.timestamp;
      curEnd = obs.timestamp + EDGE_HOLD_S;
    }

    if (obs.isUncertain) {
      if (uncStart === null) {
        uncStart = obs.timestamp;
        uncEnd = obs.timestamp + EDGE_HOLD_S;
      } else if (gap <= maxGapS) {
        uncEnd = obs.timestamp + EDGE_HOLD_S;
      } else {
        uncertainIntervals.push({
          start: uncStart,
          end: uncEnd ?? uncStart + EDGE_HOLD_S,
          uncertain: true,
        });
        uncStart = obs.timestamp;
        uncEnd = obs.timestamp + EDGE_HOLD_S;
      }
    } else if (uncStart !== null) {
      uncertainIntervals.push({
        start: uncStart,
        end: uncEnd ?? uncStart + EDGE_HOLD_S,
        uncertain: true,
      });
      uncStart = null;
      uncEnd = null;
    }
  }

  intervals.push({ start: curStart, end: curEnd });
  if (uncStart !== null) {
    uncertainIntervals.push({
      start: uncStart,
      end: uncEnd ?? uncStart + EDGE_HOLD_S,
      uncertain: true,
    });
  }

  return { intervals, uncertainIntervals };
}

export interface TrackVideoFacesOptions {
  minConfidence?: number;
}

/**
 * Track individuals across sampled video frames using motion prediction,
 * IoU + center-distance gating, appearance similarity for path-crossing/re-entry,
 * and gap bridging for short occlusions.
 */
export function trackVideoFaces(
  frames: SampledFrameDetections[],
  options?: TrackVideoFacesOptions
): TrackedPerson[] {
  const minConfidence = options?.minConfidence ?? DEFAULT_MIN_FACE_CONFIDENCE;
  const tracks: InternalTrack[] = [];
  let nextTempId = 1;

  for (let frameIdx = 0; frameIdx < frames.length; frameIdx++) {
    const { timestamp, detections: rawDetections } = frames[frameIdx];
    const detections = rawDetections.filter(
      (d) => d.confidence >= minConfidence
    );
    if (detections.length === 0) continue;

    interface MatchPair {
      trackIdx: number;
      detIdx: number;
      score: number;
      isReentry: boolean;
      isAmbiguous: boolean;
    }

    const candidates: MatchPair[] = [];

    for (let tIdx = 0; tIdx < tracks.length; tIdx++) {
      const track = tracks[tIdx];
      const dt = timestamp - track.lastTimestamp;
      if (dt < 0 || dt > MAX_REENTRY_GAP_S) continue;

      const pred = predictBox(track, timestamp);

      for (let dIdx = 0; dIdx < detections.length; dIdx++) {
        const det = detections[dIdx];
        const iou = boxIoU(pred, det.box);
        const centerDist = normalizedCenterDistance(pred, det.box);
        const areaRatio =
          Math.min(
            track.lastBox.width * track.lastBox.height,
            det.box.width * det.box.height
          ) /
          Math.max(
            1,
            Math.max(
              track.lastBox.width * track.lastBox.height,
              det.box.width * det.box.height
            )
          );
        const appSim = cosineSimilarity(track.appearance, det.appearance);

        if (dt <= MAX_ACTIVE_TRACK_GAP_S) {
          // Active track gate: IoU or close predicted center + consistent scale.
          const isSpatialMatch =
            iou >= 0.16 || (centerDist <= 0.85 && areaRatio >= 0.42);
          if (!isSpatialMatch) continue;

          // Higher score = stronger match; appearance breaks ties when people cross paths.
          const score =
            iou * 1.4 +
            Math.max(0, 1 - centerDist) * 0.9 +
            appSim * 0.85 +
            areaRatio * 0.35;
          candidates.push({
            trackIdx: tIdx,
            detIdx: dIdx,
            score,
            isReentry: dt > 0.55,
            isAmbiguous: false,
          });
        } else {
          // Re-entry after leaving frame or prolonged occlusion: require strong appearance match.
          if (appSim >= 0.82 && areaRatio >= 0.38 && centerDist <= 2.4) {
            const score = appSim * 1.6 + areaRatio * 0.4 - centerDist * 0.2;
            candidates.push({
              trackIdx: tIdx,
              detIdx: dIdx,
              score,
              isReentry: true,
              isAmbiguous: true,
            });
          }
        }
      }
    }

    // Detect crossing/competing matches where one detection has multiple strong candidate tracks.
    const competingCounts = new Map<number, number>();
    for (const pair of candidates) {
      if (pair.score > 1.0) {
        competingCounts.set(
          pair.detIdx,
          (competingCounts.get(pair.detIdx) ?? 0) + 1
        );
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const matchedTracks = new Set<number>();
    const matchedDets = new Set<number>();

    for (const pair of candidates) {
      if (matchedTracks.has(pair.trackIdx) || matchedDets.has(pair.detIdx)) {
        continue;
      }

      matchedTracks.add(pair.trackIdx);
      matchedDets.add(pair.detIdx);

      const track = tracks[pair.trackIdx];
      const det: FrameFaceDetection = detections[pair.detIdx];
      const dt = Math.max(0.05, timestamp - track.lastTimestamp);
      const isCrossing = (competingCounts.get(pair.detIdx) ?? 0) > 1;
      const isUncertain =
        pair.isReentry ||
        pair.isAmbiguous ||
        isCrossing ||
        det.confidence < 0.52;

      // Bridge short gaps (temporary occlusion) with interpolated boxes marked uncertain.
      if (
        timestamp - track.lastTimestamp > 0.32 &&
        timestamp - track.lastTimestamp <= MAX_SHORT_OCCLUSION_GAP_S
      ) {
        for (
          let prevIdx = frameIdx - 1;
          prevIdx >= 0 && frames[prevIdx].timestamp > track.lastTimestamp;
          prevIdx--
        ) {
          const midTs = frames[prevIdx].timestamp;
          const alpha =
            (midTs - track.lastTimestamp) / (timestamp - track.lastTimestamp);
          track.observations.push({
            timestamp: midTs,
            box: lerpBox(track.lastBox, det.box, alpha),
            confidence: det.confidence,
            isInterpolated: true,
            isUncertain: true,
          });
        }
      }

      // Update smoothed velocity (clamped to prevent outlier spikes after long re-entry).
      if (dt <= MAX_ACTIVE_TRACK_GAP_S) {
        const alpha = 0.45;
        const vx = (det.box.x - track.lastBox.x) / dt;
        const vy = (det.box.y - track.lastBox.y) / dt;
        const vw = (det.box.width - track.lastBox.width) / dt;
        const vh = (det.box.height - track.lastBox.height) / dt;
        track.velocity = {
          vx: track.velocity.vx * (1 - alpha) + vx * alpha,
          vy: track.velocity.vy * (1 - alpha) + vy * alpha,
          vw: track.velocity.vw * (1 - alpha) + vw * alpha,
          vh: track.velocity.vh * (1 - alpha) + vh * alpha,
        };
      } else {
        track.velocity = { vx: 0, vy: 0, vw: 0, vh: 0 };
      }

      // Slowly adapt appearance signature on confident, non-crossing frames.
      if (!isUncertain && det.confidence >= 0.6) {
        let normSq = 0;
        for (let i = 0; i < track.appearance.length; i++) {
          const blended = track.appearance[i] * 0.8 + det.appearance[i] * 0.2;
          track.appearance[i] = blended;
          normSq += blended * blended;
        }
        const norm = Math.sqrt(normSq) || 1;
        for (let i = 0; i < track.appearance.length; i++) {
          track.appearance[i] /= norm;
        }
      }

      track.observations.push({
        timestamp,
        box: det.box,
        confidence: det.confidence,
        isUncertain,
      });

      track.lastBox = det.box;
      track.lastTimestamp = timestamp;

      if (det.confidence >= track.bestConfidence && det.thumbnail) {
        track.bestConfidence = det.confidence;
        track.bestThumbnail = det.thumbnail;
      }
    }

    // Create new tracks for unmatched detections.
    for (let dIdx = 0; dIdx < detections.length; dIdx++) {
      if (matchedDets.has(dIdx)) continue;
      const det = detections[dIdx];
      tracks.push({
        tempId: nextTempId++,
        observations: [
          {
            timestamp,
            box: det.box,
            confidence: det.confidence,
            isUncertain: det.confidence < 0.52,
          },
        ],
        lastBox: det.box,
        lastTimestamp: timestamp,
        velocity: { vx: 0, vy: 0, vw: 0, vh: 0 },
        appearance: new Float32Array(det.appearance),
        bestConfidence: det.confidence,
        bestThumbnail: det.thumbnail,
      });
    }
  }

  // Filter out isolated 1-frame low/mid-confidence false-positive blips.
  const singleFrameGate = Math.min(0.92, minConfidence + 0.14);
  const validTracks = tracks.filter((t) => {
    if (t.observations.length >= 2) {
      const avgConf =
        t.observations.reduce((sum, o) => sum + o.confidence, 0) /
        t.observations.length;
      return avgConf >= minConfidence;
    }
    return t.bestConfidence >= singleFrameGate;
  });

  // Sort tracks by first appearance, then left-to-right.
  validTracks.sort((a, b) => {
    const tA = a.observations[0]?.timestamp ?? 0;
    const tB = b.observations[0]?.timestamp ?? 0;
    if (Math.abs(tA - tB) > 0.4) return tA - tB;
    return (a.observations[0]?.box.x ?? 0) - (b.observations[0]?.box.x ?? 0);
  });

  return validTracks.map((track, idx) => {
    const observations = [...track.observations].sort(
      (a, b) => a.timestamp - b.timestamp
    );
    const { intervals, uncertainIntervals } =
      buildTrackingIntervals(observations);
    const avgConfidence =
      Math.round(
        (observations.reduce((sum, o) => sum + o.confidence, 0) /
          Math.max(1, observations.length)) *
          100
      ) / 100;

    return {
      id: `person-${idx + 1}`,
      label: `Face ${idx + 1}`,
      thumbnail: track.bestThumbnail,
      selected: true,
      maskConfig: {
        effect: DEFAULT_VIDEO_EFFECT,
        intensity: DEFAULT_VIDEO_INTENSITY,
        solidColor: DEFAULT_VIDEO_SOLID_COLOR,
        emoji: DEFAULT_VIDEO_EMOJI,
      },
      observations,
      intervals,
      uncertainIntervals,
      avgConfidence,
      status: uncertainIntervals.length > 0 ? "review" : "confident",
    };
  });
}

/**
 * Retrieve the interpolated face bounding box for a tracked person at any playback
 * or export timestamp. Returns `null` when the person is not present at `timestamp`.
 */
export function getPersonObservationAtTime(
  person: TrackedPerson,
  timestamp: number
): TrackedObservation | null {
  const obs = person.observations;
  if (obs.length === 0) return null;

  // Binary search for first observation with timestamp >= target.
  let low = 0;
  let high = obs.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (obs[mid].timestamp < timestamp) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const nextIdx = low;
  const prevIdx = low - 1;

  if (prevIdx < 0) {
    const first = obs[0];
    return first.timestamp - timestamp <= EDGE_HOLD_S ? first : null;
  }

  if (nextIdx >= obs.length) {
    const last = obs[obs.length - 1];
    return timestamp - last.timestamp <= EDGE_HOLD_S ? last : null;
  }

  const prev = obs[prevIdx];
  const next = obs[nextIdx];
  const span = next.timestamp - prev.timestamp;

  if (span <= MAX_SHORT_OCCLUSION_GAP_S + 0.1) {
    const t = span > 0 ? (timestamp - prev.timestamp) / span : 0;
    return {
      timestamp,
      box: lerpBox(prev.box, next.box, t),
      confidence: Math.min(prev.confidence, next.confidence),
      isInterpolated: prev.isInterpolated || next.isInterpolated,
      isUncertain: prev.isUncertain || next.isUncertain,
      isManual: prev.isManual || next.isManual,
    };
  }

  if (timestamp - prev.timestamp <= EDGE_HOLD_S) return prev;
  if (next.timestamp - timestamp <= EDGE_HOLD_S) return next;
  return null;
}

/** Converts a person's relative emoji offset to pixels for a given box. */
export function getPersonEmojiOffsetPx(
  person: TrackedPerson,
  box: FaceBox
): { x: number; y: number } | undefined {
  const rel = person.maskConfig.emojiOffset;
  if (!rel) return undefined;
  return { x: rel.x * box.width, y: rel.y * box.height };
}

/** Builds the render item for a person at one observed box (preview + export). */
export function buildPersonMaskItem(
  person: TrackedPerson,
  box: FaceBox
): FaceMaskItem {
  return {
    box,
    effect: person.maskConfig.effect,
    intensity: person.maskConfig.intensity,
    solidColor: person.maskConfig.solidColor,
    emoji: person.maskConfig.emoji,
    emojiScale: person.maskConfig.emojiScale,
    emojiOffset: getPersonEmojiOffsetPx(person, box),
  };
}
