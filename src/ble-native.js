// Native BLE (Android/iOS app build) via @capacitor-community/bluetooth-le.
// Same line protocol as ble.js; FFE0/FFE1 are candidates only.
import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';

const SERVICE = numberToUUID(0xffe0);
const CHAR = numberToUUID(0xffe1);
const CHUNK = 20;
const MAX_LINE = 256;

export function createNativeBleTransport({ onMessage, onDisconnect }) {
  let deviceId = null;
  let buf = '';
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  function handle(view) {
    buf += decoder.decode(view);
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      try {
        onMessage(JSON.parse(line));
      } catch {
        // Malformed line: drop it.
      }
    }
    if (buf.length > MAX_LINE) buf = '';
  }

  return {
    kind: 'ble-native',
    async connect() {
      // Location permission is requested anyway for GPS, so BLE scanning uses the default flags.
      await BleClient.initialize();
      const device = await BleClient.requestDevice({ services: [SERVICE] });
      deviceId = device.deviceId;
      await BleClient.connect(deviceId, () => {
        deviceId = null;
        onDisconnect?.();
      });
      await BleClient.startNotifications(deviceId, SERVICE, CHAR, handle);
    },
    async send(obj) {
      if (!deviceId) return;
      const bytes = encoder.encode(JSON.stringify(obj) + '\n');
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const part = bytes.slice(i, i + CHUNK);
        await BleClient.writeWithoutResponse(deviceId, SERVICE, CHAR, new DataView(part.buffer));
      }
    },
    disconnect() {
      const id = deviceId;
      deviceId = null;
      buf = '';
      if (id) BleClient.disconnect(id).catch(() => {});
    },
  };
}
