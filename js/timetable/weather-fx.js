(function () {
    const STORAGE_ENABLED_KEY = 'weatherFxEnabled';
    const STORAGE_CACHE_KEY = 'weatherFxCache';
    const CACHE_TTL_MS = 20 * 60 * 1000;
    const WEATHER_API_URL =
        'https://api.open-meteo.com/v1/forecast?latitude=49.2328&longitude=28.481&current=temperature_2m,is_day,weather_code,wind_speed_10m&timezone=auto';

    const MODE_META = {
        'clear-day': { label: 'Ясно', icon: 'bx-sun', accent: '#f59e0b' },
        'clear-night': { label: 'Ясна ніч', icon: 'bx-moon', accent: '#818cf8' },
        cloudy: { label: 'Хмарно', icon: 'bx-cloud', accent: '#94a3b8' },
        fog: { label: 'Туман', icon: 'bx-wind', accent: '#cbd5e1' },
        drizzle: { label: 'Мряка', icon: 'bx-cloud-drizzle', accent: '#38bdf8' },
        rain: { label: 'Дощ', icon: 'bx-cloud-rain', accent: '#3b82f6' },
        snow: { label: 'Сніг', icon: 'bx-cloud-snow', accent: '#7dd3fc' },
        storm: { label: 'Гроза', icon: 'bx-cloud-lightning', accent: '#a855f7' }
    };

    const state = {
        enabled: loadEnabledState(),
        mode: getDefaultModeByHour(),
        liveMode: getDefaultModeByHour(),
        previewMode: null,
        label: '',
        temp: null,
        isDay: isLocalDaytime(),
        windSpeed: 6,
        intensity: 1,
        width: window.innerWidth,
        height: window.innerHeight,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        rafId: null,
        lastTime: 0,
        elapsed: 0,
        stopTimeout: null,
        reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    };

    let backCanvas = null;
    let frontCanvas = null;
    let backCtx = null;
    let frontCtx = null;
    let scene = createEmptyScene();

    function loadEnabledState() {
        const saved = localStorage.getItem(STORAGE_ENABLED_KEY);
        if (saved === null) return true;
        return saved === 'true';
    }

    function isLocalDaytime() {
        const h = new Date().getHours();
        return h >= 7 && h < 20;
    }

    function getDefaultModeByHour() {
        return isLocalDaytime() ? 'clear-day' : 'clear-night';
    }

    function createEmptyScene() {
        return {
            backParticles: [],
            frontParticles: [],
            splashes: [],
            droplets: [],
            stars: [],
            shootingStar: null,
            nextShootingStar: 4,
            cloudsBack: [],
            cloudsFront: [],
            lightning: null,
            flashAlpha: 0,
            nextLightning: 5
        };
    }

    function mapWeatherCode(code, isDay) {
        if (code <= 1) {
            return isDay
                ? { mode: 'clear-day', label: 'Ясно', intensity: 1 }
                : { mode: 'clear-night', label: 'Ясна ніч', intensity: 1 };
        }
        if (code === 2) return { mode: 'cloudy', label: 'Мінлива хмарність', intensity: 0.7 };
        if (code === 3) return { mode: 'cloudy', label: 'Хмарно', intensity: 1.0 };
        if (code === 45 || code === 48) return { mode: 'fog', label: 'Туман', intensity: 1.0 };
        if (code >= 51 && code <= 57) return { mode: 'drizzle', label: 'Мряка', intensity: 0.6 };
        if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
            const heavy = code === 65 || code === 82 ? 1.25 : (code === 63 || code === 81 ? 1.0 : 0.75);
            return { mode: 'rain', label: heavy > 1.1 ? 'Злива' : 'Дощ', intensity: heavy };
        }
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
            const heavy = code === 75 || code === 86 ? 1.3 : (code === 73 ? 1.0 : 0.78);
            return { mode: 'snow', label: heavy > 1.15 ? 'Снігопад' : 'Сніг', intensity: heavy };
        }
        if (code >= 95) return { mode: 'storm', label: 'Гроза', intensity: 1.2 };
        return { mode: 'cloudy', label: 'Хмарно', intensity: 0.85 };
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function ensureCanvases() {
        if (backCanvas && frontCanvas) return;

        backCanvas = document.createElement('canvas');
        backCanvas.id = 'weather-fx-back';
        backCanvas.className = 'weather-fx-canvas weather-fx-back';
        backCanvas.setAttribute('aria-hidden', 'true');

        frontCanvas = document.createElement('canvas');
        frontCanvas.id = 'weather-fx-front';
        frontCanvas.className = 'weather-fx-canvas weather-fx-front';
        frontCanvas.setAttribute('aria-hidden', 'true');

        document.body.prepend(backCanvas);
        document.body.appendChild(frontCanvas);

        backCtx = backCanvas.getContext('2d');
        frontCtx = frontCanvas.getContext('2d');
        resizeCanvases();
    }

    function resizeCanvases() {
        if (!backCanvas || !frontCanvas) return;
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);

        [backCanvas, frontCanvas].forEach((canvas) => {
            canvas.width = Math.floor(state.width * state.dpr);
            canvas.height = Math.floor(state.height * state.dpr);
        });

        backCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
        frontCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        rebuildScene();
    }

    function getDensityScale() {
        const areaFactor = Math.min(1.25, Math.max(0.55, (state.width * state.height) / (1280 * 800)));
        return (state.reducedMotion ? 0.5 : 1) * areaFactor * state.intensity;
    }

    function rebuildScene() {
        scene = createEmptyScene();
        const w = state.width;
        const h = state.height;
        const scale = getDensityScale();
        const mode = state.mode;

        if (mode === 'clear-day') {
            const backCount = Math.round(28 * scale);
            for (let i = 0; i < backCount; i++) {
                scene.backParticles.push({
                    x: rand(0, w),
                    y: rand(0, h),
                    r: rand(1.4, 3.8),
                    vx: rand(-8, 12),
                    vy: rand(-10, -3),
                    alpha: rand(0.12, 0.32),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.8, 1.8)
                });
            }
            const frontCount = Math.round(9 * scale);
            for (let i = 0; i < frontCount; i++) {
                scene.frontParticles.push({
                    x: rand(0, w),
                    y: rand(0, h),
                    r: rand(5, 13),
                    vx: rand(-10, 14),
                    vy: rand(-12, -4),
                    alpha: rand(0.08, 0.2),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.6, 1.4)
                });
            }
        } else if (mode === 'clear-night') {
            const starCount = Math.round(95 * scale);
            const tints = ['255, 255, 255', '206, 224, 255', '238, 226, 255', '255, 244, 214'];
            for (let i = 0; i < starCount; i++) {
                scene.stars.push({
                    x: rand(0, w),
                    y: rand(0, h * 0.85),
                    r: rand(0.7, 2.0),
                    baseAlpha: rand(0.25, 0.8),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.9, 2.8),
                    tint: tints[Math.floor(Math.random() * tints.length)]
                });
            }
            const frontCount = Math.round(7 * scale);
            for (let i = 0; i < frontCount; i++) {
                scene.frontParticles.push({
                    x: rand(0, w),
                    y: rand(0, h),
                    r: rand(3.5, 8.5),
                    vx: rand(-6, 6),
                    vy: rand(-8, -2),
                    alpha: rand(0.08, 0.2),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.7, 1.6)
                });
            }
            scene.nextShootingStar = rand(4, 10);
        } else if (mode === 'cloudy' || mode === 'fog') {
            const isFog = mode === 'fog';
            const backCount = isFog ? 12 : 10;
            for (let i = 0; i < backCount; i++) {
                scene.cloudsBack.push({
                    x: rand(-w * 0.2, w * 1.2),
                    y: isFog ? rand(h * 0.08, h * 0.92) : rand(-40, h * 0.65),
                    rx: rand(isFog ? 220 : 170, isFog ? 420 : 340),
                    ry: rand(isFog ? 75 : 60, isFog ? 140 : 120),
                    vx: rand(isFog ? 8 : 10, isFog ? 22 : 26) * (i % 3 === 0 ? -0.6 : 1),
                    alpha: isFog ? rand(0.08, 0.16) : rand(0.06, 0.13)
                });
            }
            const frontCount = isFog ? 5 : 3;
            for (let i = 0; i < frontCount; i++) {
                scene.cloudsFront.push({
                    x: rand(-w * 0.2, w * 1.2),
                    y: isFog ? rand(h * 0.12, h * 0.88) : rand(h * 0.05, h * 0.55),
                    rx: rand(180, 340),
                    ry: rand(55, 110),
                    vx: rand(14, 30),
                    alpha: isFog ? rand(0.045, 0.095) : rand(0.03, 0.065)
                });
            }
        } else if (mode === 'drizzle' || mode === 'rain' || mode === 'storm') {
            const isDrizzle = mode === 'drizzle';
            const isStorm = mode === 'storm';
            const baseBack = isStorm ? 135 : (isDrizzle ? 65 : 105);
            const baseFront = isStorm ? 24 : (isDrizzle ? 10 : 18);
            const backCount = Math.round(baseBack * scale);
            const frontCount = Math.round(baseFront * scale);

            for (let i = 0; i < backCount; i++) {
                scene.backParticles.push(createRaindrop(w, h, false, isDrizzle, isStorm));
            }
            for (let i = 0; i < frontCount; i++) {
                scene.frontParticles.push(createRaindrop(w, h, true, isDrizzle, isStorm));
            }
            if (isStorm) {
                for (let i = 0; i < 8; i++) {
                    scene.cloudsBack.push({
                        x: rand(-w * 0.1, w * 1.1),
                        y: rand(-30, h * 0.35),
                        rx: rand(200, 380),
                        ry: rand(65, 120),
                        vx: rand(16, 32),
                        alpha: rand(0.08, 0.16)
                    });
                }
                scene.nextLightning = rand(3.5, 9);
            }
            const dropletCount = isDrizzle ? 4 : 6;
            for (let i = 0; i < dropletCount; i++) {
                scene.droplets.push(createLensDroplet(w, h));
            }
        } else if (mode === 'snow') {
            const backCount = Math.round(92 * scale);
            const frontCount = Math.round(16 * scale);

            for (let i = 0; i < backCount; i++) {
                scene.backParticles.push({
                    x: rand(0, w),
                    y: rand(0, h),
                    r: rand(1.2, 3.4),
                    vy: rand(28, 72),
                    swayAmp: rand(10, 28),
                    swaySpeed: rand(0.7, 1.8),
                    phase: rand(0, Math.PI * 2),
                    alpha: rand(0.35, 0.82)
                });
            }
            for (let i = 0; i < frontCount; i++) {
                scene.frontParticles.push({
                    x: rand(0, w),
                    y: rand(0, h),
                    r: rand(4.5, 9.5),
                    vy: rand(42, 92),
                    swayAmp: rand(16, 38),
                    swaySpeed: rand(0.6, 1.4),
                    phase: rand(0, Math.PI * 2),
                    alpha: rand(0.18, 0.42)
                });
            }
        }
    }

    function createRaindrop(w, h, isFront, isDrizzle, isStorm) {
        const speedBase = isFront ? 760 : 540;
        const speedMult = isDrizzle ? 0.65 : (isStorm ? 1.25 : 1);
        return {
            x: rand(-120, w + 120),
            y: rand(-h, h),
            len: rand(isFront ? 18 : 11, isFront ? 34 : 24) * (isDrizzle ? 0.65 : 1),
            vy: rand(speedBase * 0.8, speedBase * 1.25) * speedMult,
            width: isFront ? rand(1.2, 2.0) : rand(0.7, 1.3),
            alpha: isFront ? rand(0.14, 0.3) : rand(0.18, 0.45)
        };
    }

    function createLensDroplet(w, h) {
        return {
            x: rand(w * 0.05, w * 0.95),
            y: rand(h * 0.08, h * 0.85),
            r: rand(2.2, 4.8),
            life: rand(0, 6),
            maxLife: rand(4.5, 8.5),
            vy: rand(2, 7)
        };
    }

    function spawnLightning() {
        const w = state.width;
        const h = state.height;
        const startX = rand(w * 0.15, w * 0.85);
        const segments = [];

        function buildBranch(x, y, length, angle, depth, width) {
            let cx = x;
            let cy = y;
            const steps = depth === 0 ? Math.floor(rand(9, 14)) : Math.floor(rand(4, 7));
            const stepLen = length / steps;

            for (let i = 0; i < steps; i++) {
                const spread = depth === 0 ? 0.48 : 0.65;
                const nextAngle = angle + rand(-spread, spread);
                const nx = cx + Math.sin(nextAngle) * stepLen;
                const ny = cy + Math.cos(nextAngle) * stepLen;
                segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, width });

                if (depth < 2 && Math.random() < (depth === 0 ? 0.32 : 0.2)) {
                    buildBranch(
                        nx,
                        ny,
                        length * rand(0.32, 0.52),
                        nextAngle + (Math.random() < 0.5 ? -0.5 : 0.5),
                        depth + 1,
                        width * 0.55
                    );
                }
                cx = nx;
                cy = ny;
                if (cy > h * 0.78) break;
            }
        }

        buildBranch(startX, -10, h * rand(0.45, 0.72), rand(-0.18, 0.18), 0, 2.4);

        scene.lightning = {
            segments,
            life: 0,
            duration: 0.36
        };
        scene.flashAlpha = 0.13;
        scene.nextLightning = rand(5.5, 13);
    }

    function drawAmbientGlow(ctx) {
        const w = state.width;
        const h = state.height;
        const mode = state.mode;

        if (mode === 'clear-day') {
            const sunX = w * 0.88;
            const sunY = -h * 0.04;
            const grad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.max(w, h) * 0.65);
            grad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
            grad.addColorStop(0.35, 'rgba(245, 158, 11, 0.09)');
            grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);

            ctx.save();
            ctx.translate(sunX, sunY);
            for (let i = 0; i < 5; i++) {
                const baseAngle = 1.95 + i * 0.22 + Math.sin(state.elapsed * 0.22 + i * 1.4) * 0.04;
                const beamLen = Math.max(w, h) * 1.15;
                const beamSpread = 0.065 + (i % 2) * 0.025;
                const beamGrad = ctx.createLinearGradient(
                    0,
                    0,
                    Math.cos(baseAngle) * beamLen,
                    Math.sin(baseAngle) * beamLen
                );
                const peak = 0.04 + (Math.sin(state.elapsed * 0.55 + i * 2.1) * 0.5 + 0.5) * 0.035;
                beamGrad.addColorStop(0, `rgba(253, 224, 71, ${peak})`);
                beamGrad.addColorStop(0.65, `rgba(251, 191, 36, ${peak * 0.3})`);
                beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');

                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(baseAngle - beamSpread) * beamLen, Math.sin(baseAngle - beamSpread) * beamLen);
                ctx.lineTo(Math.cos(baseAngle + beamSpread) * beamLen, Math.sin(baseAngle + beamSpread) * beamLen);
                ctx.closePath();
                ctx.fillStyle = beamGrad;
                ctx.fill();
            }
            ctx.restore();
        } else if (mode === 'clear-night') {
            const moonX = w * 0.85;
            const moonY = h * 0.1;
            const grad = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, Math.max(w, h) * 0.55);
            grad.addColorStop(0, 'rgba(165, 180, 252, 0.16)');
            grad.addColorStop(0.35, 'rgba(99, 102, 241, 0.07)');
            grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        } else if (mode === 'rain' || mode === 'drizzle' || mode === 'storm') {
            const topColor = mode === 'storm' ? 'rgba(88, 28, 135, 0.14)' : 'rgba(59, 130, 246, 0.11)';
            const grad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
            grad.addColorStop(0, topColor);
            grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h * 0.55);
        } else if (mode === 'snow') {
            const grad = ctx.createLinearGradient(0, 0, 0, h * 0.5);
            grad.addColorStop(0, 'rgba(186, 230, 253, 0.1)');
            grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h * 0.5);
        } else if (mode === 'fog') {
            const grad = ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, 'rgba(203, 213, 225, 0.06)');
            grad.addColorStop(0.5, 'rgba(148, 163, 184, 0.09)');
            grad.addColorStop(1, 'rgba(203, 213, 225, 0.05)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        }
    }

    function drawSoftBlob(ctx, x, y, rx, ry, rgb, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, ry / rx);
        const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.45})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function updateAndDraw(dt) {
        const w = state.width;
        const h = state.height;
        const mode = state.mode;
        state.elapsed += dt;

        backCtx.clearRect(0, 0, w, h);
        frontCtx.clearRect(0, 0, w, h);

        drawAmbientGlow(backCtx);

        if (mode === 'clear-day') {
            scene.backParticles.forEach((p) => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y < -15) { p.y = h + 15; p.x = rand(0, w); }
                if (p.x < -15) p.x = w + 15;
                if (p.x > w + 15) p.x = -15;

                const a = p.alpha * (0.55 + 0.45 * Math.sin(state.elapsed * p.speed + p.phase));
                const grad = backCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
                grad.addColorStop(0, `rgba(254, 240, 138, ${a})`);
                grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                backCtx.fillStyle = grad;
                backCtx.beginPath();
                backCtx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2);
                backCtx.fill();
            });

            scene.frontParticles.forEach((p) => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y < -30) { p.y = h + 30; p.x = rand(0, w); }
                if (p.x < -30) p.x = w + 30;
                if (p.x > w + 30) p.x = -30;

                const a = p.alpha * (0.45 + 0.55 * Math.sin(state.elapsed * p.speed + p.phase));
                const grad = frontCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                grad.addColorStop(0, `rgba(254, 243, 199, ${a})`);
                grad.addColorStop(0.5, `rgba(251, 191, 36, ${a * 0.4})`);
                grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
                frontCtx.fillStyle = grad;
                frontCtx.beginPath();
                frontCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                frontCtx.fill();
            });
        } else if (mode === 'clear-night') {
            scene.stars.forEach((s) => {
                const a = s.baseAlpha * (0.4 + 0.6 * Math.sin(state.elapsed * s.speed + s.phase));
                backCtx.fillStyle = `rgba(${s.tint}, ${a})`;
                backCtx.beginPath();
                backCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                backCtx.fill();
            });

            scene.nextShootingStar -= dt;
            if (scene.nextShootingStar <= 0 && !scene.shootingStar) {
                scene.shootingStar = {
                    x: rand(w * 0.25, w * 0.95),
                    y: rand(h * 0.04, h * 0.35),
                    vx: rand(-520, -340),
                    vy: rand(160, 260),
                    life: 0,
                    maxLife: rand(0.55, 0.9)
                };
                scene.nextShootingStar = rand(7, 15);
            }

            if (scene.shootingStar) {
                const st = scene.shootingStar;
                st.life += dt;
                st.x += st.vx * dt;
                st.y += st.vy * dt;
                const progress = st.life / st.maxLife;
                const alpha = Math.sin(progress * Math.PI) * 0.85;

                const tailX = st.x - st.vx * 0.14;
                const tailY = st.y - st.vy * 0.14;
                const grad = backCtx.createLinearGradient(st.x, st.y, tailX, tailY);
                grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
                grad.addColorStop(0.4, `rgba(165, 180, 252, ${alpha * 0.5})`);
                grad.addColorStop(1, 'rgba(165, 180, 252, 0)');

                backCtx.strokeStyle = grad;
                backCtx.lineWidth = 1.8;
                backCtx.beginPath();
                backCtx.moveTo(st.x, st.y);
                backCtx.lineTo(tailX, tailY);
                backCtx.stroke();

                if (st.life >= st.maxLife) scene.shootingStar = null;
            }

            scene.frontParticles.forEach((p) => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y < -20) { p.y = h + 20; p.x = rand(0, w); }
                if (p.x < -20) p.x = w + 20;
                if (p.x > w + 20) p.x = -20;

                const a = p.alpha * (0.35 + 0.65 * Math.sin(state.elapsed * p.speed + p.phase));
                const grad = frontCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                grad.addColorStop(0, `rgba(199, 210, 254, ${a})`);
                grad.addColorStop(1, 'rgba(129, 140, 248, 0)');
                frontCtx.fillStyle = grad;
                frontCtx.beginPath();
                frontCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                frontCtx.fill();
            });
        } else if (mode === 'cloudy' || mode === 'fog') {
            const rgb = mode === 'fog'
                ? '203, 213, 225'
                : (state.isDay ? '148, 163, 184' : '100, 116, 139');

            scene.cloudsBack.forEach((c) => {
                c.x += c.vx * dt;
                if (c.vx > 0 && c.x - c.rx > w) c.x = -c.rx;
                if (c.vx < 0 && c.x + c.rx < 0) c.x = w + c.rx;
                drawSoftBlob(backCtx, c.x, c.y, c.rx, c.ry, rgb, c.alpha);
            });

            scene.cloudsFront.forEach((c) => {
                c.x += c.vx * dt;
                if (c.x - c.rx > w) c.x = -c.rx;
                drawSoftBlob(frontCtx, c.x, c.y, c.rx, c.ry, rgb, c.alpha);
            });
        } else if (mode === 'drizzle' || mode === 'rain' || mode === 'storm') {
            const windFactor = Math.min(28, Math.max(4, state.windSpeed));
            const slantX = (windFactor * 4.5 + (mode === 'storm' ? 45 : 15));

            if (mode === 'storm') {
                scene.cloudsBack.forEach((c) => {
                    c.x += c.vx * dt;
                    if (c.x - c.rx > w) c.x = -c.rx;
                    drawSoftBlob(backCtx, c.x, c.y, c.rx, c.ry, '71, 85, 105', c.alpha);
                });
            }

            const rainRgb = mode === 'storm' ? '196, 181, 253' : '147, 197, 253';

            const stepRain = (list, ctx, isFront) => {
                ctx.lineCap = 'round';
                list.forEach((r) => {
                    const vx = slantX * (isFront ? 1.2 : 0.85);
                    r.x += vx * dt;
                    r.y += r.vy * dt;

                    if (r.y > h + 20) {
                        if (!isFront && Math.random() < 0.14 && scene.splashes.length < 18) {
                            scene.splashes.push({
                                x: r.x,
                                y: h - rand(2, 16),
                                r: 1,
                                maxR: rand(6, 13),
                                alpha: rand(0.2, 0.38)
                            });
                        }
                        r.y = rand(-80, -10);
                        r.x = rand(-140, w + 140);
                    }
                    if (r.x > w + 150) r.x = -120;

                    const dx = (vx / r.vy) * r.len;
                    const grad = ctx.createLinearGradient(r.x, r.y, r.x - dx, r.y - r.len);
                    grad.addColorStop(0, `rgba(${rainRgb}, ${r.alpha})`);
                    grad.addColorStop(1, `rgba(${rainRgb}, 0)`);

                    ctx.strokeStyle = grad;
                    ctx.lineWidth = r.width;
                    ctx.beginPath();
                    ctx.moveTo(r.x, r.y);
                    ctx.lineTo(r.x - dx, r.y - r.len);
                    ctx.stroke();
                });
            };

            stepRain(scene.backParticles, backCtx, false);
            stepRain(scene.frontParticles, frontCtx, true);

            for (let i = scene.splashes.length - 1; i >= 0; i--) {
                const sp = scene.splashes[i];
                sp.r += 34 * dt;
                const ratio = 1 - sp.r / sp.maxR;
                if (ratio <= 0) {
                    scene.splashes.splice(i, 1);
                    continue;
                }
                backCtx.strokeStyle = `rgba(${rainRgb}, ${sp.alpha * ratio})`;
                backCtx.lineWidth = 1;
                backCtx.beginPath();
                backCtx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.32, 0, 0, Math.PI * 2);
                backCtx.stroke();
            }

            scene.droplets.forEach((d) => {
                d.life += dt;
                d.y += d.vy * dt;
                if (d.life >= d.maxLife) {
                    Object.assign(d, createLensDroplet(w, h));
                    d.life = 0;
                }
                const progress = d.life / d.maxLife;
                const a = Math.sin(progress * Math.PI) * 0.16;
                const grad = frontCtx.createRadialGradient(
                    d.x - d.r * 0.3,
                    d.y - d.r * 0.3,
                    d.r * 0.1,
                    d.x,
                    d.y,
                    d.r
                );
                grad.addColorStop(0, `rgba(224, 242, 254, ${a * 1.4})`);
                grad.addColorStop(0.7, `rgba(147, 197, 253, ${a * 0.5})`);
                grad.addColorStop(1, 'rgba(147, 197, 253, 0)');
                frontCtx.fillStyle = grad;
                frontCtx.beginPath();
                frontCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                frontCtx.fill();
            });

            if (mode === 'storm') {
                scene.nextLightning -= dt;
                if (scene.nextLightning <= 0 && !scene.lightning) {
                    spawnLightning();
                }

                if (scene.lightning) {
                    const bolt = scene.lightning;
                    bolt.life += dt;
                    const t = bolt.life / bolt.duration;
                    if (t >= 1) {
                        scene.lightning = null;
                    } else {
                        const flicker = t < 0.2 ? 1 : (t < 0.35 ? 0.35 : (t < 0.5 ? 0.85 : Math.max(0, 1 - (t - 0.5) * 2)));
                        backCtx.save();
                        backCtx.lineCap = 'round';
                        bolt.segments.forEach((seg) => {
                            backCtx.strokeStyle = `rgba(192, 132, 252, ${0.45 * flicker})`;
                            backCtx.lineWidth = seg.width * 3.2;
                            backCtx.beginPath();
                            backCtx.moveTo(seg.x1, seg.y1);
                            backCtx.lineTo(seg.x2, seg.y2);
                            backCtx.stroke();

                            backCtx.strokeStyle = `rgba(255, 255, 255, ${0.95 * flicker})`;
                            backCtx.lineWidth = seg.width;
                            backCtx.beginPath();
                            backCtx.moveTo(seg.x1, seg.y1);
                            backCtx.lineTo(seg.x2, seg.y2);
                            backCtx.stroke();
                        });
                        backCtx.restore();
                    }
                }

                if (scene.flashAlpha > 0.002) {
                    backCtx.fillStyle = `rgba(216, 180, 254, ${scene.flashAlpha})`;
                    backCtx.fillRect(0, 0, w, h);
                    frontCtx.fillStyle = `rgba(233, 213, 255, ${scene.flashAlpha * 0.55})`;
                    frontCtx.fillRect(0, 0, w, h);
                    scene.flashAlpha = Math.max(0, scene.flashAlpha - dt * 0.42);
                }
            }
        } else if (mode === 'snow') {
            const windDrift = Math.min(35, Math.max(-15, state.windSpeed * 1.4));

            scene.backParticles.forEach((s) => {
                s.y += s.vy * dt;
                s.x += (windDrift + Math.sin(state.elapsed * s.swaySpeed + s.phase) * s.swayAmp) * dt;
                if (s.y > h + 10) { s.y = -10; s.x = rand(-40, w + 40); }
                if (s.x > w + 20) s.x = -20;
                if (s.x < -20) s.x = w + 20;

                backCtx.fillStyle = `rgba(226, 242, 255, ${s.alpha})`;
                backCtx.beginPath();
                backCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                backCtx.fill();
            });

            scene.frontParticles.forEach((s) => {
                s.y += s.vy * dt;
                s.x += (windDrift * 1.3 + Math.sin(state.elapsed * s.swaySpeed + s.phase) * s.swayAmp) * dt;
                if (s.y > h + 24) { s.y = -24; s.x = rand(-40, w + 40); }
                if (s.x > w + 30) s.x = -30;
                if (s.x < -30) s.x = w + 30;

                const grad = frontCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
                grad.addColorStop(0, `rgba(240, 249, 255, ${s.alpha})`);
                grad.addColorStop(0.55, `rgba(186, 230, 253, ${s.alpha * 0.5})`);
                grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
                frontCtx.fillStyle = grad;
                frontCtx.beginPath();
                frontCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                frontCtx.fill();
            });
        }
    }

    function loop(timestamp) {
        if (!state.enabled || document.hidden) {
            state.rafId = null;
            return;
        }
        if (!state.lastTime) state.lastTime = timestamp;
        const dt = Math.min(0.05, Math.max(0.001, (timestamp - state.lastTime) / 1000));
        state.lastTime = timestamp;

        updateAndDraw(dt);
        state.rafId = requestAnimationFrame(loop);
    }

    function startAnimation() {
        ensureCanvases();
        if (state.stopTimeout) {
            clearTimeout(state.stopTimeout);
            state.stopTimeout = null;
        }
        document.body.classList.add('weather-fx-active');
        if (!state.rafId && !document.hidden) {
            state.lastTime = 0;
            state.rafId = requestAnimationFrame(loop);
        }
    }

    function stopAnimation() {
        document.body.classList.remove('weather-fx-active');
        if (state.stopTimeout) clearTimeout(state.stopTimeout);
        state.stopTimeout = setTimeout(() => {
            if (!state.enabled && state.rafId) {
                cancelAnimationFrame(state.rafId);
                state.rafId = null;
                if (backCtx && frontCtx) {
                    backCtx.clearRect(0, 0, state.width, state.height);
                    frontCtx.clearRect(0, 0, state.width, state.height);
                }
            }
        }, 560);
    }

    function applyWeatherPayload(payload) {
        const mapped = mapWeatherCode(payload.code, payload.isDay === 1);
        state.liveMode = mapped.mode;
        state.temp = Math.round(payload.temp);
        state.isDay = payload.isDay === 1;
        state.windSpeed = typeof payload.windSpeed === 'number' ? payload.windSpeed : 6;

        if (!state.previewMode) {
            const changed = state.mode !== mapped.mode || state.intensity !== mapped.intensity;
            state.mode = mapped.mode;
            state.label = mapped.label;
            state.intensity = mapped.intensity;
            if (changed) rebuildScene();
        }
        updateToggleUI();
    }

    function loadCachedWeather() {
        try {
            const raw = localStorage.getItem(STORAGE_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed.timestamp !== 'number') return null;
            return parsed;
        } catch {
            return null;
        }
    }

    async function fetchLiveWeather(force) {
        const cached = loadCachedWeather();
        if (cached) {
            applyWeatherPayload(cached);
            if (!force && Date.now() - cached.timestamp < CACHE_TTL_MS) {
                return;
            }
        }

        try {
            const res = await fetch(WEATHER_API_URL);
            if (!res.ok) return;
            const data = await res.json();
            if (!data || !data.current) return;

            const payload = {
                timestamp: Date.now(),
                temp: data.current.temperature_2m,
                code: data.current.weather_code,
                isDay: data.current.is_day,
                windSpeed: data.current.wind_speed_10m
            };
            localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(payload));
            applyWeatherPayload(payload);
        } catch {
            updateToggleUI();
        }
    }

    function renderToggleControls() {
        const slots = document.querySelectorAll('[data-weather-fx-toggle]');
        slots.forEach((slot) => {
            if (slot.dataset.wfxBound === 'true') return;
            slot.dataset.wfxBound = 'true';
            slot.innerHTML = `
                <button type="button" class="weather-fx-toggle" aria-pressed="${state.enabled}" aria-label="Перемкнути погодний фон">
                    <span class="wfx-icon-wrap"><i class="bx bx-cloud wfx-icon"></i></span>
                    <span class="wfx-text">
                        <span class="wfx-label">Погодний фон</span>
                        <span class="wfx-status">...</span>
                    </span>
                    <span class="wfx-switch" aria-hidden="true">
                        <span class="wfx-thumb"></span>
                    </span>
                </button>
                <div class="wfx-tooltip" role="tooltip">
                    <div class="wfx-tooltip-title">
                        <span>Живий погодний фон</span>
                        <span class="wfx-tooltip-pill">Увімкнено</span>
                    </div>
                    <div class="wfx-tooltip-meta"></div>
                </div>
            `;

            const btn = slot.querySelector('.weather-fx-toggle');
            btn.addEventListener('click', () => {
                setEnabled(!state.enabled);
            });
        });

        updateToggleUI();
    }

    function updateToggleUI() {
        const meta = MODE_META[state.mode] || MODE_META.cloudy;
        const statusText = state.enabled ? (state.label || meta.label) : 'Вимкнено';
        const tempPart = state.temp !== null ? `, ${state.temp > 0 ? '+' : ''}${state.temp}°C` : '';
        const previewTag = state.previewMode ? ' (прев\'ю)' : '';

        document.querySelectorAll('[data-weather-fx-toggle]').forEach((slot) => {
            const btn = slot.querySelector('.weather-fx-toggle');
            const icon = slot.querySelector('.wfx-icon');
            const status = slot.querySelector('.wfx-status');
            const pill = slot.querySelector('.wfx-tooltip-pill');
            const tooltipMeta = slot.querySelector('.wfx-tooltip-meta');

            if (!btn) return;
            btn.style.setProperty('--wfx-accent', meta.accent);
            btn.classList.toggle('is-on', state.enabled);
            btn.setAttribute('aria-pressed', String(state.enabled));

            if (icon) icon.className = `bx ${meta.icon} wfx-icon`;
            if (status) status.textContent = statusText;

            if (pill) {
                pill.style.setProperty('--wfx-accent', meta.accent);
                pill.classList.toggle('is-on', state.enabled);
                pill.textContent = state.enabled ? 'Увімкнено' : 'Вимкнено';
            }

            if (tooltipMeta) {
                tooltipMeta.textContent = `Вінниця: ${state.label || meta.label}${tempPart}${previewTag}. Відображає живі ефекти погоди на фоні сторінки.`;
            }
        });
    }

    function setEnabled(nextState) {
        state.enabled = Boolean(nextState);
        localStorage.setItem(STORAGE_ENABLED_KEY, String(state.enabled));
        updateToggleUI();
        if (state.enabled) {
            startAnimation();
        } else {
            stopAnimation();
        }
    }

    function preview(mode) {
        if (mode === 'live' || !mode) {
            state.previewMode = null;
            const cached = loadCachedWeather();
            if (cached) {
                applyWeatherPayload(cached);
            } else {
                state.mode = state.liveMode;
                state.label = (MODE_META[state.mode] || MODE_META.cloudy).label;
                state.intensity = 1;
                rebuildScene();
                updateToggleUI();
            }
            return;
        }
        if (!MODE_META[mode]) return;
        state.previewMode = mode;
        state.mode = mode;
        state.label = MODE_META[mode].label;
        state.intensity = mode === 'storm' ? 1.2 : 1;
        state.isDay = mode !== 'clear-night';
        rebuildScene();
        if (!state.enabled) setEnabled(true);
        else updateToggleUI();
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resizeCanvases, 140);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && state.enabled && !state.rafId) {
            state.lastTime = 0;
            state.rafId = requestAnimationFrame(loop);
        }
    });

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_ENABLED_KEY) {
            const externalState = e.newValue === 'true';
            if (externalState !== state.enabled) {
                state.enabled = externalState;
                updateToggleUI();
                if (state.enabled) startAnimation();
                else stopAnimation();
            }
        } else if (e.key === STORAGE_CACHE_KEY && e.newValue) {
            try {
                applyWeatherPayload(JSON.parse(e.newValue));
            } catch {}
        }
    });

    function init() {
        ensureCanvases();
        renderToggleControls();
        fetchLiveWeather(false);
        setInterval(() => fetchLiveWeather(true), 30 * 60 * 1000);
        if (state.enabled) {
            startAnimation();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.WeatherFX = {
        setEnabled,
        toggle: () => setEnabled(!state.enabled),
        preview,
        getState: () => ({
            enabled: state.enabled,
            mode: state.mode,
            temp: state.temp,
            previewMode: state.previewMode
        })
    };
})();