// ASG SHOP Careers 2027

const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbyAZtiQ2lUFzPYoRSF8CIzsAr2dEn8XABVRroiERBMAdu6jpyT1Wcf1YWMYnlkXDHjl/exec';

const MAX_CV_SIZE_MB = 5;

// Normalizes Bangladeshi numbers to +880XXXXXXXXXX.
// Accepts 01XXXXXXXXX, 1XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX (spaces/dashes allowed).
function normalizePhone(raw) {
    const digits = raw.replace(/\D/g, '');
    if (raw.trim().startsWith('+') && !digits.startsWith('880')) {
        return '+' + digits; // keep non-BD international numbers as entered
    }
    const local = digits.replace(/^880/, '').replace(/^0+/, '');
    return '+880' + local;
}

// BD numbers: +880 followed by 10 digits. Other countries: 8-15 digits (E.164).
function isValidPhone(normalized) {
    const digits = normalized.replace(/\D/g, '');
    if (digits.startsWith('880')) return /^8801\d{9}$/.test(digits);
    return digits.length >= 8 && digits.length <= 15;
}

function validateCv(file) {
    if (!file) return 'Please attach your CV as a PDF.';
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) return 'Your CV must be a PDF file.';
    if (file.size > MAX_CV_SIZE_MB * 1024 * 1024) {
        return `Your CV is larger than ${MAX_CV_SIZE_MB} MB. Please upload a smaller PDF.`;
    }
    return '';
}

function readAsBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Could not read your CV file. Please try again.'));
        reader.readAsDataURL(file);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasIO = 'IntersectionObserver' in window;

    /* ---------- Nav ---------- */
    const nav = $('#nav');
    const toggle = $('.nav-toggle');
    const navLinks = $('#navLinks');

    const closeMenu = () => {
        navLinks.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
    };

    toggle.addEventListener('click', () => {
        const open = navLinks.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', navLinks).forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (hasIO) {
        const links = $$('a', navLinks);
        const spy = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach(s => spy.observe(s));
    }

    /* ---------- Reveal on scroll + count-up ---------- */
    const countUp = el => {
        const target = parseFloat(el.dataset.count);
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const final = el.textContent;
        const start = performance.now();
        const duration = 1400;
        const step = now => {
            const t = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = t < 1 ? (target * eased).toFixed(decimals) + suffix : final;
            if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    const reveals = $$('.reveal');
    if (!hasIO || reduceMotion) {
        reveals.forEach(el => el.classList.add('in'));
    } else {
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('in');
                const counter = entry.target.querySelector('[data-count]');
                if (counter) countUp(counter);
                obs.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        reveals.forEach(el => io.observe(el));
    }

    /* ---------- Milestone filter ---------- */
    const filters = $$('.filter');
    const timelineItems = $$('.timeline > li');
    filters.forEach(btn => btn.addEventListener('click', () => {
        const year = btn.dataset.filter;
        filters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        timelineItems.forEach(li => {
            const y = li.dataset.year;
            li.hidden = !(year === 'all' || y === 'always' || y === year);
        });
    }));

    /* ---------- Role buttons pre-select the form ---------- */
    $$('[data-apply]').forEach(btn => btn.addEventListener('click', () => {
        const radio = $(`input[name="position"][value="${btn.dataset.apply}"]`);
        if (radio) {
            radio.checked = true;
            $('.seg').classList.remove('invalid');
        }
        $('#apply').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        setTimeout(() => $('#name').focus({ preventScroll: true }), reduceMotion ? 0 : 700);
    }));

    /* ---------- Mobile sticky CTA ---------- */
    const cta = $('.mobile-cta');
    if (cta && hasIO) {
        const visible = new Map();
        const ctaObserver = new IntersectionObserver(entries => {
            entries.forEach(e => visible.set(e.target, e.isIntersecting));
            cta.classList.toggle('show', ![...visible.values()].some(Boolean));
        });
        [$('.hero'), $('#apply'), $('.footer')].forEach(el => el && ctaObserver.observe(el));
    }

    /* ---------- Application form ---------- */
    const form = $('#applicationForm');
    const success = $('#successMessage');
    const errorBox = $('#formError');
    const submitBtn = $('.submit-btn', form);
    const btnLabel = $('.btn-label', submitBtn);
    const cvInput = $('#cvFile');
    const drop = $('#drop');
    const dropTitle = $('.drop-title', drop);
    const dropHint = $('.drop-hint', drop);
    const DROP_TITLE_HTML = dropTitle.innerHTML;
    const DROP_HINT_TEXT = dropHint.textContent;

    const showError = msg => {
        errorBox.textContent = msg;
        errorBox.hidden = false;
    };
    const clearError = () => {
        errorBox.hidden = true;
        errorBox.textContent = '';
    };
    const markField = (input, ok) => {
        const field = input.closest('.field');
        field.classList.toggle('valid', ok === true);
        field.classList.toggle('invalid', ok === false);
    };

    const updateDrop = () => {
        const file = cvInput.files[0];
        const err = file ? validateCv(file) : '';
        drop.classList.toggle('has-file', !!file && !err);
        drop.classList.toggle('invalid', !!err);
        if (file) {
            dropTitle.textContent = file.name;
            const size = file.size >= 1024 * 1024
                ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
                : `${Math.max(1, Math.round(file.size / 1024))} KB`;
            dropHint.textContent = err || `${size} · click to change`;
        } else {
            dropTitle.innerHTML = DROP_TITLE_HTML;
            dropHint.textContent = DROP_HINT_TEXT;
        }
        if (err) showError(err); else clearError();
    };

    cvInput.addEventListener('change', updateDrop);
    ['dragenter', 'dragover'].forEach(type => drop.addEventListener(type, e => {
        e.preventDefault();
        drop.classList.add('dragover');
    }));
    ['dragleave', 'dragend', 'drop'].forEach(type => drop.addEventListener(type, e => {
        e.preventDefault();
        drop.classList.remove('dragover');
    }));
    drop.addEventListener('drop', e => {
        const file = e.dataTransfer && e.dataTransfer.files[0];
        if (!file) return;
        try {
            const dt = new DataTransfer();
            dt.items.add(file);
            cvInput.files = dt.files;
        } catch (_) { /* very old browsers: fall back to the picker */ }
        updateDrop();
    });

    const emailInput = $('#email');
    const phoneInput = $('#phone');
    emailInput.addEventListener('input', () => markField(emailInput, emailInput.value ? emailInput.validity.valid : null));
    phoneInput.addEventListener('input', () => markField(phoneInput, phoneInput.value ? isValidPhone(normalizePhone(phoneInput.value)) : null));
    ['name', 'district'].forEach(id => {
        const input = $('#' + id);
        input.addEventListener('input', () => { if (input.value.trim()) markField(input, null); });
    });
    $$('input[name="position"]').forEach(r => r.addEventListener('change', () => $('.seg').classList.remove('invalid')));

    const setLoading = loading => {
        submitBtn.disabled = loading;
        submitBtn.classList.toggle('loading', loading);
        btnLabel.textContent = loading ? 'Submitting…' : 'Send application';
    };

    form.addEventListener('submit', async e => {
        e.preventDefault();
        clearError();

        const nameInput = $('#name');
        const districtInput = $('#district');
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = normalizePhone(phoneInput.value);
        const district = districtInput.value.trim();
        const checked = $('input[name="position"]:checked');
        const position = checked ? checked.value : '';
        const file = cvInput.files[0];

        const problems = [];
        if (!position) { $('.seg').classList.add('invalid'); problems.push('choose Full-time or Internship'); }
        if (!name) { markField(nameInput, false); problems.push('enter your name'); }
        if (!email || !emailInput.validity.valid) { markField(emailInput, false); problems.push('enter a valid email'); }
        if (!isValidPhone(phone)) { markField(phoneInput, false); problems.push('enter a valid phone number'); }
        if (!district) { markField(districtInput, false); problems.push('enter your district'); }
        const cvError = validateCv(file);

        if (problems.length) {
            const list = problems.join(', ').replace(/, ([^,]*)$/, ' and $1');
            showError(`Please ${list}.`);
            return;
        }
        if (cvError) {
            drop.classList.add('invalid');
            showError(cvError);
            return;
        }

        setLoading(true);
        try {
            const base64 = await readAsBase64(file);
            const body = new URLSearchParams();
            body.append('name', name);
            body.append('email', email);
            body.append('phone', phone);
            body.append('position', position);
            body.append('district', district);
            body.append('cv_filename', file.name);
            body.append('cv_mimeType', file.type || 'application/pdf');
            body.append('cv_file', base64);

            const res = await fetch(WEB_APP_URL, { method: 'POST', body });
            if (!res.ok) throw new Error('Network error: ' + res.status);
            const data = await res.json();
            if (data.status !== 'ok') throw new Error(data.message || 'Submission failed');

            form.reset();
            $$('.field').forEach(f => f.classList.remove('valid', 'invalid'));
            updateDrop();
            form.hidden = true;
            success.hidden = false;
            success.focus({ preventScroll: true });
            success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        } catch (err) {
            console.error(err);
            showError('Something went wrong. Please try again, or email your CV to join@asgshop.com.bd.');
        } finally {
            setLoading(false);
        }
    });
});
