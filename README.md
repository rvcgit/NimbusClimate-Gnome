# Nimbus Climate

## Architecture

Nimbus Climate is a GNOME Shell extension for the NimbusCore-Weather engine.

A Python weather engine runs periodically, with a default refresh interval of 900 seconds (15 minutes). Its responsibility is to fetch the weather data and store it as a JSON snapshot under `~/.local/share/`

The panel displays the current temperature and wind speed in m/s.

Clicking the panel item opens the dashboard, revealing more details with a touch of tagline that stays in sync with the weather.

- AQI (Air Quality Index): An option many would like to view on demand.
- Wind statistics: Direction (the direction the wind is coming from) and speed in m/s.
- Three-day forecast: Handy when planning schedules.
- Lunar phase: A useful tool and reference for many.

## Highlight of this format

The weather engine runs periodically and stores the fetched data in a JSON file.

The weather widget in the panel and the climate details in the on-click dashboard simply read from that JSON snapshot.

The GNOME Shell extension does not fetch weather data itself; it only reads the stored information. This separation makes the extension lightweight while allowing it to present a considerable amount of climate information in one place.

The extension also monitors the snapshot directory for changes, so updated data can be reflected without restarting GNOME Shell.

Purpose for creating this extension

Instead of installing and running different tools for different items, a unified extension displaying the essentials related to climate seemed like an ideal approach.

IMHO, version compatibility should be relatively straightforward because the extension only consumes data from the JSON snapshot. Of course, any changes to the snapshot's structure should remain compatible with what the extension expects.

Further, the dashboard (the on-click popup) has been customised to be easy on the eyes, displaying the information in the same climate-control-room ambience.

Hope you like it!

## How it works

The main engine is `weather_air_engine.py`
The engine is included in this repository under the `engine/` directory.

Create a shell script named `~/.bin/weather_gnome.sh`, or place it in any binary directory already available in your `$PATH`.

The following is a simple launcher example:
```bash

#!/usr/bin/env sh

engine="$HOME/.bin/weather_air_engine.py"

# Edit the interval to suit your needs.
# Preferably, do not set it below 900 seconds.
interval=900

while :; do
    python3 "$engine"
    sleep "$interval"
done
```

Make the launcher executable:
```bash
chmod a+x ~/.bin/weather_gnome.sh
```
Start the launcher:
```bash
~/.bin/weather_gnome.sh &
```

The launcher continues running until stopped. The interval is the sleep time after each engine run, so the actual time between refresh starts will also include the time taken by the engine.

## Nimbus in action
Tested on GNOME 48 and 51; Declared compatible with 48-51.
![Nimbus Climate Popup](images/preview_popup.png)

## Directory Structure

```text
## Directory Structure

```text
HOME/
├── .bin/
│   ├── weather_gnome.sh
│   └── weather_air_engine.py
│
└── .local/
    └── share/
        ├── gnome-shell/
        │   └── extensions/
        │       └── nimbuscore-weather@aarvicee/
        │
        └── nimbuscore-weather/
            └── weather_snapshot.json
```

## Install Instructions
Clone the repository and rename to shell conventions
```bash
git clone https://github.com/rvcgit/NimbusClimate-Gnome ~/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee
```
Place the weather_air_engine to $PATH [ i use `~/.bin`  ]
```bash
mkdir -p ~/.bin
cp ~/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee/engine/weather_air_engine.py ~/.bin/
chmod a+x ~/.bin/weather_air_engine.py
```
### For Automated Install; Open terminal and run the `install.sh` from the extension directory; the script automatically checks for dependencies, installs and activates.
```bash
cd ~/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee &&
chmod a+x install.sh && ./install.sh
```
### For Automatic removal; Open terminal and run the `uninstall.sh` from the extension directory; script cleanly removes but the dependencies python, requests and fonts are retained
```bash
cd ~/.local/share/gnome-shell/extensions/nimbuscore-weather@aarvicee
chmod a+x uninstall.sh $$ ./uninstall.sh
```
## Dependencies

1. Python 3
2. Python Requests: Install the Requests package using your distribution's package manager. The package name may vary (for example, "python-requests" or "python3-requests").
3. Fonts: JetBrainsMono Nerd Font and Caviar Dreams are recommended for the intended appearance. The system's fallback fonts may be used if these are unavailable.
