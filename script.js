(() => {
  "use strict";

  /* ---------------- Preset data ---------------- */
  const PRESETS = [
    { id: "starbucks", name: "Starbucks Café", icon: "☕️", kelvin: 2700, lumens: 800, area: 40, distance: 2.7,
      why: "Warm amber tones make people linger, relax, and order another drink.", dot: "#c88a4a", recMin: 100, recMax: 300 },
    { id: "hotel-lobby", name: "Hotel Lobby", icon: "🛎️", kelvin: 3000, lumens: 1500, area: 55, distance: 4.2,
      why: "Soft warm-white feels upscale and welcoming without being sleepy.", dot: "#d9a15b", recMin: 100, recMax: 300 },
    { id: "hotel-room", name: "Hotel Room", icon: "🛏️", kelvin: 2700, lumens: 600, area: 20, distance: 2.4,
      why: "Low, cozy, candle-like light tells your body it's time to unwind.", dot: "#e0a862", recMin: 100, recMax: 300 },
    { id: "hospital-ward", name: "Hospital Ward", icon: "🏥", kelvin: 4000, lumens: 2000, area: 22, distance: 2.7,
      why: "Neutral white keeps staff alert and renders skin tones accurately.", dot: "#bcd8e8", recMin: 300, recMax: 500 },
    { id: "hospital-or", name: "Operating Room", icon: "🩺", kelvin: 6000, lumens: 4500, area: 16, distance: 1.6,
      why: "Extremely bright, near-daylight light exposes every detail with zero shadow.", dot: "#eaf6ff", recMin: 1000, recMax: 3000 },
    { id: "house-living", name: "House — Living Room", icon: "🛋️", kelvin: 2700, lumens: 800, area: 18, distance: 2.4,
      why: "Warm ambient light suits evenings, movie nights, and conversation.", dot: "#e2a95f", recMin: 150, recMax: 300 },
    { id: "house-kitchen", name: "House — Kitchen", icon: "🍳", kelvin: 4000, lumens: 1700, area: 13, distance: 2.4,
      why: "Brighter, cooler task lighting helps you chop, read labels, and see doneness.", dot: "#d7e6c8", recMin: 300, recMax: 750 },
    { id: "office", name: "Open-plan Office", icon: "💼", kelvin: 4000, lumens: 3200, area: 32, distance: 2.7,
      why: "Neutral, even light supports focus and reduces eye strain over an 8-hour day.", dot: "#cfd6e6", recMin: 300, recMax: 500 },
    { id: "retail", name: "Retail / Apple-style Store", icon: "🛍️", kelvin: 4500, lumens: 3600, area: 40, distance: 3.0,
      why: "Bright, crisp, near-daylight light makes products look true-to-color and premium.", dot: "#e7f2ff", recMin: 500, recMax: 1000 },
    { id: "restaurant", name: "Fine-dining Restaurant", icon: "🍽️", kelvin: 2200, lumens: 300, area: 26, distance: 2.4,
      why: "Very warm, very dim light is flattering and makes an intimate evening feel special.", dot: "#c4713b", recMin: 50, recMax: 150 },
    { id: "street", name: "Street Lighting", icon: "🌃", kelvin: 4000, lumens: 4200, area: 65, distance: 6.0,
      why: "Cool-neutral, high-output light maximizes visibility and safety at long range.", dot: "#9fb8cc", recMin: 10, recMax: 30 },
    { id: "gym", name: "Gym / Fitness Studio", icon: "🏋️", kelvin: 5000, lumens: 3000, area: 45, distance: 3.2,
      why: "Cool daylight-like light energizes and keeps a fast-paced workout feeling alert.", dot: "#bfe0ff", recMin: 300, recMax: 750 }
  ];

  const LUX_FACTOR = 5;
  const REF_DISTANCE = 2.4;
  const LUX_TO_FC = 10.764;
  const ZONE_MULTIPLIER = { ambient: 1, task: 1.5, accent: 0.3 };

  /* ---------------- Elements ---------------- */
  const el = (id) => document.getElementById(id);

  const ctSlider = el("ctSlider"), lumSlider = el("lumSlider"), distSlider = el("distSlider");
  const lengthSlider = el("lengthSlider"), widthSlider = el("widthSlider");
  const fixtureCountSlider = el("fixtureCountSlider"), mountingSelect = el("mountingSelect"), beamSlider = el("beamSlider");
  const dimSlider = el("dimSlider"), wattSlider = el("wattSlider");
  const hoursSlider = el("hoursSlider"), rateSlider = el("rateSlider");
  const criSlider = el("criSlider");
  const reflectSlider = el("reflectSlider"), daylightSlider = el("daylightSlider");
  const circadianToggle = el("circadianToggle"), timeSlider = el("timeSlider");
  const unitToggle = el("unitToggle");
  const presentToggle = el("presentToggle");

  const glow = el("glow"), cone = el("lightCone"), room = el("room"), fixture = el("fixture"), rail = el("rail");
  const luxReadout = el("luxReadout"), luxUnit = el("luxUnit"), roomCaption = el("roomCaption");
  const complianceBadge = el("complianceBadge");
  const floorplan = el("floorplan"), floorplanDims = el("floorplanDims");

  const tempTag = el("tempTag"), brightnessTag = el("brightnessTag"), matchTag = el("matchTag");
  const presetGrid = el("presetGrid");
  const compareBody = document.querySelector("#compareTable tbody");

  let activePresetId = null;
  let activeZone = "ambient";
  let schemeA = null, schemeB = null;

  /* ---------------- Kelvin -> RGB ---------------- */
  function kelvinToRGB(kelvin) {
    const temp = kelvin / 100;
    let r, g, b;
    if (temp <= 66) { r = 255; g = 99.47 * Math.log(temp) - 161.12; }
    else { r = 329.7 * Math.pow(temp - 60, -0.1332); g = 288.12 * Math.pow(temp - 60, -0.0755); }
    if (temp >= 66) b = 255;
    else if (temp <= 19) b = 0;
    else b = 138.52 * Math.log(temp - 10) - 305.04;
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return { r: clamp(r), g: clamp(g), b: clamp(b) };
  }
  function rgbString({ r, g, b }, alpha = 1) { return `rgba(${r}, ${g}, ${b}, ${alpha})`; }

  /* ---------------- Core calculations ---------------- */
  function computeBaseLux(lumens, area, distance, fixtureCount, dimPct) {
    const raw = (lumens * fixtureCount * (dimPct / 100) * LUX_FACTOR / area) * (REF_DISTANCE / distance);
    return raw;
  }
  function beamFactor(beamAngle) {
    // narrower beam concentrates light -> higher multiplier
    return 0.75 + (120 - beamAngle) / 120 * 0.9;
  }
  function reflectanceFactor(reflectPct) {
    return 0.75 + (reflectPct / 100) * 0.5;
  }
  function tempLabel(kelvin) {
    if (kelvin < 2200) return "Candle Warm";
    if (kelvin < 3000) return "Warm White";
    if (kelvin < 4000) return "Soft White";
    if (kelvin < 5000) return "Neutral White";
    if (kelvin < 6000) return "Cool White";
    return "Daylight Blue";
  }
  function brightnessLabel(lux) {
    if (lux < 60) return "Very Dim";
    if (lux < 150) return "Dim / Cozy";
    if (lux < 300) return "Moderate";
    if (lux < 600) return "Bright";
    if (lux < 1000) return "Very Bright";
    return "Surgical / Intense";
  }
  function closestPreset(kelvin, lumens, area, distance) {
    let best = null, bestScore = Infinity;
    const lux = computeBaseLux(lumens, area, distance, 1, 100);
    for (const p of PRESETS) {
      const pLux = computeBaseLux(p.lumens, p.area, p.distance, 1, 100);
      const score = Math.pow((kelvin - p.kelvin) / 4000, 2) + Math.pow((lux - pLux) / 800, 2);
      if (score < bestScore) { bestScore = score; best = p; }
    }
    return best;
  }

  /* ---------------- CRI swatches ---------------- */
  function buildCriSwatches(cri) {
    const colors = ["#e0433a", "#3aa65a", "#3a7ce0", "#e0c53a", "#c98a5b"];
    const desaturate = Math.max(0, (100 - cri) / 40); // 0 at CRI100, 1 at CRI60
    const wrap = el("criSwatches");
    wrap.innerHTML = "";
    colors.forEach(c => {
      const span = document.createElement("span");
      span.style.background = c;
      span.style.filter = `saturate(${1 - desaturate * 0.75}) brightness(${1 - desaturate * 0.15})`;
      wrap.appendChild(span);
    });
  }

  /* ---------------- Floor plan ---------------- */
  function renderFloorplan(length, width, fixtureCount, rgb) {
    floorplan.innerHTML = "";
    const fpW = floorplan.clientWidth || 300;
    const fpH = floorplan.clientHeight || (fpW * 9 / 16);
    const margin = 16;
    const scale = Math.min((fpW - margin * 2) / length, (fpH - margin * 2) / width);
    const rw = length * scale, rh = width * scale;
    const rx = (fpW - rw) / 2, ry = (fpH - rh) / 2;

    const roomDiv = document.createElement("div");
    roomDiv.className = "fp-room";
    roomDiv.style.left = `${rx}px`;
    roomDiv.style.top = `${ry}px`;
    roomDiv.style.width = `${rw}px`;
    roomDiv.style.height = `${rh}px`;
    floorplan.appendChild(roomDiv);

    const cols = Math.ceil(Math.sqrt(fixtureCount * (length / width)));
    const rows = Math.ceil(fixtureCount / cols);
    let placed = 0;
    for (let r = 0; r < rows && placed < fixtureCount; r++) {
      for (let c = 0; c < cols && placed < fixtureCount; c++) {
        const fx = rx + (rw / (cols + 1)) * (c + 1);
        const fy = ry + (rh / (rows + 1)) * (r + 1);
        const dot = document.createElement("div");
        dot.className = "fp-fixture";
        dot.style.left = `${fx}px`;
        dot.style.top = `${fy}px`;
        dot.style.color = rgbString(rgb, 0.9);
        dot.style.background = rgbString(rgb, 0.95);
        floorplan.appendChild(dot);
        placed++;
      }
    }
    floorplanDims.textContent = `${length.toFixed(1)} × ${width.toFixed(1)} m`;
  }

  /* ---------------- Circadian curve ---------------- */
  function circadianCurve(hour) {
    // 6h & 22h = warm/dim, 13h = cool/bright peak
    const t = Math.max(6, Math.min(22, hour));
    const norm = Math.sin(((t - 6) / 16) * Math.PI); // 0 at edges, 1 at midpoint
    const kelvin = Math.round(2700 + norm * 2800);
    const dim = Math.round(20 + norm * 80);
    return { kelvin, dim };
  }

  /* ---------------- Main render ---------------- */
  function render() {
    if (circadianToggle.checked) {
      const { kelvin, dim } = circadianCurve(Number(timeSlider.value));
      ctSlider.value = kelvin;
      dimSlider.value = dim;
    }
    ctSlider.disabled = circadianToggle.checked;
    dimSlider.disabled = circadianToggle.checked;
    timeSlider.disabled = !circadianToggle.checked;

    const kelvin = Number(ctSlider.value);
    const lumens = Number(lumSlider.value);
    const length = Number(lengthSlider.value);
    const width = Number(widthSlider.value);
    const area = Math.max(1, length * width);
    const distance = Number(distSlider.value);
    const fixtureCount = Number(fixtureCountSlider.value);
    const beam = Number(beamSlider.value);
    const dimPct = Number(dimSlider.value);
    const watt = Number(wattSlider.value);
    const hours = Number(hoursSlider.value);
    const rate = Number(rateSlider.value);
    const cri = Number(criSlider.value);
    const reflect = Number(reflectSlider.value);
    const daylightPct = Number(daylightSlider.value);
    const mounting = mountingSelect.value;

    el("ctValue").textContent = `${kelvin} K`;
    el("lumValue").textContent = `${lumens} lm`;
    el("lengthValue").textContent = `${length.toFixed(1)} m`;
    el("widthValue").textContent = `${width.toFixed(1)} m`;
    el("areaValue").textContent = `${area.toFixed(1)} m²`;
    el("distValue").textContent = `${distance.toFixed(1)} m`;
    el("fixtureCountValue").textContent = fixtureCount;
    el("beamValue").textContent = `${beam}°`;
    el("dimValue").textContent = `${dimPct}%`;
    el("wattValue").textContent = `${watt} W`;
    el("hoursValue").textContent = `${hours} h`;
    el("rateValue").textContent = `$${rate.toFixed(2)}/kWh`;
    el("criValue").textContent = cri;
    el("reflectValue").textContent = `${reflect}%`;
    el("daylightValue").textContent = `${daylightPct}%`;
    const th = Math.floor(Number(timeSlider.value));
    const tm = Math.round((Number(timeSlider.value) - th) * 60);
    el("timeValue").textContent = `${String(th).padStart(2, "0")}:${String(tm).padStart(2, "0")}`;

    const rgb = kelvinToRGB(kelvin);

    // Core lux calc
    const baseLux = computeBaseLux(lumens, area, distance, fixtureCount, dimPct);
    const adjustedLux = baseLux * beamFactor(beam) * reflectanceFactor(reflect);
    const daylightLux = (daylightPct / 100) * 400;
    const totalLux = Math.max(1, Math.round(adjustedLux + daylightLux));

    // Unit display
    const showFc = unitToggle.checked;
    luxUnit.textContent = showFc ? "fc" : "lx";
    luxReadout.textContent = showFc ? (totalLux / LUX_TO_FC).toFixed(1) : totalLux.toLocaleString();

    // Visual intensity
    const intensity = Math.max(0.12, Math.min(1, totalLux / 700));
    const coneSpread = Math.max(40, Math.min(100, 40 + (area / 60) * 60 + (beam - 100) * 0.3));
    const daylightRGB = kelvinToRGB(6500);
    const mixR = Math.round(rgb.r * (1 - daylightPct / 200) + daylightRGB.r * (daylightPct / 200));
    const mixG = Math.round(rgb.g * (1 - daylightPct / 200) + daylightRGB.g * (daylightPct / 200));
    const mixB = Math.round(rgb.b * (1 - daylightPct / 200) + daylightRGB.b * (daylightPct / 200));
    const mixedRgb = { r: mixR, g: mixG, b: mixB };

    glow.style.background = `radial-gradient(circle, ${rgbString(mixedRgb, 0.95 * intensity + 0.15)} 0%, ${rgbString(mixedRgb, 0.35 * intensity)} 35%, transparent 70%)`;
    glow.style.width = `${180 + intensity * 160}px`;
    glow.style.height = `${180 + intensity * 160}px`;
    cone.style.width = `${coneSpread}%`;
    cone.style.background = `linear-gradient(180deg, ${rgbString(mixedRgb, 0.5 * intensity)}, ${rgbString(mixedRgb, 0.02)})`;
    room.style.background = `radial-gradient(circle at 50% 15%, ${rgbString(mixedRgb, 0.16 * intensity + 0.04)}, #0c0e14 65%)`;

    // Mounting type visuals
    fixture.className = `fixture mount-${mounting}`;
    rail.classList.toggle("show", mounting === "track");

    tempTag.textContent = tempLabel(kelvin);
    brightnessTag.textContent = brightnessLabel(totalLux);
    const match = closestPreset(kelvin, lumens, area, distance);
    matchTag.textContent = match ? `${match.icon} ${match.name}` : "—";
    roomCaption.textContent = activePresetId
      ? (PRESETS.find(p => p.id === activePresetId)?.why ?? "")
      : "Custom setup — adjust sliders freely or pick a preset below.";

    document.querySelectorAll(".preset-card").forEach(card => {
      card.classList.toggle("active", card.dataset.id === activePresetId);
    });

    // CRI swatches
    buildCriSwatches(cri);

    // Floor plan
    renderFloorplan(length, width, fixtureCount, rgb);

    // Compliance
    const refPreset = match;
    const zoneMult = ZONE_MULTIPLIER[activeZone];
    const recMin = Math.round(refPreset.recMin * zoneMult);
    const recMax = Math.round(refPreset.recMax * zoneMult);
    let complianceState = "within", complianceText = "Within recommended range";
    if (totalLux < recMin) { complianceState = "under"; complianceText = "Under-lit for this space"; }
    else if (totalLux > recMax) { complianceState = "over"; complianceText = "Over-lit for this space"; }
    el("complianceLine").textContent = `Target ${recMin}–${recMax} lx (${activeZone}) · ${complianceText}`;
    complianceBadge.textContent = complianceState === "within" ? "✓ Compliant" : complianceState === "under" ? "▼ Under-lit" : "▲ Over-lit";
    complianceBadge.className = `compliance-badge ${complianceState}`;

    // Glare rating (candela-based heuristic)
    const solidAngle = 2 * Math.PI * (1 - Math.cos((beam * Math.PI / 180) / 2));
    const candela = (lumens * (dimPct / 100)) / solidAngle;
    const glareIndex = candela / (distance * distance) / 80;
    const glareLabel = glareIndex < 4 ? "Low" : glareIndex < 10 ? "Moderate" : "High";
    el("glareTag").textContent = `Glare: ${glareLabel}`;

    // Shadow softness
    const softness = Math.min(1, (beam / 120) * 0.6 + (fixtureCount / 12) * 0.4);
    const shadowLabel = softness < 0.33 ? "Hard" : softness < 0.66 ? "Medium" : "Soft";
    el("shadowTag").textContent = `Shadow: ${shadowLabel}`;
    document.querySelectorAll(".furniture").forEach(f => {
      f.style.boxShadow = `0 ${6 + softness * 10}px ${6 + softness * 24}px rgba(0,0,0,${0.5 - softness * 0.2})`;
    });

    // Energy
    const efficacy = watt > 0 ? Math.round(lumens / watt) : 0;
    const totalWatt = Math.round(watt * fixtureCount * (dimPct / 100));
    const kwhDay = (totalWatt * hours) / 1000;
    const costYear = kwhDay * 365 * rate;
    el("efficacyValue").textContent = efficacy;
    el("totalWattValue").textContent = `${totalWatt} W`;
    el("kwhDayValue").textContent = kwhDay.toFixed(2);
    el("costYearValue").textContent = `$${costYear.toFixed(0)}`;

    return { kelvin, lux: totalLux, totalWatt, costYear };
  }

  /* ---------------- Preset / zone application ---------------- */
  function applyPreset(preset, fromClick) {
    ctSlider.value = preset.kelvin;
    lumSlider.value = preset.lumens;
    const ratio = 1.6;
    const w = Math.sqrt(preset.area / ratio);
    const l = preset.area / w;
    lengthSlider.value = l.toFixed(1);
    widthSlider.value = w.toFixed(1);
    distSlider.value = preset.distance;
    activePresetId = preset.id;
    render();
    if (fromClick) document.querySelector(".simulator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearActiveOnManualInput() { activePresetId = null; }

  /* ---------------- Build presets grid ---------------- */
  function buildPresets() {
    presetGrid.innerHTML = "";
    PRESETS.forEach((p, i) => {
      const rgb = kelvinToRGB(p.kelvin);
      const lux = Math.round(computeBaseLux(p.lumens, p.area, p.distance, 1, 100));
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-card reveal";
      btn.style.setProperty("--d", `${(i % 4) * 0.06}s`);
      btn.dataset.id = p.id;
      btn.innerHTML = `
        <div class="preset-swatch" style="background: radial-gradient(circle at 30% 30%, ${rgbString(rgb, 0.95)}, ${rgbString(rgb, 0.25)})"></div>
        <h3>${p.icon} ${p.name}</h3>
        <p>${p.why}</p>
        <div class="preset-specs">
          <span>${p.kelvin}K</span>
          <span>${p.lumens} lm</span>
          <span>~${lux} lx</span>
        </div>
      `;
      btn.addEventListener("click", () => applyPreset(p, true));
      presetGrid.appendChild(btn);
    });
  }

  function buildTable() {
    compareBody.innerHTML = "";
    PRESETS.forEach(p => {
      const lux = Math.round(computeBaseLux(p.lumens, p.area, p.distance, 1, 100));
      const rgb = kelvinToRGB(p.kelvin);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="venue-cell"><span class="venue-dot" style="background:${rgbString(rgb)}"></span>${p.icon} ${p.name}</td>
        <td>${p.kelvin}K</td>
        <td>${p.lumens} lm</td>
        <td>~${lux} lx</td>
        <td>${p.why}</td>
      `;
      tr.style.cursor = "pointer";
      tr.addEventListener("click", () => applyPreset(p, true));
      compareBody.appendChild(tr);
    });
  }

  /* ---------------- Scheme compare ---------------- */
  function snapshotScheme() {
    const kelvin = Number(ctSlider.value);
    const lux = Number(showLuxRaw());
    const totalWatt = Math.round(Number(wattSlider.value) * Number(fixtureCountSlider.value) * (Number(dimSlider.value) / 100));
    const costYear = Number(el("costYearValue").textContent.replace("$", ""));
    return { kelvin, lux, totalWatt, costYear };
  }
  function showLuxRaw() {
    return el("luxReadout").textContent.replace(/,/g, "");
  }
  function renderCompare() {
    const set = (prefix, s) => {
      if (!s) { ["k","lux","w","c"].forEach(k => el(`${prefix}_${k}`).textContent = "—"); return; }
      el(`${prefix}_k`).textContent = `${s.kelvin} K`;
      el(`${prefix}_lux`).textContent = `${s.lux} lx`;
      el(`${prefix}_w`).textContent = `${s.totalWatt} W`;
      el(`${prefix}_c`).textContent = `$${s.costYear}`;
    };
    set("cmpA", schemeA);
    set("cmpB", schemeB);
  }

  /* ---------------- Export spec sheet ---------------- */
  function exportSpecSheet() {
    const kelvin = ctSlider.value, lumens = lumSlider.value;
    const length = lengthSlider.value, width = widthSlider.value;
    const area = (length * width).toFixed(1);
    const lines = [
      "LUX LAB — LIGHTING DESIGN SPEC SHEET",
      "=====================================",
      `Space match: ${matchTag.textContent}`,
      `Zone type: ${activeZone}`,
      "",
      "-- Photometrics --",
      `Color Temperature: ${kelvin} K (${tempTag.textContent})`,
      `Lumens per fixture: ${lumens} lm`,
      `Fixture count: ${fixtureCountSlider.value}`,
      `Mounting: ${mountingSelect.options[mountingSelect.selectedIndex].text}`,
      `Beam angle: ${beamSlider.value}°`,
      `Dimming level: ${dimSlider.value}%`,
      `CRI: ${criSlider.value}`,
      `Resulting illuminance: ${luxReadout.textContent} ${luxUnit.textContent}`,
      `Compliance: ${el("complianceLine").textContent}`,
      `Glare: ${el("glareTag").textContent} / ${el("shadowTag").textContent}`,
      "",
      "-- Room --",
      `Dimensions: ${length} m x ${width} m (${area} m²)`,
      `Mounting height: ${distSlider.value} m`,
      `Wall/ceiling reflectance: ${reflectSlider.value}%`,
      `Daylight contribution: ${daylightSlider.value}%`,
      "",
      "-- Energy --",
      `Wattage per fixture: ${wattSlider.value} W`,
      `Efficacy: ${el("efficacyValue").textContent} lm/W`,
      `Total connected load: ${el("totalWattValue").textContent}`,
      `Estimated use: ${hoursSlider.value} h/day @ $${Number(rateSlider.value).toFixed(2)}/kWh`,
      `Estimated annual cost: ${el("costYearValue").textContent}`,
      "",
      "Generated by Lux Lab — Architect's Toolkit"
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lux-lab-spec-sheet.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ---------------- Events ---------------- */
  [ctSlider, lumSlider, distSlider, lengthSlider, widthSlider, fixtureCountSlider, beamSlider,
   dimSlider, wattSlider, hoursSlider, rateSlider, criSlider, reflectSlider, daylightSlider, timeSlider]
    .forEach(elm => elm.addEventListener("input", () => { clearActiveOnManualInput(); render(); }));

  [mountingSelect, circadianToggle, unitToggle].forEach(elm =>
    elm.addEventListener("change", () => render())
  );

  document.querySelectorAll(".zone-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".zone-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      activeZone = chip.dataset.zone;
      render();
    });
  });

  el("saveSchemeA").addEventListener("click", () => { schemeA = snapshotScheme(); renderCompare(); });
  el("saveSchemeB").addEventListener("click", () => { schemeB = snapshotScheme(); renderCompare(); });
  el("exportSpec").addEventListener("click", exportSpecSheet);

  presentToggle.addEventListener("click", () => {
    document.body.classList.toggle("presentation");
    const active = document.body.classList.contains("presentation");
    presentToggle.textContent = active ? "✕ Exit Presentation" : "🖥️ Presentation Mode";
    setTimeout(() => render(), 50);
  });

  window.addEventListener("resize", () => render());

  /* ---------------- Scroll reveal ---------------- */
  function initReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach(t => t.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    targets.forEach(t => io.observe(t));
  }

  /* ---------------- Quick-nav scroll spy ---------------- */
  function initQuickNav() {
    const links = Array.from(document.querySelectorAll(".quicknav a"));
    if (!links.length) return;
    const sections = links
      .map(a => document.getElementById(a.dataset.target))
      .filter(Boolean);

    links.forEach(link => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById(link.dataset.target);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    if (!("IntersectionObserver" in window) || !sections.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          links.forEach(l => l.classList.toggle("active", l.dataset.target === entry.target.id));
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px", threshold: 0 });
    sections.forEach(s => io.observe(s));
  }

  /* ---------------- Init ---------------- */
  buildPresets();
  buildTable();
  render();
  renderCompare();
  initReveal();
  initQuickNav();
})();
