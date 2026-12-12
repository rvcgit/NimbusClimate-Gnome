#!/usr/bin/env sh

UUID="nimbuscore-weather@aarvicee"
SERVICE="nimbus-weather.service"

echo "Stopping Nimbus Climate..."

# Disable and stop systemd service
systemctl --user disable --now "$SERVICE" 2>/dev/null || true

# Remove systemd service file
rm -f "$HOME/.config/systemd/user/$SERVICE"

# Reload systemd
systemctl --user daemon-reload
systemctl --user reset-failed "$SERVICE" 2>/dev/null || true

# Disable GNOME extension
gnome-extensions disable "$UUID" 2>/dev/null || true

# Remove GNOME extension directory
rm -rf "$HOME/.local/share/gnome-shell/extensions/$UUID"

# Remove Nimbus Python scripts
rm -f "$HOME/.bin/weather_air_engine.py"
rm -f "$HOME/.bin/nimbus_start.sh"

echo "Nimbus Climate uninstalled successfully."
echo "Python, Requests, fonts and system icons have been preserved."
