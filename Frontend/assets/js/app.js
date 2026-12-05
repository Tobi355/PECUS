// Main Application Class
class PecusApp {
    constructor() {
        this.currentPage = document.body.dataset.page || 'dashboard';
        this.balanceChart = null;
        this.categoryDonutChart = null;
        this.state = {
            user: null,
            dashboard: null,
            sources: [],
            categories: [],
            movements: [],
            receipts: [],
            goals: [],
            budgets: [],
            notifications: [],
            preferences: null,
            errors: {},
        };
        this.init();
    }

    async init() {
        if (window.lucide) {
            window.lucide.createIcons();
        }

        if (document.getElementById('login-form')) {
            return;
        }

        if (document.getElementById('register-form')) {
            return;
        }

        if (!document.getElementById('sidebar-placeholder')) {
            return;
        }

        if (!PecusApi || !PecusApi.getToken()) {
            window.location.href = 'login.html';
            return;
        }

        try {
            this.loadSidebar();
            await this.loadProtectedData();
            this.renderPage(this.currentPage);
        } catch (error) {
            console.error('Session init error:', error);
            if (PecusApi) {
                PecusApi.clearToken();
            }
            Toast?.show(error.message || 'No se pudo cargar tu sesión.', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1200);
        }
    }

    async loadProtectedData() {
        const requests = await Promise.allSettled([
            PecusApi.getUser(), PecusApi.getDashboard(), PecusApi.getSources(),
            PecusApi.getCategories(), PecusApi.getMovements(), PecusApi.getReceipts(),
            PecusApi.getGoals(), PecusApi.getBudgets(), PecusApi.getNotifications({ read: false }), PecusApi.getPreferences(),
        ]);
        const [user, dashboard, sources, categories, movements, receipts, goals, budgets, notifications, preferences] = requests.map((result) =>
            result.status === 'fulfilled' ? result.value : null);
        this.state.errors = Object.fromEntries(requests.flatMap((result, index) =>
            result.status === 'rejected' ? [[['user', 'dashboard', 'sources', 'categories', 'movements', 'receipts', 'goals', 'budgets', 'notifications', 'preferences'][index], result.reason?.message || 'No se pudieron cargar los datos.']] : []));
        this.state.user = user;
        this.state.dashboard = dashboard;
        this.state.sources = Array.isArray(sources) ? sources : [];
        this.state.categories = Array.isArray(categories) ? categories : [];
        this.state.movements = Array.isArray(movements) ? movements : [];
        this.state.receipts = Array.isArray(receipts) ? receipts : [];
        this.state.goals = Array.isArray(goals) ? goals : [];
        this.state.budgets = Array.isArray(budgets) ? budgets : (Array.isArray(goals?.data) ? goals.data : []);
        this.state.notifications = Array.isArray(notifications) ? notifications : (Array.isArray(notifications?.data) ? notifications.data : []);
        this.state.preferences = preferences || { settings: {} };

        this.loadSidebar();
    }

    getDisplayUser() {
        const user = this.state.user || {};
        return {
            name: user.name || '',
            surname: user.surname || '',
            email: user.email || '',
        };
    }

    loadSidebar() {
        const sidebarPlaceholder = document.getElementById('sidebar-placeholder');
        if (!sidebarPlaceholder) {
            return;
        }

        const profile = this.getDisplayUser();
        sidebarPlaceholder.innerHTML = this.getSidebarHTML(profile);
        this.setupSidebarEvents();
    }

    renderPage(pageName) {
        const mainContentPlaceholder = document.getElementById('main-content-placeholder');
        if (!mainContentPlaceholder) {
            return;
        }

        mainContentPlaceholder.innerHTML = this.getPageContent(pageName);
        this.setupPageSpecificEvents(pageName);
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    getSidebarHTML(profile) {
        const items = [
            { page: 'dashboard', icon: 'home', label: 'Dashboard' },
            { page: 'movements', icon: 'arrow-left-right', label: 'Movimientos' },
            { page: 'receipts', icon: 'receipt', label: 'Comprobantes' },
            { page: 'sources', icon: 'building-2', label: 'Fuentes' },
            { page: 'categories', icon: 'tag', label: 'Categorías' },
            { page: 'analysis', icon: 'bar-chart-3', label: 'Análisis' },
            { page: 'goals', icon: 'target', label: 'Metas' },
            { page: 'budgets', icon: 'wallet', label: 'Presupuestos' },
            { page: 'assistant', icon: 'bot', label: 'Asistente financiero' },
            { page: 'notifications', icon: 'bell', label: 'Notificaciones' },
            { page: 'settings', icon: 'settings', label: 'Configuración' },
        ];

        const navItems = items.map(item => `
            <a class="sidebar-nav-item ${this.currentPage === item.page ? 'active' : ''}" href="${item.page}.html" data-tooltip="${item.label}">
                <i class="icon" data-lucide="${item.icon}"></i>
                <span class="sidebar-nav-text">${item.label}</span>
            </a>`).join('');

        const fullName = `${profile.name} ${profile.surname}`.trim() || 'Usuario';

        return `
            <button class="sidebar-mobile-toggle" id="sidebar-mobile-toggle" aria-label="Abrir menú">
                <i data-lucide="menu"></i>
            </button>
            <aside class="sidebar collapsed" id="sidebar">
                <div class="sidebar-header">
                    <div class="sidebar-logo-wrapper">
                        <div class="sidebar-logo-icon" style="background-image: url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzJhNjE1MSIvPgo8cGF0aCBkPSJNMTAgMjBMMTUgMTJMMjUgMjhNMzAgMTBMMjUgMjhNMTAgMjBMMTUgMjhNMjUgMTJMMzAgMjAiIHN0cm9rZT0iI2ZjZjdmMCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPC9zdmc+'); background-size: cover; background-position: center;"></div>
                        <span class="sidebar-logo-text">PECUS</span>
                    </div>
                    <span class="sidebar-tagline">TU ESPACIO FINANCIERO</span>
                </div>
                <nav class="sidebar-nav" id="sidebar-nav">
                    ${navItems}
                </nav>
                <div class="sidebar-footer">
                    <div class="sidebar-profile-separator"></div>
                    <a class="sidebar-profile" href="settings.html">
                        <div class="sidebar-profile-avatar">
                            <i data-lucide="user-circle"></i>
                        </div>
                        <div class="sidebar-profile-info">
                            <span class="sidebar-profile-name">${fullName}</span>
                            <span class="sidebar-profile-role">Mi perfil</span>
                        </div>
                    </a>
                    <p class="sidebar-motto">Reunir. Ordenar. Comprender. Controlar.</p>
                </div>
            </aside>
            <div class="sidebar-overlay" id="sidebar-overlay"></div>
        `;
    }

    setupSidebarEvents() {
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebar-overlay');
        const mobileToggle = document.getElementById('sidebar-mobile-toggle');

        // Navigation links use real hrefs (each page is its own HTML file),
        // so no click interception is needed here — the browser navigates.

        // Mobile: open/close sidebar as an off-canvas panel
        const openMobileSidebar = () => {
            sidebar.classList.add('mobile-open');
            sidebarOverlay.classList.add('active');
        };
        const closeMobileSidebar = () => {
            sidebar.classList.remove('mobile-open');
            sidebarOverlay.classList.remove('active');
        };

        mobileToggle.addEventListener('click', openMobileSidebar);
        sidebarOverlay.addEventListener('click', closeMobileSidebar);

        // Desktop: expand on hover, collapse on mouse leave
        sidebar.addEventListener('mouseenter', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.remove('collapsed');
            }
        });
        sidebar.addEventListener('mouseleave', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.add('collapsed');
            }
        });
    }

    getPageContent(pageName) {
        switch (pageName) {
            case 'dashboard':
                return this.getDashboardContent();
            case 'movements':
                return this.getMovementsContent();
            case 'receipts':
                return this.getReceiptsContent();
            case 'sources':
                return this.getSourcesContent();
            case 'categories':
                return this.getCategoriesContent();
            case 'analysis':
                return this.getAnalysisContent();
            case 'goals':
                return this.getGoalsContent();
            case 'budgets':
                return this.getBudgetsContent();
            case 'assistant':
                return this.getAssistantContent();
            case 'notifications':
                return this.getNotificationsContent();
            case 'settings':
                return this.getSettingsContent();
            default:
                return '<div class="container"><h1>Página no encontrada</h1></div>';
        }
    }

    setupPageSpecificEvents(pageName) {
        if (pageName === 'receipts') {
            this.setupReceiptsPageEvents();
        }
        if (pageName === 'sources') {
            this.setupSourcesPageEvents();
        }
        if (pageName === 'categories') {
            this.setupCategoriesPageEvents();
        }
        if (pageName === 'movements') {
            this.setupMovementsPageEvents();
        }
        if (pageName === 'dashboard') {
            this.setupDashboardPageEvents();
        }
        if (pageName === 'analysis') {
            this.setupAnalysisPageEvents();
        }
        if (pageName === 'goals') {
            this.setupGoalsPageEvents();
        }
        if (pageName === 'budgets') {
            this.setupBudgetsPageEvents();
        }
        if (pageName === 'notifications') {
            this.setupNotificationsPageEvents();
        }
        if (pageName === 'settings') {
            this.setupSettingsPageEvents();
        }
    }

    setupSourcesPageEvents() {
        // Create source form (inline)
        const createForm = document.getElementById('source-create-form');
        if (createForm) {
            createForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    await PecusApi.createSource({
                        name: document.getElementById('source-name').value.trim(),
                        type: document.getElementById('source-type').value,
                        currency: document.getElementById('source-currency').value.trim().toUpperCase(),
                        initial_balance: Number(document.getElementById('source-initial-balance').value),
                        status: 'ACTIVE',
                    });
                    Toast?.show('Fuente guardada.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('sources');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo guardar la fuente.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Create source modal form
        const createModalForm = document.getElementById('source-create-modal-form');
        if (createModalForm) {
            createModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createModalForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    await PecusApi.createSource({
                        name: document.getElementById('modal-source-name').value.trim(),
                        type: document.getElementById('modal-source-type').value,
                        currency: document.getElementById('modal-source-currency').value.trim().toUpperCase(),
                        initial_balance: Number(document.getElementById('modal-source-initial-balance').value),
                        status: 'ACTIVE',
                    });
                    Toast?.show('Fuente creada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('source-create-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('sources');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear la fuente.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Edit source modal form
        const editModalForm = document.getElementById('source-edit-modal-form');
        if (editModalForm) {
            editModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = editModalForm.querySelector('button[type="submit"]');
                const sourceId = document.getElementById('modal-source-edit-id').value;
                button.disabled = true;
                try {
                    await PecusApi.updateSource(sourceId, {
                        name: document.getElementById('modal-source-edit-name').value.trim(),
                        type: document.getElementById('modal-source-edit-type').value,
                        currency: document.getElementById('modal-source-edit-currency').value.trim().toUpperCase(),
                        initial_balance: Number(document.getElementById('modal-source-edit-initial-balance').value),
                    });
                    Toast?.show('Fuente actualizada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('source-edit-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('sources');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo actualizar la fuente.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Delete source confirm
        const deleteConfirmBtn = document.getElementById('source-delete-confirm-btn');
        if (deleteConfirmBtn) {
            deleteConfirmBtn.addEventListener('click', async () => {
                const sourceId = deleteConfirmBtn.dataset.sourceId;
                deleteConfirmBtn.disabled = true;
                deleteConfirmBtn.textContent = 'Eliminando...';
                try {
                    await PecusApi.deleteSource(sourceId);
                    Toast?.show('Fuente eliminada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('source-delete-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('sources');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar la fuente.', 'error');
                } finally {
                    deleteConfirmBtn.disabled = false;
                    deleteConfirmBtn.textContent = 'Eliminar';
                }
            });
        }

        // Edit/delete buttons
        document.querySelectorAll('[data-source-edit]').forEach((button) => {
            button.addEventListener('click', () => this.openSourceEditModal(button.dataset.sourceEdit));
        });

        document.querySelectorAll('[data-source-delete]').forEach((button) => {
            button.addEventListener('click', () => this.confirmSourceDelete(button.dataset.sourceDelete));
        });
    }

    setupReceiptsPageEvents() {
        // File selection - click on "Seleccionar archivo" button
        const selectFileBtn = document.getElementById('receipt-select-file-btn');
        const fileInput = document.getElementById('receipt-file-input');
        const dropZone = document.getElementById('receipt-drop-zone');
        const uploadBtn = document.getElementById('receipt-upload-btn');
        const noFilesText = dropZone?.querySelector('.receipts-no-files');
        const fileHint = dropZone?.querySelector('.receipts-file-hint');

        let selectedFile = null;

        // Click on select file button
        if (selectFileBtn && fileInput) {
            selectFileBtn.addEventListener('click', () => {
                fileInput.click();
            });
        }

        // File input change
        if (fileInput) {
            fileInput.addEventListener('change', (event) => {
                const file = event.target.files?.[0];
                if (file) {
                    handleFileSelect(file);
                }
            });
        }

        // Drag and drop
        if (dropZone) {
            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                dropZone.addEventListener(eventName, preventDefaults, false);
                document.body.addEventListener(eventName, preventDefaults, false);
            });

            ['dragenter', 'dragover'].forEach(eventName => {
                dropZone.addEventListener(eventName, highlight, false);
            });

            ['dragleave', 'drop'].forEach(eventName => {
                dropZone.addEventListener(eventName, unhighlight, false);
            });

            dropZone.addEventListener('drop', handleDrop, false);
        }

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        function highlight(e) {
            dropZone.classList.add('drag-over');
        }

        function unhighlight(e) {
            dropZone.classList.remove('drag-over');
        }

        function handleDrop(e) {
            const dt = e.dataTransfer;
            const file = dt.files[0];
            if (file) {
                handleFileSelect(file);
            }
        }

        function handleFileSelect(file) {
            // Validate file
            const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
            const isAllowedType = allowedTypes.includes(file.type) || ['jpg', 'jpeg', 'png', 'pdf'].includes(file.name.split('.').pop().toLowerCase());
            const maxSize = 10 * 1024 * 1024;

            if (!isAllowedType) {
                Toast?.show('Formato no válido. Usá JPG, JPEG, PNG o PDF.', 'error');
                return;
            }

            if (file.size > maxSize) {
                Toast?.show('El archivo supera el límite de 10MB.', 'error');
                return;
            }

            selectedFile = file;

            // Update UI
            if (noFilesText) {
                noFilesText.textContent = file.name;
                noFilesText.style.textAlign = 'left';
            }
            if (fileHint) {
                fileHint.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
            }
            if (uploadBtn) {
                uploadBtn.disabled = false;
            }
            dropZone?.classList.add('has-file');
        }

        // Upload form submit
        if (uploadBtn) {
            uploadBtn.addEventListener('click', async () => {
                if (!selectedFile) {
                    Toast?.show('Seleccioná un comprobante para subir.', 'error');
                    return;
                }

                uploadBtn.disabled = true;
                uploadBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Subiendo...';

                try {
                    const uploadedReceipt = await PecusApi.uploadReceipt(selectedFile);
                    Toast?.show('Comprobante guardado. Completá los datos manualmente para crear un movimiento.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('receipts');
                } catch (error) {
                    console.error(error);
                    Toast?.show(error.message || 'No se pudo subir el comprobante.', 'error');
                } finally {
                    uploadBtn.disabled = false;
                    uploadBtn.innerHTML = '<span data-lucide="upload" class="receipts-btn-icon"></span><span>Subir comprobante</span>';
                    if (window.lucide) {
                        window.lucide.createIcons();
                    }
                    selectedFile = null;
                    if (fileInput) fileInput.value = '';
                    if (noFilesText) {
                        noFilesText.textContent = 'Sin archivos seleccionados';
                        noFilesText.style.textAlign = 'center';
                    }
                    if (fileHint) {
                        fileHint.textContent = 'Formatos permitidos: JPG, PNG, PDF. Máximo 10MB.';
                    }
                    dropZone?.classList.remove('has-file');
                }
            });
        }

        // Review form submit
        const reviewForm = document.getElementById('receipt-review-form');
        if (reviewForm) {
            reviewForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const receiptId = reviewForm.dataset.receiptId;

                // Parse date from dd/mm/yyyy to yyyy-mm-dd
                const dateInput = document.getElementById('review-date');
                let dateValue = dateInput?.value || '';
                if (dateValue.includes('/')) {
                    const parts = dateValue.split('/');
                    if (parts.length === 3) {
                        dateValue = `${parts[2]}-${parts[1]}-${parts[0]}`;
                    }
                }

                const payload = {
                    amount: Number(document.getElementById('review-amount').value),
                    date: dateValue,
                    merchant: document.getElementById('review-merchant').value,
                    description: document.getElementById('review-description').value,
                    operation_type: document.getElementById('review-operation-type').value,
                    currency: document.getElementById('review-currency').value,
                    source_id: Number(document.getElementById('review-source').value),
                    category_id: Number(document.getElementById('review-category').value),
                };

                const submitButton = reviewForm.querySelector('button[type="submit"]');
                submitButton.disabled = true;
                submitButton.textContent = 'Guardando...';

                try {
                    await PecusApi.reviewReceipt(receiptId, payload);
                    Toast?.show('Revisión guardada correctamente.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('receipts');
                } catch (error) {
                    console.error(error);
                    Toast?.show(error.message || 'No se pudo guardar la revisión.', 'error');
                } finally {
                    submitButton.disabled = false;
                    submitButton.textContent = 'Guardar revisión';
                }
            });
        }

        // Confirm button
        const confirmButton = document.getElementById('receipt-confirm-button');
        if (confirmButton) {
            confirmButton.addEventListener('click', async () => {
                const receiptId = confirmButton.dataset.receiptId;
                confirmButton.disabled = true;
                confirmButton.textContent = 'Confirmando...';

                try {
                    await PecusApi.confirmReceipt(receiptId);
                    Toast?.show('Comprobante confirmado y movimiento creado.', 'success');
                    await this.loadProtectedData();
                    window.location.reload();
                } catch (error) {
                    console.error(error);
                    Toast?.show(error.message || 'No se pudo confirmar el comprobante.', 'error');
                    confirmButton.disabled = false;
                    confirmButton.textContent = 'Crear movimiento';
                }
            });
        }

        // Open file buttons (both in review panel and in table)
        document.querySelectorAll('[data-receipt-file]').forEach((button) => {
            button.addEventListener('click', async () => {
                button.disabled = true;
                try {
                    await PecusApi.openReceiptFile(button.dataset.receiptFile);
                } catch (error) {
                    Toast?.show(error.message, 'error');
                } finally {
                    button.disabled = false;
                }
            });
        });
    }

    setupCategoriesPageEvents() {
        // Create category form (inline)
        const createForm = document.getElementById('category-create-form');
        if (createForm) {
            createForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createForm.querySelector('button[type="submit"]');
                button.disabled = true;
                button.textContent = 'Guardando...';
                try {
                    await PecusApi.createCategory({
                        name: document.getElementById('category-name').value.trim(),
                        type: document.getElementById('category-type').value,
                        icon: document.getElementById('category-icon').value.trim() || 'tag',
                        color: document.getElementById('category-color').value.trim() || '#6c757d',
                    });
                    Toast?.show('Categoría creada.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('categories');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear la categoría.', 'error');
                } finally {
                    button.disabled = false;
                    button.textContent = 'Guardar categoría';
                }
            });
        }

        // Create category modal form
        const createModalForm = document.getElementById('category-create-modal-form');
        if (createModalForm) {
            createModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createModalForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    await PecusApi.createCategory({
                        name: document.getElementById('modal-category-name').value.trim(),
                        type: document.getElementById('modal-category-type').value,
                        icon: document.getElementById('modal-category-icon').value.trim() || 'tag',
                        color: document.getElementById('modal-category-color').value.trim() || '#6c757d',
                    });
                    Toast?.show('Categoría creada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('category-create-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('categories');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear la categoría.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Edit category modal form
        const editModalForm = document.getElementById('category-edit-modal-form');
        if (editModalForm) {
            editModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = editModalForm.querySelector('button[type="submit"]');
                const categoryId = document.getElementById('modal-category-edit-id').value;
                button.disabled = true;
                try {
                    await PecusApi.updateCategory(categoryId, {
                        name: document.getElementById('modal-category-edit-name').value.trim(),
                        type: document.getElementById('modal-category-edit-type').value,
                        icon: document.getElementById('modal-category-edit-icon').value.trim() || 'tag',
                        color: document.getElementById('modal-category-edit-color').value.trim() || '#6c757d',
                    });
                    Toast?.show('Categoría actualizada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('category-edit-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('categories');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo actualizar la categoría.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Delete category confirm
        const deleteConfirmBtn = document.getElementById('category-delete-confirm-btn');
        if (deleteConfirmBtn) {
            deleteConfirmBtn.addEventListener('click', async () => {
                const categoryId = deleteConfirmBtn.dataset.categoryId;
                deleteConfirmBtn.disabled = true;
                deleteConfirmBtn.textContent = 'Eliminando...';
                try {
                    await PecusApi.deleteCategory(categoryId);
                    Toast?.show('Categoría eliminada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('category-delete-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('categories');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar la categoría.', 'error');
                } finally {
                    deleteConfirmBtn.disabled = false;
                    deleteConfirmBtn.textContent = 'Eliminar';
                }
            });
        }

        // Edit/delete buttons
        document.querySelectorAll('[data-category-edit]').forEach((button) => {
            button.addEventListener('click', () => this.openCategoryEditModal(button.dataset.categoryEdit));
        });

        document.querySelectorAll('[data-category-delete]').forEach((button) => {
            button.addEventListener('click', () => this.confirmCategoryDelete(button.dataset.categoryDelete));
        });
    }

    setupMovementsPageEvents() {
        const filterForm = document.getElementById('movements-filter-form');
        if (filterForm) {
            filterForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                await this.applyMovementFilters();
            });
        }

        const clearBtn = document.getElementById('movements-clear-filters');
        if (clearBtn) {
            clearBtn.addEventListener('click', async () => {
                document.getElementById('movements-filter-form')?.reset();
                await this.applyMovementFilters();
            });
        }

        const createBtn = document.getElementById('movement-create-btn');
        if (createBtn) {
            createBtn.addEventListener('click', () => this.openMovementCreateModal());
        }

        const createBtnEmpty = document.getElementById('movement-create-btn-empty');
        if (createBtnEmpty) {
            createBtnEmpty.addEventListener('click', () => this.openMovementCreateModal());
        }

        // Pagination (supports both .pagination and .pagination-custom)
        document.querySelectorAll('.pagination-item[data-page], .pagination-custom .pagination-item[data-page]').forEach((item) => {
            item.addEventListener('click', async (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                if (page && !item.classList.contains('disabled') && !item.classList.contains('active') && page !== '...') {
                    await this.loadMovementsPage(parseInt(page));
                }
            });
        });

        // Create movement modal form
        const createModalForm = document.getElementById('movement-create-form');
        if (createModalForm) {
            createModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createModalForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    const formData = new FormData(createModalForm);
                    const payload = {
                        description: formData.get('description'),
                        type: formData.get('type'),
                        amount: Number(formData.get('amount')),
                        currency: formData.get('currency'),
                        operation_date: formData.get('operation_date'),
                        source_id: Number(formData.get('source_id')),
                        category_id: Number(formData.get('category_id')),
                        notes: formData.get('notes') || '',
                    };
                    // Add destination_source_id for internal transfers
                    const destSourceId = formData.get('destination_source_id');
                    if (destSourceId) {
                        payload.destination_source_id = Number(destSourceId);
                    }
                    await PecusApi.createMovement(payload);
                    Toast?.show('Movimiento creado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('movement-create-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('movements');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear el movimiento.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Edit movement modal form
        const editModalForm = document.getElementById('movement-edit-form');
        if (editModalForm) {
            editModalForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = editModalForm.querySelector('button[type="submit"]');
                const movementId = document.getElementById('movement-edit-id').value;
                button.disabled = true;
                try {
                    const formData = new FormData(editModalForm);
                    const payload = {
                        description: formData.get('description'),
                        type: formData.get('type'),
                        amount: Number(formData.get('amount')),
                        currency: formData.get('currency'),
                        operation_date: formData.get('operation_date'),
                        source_id: Number(formData.get('source_id')),
                        category_id: Number(formData.get('category_id')),
                        notes: formData.get('notes') || '',
                    };
                    // Add destination_source_id for internal transfers
                    const destSourceId = formData.get('destination_source_id');
                    if (destSourceId) {
                        payload.destination_source_id = Number(destSourceId);
                    }
                    await PecusApi.updateMovement(movementId, payload);
                    Toast?.show('Movimiento actualizado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('movement-edit-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('movements');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo actualizar el movimiento.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Delete movement confirm
        const deleteConfirmBtn = document.getElementById('movement-delete-confirm-btn');
        if (deleteConfirmBtn) {
            deleteConfirmBtn.addEventListener('click', async () => {
                const movementId = deleteConfirmBtn.dataset.movementId;
                deleteConfirmBtn.disabled = true;
                deleteConfirmBtn.textContent = 'Eliminando...';
                try {
                    await PecusApi.deleteMovement(movementId);
                    Toast?.show('Movimiento eliminado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('movement-delete-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('movements');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar el movimiento.', 'error');
                } finally {
                    deleteConfirmBtn.disabled = false;
                    deleteConfirmBtn.textContent = 'Eliminar';
                }
            });
        }

        // Edit/delete buttons
        document.querySelectorAll('[data-movement-edit]').forEach((button) => {
            button.addEventListener('click', () => this.openMovementEditModal(button.dataset.movementEdit));
        });

        document.querySelectorAll('[data-movement-delete]').forEach((button) => {
            button.addEventListener('click', () => this.confirmMovementDelete(button.dataset.movementDelete));
        });
    }

    setupDashboardPageEvents() {
        document.querySelectorAll('.period-btn').forEach((button) => {
            button.addEventListener('click', async () => {
                document.querySelectorAll('.period-btn').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                const period = button.dataset.period;
                await this.loadDashboardData(period);
            });
        });

        const customForm = document.getElementById('dashboard-custom-period-form');
        if (customForm) {
            customForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const startDate = document.getElementById('dashboard-start-date').value;
                const endDate = document.getElementById('dashboard-end-date').value;
                if (startDate && endDate) {
                    await this.loadDashboardData('custom', startDate, endDate);
                }
            });
        }

        // Initialize balance evolution chart
        this.initBalanceChart();

        // Initialize category donut chart
        this.initCategoryDonutChart();
    }

    initCategoryDonutChart() {
        const canvas = document.getElementById('category-donut-canvas');
        if (!canvas) {
            return;
        }

        const categoryDistribution = this.state.dashboard?.category_distribution || [];

        if (categoryDistribution.length === 0) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        // Destroy existing chart if any
        if (this.categoryDonutChart) {
            this.categoryDonutChart.destroy();
        }

        const ctx = canvas.getContext('2d');

        const labels = categoryDistribution.map(cat => cat.category);
        const data = categoryDistribution.map(cat => cat.amount);
        const colors = categoryDistribution.map(cat => cat.color || '#6c757d');

        this.categoryDonutChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 0,
                    cutout: '70%',
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(16, 24, 20, 0.9)',
                        titleFont: {
                            family: 'var(--font-heading)',
                            size: 13
                        },
                        bodyFont: {
                            family: 'var(--font-body)',
                            size: 13
                        },
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: true,
                        callbacks: {
                            label: (context) => {
                                const cat = categoryDistribution[context.dataIndex];
                                return `${cat.category}: $${this.formatNumber(cat.amount)} (${cat.percentage}%)`;
                            }
                        }
                    }
                },
            }
        });
    }

    initBalanceChart() {
        const canvas = document.getElementById('balance-chart');
        if (!canvas) {
            return;
        }

        const balanceEvolution = this.state.dashboard?.balance_evolution || [];

        if (balanceEvolution.length === 0) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.font = '14px var(--font-body)';
            ctx.fillStyle = 'var(--color-text-muted)';
            ctx.textAlign = 'center';
            ctx.fillText('No hay datos de balance para mostrar', canvas.width / 2, canvas.height / 2);
            return;
        }

        const labels = balanceEvolution.map(item => item.date);
        const data = balanceEvolution.map(item => item.balance);

        // Destroy existing chart if any
        if (this.balanceChart) {
            this.balanceChart.destroy();
        }

        const ctx = canvas.getContext('2d');

        // Create gradient for area fill
        const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, 'rgba(10, 59, 37, 0.15)');
        gradient.addColorStop(1, 'rgba(10, 59, 37, 0)');

        this.balanceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Balance',
                    data: data,
                    borderColor: '#0a3b25',
                    borderWidth: 2,
                    fill: true,
                    backgroundColor: gradient,
                    tension: 0.3,
                    pointRadius: 0,
                    pointHoverRadius: 5,
                    pointBackgroundColor: '#0a3b25',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointHoverBackgroundColor: '#0a3b25',
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(16, 24, 20, 0.9)',
                        titleFont: {
                            family: 'var(--font-heading)',
                            size: 13
                        },
                        bodyFont: {
                            family: 'var(--font-body)',
                            size: 13
                        },
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: (context) => {
                                return `$${this.formatNumber(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            display: false
                        },
                        ticks: {
                            font: {
                                family: 'var(--font-body)',
                                size: 11
                            },
                            color: 'var(--color-text-muted)',
                            maxTicksLimit: 8
                        }
                    },
                    y: {
                        display: true,
                        grid: {
                            color: 'var(--color-border)',
                            drawBorder: false
                        },
                        ticks: {
                            font: {
                                family: 'var(--font-body)',
                                size: 11
                            },
                            color: 'var(--color-text-muted)',
                            callback: (value) => '$' + this.formatNumber(value)
                        }
                    }
                }
            }
        });
    }

    async loadDashboardData(period = 'month', startDate = null, endDate = null) {
        try {
            const params = { period };
            if (startDate && endDate) {
                params.start_date = startDate;
                params.end_date = endDate;
            }
            const data = await PecusApi.getDashboard(params);
            this.state.dashboard = data;

            // Destroy existing category donut chart before re-rendering
            if (this.categoryDonutChart) {
                this.categoryDonutChart.destroy();
                this.categoryDonutChart = null;
            }

            this.renderPage('dashboard');
            // Chart will be initialized in setupDashboardPageEvents after render
        } catch (error) {
            Toast?.show(error.message || 'No se pudo cargar el dashboard.', 'error');
        }
    }

    async applyMovementFilters() {
        const form = document.getElementById('movements-filter-form');
        if (!form) return;

        const formData = new FormData(form);
        const params = {};
        for (const [key, value] of formData.entries()) {
            if (value) params[key] = value;
        }
        params.page = 1;

        try {
            const result = await PecusApi.getMovements(params);
            this.state.movements = Array.isArray(result) ? result : (result?.data || []);
            this.state.movementsPage = 1;
            this.state.movementsTotalPages = result?.total_pages || 1;
            this.renderPage('movements');
        } catch (error) {
            Toast?.show(error.message || 'No se pudieron filtrar los movimientos.', 'error');
        }
    }

    async loadMovementsPage(page) {
        const form = document.getElementById('movements-filter-form');
        const params = { page };

        if (form) {
            const formData = new FormData(form);
            for (const [key, value] of formData.entries()) {
                if (value) params[key] = value;
            }
        }

        try {
            const result = await PecusApi.getMovements(params);
            this.state.movements = Array.isArray(result) ? result : (result?.data || []);
            this.state.movementsPage = page;
            this.state.movementsTotalPages = result?.total_pages || 1;
            this.renderPage('movements');
        } catch (error) {
            Toast?.show(error.message || 'No se pudieron cargar los movimientos.', 'error');
        }
    }

    // Modal Handler Methods
    openCategoryEditModal(categoryId) {
        const category = this.getCategoryById(Number(categoryId));
        if (!category) return;

        document.getElementById('modal-category-edit-id').value = category.id;
        document.getElementById('modal-category-edit-name').value = category.name;
        document.getElementById('modal-category-edit-type').value = category.type;
        document.getElementById('modal-category-edit-icon').value = category.icon || 'tag';
        document.getElementById('modal-category-edit-color').value = category.color || '#6c757d';

        const modal = new bootstrap.Modal(document.getElementById('category-edit-modal'));
        modal.show();
    }

    confirmCategoryDelete(categoryId) {
        const category = this.getCategoryById(Number(categoryId));
        if (!category) return;

        document.getElementById('category-delete-preview').textContent = `Categoría: ${category.name} (${category.type === 'INCOME' ? 'Ingreso' : 'Gasto'})`;
        document.getElementById('category-delete-confirm-btn').dataset.categoryId = categoryId;

        const modal = new bootstrap.Modal(document.getElementById('category-delete-modal'));
        modal.show();
    }

    openMovementCreateModal() {
        // Populate source and category selects
        this.populateMovementSelects('movement-source', 'movement-dest-source', 'movement-category');

        // Reset form
        document.getElementById('movement-create-form').reset();
        document.getElementById('movement-date').valueAsDate = new Date();
        document.getElementById('movement-currency').value = 'ARS';
        document.getElementById('movement-dest-source-group').style.display = 'none';
        document.getElementById('movement-dest-source').value = '';
        document.getElementById('movement-category').required = true;

        // The modal is triggered by data-bs-toggle in the button

        // Add type change event listener
        const typeSelect = document.getElementById('movement-type-create');
        if (typeSelect) {
            typeSelect.addEventListener('change', () => this.handleMovementTypeChange(typeSelect, 'movement-dest-source-group', 'movement-category'));
        }
    }

    populateMovementSelects(sourceSelectId, destSourceSelectId, categorySelectId) {
        const sourceSelect = document.getElementById(sourceSelectId);
        const destSourceSelect = document.getElementById(destSourceSelectId);
        const categorySelect = document.getElementById(categorySelectId);

        if (sourceSelect) {
            const currentSourceValue = sourceSelect.value;
            sourceSelect.innerHTML = '<option value="">Seleccioná una fuente</option>' +
                (this.state.sources || []).map(src => `<option value="${src.id}">${src.name}</option>`).join('');
            if (currentSourceValue) sourceSelect.value = currentSourceValue;
        }

        if (destSourceSelect) {
            const currentDestValue = destSourceSelect.value;
            destSourceSelect.innerHTML = '<option value="">Seleccioná una fuente</option>' +
                (this.state.sources || []).map(src => `<option value="${src.id}">${src.name}</option>`).join('');
            if (currentDestValue) destSourceSelect.value = currentDestValue;
        }

        if (categorySelect) {
            const currentCategoryValue = categorySelect.value;
            categorySelect.innerHTML = '<option value="">Seleccioná una categoría</option>' +
                (this.state.categories || []).map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
            if (currentCategoryValue) categorySelect.value = currentCategoryValue;
        }
    }

    handleMovementTypeChange(typeSelect, destSourceGroupId, categorySelectId) {
        const isInternalTransfer = typeSelect.value === 'INTERNAL_TRANSFER';
        const destSourceGroup = document.getElementById(destSourceGroupId);
        const categorySelect = document.getElementById(categorySelectId);
        const destSourceSelect = destSourceGroup.querySelector('select');

        if (isInternalTransfer) {
            destSourceGroup.style.display = 'block';
            destSourceSelect.setAttribute('required', '');
            destSourceSelect.required = true;
            categorySelect.removeAttribute('required');
            categorySelect.required = false;
            categorySelect.value = '';
        } else {
            destSourceGroup.style.display = 'none';
            destSourceSelect.removeAttribute('required');
            destSourceSelect.required = false;
            destSourceSelect.value = '';
            categorySelect.setAttribute('required', '');
            categorySelect.required = true;
        }
    }

    openMovementEditModal(movementId) {
        const movement = (this.state.movements || []).find(m => Number(m.id) === Number(movementId));
        if (!movement) return;

        // Populate selects first
        this.populateMovementSelects('movement-edit-source', 'movement-edit-dest-source', 'movement-edit-category');

        document.getElementById('movement-edit-id').value = movement.id;
        document.getElementById('movement-edit-description').value = movement.description || '';
        document.getElementById('movement-edit-type').value = movement.type;
        document.getElementById('movement-edit-amount').value = movement.amount;
        document.getElementById('movement-edit-currency').value = movement.currency || 'ARS';
        document.getElementById('movement-edit-date').value = movement.operation_date || movement.date || '';
        document.getElementById('movement-edit-source').value = movement.source_id || movement.sourceId || '';
        document.getElementById('movement-edit-category').value = movement.category_id || movement.categoryId || '';
        document.getElementById('movement-edit-notes').value = movement.notes || '';
        document.getElementById('movement-edit-dest-source').value = movement.destination_source_id || '';
        document.getElementById('movement-edit-dest-source-group').style.display = movement.type === 'INTERNAL_TRANSFER' ? 'block' : 'none';
        const editCategorySelect = document.getElementById('movement-edit-category');
        if (movement.type === 'INTERNAL_TRANSFER') {
            editCategorySelect.removeAttribute('required');
            editCategorySelect.required = false;
        } else {
            editCategorySelect.setAttribute('required', '');
            editCategorySelect.required = true;
        }

        const modal = new bootstrap.Modal(document.getElementById('movement-edit-modal'));
        modal.show();

        // Add type change event listener
        const typeSelect = document.getElementById('movement-edit-type');
        if (typeSelect) {
            typeSelect.addEventListener('change', () => this.handleMovementTypeChange(typeSelect, 'movement-edit-dest-source-group', 'movement-edit-category'));
        }
    }

    confirmMovementDelete(movementId) {
        const movement = (this.state.movements || []).find(m => Number(m.id) === Number(movementId));
        if (!movement) return;

        const category = this.getCategoryById(Number(movement.category_id || movement.categoryId));
        const categoryName = category?.name || 'Sin categoría';
        const sourceName = this.getSourceById(Number(movement.source_id || movement.sourceId))?.name || 'Desconocido';

        document.getElementById('movement-delete-preview').textContent = `${movement.description || 'Sin descripción'} - ${sourceName} - ${categoryName} - ${movement.type === 'INCOME' ? '+' : '-'}$${this.formatNumber(movement.amount)}`;
        document.getElementById('movement-delete-confirm-btn').dataset.movementId = movementId;

        const modal = new bootstrap.Modal(document.getElementById('movement-delete-modal'));
        modal.show();
    }

    openSourceEditModal(sourceId) {
        const source = this.getSourceById(Number(sourceId));
        if (!source) return;

        document.getElementById('modal-source-edit-id').value = source.id;
        document.getElementById('modal-source-edit-name').value = source.name;
        document.getElementById('modal-source-edit-type').value = source.type;
        document.getElementById('modal-source-edit-currency').value = source.currency || 'ARS';
        document.getElementById('modal-source-edit-initial-balance').value = source.initial_balance || 0;

        const modal = new bootstrap.Modal(document.getElementById('source-edit-modal'));
        modal.show();
    }

    confirmSourceDelete(sourceId) {
        const source = this.getSourceById(Number(sourceId));
        if (!source) return;

        document.getElementById('source-delete-preview').textContent = `${source.name} (${this.getSourceTypeLabel(source.type)})`;
        document.getElementById('source-delete-confirm-btn').dataset.sourceId = sourceId;

        const modal = new bootstrap.Modal(document.getElementById('source-delete-modal'));
        modal.show();
    }

    openGoalEditModal(goalId) {
        const goal = (this.state.goals || []).find(g => Number(g.id) === Number(goalId));
        if (!goal) return;

        document.getElementById('goal-edit-id').value = goal.id;
        document.getElementById('goal-edit-name').value = goal.name;
        document.getElementById('goal-edit-target-amount').value = goal.target_amount;
        document.getElementById('goal-edit-currency').value = goal.currency || 'ARS';
        document.getElementById('goal-edit-target-date').value = goal.target_date;
        document.getElementById('goal-edit-current-amount').value = goal.current_amount || 0;
        document.getElementById('goal-edit-status').value = goal.status || 'ACTIVE';

        const modal = new bootstrap.Modal(document.getElementById('goal-edit-modal'));
        modal.show();
    }

    confirmGoalDelete(goalId) {
        const goal = (this.state.goals || []).find(g => Number(g.id) === Number(goalId));
        if (!goal) return;

        document.getElementById('goal-delete-preview').textContent = `${goal.name} - $${this.formatNumber(goal.current_amount)} / $${this.formatNumber(goal.target_amount)}`;
        document.getElementById('goal-delete-confirm-btn').dataset.goalId = goalId;

        const modal = new bootstrap.Modal(document.getElementById('goal-delete-modal'));
        modal.show();
    }

    openBudgetEditModal(budgetId) {
        const budget = (this.state.budgets || []).find(b => Number(b.id) === Number(budgetId));
        if (!budget) return;

        document.getElementById('budget-edit-id').value = budget.id;
        document.getElementById('budget-edit-category').value = budget.category_id || '';
        document.getElementById('budget-edit-period').value = budget.period;
        document.getElementById('budget-edit-amount').value = budget.amount;
        document.getElementById('budget-edit-currency').value = budget.currency || 'ARS';
        document.getElementById('budget-edit-start-date').value = budget.start_date;
        document.getElementById('budget-edit-end-date').value = budget.end_date || '';

        const modal = new bootstrap.Modal(document.getElementById('budget-edit-modal'));
        modal.show();
    }

    confirmBudgetDelete(budgetId) {
        const budget = (this.state.budgets || []).find(b => Number(b.id) === Number(budgetId));
        if (!budget) return;

        const category = this.getCategoryById(Number(budget.category_id));
        const categoryName = category?.name || 'Sin categoría';

        document.getElementById('budget-delete-preview').textContent = `${categoryName} - $${this.formatNumber(budget.spent || 0)} / $${this.formatNumber(budget.amount || 0)}`;
        document.getElementById('budget-delete-confirm-btn').dataset.budgetId = budgetId;

        const modal = new bootstrap.Modal(document.getElementById('budget-delete-modal'));
        modal.show();
    }

    // Page Content Methods
    getDashboardContent() {
        const summary = this.getDashboardSummary();
        const recentMovements = (this.state.dashboard?.recent_movements || []).slice(0, 5);
        const balanceEvolution = this.state.dashboard?.balance_evolution || [];
        const summaryError = this.state.errors.dashboard || (summary ? null : 'El resumen no está disponible.');
        const currentPeriod = this.state.dashboard?.period_info?.period || 'month';

        // Get available money (dinero disponible) - this is the current balance across all sources
        const availableMoney = (this.state.dashboard?.sources || []).reduce((sum, s) => sum + (s.current_balance ?? s.initial_balance ?? 0), 0);

        return `
            <div class="container">
                <!-- Page Header with Breadcrumb -->
                <div class="page-header-block">
                    <nav class="breadcrumb" aria-label="Navegación">
                        <span class="breadcrumb-item">PECUS</span>
                        <span class="breadcrumb-separator">/</span>
                        <span class="breadcrumb-item breadcrumb-current">Dashboard</span>
                    </nav>
                    <hr class="page-separator">
                    <h1 class="page-title">Dashboard</h1>
                    <p class="page-subtitle">Tu dinero, reunido. Tu panorama, claro.</p>
                </div>

                <!-- Period Selector -->
                <div class="period-selector" role="group" aria-label="Selector de período">
                    <button class="period-btn ${currentPeriod === 'month' ? 'active' : ''}" data-period="month" type="button">Mes</button>
                    <button class="period-btn ${currentPeriod === 'week' ? 'active' : ''}" data-period="week" type="button">Semana</button>
                    <button class="period-btn ${currentPeriod === 'year' ? 'active' : ''}" data-period="year" type="button">Año</button>
                    <button class="period-btn ${currentPeriod === 'custom' ? 'active' : ''}" data-period="custom" type="button">Personalizado</button>
                </div>

                ${currentPeriod === 'custom' ? `
                <div class="card mb-4" id="dashboard-custom-period-form">
                    <div class="card-body">
                        <form class="row g-3">
                            <div class="col-md-5">
                                <label for="dashboard-start-date" class="form-label">Desde</label>
                                <input type="date" class="form-control" id="dashboard-start-date" value="${this.state.dashboard?.period_info?.start_date || ''}">
                            </div>
                            <div class="col-md-5">
                                <label for="dashboard-end-date" class="form-label">Hasta</label>
                                <input type="date" class="form-control" id="dashboard-end-date" value="${this.state.dashboard?.period_info?.end_date || ''}">
                            </div>
                            <div class="col-md-2 d-flex align-items-end">
                                <button type="submit" class="btn btn-primary w-100">Aplicar</button>
                            </div>
                        </form>
                    </div>
                </div>
                ` : ''}

                ${summaryError ? `<div class="alert alert-danger" role="alert">No se pudo cargar el resumen: ${summaryError}</div>` : ''}

                <!-- Stat Cards Grid -->
                <div class="dashboard-stats-grid">
                    <!-- Dinero disponible - Dark green card -->
                    <div class="stat-card stat-card-primary">
                        <div class="stat-card-header">
                            <h6 class="stat-card-title">Dinero disponible</h6>
                            <div class="stat-card-icon">
                                <i data-lucide="wallet"></i>
                            </div>
                        </div>
                        <div class="stat-card-value">$${this.formatNumber(availableMoney)}</div>
                    </div>

                    <!-- Ingresos - White card -->
                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h6 class="stat-card-title">Ingresos</h6>
                            <div class="stat-card-icon">
                                <i data-lucide="trending-up"></i>
                            </div>
                        </div>
                        <div class="stat-card-value text-success">+$${this.formatNumber(summary?.income || 0)}</div>
                    </div>

                    <!-- Gastos - White card -->
                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h6 class="stat-card-title">Gastos</h6>
                            <div class="stat-card-icon">
                                <i data-lucide="trending-down"></i>
                            </div>
                        </div>
                        <div class="stat-card-value text-error">-$${this.formatNumber(summary?.expenses || 0)}</div>
                    </div>

                    <!-- Balance - White card -->
                    <div class="stat-card">
                        <div class="stat-card-header">
                            <h6 class="stat-card-title">Balance</h6>
                            <div class="stat-card-icon">
                                <i data-lucide="scale"></i>
                            </div>
                        </div>
                        <div class="stat-card-value ${(summary?.balance || 0) >= 0 ? 'text-success' : 'text-error'}">$${this.formatNumber(summary?.balance || 0)}</div>
                    </div>
                </div>

                <!-- Quick Actions -->
                <div class="quick-actions-grid">
                    <a href="movements.html" class="quick-action-btn quick-action-btn-primary">
                        <i data-lucide="plus"></i> Nuevo movimiento
                    </a>
                    <a href="receipts.html" class="quick-action-btn quick-action-btn-outline">
                        <i data-lucide="upload"></i> Cargar comprobante
                    </a>
                    <a href="sources.html" class="quick-action-btn quick-action-btn-outline">
                        <i data-lucide="building-2"></i> Nueva fuente
                    </a>
                    <a href="receipts.html" class="quick-action-btn quick-action-btn-outline">
                        <i data-lucide="list-checks"></i> Revisar pendientes
                    </a>
                </div>

                <!-- Main Content Grid -->
                <div class="dashboard-main-grid">
                    <!-- Recent Movements -->
                    <div class="dashboard-card dashboard-card-large">
                        <div class="dashboard-card-header">
                            <h5 class="dashboard-card-title">Movimientos recientes</h5>
                            <a href="movements.html" class="btn btn-ghost btn-sm">Ver todos</a>
                        </div>
                        <div class="dashboard-card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover mb-0">
                                    <thead>
                                        <tr>
                                            <th>Fecha</th>
                                            <th>Descripción</th>
                                            <th>Fuente</th>
                                            <th>Categoría</th>
                                            <th class="text-end">Monto</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${this.state.errors.dashboard ? `<tr><td colspan="5" class="text-center py-4 text-danger">No se pudieron cargar los movimientos recientes.</td></tr>` : recentMovements.map((mov) => {
                                            const sourceName = mov.source?.name || this.getSourceById(Number(mov.source_id || mov.sourceId))?.name || 'Desconocido';
                                            const category = mov.category || this.getCategoryById(Number(mov.category_id || mov.categoryId));
                                            const categoryName = category?.name || 'Sin categoría';
                                            const categoryColor = category?.color || '#6c757d';
                                            return `
                                                <tr>
                                                    <td>${this.formatDate(mov.operation_date || mov.date)}</td>
                                                    <td>${mov.description || 'Sin descripción'}</td>
                                                    <td>${sourceName}</td>
                                                    <td>
                                                        <span class="badge" style="background:${categoryColor};color:white;">${categoryName}</span>
                                                    </td>
                                                    <td class="text-end ${mov.type === 'INCOME' ? 'text-success' : 'text-error'}">
                                                        ${mov.type === 'INCOME' ? '+' : '-'}$${this.formatNumber(mov.amount)}
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('') || '<tr><td colspan="5" class="text-center py-4">No hay movimientos para mostrar.</td></tr>'}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <!-- Gastos por categoría with Donut Chart -->
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h5 class="dashboard-card-title">Gastos por categoría</h5>
                        </div>
                        <div class="dashboard-card-body">
                            <div class="donut-chart-container" id="category-donut-chart">
                                ${this.state.dashboard?.category_distribution?.length ? `
                                    <canvas id="category-donut-canvas" width="200" height="200"></canvas>
                                    <div class="donut-center">
                                        <div class="donut-center-value">${this.state.dashboard.category_distribution.reduce((sum, c) => sum + (c.amount || 0), 0) > 0 ? this.state.dashboard.category_distribution[0].percentage + '%' : '0%'}</div>
                                        <div class="donut-center-label">del total</div>
                                    </div>
                                ` : '<p class="text-muted text-center mb-0 py-4">No hay datos de gastos para este período.</p>'}
                            </div>
                            <div class="donut-legend mt-3">
                                ${this.state.dashboard?.category_distribution?.length ? this.state.dashboard.category_distribution.map(cat => `
                                    <div class="donut-legend-item d-flex align-items-center gap-2 mb-2">
                                        <span class="donut-legend-color" style="background:${cat.color || '#6c757d'};"></span>
                                        <span class="donut-legend-name flex-grow-1">${cat.category}</span>
                                        <span class="donut-legend-amount">$${this.formatNumber(cat.amount)}</span>
                                        <span class="donut-legend-pct text-muted">${cat.percentage}%</span>
                                    </div>
                                `).join('') : ''}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Bottom Row: Saldos por fuente + Resumen del período -->
                <div class="dashboard-bottom-grid">
                    <!-- Saldos por fuente -->
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h5 class="dashboard-card-title">Saldos por fuente</h5>
                        </div>
                        <div class="dashboard-card-body">
                            ${(this.state.dashboard?.sources || []).length ? (this.state.dashboard?.sources || []).map(source => `
                                <div class="source-balance-item d-flex justify-content-between align-items-center py-2 border-bottom">
                                    <div class="d-flex align-items-center gap-2">
                                        <i data-lucide="${source.type === 'BANK' ? 'building-2' : source.type === 'CREDIT_CARD' ? 'credit-card' : source.type === 'CASH' ? 'banknote' : 'wallet'}" class="text-muted"></i>
                                        <span>${source.name}</span>
                                    </div>
                                    <div class="text-end ${(source.current_balance ?? source.initial_balance ?? 0) >= 0 ? 'text-success' : 'text-error'} fw-medium">
                                        $${this.formatNumber(Math.abs(source.current_balance ?? source.initial_balance ?? 0))}
                                    </div>
                                </div>
                            `).join('') : '<p class="text-muted mb-0">No hay fuentes configuradas.</p>'}
                        </div>
                    </div>

                    <!-- Resumen del período - Beige card -->
                    <div class="dashboard-card dashboard-card-beige">
                        <div class="dashboard-card-header">
                            <h5 class="dashboard-card-title">Resumen del período</h5>
                        </div>
                        <div class="dashboard-card-body">
                            <div class="row text-center g-0">
                                <div class="col-4 border-end">
                                    <div class="text-success fw-bold fs-5">+$${this.formatNumber(summary?.income || 0)}</div>
                                    <small class="text-muted d-block">Ingresos</small>
                                </div>
                                <div class="col-4 border-end">
                                    <div class="text-error fw-bold fs-5">-$${this.formatNumber(summary?.expenses || 0)}</div>
                                    <small class="text-muted d-block">Gastos</small>
                                </div>
                                <div class="col-4">
                                    <div class="${(summary?.balance || 0) >= 0 ? 'text-success' : 'text-error'} fw-bold fs-5">$${this.formatNumber(summary?.balance || 0)}</div>
                                    <small class="text-muted d-block">Balance</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getMovementsContent() {
        const movements = this.state.movements || [];
        const currentPage = this.state.movementsPage || 1;
        const totalPages = this.state.movementsTotalPages || 1;
        const hasMovements = movements.length > 0;

        return `
            <div class="container">
                <!-- Breadcrumb -->
                <nav class="breadcrumb-nav" aria-label="Breadcrumb">
                    <span class="breadcrumb-text">PECUS / Movimientos</span>
                </nav>
                <div class="breadcrumb-separator"></div>

                <!-- Page Header -->
                <header class="page-header">
                    <h1 class="page-title">Movimientos</h1>
                    <p class="page-subtitle">Todos tus ingresos y gastos, en un mismo lugar.</p>
                </header>

                <!-- Nuevo movimiento button -->
                <div class="page-actions">
                    <button type="button" class="btn btn-primary btn-icon-text" id="movement-create-btn" data-bs-toggle="modal" data-bs-target="#movement-create-modal">
                        <i data-lucide="plus" class="btn-icon"></i>
                        <span>Nuevo movimiento</span>
                    </button>
                </div>

                <!-- Filter Section -->
                <section class="filter-section">
                    <div class="filter-card">
                        <h2 class="filter-title">Filtrar movimientos</h2>
                        <form id="movements-filter-form" class="filter-form">
                            <div class="filter-row">
                                <!-- Buscar -->
                                <div class="filter-field filter-field-search">
                                    <label for="movement-search" class="filter-label">Buscar</label>
                                    <div class="filter-input-wrapper">
                                        <input type="text" class="filter-input" id="movement-search" name="search" placeholder="Descripción...">
                                        <i data-lucide="search" class="filter-icon filter-icon-search"></i>
                                    </div>
                                </div>

                                <!-- Categoría -->
                                <div class="filter-field">
                                    <label for="movement-category" class="filter-label">Categoría</label>
                                    <div class="filter-select-wrapper">
                                        <select class="filter-select" id="movement-category" name="category_id">
                                            <option value="">Todas</option>
                                            ${this.state.categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                                        </select>
                                        <i data-lucide="chevron-down" class="filter-icon filter-icon-chevron"></i>
                                    </div>
                                </div>

                                <!-- Tipo -->
                                <div class="filter-field">
                                    <label for="movement-type" class="filter-label">Tipo</label>
                                    <div class="filter-select-wrapper">
                                        <select class="filter-select" id="movement-type" name="type">
                                            <option value="">Todos</option>
                                            <option value="INCOME">Ingresos</option>
                                            <option value="EXPENSE">Gastos</option>
                                            <option value="INTERNAL_TRANSFER">Transferencias internas</option>
                                            <option value="EXTERNAL_TRANSFER">Transferencias externas</option>
                                            <option value="REFUND">Reintegros</option>
                                        </select>
                                        <i data-lucide="chevron-down" class="filter-icon filter-icon-chevron"></i>
                                    </div>
                                </div>

                                <!-- Fuente -->
                                <div class="filter-field">
                                    <label for="movement-source" class="filter-label">Fuente</label>
                                    <div class="filter-select-wrapper">
                                        <select class="filter-select" id="movement-source" name="source_id">
                                            <option value="">Todas</option>
                                            ${this.state.sources.map(src => `<option value="${src.id}">${src.name}</option>`).join('')}
                                        </select>
                                        <i data-lucide="chevron-down" class="filter-icon filter-icon-chevron"></i>
                                    </div>
                                </div>

                                <!-- Desde -->
                                <div class="filter-field">
                                    <label for="movement-date-from" class="filter-label">Desde</label>
                                    <div class="filter-input-wrapper">
                                        <input type="date" class="filter-input" id="movement-date-from" name="date_from">
                                        <i data-lucide="calendar" class="filter-icon filter-icon-calendar"></i>
                                    </div>
                                </div>

                                <!-- Hasta -->
                                <div class="filter-field">
                                    <label for="movement-date-to" class="filter-label">Hasta</label>
                                    <div class="filter-input-wrapper">
                                        <input type="date" class="filter-input" id="movement-date-to" name="date_to">
                                        <i data-lucide="calendar" class="filter-icon filter-icon-calendar"></i>
                                    </div>
                                </div>
                            </div>

                            <div class="filter-actions">
                                <button type="submit" class="btn btn-filter" id="movements-filter-btn">
                                    <i data-lucide="filter" class="btn-icon"></i>
                                    <span>Filtrar</span>
                                </button>
                                <button type="button" class="btn btn-clear" id="movements-clear-filters">
                                    <i data-lucide="x" class="btn-icon"></i>
                                    <span>Limpiar</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </section>

                <!-- Movements List -->
                <section class="movements-section">
                    <div class="movements-card">
                        <div class="movements-header">
                            <h2 class="movements-title">Lista de movimientos</h2>
                            <span class="movements-count">${hasMovements ? `${movements.length} movimiento${movements.length !== 1 ? 's' : ''}` : '0 movimientos'}</span>
                        </div>

                        ${hasMovements ? `
                        <div class="movements-table-wrapper">
                            <table class="movements-table" role="table">
                                <thead>
                                    <tr>
                                        <th scope="col">Fecha</th>
                                        <th scope="col">Descripción</th>
                                        <th scope="col">Fuente</th>
                                        <th scope="col">Categoría</th>
                                        <th scope="col">Tipo</th>
                                        <th scope="col" class="text-end">Monto</th>
                                        <th scope="col" class="text-end" style="width: 110px;">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${movements.map((mov, index) => {
                                        const sourceName = mov.source?.name || this.getSourceById(Number(mov.source_id || mov.sourceId))?.name || 'Desconocido';
                                        const category = mov.category || this.getCategoryById(Number(mov.category_id || mov.categoryId));
                                        const categoryName = category?.name || 'Sin categoría';
                                        const categoryColor = category?.color || '#6c757d';
                                        const typeLabel = this.getMovementTypeLabel(mov.type);
                                        const isExpense = mov.type === 'EXPENSE';
                                        const isIncome = mov.type === 'INCOME';
                                        const rowSeparator = index < movements.length - 1 ? '<tr class="movements-row-separator"><td colspan="7"><div class="row-separator"></div></td></tr>' : '';
                                        return `
                                            <tr class="movements-row">
                                                <td>${this.formatDate(mov.operation_date || mov.date)}</td>
                                                <td>${mov.description || 'Sin descripción'}</td>
                                                <td>${sourceName}</td>
                                                <td>
                                                    <span class="category-badge" style="background:${categoryColor};color:white;">${categoryName}</span>
                                                </td>
                                                <td>
                                                    <span class="type-badge ${isExpense ? 'type-badge-expense' : isIncome ? 'type-badge-income' : 'type-badge-other'}">${typeLabel}</span>
                                                </td>
                                                <td class="text-end ${isIncome ? 'text-success' : isExpense ? 'text-error' : ''}">
                                                    ${isIncome ? '+' : isExpense ? '-' : ''}$${this.formatNumber(mov.amount)}
                                                </td>
                                                <td class="text-end">
                                                    <div class="table-actions">
                                                        <button type="button" class="table-action-btn edit" data-movement-edit="${mov.id}" title="Editar" aria-label="Editar movimiento">
                                                            <i data-lucide="edit-2" class="table-action-icon"></i>
                                                        </button>
                                                        <button type="button" class="table-action-btn delete" data-movement-delete="${mov.id}" title="Eliminar" aria-label="Eliminar movimiento">
                                                            <i data-lucide="trash-2" class="table-action-icon"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                            ${rowSeparator}
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>

                        ${totalPages > 1 ? `
                        <div class="movements-pagination">
                            <nav aria-label="Paginación de movimientos">
                                <ul class="pagination-custom">
                                    <li class="pagination-item ${currentPage === 1 ? 'disabled' : ''}" data-page="${currentPage - 1}" aria-label="Anterior">
                                        <i data-lucide="chevron-left" class="pagination-icon"></i>
                                    </li>
                                    ${this.getPaginationPages(currentPage, totalPages).map(page => `
                                        <li class="pagination-item ${page === currentPage ? 'active' : ''} ${page === '...' ? 'pagination-ellipsis' : ''}" data-page="${page}" ${page === '...' ? 'aria-hidden="true"' : ''}>
                                            ${page === '...' ? '<span>…</span>' : page}
                                        </li>
                                    `).join('')}
                                    <li class="pagination-item ${currentPage === totalPages ? 'disabled' : ''}" data-page="${currentPage + 1}" aria-label="Siguiente">
                                        <i data-lucide="chevron-right" class="pagination-icon"></i>
                                    </li>
                                </ul>
                            </nav>
                        </div>
                        ` : ''}
                        ` : `
                        <div class="empty-state">
                            <div class="empty-state-icon">
                                <i data-lucide="list"></i>
                            </div>
                            <h6 class="empty-state-title">No hay movimientos</h6>
                            <p class="empty-state-description">No se encontraron movimientos con los filtros actuales.</p>
                            <button type="button" class="btn btn-primary" id="movement-create-btn-empty" data-bs-toggle="modal" data-bs-target="#movement-create-modal">
                                <i class="me-2" data-lucide="plus"></i> Crear primer movimiento
                            </button>
                        </div>
                        `}
                    </div>
                </section>

                <!-- Create Movement Modal -->
                <div class="modal fade" id="movement-create-modal" tabindex="-1" aria-labelledby="movement-create-modal-label" aria-hidden="true">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="movement-create-modal-label">Nuevo movimiento</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="movement-create-form">
                                <div class="modal-body">
                                    <div class="row g-3">
                                        <div class="col-md-6">
                                            <label for="movement-description" class="form-label">Descripción</label>
                                            <input type="text" class="form-control" id="movement-description" name="description" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="movement-type-create" class="form-label">Tipo</label>
                                            <select class="form-select" id="movement-type-create" name="type" required>
                                                <option value="">Seleccioná un tipo</option>
                                                <option value="INCOME">Ingreso</option>
                                                <option value="EXPENSE">Gasto</option>
                                                <option value="INTERNAL_TRANSFER">Transferencia interna</option>
                                                <option value="EXTERNAL_TRANSFER">Transferencia externa</option>
                                                <option value="REFUND">Reintegro</option>
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-amount" class="form-label">Monto</label>
                                            <input type="number" class="form-control" id="movement-amount" name="amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="movement-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-date" class="form-label">Fecha</label>
                                            <input type="date" class="form-control" id="movement-date" name="operation_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-source" class="form-label">Fuente</label>
                                            <select class="form-select" id="movement-source" name="source_id" required>
                                                <option value="">Seleccioná una fuente</option>
                                                ${this.state.sources.map(src => `<option value="${src.id}">${src.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-4" id="movement-dest-source-group" style="display: none;">
                                            <label for="movement-dest-source" class="form-label">Fuente destino</label>
                                            <select class="form-select" id="movement-dest-source" name="destination_source_id">
                                                <option value="">Seleccioná una fuente</option>
                                                ${this.state.sources.map(src => `<option value="${src.id}">${src.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-category" class="form-label">Categoría</label>
                                            <select class="form-select" id="movement-category" name="category_id" required>
                                                <option value="">Seleccioná una categoría</option>
                                                ${this.state.categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-12">
                                            <label for="movement-notes" class="form-label">Notas (opcional)</label>
                                            <textarea class="form-control" id="movement-notes" name="notes" rows="3"></textarea>
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar movimiento</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Edit Movement Modal -->
                <div class="modal fade" id="movement-edit-modal" tabindex="-1" aria-labelledby="movement-edit-modal-label" aria-hidden="true">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="movement-edit-modal-label">Editar movimiento</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="movement-edit-form">
                                <div class="modal-body">
                                    <input type="hidden" id="movement-edit-id" name="id">
                                    <div class="row g-3">
                                        <div class="col-md-6">
                                            <label for="movement-edit-description" class="form-label">Descripción</label>
                                            <input type="text" class="form-control" id="movement-edit-description" name="description" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="movement-edit-type" class="form-label">Tipo</label>
                                            <select class="form-select" id="movement-edit-type" name="type" required>
                                                <option value="INCOME">Ingreso</option>
                                                <option value="EXPENSE">Gasto</option>
                                                <option value="INTERNAL_TRANSFER">Transferencia interna</option>
                                                <option value="EXTERNAL_TRANSFER">Transferencia externa</option>
                                                <option value="REFUND">Reintegro</option>
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-edit-amount" class="form-label">Monto</label>
                                            <input type="number" class="form-control" id="movement-edit-amount" name="amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-edit-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="movement-edit-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-edit-date" class="form-label">Fecha</label>
                                            <input type="date" class="form-control" id="movement-edit-date" name="operation_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-edit-source" class="form-label">Fuente</label>
                                            <select class="form-select" id="movement-edit-source" name="source_id" required>
                                                <option value="">Seleccioná una fuente</option>
                                                ${this.state.sources.map(src => `<option value="${src.id}">${src.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-4" id="movement-edit-dest-source-group" style="display: none;">
                                            <label for="movement-edit-dest-source" class="form-label">Fuente destino</label>
                                            <select class="form-select" id="movement-edit-dest-source" name="destination_source_id">
                                                <option value="">Seleccioná una fuente</option>
                                                ${this.state.sources.map(src => `<option value="${src.id}">${src.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="movement-edit-category" class="form-label">Categoría</label>
                                            <select class="form-select" id="movement-edit-category" name="category_id" required>
                                                <option value="">Seleccioná una categoría</option>
                                                ${this.state.categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-12">
                                            <label for="movement-edit-notes" class="form-label">Notas (opcional)</label>
                                            <textarea class="form-control" id="movement-edit-notes" name="notes" rows="3"></textarea>
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Delete Movement Confirmation Modal -->
                <div class="modal fade" id="movement-delete-modal" tabindex="-1" aria-labelledby="movement-delete-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="movement-delete-modal-label">Eliminar movimiento</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p>¿Estás seguro de que querés eliminar este movimiento? Esta acción no se puede deshacer.</p>
                                <p class="text-muted" id="movement-delete-preview"></p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-error" id="movement-delete-confirm-btn">Eliminar</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getReceiptsContent() {
        const receipts = this.state.receipts || [];
        const pendingReceipt = receipts.find((receipt) => receipt.status !== 'CONFIRMED');
        const legacyProcessed = ['PROCESSING', 'PROCESSED'].includes(pendingReceipt?.status);
        const extracted = legacyProcessed ? {} : (pendingReceipt?.extracted_data || {});

        return `
            <div class="container receipts-page">
                <!-- Breadcrumb -->
                <nav class="receipts-breadcrumb" aria-label="breadcrumb">
                    <span class="breadcrumb-item">PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-item breadcrumb-current">Comprobantes</span>
                </nav>

                <!-- Page Header -->
                <header class="receipts-header">
                    <h1 class="receipts-title">Comprobantes</h1>
                    <p class="receipts-subtitle">Del comprobante al movimiento, con todo en orden.</p>
                </header>

                <div class="receipts-grid">
                    <!-- Left Panel: Seleccionar comprobante -->
                    <section class="receipts-upload-card">
                        <h2 class="receipts-section-title">Seleccionar comprobante</h2>

                        <div class="receipts-drop-zone" id="receipt-drop-zone">
                            <div class="receipts-file-icon" data-lucide="file"></div>
                            <button type="button" class="receipts-select-file-btn" id="receipt-select-file-btn">
                                <span data-lucide="file" class="receipts-btn-icon"></span>
                                <span>Seleccionar archivo</span>
                            </button>
                            <input type="file" id="receipt-file-input" accept=".jpg,.jpeg,.png,.pdf" class="receipts-file-input" hidden>
                            <p class="receipts-no-files">Sin archivos seleccionados</p>
                            <p class="receipts-file-hint">Formatos permitidos: JPG, PNG, PDF. Máximo 10MB.</p>
                        </div>

                        <button type="button" class="receipts-upload-btn" id="receipt-upload-btn" disabled>
                            <span data-lucide="upload" class="receipts-btn-icon"></span>
                            <span>Subir comprobante</span>
                        </button>
                    </section>

                    <!-- Right Panel: Completar datos manualmente -->
                    ${pendingReceipt ? `
                    <section class="receipts-review-card">
                        <h2 class="receipts-section-title">Completar datos manualmente</h2>

                        <div class="receipts-alert">
                            <span>PECUS guardó el archivo, pero todavía no extrae información. Revisá el comprobante y cargá sus datos.</span>
                        </div>

                        <button type="button" class="receipts-open-file-btn" data-receipt-file="${pendingReceipt.id}">
                            <span data-lucide="file-text" class="receipts-btn-icon"></span>
                            <span>Abrir comprobante</span>
                        </button>

                        <form id="receipt-review-form" data-receipt-id="${pendingReceipt.id}" class="receipts-review-form">
                            <div class="receipts-form-row">
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Monto</label>
                                    <input id="review-amount" type="number" min="0.01" step="0.01" required class="receipts-form-control" value="${extracted.amount ?? ''}">
                                </div>
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Fecha</label>
                                    <div class="receipts-date-wrapper">
                                        <input id="review-date" type="text" required class="receipts-form-control" placeholder="dd/mm/aaaa" value="${extracted.date ? this.formatDateForInput(extracted.date) : ''}" autocomplete="off">
                                        <span data-lucide="calendar" class="receipts-date-icon"></span>
                                    </div>
                                </div>
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Comercio</label>
                                    <input id="review-merchant" class="receipts-form-control" value="${extracted.merchant || ''}">
                                </div>
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Moneda</label>
                                    <input id="review-currency" maxlength="3" required class="receipts-form-control" placeholder="Ej.: ARS" value="${extracted.currency || ''}">
                                </div>
                            </div>

                            <div class="receipts-form-row">
                                <div class="receipts-form-group receipts-form-group-full">
                                    <label class="receipts-form-label">Descripción</label>
                                    <input id="review-description" class="receipts-form-control" value="${extracted.description || ''}">
                                </div>
                            </div>

                            <div class="receipts-form-row">
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Tipo</label>
                                    <select id="review-operation-type" class="receipts-form-select" required>
                                        <option value="" ${extracted.operation_type ? '' : 'selected'}>Seleccioná un tipo</option>
                                        <option value="EXPENSE" ${extracted.operation_type === 'EXPENSE' ? 'selected' : ''}>Gasto</option>
                                        <option value="INCOME" ${extracted.operation_type === 'INCOME' ? 'selected' : ''}>Ingreso</option>
                                    </select>
                                </div>
                                <div class="receipts-form-group">
                                    <label class="receipts-form-label">Fuente</label>
                                    <select id="review-source" class="receipts-form-select" required>
                                        <option value="">Seleccioná una fuente</option>
                                        ${this.state.sources.map((source) => `<option value="${source.id}" ${Number(extracted.source_id) === Number(source.id) ? 'selected' : ''}>${source.name}</option>`).join('')}
                                    </select>
                                </div>
                            </div>

                            <div class="receipts-form-row">
                                <div class="receipts-form-group receipts-form-group-full">
                                    <label class="receipts-form-label">Categoría</label>
                                    <select id="review-category" class="receipts-form-select" required>
                                        <option value="">Seleccioná una categoría</option>
                                        ${this.state.categories.map((category) => `<option value="${category.id}" ${Number(extracted.category_id) === Number(category.id) ? 'selected' : ''}>${category.name}</option>`).join('')}
                                    </select>
                                </div>
                            </div>

                            <div class="receipts-form-actions">
                                <button type="submit" class="receipts-save-btn">Guardar revisión</button>
                                ${pendingReceipt.status === 'REQUIRES_REVIEW' ? `<button type="button" class="receipts-create-movement-btn" id="receipt-confirm-button" data-receipt-id="${pendingReceipt.id}">Crear movimiento</button>` : ''}
                            </div>
                        </form>
                    </section>
                    ` : `
                    <section class="receipts-review-card receipts-review-card-empty">
                        <h2 class="receipts-section-title">Completar datos manualmente</h2>
                        <p class="receipts-empty-state">Sube un comprobante para completar sus datos.</p>
                    </section>
                    `}
                </div>

                <!-- Comprobantes recientes -->
                <section class="receipts-list-card">
                    <h2 class="receipts-section-title">Comprobantes recientes</h2>

                    ${this.state.errors.receipts ? `<div class="alert alert-danger">No se pudieron cargar los comprobantes: ${this.state.errors.receipts}</div>` : ''}

                    <div class="receipts-table-wrapper">
                        <table class="receipts-table">
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Comercio</th>
                                    <th>Monto</th>
                                    <th>Estado</th>
                                    <th>Archivo</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${receipts.length ? receipts.map((receipt) => {
                                    let statusText, statusClass;
                                    switch (receipt.status) {
                                        case 'CONFIRMED':
                                            statusText = 'Movimiento creado';
                                            statusClass = 'receipts-status-confirmed';
                                            break;
                                        case 'REQUIRES_REVIEW':
                                            statusText = 'Revisión manual completa';
                                            statusClass = 'receipts-status-review';
                                            break;
                                        case 'PROCESSING':
                                        case 'PROCESSED':
                                            statusText = 'Requiere nueva revisión manual';
                                            statusClass = 'receipts-status-processing';
                                            break;
                                        default:
                                            statusText = 'Archivo recibido';
                                            statusClass = 'receipts-status-received';
                                    }
                                    const merchant = receipt.extracted_data?.merchant || receipt.file_name || 'Sin nombre';
                                    const amount = receipt.extracted_data?.amount ? `$${this.formatNumber(Number(receipt.extracted_data.amount))}` : 'Pendiente de carga manual';
                                    const date = this.formatDate(receipt.created_at);

                                    return `
                                        <tr>
                                            <td>${date}</td>
                                            <td>${merchant}</td>
                                            <td>${amount}</td>
                                            <td><span class="receipts-status-badge ${statusClass}">${statusText}</span></td>
                                            <td><button type="button" class="receipts-open-btn" data-receipt-file="${receipt.id}"><span data-lucide="external-link" class="receipts-btn-icon"></span>Abrir archivo</button></td>
                                        </tr>
                                    `;
                                }).join('') : '<tr><td colspan="5" class="receipts-empty-row">Todavía no hay comprobantes cargados.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        `;
    }

    formatDateForInput(dateStr) {
        // Convert YYYY-MM-DD to dd/mm/yyyy
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) {
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return dateStr;
    }

    getSourcesContent() {
        const sources = this.state.sources || [];

        return `
            <div class="container sources-page">
                <!-- Breadcrumb -->
                <nav class="sources-breadcrumb" aria-label="breadcrumb">
                    <span class="breadcrumb-item">PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-item breadcrumb-current">Fuentes</span>
                </nav>

                <!-- Page Header -->
                <header class="sources-header">
                    <div class="sources-header-info">
                        <h1 class="sources-title">Fuentes</h1>
                        <p class="sources-subtitle">Tu dinero, en cada uno de sus lugares.</p>
                    </div>
                    <button type="button" class="sources-new-btn" id="sources-new-btn" data-bs-toggle="modal" data-bs-target="#source-create-modal">
                        <span data-lucide="plus" class="sources-btn-icon"></span>
                        <span>Nueva fuente</span>
                    </button>
                </header>

                <div class="sources-grid">
                    <!-- Left Panel: Mis fuentes -->
                    <section class="sources-list-card">
                        <h2 class="sources-section-title">Mis fuentes</h2>
                        <div class="sources-source-list">
                            ${this.state.errors.sources ? `<div class="sources-empty-state">No se pudieron cargar las fuentes: ${this.state.errors.sources}</div>` : sources.map((source) => {
                                const currentBalance = source.current_balance ?? source.initial_balance ?? 0;
                                const isActive = source.status === 'ACTIVE';
                                const icon = source.type === 'BANK' ? 'building-2' : source.type === 'CREDIT_CARD' ? 'credit-card' : source.type === 'CASH' ? 'banknote' : 'wallet';
                                const typeLabel = this.getSourceTypeLabel(source.type);
                                return `
                                    <div class="sources-source-card ${isActive ? 'sources-source-card--active' : ''}">
                                        <div class="sources-source-top">
                                            <div class="sources-source-icon">
                                                <i data-lucide="${icon}"></i>
                                            </div>
                                            <div class="sources-source-details">
                                                <h3 class="sources-source-name">${source.name}</h3>
                                                <span class="sources-source-type">${typeLabel}</span>
                                            </div>
                                        </div>
                                        <div class="sources-source-bottom">
                                            <div class="sources-source-balance">$${this.formatNumber(Math.abs(currentBalance))}${currentBalance < 0 ? ' (deuda)' : ''}</div>
                                            <div class="sources-source-actions">
                                                <button type="button" class="sources-source-btn sources-source-btn--edit" data-source-edit="${source.id}" title="Editar">
                                                    <span data-lucide="edit-2" class="sources-btn-icon"></span>
                                                    <span>Editar</span>
                                                </button>
                                                <button type="button" class="sources-source-btn sources-source-btn--delete" data-source-delete="${source.id}" title="Eliminar">
                                                    <span data-lucide="trash-2" class="sources-btn-icon"></span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('') || '<div class="sources-empty-state">No hay fuentes cargadas.</div>'}
                        </div>
                    </section>

                    <!-- Right Panel: Agregar fuente -->
                    <section class="sources-form-card">
                        <h2 class="sources-section-title">Agregar fuente</h2>
                        <form id="source-create-form" class="sources-create-form">
                            <div class="sources-form-group">
                                <label class="sources-form-label">Nombre</label>
                                <input type="text" id="source-name" name="name" class="sources-form-control" required maxlength="255">
                            </div>
                            <div class="sources-form-group">
                                <label class="sources-form-label">Tipo</label>
                                <div class="sources-input-wrapper">
                                    <select id="source-type" name="type" class="sources-form-select" required>
                                        <option value="">Seleccioná un tipo</option>
                                        <option value="BANK">Banco</option>
                                        <option value="CREDIT_CARD">Tarjeta de crédito</option>
                                        <option value="WALLET">Billetera virtual</option>
                                        <option value="CASH">Efectivo</option>
                                        <option value="OTHER">Otro</option>
                                    </select>
                                    <span data-lucide="chevron-down" class="sources-select-icon"></span>
                                </div>
                            </div>
                            <div class="sources-form-group">
                                <label class="sources-form-label">Moneda</label>
                                <div class="sources-input-wrapper">
                                    <input type="text" id="source-currency" name="currency" class="sources-form-control" maxlength="3" placeholder="ARS" value="ARS" required>
                                    <span data-lucide="chevron-down" class="sources-select-icon"></span>
                                </div>
                            </div>
                            <div class="sources-form-group">
                                <label class="sources-form-label">Saldo inicial</label>
                                <input type="number" id="source-initial-balance" name="initial_balance" class="sources-form-control" min="0" step="0.01" required>
                            </div>
                            <button type="submit" class="sources-save-btn" id="source-save-btn">Guardar fuente</button>
                        </form>
                    </section>
                </div>

                <!-- Edit Source Modal -->
                <div class="modal fade" id="source-edit-modal" tabindex="-1" aria-labelledby="source-edit-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="source-edit-modal-label">Editar fuente</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="source-edit-modal-form">
                                <div class="modal-body">
                                    <input type="hidden" id="modal-source-edit-id" name="id">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="modal-source-edit-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="modal-source-edit-name" name="name" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="modal-source-edit-type" class="form-label">Tipo</label>
                                            <select class="form-select" id="modal-source-edit-type" name="type" required>
                                                <option value="BANK">Banco</option>
                                                <option value="CREDIT_CARD">Tarjeta de crédito</option>
                                                <option value="WALLET">Billetera virtual</option>
                                                <option value="CASH">Efectivo</option>
                                                <option value="OTHER">Otro</option>
                                            </select>
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-source-edit-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="modal-source-edit-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-source-edit-initial-balance" class="form-label">Saldo inicial</label>
                                            <input type="number" class="form-control" id="modal-source-edit-initial-balance" name="initial_balance" min="0" step="0.01" required>
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Delete Source Confirmation Modal -->
                <div class="modal fade" id="source-delete-modal" tabindex="-1" aria-labelledby="source-delete-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="source-delete-modal-label">Eliminar fuente</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p>¿Estás seguro de que querés eliminar esta fuente? Esta acción no se puede deshacer.</p>
                                <p class="text-muted" id="source-delete-preview"></p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-error" id="source-delete-confirm-btn">Eliminar</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Create Source Modal -->
                <div class="modal fade" id="source-create-modal" tabindex="-1" aria-labelledby="source-create-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="source-create-modal-label">Nueva fuente</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="source-create-modal-form">
                                <div class="modal-body">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="modal-source-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="modal-source-name" name="name" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="modal-source-type" class="form-label">Tipo</label>
                                            <select class="form-select" id="modal-source-type" name="type" required>
                                                <option value="">Seleccioná un tipo</option>
                                                <option value="BANK">Banco</option>
                                                <option value="CREDIT_CARD">Tarjeta de crédito</option>
                                                <option value="WALLET">Billetera virtual</option>
                                                <option value="CASH">Efectivo</option>
                                                <option value="OTHER">Otro</option>
                                            </select>
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-source-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="modal-source-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-source-initial-balance" class="form-label">Saldo inicial</label>
                                            <input type="number" class="form-control" id="modal-source-initial-balance" name="initial_balance" min="0" step="0.01" required>
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar fuente</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getCategoriesContent() {
        const categories = this.state.categories || [];
        const errorHtml = this.state.errors.categories
            ? `<div class="categorias-empty-state">No se pudieron cargar las categorías: ${this.state.errors.categories}</div>`
            : '';

        return `
            <div class="categorias-page">
                <!-- Breadcrumb -->
                <div class="categorias-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Categorías</span>
                </div>

                <!-- Page Header -->
                <div class="categorias-header">
                    <div class="categorias-header-info">
                        <h1 class="categorias-title">Categorías</h1>
                        <p class="categorias-subtitle">Ordená tus movimientos para ver mejor.</p>
                    </div>
                    <button type="button" class="categorias-new-btn" data-bs-toggle="modal" data-bs-target="#category-create-modal">
                        <i class="categorias-btn-icon" data-lucide="plus"></i>
                        Nueva categoría
                    </button>
                </div>

                <!-- Two-Column Grid -->
                <div class="categorias-grid">
                    <!-- Left: Mis categorías -->
                    <div class="categorias-list-card">
                        <h2 class="categorias-section-title">Mis categorías</h2>
                        <p class="categorias-section-subtitle">${categories.length} categorías</p>
                        <div class="categorias-category-list">
                            ${errorHtml}
                            ${categories.map((category) => {
                                const isIncome = category.type === 'INCOME';
                                const iconBgClass = isIncome ? 'categorias-category-icon--income' : '';
                                return `
                                    <div class="categorias-category-card">
                                        <div class="categorias-category-content">
                                            <div class="categorias-category-icon ${iconBgClass}">
                                                <i data-lucide="${category.icon || 'tag'}"></i>
                                            </div>
                                            <div class="categorias-category-details">
                                                <span class="categorias-category-name">${category.name}</span>
                                                <span class="categorias-category-type">${isIncome ? 'Ingreso' : 'Gasto'}</span>
                                            </div>
                                        </div>
                                        <div class="categorias-category-actions">
                                            <button type="button" class="categorias-category-btn" data-category-edit="${category.id}" title="Editar">
                                                <i class="categorias-btn-icon" data-lucide="edit-2"></i>
                                            </button>
                                            <button type="button" class="categorias-category-btn" data-category-delete="${category.id}" title="Eliminar">
                                                <i class="categorias-btn-icon" data-lucide="trash-2"></i>
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('') || '<div class="categorias-empty-state">No hay categorías cargadas.</div>'}
                        </div>
                    </div>

                    <!-- Right: Crear nueva categoría form -->
                    <div class="categorias-form-card">
                        <form id="category-create-form" class="categorias-create-form">
                            <h2 class="categorias-section-title">Crear nueva categoría</h2>

                            <div class="categorias-form-group">
                                <label class="categorias-form-label">Nombre</label>
                                <input type="text" class="categorias-form-control" id="category-name" name="name" required maxlength="255" placeholder="Nombre de la categoría">
                            </div>

                            <div class="categorias-form-group">
                                <label class="categorias-form-label">Tipo</label>
                                <div class="categorias-input-wrapper">
                                    <select class="categorias-form-select" id="category-type" name="type" required>
                                        <option value="">Seleccioná un tipo</option>
                                        <option value="EXPENSE">Gasto</option>
                                        <option value="INCOME">Ingreso</option>
                                    </select>
                                    <i class="categorias-select-icon" data-lucide="chevron-down"></i>
                                </div>
                            </div>

                            <div class="categorias-form-group">
                                <label class="categorias-form-label">Icono</label>
                                <div class="categorias-input-wrapper">
                                    <input type="text" class="categorias-form-control" id="category-icon" name="icon" placeholder="tag" value="tag">
                                    <i class="categorias-select-icon" data-lucide="chevron-down"></i>
                                </div>
                            </div>

                            <div class="categorias-form-group">
                                <label class="categorias-form-label">Color</label>
                                <div class="categorias-color-selector">
                                    <input type="color" class="categorias-color-preview" id="category-color" name="color" value="#2a6151" title="Elegí un color">
                                </div>
                            </div>

                            <button type="submit" class="categorias-save-btn">Guardar</button>
                        </form>
                    </div>
                </div>

                <!-- Create Category Modal -->
                <div class="modal fade" id="category-create-modal" tabindex="-1" aria-labelledby="category-create-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="category-create-modal-label">Nueva categoría</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="category-create-modal-form">
                                <div class="modal-body">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="modal-category-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="modal-category-name" name="name" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="modal-category-type" class="form-label">Tipo</label>
                                            <select class="form-select" id="modal-category-type" name="type" required>
                                                <option value="">Seleccioná un tipo</option>
                                                <option value="EXPENSE">Gasto</option>
                                                <option value="INCOME">Ingreso</option>
                                            </select>
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-category-icon" class="form-label">Icono</label>
                                            <input type="text" class="form-control" id="modal-category-icon" name="icon" placeholder="tag" value="tag">
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-category-color" class="form-label">Color</label>
                                            <input type="color" class="form-control form-control-color" id="modal-category-color" name="color" value="#6c757d" title="Elegí un color">
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar categoría</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Edit Category Modal -->
                <div class="modal fade" id="category-edit-modal" tabindex="-1" aria-labelledby="category-edit-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="category-edit-modal-label">Editar categoría</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="category-edit-modal-form">
                                <div class="modal-body">
                                    <input type="hidden" id="modal-category-edit-id" name="id">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="modal-category-edit-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="modal-category-edit-name" name="name" required maxlength="255">
                                        </div>
                                        <div class="col-md-6">
                                            <label for="modal-category-edit-type" class="form-label">Tipo</label>
                                            <select class="form-select" id="modal-category-edit-type" name="type" required>
                                                <option value="EXPENSE">Gasto</option>
                                                <option value="INCOME">Ingreso</option>
                                            </select>
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-category-edit-icon" class="form-label">Icono</label>
                                            <input type="text" class="form-control" id="modal-category-edit-icon" name="icon" placeholder="tag" value="tag">
                                        </div>
                                        <div class="col-md-3">
                                            <label for="modal-category-edit-color" class="form-label">Color</label>
                                            <input type="color" class="form-control form-control-color" id="modal-category-edit-color" name="color" value="#6c757d" title="Elegí un color">
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Delete Category Confirmation Modal -->
                <div class="modal fade" id="category-delete-modal" tabindex="-1" aria-labelledby="category-delete-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="category-delete-modal-label">Eliminar categoría</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p>¿Estás seguro de que querés eliminar esta categoría? Esta acción no se puede deshacer.</p>
                                <p class="text-muted" id="category-delete-preview"></p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-error" id="category-delete-confirm-btn">Eliminar</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getAnalysisContent() {
        const movements = this.state.movements || [];
        const dashboard = this.state.dashboard || {};
        const categoryDistribution = dashboard.category_distribution || [];
        const sources = this.state.sources || [];
        const sourcesWithBalances = dashboard.sources || [];

        // Calculate monthly evolution data
        const monthlyData = this.calculateMonthlyEvolution(movements);

        // Calculate income vs expenses by month
        const incomeVsExpenses = this.calculateIncomeVsExpenses(movements);

        // Calculate expenses by source
        const expensesBySource = this.calculateExpensesBySource(movements);

        const income = dashboard.summary?.income || 0;
        const expenses = dashboard.summary?.expenses || 0;
        const balance = dashboard.summary?.balance || 0;
        const totalSources = sourcesWithBalances.reduce((sum, s) => sum + (s.current_balance || 0), 0);
        const confirmedMovements = movements.filter(m => m.status === 'CONFIRMED').length;

        return `
            <div class="analisis-page">
                <!-- Breadcrumb -->
                <div class="analisis-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Análisis</span>
                </div>

                <!-- Page Header -->
                <div class="analisis-header">
                    <div class="analisis-header-content">
                        <h1 class="analisis-title">Análisis</h1>
                        <p class="analisis-subtitle">Entendé cómo se mueve tu dinero.</p>
                    </div>
                    <div class="analisis-period-selector">
                        <button type="button" class="analisis-period-btn active" data-analysis-period="month">Mes</button>
                        <button type="button" class="analisis-period-btn" data-analysis-period="quarter">Trimestre</button>
                        <button type="button" class="analisis-period-btn" data-analysis-period="year">Año</button>
                    </div>
                </div>

                <!-- Workspace -->
                <div class="analisis-workspace">
                    <!-- Section: Resumen del período -->
                    <h2 class="analisis-section-title">Resumen del período</h2>

                    <!-- Stats Grid -->
                    <div class="analisis-stats-grid">
                        <div class="analisis-stat-card">
                            <div class="analisis-stat-value">$${this.formatNumber(income)}</div>
                            <div class="analisis-stat-label">Ingresos</div>
                        </div>
                        <div class="analisis-stat-card">
                            <div class="analisis-stat-value">$${this.formatNumber(expenses)}</div>
                            <div class="analisis-stat-label">Gastos</div>
                        </div>
                        <div class="analisis-stat-card analisis-stat-card--active">
                            <div class="analisis-stat-value">$${this.formatNumber(balance)}</div>
                            <div class="analisis-stat-label">Balance</div>
                        </div>
                        <div class="analisis-stat-card">
                            <div class="analisis-stat-value">$${this.formatNumber(totalSources)}</div>
                            <div class="analisis-stat-label">Saldo total en fuentes</div>
                        </div>
                        <div class="analisis-stat-card">
                            <div class="analisis-stat-value">${confirmedMovements}</div>
                            <div class="analisis-stat-label">Movimientos confirmados</div>
                        </div>
                    </div>

                    <!-- Row: Evolución financiera + Distribución de gastos -->
                    <div class="analisis-row">
                        <div class="analisis-card analisis-card--large">
                            <div class="analisis-card-header">
                                <h3 class="analisis-card-title">Evolución financiera</h3>
                                <p class="analisis-card-subtitle">Evolución mensual</p>
                            </div>
                            <div class="analisis-card-body">
                                <div class="analisis-chart-legend">
                                    <div class="analisis-legend-item analisis-legend-item--ingresos">
                                        <span class="analisis-legend-dot"></span>
                                        <span class="analisis-legend-label">Ingresos</span>
                                    </div>
                                    <div class="analisis-legend-item analisis-legend-item--gastos">
                                        <span class="analisis-legend-dot"></span>
                                        <span class="analisis-legend-label">Gastos</span>
                                    </div>
                                    <div class="analisis-legend-item analisis-legend-item--balance">
                                        <span class="analisis-legend-dot"></span>
                                        <span class="analisis-legend-label">Balance</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="analisis-card analisis-card--small">
                            <div class="analisis-card-header">
                                <h3 class="analisis-card-title">Distribución de gastos</h3>
                            </div>
                            <div class="analisis-card-body analisis-donut-card">
                                ${categoryDistribution.length ? `
                                <div class="analisis-donut">
                                    <div class="analisis-donut-circle analisis-donut-circle--alimentacion"></div>
                                    <div class="analisis-donut-percentage">100%</div>
                                </div>
                                <div class="analisis-donut-info">
                                    <div class="analisis-donut-label">Alimentación</div>
                                    <div class="analisis-donut-amount">$10</div>
                                </div>
                                ` : '<p class="text-muted mb-0">No hay datos de distribución de gastos.</p>'}
                            </div>
                        </div>
                    </div>

                    <!-- Row: Ingresos vs Gastos + Gastos por fuente -->
                    <div class="analisis-row">
                        <div class="analisis-card analisis-card--medium">
                            <div class="analisis-card-header">
                                <h3 class="analisis-card-title">Ingresos vs Gastos</h3>
                                <p class="analisis-card-subtitle">Últimos 6 meses</p>
                            </div>
                            <div class="analisis-card-body">
                                <div class="analisis-chart-legend">
                                    <div class="analisis-legend-item analisis-legend-item--ingresos">
                                        <span class="analisis-legend-dot"></span>
                                        <span class="analisis-legend-label">Ingresos</span>
                                    </div>
                                    <div class="analisis-legend-item analisis-legend-item--gastos">
                                        <span class="analisis-legend-dot"></span>
                                        <span class="analisis-legend-label">Gastos</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="analisis-card analisis-card--medium">
                            <div class="analisis-card-header">
                                <h3 class="analisis-card-title">Gastos por fuente</h3>
                            </div>
                            <div class="analisis-card-body analisis-source-card">
                                ${expensesBySource.length ? `
                                <div class="analisis-source-header">mp</div>
                                <div class="analisis-source-bar">
                                    <div class="analisis-source-bar-fill analisis-source-bar-fill--primary" style="width: 100%"></div>
                                </div>
                                <div class="analisis-source-axis">
                                    <span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>10</span>
                                </div>
                                <div class="analisis-source-total">$10</div>
                                ` : '<p class="text-muted mb-0">No hay datos de gastos por fuente.</p>'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getGoalsContent() {
        const goals = this.state.goals || [];
        const goalsError = this.state.errors.goals;

        return `
            <div class="metas-page">
                <!-- Breadcrumb -->
                <div class="metas-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Metas</span>
                </div>

                <!-- Page Header -->
                <div class="metas-header">
                    <h1 class="metas-title">Metas</h1>
                    <p class="metas-subtitle">Cada paso te acerca a lo que querés.</p>
                </div>

                <!-- Action Button -->
                <div class="metas-actions">
                    <button type="button" class="btn btn-primary-outline metas-btn-nueva" data-bs-toggle="modal" data-bs-target="#goal-create-modal">
                        <i class="me-2" data-lucide="plus"></i> Nueva meta
                    </button>
                </div>

                ${goalsError ? `<div class="alert alert-danger mb-4">No se pudieron cargar las metas: ${goalsError}</div>` : ''}

                <!-- Área de trabajo -->
                <div class="metas-workspace">
                    ${goals.length ? goals.map(goal => {
                        const progress = goal.progress ?? 0;
                        const current = goal.current_amount ?? 0;
                        const target = goal.target_amount ?? 0;
                        return `
                            <div class="metas-card">
                                <div class="metas-card-header">
                                    <h2 class="metas-goal-name">${goal.name}</h2>
                                    <div class="metas-goal-actions">
                                        <button type="button" class="metas-btn-edit" data-goal-edit="${goal.id}" title="Editar">
                                            <i data-lucide="edit-2"></i><span>Editar</span>
                                        </button>
                                        <button type="button" class="metas-btn-delete" data-goal-delete="${goal.id}" title="Eliminar meta">
                                            <i data-lucide="trash-2"></i>
                                        </button>
                                    </div>
                                </div>
                                <div class="metas-status-badge">
                                    <span class="metas-status-text">ARS - ${goal.status === 'COMPLETED' ? 'Completada' : goal.status === 'ARCHIVED' ? 'Archivada' : 'Activa'}</span>
                                </div>
                                <div class="metas-progress-section">
                                    <div class="metas-current-amount">$${this.formatNumber(current)}</div>
                                    <div class="metas-target-text">de $${this.formatNumber(target)}</div>
                                    <div class="metas-progress-percentage">${progress.toFixed(1)}%</div>
                                    <div class="metas-progress-bar">
                                        <div class="metas-progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
                                    </div>
                                    <div class="metas-progress-detail">$${this.formatNumber(current)} / $${this.formatNumber(target)}</div>
                                </div>
                            </div>
                        `;
                    }).join('') : `
                        <div class="metas-empty-state">
                            <div class="metas-empty-icon">
                                <i data-lucide="target"></i>
                            </div>
                            <p class="metas-empty-title">No hay metas creadas aún.</p>
                            <p class="metas-empty-subtitle">¡Creá tu primera meta de ahorro!</p>
                            <button type="button" class="metas-btn-nueva" data-bs-toggle="modal" data-bs-target="#goal-create-modal">
                                <i class="me-2" data-lucide="plus"></i> Nueva meta
                            </button>
                        </div>
                    `}

                    <div class="metas-date-card">
                        <div class="metas-date-icon">
                            <i data-lucide="calendar"></i>
                        </div>
                        <div class="metas-date-content">
                            <span class="metas-date-label">Fecha objetivo</span>
                            <span class="metas-date-value">14/01/2027</span>
                        </div>
                        <div class="metas-date-dots">
                            <div class="metas-dot"></div><div class="metas-dot"></div><div class="metas-dot"></div>
                            <div class="metas-dot"></div><div class="metas-dot"></div><div class="metas-dot"></div>
                            <div class="metas-dot"></div><div class="metas-dot"></div><div class="metas-dot"></div>
                            <div class="metas-dot"></div><div class="metas-dot"></div><div class="metas-dot"></div>
                        </div>
                    </div>
                </div>

                <!-- Create Goal Modal -->
                <div class="modal fade" id="goal-create-modal" tabindex="-1" aria-labelledby="goal-create-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="goal-create-modal-label">Nueva meta</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="goal-create-form">
                                <div class="modal-body">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="goal-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="goal-name" name="name" required maxlength="255" placeholder="Ej: Viaje a Europa">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-target-amount" class="form-label">Monto objetivo</label>
                                            <input type="number" class="form-control" id="goal-target-amount" name="target_amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="goal-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-target-date" class="form-label">Fecha objetivo</label>
                                            <input type="date" class="form-control" id="goal-target-date" name="target_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-current-amount" class="form-label">Monto actual (opcional)</label>
                                            <input type="number" class="form-control" id="goal-current-amount" name="current_amount" min="0" step="0.01" value="0">
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar meta</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Edit Goal Modal -->
                <div class="modal fade" id="goal-edit-modal" tabindex="-1" aria-labelledby="goal-edit-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="goal-edit-modal-label">Editar meta</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="goal-edit-form">
                                <div class="modal-body">
                                    <input type="hidden" id="goal-edit-id" name="id">
                                    <div class="row g-3">
                                        <div class="col-12">
                                            <label for="goal-edit-name" class="form-label">Nombre</label>
                                            <input type="text" class="form-control" id="goal-edit-name" name="name" required maxlength="255">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-edit-target-amount" class="form-label">Monto objetivo</label>
                                            <input type="number" class="form-control" id="goal-edit-target-amount" name="target_amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-edit-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="goal-edit-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-edit-target-date" class="form-label">Fecha objetivo</label>
                                            <input type="date" class="form-control" id="goal-edit-target-date" name="target_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-edit-current-amount" class="form-label">Monto actual</label>
                                            <input type="number" class="form-control" id="goal-edit-current-amount" name="current_amount" min="0" step="0.01">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="goal-edit-status" class="form-label">Estado</label>
                                            <select class="form-select" id="goal-edit-status" name="status">
                                                <option value="ACTIVE">Activa</option>
                                                <option value="COMPLETED">Completada</option>
                                                <option value="ARCHIVED">Archivada</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Delete Goal Confirmation Modal -->
                <div class="modal fade" id="goal-delete-modal" tabindex="-1" aria-labelledby="goal-delete-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="goal-delete-modal-label">Eliminar meta</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p>¿Estás seguro de que querés eliminar esta meta? Esta acción no se puede deshacer.</p>
                                <p class="text-muted" id="goal-delete-preview"></p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-error" id="goal-delete-confirm-btn">Eliminar</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getBudgetsContent() {
        const budgets = this.state.budgets || [];
        const budgetsError = this.state.errors.budgets;

        return `
            <div class="presupuestos-page">
                <!-- Breadcrumb -->
                <div class="presupuestos-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Presupuestos</span>
                </div>

                <!-- Page Header -->
                <div class="presupuestos-header">
                    <h1 class="presupuestos-title">Presupuestos</h1>
                    <p class="presupuestos-subtitle">Definí tus límites. Ganá claridad para decidir.</p>
                </div>

                <!-- Action Button -->
                <div class="presupuestos-actions">
                    <button type="button" class="btn btn-primary-outline presupuestos-btn-nuevo" data-bs-toggle="modal" data-bs-target="#budget-create-modal">
                        <i class="me-2" data-lucide="plus"></i> Nuevo presupuesto
                    </button>
                </div>

                ${budgetsError ? `<div class="alert alert-danger mb-4">No se pudieron cargar los presupuestos: ${budgetsError}</div>` : ''}

                <!-- Área de trabajo -->
                <div class="presupuestos-workspace">
                    ${budgets.length ? budgets.map(budget => {
                        const spent = budget.spent ?? 0;
                        const amount = budget.amount ?? 0;
                        const percentage = budget.percentage_used ?? 0;
                        const isExceeded = budget.is_exceeded ?? false;
                        const isNearLimit = budget.is_near_limit ?? false;
                        const category = budget.category || {};
                        const categoryName = category.name || 'Sin categoría';
                        const categoryIcon = category.icon || 'tag';
                        const periodLabel = budget.period === 'WEEKLY' ? 'Semanal' : budget.period === 'MONTHLY' ? 'Mensual' : 'Anual';

                        return `
                            <div class="presupuesto-card">
                                <div class="presupuesto-card-header">
                                    <div class="presupuesto-category-icon">
                                        <i data-lucide="${categoryIcon}"></i>
                                    </div>
                                    <div class="presupuesto-category-info">
                                        <h2 class="presupuesto-category-name">${categoryName}</h2>
                                        <span class="presupuesto-frequency">${periodLabel}</span>
                                    </div>
                                    <div class="presupuesto-actions">
                                        <button type="button" class="presupuesto-btn-edit" data-budget-edit="${budget.id}" title="Editar">
                                            <i data-lucide="edit-2"></i><span>Editar</span>
                                        </button>
                                        <button type="button" class="presupuesto-btn-delete" data-budget-delete="${budget.id}" title="Eliminar presupuesto">
                                            <i data-lucide="trash-2"></i>
                                        </button>
                                    </div>
                                </div>
                                <div class="presupuesto-amount">
                                    $${this.formatNumber(spent)} / $${this.formatNumber(amount)} ${budget.currency || 'ARS'}
                                </div>
                                <div class="presupuesto-progress-bar">
                                    <div class="presupuesto-progress-fill ${isExceeded ? 'presupuesto-progress-fill--exceeded' : isNearLimit ? 'presupuesto-progress-fill--near' : ''}" style="width: ${Math.min(percentage, 100)}%"></div>
                                </div>
                                <div class="presupuesto-progress-detail">
                                    <span class="presupuesto-progress-category">${categoryName}</span>
                                    <span class="presupuesto-progress-period">${periodLabel}</span>
                                </div>
                                ${isExceeded ? '<span class="presupuesto-badge excedido">Excedido</span>' : isNearLimit ? '<span class="presupuesto-badge cerca">Cerca del límite</span>' : ''}
                                <div class="presupuesto-disponible">
                                    <span class="presupuesto-disponible-label">Disponible</span>
                                    <span class="presupuesto-disponible-amount">$${this.formatNumber(Math.max(0, amount - spent))}</span>
                                </div>
                            </div>
                        `;
                    }).join('') : `
                        <div class="presupuestos-empty-state">
                            <div class="presupuestos-empty-icon">
                                <i data-lucide="wallet"></i>
                            </div>
                            <p class="presupuestos-empty-title">No hay presupuestos creados aún.</p>
                            <p class="presupuestos-empty-subtitle">¡Creá tu primer presupuesto!</p>
                            <button type="button" class="presupuestos-btn-nuevo" data-bs-toggle="modal" data-bs-target="#budget-create-modal">
                                <i class="me-2" data-lucide="plus"></i> Nuevo presupuesto
                            </button>
                        </div>
                    `}

                    <div class="presupuesto-disponible-card">
                        <div class="presupuesto-disponible-label">Disponible</div>
                        <div class="presupuesto-disponible-amount">$25.000</div>
                        <div class="presupuesto-disponible-currency">ARS</div>
                    </div>
                </div>

                <!-- Create Budget Modal -->
                <div class="modal fade" id="budget-create-modal" tabindex="-1" aria-labelledby="budget-create-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="budget-create-modal-label">Nuevo presupuesto</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="budget-create-form">
                                <div class="modal-body">
                                    <div class="row g-3">
                                        <div class="col-md-6">
                                            <label for="budget-category" class="form-label">Categoría</label>
                                            <select class="form-select" id="budget-category" name="category_id" required>
                                                <option value="">Seleccioná una categoría de gasto</option>
                                                ${this.state.categories.filter(c => c.type === 'EXPENSE').map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-6">
                                            <label for="budget-period" class="form-label">Período</label>
                                            <select class="form-select" id="budget-period" name="period" required>
                                                <option value="WEEKLY">Semanal</option>
                                                <option value="MONTHLY" selected>Mensual</option>
                                                <option value="YEARLY">Anual</option>
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-amount" class="form-label">Monto</label>
                                            <input type="number" class="form-control" id="budget-amount" name="amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="budget-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-start-date" class="form-label">Fecha inicio</label>
                                            <input type="date" class="form-control" id="budget-start-date" name="start_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-end-date" class="form-label">Fecha fin (opcional)</label>
                                            <input type="date" class="form-control" id="budget-end-date" name="end_date">
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar presupuesto</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Edit Budget Modal -->
                <div class="modal fade" id="budget-edit-modal" tabindex="-1" aria-labelledby="budget-edit-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="budget-edit-modal-label">Editar presupuesto</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <form id="budget-edit-form">
                                <div class="modal-body">
                                    <input type="hidden" id="budget-edit-id" name="id">
                                    <div class="row g-3">
                                        <div class="col-md-6">
                                            <label for="budget-edit-category" class="form-label">Categoría</label>
                                            <select class="form-select" id="budget-edit-category" name="category_id" required>
                                                <option value="">Seleccioná una categoría de gasto</option>
                                                ${this.state.categories.filter(c => c.type === 'EXPENSE').map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="col-md-6">
                                            <label for="budget-edit-period" class="form-label">Período</label>
                                            <select class="form-select" id="budget-edit-period" name="period" required>
                                                <option value="WEEKLY">Semanal</option>
                                                <option value="MONTHLY">Mensual</option>
                                                <option value="YEARLY">Anual</option>
                                            </select>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-edit-amount" class="form-label">Monto</label>
                                            <input type="number" class="form-control" id="budget-edit-amount" name="amount" min="0.01" step="0.01" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-edit-currency" class="form-label">Moneda</label>
                                            <input type="text" class="form-control" id="budget-edit-currency" name="currency" maxlength="3" placeholder="ARS" required value="ARS">
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-edit-start-date" class="form-label">Fecha inicio</label>
                                            <input type="date" class="form-control" id="budget-edit-start-date" name="start_date" required>
                                        </div>
                                        <div class="col-md-4">
                                            <label for="budget-edit-end-date" class="form-label">Fecha fin (opcional)</label>
                                            <input type="date" class="form-control" id="budget-edit-end-date" name="end_date">
                                        </div>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                    <button type="submit" class="btn btn-primary">Guardar cambios</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                <!-- Delete Budget Confirmation Modal -->
                <div class="modal fade" id="budget-delete-modal" tabindex="-1" aria-labelledby="budget-delete-modal-label" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="budget-delete-modal-label">Eliminar presupuesto</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p>¿Estás seguro de que querés eliminar este presupuesto? Esta acción no se puede deshacer.</p>
                                <p class="text-muted" id="budget-delete-preview"></p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" data-bs-dismiss="modal">Cancelar</button>
                                <button type="button" class="btn btn-error" id="budget-delete-confirm-btn">Eliminar</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getAssistantContent() {
        return `
            <div class="asistente-page">
                <!-- Breadcrumb -->
                <div class="asistente-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Asistente financiero</span>
                </div>

                <!-- Page Header -->
                <div class="asistente-header">
                    <h1 class="asistente-title">Asistente financiero</h1>
                    <p class="asistente-subtitle">Un espacio para comprender mejor tu dinero.</p>
                </div>

                <!-- Chat Card -->
                <div class="asistente-chat-card">
                    <div class="asistente-chat-header">
                        <h2 class="asistente-chat-title">Chat con tu asistente</h2>
                        <div class="asistente-chat-separator"></div>
                        <span class="asistente-chat-status">IA · Conversación de ejemplo</span>
                    </div>

                    <!-- Conversation -->
                    <div class="asistente-conversation">
                        <!-- Mensaje 1: Asistente -->
                        <div class="asistente-message asistente-message--assistant">
                            <div class="asistente-avatar">
                                <i data-lucide="user"></i>
                            </div>
                            <div class="asistente-message-content">
                                <span class="asistente-message-author">Asistente PECUS</span>
                                <div class="asistente-message-bubble asistente-message-bubble--assistant">
                                    <p class="asistente-message-text">Hola, Tobias. Soy tu asistente financiero de PECUS.<br>Puedo ayudarte a organizar tus gastos, presupuestos y metas.</p>
                                </div>
                            </div>
                        </div>

                        <!-- Mensaje 2: Usuario -->
                        <div class="asistente-message asistente-message--user">
                            <div class="asistente-message-content asistente-message-content--user">
                                <span class="asistente-message-author">Tú</span>
                                <div class="asistente-message-bubble asistente-message-bubble--user">
                                    <p class="asistente-message-text asistente-message-text--user">Quiero empezar a ahorrar. ¿Cómo puedo organizarme?</p>
                                </div>
                            </div>
                            <div class="asistente-avatar" style="visibility: hidden;">
                                <i data-lucide="user"></i>
                            </div>
                        </div>

                        <!-- Mensaje 3: Asistente -->
                        <div class="asistente-message asistente-message--assistant">
                            <div class="asistente-avatar">
                                <i data-lucide="user"></i>
                            </div>
                            <div class="asistente-message-content">
                                <span class="asistente-message-author">Asistente PECUS</span>
                                <div class="asistente-message-bubble asistente-message-bubble--assistant">
                                    <p class="asistente-message-text asistente-message-text--bold">¡Claro! Podemos empezar con un plan sencillo:</p>
                                    <p class="asistente-message-text">1. Revisa tus movimientos y separa los gastos fijos de los variables.<br>2. Define una meta de ahorro que puedas sostener cada mes.<br>3. Reserva ese importe al cobrar y ajusta tus presupuestos.</p>
                                    <p class="asistente-message-text asistente-message-text--bold">¿Prefieres empezar por tus gastos o por una meta de ahorro?</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Suggestions -->
                    <div class="asistente-suggestions">
                        <button type="button" class="asistente-suggestion">Revisar mis gastos</button>
                        <button type="button" class="asistente-suggestion">Definir una meta de ahorro</button>
                        <button type="button" class="asistente-suggestion">Organizar mi presupuesto</button>
                    </div>

                    <!-- Separator -->
                    <div class="asistente-message-separator"></div>

                    <!-- Message Input -->
                    <div class="asistente-input-card">
                        <textarea class="asistente-input" placeholder="Escribe tu consulta financiera…" rows="1"></textarea>
                        <button type="button" class="asistente-send-btn">Enviar</button>
                    </div>

                    <!-- Disclaimer -->
                    <p class="asistente-disclaimer">Conversación de ejemplo · La IA puede cometer errores. La orientación no sustituye el asesoramiento financiero profesional.</p>
                </div>
            </div>
        `;
    }

    getNotificationsContent() {
        const notifications = this.state.notifications?.data || [];
        const unreadCount = this.state.unreadCount || 0;

        return `
            <div class="notificaciones-page">
                <!-- Breadcrumb -->
                <div class="notificaciones-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Notificaciones</span>
                </div>

                <!-- Page Header -->
                <div class="notificaciones-header">
                    <h1 class="notificaciones-title">Notificaciones</h1>
                    <p class="notificaciones-subtitle">Tus novedades, sin perder el foco.</p>
                </div>

                ${unreadCount > 0 ? `
                <div class="notificaciones-actions">
                    <button type="button" class="btn btn-outline notificaciones-btn-mark-all" id="mark-all-read-btn">
                        <i class="me-1" data-lucide="check-circle"></i> Marcar todas como leídas
                    </button>
                </div>
                ` : ''}

                <!-- Área de trabajo -->
                <div class="notificaciones-workspace">
                    ${notifications.length ? `
                    <div class="notificaciones-list">
                        ${notifications.map(n => this.renderNotificationItem(n)).join('')}
                    </div>
                    ${this.renderPagination(this.state.notifications)}
                    ` : `
                    <div class="notificaciones-empty-state">
                        <div class="notificaciones-empty-icon">
                            <i data-lucide="bell"></i>
                        </div>
                        <p class="notificaciones-empty-title">No hay notificaciones.</p>
                    </div>
                    `}
                </div>
            </div>
        `;
    }

    renderNotificationItem(notification) {
        const isRead = notification.read_at !== null;
        const timeAgo = this.getTimeAgo(notification.created_at);
        const iconMap = {
            'budget_exceeded': { icon: 'alert-triangle', color: 'text-error' },
            'budget_near_limit': { icon: 'alert-circle', color: 'text-warning' },
            'goal_completed': { icon: 'check-circle', color: 'text-success' },
            'goal_near_completion': { icon: 'target', color: 'text-primary' },
            'receipt_pending': { icon: 'file-text', color: 'text-info' },
            'receipt_confirmed': { icon: 'check-circle', color: 'text-success' },
            'low_balance': { icon: 'dollar-sign', color: 'text-warning' },
        };
        const iconInfo = iconMap[notification.type] || { icon: 'bell', color: 'text-muted' };

        return `
            <div class="list-group-item list-group-item-action ${!isRead ? 'unread' : ''}" data-notification-id="${notification.id}">
                <div class="d-flex align-items-start">
                    <div class="notification-icon ${iconInfo.color} me-3">
                        <i data-lucide="${iconInfo.icon}"></i>
                    </div>
                    <div class="flex-grow-1">
                        <div class="d-flex justify-content-between">
                            <h6 class="mb-1 ${!isRead ? 'fw-bold' : ''}">${notification.title}</h6>
                            <small class="text-muted">${timeAgo}</small>
                        </div>
                        <p class="mb-1 text-muted small">${notification.message}</p>
                        ${notification.data?.url ? `<a href="${notification.data.url}" class="btn btn-sm btn-outline-primary">Ver detalles</a>` : ''}
                    </div>
                    ${!isRead ? `
                    <button type="button" class="btn btn-sm btn-outline mark-read-btn" data-notification-id="${notification.id}" title="Marcar como leída">
                        <i data-lucide="check"></i>
                    </button>
                    ` : ''}
                    <button type="button" class="btn btn-sm btn-outline delete-notification-btn" data-notification-id="${notification.id}" title="Eliminar">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `;
    }

    getSettingsContent() {
        const prefs = this.state.preferences?.settings || {};
        const user = this.state.user || {};

        return `
            <div class="configuracion-page">
                <!-- Breadcrumb -->
                <div class="configuracion-breadcrumb">
                    <span>PECUS</span>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">Configuración</span>
                </div>

                <!-- Page Header -->
                <div class="configuracion-header">
                    <h1 class="configuracion-title">Configuración</h1>
                    <p class="configuracion-subtitle">Tu perfil y tus preferencias, a tu manera.</p>
                </div>

                <!-- Área de trabajo dos columnas -->
                <div class="configuracion-workspace">
                    <!-- Columna Perfil -->
                    <div class="configuracion-col-profile">
                        <div class="configuracion-section">
                            <div class="configuracion-section-header">
                                <h2 class="configuracion-section-title">Perfil</h2>
                            </div>
                            <div class="configuracion-section-body">
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Nombre</span>
                                    <span class="configuracion-value">${`${user.name || ''} ${user.surname || ''}`.trim() || 'No disponible'}</span>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Email</span>
                                    <span class="configuracion-value">${user.email || 'No disponible'}</span>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Teléfono</span>
                                    <span class="configuracion-value">${user.phone || 'No disponible'}</span>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Foto de perfil</span>
                                    <div class="configuracion-avatar-row d-flex align-items-center">
                                        <div class="configuracion-avatar me-3">
                                            <i data-lucide="user-circle"></i>
                                        </div>
                                        <button class="btn btn-outline btn-sm" data-bs-toggle="modal" data-bs-target="#avatar-modal">Cambiar foto</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Columna Preferencias -->
                    <div class="configuracion-col-prefs">
                        <div class="configuracion-section">
                            <div class="configuracion-section-header">
                                <h2 class="configuracion-section-title">Preferencias</h2>
                            </div>
                            <div class="configuracion-section-body">
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Notificaciones push</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="push-notifications" ${prefs.push_notifications ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="push-notifications"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Notificaciones por email</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="email-notifications" ${prefs.email_notifications ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="email-notifications"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Modo oscuro</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="dark-mode" ${prefs.dark_mode ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="dark-mode"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Moneda por defecto</span>
                                    <select class="form-select form-select-sm configuracion-select" id="default-currency">
                                        <option value="ARS" ${prefs.default_currency === 'ARS' ? 'selected' : ''}>ARS (Peso argentino)</option>
                                        <option value="USD" ${prefs.default_currency === 'USD' ? 'selected' : ''}>USD (Dólar estadounidense)</option>
                                        <option value="EUR" ${prefs.default_currency === 'EUR' ? 'selected' : ''}>EUR (Euro)</option>
                                    </select>
                                </div>
                            </div>
                            <div class="configuracion-save">
                                <button type="button" class="btn btn-primary configuracion-btn-save" id="save-preferences-btn">
                                    <i class="me-1" data-lucide="save"></i> Guardar preferencias
                                </button>
                            </div>
                        </div>

                        <div class="configuracion-section">
                            <div class="configuracion-section-header">
                                <h2 class="configuracion-section-title">Configuración general</h2>
                            </div>
                            <div class="configuracion-section-body">
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Inicio de sesión automático</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="auto-login" ${prefs.auto_login ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="auto-login"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Sincronización automática</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="auto-sync" ${prefs.auto_sync ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="auto-sync"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Copias de seguridad</span>
                                    <div class="configuracion-toggle">
                                        <input type="checkbox" id="backups" ${prefs.backups ? 'checked' : ''}>
                                        <label class="configuracion-slider" for="backups"></label>
                                    </div>
                                </div>
                                <div class="configuracion-item">
                                    <span class="configuracion-label">Versión de la app</span>
                                    <span class="configuracion-value">1.0.0</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Avatar Modal -->
                <div class="modal fade" id="avatar-modal" tabindex="-1" aria-labelledby="avatar-modal-label" aria-hidden="true">
                    <div class="modal-dialog modal-dialog-centered">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="avatar-modal-label">Cambiar foto de perfil</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <p class="text-muted">La funcionalidad de foto de perfil estará disponible próximamente.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getDashboardSummary() {
        const summary = this.state.dashboard?.summary;
        if (!summary || !['available', 'balance', 'income', 'expenses'].every((key) => Number.isFinite(Number(summary[key])))) {
            return null;
        }
        const income = Number(summary.income);
        const expenses = Number(summary.expenses);
        return {
            available: Number(summary.available ?? summary.balance),
            income,
            expenses,
            balance: Number(summary.balance),
            savings: income - expenses,
        };
    }

    // Helper Methods
    getSourceById(id) {
        const targetId = Number(id);
        return (this.state.sources || []).find(source => Number(source.id) === targetId) || null;
    }

    getCategoryById(id) {
        const targetId = Number(id);
        return (this.state.categories || []).find(cat => Number(cat.id) === targetId) || null;
    }

    getMovementTypeLabel(type) {
        const labels = {
            'INCOME': 'Ingreso',
            'EXPENSE': 'Gasto',
            'INTERNAL_TRANSFER': 'Transferencia interna',
            'EXTERNAL_TRANSFER': 'Transferencia externa',
            'REFUND': 'Reintegro'
        };
        return labels[type] || type;
    }

    getPaginationPages(currentPage, totalPages) {
        const pages = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
            return pages;
        }

        const halfVisible = Math.floor(maxVisible / 2);
        let start = Math.max(1, currentPage - halfVisible);
        let end = Math.min(totalPages, start + maxVisible - 1);

        if (end - start + 1 < maxVisible) {
            start = Math.max(1, end - maxVisible + 1);
        }

        if (start > 1) {
            pages.push(1);
            if (start > 2) {
                pages.push('...');
            }
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (end < totalPages) {
            if (end < totalPages - 1) {
                pages.push('...');
            }
            pages.push(totalPages);
        }

        return pages;
    }

    getSourceTypeLabel(type) {
        const labels = {
            'BANK': 'Banco',
            'CREDIT_CARD': 'Tarjeta de crédito',
            'WALLET': 'Billetera virtual',
            'CASH': 'Efectivo',
            'OTHER': 'Otro'
        };
        return labels[type] || type;
    }

    formatNumber(num) {
        const value = Number(num);
        if (!Number.isFinite(value)) {
            return '—';
        }
        return new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
    }

    formatDate(dateString) {
        if (!dateString) {
            return 'Sin fecha';
        }

        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) {
            return 'Sin fecha';
        }

        return new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
    }

    // Analysis helper methods
    calculateMonthlyEvolution(movements) {
        const months = {};
        const confirmedMovements = movements.filter(m => m.status === 'CONFIRMED');

        confirmedMovements.forEach(mov => {
            const date = new Date(mov.operation_date || mov.date);
            if (Number.isNaN(date.getTime())) return;

            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (!months[key]) {
                months[key] = { income: 0, expenses: 0, balance: 0 };
            }
            if (mov.type === 'INCOME') {
                months[key].income += Number(mov.amount);
            } else if (mov.type === 'EXPENSE') {
                months[key].expenses += Number(mov.amount);
            }
        });

        // Sort by date and take last 12 months
        const sortedKeys = Object.keys(months).sort().slice(-12);
        return sortedKeys.map(key => ({
            month: key,
            income: months[key].income,
            expenses: months[key].expenses,
            balance: months[key].income - months[key].expenses,
            label: new Date(key + '-01').toLocaleDateString('es-AR', { month: 'short', year: '2-digit' })
        }));
    }

    calculateIncomeVsExpenses(movements) {
        const confirmedMovements = movements.filter(m => m.status === 'CONFIRMED');
        const last6Months = {};

        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            last6Months[key] = { income: 0, expenses: 0 };
        }

        confirmedMovements.forEach(mov => {
            const date = new Date(mov.operation_date || mov.date);
            if (Number.isNaN(date.getTime())) return;

            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            if (last6Months[key] !== undefined) {
                if (mov.type === 'INCOME') {
                    last6Months[key].income += Number(mov.amount);
                } else if (mov.type === 'EXPENSE') {
                    last6Months[key].expenses += Number(mov.amount);
                }
            }
        });

        return Object.entries(last6Months).map(([key, data]) => ({
            label: new Date(key + '-01').toLocaleDateString('es-AR', { month: 'short' }),
            income: data.income,
            expenses: data.expenses
        }));
    }

    calculateExpensesBySource(movements) {
        const confirmedExpenses = movements.filter(m => m.status === 'CONFIRMED' && m.type === 'EXPENSE');
        const bySource = {};

        confirmedExpenses.forEach(mov => {
            const sourceName = mov.source?.name || this.getSourceById(Number(mov.source_id || mov.sourceId))?.name || 'Desconocido';
            if (!bySource[sourceName]) {
                bySource[sourceName] = 0;
            }
            bySource[sourceName] += Number(mov.amount);
        });

        return Object.entries(bySource)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([source, amount]) => ({ source, amount }));
    }

    // Chart rendering methods
    renderCharts() {
        this.renderEvolutionChart();
        this.renderIncomeExpenseChart();
        this.renderCategoryChart();
        this.renderSourceChart();
    }

    renderEvolutionChart() {
        const ctx = document.getElementById('evolution-chart');
        if (!ctx) return;

        const data = this.calculateMonthlyEvolution(this.state.movements || []);
        if (!data.length) return;

        if (this.evolutionChart) this.evolutionChart.destroy();

        this.evolutionChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(d => d.label),
                datasets: [
                    {
                        label: 'Ingresos',
                        data: data.map(d => d.income),
                        borderColor: '#28a745',
                        backgroundColor: 'rgba(40, 167, 69, 0.1)',
                        tension: 0.3,
                        fill: true,
                    },
                    {
                        label: 'Gastos',
                        data: data.map(d => d.expenses),
                        borderColor: '#dc3545',
                        backgroundColor: 'rgba(220, 53, 69, 0.1)',
                        tension: 0.3,
                        fill: true,
                    },
                    {
                        label: 'Balance',
                        data: data.map(d => d.balance),
                        borderColor: '#2A6151',
                        backgroundColor: 'rgba(42, 97, 81, 0.1)',
                        tension: 0.3,
                        fill: true,
                        borderDash: [5, 5],
                    }
                ]
            },
            options: this.getChartOptions('Evolución mensual')
        });
    }

    renderIncomeExpenseChart() {
        const ctx = document.getElementById('income-expense-chart');
        if (!ctx) return;

        const data = this.calculateIncomeVsExpenses(this.state.movements || []);
        if (!data.length) return;

        if (this.incomeExpenseChart) this.incomeExpenseChart.destroy();

        this.incomeExpenseChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.label),
                datasets: [
                    {
                        label: 'Ingresos',
                        data: data.map(d => d.income),
                        backgroundColor: 'rgba(40, 167, 69, 0.8)',
                    },
                    {
                        label: 'Gastos',
                        data: data.map(d => d.expenses),
                        backgroundColor: 'rgba(220, 53, 69, 0.8)',
                    }
                ]
            },
            options: this.getChartOptions('Ingresos vs Gastos (últimos 6 meses)')
        });
    }

    renderCategoryChart() {
        const ctx = document.getElementById('category-chart');
        if (!ctx) return;

        const dashboard = this.state.dashboard || {};
        const categoryDistribution = dashboard.category_distribution || [];
        if (!categoryDistribution.length) return;

        if (this.categoryChart) this.categoryChart.destroy();

        this.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categoryDistribution.map(c => c.category),
                datasets: [{
                    data: categoryDistribution.map(c => c.amount),
                    backgroundColor: categoryDistribution.map(c => c.color || '#6c757d'),
                    borderWidth: 2,
                    borderColor: '#FCF7F0',
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 15, usePointStyle: true } },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const value = context.raw;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                return `${context.label}: $${this.formatNumber(value)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    renderSourceChart() {
        const ctx = document.getElementById('source-chart');
        if (!ctx) return;

        const data = this.calculateExpensesBySource(this.state.movements || []);
        if (!data.length) return;

        if (this.sourceChart) this.sourceChart.destroy();

        this.sourceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.source),
                datasets: [{
                    label: 'Gastos',
                    data: data.map(d => d.amount),
                    backgroundColor: 'rgba(42, 97, 81, 0.8)',
                    borderRadius: 4,
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { beginAtZero: true }
                }
            }
        });
    }

    getChartOptions(title) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: { display: !!title, text: title },
                legend: { position: 'top' },
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            return `${context.dataset.label}: $${this.formatNumber(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true },
                x: { grid: { display: false } }
            }
        };
    }

    // Update dashboard period buttons
    setupAnalysisPageEvents() {
        document.querySelectorAll('[data-analysis-period]').forEach(button => {
            button.addEventListener('click', () => {
                document.querySelectorAll('[data-analysis-period]').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                this.renderCharts();
            });
        });

        // Render charts after a short delay to ensure canvas elements exist
        setTimeout(() => this.renderCharts(), 100);
    }

    setupNotificationsPageEvents() {
        // Mark all as read
        const markAllReadBtn = document.getElementById('mark-all-read-btn');
        if (markAllReadBtn) {
            markAllReadBtn.addEventListener('click', async () => {
                markAllReadBtn.disabled = true;
                try {
                    await PecusApi.markAllNotificationsAsRead();
                    Toast?.show('Todas las notificaciones marcadas como leídas.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('notifications');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudieron marcar las notificaciones.', 'error');
                } finally {
                    markAllReadBtn.disabled = false;
                }
            });
        }

        // Mark individual as read
        document.querySelectorAll('.mark-read-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                e.stopPropagation();
                const notificationId = button.dataset.notificationId;
                button.disabled = true;
                try {
                    await PecusApi.markNotificationAsRead(notificationId);
                    Toast?.show('Notificación marcada como leída.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('notifications');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo marcar la notificación.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        });

        // Delete notification
        document.querySelectorAll('.delete-notification-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                e.stopPropagation();
                const notificationId = button.dataset.notificationId;
                if (!confirm('¿Eliminar esta notificación?')) return;
                button.disabled = true;
                try {
                    await PecusApi.deleteNotification(notificationId);
                    Toast?.show('Notificación eliminada.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('notifications');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar la notificación.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        });
    }

    setupSettingsPageEvents() {
        // Save preferences
        const saveBtn = document.getElementById('save-preferences-btn');
        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                const settings = {
                    push_notifications: document.getElementById('push-notifications')?.checked || false,
                    email_notifications: document.getElementById('email-notifications')?.checked || false,
                    dark_mode: document.getElementById('dark-mode')?.checked || false,
                    default_currency: document.getElementById('default-currency')?.value || 'ARS',
                    auto_login: document.getElementById('auto-login')?.checked || false,
                    auto_sync: document.getElementById('auto-sync')?.checked || false,
                    backups: document.getElementById('backups')?.checked || false,
                };

                saveBtn.disabled = true;
                saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Guardando...';

                try {
                    await PecusApi.updatePreferences(settings);
                    Toast?.show('Preferencias guardadas.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('settings');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudieron guardar las preferencias.', 'error');
                } finally {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = '<i class="me-1" data-lucide="save"></i> Guardar preferencias';
                    if (window.lucide) window.lucide.createIcons();
                }
            });
        }
    }

    setupGoalsPageEvents() {
        // Create goal form
        const createForm = document.getElementById('goal-create-form');
        if (createForm) {
            createForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    await PecusApi.createGoal({
                        name: document.getElementById('goal-name').value.trim(),
                        target_amount: Number(document.getElementById('goal-target-amount').value),
                        currency: document.getElementById('goal-currency').value.trim().toUpperCase(),
                        target_date: document.getElementById('goal-target-date').value,
                        current_amount: Number(document.getElementById('goal-current-amount').value || 0),
                    });
                    Toast?.show('Meta creada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('goal-create-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('goals');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear la meta.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Edit goal form
        const editForm = document.getElementById('goal-edit-form');
        if (editForm) {
            editForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = editForm.querySelector('button[type="submit"]');
                const goalId = document.getElementById('goal-edit-id').value;
                button.disabled = true;
                try {
                    await PecusApi.updateGoal(goalId, {
                        name: document.getElementById('goal-edit-name').value.trim(),
                        target_amount: Number(document.getElementById('goal-edit-target-amount').value),
                        currency: document.getElementById('goal-edit-currency').value.trim().toUpperCase(),
                        target_date: document.getElementById('goal-edit-target-date').value,
                        current_amount: Number(document.getElementById('goal-edit-current-amount').value || 0),
                        status: document.getElementById('goal-edit-status').value,
                    });
                    Toast?.show('Meta actualizada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('goal-edit-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('goals');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo actualizar la meta.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Delete goal confirm
        const deleteConfirmBtn = document.getElementById('goal-delete-confirm-btn');
        if (deleteConfirmBtn) {
            deleteConfirmBtn.addEventListener('click', async () => {
                const goalId = deleteConfirmBtn.dataset.goalId;
                deleteConfirmBtn.disabled = true;
                deleteConfirmBtn.textContent = 'Eliminando...';
                try {
                    await PecusApi.deleteGoal(goalId);
                    Toast?.show('Meta eliminada.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('goal-delete-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('goals');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar la meta.', 'error');
                } finally {
                    deleteConfirmBtn.disabled = false;
                    deleteConfirmBtn.textContent = 'Eliminar';
                }
            });
        }

        // Edit/delete buttons
        document.querySelectorAll('[data-goal-edit]').forEach((button) => {
            button.addEventListener('click', () => this.openGoalEditModal(button.dataset.goalEdit));
        });

        document.querySelectorAll('[data-goal-delete]').forEach((button) => {
            button.addEventListener('click', () => this.confirmGoalDelete(button.dataset.goalDelete));
        });
    }

    setupBudgetsPageEvents() {
        // Create budget form
        const createForm = document.getElementById('budget-create-form');
        if (createForm) {
            createForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = createForm.querySelector('button[type="submit"]');
                button.disabled = true;
                try {
                    await PecusApi.createBudget({
                        category_id: Number(document.getElementById('budget-category').value),
                        period: document.getElementById('budget-period').value,
                        amount: Number(document.getElementById('budget-amount').value),
                        currency: document.getElementById('budget-currency').value.trim().toUpperCase(),
                        start_date: document.getElementById('budget-start-date').value,
                        end_date: document.getElementById('budget-end-date').value || null,
                    });
                    Toast?.show('Presupuesto creado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('budget-create-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('budgets');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear el presupuesto.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Edit budget form
        const editForm = document.getElementById('budget-edit-form');
        if (editForm) {
            editForm.addEventListener('submit', async (event) => {
                event.preventDefault();
                const button = editForm.querySelector('button[type="submit"]');
                const budgetId = document.getElementById('budget-edit-id').value;
                button.disabled = true;
                try {
                    await PecusApi.updateBudget(budgetId, {
                        category_id: Number(document.getElementById('budget-edit-category').value),
                        period: document.getElementById('budget-edit-period').value,
                        amount: Number(document.getElementById('budget-edit-amount').value),
                        currency: document.getElementById('budget-edit-currency').value.trim().toUpperCase(),
                        start_date: document.getElementById('budget-edit-start-date').value,
                        end_date: document.getElementById('budget-edit-end-date').value || null,
                    });
                    Toast?.show('Presupuesto actualizado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('budget-edit-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('budgets');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo actualizar el presupuesto.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
        }

        // Delete budget confirm
        const deleteConfirmBtn = document.getElementById('budget-delete-confirm-btn');
        if (deleteConfirmBtn) {
            deleteConfirmBtn.addEventListener('click', async () => {
                const budgetId = deleteConfirmBtn.dataset.budgetId;
                deleteConfirmBtn.disabled = true;
                deleteConfirmBtn.textContent = 'Eliminando...';
                try {
                    await PecusApi.deleteBudget(budgetId);
                    Toast?.show('Presupuesto eliminado.', 'success');
                    bootstrap.Modal.getInstance(document.getElementById('budget-delete-modal'))?.hide();
                    await this.loadProtectedData();
                    this.renderPage('budgets');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo eliminar el presupuesto.', 'error');
                } finally {
                    deleteConfirmBtn.disabled = false;
                    deleteConfirmBtn.textContent = 'Eliminar';
                }
            });
        }

        // Edit/delete buttons
        document.querySelectorAll('[data-budget-edit]').forEach((button) => {
            button.addEventListener('click', () => this.openBudgetEditModal(button.dataset.budgetEdit));
        });

        document.querySelectorAll('[data-budget-delete]').forEach((button) => {
            button.addEventListener('click', () => this.confirmBudgetDelete(button.dataset.budgetDelete));
        });
    }

    setupOnboardingEvents() {
        const form = document.getElementById('onboarding-form');
        if (!form) return;

        let currentStep = 1;
        const totalSteps = 3;
        const steps = {
            1: document.getElementById('step-1'),
            2: document.getElementById('step-2'),
            3: document.getElementById('step-3'),
        };

        const progressBar = document.getElementById('onboarding-progress');
        const stepTitle = document.getElementById('step-title');
        const stepPercent = document.getElementById('step-percent');

        const stepTitles = {
            1: 'Paso 1 de 3: Agregar tus fuentes',
            2: 'Paso 2 de 3: Categorías iniciales',
            3: 'Paso 3 de 3: Metas y preferencias',
        };

        const updateProgress = () => {
            const percent = Math.round((currentStep / totalSteps) * 100);
            progressBar.value = percent;
            stepTitle.textContent = stepTitles[currentStep];
            stepPercent.textContent = `${percent}%`;

            Object.values(steps).forEach((step, index) => {
                if (index + 1 === currentStep) {
                    step.classList.remove('d-none');
                } else {
                    step.classList.add('d-none');
                }
            });
        };

        const loadCategories = async () => {
            try {
                const response = await PecusApi.getCategories();
                const categories = Array.isArray(response) ? response : (response?.data || []);

                const expenseContainer = document.getElementById('expense-categories-container');
                const incomeContainer = document.getElementById('income-categories-container');

                const expenseCategories = categories.filter(c => c.type === 'EXPENSE');
                const incomeCategories = categories.filter(c => c.type === 'INCOME');

                expenseContainer.innerHTML = expenseCategories.map(cat => `
                    <div class="col-6 col-md-4 col-lg-3">
                        <div class="form-check category-checkbox">
                            <input class="form-check-input" type="checkbox" value="${cat.id}" id="cat-${cat.id}" data-category-type="EXPENSE">
                            <label class="form-check-label d-flex flex-column align-items-center p-2 border rounded" for="cat-${cat.id}">
                                <i class="icon-sm" data-lucide="${cat.icon || 'tag'}" style="color: ${cat.color || '#6c757d'}"></i>
                                <small>${cat.name}</small>
                            </label>
                        </div>
                    </div>
                `).join('');

                incomeContainer.innerHTML = incomeCategories.map(cat => `
                    <div class="col-6 col-md-4 col-lg-3">
                        <div class="form-check category-checkbox">
                            <input class="form-check-input" type="checkbox" value="${cat.id}" id="cat-${cat.id}" data-category-type="INCOME">
                            <label class="form-check-label d-flex flex-column align-items-center p-2 border rounded" for="cat-${cat.id}">
                                <i class="icon-sm" data-lucide="${cat.icon || 'tag'}" style="color: ${cat.color || '#6c757d'}"></i>
                                <small>${cat.name}</small>
                            </label>
                        </div>
                    </div>
                `).join('');

                if (window.lucide) window.lucide.createIcons();
            } catch (error) {
                console.error('Error loading categories for onboarding:', error);
            }
        };

        // Step 1: Create source
        document.getElementById('step1-next-btn')?.addEventListener('click', async () => {
            const name = document.getElementById('onboarding-source-name')?.value?.trim();
            const type = document.getElementById('onboarding-source-type')?.value;
            const balance = document.getElementById('onboarding-source-balance')?.value;
            const currency = document.getElementById('onboarding-source-currency')?.value;

            if (!name || !type || balance === '' || !currency) {
                Toast?.show('Completá todos los campos.', 'error');
                return;
            }

            const btn = document.getElementById('step1-next-btn');
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Guardando...';

            try {
                await PecusApi.createSource({
                    name,
                    type,
                    currency: currency.toUpperCase(),
                    initial_balance: Number(balance),
                    status: 'ACTIVE',
                });
                Toast?.show('Fuente creada.', 'success');
                currentStep = 2;
                updateProgress();
                await loadCategories();
            } catch (error) {
                Toast?.show(error.message || 'No se pudo crear la fuente.', 'error');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Continuar';
            }
        });

        // Step 2: Navigation
        document.getElementById('step2-prev-btn')?.addEventListener('click', () => {
            currentStep = 1;
            updateProgress();
        });

        document.getElementById('step2-next-btn')?.addEventListener('click', () => {
            currentStep = 3;
            updateProgress();
        });

        // Step 3: Navigation
        document.getElementById('step3-prev-btn')?.addEventListener('click', () => {
            currentStep = 2;
            updateProgress();
        });

        // Step 3: Finish - Submit form
        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const goalName = document.getElementById('onboarding-goal-name')?.value?.trim();
            const goalAmount = document.getElementById('onboarding-goal-amount')?.value;
            const goalDate = document.getElementById('onboarding-goal-date')?.value;

            // Create goal if name provided
            if (goalName && goalAmount) {
                const btn = document.getElementById('step3-finish-btn');
                btn.disabled = true;
                btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Creando meta...';

                try {
                    await PecusApi.createGoal({
                        name: goalName,
                        target_amount: Number(goalAmount),
                        currency: 'ARS',
                        target_date: goalDate || null,
                        current_amount: 0,
                    });
                    Toast?.show('Meta creada.', 'success');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudo crear la meta.', 'error');
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="me-2" data-lucide="check-circle"></i> Completar configuración';
                    if (window.lucide) window.lucide.createIcons();
                }
            }

            // Save preferences
            const settings = {
                push_notifications: document.getElementById('onboarding-push-notifications')?.checked || false,
                email_notifications: document.getElementById('onboarding-email-notifications')?.checked || false,
                dark_mode: document.getElementById('onboarding-dark-mode')?.checked || false,
                default_currency: 'ARS',
                auto_login: true,
                auto_sync: false,
                backups: false,
            };

            try {
                await PecusApi.updatePreferences(settings);
                Toast?.show('Preferencias guardadas.', 'success');
            } catch (error) {
                console.error('Error saving preferences:', error);
            }

            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on the onboarding page
    if (document.getElementById('onboarding-form')) {
        const app = new PecusApp();
        // Onboarding doesn't need authentication initially
        app.setupOnboardingEvents();
        if (window.lucide) window.lucide.createIcons();
    } else {
        window.pecusApp = new PecusApp();
    }
});
