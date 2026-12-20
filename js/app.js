/* ==========================================================================
   Meridian Weather — Application State, Rendering & Interactions
   ========================================================================== */
(function (global) {
  const { CITIES, CITY_ORDER, describeCode, windCompass, uvCategory, buildAdvisory } = global.WeatherApp.data;
  const { weather: weatherIcon, ui: uiIcon } = global.WeatherApp.icons;
  const { renderHourlyChart, renderCompareChart } = global.WeatherApp.charts;
  const { fetchAll } = global.WeatherApp.api;

  const THEME_KEY = 'meridian_weather_theme';

  const state = {
    view: 'lahore', // 'lahore' | 'london' | 'compare'
    selectedDayIndex: { lahore: 0, london: 0 },
    forecasts: null,
    isLoading: false
  };

  /* DOM helper */
  const $ = (id) => document.getElementById(id);

  /* Format helpers (strictly Celsius) */
  const fmtC = (val, decimals = 0) => `${Number(val).toFixed(decimals)}°C`;
  const fmtNum = (val, decimals = 0) => Number(val).toFixed(decimals);

  function fmtDayName(isoDate, idx) {
    if (idx === 0) return 'Today';
    if (idx === 1) return 'Tomorrow';
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, d)));
  }

  function fmtShortDay(isoDate, idx) {
    if (idx === 0) return 'Today';
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, d)));
  }

  function fmtDateShort(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, d)));
  }

  function fmtTimeFromIso(isoDateTime) {
    if (!isoDateTime || !isoDateTime.includes('T')) return '--:--';
    const [hh, mm] = isoDateTime.split('T')[1].slice(0, 5).split(':').map(Number);
    const period = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${period}`;
  }

  function fmtClock(timeZone) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(new Date());
  }

  function fmtHourShort(hour) {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
  }

  function currentHourInZone(timeZone) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      hour12: false
    }).formatToParts(new Date());
    const h = parts.find((p) => p.type === 'hour')?.value ?? '0';
    return Number(h === '24' ? 0 : h);
  }

  /* Theme Initialization & Toggle */
  function initTheme() {
    let saved = null;
    try { saved = global.localStorage.getItem(THEME_KEY); } catch {}
    const prefersDark = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { global.localStorage.setItem(THEME_KEY, next); } catch {}
    drawActiveCharts();
  }

  /* Status Pill & Banner */
  function updateStatusUI() {
    const pill = $('refresh-btn');
    const label = $('status-label');
    const lastUpdated = $('last-updated');
    const banner = $('notice-banner');
    const noticeText = $('notice-text');

    pill.classList.toggle('is-loading', state.isLoading);
    if (!state.forecasts) {
      label.textContent = 'Syncing…';
      return;
    }

    const sources = CITY_ORDER.map((id) => state.forecasts[id].source);
    const hasFallback = sources.includes('fallback');
    const hasStale = CITY_ORDER.some((id) => state.forecasts[id].stale);
    const allLive = sources.every((s) => s === 'live');
    const refTime = new Date(state.forecasts.lahore.fetchedAt);
    const timeStr = refTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    if (allLive) {
      pill.dataset.source = 'live';
      label.textContent = 'Live · Open-Meteo';
      lastUpdated.textContent = `Updated ${timeStr}`;
      banner.hidden = true;
    } else if (hasFallback) {
      pill.dataset.source = 'offline';
      label.textContent = 'Sample Forecast';
      lastUpdated.textContent = `Offline sample · ${timeStr}`;
      banner.hidden = false;
      noticeText.textContent = 'Live weather feed is temporarily unavailable. Showing seasonal sample 7-day forecasts in Celsius (°C).';
    } else if (hasStale) {
      pill.dataset.source = 'cache';
      label.textContent = `Cached · ${timeStr}`;
      lastUpdated.textContent = `Saved ${timeStr}`;
      banner.hidden = false;
      noticeText.textContent = 'Unable to reach Open-Meteo right now — displaying your most recently saved live forecast.';
    } else {
      pill.dataset.source = 'cache';
      label.textContent = `Cached · ${timeStr}`;
      lastUpdated.textContent = `Cached ${timeStr}`;
      banner.hidden = true;
    }
  }

  /* Update Header Tab Temps & Active State */
  function updateTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isActive = btn.dataset.view === state.view;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    if (state.forecasts) {
      $('tab-temp-lahore').textContent = `${Math.round(state.forecasts.lahore.current.temp)}°C`;
      $('tab-temp-london').textContent = `${Math.round(state.forecasts.london.current.temp)}°C`;
    }

    document.body.dataset.city = state.view;
    if (state.forecasts && state.view !== 'compare') {
      const mood = describeCode(state.forecasts[state.view].current.weatherCode).mood;
      document.body.dataset.mood = mood;
    } else {
      document.body.dataset.mood = 'clear';
    }

    const cityView = $('city-view');
    const compareView = $('compare-view');
    const isCompare = state.view === 'compare';
    cityView.hidden = isCompare;
    compareView.hidden = !isCompare;
    if (!isCompare) {
      cityView.setAttribute('aria-labelledby', `tab-${state.view}`);
    }
  }

  /* Quick Glance Switcher Cards */
  function renderGlanceStrip() {
    const strip = $('glance-strip');
    strip.innerHTML = CITY_ORDER.map((id) => {
      const data = state.forecasts[id];
      const cond = describeCode(data.current.weatherCode);
      const today = data.daily[0];
      const selected = state.view === id;
      return `
        <button class="glance-card ${selected ? 'is-selected' : ''}" type="button" data-pick-city="${id}">
          <div class="glance-left">
            <div class="glance-icon">${weatherIcon(cond.icon, data.current.isDay)}</div>
            <div style="min-width:0">
              <div class="glance-city">
                <span class="tab-dot dot-${id}" aria-hidden="true"></span>
                <span>${data.city.name}</span>
              </div>
              <div class="glance-meta">${cond.label} &middot; ${data.city.tzAbbr}</div>
            </div>
          </div>
          <div class="glance-right">
            <div class="glance-temp">${fmtNum(data.current.temp)}°C</div>
            <div class="glance-hl">H ${fmtNum(today.tempMax)}° &middot; L ${fmtNum(today.tempMin)}°</div>
          </div>
        </button>
      `;
    }).join('');

    strip.querySelectorAll('[data-pick-city]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.pickCity));
    });
  }

  /* Render Single City View */
  function renderCityView() {
    const cityId = state.view;
    if (cityId === 'compare' || !state.forecasts) return;

    const data = state.forecasts[cityId];
    const { city, current, daily, hourly } = data;
    const today = daily[0];
    const cond = describeCode(current.weatherCode);
    const dayIdx = Math.min(daily.length - 1, Math.max(0, state.selectedDayIndex[cityId] || 0));
    const selectedDay = daily[dayIdx];

    renderGlanceStrip();

    // Hero card
    $('city-country').textContent = city.countryCode;
    $('city-coords').textContent = city.coordsLabel;
    $('city-name').textContent = city.name;
    $('city-clock').textContent = `${fmtClock(city.timezone)} · ${data.timezoneAbbreviation}`;
    $('hero-icon').innerHTML = weatherIcon(cond.icon, current.isDay);
    $('hero-temp').textContent = fmtNum(current.temp, 1);
    $('hero-condition').textContent = cond.label;
    $('hero-range').textContent = `H: ${fmtC(today.tempMax, 1)}  ·  L: ${fmtC(today.tempMin, 1)}`;
    $('hero-feels').textContent = `Feels like ${fmtC(current.feelsLike, 1)} · Humidity ${Math.round(current.humidity)}%`;
    $('hero-advisory').innerHTML = `${uiIcon.info}<span>${buildAdvisory(data)}</span>`;

    // Metrics grid
    const metrics = [
      {
        label: 'Feels Like',
        icon: uiIcon.thermometer,
        value: fmtC(current.feelsLike, 1),
        sub: current.feelsLike < current.temp - 1 ? 'Cooler than air temp' : current.feelsLike > current.temp + 1 ? 'Warmer due to humidity' : 'Matches air temperature'
      },
      {
        label: 'Humidity',
        icon: uiIcon.droplet,
        value: `${Math.round(current.humidity)}%`,
        sub: current.humidity >= 75 ? 'High moisture air' : current.humidity <= 40 ? 'Dry crisp air' : 'Comfortable range'
      },
      {
        label: 'Wind',
        icon: uiIcon.wind,
        value: `${fmtNum(current.windSpeed, 1)} km/h`,
        sub: `Direction ${windCompass(current.windDir)} · Peak ${fmtNum(today.windMax)} km/h`
      },
      {
        label: 'UV Index Max',
        icon: uiIcon.uv,
        value: fmtNum(today.uvMax, 1),
        sub: `${uvCategory(today.uvMax)} solar exposure today`
      },
      {
        label: 'Precipitation',
        icon: uiIcon.rain,
        value: `${fmtNum(today.precipSum, 1)} mm`,
        sub: `Peak rain probability ${Math.round(today.precipProbMax)}%`
      },
      {
        label: 'Pressure & Sun',
        icon: uiIcon.gauge,
        value: `${Math.round(current.pressure)} hPa`,
        sub: `Rise ${fmtTimeFromIso(today.sunrise)} · Set ${fmtTimeFromIso(today.sunset)}`
      }
    ];

    $('metrics-grid').innerHTML = metrics.map((m) => `
      <div class="metric-card">
        <div class="metric-header">
          <span>${m.label}</span>
          ${m.icon}
        </div>
        <div class="metric-value">${m.value}</div>
        <div class="metric-sub">${m.sub}</div>
      </div>
    `).join('');

    // Weekly range scaling
    const weekMin = Math.min(...daily.map((d) => d.tempMin));
    const weekMax = Math.max(...daily.map((d) => d.tempMax));
    const weekSpan = Math.max(1, weekMax - weekMin);
    const avgHigh = daily.reduce((sum, d) => sum + d.tempMax, 0) / daily.length;

    $('weekly-summary').innerHTML = `
      <span class="summary-chip">Week High ${fmtC(weekMax, 1)}</span>
      <span class="summary-chip">Week Low ${fmtC(weekMin, 1)}</span>
      <span class="summary-chip">Avg High ${fmtC(avgHigh, 1)}</span>
    `;

    // 7-day forecast list
    const listEl = $('forecast-list');
    listEl.innerHTML = daily.map((d, idx) => {
      const dc = describeCode(d.weatherCode);
      const leftPct = ((d.tempMin - weekMin) / weekSpan) * 100;
      const widthPct = Math.max(6, ((d.tempMax - d.tempMin) / weekSpan) * 100);
      const isSelected = idx === dayIdx;
      const isDry = d.precipProbMax < 15;
      return `
        <button class="forecast-row ${isSelected ? 'is-selected' : ''}" type="button" role="option" aria-selected="${isSelected}" data-day-idx="${idx}">
          <div class="f-day">
            <span class="f-day-name">${fmtDayName(d.date, idx)}</span>
            <span class="f-day-date">${fmtDateShort(d.date)}</span>
          </div>
          <div class="f-icon">${weatherIcon(dc.icon, true)}</div>
          <div class="f-condition">${dc.label}</div>
          <div class="f-precip ${isDry ? 'is-dry' : ''}">${uiIcon.dropSm}<span>${Math.round(d.precipProbMax)}%</span></div>
          <div class="f-temp-min">${fmtNum(d.tempMin)}°C</div>
          <div class="f-range-bar" aria-hidden="true">
            <div class="f-range-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%"></div>
          </div>
          <div class="f-temp-max">${fmtNum(d.tempMax)}°C</div>
          ${uiIcon.chevron}
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('[data-day-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedDayIndex[cityId] = Number(btn.dataset.dayIdx);
        renderCityView();
      });
    });

    // Selected day hourly breakdown
    const dayHours = hourly.filter((h) => h.date === selectedDay.date);
    const selCond = describeCode(selectedDay.weatherCode);
    $('hourly-heading').textContent = `${fmtDayName(selectedDay.date, dayIdx)} · Hourly Temperature (°C)`;
    $('hourly-subtitle').textContent = `${fmtDateShort(selectedDay.date)} — ${selCond.label} · Bars indicate rain probability (%)`;
    $('day-stats-pills').innerHTML = `
      <span class="summary-chip">High ${fmtC(selectedDay.tempMax, 1)}</span>
      <span class="summary-chip">Low ${fmtC(selectedDay.tempMin, 1)}</span>
      <span class="summary-chip">Rain ${fmtNum(selectedDay.precipSum, 1)} mm</span>
      <span class="summary-chip">Wind ${fmtNum(selectedDay.windMax)} km/h</span>
    `;

    // 3-hour interval cards (8 points covering 00:00 -> 21:00)
    const nowBucket = Math.floor(currentHourInZone(city.timezone) / 3) * 3;
    const threeHourly = dayHours.filter((h) => h.hour % 3 === 0);
    $('hourly-strip').innerHTML = threeHourly.map((h) => {
      const hc = describeCode(h.weatherCode);
      const isNow = dayIdx === 0 && h.hour === nowBucket;
      return `
        <div class="hour-chip ${isNow ? 'is-now' : ''}">
          <span class="h-time">${isNow ? 'Now' : fmtHourShort(h.hour)}</span>
          <div class="h-icon">${weatherIcon(hc.icon, h.isDay)}</div>
          <span class="h-temp">${fmtNum(h.temp, 1)}°C</span>
          <span class="h-meta"><span class="h-rain">${Math.round(h.precipProb)}%</span> · ${fmtNum(h.windSpeed)} km/h</span>
        </div>
      `;
    }).join('');

    // Draw SVG chart after layout settles
    requestAnimationFrame(() => {
      renderHourlyChart($('hourly-chart'), $('hourly-tooltip'), dayHours, cityId);
    });
  }

  /* Render Side-by-Side Comparison View */
  function renderCompareView() {
    if (!state.forecasts) return;
    const lhr = state.forecasts.lahore;
    const lon = state.forecasts.london;
    const lhrCond = describeCode(lhr.current.weatherCode);
    const lonCond = describeCode(lon.current.weatherCode);

    const tempDiff = lhr.current.temp - lon.current.temp;
    const humDiff = lhr.current.humidity - lon.current.humidity;
    const windDiff = lhr.current.windSpeed - lon.current.windSpeed;
    const lhrWeekAvg = lhr.daily.reduce((s, d) => s + d.tempMax, 0) / lhr.daily.length;
    const lonWeekAvg = lon.daily.reduce((s, d) => s + d.tempMax, 0) / lon.daily.length;
    const avgDiff = lhrWeekAvg - lonWeekAvg;

    const warmerText = Math.abs(tempDiff) < 0.5
      ? 'Nearly identical temperature right now'
      : tempDiff > 0
        ? `Lahore is ${fmtNum(Math.abs(tempDiff), 1)}°C warmer than London`
        : `London is ${fmtNum(Math.abs(tempDiff), 1)}°C warmer than Lahore`;

    $('compare-hero-grid').innerHTML = `
      <article class="card cmp-city-card cmp-lahore">
        <div class="cmp-header">
          <div>
            <h2 class="cmp-title">Lahore</h2>
            <div class="cmp-sub">${lhrCond.label} &middot; ${lhr.city.tzAbbr}</div>
          </div>
          <div class="cmp-icon">${weatherIcon(lhrCond.icon, lhr.current.isDay)}</div>
        </div>
        <div class="cmp-temp">${fmtNum(lhr.current.temp, 1)}<span>°C</span></div>
        <div class="cmp-stats">
          <div><div class="cmp-stat-label">Today H/L</div><div class="cmp-stat-val">${fmtNum(lhr.daily[0].tempMax)}° / ${fmtNum(lhr.daily[0].tempMin)}°</div></div>
          <div><div class="cmp-stat-label">Humidity</div><div class="cmp-stat-val">${Math.round(lhr.current.humidity)}%</div></div>
          <div><div class="cmp-stat-label">Wind</div><div class="cmp-stat-val">${fmtNum(lhr.current.windSpeed)} km/h</div></div>
        </div>
      </article>

      <article class="card cmp-city-card cmp-london">
        <div class="cmp-header">
          <div>
            <h2 class="cmp-title">London</h2>
            <div class="cmp-sub">${lonCond.label} &middot; ${lon.city.tzAbbr}</div>
          </div>
          <div class="cmp-icon">${weatherIcon(lonCond.icon, lon.current.isDay)}</div>
        </div>
        <div class="cmp-temp">${fmtNum(lon.current.temp, 1)}<span>°C</span></div>
        <div class="cmp-stats">
          <div><div class="cmp-stat-label">Today H/L</div><div class="cmp-stat-val">${fmtNum(lon.daily[0].tempMax)}° / ${fmtNum(lon.daily[0].tempMin)}°</div></div>
          <div><div class="cmp-stat-label">Humidity</div><div class="cmp-stat-val">${Math.round(lon.current.humidity)}%</div></div>
          <div><div class="cmp-stat-label">Wind</div><div class="cmp-stat-val">${fmtNum(lon.current.windSpeed)} km/h</div></div>
        </div>
      </article>

      <article class="card cmp-city-card cmp-delta">
        <div>
          <h2 class="cmp-title">Snapshot Delta</h2>
          <div class="cmp-sub">${warmerText}</div>
        </div>
        <div class="delta-list">
          <div class="delta-row">
            <span class="delta-label">Current Temp (LHE − LON)</span>
            <span class="delta-val ${tempDiff >= 0 ? 'delta-warm' : 'delta-cool'}">${tempDiff >= 0 ? '+' : ''}${fmtNum(tempDiff, 1)}°C</span>
          </div>
          <div class="delta-row">
            <span class="delta-label">7-Day Avg High Δ</span>
            <span class="delta-val ${avgDiff >= 0 ? 'delta-warm' : 'delta-cool'}">${avgDiff >= 0 ? '+' : ''}${fmtNum(avgDiff, 1)}°C</span>
          </div>
          <div class="delta-row">
            <span class="delta-label">Humidity Δ</span>
            <span class="delta-val">${humDiff >= 0 ? '+' : ''}${Math.round(humDiff)}%</span>
          </div>
          <div class="delta-row">
            <span class="delta-label">Wind Speed Δ</span>
            <span class="delta-val">${windDiff >= 0 ? '+' : ''}${fmtNum(windDiff, 1)} km/h</span>
          </div>
        </div>
      </article>
    `;

    // Comparison table
    $('compare-table-body').innerHTML = lhr.daily.map((dLhr, idx) => {
      const dLon = lon.daily[idx];
      const cLhr = describeCode(dLhr.weatherCode);
      const cLon = describeCode(dLon.weatherCode);
      const delta = dLhr.tempMax - dLon.tempMax;
      const badgeClass = Math.abs(delta) < 0.5 ? 'is-even' : delta > 0 ? 'is-warm' : 'is-cool';
      return `
        <tr>
          <td>
            <strong>${fmtShortDay(dLhr.date, idx)}</strong>
            <div style="font-size:0.73rem;color:var(--text-muted)">${fmtDateShort(dLhr.date)}</div>
          </td>
          <td><span class="table-cond">${weatherIcon(cLhr.icon, true)}<span>${cLhr.label}</span></span></td>
          <td class="temp-pair"><strong>${fmtNum(dLhr.tempMax, 1)}°C</strong><span>${fmtNum(dLhr.tempMin, 1)}°C</span></td>
          <td><span class="table-cond">${weatherIcon(cLon.icon, true)}<span>${cLon.label}</span></span></td>
          <td class="temp-pair"><strong>${fmtNum(dLon.tempMax, 1)}°C</strong><span>${fmtNum(dLon.tempMin, 1)}°C</span></td>
          <td class="num-col"><span class="delta-badge ${badgeClass}">${delta >= 0 ? '+' : ''}${fmtNum(delta, 1)}°C</span></td>
          <td class="num-col" style="color:var(--text-secondary)">${Math.round(dLhr.precipProbMax)}% / ${Math.round(dLon.precipProbMax)}%</td>
        </tr>
      `;
    }).join('');

    requestAnimationFrame(() => {
      renderCompareChart($('compare-chart'), $('compare-tooltip'), lhr, lon);
    });
  }

  function drawActiveCharts() {
    if (!state.forecasts) return;
    if (state.view === 'compare') {
      renderCompareChart($('compare-chart'), $('compare-tooltip'), state.forecasts.lahore, state.forecasts.london);
    } else {
      const data = state.forecasts[state.view];
      const idx = state.selectedDayIndex[state.view] || 0;
      const dayHours = data.hourly.filter((h) => h.date === data.daily[idx].date);
      renderHourlyChart($('hourly-chart'), $('hourly-tooltip'), dayHours, state.view);
    }
  }

  function render() {
    updateTabs();
    updateStatusUI();
    if (!state.forecasts) return;
    if (state.view === 'compare') {
      renderCompareView();
    } else {
      renderCityView();
    }
  }

  function switchView(view) {
    if (!view || view === state.view) return;
    state.view = view;
    render();
  }

  async function loadWeather(forceRefresh = false) {
    if (state.isLoading) return;
    state.isLoading = true;
    updateStatusUI();
    try {
      state.forecasts = await fetchAll({ forceRefresh });
    } finally {
      state.isLoading = false;
      render();
    }
  }

  /* Live local clock ticker */
  function startClock() {
    global.setInterval(() => {
      if (state.view === 'compare' || !state.forecasts) return;
      const data = state.forecasts[state.view];
      const el = $('city-clock');
      if (el) el.textContent = `${fmtClock(data.city.timezone)} · ${data.timezoneAbbreviation}`;
    }, 1000);
  }

  /* Keyboard navigation for segmented tabs */
  function bindEvents() {
    const tabs = Array.from(document.querySelectorAll('.tab-btn'));
    tabs.forEach((btn, index) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const next = tabs[(index + dir + tabs.length) % tabs.length];
          next.focus();
          switchView(next.dataset.view);
        }
      });
    });

    $('refresh-btn').addEventListener('click', () => loadWeather(true));
    $('notice-retry').addEventListener('click', () => loadWeather(true));
    $('theme-toggle').addEventListener('click', toggleTheme);

    let resizeTimer;
    global.addEventListener('resize', () => {
      global.clearTimeout(resizeTimer);
      resizeTimer = global.setTimeout(drawActiveCharts, 120);
    });
  }

  /* Bootstrap */
  function init() {
    initTheme();
    bindEvents();
    startClock();
    loadWeather(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
