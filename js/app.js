// app.js  –  runs on EVERY page: the mobile menu
// (Each page also has its own script: home.js, trends.js, watchlist.js,
//  history.js, contact.js.)

(function setupMenu() {
  const menuBtn = document.getElementById("menu-btn");
  const nav = document.getElementById("nav");
  if (!menuBtn || !nav) return;

  menuBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  // close the menu after choosing a link
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }
  });
})();
