/* ============================================
   VOICE OF COUNSEL - Main JavaScript
   ============================================ */

document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initMobileNav();
    initScrollAnimations();
    initForms();
    initMediaQuotesAnimation();
});

/* ---------- Media Quotes Deck Animation ---------- */
function initMediaQuotesAnimation() {
    const section = document.querySelector('.media-quotes-section');
    const cards = document.querySelectorAll('.media-quote-card');

    if (!section || !cards.length) return;

    const totalCards = cards.length;

    // Each card has: initial scattered position and final stacked position
    // Cards start scattered and come together ONE AT A TIME as you scroll
    const cardConfigs = [
        { initX: 0, initY: -300, initRotate: -8, initScale: 0.85 },   // Card 0 - comes from top
        { initX: 250, initY: -150, initRotate: 12, initScale: 0.85 },  // Card 1 - comes from top-right
        { initX: -250, initY: 0, initRotate: -10, initScale: 0.85 },   // Card 2 - comes from left
        { initX: 200, initY: 150, initRotate: 8, initScale: 0.85 },    // Card 3 - comes from bottom-right
        { initX: -150, initY: 250, initRotate: -6, initScale: 0.85 }   // Card 4 - comes from bottom-left
    ];

    // Final stacked positions (slight rotation offsets for deck effect)
    const stackConfigs = [
        { x: 0, y: 0, rotate: -2, scale: 1 },    // Bottom of deck
        { x: 0, y: -8, rotate: 1, scale: 1 },
        { x: 0, y: -16, rotate: -1, scale: 1 },
        { x: 0, y: -24, rotate: 2, scale: 1 },
        { x: 0, y: -32, rotate: 0, scale: 1 }    // Top of deck
    ];

    // Apply initial state - all cards scattered
    cards.forEach((card, index) => {
        const config = cardConfigs[index];
        if (config) {
            card.style.transform = `translate(calc(-50% + ${config.initX}px), calc(-50% + ${config.initY}px)) rotate(${config.initRotate}deg) scale(${config.initScale})`;
            card.style.opacity = '0.7';
        }
    });

    // Scroll-driven animation - cards stack ONE AT A TIME
    function updateCardPositions() {
        const rect = section.getBoundingClientRect();
        const sectionTop = rect.top;
        const sectionHeight = rect.height;
        const windowHeight = window.innerHeight;

        // Overall scroll progress through the section (0 to 1)
        const scrollStart = windowHeight * 0.5;
        const scrollEnd = -sectionHeight * 0.3;
        const scrollRange = scrollStart - scrollEnd;

        let overallProgress = (scrollStart - sectionTop) / scrollRange;
        overallProgress = Math.max(0, Math.min(1, overallProgress));

        // Each card gets its own slice of the scroll progress
        // Card 0: 0-0.2, Card 1: 0.2-0.4, Card 2: 0.4-0.6, etc.
        const progressPerCard = 1 / totalCards;

        cards.forEach((card, index) => {
            const config = cardConfigs[index];
            const stack = stackConfigs[index];
            if (!config || !stack) return;

            // Calculate this card's individual progress
            const cardStartProgress = index * progressPerCard;
            const cardEndProgress = (index + 1) * progressPerCard;

            let cardProgress = (overallProgress - cardStartProgress) / progressPerCard;
            cardProgress = Math.max(0, Math.min(1, cardProgress));

            // Apply easing (ease-out quad for smooth landing)
            const easedProgress = 1 - Math.pow(1 - cardProgress, 2);

            // Interpolate from scattered to stacked position
            const currentX = config.initX * (1 - easedProgress) + stack.x * easedProgress;
            const currentY = config.initY * (1 - easedProgress) + stack.y * easedProgress;
            const currentRotate = config.initRotate * (1 - easedProgress) + stack.rotate * easedProgress;
            const currentScale = config.initScale * (1 - easedProgress) + stack.scale * easedProgress;
            const currentOpacity = 0.7 + (0.3 * easedProgress);

            card.style.transform = `translate(calc(-50% + ${currentX}px), calc(-50% + ${currentY}px)) rotate(${currentRotate}deg) scale(${currentScale})`;
            card.style.opacity = currentOpacity.toString();

            // Update z-index based on stacking order
            card.style.zIndex = (index + 1).toString();
        });
    }

    // Throttled scroll handler using requestAnimationFrame
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => {
                updateCardPositions();
                ticking = false;
            });
            ticking = true;
        }
    });

    // Initial position check
    updateCardPositions();
}


/* ---------- Header Scroll Behavior ---------- */
function initHeader() {
    const header = document.querySelector('.header');
    if (!header) return;

    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;

        if (currentScroll > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }

        lastScroll = currentScroll;
    });
}

/* ---------- Mobile Navigation ---------- */
function initMobileNav() {
    const toggle = document.querySelector('.mobile-toggle');
    const mobileNav = document.querySelector('.mobile-nav');

    if (!toggle || !mobileNav) return;

    toggle.addEventListener('click', () => {
        mobileNav.classList.toggle('active');
        toggle.classList.toggle('active');
        document.body.classList.toggle('nav-open');
    });

    // Close mobile nav when clicking a link
    const links = mobileNav.querySelectorAll('a');
    links.forEach(link => {
        link.addEventListener('click', () => {
            mobileNav.classList.remove('active');
            toggle.classList.remove('active');
            document.body.classList.remove('nav-open');
        });
    });
}

/* ---------- Scroll Animations ---------- */
function initScrollAnimations() {
    const reveals = document.querySelectorAll('.reveal');

    if (!reveals.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    reveals.forEach(el => observer.observe(el));
}

/* ---------- Form Handling ---------- */
function initForms() {
    const forms = document.querySelectorAll('form[data-validate]');

    forms.forEach(form => {
        // Set form load timestamp for bot detection
        const timestampField = form.querySelector('input[name="formLoadTime"]');
        if (timestampField) {
            timestampField.value = Date.now();
        }

        form.addEventListener('submit', handleFormSubmit);
    });
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : '';

    // SPAM PROTECTION: Check honeypot field
    const honeypot = form.querySelector('input[name="website"]');
    if (honeypot && honeypot.value) {
        // Bot detected - silently fail without alerting the bot
        console.log('Spam detected');
        form.innerHTML = `
            <div class="form-success">
                <div class="form-success-icon">✓</div>
                <h4>Thank You!</h4>
                <p>We'll be in touch soon.</p>
            </div>
        `;
        return;
    }

    // SPAM PROTECTION: Check submission time (must be > 3 seconds)
    const formLoadTime = formData.get('formLoadTime');
    if (formLoadTime) {
        const timeDiff = Date.now() - parseInt(formLoadTime);
        if (timeDiff < 3000) {
            // Too fast - likely a bot
            console.log('Spam detected - too fast');
            form.innerHTML = `
                <div class="form-success">
                    <div class="form-success-icon">✓</div>
                    <h4>Thank You!</h4>
                    <p>We'll be in touch soon.</p>
                </div>
            `;
            return;
        }
    }

    // Basic validation
    let isValid = true;
    const required = form.querySelectorAll('[required]');

    required.forEach(field => {
        if (!field.value.trim()) {
            isValid = false;
            field.classList.add('error');
        } else {
            field.classList.remove('error');
        }
    });

    // Email validation
    const emailField = form.querySelector('input[type="email"]');
    if (emailField && emailField.value) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(emailField.value)) {
            isValid = false;
            emailField.classList.add('error');
        }
    }

    if (!isValid) {
        return;
    }

    // Show loading state
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
    }

    // Determine form type based on form fields
    const isContactForm = form.querySelector('#message') !== null;
    const formType = isContactForm ? 'contact' : 'demo';

    // Collect form data into an object
    const formDataObj = {};
    formData.forEach((value, key) => {
        formDataObj[key] = value;
    });

    try {
        // Send to serverless function (supports both Vercel and Netlify)
        const apiEndpoint = window.location.hostname.includes('vercel') || window.location.hostname.includes('voiceofcounsel')
            ? '/api/send-email'
            : '/.netlify/functions/send-email';

        const response = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                formType: formType,
                formData: formDataObj
            })
        });

        if (!response.ok) {
            throw new Error('Failed to send');
        }

        // Show success message
        const successMessage = isContactForm
            ? "We'll be in touch within 24 hours."
            : "We'll be in touch within 24 hours to schedule your personalized demo.";

        form.innerHTML = `
            <div class="form-success">
                <div class="form-success-icon">✓</div>
                <h4>Thank You!</h4>
                <p>${successMessage}</p>
            </div>
        `;

    } catch (error) {
        console.error('Form submission error:', error);

        // Show error message and re-enable button
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
        }

        // Show user-friendly error
        const errorDiv = document.createElement('div');
        errorDiv.className = 'form-error';
        errorDiv.style.cssText = 'color: #e74c3c; padding: 10px; margin-top: 10px; background: rgba(231, 76, 60, 0.1); border-radius: 8px; text-align: center;';
        errorDiv.textContent = 'There was an error sending your message. Please try again or email us directly at hello@voiceofcounsel.com';

        // Remove any existing error message
        const existingError = form.querySelector('.form-error');
        if (existingError) {
            existingError.remove();
        }

        form.appendChild(errorDiv);
    }
}

/* ---------- Smooth Scroll for Anchor Links ---------- */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href === '#') return;

        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
            const targetPosition = target.offsetTop - headerHeight;

            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    });
});

/* ---------- Counter Animation ---------- */
function animateCounter(element, target, duration = 2000) {
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

/* ---------- Lazy Load Images ---------- */
if ('IntersectionObserver' in window) {
    const lazyImages = document.querySelectorAll('img[data-src]');

    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
            }
        });
    });

    lazyImages.forEach(img => imageObserver.observe(img));
}
