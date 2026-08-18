const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-motion");

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }

                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        },
        {
            rootMargin: "0px 0px -8%",
            threshold: 0.12,
        },
    );

    document.querySelectorAll("[data-reveal]").forEach((element) => {
        observer.observe(element);
    });
}

document.querySelectorAll("[data-feature-tabs]").forEach((tabs) => {
    const buttons = [...tabs.querySelectorAll('[role="tab"]')];
    const panels = [...tabs.querySelectorAll('[role="tabpanel"]')];

    const selectTab = (nextTab, moveFocus = false) => {
        buttons.forEach((button) => {
            const selected = button === nextTab;
            button.classList.toggle("is-active", selected);
            button.setAttribute("aria-selected", String(selected));
            button.tabIndex = selected ? 0 : -1;
        });

        panels.forEach((panel) => {
            panel.hidden = panel.id !== nextTab.getAttribute("aria-controls");
        });

        if (moveFocus) {
            nextTab.focus();
        }
    };

    buttons.forEach((button, index) => {
        button.addEventListener("click", () => selectTab(button));
        button.addEventListener("keydown", (event) => {
            let nextIndex;

            if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                nextIndex = (index + 1) % buttons.length;
            } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                nextIndex = (index - 1 + buttons.length) % buttons.length;
            } else if (event.key === "Home") {
                nextIndex = 0;
            } else if (event.key === "End") {
                nextIndex = buttons.length - 1;
            } else {
                return;
            }

            event.preventDefault();
            selectTab(buttons[nextIndex], true);
        });
    });
});
