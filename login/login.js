// --- Fluid Particle Background Engine ---
const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let particles = [];
const maxParticles = 55;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor() {
        this.reset(true);
    }

    reset(init = false) {
        this.x = Math.random() * canvas.width;
        this.y = init ? Math.random() * canvas.height : canvas.height + 20;
        this.radius = (Math.random() * 1.5) + 0.8;
        this.speedY = (Math.random() * 0.4) + 0.2;
        this.maxLife = 600;
        this.life = init ? Math.random() * this.maxLife : 0;
        this.baseOpacity = (Math.random() * 0.18) + 0.05;
        this.opacity = 0;
    }

    update() {
        this.y -= this.speedY;
        this.life++;

        if (this.life < 100) {
            this.opacity = (this.life / 100) * this.baseOpacity;
        } else if (this.life > 500) {
            this.opacity = ((this.maxLife - this.life) / 100) * this.baseOpacity;
        } else {
            this.opacity = this.baseOpacity;
        }

        if (this.life >= this.maxLife || this.y < -10) {
            this.reset(false);
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(169, 146, 125, ${this.opacity})`;
        ctx.fill();
    }
}

for (let i = 0; i < maxParticles; i++) {
    particles.push(new Particle());
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animate);
}
animate();

// --- Password Visibility Toggle ---
const toggleIcon = document.getElementById('toggleIcon');
toggleIcon.addEventListener('click', () => {
    const passwordField = document.getElementById('loginPassword');
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        toggleIcon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        passwordField.type = 'password';
        toggleIcon.classList.replace('fa-eye-slash', 'fa-eye');
    }
});

// --- Glassmorphic Toast Helper ---
const toastContainer = document.getElementById('toastContainer');

function dismissToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.style.animation = 'premiumToastOut 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards';
    setTimeout(() => {
        if (toast.parentNode) toast.remove();
    }, 300);
}

function showToast(type, title, message, iconClass) {
    toastContainer.querySelectorAll('.toast-notification').forEach(dismissToast);

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <div class="toast-avatar-wrapper">
            <div class="toast-avatar">
                <i class="${iconClass}"></i>
            </div>
            <div class="toast-badge">
                <i class="fa-solid ${type === 'error' ? 'fa-circle-xmark' : 'fa-circle-check'}"></i>
            </div>
        </div>
        <div class="toast-content">
            <span class="toast-title">${title}</span>
            <span class="toast-subtitle">${message}</span>
        </div>
    `;

    toastContainer.appendChild(toast);
    setTimeout(() => dismissToast(toast), 4000);
}

// --- Login Form Handler (Supports GROUP1@gmail.com + optional backend) ---
const loginForm = document.getElementById('loginForm');
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usernameInput = loginForm.querySelector('input[name="username"]').value.trim();
    const passwordInput = document.getElementById('loginPassword').value;
    const submitBtn = loginForm.querySelector('.btn-primary');

    submitBtn.innerText = 'Authenticating...';
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.7';

    // Predetermined Group 1 account check
    if (usernameInput.toLowerCase() === 'group1@gmail.com' && passwordInput.length > 0) {
        localStorage.setItem('justifyUser', 'GROUP1@gmail.com');
        showToast(
            'success',
            'Welcome to Justify',
            'Signed in as <strong>GROUP1@gmail.com</strong>',
            'fa-solid fa-scale-balanced'
        );
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 1200);
        return;
    }

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });

        if (!response.ok) {
            const errorText = await response.text();
            showToast(
                'error',
                'Authentication Failed',
                errorText || 'Use GROUP1@gmail.com or check your credentials.',
                'fa-solid fa-triangle-exclamation'
            );
            submitBtn.innerText = 'Log in to Justify';
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
            return;
        }

        localStorage.setItem('justifyUser', usernameInput);
        showToast(
            'success',
            'Successfully Logged In',
            `Welcome back, <strong>${usernameInput}</strong>`,
            'fa-solid fa-user'
        );

        setTimeout(() => {
            window.location.href = '../index.html';
        }, 1500);
    } catch (error) {
        console.error('Authentication error:', error);
        showToast(
            'error',
            'Invalid Credentials',
            'Use <strong>GROUP1@gmail.com</strong> to log in to Justify.',
            'fa-solid fa-triangle-exclamation'
        );
        submitBtn.innerText = 'Log in to Justify';
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
    }
});

// --- Google & Discord Buttons ---
window.onload = function () {
    if (window.google && google.accounts && google.accounts.id) {
        google.accounts.id.initialize({
            client_id: '506799222150-cga7bhbl3nuk3r9642ompr3u6ti6gvh6.apps.googleusercontent.com',
            callback: handleGoogleResponse
        });

        const googleBtn = document.getElementById('googleBtn');
        if (googleBtn) {
            googleBtn.addEventListener('click', () => {
                google.accounts.id.prompt();
            });
        }
    }
};

async function handleGoogleResponse(googleResponse) {
    try {
        const response = await fetch('/auth/google/callback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: googleResponse.credential })
        });

        if (!response.ok) {
            const errText = await response.text();
            showToast('error', 'Google Auth Failed', errText || 'Unable to verify Google account.', 'fa-solid fa-circle-xmark');
            return;
        }

        localStorage.setItem('justifyUser', 'GROUP1@gmail.com');
        window.location.href = '../index.html';
    } catch (error) {
        console.error('Google Auth Network Error:', error);
        showToast('error', 'Connection Error', 'Failed to reach authorization server.', 'fa-solid fa-wifi');
    }
}

const discordBtn = document.getElementById('discordBtn');
if (discordBtn) {
    discordBtn.addEventListener('click', () => {
        window.location.href = '/auth/discord';
    });
}

// --- Forgot Password & Recovery Toast ---
const forgotLink = document.querySelector('.forgot-link');
let resendCooldownActive = false;
let cooldownTimer = null;

forgotLink.addEventListener('click', async (e) => {
    e.preventDefault();

    const usernameField = loginForm.querySelector('input[name="username"]');
    const username = usernameField ? usernameField.value.trim() : '';

    if (username === '') {
        showToast(
            'error',
            'Email / ID Required',
            'Enter GROUP1@gmail.com above before requesting password recovery.',
            'fa-solid fa-circle-exclamation'
        );
        if (usernameField) usernameField.focus();
        return;
    }

    executeRecoveryRequest(username);
});

function triggerOAuthToast(username) {
    toastContainer.querySelectorAll('.toast-notification').forEach(dismissToast);

    const toast = document.createElement('div');
    toast.className = 'toast-notification toast-success';
    toast.innerHTML = `
        <div class="toast-avatar-wrapper">
            <div class="toast-avatar">
                <i class="fa-solid fa-envelope-circle-check"></i>
            </div>
            <div class="toast-badge">
                <i class="fa-solid fa-circle-check"></i>
            </div>
        </div>
        <div class="toast-content">
            <span class="toast-title">Change password link sent!</span>
            <span class="toast-subtitle">A recovery link has been dispatched for <strong>${username}</strong>.</span>
            <div class="toast-actions-row">
                <button type="button" id="resendToastBtn" class="toast-action-btn">
                    <i class="fa-solid fa-rotate-right"></i> Resend Email?
                </button>
                <button type="button" id="closeToastBtn" class="toast-action-btn">
                    <i class="fa-solid fa-xmark"></i> Dismiss
                </button>
            </div>
        </div>
    `;

    toastContainer.appendChild(toast);

    const closeBtn = toast.querySelector('#closeToastBtn');
    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissToast(toast);
    });

    const resendBtn = toast.querySelector('#resendToastBtn');
    if (resendCooldownActive) {
        resendBtn.disabled = true;
    }

    resendBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (resendCooldownActive) return;

        resendCooldownActive = true;
        resendBtn.disabled = true;

        let timeLeft = 30;
        resendBtn.innerText = `Wait ${timeLeft}s`;

        cooldownTimer = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 0) {
                clearInterval(cooldownTimer);
                resendCooldownActive = false;
                if (resendBtn) {
                    resendBtn.disabled = false;
                    resendBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Resend Email?';
                }
            } else {
                resendBtn.innerText = `Wait ${timeLeft}s`;
            }
        }, 1000);

        executeRecoveryRequest(username, true);
    });

    setTimeout(() => dismissToast(toast), 6000);
}

async function executeRecoveryRequest(username, isResend = false) {
    if (isResend && resendCooldownActive) return;

    try {
        const response = await fetch(`/api/auth/request-recovery?username=${encodeURIComponent(username)}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showToast('error', 'Recovery Denied', data.error || 'Unable to handle account routing.', 'fa-solid fa-shield-halved');
            return;
        }

        if (data.authMethod === 'manual') {
            const recoveryToken = `RECOVERY_${btoa(username).substring(0, 8)}_${data.deviceToken.substring(0, 12)}`.toUpperCase();
            await navigator.clipboard.writeText(`Hi support, I need to reset my Justify password. Account: ${username}, Recovery Token: ${recoveryToken}`);

            showToast(
                'success',
                'Token Copied!',
                'Your Justify recovery token has been copied to your clipboard.',
                'fa-solid fa-clipboard-list'
            );
        } else if (data.authMethod === 'oauth') {
            triggerOAuthToast(username);
        }
    } catch (err) {
        if (username.toLowerCase() === 'group1@gmail.com') {
            triggerOAuthToast(username);
            return;
        }
        showToast('error', 'Server Connection Fault', 'Failed to communicate with verification server.', 'fa-solid fa-wifi');
    }
}
