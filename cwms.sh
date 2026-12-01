#!/bin/bash

# Get script directory and parent directory for relative paths
PROJECT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PARENT_DIR="$( dirname "$PROJECT_DIR" )"
IMAGE_DIR="$PARENT_DIR/Image"

# Function to clear screen
clear_screen() {
    clear
}

# Function to detect and launch terminal tabs
launch_terminals() {
    local mode=$1 # "dev" or "prod"
    
    # Start VietnamMap (OSRM Engine) via Docker
    echo "Starting VietnamMap (OSRM Engine) via Docker..."
    cd "$PROJECT_DIR/VietnamMap"
    docker compose up -d
    cd "$PROJECT_DIR"

    # Start Mosquitto Broker (MQTT) via Docker
    echo "Starting Mosquitto Broker (MQTT) via Docker..."
    cd "$PROJECT_DIR/MQTT-Bridge"
    docker compose up -d mosquitto
    cd "$PROJECT_DIR"

    # API Command
    local api_cmd="export PATH=\$PATH:\$HOME/.dotnet:\$HOME/.dotnet/tools:\$HOME/node-v20.14.0-linux-x64/bin && export DOTNET_ROOT=\$HOME/.dotnet && dotnet watch --launch-profile http"
    if [ "$mode" = "prod" ]; then
        api_cmd="export PATH=\$PATH:\$HOME/.dotnet:\$HOME/.dotnet/tools:\$HOME/node-v20.14.0-linux-x64/bin && export DOTNET_ROOT=\$HOME/.dotnet && export ASPNETCORE_ENVIRONMENT=Production && dotnet run --configuration Release --launch-profile http"
    fi

    # Web Dashboard Command
    local web_cmd="export PATH=\$PATH:\$HOME/node-v20.14.0-linux-x64/bin && npm run dev"
    if [ "$mode" = "prod" ]; then
        web_cmd="export PATH=\$PATH:\$HOME/node-v20.14.0-linux-x64/bin && npm run start -- -p 6633"
    fi

    # Node Server Command
    local node_cmd="export PATH=\$PATH:\$HOME/node-v20.14.0-linux-x64/bin && npx nodemon index.js"
    if [ "$mode" = "prod" ]; then
        node_cmd="export PATH=\$PATH:\$HOME/node-v20.14.0-linux-x64/bin && node index.js"
    fi

    # Driver App Command (Only for dev)
    local app_cmd="export PATH=\$PATH:\$HOME/node-v20.14.0-linux-x64/bin && npx expo run:android"

    # Terminal Launcher Detection
    if command -v ptyxis >/dev/null 2>&1; then
        echo "Launching tabs using Ptyxis..."
        if [ "$mode" = "dev" ]; then
            ptyxis -d "$PROJECT_DIR/CWMS API" -T "CWMS API" --new-window -- bash -c "$api_cmd; exec bash" &
            sleep 2.0
            ptyxis -d "$PROJECT_DIR/Admin dashboard WebApp" -T "Admin Dashboard" --tab -- bash -c "$web_cmd; exec bash"
            sleep 0.5
            ptyxis -d "$PROJECT_DIR/MQTT-Bridge" -T "Node Server" --tab -- bash -c "$node_cmd; exec bash"
            sleep 0.5
            ptyxis -d "$PROJECT_DIR/DriverApp_Expo" -T "Driver App" --tab -- bash -c "$app_cmd; exec bash"
        else
            ptyxis -d "$PROJECT_DIR/CWMS API" -T "CWMS API" --new-window -- bash -c "$api_cmd; exec bash" &
            sleep 2.0
            ptyxis -d "$PROJECT_DIR/Admin dashboard WebApp" -T "Admin Dashboard" --tab -- bash -c "$web_cmd; exec bash"
            sleep 0.5
            ptyxis -d "$PROJECT_DIR/MQTT-Bridge" -T "Node Server" --tab -- bash -c "$node_cmd; exec bash"
        fi
    elif command -v gnome-terminal >/dev/null 2>&1; then
        echo "Launching tabs using Gnome Terminal..."
        if [ "$mode" = "dev" ]; then
            gnome-terminal \
                --tab --title="CWMS API" --working-directory="$PROJECT_DIR/CWMS API" -- sh -c "$api_cmd; exec bash" \
                --tab --title="Admin Dashboard" --working-directory="$PROJECT_DIR/Admin dashboard WebApp" -- sh -c "$web_cmd; exec bash" \
                --tab --title="Node Server" --working-directory="$PROJECT_DIR/MQTT-Bridge" -- sh -c "$node_cmd; exec bash" \
                --tab --title="Driver App" --working-directory="$PROJECT_DIR/DriverApp_Expo" -- sh -c "$app_cmd; exec bash"
        else
            gnome-terminal \
                --tab --title="CWMS API" --working-directory="$PROJECT_DIR/CWMS API" -- sh -c "$api_cmd; exec bash" \
                --tab --title="Admin Dashboard" --working-directory="$PROJECT_DIR/Admin dashboard WebApp" -- sh -c "$web_cmd; exec bash" \
                --tab --title="Node Server" --working-directory="$PROJECT_DIR/MQTT-Bridge" -- sh -c "$node_cmd; exec bash"
        fi
    elif command -v konsole >/dev/null 2>&1; then
        echo "Launching tabs using Konsole..."
        if [ "$mode" = "dev" ]; then
            konsole --new-tab --workdir "$PROJECT_DIR/CWMS API" -e sh -c "$api_cmd" &
            konsole --new-tab --workdir "$PROJECT_DIR/Admin dashboard WebApp" -e sh -c "$web_cmd" &
            konsole --new-tab --workdir "$PROJECT_DIR/MQTT-Bridge" -e sh -c "$node_cmd" &
            konsole --new-tab --workdir "$PROJECT_DIR/DriverApp_Expo" -e sh -c "$app_cmd" &
        else
            konsole --new-tab --workdir "$PROJECT_DIR/CWMS API" -e sh -c "$api_cmd" &
            konsole --new-tab --workdir "$PROJECT_DIR/Admin dashboard WebApp" -e sh -c "$web_cmd" &
            konsole --new-tab --workdir "$PROJECT_DIR/MQTT-Bridge" -e sh -c "$node_cmd" &
        fi
    elif command -v xterm >/dev/null 2>&1; then
        echo "Launching background processes using Xterm windows..."
        xterm -title "CWMS API" -hold -e "cd '$PROJECT_DIR/CWMS API' && $api_cmd" &
        xterm -title "Admin Dashboard" -hold -e "cd '$PROJECT_DIR/Admin dashboard WebApp' && $web_cmd" &
        xterm -title "Node Server" -hold -e "cd '$PROJECT_DIR/MQTT-Bridge' && $node_cmd" &
        if [ "$mode" = "dev" ]; then
            xterm -title "Driver App" -hold -e "cd '$PROJECT_DIR/DriverApp_Expo' && $app_cmd" &
        fi
    else
        echo "No supported graphical terminal (ptyxis, gnome-terminal, konsole, xterm) detected."
        echo "Running services in the background and piping to log files..."
        
        nohup sh -c "cd '$PROJECT_DIR/CWMS API' && $api_cmd" > "$PROJECT_DIR/api.log" 2>&1 &
        echo " -> API started (Log: api.log, PID: $!)"
        
        nohup sh -c "cd '$PROJECT_DIR/Admin dashboard WebApp' && $web_cmd" > "$PROJECT_DIR/admin.log" 2>&1 &
        echo " -> Admin Dashboard started (Log: admin.log, PID: $!)"
        
        nohup sh -c "cd '$PROJECT_DIR/MQTT-Bridge' && $node_cmd" > "$PROJECT_DIR/bridge.log" 2>&1 &
        echo " -> Node Server started (Log: bridge.log, PID: $!)"
        
        if [ "$mode" = "dev" ]; then
            nohup sh -c "cd '$PROJECT_DIR/DriverApp_Expo' && $app_cmd" > "$PROJECT_DIR/driver.log" 2>&1 &
            echo " -> Driver App started (Log: driver.log, PID: $!)"
        fi
        
        echo "Use 'kill' to stop background jobs."
    fi
}

show_menu() {
    clear_screen
    echo "======================================================"
    echo "          CONTAINER WAREHOUSE MANAGEMENT SYSTEM"
    echo "======================================================"
    echo " 1. Setup & Installation (Restore packages, Seed DB)"
    echo " 2. Run in DEVELOPMENT Mode (watch/hot-reload)"
    echo " 3. Run in PRODUCTION Mode (release/optimized)"
    echo " 4. Exit"
    echo "======================================================"
    read -p "Enter your choice (1-4): " opt
    
    case $opt in
        1)
            setup_project
            ;;
        2)
            clear_screen
            echo "Starting CWMS in DEVELOPMENT mode..."
            launch_terminals "dev"
            read -p "Press Enter to return to menu..."
            ;;
        3)
            clear_screen
            echo "Starting CWMS in PRODUCTION mode..."
            launch_terminals "prod"
            read -p "Press Enter to return to menu..."
            ;;
        4)
            clear_screen
            echo "Goodbye!"
            exit 0
            ;;
        *)
            show_menu
            ;;
    esac
}

setup_project() {
    clear_screen
    echo "[1/5] Checking/Creating Image folder ($IMAGE_DIR)..."
    if [ ! -d "$IMAGE_DIR" ]; then
        mkdir -p "$IMAGE_DIR"
        echo "      ✔ Created directory $IMAGE_DIR"
    else
        echo "      ✔ Directory already exists"
    fi
    echo ""

    echo "[2/5] Starting PostgreSQL database container..."
    cd "$PROJECT_DIR"
    docker compose up -d postgres
    echo "      Waiting for PostgreSQL to start up (5s)..."
    sleep 5
    echo ""

    echo "[3/5] Restoring NuGet packages for CWMS API..."
    cd "$PROJECT_DIR/CWMS API"
    if dotnet restore "CWMS API.csproj"; then
        echo "      ✔ Restore successful"
    else
        echo "      ✘ NuGet restore failed. Verify .NET SDK 8.0 installation."
        read -p "Press Enter to return to menu..."
        return
    fi
    echo ""

    echo "[4/5] Applying database migrations (EF Core Update)..."
    if dotnet ef database update; then
        echo "      ✔ Database updated successfully"
    else
        echo "      ✘ EF Core migration failed. Verify Database settings in appsettings.json."
        read -p "Press Enter to return to menu..."
        return
    fi
    echo ""

    echo "      Seeding database tables..."
    docker exec -i cwms-postgres psql -U postgres -d CWMS < "$PROJECT_DIR/DatabaseScripts/Seed/seed_roles_users.sql" >/dev/null
    docker exec -i cwms-postgres psql -U postgres -d CWMS < "$PROJECT_DIR/DatabaseScripts/Seed/seed_contracts.sql" >/dev/null
    docker exec -i cwms-postgres psql -U postgres -d CWMS < "$PROJECT_DIR/DatabaseScripts/Seed/seed_jobs.sql" >/dev/null
    docker exec -i cwms-postgres psql -U postgres -d CWMS < "$PROJECT_DIR/DatabaseScripts/Seed/seed_2000_containers.sql" >/dev/null
    echo "      ✔ Seeding completed"
    echo ""

    echo "[5/5] Installing NPM dependencies..."
    echo "      Installing Admin Dashboard..."
    cd "$PROJECT_DIR/Admin dashboard WebApp"
    if npm install; then
        echo "      ✔ Admin Dashboard npm install successful"
    else
        echo "      ✘ npm install failed for Admin Dashboard."
        read -p "Press Enter to return to menu..."
        return
    fi
    echo ""

    echo "======================================================"
    echo "  ✔ Setup completed successfully!"
    echo "======================================================"
    echo "  Tài khoản đăng nhập hệ thống (Mật khẩu: 123456):"
    echo "  1. Admin      : admin (email: admin@cwms.com)"
    echo "  2. Dispatcher : dispatcher (email: dispatcher@cwms.com)"
    echo "  3. Driver     : driver (email: driver@cwms.com)"
    echo "  4. Gatekeeper : gatekeeper (email: gatekeeper@cwms.com)"
    echo "======================================================"
    read -p "Press Enter to return to menu..."
}

# Run the menu loop
while true; do
    show_menu
done
