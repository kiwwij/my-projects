const ACHIEVEMENTS = {
    gambler: {
        title: "The Gambler",
        desc: "You're feeling lucky today, aren't you?",
        icon: "bx-dice-5",
        hint: "Try your luck with the random project button a few times."
    },
    nightowl: {
        title: "Luke Skywalker",
        desc: "Can't decide between the light and the dark side?",
        icon: "bx-moon",
        hint: "Switch between the light and dark themes repeatedly."
    },
    whoami: {
        title: "Who is this?",
        desc: "Yeah, that’s my selfie. Trust me, bro!",
        icon: "bx-user-circle",
        hint: "Click on the profile avatar multiple times."
    },
    collector: {
        title: "The Collector",
        desc: "I wonder what kind of projects these are?)",
        icon: "bx-pin",
        hint: "Pin the maximum allowed number of projects to the top."
    },
    survivor: {
        title: "Student",
        desc: "Are you still breathing?",
        icon: "bx bxs-graduation",
        hint: "Search for the university where you study."
    },
    qa_tester: {
        title: "Bug Hunter",
        desc: "It's not a bug, it's a feature.",
        icon: "bx-bug",
        hint: "Try searching for the abbreviation of Quality Assurance."
    },
    hacker: {
        title: "Hacker Man",
        desc: "Access granted. Welcome to the underground.",
        icon: "bx-terminal",
        isHidden: true
    },
    tech_explorer: {
        title: "Tech Stack Explorer",
        desc: "These are the programming languages and technologies I use in my projects.",
        icon: "bx-code-block",
        hint: "Filter projects using 5 different technology tags."
    },
    stalker: {
        title: "Stalker Mode",
        desc: "Are you checking out my social media? I'm flattered.",
        icon: "bx-glasses",
        hint: "Find and click the link to my social networks."
    },
    aishiteru: {
        title: "Aishiteru",
        desc: "Starting life in another world from zero.",
        icon: "bx-heart", // написать имя персонажа из Re:Zero в поиске
        isHidden: true
    },
    fact_seeker: {
        title: "Fact Seeker",
        desc: "How did you find that?",
        icon: "bx bx-search-alt",
        isHidden: true // нажать в левый верхний угол страницы
    },
    project_buff: {
        title: "Interested",
        desc: "Are you really interested in my projects?",
        icon: "bx-folder-open",
        hint: "View 10 different projects."
    },
    curious_explorer: {
        title: "Curious Explorer",
        desc: "Recommendations are there for a reason, right?",
        icon: "bx-star",
        hint: "Open the recommended projects tab."
    },
    dedicated_visitor: {
        title: "True Dedication",
        desc: "17 days in a row! You really like it here.",
        icon: "bxs-flame",
        hint: "Visit the site 17 days in a row.",
        requiredStreak: 17
    },
    hundred_days: {
        title: "MAD MAX",
        desc: "100 days in a row! You really like it here.",
        icon: "bxs-flame",
        isHidden: true,
        requiredStreak: 100
    },
    platinum_trophy: {
        title: "Archive Master",
        desc: "You have opened every single project in the archive!",
        icon: "bxs-award",
        isHidden: true // просмотр всех проектов
    },
    recursion: {
        title: "Recursion?",
        desc: "You tried to open an archive inside an archive.",
        icon: "bx-folder-open",
        isHidden: true // клик по my-projects
    },
    ach_42: {
        title: "42 братуха",
        desc: "Ответ на главный вопрос жизни, вселенной и всего такого.",
        icon: "bx-planet",
        isHidden: true,
        requiredStreak: 42
    },
    ach_43: {
        title: "43 амиго",
        desc: "Сиквел.",
        icon: "bx-rocket",
        isHidden: true,
        requiredStreak: 43
    },
    ach_67: {
        title: "six seven",
        desc: "You have 67 chromosomes.",
        icon: "bx-dice-6",
        isHidden: true,
        requiredStreak: 67
    },
    ach_69: {
        title: "69",
        desc: "Nice.",
        icon: "bx-smile",
        isHidden: true,
        requiredStreak: 69
    },
    terminal_found: {
        title: "I'm in",
        desc: "You found the hidden system terminal.",
        icon: "bx-terminal",
        isHidden: true // найти консоль на кнопку "~"
    },
    retro_web: {
        title: "Back to 1999",
        desc: "Welcome to Web 1.0! Don't pick up the phone, I'm on the internet.",
        icon: "bx-window-alt",
        isHidden: true
    },
    time_10m: {
        title: "Just Looking Around",
        desc: "10 minutes on the hub. Found anything interesting?",
        icon: "bx-time",
        hint: "Spend 10 minutes on the website."
    },
    time_1h: {
        title: "Make Yourself at Home",
        desc: "1 full hour spent here. Do you want some tea or coffee?",
        icon: "bx-coffee",
        hint: "Spend 1 hour on the website."
    },
    time_10h: {
        title: "Touch Some Grass",
        desc: "10 hours on the hub... Seriously, why is this tab still open?",
        icon: "bx-sun",
        hint: "Spend 10 hours on the website."
    },
    time_42h: {
        title: "42 часа, братуха",
        desc: "Ты провёл в хабе 42 часа. Главный вопрос жизни и вселенной официально познан.",
        icon: "bx-planet",
        isHidden: true
    },
    time_100h: {
        title: "Living in the Mainframe",
        desc: "100 hours! You now officially pay rent for this domain.",
        icon: "bxs-hourglass",
        isHidden: true
    },
    cloud_sync: {
        title: "Cloud Sync",
        desc: "Your data is safe! You have successfully connected GitHub cloud save.",
        icon: "bx-cloud-upload",
        hint: "Set up cloud synchronization via the gear icon."
    },
    new_year_eve: {
        title: "Happy New Year!",
        desc: "Spending New Year's Eve on the hub? Here's to another great year!",
        icon: "bxs-party",
        isHidden: true
    },
    birthday_guest: {
        title: "Birthday Guest",
        desc: "You visited on December 2nd — kiwwij's birthday! Thanks for stopping by!",
        icon: "bxs-cake",
        isHidden: true
    },
};

const TOTAL_ACHIEVEMENTS = Object.keys(ACHIEVEMENTS).length;

const achContainer = document.createElement('div');
achContainer.id = 'achievements-container';
document.body.appendChild(achContainer);

let audioCtx = null;

function playAchievementSound() {
    try {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            audioCtx = new AudioContext();
        }

        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
        console.error("Ошибка воспроизведения звука:", e);
    }
}

function updateProgressUI() {
    const rawUnlocked = JSON.parse(localStorage.getItem('unlocked_achievements')) || [];
    const unlocked = rawUnlocked.filter(id => id in ACHIEVEMENTS);
    const progressEl = document.getElementById('achievement-progress');
    if (progressEl) {
        progressEl.innerHTML = `<i class='bx bxs-trophy'></i> ${unlocked.length}/${TOTAL_ACHIEVEMENTS}`;
        if (unlocked.length === TOTAL_ACHIEVEMENTS) {
            progressEl.classList.add('completed');
            progressEl.title = "100% Completed!";
        }
    }
}

function unlockAchievement(id) {
    if (!ACHIEVEMENTS[id]) return;

    let unlocked = JSON.parse(localStorage.getItem('unlocked_achievements')) || [];
    if (unlocked.includes(id)) return;

    unlocked.push(id);
    localStorage.setItem('unlocked_achievements', JSON.stringify(unlocked));

    playAchievementSound();
    updateProgressUI();

    const ach = ACHIEVEMENTS[id];
    const el = document.createElement('div');
    el.className = 'achievement-toast';
    el.innerHTML = `
        <div class="achievement-icon"><i class='bx ${ach.icon}'></i></div>
        <div class="achievement-text">
            <span class="achievement-subtitle">Achievement unlocked</span>
            <span class="achievement-title">${ach.title}</span>
            <span class="achievement-desc">${ach.desc}</span>
        </div>
    `;

    achContainer.appendChild(el);
    setTimeout(() => el.classList.add('show'), 50);
    setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 500);
    }, 4500);
}

function initStreakCounter() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTime = today.getTime();

    let streakData = JSON.parse(localStorage.getItem('daily_streak')) || { count: 0, best: 0, lastVisit: 0 };

    const msInDay = 86400000;
    const diffDays = Math.round((todayTime - streakData.lastVisit) / msInDay);

    if (streakData.lastVisit === 0 || diffDays > 3) {
        streakData.count = 1;
        streakData.lastVisit = todayTime;
    } else if (diffDays > 0 && diffDays <= 3) {
        streakData.count += 1;
        streakData.lastVisit = todayTime;
    }

    if (streakData.count > streakData.best) {
        streakData.best = streakData.count;
    }

    localStorage.setItem('daily_streak', JSON.stringify(streakData));

    Object.keys(ACHIEVEMENTS).forEach(id => {
        const ach = ACHIEVEMENTS[id];
        if (ach.requiredStreak && streakData.count >= ach.requiredStreak) {
            unlockAchievement(id);
        }
    });

    const footer = document.querySelector('.footer-links') || document.querySelector('footer');
    if (footer) {
        const separator = document.createElement('span');
        separator.textContent = '•';

        let tier = 1;
        if (streakData.count >= 100) tier = 6;
        else if (streakData.count >= 42) tier = 5;
        else if (streakData.count >= 17) tier = 4;
        else if (streakData.count >= 7) tier = 3;
        else if (streakData.count >= 3) tier = 2;

        const scale = Math.min(0.83 + (streakData.count * 0.012), 1.85).toFixed(2);

        const streakSpan = document.createElement('span');
        streakSpan.className = `ach-progress streak-badge streak-tier-${tier}`;
        streakSpan.style.setProperty('--flame-scale', scale);
        streakSpan.title = `Current streak: ${streakData.count}d | Best streak: ${streakData.best}d`;

        streakSpan.innerHTML = `
            <span class="css-flame">
                <span class="flame-main"></span>
                <span class="flame-core"></span>
            </span>
            <span class="streak-count">${streakData.count}</span>
        `;

        footer.appendChild(separator);
        footer.appendChild(streakSpan);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateProgressUI();
    initStreakCounter();

    const pinned = JSON.parse(localStorage.getItem('pinned_projects')) || [];
    if (pinned.length >= 4) {
        unlockAchievement('collector');
    }
});

let randomClicks = 0;
const randomBtn = document.getElementById('random-btn');
if (randomBtn) {
    randomBtn.addEventListener('click', () => {
        randomClicks++;
        if (randomClicks === 5) unlockAchievement('gambler');
    });
}

let themeToggles = 0;
const themeBtn = document.getElementById('color_mode');
if (themeBtn) {
    themeBtn.addEventListener('change', () => {
        themeToggles++;
        if (themeToggles === 5) unlockAchievement('nightowl');
    });
}

let secretBuffer = '';
document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    secretBuffer += e.key.toLowerCase();
    if (secretBuffer.length > 7) secretBuffer = secretBuffer.slice(-7);
    if (secretBuffer === 'hentaif') unlockAchievement('hacker');
});

const sInput = document.getElementById('search-input');
if (sInput) {
    sInput.addEventListener('input', (e) => {
        const val = e.target.value.toLowerCase().trim();

        if (val === 'qa') unlockAchievement('qa_tester');
        if (val === 'vntu') unlockAchievement('survivor');
        if (val === 'hentaif') unlockAchievement('hacker');
        if (val === '42') unlockAchievement('ach_42');
        if (val === '43') unlockAchievement('ach_43');
        if (val === '67' || val === 'six seven') unlockAchievement('ach_67');
        if (val === '69') unlockAchievement('ach_69');

        const rezeroPool = [
            'emilia', 'эмилия', 'rem', 'рем', 'ram', 'рам', 'subaru', 'субару', 'shaula', 'шаула', 'beatrice', 'беатрис', 'otto', 'отто', 'vincent', 'винсент', 'al', 'ал', 'roswaal', 'echidna', 'puck', 'розвааль', 'эхидна', 'пак', 'crusch', 'круш', 'priscilla', 'присцилла', 'lilia', 'лилия', 'anastasia', 'анастасия', 'felt', 'фелт', 'regulus', 'регулус', 'minerva', 'минерва', 'garfiel', 'гарфиэль'
        ];

        if (rezeroPool.includes(val)) {
            unlockAchievement('aishiteru');
        }
    }, true);
}

let avatarClicks = 0;
const avatar = document.querySelector('.avatar');
if (avatar) {
    avatar.style.cursor = 'pointer';
    avatar.addEventListener('click', () => {
        avatarClicks++;
        if (avatarClicks === 3) unlockAchievement('whoami');
    });
}

document.addEventListener('click', (e) => {
    if (e.target.closest('.pin-btn') || e.target.closest('.tech-icon')) return;

    const card = e.target.closest('.project-card');
    if (card) {
        const projectId = card.getAttribute('data-id') || card.getAttribute('href');

        if (projectId) {
            if (projectId.includes('my-projects')) {
                unlockAchievement('recursion');
            }

            let opened = JSON.parse(localStorage.getItem('opened_projects')) || [];

            if (!opened.includes(projectId)) {
                opened.push(projectId);
                localStorage.setItem('opened_projects', JSON.stringify(opened));
            }
            if (opened.length >= 10) {
                unlockAchievement('project_buff');
            }
            const totalProjects = document.querySelectorAll('#projects-grid .project-card').length;
            if (totalProjects > 0 && opened.length >= totalProjects) {
                unlockAchievement('platinum_trophy');
            }
        }
    }

    const link = e.target.closest('footer a, .project-card');
    if (link) {
        const href = (link.getAttribute('href') || '').toLowerCase();
        const dataId = (link.getAttribute('data-id') || '').toLowerCase();
        if (
            href.includes('social-media-links') ||
            href.includes('social-links') ||
            dataId.includes('social-media-links') ||
            dataId.includes('social-links')
        ) {
            unlockAchievement('stalker');
        }
    }
}, true);

let currentAchFilter = 'all';

let modalOverlay = document.querySelector('.achievements-modal-overlay');
if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.className = 'achievements-modal-overlay';
    modalOverlay.innerHTML = `
        <div class="achievements-modal">
            <div class="ach-modal-header">
                <h2>🏆 Showcase of Achievements</h2>
                <button class="ach-close-btn"><i class='bx bx-x'></i></button>
            </div>

            <div class="ach-progress-section">
                <div class="ach-progress-meta">
                    <span id="ach-progress-label">Unlocked: 0 / ${TOTAL_ACHIEVEMENTS}</span>
                    <span id="ach-progress-percent">0%</span>
                </div>
                <div class="ach-progress-track">
                    <div class="ach-progress-fill" id="ach-progress-fill"></div>
                </div>
            </div>

            <div class="ach-filters" id="ach-filters">
                <button class="ach-filter-btn active" data-filter="all">
                    All <span class="ach-filter-count" id="ach-count-all">0</span>
                </button>
                <button class="ach-filter-btn" data-filter="unlocked">
                    Unlocked <span class="ach-filter-count" id="ach-count-unlocked">0</span>
                </button>
                <button class="ach-filter-btn" data-filter="locked">
                    Locked <span class="ach-filter-count" id="ach-count-locked">0</span>
                </button>
            </div>

            <div class="ach-grid" id="ach-grid"></div>
        </div>
    `;
    document.body.appendChild(modalOverlay);
}

const achGrid = document.getElementById('ach-grid');
const closeBtn = modalOverlay.querySelector('.ach-close-btn');

closeBtn.addEventListener('click', () => modalOverlay.classList.remove('active'));
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove('active');
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
        modalOverlay.classList.remove('active');
    }
});

modalOverlay.querySelectorAll('.ach-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        currentAchFilter = btn.getAttribute('data-filter');
        modalOverlay.querySelectorAll('.ach-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderShowcase();
    });
});

function renderShowcase() {
    const rawUnlocked = JSON.parse(localStorage.getItem('unlocked_achievements')) || [];
    const unlocked = rawUnlocked.filter(id => id in ACHIEVEMENTS);

    const unlockedCount = unlocked.length;
    const lockedCount = TOTAL_ACHIEVEMENTS - unlockedCount;
    const percent = TOTAL_ACHIEVEMENTS > 0 ? Math.round((unlockedCount / TOTAL_ACHIEVEMENTS) * 100) : 0;

    const progressLabel = document.getElementById('ach-progress-label');
    const progressPercent = document.getElementById('ach-progress-percent');
    const progressFill = document.getElementById('ach-progress-fill');

    if (progressLabel) progressLabel.textContent = `Unlocked: ${unlockedCount} / ${TOTAL_ACHIEVEMENTS}`;
    if (progressPercent) {
        progressPercent.textContent = `${percent}%`;
        progressPercent.classList.toggle('completed', percent === 100);
    }
    if (progressFill) {
        progressFill.style.width = `${percent}%`;
        progressFill.classList.toggle('completed', percent === 100);
    }

    const countAllEl = document.getElementById('ach-count-all');
    const countUnlockedEl = document.getElementById('ach-count-unlocked');
    const countLockedEl = document.getElementById('ach-count-locked');
    if (countAllEl) countAllEl.textContent = TOTAL_ACHIEVEMENTS;
    if (countUnlockedEl) countUnlockedEl.textContent = unlockedCount;
    if (countLockedEl) countLockedEl.textContent = lockedCount;

    if (!achGrid) return;
    achGrid.innerHTML = '';

    let hiddenLockedCount = 0;
    let displayList = [];

    Object.keys(ACHIEVEMENTS).forEach(id => {
        const ach = ACHIEVEMENTS[id];
        const isUnlocked = unlocked.includes(id);

        if (currentAchFilter === 'unlocked' && !isUnlocked) return;
        if (currentAchFilter === 'locked' && isUnlocked) return;

        if (!isUnlocked && ach.isHidden) {
            hiddenLockedCount++;
        } else {
            displayList.push({ id, ...ach, isUnlocked });
        }
    });

    displayList.sort((a, b) => a.title.localeCompare(b.title));

    displayList.forEach(item => {
        const card = document.createElement('div');
        card.className = `ach-card ${item.isUnlocked ? 'unlocked' : 'locked'}`;

        const icon = `bx ${item.icon}`;
        const desc = item.isUnlocked
            ? item.desc
            : `<span style="color: var(--text-main); font-weight: 600;">Hint:</span> ${item.hint}`;

        card.innerHTML = `
            <div class="achievement-icon"><i class='${icon}'></i></div>
            <div class="ach-card-info">
                <div class="ach-card-title">${item.title}</div>
                <div class="ach-card-desc">${desc}</div>
            </div>
        `;
        achGrid.appendChild(card);
    });

    if (hiddenLockedCount > 0 && currentAchFilter !== 'unlocked') {
        const hiddenCard = document.createElement('div');
        hiddenCard.className = 'ach-card locked';
        hiddenCard.innerHTML = `
            <div class="achievement-icon"><i class='bx bxs-lock-alt'></i></div>
            <div class="ach-card-info">
                <div class="ach-card-title">Remaining hidden achievements: ${hiddenLockedCount}</div>
                <div class="ach-card-desc">Information about each achievement will be available once it is unlocked.</div>
            </div>
        `;
        achGrid.appendChild(hiddenCard);
    }

    if (displayList.length === 0 && hiddenLockedCount === 0) {
        const emptyMsg = currentAchFilter === 'unlocked'
            ? 'No achievements unlocked yet. Keep exploring!'
            : 'All achievements unlocked!';
        const emptyIcon = currentAchFilter === 'unlocked' ? 'bx-compass' : 'bxs-trophy';

        achGrid.innerHTML = `
            <div class="ach-empty-state">
                <i class='bx ${emptyIcon}'></i>
                <p>${emptyMsg}</p>
            </div>
        `;
    }
}

const progressBadge = document.getElementById('achievement-progress');
if (progressBadge) {
    progressBadge.style.cursor = 'pointer';

    const newBadge = progressBadge.cloneNode(true);
    progressBadge.parentNode.replaceChild(newBadge, progressBadge);

    newBadge.addEventListener('click', () => {
        renderShowcase();
        modalOverlay.classList.add('active');
    });
}

let clickedTechs = new Set();
document.addEventListener('click', (e) => {
    const techTag = e.target.closest('.tech-tag') || e.target.closest('.tech-icon');
    if (techTag) {
        const onclickAttr = techTag.getAttribute('onclick');
        if (onclickAttr) {
            const techMatch = onclickAttr.match(/'([^']+)'/);
            if (techMatch && techMatch[1]) {
                clickedTechs.add(techMatch[1]);
                if (clickedTechs.size === 5) unlockAchievement('tech_explorer');
            }
        }
    }
}, true);

const consoleStyle = "color: #c77dff; font-size: 14px; font-weight: bold; font-family: monospace;";
const asciiArt = `
⣿⣿⣿⡇⢩⠘⣴⣿⣥⣤⢦⢁⠄⠉⡄⡇⠛⠛⠛⢛⣭⣾⣿⣿⡏
⣿⣿⣿⡇⠹⢇⡹⣿⣿⣛⣓⣿⡿⠞⠑⣱⠄⢀⣴⣿⣿⣿⣿⡟
⣿⣿⣿⣧⣸⡄⣿⣪⡻⣿⠿⠋⠄⠄⣀⣀⢡⣿⣿⣿⣿⡿⠋
⠘⣿⣿⣿⣿⣷⣭⣓⡽⡆⡄⢀⣤⣾⣿⣿⣿⣿⣿⡿⠋
⠄⢨⡻⡇⣿⢿⣿⣿⣭⡶⣿⣿⣿⣜⢿⡇⡿⠟⠉
⠄⠸⣷⡅⣫⣾⣿⣿⣿⣷⣙⢿⣿⣿⣷⣦⣚⡀
⠄⠄⢉⣾⡟⠄⣤⡀⠈⢻⣿⣷⣅⢻⣿⣿⣿⣿⣿⣶⣶⡆⠄⣤⡀
⠄⢠⣿⣿⣧⣀⣀⣀⣀⣼⣿⣿⣿⡎⢿⣿⣿⣿⣿⣿⣿⣇⠄⠈⠁
⠄⢸⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢇⣎⢿⣿⣿⣿⣿⣿⣿⣿⣶⣶
⠄⠄⠻⢿⣿⣿⣿⣿⣿⣿⣿⢟⣫⣾⣿⣷⡹⣿⣿⣿⣿⣿⣿⣿⡟
⠄⠄⠄⠄⢮⣭⣍⡭⣭⡵⣾⣿⣿⣿⡎⣿⣿⣌⠻⠿⠿⠿⠟⠋
⠄⠄⠄⠄⠈⠻⣿⣿⣿⣿⣹⣿⣿⣿⡇⣿⣿⡿
⠄⠄⣀⣴⣾⣶⡞⣿⣿⣿⣿⣿⣿⣿⣾⣿⡿⠃
⣠⣾⣿⣿⣿⣿⣿⣹⣿⣿⣿⣿⣿⡟⣹⣿⣳⡄

⣿⣿⣿⣿⠛⠛⠉⠄⠁⠄⠄⠉⠛⢿⣿⣿⣿⣿⣿⣿⣿
⣿⣿⡟⠁⠄⠄⠄⠄⠄⠄⠄⠄⠄⠄⣿⣿⣿⣿⣿⣿⣿
⣿⣿⡇⠄⠄⠄⠐⠄⠄⠄⠄⠄⠄⠄⠠⣿⣿⣿⣿⣿⣿
⣿⣿⡇⠄⢀⡀⠠⠃⡐⡀⠠⣶⠄⠄⢀⣿⣿⣿⣿⣿⣿
⣿⣿⣶⠄⠰⣤⣕⣿⣾⡇⠄⢛⠃⠄⢈⣿⣿⣿⣿⣿⣿
⣿⣿⣿⡇⢀⣻⠟⣻⣿⡇⠄⠧⠄⢀⣾⣿⣿⣿⣿⣿⣿
⣿⣿⣿⣟⢸⣻⣭⡙⢄⢀⠄⠄⠄⠈⢹⣯⣿⣿⣿⣿⣿
⣿⣿⣿⣭⣿⣿⣿⣧⢸⠄⠄⠄⠄⠄⠈⢸⣿⣿⣿⣿⣿
⣿⣿⣿⣼⣿⣿⣿⣽⠘⡄⠄⠄⠄⠄⢀⠸⣿⣿⣿⣿⣿
⡿⣿⣳⣿⣿⣿⣿⣿⠄⠓⠦⠤⠤⠤⠼⢸⣿⣿⣿⣿⣿
⡹⣧⣿⣿⣿⠿⣿⣿⣿⣿⣿⣿⣿⢇⣓⣾⣿⣿⣿⣿⣿
⡞⣸⣿⣿⢏⣼⣶⣶⣶⣶⣤⣶⡤⠐⣿⣿⣿⣿⣿⣿⣿
⣯⣽⣛⠅⣾⣿⣿⣿⣿⣿⡽⣿⣧⡸⢿⣿⣿⣿⣿⣿⣿
⣿⣿⣿⡷⠹⠛⠉⠁⠄⠄⠄⠄⠄⠄⠐⠛⠻⣿⣿⣿⣿
⣿⣿⣿⠃⠄⠄⠄⠄⠄⣠⣤⣤⣤⡄⢤⣤⣤⣤⡘⠻⣿
⣿⣿⡟⠄⠄⣀⣤⣶⣿⣿⣿⣿⣿⣿⣆⢻⣿⣿⣿⡎⠝
⣿⡏⠄⢀⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡎⣿⣿⣿⣿⠐
⣿⡏⣲⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⢇⣿⣿⣿⡟⣼
⣿⡠⠜⣿⣿⣿⣿⣟⡛⠿⠿⠿⠿⠟⠃⠾⠿⢟⡋⢶⣿
⣿⣧⣄⠙⢿⣿⣿⣿⣿⣿⣷⣦⡀⢰⣾⣿⣿⡿⢣⣿⣿
⣿⣿⣿⠂⣷⣶⣬⣭⣭⣭⣭⣵⢰⣴⣤⣤⣶⡾⢐⣿⣿
⣿⣿⣿⣷⡘⣿⣿⣿⣿⣿⣿⣿⢸⣿⣿⣿⣿⢃⣼⣿⣿

⠄⣀⣤⣶⣶⣿⣿⣿⣿⣿⣿⣷⣶⣶⣶⣦⣤⣄⡀
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⣄
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣧⡀
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⡀
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣧
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡄
⣿⣿⣿⣿⣿⡿⣿⣿⣿⣿⣿⣿⢿⡏⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣧
⣥⣇⡝⡟⣿⢱⠉⡽⣏⢻⠃⢹⠘⠇⠈⢦⣽⣟⢻⣛⣟⢻⢻⢻⢻
⣿⡟⠒⠒⠧⢼⣿⠃⡟⠈⠄⠠⠤⠒⠒⠨⢿⣾⡀⣿⣿⣿⣿⣿⣾
⡿⢹⣿⡿⣷⢼⡿⠄⠁⠄⠄⢠⣾⠋⣻⣿⢾⡧⣄⣸⣿⣿⣿⣿⣿
⡛⢿⣿⡷⣻⠈⡇⠄⠄⠄⠄⠄⡟⢿⣿⡿⡚⢇⠟⢹⢻⣿⣿⣿⣿
⠑⠚⠒⠚⠊⠄⠄⠄⠄⠄⠄⠄⠘⠒⠒⠚⠚⠁⠄⠘⣸⣿⣿⣿⣿
⠄⠄⠄⠄⠄⠄⠄⠄⢠⠄⠄⠄⠄⠄⠄⠄⠄⠄⠄⢰⣿⣿⣿⣿⣿
⠄⠄⠄⠄⠄⠄⠄⠄⠼⠄⠄⠄⠄⠄⠄⠄⠄⠄⢠⣿⣿⣿⣿⣿⣿
⠄⠄⠄⠄⠄⡤⠒⠒⠉⠉⠐⠒⣦⠄⠄⠄⠄⣰⣿⣿⣿⣿⣿⣿⡿
⣷⣄⠄⠄⠄⢻⡀⠄⠄⠄⠄⢀⡟⠄⠄⢠⣾⣿⣿⣿⣿⣿⣿⣿⡇
⣿⣿⣷⣤⡀⠄⠙⠦⠤⡤⠤⠚⠄⣀⣴⣿⣿⣿⣿⣿⣿⣿⣿⣿⠃
⣿⣿⣿⣿⣿⡷⣤⡀⠈⠋⢀⣤⠞⣿⣿⣿⣿⣿⡏⣿⣿⣿⢻⣿
⠿⣿⢻⣿⣿⡇⠄⠉⠛⠛⠉⠄⠄⣿⣿⡿⠏⢻⠁⡏⡿⣿⢸⠁
⠄⠈⢸⣿⣿⡇⠄⠄⠄⠄⠄⠄⠄⣿⢻⠇⠄⠄⠄⠁⠁⢹⠘
⠄⠄⠸⣣⠿⣄⠄⢀⣀⠄⢀⡀⢀⡽⢲⣄⡀⠄⢀⣴⡶⣬⣄
⢹⠛⠛⠙⠶⣌⢻⣿⣿⣿⣿⣿⣇⡴⠋⠈⢩⢏⣿⣿⣿⣿⣿⣿⣧⣤⣄
⡌⢧⡀⠄⠄⠈⠙⣿⣿⣿⣿⣿⠃⠄⠄⢀⠎⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⠄
⣿⣦⠳⣄⠄⠄⠄⠈⠻⣿⠟⠁⠄⠄⡠⢊⣼⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡀
⣿⣿⣿⣮⣙⠲⢤⣀⣀⣀⣀⣀⡬⢚⣩⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇
⣿⣿⣿⣿⣿⣿⣶⣦⣬⣭⣥⣴⣶⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⠿⢟⣻⠏
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠖⠒⠛⠉⣽⠁
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠄⠄⠄⢠⡇
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠄⠄⠄⣼
⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⠄⠄⢠⡇
`;

console.log("%c" + asciiArt, consoleStyle);

console.log("%cDo you want to unlock all achievements? Type Y or N and press Enter.", "color: #00cec9; font-size: 16px; font-weight: bold; background: #2d3436; padding: 10px; border-radius: 5px;");

function unlockAllAchievements() {
    const achKeys = Object.keys(ACHIEVEMENTS);
    let delay = 0;

    achKeys.forEach((id) => {
        let unlocked = JSON.parse(localStorage.getItem('unlocked_achievements')) || [];
        if (!unlocked.includes(id)) {
            setTimeout(() => {
                unlockAchievement(id);
            }, delay);
            delay += 400;
        }
    });

    return "Achievement sequence initiated... Enjoy!";
}

Object.defineProperty(window, 'Y', { get: unlockAllAchievements });
Object.defineProperty(window, 'y', { get: unlockAllAchievements });
Object.defineProperty(window, 'N', { get: () => "Alright, maybe next time! Keep exploring." });
Object.defineProperty(window, 'n', { get: () => "Alright, maybe next time! Keep exploring." });

// для сброса ачивок
// localStorage.removeItem('unlocked_achievements');
// location.reload();