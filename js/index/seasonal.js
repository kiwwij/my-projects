(function () {
    const BIRTH_YEAR = 2006;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let bgCanvas = null;
    let bgCtx = null;
    let fgCanvas = null;
    let fgCtx = null;
    let rafId = null;
    let lastTime = 0;
    let resizeTimer = null;

    let bgSnow = [];
    let fgSnow = [];
    let confetti = [];
    let bgSprite = null;
    let fgSprite = null;
    let currentFlags = null;

    function getSeasonFlags(date) {
        const month = date.getMonth();
        const day = date.getDate();

        return {
            isWinter: month === 11 || month === 0 || month === 1,
            isNewYear: (month === 11 && day >= 25) || (month === 0 && day <= 7),
            isBirthday: month === 11 && day === 2,
            isNewYearEve: (month === 11 && day === 31) || (month === 0 && day === 1),
            year: date.getFullYear()
        };
    }

    function createSnowSprite(size, innerAlpha, rgb) {
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const cx = c.getContext('2d');
        const half = size / 2;
        const grad = cx.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, `rgba(${rgb}, ${innerAlpha})`);
        grad.addColorStop(0.45, `rgba(${rgb}, ${innerAlpha * 0.55})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        cx.fillStyle = grad;
        cx.fillRect(0, 0, size, size);
        return c;
    }

    function rebuildSnowSprites() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const rgb = isDark ? '255, 255, 255' : '125, 168, 222';
        bgSprite = createSnowSprite(16, isDark ? 0.95 : 0.85, rgb);
        fgSprite = createSnowSprite(32, isDark ? 0.72 : 0.58, rgb);
    }

    function ensureCanvases() {
        if (!bgCanvas) {
            bgCanvas = document.createElement('canvas');
            bgCanvas.id = 'seasonal-canvas-bg';
            document.body.prepend(bgCanvas);
            bgCtx = bgCanvas.getContext('2d');
        }
        if (!fgCanvas) {
            fgCanvas = document.createElement('canvas');
            fgCanvas.id = 'seasonal-canvas-fg';
            document.body.appendChild(fgCanvas);
            fgCtx = fgCanvas.getContext('2d');
        }
        resizeCanvases();
    }

    function resizeCanvases() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (bgCanvas) {
            bgCanvas.width = w;
            bgCanvas.height = h;
        }
        if (fgCanvas) {
            fgCanvas.width = w;
            fgCanvas.height = h;
        }
    }

    function spawnFgFlake(initial) {
        const w = fgCanvas.width;
        const h = fgCanvas.height;
        const size = Math.random() * 10 + 12;
        return {
            x: Math.random() * w,
            y: initial ? -Math.random() * h * 2.2 - size : -Math.random() * h * 1.4 - size,
            size: size,
            speedY: Math.random() * 1.1 + 1.1,
            speedX: Math.random() * 0.7 - 0.35,
            phase: Math.random() * Math.PI * 2,
            alpha: Math.random() * 0.35 + 0.3
        };
    }

    function initSnow() {
        if (prefersReducedMotion) return;
        ensureCanvases();
        rebuildSnowSprites();

        const isMobile = window.innerWidth < 768;
        const bgCount = isMobile ? 34 : 68;
        const fgCount = isMobile ? 4 : 7;

        bgSnow = [];
        for (let i = 0; i < bgCount; i++) {
            bgSnow.push({
                x: Math.random() * bgCanvas.width,
                y: Math.random() * bgCanvas.height,
                size: Math.random() * 5 + 3.5,
                speedY: Math.random() * 0.75 + 0.35,
                speedX: Math.random() * 0.36 - 0.18,
                phase: Math.random() * Math.PI * 2,
                alpha: Math.random() * 0.55 + 0.3
            });
        }

        fgSnow = [];
        for (let i = 0; i < fgCount; i++) {
            fgSnow.push(spawnFgFlake(true));
        }

        startLoop();
    }

    function spawnCannon(originX, originY, angleMin, angleMax, count) {
        const colors = ['#f59e0b', '#ec4899', '#8b5cf6', '#06d6a0', '#38bdf8', '#fde047'];
        for (let i = 0; i < count; i++) {
            const angle = angleMin + Math.random() * (angleMax - angleMin);
            const speed = Math.random() * 8 + 5;
            confetti.push({
                x: originX,
                y: originY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                w: Math.random() * 6 + 5,
                h: Math.random() * 3.5 + 3,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.18,
                flip: Math.random() * Math.PI * 2,
                flipSpeed: Math.random() * 0.14 + 0.06,
                alpha: 1
            });
        }
    }

    function launchConfetti() {
        if (prefersReducedMotion) return;
        ensureCanvases();
        const isMobile = window.innerWidth < 768;
        const perSide = isMobile ? 28 : 48;
        const w = fgCanvas.width;
        const h = fgCanvas.height;

        spawnCannon(0, h * 0.72, -1.25, -0.45, perSide);
        spawnCannon(w, h * 0.72, -2.69, -1.89, perSide);
        startLoop();
    }

    function animate(now) {
        if (document.hidden) {
            rafId = null;
            return;
        }

        const dt = lastTime ? Math.min((now - lastTime) / 16.666, 2.2) : 1;
        lastTime = now;

        if (bgSnow.length > 0 && bgCtx) {
            const w = bgCanvas.width;
            const h = bgCanvas.height;
            bgCtx.clearRect(0, 0, w, h);

            for (let i = 0; i < bgSnow.length; i++) {
                const f = bgSnow[i];
                f.y += f.speedY * dt;
                f.phase += 0.015 * dt;
                f.x += (f.speedX + Math.sin(f.phase) * 0.25) * dt;

                if (f.y > h + f.size) {
                    f.y = -f.size;
                    f.x = Math.random() * w;
                } else if (f.x > w + f.size) {
                    f.x = -f.size;
                } else if (f.x < -f.size) {
                    f.x = w + f.size;
                }

                bgCtx.globalAlpha = f.alpha;
                bgCtx.drawImage(bgSprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
            }
            bgCtx.globalAlpha = 1;
        }

        if ((fgSnow.length > 0 || confetti.length > 0) && fgCtx) {
            const w = fgCanvas.width;
            const h = fgCanvas.height;
            fgCtx.clearRect(0, 0, w, h);

            for (let i = 0; i < fgSnow.length; i++) {
                const f = fgSnow[i];
                f.y += f.speedY * dt;
                f.phase += 0.018 * dt;
                f.x += (f.speedX + Math.sin(f.phase) * 0.45) * dt;

                if (f.y > h + f.size) {
                    fgSnow[i] = spawnFgFlake(false);
                    continue;
                }

                if (f.y > -f.size) {
                    fgCtx.globalAlpha = f.alpha;
                    fgCtx.drawImage(fgSprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
                }
            }
            fgCtx.globalAlpha = 1;

            for (let i = confetti.length - 1; i >= 0; i--) {
                const c = confetti[i];
                c.x += c.vx * dt;
                c.y += c.vy * dt;
                c.vy += 0.16 * dt;
                c.vx *= Math.pow(0.985, dt);
                c.rotation += c.rotSpeed * dt;
                c.flip += c.flipSpeed * dt;
                if (c.vy > 0) c.alpha -= 0.0075 * dt;

                if (c.alpha <= 0 || c.y > h + 30) {
                    confetti.splice(i, 1);
                    continue;
                }

                fgCtx.save();
                fgCtx.translate(c.x, c.y);
                fgCtx.rotate(c.rotation);
                fgCtx.scale(1, Math.cos(c.flip));
                fgCtx.globalAlpha = c.alpha;
                fgCtx.fillStyle = c.color;
                fgCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                fgCtx.restore();
            }
        }

        if (bgSnow.length > 0 || fgSnow.length > 0 || confetti.length > 0) {
            rafId = requestAnimationFrame(animate);
        } else {
            rafId = null;
        }
    }

    function startLoop() {
        if (!rafId && !document.hidden) {
            lastTime = 0;
            rafId = requestAnimationFrame(animate);
        }
    }

    function getAvatarWrapper() {
        const avatar = document.querySelector('.avatar');
        if (!avatar) return null;
        let wrap = avatar.parentElement;
        if (!wrap.classList.contains('seasonal-avatar-wrap')) {
            wrap = document.createElement('div');
            wrap.className = 'seasonal-avatar-wrap';
            avatar.parentNode.insertBefore(wrap, avatar);
            wrap.appendChild(avatar);
        }
        return wrap;
    }

    function addGarland() {
        document.querySelector('.ny-garland')?.remove();
        const garland = document.createElement('div');
        garland.className = 'ny-garland';

        const palette = [
            { main: '#ff4d6d', glow: '#ff4d6d' },
            { main: '#ffbe0b', glow: '#ffd166' },
            { main: '#06d6a0', glow: '#34d399' },
            { main: '#38bdf8', glow: '#60a5fa' }
        ];

        const segWidth = window.innerWidth < 600 ? 135 : 180;
        const count = Math.ceil(window.innerWidth / segWidth) + 1;
        let colorIdx = 0;

        for (let i = 0; i < count; i++) {
            const bulbs = [
                { x: 32, y: 12, rot: 12 },
                { x: 90, y: 21, rot: 0 },
                { x: 148, y: 12, rot: -12 }
            ];

            const bulbsSvg = bulbs.map((b) => {
                const c = palette[colorIdx % palette.length];
                const delayClass = `ny-delay-${colorIdx % 4}`;
                const gradId = `ny-g-${i}-${colorIdx}`;
                colorIdx++;

                return `
                    <defs>
                        <radialGradient id="${gradId}">
                            <stop offset="0%" stop-color="${c.glow}" stop-opacity="0.9"/>
                            <stop offset="55%" stop-color="${c.glow}" stop-opacity="0.25"/>
                            <stop offset="100%" stop-color="${c.glow}" stop-opacity="0"/>
                        </radialGradient>
                    </defs>
                    <g transform="translate(${b.x}, ${b.y}) rotate(${b.rot})">
                        <circle cx="0" cy="14" r="19" fill="url(#${gradId})" class="ny-bulb-glow ${delayClass}"/>
                        <rect x="-3" y="0" width="6" height="5" rx="1.5" class="ny-socket"/>
                        <path d="M-4.5,6 C-5.5,12 -3.5,18 0,18 C3.5,18 5.5,12 4.5,6 C4,4.5 -4,4.5 -4.5,6 Z" fill="${c.main}" class="ny-bulb-glass ${delayClass}"/>
                        <ellipse cx="-1.5" cy="9.5" rx="1.1" ry="2.6" fill="#ffffff" opacity="0.65"/>
                    </g>
                `;
            }).join('');

            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 180 52');
            svg.setAttribute('preserveAspectRatio', 'none');
            svg.classList.add('ny-garland-seg');
            svg.style.width = `${segWidth}px`;
            svg.innerHTML = `<path class="ny-wire" d="M0,2 Q90,36 180,2"/>${bulbsSvg}`;
            garland.appendChild(svg);
        }

        document.body.prepend(garland);
    }

    function addSantaHat() {
        const wrap = getAvatarWrapper();
        if (!wrap || wrap.querySelector('.ny-santa-hat')) return;

        const hat = document.createElement('div');
        hat.className = 'ny-santa-hat';
        hat.innerHTML = `
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="hatRed" x1="12" y1="14" x2="50" y2="44" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#ff4d5a"/>
                        <stop offset="100%" stop-color="#b91c1c"/>
                    </linearGradient>
                </defs>
                <path d="M10 44C13 20 31 8 51 16C43 22 45 34 51 42L10 44Z" fill="url(#hatRed)"/>
                <path d="M12 43C18 27 32 16 46 18" stroke="#ffffff" stroke-opacity="0.22" stroke-width="3" stroke-linecap="round"/>
                <rect x="6" y="39" width="47" height="11" rx="5.5" fill="#f8fafc"/>
                <circle cx="53" cy="18" r="6.5" fill="#f8fafc"/>
            </svg>
        `;
        wrap.appendChild(hat);
    }

    function addBirthdayBunting() {
        document.querySelector('.bday-bunting')?.remove();
        const bunting = document.createElement('div');
        bunting.className = 'bday-bunting';

        const colors = ['#f59e0b', '#ec4899', '#8b5cf6', '#38bdf8', '#10b981'];
        const segWidth = window.innerWidth < 600 ? 150 : 200;
        const count = Math.ceil(window.innerWidth / segWidth) + 1;
        let idx = 0;

        for (let i = 0; i < count; i++) {
            const flags = [
                { x1: 16, y1: 6, x2: 44, y2: 14, tipX: 26, tipY: 34 },
                { x1: 56, y1: 16, x2: 86, y2: 20, tipX: 70, tipY: 41 },
                { x1: 114, y1: 20, x2: 144, y2: 16, tipX: 130, tipY: 41 },
                { x1: 156, y1: 14, x2: 184, y2: 6, tipX: 174, tipY: 34 }
            ];

            const flagsSvg = flags.map((f) => {
                const color = colors[idx++ % colors.length];
                return `<polygon class="bday-flag" points="${f.x1},${f.y1} ${f.x2},${f.y2} ${f.tipX},${f.tipY}" fill="${color}" fill-opacity="0.9"/>`;
            }).join('');

            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 200 44');
            svg.setAttribute('preserveAspectRatio', 'none');
            svg.classList.add('bday-bunting-seg');
            svg.style.width = `${segWidth}px`;
            svg.innerHTML = `<path class="bday-string" d="M0,2 Q100,36 200,2"/>${flagsSvg}`;
            bunting.appendChild(svg);
        }

        document.body.prepend(bunting);
    }

    function addBirthdayCrown() {
        const wrap = getAvatarWrapper();
        if (!wrap || wrap.querySelector('.bday-crown')) return;

        const crown = document.createElement('div');
        crown.className = 'bday-crown';
        crown.innerHTML = `
            <svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="crownGold" x1="8" y1="8" x2="56" y2="42" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="#fde047"/>
                        <stop offset="50%" stop-color="#f59e0b"/>
                        <stop offset="100%" stop-color="#d97706"/>
                    </linearGradient>
                </defs>
                <path d="M10 38L6 14L22 24L32 8L42 24L58 14L54 38H10Z" fill="url(#crownGold)" stroke="#fef08a" stroke-width="1.5" stroke-linejoin="round"/>
                <rect x="10" y="38" width="44" height="6" rx="3" fill="#b45309"/>
                <circle cx="32" cy="8" r="3.2" fill="#ec4899"/>
                <circle cx="6" cy="14" r="2.8" fill="#38bdf8"/>
                <circle cx="58" cy="14" r="2.8" fill="#38bdf8"/>
                <circle cx="32" cy="29" r="3" fill="#fef08a"/>
            </svg>
        `;
        wrap.appendChild(crown);
    }

    function addBirthdayBadge(year) {
        const profile = document.querySelector('.profile');
        if (!profile || document.querySelector('.bday-badge')) return;

        const level = Math.max(1, (year || new Date().getFullYear()) - BIRTH_YEAR);
        const badge = document.createElement('div');
        badge.className = 'bday-badge';
        badge.title = 'Click for confetti!';
        badge.innerHTML = `<i class='bx bxs-cake'></i><span>Happy Birthday, kiwwij!</span><span class="bday-lvl">LVL ${level}</span>`;
        badge.addEventListener('click', launchConfetti);
        profile.appendChild(badge);
    }

    function clearSeasonalEffects() {
        document.documentElement.classList.remove('seasonal-winter', 'seasonal-newyear', 'seasonal-birthday');
        document.querySelector('.ny-garland')?.remove();
        document.querySelector('.ny-santa-hat')?.remove();
        document.querySelector('.bday-bunting')?.remove();
        document.querySelector('.bday-crown')?.remove();
        document.querySelector('.bday-badge')?.remove();
        bgSnow = [];
        fgSnow = [];
        confetti = [];
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (bgCtx && bgCanvas) bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        if (fgCtx && fgCanvas) fgCtx.clearRect(0, 0, fgCanvas.width, fgCanvas.height);
    }

    function applySeasonal(flags, triggerAchievements = true) {
        currentFlags = flags;
        clearSeasonalEffects();

        if (flags.isWinter) {
            document.documentElement.classList.add('seasonal-winter');
            initSnow();
        }

        if (flags.isNewYear) {
            document.documentElement.classList.add('seasonal-newyear');
            addGarland();
            addSantaHat();
        }

        if (flags.isBirthday) {
            document.documentElement.classList.add('seasonal-birthday');
            addBirthdayBunting();
            addBirthdayCrown();
            addBirthdayBadge(flags.year);
            setTimeout(launchConfetti, 350);
        }

        if (triggerAchievements && typeof unlockAchievement === 'function') {
            setTimeout(() => {
                if (flags.isNewYearEve) unlockAchievement('new_year_eve');
                if (flags.isBirthday) unlockAchievement('birthday_guest');
            }, 1200);
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (bgSnow.length > 0 || fgSnow.length > 0 || confetti.length > 0)) {
            startLoop();
        }
    });

    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            resizeCanvases();
            if (currentFlags?.isNewYear) addGarland();
            if (currentFlags?.isBirthday) addBirthdayBunting();
        }, 200);
    }, { passive: true });

    const themeObserver = new MutationObserver(() => {
        if (bgSnow.length > 0 || fgSnow.length > 0) {
            rebuildSnowSprites();
        }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    document.addEventListener('DOMContentLoaded', () => {
        applySeasonal(getSeasonFlags(new Date()), true);
    });

    window.testSeason = function (mode) {
        const year = new Date().getFullYear();
        if (mode === 'winter') {
            applySeasonal({ isWinter: true, isNewYear: false, isBirthday: false, isNewYearEve: false, year }, false);
        } else if (mode === 'newyear') {
            applySeasonal({ isWinter: true, isNewYear: true, isBirthday: false, isNewYearEve: true, year }, false);
        } else if (mode === 'birthday') {
            applySeasonal({ isWinter: true, isNewYear: false, isBirthday: true, isNewYearEve: false, year }, false);
        } else {
            applySeasonal(getSeasonFlags(new Date()), false);
        }
    };
})();

// Чтобы проверить все 3 режима, в консолт браузера вписать:
//     testSeason('winter') — зимний режим
//     testSeason('newyear') — новогодний режим
//     testSeason('birthday') — день рождения
//     testSeason('reset') — вернуть отображение по текущей дате