/**
 * GovConnect Hero Network Connectivity Canvas & Interoperability Diagram
 * Renders subtle interconnected nodes, pulsing halos, and traveling packets.
 */
(function () {
    "use strict";

    function initHeroNetworkCanvas() {
        const canvas = document.getElementById("heroNetworkCanvas");
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        let width = 0;
        let height = 0;
        let dpr = 1;
        let animationFrameId = null;
        let isInViewport = true;
        let nodes = [];
        let packets = [];
        const pointer = { x: -9999, y: -9999, active: false };

        function resizeCanvas() {
            const rect = canvas.getBoundingClientRect();
            width = Math.max(rect.width, 300);
            height = Math.max(rect.height, 300);
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            seedNodes();
        }

        function seedNodes() {
            const count = width < 640 ? 18 : width < 1024 ? 26 : 34;
            nodes = [];
            for (let i = 0; i < count; i += 1) {
                nodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.28,
                    vy: (Math.random() - 0.5) * 0.28,
                    radius: 2.2 + Math.random() * 2.2,
                    phase: Math.random() * Math.PI * 2,
                    isHub: i % 6 === 0
                });
            }

            packets = [];
            const packetCount = width < 640 ? 4 : 8;
            for (let i = 0; i < packetCount; i += 1) {
                packets.push({
                    fromIndex: Math.floor(Math.random() * nodes.length),
                    toIndex: Math.floor(Math.random() * nodes.length),
                    progress: Math.random(),
                    speed: 0.004 + Math.random() * 0.004
                });
            }
        }

        function stepSimulation(timeSec) {
            for (let i = 0; i < nodes.length; i += 1) {
                const node = nodes[i];
                node.x += node.vx;
                node.y += node.vy;

                if (node.x < 16 || node.x > width - 16) node.vx *= -1;
                if (node.y < 16 || node.y > height - 16) node.vy *= -1;
                node.x = Math.max(12, Math.min(width - 12, node.x));
                node.y = Math.max(12, Math.min(height - 12, node.y));
            }

            const maxDist = width < 640 ? 130 : 175;
            for (let i = 0; i < packets.length; i += 1) {
                const pkt = packets[i];
                pkt.progress += pkt.speed;
                const a = nodes[pkt.fromIndex];
                const b = nodes[pkt.toIndex];
                const dist = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity;

                if (pkt.progress >= 1 || !a || !b || dist > maxDist * 1.35 || pkt.fromIndex === pkt.toIndex) {
                    const nextFrom = Math.floor(Math.random() * nodes.length);
                    let bestTo = (nextFrom + 1) % nodes.length;
                    let bestDist = Infinity;
                    for (let j = 0; j < nodes.length; j += 1) {
                        if (j === nextFrom) continue;
                        const d = Math.hypot(nodes[nextFrom].x - nodes[j].x, nodes[nextFrom].y - nodes[j].y);
                        if (d < maxDist && d < bestDist) {
                            bestDist = d;
                            bestTo = j;
                        }
                    }
                    pkt.fromIndex = nextFrom;
                    pkt.toIndex = bestTo;
                    pkt.progress = 0;
                }
            }

            drawFrame(timeSec);
        }

        function drawFrame(timeSec) {
            ctx.clearRect(0, 0, width, height);
            const maxDist = width < 640 ? 130 : 175;

            // Connecting lines
            for (let i = 0; i < nodes.length; i += 1) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j += 1) {
                    const b = nodes[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > maxDist) continue;

                    let alpha = (1 - dist / maxDist) * 0.16;
                    if (pointer.active) {
                        const midX = (a.x + b.x) * 0.5;
                        const midY = (a.y + b.y) * 0.5;
                        const pDist = Math.hypot(midX - pointer.x, midY - pointer.y);
                        if (pDist < 140) {
                            alpha += (1 - pDist / 140) * 0.16;
                        }
                    }

                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = "rgba(21, 94, 239, " + alpha.toFixed(3) + ")";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            // Traveling signal dots
            for (let i = 0; i < packets.length; i += 1) {
                const pkt = packets[i];
                const a = nodes[pkt.fromIndex];
                const b = nodes[pkt.toIndex];
                if (!a || !b) continue;
                const dist = Math.hypot(a.x - b.x, a.y - b.y);
                if (dist > maxDist * 1.25) continue;

                const px = a.x + (b.x - a.x) * pkt.progress;
                const py = a.y + (b.y - a.y) * pkt.progress;

                ctx.beginPath();
                ctx.arc(px, py, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(21, 94, 239, 0.16)";
                ctx.fill();

                ctx.beginPath();
                ctx.arc(px, py, 1.7, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(21, 94, 239, 0.72)";
                ctx.fill();
            }

            // Network nodes with subtle pulse
            for (let i = 0; i < nodes.length; i += 1) {
                const node = nodes[i];
                const pulse = 0.5 + 0.5 * Math.sin(timeSec * 1.8 + node.phase);

                if (node.isHub) {
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, node.radius + 5 + pulse * 3, 0, Math.PI * 2);
                    ctx.fillStyle = "rgba(21, 94, 239, " + (0.04 + pulse * 0.06).toFixed(3) + ")";
                    ctx.fill();
                }

                ctx.beginPath();
                ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
                ctx.fillStyle = node.isHub
                    ? "rgba(21, 94, 239, 0.42)"
                    : "rgba(21, 94, 239, 0.24)";
                ctx.fill();
            }
        }

        function animate(timestamp) {
            if (!isInViewport || document.visibilityState === "hidden" || reducedMotionQuery.matches) {
                animationFrameId = null;
                return;
            }
            stepSimulation((timestamp || 0) * 0.001);
            animationFrameId = window.requestAnimationFrame(animate);
        }

        function startAnimation() {
            if (reducedMotionQuery.matches) {
                drawFrame(0);
                return;
            }
            if (!animationFrameId && isInViewport && document.visibilityState !== "hidden") {
                animationFrameId = window.requestAnimationFrame(animate);
            }
        }

        const heroSection = canvas.closest(".hero");
        if (heroSection) {
            heroSection.addEventListener("mousemove", function (event) {
                const rect = canvas.getBoundingClientRect();
                pointer.x = event.clientX - rect.left;
                pointer.y = event.clientY - rect.top;
                pointer.active = true;
            });
            heroSection.addEventListener("mouseleave", function () {
                pointer.active = false;
            });
        }

        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver(function (entries) {
                isInViewport = entries[0] ? entries[0].isIntersecting : true;
                if (isInViewport) startAnimation();
            }, { threshold: 0.05 });
            observer.observe(canvas);
        }

        document.addEventListener("visibilitychange", function () {
            if (document.visibilityState === "visible") startAnimation();
        });

        window.addEventListener("resize", function () {
            resizeCanvas();
            if (reducedMotionQuery.matches) drawFrame(0);
        });

        resizeCanvas();
        startAnimation();
    }

    function initInteropDiagramHighlight() {
        const diagram = document.getElementById("interopDiagram");
        if (!diagram) return;

        const nodeGroups = diagram.querySelectorAll(".interop-node-group[data-node]");
        const flows = diagram.querySelectorAll(".interop-link-flow[data-link]");

        function setHighlight(nodeKey) {
            nodeGroups.forEach(function (group) {
                group.classList.toggle("is-active", group.dataset.node === nodeKey);
            });
            flows.forEach(function (flow) {
                flow.classList.toggle("is-highlighted", flow.dataset.link === nodeKey);
            });
        }

        function clearHighlight() {
            nodeGroups.forEach(function (group) {
                group.classList.remove("is-active");
            });
            flows.forEach(function (flow) {
                flow.classList.remove("is-highlighted");
            });
        }

        nodeGroups.forEach(function (group) {
            group.addEventListener("mouseenter", function () {
                setHighlight(group.dataset.node);
            });
            group.addEventListener("mouseleave", clearHighlight);
            group.addEventListener("focus", function () {
                setHighlight(group.dataset.node);
            });
            group.addEventListener("blur", clearHighlight);
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initHeroNetworkCanvas();
        initInteropDiagramHighlight();
    });
})();
