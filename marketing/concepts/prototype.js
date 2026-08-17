const screens = [
    { id: "setup", label: "Setup" },
    { id: "print", label: "Print QR" },
    { id: "activate", label: "Verify" },
    { id: "schedule", label: "Schedule" },
    { id: "ringing", label: "Ringing" },
    { id: "waiting", label: "Waiting" },
    { id: "complete", label: "Complete" },
    { id: "guide", label: "Guide" },
];

const state = {
    screen: "setup",
    days: new Set(["Mo", "Tu", "We", "Th", "Fr"]),
    intervals: [5, 10],
    armed: false,
    error: false,
    permission: true,
    printed: false,
};

const app = document.querySelector("#app");
const variantName = document.body.dataset.variant;

function qrMarkup(className = "") {
    return `<div class="qr ${className}" aria-label="Reusable QR code preview"><span></span></div>`;
}

function header(kicker, title, copy) {
    return `<header class="screen-header">
        <p class="kicker">${kicker}</p>
        <h1>${title}</h1>
        ${copy ? `<p class="lede">${copy}</p>` : ""}
    </header>`;
}

function button(label, action, kind = "primary") {
    return `<button class="button ${kind}" data-action="${action}">${label}</button>`;
}

function setupScreen() {
    const days = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
    const intervalRows = state.intervals.map((value, index) => `
        <article class="interval-row">
            <div class="row-heading">
                <div><strong>Alarm ${index + 2}</strong><span>After the previous scan</span></div>
                <button class="text-action danger" data-action="remove-interval" data-index="${index}">Remove</button>
            </div>
            <div class="stepper">
                <button aria-label="Decrease interval" data-action="interval-down" data-index="${index}">-</button>
                <div><strong>${value}</strong><span>minutes</span></div>
                <button aria-label="Increase interval" data-action="interval-up" data-index="${index}">+</button>
            </div>
        </article>`).join("");

    return `${header("Cursed Alarm setup", "Choose up to ten alarms", "")}
        <section class="time-panel">
            <label>Wake time</label>
            <div class="time-editor"><input aria-label="Wake hour" value="07" maxlength="2"><span>:</span><input aria-label="Wake minute" value="00" maxlength="2"></div>
            <small>24-hour format, for example 06:45 or 21:30.</small>
        </section>
        <section class="repeat-panel">
            <div class="row-heading"><strong>Repeat</strong><span>Weekdays</span></div>
            <div class="day-picker">${days.map(day => `<button class="day ${state.days.has(day) ? "selected" : ""}" data-action="toggle-day" data-day="${day}" aria-pressed="${state.days.has(day)}">${day}</button>`).join("")}</div>
            <small>Choose at least one day.</small>
        </section>
        <section class="sequence-editor">
            <div class="section-title"><div><label>Alarm sequence</label><p>${state.intervals.length + 1} of 10 alarms</p></div></div>
            <div class="first-alarm"><strong>Alarm 1</strong><span>At your wake time</span><b>07:00</b></div>
            ${intervalRows}
            <button class="add-button" data-action="add-interval"><span>+</span> Add another alarm</button>
        </section>
        ${button("Continue to QR code", "next")}`;
}

function printScreen() {
    return `${header("Print your code", "Place the QR where you must get up.", "Print four identical copies. Any one of them can stop every alarm in the sequence.")}
        <section class="paper-preview" aria-label="Four QR code print preview">
            ${Array.from({ length: 4 }, () => `<div class="paper-code">${qrMarkup()}<span>CURSED ALARM</span></div>`).join("")}
        </section>
        <div class="button-stack">
            ${button("Print or save PDF", "print")}
            <p class="center-note">${state.printed ? "Print dialog simulated. Your QR sheet is ready." : "Use your phone print dialog or save the sheet as a PDF."}</p>
            ${button("I printed my QR code", "next", "secondary")}
            ${button("Back to alarm setup", "back", "quiet")}
        </div>`;
}

function cameraPanel({ feedback = "", permission = state.permission } = {}) {
    if (!permission) {
        return `<section class="camera permission-state">
            <div class="permission-icon">!</div>
            <strong>Camera access is required</strong>
            <p>Allow camera access in Settings, then return to scan your printed code.</p>
            ${button("Try camera again", "toggle-permission", "secondary")}
        </section>`;
    }
    return `<section class="camera" role="img" aria-label="Camera scanner preview">
        <div class="camera-scene"><span></span><span></span><span></span></div>
        <div class="reticle"><i></i><i></i><i></i><i></i></div>
        ${feedback ? `<div class="scan-feedback">${feedback}</div>` : ""}
    </section>`;
}

function activateScreen() {
    return `${header("Verify your print", "Prove your code is ready.", "Scan any printed copy once. The reusable code will stop every alarm in your sequence.")}
        <div class="scan-heading"><label>Scan now</label><h2>Your Cursed Alarm QR</h2></div>
        ${cameraPanel()}
        <div class="button-stack">
            ${state.permission ? button("Simulate successful scan", "verify", "secondary") : ""}
            ${button(state.permission ? "Show permission state" : "Back to printing", state.permission ? "toggle-permission" : "back", "quiet")}
        </div>`;
}

function sequenceList() {
    return `<section class="schedule-list">
        <div class="section-title"><div><label>Alarm sequence</label><p>${state.intervals.length + 1} alarms</p></div></div>
        <div class="schedule-row"><span class="number">1</span><div><strong>Wake alarm</strong><small>Scan your QR code</small></div><b>07:00</b></div>
        ${state.intervals.map((value, index) => `<div class="schedule-row"><span class="number">${index + 2}</span><div><strong>Follow-up alarm</strong><small>After the previous scan</small></div><b>+${value} min</b></div>`).join("")}
    </section>`;
}

function scheduleScreen() {
    return `<div class="schedule-top"><p class="kicker">Cursed Alarm</p><button class="status ${state.armed ? "is-armed" : ""}" data-action="toggle-arm"><span></span>${state.armed ? "Armed" : "Not armed"}</button></div>
        <section class="clock-panel">
            <div class="clock">07:00</div>
            <p>Next alarm: Monday at 07:00, in 8h 24m</p>
            <strong>Monday to Friday</strong>
        </section>
        ${sequenceList()}
        ${state.error ? `<div class="alert"><b>!</b><p>Allow exact alarms in Android Settings, then return and arm again.</p></div>` : ""}
        ${button(state.armed ? "Re-arm alarm" : "Arm alarm", "arm")}
        <nav class="utility-nav" aria-label="Schedule actions">
            <button data-action="goto" data-screen="setup">Edit</button>
            <button data-action="goto" data-screen="print">Reprint QR</button>
            <button data-action="goto" data-screen="guide">How it works</button>
        </nav>
        <button class="demo-link" data-action="toggle-error">${state.error ? "Hide error state" : "Preview permission error"}</button>`;
}

function ringingScreen() {
    return `${header("Alarm 1 of 3", "Scan your QR code.", "The alarm stops when the correct printed code is scanned.")}
        ${cameraPanel({ feedback: "Alarm is ringing" })}
        <div class="alarm-progress"><span class="active"></span><span></span><span></span></div>
        ${button("Simulate correct scan", "scan-alarm")}`;
}

function waitingScreen() {
    return `<section class="state-screen waiting-state">
        <div class="state-mark"><span></span></div>
        <p class="kicker">Next alarm</p>
        <h1>Alarm 2</h1>
        <div class="wait-time">07:05</div>
        <p>It will ring 5 minutes after your last scan.</p>
        <div class="countdown-ring"><span>04:12</span><small>remaining</small></div>
        ${button("Preview next alarm", "next")}
    </section>`;
}

function completeScreen() {
    return `<section class="state-screen complete-state">
        <div class="success-mark">✓</div>
        <p class="kicker">Sequence complete</p>
        <h1>You are up.</h1>
        <p>Your full alarm sequence is complete.</p>
        <div class="complete-summary"><div><strong>3</strong><span>alarms cleared</span></div><div><strong>2</strong><span>QR follow-ups</span></div></div>
        ${button("Back to alarm", "goto-schedule")}
    </section>`;
}

function guideScreen() {
    const items = [
        ["When an alarm rings", "The phone wakes the screen and plays its alarm sound until a valid scan."],
        ["To stop the sound", "Open Cursed Alarm and scan any copy of your reusable QR code."],
        ["Follow-up alarms", "Each interval starts after the previous successful scan."],
        ["Repeat days", "The wake alarm runs only on the days selected in Edit."],
        ["Keep it reliable", "Allow notifications, exact alarms, full-screen alarms, and camera access."],
        ["Changing future alarms", "Use Edit to change the saved schedule, then arm it again."],
    ];
    return `${header("How it works", "The alarm only stops after a scan.", "Your printed QR code is the key to every alarm in the sequence.")}
        <section class="guide-list">${items.map((item, index) => `<details ${index === 0 ? "open" : ""}><summary><span>${String(index + 1).padStart(2, "0")}</span><strong>${item[0]}</strong><i>+</i></summary><p>${item[1]}</p></details>`).join("")}</section>
        <aside class="important"><strong>Keep one code within safe reach</strong><p>Any printed copy works for every alarm.</p></aside>
        ${button("Back to alarm", "goto-schedule")}`;
}

function renderScreen() {
    switch (state.screen) {
        case "setup": return setupScreen();
        case "print": return printScreen();
        case "activate": return activateScreen();
        case "schedule": return scheduleScreen();
        case "ringing": return ringingScreen();
        case "waiting": return waitingScreen();
        case "complete": return completeScreen();
        case "guide": return guideScreen();
        default: return setupScreen();
    }
}

function render() {
    app.innerHTML = `<div class="prototype-shell">
        <aside class="prototype-sidebar">
            <a class="back-link" href="index.html">All variants</a>
            <div class="variant-heading"><span>Design direction</span><h2>${variantName}</h2></div>
            <nav class="screen-nav" aria-label="Prototype screens">${screens.map((screen, index) => `<button class="${state.screen === screen.id ? "active" : ""}" data-action="goto" data-screen="${screen.id}"><span>${String(index + 1).padStart(2, "0")}</span>${screen.label}</button>`).join("")}</nav>
            <p class="prototype-note">Click through the real workflow or jump directly to any state.</p>
        </aside>
        <main class="stage">
            <div class="phone-label"><span>${state.screen}</span><b>Interactive HTML prototype</b></div>
            <div class="phone-frame"><div class="phone-speaker"></div><div class="phone-screen">${renderScreen()}</div></div>
        </main>
    </div>`;
}

function move(step) {
    const current = screens.findIndex(screen => screen.id === state.screen);
    state.screen = screens[Math.max(0, Math.min(screens.length - 1, current + step))].id;
    render();
}

document.addEventListener("click", event => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action;
    if (action === "goto") state.screen = target.dataset.screen;
    if (action === "next") move(1);
    if (action === "back") move(-1);
    if (action === "goto-schedule") state.screen = "schedule";
    if (action === "toggle-day") state.days.has(target.dataset.day) ? state.days.delete(target.dataset.day) : state.days.add(target.dataset.day);
    if (action === "add-interval" && state.intervals.length < 9) state.intervals.push(5);
    if (action === "remove-interval") state.intervals.splice(Number(target.dataset.index), 1);
    if (action === "interval-down") state.intervals[Number(target.dataset.index)] = Math.max(1, state.intervals[Number(target.dataset.index)] - 1);
    if (action === "interval-up") state.intervals[Number(target.dataset.index)] = Math.min(30, state.intervals[Number(target.dataset.index)] + 1);
    if (action === "toggle-arm") state.armed = !state.armed;
    if (action === "arm") state.armed = true;
    if (action === "toggle-error") state.error = !state.error;
    if (action === "toggle-permission") state.permission = !state.permission;
    if (action === "verify") state.screen = "schedule";
    if (action === "scan-alarm") state.screen = "waiting";
    if (action === "print") state.printed = true;
    render();
});

render();
