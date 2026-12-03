document.addEventListener('keydown', (e) => {
    if (e.key === '`') {
        e.preventDefault();
        toggleTerminal();
    }
});

function toggleTerminal() {
    if (typeof unlockAchievement === 'function') {
        unlockAchievement('terminal_found');
    }

    let term = document.getElementById('terminal-console');
    if (!term) {
        term = document.createElement('div');
        term.id = 'terminal-console';
        term.className = 'terminal-console';
        term.innerHTML = `
            <div class="terminal-header">
                <span>SYSTEM CORE TERMINAL</span>
                <button id="close-terminal" class="terminal-close">&times;</button>
            </div>
            <div id="terminal-output" class="terminal-output"></div>
            <div class="terminal-input-row">
                <span>></span>
                <input type="text" id="terminal-input" autocomplete="off" autofocus>
            </div>
        `;
        document.body.appendChild(term);

        document.getElementById('close-terminal').addEventListener('click', toggleTerminal);
        document.getElementById('terminal-input').addEventListener('keydown', handleCommand);

        writeOutput('Welcome to the core system mainframe. Type "help" or "/help" for a list of commands.');
    } else {
        term.classList.toggle('active');
        if (term.classList.contains('active')) {
            document.getElementById('terminal-input').focus();
        }
    }
}

function writeOutput(text) {
    const output = document.getElementById('terminal-output');
    if (!output) return;
    const line = document.createElement('div');
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
}

function handleCommand(e) {
    if (e.key !== 'Enter') return;
    const input = e.target;
    const rawCmd = input.value.trim();
    input.value = '';

    if (!rawCmd) return;
    writeOutput('> ' + rawCmd);

    let cmdStr = rawCmd.toLowerCase();
    if (cmdStr.startsWith('/')) {
        cmdStr = cmdStr.substring(1);
    }

    const args = cmdStr.split(' ');
    const cmd = args[0];

    if (cmd === 'help') {
        writeOutput('Available commands:');
        writeOutput('  help, /help             - Show this menu');
        writeOutput('  clear, clr, /clear      - Clear terminal window');
        writeOutput('  matrix, /matrix         - Toggle terminal visual shift');
        writeOutput('  ping, /ping             - Check network latency');
        writeOutput('  whoami, /whoami         - Display current user');
        writeOutput('  time, date, /time       - Display system time');
        writeOutput('  echo, /echo [text]      - Print text');
        writeOutput('  dir, ls, /dir           - List directory contents');
        writeOutput('  ipconfig, /ipconfig     - Display IP configuration');
        writeOutput('  gamemode, /gamemode     - Update game mode');
        writeOutput('  kill, /kill             - Terminate entity');
        writeOutput('  exit, /exit             - Close terminal');
    } else if (cmd === 'clear' || cmd === 'cls' || cmd === 'clr') {
        const output = document.getElementById('terminal-output');
        if (output) output.innerHTML = '';
    } else if (cmd === 'matrix') {
        document.body.classList.toggle('matrix-mode');
        writeOutput('Visual matrix reconfiguration complete.');
    } else if (cmd === 'ping') {
        writeOutput('Pong! ' + (Math.floor(Math.random() * 45) + 5) + 'ms');
    } else if (cmd === 'whoami') {
        writeOutput('User: kiwwij (Administrator)');
    } else if (cmd === 'time' || cmd === 'date') {
        writeOutput('Current system time: ' + new Date().toLocaleString());
    } else if (cmd === 'echo') {
        writeOutput(args.slice(1).join(' '));
    } else if (cmd === 'dir' || cmd === 'ls') {
        writeOutput('Volume in drive C is KIWWIJ_HUB');
        writeOutput('Directory of C:\\Projects\\Hub');
        writeOutput('');
        writeOutput('11/04/2026  10:24 AM    <DIR>          html');
        writeOutput('11/04/2026  10:24 AM    <DIR>          css');
        writeOutput('11/04/2026  10:24 AM    <DIR>          js');
        writeOutput('11/04/2026  10:24 AM            24,532 index.html');
        writeOutput('11/04/2026  10:24 AM            12,105 projects.json');
    } else if (cmd === 'ipconfig') {
        writeOutput('Windows IP Configuration');
        writeOutput('');
        writeOutput('Ethernet adapter Ethernet:');
        writeOutput('   Connection-specific DNS Suffix  . : localdomain');
        writeOutput('   IPv4 Address. . . . . . . . . . . : 192.168.1.' + (Math.floor(Math.random() * 150) + 2));
        writeOutput('   Subnet Mask . . . . . . . . . . . : 255.255.255.0');
        writeOutput('   Default Gateway . . . . . . . . . : 192.168.1.1');
    } else if (cmd === 'gamemode') {
        const mode = args[1];
        if (mode === '1' || mode === 'creative') {
            writeOutput('Your game mode has been updated to Creative Mode');
        } else if (mode === '0' || mode === 'survival') {
            writeOutput('Your game mode has been updated to Survival Mode');
        } else if (mode === '3' || mode === 'spectator') {
            writeOutput('Your game mode has been updated to Spectator Mode');
        } else {
            writeOutput('Usage: /gamemode <0|1|3|survival|creative|spectator>');
        }
    } else if (cmd === 'kill') {
        writeOutput('Ouch! You died.');
        setTimeout(toggleTerminal, 1500);
    } else if (cmd === 'exit') {
        toggleTerminal();
    } else {
        writeOutput('Unknown command: ' + rawCmd + '. Type "help" or "/help" for a list of commands.');
    }
}

function initTimeTracker() {
    const trackerEl = document.getElementById('time-tracker');
    if (!trackerEl) return;

    let totalSeconds = parseInt(localStorage.getItem('hub_time_spent'), 10) || 0;

    function renderTime() {
        let displayStr = '';

        if (totalSeconds < 3600) {
            const minutes = Math.floor(totalSeconds / 60);
            displayStr = `${minutes}m`;
        } else {
            const hours = parseFloat((totalSeconds / 3600).toFixed(1));
            displayStr = `${hours}h`;
        }

        trackerEl.innerHTML = `<i class='bx bx-time-five'></i> ${displayStr}`;

        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        trackerEl.title = `Time spent: ${h}h ${m}m ${s}s`;
    }

    function checkTimeAchievements(sec) {
        if (typeof unlockAchievement !== 'function') return;
        if (sec >= 600) unlockAchievement('time_10m');
        if (sec >= 3600) unlockAchievement('time_1h');
        if (sec >= 36000) unlockAchievement('time_10h');
        if (sec >= 151200) unlockAchievement('time_42h');
        if (sec >= 360000) unlockAchievement('time_100h');
    }

    window.setHubTimeSpent = (seconds) => {
        const parsed = parseInt(seconds, 10);
        if (!isNaN(parsed) && parsed >= 0) {
            totalSeconds = parsed;
            localStorage.setItem('hub_time_spent', totalSeconds);
            renderTime();
            checkTimeAchievements(totalSeconds);
        }
    };

    renderTime();
    checkTimeAchievements(totalSeconds);

    window.timeTrackerInterval = setInterval(() => {
        if (!document.hidden) {
            totalSeconds++;
            localStorage.setItem('hub_time_spent', totalSeconds);
            renderTime();
            checkTimeAchievements(totalSeconds);
        }
    }, 1000);
}

document.addEventListener('DOMContentLoaded', initTimeTracker);

function initRetroWebPrank() {
    const params = new URLSearchParams(window.location.search);
    const isRetroMode = params.get('retro') === '1';

    if (isRetroMode) {
        document.body.classList.add('retro-web-mode');

        setTimeout(() => {
            if (typeof unlockAchievement === 'function') {
                unlockAchievement('retro_web');
            }
        }, 500);

        const retroBanner = document.createElement('div');
        retroBanner.className = 'retro-top-bar';
        retroBanner.innerHTML = `
            <marquee scrollamount="6">
                *** WELCOME TO KIWWIJ'S HOMEPAGE (1999 EDITION) *** BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 (800x600) *** DO NOT TIE UP THE PHONE LINE; PROJECTS ARE BEING LOADED... ***
            </marquee>
            <div class="retro-sub-bar">
                <span>[ Visitors: <b>00001337</b> ]</span>
                <span>[ Status: <b>Dial-Up 56k Connected</b> ]</span>
                <button id="exit-retro-btn" class="retro-action-btn">⏪ Return to ${new Date().getFullYear()}</button>
            </div>
        `;
        document.body.prepend(retroBanner);

        document.getElementById('exit-retro-btn').addEventListener('click', () => {
            window.location.href = window.location.pathname;
        });

        return;
    }

    const triggerChance = 0.05;
    if (Math.random() < triggerChance) {
        const prankBtn = document.createElement('button');
        prankBtn.id = 'retro-prank-btn';
        prankBtn.className = 'retro-prank-btn';
        prankBtn.innerHTML = `<i class='bx bxs-hot'></i> <span>CONGRATULATIONS! YOU ARE THE 99,999th VISITOR! [CLICK HERE]</span>`;
        prankBtn.title = "Totally not a virus from 1999.exe";

        prankBtn.addEventListener('click', () => {
            if (typeof unlockAchievement === 'function') {
                unlockAchievement('retro_web');
            }
            window.location.href = window.location.pathname + '?retro=1';
        });

        document.body.appendChild(prankBtn);
    }
}

document.addEventListener('DOMContentLoaded', initRetroWebPrank);

const GH_TOKEN_KEY = 'gh_sync_token';
const GH_GIST_ID_KEY = 'gh_sync_gist';
let isSyncReloading = false;
let syncHideTimer = null;

function buildSavePayload() {
    return {
        daily_streak: JSON.parse(localStorage.getItem('daily_streak')) || {},
        hub_time_spent: parseInt(localStorage.getItem('hub_time_spent'), 10) || 0,
        unlocked_achievements: JSON.parse(localStorage.getItem('unlocked_achievements')) || [],
        opened_projects: JSON.parse(localStorage.getItem('opened_projects')) || [],
        pinned_projects: JSON.parse(localStorage.getItem('pinned_projects')) || [],
        show_dates: localStorage.getItem('show_dates') || 'false',
        theme: localStorage.getItem('theme') || 'dark',
        last_sync: new Date().toISOString()
    };
}

function applyLoadedSave(save, mergeMode = false) {
    if (window.timeTrackerInterval) {
        clearInterval(window.timeTrackerInterval);
        window.timeTrackerInterval = null;
    }

    if (save.hub_time_spent !== undefined && save.hub_time_spent !== null) {
        const cloudTime = parseInt(save.hub_time_spent, 10);
        const localTime = parseInt(localStorage.getItem('hub_time_spent'), 10) || 0;
        if (!isNaN(cloudTime)) {
            const finalTime = mergeMode ? Math.max(localTime, cloudTime) : cloudTime;
            if (typeof window.setHubTimeSpent === 'function') {
                window.setHubTimeSpent(finalTime);
            } else {
                localStorage.setItem('hub_time_spent', finalTime);
            }
        }
    }

    if (save.daily_streak) {
        if (mergeMode) {
            const localStreak = JSON.parse(localStorage.getItem('daily_streak')) || { count: 0, best: 0, lastVisit: 0 };
            const cloudStreak = save.daily_streak;
            const mergedStreak = {
                count: (localStreak.lastVisit >= cloudStreak.lastVisit)
                    ? Math.max(localStreak.count, cloudStreak.count)
                    : cloudStreak.count,
                best: Math.max(localStreak.best || 0, cloudStreak.best || 0),
                lastVisit: Math.max(localStreak.lastVisit || 0, cloudStreak.lastVisit || 0)
            };
            localStorage.setItem('daily_streak', JSON.stringify(mergedStreak));
        } else {
            localStorage.setItem('daily_streak', JSON.stringify(save.daily_streak));
        }
    }

    if (Array.isArray(save.unlocked_achievements)) {
        if (mergeMode) {
            const localAch = JSON.parse(localStorage.getItem('unlocked_achievements')) || [];
            localStorage.setItem('unlocked_achievements', JSON.stringify([...new Set([...localAch, ...save.unlocked_achievements])]));
        } else {
            localStorage.setItem('unlocked_achievements', JSON.stringify(save.unlocked_achievements));
        }
    }

    if (Array.isArray(save.opened_projects)) {
        if (mergeMode) {
            const localOpened = JSON.parse(localStorage.getItem('opened_projects')) || [];
            localStorage.setItem('opened_projects', JSON.stringify([...new Set([...localOpened, ...save.opened_projects])]));
        } else {
            localStorage.setItem('opened_projects', JSON.stringify(save.opened_projects));
        }
    }

    if (Array.isArray(save.pinned_projects)) {
        localStorage.setItem('pinned_projects', JSON.stringify(save.pinned_projects));
    }

    if (save.show_dates !== undefined) {
        localStorage.setItem('show_dates', String(save.show_dates));
    }

    if (save.theme) {
        localStorage.setItem('theme', save.theme);
        if (save.theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    }
}

function exportStatsToFile() {
    try {
        const payload = buildSavePayload();
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const dateStr = new Date().toISOString().slice(0, 10);

        const a = document.createElement('a');
        a.href = url;
        a.download = `kiwwij_hub_backup_${dateStr}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        if (typeof showToast === 'function') {
            showToast('<i class="bx bx-download"></i> Backup exported to JSON!');
        }
    } catch (err) {
        console.error('Export error:', err);
        if (typeof showToast === 'function') {
            showToast('<i class="bx bx-error-circle"></i> Failed to export backup.');
        }
    }
}

function importStatsFromFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const save = JSON.parse(event.target.result);
                const validKeys = ['daily_streak', 'hub_time_spent', 'unlocked_achievements', 'opened_projects', 'pinned_projects', 'theme', 'show_dates'];
                const hasValidData = validKeys.some(k => k in save);

                if (!hasValidData) throw new Error('Invalid save format');

                isSyncReloading = true;
                applyLoadedSave(save, false);

                if (localStorage.getItem(GH_TOKEN_KEY)) {
                    await syncToGitHub(false);
                }

                if (typeof showToast === 'function') {
                    showToast('<i class="bx bx-check-circle"></i> Stats imported! Reloading...');
                }
                setTimeout(() => location.reload(), 1200);
            } catch (err) {
                isSyncReloading = false;
                console.error('Import error:', err);
                if (typeof showToast === 'function') {
                    showToast('<i class="bx bx-error-circle"></i> Invalid JSON save file.');
                }
            }
        };
        reader.readAsText(file);
    };

    input.click();
}

function disconnectGitHubSync() {
    isSyncReloading = true;
    localStorage.removeItem(GH_TOKEN_KEY);
    localStorage.removeItem(GH_GIST_ID_KEY);

    if (typeof showToast === 'function') {
        showToast('<i class="bx bx-unlink"></i> GitHub sync disconnected. Reloading...');
    }
    setTimeout(() => location.reload(), 1000);
}

function showSyncModal(onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'sync-modal-overlay';

    overlay.innerHTML = `
        <div class="sync-modal">
            <div class="sync-modal-header">
                <h2><i class='bx bxl-github'></i> Cloud Sync & Backup</h2>
                <button class="sync-close-btn">&times;</button>
            </div>
            <div class="sync-modal-body">
                <p>Enter your <strong>Personal Access Token</strong> (with <code>gist</code> scope) to enable automatic cloud saving.</p>
                <input type="password" id="gh-token-input" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx..." autocomplete="off">
                
                <div class="sync-divider"><span>or local backup</span></div>
                
                <div class="conflict-actions">
                    <button class="conflict-btn file-export-btn">
                        <i class='bx bx-download'></i>
                        <div>
                            <strong>Export to File (.json)</strong>
                            <span>Download a local copy of your stats</span>
                        </div>
                    </button>
                    <button class="conflict-btn file-import-btn">
                        <i class='bx bx-upload'></i>
                        <div>
                            <strong>Import from File (.json)</strong>
                            <span>Restore stats manually from a local backup</span>
                        </div>
                    </button>
                </div>
            </div>
            <div class="sync-modal-footer">
                <button class="sync-btn-cancel">Cancel</button>
                <button class="sync-btn-confirm"><i class='bx bx-link'></i> Connect</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);

    const closeBtn = overlay.querySelector('.sync-close-btn');
    const cancelBtn = overlay.querySelector('.sync-btn-cancel');
    const confirmBtn = overlay.querySelector('.sync-btn-confirm');
    const fileExportBtn = overlay.querySelector('.file-export-btn');
    const fileImportBtn = overlay.querySelector('.file-import-btn');
    const input = overlay.querySelector('#gh-token-input');

    input.focus();

    const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };

    const closeModal = () => {
        document.removeEventListener('keydown', onEsc);
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    };

    document.addEventListener('keydown', onEsc);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    fileExportBtn.addEventListener('click', () => {
        exportStatsToFile();
    });

    fileImportBtn.addEventListener('click', () => {
        closeModal();
        importStatsFromFile();
    });

    const submit = () => {
        const val = input.value.trim();
        if (val) {
            onConfirm(val);
            closeModal();
        }
    };

    confirmBtn.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}

function showBackupMenuModal() {
    const overlay = document.createElement('div');
    overlay.className = 'sync-modal-overlay';

    overlay.innerHTML = `
        <div class="sync-modal">
            <div class="sync-modal-header">
                <h2><i class='bx bx-cloud'></i> Cloud Sync & Backup</h2>
                <button class="sync-close-btn">&times;</button>
            </div>
            <div class="sync-modal-body">
                <div class="conflict-actions">
                    <button class="conflict-btn force-save-btn">
                        <i class='bx bx-cloud-upload'></i>
                        <div>
                            <strong>Save to GitHub Now</strong>
                            <span>Manually push current stats to Gist</span>
                        </div>
                    </button>
                    <button class="conflict-btn force-load-btn">
                        <i class='bx bx-cloud-download'></i>
                        <div>
                            <strong>Load from GitHub</strong>
                            <span>Pull latest stats from your Gist</span>
                        </div>
                    </button>

                    <div class="sync-divider"><span>local backup</span></div>

                    <button class="conflict-btn file-export-btn">
                        <i class='bx bx-download'></i>
                        <div>
                            <strong>Export to File (.json)</strong>
                            <span>Download current stats as a local backup</span>
                        </div>
                    </button>
                    <button class="conflict-btn file-import-btn">
                        <i class='bx bx-upload'></i>
                        <div>
                            <strong>Import from File (.json)</strong>
                            <span>Load stats from a local backup file</span>
                        </div>
                    </button>

                    <div class="sync-divider"><span>account</span></div>

                    <button class="conflict-btn danger-btn disconnect-btn">
                        <i class='bx bx-unlink'></i>
                        <div>
                            <strong>Disconnect GitHub</strong>
                            <span>Remove saved token from this browser</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);

    const onEsc = (e) => { if (e.key === 'Escape') closeModal(); };

    const closeModal = () => {
        document.removeEventListener('keydown', onEsc);
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    };

    document.addEventListener('keydown', onEsc);
    overlay.querySelector('.sync-close-btn').addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

    overlay.querySelector('.force-save-btn').addEventListener('click', () => {
        closeModal();
        syncToGitHub(true);
    });

    overlay.querySelector('.force-load-btn').addEventListener('click', async () => {
        closeModal();
        isSyncReloading = true;
        const ok = await syncFromGitHub(false);
        if (ok) {
            if (typeof showToast === 'function') showToast('<i class="bx bx-cloud-download"></i> Data loaded! Reloading...');
            setTimeout(() => location.reload(), 1200);
        } else {
            isSyncReloading = false;
        }
    });

    overlay.querySelector('.file-export-btn').addEventListener('click', () => {
        exportStatsToFile();
    });

    overlay.querySelector('.file-import-btn').addEventListener('click', () => {
        closeModal();
        importStatsFromFile();
    });

    const disconnectBtn = overlay.querySelector('.disconnect-btn');
    let confirmStep = false;
    let confirmTimer = null;

    disconnectBtn.addEventListener('click', () => {
        if (!confirmStep) {
            confirmStep = true;
            disconnectBtn.classList.add('confirming');
            disconnectBtn.querySelector('strong').textContent = 'Click again to confirm';
            disconnectBtn.querySelector('span').textContent = 'Local progress stays intact, cloud sync stops';
            confirmTimer = setTimeout(() => {
                confirmStep = false;
                disconnectBtn.classList.remove('confirming');
                disconnectBtn.querySelector('strong').textContent = 'Disconnect GitHub';
                disconnectBtn.querySelector('span').textContent = 'Remove saved token from this browser';
            }, 4000);
        } else {
            clearTimeout(confirmTimer);
            closeModal();
            disconnectGitHubSync();
        }
    });
}

function showConflictModal(onDownload, onUpload) {
    const overlay = document.createElement('div');
    overlay.className = 'sync-modal-overlay';

    overlay.innerHTML = `
        <div class="sync-modal">
            <div class="sync-modal-header">
                <h2><i class='bx bx-error-circle' style="color: #e17055;"></i> Save Conflict Detected</h2>
            </div>
            <div class="sync-modal-body">
                <p>We found an existing cloud save on this GitHub account. How would you like to proceed?</p>
                <div class="conflict-actions">
                    <button class="conflict-btn download-btn">
                        <i class='bx bx-cloud-download'></i>
                        <div>
                            <strong>Load from Cloud</strong>
                            <span>Overwrites current device data</span>
                        </div>
                    </button>
                    <button class="conflict-btn upload-btn">
                        <i class='bx bx-cloud-upload'></i>
                        <div>
                            <strong>Overwrite Cloud</strong>
                            <span>Saves current device data to cloud</span>
                        </div>
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);

    overlay.querySelector('.download-btn').addEventListener('click', () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
        onDownload();
    });

    overlay.querySelector('.upload-btn').addEventListener('click', () => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
        onUpload();
    });
}

function updateSyncStatus(state, message = '') {
    let wrapper = document.getElementById('gh-sync-wrapper');
    let statusEl = document.getElementById('gh-sync-status');

    if (!wrapper) {
        const footerLinks = document.querySelector('.footer-links') || document.querySelector('footer');
        if (!footerLinks) return;

        wrapper = document.createElement('span');
        wrapper.id = 'gh-sync-wrapper';
        wrapper.className = 'gh-sync-wrapper';

        const sep = document.createElement('span');
        sep.textContent = '•';
        sep.id = 'gh-sync-sep';

        statusEl = document.createElement('span');
        statusEl.id = 'gh-sync-status';
        statusEl.className = 'ach-progress';
        statusEl.style.cursor = 'pointer';
        statusEl.title = 'Cloud Sync & Backup';
        statusEl.addEventListener('click', showBackupMenuModal);

        wrapper.appendChild(sep);
        wrapper.appendChild(statusEl);
        footerLinks.appendChild(wrapper);
    }

    clearTimeout(syncHideTimer);

    if (state === 'idle') {
        statusEl.innerHTML = `<i class='bx bx-cloud'></i>`;
        wrapper.classList.remove('is-active');
    } else if (state === 'loading') {
        statusEl.innerHTML = `<i class='bx bx-cloud-download bx-flashing' style="color: var(--accent);"></i> Loading...`;
        wrapper.classList.add('is-active');
    } else if (state === 'saving') {
        statusEl.innerHTML = `<i class='bx bx-cloud-upload bx-flashing' style="color: var(--accent);"></i> Saving...`;
        wrapper.classList.add('is-active');
    } else if (state === 'saved') {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        statusEl.innerHTML = `<i class='bx bx-check-circle' style="color: #00b894;"></i> Saved`;
        statusEl.title = `Last saved at ${timeStr}. Click for options.`;
        wrapper.classList.add('is-active');

        syncHideTimer = setTimeout(() => {
            statusEl.innerHTML = `<i class='bx bx-cloud'></i>`;
            wrapper.classList.remove('is-active');
        }, 3000);
    } else if (state === 'error') {
        statusEl.innerHTML = `<i class='bx bx-error-circle' style="color: #e17055;"></i> Sync Error`;
        statusEl.title = message || 'Failed to sync with GitHub. Click for options.';
        wrapper.classList.add('is-active');
    }
}

async function initGitHubSync() {
    const token = localStorage.getItem(GH_TOKEN_KEY);
    const syncBtns = document.querySelectorAll('.gh-sync-btn');

    if (token) {
        syncBtns.forEach(btn => btn.style.display = 'none');
        updateSyncStatus('idle');

        setTimeout(() => {
            if (!isSyncReloading) syncToGitHub(false);
        }, 5000);

        window.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && !isSyncReloading) syncToGitHub(false);
        });
        window.addEventListener('beforeunload', () => {
            if (!isSyncReloading) syncToGitHub(false);
        });
    } else {
        syncBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                showSyncModal(async (inputToken) => {
                    syncBtns.forEach(b => b.style.display = 'none');
                    if (typeof showToast === 'function') showToast('<i class="bx bx-loader-alt bx-spin"></i> Checking cloud data...');

                    try {
                        const res = await fetch('https://api.github.com/gists', {
                            headers: { 'Authorization': `token ${inputToken}` }
                        });

                        if (!res.ok) throw new Error("Invalid token");
                        const gists = await res.json();
                        const existingGist = gists.find(g => g.description === "kiwwij Hub Save Data");

                        if (existingGist) {
                            showConflictModal(
                                async () => {
                                    isSyncReloading = true;
                                    localStorage.setItem(GH_TOKEN_KEY, inputToken);
                                    localStorage.setItem(GH_GIST_ID_KEY, existingGist.id);

                                    const ok = await syncFromGitHub(false);
                                    if (!ok) {
                                        isSyncReloading = false;
                                        return;
                                    }

                                    if (typeof unlockAchievement === 'function') unlockAchievement('cloud_sync');
                                    await syncToGitHub(false);

                                    if (typeof showToast === 'function') showToast('<i class="bx bx-cloud-download"></i> Data loaded! Reloading...');
                                    setTimeout(() => location.reload(), 2000);
                                },
                                async () => {
                                    isSyncReloading = true;
                                    localStorage.setItem(GH_TOKEN_KEY, inputToken);
                                    localStorage.setItem(GH_GIST_ID_KEY, existingGist.id);
                                    if (typeof unlockAchievement === 'function') unlockAchievement('cloud_sync');
                                    await syncToGitHub(false);

                                    if (typeof showToast === 'function') showToast('<i class="bx bx-cloud-upload"></i> Cloud overwritten! Reloading...');
                                    setTimeout(() => location.reload(), 2000);
                                }
                            );
                        } else {
                            localStorage.setItem(GH_TOKEN_KEY, inputToken);
                            if (typeof unlockAchievement === 'function') unlockAchievement('cloud_sync');
                            await syncToGitHub(false);

                            if (typeof showToast === 'function') showToast('<i class="bx bx-cloud-upload"></i> Cloud save created!');
                        }

                    } catch (err) {
                        console.error('Sync error:', err);
                        if (typeof showToast === 'function') showToast('<i class="bx bx-error"></i> Error! Invalid token.');
                        syncBtns.forEach(b => b.style.display = 'flex');
                    }
                });
            });
        });
    }
}

async function syncToGitHub(isManual = false) {
    const token = localStorage.getItem(GH_TOKEN_KEY);
    const gistId = localStorage.getItem(GH_GIST_ID_KEY);
    if (!token) return;

    updateSyncStatus('saving');

    const payload = buildSavePayload();
    const requestData = { files: { "kiwwij_hub_save.json": { content: JSON.stringify(payload, null, 2) } } };

    try {
        let res;
        if (gistId) {
            res = await fetch(`https://api.github.com/gists/${gistId}`, {
                method: 'PATCH',
                headers: { 'Authorization': `token ${token}`, 'Accept': 'application/vnd.github.v3+json' },
                body: JSON.stringify(requestData)
            });
        } else {
            requestData.description = "kiwwij Hub Save Data";
            requestData.public = false;
            res = await fetch('https://api.github.com/gists', {
                method: 'POST',
                headers: { 'Authorization': `token ${token}`, 'Accept': 'application/vnd.github.v3+json' },
                body: JSON.stringify(requestData)
            });
            const data = await res.json();
            if (data.id) localStorage.setItem(GH_GIST_ID_KEY, data.id);
        }

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        updateSyncStatus('saved');
        if (isManual && typeof showToast === 'function') {
            showToast('<i class="bx bx-cloud-upload"></i> Progress saved to GitHub!');
        }
    } catch (err) {
        console.error('GitHub save error:', err);
        updateSyncStatus('error', err.message);
    }
}

async function syncFromGitHub(mergeMode = false) {
    const token = localStorage.getItem(GH_TOKEN_KEY);
    const gistId = localStorage.getItem(GH_GIST_ID_KEY);
    if (!token || !gistId) return false;

    updateSyncStatus('loading');

    try {
        const res = await fetch(`https://api.github.com/gists/${gistId}`, {
            headers: { 'Authorization': `token ${token}` }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();

        if (data.files && data.files['kiwwij_hub_save.json']) {
            const save = JSON.parse(data.files['kiwwij_hub_save.json'].content);
            applyLoadedSave(save, mergeMode);
        }
        updateSyncStatus('saved');
        return true;
    } catch (err) {
        console.error('GitHub load error:', err);
        updateSyncStatus('error', err.message);
        return false;
    }
}

document.addEventListener('DOMContentLoaded', initGitHubSync);