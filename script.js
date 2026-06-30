const form = document.querySelector("#therapy-form");
const depth = document.querySelector("#depth");
const depthLabel = document.querySelector("#depthLabel");
const dataFile = document.querySelector("#dataFile");
const dataStatus = document.querySelector("#dataStatus");
const exportReport = document.querySelector("#exportReport");

const metricNames = ["Potency", "Safety", "Stability", "Target fit", "Manufacturing"];
const metricKeys = ["potency", "safety", "stability", "target", "manufacturing"];

const appState = {
  customVariants: null,
  dataSource: "Built-in simulated data",
  latestRun: null,
};

const diseaseProfiles = {
  cancer: {
    label: "cancer immunotherapy",
    boost: { potency: 16, safety: 4, stability: 5, target: 17, manufacturing: 3 },
    insight:
      "For cancer, MLDE is most useful when it searches for variants that bind mutated or overexpressed targets more tightly while screening out designs with high immune risk.",
  },
  autoimmune: {
    label: "autoimmune disease",
    boost: { potency: 7, safety: 18, stability: 10, target: 8, manufacturing: 4 },
    insight:
      "For autoimmune disease, the best variants usually trade maximum potency for cleaner immune behavior, steadier exposure, and fewer off-target inflammatory signals.",
  },
  enzyme: {
    label: "inherited enzyme deficiency",
    boost: { potency: 9, safety: 7, stability: 18, target: 8, manufacturing: 9 },
    insight:
      "For enzyme replacement, MLDE can identify variants that keep catalytic activity while improving folding, half-life, and manufacturability.",
  },
  viral: {
    label: "viral infection",
    boost: { potency: 15, safety: 6, stability: 6, target: 16, manufacturing: 5 },
    insight:
      "For viral disease, adaptable protein design matters because variants can be re-ranked as viral targets mutate or patient immune constraints change.",
  },
};

const proteinProfiles = {
  antibody: { potency: 58, safety: 54, stability: 61, target: 63, manufacturing: 55 },
  enzyme: { potency: 50, safety: 48, stability: 52, target: 46, manufacturing: 50 },
  cytokine: { potency: 64, safety: 38, stability: 44, target: 51, manufacturing: 47 },
  binder: { potency: 55, safety: 57, stability: 50, target: 60, manufacturing: 58 },
  aav: { potency: 53, safety: 49, stability: 58, target: 62, manufacturing: 46 },
  crispr: { potency: 60, safety: 42, stability: 48, target: 57, manufacturing: 44 },
};

const priorityBoosts = {
  balanced: { potency: 5, safety: 5, stability: 5, target: 5, manufacturing: 5 },
  potency: { potency: 18, safety: -3, stability: 2, target: 10, manufacturing: -2 },
  safety: { potency: 2, safety: 20, stability: 6, target: 4, manufacturing: 3 },
  stability: { potency: 3, safety: 5, stability: 20, target: 3, manufacturing: 8 },
  manufacturing: { potency: 2, safety: 4, stability: 8, target: 2, manufacturing: 20 },
};

const mutationSets = [
  "S34Y + L88F + N142D",
  "G17A + Q61R + T205P",
  "R45K + V120I + D233E",
  "A29T + Y73H + K188R",
  "P12S + M96L + E214Q",
];

function clamp(value) {
  return Math.max(10, Math.min(98, Math.round(Number(value) || 0)));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getConfig() {
  return {
    disease: document.querySelector("#disease").value,
    protein: document.querySelector("#protein").value,
    priority: document.querySelector("#priority").value,
    hlaRisk: document.querySelector("#hlaRisk").checked,
    rapidClearance: document.querySelector("#rapidClearance").checked,
    mutationSpecific: document.querySelector("#mutationSpecific").checked,
    depth: Number(depth.value),
  };
}

function calculateProfiles(config) {
  const baseline = { ...proteinProfiles[config.protein] };
  const disease = diseaseProfiles[config.disease].boost;
  const priority = priorityBoosts[config.priority];
  const depthBonus = config.depth * 3;

  const patientAdjustments = {
    potency: config.mutationSpecific ? 7 : 1,
    safety: config.hlaRisk ? 10 : 2,
    stability: config.rapidClearance ? 12 : 3,
    target: config.mutationSpecific ? 11 : 2,
    manufacturing: 4,
  };

  if (config.hlaRisk) baseline.safety -= 9;
  if (config.rapidClearance) baseline.stability -= 8;
  if (config.mutationSpecific) baseline.target -= 6;

  const optimized = {};
  Object.keys(baseline).forEach((key) => {
    optimized[key] = clamp(
      baseline[key] + disease[key] + priority[key] + patientAdjustments[key] + depthBonus
    );
    baseline[key] = clamp(baseline[key]);
  });

  return { baseline, optimized };
}

function renderMetrics(containerId, values) {
  const container = document.querySelector(containerId);
  container.innerHTML = "";

  const metricMap = {
    Potency: values.potency,
    Safety: values.safety,
    Stability: values.stability,
    "Target fit": values.target,
    Manufacturing: values.manufacturing,
  };

  metricNames.forEach((name) => {
    const row = document.createElement("div");
    row.className = "metric-row";
    row.innerHTML = `
      <dt>${escapeHtml(name)}</dt>
      <dd class="bar"><span style="width: ${metricMap[name]}%"></span></dd>
      <dd>${metricMap[name]}</dd>
    `;
    container.appendChild(row);
  });
}

function average(values, keys = metricKeys) {
  return Math.round(keys.reduce((sum, key) => sum + clamp(values[key]), 0) / keys.length);
}

function scoreSimulatedVariants(optimized, config) {
  const variants = mutationSets.map((mutation, index) => {
    const jitter = (index - 2) * 4;
    const variant = {
      name: `V-${index + 1}`,
      mutation,
      potency: clamp(optimized.potency - Math.abs(jitter) + (index === 1 ? 4 : 0)),
      safety: clamp(optimized.safety + jitter - (config.priority === "potency" ? 4 : 0)),
      stability: clamp(optimized.stability - index * 2 + config.depth),
      target: clamp(optimized.target + (config.mutationSpecific ? 6 - index : index)),
      manufacturing: clamp(optimized.manufacturing + 5 - index * 3),
    };
    variant.overall = average(variant);
    return variant;
  });

  return variants.sort((a, b) => b.overall - a.overall);
}

function normalizeVariant(row, index) {
  const variant = {
    name: row.name || row.variant || row.id || `Imported-${index + 1}`,
    mutation: row.mutation || row.mutations || row.sequence_change || "Not provided",
    potency: clamp(row.potency),
    safety: clamp(row.safety),
    stability: clamp(row.stability),
    target: clamp(row.target || row.target_fit || row.targetFit),
    manufacturing: clamp(row.manufacturing || row.manufacturability),
  };
  variant.overall = clamp(row.overall || average(variant));
  return variant;
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((header) => header.trim());

  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    return headers.reduce((row, header, index) => {
      row[header] = cells[index] ? cells[index].trim() : "";
      return row;
    }, {});
  });
}

function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let quoted = false;

  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current);
  return cells;
}

function parseImportedData(fileName, text) {
  const rawRows = fileName.toLowerCase().endsWith(".json") ? JSON.parse(text) : parseCsv(text);
  const rows = Array.isArray(rawRows) ? rawRows : rawRows.variants;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("No variants were found. Use an array of variants or an object with a variants array.");
  }
  return rows.map(normalizeVariant).sort((a, b) => b.overall - a.overall);
}

function renderVariants(variants) {
  const rows = document.querySelector("#variantRows");
  rows.innerHTML = "";

  variants.forEach((variant, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${escapeHtml(variant.name)}</strong></td>
      <td>${escapeHtml(variant.mutation)}</td>
      <td>${variant.potency}</td>
      <td>${variant.safety}</td>
      <td>${variant.stability}</td>
      <td><span class="pill ${index === 0 ? "best" : ""}">${variant.overall}</span></td>
    `;
    rows.appendChild(row);
  });
}

function renderScores(baseline, optimized, config) {
  const efficiency = clamp(
    35 + config.depth * 7 + (optimized.manufacturing - baseline.manufacturing) * 0.7
  );
  const precision = clamp(
    30 + (optimized.target - baseline.target) * 0.9 + (optimized.potency - baseline.potency) * 0.5
  );
  const adaptability = clamp(
    34 +
      config.depth * 6 +
      (config.mutationSpecific ? 10 : 0) +
      (config.hlaRisk ? 6 : 0) +
      (config.rapidClearance ? 6 : 0)
  );

  const scores = { efficiency, precision, adaptability };
  document.querySelector("#efficiencyScore").textContent = `${efficiency}%`;
  document.querySelector("#precisionScore").textContent = `${precision}%`;
  document.querySelector("#adaptabilityScore").textContent = `${adaptability}%`;
  return scores;
}

function renderInsight(config, topVariant) {
  const disease = diseaseProfiles[config.disease];
  const sourceNote = appState.customVariants ? "imported dataset" : "simulated MLDE library";
  document.querySelector("#insightTitle").textContent = `${topVariant.name} is the strongest candidate`;
  document.querySelector("#insightText").textContent =
    `${disease.insight} The current ${sourceNote} selected ${topVariant.mutation} because it produced the best combined potency, safety, stability, target fit, and manufacturing score for ${disease.label}.`;
}

function runSimulation(event) {
  if (event) event.preventDefault();
  const config = getConfig();
  const { baseline, optimized } = calculateProfiles(config);
  const variants = appState.customVariants || scoreSimulatedVariants(optimized, config);
  const scores = renderScores(baseline, optimized, config);

  renderMetrics("#baselineMetrics", baseline);
  renderMetrics("#optimizedMetrics", optimized);
  renderVariants(variants);
  renderInsight(config, variants[0]);

  document.querySelector("#libraryTitle").textContent = appState.customVariants
    ? "Ranked imported dataset"
    : "Ranked MLDE library";
  document.querySelector("#baselineVisual").style.setProperty("--twist", `${8 + config.depth * 3}deg`);
  document.querySelector("#optimizedVisual").style.setProperty("--twist", `${20 + config.depth * 5}deg`);

  appState.latestRun = {
    createdAt: new Date().toISOString(),
    dataSource: appState.dataSource,
    config,
    scores,
    baseline,
    optimized,
    rankedVariants: variants,
  };
}

function handleFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      appState.customVariants = parseImportedData(file.name, reader.result);
      appState.dataSource = file.name;
      dataStatus.textContent = `Loaded ${appState.customVariants.length} variants from ${file.name}.`;
      runSimulation();
    } catch (error) {
      appState.customVariants = null;
      appState.dataSource = "Built-in simulated data";
      dataStatus.textContent = `Import failed: ${error.message}`;
      runSimulation();
    }
  };
  reader.readAsText(file);
}

function downloadCurrentReport() {
  if (!appState.latestRun) runSimulation();
  const blob = new Blob([JSON.stringify(appState.latestRun, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "mlde-therapy-report.json";
  link.click();
  URL.revokeObjectURL(url);
}

depth.addEventListener("input", () => {
  depthLabel.textContent = `${depth.value} ${Number(depth.value) === 1 ? "round" : "rounds"}`;
});

form.addEventListener("submit", runSimulation);
dataFile.addEventListener("change", handleFileImport);
exportReport.addEventListener("click", downloadCurrentReport);
document.querySelectorAll("select, input:not([type='file'])").forEach((input) => {
  input.addEventListener("change", runSimulation);
});

runSimulation();
