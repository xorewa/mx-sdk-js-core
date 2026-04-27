const counters = new Map<string, number>();

export function recordDrwaMetric(metric: string): void {
    counters.set(metric, (counters.get(metric) ?? 0) + 1);
}

export function snapshotDrwaMetrics(): Record<string, number> {
    return Object.fromEntries(counters.entries());
}

export function resetDrwaMetrics(): void {
    counters.clear();
}
