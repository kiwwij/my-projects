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

    const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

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
        dpr: Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 2),
        rafId: null,
        lastTime: 0,
        elapsed: 0,
        stopTimeout: null,
        switchTimeout: null,
        sceneBuilt: false,
        reducedMotion: Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    };

    let backCanvas = null;
    let frontCanvas = null;
    let backCtx = null;
    let frontCtx = null;
    let scene = createEmptyScene();
    const spriteCache = new Map();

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

    function wrapValue(val, min, max) {
        const span = max - min;
        if (span <= 0) return min;
        return min + ((((val - min) % span) + span) % span);
    }

    function getRadialSprite(key, size, stops) {
        if (spriteCache.has(key)) return spriteCache.get(key);
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        const half = size * 0.5;
        const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
        stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        spriteCache.set(key, c);
        return c;
    }

    function getCloudSprite(rgb) {
        return getRadialSprite(`blob-${rgb}`, 128, [
            [0, `rgba(${rgb}, 1)`],
            [0.45, `rgba(${rgb}, 0.55)`],
            [0.75, `rgba(${rgb}, 0.16)`],
            [1, `rgba(${rgb}, 0)`]
        ]);
    }

    function getDropletSprite() {
        const key = 'lens-droplet';
        if (spriteCache.has(key)) return spriteCache.get(key);
        const size = 48;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        const half = size * 0.5;
        const grad = ctx.createRadialGradient(half * 0.72, half * 0.72, size * 0.04, half, half, half);
        grad.addColorStop(0, 'rgba(224, 242, 254, 1)');
        grad.addColorStop(0.62, 'rgba(147, 197, 253, 0.45)');
        grad.addColorStop(1, 'rgba(147, 197, 253, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(half, half, half, 0, Math.PI * 2);
        ctx.fill();
        spriteCache.set(key, c);
        return c;
    }

    function measureCanvasDimensions() {
        if (!backCanvas) {
            return {
                width: window.innerWidth,
                height: window.innerHeight
            };
        }
        const rect = backCanvas.getBoundingClientRect();
        return {
            width: Math.max(1, Math.round(rect.width || window.innerWidth)),
            height: Math.max(1, Math.round(rect.height || window.innerHeight))
        };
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

        backCtx = backCanvas.getContext('2d', { alpha: true });
        frontCtx = frontCanvas.getContext('2d', { alpha: true });

        const dims = measureCanvasDimensions();
        applyCanvasSize(dims.width, dims.height, true);
    }

    function applyCanvasSize(newWidth, newHeight, isInitial) {
        if (!backCanvas || !frontCanvas) return;

        const oldWidth = state.width;
        const oldHeight = state.height;
        const nextDpr = Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 2);

        const targetWidth = Math.max(1, newWidth);
        const targetHeight = Math.max(1, newHeight);

        state.width = targetWidth;
        state.height = targetHeight;
        state.dpr = nextDpr;

        const pixelW = Math.floor(targetWidth * nextDpr);
        const pixelH = Math.floor(targetHeight * nextDpr);

        [backCanvas, frontCanvas].forEach((canvas) => {
            if (canvas.width !== pixelW || canvas.height !== pixelH) {
                canvas.width = pixelW;
                canvas.height = pixelH;
            }
        });

        backCtx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
        frontCtx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);

        if (isInitial || !state.sceneBuilt) {
            rebuildScene();
        } else {
            adaptSceneToSize(oldWidth, oldHeight, targetWidth, targetHeight);
        }

        if (state.enabled) {
            updateAndDraw(0);
        }
    }

    function handleViewportResize() {
        if (!backCanvas || !frontCanvas) return;
        const dims = measureCanvasDimensions();
        const widthChanged = Math.abs(dims.width - state.width) > 2;
        const heightGrew = dims.height > state.height + 2;
        const heightChangedSignificantly = Math.abs(dims.height - state.height) > 220;

        if (!widthChanged && !heightGrew && !heightChangedSignificantly) {
            return;
        }

        const nextHeight = widthChanged ? dims.height : Math.max(state.height, dims.height);
        applyCanvasSize(dims.width, nextHeight, false);
    }

    function adaptSceneToSize(oldW, oldH, newW, newH) {
        const sx = oldW > 0 ? newW / oldW : 1;
        const sy = oldH > 0 ? newH / oldH : 1;

        const scalePointList = (list) => {
            list.forEach((p) => {
                if (typeof p.x === 'number') p.x *= sx;
                if (typeof p.bx === 'number') p.bx *= sx;
                if (typeof p.y === 'number') p.y *= sy;
                if (typeof p.baseY === 'number') p.baseY *= sy;
            });
        };

        scalePointList(scene.backParticles);
        scalePointList(scene.frontParticles);
        scalePointList(scene.stars);
        scalePointList(scene.cloudsBack);
        scalePointList(scene.cloudsFront);
        scalePointList(scene.droplets);
        scalePointList(scene.splashes);
    }

    function getDensityScale() {
        const areaFactor = Math.min(1.25, Math.max(0.55, (state.width * state.height) / (1280 * 800)));
        return (state.reducedMotion ? 0.5 : 1) * areaFactor * state.intensity;
    }

    function rebuildScene() {
        scene = createEmptyScene();
        state.sceneBuilt = true;
        const w = state.width;
        const h = state.height;
        const scale = getDensityScale();
        const mode = state.mode;

        if (mode === 'clear-day') {
            const backCount = Math.round(28 * scale);
            for (let i = 0; i < backCount; i++) {
                const r = rand(1.4, 3.8);
                const pad = r * 2.2 + 12;
                scene.backParticles.push({
                    x: rand(-pad, w + pad),
                    y: rand(-pad, h + pad),
                    r,
                    pad,
                    vx: rand(-8, 12),
                    vy: rand(-10, -3),
                    alpha: rand(0.12, 0.32),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.75, 1.65)
                });
            }
            const frontCount = Math.round(9 * scale);
            for (let i = 0; i < frontCount; i++) {
                const r = rand(5, 13);
                const pad = r + 20;
                scene.frontParticles.push({
                    x: rand(-pad, w + pad),
                    y: rand(-pad, h + pad),
                    r,
                    pad,
                    vx: rand(-10, 14),
                    vy: rand(-12, -4),
                    alpha: rand(0.08, 0.2),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.55, 1.3)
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
                    speed: rand(0.9, 2.6),
                    tint: tints[Math.floor(Math.random() * tints.length)]
                });
            }
            const frontCount = Math.round(7 * scale);
            for (let i = 0; i < frontCount; i++) {
                const r = rand(3.5, 8.5);
                const pad = r + 18;
                scene.frontParticles.push({
                    x: rand(-pad, w + pad),
                    y: rand(-pad, h + pad),
                    r,
                    pad,
                    vx: rand(-6, 6),
                    vy: rand(-8, -2),
                    alpha: rand(0.08, 0.2),
                    phase: rand(0, Math.PI * 2),
                    speed: rand(0.65, 1.5)
                });
            }
            scene.nextShootingStar = rand(4, 10);
        } else if (mode === 'cloudy' || mode === 'fog') {
            const isFog = mode === 'fog';
            const backCount = isFog ? 12 : 10;
            for (let i = 0; i < backCount; i++) {
                const rx = rand(isFog ? 220 : 170, isFog ? 420 : 340);
                const pad = rx * 1.15;
                const baseY = isFog ? rand(h * 0.08, h * 0.92) : rand(-20, h * 0.65);
                scene.cloudsBack.push({
                    x: -pad + ((i + Math.random() * 0.85) / backCount) * (w + pad * 2),
                    baseY,
                    y: baseY,
                    rx,
                    ry: rand(isFog ? 75 : 60, isFog ? 140 : 120),
                    vx: rand(isFog ? 7 : 9, isFog ? 20 : 24) * (i % 3 === 0 ? -0.6 : 1),
                    alpha: isFog ? rand(0.08, 0.16) : rand(0.06, 0.13),
                    phase: rand(0, Math.PI * 2),
                    bobAmp: rand(6, 16),
                    bobSpeed: rand(0.18, 0.4),
                    pulseSpeed: rand(0.2, 0.45)
                });
            }
            const frontCount = isFog ? 5 : 3;
            for (let i = 0; i < frontCount; i++) {
                const rx = rand(180, 340);
                const pad = rx * 1.15;
                const baseY = isFog ? rand(h * 0.12, h * 0.88) : rand(h * 0.05, h * 0.55);
                scene.cloudsFront.push({
                    x: -pad + ((i + Math.random() * 0.85) / frontCount) * (w + pad * 2),
                    baseY,
                    y: baseY,
                    rx,
                    ry: rand(55, 110),
                    vx: rand(12, 26),
                    alpha: isFog ? rand(0.045, 0.095) : rand(0.03, 0.065),
                    phase: rand(0, Math.PI * 2),
                    bobAmp: rand(5, 14),
                    bobSpeed: rand(0.2, 0.45),
                    pulseSpeed: rand(0.22, 0.5)
                });
            }
        } else if (mode === 'drizzle' || mode === 'rain' || mode === 'storm') {
            const isDrizzle = mode === 'drizzle';
            const isStorm = mode === 'storm';
            const baseBack = isStorm ? 130 : (isDrizzle ? 62 : 100);
            const baseFront = isStorm ? 22 : (isDrizzle ? 10 : 16);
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
                    const rx = rand(200, 380);
                    const pad = rx * 1.15;
                    const baseY = rand(-20, h * 0.35);
                    scene.cloudsBack.push({
                        x: -pad + ((i + Math.random() * 0.85) / 8) * (w + pad * 2),
                        baseY,
                        y: baseY,
                        rx,
                        ry: rand(65, 120),
                        vx: rand(14, 28),
                        alpha: rand(0.08, 0.16),
                        phase: rand(0, Math.PI * 2),
                        bobAmp: rand(5, 12),
                        bobSpeed: rand(0.25, 0.5),
                        pulseSpeed: rand(0.25, 0.55)
                    });
                }
                scene.nextLightning = rand(3.5, 9);
            }
            const dropletCount = isDrizzle ? 4 : 6;
            for (let i = 0; i < dropletCount; i++) {
                scene.droplets.push(createLensDroplet(w, h, true));
            }
        } else if (mode === 'snow') {
            const backCount = Math.round(90 * scale);
            const frontCount = Math.round(16 * scale);

            for (let i = 0; i < backCount; i++) {
                const r = rand(1.2, 3.4);
                const swayAmp = rand(10, 26);
                const padX = swayAmp + r * 2 + 28;
                const padY = r * 2 + 24;
                const bx = rand(-padX, w + padX);
                scene.backParticles.push({
                    bx,
                    x: bx,
                    y: rand(-padY, h + padY),
                    r,
                    padX,
                    padY,
                    vy: rand(28, 70),
                    swayAmp,
                    swaySpeed: rand(0.7, 1.7),
                    phase: rand(0, Math.PI * 2),
                    alpha: rand(0.35, 0.82)
                });
            }
            for (let i = 0; i < frontCount; i++) {
                const r = rand(4.5, 9.5);
                const swayAmp = rand(16, 34);
                const padX = swayAmp + r * 2 + 34;
                const padY = r * 2 + 28;
                const bx = rand(-padX, w + padX);
                scene.frontParticles.push({
                    bx,
                    x: bx,
                    y: rand(-padY, h + padY),
                    r,
                    padX,
                    padY,
                    vy: rand(42, 88),
                    swayAmp,
                    swaySpeed: rand(0.6, 1.35),
                    phase: rand(0, Math.PI * 2),
                    alpha: rand(0.18, 0.42)
                });
            }
        }
    }

    function createRaindrop(w, h, isFront, isDrizzle, isStorm) {
        const speedBase = isFront ? 760 : 540;
        const speedMult = isDrizzle ? 0.65 : (isStorm ? 1.25 : 1);
        const len = rand(isFront ? 18 : 11, isFront ? 34 : 24) * (isDrizzle ? 0.65 : 1);
        const padX = 180;
        const top = -len - 20;
        const bottom = h + len + 20;
        const bucket = Math.floor(Math.random() * 3);
        return {
            x: rand(-padX, w + padX),
            y: rand(top, bottom),
            len,
            vy: rand(speedBase * 0.82, speedBase * 1.22) * speedMult,
            bucket
        };
    }

    function createLensDroplet(w, h, initial) {
        const maxLife = rand(5.0, 9.0);
        return {
            x: rand(w * 0.06, w * 0.94),
            y: rand(h * 0.08, h * 0.84),
            r: rand(2.4, 4.8),
            life: initial ? rand(0, maxLife) : 0,
            delay: initial ? 0 : rand(0.4, 2.2),
            maxLife,
            vy: rand(2, 6.5)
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

    function drawCloudsLayer(ctx, clouds, rgb, dt, w) {
        if (!clouds.length) return;
        const sprite = getCloudSprite(rgb);
        for (let i = 0; i < clouds.length; i++) {
            const c = clouds[i];
            const pad = c.rx * 1.15;
            c.x = wrapValue(c.x + c.vx * dt, -pad, w + pad);
            c.y = c.baseY + Math.sin(state.elapsed * c.bobSpeed + c.phase) * c.bobAmp;
            const alpha = c.alpha * (0.86 + 0.14 * Math.sin(state.elapsed * c.pulseSpeed + c.phase));
            ctx.globalAlpha = alpha;
            ctx.drawImage(sprite, c.x - c.rx, c.y - c.ry, c.rx * 2, c.ry * 2);
        }
        ctx.globalAlpha = 1;
    }

    function updateAndDraw(dt) {
        const w = state.width;
        const h = state.height;
        const visibleH = Math.min(h, window.innerHeight || h);
        const mode = state.mode;
        state.elapsed += dt;

        backCtx.clearRect(0, 0, w, h);
        frontCtx.clearRect(0, 0, w, h);

        drawAmbientGlow(backCtx);

        if (mode === 'clear-day') {
            const backSprite = getRadialSprite('sun-back', 32, [
                [0, 'rgba(254, 240, 138, 1)'],
                [1, 'rgba(251, 191, 36, 0)']
            ]);
            const frontSprite = getRadialSprite('sun-front', 48, [
                [0, 'rgba(254, 243, 199, 1)'],
                [0.5, 'rgba(251, 191, 36, 0.4)'],
                [1, 'rgba(251, 191, 36, 0)']
            ]);

            scene.backParticles.forEach((p) => {
                p.x = wrapValue(p.x + p.vx * dt, -p.pad, w + p.pad);
                p.y = wrapValue(p.y + p.vy * dt, -p.pad, h + p.pad);
                const a = p.alpha * (0.55 + 0.45 * Math.sin(state.elapsed * p.speed + p.phase));
                const d = p.r * 4;
                backCtx.globalAlpha = a;
                backCtx.drawImage(backSprite, p.x - d * 0.5, p.y - d * 0.5, d, d);
            });
            backCtx.globalAlpha = 1;

            scene.frontParticles.forEach((p) => {
                p.x = wrapValue(p.x + p.vx * dt, -p.pad, w + p.pad);
                p.y = wrapValue(p.y + p.vy * dt, -p.pad, h + p.pad);
                const a = p.alpha * (0.45 + 0.55 * Math.sin(state.elapsed * p.speed + p.phase));
                const d = p.r * 2;
                frontCtx.globalAlpha = a;
                frontCtx.drawImage(frontSprite, p.x - p.r, p.y - p.r, d, d);
            });
            frontCtx.globalAlpha = 1;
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
                if (st.life >= st.maxLife) {
                    scene.shootingStar = null;
                } else {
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
                }
            }

            const nightSprite = getRadialSprite('night-front', 40, [
                [0, 'rgba(199, 210, 254, 1)'],
                [1, 'rgba(129, 140, 248, 0)']
            ]);
            scene.frontParticles.forEach((p) => {
                p.x = wrapValue(p.x + p.vx * dt, -p.pad, w + p.pad);
                p.y = wrapValue(p.y + p.vy * dt, -p.pad, h + p.pad);
                const a = p.alpha * (0.35 + 0.65 * Math.sin(state.elapsed * p.speed + p.phase));
                const d = p.r * 2;
                frontCtx.globalAlpha = a;
                frontCtx.drawImage(nightSprite, p.x - p.r, p.y - p.r, d, d);
            });
            frontCtx.globalAlpha = 1;
        } else if (mode === 'cloudy' || mode === 'fog') {
            const rgb = mode === 'fog'
                ? '203, 213, 225'
                : (state.isDay ? '148, 163, 184' : '100, 116, 139');

            drawCloudsLayer(backCtx, scene.cloudsBack, rgb, dt, w);
            drawCloudsLayer(frontCtx, scene.cloudsFront, rgb, dt, w);
        } else if (mode === 'drizzle' || mode === 'rain' || mode === 'storm') {
            const windFactor = Math.min(28, Math.max(4, state.windSpeed));
            const slantX = windFactor * 4.5 + (mode === 'storm' ? 45 : 15);
            const padX = 180;

            if (mode === 'storm') {
                drawCloudsLayer(backCtx, scene.cloudsBack, '71, 85, 105', dt, w);
            }

            const rainRgb = mode === 'storm' ? '196, 181, 253' : '147, 197, 253';

            const stepRain = (list, ctx, isFront) => {
                if (!list.length) return;
                const vx = slantX * (isFront ? 1.2 : 0.85);
                const bucketAlphas = isFront ? [0.15, 0.22, 0.3] : [0.19, 0.31, 0.44];
                const bucketWidths = isFront ? [1.2, 1.55, 1.95] : [0.75, 1.0, 1.25];
                const buckets = [[], [], []];

                for (let i = 0; i < list.length; i++) {
                    const r = list[i];
                    const prevY = r.y;
                    r.x += vx * dt;
                    r.y += r.vy * dt;

                    if (
                        !isFront &&
                        dt > 0 &&
                        prevY <= visibleH &&
                        r.y > visibleH &&
                        Math.random() < 0.14 &&
                        scene.splashes.length < 18
                    ) {
                        scene.splashes.push({
                            x: r.x,
                            y: visibleH - rand(3, 14),
                            r: 1,
                            maxR: rand(6, 13),
                            alpha: rand(0.2, 0.36)
                        });
                    }

                    const top = -r.len - 20;
                    const bottom = h + r.len + 20;
                    if (r.y > bottom) {
                        r.y = top + ((r.y - bottom) % (bottom - top));
                        r.x = wrapValue(r.x + rand(-w * 0.45, w * 0.45), -padX, w + padX);
                    }
                    r.x = wrapValue(r.x, -padX, w + padX);

                    buckets[r.bucket].push(r);
                }

                ctx.lineCap = 'round';
                for (let b = 0; b < 3; b++) {
                    const group = buckets[b];
                    if (!group.length) continue;
                    const baseAlpha = bucketAlphas[b];
                    const baseWidth = bucketWidths[b];

                    ctx.beginPath();
                    for (let i = 0; i < group.length; i++) {
                        const r = group[i];
                        const dx = (vx / r.vy) * r.len;
                        ctx.moveTo(r.x - dx, r.y - r.len);
                        ctx.lineTo(r.x - dx * 0.55, r.y - r.len * 0.55);
                    }
                    ctx.strokeStyle = `rgba(${rainRgb}, ${baseAlpha * 0.25})`;
                    ctx.lineWidth = baseWidth * 0.72;
                    ctx.stroke();

                    ctx.beginPath();
                    for (let i = 0; i < group.length; i++) {
                        const r = group[i];
                        const dx = (vx / r.vy) * r.len;
                        ctx.moveTo(r.x - dx * 0.55, r.y - r.len * 0.55);
                        ctx.lineTo(r.x - dx * 0.22, r.y - r.len * 0.22);
                    }
                    ctx.strokeStyle = `rgba(${rainRgb}, ${baseAlpha * 0.62})`;
                    ctx.lineWidth = baseWidth * 0.88;
                    ctx.stroke();

                    ctx.beginPath();
                    for (let i = 0; i < group.length; i++) {
                        const r = group[i];
                        const dx = (vx / r.vy) * r.len;
                        ctx.moveTo(r.x - dx * 0.22, r.y - r.len * 0.22);
                        ctx.lineTo(r.x, r.y);
                    }
                    ctx.strokeStyle = `rgba(${rainRgb}, ${baseAlpha})`;
                    ctx.lineWidth = baseWidth;
                    ctx.stroke();
                }
            };

            stepRain(scene.backParticles, backCtx, false);
            stepRain(scene.frontParticles, frontCtx, true);

            for (let i = scene.splashes.length - 1; i >= 0; i--) {
                const sp = scene.splashes[i];
                sp.r += 34 * dt;
                const progress = sp.r / sp.maxR;
                if (progress >= 1) {
                    scene.splashes.splice(i, 1);
                    continue;
                }
                const fade = Math.sin((1 - progress) * Math.PI * 0.5);
                backCtx.strokeStyle = `rgba(${rainRgb}, ${sp.alpha * fade})`;
                backCtx.lineWidth = 1;
                backCtx.beginPath();
                backCtx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.32, 0, 0, Math.PI * 2);
                backCtx.stroke();
            }

            const dropletSprite = getDropletSprite();
            scene.droplets.forEach((d) => {
                if (d.delay > 0) {
                    d.delay -= dt;
                    return;
                }
                d.life += dt;
                if (d.life >= d.maxLife) {
                    Object.assign(d, createLensDroplet(w, h, false));
                    return;
                }
                d.y += d.vy * dt;
                const progress = d.life / d.maxLife;
                const a = Math.sin(progress * Math.PI) * 0.2;
                const size = d.r * 2;
                frontCtx.globalAlpha = a;
                frontCtx.drawImage(dropletSprite, d.x - d.r, d.y - d.r, size, size);
            });
            frontCtx.globalAlpha = 1;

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
                        const flicker = t < 0.2
                            ? 1
                            : (t < 0.35 ? 0.35 : (t < 0.5 ? 0.85 : Math.max(0, 1 - (t - 0.5) * 2)));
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
                    scene.flashAlpha *= Math.exp(-dt * 4.5);
                } else {
                    scene.flashAlpha = 0;
                }
            }
        } else if (mode === 'snow') {
            const windDrift = Math.min(35, Math.max(-15, state.windSpeed * 1.4));

            scene.backParticles.forEach((s) => {
                s.y += s.vy * dt;
                s.bx = wrapValue(s.bx + windDrift * dt, -s.padX, w + s.padX);

                if (s.y > h + s.padY) {
                    s.y = -s.padY + ((s.y - (h + s.padY)) % (h + s.padY * 2));
                    s.bx = wrapValue(s.bx + rand(-w * 0.35, w * 0.35), -s.padX, w + s.padX);
                }

                s.x = s.bx + Math.sin(state.elapsed * s.swaySpeed + s.phase) * s.swayAmp;

                backCtx.fillStyle = `rgba(226, 242, 255, ${s.alpha})`;
                backCtx.beginPath();
                backCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                backCtx.fill();
            });

            const snowFrontSprite = getRadialSprite('snow-front', 48, [
                [0, 'rgba(240, 249, 255, 1)'],
                [0.55, 'rgba(186, 230, 253, 0.5)'],
                [1, 'rgba(186, 230, 253, 0)']
            ]);

            scene.frontParticles.forEach((s) => {
                s.y += s.vy * dt;
                s.bx = wrapValue(s.bx + windDrift * 1.3 * dt, -s.padX, w + s.padX);

                if (s.y > h + s.padY) {
                    s.y = -s.padY + ((s.y - (h + s.padY)) % (h + s.padY * 2));
                    s.bx = wrapValue(s.bx + rand(-w * 0.35, w * 0.35), -s.padX, w + s.padX);
                }

                s.x = s.bx + Math.sin(state.elapsed * s.swaySpeed + s.phase) * s.swayAmp;

                const d = s.r * 2;
                frontCtx.globalAlpha = s.alpha;
                frontCtx.drawImage(snowFrontSprite, s.x - s.r, s.y - s.r, d, d);
            });
            frontCtx.globalAlpha = 1;
        }
    }

    function loop(timestamp) {
        if (!state.enabled || document.hidden) {
            state.rafId = null;
            return;
        }
        if (!state.lastTime) state.lastTime = timestamp;
        const dt = Math.min(0.033, Math.max(0.001, (timestamp - state.lastTime) / 1000));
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
        if (!state.sceneBuilt) {
            rebuildScene();
        }
        updateAndDraw(0);
        requestAnimationFrame(() => {
            if (state.enabled) {
                document.body.classList.add('weather-fx-active');
            }
        });
        if (!state.rafId && !document.hidden) {
            state.lastTime = 0;
            state.rafId = requestAnimationFrame(loop);
        }
    }

    function stopAnimation() {
        document.body.classList.remove('weather-fx-active', 'weather-fx-switching');
        if (state.switchTimeout) {
            clearTimeout(state.switchTimeout);
            state.switchTimeout = null;
        }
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

    function transitionSceneSmoothly(applyNextState) {
        if (!state.enabled || !state.sceneBuilt) {
            applyNextState();
            rebuildScene();
            if (state.enabled) updateAndDraw(0);
            return;
        }

        if (state.switchTimeout) {
            clearTimeout(state.switchTimeout);
            state.switchTimeout = null;
        }

        document.body.classList.add('weather-fx-switching');
        state.switchTimeout = setTimeout(() => {
            state.switchTimeout = null;
            applyNextState();
            rebuildScene();
            updateAndDraw(0);
            requestAnimationFrame(() => {
                document.body.classList.remove('weather-fx-switching');
            });
        }, 360);
    }

    function applyWeatherPayload(payload, allowTransition) {
        const mapped = mapWeatherCode(payload.code, payload.isDay === 1);
        state.liveMode = mapped.mode;
        state.temp = Math.round(payload.temp);
        state.isDay = payload.isDay === 1;
        state.windSpeed = typeof payload.windSpeed === 'number' ? payload.windSpeed : 6;

        if (!state.previewMode) {
            const modeChanged = state.mode !== mapped.mode;
            const intensityShifted = Math.abs(state.intensity - mapped.intensity) > 0.2;

            if (modeChanged && allowTransition) {
                transitionSceneSmoothly(() => {
                    state.mode = mapped.mode;
                    state.label = mapped.label;
                    state.intensity = mapped.intensity;
                });
            } else {
                state.mode = mapped.mode;
                state.label = mapped.label;
                state.intensity = mapped.intensity;
                if ((modeChanged || intensityShifted) && state.sceneBuilt) {
                    if (allowTransition) {
                        transitionSceneSmoothly(() => {});
                    } else {
                        rebuildScene();
                    }
                }
            }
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
        if (cached && !force && Date.now() - cached.timestamp < CACHE_TTL_MS) {
            return;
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
            applyWeatherPayload(payload, true);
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
                applyWeatherPayload(cached, true);
            } else {
                transitionSceneSmoothly(() => {
                    state.mode = state.liveMode;
                    state.label = (MODE_META[state.mode] || MODE_META.cloudy).label;
                    state.intensity = 1;
                });
                updateToggleUI();
            }
            return;
        }
        if (!MODE_META[mode]) return;
        const applyPreview = () => {
            state.previewMode = mode;
            state.mode = mode;
            state.label = MODE_META[mode].label;
            state.intensity = mode === 'storm' ? 1.2 : 1;
            state.isDay = mode !== 'clear-night';
        };
        if (!state.enabled) {
            applyPreview();
            rebuildScene();
            setEnabled(true);
        } else {
            transitionSceneSmoothly(() => {
                applyPreview();
                updateToggleUI();
            });
        }
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(handleViewportResize, 160);
    });

    window.addEventListener('orientationchange', () => {
        setTimeout(() => {
            const dims = measureCanvasDimensions();
            applyCanvasSize(dims.width, dims.height, false);
        }, 250);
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
                applyWeatherPayload(JSON.parse(e.newValue), true);
            } catch {}
        }
    });

    function init() {
        const cached = loadCachedWeather();
        if (cached) {
            applyWeatherPayload(cached, false);
        }
        ensureCanvases();
        renderToggleControls();
        if (state.enabled) {
            startAnimation();
        }
        fetchLiveWeather(false);
        setInterval(() => fetchLiveWeather(true), 30 * 60 * 1000);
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