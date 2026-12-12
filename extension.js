import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import GLib from 'gi://GLib';
import * as PopupMenu from
    'resource:///org/gnome/shell/ui/popupMenu.js';


const CACHE_PATH = GLib.build_filenamev([
    GLib.get_user_data_dir(),
    'nimbuscore-weather',
    'weather_snapshot.json'
    ]);
export default class NimbusCoreWeather extends Extension {

enable() {
    this._indicator = new PanelMenu.Button(0.0, 'NimbusCore Weather');

    this._label = new St.Label({
        text: 'NimbusCore',
        y_align: Clutter.ActorAlign.CENTER,
    });

    this._indicator.add_child(this._label);

    try {
        Main.panel.addToStatusArea(
            this.uuid,
            this._indicator,
            0,
            'center'
        );
    } catch (error) {
        console.error(`NimbusCore: registration failed: ${error}`);
        throw error;
    }

    // Load stylesheet
    this._stylesheet = this.dir.get_child('style.css');

    St.ThemeContext.get_for_stage(global.stage)
        .get_theme()
        .load_stylesheet(this._stylesheet);

    // Build popup after stylesheet is loaded
    this._buildPopup();

    // Monitor NimbusCore persistent snapshot directory
    this._directory = Gio.File.new_for_path(
        GLib.build_filenamev([
            GLib.get_user_data_dir(),
            'nimbuscore-weather'
        ])
    );

    this._monitor = this._directory.monitor_directory(
        Gio.FileMonitorFlags.NONE,
        null
    );

    this._monitorId = this._monitor.connect(
        'changed',
        (_monitor, file, otherFile) => {
            const matches = [file, otherFile].some(
                item => item?.get_basename() === 'weather_snapshot.json'
            );

            if (matches) {
                this._updateLabel();
                this._updatePopup();
            }
        }
    );

    // Load initial data
    this._updateLabel();
}

_buildPopup() {
    const section = new PopupMenu.PopupMenuSection();
    section.actor.add_style_class_name('nimbus-popup');

    const heading = new St.Label({
        text: 'Nimbus Climate',
        style_class: 'nimbus-heading'
    });
    section.actor.add_child(heading);

    const tagline = new St.Label({
        text: 'The sky is...',
        style_class: 'nimbus-tagline'
    });
    section.actor.add_child(tagline);

    const weather = new St.Label({
        text: 'Waiting for the clouds...',
        style_class: 'nimbus-weather'
    });
    section.actor.add_child(weather);

    const apparent = new St.Label({
        text: 'Feels like: --°C',
        style_class: 'nimbus-details'
    });
    section.actor.add_child(apparent);

    const aqi = new St.Label({
        text: '♨ AQI: Unavailable',
        style_class: 'nimbus-aqi'
    });
    section.actor.add_child(aqi);

    const wind = new St.Label({
        text: '💨 Wind: Unavailable',
        style_class: 'nimbus-wind'
    });
    section.actor.add_child(wind);

    const forecastHeading = new St.Label({
        text: 'Three-Day Forecast',
        style_class: 'nimbus-heading'
    });
    section.actor.add_child(forecastHeading);

    const forecastDetails = new St.Label({
        text: 'Forecast unavailable',
        style_class: 'nimbus-forecast'
    });
    section.actor.add_child(forecastDetails);

    const lunarHeading = new St.Label({
        text: 'Lunar Watch',
        style_class: 'nimbus-heading'
    });
    section.actor.add_child(lunarHeading);

    const lunarDetails = new St.Label({
        text: 'Waiting for lunar data...',
        style_class: 'nimbus-details'
    });
    section.actor.add_child(lunarDetails);

    this._popupLabels = {
        tagline,
        weather,
        apparent,
        aqi,
        wind,
        forecastHeading,
        forecastDetails,
        lunarHeading,
        lunarDetails
    };

    this._indicator.menu.addMenuItem(section);

    this._updatePopup();
}

_updatePopup() {
    const data = this._readWeatherData();

    if (!data || !this._popupLabels)
        return;

    const current = data.current ?? {};
    const aqi = data.aqi ?? {};

    const temp = current.temperature ?? '--';
    const apparent = current.apparent_temperature ?? '--';
    const condition = current.condition ?? 'Unknown';
    const icon = current.weather_icon ?? '🌤️';
    const wind = data.wind ?? 'Unavailable';

    const aqiValue = aqi.value ?? '--';
    const aqiCondition = aqi.condition ?? 'Unknown';

    const taglines = {
        'Clear': 'A clear sky, with secrets of its own...',
        'Clouds': 'The clouds are plotting something...',
        'Rain': 'Rain has entered the chat...',
        'Thunderstorm': 'The sky is having a tantrum...',
        'Snow': 'The sky is making snow angels...',
        'New Moon': 'The night keeps a secret...',
        'Waxing Crescent': 'A little light finds its way...',
        'First Quarter': 'Halfway between mystery and brilliance...',
        'Waxing Gibbous': 'The night is gathering its glow...',
        'Full Moon': 'Tonight, the Moon takes centre stage...',
        'Waning Gibbous': 'Even brilliance learns to rest...',
        'Last Quarter': 'Every ending carries a beginning...',
        'Waning Crescent': 'A quiet farewell to the night...'
    };

    const key = Object.keys(taglines).find(
        item => condition.toLowerCase().includes(item.toLowerCase())
    );

    const tagline = key
        ? taglines[key]
        : 'Not my circus, not my cumulonimbus.';

    this._popupLabels.tagline.set_text(tagline);

    this._popupLabels.weather.set_text(
        `${icon}  ${temp}°C  ·  ${condition}`
    );

    this._popupLabels.apparent.set_text(
        `Feels like: ${apparent}°C`
    );

    const aqiIcon = aqi.icon ?? '♨';

    this._popupLabels.aqi.set_text(
        `${aqiIcon} AQI: ${aqiValue} · ${aqiCondition}`
    );

    this._popupLabels.wind.set_text(
        `💨 Wind: ${wind}`
    );
    
    // Three-Day Forecast
    const forecast = Array.isArray(data.forecast)
        ? data.forecast.slice(0, 3)
        : [];

    this._popupLabels.forecastDetails.set_text(
        forecast.length
            ? forecast.join('\n')
            : 'Forecast unavailable'
    );

// Lunar Watch
    const lunar = data.lunar_watch ?? {};
    const newMoon = lunar.new_moon;
    const fullMoon = lunar.full_moon;

    const moonText = data.moon ?? '';

    const phaseNames = [
        'Waxing Crescent',
        'First Quarter',
        'Waxing Gibbous',
        'Full Moon',
        'Waning Gibbous',
        'Last Quarter',
        'Waning Crescent',
        'New Moon'
    ];

    const phaseKey = phaseNames.find(
        phase => moonText.toLowerCase().includes(phase.toLowerCase())
    );

    let lunarText;

    if (newMoon) {
        lunarText =
            `🌑 ${newMoon.event}: ${newMoon.countdown}\n${taglines['New Moon']}`;
    } else if (fullMoon) {
        lunarText =
            `🌕 ${fullMoon.event}: ${fullMoon.countdown}\n${taglines['Full Moon']}`;
    } else if (phaseKey) {
        lunarText = `${moonText}\n${taglines[phaseKey]}`;
    } else {
        lunarText = 'Moon phase unavailable';
    }

    this._popupLabels.lunarDetails.set_text(lunarText);
}

    _updateLabel() {
            const weatherData = this._readWeatherData();

        if (!weatherData || !this._label)
            return;

        const current = weatherData.current ?? {};
        const icon = current.weather_icon ?? '';

        const temp = current.temperature !== undefined
        ? `${Math.round(current.temperature)}°C`
        : '--';

        const wind = weatherData.wind ?? '';

        const parts = [icon, temp];

        if (wind)
        parts.push(`💨 ${wind}`);

        this._label.set_text(parts.join(' · '));
    }

    _readWeatherData() {
        const file = Gio.File.new_for_path(CACHE_PATH);

        try {
            const [success, contents] = file.load_contents(null);

            if (!success)
                return null;

            const decoder = new TextDecoder('utf-8');

            return JSON.parse(decoder.decode(contents));

        } catch (error) {
            console.error(`NimbusCore: ${error.message}`);
            return null;
        }
    }

    disable() {
        if (this._monitor) {
            this._monitor.disconnect(this._monitorId);
            this._monitor.cancel();
            this._monitor = null;
        }
        
        if (this._stylesheet) {
        St.ThemeContext.get_for_stage(global.stage)
        .get_theme()
        .unload_stylesheet(this._stylesheet);
        this._stylesheet = null;
    }

        this._indicator?.destroy();

        this._indicator = null;
        this._label = null;
        this._directory = null;
    }
}
