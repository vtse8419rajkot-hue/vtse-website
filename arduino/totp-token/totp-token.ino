/*
 * VTSE Admin TOTP Hardware Token — Arduino Uno
 * Generates 6-digit TOTP code every 30 seconds.
 * Uses DS3231 RTC for accurate timekeeping.
 * Displays on 16x2 I2C LCD.
 *
 * WIRING:
 *   DS3231 RTC:  SDA→A4, SCL→A5, VCC→5V, GND→GND
 *   16x2 LCD:     SDA→A4, SCL→A5, VCC→5V, GND→GND (shared)
 *   Push Button:  D2, GND
 *   Green LED:    D7 + 220Ω → GND
 *   Red LED:      D8 + 220Ω → GND
 *
 * LIBRARIES: RTClib (Adafruit), LiquidCrystal_I2C, SHA1
 *
 * SETUP:
 *   1. Get secret from Admin Dashboard → TOTP Setup → Generate
 *   2. Replace SECRET below with your secret
 *   3. Upload code to Arduino
 *   4. LCD shows 6-digit code, updates every 30 seconds
 */

#include <Wire.h>
#include <RTClib.h>
#include <LiquidCrystal_I2C.h>
#include <SHA1.h>

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION — Replace with your TOTP secret from admin dashboard
// ═══════════════════════════════════════════════════════════════
const char* SECRET = "JBSWY3DPEHPK3PXPXXXXXXXXXXXXXXXX"; // ← REPLACE THIS

// TOTP parameters (must match website: 30s step, 6 digits, ±2 min window)
const int TIME_STEP = 30;
const int CODE_DIGITS = 6;

// Pin assignments
const int BUTTON_PIN = 2;
const int GREEN_LED = 7;
const int RED_LED = 8;
const int LCD_ADDR = 0x27;

// ═══════════════════════════════════════════════════════════════
// OBJECTS
// ═══════════════════════════════════════════════════════════════
RTC_DS3231 rtc;
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);
SHA1 sha1;

String currentCode = "";
int lastTimeSlot = 0;

// ═══════════════════════════════════════════════════════════════
// BASE32 DECODE
// ═══════════════════════════════════════════════════════════════
const char BASE32_CHARS[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

int base32Decode(const char* input, uint8_t* output, int maxLen) {
  int outputLen = 0;
  int buffer = 0;
  int bitsLeft = 0;
  for (int i = 0; input[i] != '\0'; i++) {
    char c = toupper(input[i]);
    if (c == '=' || c == ' ') break;
    const char* pos = strchr(BASE32_CHARS, c);
    if (pos == NULL) continue;
    int val = pos - BASE32_CHARS;
    buffer = (buffer << 5) | val;
    bitsLeft += 5;
    if (bitsLeft >= 8 && outputLen < maxLen) {
      output[outputLen++] = (buffer >> (bitsLeft - 8)) & 0xFF;
      bitsLeft -= 8;
    }
  }
  return outputLen;
}

// ═══════════════════════════════════════════════════════════════
// HMAC-SHA1
// ═══════════════════════════════════════════════════════════════
void hmacSHA1(const uint8_t* key, int keyLen, const uint8_t* msg, int msgLen, uint8_t* result) {
  uint8_t k_ipad[64];
  uint8_t k_opad[64];
  uint8_t tk[20];

  if (keyLen > 64) {
    sha1.init();
    sha1.write(key, keyLen);
    memcpy(tk, sha1.result(), 20);
    key = tk;
    keyLen = 20;
  }

  memset(k_ipad, 0, 64);
  memset(k_opad, 0, 64);
  memcpy(k_ipad, key, keyLen);
  memcpy(k_opad, key, keyLen);

  for (int i = 0; i < 64; i++) {
    k_ipad[i] ^= 0x36;
    k_opad[i] ^= 0x5c;
  }

  sha1.init();
  sha1.write(k_ipad, 64);
  sha1.write(msg, msgLen);
  uint8_t* innerHash = sha1.result();

  sha1.init();
  sha1.write(k_opad, 64);
  sha1.write(innerHash, 20);
  memcpy(result, sha1.result(), 20);
}

// ═══════════════════════════════════════════════════════════════
// TOTP GENERATION
// ═══════════════════════════════════════════════════════════════
String generateTOTP(uint32_t unixTime) {
  uint32_t timeSlot = unixTime / TIME_STEP;

  uint8_t timeMsg[8];
  for (int i = 7; i >= 0; i--) {
    timeMsg[i] = timeSlot & 0xFF;
    timeSlot >>= 8;
  }

  uint8_t key[64];
  int keyLen = base32Decode(SECRET, key, 64);

  uint8_t hmac[20];
  hmacSHA1(key, keyLen, timeMsg, 8, hmac);

  int offset = hmac[19] & 0x0F;
  uint32_t binary =
    ((hmac[offset] & 0x7F) << 24) |
    ((hmac[offset + 1] & 0xFF) << 16) |
    ((hmac[offset + 2] & 0xFF) << 8) |
    (hmac[offset + 3] & 0xFF);

  uint32_t code = binary % 1000000;

  String result = "";
  for (int i = 0; i < CODE_DIGITS; i++) {
    result = String(code % 10) + result;
    code /= 10;
  }
  return result;
}

// ═══════════════════════════════════════════════════════════════
// SETUP
// ═══════════════════════════════════════════════════════════════
void setup() {
  Serial.begin(9600);

  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("VTSE TOTP Token");
  lcd.setCursor(0, 1);
  lcd.print("Initializing...");

  if (!rtc.begin()) {
    Serial.println("ERROR: DS3231 not found!");
    lcd.clear();
    lcd.print("RTC Error!");
    lcd.setCursor(0, 1);
    lcd.print("Check wiring");
    while (1) delay(1000);
  }

  if (rtc.lostPower()) {
    Serial.println("WARNING: RTC lost power! Setting time to compile time.");
    rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
  }

  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);

  digitalWrite(GREEN_LED, HIGH);

  Serial.println("VTSE TOTP Token Ready");
  Serial.print("Secret: ");
  Serial.println(SECRET);

  DateTime now = rtc.now();
  Serial.print("RTC Time: ");
  Serial.print(now.year());
  Serial.print("-");
  Serial.print(now.month());
  Serial.print("-");
  Serial.print(now.day());
  Serial.print(" ");
  Serial.print(now.hour());
  Serial.print(":");
  Serial.print(now.minute());
  Serial.print(":");
  Serial.println(now.second());

  delay(1000);
}

// ═══════════════════════════════════════════════════════════════
// MAIN LOOP
// ═══════════════════════════════════════════════════════════════
void loop() {
  DateTime dt = rtc.now();
  uint32_t unixTime = dt.unixtime();

  int currentTimeSlot = unixTime / TIME_STEP;
  int secondsRemaining = TIME_STEP - (unixTime % TIME_STEP);

  // Generate new code if time slot changed
  if (currentTimeSlot != lastTimeSlot) {
    currentCode = generateTOTP(unixTime);
    lastTimeSlot = currentTimeSlot;

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("VTSE TOTP Code:");
    lcd.setCursor(3, 1);
    lcd.print(currentCode.substring(0, 3));
    lcd.print(" ");
    lcd.print(currentCode.substring(3));

    Serial.print("New Code: ");
    Serial.println(currentCode);
  }

  // Display remaining time
  lcd.setCursor(12, 1);
  if (secondsRemaining < 10) {
    lcd.print(" ");
  }
  lcd.print(secondsRemaining);
  lcd.print("s ");

  // LED indicators
  if (secondsRemaining <= 5) {
    digitalWrite(GREEN_LED, LOW);
    digitalWrite(RED_LED, HIGH);
  } else {
    digitalWrite(GREEN_LED, HIGH);
    digitalWrite(RED_LED, LOW);
  }

  delay(200);
}
