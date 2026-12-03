function switchTab(tabName, evt) {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
        tab.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    const activeTab = (evt?.currentTarget || evt?.target || event.target);
    activeTab.classList.add('active');
    activeTab.setAttribute('aria-selected', 'true');
    document.getElementById(tabName).classList.add('active');
}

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

async function handleSubmit(event) {
    event.preventDefault();

    const form = document.getElementById('applicationForm');
    const successMessage = document.getElementById('successMessage');
    const submitBtn = form.querySelector('button[type="submit"]');
    const cvInput = document.getElementById('cvFile');
    const originalBtnHTML = submitBtn.innerHTML;

    function resetButton() {
        submitBtn.disabled = false;
        submitBtn.style.opacity = '';
        submitBtn.style.cursor = '';
        submitBtn.innerHTML = originalBtnHTML;
    }

    successMessage.classList.remove('show');
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.6';
    submitBtn.style.cursor = 'wait';
    submitBtn.textContent = 'Submitting...';

    const file = cvInput.files[0];
    if (!file) {
        alert('Please upload your CV.');
        resetButton();
        return;
    }

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
        alert('Please upload your CV as a PDF file.');
        resetButton();
        return;
    }

    if (file.size > MAX_CV_SIZE_MB * 1024 * 1024) {
        alert(`Your CV is larger than ${MAX_CV_SIZE_MB} MB. Please upload a smaller PDF.`);
        resetButton();
        return;
    }

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = normalizePhone(document.getElementById('phone').value);
    const position = document.getElementById('positionType').value;
    const district = document.getElementById('district').value.trim();

    if (!name || !email || !position || !district) {
        alert('Please fill in all required fields.');
        resetButton();
        return;
    }

    if (!isValidPhone(phone)) {
        alert('Please enter a valid phone number.');
        resetButton();
        return;
    }

    const reader = new FileReader();

    reader.onerror = () => {
        alert('Could not read your CV file. Please try again.');
        resetButton();
    };

    reader.onload = async () => {
        try {
            const base64 = reader.result.split(',')[1];

            const body = new URLSearchParams();
            body.append('name', name);
            body.append('email', email);
            body.append('phone', phone);
            body.append('position', position);
            body.append('district', district);
            body.append('cv_filename', file.name);
            body.append('cv_mimeType', file.type || 'application/pdf');
            body.append('cv_file', base64);
            const res = await fetch(WEB_APP_URL, {
                method: 'POST',
                body
            });

            if (!res.ok) {
                throw new Error('Network error: ' + res.status);
            }

            const data = await res.json();
            if (data.status !== 'ok') throw new Error(data.message || 'Submission failed');

            form.reset();
            form.querySelectorAll('input').forEach(input => { input.style.borderColor = ''; });
            successMessage.classList.add('show');
            successMessage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            setTimeout(() => {
                successMessage.classList.remove('show');
            }, 10000);

        } catch (err) {
            console.error(err);
            alert('Something went wrong. Please try again, or email your CV to join@asgshop.com.bd.');
        } finally {
            resetButton();
        }
    };

    reader.readAsDataURL(file);
}


document.addEventListener('DOMContentLoaded', function () {
    const highlightItems = document.querySelectorAll('.highlight-item');
    highlightItems.forEach(item => {
        item.addEventListener('mouseenter', function () {
            this.style.transform = 'scale(1.05)';
            this.style.transition = 'transform 0.3s ease';
        });
        item.addEventListener('mouseleave', function () {
            this.style.transform = 'scale(1)';
        });
    });
    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('focus', function () {
            if (this.parentElement) {
                this.parentElement.style.transform = 'scale(1.02)';
                this.parentElement.style.transition = 'transform 0.2s ease';
            }
        });
        input.addEventListener('blur', function () {
            if (this.parentElement) {
                this.parentElement.style.transform = 'scale(1)';
            }
        });
    });

    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('input', function () {
            if (this.validity.valid) {
                this.style.borderColor = '#10b981';
            } else if (this.value) {
                this.style.borderColor = '#ef4444';
            } else {
                this.style.borderColor = '';
            }
        });
    }

    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function () {
            if (!this.value) {
                this.style.borderColor = '';
            } else if (isValidPhone(normalizePhone(this.value))) {
                this.style.borderColor = '#10b981';
            } else {
                this.style.borderColor = '#ef4444';
            }
        });
    }
});
