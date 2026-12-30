const chosenLanguage = new URLSearchParams(location.search).get("lang");
const LANG = [chosenLanguage, ...navigator.languages]
  .map((locale) => locale?.slice(0, 2).toLowerCase())
  .find((language) => language === "de" || language === "en") ?? "en";
document.documentElement.lang = LANG;

document.addEventListener("DOMContentLoaded", () => {
  if (LANG === "de") {
    document.title = document.documentElement.dataset.deTitle;
    document.querySelectorAll("[data-de-label]").forEach((element) => {
      element.setAttribute("aria-label", element.dataset.deLabel);
    });
  }
  const other = LANG === "de" ? "en" : "de";
  document.querySelectorAll("[data-switch]").forEach((link) => {
    link.textContent = other === "de" ? "Deutsch" : "English";
    link.href = `?lang=${other}`;
    link.hreflang = other;
  });
  /* A choice made by hand travels in the address, so nothing has to be stored. */
  if (chosenLanguage === LANG) {
    document.querySelectorAll('a[href$=".html"]').forEach((link) => { link.search = `?lang=${LANG}`; });
  }
});
