import { Capacitor } from '@capacitor/core';
import { bleSupported, createBleTransport } from './ble.js';
import { createNativeBleTransport } from './ble-native.js';
import { createWifiTransport } from './wifi.js';

/**
 * App build: native BLE. Browser: Web Bluetooth where supported
 * (Android Chrome, Bluefy on iPhone), otherwise the Wi-Fi gateway.
 */
export function createTransport(handlers) {
  if (Capacitor.isNativePlatform()) return createNativeBleTransport(handlers);
  return bleSupported() ? createBleTransport(handlers) : createWifiTransport(handlers);
}
