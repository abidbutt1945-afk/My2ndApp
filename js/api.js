/* ==========================================================================
   Meridian Weather — Open-Meteo Live API Client with Cache & Timeout
   ========================================================================== */
(function (global) {
  const { CITIES, buildFallbackForecast } = global.WeatherApp.data;
  const CACHE_PREFIX = 'meridian_weather_v1_';
  const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
  const REQUEST_TIMEOUT_MS = 8500;

  function buildApiUrl(city) {
    const params = new URLSearchParams({
      latitude: String(city.lat),
      longitude: String(city.lon),
      timezone: city.timezone,
      forecast_days: '7',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm',
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'is_day',
        'precipitation',
        'weather_code',
        'pressure_msl',
        'wind_speed_10m',
        'wind_direction_10m'
      ].join(','),
      hourly: [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'precipitation_probability',
        'precipitation',
        'weather_code',
        'wind_speed_10m',
        'is_day'
      ].join(','),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'sunrise',
        'sunset',
        'uv_index_max',
        'precipitation_sum',
        'precipitation_probability_max',
        'wind_speed_10m_max'
      ].join(',')
    });
    return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  }

  function normalizePayload(cityId, raw) {
    const city = CITIES[cityId];
    const daily = raw.daily.time.map((date, i) => ({
      date,
      tempMax: Number(raw.daily.temperature_2m_max[i]),
      tempMin: Number(raw.daily.temperature_2m_min[i]),
      weatherCode: Number(raw.daily.weather_code[i]),
      precipProbMax: Number(raw.daily.precipitation_probability_max[i] ?? 0),
      precipSum: Number(raw.daily.precipitation_sum[i] ?? 0),
      windMax: Number(raw.daily.wind_speed_10m_max[i] ?? 0),
      uvMax: Number(raw.daily.uv_index_max[i] ?? 0),
      sunrise: raw.daily.sunrise[i],
      sunset: raw.daily.sunset[i]
    }));

    const hourly = raw.hourly.time.map((time, i) => ({
      time,
      date: time.slice(0, 10),
      hour: Number(time.slice(11, 13)),
      temp: Number(raw.hourly.temperature_2m[i]),
      feelsLike: Number(raw.hourly.apparent_temperature[i]),
      humidity: Number(raw.hourly.relative_humidity_2m[i] ?? 0),
      precipProb: Number(raw.hourly.precipitation_probability[i] ?? 0),
      precip: Number(raw.hourly.precipitation[i] ?? 0),
      windSpeed: Number(raw.hourly.wind_speed_10m[i] ?? 0),
      weatherCode: Number(raw.hourly.weather_code[i] ?? 0),
      isDay: Boolean(raw.hourly.is_day ? raw.hourly.is_day[i] : 1)
    }));

    return {
      cityId,
      city,
      source: 'live',
      fetchedAt: new Date().toISOString(),
      timezoneAbbreviation: raw.timezone_abbreviation || city.tzAbbr,
      current: {
        temp: Number(raw.current.temperature_2m),
        feelsLike: Number(raw.current.apparent_temperature),
        humidity: Number(raw.current.relative_humidity_2m),
        windSpeed: Number(raw.current.wind_speed_10m),
        windDir: Number(raw.current.wind_direction_10m ?? 0),
        pressure: Number(raw.current.pressure_msl ?? 1013),
        precip: Number(raw.current.precipitation ?? 0),
        weatherCode: Number(raw.current.weather_code ?? 0),
        isDay: Boolean(raw.current.is_day)
      },
      daily,
      hourly
    };
  }

  function readCache(cityId) {
    try {
      const raw = global.localStorage.getItem(CACHE_PREFIX + cityId);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeCache(cityId, data) {
    try {
      global.localStorage.setItem(CACHE_PREFIX + cityId, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  async function fetchJsonWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = global.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      global.clearTimeout(timer);
    }
  }

  async function fetchCity(cityId, { forceRefresh = false } = {}) {
    const cached = readCache(cityId);
    if (!forceRefresh && cached && cached.fetchedAt) {
      const age = Date.now() - new Date(cached.fetchedAt).getTime();
      if (age < CACHE_TTL_MS && Array.isArray(cached.daily) && cached.daily.length === 7) {
        return { ...cached, source: 'cache' };
      }
    }

    try {
      const raw = await fetchJsonWithTimeout(buildApiUrl(CITIES[cityId]), REQUEST_TIMEOUT_MS);
      const normalized = normalizePayload(cityId, raw);
      writeCache(cityId, normalized);
      return normalized;
    } catch (err) {
      if (cached && Array.isArray(cached.daily) && cached.daily.length === 7) {
        return { ...cached, source: 'cache', stale: true, error: String(err.message || err) };
      }
      const fallback = buildFallbackForecast(cityId);
      fallback.error = String(err.message || err);
      return fallback;
    }
  }

  async function fetchAll(options = {}) {
    const [lahore, london] = await Promise.all([
      fetchCity('lahore', options),
      fetchCity('london', options)
    ]);
    return { lahore, london };
  }

  global.WeatherApp = global.WeatherApp || {};
  global.WeatherApp.api = { fetchCity, fetchAll };
})(window);
