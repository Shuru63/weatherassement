// Largest Triangle Three Buckets (LTTB) downsampling for line charts
export function lttb<T extends { timestamp: number }>(
  data: T[],
  getValue: (d: T) => number | null,
  threshold: number
): T[] {
  if (threshold <= 0 || data.length <= threshold) return data;
  const sampled: T[] = [];
  const bucketSize = (data.length - 2) / (threshold - 2);
  let a = 0; // index of last selected point
  sampled.push(data[a]);
  for (let i = 0; i < threshold - 2; i++) {
    const rangeStart = Math.floor((i + 1) * bucketSize) + 1;
    const rangeEnd = Math.floor((i + 2) * bucketSize) + 1;
    const avgRangeStart = Math.floor((i + 1) * bucketSize) + 1;
    const avgRangeEnd = Math.floor((i + 2) * bucketSize) + 1;
    const avgRangeLength = avgRangeEnd - avgRangeStart;
    // Calculate average point of next bucket
    let avgX = 0, avgY = 0, avgCount = 0;
    for (let j = avgRangeStart; j < avgRangeEnd && j < data.length; j++) {
      const v = getValue(data[j]);
      if (v !== null) { avgX += data[j].timestamp; avgY += v; avgCount++; }
    }
    if (avgCount > 0) { avgX /= avgCount; avgY /= avgCount; }
    const rangeOffs = Math.floor(i * bucketSize) + 1;
    const rangeTo = Math.floor((i + 1) * bucketSize) + 1;
    const pointAx = data[a].timestamp;
    const pointAy = getValue(data[a]) ?? 0;
    let maxArea = -1;
    let nextA = rangeOffs;
    for (let j = rangeOffs; j < rangeTo && j < data.length; j++) {
      const v = getValue(data[j]);
      if (v === null) continue;
      const area = Math.abs(
        (pointAx - avgX) * (v - pointAy) - (pointAx - data[j].timestamp) * (avgY - pointAy)
      ) * 0.5;
      if (area > maxArea) { maxArea = area; nextA = j; }
    }
    sampled.push(data[nextA]);
    a = nextA;
  }
  sampled.push(data[data.length - 1]);
  return sampled;
}

export function downsampleForChart<T extends { timestamp: number }>(
  data: T[],
  getValue: (d: T) => number | null,
  maxPoints: number = 2000
): T[] {
  if (data.length <= maxPoints) return data;
  return lttb(data, getValue, maxPoints);
}

// For precipitation bars: aggregate into buckets preserving totals
export function aggregatePrecipitationBuckets<T extends { timestamp: number }>(
  data: T[],
  getValue: (d: T) => number | null,
  maxPoints: number = 1500
): { timestamp: number; value: number; time: string }[] {
  if (data.length <= maxPoints) {
    return data.map((d) => ({ timestamp: d.timestamp, value: getValue(d) ?? 0, time: (d as unknown as { time: string }).time ?? new Date(d.timestamp).toISOString() }));
  }
  const bucketSize = Math.ceil(data.length / maxPoints);
  const result: { timestamp: number; value: number; time: string }[] = [];
  for (let i = 0; i < data.length; i += bucketSize) {
    let sum = 0;
    for (let j = i; j < Math.min(i + bucketSize, data.length); j++) sum += getValue(data[j]) ?? 0;
    const first = data[i] as unknown as { time: string };
    result.push({ timestamp: data[i].timestamp, value: sum, time: first.time ?? new Date(data[i].timestamp).toISOString() });
  }
  return result;
}
