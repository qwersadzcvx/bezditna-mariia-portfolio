document.addEventListener("DOMContentLoaded", () => {
  const preloader = document.getElementById("preloader");
  const heroContent = document.querySelector("#hero .t");
  const headline = document.querySelector("#hero h1");
  const header = document.getElementById("navbar");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const revealHero = () => {
    document.body.classList.remove("is-loading");
    requestAnimationFrame(() => {
      if (headline) headline.classList.add("is-ready");
      if (heroContent) heroContent.classList.add("is-ready");
    });
  };

  if (preloader && !prefersReduced) {
    document.body.classList.add("is-loading");
    let finished = false;

    const finishPreloader = () => {
      if (finished) return;
      finished = true;
      preloader.classList.add("is-done");
      revealHero();
      setTimeout(() => preloader.remove(), 500);
    };

    // Shutter click + flash at 720ms, reveal homepage right as flash peaks
    const flashTimer = setTimeout(() => {
      preloader.classList.add("is-flashing");
      setTimeout(finishPreloader, 220);
    }, 720);

    // Allow click/tap to skip preloader immediately
    preloader.addEventListener("click", () => {
      clearTimeout(flashTimer);
      finishPreloader();
    });
  } else {
    if (preloader) preloader.remove();
    revealHero();
  }

  // Mobile burger menu toggle
  const burgerBtn = document.getElementById("burger-btn");
  const mobileMenu = document.getElementById("mobile-menu");

  if (burgerBtn && mobileMenu) {
    const closeMenu = () => {
      burgerBtn.setAttribute("aria-expanded", "false");
      burgerBtn.setAttribute("aria-label", "Відкрити меню");
      mobileMenu.classList.remove("is-open");
      mobileMenu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-loading");
    };

    burgerBtn.addEventListener("click", () => {
      const isOpen = burgerBtn.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMenu();
      } else {
        burgerBtn.setAttribute("aria-expanded", "true");
        burgerBtn.setAttribute("aria-label", "Закрити меню");
        mobileMenu.classList.add("is-open");
        mobileMenu.setAttribute("aria-hidden", "false");
        document.body.classList.add("is-loading");
        if (header) header.classList.remove("off");
      }
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
  }

  // Hide navbar on scroll down on mobile (<= 899px), ignoring iOS overscroll bounce
  let lastY = Math.max(0, window.scrollY);
  let scrollTicking = false;

  const updateHeaderOnScroll = () => {
    scrollTicking = false;
    if (!header) return;
    if (window.innerWidth > 899 || (mobileMenu && mobileMenu.classList.contains("is-open"))) {
      header.classList.remove("off");
      return;
    }

    const currentY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (currentY <= 10 || currentY >= maxScroll - 4) {
      header.classList.remove("off");
      lastY = Math.max(0, currentY);
      return;
    }

    if (Math.abs(currentY - lastY) > 6) {
      if (currentY > 60 && currentY > lastY) {
        header.classList.add("off");
      } else {
        header.classList.remove("off");
      }
      lastY = currentY;
    }
  };

  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(updateHeaderOnScroll);
    },
    { passive: true }
  );

  // Mouse-driven (desktop) & horizontal touch-drag (mobile) panning for Polaroid canvas (#res)
  const resSection = document.getElementById("res");
  const workCanvas = document.getElementById("work-canvas");
  const polaroidSlots = document.querySelectorAll(".polaroid-slot");

  if (resSection && workCanvas && !prefersReduced) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;
    let lastWinWidth = window.innerWidth;

    const getBounds = () => ({
      maxX: Math.max(0, workCanvas.offsetWidth - window.innerWidth),
      maxY: Math.max(0, workCanvas.offsetHeight - resSection.offsetHeight),
    });

    const clampTarget = () => {
      const { maxX, maxY } = getBounds();
      targetX = Math.min(0, Math.max(-maxX, targetX));
      targetY = Math.min(0, Math.max(-maxY, targetY));
    };

    const stepCanvas = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;

      if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
        currentX = targetX;
        currentY = targetY;
        workCanvas.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
        rafId = null;
        return;
      }

      currentX += dx * 0.14;
      currentY += dy * 0.14;
      workCanvas.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      rafId = requestAnimationFrame(stepCanvas);
    };

    const kickCanvas = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(stepCanvas);
      }
    };

    const initCenter = () => {
      const { maxX, maxY } = getBounds();
      targetX = currentX = -(maxX * 0.45);
      targetY = currentY = -(maxY * 0.45);
      workCanvas.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
    };

    // Keep zoomed Polaroid + its caption fully inside the viewport
    const fitCardInViewport = (slot, scale) => {
      const paper = slot.querySelector(".polaroid-paper");
      if (!paper) return;
      const rect = slot.getBoundingClientRect();
      const scaledW = rect.width * scale;
      const scaledH = rect.height * scale;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const padX = window.innerWidth < 640 ? 14 : 24;
      const padTop = 76;
      const padBottom = 24;

      let dx = 0;
      let dy = 0;

      if (cx - scaledW / 2 < padX) dx = padX - (cx - scaledW / 2);
      else if (cx + scaledW / 2 > window.innerWidth - padX) dx = (window.innerWidth - padX) - (cx + scaledW / 2);

      if (cy - scaledH / 2 < padTop) dy = padTop - (cy - scaledH / 2);
      else if (cy + scaledH / 2 > window.innerHeight - padBottom) dy = (window.innerHeight - padBottom) - (cy + scaledH / 2);

      paper.style.setProperty("--hover-x", `${dx.toFixed(1)}px`);
      paper.style.setProperty("--hover-y", `${dy.toFixed(1)}px`);
    };

    const clearActiveCards = (except = null) => {
      polaroidSlots.forEach((s) => {
        if (s !== except) {
          s.classList.remove("is-active");
          const p = s.querySelector(".polaroid-paper");
          if (p) {
            p.style.setProperty("--hover-x", "0px");
            p.style.setProperty("--hover-y", "0px");
          }
        }
      });
    };

    // Desktop mouse pan
    resSection.addEventListener("mousemove", (e) => {
      if (window.innerWidth < 640) return;
      const rect = resSection.getBoundingClientRect();
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const { maxX, maxY } = getBounds();
      targetX = -(nx * maxX);
      targetY = -(ny * maxY);
      kickCanvas();
    });

    // Mobile horizontal touch-drag pan (vertical swipe scrolls the page natively without jitter)
    let touchStartX = 0;
    let touchStartY = 0;
    let startTargetX = 0;
    let touchAxis = null;
    let isTouchDragging = false;

    resSection.addEventListener(
      "touchstart",
      (e) => {
        if (window.innerWidth >= 640 || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        startTargetX = targetX;
        touchAxis = null;
        isTouchDragging = false;
      },
      { passive: true }
    );

    resSection.addEventListener(
      "touchmove",
      (e) => {
        if (window.innerWidth >= 640 || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;

        if (!touchAxis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          touchAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        }

        if (touchAxis === "x") {
          e.preventDefault();
          isTouchDragging = true;
          clearActiveCards();
          targetX = startTargetX + dx * 1.25;
          clampTarget();
          kickCanvas();
        }
      },
      { passive: false }
    );

    // Desktop hover + Mobile tap-to-zoom
    polaroidSlots.forEach((slot) => {
      const paper = slot.querySelector(".polaroid-paper");
      if (!paper) return;

      slot.addEventListener("mouseenter", () => {
        if (window.innerWidth < 640) return;
        fitCardInViewport(slot, 1.45);
      });

      slot.addEventListener("mouseleave", () => {
        paper.style.setProperty("--hover-x", "0px");
        paper.style.setProperty("--hover-y", "0px");
      });

      slot.addEventListener("click", (e) => {
        if (window.innerWidth >= 640 || isTouchDragging) return;
        e.stopPropagation();
        const willActivate = !slot.classList.contains("is-active");
        clearActiveCards(willActivate ? slot : null);
        if (willActivate) {
          fitCardInViewport(slot, 1.5);
          slot.classList.add("is-active");
        } else {
          slot.classList.remove("is-active");
          paper.style.setProperty("--hover-x", "0px");
          paper.style.setProperty("--hover-y", "0px");
        }
      });
    });

    resSection.addEventListener("click", () => {
      if (window.innerWidth < 640 && !isTouchDragging) {
        clearActiveCards();
      }
    });

    // Only recenter when width actually changes (ignores iOS Safari address-bar height changes)
    window.addEventListener(
      "resize",
      () => {
        if (window.innerWidth !== lastWinWidth) {
          lastWinWidth = window.innerWidth;
          initCenter();
        }
      },
      { passive: true }
    );

    initCenter();
  }

  // Mobile header contrast (replaces mix-blend-mode on iOS to prevent compositing flicker)
  if (header && resSection && "IntersectionObserver" in window) {
    const contrastObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          header.classList.toggle("is-dark-text", entry.isIntersecting);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -85% 0px" }
    );
    contrastObserver.observe(resSection);
  }

  // Switch navbar brand from full name to B/M monogram only on Contacts (#audit)
  const auditSection = document.getElementById("audit");
  if (header && auditSection && "IntersectionObserver" in window) {
    const brandObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          header.classList.toggle("is-compact", entry.isIntersecting);
        });
      },
      { threshold: 0.25 }
    );
    brandObserver.observe(auditSection);
  }

  // Reveal #case1 (Services) and #audit (Contacts) on scroll
  const observeSection = (el, threshold = 0.2) => {
    if (!el) return;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add("is-visible");
            observer.unobserve(el);
          }
        });
      },
      { threshold }
    );
    observer.observe(el);
  };

  observeSection(document.getElementById("case1"), 0.2);
  observeSection(document.getElementById("audit"), 0.18);

  // Optimistic contact form feedback
  const contactForm = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!contactForm.checkValidity()) {
        formStatus.classList.add("is-error");
        formStatus.textContent = "Будь ласка, заповніть ім'я, Telegram та повідомлення.";
        contactForm.reportValidity();
        return;
      }
      formStatus.classList.remove("is-error");
      formStatus.textContent = "Дякую! Заявку надіслано — зв'яжуся з вами найближчим часом.";
      contactForm.reset();
    });
  }
});
