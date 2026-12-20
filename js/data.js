/* ==========================================================================
   Meridian Weather — City Metadata, WMO Code Mapping & Offline Fallback
   ========================================================================== */
(function (global) {
  const CITIES = {
    lahore: {
      id: 'lahore',
      name: 'Lahore',
      country: 'Pakistan',
      countryCode: 'PK',
      region: 'Punjab',
      lat: 31.5204,
      lon: 74.3587,
      coordsLabel: '31.52° N, 74.36° E',
      timezone: 'Asia/Karachi',
      tzAbbr: 'PKT',
      accentVar: '#f59e0b'
    },
    london: {
      id: 'london',
      name: 'London',
      country: 'United Kingdom',
      countryCode: 'UK',
      region: 'Greater London',
      lat: 51.5072,
      lon: -0.1276,
      coordsLabel: '51.51° N, 0.13° W',
      timezone: 'Europe/London',
      tzAbbr: 'GMT',
      accentVar: '#38bdf8'
    }
  };

  const WMO_CODES = {
    0: { label: 'Clear Sky', icon: 'clear', mood: 'clear' },
    1: { label: 'Mostly Clear', icon: 'clear', mood: 'clear' },
    2: { label: 'Partly Cloudy', icon: 'partly-cloudy', mood: 'clear' },
    3: { label: 'Overcast', icon: 'cloudy', mood: 'fog' },
    45: { label: 'Foggy', icon: 'fog', mood: 'fog' },
    48: { label: 'Freezing Fog', icon: 'fog', mood: 'fog' },
    51: { label: 'Light Drizzle', icon: 'drizzle', mood: 'rain' },
    53: { label: 'Moderate Drizzle', icon: 'drizzle', mood: 'rain' },
    55: { label: 'Dense Drizzle', icon: 'drizzle', mood: 'rain' },
    56: { label: 'Freezing Drizzle', icon: 'drizzle', mood: 'rain' },
    57: { label: 'Heavy Freezing Drizzle', icon: 'rain', mood: 'rain' },
    61: { label: 'Light Rain', icon: 'rain', mood: 'rain' },
    63: { label: 'Moderate Rain', icon: 'rain', mood: 'rain' },
    65: { label: 'Heavy Rain', icon: 'rain', mood: 'rain' },
    66: { label: 'Light Freezing Rain', icon: 'rain', mood: 'rain' },
    67: { label: 'Heavy Freezing Rain', icon: 'rain', mood: 'rain' },
    71: { label: 'Light Snow', icon: 'snow', mood: 'fog' },
    73: { label: 'Moderate Snow', icon: 'snow', mood: 'fog' },
    75: { label: 'Heavy Snow', icon: 'snow', mood: 'fog' },
    77: { label: 'Snow Grains', icon: 'snow', mood: 'fog' },
    80: { label: 'Rain Showers', icon: 'rain', mood: 'rain' },
    81: { label: 'Moderate Showers', icon: 'rain', mood: 'rain' },
    82: { label: 'Heavy Showers', icon: 'rain', mood: 'storm' },
    85: { label: 'Snow Showers', icon: 'snow', mood: 'fog' },
    86: { label: 'Heavy Snow Showers', icon: 'snow', mood: 'fog' },
    95: { label: 'Thunderstorm', icon: 'storm', mood: 'storm' },
    96: { label: 'Storm with Hail', icon: 'storm', mood: 'storm' },
    99: { label: 'Severe Thunderstorm', icon: 'storm', mood: 'storm' }
  };

  function describeCode(code) {
    return WMO_CODES[code] || { label: 'Variable Clouds', icon: 'cloudy', mood: 'clear' };
  }

  function windCompass(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
  }

  function uvCategory(uv) {
    if (uv < 3) return 'Low';
    if (uv < 6) return 'Moderate';
    if (uv < 8) return 'High';
    if (uv < 11) return 'Very High';
    return 'Extreme';
  }

  function buildAdvisory(weatherData) {
    const c = weatherData.current;
    const today = weatherData.daily[0];
    const cond = describeCode(c.weatherCode);

    if (cond.mood === 'storm') {
      return 'Thunderstorm activity in the forecast — consider postponing outdoor travel and carry waterproof gear.';
    }
    if (today.precipProbMax >= 60) {
      return `High chance of rain (${Math.round(today.precipProbMax)}%) today — an umbrella and water-resistant jacket are recommended.`;
    }
    if (cond.icon === 'fog') {
      return 'Reduced visibility with misty or foggy patches — allow extra travel time during early morning and late evening hours.';
    }
    if (c.temp >= 34) {
      return `Very warm conditions at ${Math.round(c.temp)}°C — stay hydrated and avoid prolonged midday sun exposure.`;
    }
    if (c.temp <= 6) {
      return `Chilly conditions at ${Math.round(c.temp)}°C (feels like ${Math.round(c.feelsLike)}°C) — dress in warm layers, especially after sunset.`;
    }
    if (today.uvMax >= 6) {
      return `Comfortable temperatures with elevated UV (peak ${today.uvMax.toFixed(1)}) — sunglasses and SPF are advised around noon.`;
    }
    return `Pleasant day ahead between ${Math.round(today.tempMin)}°C and ${Math.round(today.tempMax)}°C with ${today.windMax.toFixed(0)} km/h peak breezes.`;
  }

  /* Date formatter helper producing YYYY-MM-DD in city local timezone */
  function cityDateParts(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false
    }).formatToParts(date);
    const map = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    return {
      isoDate: `${map.year}-${map.month}-${map.day}`,
      hour: Number(map.hour === '24' ? 0 : map.hour)
    };
  }

  function addDaysIso(isoDate, days) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
  }

  /* Seasonal fallback dataset strictly in Celsius when offline / API unreachable */
  function buildFallbackForecast(cityId) {
    const city = CITIES[cityId];
    const now = new Date();
    const { isoDate: startIso, hour: currentHour } = cityDateParts(now, city.timezone);
    const month = Number(startIso.slice(5, 7)); // 1..12

    // Seasonal base high/low curve (realistic climate profiles for Lahore & London)
    const lahoreMonthly = [
      [19, 6], [22, 9], [28, 14], [34, 20], [39, 25], [40, 27],
      [36, 27], [35, 26], [35, 24], [32, 18], [26, 12], [20, 7]
    ];
    const londonMonthly = [
      [8, 3], [9, 3], [12, 5], [14, 7], [18, 10], [21, 13],
      [23, 15], [23, 15], [20, 12], [15, 9], [11, 6], [9, 4]
    ];

    const [baseHigh, baseLow] = (cityId === 'lahore' ? lahoreMonthly : londonMonthly)[month - 1];

    const pattern = cityId === 'lahore'
      ? [
          { dH: 0, dL: 0, code: 1, rain: 5, precip: 0.0, wind: 9, hum: 58, uv: 3.8 },
          { dH: 1, dL: 1, code: 0, rain: 0, precip: 0.0, wind: 8, hum: 52, uv: 4.1 },
          { dH: -1, dL: 0, code: 45, rain: 10, precip: 0.0, wind: 7, hum: 71, uv: 2.9 },
          { dH: 1, dL: -1, code: 2, rain: 10, precip: 0.0, wind: 11, hum: 54, uv: 3.6 },
          { dH: 2, dL: 1, code: 0, rain: 5, precip: 0.0, wind: 10, hum: 48, uv: 4.2 },
          { dH: 0, dL: 2, code: 3, rain: 25, precip: 0.6, wind: 14, hum: 64, uv: 2.4 },
          { dH: -2, dL: 0, code: 2, rain: 15, precip: 0.2, wind: 12, hum: 59, uv: 3.2 }
        ]
      : [
          { dH: 0, dL: 1, code: 3, rain: 40, precip: 1.2, wind: 19, hum: 82, uv: 1.0 },
          { dH: 1, dL: 2, code: 61, rain: 75, precip: 5.4, wind: 24, hum: 88, uv: 0.7 },
          { dH: -1, dL: 0, code: 2, rain: 20, precip: 0.2, wind: 16, hum: 76, uv: 1.3 },
          { dH: -2, dL: -1, code: 51, rain: 55, precip: 2.1, wind: 21, hum: 85, uv: 0.9 },
          { dH: 0, dL: 1, code: 63, rain: 80, precip: 7.8, wind: 28, hum: 90, uv: 0.6 },
          { dH: 1, dL: 0, code: 2, rain: 15, precip: 0.0, wind: 14, hum: 74, uv: 1.4 },
          { dH: 2, dL: 1, code: 1, rain: 10, precip: 0.0, wind: 13, hum: 71, uv: 1.5 }
        ];

    const daily = [];
    const hourly = [];

    pattern.forEach((p, idx) => {
      const date = addDaysIso(startIso, idx);
      const tMax = Math.round((baseHigh + p.dH) * 10) / 10;
      const tMin = Math.round((baseLow + p.dL) * 10) / 10;
      daily.push({
        date,
        tempMax: tMax,
        tempMin: tMin,
        weatherCode: p.code,
        precipProbMax: p.rain,
        precipSum: p.precip,
        windMax: p.wind,
        uvMax: p.uv,
        sunrise: `${date}T${cityId === 'lahore' ? '06:58' : '08:04'}`,
        sunset: `${date}T${cityId === 'lahore' ? '17:04' : '15:52'}`
      });

      for (let h = 0; h < 24; h += 1) {
        // Smooth diurnal sine curve peaking around 15:00 local time
        const phase = ((h - 15) / 24) * Math.PI * 2;
        const factor = (Math.cos(phase) + 1) / 2;
        const temp = Math.round((tMin + (tMax - tMin) * factor) * 10) / 10;
        const hum = Math.min(98, Math.max(30, Math.round(p.hum + (1 - factor) * 14)));
        const rainProb = Math.max(0, Math.min(100, Math.round(p.rain + Math.sin(h / 4 + idx) * 12)));
        const isDay = cityId === 'lahore' ? (h >= 7 && h < 17) : (h >= 8 && h < 16);
        hourly.push({
          time: `${date}T${String(h).padStart(2, '0')}:00`,
          date,
          hour: h,
          temp,
          feelsLike: Math.round((temp - (p.wind > 18 ? 2.4 : 0.8)) * 10) / 10,
          humidity: hum,
          precipProb: rainProb,
          precip: rainProb > 45 ? Math.round((p.precip / 8) * 10) / 10 : 0,
          windSpeed: Math.max(4, Math.round((p.wind * (0.75 + factor * 0.4)) * 10) / 10),
          weatherCode: p.code,
          isDay
        });
      }
    });

    const curHourObj = hourly[currentHour] || hourly[12];
    return {
      cityId,
      city,
      source: 'fallback',
      fetchedAt: now.toISOString(),
      timezoneAbbreviation: city.tzAbbr,
      current: {
        temp: curHourObj.temp,
        feelsLike: curHourObj.feelsLike,
        humidity: curHourObj.humidity,
        windSpeed: curHourObj.windSpeed,
        windDir: cityId === 'lahore' ? 315 : 230,
        pressure: cityId === 'lahore' ? 1018 : 1009,
        precip: curHourObj.precip,
        weatherCode: curHourObj.weatherCode,
        isDay: curHourObj.isDay
      },
      daily,
      hourly
    };
  }

  global.WeatherApp = global.WeatherApp || {};
  global.WeatherApp.data = {
    CITIES,
    CITY_ORDER: ['lahore', 'london'],
    describeCode,
    windCompass,
    uvCategory,
    buildAdvisory,
    buildFallbackForecast
  };
})(window);
