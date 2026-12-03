const FINANCIAL_CUSHION = {
    id: 'cushion',
    name: 'Финансовая подушка',
    target: 100000
};

const MY_GOALS = [
    { id: 'pc', name: 'Новый ПК + гарнитура', target: 100000, isArchived: false },
    { id: 'japan', name: 'Поездка в Японию', target: 300000, isArchived: false },

    // архив целей
    { id: 'SAMSUNG_Galaxy_A57_5G', name: 'Новый телефон (SAMSUNG Galaxy A57 5G)', target: 25800, isArchived: true },
];

function renderFinancialGoals(totalUAH, absoluteTotal, dollarsInUAH) {
    const container = document.getElementById('goals-container');
    const archiveContainer = document.getElementById('archived-container');

    container.innerHTML = '';
    if (archiveContainer) archiveContainer.innerHTML = '';

    const activeGoals = MY_GOALS.filter(g => !g.isArchived);
    const archivedGoals = MY_GOALS.filter(g => g.isArchived);

    const cushionTarget = FINANCIAL_CUSHION.target;
    const cushionAllocated = Math.min(absoluteTotal, cushionTarget);
    const isCushionCompleted = cushionTarget > 0 && absoluteTotal >= cushionTarget;

    const uahNeededForCushion = Math.max(0, cushionTarget - dollarsInUAH);
    const freeUAH = Math.max(0, totalUAH - uahNeededForCushion);

    if (isCushionCompleted) {
        archivedGoals.unshift(FINANCIAL_CUSHION);
    } else {
        const pct = cushionTarget > 0 ? Math.min((cushionAllocated / cushionTarget) * 100, 100) : 0;
        container.innerHTML += createGoalHTML(FINANCIAL_CUSHION, cushionAllocated, pct, false);
    }

    activeGoals.forEach(goal => {
        const allocated = Math.min(freeUAH, goal.target);
        const pct = Math.min((allocated / goal.target) * 100, 100);
        container.innerHTML += createGoalHTML(goal, allocated, pct, false);
    });

    if (archivedGoals.length > 0 && archiveContainer) {
        let archiveHTML = `
            <div class="archive-toggle" id="archive-toggle-btn">
                <span><i class='bx bx-archive-in'></i> Выполненные цели (${archivedGoals.length})</span>
                <i class='bx bx-chevron-down'></i>
            </div>
            <div class="archive-content" id="archive-content-div">
        `;

        archivedGoals.forEach(goal => {
            archiveHTML += createGoalHTML(goal, goal.target, 100, true);
        });

        archiveHTML += `</div>`;
        archiveContainer.innerHTML = archiveHTML;

        document.getElementById('archive-toggle-btn').addEventListener('click', function() {
            this.classList.toggle('open');
            document.getElementById('archive-content-div').classList.toggle('open');
        });
    }

    const totalActiveTarget = cushionTarget + activeGoals.reduce((sum, g) => sum + g.target, 0);
    const overallPct = totalActiveTarget > 0 ? Math.min((absoluteTotal / totalActiveTarget) * 100, 100) : 0;

    document.getElementById('overall-goal-text').innerText = `${overallPct.toFixed(1)}%`;
    document.getElementById('overall-goal-fill').style.width = `${overallPct}%`;
}

function createGoalHTML(goal, allocated, pct, isArchived) {
    const statusClass = pct >= 100 ? 'cat-saved' : 'cat-primary';
    const bg = pct >= 100 ? 'var(--success)' : 'var(--primary-color)';
    const archiveClass = isArchived ? 'archived-goal' : '';
    const lockIcon = isArchived ? `<i class='bx bxs-check-circle' style="margin-left: 5px; color: var(--success); font-size: 1rem;"></i>` : '';

    return `
        <div class="goal-item ${archiveClass}">
            <div class="goal-header">
                <span style="display: flex; align-items: center;">${goal.name} ${lockIcon}</span>
                <span><span class="money-value">${allocated.toFixed(0)}</span> / ~${goal.target} ₴</span>
            </div>
            <div class="progress-bar-bg">
                <div class="progress-bar-fill ${statusClass}" 
                     style="width: ${pct}%; background: ${isArchived ? 'var(--text-color)' : bg}"></div>
            </div>
        </div>
    `;
}