const runButton = document.getElementById("run-button");
runButton.addEventListener("click", run);

function run() {
    const cagr = parseFloat(document.getElementById("CAGR").value) / 100.0;
    const dtoc = parseFloat(document.getElementById("contri").value);
    const value = parseFloat(document.getElementById("value").value);
    const target = parseFloat(document.getElementById("target").value)

    const timeToRetireOld = Math.log(target / value) / Math.log(cagr+1);
    const timeToRetireNew = Math.log(target / (value + dtoc)) / Math.log(cagr+1);

    const difference = timeToRetireOld - timeToRetireNew;

    document.getElementById("years-no").textContent = roundNStuff(timeToRetireOld, "Yrs", 1);
    document.getElementById("years-yes").textContent = roundNStuff(timeToRetireNew, "Yrs", 1);

    const toDays = 365.2425;
    document.getElementById("days-no").textContent = roundNStuff(timeToRetireOld*toDays, " Days", 1, 0);
    document.getElementById("days-yes").textContent = roundNStuff(timeToRetireNew*toDays, " Days", 1, 0);

    document.getElementById("years-diff").textContent = roundNStuff(difference, "Yrs", 1, 5);
    document.getElementById("days-diff").textContent = roundNStuff(difference*toDays, " Days", 1, 3);
}

function roundNStuff(value, sign = "$", back = 0, places = 2) {
        if (isNaN(value) || value === null) return "error";
        if (value === 0) return "error";

        const isNegative = value < 0;
        const absValue = Math.abs(value);

        const fixed = absValue.toFixed(places);

        const parts = fixed.split(".");
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");

        let formatted = parts.join(".");
        formatted = (back) ? formatted + sign : sign + formatted;
        return isNegative ? `(${formatted})` : formatted;
    }

run();