/*
 * VTSE Admin TOTP Hardware Token — Arduino Uno
 * Generates 6-digit TOTP code every 30 seconds.
 * Uses DS3231 RTC for accurate timekeeping.
 * Displays on 16x2 I2C LCD.
 *
 * NO EXTERNAL SHA1 LIBRARY NEEDED — SHA1 is built-in!
 * NO MANUAL TIME ENTRY NEEDED — automatically converts compile time to UTC!
 *
 * WIRING:
 *   DS3231 RTC:  SDA→A4, SCL→A5, VCC→5V, GND→GND
 *   16x2 LCD:     SDA→A4, SCL→A5, VCC→5V, GND→GND (shared)
 *   Green LED:    D7 + 220Ω → GND
 *   Red LED:      D8 + 220Ω → GND
 *
 * LIBRARIES NEEDED (install via Library Manager):
 *   1. RTClib by Adafruit
 *   2. LiquidCrystal I2C by Frank de Brabander
 *
 * SETUP (ONLY 1 STEP!):
 *   1. Replace SECRET below with your secret from admin dashboard
 *   2. Upload code to Arduino — time is set AUTOMATICALLY!
 *
 * HOW IT WORKS:
 *   - Arduino IDE sets __DATE__ and __TIME__ to your computer's current time
 *   - Code automatically subtracts 5 hours 30 minutes (IST offset) to get UTC
 *   - No need to manually enter time!
 *   - Just upload and it works!
 */

#include <Wire.h>
#include <RTClib.h>
#include <LiquidCrystal_I2C.h>

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION — ONLY CHANGE THIS ONE LINE!
// ═══════════════════════════════════════════════════════════════
const char* SECRET = "YOUR_SECRET_HERE"; // ← Replace with admin panel secret

// ═══════════════════════════════════════════════════════════════
// IST TIMEZONE OFFSET — India is UTC+5:30 = 19800 seconds
// Change this if you're in a different timezone
// ═══════════════════════════════════════════════════════════════
const long TIMEZONE_OFFSET_SECONDS = 5 * 3600 + 30 * 60; // IST = +5:30

// TOTP parameters
const int TIME_STEP = 30;
const int CODE_DIGITS = 6;

// Pin assignments
const int GREEN_LED = 7;
const int RED_LED = 8;
const int LCD_ADDR = 0x27;

// ═══════════════════════════════════════════════════════════════
// OBJECTS
// ═══════════════════════════════════════════════════════════════
RTC_DS3231 rtc;
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);

String currentCode = "";
uint32_t lastTimeSlot = 0;

// ═══════════════════════════════════════════════════════════════
// BUILT-IN SHA1 IMPLEMENTATION (no external library needed)
// ═══════════════════════════════════════════════════════════════
#define SHA1_HASH_SIZE 20

typedef struct {
  uint32_t h0, h1, h2, h3, h4;
  uint8_t buffer[64];
  uint8_t bufferLen;
  uint64_t totalLen;
} SHA1_CTX;

void sha1_init(SHA1_CTX* ctx) {
  ctx->h0 = 0x67452301;
  ctx->h1 = 0xEFCDAB89;
  ctx->h2 = 0x98BADCFE;
  ctx->h3 = 0x10325476;
  ctx->h4 = 0xC3D2E1F0;
  ctx->bufferLen = 0;
  ctx->totalLen = 0;
}

#define ROTL(x, n) (((x) << (n)) | ((x) >> (32 - (n))))

void sha1_processBlock(SHA1_CTX* ctx, const uint8_t* block) {
  uint32_t w[80];
  for (int i = 0; i < 16; i++) {
    w[i] = ((uint32_t)block[i * 4] << 24) |
           ((uint32_t)block[i * 4 + 1] << 16) |
           ((uint32_t)block[i * 4 + 2] << 8) |
           ((uint32_t)block[i * 4 + 3]);
  }
  for (int i = 16; i < 80; i++) {
    w[i] = ROTL(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
  }

  uint32_t a = ctx->h0, b = ctx->h1, c = ctx->h2, d = ctx->h3, e = ctx->h4;
  uint32_t f, k;

  for (int i = 0; i < 80; i++) {
    if (i < 20) {
      f = (b & c) | ((~b) & d);
      k = 0x5A827999;
    } else if (i < 40) {
      f = b ^ c ^ d;
      k = 0x6ED9EBA1;
    } else if (i < 60) {
      f = (b & c) | (b & d) | (c & d);
      k = 0x8F1BBCDC;
    } else {
      f = b ^ c ^ d;
      k = 0xCA62C1D6;
    }

    uint32_t temp = ROTL(a, 5) + f + e + k + w[i];
    e = d;
    d = c;
    c = ROTL(b, 30);
    b = a;
    a = temp;
  }

  ctx->h0 += a;
  ctx->h1 += b;
  ctx->h2 += c;
  ctx->h3 += d;
  ctx->h4 += e;
}

void sha1_update(SHA1_CTX* ctx, const uint8_t* data, size_t len) {
  ctx->totalLen += len;
  while (len > 0) {
    int space = 64 - ctx->bufferLen;
    int toCopy = (len < space) ? len : space;
    memcpy(ctx->buffer + ctx->bufferLen, data, toCopy);
    ctx->bufferLen += toCopy;
    data += toCopy;
    len -= toCopy;
    if (ctx->bufferLen == 64) {
      sha1_processBlock(ctx, ctx->buffer);
      ctx->bufferLen = 0;
    }
  }
}

void sha1_final(SHA1_CTX* ctx, uint8_t* hash) {
  ctx->buffer[ctx->bufferLen++] = 0x80;
  while (ctx->bufferLen != 56) {
    if (ctx->bufferLen == 64) {
      sha1_processBlock(ctx, ctx->buffer);
      ctx->bufferLen = 0;
    }
    ctx->buffer[ctx->bufferLen++] = 0;
  }
  uint64_t bitLen = ctx->totalLen * 8;
  for (int i = 7; i >= 0; i--) {
    ctx->buffer[ctx->bufferLen++] = (bitLen >> (i * 8)) & 0xFF;
  }
  sha1_processBlock(ctx, ctx->buffer);

  uint32_t h[] = {ctx->h0, ctx->h1, ctx->h2, ctx->h3, ctx->h4};
  for (int i = 0; i < 5; i++) {
    hash[i * 4] = (h[i] >> 24) & 0xFF;
    hash[i * 4 + 1] = (h[i] >> 16) & 0xFF;
    hash[i * 4 + 2] = (h[i] >> 8) & 0xFF;
    hash[i * 4 + 3] = h[i] & 0xFF;
  }
}

// ═══════════════════════════════════════════════════════════════
// HMAC-SHA1 (uses built-in SHA1)
// ═══════════════════════════════════════════════════════════════
void hmacSHA1(const uint8_t* key, int keyLen, const uint8_t* msg, int msgLen, uint8_t* result) {
  uint8_t k_ipad[64];
  uint8_t k_opad[64];
  uint8_t tk[SHA1_HASH_SIZE];

  if (keyLen > 64) {
    SHA1_CTX ctx;
    sha1_init(&ctx);
    sha1_update(&ctx, key, keyLen);
    sha1_final(&ctx, tk);
    key = tk;
    keyLen = SHA1_HASH_SIZE;
  }

  memset(k_ipad, 0, 64);
  memset(k_opad, 0, 64);
  memcpy(k_ipad, key, keyLen);
  memcpy(k_opad, key, keyLen);

  for (int i = 0; i < 64; i++) {
    k_ipad[i] ^= 0x36;
    k_opad[i] ^= 0x5c;
  }

  uint8_t innerHash[SHA1_HASH_SIZE];
  SHA1_CTX ctx;
  sha1_init(&ctx);
  sha1_update(&ctx, k_ipad, 64);
  sha1_update(&ctx, msg, msgLen);
  sha1_final(&ctx, innerHash);

  sha1_init(&ctx);
  sha1_update(&ctx, k_opad, 64);
  sha1_update(&ctx, innerHash, SHA1_HASH_SIZE);
  sha1_final(&ctx, result);
}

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
// TOTP GENERATION
// ═══════════════════════════════════════════════════════════════
String generateTOTP(uint32_t unixTime) {
  uint32_t timeSlot = unixTime / TIME_STEP;

  uint8_t timeMsg[8];
  uint64_t ts = timeSlot;
  for (int i = 7; i >= 0; i--) {
    timeMsg[i] = ts & 0xFF;
    ts >>= 8;
  }

  uint8_t key[64];
  int keyLen = base32Decode(SECRET, key, 64);

  uint8_t hmac[SHA1_HASH_SIZE];
  hmacSHA1(key, keyLen, timeMsg, 8, hmac);

  int offset = hmac[19] & 0x0F;
  uint32_t binary =
    ((hmac[offset] & 0x7F) << 24) |
    ((hmac[offset + 1] & 0xFF) << 16) |
    ((hmac[offset + 2] & 0xFF) << 8) |
    (hmac[offset + 3] & 0xFF);

  uint32_t code = binary % 1000000;

  String result = "";
  uint32_t temp = code;
  for (int i = 0; i < CODE_DIGITS; i++) {
    result = String(temp % 10) + result;
    temp /= 10;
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

  // ═══════════════════════════════════════════════════════════════
  // AUTOMATIC TIME SYNC — NO MANUAL ENTRY NEEDED!
  //
  // __DATE__ and __TIME__ are set by Arduino IDE to your computer's
  // current time (in your local timezone). We subtract the timezone
  // offset (5 hours 30 min for IST) to convert to UTC.
  //
  // This means: just upload the code and the time is correct!
  // No need to manually enter any time values!
  // ═══════════════════════════════════════════════════════════════

  // Get compile time (local timezone) as DateTime
  DateTime compileTime = DateTime(F(__DATE__), F(__TIME__));

  // Convert to UTC by subtracting timezone offset
  // unixtime() returns seconds since 1970-01-01 00:00:00 UTC
  // Since compileTime was set in local time, its unixtime() is offset
  // by the timezone. Subtract the offset to get true UTC.
  uint32_t utcUnixTime = compileTime.unixtime() - TIMEZONE_OFFSET_SECONDS;

  // Create UTC DateTime from the corrected unix timestamp
  DateTime utcTime = DateTime(utcUnixTime);

  // Set RTC to UTC time
  rtc.adjust(utcTime);

  // ═══════════════════════════════════════════════════════════════
  // WAIT FOR NEXT 30-SECOND WINDOW TO START
  // This ensures the Arduino's code changes exactly when the server's
  // code changes — no mid-window mismatch.
  // ═══════════════════════════════════════════════════════════════
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Syncing to UTC...");
  lcd.setCursor(0, 1);
  lcd.print("Please wait...");

  // Wait until we're at the start of a 30-second window (seconds = 0-2)
  // This way the Arduino code changes at the exact same time as the server
  DateTime now = rtc.now();
  uint32_t nowUnix = now.unixtime();
  int secondsIntoWindow = nowUnix % 30;

  // If we're more than 5 seconds into the window, wait for the next one
  if (secondsIntoWindow > 5) {
    int waitSeconds = 30 - secondsIntoWindow;
    Serial.print("Waiting ");
    Serial.print(waitSeconds);
    Serial.println(" seconds for next TOTP window...");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Syncing...");
    lcd.setCursor(0, 1);
    lcd.print("Wait: ");
    lcd.print(waitSeconds);
    lcd.print("s");
    for (int i = 0; i < waitSeconds; i++) {
      delay(1000);
    }
  }

  Serial.println("VTSE TOTP Token Ready");
  Serial.print("Secret: ");
  Serial.println(SECRET);
  Serial.print("Compile time (local): ");
  Serial.print(compileTime.year()); Serial.print("-");
  Serial.print(compileTime.month()); Serial.print("-");
  Serial.print(compileTime.day()); Serial.print(" ");
  Serial.print(compileTime.hour()); Serial.print(":");
  Serial.print(compileTime.minute()); Serial.print(":");
  Serial.println(compileTime.second());
  Serial.print("UTC time set: ");
  Serial.print(utcTime.year()); Serial.print("-");
  Serial.print(utcTime.month()); Serial.print("-");
  Serial.print(utcTime.day()); Serial.print(" ");
  Serial.print(utcTime.hour()); Serial.print(":");
  Serial.print(utcTime.minute()); Serial.print(":");
  Serial.println(utcTime.second());
  Serial.print("Timezone offset: -");
  Serial.print(TIMEZONE_OFFSET_SECONDS / 3600); Serial.print("h ");
  Serial.print((TIMEZONE_OFFSET_SECONDS % 3600) / 60); Serial.println("m");

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  digitalWrite(GREEN_LED, HIGH);

  delay(1000);
}

// ═══════════════════════════════════════════════════════════════
// MAIN LOOP — Shows code on line 1, UTC time on line 2
// ═══════════════════════════════════════════════════════════════
void loop() {
  DateTime dt = rtc.now();
  uint32_t unixTime = dt.unixtime();

  uint32_t currentTimeSlot = unixTime / TIME_STEP;
  int secondsRemaining = TIME_STEP - (unixTime % TIME_STEP);

  // Format UTC time for display (HH:MM:SS)
  int utcHour = dt.hour();
  int utcMin = dt.minute();
  int utcSec = dt.second();

  // Generate new code if time slot changed
  if (currentTimeSlot != lastTimeSlot) {
    currentCode = generateTOTP(unixTime);
    lastTimeSlot = currentTimeSlot;

    // Line 1: TOTP Code
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Code:");
    lcd.setCursor(6, 0);
    lcd.print(currentCode);

    // Line 2: UTC Time + seconds remaining
    lcd.setCursor(0, 1);
    lcd.print("UTC ");
    if (utcHour < 10) lcd.print("0");
    lcd.print(utcHour);
    lcd.print(":");
    if (utcMin < 10) lcd.print("0");
    lcd.print(utcMin);
    lcd.print(":");
    if (utcSec < 10) lcd.print("0");
    lcd.print(utcSec);

    Serial.print("Code: ");
    Serial.print(currentCode);
    Serial.print(" | UTC: ");
    Serial.print(utcHour);
    Serial.print(":");
    Serial.print(utcMin);
    Serial.print(":");
    Serial.println(utcSec);
  }

  // Update seconds on line 2
  lcd.setCursor(13, 1);
  if (secondsRemaining < 10) lcd.print(" ");
  lcd.print(secondsRemaining);
  lcd.print("s");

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
