/*
 * VTSE Admin TOTP Hardware Token — Arduino Uno
 * Generates 6-digit TOTP code every 30 seconds.
 * Uses DS3231 RTC for accurate timekeeping.
 * Displays on 16x2 I2C LCD.
 *
 * NO EXTERNAL SHA1 LIBRARY NEEDED — SHA1 is built-in!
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
 * SETUP:
 *   1. Get secret from Admin Dashboard → TOTP Setup → Generate
 *   2. Replace SECRET below with your secret
 *   3. Upload code to Arduino
 *   4. LCD shows 6-digit code, updates every 30 seconds
 */

#include <Wire.h>
#include <RTClib.h>
#include <LiquidCrystal_I2C.h>

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION — Replace with your TOTP secret from admin dashboard
// Set time to UTC (not local time!) — TOTP uses UTC timestamps
// ═══════════════════════════════════════════════════════════════
const char* SECRET = "YOUR_SECRET_HERE"; // ← REPLACE with admin panel secret

// Set time to UTC here — NOT your local time!
// India is UTC+5:30, so if your local time is 3:30 PM (15:30),
// UTC time is 10:00 AM (10:00). Subtract 5 hours 30 minutes.
//
// Example: Local 3:30 PM → UTC 10:00 AM → SET_HOUR=10, SET_MINUTE=00
// Example: Local 10:00 AM → UTC 4:30 AM → SET_HOUR=4, SET_MINUTE=30
// Example: Local 6:00 PM → UTC 12:30 PM → SET_HOUR=12, SET_MINUTE=30
//
// CHECK: Go to https://time.is/UTC to see current UTC time
const int SET_YEAR = 2026;
const int SET_MONTH = 9;
const int SET_DAY = 13;
const int SET_HOUR = 10;    // ← UTC HOUR (not local!) — check time.is/UTC
const int SET_MINUTE = 15;  // ← UTC MINUTE
const int SET_SECOND = 0;   // ← UTC SECOND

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
  // Append 0x80
  ctx->buffer[ctx->bufferLen++] = 0x80;
  
  // Pad with zeros until 56 bytes
  while (ctx->bufferLen != 56) {
    if (ctx->bufferLen == 64) {
      sha1_processBlock(ctx, ctx->buffer);
      ctx->bufferLen = 0;
    }
    ctx->buffer[ctx->bufferLen++] = 0;
  }

  // Append length (64-bit big-endian)
  uint64_t bitLen = ctx->totalLen * 8;
  for (int i = 7; i >= 0; i--) {
    ctx->buffer[ctx->bufferLen++] = (bitLen >> (i * 8)) & 0xFF;
  }
  sha1_processBlock(ctx, ctx->buffer);

  // Output hash (big-endian)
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

  // If key > 64 bytes, hash it
  if (keyLen > 64) {
    SHA1_CTX ctx;
    sha1_init(&ctx);
    sha1_update(&ctx, key, keyLen);
    sha1_final(&ctx, tk);
    key = tk;
    keyLen = SHA1_HASH_SIZE;
  }

  // Initialize pads
  memset(k_ipad, 0, 64);
  memset(k_opad, 0, 64);
  memcpy(k_ipad, key, keyLen);
  memcpy(k_opad, key, keyLen);

  for (int i = 0; i < 64; i++) {
    k_ipad[i] ^= 0x36;
    k_opad[i] ^= 0x5c;
  }

  // Inner hash: SHA1(k_ipad + msg)
  uint8_t innerHash[SHA1_HASH_SIZE];
  SHA1_CTX ctx;
  sha1_init(&ctx);
  sha1_update(&ctx, k_ipad, 64);
  sha1_update(&ctx, msg, msgLen);
  sha1_final(&ctx, innerHash);

  // Outer hash: SHA1(k_opad + innerHash)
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

  // Build 8-byte big-endian time message
  uint8_t timeMsg[8];
  uint64_t ts = timeSlot;
  for (int i = 7; i >= 0; i--) {
    timeMsg[i] = ts & 0xFF;
    ts >>= 8;
  }

  // Decode base32 secret
  uint8_t key[64];
  int keyLen = base32Decode(SECRET, key, 64);

  // HMAC-SHA1
  uint8_t hmac[SHA1_HASH_SIZE];
  hmacSHA1(key, keyLen, timeMsg, 8, hmac);

  // Dynamic truncation
  int offset = hmac[19] & 0x0F;
  uint32_t binary =
    ((hmac[offset] & 0x7F) << 24) |
    ((hmac[offset + 1] & 0xFF) << 16) |
    ((hmac[offset + 2] & 0xFF) << 8) |
    (hmac[offset + 3] & 0xFF);

  uint32_t code = binary % 1000000;

  // Format as 6-digit string with leading zeros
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

  // ALWAYS set RTC to the time defined above on startup.
  // This ensures RTC is always synced. Change the time values above
  // to match your current local time before uploading.
  rtc.adjust(DateTime(SET_YEAR, SET_MONTH, SET_DAY, SET_HOUR, SET_MINUTE, SET_SECOND));
  Serial.println("RTC time set to configured time.");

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

  uint32_t currentTimeSlot = unixTime / TIME_STEP;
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
