// Phone GPS speed via the Geolocation API. Coordinates are never stored.
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

const STALE_MS = 3000;

function haversineM(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function gpsSupported() {
  return 'geolocation' in navigator;
}

/**
 * Starts watching speed. onUpdate receives { speedKmh: number|null, at: ms }.
 * onError receives a Korean reason string. Returns a stop function.
 */
export function watchSpeed(onUpdate, onError) {
  let prev = null;
  const onPosition = ({ coords, timestamp }) => {
    let speedKmh = null;
    if (typeof coords.speed === 'number' && Number.isFinite(coords.speed)) {
      speedKmh = coords.speed * 3.6;
    } else if (prev) {
      // Fallback: derive from two fixes when the device gives no speed.
      const dt = (timestamp - prev.timestamp) / 1000;
      if (dt > 0.5) speedKmh = (haversineM(prev.coords, coords) / dt) * 3.6;
    }
    // Keep only the last fix in memory to derive speed; nothing is persisted.
    prev = { coords: { latitude: coords.latitude, longitude: coords.longitude }, timestamp };
    onUpdate({ speedKmh: speedKmh === null ? null : Math.max(0, speedKmh), at: Date.now() });
  };
  const options = { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 };

  if (Capacitor.isNativePlatform()) {
    let watchId = null;
    let stopped = false;
    (async () => {
      try {
        const perm = await Geolocation.requestPermissions({ permissions: ['location'] });
        if (perm.location !== 'granted') {
          onError('위치 권한이 거부되었습니다. 설정에서 허용해 주세요.');
          return;
        }
        const id = await Geolocation.watchPosition(options, (pos, err) => {
          if (err) onError('GPS 신호를 받을 수 없습니다.');
          else if (pos) onPosition(pos);
        });
        if (stopped) Geolocation.clearWatch({ id });
        else watchId = id;
      } catch {
        onError('GPS를 켤 수 없습니다. 위치 서비스가 켜져 있는지 확인해 주세요.');
      }
    })();
    return () => {
      stopped = true;
      if (watchId) Geolocation.clearWatch({ id: watchId });
    };
  }

  if (!gpsSupported()) {
    onError('이 브라우저는 위치 기능을 지원하지 않습니다.');
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    onPosition,
    (err) => {
      const reasons = {
        1: '위치 권한이 거부되었습니다. 브라우저 설정에서 허용해 주세요.',
        2: 'GPS 신호를 받을 수 없습니다.',
        3: 'GPS 응답이 늦어지고 있습니다.',
      };
      onError(reasons[err.code] ?? 'GPS 오류가 발생했습니다.');
    },
    options,
  );
  return () => navigator.geolocation.clearWatch(id);
}

export function isStale(at, now = Date.now()) {
  return !at || now - at > STALE_MS;
}
