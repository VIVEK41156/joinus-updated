document.addEventListener("DOMContentLoaded", () => {

    // 1. Register GSAP plugins FIRST, before any animations
    gsap.registerPlugin(ScrollTrigger);

    // ─────────────────────────────────────────
    // HERO - Page Load Entrance Animations
    // ─────────────────────────────────────────

    // Set initial states via GSAP (not CSS) to avoid issues
    gsap.set(".v4-join-us-title", { opacity: 0, y: 30 });
    gsap.set(".v4-join-us-desc", { opacity: 0, y: 30 });

    const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    heroTl
        .to(".v4-join-us-title", { y: 0, opacity: 1, duration: 0.9, delay: 0.2 })
        .to(".v4-join-us-desc",  { y: 0, opacity: 1, duration: 0.9 }, "-=0.5");

    // ─────────────────────────────────────────
    // SCROLL - Animate elements on scroll
    // ─────────────────────────────────────────

    gsap.utils.toArray('.v4-animate-up').forEach((el) => {
        // Set initial state via GSAP so ScrollTrigger can reliably control it
        gsap.set(el, { opacity: 0, y: 40 });

        gsap.to(el, {
            scrollTrigger: {
                trigger: el,
                start: "top 92%", // fires as element enters viewport
            },
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out"
        });
    });

});
