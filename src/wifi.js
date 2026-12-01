// ESP32 Wi-Fi gateway transport (WSS). Placeholder until the gateway is decided.

export function createWifiTransport() {
  return {
    kind: 'wifi',
    async connect() {
      throw new Error('이 브라우저는 블루투스 연결을 지원하지 않습니다. 아이폰은 Bluefy 앱, 갤럭시는 Chrome에서 열어 주세요.');
    },
    async send() {},
    disconnect() {},
  };
}
