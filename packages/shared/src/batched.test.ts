import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { batched } from './batched';

describe('batched', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('süre içindeki çağrıları bir kez çalıştırır', () => {
    const fn = vi.fn();
    const b = batched(fn, 700);
    b.call();
    b.call();
    vi.advanceTimersByTime(300);
    b.call();
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('süre dolduktan sonraki çağrı yeniden çalışır (sürekli olay ekranı bekletmez)', () => {
    const fn = vi.fn();
    const b = batched(fn, 700);
    b.call();
    vi.advanceTimersByTime(700);
    b.call();
    vi.advanceTimersByTime(700);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('cancel bekleyen çağrıyı iptal eder', () => {
    const fn = vi.fn();
    const b = batched(fn, 700);
    b.call();
    b.cancel();
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
  });
});
