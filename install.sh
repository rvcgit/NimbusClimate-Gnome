#!/usr/bin/env sh

### AUTOMATED INSTALL SCRIPT for gnome-shell-extension-nimbuscore-weather@aarvicee
### It is presumed that the Folder "NimbusClimate-Gnome" is cloned into the path "$HOME/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee"

## CHECK IF GNOME-SHELL IS AVAILBLE; ELSE EXIT
        if ! command -v gnome-shell >/dev/null 2>&1; then
            echo "GNOME Shell not found. Nimbus Climate requires GNOME Shell."
            exit 1
        fi
## gnome-shell version check for compatibility to install
EXT_DIR="$HOME/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee"
METADATA="$EXT_DIR/metadata.json"

SHELL_VERSION=$(gnome-shell --version | awk '{print $3}')
SHELL_MAJOR=${SHELL_VERSION%%.*}

        if [ ! -f "$METADATA" ]; then
            echo "Error: metadata.json not found."
            exit 1
        fi

SUPPORTED=$(sed -n '/"shell-version"[[:space:]]*:/,/]/p' "$METADATA" |
            grep -oE '"[0-9]+"' | tr -d '"')

        if printf '%s\n' "$SUPPORTED" | grep -qx "$SHELL_MAJOR"; then
            echo "GNOME Shell $SHELL_VERSION is supported."
        else
            echo "Unsupported GNOME Shell version: $SHELL_VERSION"
            exit 1
        fi


## CHECK FOR DEPENDANCIES AND INSTALL IF NOTAVAILABLE

        if command -v python3 > /dev/null 2>&1 && python3 -c "import requests" >/dev/null 2>&1; then
            echo "Dependencies are available"
        else

# Install Python 3 & venv Support ---
    install_python() {
        OS_NAME=$(uname -s)
        printf "python3 (or venv module) missing. Detecting package manager on %s...\n" "$OS_NAME"

        if command -v apt-get >/dev/null 2>&1; then
            # Debian / Ubuntu
            run_as_root apt-get update -qq
            run_as_root apt-get install -y -qq python3 python3-pip python3-venv
        elif command -v dnf >/dev/null 2>&1; then
            # Fedora / RHEL 8+ / Rocky / Alma
            run_as_root dnf install -y -q python3 python3-pip
        elif command -v yum >/dev/null 2>&1; then
            # CentOS 7 / Older RHEL
            run_as_root yum install -y -q python3 python3-pip
        elif command -v pacman >/dev/null 2>&1; then
            # Arch Linux
            run_as_root pacman -Sy --noconfirm --needed python python-pip
        elif command -v zypper >/dev/null 2>&1; then
            # openSUSE
            run_as_root zypper --non-interactive install python3 python3-pip
        elif command -v apk >/dev/null 2>&1; then
            # Alpine Linux
            run_as_root apk add --no-cache python3 py3-pip
        elif command -v pkg >/dev/null 2>&1 && [ "$OS_NAME" = "FreeBSD" ]; then
            # FreeBSD
            run_as_root pkg install -y python3
        elif command -v pkg_add >/dev/null 2>&1; then
            # OpenBSD / NetBSD
            run_as_root pkg_add python3
        elif command -v pkg >/dev/null 2>&1 && [ "$OS_NAME" = "SunOS" ]; then
            # OpenIndiana (illumos)
            run_as_root pkg install --accept runtime/python-39 || run_as_root pkg install --accept python-39
        else
            printf "Error: Unsupported OS/package manager. Install Python 3 manually.\n" >&2
        exit 1
        fi
}
    install_python

        fi
        
        
## Check for Font family [ JetBrainsMono Nerd Fonts for the weather glyphs  ]
        
check_font() {
    if fc-list : family | grep -qi "$1"; then
        printf "[OK] %s is installed.\n" "$1"
    else
        printf "[WARNING] %s is missing.\n" "$1"
        return 1
    fi
}

install_jetbrains_font() {
    mkdir -p "$HOME/.local/share/fonts/JetBrainsMonoNerdFont"

    curl -fL \
    "https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/JetBrainsMono.tar.xz" \
    -o /tmp/JetBrainsMono.tar.xz

    tar -xf /tmp/JetBrainsMono.tar.xz \
    -C "$HOME/.local/share/fonts/JetBrainsMonoNerd"

    fc-cache -f
}
check_font "JetBrainsMono Nerd Font" || install_jetbrains_font

# Install Nimbus weather engine
mkdir -p "$HOME/.bin"

mv "$EXT_DIR/engine/weather_air_engine.py" \
   "$HOME/.bin/weather_air_engine.py"

chmod +x "$HOME/.bin/weather_air_engine.py"

# Create Nimbus launcher
cat > "$HOME/.bin/nimbus_start.sh" <<'EOF'
#!/usr/bin/env sh

ENGINE="$HOME/.bin/weather_air_engine.py"

while true; do
    # Wait until internet connectivity is available
    until curl -fsS --connect-timeout 5 --max-time 10 \
        https://www.google.com/generate_204 >/dev/null 2>&1
    do
        sleep 60
    done

    # Refresh climate data
    python3 "$ENGINE" --once

    # Wait 15 minutes before next refresh
    sleep 900
done
EOF

chmod +x "$HOME/.bin/nimbus_start.sh"

# Create Nimbus systemd user service
SERVICE_DIR="$HOME/.config/systemd/user"

mkdir -p "$SERVICE_DIR"

cat > "$SERVICE_DIR/nimbus-weather.service" <<'EOF'
[Unit]
Description=Nimbus Climate Weather Engine
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=%h/.bin/nimbus_start.sh
Restart=on-failure
RestartSec=10

[Install]
WantedBy=default.target
EOF

# Activate Nimbus service
systemctl --user daemon-reload
systemctl --user enable --now nimbus-weather.service

echo "Nimbus Climate service installed successfully."
echo "Logout and Login to restartshell"
echo "If not visiblein panel; check extension-manager to activate user-extensions"

echo "Nimbus weather engine installed."
