# Meridian Weather — Lahore & London 7-Day Forecast (°C)

A professional, responsive, zero-dependency weather web application providing live **7-day weather forecasts** for **Lahore (Pakistan)** and **London (United Kingdom)** with all temperatures strictly displayed in **Celsius (°C)**.

## Features

- **Strict Celsius (°C) Display**: Every hero readout, metric card, weekly range bar, hourly chip, comparison table, and interactive SVG chart displays temperatures in degrees Celsius.
- **Lahore & London Deep-Dive Views**:
  - Live local clocks updating every second (`PKT` / `GMT`/`BST`).
  - Current weather hero card with weather-reactive ambient gradients and practical daily advisory.
  - Key meteorological metrics: Feels Like, Humidity, Wind Speed & Direction, UV Index Max, Precipitation, Atmospheric Pressure, and Sunrise/Sunset times.
  - Interactive **7-day forecast list** with proportional temperature range bars — click any day to inspect its full 24-hour temperature and rain probability profile.
- **Side-by-Side Comparison View (`Compare`)**:
  - Snapshot cards and instant delta metrics (`Lahore − London`) for current temperature, 7-day average high, humidity, and wind speed.
  - Interactive dual-city **7-day high/low SVG comparison chart** with hover crosshair tooltips.
  - Day-by-day comparison table across the full week.
- **Live Data + Resilient Offline Mode**:
  - Powered by the free, keyless [Open-Meteo API](https://open-meteo.com/) with explicit `temperature_unit=celsius`, `wind_speed_unit=kmh`, and `precipitation_unit=mm`.
  - 15-minute `localStorage` caching, request timeout handling, manual refresh, and automatic seasonal fallback data when offline.
- **Theme & Accessibility**:
  - Dark & Light mode toggle persisted in `localStorage` (respects `prefers-color-scheme`).
  - Keyboard-accessible segmented tab navigation (`ArrowLeft` / `ArrowRight`) and responsive layout from desktop down to mobile.

## Project Structure

```
├── index.html        # Semantic HTML5 layout & accessibility structure
├── css/
│   └── styles.css    # Design tokens, dark/light themes, responsive grid
└── js/
    ├── icons.js      # Custom inline SVG weather & UI icons
    ├── data.js       # City coordinates, WMO code mapping & seasonal fallback
    ├── api.js        # Open-Meteo client with caching & timeout control
    ├── charts.js     # Responsive SVG spline charts & hover tooltips
    └── app.js        # State management, live clocks & UI rendering
```

## How to Run

Open [index.html](index.html) directly in any modern browser — no build step, server, or API key required.
(Classic script loading is used intentionally so it works seamlessly over both `file://` and `http://`.)
