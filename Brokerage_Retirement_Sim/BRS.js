function run() {
    
    // Brokerage Acc Settings ...
    const bLump = parseFloat(document.getElementById("b-lump").value);
    const bCont = parseFloat(document.getElementById("b-cont").value);
    const bCAGR = parseFloat(document.getElementById("b-cagr").value);
    const bVoli = parseFloat(document.getElementById("b-voli").value);

    // Retirment Acc Settings ...
    const rLump = parseFloat(document.getElementById("r-lump").value);
    const rCont = parseFloat(document.getElementById("r-cont").value);
    const rCAGR = parseFloat(document.getElementById("r-cagr").value);
    const rTime = parseFloat(document.getElementById("r-time").value);
    const rWait = parseFloat(document.getElementById("r-wait").value);
    const rVoli = parseFloat(document.getElementById("r-voli").value);

    // FIRE Settings ...
    const fTarget = parseFloat(document.getElementById("f-target").value);
    const fwr = parseFloat(document.getElementById("f-wr").value);

    // Simulation Settings ...
    const sIter = parseInt(document.getElementById("s-iter").value);
    const sSter = parseInt(document.getElementById("s-step").value);
    const sMaxi = parseInt(document.getElementById("s-maxi").value);

    // Other Settings ...
    const inflation = parseFloat(document.getElementById("inflation").value);
    const contriFreq = parseInt(document.getElementById("contri-freq").value);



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

run();

