const mainWrapper = document.querySelector('.main-wrapper');

if (localStorage.getItem('finance_unlocked') !== 'true') {
    mainWrapper.style.display = 'none';
    
    const overlay = document.createElement('div');
    overlay.id = 'finance-login-overlay';
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:var(--bg-color); z-index:9999; display:flex; justify-content:center; align-items:center; transition: background-color 0.3s;';
    
    overlay.innerHTML = `
        <div style="background:var(--card-bg); padding:40px; border-radius:var(--border-radius); box-shadow:var(--shadow); text-align:center; width: 90%; max-width: 380px;">
            <i class='bx bxs-lock-alt' style="font-size: 4rem; color: var(--primary-color); margin-bottom: 10px;"></i>
            <h2 style="margin-bottom: 5px; color: var(--text-color);">У вас нет доступа к финансам</h2>
            <p style="margin-bottom: 25px; color: var(--text-color); opacity: 0.6; font-size: 0.85rem;">
                Подсказка: Лучшая девочка из Re:Zero 🦋 
            </p>
            
            <input type="password" id="finance-pwd" placeholder="****" 
                style="width: 100%; padding: 15px; margin-bottom: 15px; border: 2px solid var(--input-bg); border-radius: 12px; background: var(--input-bg); color: var(--text-color); outline: none; font-size: 1.5rem; text-align: center; letter-spacing: 5px; transition: border-color 0.3s;">
            
            <button id="finance-btn" 
                style="width: 100%; padding: 15px; background: var(--primary-color); color: white; border: none; border-radius: 12px; cursor: pointer; font-weight: 600; font-size: 1.1rem; transition: opacity 0.2s;">
                Войти
            </button>
            
            <p id="finance-err" style="color: var(--danger); margin-top: 15px; font-size: 0.9rem; opacity: 0; transition: opacity 0.3s;">
                Неверный пароль!
            </p>
            
            <a href="../index.html" style="display: block; margin-top: 20px; color: var(--text-color); opacity: 0.5; text-decoration: none; font-size: 0.85rem; transition: opacity 0.2s;">
                &larr; Назад к проектам
            </a>
        </div>
    `;
    
    document.body.appendChild(overlay);

    const input = document.getElementById('finance-pwd');
    const btn = document.getElementById('finance-btn');
    const err = document.getElementById('finance-err');

    input.addEventListener('focus', () => input.style.borderColor = 'var(--primary-color)');
    input.addEventListener('blur', () => input.style.borderColor = 'var(--input-bg)');

    function checkPassword() {
        if (input.value === 'hentaif') {
            localStorage.setItem('finance_unlocked', 'true');
            overlay.remove();
            mainWrapper.style.display = '';
        } else {
            err.style.opacity = '1';
            input.value = '';
            
            overlay.firstElementChild.animate([
                { transform: 'translateX(0)' },
                { transform: 'translateX(-10px)' },
                { transform: 'translateX(10px)' },
                { transform: 'translateX(-10px)' },
                { transform: 'translateX(10px)' },
                { transform: 'translateX(0)' }
            ], { duration: 400 });
            
            setTimeout(() => { err.style.opacity = '0'; }, 2000);
        }
    }

    btn.addEventListener('click', checkPassword);
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') checkPassword();
    });
}

const balanceEl = document.getElementById('display-balance');
const incomeEl = document.getElementById('display-income');
const expenseEl = document.getElementById('display-expense');
const statsContainer = document.getElementById('categories-stats');
const currentMonthLabel = document.getElementById('current-month-label');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const weekBtns = document.querySelectorAll('.week-btn');
const statsTitle = document.getElementById('stats-title');
const themeToggle = document.getElementById('theme-toggle');
const incomeLabel = incomeEl.previousElementSibling;
const globalSavingsEl = document.getElementById('global-savings');
const hiddenSummaryEl = document.getElementById('hidden-summary');
const hiddenAmountEl = document.getElementById('hidden-amount');
const resetHiddenBtn = document.getElementById('reset-hidden-btn');

const categoryConfig = {
    food: { label: 'Продукты', icon: 'bx-baguette', color: 'cat-food' },
    snacks: { label: 'Вкусняшки', icon: 'bx-cookie', color: 'cat-snacks' },
    dining: { label: 'Рестораны', icon: 'bx-restaurant', color: 'cat-dining' }, 
    transport: { label: 'Проезд', icon: 'bx-bus', color: 'cat-transport' },
    rent: { label: 'Оренда', icon: 'bx-home', color: 'cat-rent' },
    services: { label: 'Услуги', icon: 'bx-wifi', color: 'cat-services' },
    health: { label: 'Здоровье', icon: 'bx-plus-medical', color: 'cat-health' },
    barber: { label: 'Барбершоп', icon: 'bx-cut', color: 'cat-barber' },
    clothes: { label: 'Одежда', icon: 'bx-closet', color: 'cat-clothes' },
    tech: { label: 'Техника', icon: 'bx-chip', color: 'cat-tech' },
    gifts: { label: 'Подарки', icon: 'bx-gift', color: 'cat-gifts' },
    games: { label: 'Игры', icon: 'bx-joystick', color: 'cat-games' },
    saved: { label: 'Отложено', icon: 'bx-piggy-bank', color: 'cat-saved' },
    other: { label: 'Другое', icon: 'bx-question-mark', color: 'cat-other' }
};

const HIDEABLE_CATEGORIES = new Set(['tech', 'services', 'clothes', 'health', 'barber', 'games']);
const MIN_YEAR = 2026;
const MIN_MONTH = 0;
const MIN_WEEK = 1;
const MAX_WEEK = 6;

const nowInit = new Date();
let currentDate = new Date(nowInit.getFullYear(), nowInit.getMonth(), 1);
let currentWeek = 'all';
let isAnimating = false;

const hiddenCategories = new Set();

let displayedValues = { income: 0, expense: 0, balance: 0 };
let balanceAnimFrame = null;

function resetHiddenCategories() {
    hiddenCategories.clear();
}

function getCurrentMonthKey() {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}

function isAtMinMonth() {
    return currentDate.getFullYear() <= MIN_YEAR && currentDate.getMonth() <= MIN_MONTH;
}

function init(animateNumbers = false) {
    updateMonthLabel();
    syncWeekButtonsUI();
    render(animateNumbers);
    renderGlobalSavings();
}

function updateMonthLabel() {
    const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    currentMonthLabel.innerText = `${monthNames[month]} ${year}`;
    prevMonthBtn.disabled = isAtMinMonth();
}

function syncWeekButtonsUI() {
    weekBtns.forEach(btn => {
        const isActive = btn.dataset.week === currentWeek;
        btn.classList.toggle('active', isActive);
        if (isActive) {
            btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    });
    statsTitle.innerText = currentWeek === 'all' ? 'Расходы: Весь месяц' : `Расходы: Неделя ${currentWeek}`;
}

function calculateViewData() {
    const key = getCurrentMonthKey();
    const monthData = (typeof database !== 'undefined' && database[key]) ? database[key] : null;

    if (!monthData) {
        return {
            hasData: false,
            key,
            startBalanceForView: 0,
            visibleExpensesForView: 0,
            hiddenAffectingBalance: 0,
            categoriesForView: {}
        };
    }

    const totalMonthIncome = (monthData.income.fix || 0) + (monthData.income.extra || 0);

    let startBalanceForView = totalMonthIncome;
    let visibleExpensesForView = 0;
    let hiddenAffectingBalance = 0;
    let categoriesForView = {};

    if (currentWeek === 'all') {
        incomeLabel.innerText = "Доход";
        startBalanceForView = totalMonthIncome;

        ['1', '2', '3', '4', '5', '6'].forEach(w => {
            const weekStats = getWeekStats(monthData, w, hiddenCategories);
            visibleExpensesForView += weekStats.visibleTotal;
            hiddenAffectingBalance += weekStats.hiddenTotal;
            mergeCategories(categoriesForView, weekStats.categories);
        });
    } else {
        const weekNum = parseInt(currentWeek, 10);
        let previousVisibleExpenses = 0;
        let previousHiddenExpenses = 0;

        for (let i = 1; i < weekNum; i++) {
            const weekStats = getWeekStats(monthData, i.toString(), hiddenCategories);
            previousVisibleExpenses += weekStats.visibleTotal;
            previousHiddenExpenses += weekStats.hiddenTotal;
        }

        startBalanceForView = totalMonthIncome - previousVisibleExpenses;
        incomeLabel.innerText = weekNum === 1 ? "Доход" : "На начало недели";

        const currentWeekStats = getWeekStats(monthData, currentWeek, hiddenCategories);
        visibleExpensesForView = currentWeekStats.visibleTotal;
        hiddenAffectingBalance = previousHiddenExpenses + currentWeekStats.hiddenTotal;
        categoriesForView = currentWeekStats.categories;
    }

    return {
        hasData: true,
        key,
        startBalanceForView,
        visibleExpensesForView,
        hiddenAffectingBalance,
        categoriesForView
    };
}

function render(animateNumbers = false) {
    statsContainer.innerHTML = '';
    const view = calculateViewData();

    if (!view.hasData) {
        setValues(0, 0, animateNumbers);
        updateHiddenSummary(0);
        statsContainer.innerHTML = `<div style="text-align:center; opacity:0.5; margin-top:20px;"><p>Нет данных (${view.key})</p></div>`;
        return;
    }

    setValues(view.startBalanceForView, view.visibleExpensesForView, animateNumbers);
    updateHiddenSummary(view.hiddenAffectingBalance);
    renderStats(view.categoriesForView, view.visibleExpensesForView);
}

function renderGlobalSavings() {
    if (!globalSavingsEl || typeof database === 'undefined') return;

    let totalSaved = 0;
    const now = new Date();
    const currentRealYear = now.getFullYear();
    const currentRealMonth = now.getMonth() + 1;

    for (const key in database) {
        const [yearStr, monthStr] = key.split('-');
        const year = parseInt(yearStr, 10);
        const month = parseInt(monthStr, 10);

        if (year < MIN_YEAR) continue;
        if (year > currentRealYear) continue;
        if (year === currentRealYear && month > currentRealMonth) continue;

        const monthData = database[key];
        const income = (monthData.income.fix || 0) + (monthData.income.extra || 0);
        
        let expense = 0;
        if (monthData.weeks) {
            Object.values(monthData.weeks).forEach(week => {
                Object.values(week).forEach(amount => {
                    expense += amount;
                });
            });
        }

        totalSaved += (income - expense);
    }

    globalSavingsEl.innerText = `${totalSaved.toFixed(0)} ₴`;
    globalSavingsEl.style.color = totalSaved >= 0 ? 'var(--success)' : 'var(--danger)';
}

function getWeekStats(monthData, weekKey, hiddenSet = new Set()) {
    let visibleTotal = 0;
    let hiddenTotal = 0;
    let cats = {};
    
    if (monthData.weeks && monthData.weeks[weekKey]) {
        for (const [cat, amount] of Object.entries(monthData.weeks[weekKey])) {
            if (amount > 0) {
                if (!cats[cat]) cats[cat] = 0;
                cats[cat] += amount;

                if (hiddenSet.has(cat)) {
                    hiddenTotal += amount;
                } else {
                    visibleTotal += amount;
                }
            }
        }
    }
    return { visibleTotal, hiddenTotal, categories: cats };
}

function mergeCategories(target, source) {
    for (const [cat, amount] of Object.entries(source)) {
        if (!target[cat]) target[cat] = 0;
        target[cat] += amount;
    }
}

function formatIncomeValue(val) {
    const clean = Math.abs(val) < 0.005 ? 0 : val;
    return Math.abs(clean % 1) < 0.005 ? clean.toFixed(0) : clean.toFixed(2);
}

function applyFormattedValues(income, expense, balance) {
    const cleanExp = Math.abs(expense) < 0.005 ? 0 : expense;
    const cleanBal = Math.abs(balance) < 0.005 ? 0 : balance;
    const signIncome = income >= 0 ? '+' : '';

    incomeEl.innerText = `${signIncome}${formatIncomeValue(income)} ₴`;
    expenseEl.innerText = `-${cleanExp.toFixed(2)} ₴`;
    balanceEl.innerText = `${cleanBal.toFixed(2)} ₴`;
    balanceEl.style.color = cleanBal >= 0 ? 'var(--success)' : 'var(--danger)';
}

function pulseElement(el) {
    el.classList.remove('value-pulse');
    void el.offsetWidth;
    el.classList.add('value-pulse');
}

function setValues(income, expense, animate = false) {
    const targetBalance = income - expense;

    if (balanceAnimFrame) {
        cancelAnimationFrame(balanceAnimFrame);
        balanceAnimFrame = null;
    }

    if (!animate) {
        displayedValues = { income, expense, balance: targetBalance };
        applyFormattedValues(income, expense, targetBalance);
        return;
    }

    const startValues = { ...displayedValues };
    const duration = 300;
    const startTime = performance.now();

    if (Math.abs(startValues.balance - targetBalance) > 0.005) pulseElement(balanceEl);
    if (Math.abs(startValues.expense - expense) > 0.005) pulseElement(expenseEl);
    if (Math.abs(startValues.income - income) > 0.005) pulseElement(incomeEl);

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        const curIncome = startValues.income + (income - startValues.income) * eased;
        const curExpense = startValues.expense + (expense - startValues.expense) * eased;
        const curBalance = startValues.balance + (targetBalance - startValues.balance) * eased;

        applyFormattedValues(curIncome, curExpense, curBalance);

        if (progress < 1) {
            balanceAnimFrame = requestAnimationFrame(step);
        } else {
            displayedValues = { income, expense, balance: targetBalance };
            applyFormattedValues(income, expense, targetBalance);
            balanceAnimFrame = null;
        }
    }

    balanceAnimFrame = requestAnimationFrame(step);
}

function updateHiddenSummary(hiddenTotal) {
    if (!hiddenSummaryEl || !hiddenAmountEl) return;

    if (hiddenTotal > 0.005) {
        hiddenAmountEl.innerText = `${hiddenTotal.toFixed(2)} ₴`;
        hiddenSummaryEl.classList.add('visible');
    } else {
        hiddenSummaryEl.classList.remove('visible');
    }
}

function renderStats(categories, visibleTotalExpenses) {
    const sortedCats = Object.keys(categories).sort((a, b) => categories[b] - categories[a]);

    if (sortedCats.length === 0) {
        statsContainer.innerHTML = '<p style="text-align:center; opacity:0.5; margin-top:20px;">Трат нет</p>';
        return;
    }

    sortedCats.forEach(cat => {
        const amount = categories[cat];
        const isHideable = HIDEABLE_CATEGORIES.has(cat);
        const isHidden = isHideable && hiddenCategories.has(cat);
        const percentage = (!isHidden && visibleTotalExpenses > 0)
            ? (amount / visibleTotalExpenses) * 100
            : 0;
        const config = categoryConfig[cat] || categoryConfig.other;

        const el = document.createElement('div');
        el.className = `stat-item${isHidden ? ' is-hidden' : ''}`;
        el.dataset.cat = cat;
        el.dataset.amount = amount;

        const eyeButtonHtml = isHideable
            ? `<button type="button"
                    class="eye-toggle-btn${isHidden ? ' is-hidden' : ''}"
                    data-cat="${cat}"
                    aria-pressed="${isHidden}"
                    aria-label="${isHidden ? 'Показать категорию в балансе' : 'Скрыть категорию из баланса'}"
                    title="${isHidden ? 'Показать в балансе' : 'Скрыть из баланса'}">
                    <i class='bx ${isHidden ? 'bx-hide' : 'bx-show'}'></i>
               </button>`
            : '';

        const percentText = isHidden ? '(скрыто)' : `(${Math.round(percentage)}%)`;

        el.innerHTML = `
            <div class="stat-header">
                <span class="stat-label-group">
                    <span class="stat-label-text">
                        <i class='bx ${config.icon}'></i> ${config.label}
                    </span>
                    ${eyeButtonHtml}
                </span>
                <span class="stat-value-group">
                    <span class="stat-amount-text">${amount.toFixed(2)} ₴</span>
                    <span class="stat-percent">${percentText}</span>
                </span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill ${config.color}" style="width: 0%"></div>
            </div>
        `;

        statsContainer.appendChild(el);

        requestAnimationFrame(() => {
            const fill = el.querySelector('.progress-bar-fill');
            if (fill) {
                fill.style.width = `${percentage}%`;
            }
        });
    });
}

function updateStatsInPlace(changedCat = null) {
    const view = calculateViewData();
    setValues(view.startBalanceForView, view.visibleExpensesForView, true);
    updateHiddenSummary(view.hiddenAffectingBalance);

    const items = statsContainer.querySelectorAll('.stat-item');
    items.forEach(item => {
        const cat = item.dataset.cat;
        const amount = parseFloat(item.dataset.amount) || 0;
        const isHideable = HIDEABLE_CATEGORIES.has(cat);
        const isHidden = isHideable && hiddenCategories.has(cat);
        const percentage = (!isHidden && view.visibleExpensesForView > 0)
            ? (amount / view.visibleExpensesForView) * 100
            : 0;

        item.classList.toggle('is-hidden', isHidden);

        const percentEl = item.querySelector('.stat-percent');
        if (percentEl) {
            percentEl.innerText = isHidden ? '(скрыто)' : `(${Math.round(percentage)}%)`;
        }

        const fillEl = item.querySelector('.progress-bar-fill');
        if (fillEl) {
            fillEl.style.width = `${percentage}%`;
        }

        const eyeBtn = item.querySelector('.eye-toggle-btn');
        if (eyeBtn) {
            eyeBtn.classList.toggle('is-hidden', isHidden);
            eyeBtn.setAttribute('aria-pressed', String(isHidden));
            eyeBtn.setAttribute('aria-label', isHidden ? 'Показать категорию в балансе' : 'Скрыть категорию из баланса');
            eyeBtn.title = isHidden ? 'Показать в балансе' : 'Скрыть из баланса';

            const icon = eyeBtn.querySelector('i');
            if (icon) {
                icon.className = `bx ${isHidden ? 'bx-hide' : 'bx-show'}`;
            }

            if (changedCat === cat || changedCat === 'all') {
                eyeBtn.classList.remove('icon-pop');
                void eyeBtn.offsetWidth;
                eyeBtn.classList.add('icon-pop');
            }
        }
    });
}

function toggleCategoryVisibility(cat) {
    if (!HIDEABLE_CATEGORIES.has(cat)) return;

    if (hiddenCategories.has(cat)) {
        hiddenCategories.delete(cat);
    } else {
        hiddenCategories.add(cat);
    }

    updateStatsInPlace(cat);
}

statsContainer.addEventListener('click', (e) => {
    const eyeBtn = e.target.closest('.eye-toggle-btn');
    if (!eyeBtn) return;
    toggleCategoryVisibility(eyeBtn.dataset.cat);
});

if (resetHiddenBtn) {
    resetHiddenBtn.addEventListener('click', () => {
        resetHiddenCategories();
        updateStatsInPlace('all');
    });
}

function switchWeekWithAnimation(targetWeek, direction = 0) {
    if (targetWeek === currentWeek || isAnimating) return;

    if (direction === 0) {
        currentWeek = targetWeek;
        syncWeekButtonsUI();
        render(true);
        return;
    }

    isAnimating = true;
    const outClass = direction === 1 ? 'week-slide-out-left' : 'week-slide-out-right';
    const inClass = direction === 1 ? 'week-slide-in-right' : 'week-slide-in-left';

    statsContainer.classList.remove('week-slide-out-left', 'week-slide-out-right', 'week-slide-in-left', 'week-slide-in-right');
    statsContainer.classList.add(outClass);

    setTimeout(() => {
        currentWeek = targetWeek;
        syncWeekButtonsUI();
        render(true);

        statsContainer.classList.remove(outClass);
        statsContainer.classList.add(inClass);

        setTimeout(() => {
            statsContainer.classList.remove(inClass);
            isAnimating = false;
        }, 240);
    }, 170);
}

weekBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetWeek = btn.dataset.week;
        if (targetWeek === currentWeek) return;

        let dir = 0;
        if (currentWeek !== 'all' && targetWeek !== 'all') {
            dir = parseInt(targetWeek, 10) > parseInt(currentWeek, 10) ? 1 : -1;
        }
        switchWeekWithAnimation(targetWeek, dir);
    });
});

if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
    themeToggle.innerHTML = "<i class='bx bx-sun'></i>";
} else {
    document.body.classList.remove('dark-mode');
    themeToggle.innerHTML = "<i class='bx bx-moon'></i>";
}

themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.innerHTML = isDark ? "<i class='bx bx-sun'></i>" : "<i class='bx bx-moon'></i>";
});

const openCalendarBtn = document.getElementById('open-calendar-btn');
const closeCalendarBtn = document.getElementById('close-calendar-btn');
const calendarModal = document.getElementById('calendar-modal');
const calendarGrid = document.getElementById('calendar-grid');

const shortMonthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];

function populateCalendar() {
    calendarGrid.innerHTML = '';
    if (typeof database === 'undefined') return;
    
    const availableKeys = Object.keys(database).sort();
    const realNow = new Date();
    const realYear = realNow.getFullYear();
    const realMonth = realNow.getMonth();

    availableKeys.forEach(key => {
        const [yearStr, monthStr] = key.split('-');
        const year = parseInt(yearStr, 10);
        const monthIndex = parseInt(monthStr, 10) - 1; 

        const btn = document.createElement('button');
        btn.className = 'week-btn'; 
        btn.innerText = `${shortMonthNames[monthIndex]} ${year}`;
        
        if (currentDate.getFullYear() === year && currentDate.getMonth() === monthIndex) {
            btn.classList.add('active');
        }

        if (year === realYear && monthIndex === realMonth) {
            btn.classList.add('real-current-month');
            btn.title = "Текущий месяц";
        }

        btn.addEventListener('click', () => {
            const targetDate = new Date(year, monthIndex, 1);
            const currentMs = currentDate.getTime();
            const targetMs = targetDate.getTime();
            const direction = targetMs > currentMs ? 1 : (targetMs < currentMs ? -1 : 0);
        
            calendarModal.style.display = 'none';
        
            if (direction !== 0) {
                animateMonthChange(direction, () => {
                    currentDate = targetDate;
                    resetHiddenCategories();
                    init(false);
                });
            }
        });

        calendarGrid.appendChild(btn);
    });
}

openCalendarBtn.addEventListener('click', () => {
    populateCalendar();
    calendarModal.style.display = 'flex';
});

closeCalendarBtn.addEventListener('click', () => {
    calendarModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === calendarModal) {
        calendarModal.style.display = 'none';
    }
});

function animateMonthChange(direction, updateCallback) {
    const container = document.querySelector('.content-grid');
    if (!container) { 
        updateCallback(); 
        return; 
    }
    if (isAnimating) return;

    isAnimating = true;
    const outClass = direction === 1 ? 'slide-out-left' : 'slide-out-right';
    const inClass = direction === 1 ? 'slide-in-right' : 'slide-in-left';

    container.classList.remove('slide-out-left', 'slide-out-right', 'slide-in-left', 'slide-in-right', 'swipe-bounce-right');
    container.classList.add(outClass);

    setTimeout(() => {
        updateCallback(); 

        container.classList.remove(outClass);
        container.classList.add(inClass);

        setTimeout(() => {
            container.classList.remove(inClass);
            isAnimating = false;
        }, 280);
    }, 230);
}

function triggerBoundaryBounce() {
    const container = document.querySelector('.content-grid');
    if (!container || isAnimating) return;
    isAnimating = true;
    container.classList.remove('swipe-bounce-right');
    void container.offsetWidth;
    container.classList.add('swipe-bounce-right');
    setTimeout(() => {
        container.classList.remove('swipe-bounce-right');
        isAnimating = false;
    }, 320);
}

function goToAdjacentMonth(direction, targetWeek = null) {
    if (direction === -1 && isAtMinMonth()) {
        triggerBoundaryBounce();
        return;
    }

    animateMonthChange(direction, () => {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1);
        resetHiddenCategories();
        if (targetWeek !== null) {
            currentWeek = targetWeek;
        }
        init(false);
    });
}

prevMonthBtn.addEventListener('click', () => {
    if (isAtMinMonth()) return;
    goToAdjacentMonth(-1);
});

nextMonthBtn.addEventListener('click', () => {
    goToAdjacentMonth(1);
});

function initSwipeGestures() {
    let touchStartX = 0; 
    let touchStartY = 0; 
    let isTracking = false;
    let touchedSelector = null;
    let selectorStartScrollLeft = 0;

    document.addEventListener('touchstart', e => {
        if (calendarModal.style.display === 'flex' || isAnimating || e.touches.length !== 1) {
            isTracking = false;
            return;
        }

        touchedSelector = e.target.closest('.week-selector');
        selectorStartScrollLeft = touchedSelector ? touchedSelector.scrollLeft : 0;

        touchStartX = e.changedTouches[0].clientX; 
        touchStartY = e.changedTouches[0].clientY;
        isTracking = true;
    }, { passive: true });

    document.addEventListener('touchend', e => {
        if (!isTracking) return;
        isTracking = false;

        if (calendarModal.style.display === 'flex' || isAnimating) return;

        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;

        if (Math.abs(diffX) <= Math.abs(diffY) || Math.abs(diffX) < 55) return;

        if (touchedSelector) {
            const scrolled = Math.abs(touchedSelector.scrollLeft - selectorStartScrollLeft) > 5;
            if (scrolled) return;

            const atLeftEdge = touchedSelector.scrollLeft <= 2;
            const atRightEdge = touchedSelector.scrollLeft + touchedSelector.clientWidth >= touchedSelector.scrollWidth - 2;

            if (diffX > 0 && !atLeftEdge) return;
            if (diffX < 0 && !atRightEdge) return;
        }

        const isSwipeLeft = diffX < 0;
        const isSwipeRight = diffX > 0;

        if (currentWeek === 'all') {
            if (isSwipeLeft) {
                goToAdjacentMonth(1, 'all');
            } else if (isSwipeRight) {
                goToAdjacentMonth(-1, 'all');
            }
            return;
        }

        const weekNum = parseInt(currentWeek, 10);

        if (isSwipeLeft) {
            if (weekNum < MAX_WEEK) {
                switchWeekWithAnimation(String(weekNum + 1), 1);
            } else {
                goToAdjacentMonth(1, String(MIN_WEEK));
            }
        } else if (isSwipeRight) {
            if (weekNum > MIN_WEEK) {
                switchWeekWithAnimation(String(weekNum - 1), -1);
            } else {
                goToAdjacentMonth(-1, String(MAX_WEEK));
            }
        }
    }, { passive: true });
}

initSwipeGestures();
init(false);