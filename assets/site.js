const $ = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 860px)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const freeFrom = new Date(2028, 0, 1);
const texts = {
  en: {
    locale: "en-US",
    both: "Both",
    booked: "Booked out for 2027",
    pickDay: "Pick a day",
    askAbout: (month) => `Ask About ${month}`,
    startSubject: (date) => `Working together from ${date}`,
    needSubject: (need) => `I need ${need}`,
    suggestions: [
      "a website for my bakery",
      "a game about pigeons",
      "4,000 PDFs renamed",
      "our old printer to behave",
      "a dashboard for my beehives",
    ],
  },
  de: {
    locale: "de-DE",
    both: "Beides",
    booked: "2027 ausgebucht",
    pickDay: "Tag auswählen",
    askAbout: (month) => `${month} anfragen`,
    startSubject: (date) => `Zusammenarbeit ab ${date}`,
    needSubject: (need) => `Ich brauche ${need}`,
    suggestions: [
      "eine Seite für mein Café",
      "ein Spiel über Tauben",
      "4.000 umbenannte PDFs",
      "einen Drucker, der gehorcht",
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

/* The line between the two sides, and the gap behind it */
const split = $("split");
const handle = $("handle");
const stops = ["android", "both", "ios"];
const labels = { android: "Android", both: text.both, ios: "iOS" };
let side = "both";
let chosen = "both";

function go(next) {
  chosen = next;
  side = narrow.matches && next === "both" ? "ios" : next;
  split.dataset.side = side;
  split.style.removeProperty("--x");
  split.style.removeProperty("--y");
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.go === side));
  });
  if (side in labels) {
    handle.setAttribute("aria-valuenow", String(stops.indexOf(side) * 50));
    handle.setAttribute("aria-valuetext", labels[side]);
  }
  split.querySelector(".ios").inert = side === "android" || side === "other";
  split.querySelector(".android").inert = side === "ios" || side === "other";
  split.querySelector(".other").inert = side !== "other";
  split.querySelectorAll(".ios .about, .android .about").forEach((about) => { about.inert = side === "both"; });
}

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => go(button.dataset.go));
});

const dragPosition = (event) => {
  const box = split.getBoundingClientRect();
  return Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100));
};
handle.addEventListener("pointerdown", (event) => {
  handle.setPointerCapture(event.pointerId);
  split.classList.add("dragging");
});
handle.addEventListener("pointermove", (event) => {
  if (!split.classList.contains("dragging")) return;
  split.style.setProperty("--x", `${dragPosition(event)}%`);
  split.style.setProperty("--y", `${dragPosition(event)}%`);
});
handle.addEventListener("pointerup", (event) => {
  if (!split.classList.contains("dragging")) return;
  split.classList.remove("dragging");
  go(stops[Math.round(dragPosition(event) / 50)]);
});
handle.addEventListener("pointercancel", () => {
  split.classList.remove("dragging");
  go(side);
});
handle.addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  go(stops[Math.min(2, Math.max(0, stops.indexOf(side) + step))]);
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
narrow.addEventListener("change", () => go(chosen));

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

/* Everything else: a text field with changing suggestions */
const need = $("other-need");
let suggestion = 0;
need.placeholder = text.suggestions[suggestion];
const paintNeed = () => setAsk($("other-ask"), need.value.trim() && text.needSubject(need.value.trim()));
need.addEventListener("input", paintNeed);
$("other-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (need.value.trim()) $("other-ask").click();
});
setInterval(() => {
  if (side !== "other" || calm.matches) return;
  suggestion = (suggestion + 1) % text.suggestions.length;
  need.placeholder = text.suggestions[suggestion];
}, 2600);
paintNeed();

/* Phones start on their own side. */
go(narrow.matches && /Android/i.test(navigator.userAgent) ? "android" : "both");
