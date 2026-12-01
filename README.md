# CWMS — Container Warehouse Management System

An end-to-end industrial **Container Warehouse & Yard Logistics Management System** built to automate container depot operations, tiered contract billing, dispatch workflows, gate verification, real-time GPS/IoT telemetry, and multi-platform coordination.

---

## System Architecture

```mermaid
graph TD
    subgraph Clients
        Web["Admin Dashboard WebApp<br/>(Next.js 15 / React 19 / Tailwind CSS)"]
        Mobile["Driver & Gatekeeper App<br/>(React Native / Expo / ML Kit OCR)"]
    end

    subgraph RealTime_And_IoT["Real-Time & IoT Middleware"]
        Broker["Mosquitto MQTT Broker<br/>(Docker - 1883 / 9001)"]
        Bridge["MQTT Bridge<br/>(Node.js)"]
        ESP["ESP32 + DHT22 Sensors<br/>(Yard Climate Telemetry)"]
    end

    subgraph Core_Backend["Core Backend & Routing"]
        API["CWMS API<br/>(ASP.NET Core 8 / EF Core / Dapper / SignalR)"]
        OSRM["VietnamMap OSRM Engine<br/>(Docker - Custom truck.lua)"]
    end

    subgraph Data_Layer["Data & Storage"]
        PG["PostgreSQL<br/>(Core ERP/WMS Ledger & Contracts)"]
        Mongo["MongoDB<br/>(IoT Time-Series & GPS Logs)"]
    end

    Web -->|REST + SignalR| API
    Mobile -->|REST + SignalR| API
    Mobile -->|MQTT over WebSocket| Broker
    ESP -->|MQTT Pub/Sub| Broker
    Broker <--> Bridge
    Bridge -->|REST / Batch Sync| API
    Bridge -->|Telemetry Logs| Mongo
    API -->|Truck Routing| OSRM
    API -->|Transactional Data| PG
    API -->|IoT Telemetry| Mongo
```

---

## Monorepo Structure

| Directory / File | Description | Primary Stack |
| :--- | :--- | :--- |
| [`CWMS API/`](./CWMS%20API) | Core RESTful API, business rules, RBAC, SignalR hub, VNPAY IPN, QR generation | ASP.NET Core 8 (C#), EF Core, Dapper, PostgreSQL, MongoDB, MQTTnet |
| [`Admin dashboard WebApp/`](./Admin%20dashboard%20WebApp) | Operations & dispatch portal, 2D yard map, analytics charts, billing & customer portal | Next.js 15, React 19, TypeScript, Tailwind CSS, ApexCharts, Leaflet, SignalR |
| [`DriverApp_Expo/`](./DriverApp_Expo) | Mobile app for internal drivers & gatekeepers with camera OCR, QR/barcode pairing, GPS & signature pad | React Native, Expo SDK 54, TypeScript, ML Kit Text Recognition |
| [`MQTT-Bridge/`](./MQTT-Bridge) | Mosquitto MQTT broker, Node.js telemetry bridge, and ESP32 + DHT22 firmware script | Node.js, Eclipse Mosquitto, Docker, Arduino/ESP32 |
| [`VietnamMap/`](./VietnamMap) | Dockerized OSRM routing server configured with a custom container-truck routing profile | Docker, OSRM Backend, Lua |
| [`DatabaseScripts/`](./DatabaseScripts) | PostgreSQL schema (`CWMS.sql`) and seed scripts (`seed_roles_users.sql`, `seed_contracts.sql`, `seed_jobs.sql`, `seed_2000_containers.sql`) | PostgreSQL SQL, Python |
| [`docker-compose.yml`](./docker-compose.yml) | Infrastructure stack (PostgreSQL, MongoDB, MinIO, Mosquitto, pgAdmin, Cloudflare Tunnel) | Docker Compose |
| [`cwms.bat`](./cwms.bat) / [`cwms.sh`](./cwms.sh) | One-click setup, dev, and production launcher scripts for Windows and Linux | Batch / Bash |
| [`EndpointList.csv`](./EndpointList.csv) | Inventory of backend API endpoints | CSV |
| [`QUICK_INSTALLATION.md`](./QUICK_INSTALLATION.md) | Detailed step-by-step setup and port allocation guide | Markdown |

---

## Key Technical & Business Capabilities

* **Enterprise WMS & Billing Logic:** Models customers, contracts, lift-on/lift-off (LoLo) rates, progressive tiered storage billing (free days + multi-tier TEU/day rates), immutable `inventory_ledger` records, and yard/block slot allocation (`Yards`, `Blocks`, `BlockExceptions`).
* **Hybrid ORM & Real-Time API:** Combines Entity Framework Core for transactional integrity with Dapper for high-throughput analytical queries, alongside SignalR hubs for live yard & payment updates.
* **Gate & Field Automation:** Mobile camera OCR (`@infinitered/react-native-mlkit-text-recognition`) reads container ISO codes and vehicle license plates at the gate, paired with QR verification (`QRCoder`) and e-signature capture.
* **Payment Integration:** Supports invoice settlement via VNPAY with checksum validation and background IPN webhook synchronization.
* **IoT & Custom Truck Routing:** Ingests climate telemetry from ESP32 + DHT22 nodes via MQTT/Mosquitto and calculates container-truck routes using an OSRM engine with a custom `truck.lua` profile.
* **On-Premise Infrastructure Ready:** Designed for self-hosted deployment on Windows Server with IIS/Nginx reverse proxy, Docker Compose, and Cloudflare Tunnel (`cloudflared`) HTTPS exposure without opening inbound router ports.

---

## Quick Start

1. **Review the full installation guide:** See [QUICK_INSTALLATION.md](./QUICK_INSTALLATION.md) for prerequisites (`.NET 8 SDK`, `Node.js >= 18`, `Docker Desktop`, `PostgreSQL`, `MongoDB`) and OSRM map preprocessing steps.
2. **Configure local credentials:** Update placeholder secrets (`YOUR_GMAIL_APP_PASSWORD`, `YOUR_VNPAY_HASH_SECRET`, `YOUR_JWT_SECRET_KEY_MIN_32_CHARACTERS`, `YOUR_CLOUDFLARE_TUNNEL_TOKEN`, `YOUR_FIREBASE_ANDROID_API_KEY`) in `CWMS API/appsettings.json`, `DriverApp_Expo/google-services.json`, and `docker-compose.yml` (or via environment variables / user secrets).
3. **Bootstrap & Run:**
   * **Windows:** Run `cwms.bat` to initialize infrastructure containers, apply EF Core migrations, seed PostgreSQL data, and launch services.
   * **Linux:** Run `chmod +x cwms.sh && ./cwms.sh`.
