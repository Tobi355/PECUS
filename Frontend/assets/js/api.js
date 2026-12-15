const PECUS_API_BASE_URL = window.PECUS_API_BASE_URL || 'http://localhost:8000/api';

class PecusApiClient {
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(/\/$/, '');
    }

    getToken() {
        return localStorage.getItem('pecus_token');
    }

    setToken(token) {
        if (!token) return;
        localStorage.setItem('pecus_token', token);
    }

    clearToken() {
        localStorage.removeItem('pecus_token');
        localStorage.removeItem('pecus_user');
    }

    getUserData() {
        const raw = localStorage.getItem('pecus_user');
        if (!raw) return null;

        try {
            return JSON.parse(raw);
        } catch (error) {
            console.error('Invalid stored user', error);
            return null;
        }
    }

    saveUserData(user) {
        if (!user) return;
        localStorage.setItem('pecus_user', JSON.stringify(user));
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const defaultHeaders = {};
        const token = this.getToken();

        if (!(options.body instanceof FormData)) {
            defaultHeaders['Content-Type'] = 'application/json';
            defaultHeaders.Accept = 'application/json';
        }

        if (token && !options.skipAuth) {
            defaultHeaders.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(url, {
            ...options,
            headers: {
                ...defaultHeaders,
                ...(options.headers || {}),
            },
        });

        if (response.status === 401) {
            this.clearToken();
            throw new Error('Tu sesión expiró. Iniciá sesión nuevamente.');
        }

        const contentType = response.headers.get('content-type') || '';
        const payload = contentType.includes('application/json') ? await response.json() : await response.text();

        if (!response.ok) {
            const message = typeof payload === 'object' && payload
                ? payload.message || payload.error || 'Hubo un problema al comunicarnos con PECUS.'
                : 'Hubo un problema al comunicarnos con PECUS.';

            if (Array.isArray(payload?.errors)) {
                throw new Error(payload.errors.join(', '));
            }

            if (payload?.errors && typeof payload.errors === 'object') {
                const firstError = Object.values(payload.errors).flat()[0];
                if (firstError) {
                    throw new Error(firstError);
                }
            }

            throw new Error(message);
        }

        return payload;
    }

    async login(email, password) {
        const data = await this.request('/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        if (data?.token) {
            this.setToken(data.token);
            this.saveUserData(data.user);
        }

        return data;
    }

    async register(payload) {
        const data = await this.request('/register', {
            method: 'POST',
            body: JSON.stringify(payload),
        });

        if (data?.token) {
            this.setToken(data.token);
            localStorage.removeItem('pecus_onboarding_source_id');
            this.saveUserData(data.user);
        }

        return data;
    }

    async logout() {
        try {
            await this.request('/logout', { method: 'POST' });
        } finally {
            this.clearToken();
            window.location.href = 'login.html';
        }
    }

    async getUser() {
        return this.request('/user');
    }

    async getDashboard(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/dashboard${queryString ? `?${queryString}` : ''}`);
    }

    async getSources() {
        return this.request('/sources');
    }

    async createSource(payload) {
        return this.request('/sources', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateSource(id, payload) {
        return this.request(`/sources/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteSource(id) {
        return this.request(`/sources/${id}`, {
            method: 'DELETE',
        });
    }

    async getCategories() {
        return this.request('/categories');
    }

    async createCategory(payload) {
        return this.request('/categories', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateCategory(id, payload) {
        return this.request(`/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteCategory(id) {
        return this.request(`/categories/${id}`, {
            method: 'DELETE',
        });
    }

    async getMovements(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/movements${queryString ? `?${queryString}` : ''}`);
    }

    async createMovement(payload) {
        return this.request('/movements', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateMovement(id, payload) {
        return this.request(`/movements/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteMovement(id) {
        return this.request(`/movements/${id}`, {
            method: 'DELETE',
        });
    }

    async getReceipts() {
        return this.request('/receipts');
    }

    async uploadReceipt(file) {
        const formData = new FormData();
        formData.append('file', file);

        return this.request('/receipts', {
            method: 'POST',
            body: formData,
            headers: { Accept: 'application/json' },
        });
    }

    async openReceiptFile(receiptId) {
        const previewWindow = window.open('', '_blank');
        if (!previewWindow) {
            throw new Error('El navegador bloqueó la ventana para abrir el archivo.');
        }

        try {
            const response = await fetch(`${this.baseUrl}/receipts/${receiptId}/file`, {
                headers: { Authorization: `Bearer ${this.getToken()}` },
            });
            if (!response.ok) {
                throw new Error('No se pudo abrir el archivo del comprobante.');
            }
            const fileUrl = URL.createObjectURL(await response.blob());
            previewWindow.location.href = fileUrl;
            setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
        } catch (error) {
            previewWindow.close();
            throw error;
        }
    }

    async reviewReceipt(receiptId, payload) {
        return this.request(`/receipts/${receiptId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async confirmReceipt(receiptId) {
        return this.request(`/receipts/${receiptId}/confirm`, {
            method: 'POST',
        });
    }

    // Goals
    async getGoals() {
        return this.request('/goals');
    }

    async createGoal(payload) {
        return this.request('/goals', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateGoal(id, payload) {
        return this.request(`/goals/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteGoal(id) {
        return this.request(`/goals/${id}`, {
            method: 'DELETE',
        });
    }

    // Budgets
    async getBudgets() {
        return this.request('/budgets');
    }

    async createBudget(payload) {
        return this.request('/budgets', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }

    async updateBudget(id, payload) {
        return this.request(`/budgets/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }

    async deleteBudget(id) {
        return this.request(`/budgets/${id}`, {
            method: 'DELETE',
        });
    }

    // Notifications
    async getNotifications(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/notifications${queryString ? `?${queryString}` : ''}`);
    }

    async getUnreadCount() {
        return this.request('/notifications/unread-count');
    }

    async markNotificationAsRead(id) {
        return this.request(`/notifications/${id}/read`, {
            method: 'POST',
        });
    }

    async markAllNotificationsAsRead() {
        return this.request('/notifications/read-all', {
            method: 'POST',
        });
    }

    async deleteNotification(id) {
        return this.request(`/notifications/${id}`, {
            method: 'DELETE',
        });
    }

    // User Preferences
    async getPreferences() {
        return this.request('/preferences');
    }

    async updatePreferences(settings) {
        return this.request('/preferences', {
            method: 'PUT',
            body: JSON.stringify({ settings }),
        });
    }
}

window.PecusApi = new PecusApiClient(PECUS_API_BASE_URL);

window.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const submitButton = loginForm.querySelector('button[type="submit"]');
            const email = document.getElementById('login-email')?.value?.trim();
            const password = document.getElementById('login-password')?.value;

            if (!email || !password) {
                Toast?.show('Ingresá tu email y contraseña.', 'error');
                return;
            }

            submitButton.disabled = true;
            const spinner = document.createElement('span');
            spinner.className = 'spinner-border spinner-border-sm me-2';
            spinner.setAttribute('role', 'status');
            spinner.setAttribute('aria-hidden', 'true');
            submitButton.replaceChildren(spinner, document.createTextNode('Ingresando...'));

            try {
                await window.PecusApi.login(email, password);
                window.location.href = 'dashboard.html';
            } catch (error) {
                console.error(error);
                Toast?.show(error.message || 'No se pudo iniciar sesión.', 'error');
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = 'Iniciar sesión';
            }
        });
    }

    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const name = document.getElementById('register-name')?.value?.trim();
            const surname = document.getElementById('register-surname')?.value?.trim();
            const email = document.getElementById('register-email')?.value?.trim();
            const password = document.getElementById('register-password')?.value;
            const confirmPassword = document.getElementById('register-confirm-password')?.value;

            if (!name || !surname || !email || !password || !confirmPassword) {
                Toast?.show('Completá todos los campos.', 'error');
                return;
            }

            if (password !== confirmPassword) {
                Toast?.show('Las contraseñas no coinciden.', 'error');
                return;
            }

            const submitButton = registerForm.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            submitButton.textContent = 'Creando cuenta...';

            try {
                await window.PecusApi.register({ name, surname, email, password, password_confirmation: confirmPassword });
                window.location.href = 'onboarding.html';
            } catch (error) {
                console.error(error);
                Toast?.show(error.message || 'No se pudo crear la cuenta.', 'error');
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = 'Crear cuenta';
            }
        });
    }
});
