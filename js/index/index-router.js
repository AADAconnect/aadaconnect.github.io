        (function() {
            const isReturning =
                localStorage.getItem('remembered_user') ||
                localStorage.getItem('rememberMe') === 'true';

            const destination = isReturning ? 'dashboard.html' : 'login.html';
            const label = isReturning ? 'Open Dashboard' : 'Get Started';

            const ctaLabel = document.getElementById('ctaLabel');
            const ctaFooterLabel = document.getElementById('ctaFooterLabel');
            const ctaBtn = document.getElementById('ctaBtn');

            ctaLabel.textContent = label;
            ctaFooterLabel.textContent = label;

            ctaBtn.addEventListener('click', () => {
                window.location.href = destination;
            });

            window.addEventListener('storage', (e) => {
                if (e.key === 'remembered_user' || e.key === 'rememberMe') {
                    location.reload();
                }
            });
        })();
    
