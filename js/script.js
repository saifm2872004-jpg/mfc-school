// Navigation and language selection. All page markup and text live in index.html.
let lang = localStorage.getItem("mfc-lang") === "en" ? "en" : "ar";
let currentPage = "home";
let observer;
let motionObserver;
let scrollFrame = 0;
let pointerFrame = 0;
let pendingPointer;
const coarsePointer = matchMedia("(pointer:coarse)");
let galleryIndex = 0;
let activeTemplate;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const paths = ["home", "about", "academics", "school-life", "admissions", "activities", "gallery", "news", "contact"];

function renderChrome() {
  const header = document.getElementById(`header-${lang}`);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.body.dir = document.documentElement.dir;
  document.querySelector(".skip").textContent = header.dataset.skip;
  document.querySelector("#backTop").setAttribute("aria-label", header.dataset.back);
  document.querySelector("#header").replaceChildren(header.content.cloneNode(true));
  document.querySelector("#footer").replaceChildren(document.getElementById(`footer-${lang}`).content.cloneNode(true));
  const target = location.pathname;
  document.querySelectorAll(".desktop-nav a, .mobile-nav a").forEach(link => {
    const active = new URL(link.href).pathname === target || (currentPage === "home" && link.getAttribute("href") === "index.html");
    if (link.closest(".desktop-nav")) link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function render() {
  currentPage = document.body.dataset.page;
  renderChrome();
  activeTemplate = document.getElementById(`page-${lang}-${currentPage}`);
  document.querySelector("#main").replaceChildren(activeTemplate.content.cloneNode(true));
  document.title = activeTemplate.dataset.title;
  document.querySelector('meta[name="description"]').content = activeTemplate.dataset.description;
  if (observer) observer.disconnect();
  initReveals();
  initBackgroundMotion();
  if (location.hash === "#results" && currentPage === "admissions")
    setTimeout(() => document.querySelector("#results")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }), 90);
  else if (currentPage === "news" && ["#journey", "#success", "#training", "#admission-guide"].includes(location.hash))
    setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }), 90);
  else window.scrollTo({ top: 0, behavior: "auto" });
  onScroll();
}

function initReveals() {
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          if (e.target.querySelector("[data-count]"))
            animateCounter(e.target.querySelector("[data-count]"));
          observer.unobserve(e.target);
        }
      });
    },
    { threshold: 0.13 },
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}
function initBackgroundMotion() {
  if (motionObserver) motionObserver.disconnect();
  if (reduced || !("IntersectionObserver" in window)) return;
  motionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("motion-paused", !entry.isIntersecting);
  }, { rootMargin: "120px 0px" });
  document.querySelectorAll("#main section.section, #main section.future-section, #main section.future-home").forEach(el => {
    el.classList.add("motion-paused");
    motionObserver.observe(el);
  });
}
function animateCounter(el) {
  if (reduced) return;
  let target = +el.dataset.count;
  let start = performance.now();
  function frame(now) {
    let p = Math.min((now - start) / 700, 1);
    el.textContent = "0" + Math.max(1, Math.round(target * p));
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function onScroll() {
  let max = document.documentElement.scrollHeight - innerHeight;
  document.querySelector("#progress").style.transform =
    `scaleX(${max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0})`;
  document.querySelector("#backTop").classList.toggle("visible", scrollY > 450);
  if (!reduced && currentPage === "home") {
    let y = Math.min(scrollY, 800);
    let hero = document.querySelector(".hero-image");
    if (hero) hero.style.transform = `translateY(${y * 0.17}px) scale(1)`;
  }
}
function openGallery(i) {
  galleryIndex = i;
  const tile = document.querySelector(`[data-gallery="${i}"]`);
  const photo = tile.querySelector("img");
  const box = document.querySelector("#lightbox");
  box.querySelector("img").src = photo.getAttribute("src");
  box.querySelector("img").alt = photo.alt;
  const total = document.querySelectorAll("[data-gallery]").length;
  box.querySelector(".lightbox-caption").textContent =
    `${String(i + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")} - ${photo.alt}`;
  box.classList.add("open");
  document.body.style.overflow = "hidden";
  box.querySelector(".lightbox-close").focus();
}
function closeGallery() {
  document.querySelector("#lightbox").classList.remove("open");
  document.body.style.overflow = "";
  document.querySelector(`[data-gallery="${galleryIndex}"]`)?.focus();
}
document.addEventListener("click", (e) => {
  let langBtn = e.target.closest("#langSwitch");
  if (langBtn) {
    lang = lang === "en" ? "ar" : "en";
    localStorage.setItem("mfc-lang", lang);
    render();
    return;
  }
  let menu = e.target.closest("#menuToggle");
  if (menu) {
    let open = menu.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    document.querySelector("#mobileNav").classList.toggle("open", open);
    return;
  }
  if (e.target.closest(".mobile-nav a")) {
    document.querySelector("#mobileNav")?.classList.remove("open");
    document.querySelector("#menuToggle")?.classList.remove("open");
  }
  if (e.target.closest("#backTop"))
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  let tile = e.target.closest("[data-gallery]");
  if (tile) openGallery(+tile.dataset.gallery);
  if (e.target.closest(".lightbox-close") || e.target.id === "lightbox")
    closeGallery();
  const totalTiles = document.querySelectorAll("[data-gallery]").length;
  if (e.target.closest(".lightbox-prev")) openGallery((galleryIndex - 1 + totalTiles) % totalTiles);
  if (e.target.closest(".lightbox-next")) openGallery((galleryIndex + 1) % totalTiles);
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "admissionsForm" || e.target.id === "contactForm") {
    e.preventDefault();
    e.target.querySelector(".form-status").textContent = activeTemplate.dataset.submitted;
    e.target.reset();
  }
  if (e.target.id === "resultsForm") {
    e.preventDefault();
    document.querySelector("#resultOutput").textContent = activeTemplate.content.querySelector("#resultOutput").textContent;
  }
});
document.addEventListener("keydown", (e) => {
  let box = document.querySelector("#lightbox");
  if (!box.classList.contains("open")) return;
  if (e.key === "Escape") {
    closeGallery();
    return;
  }
  const totalTiles = document.querySelectorAll("[data-gallery]").length;
  if (e.key === "ArrowLeft") openGallery((galleryIndex - 1 + totalTiles) % totalTiles);
  if (e.key === "ArrowRight") openGallery((galleryIndex + 1) % totalTiles);
  if (e.key === "Tab") {
    let controls = [
      box.querySelector(".lightbox-close"),
      box.querySelector(".lightbox-prev"),
      box.querySelector(".lightbox-next"),
    ];
    let index = controls.indexOf(document.activeElement);
    if (e.shiftKey && index <= 0) {
      e.preventDefault();
      controls[2].focus();
    } else if (!e.shiftKey && index === 2) {
      e.preventDefault();
      controls[0].focus();
    }
  }
});
document.addEventListener("pointermove", (e) => {
  if (reduced || coarsePointer.matches) return;
  pendingPointer = e;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(updatePointer);
}, { passive: true });
function updatePointer() {
  pointerFrame = 0;
  const e = pendingPointer;
  if (!e || !e.target.isConnected) return;
  let btn = e.target.closest(".magnetic");
  if (btn) {
    let r = btn.getBoundingClientRect();
    btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.12}px,${(e.clientY - r.top - r.height / 2) * 0.12}px)`;
  }
  let tile = e.target.closest(".gallery-tile");
  if (tile) {
    let r = tile.getBoundingClientRect();
    tile.style.transform = `rotateX(${(r.height / 2 - (e.clientY - r.top)) * 0.012}deg) rotateY(${(e.clientX - r.left - r.width / 2) * 0.012}deg)`;
  }
}
document.addEventListener("pointerout", (e) => {
  if (pointerFrame) cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  pendingPointer = null;
  let btn = e.target.closest(".magnetic");
  if (btn) btn.style.transform = "";
  let tile = e.target.closest(".gallery-tile");
  if (tile && !tile.contains(e.relatedTarget)) tile.style.transform = "";
});

window.addEventListener("scroll", () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    onScroll();
  });
}, { passive: true });
render();
// Do not block the ready interface on remote photos or an artificial delay.
requestAnimationFrame(() => requestAnimationFrame(() => {
  document.querySelector("#preloader").classList.add("hide");
}));
