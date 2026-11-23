// Amount of columns in ANSUR data
const ANSUR_COLS = 166;
// Amount of women tested, and men tested. (Plus 1 due to titles ...)
const WOMEN = 2209, MEN = 1775;

// Hold data when done processing
let title = [];
let men_data = [];
let wom_data = [];

async function processAllData() {
    await Promise.all([processMenData(), processWomData()]);
    update();
}

async function processMenData() {
    const data = await read(".ansur_men.txt")
    if (data) {
        men_data = processANSURTSV(data, MEN);
        console.log("Men Data Loaded...");
    }
}

async function processWomData() {
    const data = await read(".ansur_women.txt")
    if (data) {
        wom_data = processANSURTSV(data, WOMEN);
        console.log("Women Data Loaded...");
    }
}

function processANSURTSV(data) {
    if (!data || !data.trim()) return [];

    const rows = data.trim().split(/\r?\n/);
    const delimiter = rows[0].includes("\t") ? "\t" : ",";
    const headerCols = rows[0].split(delimiter);
    title = headerCols;
    const colCount = headerCols.length;

    console.log("Detected delimiter:", JSON.stringify(delimiter), "| Columns:", colCount, "| Rows:", rows.length);

    const columns = Array.from({ length: colCount }, () => []);

    for (let i = 1; i < rows.length; i++) {
        const cols = rows[i].split(delimiter);
        for (let j = 0; j < colCount; j++) {
            const cleaned = (cols[j] ?? "").replace(/["']/g, "").trim();
            const val = Number(cleaned);
            if (cleaned !== "" && !Number.isNaN(val)) {
                columns[j].push(val);
            }
        }
    }

    return columns;
}

async function read(dir) {
    const r = await fetch(dir);
    console.log("Fetch status for", dir, r.status);
    if (!r.ok) {
        throw new Error(`Failed to fetch ${dir}: ${r.status} ${r.statusText}`);
    }
    const text = await r.text();
    console.log("First 200 chars of", dir, ":", JSON.stringify(text.slice(0, 200)));
    return text;
}

const xInputBox = document.getElementById("x-input");
const yInputBox = document.getElementById("y-input");
xInputBox.addEventListener("change", update);
yInputBox.addEventListener("change", update);
const selfX = document.getElementById("self-x");
const selfY = document.getElementById("self-y");
selfX.addEventListener("change", update);
selfY.addEventListener("change", update);
const menSetting = document.getElementById("men");
const womSetting = document.getElementById("women");
menSetting.addEventListener("change", update);
womSetting.addEventListener("change", update);

function update() {
    if (!men_data.length) return;

    const xInput = measurementIndex[xInputBox.value] ;
    const yInput = measurementIndex[yInputBox.value] ;

    const sy = [parseFloat(selfY.value)];
    const sx = [parseFloat(selfX.value)];

    console.log("X Key: " + xInput + " Label: " + title[xInput]);
    console.log("Y Key: " + yInput + " Label: " + title[yInput]);

    const xm = men_data[xInput];
    const ym = men_data[yInput];
    const cm = "rgba(100, 100, 255, 0.334)";

    const xw = wom_data[xInput];
    const yw = wom_data[yInput];
    const cw = "rgba(200, 100, 100, 0.334)";

    const cn = "rgba(200, 200, 50, 0.334)";

    let combine = [];

    const men = menSetting.checked;
    const wom = womSetting.checked;

    const menD = [xm, ym, cm, 2], womD = [xw, yw, cw, 2]

    if (men && wom)   combine = [menD, womD];
    else if (men)     combine = [menD];
    else if (wom)     combine = [womD];
    else              combine = [[xm, ym, cn], [xw, yw, cn]];

    if (sx && sy) {
        combine.push([sx, sy, "rgba(255, 000, 255, 1.0)", 4]);
        console.log("Self Plot Pushed ...");
    }

    scatterChart(combine);
}

function scatterChart(data, options = {}) {

    const {
        xTicks = 5,
        yTicks = 5,
        xFormat = {},
        yFormat = {},
        xAxisTitle = "",
        yAxisTitle = "",
    } = options;

    const canvas = document.getElementById("scatter");
    const ctx = canvas.getContext("2d");
    
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "12px sans-serif";

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [sx, sy] of data) {
        const len = Math.min(sx.length, sy.length);
        for (let i = 0; i < len; i++) {
            const vx = sx[i];
            const vy = sy[i];
            if (!Number.isFinite(vx) || !Number.isFinite(vy)) continue;
            if (vx < minX) minX = vx;
            if (vx > maxX) maxX = vx;
            if (vy < minY) minY = vy;
            if (vy > maxY) maxY = vy;
        }
    }

    const tickLen = 5;
    const labelGap = 6;
    const xTitleSpace = xAxisTitle ? 20 : 0;
    const yTitleSpace = yAxisTitle ? 20 : 0;

    // Y labels ...
    const yLabels = [];
    let maxLabelWidth = 0;
    for (let i = 1; i <= yTicks; i++) {
        const val = minY + (maxY - minY) * (i / yTicks);
        const label = formatTickValue(val, yFormat);
        yLabels.push({ val, label });

        const w = ctx.measureText(label).width;
        if (w > maxLabelWidth) maxLabelWidth = w;
    }

    // X Labels ...
    const xLabels = [];
    for (let i = 1; i <= xTicks; i++) {
        const val = minX + (maxX - minX) * (i / xTicks);
        const label = formatTickValue(val, xFormat);
        xLabels.push({ val, label });
    }

    const padTop = 15;
    const padRight = 10;
    const padLeft = Math.ceil(maxLabelWidth + tickLen + labelGap + yTitleSpace + 2);
    const padBottom = Math.ceil(12 + tickLen + labelGap + xTitleSpace + 2);

    const plotLeft = padLeft;
    const plotRight = Math.max(plotLeft + 1, width - padRight);
    const plotTop = padTop;
    const plotBottom = Math.max(plotTop + 1, height - padBottom);

    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const spanX = (maxX - minX) || 1;
    const spanY = (maxY - minY) || 1;

    const cX = (x) => plotLeft + ((x - minX) / spanX) * plotW;
    const cY = (y) => plotBottom - ((y - minY) / spanY) * plotH;

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plotLeft, plotTop);
    ctx.lineTo(plotLeft, plotBottom);
    ctx.lineTo(plotRight, plotBottom);
    ctx.stroke();

    ctx.fillStyle = "#000";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (const { val, label } of yLabels) {
        const py = cY(val);
        ctx.beginPath();
        ctx.moveTo(plotLeft - tickLen, py);
        ctx.lineTo(plotLeft, py);
        ctx.stroke();

        ctx.fillText(label, plotLeft - tickLen - labelGap, py);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (const { val, label } of xLabels) {
        const px = cX(val);
        ctx.beginPath();
        ctx.moveTo(px, plotBottom);
        ctx.lineTo(px, plotBottom + tickLen);
        ctx.stroke();

        ctx.fillText(label, px, plotBottom + tickLen + labelGap);
    }

    ctx.fillStyle = "#000";
    if (xAxisTitle) {
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(xAxisTitle, plotLeft + plotW / 2, height - 2);
    } if (yAxisTitle) {
        ctx.save();
        ctx.translate(12, plotTop + plotH / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(yAxisTitle, 0, 0);
        ctx.restore();
    }

    for (const [sx, sy, sColor, sSize] of data) {
        ctx.fillStyle = sColor;
        const size = sSize
        const len = Math.min(sx.length, sy.length);
        for (let i = 0; i < len; i++) {
            if (!Number.isFinite(sx[i]) || !Number.isFinite(sy[i])) continue;
            const cx = cX(sx[i]);
            const cy = cY(sy[i]);
            ctx.beginPath();
            ctx.arc(cx, cy, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function formatTickValue(val, { prefix = "", suffix = "", decimals = 0 } = {}) {
    const factor = 10 ** decimals;
    const rounded = Math.round(val * factor) / factor;
    return `${prefix}${rounded.toLocaleString()}${suffix}`;
}

const measurementIndex = {
  "AB-EXT-DEPTH-SIT": 1,
  "ACROMION_HT": 2,
  "ACR_HT-SIT": 3,
  "ACR-RADL_LNTH": 4,
  "ANKLE_CIRC": 5,
  "AXILLA_HT": 6,
  "ARM_CIRC-AXILLARY": 7,
  "FOOT_CIRC": 8,
  "INSTEP_LNTH": 9,
  "BIACROMIAL_BRTH": 10,
  "ARMCIRCBCPS_FLEX": 11,
  "BIDELTOID_BRTH": 12,
  "BIMALLEOLAR_BRTH": 13,
  "BISPINOUS_BRTH": 14,
  "BITR_MENTON_ARC": 15,
  "BITR-CORONAL_ARC": 16,
  "BITR-CRINION_ARC": 17,
  "BITR-MINIMUM_FRNTAL_ARC": 18,
  "BITR_SUBMANDIBULAR_ARC": 19,
  "BITR_SUBNASALE_ARC": 20,
  "BIZYGOMATIC_BRTH": 21,
  "BUSTPOINT_TO_BUSTPOINT_BRTH": 22,
  "BUTTOCK_CIRC": 23,
  "BUTT_DEPTH": 24,
  "BUTT_HT": 25,
  "BUTT_KNEE_LNTH": 26,
  "BUTT_POPLITEAL_LNTH": 27,
  "CALF_CIRC": 28,
  "CALF_HT": 29,
  "CERVIC_HT": 30,
  "CERVIC_HT_SITTING": 31,
  "CHEST_BRTH": 32,
  "CHEST_CIRC": 33,
  "CHEST_CIRC_AT_SCYE": 34,
  "CHEST_CIRC-BELOW_BUST_": 35,
  "CHEST_DEPTH": 36,
  "CHEST_HT": 37,
  "CROTCH_HT": 38,
  "CROTCH_UMBILICUS": 39,
  "CROTCH_NAT_WAIST": 40,
  "CRTCH_PST_NATURAL": 41,
  "CRTCH_PST_OMPHALION": 42,
  "EAR_BRTH": 43,
  "EAR_LNTH": 44,
  "EAR_LNTH-ABOVE_TRAGION": 45,
  "EAR_PROTRUSION": 46,
  "ELBOW_CIRC-EXTENDED": 47,
  "ELBOW_REST_HT": 48,
  "EYE_HT-SITTING": 49,
  "FOOT_BRTH": 50,
  "FOOT_LNTH": 51,
  "FOREARM_CIRC-FLEXED": 52,
  "FOREARM_TO_FOREARM_BRTH": 53,
  "FOREARM-HAND_LENTH": 54,
  "FUNCTIONAL_LEG_LNTH": 55,
  "GLUTEAL_FURROW_HT": 56,
  "HAND_BRTH_AT_METACARPALE": 57,
  "HAND_CIRC_AT_METACARPALE": 58,
  "HAND_LNTH": 59,
  "HEAD_BRTH": 60,
  "HEAD_CIRC": 61,
  "HEAD_LNTH": 62,
  "HEEL_ANKLE_CIRC": 63,
  "HEEL_BRTH": 64,
  "HIP_BRTH": 65,
  "HIP_BRTH_SITTING": 66,
  "ILIOCRISTALE_HT": 67,
  "INTERPUPILLARY_DIST": 68,
  "INTRSCY_DIST": 69,
  "INTRSCY_MID_DIST": 70,
  "KNEE_CIRC": 71,
  "PATELLA-MID_HT": 72,
  "KNEE_HT_-_SITTING": 73,
  "LATERAL_FEMORAL_EPICONDYLE_HT": 74,
  "LATERAL-MALLEOUS_HT": 75,
  "THIGH_CIRC-DISTAL": 76,
  "OVRHD_EXT_REACH": 84,
  "OVRHD_SIT_REACH": 85,
  "POPLITEAL_HT-SITTING": 86,
  "RADIALE-STYLION_LNTH": 87,
  "SCYE_CIRC_OVER_ACROMION": 88,
  "SCYE_DEPTH": 89,
  "SHOULDER_CIRC": 90,
  "SHOULDER_ELBOW_LNTH": 91,
  "SHOULDER_LNTH": 92,
  "SITTING_HT": 93,
  "SPINE_TO_ELBOW_LNTH_(SL)": 94,
  "SPINE_TO_SCYE_LNTH_(SL)": 95,
  "SPINE_TO_WRIST_LNTH_(SL)": 96,
  "SLEEVE-OUTSEAM_LNTH": 97,
  "SPAN": 98,
  "STATURE": 99,
  "STRAP_LNTH": 100,
  "SUPRASTERNALE_HT": 101,
  "TENTH_RIB": 102,
  "THIGH_CIRC-PROXIMAL": 103,
  "THIGH_CLEARANCE": 104,
  "THUMB_BRTH": 105,
  "THUMB-TIP_REACH": 106,
  "TROCHANTERION_HT": 107,
  "VERTICAL_TRUNK_CIRC": 108,
  "WAIST_NAT_LNTH": 109,
  "WAIST_OMPH_LNTH": 110,
  "WAIST_BRTH_OMPHALION": 111,
  "WAIST_CIRC_NATURAL": 112,
  "WAIST_CIRC-OMPHALION": 113,
  "WAIST_DEPTH-OMPHALION": 114,
  "WST_NAT_FRONT": 115,
  "WST_OMP_FRONT": 116,
  "WAIST_HT_NATURAL": 117,
  "WAIST_HT-OMPHALION": 118,
  "WAIST_HT_SIT_NATURAL": 119,
  "WAIST_HT-UMBILICUS-SITTING": 120,
  "WAIST_HIP_LNTH": 121,
  "WRIST_TO_INDEX_FINGER_LNTH": 128,
  "WRIST_TO_THUMBTIP_LNTH": 129,
  "WRST_LNTH_TO_WALL": 130,
  "WRST_EXT_TO_WALL": 131,
  "EST_HT_FEET_ANSUR88": 152,
  "EST_HT_INCH_ANSUR88": 153,
  "ESTIMATED_WEIGHT,_LBS-ANSUR88": 154
};

processAllData();