export const scrollToId = (hash) => {
  const el = document.querySelector(hash);
  if (!el) return;
  if (window.__lenis) {
    window.__lenis.scrollTo(el, { offset: -140 });
  } else {
    el.scrollIntoView({ behavior: "smooth" });
  }
};
