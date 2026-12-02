#include <Wire.h>
#include <SoftwareSerial.h>
#include <math.h>
#include <string.h>
#include <stdlib.h>
#include <EEPROM.h>

// =================================
// 1. 핀 설정
// =================================

#define MPU 0x68

#define BT_RX 10
#define BT_TX 11

SoftwareSerial BT(BT_RX, BT_TX);

#define GREEN_LED 3
#define YELLOW_LED 4
#define RED_LED 5
#define BUZZER 6

// =================================
// 2. 기본 설정
// =================================

const unsigned long SENSOR_INTERVAL = 100;

// 전송 주기. SoftwareSerial은 보내는 동안 받지 못하므로
// 200ms마다 보내면 앱이 보낸 입력이 대부분 깨진다. 500ms로 늘린다.
const unsigned long SEND_INTERVAL = 500;

// 입력을 받는 중이면 전송을 미루되, 이 시간이 지나면 그래도 보낸다.
const unsigned long SEND_MAX_DELAY = 1500;

// 이 시간 동안 앱 입력이 한 번도 오지 않으면 통신이 끊긴 것으로 본다.
// 그 전까지는 마지막으로 받은 무게·속도로 계속 계산한다.
const unsigned long INPUT_TIMEOUT = 10000;

// 기울기 단독 판정 기준(통신 끊김 시)
const float TILT_ONLY_CAUTION = 5.0;
const float TILT_ONLY_DANGER = 10.0;

// 강제 위험 기울기
const float FORCED_TILT = 20.0;

// 앱이 보내는 값. 아직 받지 못했으면 has* 가 false다.
float loadKg = 0;
float capacityKg = 500.0;
float speedKmh = 0;
bool hasLoad = false;
bool hasSpeed = false;

// 단계별 부저 패턴(앱 설정에서 받음): 0=끔, 1=계속 울림, 그 외=켜고 끄는 간격(ms)
unsigned int buzzCautionMs = 700;
unsigned int buzzDangerMs = 200;

bool sensorValid = false;

float roll = 0;
float pitch = 0;

// 영점: 영점 조절 시점의 기울기. 이후 기울기는 이 값을 뺀 값이다.
// 전원을 꺼도 유지되도록 EEPROM에 저장한다.
float rollOffset = 0;
float pitchOffset = 0;
const int EEPROM_ADDR = 0;
const uint16_t EEPROM_MAGIC = 0xC5A1;

struct ZeroData {
  uint16_t magic;
  float roll;
  float pitch;
};
float tiltDeg = 0;
int risk = -1;              // -1이면 미확정(null로 전송)

// "normal" / "caution" / "danger" / "" (미확정)
const char* level = "";
// "live" / "tilt_only" / "error"
const char* mode = "live";

unsigned long lastSensorTime = 0;
unsigned long lastSendTime = 0;
unsigned long lastPrintTime = 0;
unsigned long lastInputTime = 0;
unsigned long lastBuzzerTime = 0;
unsigned long lastBlinkTime = 0;

bool buzzerState = false;
bool blinkState = false;

unsigned int seq = 0;

// 앱 메시지는 최대 약 160바이트. String 대신 고정 버퍼로 받아 메모리 조각화를 막는다.
char rxBuf[200];
byte rxLen = 0;

// =================================
// 3. MPU6050 데이터 읽기
// =================================

bool readMPU(int16_t &ax, int16_t &ay, int16_t &az) {

  Wire.beginTransmission(MPU);
  Wire.write(0x3B);

  if (Wire.endTransmission(false) != 0) {
    return false;
  }

  uint8_t count = Wire.requestFrom(MPU, 6, true);

  if (count != 6) {
    while (Wire.available()) {
      Wire.read();
    }
    return false;
  }

  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();

  return true;
}

// =================================
// 4. XZ / YZ 평면 기울기 계산
// =================================

void calculateTilt() {

  int16_t ax, ay, az;

  if (!readMPU(ax, ay, az)) {
    sensorValid = false;
    return;
  }

  sensorValid = true;

  float accelX = ax / 16384.0;
  float accelY = ay / 16384.0;
  float accelZ = az / 16384.0;

  // XZ 평면 기울기(영점 보정)
  roll = wrapAngle(atan2(accelX, accelZ) * 180.0 / PI - rollOffset);

  // YZ 평면 기울기(영점 보정)
  pitch = wrapAngle(atan2(accelY, accelZ) * 180.0 / PI - pitchOffset);

  // 두 평면 중 더 큰 기울기 사용
  tiltDeg = max(fabs(roll), fabs(pitch));
}

// 각도를 -180 ~ 180 범위로 맞춘다.
float wrapAngle(float a) {
  while (a > 180.0) a -= 360.0;
  while (a < -180.0) a += 360.0;
  return a;
}

void loadZero() {
  ZeroData z;
  EEPROM.get(EEPROM_ADDR, z);
  if (z.magic == EEPROM_MAGIC && !isnan(z.roll) && !isnan(z.pitch)) {
    rollOffset = z.roll;
    pitchOffset = z.pitch;
  }
}

// 지금 자세를 0°로 저장한다. 잡음을 줄이려고 16번 읽어 평균을 낸다.
bool setZero() {
  float sumRoll = 0, sumPitch = 0;
  int n = 0;

  for (int i = 0; i < 16; i++) {
    int16_t ax, ay, az;
    if (!readMPU(ax, ay, az)) continue;
    sumRoll += atan2(ax / 16384.0, az / 16384.0) * 180.0 / PI;
    sumPitch += atan2(ay / 16384.0, az / 16384.0) * 180.0 / PI;
    n++;
  }

  if (n < 8) return false;

  rollOffset = sumRoll / n;
  pitchOffset = sumPitch / n;

  ZeroData z = { EEPROM_MAGIC, rollOffset, pitchOffset };
  EEPROM.put(EEPROM_ADDR, z);   // 값이 바뀐 바이트만 기록된다
  return true;
}

// =================================
// 5. 위험도 계산
// =================================

// 단계: 0=normal, 1=caution, 2=danger. -1은 이전 단계 없음.
const char* const LEVEL_NAMES[] = { "normal", "caution", "danger" };
// 단계 기준 점수(앱 설정에서 받음)
int thresholdCaution = 40;
int thresholdDanger = 70;
const int HYSTERESIS = 3;
int prevRank = -1;

int rawRank(int score) {
  if (score >= thresholdDanger) return 2;
  if (score >= thresholdCaution) return 1;
  return 0;
}

// 앱의 levelWithHysteresis()와 같다.
// 단계가 내려갈 때는 현재 단계 경계보다 3점 더 내려가야 바뀐다.
int rankWithHysteresis(int score, int prev) {
  int next = rawRank(score);
  if (prev < 0 || next >= prev) return next;
  int boundary = prev == 2 ? thresholdDanger : thresholdCaution;
  if (score > boundary - 1 - HYSTERESIS) return prev;
  return next;
}

bool inputFresh() {
  return hasLoad && hasSpeed && millis() - lastInputTime < INPUT_TIMEOUT;
}

void calculateRisk() {

  // 센서 고장: 종합·기울기 모두 미확정
  if (!sensorValid) {
    mode = "error";
    risk = -1;
    level = "";
    prevRank = -1;
    return;
  }

  // 앱 입력이 없거나 끊김: 기울기만으로 판정
  if (!inputFresh()) {
    mode = "tilt_only";
    risk = -1;
    prevRank = -1;
    if (tiltDeg >= TILT_ONLY_DANGER) level = "danger";
    else if (tiltDeg >= TILT_ONLY_CAUTION) level = "caution";
    else level = "normal";
    return;
  }

  mode = "live";

  // 앱(src/risk.js)과 같은 공식: 무게 40%, 속도 40%(제곱), 기울기 20%
  float L = constrain(loadKg / capacityKg, 0.0, 1.0);
  float V = constrain(speedKmh / 100.0, 0.0, 1.0);
  float T = constrain(tiltDeg / 20.0, 0.0, 1.0);

  risk = (int)round(100.0 * (0.4 * L + 0.4 * V * V + 0.2 * T));

  prevRank = rankWithHysteresis(risk, prevRank);
  level = LEVEL_NAMES[prevRank];

  // 강제 위험: 기울기 20° 이상 또는 기준 적재량 초과
  // (앱과 같이 히스테리시스 상태에는 반영하지 않는다)
  if (tiltDeg >= FORCED_TILT || loadKg > capacityKg) {
    level = "danger";
  }
}

// =================================
// 6. LED 제어
// =================================

void updateWarning() {

  unsigned long now = millis();

  if (now - lastBlinkTime >= 400) {
    lastBlinkTime = now;
    blinkState = !blinkState;
  }

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(YELLOW_LED, LOW);
  digitalWrite(RED_LED, LOW);

  // 센서 오류: 노랑 점멸
  if (strcmp(mode, "error") == 0) {
    digitalWrite(YELLOW_LED, blinkState);
    return;
  }

  // 기울기 단독 판정: 위험이면 빨강, 그 외에는 노랑 점멸(초록으로 오인하지 않게)
  if (strcmp(mode, "tilt_only") == 0) {
    if (strcmp(level, "danger") == 0) digitalWrite(RED_LED, HIGH);
    else digitalWrite(YELLOW_LED, blinkState);
    return;
  }

  if (strcmp(level, "normal") == 0) {
    digitalWrite(GREEN_LED, HIGH);
  }
  else if (strcmp(level, "caution") == 0) {
    digitalWrite(YELLOW_LED, HIGH);
  }
  else if (strcmp(level, "danger") == 0) {
    digitalWrite(RED_LED, HIGH);
  }
}

// =================================
// 7. 부저 제어
// =================================

void updateBuzzer() {

  unsigned long now = millis();

  // 앱 입력으로 계산 중일 때만 울린다(입력 없음·센서 오류에서는 끔).
  unsigned int interval = 0;

  if (strcmp(mode, "live") == 0) {
    if (strcmp(level, "danger") == 0) interval = buzzDangerMs;
    else if (strcmp(level, "caution") == 0) interval = buzzCautionMs;
  }

  if (interval == 0) {
    buzzerState = false;
    digitalWrite(BUZZER, LOW);
    return;
  }

  if (interval == 1) {
    buzzerState = true;
    digitalWrite(BUZZER, HIGH);
    return;
  }

  if (now - lastBuzzerTime >= interval) {
    lastBuzzerTime = now;
    buzzerState = !buzzerState;
    digitalWrite(BUZZER, buzzerState);
  }
}

// =================================
// 8. 블루투스 숫자 데이터 추출
// =================================

// "key": 뒤의 숫자를 읽는다. 키가 없거나 값이 null이면 false.
bool readNumber(const char* line, const char* key, float &out) {

  const char* p = strstr(line, key);

  if (!p) return false;

  p = strchr(p + strlen(key), ':');

  if (!p) return false;

  p++;

  while (*p == ' ') p++;

  if (strncmp(p, "null", 4) == 0) return false;

  char* end;
  float v = strtod(p, &end);

  if (end == p) return false;

  out = v;
  return true;
}

// =================================
// 9. 블루투스 데이터 처리
// =================================

void processLine(const char* line) {

  // 영점 조절 명령: 결과를 바로 알려 준다.
  if (strstr(line, "\"type\":\"zero\"")) {
    bool ok = setZero();
    BT.print(F("{\"type\":\"zeroed\",\"ok\":"));
    BT.print(ok ? F("true") : F("false"));
    BT.print(F("}\n"));
    calculateTilt();
    calculateRisk();
    return;
  }

  // 앱이 보내는 input 메시지만 처리
  if (!strstr(line, "\"type\":\"input\"")) return;

  float v;
  bool got = false;

  if (readNumber(line, "\"loadKg\"", v) && v >= 0) {
    loadKg = v;
    hasLoad = true;
    got = true;
  }

  if (readNumber(line, "\"capacityKg\"", v) && v > 0) {
    capacityKg = v;
    got = true;
  }

  // 속도는 speedValid가 true이고 값이 있을 때만 갱신.
  // 앱에 속도가 잠시 없더라도 마지막으로 받은 속도를 계속 쓴다.
  bool speedValid = strstr(line, "\"speedValid\":true") != NULL;

  if (speedValid && readNumber(line, "\"speedKmh\"", v) && v >= 0) {
    speedKmh = v;
    hasSpeed = true;
    got = true;
  }

  // 부저 설정: 0(끔), 1(계속), 50~5000ms(간격)만 받는다.
  if (readNumber(line, "\"buzzCaution\"", v) && (v == 0 || v == 1 || (v >= 50 && v <= 5000))) {
    buzzCautionMs = (unsigned int)v;
  }

  if (readNumber(line, "\"buzzDanger\"", v) && (v == 0 || v == 1 || (v >= 50 && v <= 5000))) {
    buzzDangerMs = (unsigned int)v;
  }

  // 단계 기준: 1 <= 주의 < 위험 <= 100 인 정수일 때만 받는다.
  float c, d;
  if (readNumber(line, "\"cautionAt\"", c) && readNumber(line, "\"dangerAt\"", d)
      && c == (int)c && d == (int)d && c >= 1 && c < d && d <= 100) {
    if ((int)c != thresholdCaution || (int)d != thresholdDanger) prevRank = -1;
    thresholdCaution = (int)c;
    thresholdDanger = (int)d;
  }

  if (got) {
    lastInputTime = millis();
  }

  // 데이터 수신 직후 위험도 재계산
  calculateRisk();
  updateWarning();
}

// =================================
// 10. 블루투스 데이터 수신
// =================================

void receiveBluetoothData() {

  while (BT.available()) {

    char c = BT.read();

    if (c == '\n') {
      rxBuf[rxLen] = '\0';
      if (rxLen > 0) processLine(rxBuf);
      rxLen = 0;
    }
    else if (c == '\r') {
      // 무시
    }
    else if (rxLen < sizeof(rxBuf) - 1) {
      rxBuf[rxLen++] = c;
    }
    else {
      // 너무 긴 줄은 버린다
      rxLen = 0;
    }
  }
}

// =================================
// 11. 블루투스 데이터 전송
// =================================

// 전송 중에는 수신이 막히므로 메시지를 짧게 유지한다(약 110바이트).
void sendTelemetry() {

  BT.print(F("{\"type\":\"telemetry\",\"seq\":"));
  BT.print(seq++);

  BT.print(F(",\"tiltDeg\":"));
  if (sensorValid) BT.print(tiltDeg, 1);
  else BT.print(F("null"));

  BT.print(F(",\"risk\":"));
  if (risk >= 0) BT.print(risk);
  else BT.print(F("null"));

  BT.print(F(",\"level\":"));
  if (level[0]) {
    BT.print('"');
    BT.print(level);
    BT.print('"');
  }
  else {
    BT.print(F("null"));
  }

  BT.print(F(",\"mode\":\""));
  BT.print(mode);

  BT.print(F("\",\"inputValid\":"));
  BT.print(inputFresh() ? F("true") : F("false"));

  BT.print(F("}\n"));
}

// =================================
// 12. 초기 설정
// =================================

void setup() {

  Serial.begin(9600);
  BT.begin(9600);

  Wire.begin();
  Wire.setClock(50000);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(YELLOW_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(YELLOW_LED, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(BUZZER, LOW);

  // MPU6050 깨우기
  Wire.beginTransmission(MPU);
  Wire.write(0x6B);
  Wire.write(0x00);

  if (Wire.endTransmission() != 0) {
    Serial.println(F("MPU6050 Connection Error"));
    sensorValid = false;
  }
  else {
    Serial.println(F("MPU6050 Connected"));
  }

  loadZero();
}

// =================================
// 13. 메인 반복문
// =================================

void loop() {

  unsigned long now = millis();

  // 블루투스 데이터 수신(자주 호출해야 글자가 유실되지 않는다)
  receiveBluetoothData();

  // 100ms마다 센서 측정 및 위험도 재계산
  if (now - lastSensorTime >= SENSOR_INTERVAL) {
    lastSensorTime = now;
    calculateTilt();
    calculateRisk();
  }

  updateWarning();
  updateBuzzer();

  // 전송: 앱 메시지를 받는 도중이면 미룬다. 단, 너무 오래 밀리면 그래도 보낸다.
  unsigned long sinceSend = now - lastSendTime;
  bool receiving = rxLen > 0 || BT.available();

  if ((sinceSend >= SEND_INTERVAL && !receiving) || sinceSend >= SEND_MAX_DELAY) {
    lastSendTime = now;
    sendTelemetry();
  }

  // 시리얼 모니터 출력
  if (now - lastPrintTime >= 500) {

    lastPrintTime = now;

    Serial.print(F("Tilt: "));
    Serial.print(tiltDeg, 1);

    Serial.print(F(" | Load: "));
    Serial.print(loadKg, 0);
    Serial.print('/');
    Serial.print(capacityKg, 0);

    Serial.print(F(" | Speed: "));
    Serial.print(speedKmh, 1);

    Serial.print(F(" | Risk: "));
    Serial.print(risk);

    Serial.print(F(" | Level: "));
    Serial.print(level[0] ? level : "-");

    Serial.print(F(" | Mode: "));
    Serial.print(mode);

    Serial.print(F(" | Input: "));
    Serial.println(inputFresh() ? F("OK") : F("NONE"));
  }
}
