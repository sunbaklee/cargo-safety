// Web Bluetooth link to an HM-10 style BLE UART module.
// FFE0/FFE1 are common candidates only; confirm against the real module.

export const BLE_SERVICE = 0xffe0;
export const BLE_CHAR = 0xffe1;
const CHUNK = 20;
const MAX_LINE = 256;

export function bleSupported() {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function createBleTransport({ onMessage, onDisconnect }) {
  let device = null;
  let ch = null;
  let buf = '';
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();

  function handle(e) {
    buf += decoder.decode(e.target.value);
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
    kind: 'ble',
    async connect() {
      if (!bleSupported()) throw new Error('이 브라우저는 블루투스 연결을 지원하지 않습니다. Android Chrome에서 열어 주세요.');
      device = await navigator.bluetooth.requestDevice({ filters: [{ services: [BLE_SERVICE] }] });
      device.addEventListener('gattserverdisconnected', () => onDisconnect?.());
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(BLE_SERVICE);
      ch = await service.getCharacteristic(BLE_CHAR);
      ch.addEventListener('characteristicvaluechanged', handle);
      await ch.startNotifications();
    },
    async send(obj) {
      if (!ch) return;
      const bytes = encoder.encode(JSON.stringify(obj) + '\n');
      for (let i = 0; i < bytes.length; i += CHUNK) {
        await ch.writeValueWithoutResponse(bytes.slice(i, i + CHUNK));
      }
    },
    disconnect() {
      ch = null;
      buf = '';
      if (device?.gatt?.connected) device.gatt.disconnect();
    },
  };
}
