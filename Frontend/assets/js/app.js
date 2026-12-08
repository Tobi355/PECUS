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
            await this.loadSharedHtmlTemplates();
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

    async loadSharedHtmlTemplates() {
        const response = await fetch('../components/shared-templates.html');
        if (!response.ok) {
            throw new Error('No se pudieron cargar las plantillas de la interfaz.');
        }

        const templateContainer = document.createElement('div');
        templateContainer.hidden = true;
        templateContainer.innerHTML = await response.text();
        document.body.appendChild(templateContainer);
    }

    renderHtmlTemplate(templateId, values = []) {
        const template = document.getElementById(templateId);
        if (!(template instanceof HTMLTemplateElement)) {
            throw new Error(`No se encontró la plantilla HTML "${templateId}".`);
        }

        let markup = template.innerHTML;
        values.forEach((value, index) => {
            const placeholder = `__PECUS_SLOT_${index}__`;
            markup = markup.split(`<!--${placeholder}-->`).join(String(value));
            markup = markup.split(placeholder).join(String(value));
            markup = markup.split(placeholder.toLowerCase()).join(String(value));
        });

        return markup;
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
        this.applyTemplateStyles(mainContentPlaceholder);
        this.setupPageSpecificEvents(pageName);
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    applyTemplateStyles(container) {
        container.querySelectorAll('[data-template-color]').forEach((element) => {
            const color = element.dataset.templateColor;
            if (!CSS.supports('color', color)) {
                console.error('Invalid color in rendered template.');
                return;
            }

            element.style.setProperty('--template-color', color);
        });

        container.querySelectorAll('[data-progress]').forEach((element) => {
            const progress = Number(element.dataset.progress);
            if (!Number.isFinite(progress)) {
                console.error('Invalid progress value in rendered template.');
                return;
            }

            element.style.setProperty('--progress-width', `${Math.min(Math.max(progress, 0), 100)}%`);
        });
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

        const navItems = items.map(item => this.renderHtmlTemplate('pecus-template-shared-001', [this.currentPage === item.page ? 'active' : '', item.page, item.label, item.icon, item.label])).join('');

        const fullName = `${profile.name} ${profile.surname}`.trim() || 'Usuario';

        return this.renderHtmlTemplate('pecus-template-shared-002', [navItems, fullName]);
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
                return this.renderHtmlTemplate('pecus-template-shared-003', []);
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
                noFilesText.classList.add('receipts-no-files--selected');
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
                uploadBtn.innerHTML = this.renderHtmlTemplate('pecus-template-receipts-001', []);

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
                    uploadBtn.innerHTML = this.renderHtmlTemplate('pecus-template-receipts-002', []);
                    if (window.lucide) {
                        window.lucide.createIcons();
                    }
                    selectedFile = null;
                    if (fileInput) fileInput.value = '';
                    if (noFilesText) {
                        noFilesText.textContent = 'Sin archivos seleccionados';
                        noFilesText.classList.remove('receipts-no-files--selected');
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
        document.getElementById('movement-dest-source-group').classList.add('d-none');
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
            this.populateSelectOptions(sourceSelect, 'Seleccioná una fuente', this.state.sources || []);
        }

        if (destSourceSelect) {
            this.populateSelectOptions(destSourceSelect, 'Seleccioná una fuente', this.state.sources || []);
        }

        if (categorySelect) {
            this.populateSelectOptions(categorySelect, 'Seleccioná una categoría', this.state.categories || []);
        }
    }

    populateSelectOptions(select, placeholder, items) {
        const selectedValue = select.value;
        const fragment = document.createDocumentFragment();
        const placeholderOption = document.createElement('option');
        placeholderOption.value = '';
        placeholderOption.textContent = placeholder;
        fragment.appendChild(placeholderOption);

        items.forEach((item) => {
            const option = document.createElement('option');
            option.value = item.id;
            option.textContent = item.name;
            fragment.appendChild(option);
        });

        select.replaceChildren(fragment);
        if (selectedValue) {
            select.value = selectedValue;
        }
    }

    handleMovementTypeChange(typeSelect, destSourceGroupId, categorySelectId) {
        const isInternalTransfer = typeSelect.value === 'INTERNAL_TRANSFER';
        const destSourceGroup = document.getElementById(destSourceGroupId);
        const categorySelect = document.getElementById(categorySelectId);
        const destSourceSelect = destSourceGroup.querySelector('select');

        if (isInternalTransfer) {
            destSourceGroup.classList.remove('d-none');
            destSourceSelect.setAttribute('required', '');
            destSourceSelect.required = true;
            categorySelect.removeAttribute('required');
            categorySelect.required = false;
            categorySelect.value = '';
        } else {
            destSourceGroup.classList.add('d-none');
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
        document.getElementById('movement-edit-dest-source-group').classList.toggle('d-none', movement.type !== 'INTERNAL_TRANSFER');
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

        return this.renderHtmlTemplate('pecus-template-dashboard-011', [currentPeriod === 'month' ? 'active' : '', currentPeriod === 'week' ? 'active' : '', currentPeriod === 'year' ? 'active' : '', currentPeriod === 'custom' ? 'active' : '', currentPeriod === 'custom' ? this.renderHtmlTemplate('pecus-template-dashboard-001', [this.state.dashboard?.period_info?.start_date || '', this.state.dashboard?.period_info?.end_date || '']) : '', summaryError ? this.renderHtmlTemplate('pecus-template-dashboard-002', [summaryError]) : '', this.formatNumber(availableMoney), this.formatNumber(summary?.income || 0), this.formatNumber(summary?.expenses || 0), (summary?.balance || 0) >= 0 ? 'text-success' : 'text-error', this.formatNumber(summary?.balance || 0), this.state.errors.dashboard ? this.renderHtmlTemplate('pecus-template-dashboard-003', []) : recentMovements.map((mov) => {
                                            const sourceName = mov.source?.name || this.getSourceById(Number(mov.source_id || mov.sourceId))?.name || 'Desconocido';
                                            const category = mov.category || this.getCategoryById(Number(mov.category_id || mov.categoryId));
                                            const categoryName = category?.name || 'Sin categoría';
                                            const categoryColor = category?.color || '#6c757d';
                                            return this.renderHtmlTemplate('pecus-template-dashboard-004', [this.formatDate(mov.operation_date || mov.date), mov.description || 'Sin descripción', sourceName, categoryColor, categoryName, mov.type === 'INCOME' ? 'text-success' : 'text-error', mov.type === 'INCOME' ? '+' : '-', this.formatNumber(mov.amount)]);
                                        }).join('') || this.renderHtmlTemplate('pecus-template-dashboard-005', []), this.state.dashboard?.category_distribution?.length ? this.renderHtmlTemplate('pecus-template-dashboard-006', [this.state.dashboard.category_distribution.reduce((sum, c) => sum + (c.amount || 0), 0) > 0 ? this.state.dashboard.category_distribution[0].percentage + '%' : '0%']) : this.renderHtmlTemplate('pecus-template-dashboard-007', []), this.state.dashboard?.category_distribution?.length ? this.state.dashboard.category_distribution.map(cat => this.renderHtmlTemplate('pecus-template-dashboard-008', [cat.color || '#6c757d', cat.category, this.formatNumber(cat.amount), cat.percentage])).join('') : '', (this.state.dashboard?.sources || []).length ? (this.state.dashboard?.sources || []).map(source => this.renderHtmlTemplate('pecus-template-dashboard-009', [source.type === 'BANK' ? 'building-2' : source.type === 'CREDIT_CARD' ? 'credit-card' : source.type === 'CASH' ? 'banknote' : 'wallet', source.name, (source.current_balance ?? source.initial_balance ?? 0) >= 0 ? 'text-success' : 'text-error', this.formatNumber(Math.abs(source.current_balance ?? source.initial_balance ?? 0))])).join('') : this.renderHtmlTemplate('pecus-template-dashboard-010', []), this.formatNumber(summary?.income || 0), this.formatNumber(summary?.expenses || 0), (summary?.balance || 0) >= 0 ? 'text-success' : 'text-error', this.formatNumber(summary?.balance || 0)]);
    }

    getMovementsContent() {
        const movements = this.state.movements || [];
        const currentPage = this.state.movementsPage || 1;
        const totalPages = this.state.movementsTotalPages || 1;
        const hasMovements = movements.length > 0;
        const rows = movements.map((movement, index) => {
            const sourceName = movement.source?.name || this.getSourceById(Number(movement.source_id || movement.sourceId))?.name || 'Desconocido';
            const category = movement.category || this.getCategoryById(Number(movement.category_id || movement.categoryId));
            const categoryName = category?.name || 'Sin categoría';
            const categoryColor = category?.color || '#6c757d';
            const typeLabel = this.getMovementTypeLabel(movement.type);
            const isExpense = movement.type === 'EXPENSE';
            const isIncome = movement.type === 'INCOME';
            const rowSeparator = index < movements.length - 1 ? this.renderHtmlTemplate('pecus-template-movements-003', []) : '';

            return this.renderHtmlTemplate('pecus-template-movements-004', [
                this.formatDate(movement.operation_date || movement.date),
                movement.description || 'Sin descripción',
                sourceName,
                categoryColor,
                categoryName,
                isExpense ? 'type-badge-expense' : isIncome ? 'type-badge-income' : 'type-badge-other',
                typeLabel,
                isIncome ? 'text-success' : isExpense ? 'text-error' : '',
                isIncome ? '+' : isExpense ? '-' : '',
                this.formatNumber(movement.amount),
                movement.id,
                movement.id,
                rowSeparator,
            ]);
        }).join('');
        const pagination = totalPages > 1
            ? this.renderHtmlTemplate('pecus-template-movements-007', [
                currentPage === 1 ? 'disabled' : '',
                currentPage - 1,
                currentPage === 1 ? 'disabled' : '',
                this.getPaginationPages(currentPage, totalPages).map((page) => page === '...'
                    ? this.renderHtmlTemplate('pecus-template-movements-005', [])
                    : this.renderHtmlTemplate('pecus-template-movements-006', [
                        page === currentPage ? 'active' : '',
                        page,
                        page === currentPage ? 'aria-current="page"' : '',
                    ])).join(''),
                currentPage === totalPages ? 'disabled' : '',
                currentPage + 1,
                currentPage === totalPages ? 'disabled' : '',
            ])
            : '';
        const content = hasMovements
            ? this.renderHtmlTemplate('pecus-template-movements-008', [rows, pagination])
            : this.renderHtmlTemplate('pecus-template-movements-009', []);

        return this.renderHtmlTemplate('pecus-template-movements-016', [
            this.state.categories.map((category) => this.renderHtmlTemplate('pecus-template-movements-001', [category.id, category.name])).join(''),
            this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-movements-002', [source.id, source.name])).join(''),
            hasMovements ? `${movements.length} movimiento${movements.length !== 1 ? 's' : ''}` : '0 movimientos',
            content,
            this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-movements-010', [source.id, source.name])).join(''),
            this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-movements-011', [source.id, source.name])).join(''),
            this.state.categories.map((category) => this.renderHtmlTemplate('pecus-template-movements-012', [category.id, category.name])).join(''),
            this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-movements-013', [source.id, source.name])).join(''),
            this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-movements-014', [source.id, source.name])).join(''),
            this.state.categories.map((category) => this.renderHtmlTemplate('pecus-template-movements-015', [category.id, category.name])).join(''),
        ]);
    }

    getReceiptsContent() {
        const receipts = this.state.receipts || [];
        const pendingReceipt = receipts.find((receipt) => receipt.status !== 'CONFIRMED');
        const legacyProcessed = ['PROCESSING', 'PROCESSED'].includes(pendingReceipt?.status);
        const extracted = legacyProcessed ? {} : (pendingReceipt?.extracted_data || {});

        return this.renderHtmlTemplate('pecus-template-receipts-011', [pendingReceipt ? this.renderHtmlTemplate('pecus-template-receipts-006', [pendingReceipt.id, pendingReceipt.id, extracted.amount ?? '', extracted.date ? this.formatDateForInput(extracted.date) : '', extracted.merchant || '', extracted.currency || '', extracted.description || '', extracted.operation_type ? '' : 'selected', extracted.operation_type === 'EXPENSE' ? 'selected' : '', extracted.operation_type === 'INCOME' ? 'selected' : '', this.state.sources.map((source) => this.renderHtmlTemplate('pecus-template-receipts-003', [source.id, Number(extracted.source_id) === Number(source.id) ? 'selected' : '', source.name])).join(''), this.state.categories.map((category) => this.renderHtmlTemplate('pecus-template-receipts-004', [category.id, Number(extracted.category_id) === Number(category.id) ? 'selected' : '', category.name])).join(''), pendingReceipt.status === 'REQUIRES_REVIEW' ? this.renderHtmlTemplate('pecus-template-receipts-005', [pendingReceipt.id]) : '']) : this.renderHtmlTemplate('pecus-template-receipts-007', []), this.state.errors.receipts ? this.renderHtmlTemplate('pecus-template-receipts-008', [this.state.errors.receipts]) : '', receipts.length ? receipts.map((receipt) => {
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

                                    return this.renderHtmlTemplate('pecus-template-receipts-009', [date, merchant, amount, statusClass, statusText, receipt.id]);
                                }).join('') : this.renderHtmlTemplate('pecus-template-receipts-010', [])]);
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

        return this.renderHtmlTemplate('pecus-template-sources-004', [this.state.errors.sources ? this.renderHtmlTemplate('pecus-template-sources-001', [this.state.errors.sources]) : sources.map((source) => {
                                const currentBalance = source.current_balance ?? source.initial_balance ?? 0;
                                const isActive = source.status === 'ACTIVE';
                                const icon = source.type === 'BANK' ? 'building-2' : source.type === 'CREDIT_CARD' ? 'credit-card' : source.type === 'CASH' ? 'banknote' : 'wallet';
                                const typeLabel = this.getSourceTypeLabel(source.type);
                                return this.renderHtmlTemplate('pecus-template-sources-002', [isActive ? 'sources-source-card--active' : '', icon, source.name, typeLabel, this.formatNumber(Math.abs(currentBalance)), currentBalance < 0 ? ' (deuda)' : '', source.id, source.id]);
                            }).join('') || this.renderHtmlTemplate('pecus-template-sources-003', [])]);
    }

    getCategoriesContent() {
        const categories = this.state.categories || [];
        const errorHtml = this.state.errors.categories
            ? this.renderHtmlTemplate('pecus-template-categories-001', [this.state.errors.categories])
            : '';

        return this.renderHtmlTemplate('pecus-template-categories-004', [categories.length, errorHtml, categories.map((category) => {
                                const isIncome = category.type === 'INCOME';
                                const iconBgClass = isIncome ? 'categorias-category-icon--income' : '';
                                return this.renderHtmlTemplate('pecus-template-categories-002', [iconBgClass, category.icon || 'tag', category.name, isIncome ? 'Ingreso' : 'Gasto', category.id, category.id]);
                            }).join('') || this.renderHtmlTemplate('pecus-template-categories-003', [])]);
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

        return this.renderHtmlTemplate('pecus-template-analysis-005', [this.formatNumber(income), this.formatNumber(expenses), this.formatNumber(balance), this.formatNumber(totalSources), confirmedMovements, categoryDistribution.length ? this.renderHtmlTemplate('pecus-template-analysis-001', []) : this.renderHtmlTemplate('pecus-template-analysis-002', []), expensesBySource.length ? this.renderHtmlTemplate('pecus-template-analysis-003', []) : this.renderHtmlTemplate('pecus-template-analysis-004', [])]);
    }

    getGoalsContent() {
        const goals = this.state.goals || [];
        const goalsError = this.state.errors.goals;

        return this.renderHtmlTemplate('pecus-template-goals-004', [goalsError ? this.renderHtmlTemplate('pecus-template-goals-001', [goalsError]) : '', goals.length ? goals.map(goal => {
                        const progress = goal.progress ?? 0;
                        const current = goal.current_amount ?? 0;
                        const target = goal.target_amount ?? 0;
                        return this.renderHtmlTemplate('pecus-template-goals-002', [goal.name, goal.id, goal.id, goal.status === 'COMPLETED' ? 'Completada' : goal.status === 'ARCHIVED' ? 'Archivada' : 'Activa', this.formatNumber(current), this.formatNumber(target), progress.toFixed(1), Math.min(progress, 100), this.formatNumber(current), this.formatNumber(target)]);
                    }).join('') : this.renderHtmlTemplate('pecus-template-goals-003', [])]);
    }

    getBudgetsContent() {
        const budgets = this.state.budgets || [];
        const budgetsError = this.state.errors.budgets;

        return this.renderHtmlTemplate('pecus-template-budgets-008', [budgetsError ? this.renderHtmlTemplate('pecus-template-budgets-001', [budgetsError]) : '', budgets.length ? budgets.map(budget => {
                        const spent = budget.spent ?? 0;
                        const amount = budget.amount ?? 0;
                        const percentage = budget.percentage_used ?? 0;
                        const isExceeded = budget.is_exceeded ?? false;
                        const isNearLimit = budget.is_near_limit ?? false;
                        const category = budget.category || {};
                        const categoryName = category.name || 'Sin categoría';
                        const categoryIcon = category.icon || 'tag';
                        const periodLabel = budget.period === 'WEEKLY' ? 'Semanal' : budget.period === 'MONTHLY' ? 'Mensual' : 'Anual';

                        return this.renderHtmlTemplate('pecus-template-budgets-004', [categoryIcon, categoryName, periodLabel, budget.id, budget.id, this.formatNumber(spent), this.formatNumber(amount), budget.currency || 'ARS', isExceeded ? 'presupuesto-progress-fill--exceeded' : isNearLimit ? 'presupuesto-progress-fill--near' : '', Math.min(percentage, 100), categoryName, periodLabel, isExceeded ? this.renderHtmlTemplate('pecus-template-budgets-002', []) : isNearLimit ? this.renderHtmlTemplate('pecus-template-budgets-003', []) : '', this.formatNumber(Math.max(0, amount - spent))]);
                    }).join('') : this.renderHtmlTemplate('pecus-template-budgets-005', []), this.state.categories.filter(c => c.type === 'EXPENSE').map(cat => this.renderHtmlTemplate('pecus-template-budgets-006', [cat.id, cat.name])).join(''), this.state.categories.filter(c => c.type === 'EXPENSE').map(cat => this.renderHtmlTemplate('pecus-template-budgets-007', [cat.id, cat.name])).join('')]);
    }

    getAssistantContent() {
        return this.renderHtmlTemplate('pecus-template-assistant-001', []);
    }

    getNotificationsContent() {
        const notifications = this.state.notifications?.data || [];
        const unreadCount = this.state.unreadCount || 0;

        return this.renderHtmlTemplate('pecus-template-notifications-004', [unreadCount > 0 ? this.renderHtmlTemplate('pecus-template-notifications-001', []) : '', notifications.length ? this.renderHtmlTemplate('pecus-template-notifications-002', [notifications.map(n => this.renderNotificationItem(n)).join(''), this.renderPagination(this.state.notifications)]) : this.renderHtmlTemplate('pecus-template-notifications-003', [])]);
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

        return this.renderHtmlTemplate('pecus-template-notifications-007', [!isRead ? 'unread' : '', notification.id, iconInfo.color, iconInfo.icon, !isRead ? 'fw-bold' : '', notification.title, timeAgo, notification.message, notification.data?.url ? this.renderHtmlTemplate('pecus-template-notifications-005', [notification.data.url]) : '', !isRead ? this.renderHtmlTemplate('pecus-template-notifications-006', [notification.id]) : '', notification.id]);
    }

    getSettingsContent() {
        const prefs = this.state.preferences?.settings || {};
        const user = this.state.user || {};

        return this.renderHtmlTemplate('pecus-template-settings-001', [`${user.name || ''} ${user.surname || ''}`.trim() || 'No disponible', user.email || 'No disponible', user.phone || 'No disponible', prefs.push_notifications ? 'checked' : '', prefs.email_notifications ? 'checked' : '', prefs.dark_mode ? 'checked' : '', prefs.default_currency === 'ARS' ? 'selected' : '', prefs.default_currency === 'USD' ? 'selected' : '', prefs.default_currency === 'EUR' ? 'selected' : '', prefs.auto_login ? 'checked' : '', prefs.auto_sync ? 'checked' : '', prefs.backups ? 'checked' : '']);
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
                saveBtn.innerHTML = this.renderHtmlTemplate('pecus-template-settings-002', []);

                try {
                    await PecusApi.updatePreferences(settings);
                    Toast?.show('Preferencias guardadas.', 'success');
                    await this.loadProtectedData();
                    this.renderPage('settings');
                } catch (error) {
                    Toast?.show(error.message || 'No se pudieron guardar las preferencias.', 'error');
                } finally {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = this.renderHtmlTemplate('pecus-template-settings-003', []);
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
        const goalDateInput = document.getElementById('onboarding-goal-date');
        const earliestGoalDate = new Date();
        earliestGoalDate.setDate(earliestGoalDate.getDate() + 1);
        goalDateInput.min = [
            earliestGoalDate.getFullYear(),
            String(earliestGoalDate.getMonth() + 1).padStart(2, '0'),
            String(earliestGoalDate.getDate()).padStart(2, '0'),
        ].join('-');
        const storedSourceId = Number(localStorage.getItem('pecus_onboarding_source_id'));
        let onboardingSourceId = Number.isInteger(storedSourceId) && storedSourceId > 0 ? storedSourceId : null;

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
            const response = await PecusApi.getCategories();
            const categories = Array.isArray(response) ? response : (response?.data || []);
            const expenseContainer = document.getElementById('expense-categories-container');
            const incomeContainer = document.getElementById('income-categories-container');
            const expenseCategories = categories.filter(category => category.type === 'EXPENSE');
            const incomeCategories = categories.filter(category => category.type === 'INCOME');

            expenseContainer.innerHTML = expenseCategories.map(category => this.renderHtmlTemplate('pecus-template-onboarding-001', [category.id, category.id, category.id, category.icon || 'tag', category.color || '#6c757d', category.name])).join('');
            incomeContainer.innerHTML = incomeCategories.map(category => this.renderHtmlTemplate('pecus-template-onboarding-002', [category.id, category.id, category.id, category.icon || 'tag', category.color || '#6c757d', category.name])).join('');
            this.applyTemplateStyles(expenseContainer);
            this.applyTemplateStyles(incomeContainer);

            if (window.lucide) window.lucide.createIcons();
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
            btn.innerHTML = this.renderHtmlTemplate('pecus-template-onboarding-003', []);

            try {
                const sourcePayload = {
                    name,
                    type,
                    currency: currency.toUpperCase(),
                    initial_balance: Number(balance),
                    status: 'ACTIVE',
                };
                if (onboardingSourceId) {
                    await PecusApi.updateSource(onboardingSourceId, sourcePayload);
                } else {
                    const createdSource = await PecusApi.createSource(sourcePayload);
                    onboardingSourceId = (createdSource?.data || createdSource)?.id;
                    if (onboardingSourceId) {
                        localStorage.setItem('pecus_onboarding_source_id', String(onboardingSourceId));
                    }
                }
            } catch (error) {
                Toast?.show(error.message || 'No se pudo crear la fuente.', 'error');
                return;
            } finally {
                btn.disabled = false;
                btn.textContent = 'Continuar';
            }

            Toast?.show('Fuente creada.', 'success');
            currentStep = 2;
            updateProgress();
            try {
                await loadCategories();
            } catch (error) {
                Toast?.show(error.message || 'No se pudieron cargar las categorías.', 'error');
            }
        });

        // Step 2: Navigation
        document.getElementById('step2-prev-btn')?.addEventListener('click', () => {
            currentStep = 1;
            updateProgress();
        });

        document.getElementById('step2-next-btn')?.addEventListener('click', async (event) => {
            const button = event.currentTarget;
            const expenseContainer = document.getElementById('expense-categories-container');
            const incomeContainer = document.getElementById('income-categories-container');
            const categoryError = document.getElementById('onboarding-category-error');

            categoryError.classList.add('d-none');
            categoryError.textContent = '';

            if (!expenseContainer.querySelector('input[type="checkbox"]') || !incomeContainer.querySelector('input[type="checkbox"]')) {
                try {
                    await loadCategories();
                } catch (error) {
                    categoryError.textContent = error.message || 'No se pudieron cargar las categorías. Volvé a intentarlo.';
                    categoryError.classList.remove('d-none');
                    return;
                }
            }

            const expenseCategories = [...expenseContainer.querySelectorAll('input[type="checkbox"]')];
            const incomeCategories = [...incomeContainer.querySelectorAll('input[type="checkbox"]')];
            if (!expenseCategories.some(category => category.checked) || !incomeCategories.some(category => category.checked)) {
                categoryError.textContent = 'Seleccioná al menos una categoría de gastos y una de ingresos.';
                categoryError.classList.remove('d-none');
                return;
            }

            const categoriesToRemove = [...expenseCategories, ...incomeCategories].filter(category => !category.checked);
            button.disabled = true;
            button.textContent = 'Guardando categorías...';
            try {
                for (const category of categoriesToRemove) {
                    await PecusApi.deleteCategory(category.value);
                }
                currentStep = 3;
                updateProgress();
            } catch (error) {
                categoryError.textContent = error.message || 'No se pudieron guardar las categorías seleccionadas.';
                categoryError.classList.remove('d-none');
                try {
                    await loadCategories();
                } catch (reloadError) {
                    console.error('Error reloading categories after save failure:', reloadError);
                }
            } finally {
                button.disabled = false;
                button.textContent = 'Continuar';
            }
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
            const btn = document.getElementById('step3-finish-btn');

            const goalFieldsStarted = Boolean(goalName || goalAmount || goalDate);
            if (goalFieldsStarted && (!goalName || !goalAmount || !goalDate || Number(goalAmount) <= 0 || goalDate < goalDateInput.min)) {
                Toast?.show('Para crear una meta, completá su nombre, un monto mayor a cero y la fecha objetivo.', 'error');
                return;
            }

            const settings = {
                push_notifications: document.getElementById('onboarding-push-notifications')?.checked || false,
                email_notifications: document.getElementById('onboarding-email-notifications')?.checked || false,
                dark_mode: document.getElementById('onboarding-dark-mode')?.checked || false,
                default_currency: 'ARS',
                auto_login: true,
                auto_sync: false,
                backups: false,
            };

            btn.disabled = true;
            btn.innerHTML = this.renderHtmlTemplate('pecus-template-onboarding-003', []);
            try {
                await PecusApi.updatePreferences(settings);
                if (goalName && goalAmount) {
                    await PecusApi.createGoal({
                        name: goalName,
                        target_amount: Number(goalAmount),
                        currency: 'ARS',
                        target_date: goalDate || null,
                        current_amount: 0,
                    });
                }
                Toast?.show('Preferencias guardadas.', 'success');
                localStorage.removeItem('pecus_onboarding_source_id');
                window.location.href = 'dashboard.html';
            } catch (error) {
                Toast?.show(error.message || 'No se pudo completar la configuración.', 'error');
            } finally {
                btn.disabled = false;
                btn.innerHTML = this.renderHtmlTemplate('pecus-template-onboarding-005', []);
                if (window.lucide) window.lucide.createIcons();
            }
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
