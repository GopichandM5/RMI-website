/**
 * Raviteja Metal Industries - Interactive Scripts
 * Pure Vanilla JavaScript (Fast, Lightweight & Performance Optimized)
 */

// Google Apps Script web app endpoint that writes enquiries to the Google Sheet
const GOOGLE_SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx_okvl3Ok1_k4XzNNsVu49b8C8WKlDiwTOS-pKAzRNgYN_mMlMTri7fbktnG6Orf9Rvw/exec';

document.addEventListener('DOMContentLoaded', () => {

    // 1. Dynamic Copyright Year
    const currentYearSpan = document.getElementById('currentYear');
    if (currentYearSpan) {
        currentYearSpan.textContent = new Date().getFullYear();
    }

    // 2. Mobile Navigation Menu Toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            const isActive = mobileMenuBtn.classList.toggle('active');
            navLinks.classList.toggle('active');
            document.body.style.overflow = isActive ? 'hidden' : '';
        });

        // Close menu on link click
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenuBtn.classList.remove('active');
                navLinks.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
    }

    // 3. Navbar Scroll Shadow Effect
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }, { passive: true });

    // 4. Back To Top Button
    const backToTopBtn = document.getElementById('backToTop');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 450) {
                backToTopBtn.classList.add('show');
            } else {
                backToTopBtn.classList.remove('show');
            }
        }, { passive: true });

        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    // 5. Active Link Highlight on Scroll (ScrollSpy)
    const sections = document.querySelectorAll('section[id]');
    const navItems = document.querySelectorAll('.nav-link');

    const updateActiveNav = () => {
        const scrollPosition = window.scrollY + 140;

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');

            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                navItems.forEach(item => {
                    item.classList.remove('active');
                    if (item.getAttribute('href') === `#${sectionId}`) {
                        item.classList.add('active');
                    }
                });
            }
        });
    };

    window.addEventListener('scroll', updateActiveNav, { passive: true });

    // 6. Smooth Scroll with Nav Height Offset
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const navHeight = navbar ? navbar.offsetHeight + 10 : 70;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - navHeight;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // 7. Contact / Quotation Form Handling with Validation + Google Sheets
    const contactForm = document.getElementById('contactForm');
    const submitBtn = document.getElementById('submitBtn');
    const formFeedback = document.getElementById('formFeedback');

    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Clear previous errors
            clearFormErrors();

            const name = document.getElementById('userName');
            const phone = document.getElementById('userPhone');
            const email = document.getElementById('userEmail');
            const category = document.getElementById('machineryCategory');
            const message = document.getElementById('userMessage');

            let isValid = true;

            // Name Validation
            if (name.value.trim().length < 3) {
                showError('nameError', name, 'Please enter your full name (at least 3 characters).');
                isValid = false;
            }

            // Phone Validation: 10-digit Indian mobile, optional +91 or 0 prefix
            const phoneDigits = phone.value.replace(/[\s-]/g, '');
            if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(phoneDigits)) {
                showError('phoneError', phone, 'Please enter a valid 10-digit mobile or WhatsApp number.');
                isValid = false;
            }

            // Email (optional, but must be valid if filled in)
            if (email.value.trim() && !email.checkValidity()) {
                showError('emailError', email, 'Please enter a valid email address.');
                isValid = false;
            }

            // Equipment Validation
            if (!category.value) {
                showError('categoryError', category, 'Please choose which equipment you need.');
                isValid = false;
            }

            // Message Validation
            if (message.value.trim().length < 5) {
                showError('messageError', message, 'Please provide a short description of your requirements.');
                isValid = false;
            }

            if (!isValid) return;

            const payload = {
                name: name.value.trim(),
                phone: phone.value.trim(),
                email: email.value.trim(),
                category: category.value,
                message: message.value.trim(),
                page: window.location.href,
                submittedAt: new Date().toISOString()
            };

            setSubmittingState(true);

            try {
                // text/plain avoids a CORS preflight, which Apps Script does not handle
                const response = await fetch(GOOGLE_SHEET_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify(payload)
                });

                const result = await response.json();
                if (result.result !== 'success') {
                    throw new Error(result.error || 'Unknown server error');
                }

                formFeedback.style.display = 'block';
                formFeedback.className = 'form-feedback success';
                formFeedback.innerHTML = `
                    <strong>Thank you, ${escapeHtml(payload.name)}!</strong><br>
                    Your inquiry for <em>${escapeHtml(payload.category)}</em> has been received. Our engineering team will contact you shortly at <strong>${escapeHtml(payload.phone)}</strong>.
                `;
                contactForm.reset();

            } catch (err) {
                console.error('Enquiry submission failed:', err);
                formFeedback.style.display = 'block';
                formFeedback.className = 'form-feedback error';
                formFeedback.textContent = 'Sorry, we could not send your request. Please try again or call +91 91821 84616.';

            } finally {
                setSubmittingState(false);
            }

            // Auto hide feedback after 8 seconds
            setTimeout(() => {
                formFeedback.style.display = 'none';
                formFeedback.className = 'form-feedback';
            }, 8000);
        });
    }

    function showError(elementId, inputElement, message) {
        const errSpan = document.getElementById(elementId);
        if (errSpan) errSpan.textContent = message;
        if (inputElement) inputElement.classList.add('error');
    }

    function clearFormErrors() {
        document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
        document.querySelectorAll('.form-group input, .form-group select, .form-group textarea').forEach(el => el.classList.remove('error'));
        if (formFeedback) {
            formFeedback.style.display = 'none';
            formFeedback.className = 'form-feedback';
        }
    }

    function setSubmittingState(isSubmitting) {
        if (!submitBtn) return;
        const btnText = submitBtn.querySelector('span');
        const spinner = submitBtn.querySelector('.btn-spinner');

        submitBtn.disabled = isSubmitting;
        if (isSubmitting) {
            if (btnText) btnText.textContent = 'Submitting Request...';
            if (spinner) spinner.style.display = 'inline-block';
        } else {
            if (btnText) btnText.textContent = 'Submit Quotation Request';
            if (spinner) spinner.style.display = 'none';
        }
    }

    function escapeHtml(str) {
        return str.replace(/[&<>'"]/g,
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }
});

// Helper function to prefill machinery selection from product cards
function prefillProduct(productName) {
    const categorySelect = document.getElementById('machineryCategory');
    if (categorySelect) {
        for (let i = 0; i < categorySelect.options.length; i++) {
            if (categorySelect.options[i].value === productName) {
                categorySelect.selectedIndex = i;
                break;
            }
        }
    }
}