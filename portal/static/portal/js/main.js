/**
 * GovConnect Interactive Portal Script
 * Handles navigation, modals, toasts, directory search/filtering,
 * dashboard filtering/sorting, form UX, and accessibility micro-interactions.
 */
(function () {
    "use strict";

    function showToast(message, type) {
        const stack = document.getElementById("toastStack");
        if (!stack || !message) return;

        const item = document.createElement("div");
        item.className = "alert toast-item" + (type ? " toast-" + type : "");
        item.setAttribute("data-auto-dismiss", "true");

        const icon = document.createElement("span");
        icon.className = "toast-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';

        const text = document.createElement("span");
        text.className = "toast-text";
        text.textContent = message;

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "alert-close";
        closeBtn.setAttribute("aria-label", "Close notification");
        closeBtn.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

        item.appendChild(icon);
        item.appendChild(text);
        item.appendChild(closeBtn);
        stack.appendChild(item);

        wireToastDismiss(item);
    }

    function wireToastDismiss(toastEl) {
        const closeBtn = toastEl.querySelector(".alert-close");
        const dismiss = function () {
            if (toastEl.classList.contains("is-leaving")) return;
            toastEl.classList.add("is-leaving");
            window.setTimeout(function () {
                toastEl.remove();
            }, 240);
        };

        if (closeBtn) {
            closeBtn.addEventListener("click", dismiss);
        }

        if (toastEl.getAttribute("data-auto-dismiss") === "true") {
            window.setTimeout(dismiss, 5500);
        }
    }

    function initNavigation() {
        const menuToggle = document.getElementById("menuToggle");
        const navLinks = document.getElementById("navLinks");
        const navBackdrop = document.getElementById("navBackdrop");
        const topbar = document.getElementById("topbar");
        const backToTop = document.getElementById("backToTop");

        function closeMobileMenu() {
            if (!menuToggle || !navLinks) return;
            navLinks.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            if (navBackdrop) navBackdrop.classList.remove("open");
        }

        if (menuToggle && navLinks) {
            menuToggle.addEventListener("click", function () {
                const isOpen = navLinks.classList.toggle("open");
                menuToggle.setAttribute("aria-expanded", String(isOpen));
                if (navBackdrop) navBackdrop.classList.toggle("open", isOpen);
            });

            navLinks.querySelectorAll("a").forEach(function (link) {
                link.addEventListener("click", closeMobileMenu);
            });

            if (navBackdrop) {
                navBackdrop.addEventListener("click", closeMobileMenu);
            }

            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape") {
                    closeMobileMenu();
                }
            });
        }

        function handleScroll() {
            const y = window.scrollY || window.pageYOffset;
            if (topbar) {
                topbar.classList.toggle("is-scrolled", y > 12);
            }
            if (backToTop) {
                backToTop.classList.toggle("is-visible", y > 360);
            }
        }

        window.addEventListener("scroll", handleScroll, { passive: true });
        handleScroll();

        if (backToTop) {
            backToTop.addEventListener("click", function () {
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        }
    }

    function initToasts() {
        document.querySelectorAll(".toast-item").forEach(wireToastDismiss);
        window.GovConnectToast = showToast;
    }

    function initStatusBadges() {
        document.querySelectorAll(".status").forEach(function (badge) {
            const status = badge.textContent.trim().toLowerCase();
            if (status === "approved") {
                badge.classList.add("approved");
            } else if (status === "rejected") {
                badge.classList.add("rejected");
            } else if (status === "under review") {
                badge.classList.add("under-review");
            }
        });
    }

    function initScrollRevealAndCounters() {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const revealEls = document.querySelectorAll(".reveal-up");

        if (reducedMotion || !("IntersectionObserver" in window)) {
            revealEls.forEach(function (el) {
                el.classList.add("is-visible");
            });
        } else {
            const revealObserver = new IntersectionObserver(function (entries, observer) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });

            revealEls.forEach(function (el) {
                revealObserver.observe(el);
            });
        }

        const counters = document.querySelectorAll(".count-up[data-target]");
        if (!counters.length) return;

        function animateCounter(el) {
            const target = parseInt(el.getAttribute("data-target"), 10);
            if (isNaN(target)) return;
            if (reducedMotion || target === 0) {
                el.textContent = String(target);
                return;
            }
            const duration = 700;
            const start = performance.now();

            function tick(now) {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = String(Math.round(target * eased));
                if (progress < 1) {
                    window.requestAnimationFrame(tick);
                } else {
                    el.textContent = String(target);
                }
            }

            window.requestAnimationFrame(tick);
        }

        if ("IntersectionObserver" in window) {
            const counterObserver = new IntersectionObserver(function (entries, observer) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.2 });

            counters.forEach(function (c) {
                counterObserver.observe(c);
            });
        } else {
            counters.forEach(animateCounter);
        }
    }

    function initDepartmentDirectory() {
        const searchInput = document.getElementById("departmentSearch");
        const clearBtn = document.getElementById("clearDeptSearch");
        const toggleAllBtn = document.getElementById("toggleAllDepts");
        const filterPills = document.querySelectorAll(".dept-filter-pill");
        const cards = Array.from(document.querySelectorAll(".department-card"));
        const counterEl = document.getElementById("deptResultsCounter");
        const emptyState = document.getElementById("deptEmptySearch");

        if (!cards.length) return;

        let activeFilter = "all";

        function setCardExpanded(card, expanded) {
            card.classList.toggle("is-expanded", expanded);
            const trigger = card.querySelector(".department-card-trigger");
            if (trigger) {
                trigger.setAttribute("aria-expanded", String(expanded));
            }
        }

        cards.forEach(function (card) {
            const trigger = card.querySelector(".department-card-trigger");
            if (!trigger) return;
            trigger.addEventListener("click", function () {
                const nextState = !card.classList.contains("is-expanded");
                setCardExpanded(card, nextState);
            });
        });

        function applyDirectoryFilters() {
            const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
            if (clearBtn) {
                clearBtn.classList.toggle("is-visible", query.length > 0);
            }

            let visibleCount = 0;

            cards.forEach(function (card) {
                const deptName = (card.dataset.deptName || "").toLowerCase();
                const deptDesc = (card.dataset.deptDesc || "").toLowerCase();
                const serviceRows = Array.from(card.querySelectorAll(".service-item-row"));
                const serviceCount = parseInt(card.dataset.serviceCount || "0", 10);

                let matchesFilter = true;
                if (activeFilter === "with-services") {
                    matchesFilter = serviceCount > 0;
                } else if (activeFilter !== "all") {
                    matchesFilter = card.dataset.deptId === activeFilter;
                }

                let matchesSearch = true;
                let anyServiceMatched = false;

                if (query.length > 0) {
                    const deptTextMatch = deptName.includes(query) || deptDesc.includes(query);
                    serviceRows.forEach(function (row) {
                        const rowText = row.textContent.toLowerCase();
                        const rowMatch = rowText.includes(query);
                        row.classList.toggle("is-match", rowMatch);
                        if (rowMatch) anyServiceMatched = true;
                    });
                    matchesSearch = deptTextMatch || anyServiceMatched;
                } else {
                    serviceRows.forEach(function (row) {
                        row.classList.remove("is-match");
                    });
                }

                const visible = matchesFilter && matchesSearch;
                card.style.display = visible ? "" : "none";

                if (visible) {
                    visibleCount += 1;
                    if (query.length > 0 && anyServiceMatched) {
                        setCardExpanded(card, true);
                    }
                }
            });

            if (counterEl) {
                counterEl.textContent =
                    "Showing " + visibleCount + " of " + cards.length + " departments";
            }

            if (emptyState) {
                emptyState.style.display = visibleCount === 0 ? "block" : "none";
            }
        }

        if (searchInput) {
            searchInput.addEventListener("input", applyDirectoryFilters);
        }

        if (clearBtn && searchInput) {
            clearBtn.addEventListener("click", function () {
                searchInput.value = "";
                applyDirectoryFilters();
                searchInput.focus();
            });
        }

        filterPills.forEach(function (pill) {
            pill.addEventListener("click", function () {
                filterPills.forEach(function (p) {
                    p.classList.remove("is-active");
                });
                pill.classList.add("is-active");
                activeFilter = pill.dataset.filter || "all";

                if (activeFilter !== "all" && activeFilter !== "with-services") {
                    const targetCard = cards.find(function (c) {
                        return c.dataset.deptId === activeFilter;
                    });
                    if (targetCard) setCardExpanded(targetCard, true);
                }
                applyDirectoryFilters();
            });
        });

        if (toggleAllBtn) {
            toggleAllBtn.addEventListener("click", function () {
                const visibleCards = cards.filter(function (c) {
                    return c.style.display !== "none";
                });
                const shouldExpand = visibleCards.some(function (c) {
                    return !c.classList.contains("is-expanded");
                });
                visibleCards.forEach(function (c) {
                    setCardExpanded(c, shouldExpand);
                });
                toggleAllBtn.textContent = shouldExpand ? "Collapse All" : "Expand All";
            });
        }

        applyDirectoryFilters();
    }

    function initDashboard() {
        const tableBody = document.getElementById("applicationsTableBody");
        if (!tableBody) return;

        const searchInput = document.getElementById("appSearch");
        const sortSelect = document.getElementById("appSort");
        const statusPills = document.querySelectorAll(".app-status-pill");
        const statFilterCards = document.querySelectorAll(".stat-card[data-status-filter]");
        const emptyFilteredRow = document.getElementById("appsEmptyFilteredRow");
        const rows = Array.from(tableBody.querySelectorAll("tr.application-row"));

        let activeStatus = "all";

        function syncFilterUI() {
            statusPills.forEach(function (pill) {
                pill.classList.toggle("is-active", pill.dataset.status === activeStatus);
            });
            statFilterCards.forEach(function (card) {
                card.classList.toggle("is-selected", card.dataset.statusFilter === activeStatus);
            });
        }

        function updateTable() {
            const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
            const sortOrder = sortSelect ? sortSelect.value : "newest";

            rows.sort(function (a, b) {
                const tsA = parseInt(a.dataset.timestamp || "0", 10);
                const tsB = parseInt(b.dataset.timestamp || "0", 10);
                return sortOrder === "oldest" ? tsA - tsB : tsB - tsA;
            });

            rows.forEach(function (row) {
                tableBody.appendChild(row);
            });

            let visibleCount = 0;
            rows.forEach(function (row) {
                const rowStatus = (row.dataset.status || "").toLowerCase();
                const rowText = row.textContent.toLowerCase();
                const matchesStatus = activeStatus === "all" || rowStatus === activeStatus;
                const matchesSearch = !query || rowText.includes(query);

                const show = matchesStatus && matchesSearch;
                row.style.display = show ? "" : "none";
                if (show) visibleCount += 1;
            });

            if (emptyFilteredRow) {
                tableBody.appendChild(emptyFilteredRow);
                emptyFilteredRow.style.display = rows.length > 0 && visibleCount === 0 ? "" : "none";
            }
        }

        if (searchInput) {
            searchInput.addEventListener("input", updateTable);
        }

        if (sortSelect) {
            sortSelect.addEventListener("change", updateTable);
        }

        statusPills.forEach(function (pill) {
            pill.addEventListener("click", function () {
                activeStatus = pill.dataset.status || "all";
                syncFilterUI();
                updateTable();
            });
        });

        statFilterCards.forEach(function (card) {
            card.addEventListener("click", function () {
                const target = card.dataset.statusFilter || "all";
                activeStatus = activeStatus === target ? "all" : target;
                syncFilterUI();
                updateTable();
            });
        });

        // Quick-View Application Modal
        const detailModal = document.getElementById("appDetailModal");
        if (detailModal) {
            const modalTitle = document.getElementById("modalAppTitle");
            const modalMeta = document.getElementById("modalAppMeta");
            const modalDetails = document.getElementById("modalAppDetails");
            const modalTrackLink = document.getElementById("modalAppTrackLink");

            function closeModal() {
                detailModal.classList.remove("is-open");
            }

            document.querySelectorAll(".js-quick-view").forEach(function (btn) {
                btn.addEventListener("click", function () {
                    if (modalTitle) modalTitle.textContent = "Application " + (btn.dataset.appCode || "");
                    if (modalDetails) modalDetails.textContent = btn.dataset.appDetails || "";
                    if (modalTrackLink) modalTrackLink.href = btn.dataset.trackUrl || "#";
                    if (modalMeta) {
                        modalMeta.innerHTML = "";
                        const pairs = [
                            ["Applicant", btn.dataset.applicant || ""],
                            ["Department", btn.dataset.department || ""],
                            ["Service", btn.dataset.service || ""],
                            ["Submitted", btn.dataset.created || ""],
                            ["Current Status", btn.dataset.status || ""]
                        ];
                        pairs.forEach(function (pair) {
                            const row = document.createElement("div");
                            row.className = "modal-summary-row";
                            const label = document.createElement("span");
                            label.textContent = pair[0];
                            const val = document.createElement("strong");
                            val.textContent = pair[1];
                            row.appendChild(label);
                            row.appendChild(val);
                            modalMeta.appendChild(row);
                        });
                    }
                    detailModal.classList.add("is-open");
                });
            });

            detailModal.querySelectorAll("[data-modal-close]").forEach(function (el) {
                el.addEventListener("click", closeModal);
            });

            detailModal.addEventListener("click", function (event) {
                if (event.target === detailModal) closeModal();
            });

            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape" && detailModal.classList.contains("is-open")) {
                    closeModal();
                }
            });
        }
    }

    function initApplicationForm() {
        const form = document.getElementById("applicationForm");
        if (!form) return;

        const serviceSelect = document.getElementById("id_service");
        const applicantInput = document.getElementById("id_applicant_name");
        const detailsInput = document.getElementById("id_details");
        const documentInput = document.getElementById("id_document");
        const imageInput = document.getElementById("id_image");
        const charCounter = document.getElementById("detailsCharCounter");

        const summaryDept = document.getElementById("summaryDeptName");
        const summaryService = document.getElementById("summaryServiceName");
        const summaryDesc = document.getElementById("summaryServiceDesc");

        let servicesMap = {};
        const metaScript = document.getElementById("servicesMetaJson");
        if (metaScript) {
            try {
                const parsed = JSON.parse(metaScript.textContent);
                parsed.forEach(function (item) {
                    servicesMap[String(item.id)] = item;
                });
            } catch (e) {
                servicesMap = {};
            }
        }

        function updateServiceSummary() {
            if (!serviceSelect || !summaryService) return;
            const selected = servicesMap[String(serviceSelect.value)];
            if (selected) {
                if (summaryDept) summaryDept.textContent = selected.department;
                summaryService.textContent = selected.name;
                if (summaryDesc) summaryDesc.textContent = selected.description;
            } else {
                if (summaryDept) summaryDept.textContent = "Unified Portal";
                summaryService.textContent = "Select a government service";
                if (summaryDesc) {
                    summaryDesc.textContent =
                        "Choose a service from the dropdown to inspect its department and submission guidance.";
                }
            }
        }

        if (serviceSelect) {
            serviceSelect.addEventListener("change", updateServiceSummary);
            updateServiceSummary();
        }

        if (detailsInput && charCounter) {
            const updateCount = function () {
                const len = detailsInput.value.length;
                charCounter.textContent = len + " characters";
            };
            detailsInput.addEventListener("input", updateCount);
            updateCount();
        }

        if (applicantInput) {
            const inlineMsg = document.getElementById("applicantInlineMsg");
            applicantInput.addEventListener("blur", function () {
                const val = applicantInput.value.trim();
                const invalid = val.length > 0 && val.length < 3;
                applicantInput.classList.toggle("is-invalid", invalid);
                if (inlineMsg) {
                    inlineMsg.textContent = invalid
                        ? "Applicant name must contain at least 3 characters."
                        : "";
                    inlineMsg.classList.toggle("is-visible", invalid);
                }
            });
        }

        function wireFilePreview(inputEl, previewId, maxBytes, label) {
            const previewEl = document.getElementById(previewId);
            if (!inputEl || !previewEl) return;
            inputEl.addEventListener("change", function () {
                const file = inputEl.files && inputEl.files[0];
                if (!file) {
                    previewEl.textContent = "";
                    previewEl.classList.remove("is-visible");
                    return;
                }
                const mb = (file.size / (1024 * 1024)).toFixed(2);
                previewEl.textContent = "Selected: " + file.name + " (" + mb + " MB)";
                previewEl.classList.add("is-visible");
                if (file.size > maxBytes) {
                    previewEl.style.color = "var(--danger)";
                    showToast(label + " exceeds the maximum allowed file size.", "error");
                } else {
                    previewEl.style.color = "var(--primary)";
                }
            });
        }

        wireFilePreview(documentInput, "documentSelectedName", 10 * 1024 * 1024, "PDF document");
        wireFilePreview(imageInput, "imageSelectedName", 5 * 1024 * 1024, "Image attachment");

        // Submission Confirmation Modal
        const confirmModal = document.getElementById("confirmSubmitModal");
        const confirmSummary = document.getElementById("confirmModalSummary");
        const confirmBtn = document.getElementById("confirmSubmitBtn");
        let isConfirmedSubmit = false;

        function closeConfirmModal() {
            if (confirmModal) confirmModal.classList.remove("is-open");
        }

        form.addEventListener("submit", function (event) {
            if (isConfirmedSubmit) {
                return;
            }
            if (!form.checkValidity()) {
                return;
            }
            event.preventDefault();

            if (!confirmModal) {
                isConfirmedSubmit = true;
                form.submit();
                return;
            }

            if (confirmSummary) {
                const selectedSvc = serviceSelect && servicesMap[String(serviceSelect.value)];
                const svcLabel = selectedSvc ? selectedSvc.name : "Selected Service";
                const deptLabel = selectedSvc ? selectedSvc.department : "Government Department";
                const applicantLabel = applicantInput ? applicantInput.value.trim() : "";

                confirmSummary.innerHTML = "";
                [
                    ["Department", deptLabel],
                    ["Service", svcLabel],
                    ["Applicant", applicantLabel]
                ].forEach(function (pair) {
                    const row = document.createElement("div");
                    row.className = "modal-summary-row";
                    const l = document.createElement("span");
                    l.textContent = pair[0];
                    const v = document.createElement("strong");
                    v.textContent = pair[1];
                    row.appendChild(l);
                    row.appendChild(v);
                    confirmSummary.appendChild(row);
                });
            }

            confirmModal.classList.add("is-open");
        });

        if (confirmBtn) {
            confirmBtn.addEventListener("click", function () {
                isConfirmedSubmit = true;
                confirmBtn.disabled = true;
                confirmBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Submitting...</span>';
                form.submit();
            });
        }

        if (confirmModal) {
            confirmModal.querySelectorAll("[data-modal-close]").forEach(function (btn) {
                btn.addEventListener("click", closeConfirmModal);
            });
            confirmModal.addEventListener("click", function (event) {
                if (event.target === confirmModal) closeConfirmModal();
            });
            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape" && confirmModal.classList.contains("is-open")) {
                    closeConfirmModal();
                }
            });
        }
    }

    function initAuthInteractions() {
        // Password visibility toggles
        document.querySelectorAll(".password-toggle-btn").forEach(function (btn) {
            btn.addEventListener("click", function () {
                const wrap = btn.closest(".password-input-wrap");
                const input = wrap ? wrap.querySelector("input") : null;
                if (!input) return;

                const isHidden = input.type === "password";
                input.type = isHidden ? "text" : "password";
                btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
                btn.setAttribute("aria-pressed", String(isHidden));

                const eyeOpen = btn.querySelector(".icon-eye-open");
                const eyeClosed = btn.querySelector(".icon-eye-closed");
                if (eyeOpen && eyeClosed) {
                    eyeOpen.style.display = isHidden ? "none" : "block";
                    eyeClosed.style.display = isHidden ? "block" : "none";
                }
            });
        });

        // Password strength indicator on Registration page (never stores password)
        const pw1 = document.getElementById("id_password1");
        const pw2 = document.getElementById("id_password2");
        const meter = document.getElementById("passwordStrengthMeter");

        if (pw1 && meter) {
            const bars = meter.querySelectorAll(".strength-bar");
            const label = meter.querySelector(".strength-label");

            pw1.addEventListener("input", function () {
                const val = pw1.value;
                let score = 0;
                if (val.length >= 8) score += 1;
                if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
                if (/[0-9]/.test(val)) score += 1;
                if (/[^A-Za-z0-9]/.test(val)) score += 1;

                const classes = ["is-weak", "is-fair", "is-good", "is-strong"];
                const texts = [
                    "Too weak — use at least 8 characters",
                    "Fair — add numbers or uppercase letters",
                    "Good — add a special symbol for stronger security",
                    "Strong password"
                ];

                bars.forEach(function (bar, idx) {
                    bar.className = "strength-bar";
                    if (val.length > 0 && idx < score) {
                        bar.classList.add(classes[Math.max(0, score - 1)]);
                    }
                });

                if (label) {
                    label.textContent = val.length === 0
                        ? "Use 8+ characters with letters, numbers, and symbols"
                        : texts[Math.max(0, score - 1)];
                }
            });
        }

        if (pw1 && pw2) {
            const matchMsg = document.getElementById("passwordMatchMsg");
            const checkMatch = function () {
                if (!matchMsg) return;
                if (pw2.value.length === 0) {
                    matchMsg.classList.remove("is-visible");
                    pw2.classList.remove("is-invalid");
                    return;
                }
                const mismatch = pw1.value !== pw2.value;
                pw2.classList.toggle("is-invalid", mismatch);
                matchMsg.textContent = mismatch ? "Passwords do not match yet." : "";
                matchMsg.classList.toggle("is-visible", mismatch);
            };
            pw2.addEventListener("input", checkMatch);
            pw1.addEventListener("input", checkMatch);
        }
    }

    function initProfilePage() {
        const photoInput = document.getElementById("id_photo");
        const photoPreviewName = document.getElementById("profilePhotoSelectedName");
        if (photoInput && photoPreviewName) {
            photoInput.addEventListener("change", function () {
                const file = photoInput.files && photoInput.files[0];
                if (file) {
                    photoPreviewName.textContent = "Selected: " + file.name;
                    photoPreviewName.classList.add("is-visible");
                } else {
                    photoPreviewName.textContent = "";
                    photoPreviewName.classList.remove("is-visible");
                }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initNavigation();
        initToasts();
        initStatusBadges();
        initScrollRevealAndCounters();
        initDepartmentDirectory();
        initDashboard();
        initApplicationForm();
        initAuthInteractions();
        initProfilePage();
    });
})();
