
// Amount of columns in ANSUR data
const ANSUR_COLS = 166;
// Amount of women tested, and men tested. (Plus 1 due to titles ...)
const WOMEN = 2209, MEN = 1775;

// Hold data when done processing
let men_data = [];
let wom_data = [];

function processAllData() {
    processMenData();
    processWomData();
}

async function processMenData() {
    const data = await read(".ansur_men.txt")
    men_data = processANSURTSV(data, MEN);
}

async function processWomData() {
    const data = await read(".ansur_women.txt")
    wom_data = processANSURTSV(data, WOMEN);
}

function processANSURTSV(data, samples) {
    const items = data.trim().split(/\t|\r?\n/);
    const processedData = [];

    for (i = 0; samples > i; i++) 
        for (j = 0; ANSUR_COLS > j; j++) 
            processedData.push(items[i][j]);

    return processedData;
}

async function read(dir) {
    try {
        const r = await fetch(dir);
        if (!r.ok) throw new Error("Error in reading file ...");

        const t = await r.text();

        return t;
    } catch (error) {
        console.error(error);
    }
}

// Load all data ...
processAllData();