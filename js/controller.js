// Определение класса зоны по ПУЭ и по ФЗ-123 (с классом по СП 423.1325800.2018).
// При любом изменении ответа пересчитываются видимые вопросы и результат.

const QUESTION_DIVS = ["divHeated", "divZoneInRoom", "divFuel", "divCloudInNormal",
    "divRoomFeature", "divConditions", "divExhaust"];

// Взрывоопасные зоны по СП 423: класс по ФЗ-123 и пункт СП 423
const FZ_EXPLOSIVE = {
    "1а": { fz: "1", sp: "5.1.5" },
    "1г": { fz: "1", sp: "5.1.6" },
    "2а": { fz: "2", sp: "5.1.8" },
    "2б": { fz: "2", sp: "5.1.9" },
    "2г": { fz: "2", sp: "5.1.10" },
    "21": { fz: "21", sp: "5.1.13" },
    "22": { fz: "22", sp: "5.1.14" }
};

window.onload = () => {
    for (const input of document.querySelectorAll("input")) {
        input.addEventListener("change", Update);
    }
    Update();
};

function Checked(id) {
    return document.getElementById(id).checked;
}

function RadioValue(name) {
    const it = document.querySelector(`input[name="${name}"]:checked`);
    return it ? it.value : null;
}

function Pue(zoneClass, item) {
    return `${zoneClass} (ПУЭ, п. ${item})`;
}

function Fz(zoneClass) {
    const ex = FZ_EXPLOSIVE[zoneClass];
    if (ex) return `${ex.fz} (${zoneClass} по СП 423) (ст. 19 ФЗ-123, п. ${ex.sp} СП 423)`;
    return `${zoneClass} (ст. 18 ФЗ-123)`;
}

const PUE_FUEL_EXPLOSIVE = "зона не относится к взрывоопасным, так как вещество сжигается в качестве топлива (ПУЭ, п. 7.3.47)";
const PUE_FUEL_FIRE = "зона не относится к пожароопасным, так как вещество сжигается в качестве топлива";

// Определяет, какие вопросы показать, и, если ответов достаточно, классы зон
function Classify() {
    const shown = new Set();
    const substance = RadioValue("substance");
    if (!substance) return { shown };

    // ГЖ, нагретая до температуры вспышки и выше, - как ЛВЖ (примечание к п. 7.3.12 ПУЭ)
    let heated = false;
    if (substance === "ГЖ") {
        shown.add("divHeated");
        const value = RadioValue("heated");
        if (value === null) return { shown };
        heated = value === "true";
    }
    const isVapor = substance === "Газ" || substance === "ЛВЖ" || heated;
    const isDust = substance === "ВзрПыль" || substance === "ПожПыль";

    // пыль - только в помещении
    let inRoom = true;
    if (!isDust) {
        shown.add("divZoneInRoom");
        const value = RadioValue("zoneInRoom");
        if (value === null) return { shown };
        inRoom = value === "true";
    }

    if (!inRoom) {
        if (!isVapor) return { shown, pue: Pue("П-III", "7.4.6"), fz: Fz("П-III") };
        shown.add("divCloudInNormal");
        const cloud = RadioValue("cloudInNormal");
        if (cloud === null) return { shown };
        return { shown, pue: Pue("В-Iг", "7.3.43"), fz: Fz(cloud === "true" ? "1г" : "2г") };
    }

    shown.add("divFuel");
    const fuel = Checked("cbFuel");

    if (substance === "ГЖ" && !heated)
        return { shown, pue: fuel ? PUE_FUEL_FIRE : Pue("П-I", "7.4.3"), fz: Fz("П-I") };
    if (substance === "ПожПыль")
        return { shown, pue: fuel ? PUE_FUEL_FIRE : Pue("П-II", "7.4.4"), fz: Fz("П-II") };
    if (substance === "ТГМ")
        return { shown, pue: fuel ? PUE_FUEL_FIRE : Pue("П-IIа", "7.4.5"), fz: Fz("П-IIа") };

    shown.add("divCloudInNormal");
    const cloudValue = RadioValue("cloudInNormal");
    if (cloudValue === null) return { shown };
    const normal = cloudValue === "true";

    if (substance === "ВзрПыль") {
        if (normal) return { shown, pue: fuel ? PUE_FUEL_EXPLOSIVE : Pue("В-II", "7.3.45"), fz: Fz(fuel ? "22" : "21") };
        return { shown, pue: fuel ? PUE_FUEL_EXPLOSIVE : Pue("В-IIа", "7.3.46"), fz: Fz("22") };
    }

    // горючий газ, пары ЛВЖ или нагретой ГЖ
    if (normal) return { shown, pue: fuel ? PUE_FUEL_EXPLOSIVE : Pue("В-I", "7.3.40"), fz: Fz(fuel ? "2а" : "1а") };

    // аммиак и водород - только у горючего газа
    shown.add("divRoomFeature");
    const isGas = substance === "Газ";
    document.getElementById("pАммиак").hidden = !isGas;
    document.getElementById("pВодород").hidden = !isGas;
    let feature = RadioValue("roomFeature");
    if (!isGas && (feature === "Аммиак" || feature === "Водород")) feature = null;
    if (feature === null) return { shown };

    let pue, fz;
    if (feature === "Аммиак") {
        pue = Pue("В-Iб", "7.3.42");
        fz = Fz("2б");
    } else if (feature === "Водород" || feature === "Лаборатория") {
        shown.add("divConditions");
        const volume5 = Checked("cbVolume5");
        const dp5 = Checked("cbDp5");
        let exhaust = false;
        if (feature === "Лаборатория") {
            shown.add("divExhaust");
            exhaust = Checked("cbExhaust");
        }
        if (!volume5) pue = Pue("В-Iа", "7.3.41");
        else if (exhaust) pue = "зона не относится к взрывоопасным, так как работы ведутся в вытяжных шкафах или под вытяжными зонтами (ПУЭ, п. 7.3.42)";
        else pue = Pue("В-Iб", "7.3.42");
        if (!dp5) fz = Fz("2а");
        else if (exhaust) fz = "зона не относится к взрывоопасным, так как работы ведутся в вытяжных шкафах или под вытяжными зонтами (п. 5.1.9 СП 423)";
        else fz = Fz("2б");
    } else {
        pue = Pue("В-Iа", "7.3.41");
        fz = Fz("2а");
    }
    if (fuel) pue = PUE_FUEL_EXPLOSIVE;
    return { shown, pue, fz };
}

function Update() {
    const result = Classify();
    for (const id of QUESTION_DIVS) {
        document.getElementById(id).hidden = !result.shown.has(id);
    }

    const divResult = document.getElementById("divResult");
    divResult.replaceChildren();
    if (!result.pue) {
        divResult.hidden = true;
        return;
    }
    for (const [title, text] of [["Класс зоны по ПУЭ", result.pue], ["Класс зоны по ФЗ-123", result.fz]]) {
        const p = document.createElement("p");
        p.style.margin = "0.3em 0";
        const b = document.createElement("b");
        b.textContent = `${title}: `;
        p.append(b, `${text}.`);
        divResult.appendChild(p);
    }
    divResult.hidden = false;
}
