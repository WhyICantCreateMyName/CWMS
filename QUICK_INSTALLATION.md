# CWMS System — Quick Installation Guide

This guide provides a comprehensive step-by-step setup and installation instructions for the five core components of the **Container Warehouse Management System (CWMS)** platform.

---

## 🏗️ Platform Architecture & Service Flow

The diagram below illustrates how the 5 services interact, which database they connect to, and their communication protocols:

```mermaid
graph TD
    subgraph Clients & Frontends
        Admin["Admin Dashboard WebApp<br>(Next.js - Port 6633)"]
        Driver["DriverApp_Expo<br>(React Native / Expo - Port 8081)"]
    end

    subgraph Middleware & Real-Time
        MQTT_Broker["Mosquitto MQTT Broker<br>(Docker - Port 1883/9001)"]
        MQTT_Bridge["MQTT Bridge<br>(Node.js - Port 9211)"]
    end

    subgraph Core Services
        API["CWMS API<br>(ASP.NET Core 8 - Port 5056/7264)"]
        OSRM["VietnamMap OSRM Engine<br>(Docker - Port 8733)"]
    end

    subgraph Databases & Storage
        Postgres["PostgreSQL DB<br>(Port 5432)"]
        Mongo["MongoDB Instance<br>(Port 27017)"]
        Filesystem["Local Storage<br>(E:\\DATN\\Image)"]
    end

    %% Connections
    Admin -->|HTTP/REST| API
    Driver -->|HTTP/REST| API
    Driver -->|WebSockets MQTT| MQTT_Broker
    MQTT_Broker <-->|MQTT Pub/Sub| MQTT_Bridge
    MQTT_Bridge -->|REST Driver Profile| API
    MQTT_Bridge -->|Logs batching| Mongo
    API -->|Routing queries| OSRM
    API -->|EF Core Transactional| Postgres
    API -->|IoT Climate/Sensor| Mongo
    API -->|Static Assets| Filesystem
```

---

## 📋 General System Prerequisites

Before proceeding, ensure the following core dependencies are installed and running locally:

| Dependency | Minimum Version | Purpose |
| :--- | :--- | :--- |
| **Node.js** | `>= 18.x` | Admin Dashboard, MQTT Bridge, and DriverApp bundler |
| **.NET SDK** | `8.0` | Core Web API compilation and execution |
| **Docker Desktop** | Latest | Running OSRM (VietnamMap) and Mosquitto Broker |
| **PostgreSQL** | `>= 15.0` | Transactional data storage |
| **MongoDB** | `>= 6.0` | IoT logs, sensor metrics, and coordinate history |
| **Expo Go** (Mobile) | Latest | Running the Driver App on physical mobile devices |

---

## 🛠️ Step-by-Step Installation

### 1. VietnamMap (OSRM Routing Engine)
This service runs an **Open Source Routing Machine (OSRM)** server preloaded with Vietnam geographic data (`vietnam-260512.osm.pbf`) using a custom truck profile (`truck.lua`) to perform optimal route and travel calculations for container trucks.

Before launching the container, the raw OpenStreetMap `.osm.pbf` file must be processed ("cooked") into MLD-compatible OSRM format files.

1. Navigate to the project directory:
   ```powershell
   cd "e:\DATN\Project\VietnamMap"
   ```
2. Make sure **Docker Desktop** is running.
3. Run the **3 Preprocessing (Cooking) Commands** to extract, partition, and customize the map data:
   * **Step A: Extract the map using the truck profile**
     ```powershell
     docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-extract -p /data/truck.lua /data/vietnam-260512.osm.pbf
     ```
   * **Step B: Partition the extracted data (for MLD algorithm)**
     ```powershell
     docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-partition /data/vietnam-260512.osrm
     ```
   * **Step C: Customize the cells and speed profiles**
     ```powershell
     docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-customize /data/vietnam-260512.osrm
     ```

4. Once the data is successfully preprocessed, launch the routing container in detached mode:
   ```powershell
   docker-compose up -d
   ```
5. Verify that the server is serving routing requests:
   - Access the health status or query an endpoint at: `http://localhost:8733/route/v1/driving/106.6,20.8;106.7,20.9`

> [!NOTE]
> The engine container is named `osrm-server` and binds host port **`8733`** to container port `5000` using the Multilevel Dijkstra (MLD) routing algorithm (`osrm-routed --algorithm mld`).

---

### 2. CWMS API (Core Backend)
The core backend is built on **ASP.NET Core 8 Web API** and handles warehouse operations, billing pipelines, gate security, contracts, and IoT devices.

1. Navigate to the API directory:
   ```powershell
   cd "e:\DATN\Project\CWMS API"
   ```
2. Restore NuGet dependencies:
   ```powershell
   dotnet restore "CWMS API.csproj"
   ```
3. Create the local static directory for container images (if it doesn't already exist):
   ```powershell
   New-Item -ItemType Directory -Force -Path "E:\DATN\Image"
   ```
4. Configure connection parameters in `appsettings.json`:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Host=localhost;Port=5432;Database=CWMS;Username=postgres;Password=YOUR_POSTGRES_PASSWORD"
   },
   "MongoDbSettings": {
     "ConnectionString": "mongodb://localhost:27017",
     "DatabaseName": "CWMS_IoT"
   }
   ```
5. Apply database schema migrations to PostgreSQL:
   ```powershell
   dotnet ef database update
   ```
   *(If `dotnet ef` CLI is missing, install it globally: `dotnet tool install --global dotnet-ef`)*
6. Run the API:
   ```powershell
   dotnet run --project "CWMS API.csproj"
   ```
   - **Local Endpoints:**
     - **HTTP:** `http://localhost:5056`
     - **HTTPS:** `https://localhost:7264`
     - **Swagger UI API Docs:** `http://localhost:5056/swagger`

---

### 3. MQTT-Bridge & Broker
This module facilitates real-time driver GPS coordinate telemetry ingestion by linking the Eclipse Mosquitto broker with the Node.js application and MongoDB buffer.

#### A. Run the Mosquitto MQTT Broker
1. Navigate to the directory:
   ```powershell
   cd "e:\DATN\Project\MQTT-Bridge"
   ```
2. Start the Mosquitto broker inside Docker:
   ```powershell
   docker-compose up -d
   ```
   - **TCP Port:** `1883` (Standard MQTT communications)
   - **WebSocket Port:** `9001` (Direct web/mobile connection protocol)

#### B. Setup the Node.js Bridge Server
1. Install package dependencies:
   ```powershell
   npm install
   ```
2. Configure environmental variables in `.env`:
   ```ini
   MQTT_BROKER=mqtt://localhost:1883
   MQTT_TOPIC=drivers/location/#
   MONGO_URI=mongodb://localhost:27017
   MONGO_DB=CWMS_IoT
   MONGO_COLLECTION=driver_coordinates
   PORT=9211
   ```
3. Start the Bridge application:
   ```powershell
   npm start
   ```
   - **Bridge Endpoint:** `http://localhost:9211/locations`

> [!TIP]
> The bridge optimizes database performance by queuing location updates in a volatile memory buffer (`latestLocations`) and saving batch logs to MongoDB every 60 seconds (`setInterval`).

---

### 4. Admin Dashboard WebApp (Frontend)
A premium management portal built using **Next.js 15 (React 19)** and **TailwindCSS 4** to coordinate operations, dispatch truck jobs, manage yard layouts, and inspect billing statistics.

1. Navigate to the dashboard directory:
   ```powershell
   cd "e:\DATN\Project\Admin dashboard WebApp"
   ```
2. Install npm dependencies:
   ```powershell
   npm install
   ```
3. Review API endpoints configuration inside `src/constants/index.ts` to ensure it targets your backend environment:
   - **Local core endpoint:** `https://localhost:7264`
   - **Production endpoint:** `https://api.thanhcanghaiphong.online`
4. Run the Next.js dev server:
   ```powershell
   npm run dev
   ```
   - The web app will launch and be accessible at: `http://localhost:6633`

---

### 5. DriverApp_Expo (Mobile App)
A hybrid mobile application built with **React Native (Expo SDK 54)** for port drivers and gate keepers to scan containers, view assignments, and upload check-in credentials.

1. Navigate to the mobile app directory:
   ```powershell
   cd "e:\DATN\Project\DriverApp_Expo"
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Update connection properties in `src/constants/index.ts` to ensure the app is targeting either your local dev server (using your local machine IP or tunnel) or the production API:
   ```typescript
   export default {
       url: {
           api: {
               core: {
                   local: "http://YOUR_LOCAL_IP:5056",
                   production: "https://api.thanhcanghaiphong.online"
               }
           }
       }
   }
   ```
4. Start the Expo Metro Bundler:
   ```powershell
   npm run start
   ```
5. Launch the app on your environment:
   - **Android Emulator:** Press `a` in the terminal console.
   - **Physical Mobile Device:** Scan the displayed QR Code using your phone camera (iOS) or the Expo Go application (Android).

> [!WARNING]
> Because mobile emulators and physical devices run in sandboxed networks, you cannot connect to `localhost:5056` directly. Make sure to replace `localhost` with your workstation's actual **local LAN IP Address** (e.g., `192.168.1.50`) in your constants or use a tunneling solution like **Ngrok**.

---

## 🎛️ Quick Control & Port Allocation Matrix

Here is the quick reference chart detailing all running components and their associated network ports:

| Service Name | Port Number | Protocol | Direct URL | Config Location |
| :--- | :--- | :--- | :--- | :--- |
| **CWMS API (HTTP)** | `5056` | HTTP | `http://localhost:5056` | `appsettings.json` |
| **CWMS API (HTTPS)** | `7264` | HTTPS | `https://localhost:7264` | `appsettings.json` |
| **Admin Dashboard** | `6633` | HTTP | `http://localhost:6633` | `package.json` / `src/constants/index.ts` |
| **VietnamMap (OSRM)** | `8733` | HTTP | `http://localhost:8733` | `docker-compose.yml` |
| **MQTT Broker (TCP)** | `1883` | TCP | `mqtt://localhost:1883` | `docker-compose.yml` / `mosquitto.conf` |
| **MQTT Broker (WS)** | `9001` | WS | `ws://localhost:9001` | `docker-compose.yml` / `mosquitto.conf` |
| **MQTT Bridge** | `9211` | HTTP | `http://localhost:9211` | `.env` / `index.js` |
| **Driver App Metro** | `8081` | HTTP | `http://localhost:8081` | `package.json` |

---

## 🚀 Running the System
Once everything is installed, the fastest way to start all services in development mode is:
1. Fire up **PostgreSQL** and **MongoDB** instances.
2. Spin up the **Docker containers** for both `VietnamMap` and `MQTT Broker`.
3. Launch the **CWMS API** (`dotnet run`).
4. Start the **MQTT Bridge** (`npm start`).
5. Launch the **Admin Dashboard** (`npm run dev`).
6. Spin up the **Driver App Metro Bundler** (`npm run start`).
