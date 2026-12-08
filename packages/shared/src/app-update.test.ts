import { describe, expect, it } from 'vitest';
import { findUpdate, formatMegabytes, VERSION_JSON_URL } from './app-update';

const url =
  'https://github.com/ramazannsavrann-jpg/savran-arazi-takip/releases/download/android-v7/savran-arazi-takip.apk';
const v = (over: object = {}) => ({
  versionCode: 7,
  versionName: '1.0.0',
  apkUrl: url,
  size: 64_000_000,
  ...over,
});

describe('uygulama içi güncelleme', () => {
  it('sürüm dosyası "son sürüm" bağlantısından (API değil)', () => {
    expect(VERSION_JSON_URL).toBe(
      'https://github.com/ramazannsavrann-jpg/savran-arazi-takip/releases/latest/download/version.json',
    );
  });
  it('yeni sürüm varsa önerir', () => {
    expect(findUpdate(v(), 5)).toEqual({
      versionCode: 7,
      versionName: '1.0.0',
      apkUrl: url,
      sizeBytes: 64_000_000,
    });
  });
  it('aynı/eski sürümde, bilinmeyen telefonda, bozuk dosyada önermez', () => {
    expect(findUpdate(v(), 7)).toBeNull();
    expect(findUpdate(v(), 9)).toBeNull();
    expect(findUpdate(v(), null)).toBeNull();
    expect(findUpdate(v({ versionCode: '8' }), 1)).toBeNull();
    expect(findUpdate(v({ versionCode: 7.5 }), 1)).toBeNull();
    expect(findUpdate(null, 1)).toBeNull();
    expect(findUpdate('bozuk', 1)).toBeNull();
  });
  it('yalnız bu reponun APK bağlantısı kabul edilir', () => {
    expect(findUpdate(v({ apkUrl: 'https://kotu.example/savran-arazi-takip.apk' }), 1)).toBeNull();
    expect(
      findUpdate(
        v({ apkUrl: 'https://github.com/baskasi/repo/releases/download/x/savran-arazi-takip.apk' }),
        1,
      ),
    ).toBeNull();
    expect(findUpdate(v({ apkUrl: url.replace('savran-arazi-takip.apk', 'baska.apk') }), 1)).toBeNull();
  });
  it('boyut', () => {
    expect(formatMegabytes(105_916_342)).toBe('106 MB');
    expect(formatMegabytes(300_000)).toBe('1 MB');
    expect(formatMegabytes(null)).toBeNull();
  });
});
