#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <HTTPUpdate.h>
#include "DHT.h"

// --- CONFIGURATION ---
// const char* ssid = "VietTheoGiayCho";
// const char* password = "38450440";
// const char* mqtt_server = "192.168.0.101";
const char* ssid = "Nguyen Duc Hoa";
const char* password = "123456789";
const char* mqtt_server = "10.245.63.227";

#define DHTPIN 4
#define DHTTYPE DHT22
#define LED_PIN 2

// --- CONSTANTS ---
const float TEMP_THRESHOLD = 1.0;               //degree
const float HUM_THRESHOLD = 5.0;                //percent
const unsigned long SEQUENCY = 10 * 60 * 1000;                //
const unsigned long MIN_INTERVAL = 60 * 1000;                 //MILISEC
const unsigned long SLEEP_SEQUENCY = 24 * 60 * 60 * 1000;     //

// --- GLOBALS ---
DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient client(espClient);

float lastSentTemp = -999.0;
float lastSentHum = -999.0;
unsigned long lastSentTime = 0;
bool isAsleep = true;
String deviceMAC;
String topicSub;

// --- INITIALIZATION BLOCK ---

void setupWifi() {
  delay(10);
  Serial.print("Connecting to WiFi: ");
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected!");

  deviceMAC = WiFi.macAddress();
  deviceMAC.replace(":", "");
  topicSub = "sensors/commands/" + deviceMAC;
}

void setupMqtt() {
  client.setServer(mqtt_server, 1883);
  client.setCallback(mqttCallback);
}

void flashLed(int times) {
  for (int i = 0; i < times; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(100);
    digitalWrite(LED_PIN, LOW);
    delay(100);
  }
}

void handleUpdate(const char* url) {
  Serial.print(">>> Starting Firmware Update from: ");
  Serial.println(url);
  
  WiFiClient client;
  // Thiết lập tự động khởi động lại sau khi cập nhật thành công
  httpUpdate.rebootOnUpdate(true);
  
  t_httpUpdate_return ret = httpUpdate.update(client, url);

  switch(ret) {
    case HTTP_UPDATE_FAILED:
      Serial.printf("HTTP_UPDATE_FAILED Error (%d): %s\n", httpUpdate.getLastError(), httpUpdate.getLastErrorString().c_str());
      break;
    case HTTP_UPDATE_NO_UPDATES:
      Serial.println("HTTP_UPDATE_NO_UPDATES");
      break;
    case HTTP_UPDATE_OK:
      Serial.println("HTTP_UPDATE_OK");
      break;
  }
}

// --- CONNECTION & HANDSHAKE BLOCK ---

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<200> doc;
  DeserializationError error = deserializeJson(doc, payload, length);
  if (error) return;

  const char* cmd = doc["cmd"];
  if (cmd) {
    if (strcmp(cmd, "WAKE") == 0) {
      isAsleep = false;
      lastSentTemp = -999.0; 
      Serial.println(">>> Device Waked Up");
      flashLed(2);
    } else if (strcmp(cmd, "SLEEP") == 0) {
      isAsleep = true;
      Serial.println(">>> Device Sleeping");
    } else if (strcmp(cmd, "IDENTIFY") == 0) {
      Serial.println(">>> Identify Request Received");
      flashLed(10);
    } else if (strcmp(cmd, "UPDATE") == 0) {
      const char* url = doc["url"];
      if (url) {
        handleUpdate(url);
      }
    }
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Connecting to MQTT...");
    if (client.connect(deviceMAC.c_str())) {
      Serial.println("Connected!");
      
      StaticJsonDocument<200> regDoc;
      regDoc["mac_address"] = deviceMAC;
      char regBuffer[128];
      serializeJson(regDoc, regBuffer);
      client.publish("sensors/inventory/register", regBuffer);
      
      client.subscribe(topicSub.c_str());
      lastSentTemp = -999.0;
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      delay(5000);
    }
  }
}

// --- MAIN LOGIC BLOCK ---

void publishData(float t, float h, const char* status = "ACTIVE") {
  StaticJsonDocument<200> doc;
  doc["mac_address"] = deviceMAC; // Đồng nhất dùng mac_address
  if (strcmp(status, "ACTIVE") == 0) {
    doc["temperature"] = t;
    doc["humidity"] = h;
  } else {
    doc["status"] = status;
  }

  char buffer[256];
  serializeJson(doc, buffer);

  if (client.publish("sensors/climate", buffer)) {
    Serial.print("Published: ");
    Serial.println(buffer);
    lastSentTime = millis();
    
    if (strcmp(status, "ACTIVE") == 0) {
      lastSentTemp = t;
      lastSentHum = h;
      digitalWrite(LED_PIN, HIGH);
      delay(200);
      digitalWrite(LED_PIN, LOW);
    } else {
      lastSentTemp = 0; 
    }
  }
}

void handleSensorData() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();

  if (isnan(h) || isnan(t)) {
    Serial.println("Error: Failed to read from sensor!");
    return;
  }

  unsigned long now = millis();
  bool isTempChanged = abs(t - lastSentTemp) >= TEMP_THRESHOLD;
  bool isHumChanged = abs(h - lastSentHum) >= HUM_THRESHOLD;
  bool isHeartbeat = (now - lastSentTime >= SEQUENCY);
  bool isFirstTime = (lastSentTemp == -999.0);

  if (isFirstTime || ((now - lastSentTime >= MIN_INTERVAL) && (isTempChanged || isHumChanged || isHeartbeat))) {
    publishData(t, h);
  }
}

void handleSleepMode() {
  unsigned long now = millis();
  if (now - lastSentTime >= SLEEP_SEQUENCY || lastSentTemp == -999.0) {
    publishData(0, 0, "SLEEPING");
  }
  delay(1000);
}

// --- ARDUINO SETUP & LOOP ---

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  setupWifi();
  setupMqtt();
  dht.begin();
  flashLed(3);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  if (isAsleep) {
    handleSleepMode();
  } else {
    handleSensorData();
    delay(5000); 
  }
}