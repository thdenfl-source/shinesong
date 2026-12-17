// ================================================================
//  FCP 패널 (노브 10개 + 버튼 6개) → 시뮬레이터 FCP SIMPLE (Web Serial)
//  보드: Arduino Mega 2560   통신 속도: 9600
//
//  보내는 메시지
//    ENC,이름,+n / -n   노브를 돌린 칸 수 (시계 +, 반시계 -)
//    PUSH,이름,1 / 0    노브 누름 / 뗌
//    BTN,이름,1 / 0     버튼 누름 / 뗌
//  받는 메시지
//    LED,핀,1 / 0       LED 켜기 / 끄기 (4~12번 핀)
// ================================================================

// ---------- 노브(로터리 엔코더) 설정 ----------
struct Knob {
  const char* name;
  uint8_t pinA, pinB, pinSW;
  uint8_t prevAB;
  int8_t steps;
  int pending;
  bool swState;
  unsigned long swTime;
};

//  이름      A   B   누름
Knob knobs[] = {
  {"IAS",   22, 23, 42},
  {"HDG",   24, 25, 43},
  {"VS",    26, 27, 44},
  {"ALTA",  28, 29, 45},
  {"CRHT",  30, 31, 46},
  {"HHT",   32, 33, 47},   // CR.HT 아래 H.HT 노브
  {"BARO",  34, 35, 48},
  {"UPLIM", 36, 37, 49},
  {"CRS",   38, 39, 50},
  {"DH",    40, 41, 51},
};
// ※ 노브 하나만 방향이 반대면 그 노브의 A, B 숫자만 서로 바꾸세요. 예: {"HDG", 25, 24, 43}

// 회전 방향 (모든 노브에 적용): 1 = 그대로, -1 = 반대로
const int DIRECTION = -1;

// ---------- 버튼 설정 (나중에 연결) ----------
struct Button {
  const char* name;
  uint8_t pin;
  bool state;
  unsigned long time;
};

Button buttons[] = {
  {"ALT",   A0},   // 위 줄 ALT
  {"B1",    A1},   // 아래 줄 ① FLY/PAUSE
  {"NAVD",  A2},   // 아래 줄 ② NAVD CPL
  {"B2",    A3},   // 아래 줄 ③ G/A (복행)
  {"TDOWN", A4},   // 아래 줄 ④ T-DOWN
  {"TDH",   A5},   // 아래 줄 ⑤ T.D.HOV
};

const int NUM_KNOBS   = sizeof(knobs) / sizeof(knobs[0]);
const int NUM_BUTTONS = sizeof(buttons) / sizeof(buttons[0]);

// 이전 상태 + 현재 상태로 회전 방향을 판단하는 표 (+1, -1, 0=무시)
const int8_t DIR_TABLE[16] = { 0,-1, 1, 0,
                               1, 0, 0,-1,
                              -1, 0, 0, 1,
                               0, 1,-1, 0 };

unsigned long lastSend = 0;
String rx = "";

// ---------- 메시지 보내기 ----------
void sendMsg(const char* type, const char* name, int value) {
  Serial.print(type); Serial.print(',');
  Serial.print(name); Serial.print(',');
  Serial.println(value);
}

// ---------- 떨림 방지: 바뀐 상태가 15ms 동안 유지되면 '진짜 변화' ----------
bool debounce(uint8_t pin, bool &state, unsigned long &t) {
  bool reading = digitalRead(pin);
  if (reading == state) { t = millis(); return false; }
  if (millis() - t >= 15) { state = reading; return true; }
  return false;
}

// ---------- 웹앱에서 온 명령 처리 (예: "LED,5,1") ----------
void handleCommand(String cmd) {
  if (cmd.startsWith("LED,")) {
    int comma = cmd.indexOf(',', 4);
    int pin = cmd.substring(4, comma).toInt();
    int on  = cmd.substring(comma + 1).toInt();
    if (pin >= 4 && pin <= 12) {           // LED용으로 정한 핀만 허용
      pinMode(pin, OUTPUT);
      digitalWrite(pin, on ? HIGH : LOW);
    }
  }
}

// ================================================================
void setup() {
  Serial.begin(9600);

  for (int i = 0; i < NUM_KNOBS; i++) {
    Knob &k = knobs[i];
    pinMode(k.pinA,  INPUT_PULLUP);
    pinMode(k.pinB,  INPUT_PULLUP);
    pinMode(k.pinSW, INPUT_PULLUP);
    k.prevAB  = (digitalRead(k.pinA) << 1) | digitalRead(k.pinB);
    k.steps   = 0;
    k.pending = 0;
    k.swState = digitalRead(k.pinSW);
    k.swTime  = millis();
  }

  for (int i = 0; i < NUM_BUTTONS; i++) {
    Button &b = buttons[i];
    pinMode(b.pin, INPUT_PULLUP);
    b.state = digitalRead(b.pin);
    b.time  = millis();
  }

  Serial.println("READY");
}

// ================================================================
void loop() {
  // ① 노브 회전: 쉬지 않고 계속 확인 (loop 안에 delay 넣지 않기!)
  for (int i = 0; i < NUM_KNOBS; i++) {
    Knob &k = knobs[i];
    uint8_t ab = (digitalRead(k.pinA) << 1) | digitalRead(k.pinB);
    if (ab != k.prevAB) {
      k.steps += DIR_TABLE[(k.prevAB << 2) | ab];
      k.prevAB = ab;
      if (ab == 3) {                       // 딸깍 멈추는 자리에 도착하면 판정
        if (k.steps >= 2)       k.pending += DIRECTION;
        else if (k.steps <= -2) k.pending -= DIRECTION;
        k.steps = 0;                       // 매 칸마다 다시 맞춰서 오차가 쌓이지 않음
      }
    }
  }

  // ② 노브 누르기
  for (int i = 0; i < NUM_KNOBS; i++) {
    Knob &k = knobs[i];
    if (debounce(k.pinSW, k.swState, k.swTime))
      sendMsg("PUSH", k.name, k.swState == LOW ? 1 : 0);
  }

  // ③ 버튼
  for (int i = 0; i < NUM_BUTTONS; i++) {
    Button &b = buttons[i];
    if (debounce(b.pin, b.state, b.time))
      sendMsg("BTN", b.name, b.state == LOW ? 1 : 0);
  }

  // ④ 돌린 칸 수를 모아서 0.05초마다 전송
  if (millis() - lastSend >= 50) {
    lastSend = millis();
    for (int i = 0; i < NUM_KNOBS; i++) {
      Knob &k = knobs[i];
      if (k.pending != 0) {
        Serial.print("ENC,"); Serial.print(k.name); Serial.print(',');
        if (k.pending > 0) Serial.print('+');
        Serial.println(k.pending);
        k.pending = 0;
      }
    }
  }

  // ⑤ 웹앱에서 온 명령 받기
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n') { handleCommand(rx); rx = ""; }
    else if (c != '\r' && rx.length() < 30) rx += c;
  }
}
