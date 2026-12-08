(function () {
    const START_YEAR = 2026;
    const MAX_YEAR = 2031;

    function updateCopyright() {
        const el = document.getElementById('copyright-years');
        if (!el) return;

        const currentYear = Math.min(new Date().getFullYear(), MAX_YEAR);
        el.textContent = currentYear > START_YEAR
            ? `${START_YEAR}\u2013${currentYear}`
            : `${START_YEAR}`;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateCopyright);
    } else {
        updateCopyright();
    }
})();