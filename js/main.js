(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chevron = (dir) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir === "prev" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"}"/></svg>`;

  /* Nav ------------------------------------------------------------- */
  const nav = $(".nav");
  if (nav) {
    const toggle = $(".nav__toggle", nav);
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 24);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle && toggle.setAttribute("aria-expanded", String(open));
    };
    toggle &&
      toggle.addEventListener("click", () =>
        setOpen(!nav.classList.contains("is-open")),
      );
    $$(".nav__links a", nav).forEach((a) =>
      a.addEventListener("click", () => setOpen(false)),
    );
    addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });

    // Active link follows the visible section on the home page
    const links = $$(".nav__links a[href^='#']", nav);
    if (links.length && "IntersectionObserver" in window) {
      const map = new Map(
        links.map((a) => [a.getAttribute("href").slice(1), a]),
      );
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            links.forEach((a) => a.removeAttribute("aria-current"));
            const a = map.get(en.target.id);
            a && a.setAttribute("aria-current", "page");
          });
        },
        { rootMargin: "-45% 0px -50% 0px" },
      );
      map.forEach((_, id) => {
        const s = document.getElementById(id);
        s && spy.observe(s);
      });
    }
  }

  /* Scroll reveal ---------------------------------------------------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          const idx = Array.from(el.parentElement.children).indexOf(el);
          el.style.setProperty("--d", (idx % 3) * 80 + "ms");
          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* Counter ---------------------------------------------------------- */
  $$("[data-count]").forEach((el) => {
    const target = +el.dataset.count;
    if (reduced || !("IntersectionObserver" in window)) {
      el.textContent = target;
      return;
    }
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(),
        dur = 1400;
      const tick = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
  });

  /* Lightbox --------------------------------------------------------- */
  let box,
    boxImg,
    boxCount,
    group = [],
    gi = 0;
  const buildBox = () => {
    box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "Image viewer");
    box.innerHTML = `
      <img alt="">
      <button class="lightbox__btn lightbox__close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <button class="lightbox__btn lightbox__prev" aria-label="Previous image">${chevron("prev")}</button>
      <button class="lightbox__btn lightbox__next" aria-label="Next image">${chevron("next")}</button>
      <p class="lightbox__count" aria-live="polite"></p>`;
    document.body.appendChild(box);
    boxImg = $("img", box);
    boxCount = $(".lightbox__count", box);
    $(".lightbox__close", box).addEventListener("click", () => box.close());
    $(".lightbox__prev", box).addEventListener("click", () => step(-1));
    $(".lightbox__next", box).addEventListener("click", () => step(1));
    box.addEventListener("click", (e) => {
      if (e.target === box) box.close();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  };
  const show = () => {
    const img = group[gi];
    boxImg.src = img.currentSrc || img.src;
    boxImg.alt = img.alt;
    boxImg.style.animation = "none";
    void boxImg.offsetWidth;
    boxImg.style.animation = "";
    boxCount.textContent =
      group.length > 1 ? `${gi + 1} / ${group.length}` : "";
    const multi = group.length > 1;
    $(".lightbox__prev", box).hidden = $(".lightbox__next", box).hidden =
      !multi;
  };
  const step = (d) => {
    gi = (gi + d + group.length) % group.length;
    show();
  };
  const openBox = (imgs, i) => {
    if (!box) buildBox();
    group = imgs;
    gi = i;
    show();
    box.showModal();
  };

  /* Sliders ---------------------------------------------------------- */
  $$(".slider").forEach((slider) => {
    const track = $(".slider__track", slider);
    const slides = $$(".slider__slide", slider);
    const imgs = slides.map((s) => $("img", s));
    slides.forEach((s, i) =>
      s.addEventListener("click", () => openBox(imgs, i)),
    );
    if (slides.length < 2) return;

    track.tabIndex = 0;
    track.setAttribute("aria-label", "Image gallery, use arrow keys");
    const prev = Object.assign(document.createElement("button"), {
      className: "slider__btn slider__btn--prev",
      type: "button",
      innerHTML: chevron("prev"),
    });
    const next = Object.assign(document.createElement("button"), {
      className: "slider__btn slider__btn--next",
      type: "button",
      innerHTML: chevron("next"),
    });
    prev.setAttribute("aria-label", "Previous image");
    next.setAttribute("aria-label", "Next image");
    const dots = document.createElement("div");
    dots.className = "slider__dots";
    dots.setAttribute("aria-hidden", "true");
    const dotEls = slides.map(() => {
      const d = document.createElement("span");
      d.className = "slider__dot";
      dots.appendChild(d);
      return d;
    });
    slider.append(prev, next, dots);

    let index = 0;
    const mark = (i) => {
      index = i;
      dotEls.forEach((d, n) => d.setAttribute("aria-current", String(n === i)));
    };
    const go = (i) => {
      i = (i + slides.length) % slides.length;
      track.scrollTo({
        left: i * track.clientWidth,
        behavior: reduced ? "auto" : "smooth",
      });
      mark(i);
    };
    mark(0);
    prev.addEventListener("click", () => go(index - 1));
    next.addEventListener("click", () => go(index + 1));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      }
    });
    let raf;
    track.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() =>
          mark(Math.round(track.scrollLeft / track.clientWidth)),
        );
      },
      { passive: true },
    );
  });

  /* Read more -------------------------------------------------------- */
  const clamps = () =>
    $$(".card__text[data-clamp]").forEach((p) => {
      if (p.dataset.ready) return;
      p.classList.add("is-clamped");
      if (p.scrollHeight <= p.clientHeight + 1) {
        p.classList.remove("is-clamped");
        p.dataset.ready = "1";
        return;
      }
      p.dataset.ready = "1";
      const b = document.createElement("button");
      b.type = "button";
      b.className = "card__more";
      b.textContent = "Read more";
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", () => {
        const open = p.classList.toggle("is-clamped") === false;
        b.textContent = open ? "Show less" : "Read more";
        b.setAttribute("aria-expanded", String(open));
      });
      p.after(b);
    });
  (document.fonts && document.fonts.ready
    ? document.fonts.ready
    : Promise.resolve()
  ).then(clamps);

  /* Contact form ----------------------------------------------------- */
  const form = $("#contact-form");
  if (form) {
    const status = $(".form__status", form);
    const btn = $("button[type=submit]", form);
    const say = (msg, cls) => {
      status.textContent = msg;
      status.className = "form__status" + (cls ? " " + cls : "");
    };
    form.addEventListener("input", (e) =>
      e.target.removeAttribute("aria-invalid"),
    );
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      if (f.get("_gotcha")) return;
      const data = Object.fromEntries(
        ["name", "email", "subject", "message"].map((k) => [
          k,
          String(f.get(k) || "").trim(),
        ]),
      );
      const bad = ["name", "email", "message"].filter(
        (k) =>
          !data[k] ||
          (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[k])),
      );
      $$("input, textarea", form).forEach((el) =>
        el.removeAttribute("aria-invalid"),
      );
      if (bad.length) {
        bad.forEach((k) =>
          form.elements[k].setAttribute("aria-invalid", "true"),
        );
        form.elements[bad[0]].focus();
        return say(
          "Please fill in your name, a valid email and a message.",
          "is-err",
        );
      }
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        btn.disabled = true;
        say("Sending…");
        try {
          const r = await fetch(endpoint, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
          });
          if (!r.ok) throw new Error();
          form.reset();
          say("Message sent. Thank you, I will reply soon.", "is-ok");
        } catch {
          say(
            "Could not send. Please email me directly at " +
              form.dataset.to +
              ".",
            "is-err",
          );
        }
        btn.disabled = false;
      } else {
        const body = `${data.message}\n\n${data.name}\n${data.email}`;
        const q = `to=${encodeURIComponent(form.dataset.to)}&su=${encodeURIComponent(data.subject || "Hello Yudha")}&body=${encodeURIComponent(body)}`;
        window.open(
          `https://mail.google.com/mail/?view=cm&fs=1&${q}`,
          "_blank",
          "noopener",
        );
        say("Gmail opened in a new tab. Press Send there to finish.", "is-ok");
      }
    });
  }

  /* YouTube cards: auto thumbnail, link goes to YouTube ------------- */
  $$("[data-yt-thumb]").forEach((el) => {
    const id = el.dataset.ytThumb;
    const img = $("img", el);
    img.src = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
    // Some videos have no max-res image; YouTube then returns a tiny placeholder
    img.addEventListener(
      "load",
      () => {
        if (img.naturalWidth < 200)
          img.src = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
      },
      { once: true },
    );
  });

  /* Footer year ------------------------------------------------------ */
  $$("[data-year]").forEach(
    (el) => (el.textContent = new Date().getFullYear()),
  );
})();
