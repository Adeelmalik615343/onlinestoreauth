(function () {
  const MOBILE_BREAKPOINT = 1200;

  function hideCollapse(collapse) {
    if (!collapse || !collapse.classList.contains("show")) {
      return;
    }

    if (window.bootstrap && window.bootstrap.Collapse) {
      window.bootstrap.Collapse.getOrCreateInstance(collapse, { toggle: false }).hide();
      return;
    }

    collapse.classList.remove("show");
    if (collapse.id) {
      const toggler = document.querySelector(`[data-bs-target="#${collapse.id}"]`);
      if (toggler) {
        toggler.setAttribute("aria-expanded", "false");
        toggler.classList.add("collapsed");
      }
    }
  }

  function isMobileNav() {
    return window.innerWidth < MOBILE_BREAKPOINT;
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".navbar-collapse").forEach((collapse) => {
      collapse.addEventListener("click", (event) => {
        const link = event.target.closest(".nav-link, .dropdown-item");

        if (!link || !collapse.contains(link) || !isMobileNav()) {
          return;
        }

        if (link.classList.contains("dropdown-toggle")) {
          return;
        }

        window.setTimeout(() => hideCollapse(collapse), 80);
      });
    });

    window.addEventListener("resize", () => {
      if (!isMobileNav()) {
        document.querySelectorAll(".navbar-collapse.show").forEach(hideCollapse);
      }
    });
  });
})();
