/* ==========================================================================
   Meridian Weather — Custom Inline SVG Weather & UI Icons
   ========================================================================== */
(function (global) {
  const weatherIcons = {
    'clear-day': (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="sun-${id}" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FEF08A"/>
            <stop offset="55%" stop-color="#FBBF24"/>
            <stop offset="100%" stop-color="#EA580C"/>
          </radialGradient>
        </defs>
        <g stroke="#FBBF24" stroke-width="3.2" stroke-linecap="round">
          <line x1="32" y1="7" x2="32" y2="13"/>
          <line x1="32" y1="51" x2="32" y2="57"/>
          <line x1="7" y1="32" x2="13" y2="32"/>
          <line x1="51" y1="32" x2="57" y2="32"/>
          <line x1="14.3" y1="14.3" x2="18.6" y2="18.6"/>
          <line x1="45.4" y1="45.4" x2="49.7" y2="49.7"/>
          <line x1="49.7" y1="14.3" x2="45.4" y2="18.6"/>
          <line x1="18.6" y1="45.4" x2="14.3" y2="49.7"/>
        </g>
        <circle cx="32" cy="32" r="13.5" fill="url(#sun-${id})"/>
      </svg>`,

    'clear-night': (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="moon-${id}" x1="14" y1="12" x2="50" y2="52">
            <stop offset="0%" stop-color="#E2E8F0"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <path d="M41.5 14.5A18 18 0 1 0 50 40.5 14 14 0 0 1 41.5 14.5Z" fill="url(#moon-${id})"/>
        <circle cx="46" cy="18" r="1.8" fill="#FEF08A"/>
        <circle cx="51" cy="25" r="1.2" fill="#E2E8F0" opacity="0.85"/>
        <circle cx="19" cy="19" r="1.3" fill="#E2E8F0" opacity="0.7"/>
      </svg>`,

    'partly-cloudy-day': (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="pcs-${id}" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#FEF08A"/>
            <stop offset="100%" stop-color="#F59E0B"/>
          </radialGradient>
          <linearGradient id="pcc-${id}" x1="0" y1="22" x2="0" y2="52">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#CBD5E1"/>
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="10.5" fill="url(#pcs-${id})"/>
        <path d="M21 47h24.5a9.5 9.5 0 0 0 1.3-18.92A12.5 12.5 0 0 0 22.8 25.4 8.5 8.5 0 0 0 21 47Z" fill="url(#pcc-${id})"/>
      </svg>`,

    'partly-cloudy-night': (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="pcnm-${id}" x1="12" y1="10" x2="36" y2="34">
            <stop offset="0%" stop-color="#E2E8F0"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
          <linearGradient id="pcnc-${id}" x1="0" y1="24" x2="0" y2="52">
            <stop offset="0%" stop-color="#CBD5E1"/>
            <stop offset="100%" stop-color="#64748B"/>
          </linearGradient>
        </defs>
        <path d="M27 11a11 11 0 1 0 8 18.2 8.8 8.8 0 0 1-8-18.2Z" fill="url(#pcnm-${id})"/>
        <path d="M21 48h24.5a9.5 9.5 0 0 0 1.3-18.92A12.5 12.5 0 0 0 22.8 26.4 8.5 8.5 0 0 0 21 48Z" fill="url(#pcnc-${id})"/>
      </svg>`,

    cloudy: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cl1-${id}" x1="0" y1="16" x2="0" y2="48">
            <stop offset="0%" stop-color="#94A3B8"/>
            <stop offset="100%" stop-color="#64748B"/>
          </linearGradient>
          <linearGradient id="cl2-${id}" x1="0" y1="24" x2="0" y2="52">
            <stop offset="0%" stop-color="#F1F5F9"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <path d="M26 36h20a7 7 0 0 0 .9-13.94 9.5 9.5 0 0 0-18.1-2.1 6.5 6.5 0 0 0-2.8 16.04Z" fill="url(#cl1-${id})" opacity="0.72"/>
        <path d="M18 48h27.5a9.5 9.5 0 0 0 1.3-18.92A12.5 12.5 0 0 0 22.8 26.4 8.5 8.5 0 0 0 18 48Z" fill="url(#cl2-${id})"/>
      </svg>`,

    fog: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fg-${id}" x1="0" y1="14" x2="0" y2="38">
            <stop offset="0%" stop-color="#E2E8F0"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <path d="M18 37h28a8 8 0 0 0 1.1-15.92A10.8 10.8 0 0 0 26.3 18.7 7.4 7.4 0 0 0 18 37Z" fill="url(#fg-${id})"/>
        <g stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round">
          <line x1="15" y1="43" x2="49" y2="43"/>
          <line x1="19" y1="50" x2="45" y2="50" opacity="0.78"/>
          <line x1="23" y1="56" x2="41" y2="56" opacity="0.52"/>
        </g>
      </svg>`,

    drizzle: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="dr-${id}" x1="0" y1="12" x2="0" y2="40">
            <stop offset="0%" stop-color="#E2E8F0"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <path d="M18 40h28a8.5 8.5 0 0 0 1.1-16.92A11.2 11.2 0 0 0 25.6 20.6 7.8 7.8 0 0 0 18 40Z" fill="url(#dr-${id})"/>
        <g stroke="#38BDF8" stroke-width="3" stroke-linecap="round">
          <line x1="23" y1="46" x2="21" y2="51"/>
          <line x1="33" y1="47" x2="31" y2="52"/>
          <line x1="43" y1="46" x2="41" y2="51"/>
        </g>
      </svg>`,

    rain: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rn-${id}" x1="0" y1="10" x2="0" y2="40">
            <stop offset="0%" stop-color="#CBD5E1"/>
            <stop offset="100%" stop-color="#64748B"/>
          </linearGradient>
        </defs>
        <path d="M17.5 39h29a8.5 8.5 0 0 0 1.2-16.92A11.5 11.5 0 0 0 25.3 19.6 7.8 7.8 0 0 0 17.5 39Z" fill="url(#rn-${id})"/>
        <g stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round">
          <line x1="22" y1="44" x2="18.5" y2="53"/>
          <line x1="32" y1="45" x2="28.5" y2="54"/>
          <line x1="42" y1="44" x2="38.5" y2="53"/>
        </g>
      </svg>`,

    snow: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sn-${id}" x1="0" y1="12" x2="0" y2="40">
            <stop offset="0%" stop-color="#F1F5F9"/>
            <stop offset="100%" stop-color="#94A3B8"/>
          </linearGradient>
        </defs>
        <path d="M18 39h28a8.5 8.5 0 0 0 1.1-16.92A11.2 11.2 0 0 0 25.6 19.6 7.8 7.8 0 0 0 18 39Z" fill="url(#sn-${id})"/>
        <g fill="#E0F2FE">
          <circle cx="22" cy="47" r="2.6"/>
          <circle cx="32" cy="51" r="2.6"/>
          <circle cx="42" cy="47" r="2.6"/>
          <circle cx="27" cy="55" r="2"/>
          <circle cx="37" cy="56" r="2"/>
        </g>
      </svg>`,

    storm: (id) => `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="st-${id}" x1="0" y1="10" x2="0" y2="39">
            <stop offset="0%" stop-color="#94A3B8"/>
            <stop offset="100%" stop-color="#475569"/>
          </linearGradient>
        </defs>
        <path d="M17.5 38h29a8.5 8.5 0 0 0 1.2-16.92A11.5 11.5 0 0 0 25.3 18.6 7.8 7.8 0 0 0 17.5 38Z" fill="url(#st-${id})"/>
        <path d="M35 37l-8 12h6l-2.5 9L41 44.5h-6.5L35 37Z" fill="#FBBF24"/>
      </svg>`
  };

  let uid = 0;

  function weather(name, isDay = true) {
    uid += 1;
    let key = name;
    if (name === 'clear') key = isDay ? 'clear-day' : 'clear-night';
    if (name === 'partly-cloudy') key = isDay ? 'partly-cloudy-day' : 'partly-cloudy-night';
    const renderer = weatherIcons[key] || weatherIcons.cloudy;
    return renderer(uid);
  }

  const ui = {
    thermometer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"/></svg>`,
    droplet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69 5.66 9.03a9 9 0 1 0 12.68 0L12 2.69Z"/></svg>`,
    wind: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`,
    uv: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    rain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M8 19v2M12 17v4M16 19v2"/></svg>`,
    gauge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`,
    sunrise: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/></svg>`,
    sunset: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 0 0-8 0"/></svg>`,
    chevron: `<svg class="f-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 5 5 5-5 5"/></svg>`,
    dropSm: `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.6S3.2 6.8 3.2 10.1a4.8 4.8 0 0 0 9.6 0C12.8 6.8 8 1.6 8 1.6Z"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/></svg>`
  };

  global.WeatherApp = global.WeatherApp || {};
  global.WeatherApp.icons = { weather, ui };
})(window);
