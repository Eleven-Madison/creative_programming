#include <SPI.h>
#include <GxEPD2_BW.h>
#include <BLEDevice.h>
#include <atomic>

// Confirm these two levels against the seller's sample before testing on the watch.
constexpr int MOTOR_ON = HIGH;
constexpr int BUTTON_DOWN = LOW;
constexpr int MOTOR = 17;
constexpr int CONFIRM = 7;
constexpr char SERVICE[] = "f2371001-a829-4957-a138-08b177780212";
constexpr char COMMAND[] = "f2371002-a829-4957-a138-08b177780212";
constexpr uint32_t TIMEOUT_MS = 8500;
GxEPD2_BW<GxEPD2_154_D67, 200> display(GxEPD2_154_D67(33, 34, 35, 36));

enum Cue : uint8_t { Idle, Straight, Left, Right, Around, Arrival, Hazard, OffRoute, Interrupted };
constexpr uint8_t KEEPALIVE = 'K';
constexpr uint8_t TEST = 'T';
std::atomic<bool> connected{false};
std::atomic<bool> disconnected{false};
struct Packet { uint8_t command, cue, buzz; };
QueueHandle_t mailbox;
Cue current = Idle;
bool navigating = false;
uint32_t lastUpdate = 0;
const uint16_t left[] = {420};
const uint16_t right[] = {130, 150, 130};
const uint16_t alert[] = {150};
const uint16_t interrupted[] = {420, 180, 420};
const uint16_t trial[] = {420, 950, 130, 150, 130};
const uint16_t* pattern = nullptr;
size_t phase = 0, count = 0;
uint32_t changed = 0;

void stopMotor() {
  count = 0;
  digitalWrite(MOTOR, !MOTOR_ON);
}

void startMotor(const uint16_t* durations, size_t length) {
  pattern = durations;
  count = length;
  phase = 0;
  changed = millis();
  digitalWrite(MOTOR, MOTOR_ON);
}

void updateMotor() {
  if (!count || millis() - changed < pattern[phase]) return;
  if (++phase == count) {
    stopMotor();
    return;
  }
  changed = millis();
  digitalWrite(MOTOR, phase % 2 == 0 ? MOTOR_ON : !MOTOR_ON);
}

void draw(Cue cue) {
  static const char* labels[] = {"READY", "CONTINUE", "LEFT", "RIGHT", "U-TURN",
    "ARRIVED", "ROUTE ALERT", "OFF ROUTE", "NAV PAUSED"};
  display.setPartialWindow(0, 0, 200, 200);
  display.firstPage();
  do {
    display.fillScreen(GxEPD_WHITE);
    display.setTextColor(GxEPD_BLACK);
    display.setTextSize(2);
    display.setCursor((200 - strlen(labels[cue]) * 12) / 2, 146);
    display.print(labels[cue]);
    if (cue == Left || cue == Right) {
      display.fillRect(45, 70, 110, 22, GxEPD_BLACK);
      if (cue == Left) display.fillTriangle(26, 81, 80, 36, 80, 126, GxEPD_BLACK);
      else display.fillTriangle(174, 81, 120, 36, 120, 126, GxEPD_BLACK);
    }
  } while (display.nextPage());
}

void vibrate(Cue cue) {
  if (cue == Left) startMotor(left, 1);
  else if (cue == Right) startMotor(right, 3);
  else if (cue == Interrupted) startMotor(interrupted, 3);
  else if (cue >= Around) startMotor(alert, 1);
}

void apply(Cue cue, bool buzz) {
  // Display refresh can block. Finish it before energizing the motor.
  if (cue != current) {
    stopMotor();
    current = cue;
    draw(cue);
  }
  if (buzz) vibrate(cue);
}

class ServerEvents : public BLEServerCallbacks {
  void onConnect(BLEServer*) override { connected = true; }
  void onDisconnect(BLEServer*) override { connected = false; disconnected = true; }
};

class CommandEvents : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* characteristic) override {
    auto value = characteristic->getValue();
    if (value.length() != 3 || !connected) return;
    Packet packet{static_cast<uint8_t>(value[0]), static_cast<uint8_t>(value[1]),
      static_cast<uint8_t>(value[2])};
    if (packet.command == 'N' && packet.cue <= Interrupted && packet.buzz <= 1)
      xQueueSend(mailbox, &packet, 0);
    else if (packet.command == KEEPALIVE || packet.command == TEST)
      xQueueSend(mailbox, &packet, 0);
  }
};

void setup() {
  Serial.begin(115200);
  digitalWrite(MOTOR, !MOTOR_ON);
  pinMode(MOTOR, OUTPUT);
  stopMotor();
  pinMode(CONFIRM, INPUT_PULLUP);
  SPI.begin(47, -1, 48, 33);
  display.init(0);

  mailbox = xQueueCreate(12, sizeof(Packet));
  BLEDevice::init("CampusWatch");
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new ServerEvents());
  BLEService* service = server->createService(SERVICE);
  service->createCharacteristic(COMMAND, BLECharacteristic::PROPERTY_WRITE)
    ->setCallbacks(new CommandEvents());
  service->start();
  BLEAdvertising* advertising = BLEDevice::getAdvertising();
  BLEAdvertisementData advertisement;
  advertisement.setFlags(0x06);
  advertisement.setCompleteServices(BLEUUID(SERVICE));
  advertising->setAdvertisementData(advertisement);
  BLEAdvertisementData scanResponse;
  scanResponse.setName("CampusWatch");
  advertising->setScanResponseData(scanResponse);
  advertising->setScanResponse(true);
  BLEDevice::startAdvertising();
  draw(Idle);
  Serial.println("CampusWatch ready");
}

void loop() {
  if (disconnected.exchange(false)) {
    xQueueReset(mailbox);
    stopMotor();
    if (navigating) apply(Interrupted, current != Interrupted);
    else apply(Idle, false);
    navigating = false;
    BLEDevice::startAdvertising();
  }
  updateMotor();
  Packet packet;
  if (connected && xQueueReceive(mailbox, &packet, 0) == pdTRUE) {
    lastUpdate = millis();
    if (packet.command == TEST && !navigating) startMotor(trial, 5);
    if (packet.command == 'N') {
      navigating = packet.cue != Idle && packet.cue != Arrival;
      apply(static_cast<Cue>(packet.cue), packet.buzz);
    }
  }
  if (navigating && millis() - lastUpdate > TIMEOUT_MS) {
    navigating = false;
    apply(Interrupted, current != Interrupted);
  }
  static bool raw = false, stable = false;
  static uint32_t buttonChanged = 0;
  const bool pressed = digitalRead(CONFIRM) == BUTTON_DOWN;
  if (pressed != raw) {
    raw = pressed;
    buttonChanged = millis();
  }
  if (raw != stable && millis() - buttonChanged >= 35) {
    stable = raw;
    if (stable && current != Idle) vibrate(current);
  }
  delay(5);
}
