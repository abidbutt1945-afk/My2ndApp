/* ==========================================================================
   Meridian Weather — Smooth Responsive SVG Charts with Tooltips
   ========================================================================== */
(function (global) {
  function themeColors() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return {
      grid: isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(148, 163, 184, 0.14)',
      axisText: isLight ? '#64748b' : '#8b9bb5',
      pointBorder: isLight ? '#ffffff' : '#0f172a',
      lahore: isLight ? '#d97706' : '#f59e0b',
      lahoreLow: isLight ? 'rgba(217, 119, 6, 0.55)' : 'rgba(251, 191, 36, 0.58)',
      london: isLight ? '#0284c7' : '#38bdf8',
      londonLow: isLight ? 'rgba(2, 132, 199, 0.55)' : 'rgba(125, 211, 252, 0.58)',
      rainBar: isLight ? 'rgba(14, 165, 233, 0.22)' : 'rgba(56, 189, 248, 0.28)',
      rainStroke: isLight ? 'rgba(14, 165, 233, 0.52)' : 'rgba(56, 189, 248, 0.6)',
      crosshair: isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(248, 250, 252, 0.25)'
    };
  }

  /* Smooth Catmull-Rom spline converted to cubic Bezier SVG path */
  function smoothPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i += 1) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
  }

  function formatHourLabel(hour) {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
  }

  function shortDayLabel(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, d)));
  }

  function niceTicks(minVal, maxVal, count = 4) {
    const rawSpan = Math.max(2, maxVal - minVal);
    const step = Math.max(1, Math.ceil(rawSpan / count));
    const low = Math.floor(minVal / step) * step;
    const high = Math.ceil(maxVal / step) * step;
    const ticks = [];
    for (let v = low; v <= high; v += step) ticks.push(v);
    return { ticks, min: ticks[0], max: ticks[ticks.length - 1] };
  }

  function placeTooltip(tooltip, containerWidth, x, y) {
    const clampedX = Math.max(82, Math.min(containerWidth - 82, x));
    const clampedY = Math.max(64, y - 10);
    tooltip.style.left = `${clampedX}px`;
    tooltip.style.top = `${clampedY}px`;
  }

  /* ------------------------------------------------------------------------
     1. Single-City 24-Hour Temperature (°C) & Precipitation Probability Chart
     ------------------------------------------------------------------------ */
  function renderHourlyChart(svgEl, tooltipEl, hours, cityId) {
    const rect = svgEl.parentElement.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width));
    const height = Math.max(200, Math.round(rect.height));
    const pad = { top: 24, right: 20, bottom: 32, left: 46 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const colors = themeColors();
    const accentColor = cityId === 'london' ? colors.london : colors.lahore;

    svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const temps = hours.map((h) => h.temp);
    const { ticks, min, max } = niceTicks(Math.min(...temps) - 1, Math.max(...temps) + 1, 4);
    const yScale = (t) => pad.top + ((max - t) / (max - min)) * plotH;
    const xScale = (i) => pad.left + (i / Math.max(1, hours.length - 1)) * plotW;

    const points = hours.map((h, i) => ({ x: xScale(i), y: yScale(h.temp), data: h }));
    const lineD = smoothPath(points);
    const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(2)} ${(pad.top + plotH).toFixed(2)} L ${points[0].x.toFixed(2)} ${(pad.top + plotH).toFixed(2)} Z`;

    const gridLines = ticks.map((t) => {
      const y = yScale(t);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${colors.grid}" stroke-dasharray="3 4"/>
        <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="600" fill="${colors.axisText}">${t}°</text>
      `;
    }).join('');

    const barW = Math.max(4, plotW / hours.length - 6);
    const rainBars = hours.map((h, i) => {
      if (!h.precipProb) return '';
      const barH = (h.precipProb / 100) * (plotH * 0.42);
      const x = xScale(i) - barW / 2;
      const y = pad.top + plotH - barH;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${colors.rainBar}" stroke="${colors.rainStroke}" stroke-width="0.6"/>`;
    }).join('');

    const xLabels = hours.map((h, i) => {
      if (i % 3 !== 0 && i !== hours.length - 1) return '';
      return `<text x="${xScale(i)}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="${colors.axisText}">${formatHourLabel(h.hour)}</text>`;
    }).join('');

    const peakIdx = temps.indexOf(Math.max(...temps));
    const lowIdx = temps.indexOf(Math.min(...temps));
    const peakPt = points[peakIdx];
    const lowPt = points[lowIdx];

    svgEl.innerHTML = `
      <defs>
        <linearGradient id="hourly-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${accentColor}" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${rainBars}
      <path d="${areaD}" fill="url(#hourly-fill)"/>
      <path d="${lineD}" fill="none" stroke="${accentColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${peakPt.x}" cy="${peakPt.y}" r="4.5" fill="${accentColor}" stroke="${colors.pointBorder}" stroke-width="2"/>
      <text x="${peakPt.x}" y="${Math.max(14, peakPt.y - 10)}" text-anchor="middle" font-size="11" font-weight="700" fill="${accentColor}">H ${peakPt.data.temp.toFixed(1)}°</text>
      ${lowIdx !== peakIdx ? `
        <circle cx="${lowPt.x}" cy="${lowPt.y}" r="4" fill="${colors.london}" stroke="${colors.pointBorder}" stroke-width="2"/>
        <text x="${lowPt.x}" y="${Math.min(pad.top + plotH - 6, lowPt.y + 18)}" text-anchor="middle" font-size="11" font-weight="700" fill="${colors.axisText}">L ${lowPt.data.temp.toFixed(1)}°</text>
      ` : ''}
      ${xLabels}
      <line class="hc-line" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="${colors.crosshair}" stroke-width="1.2" stroke-dasharray="3 3" opacity="0"/>
      <circle class="hc-dot" cx="0" cy="0" r="5.5" fill="${accentColor}" stroke="${colors.pointBorder}" stroke-width="2.5" opacity="0"/>
      <rect class="hc-overlay" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>
    `;

    const overlay = svgEl.querySelector('.hc-overlay');
    const guideLine = svgEl.querySelector('.hc-line');
    const guideDot = svgEl.querySelector('.hc-dot');

    const handleMove = (clientX) => {
      const box = svgEl.getBoundingClientRect();
      const relX = clientX - box.left;
      const clamped = Math.max(pad.left, Math.min(width - pad.right, relX));
      const idx = Math.round(((clamped - pad.left) / plotW) * (hours.length - 1));
      const pt = points[Math.max(0, Math.min(points.length - 1, idx))];
      const h = pt.data;

      guideLine.setAttribute('x1', pt.x);
      guideLine.setAttribute('x2', pt.x);
      guideLine.setAttribute('opacity', '1');
      guideDot.setAttribute('cx', pt.x);
      guideDot.setAttribute('cy', pt.y);
      guideDot.setAttribute('opacity', '1');

      tooltipEl.hidden = false;
      tooltipEl.innerHTML = `
        <div class="tt-title">${formatHourLabel(h.hour)} &middot; ${global.WeatherApp.data.describeCode(h.weatherCode).label}</div>
        <div class="tt-row"><span class="tt-label"><span class="tt-swatch" style="background:${accentColor}"></span>Temp</span><span class="tt-val">${h.temp.toFixed(1)}°C</span></div>
        <div class="tt-row"><span class="tt-label">Feels like</span><span class="tt-val">${h.feelsLike.toFixed(1)}°C</span></div>
        <div class="tt-row"><span class="tt-label"><span class="tt-swatch" style="background:#38bdf8"></span>Rain prob</span><span class="tt-val">${Math.round(h.precipProb)}%</span></div>
        <div class="tt-row"><span class="tt-label">Wind</span><span class="tt-val">${h.windSpeed.toFixed(0)} km/h</span></div>
      `;
      placeTooltip(tooltipEl, width, pt.x, pt.y);
    };

    const handleLeave = () => {
      guideLine.setAttribute('opacity', '0');
      guideDot.setAttribute('opacity', '0');
      tooltipEl.hidden = true;
    };

    overlay.addEventListener('pointermove', (e) => handleMove(e.clientX));
    overlay.addEventListener('pointerleave', handleLeave);
  }

  /* ------------------------------------------------------------------------
     2. Dual-City 7-Day High / Low Comparison Chart (°C)
     ------------------------------------------------------------------------ */
  function renderCompareChart(svgEl, tooltipEl, lahoreData, londonData) {
    const rect = svgEl.parentElement.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width));
    const height = Math.max(240, Math.round(rect.height));
    const pad = { top: 26, right: 24, bottom: 38, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const colors = themeColors();

    svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);

    const days = lahoreData.daily;
    const allTemps = [
      ...lahoreData.daily.flatMap((d) => [d.tempMax, d.tempMin]),
      ...londonData.daily.flatMap((d) => [d.tempMax, d.tempMin])
    ];
    const { ticks, min, max } = niceTicks(Math.min(...allTemps) - 2, Math.max(...allTemps) + 2, 5);
    const xScale = (i) => pad.left + (i / Math.max(1, days.length - 1)) * plotW;
    const yScale = (t) => pad.top + ((max - t) / (max - min)) * plotH;

    const lheHi = lahoreData.daily.map((d, i) => ({ x: xScale(i), y: yScale(d.tempMax), v: d.tempMax }));
    const lheLo = lahoreData.daily.map((d, i) => ({ x: xScale(i), y: yScale(d.tempMin), v: d.tempMin }));
    const lonHi = londonData.daily.map((d, i) => ({ x: xScale(i), y: yScale(d.tempMax), v: d.tempMax }));
    const lonLo = londonData.daily.map((d, i) => ({ x: xScale(i), y: yScale(d.tempMin), v: d.tempMin }));

    const bandPath = (hi, lo) => {
      const top = smoothPath(hi);
      const revLo = [...lo].reverse();
      const bottom = smoothPath(revLo).replace(/^M/, 'L');
      return `${top} ${bottom} Z`;
    };

    const gridLines = ticks.map((t) => {
      const y = yScale(t);
      return `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="${colors.grid}" stroke-dasharray="3 4"/>
        <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="600" fill="${colors.axisText}">${t}°C</text>
      `;
    }).join('');

    const xLabels = days.map((d, i) => {
      const label = i === 0 ? 'Today' : shortDayLabel(d.date);
      return `<text x="${xScale(i)}" y="${height - 12}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${colors.axisText}">${label}</text>`;
    }).join('');

    const dots = (pts, color, r = 4) => pts.map((p) =>
      `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${color}" stroke="${colors.pointBorder}" stroke-width="1.8"/>`
    ).join('');

    svgEl.innerHTML = `
      ${gridLines}
      <path d="${bandPath(lheHi, lheLo)}" fill="${colors.lahore}" fill-opacity="0.11"/>
      <path d="${bandPath(lonHi, lonLo)}" fill="${colors.london}" fill-opacity="0.11"/>

      <path d="${smoothPath(lheLo)}" fill="none" stroke="${colors.lahoreLow}" stroke-width="1.8" stroke-dasharray="4 4"/>
      <path d="${smoothPath(lonLo)}" fill="none" stroke="${colors.londonLow}" stroke-width="1.8" stroke-dasharray="4 4"/>

      <path d="${smoothPath(lheHi)}" fill="none" stroke="${colors.lahore}" stroke-width="3" stroke-linecap="round"/>
      <path d="${smoothPath(lonHi)}" fill="none" stroke="${colors.london}" stroke-width="3" stroke-linecap="round"/>

      ${dots(lheHi, colors.lahore, 4.5)}
      ${dots(lonHi, colors.london, 4.5)}
      ${xLabels}

      <line class="cc-line" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="${colors.crosshair}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0"/>
      <rect class="cc-overlay" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>
    `;

    const overlay = svgEl.querySelector('.cc-overlay');
    const guide = svgEl.querySelector('.cc-line');

    overlay.addEventListener('pointermove', (e) => {
      const box = svgEl.getBoundingClientRect();
      const relX = e.clientX - box.left;
      const idx = Math.max(0, Math.min(days.length - 1, Math.round(((relX - pad.left) / plotW) * (days.length - 1))));
      const x = xScale(idx);
      const lhr = lahoreData.daily[idx];
      const lon = londonData.daily[idx];
      const delta = lhr.tempMax - lon.tempMax;

      guide.setAttribute('x1', x);
      guide.setAttribute('x2', x);
      guide.setAttribute('opacity', '1');

      const [y, m, d] = lhr.date.split('-').map(Number);
      const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
        .format(new Date(Date.UTC(y, m - 1, d)));

      tooltipEl.hidden = false;
      tooltipEl.innerHTML = `
        <div class="tt-title">${idx === 0 ? 'Today · ' : ''}${dateLabel}</div>
        <div class="tt-row"><span class="tt-label"><span class="tt-swatch" style="background:${colors.lahore}"></span>Lahore</span><span class="tt-val">${lhr.tempMax.toFixed(1)}° / ${lhr.tempMin.toFixed(1)}°C</span></div>
        <div class="tt-row"><span class="tt-label"><span class="tt-swatch" style="background:${colors.london}"></span>London</span><span class="tt-val">${lon.tempMax.toFixed(1)}° / ${lon.tempMin.toFixed(1)}°C</span></div>
        <div class="tt-row"><span class="tt-label">High Δ</span><span class="tt-val">${delta >= 0 ? '+' : ''}${delta.toFixed(1)}°C</span></div>
      `;
      placeTooltip(tooltipEl, width, x, Math.min(lheHi[idx].y, lonHi[idx].y));
    });

    overlay.addEventListener('pointerleave', () => {
      guide.setAttribute('opacity', '0');
      tooltipEl.hidden = true;
    });
  }

  global.WeatherApp = global.WeatherApp || {};
  global.WeatherApp.charts = { renderHourlyChart, renderCompareChart };
})(window);
