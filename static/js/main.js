/**
 * Vanilla JS SPA Engine for SSR Hybrid Apps
 */

const mainContent = document.getElementById('main-content');
const loadingIndicator = document.getElementById('loading-indicator');
const navLinks = document.querySelectorAll('.nav-link');

// 1. Module Loader (remains same)
async function loadModule(moduleName) {
    if (!moduleName) return;
    
    // Security: Allow only alphanumeric characters, hyphens, and underscores
    if (!/^[a-zA-Z0-9_-]+$/.test(moduleName)) {
        console.warn(`[Security] Invalid module name blocked: ${moduleName}`);
        return;
    }

    try {
        const module = await import(`/static/js/pages/${moduleName}.js`);
        if (module && typeof module.init === 'function') {
            module.init();
        }
    } catch (err) {
        console.warn(`[Module] No init for ${moduleName}:`, err);
    }
}

// 2. Navigation Core
async function navigateTo(url, pushState = true) {
    // Security: Ensure the URL is from the same origin
    const targetUrl = new URL(url, window.location.origin);
    if (targetUrl.origin !== window.location.origin) {
        // If external, let the browser handle it normally
        window.location.href = url;
        return;
    }

    loadingIndicator.style.display = 'block';
    mainContent.classList.add('loading');
    
    try {
        const response = await fetch(url, {
            headers: { 'X-Requested-With': 'fetch' }
        });
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const html = await response.text();
        
        // Use temporary container to parse partial HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;

        // Extract metadata from data-attributes in the partial
        const article = tempDiv.querySelector('article');
        if (article) {
            const nextTitle = article.getAttribute('data-title');
            const nextCss = article.getAttribute('data-css');
            const nextModule = article.getAttribute('data-module');

            // Update Title
            if (nextTitle) document.title = nextTitle;

            // Handle CSS Swapping with FOUC prevention
            if (nextCss) {
                const currentStyle = document.getElementById('page-style');
                if (!currentStyle || currentStyle.href !== nextCss) {
                    await new Promise((resolve) => {
                        const link = document.createElement('link');
                        link.rel = 'stylesheet';
                        link.href = nextCss;
                        link.id = 'page-style';
                        link.onload = resolve;
                        link.onerror = resolve; // Continue even if load fails
                        
                        if (currentStyle) {
                            currentStyle.parentNode.replaceChild(link, currentStyle);
                        } else {
                            document.head.appendChild(link);
                        }
                    });
                }
            }

            // Swap Main Content
            mainContent.innerHTML = tempDiv.innerHTML;
            
            // Update Sidebar Active State
            updateSidebar(url);

            // Load Page Logic (JS Module)
            loadModule(nextModule);
        } else {
            // Fallback for non-article partials
            mainContent.innerHTML = html;
        }
        
        if (pushState) {
            window.history.pushState({}, '', url);
        }
    } catch (err) {
        console.error('Navigation error:', err);
        // On fatal error, consider full page reload
        // window.location.href = url;
    } finally {
        loadingIndicator.style.display = 'none';
        setTimeout(() => mainContent.classList.remove('loading'), 50);
    }
}

// 3. Helper: Update Sidebar Styles
function updateSidebar(url) {
    // Current target path normalized (e.g., "/about")
    const targetPath = new URL(url, window.location.origin).pathname;
    
    // Re-select links to ensure we have current DOM state
    const links = document.querySelectorAll('.nav-link');
    
    links.forEach(link => {
        const linkPath = new URL(link.getAttribute('href'), window.location.origin).pathname;
        if (linkPath === targetPath) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// 4. Global Event Listeners
document.addEventListener('click', (e) => {
    const link = e.target.closest('.nav-link');
    if (link) {
        e.preventDefault();
        navigateTo(link.getAttribute('href'));
    }
});

window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname, false);
});

// 5. Initial Run (Hydrate)
document.addEventListener('DOMContentLoaded', () => {
    const article = document.querySelector('article[data-module]');
    if (article) {
        loadModule(article.getAttribute('data-module'));
    }
});
