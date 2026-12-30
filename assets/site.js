const $ = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 860px)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const freeFrom = new Date(2028, 0, 1);
const texts = {
  en: {
    locale: "en-US",
    see: { ios: "See the iOS side", android: "See the Android side", both: "See both sides" },
    booked: "Booked out for 2027",
    pickDay: "Pick a day",
    askAbout: (month) => `Ask About ${month}`,
    startSubject: (date) => `Working together from ${date}`,
    needSubject: (need) => `I need ${need}`,
    suggestions: [
      "a website for my bakery",
      "an AI for our inbox",
      "an iPhone app",
      "a game about pigeons",
      "invoices nobody has to type",
      "an Android app",
      "fewer spreadsheets",
      "our old printer to behave",
      "quotes that write themselves",
      "4,000 PDFs renamed",
      "a CRM people actually use",
      "a dashboard for my beehives",
    ],
  },
  de: {
    locale: "de-DE",
    see: { ios: "iOS-Seite ansehen", android: "Android-Seite ansehen", both: "Beide Seiten ansehen" },
    booked: "2027 ausgebucht",
    pickDay: "Tag auswählen",
    askAbout: (month) => `${month} anfragen`,
    startSubject: (date) => `Zusammenarbeit ab ${date}`,
    needSubject: (need) => `Ich brauche ${need}`,
    suggestions: [
      "eine Seite für mein Café",
      "eine KI für den Posteingang",
      "eine iPhone-App",
      "ein Spiel über Tauben",
      "Rechnungen ohne Abtippen",
      "eine Android-App",
      "weniger Excel-Listen",
      "einen Drucker, der gehorcht",
      "Angebote auf Knopfdruck",
      "4.000 umbenannte PDFs",
      "ein CRM, das alle benutzen",
      "ein Dashboard für Bienen",
    ],
  },
};
const text = texts[LANG];
function setAsk(link, subject) {
  link.setAttribute("aria-disabled", String(!subject));
  if (subject) link.href = `${$("contact").href}?subject=${encodeURIComponent(subject)}`;
  else link.removeAttribute("href");
}

/* Two curtains, iOS from the left and Android from the right. Each side is [end of iOS, start of Android] in percent. */
const split = $("split");
const handles = { ios: $("handle-ios"), android: $("handle-android") };
const sides = {
  home: [0, 100],
  "ios-half": [50, 100],
  "android-half": [0, 50],
  ajar: [25, 75],
  both: [50, 50],
  ios: [100, 100],
  android: [0, 0],
};
let side = "both";
let opening;

function go(next) {
  clearTimeout(opening);
  side = narrow.matches && next !== "ios" && next !== "android" ? "home" : next;
  split.dataset.side = side;
  split.classList.remove("hint-ios", "hint-android");
  split.style.removeProperty("--x");
  split.style.removeProperty("--y");
  document.querySelectorAll(".sides [data-go]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.go === side));
  });
  const [iosEnd, androidStart] = sides[side];
  handles.ios.setAttribute("aria-valuenow", String(iosEnd));
  handles.android.setAttribute("aria-valuenow", String(100 - androidStart));
  split.querySelector(".ios").inert = iosEnd < 50;
  split.querySelector(".android").inert = androidStart > 50;
  split.querySelector(".ios .about").inert = side !== "ios";
  split.querySelector(".android .about").inert = side !== "android";
  split.querySelector(".other").inert = iosEnd === androidStart;
}

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => go(button.dataset.go));
});

/* One curtain was moved to a stop of 0, 50 or 100 percent; the other one stays unless it is in the way. */
function settle(curtain, stop) {
  if (stop === 100) return go(curtain);
  const other = curtain === "ios" ? "android" : "ios";
  const [iosEnd, androidStart] = sides[side];
  const otherStop = other === "ios" ? iosEnd : 100 - androidStart;
  const otherIsHalf = otherStop === 50;
  if (stop === 50) return go(otherIsHalf ? "both" : `${curtain}-half`);
  return go(otherIsHalf ? `${other}-half` : "home");
}

Object.entries(handles).forEach(([curtain, handle]) => {
  let dragging = false;
  const position = (event) => {
    const box = split.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100));
  };
  const release = () => {
    dragging = false;
    split.classList.remove("dragging");
  };
  handle.addEventListener("pointerdown", (event) => {
    clearTimeout(opening);
    handle.setPointerCapture(event.pointerId);
    split.classList.add("dragging");
    dragging = true;
  });
  handle.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const x = position(event);
    const [iosEnd, androidStart] = sides[side];
    const together = side === "both";
    split.style.setProperty("--x", `${curtain === "ios" || together ? x : Math.min(x, Math.max(3, iosEnd))}%`);
    split.style.setProperty("--y", `${curtain === "android" || together ? x : Math.max(x, Math.min(97, androidStart))}%`);
  });
  handle.addEventListener("pointerup", (event) => {
    if (!dragging) return;
    release();
    const stop = Math.round(position(event) / 50) * 50;
    if (side === "both") go({ 0: "android", 50: "both", 100: "ios" }[stop]);
    else settle(curtain, curtain === "ios" ? stop : 100 - stop);
  });
  handle.addEventListener("pointercancel", () => {
    release();
    go(side);
  });
  handle.addEventListener("keydown", (event) => {
    const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = curtain === "android" && /Left|Right/.test(event.key) ? -direction : direction;
    const now = Number(handle.getAttribute("aria-valuenow"));
    const next = step > 0 ? Math.floor(now / 50) * 50 + 50 : Math.ceil(now / 50) * 50 - 50;
    settle(curtain, Math.min(100, Math.max(0, next)));
    if (side === "both") handles.ios.focus();
  });
});

/* On wide screens the gap between the words sits on the line, and all versions share a baseline. */
function baseline(word) {
  const strut = document.createElement("span");
  strut.style.cssText = "display:inline-block;width:0;height:0";
  word.append(strut);
  const y = strut.getBoundingClientRect().bottom;
  strut.remove();
  return y;
}
function fitNames() {
  const names = [...document.querySelectorAll(".name")];
  const fit = (word, width) =>
    (parseFloat(getComputedStyle(word).fontSize) * width) / word.getBoundingClientRect().width;
  names.forEach((name) => {
    const words = [...name.children];
    [name, ...words].forEach((element) => { element.style.cssText = ""; });
    /* Apple's system font changes its spacing with its size, so one measurement is not enough. */
    for (let pass = 0; pass < 3; pass++) {
      if (narrow.matches) {
        words.forEach((word) => { word.style.fontSize = `${fit(word, name.clientWidth)}px`; });
      } else {
        name.style.fontSize = `${fit(words[0], name.clientWidth / 2 - split.clientWidth * 0.018)}px`;
      }
    }
  });
  if (narrow.matches) return;
  const line = Math.max(...names.map((name) => parseFloat(getComputedStyle(name).fontSize))) * 0.84;
  names.forEach((name) => { name.style.lineHeight = `${line}px`; });
  const lines = names.map((name) => baseline(name.firstElementChild));
  names.forEach((name, i) => { name.style.top = `${Math.max(...lines) - lines[i]}px`; });
}
document.fonts.ready.then(fitNames);
addEventListener("resize", fitNames);
narrow.addEventListener("change", () => go(side));

/* iOS: a wheel of months */
const today = new Date();
const wheel = $("wheel");
const ROW = 40;
const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
const monthLabel = (date) => date.toLocaleDateString(text.locale, { month: "long", year: "numeric" });
const months = Array.from({ length: 36 }, (_, i) =>
  new Date(nextMonth.getFullYear(), nextMonth.getMonth() + i, 1));
const rows = months.map((month) => {
  const row = document.createElement("div");
  row.textContent = monthLabel(month);
  row.classList.toggle("booked", month < freeFrom);
  row.setAttribute("aria-hidden", "true");
  wheel.append(row);
  return row;
});
const clampMonth = (index) => Math.min(months.length - 1, Math.max(0, index));
const monthIndex = () => clampMonth(Math.round(wheel.scrollTop / ROW));
const turnTo = (index) => wheel.scrollTo({
  top: clampMonth(index) * ROW,
  behavior: calm.matches ? "auto" : "smooth",
});
wheel.setAttribute("aria-valuemin", "1");
wheel.setAttribute("aria-valuemax", String(months.length));

function paintWheel() {
  rows.forEach((row, i) => {
    const offset = Math.max(-3, Math.min(3, i - wheel.scrollTop / ROW));
    row.style.transform = `rotateX(${-offset * 24}deg)`;
  });
  wheel.setAttribute("aria-valuenow", String(monthIndex() + 1));
  const month = months[monthIndex()];
  const isFree = month >= freeFrom;
  wheel.setAttribute("aria-valuetext", monthLabel(month) + (isFree ? "" : `, ${text.booked}`));
  $("ios-ask").textContent = isFree ? text.askAbout(monthLabel(month)) : text.booked;
  setAsk($("ios-ask"), isFree && text.startSubject(monthLabel(month)));
}
wheel.addEventListener("scroll", paintWheel, { passive: true });
wheel.addEventListener("click", (event) => {
  const index = rows.indexOf(event.target);
  if (index >= 0) turnTo(index);
});
wheel.addEventListener("keydown", (event) => {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  turnTo(monthIndex() + step);
});
wheel.scrollTop = Math.max(0, months.findIndex((month) => month >= freeFrom)) * ROW;
paintWheel();

/* Android: a month of days */
const lastBookedMonth = new Date(freeFrom.getFullYear(), freeFrom.getMonth() - 1, 1);
let shown = lastBookedMonth > nextMonth ? lastBookedMonth : nextMonth;
let picked = null;

function pick(date) {
  picked = date;
  const label = date?.toLocaleDateString(text.locale, { weekday: "short", month: "short", day: "numeric" });
  $("md-headline").textContent = label ?? (shown < freeFrom ? text.booked : text.pickDay);
  setAsk($("md-ok"), date && text.startSubject(date.toLocaleDateString(text.locale, { dateStyle: "long" })));
  [...$("md-days").children].forEach((day) => {
    day.setAttribute("aria-pressed", String(Number(day.dataset.time) === date?.getTime()));
  });
}
function paintDays() {
  $("md-month").textContent = monthLabel(shown);
  $("md-prev").disabled = shown <= nextMonth;
  const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  $("md-days").replaceChildren(...Array.from({ length: count }, (_, i) => {
    const date = new Date(shown.getFullYear(), shown.getMonth(), i + 1);
    const day = document.createElement("button");
    day.type = "button";
    day.textContent = String(i + 1);
    day.dataset.time = String(date.getTime());
    day.setAttribute("aria-label", date.toLocaleDateString(text.locale, { dateStyle: "full" }));
    if (i === 0) day.style.gridColumnStart = String(((date.getDay() + 6) % 7) + 1);
    day.disabled = date < freeFrom;
    return day;
  }));
  pick(picked);
}

$("md-days").addEventListener("click", (event) => {
  const day = event.target.closest("button");
  if (day) pick(new Date(Number(day.dataset.time)));
});
$("md-cancel").addEventListener("click", () => pick(null));
const moveMonth = (step) => {
  shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1);
  paintDays();
};
$("md-prev").addEventListener("click", () => moveMonth(-1));
$("md-next").addEventListener("click", () => moveMonth(1));

document.querySelector(".md-card").addEventListener("pointerdown", (event) => {
  const button = event.target.closest(".md-days button, .md-actions > *");
  if (!button || button.disabled || button.ariaDisabled === "true") return;
  const box = button.getBoundingClientRect();
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.cssText = `left:${event.clientX - box.left}px;top:${event.clientY - box.top}px;width:${box.width * 2.4}px;height:${box.width * 2.4}px`;
  ripple.addEventListener("animationend", () => ripple.remove());
  button.append(ripple);
});
paintDays();

/* The text field: its suggestions, and the curtains that follow what is typed */
const need = $("other-need");
const seeSide = $("see-side");
let suggestion = 0;
let wanted = null;
let pause;

function sideFor(value) {
  const ios = /iphone|ipad|\bios\b/i.test(value);
  const android = /android/i.test(value);
  if (ios !== android) return ios ? "ios" : "android";
  const app = /(^|[\s-])(handy|mobile)?-?apps?\b/i.test(value) && !/web[\s-]?app/i.test(value);
  return ios || app ? "both" : null;
}
function readNeed() {
  const value = need.value.trim();
  setAsk($("other-ask"), value && text.needSubject(value));
  clearTimeout(pause);
  pause = setTimeout(() => {
    const next = sideFor(value);
    if (next === wanted) return;
    wanted = next;
    const shown = next === "both" && narrow.matches ? "ios" : next;
    seeSide.hidden = !shown;
    if (shown) {
      seeSide.textContent = text.see[shown];
      seeSide.dataset.target = shown;
    }
    go({ ios: "ios-half", android: "android-half", both: "ajar" }[next] ?? "home");
  }, 600);
}
need.placeholder = text.suggestions[suggestion];
need.addEventListener("input", readNeed);
seeSide.addEventListener("click", () => go(seeSide.dataset.target));
$("other-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (need.value.trim()) $("other-ask").click();
});
setInterval(() => {
  if (side !== "home" || need.value || calm.matches) return;
  suggestion = (suggestion + 1) % text.suggestions.length;
  need.placeholder = text.suggestions[suggestion];
  const hint = sideFor(need.placeholder);
  if (hint) split.classList.add(`hint-${hint}`);
}, 2800);
split.addEventListener("animationend", (event) => {
  if (event.target === split) split.classList.remove("hint-ios", "hint-android");
});
setAsk($("other-ask"), "");

/* The page opens on the closed curtains, then they part. */
if (narrow.matches || calm.matches) go("home");
else {
  go("both");
  opening = setTimeout(() => go("home"), 1200);
}
