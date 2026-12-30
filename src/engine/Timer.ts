/**
 * Counts from a fixed performance.now() origin. Each tick is scheduled against
 * that origin, so late callbacks never accumulate into drift.
 */
export class Timer {
  private handle: ReturnType<typeof setTimeout> | undefined;
  private origin = 0;

  constructor(
    private readonly durationMs: number | null,
    private readonly onTick: (elapsedSeconds: number) => void,
    private readonly onEnd: () => void,
    private readonly now: () => number = () => performance.now(),
  ) {}

  start(origin: number): void {
    this.origin = origin;
    this.schedule();
  }

  stop(): void {
    clearTimeout(this.handle);
    this.handle = undefined;
  }

  private schedule(): void {
    const elapsed = this.now() - this.origin;
    const nextTick = (Math.floor(elapsed / 1000) + 1) * 1000;
    const target = this.durationMs === null ? nextTick : Math.min(nextTick, this.durationMs);
    this.handle = setTimeout(() => this.fire(target), Math.max(0, target - elapsed));
  }

  private fire(target: number): void {
    const elapsed = this.now() - this.origin;
    // Browsers may fire a timeout slightly early.
    if (elapsed < target) return this.schedule();
    this.onTick(Math.floor(elapsed / 1000));
    if (this.durationMs !== null && elapsed >= this.durationMs) return this.onEnd();
    this.schedule();
  }
}
