// Use Box Muller to get a normal random ...
function normRand(mean = 0, stdDev = 1) {
    let u = 0; let v = 0;

    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();

    const w = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return w * stdDev + mean;
}

let stepFreq = 0, totalSteps = 0;
let cacheBPaths = [], cacheRPaths = [];

function run() {
    
    // Brokerage Acc Settings ...
    const bLump = parseFloat(document.getElementById("b-lump").value);
    const bCont = parseFloat(document.getElementById("b-cont").value);
    const bCAGR = parseFloat(document.getElementById("b-cagr").value) / 100.0;
    const bVoli = parseFloat(document.getElementById("b-voli").value) / 100.0;

    // Retirment Acc Settings ...
    const rLump = parseFloat(document.getElementById("r-lump").value);
    const rCont = parseFloat(document.getElementById("r-cont").value);
    const rCAGR = parseFloat(document.getElementById("r-cagr").value) / 100.0;
    const rTime = parseFloat(document.getElementById("r-time").value);
    const rWait = parseFloat(document.getElementById("r-wait").value) / 12.0;
    const rVoli = parseFloat(document.getElementById("r-voli").value) / 100.0;

    // FIRE Settings ...
    const fTarget = parseFloat(document.getElementById("f-target").value);
    const fwr = parseFloat(document.getElementById("f-wr").value);

    // Simulation Settings ...
    const sIter = parseInt(document.getElementById("s-iter").value);
    stepFreq    = parseInt(document.getElementById("s-step").value);
    const sMaxi = parseInt(document.getElementById("s-maxi").value);

    // Other Settings ...
    const inflation = parseFloat(document.getElementById("inflation").value) / 100.0;
    const contriFreq = parseInt(document.getElementById("contri-freq").value);

    const years = rTime + sMaxi;
    totalSteps = years * stepFreq;
    
    const stepsPerContri = Math.round(stepFreq / contriFreq);

    const { bPaths , rPaths , fSteps } = runSims({
        bLump, bCont, bCAGR, bVoli,
        rLump, rCont, rCAGR, rVoli,
        rTime, rWait, fTarget, fwr,
        inflation, stepsPerContri,
        stepFreq, 
        maxYears: years,
        iterations: sIter, 
    });

    cacheBPaths = bPaths;
    cacheRPaths = rPaths;

    const logspace = document.getElementById("logspace").checked;
    const totalPaths = bPaths.map((bPath, idx) => addArrays({ a: bPath, b: rPaths[idx] }));
    const seriesData = getPercentileSeries(totalPaths);
    drawChart("simChart", seriesData, totalSteps, stepFreq, null, logspace);

    const sortedFIRESteps = fSteps
    .map(step => (step === -1 ? Infinity : step))
    .sort((a, b) => a - b);

    const fStepsL = sortedFIRESteps.length;

    const formatFireYear = (pct) => {
        const step = sortedFIRESteps[Math.floor(fStepsL * pct)];
        return step === Infinity ? "Never" : (step / stepFreq).toFixed(1) + " yrs";
    };

    const yearsFIRE = { 
        p10: formatFireYear(0.1), 
        p30: formatFireYear(0.3), 
        p50: formatFireYear(0.5),
        p70: formatFireYear(0.70), 
        p90: formatFireYear(0.90)
    };

    let rows = ["p90", "p70", "p50", "p30", "p10"];
    rows.forEach(key => {
        document.getElementById(key + "yr").textContent = yearsFIRE[key];
    });
}

function runSims(settings) {
    const {
        bLump, bCont, bCAGR, bVoli,
        rLump, rCont, rCAGR, rVoli,
        rTime, rWait, fTarget, fwr,
        inflation, stepsPerContri,
        stepFreq, maxYears,
        iterations
    } = settings;

    const dt = 1 / stepFreq;
    const rStep = Math.round(rTime * stepFreq);
    const waitSteps = Math.round(rWait * stepFreq);
    const maxSteps = Math.round(maxYears * stepFreq);
    const baseWithdraw = fwr / stepFreq;

    // GBM
    const bDrift = dt * (Math.log(1 + bCAGR) - 0.5 * bVoli * bVoli);
    const bDiff = bVoli * Math.sqrt(dt);
    const rDrift = dt * (Math.log(1 + rCAGR) - 0.5 * rVoli * rVoli);
    const rDiff = rVoli * Math.sqrt(dt);

    const bPaths = [], rPaths = [], fSteps = [];

    for (let i = 0; i < iterations; i++) {
        let bBal = bLump;
        let rBal = rLump;
        const bPath = [bBal];
        const rPath = [rBal];

        let hitTargetStep = -1;
        let fireStep = -1;

        for (let step = 1; step <= maxSteps; step++) {
            const z = normRand();
            const infFactor = Math.pow(1 + inflation, step / stepFreq);

            if (fireStep === -1) {
                // Accumulation
                const isContri = (step % stepsPerContri === 0);
                bBal = bBal * Math.exp(bDrift + bDiff * z) + (isContri ? bCont : 0);
                rBal = rBal * Math.exp(rDrift + rDiff * z) + (isContri ? rCont : 0);

                if (hitTargetStep === -1 && (bBal + rBal) >= fTarget * infFactor) {
                    hitTargetStep = step;
                }
                if (hitTargetStep !== -1 && (step - hitTargetStep) >= waitSteps) {
                    fireStep = step;
                }
            } else {
                // Distribution
                const stepWithdraw = baseWithdraw * infFactor;

                // Withdraw from Brokerage first ...
                if (bBal >= stepWithdraw) {
                    bBal -= stepWithdraw;
                } else {
                    const shortfall = stepWithdraw - bBal;
                    bBal = 0;
                    if (step >= rStep) {
                        rBal = Math.max(0, rBal - shortfall);
                    }
                }

                bBal = bBal * Math.exp(bDrift + bDiff * z);
                rBal = rBal * Math.exp(rDrift + rDiff * z);
            }

            bPath.push(bBal);
            rPath.push(rBal);
        }

        bPaths.push(bPath);
        rPaths.push(rPath);
        fSteps.push(fireStep);
    }

    return { bPaths, rPaths, fSteps };
}

function refresh() {
    const bPaths = cacheBPaths, rPaths = cacheRPaths;

    const logspace = document.getElementById("logspace").checked;
    const totalPaths = bPaths.map((bPath, idx) => addArrays({ a: bPath, b: rPaths[idx] }));
    const seriesData = getPercentileSeries(totalPaths);
    drawChart("simChart", seriesData, totalSteps, stepFreq, null, logspace);
}

function addArrays({a,b}) {
    const l = Math.min(a.length, b.length);
    const c = new Float64Array(l);
    for (i = 0; l > i; i++) c[i] = a[i] + b[i];
    return c;
}

function getPercentileSeries(paths) {
    const numPaths = paths.length;
    const steps = paths[0].length;

    const 
    p10 = new Array(steps), 
    p30 = new Array(steps), 
    p50 = new Array(steps), 
    p70 = new Array(steps), 
    p90 = new Array(steps)
    ;

    const col = new Float64Array(numPaths);
    for (let s = 0; s < steps; s++) {
        for (let i = 0; i < numPaths; i++) col[i] = paths[i][s];
        col.sort();
        p10[s] = col[Math.floor(numPaths * 0.10)];
        p30[s] = col[Math.floor(numPaths * 0.30)];
        p50[s] = col[Math.floor(numPaths * 0.50)];
        p70[s] = col[Math.floor(numPaths * 0.70)];
        p90[s] = col[Math.floor(numPaths * 0.90)];
    }

    return [
        { name: "10p", color: "#e51f1f", data: p10 },
        { name: "30p", color: "#f2a134", data: p30 },
        { name: "50p", color: "#2600ff", data: p50 },
        { name: "70p", color: "#bbdb44", data: p70 },
        { name: "90p", color: "#44ce1b", data: p90 }
    ];
}

function drawChart(canvasId, data, totalSteps, stepFreq, benchmarkData = null, 
    logspace = false, benchmark = false, fill = false, min = null, max = null, sign = "$", back = false) {

    // Transform functions
    const logt = (arr) => logspace ? arr.map(v => v > 0 ? Math.log(v) : 0) : arr;
    const subt = (arr, bch) => (benchmark && bch) ? arr.map((v, i) => v - bch[i]) : arr;

    const logBenchmark = benchmarkData ? logt(benchmarkData) : null;

    const fullTransform = (arr) => subt(logt(arr), logBenchmark);

    const transformedBenchmark = benchmarkData ? fullTransform(benchmarkData) : null

    const transformedData = data.map(v => ({
        ...v,
        data: fullTransform(v.data)
    }));
    
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, width, height);
    ctx.font = "12px sans-serif";

    const allValues = [...transformedData.flatMap(v => v.data), ...(transformedBenchmark || [])];
    const minVal = (min == null) ? Math.min(...allValues) * 0.95 : min;
    const maxVal = (max == null) ? Math.max(...allValues) * 1.05 : max;

    const getX = (step) => pad.left + (step / totalSteps) * plotW;
    const getY = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

    // Measure widest label ... 
    const yTicks = 5;
    const yLabels = [];
    let maxLabelWidth = 0;

    for (let i = 0; i <= yTicks; i++) {
        const val = minVal + (maxVal - minVal) * (i / yTicks);
        const str = Math.round(val).toLocaleString();
        const label = back ? str + sign : sign + str;
        
        yLabels.push({ val, label });
        const width = ctx.measureText(label).width;
        if (width > maxLabelWidth) maxLabelWidth = width;
    }

    const pad = { 
        top: 35, 
        right: 12, 
        bottom: 25, 
        left: Math.ceil(maxLabelWidth) + 12
    };

    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    ctx.strokeStyle = "#e5e7eb";
    ctx.fillStyle = "#4b5563";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    yLabels.forEach(({ val, label }) => {
        const y = getY(val);

        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.stroke();

        ctx.fillText(label, pad.left - 10, y);
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const totalYears = Math.round(totalSteps / stepFreq);
    const yearStep = Math.max(1, Math.ceil(totalYears / 10));

    for (let yr = 0; yr <= totalYears; yr += yearStep) {
        const step = Math.min(totalSteps, yr * stepFreq);
        const x = getX(step);
        ctx.fillText(`Yr ${yr}`, x, height - pad.bottom + 10);
    }

    if (fill && transformedData.length >= 2) {
        const lower = transformedData.at(0).data; 
        const upper = transformedData.at(-1).data; 

        ctx.fillStyle = "rgba(170, 255, 200, 0.25)";
        ctx.beginPath();
        
        upper.forEach((val, step) => {
            const x = getX(step), y = getY(val);
            step === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        
        for (let step = totalSteps; step >= 0; step--) {
            ctx.lineTo(getX(step), getY(lower[step]));
        }
        
        ctx.closePath();
        ctx.fill();
    }

    const legend = [];
    function plotLine(data, color, name, lineWidth = 2, dashed = false) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        if (dashed) ctx.setLineDash([6, 4]);

        ctx.beginPath();
        data.forEach((val, step) => {
            const x = getX(step);
            const y = getY(val);
            step === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();

        legend.push({ label: name , color: color });
    }

    const lineWidth = 2;
    transformedData.forEach(v => { plotLine(v.data, v.color, v.name, lineWidth) });

    // Add Benchmark
    if (benchmarkData) plotLine(transformedBenchmark, "#6b7280", "Savings", lineWidth, true); 
    

    let legendX = pad.left;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    legend.forEach((item) => {
        ctx.fillStyle = item.color;
        ctx.fillRect(legendX, 14, 14, 14);
        ctx.fillStyle = "#111827";
        ctx.fillText(item.label, legendX + 20, 21);
        legendX += ctx.measureText(item.label).width + 42;
    });
}

// Enfore the correct usage of step & contri freqs
const stepFrequency = document.getElementById("s-step");
const contriFrequency = document.getElementById("contri-freq");
function enforceFrequency() {
    const step = parseInt(stepFrequency.value, 10) || 12;
    const contri = parseInt(contriFrequency.value, 10) || 12;

    if (step < contri) stepFrequency.value = contri;
}
stepFrequency.addEventListener("change", enforceFrequency);
contriFrequency.addEventListener("change", enforceFrequency);

const runButton = document.getElementById("run-button");
runButton.addEventListener("click", run);

const logCheck = document.getElementById("logspace");
logCheck.addEventListener("change", refresh);

run();

