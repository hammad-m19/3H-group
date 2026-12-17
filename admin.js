// ============================================
// SECRET ADMIN PANEL
// ============================================

(function () {
    'use strict';

    const STORAGE_KEYS = {
        HERO_TITLE: '3h_hero_title',
        HERO_SUBTITLE: '3h_hero_subtitle',
        SERVICES: '3h_services',
        ABOUT_P1: '3h_about_p1',
        ABOUT_P2: '3h_about_p2',
        STATS: '3h_stats',
        CONTACT_ADDRESS: '3h_contact_address',
        CONTACT_PHONE: '3h_contact_phone',
        CONTACT_EMAIL: '3h_contact_email',
        // Home page projects (3 featured)
        HOME_CUSTOM_PROJECTS: '3h_home_custom_projects',
        HOME_DELETED_PROJECTS: '3h_home_deleted_projects',
        HOME_EDITED_PROJECTS: '3h_home_edited_projects',
        // Projects page (all projects)
        ALL_CUSTOM_PROJECTS: '3h_all_custom_projects',
        ALL_DELETED_PROJECTS: '3h_all_deleted_projects',
        ALL_EDITED_PROJECTS: '3h_all_edited_projects',
    };

    // ============================================
    // UTILITIES: HTML ESCAPE & AUTHENTICATED FETCH
    // ============================================
    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function promptAdminLogin(message) {
        const panel = document.getElementById('adminPanel');
        if (panel) panel.classList.remove('active');
        const modal = document.getElementById('passwordModal');
        const errorEl = document.getElementById('modalError');
        const input = document.getElementById('adminPasswordInput');
        if (errorEl) errorEl.textContent = message || '';
        if (modal) modal.classList.add('active');
        if (input) setTimeout(() => input.focus(), 100);
    }

    async function adminFetch(url, options = {}) {
        const res = await fetch(url, {
            ...options,
            credentials: 'same-origin'
        });
        if (res.status === 401) {
            showToast('Admin session expired. Please log in again.', true);
            promptAdminLogin('Session expired. Please log in again.');
        }
        return res;
    }

    // ============================================
    // TOAST NOTIFICATION
    // ============================================
    function showToast(message, isError = false) {
        let toast = document.querySelector('.admin-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'admin-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.toggle('error', isError);
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ============================================
    // DETECT CURRENT PAGE
    // ============================================
    function isProjectsPage() {
        return window.location.pathname.includes('projects');
    }

    // ============================================
    // APPLY SAVED CHANGES ON PAGE LOAD
    // ============================================
    function applySavedChanges() {
        // Hero section (index only)
        const heroTitle = document.querySelector('.hero-title');
        const heroSubtitle = document.querySelector('.hero-subtitle');
        if (heroTitle && localStorage.getItem(STORAGE_KEYS.HERO_TITLE)) {
            heroTitle.textContent = localStorage.getItem(STORAGE_KEYS.HERO_TITLE);
        }
        if (heroSubtitle && localStorage.getItem(STORAGE_KEYS.HERO_SUBTITLE)) {
            heroSubtitle.textContent = localStorage.getItem(STORAGE_KEYS.HERO_SUBTITLE);
        }

        // Services (index only)
        const savedServices = localStorage.getItem(STORAGE_KEYS.SERVICES);
        if (savedServices) {
            const services = JSON.parse(savedServices);
            const cards = document.querySelectorAll('.service-card');
            services.forEach((svc, i) => {
                if (cards[i]) {
                    const h3 = cards[i].querySelector('h3');
                    const p = cards[i].querySelector('p');
                    if (h3) h3.textContent = svc.title;
                    if (p) p.textContent = svc.desc;
                }
            });
        }

        // About section (index only)
        const aboutPs = document.querySelectorAll('.about-text > p');
        if (aboutPs.length >= 2) {
            if (localStorage.getItem(STORAGE_KEYS.ABOUT_P1)) aboutPs[0].textContent = localStorage.getItem(STORAGE_KEYS.ABOUT_P1);
            if (localStorage.getItem(STORAGE_KEYS.ABOUT_P2)) aboutPs[1].textContent = localStorage.getItem(STORAGE_KEYS.ABOUT_P2);
        }

        // Stats
        const savedStats = localStorage.getItem(STORAGE_KEYS.STATS);
        if (savedStats) {
            const stats = JSON.parse(savedStats);
            const statItems = document.querySelectorAll('.stat-item');
            stats.forEach((s, i) => {
                if (statItems[i]) {
                    const num = statItems[i].querySelector('.stat-number');
                    const label = statItems[i].querySelector('.stat-label');
                    if (num) num.setAttribute('data-target', s.value);
                    if (label) label.textContent = s.label;
                }
            });
        }

        // Contact info (index only)
        const contactItems = document.querySelectorAll('.contact-item');
        if (contactItems.length >= 3) {
            if (localStorage.getItem(STORAGE_KEYS.CONTACT_ADDRESS)) {
                contactItems[0].querySelector('p').textContent = localStorage.getItem(STORAGE_KEYS.CONTACT_ADDRESS);
            }
            if (localStorage.getItem(STORAGE_KEYS.CONTACT_PHONE)) {
                contactItems[1].querySelector('p').textContent = localStorage.getItem(STORAGE_KEYS.CONTACT_PHONE);
            }
            if (localStorage.getItem(STORAGE_KEYS.CONTACT_EMAIL)) {
                contactItems[2].querySelector('p').textContent = localStorage.getItem(STORAGE_KEYS.CONTACT_EMAIL);
            }
        }

        // Apply project changes based on current page
        if (isProjectsPage()) {
            applyProjectChanges('.all-projects-grid', STORAGE_KEYS.ALL_DELETED_PROJECTS, STORAGE_KEYS.ALL_EDITED_PROJECTS, STORAGE_KEYS.ALL_CUSTOM_PROJECTS);
        } else {
            applyProjectChanges('.projects-grid', STORAGE_KEYS.HOME_DELETED_PROJECTS, STORAGE_KEYS.HOME_EDITED_PROJECTS, STORAGE_KEYS.HOME_CUSTOM_PROJECTS);
        }
    }

    function applyProjectChanges(gridSelector, deletedKey, editedKey, customKey) {
        const deletedProjects = JSON.parse(localStorage.getItem(deletedKey) || '[]');
        const editedProjects = JSON.parse(localStorage.getItem(editedKey) || '{}');
        const projectCards = document.querySelectorAll(gridSelector + ' .project-card');

        projectCards.forEach((card, i) => {
            if (deletedProjects.includes(i)) {
                card.style.display = 'none';
            }
            if (editedProjects[i]) {
                const overlay = card.querySelector('.project-overlay');
                if (overlay) {
                    const h3 = overlay.querySelector('h3');
                    const p = overlay.querySelector('p');
                    if (h3 && editedProjects[i].title) h3.textContent = editedProjects[i].title;
                    if (p && editedProjects[i].desc) p.textContent = editedProjects[i].desc;
                }
                if (editedProjects[i].category) {
                    card.setAttribute('data-category', editedProjects[i].category);
                    const catSpan = card.querySelector('.project-category');
                    if (catSpan) catSpan.textContent = editedProjects[i].category;
                }
            }
        });

        // Add custom projects
        const customProjects = JSON.parse(localStorage.getItem(customKey) || '[]');
        const grid = document.querySelector(gridSelector);
        if (grid && customProjects.length > 0) {
            customProjects.forEach(proj => {
                const card = document.createElement('div');
                card.className = 'project-card visible';
                if (proj.category) card.setAttribute('data-category', proj.category);
                card.innerHTML = `
                    <div class="project-image" style="background-image: url('${proj.image}'); background-size: cover; background-position: center;">
                        <div class="project-overlay">
                            <h3>${proj.title}</h3>
                            <p>${proj.desc}</p>
                            ${proj.category ? `<span class="project-category">${proj.category}</span>` : ''}
                        </div>
                    </div>
                `;
                grid.appendChild(card);
            });
        }
    }

    // ============================================
    // BUILD PASSWORD MODAL
    // ============================================
    function createPasswordModal() {
        const overlay = document.createElement('div');
        overlay.className = 'admin-modal-overlay';
        overlay.id = 'passwordModal';
        overlay.innerHTML = `
            <div class="password-modal">
                <h2>🔒 Admin Access</h2>
                <p class="modal-subtitle">Enter password to continue</p>
                <input type="password" id="adminPasswordInput" placeholder="Enter password..." autocomplete="off">
                <div class="modal-error" id="modalError"></div>
                <div class="modal-actions">
                    <button class="btn-modal-cancel" id="modalCancel">Cancel</button>
                    <button class="btn-modal-submit" id="modalSubmit">Unlock</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        document.getElementById('modalCancel').addEventListener('click', () => {
            overlay.classList.remove('active');
            document.getElementById('adminPasswordInput').value = '';
            document.getElementById('modalError').textContent = '';
        });

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
                document.getElementById('adminPasswordInput').value = '';
                document.getElementById('modalError').textContent = '';
            }
        });

        document.getElementById('modalSubmit').addEventListener('click', handlePasswordSubmit);
        document.getElementById('adminPasswordInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handlePasswordSubmit();
        });
    }

    async function handlePasswordSubmit() {
        const input = document.getElementById('adminPasswordInput');
        const error = document.getElementById('modalError');
        const submitBtn = document.getElementById('modalSubmit');
        const password = input.value.trim();

        if (!password) {
            error.textContent = 'Please enter a password';
            return;
        }

        submitBtn.disabled = true;
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Verifying...';
        error.textContent = '';

        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ password })
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok && data.authenticated) {
                document.getElementById('passwordModal').classList.remove('active');
                input.value = '';
                error.textContent = '';
                openAdminPanel();
            } else {
                error.textContent = data.error || 'Incorrect password';
                input.value = '';
                input.focus();
            }
        } catch (err) {
            error.textContent = 'Unable to connect to server';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

    // ============================================
    // BUILD ADMIN PANEL
    // ============================================
    function createAdminPanel() {
        const overlay = document.createElement('div');
        overlay.className = 'admin-panel-overlay';
        overlay.id = 'adminPanel';
        overlay.innerHTML = `
            <div class="admin-header">
                <h1>Admin Panel</h1>
                <div class="admin-header-actions">
                    <button class="btn-admin btn-admin-save" id="adminSave">💾 Save All</button>
                    <button class="btn-admin btn-admin-close" id="adminLogout" style="background:rgba(255,255,255,0.08);">🔒 Logout</button>
                    <button class="btn-admin btn-admin-close" id="adminClose">✕ Close</button>
                </div>
            </div>
            <div class="admin-body">
                <div class="admin-tabs">
                    <button class="admin-tab active" data-tab="text">📝 Edit Text</button>
                    <button class="admin-tab" data-tab="home-projects">🏠 Home Projects</button>
                    <button class="admin-tab" data-tab="all-projects">📋 All Projects</button>
                    <button class="admin-tab" data-tab="jobs">💼 Jobs</button>
                    <button class="admin-tab" data-tab="applications">📄 Applications</button>
                    <button class="admin-tab" data-tab="settings">⚙️ Settings</button>
                </div>

                <!-- TEXT EDITING TAB -->
                <div class="admin-tab-content active" id="tab-text">
                    <div class="admin-section">
                        <h3>Hero Section</h3>
                        <div class="admin-field">
                            <label>Title</label>
                            <input type="text" id="admin-hero-title">
                        </div>
                        <div class="admin-field">
                            <label>Subtitle</label>
                            <input type="text" id="admin-hero-subtitle">
                        </div>
                    </div>

                    <div class="admin-section">
                        <h3>Services</h3>
                        <div id="admin-services-container"></div>
                    </div>

                    <div class="admin-section">
                        <h3>About Section</h3>
                        <div class="admin-field">
                            <label>Paragraph 1</label>
                            <textarea id="admin-about-p1" rows="3"></textarea>
                        </div>
                        <div class="admin-field">
                            <label>Paragraph 2</label>
                            <textarea id="admin-about-p2" rows="3"></textarea>
                        </div>
                    </div>

                    <div class="admin-section">
                        <h3>Stats</h3>
                        <div id="admin-stats-container"></div>
                    </div>

                    <div class="admin-section">
                        <h3>Contact Info</h3>
                        <div class="admin-field">
                            <label>Address</label>
                            <input type="text" id="admin-contact-address">
                        </div>
                        <div class="admin-field">
                            <label>Phone</label>
                            <input type="tel" id="admin-contact-phone">
                        </div>
                        <div class="admin-field">
                            <label>Email</label>
                            <input type="email" id="admin-contact-email">
                        </div>
                    </div>
                </div>

                <!-- HOME PAGE PROJECTS TAB -->
                <div class="admin-tab-content" id="tab-home-projects">
                    <div class="admin-section" style="border-left: 3px solid #E63946; padding-left: 1.2rem;">
                        <h3>🏠 Home Page — Featured Projects</h3>
                        <p style="color:rgba(255,255,255,0.4); font-size:0.85rem; margin-bottom:1rem;">These are the 3 featured projects shown on the main page</p>
                    </div>

                    <div class="add-project-form">
                        <h3>➕ Add Project to Home Page</h3>
                        <div class="file-upload-area" id="homeFileUploadArea">
                            <div class="upload-icon">📤</div>
                            <p>Click to upload project image</p>
                            <input type="file" id="homeProjectImageInput" accept="image/*" style="display:none">
                        </div>
                        <div class="admin-field">
                            <label>Project Title</label>
                            <input type="text" id="homeNewProjectTitle" placeholder="e.g. Modern Villa Complex">
                        </div>
                        <div class="admin-field">
                            <label>Description</label>
                            <input type="text" id="homeNewProjectDesc" placeholder="e.g. Luxury residential development">
                        </div>
                        <button class="btn-add-project" id="homeAddProjectBtn">Add to Home Page</button>
                    </div>

                    <div class="admin-section">
                        <h3>Existing Home Projects</h3>
                        <p style="color:rgba(255,255,255,0.4); font-size:0.85rem; margin-bottom:1rem;">Hover to edit ✏️ or delete ✕</p>
                        <div class="admin-projects-grid" id="homeProjectsGrid"></div>
                    </div>
                </div>

                <!-- ALL PROJECTS PAGE TAB -->
                <div class="admin-tab-content" id="tab-all-projects">
                    <div class="admin-section" style="border-left: 3px solid #2563EB; padding-left: 1.2rem;">
                        <h3>📋 Projects Page — All Projects</h3>
                        <p style="color:rgba(255,255,255,0.4); font-size:0.85rem; margin-bottom:1rem;">These are all projects shown on the dedicated Projects page</p>
                    </div>

                    <div class="add-project-form">
                        <h3>➕ Add Project to Projects Page</h3>
                        <div class="file-upload-area" id="allFileUploadArea">
                            <div class="upload-icon">📤</div>
                            <p>Click to upload project image</p>
                            <input type="file" id="allProjectImageInput" accept="image/*" style="display:none">
                        </div>
                        <div class="admin-field">
                            <label>Project Title</label>
                            <input type="text" id="allNewProjectTitle" placeholder="e.g. Modern Villa Complex">
                        </div>
                        <div class="admin-field">
                            <label>Description</label>
                            <input type="text" id="allNewProjectDesc" placeholder="e.g. Luxury residential development">
                        </div>
                        <div class="admin-field">
                            <label>Category</label>
                            <select id="allNewProjectCategory" style="width:100%; padding:0.75rem 1rem; border:1px solid rgba(255,255,255,0.1); border-radius:8px; background:rgba(255,255,255,0.05); color:#fff; font-size:0.95rem; font-family:'Inter',sans-serif;">
                                <option value="residential">Residential</option>
                                <option value="commercial">Commercial</option>
                                <option value="development">Development</option>
                            </select>
                        </div>
                        <button class="btn-add-project" id="allAddProjectBtn">Add to Projects Page</button>
                    </div>

                    <div class="admin-section">
                        <h3>Existing Projects</h3>
                        <p style="color:rgba(255,255,255,0.4); font-size:0.85rem; margin-bottom:1rem;">Hover to edit ✏️ or delete ✕</p>
                        <div class="admin-projects-grid" id="allProjectsGrid"></div>
                    </div>
                </div>

                <!-- SETTINGS TAB -->
                <div class="admin-tab-content" id="tab-settings">
                    <div class="admin-section">
                        <h3>Change Admin Password</h3>
                        <div class="admin-field">
                            <label>Current Password</label>
                            <input type="password" id="currentAdminPassword" placeholder="Enter current password">
                        </div>
                        <div class="admin-field">
                            <label>New Password</label>
                            <input type="password" id="newAdminPassword" placeholder="Enter new password (min 6 chars)">
                        </div>
                        <div class="admin-field">
                            <label>Confirm Password</label>
                            <input type="password" id="confirmAdminPassword" placeholder="Confirm new password">
                        </div>
                        <button class="btn-add-project" id="changePasswordBtn">Update Password</button>
                    </div>

                    <div class="admin-section">
                        <h3>Reset All Changes</h3>
                        <p style="color:rgba(255,255,255,0.4); font-size:0.85rem; margin-bottom:1rem;">This will remove all custom edits and restore the website to its original state.</p>
                        <button class="btn-add-project" id="resetAllBtn" style="background:#ff6b6b;">🗑️ Reset Everything</button>
                    </div>
                </div>
                </div>
                
                <!-- JOBS TAB -->
                <div class="admin-tab-content" id="tab-jobs">
                    <div class="admin-section">
                        <h3>Create New Job</h3>
                        <div class="admin-field">
                            <label>Job Title</label>
                            <input type="text" id="newJobTitle" placeholder="e.g. Senior Architect">
                        </div>
                        <div class="admin-field">
                            <label>Job Description</label>
                            <textarea id="newJobDesc" rows="4" placeholder="Enter job description..."></textarea>
                        </div>
                        <button class="btn-add-project" id="createJobBtn">➕ Create Job</button>
                    </div>
                    <div class="admin-section">
                        <h3>Active Jobs</h3>
                        <div id="admin-jobs-list" style="margin-top: 15px;">
                            <p style="color:var(--text-secondary);">Loading jobs...</p>
                        </div>
                    </div>
                </div>

                <!-- APPLICATIONS TAB -->
                <div class="admin-tab-content" id="tab-applications">
                    <!-- FLOATING AI CHAT WIDGET -->
                    <div id="ai-chat-widget" style="position: fixed; bottom: 50px; right: 50px; z-index: 999999;">
                        <!-- Chat Icon -->
                        <button id="aiChatToggleBtn" style="width: 70px; height: 70px; border-radius: 50%; background: #4ade80; color: #000; border: 3px solid #fff; font-size: 2.2rem; cursor: pointer; box-shadow: 0 8px 25px rgba(74, 222, 128, 0.6); display: flex; align-items: center; justify-content: center; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                            💬
                        </button>

                        <!-- Chat Container -->
                        <div id="aiChatContainer" style="position: absolute; bottom: 80px; right: 0; width: 350px; background: #1a1a2e; border: 1px solid #444; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); display: none; flex-direction: column; overflow: hidden; transition: width 0.3s ease;">
                            <div style="background: #E63946; padding: 15px; display: flex; justify-content: space-between; align-items: center;">
                                <h3 style="margin: 0; color: white; font-size: 1.1rem; display: flex; align-items: center; gap: 8px;">🤖 AI HR Assistant</h3>
                                <div>
                                    <button id="aiChatExpandBtn" style="background: none; border: none; color: white; font-size: 1.3rem; cursor: pointer; margin-right: 12px;" title="Expand Chat">⛶</button>
                                    <button id="aiChatCloseBtn" style="background: none; border: none; color: white; font-size: 1.2rem; cursor: pointer;" title="Close Chat">✕</button>
                                </div>
                            </div>
                            
                            <div id="ai-chat-window" style="height: 350px; overflow-y: auto; padding: 15px; display: flex; flex-direction: column; gap: 10px; background: rgba(0,0,0,0.2); transition: height 0.3s ease;">
                                <div style="color: #4ade80; background: rgba(74, 222, 128, 0.1); padding: 10px; border-radius: 8px; align-self: flex-start; max-width: 85%; font-size: 0.95rem; line-height: 1.4;">
                                    Hello! I'm your AI HR Assistant. You can ask me things like "Who is the best fit for this role?" or "Which candidates are located near New York?"
                                </div>
                            </div>
                            
                            <div style="padding: 15px; background: #1a1a2e; border-top: 1px solid #444; display: flex; gap: 10px;">
                                <input type="text" id="aiChatInput" placeholder="Ask a question..." style="flex: 1; padding: 10px; border-radius: 8px; background: rgba(255,255,255,0.05); color: white; border: 1px solid #444; font-family: inherit;">
                                <button id="aiChatSendBtn" class="btn-add-project" style="width: auto; padding: 0 15px;">Send</button>
                            </div>
                        </div>
                    </div>

                    <div class="admin-section">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                            <h3>Candidate Applications</h3>
                            <div>
                                <button id="sendEmailModalBtn" class="btn" style="background:#3b82f6; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; margin-right:10px;">📧 Send Interview Mail</button>
                                <button id="selectAllAppsBtn" class="btn" style="background:#4b5563; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; margin-right:10px;">☑️ Select All</button>
                                <button id="deleteSelectedAppsBtn" class="btn-delete-project" style="padding:8px 15px;">🗑️ Delete Selected</button>
                            </div>
                        </div>
                        <div style="margin-bottom: 20px; display: flex; gap: 20px; flex-wrap: wrap;">
                            <div>
                                <label style="color:var(--text-secondary); margin-right:10px;">Filter by Job:</label>
                                <select id="appJobFilter" style="padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; width:200px;">
                                    <option value="all">All Jobs</option>
                                </select>
                            </div>
                            <div>
                                <label style="color:var(--text-secondary); margin-right:10px;">AI Score Filter:</label>
                                <select id="appScoreFilter" style="padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; width:200px;">
                                    <option value="all">All Scores</option>
                                    <option value="high">High Match (80+)</option>
                                    <option value="medium">Medium Match (50-79)</option>
                                    <option value="low">Low Match (&lt;50)</option>
                                    <option value="zero">Equal to 0</option>
                                    <option value="sort-desc">Sort: Highest to Lowest</option>
                                    <option value="sort-asc">Sort: Lowest to Highest</option>
                                </select>
                            </div>
                            <div>
                                <label style="color:var(--text-secondary); margin-right:10px;">Favorites:</label>
                                <select id="appStarredFilter" style="padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; width:150px;">
                                    <option value="all">All</option>
                                    <option value="starred">Starred Only</option>
                                </select>
                            </div>
                            <div>
                                <label style="color:var(--text-secondary); margin-right:10px;">Date:</label>
                                <select id="appDateFilter" style="padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; width:150px;">
                                    <option value="all">All Time</option>
                                    <option value="today">Today</option>
                                    <option value="last24">Last 24 Hours</option>
                                    <option value="last3">Last 3 Days</option>
                                    <option value="last7">Last 7 Days</option>
                                </select>
                            </div>
                            <div style="flex-grow: 1;">
                                <input type="text" id="appSearchFilter" placeholder="Search name, email, phone..." style="padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; width:100%; max-width:300px;">
                            </div>
                        </div>
                        <div id="admin-applications-list" style="margin-top: 15px; display: flex; flex-direction: column; gap: 15px;">
                            <p style="color:var(--text-secondary);">Loading applications...</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Email Modal -->
            <div id="emailModal" style="display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); background:#1a1a2e; border:1px solid #444; padding:20px; border-radius:12px; z-index:100000; width:400px; box-shadow:0 10px 30px rgba(0,0,0,0.8);">
                <h3 style="color:white; margin-top:0;">Send Interview Email</h3>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Date</label>
                    <input type="date" id="emailDate" style="width:100%; padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444;" />
                </div>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Time</label>
                    <input type="time" id="emailTime" style="width:100%; padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444;" />
                </div>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Contact Numbers</label>
                    <textarea id="emailNumbers" rows="3" style="width:100%; padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; font-family:inherit; resize:vertical;">Mr. Hammad: 0309-6699111
Mian Mahmood: 0321-6699123</textarea>
                </div>
                <div style="display:flex; justify-content:flex-end; gap:10px;">
                    <button id="cancelEmailBtn" style="background:#444; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer;">Cancel</button>
                    <button id="sendEmailConfirmBtn" style="background:#3b82f6; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer;">Send Email</button>
                </div>
            </div>
            <div id="emailModalOverlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:99999;"></div>

            <!-- Custom Mail Modal -->
            <div id="customMailModal" style="display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); background:#1a1a2e; border:1px solid #444; padding:20px; border-radius:12px; z-index:100000; width:500px; box-shadow:0 10px 30px rgba(0,0,0,0.8);">
                <h3 style="color:white; margin-top:0;">Send Custom Mail</h3>
                <input type="hidden" id="customMailToEmail" />
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">To:</label>
                    <input type="text" id="customMailToDisplay" disabled style="width:100%; padding:8px; border-radius:6px; background:rgba(255,255,255,0.05); color:white; border:1px solid #444;" />
                </div>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Templates:</label>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        <button class="btn template-btn" data-template="where" style="background:#4b5563; color:white; border:none; padding:5px 10px; border-radius:4px; font-size:0.8rem; cursor:pointer;">Where do you live?</button>
                        <button class="btn template-btn" data-template="missing" style="background:#4b5563; color:white; border:none; padding:5px 10px; border-radius:4px; font-size:0.8rem; cursor:pointer;">Missing Documents</button>
                        <button class="btn template-btn" data-template="experience" style="background:#4b5563; color:white; border:none; padding:5px 10px; border-radius:4px; font-size:0.8rem; cursor:pointer;">Experience Details</button>
                    </div>
                </div>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Subject</label>
                    <input type="text" id="customMailSubject" placeholder="e.g. Question regarding your application" style="width:100%; padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444;" />
                </div>
                <div style="margin-bottom:15px;">
                    <label style="color:var(--text-secondary); display:block; margin-bottom:5px;">Message</label>
                    <textarea id="customMailBody" rows="6" placeholder="Type your message here..." style="width:100%; padding:8px; border-radius:6px; background:var(--bg-tertiary); color:white; border:1px solid #444; font-family:inherit; resize:vertical;"></textarea>
                </div>
                <div style="display:flex; justify-content:flex-end; gap:10px;">
                    <button id="cancelCustomMailBtn" style="background:#444; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer;">Cancel</button>
                    <button id="sendCustomMailConfirmBtn" style="background:#3b82f6; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer;">Send Mail</button>
                </div>
            </div>

        `;
        document.body.appendChild(overlay);

        // Tab switching
        overlay.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                overlay.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
                overlay.querySelectorAll('.admin-tab-content').forEach(c => c.classList.remove('active'));
                tab.classList.add('active');
                document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
                
                if (tab.dataset.tab === 'jobs') fetchAdminJobs();
                if (tab.dataset.tab === 'applications') fetchAdminApplications();
            });
        });

        // Initialize content
        document.getElementById('adminClose').addEventListener('click', () => {
            overlay.classList.remove('active');
        });

        document.getElementById('adminLogout').addEventListener('click', async () => {
            try {
                await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
            } catch (e) {
                // ignore network error on logout
            }
            overlay.classList.remove('active');
            showToast('Logged out of admin panel');
        });

        // Save
        // Jobs Handlers
        document.getElementById('createJobBtn').addEventListener('click', async () => {
            const title = document.getElementById('newJobTitle').value;
            const desc = document.getElementById('newJobDesc').value;
            if (!title || !desc) return showToast('Please enter title and description', true);
            
            try {
                const res = await adminFetch('/api/jobs', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, description: desc })
                });
                if (res.ok) {
                    showToast('Job created successfully!');
                    document.getElementById('newJobTitle').value = '';
                    document.getElementById('newJobDesc').value = '';
                    fetchAdminJobs();
                    // Refetch applications as jobs have changed
                    fetchAdminApplications();
                } else if (res.status !== 401) {
                    showToast('Failed to create job', true);
                }
            } catch(e) {
                showToast('Error creating job', true);
            }
        });

        document.getElementById('selectAllAppsBtn').addEventListener('click', () => {
            const checkboxes = document.querySelectorAll('.app-checkbox');
            const allChecked = Array.from(checkboxes).every(cb => cb.checked);
            
            checkboxes.forEach(cb => {
                cb.checked = !allChecked; // Toggle all on or all off based on current state
            });
        });

        document.getElementById('deleteSelectedAppsBtn').addEventListener('click', async () => {
            const checkedBoxes = document.querySelectorAll('.app-checkbox:checked');
            if (checkedBoxes.length === 0) {
                return showToast('Please select at least one application to delete.', true);
            }

            if (!confirm(`Are you sure you want to delete the ${checkedBoxes.length} selected application(s)? This cannot be undone.`)) return;
            
            const applicationIds = Array.from(checkedBoxes).map(cb => cb.value);

            try {
                const res = await adminFetch('/api/applications/bulk-delete', { 
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ applicationIds })
                });
                if (res.ok) {
                    showToast('Selected applications deleted successfully!');
                    fetchAdminApplications();
                } else if (res.status !== 401) {
                    showToast('Failed to delete applications', true);
                }
            } catch(e) {
                showToast('Error deleting applications', true);
            }
        });

        // Email Modal Handlers
        const emailModal = document.getElementById('emailModal');
        const emailModalOverlay = document.getElementById('emailModalOverlay');

        document.getElementById('sendEmailModalBtn').addEventListener('click', () => {
            const checkedBoxes = document.querySelectorAll('.app-checkbox:checked');
            if (checkedBoxes.length === 0) {
                return showToast('Please select at least one application.', true);
            }
            emailModal.style.display = 'block';
            emailModalOverlay.style.display = 'block';
        });

        document.getElementById('cancelEmailBtn').addEventListener('click', () => {
            emailModal.style.display = 'none';
            emailModalOverlay.style.display = 'none';
        });

        document.getElementById('sendEmailConfirmBtn').addEventListener('click', async () => {
            const date = document.getElementById('emailDate').value;
            const time = document.getElementById('emailTime').value;
            const numbers = document.getElementById('emailNumbers').value;

            if (!date || !time || !numbers) {
                return showToast('Please fill out all fields.', true);
            }

            const checkedBoxes = document.querySelectorAll('.app-checkbox:checked');
            const applicationIds = Array.from(checkedBoxes).map(cb => cb.value);

            const btn = document.getElementById('sendEmailConfirmBtn');
            const originalText = btn.innerText;
            btn.innerText = 'Sending...';
            btn.disabled = true;

            try {
                const res = await adminFetch('/api/send-interview-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ applicationIds, date, time, numbers })
                });

                if (res.ok) {
                    showToast('Interview emails sent successfully!');
                    emailModal.style.display = 'none';
                    emailModalOverlay.style.display = 'none';
                    // Uncheck boxes
                    checkedBoxes.forEach(cb => cb.checked = false);
                } else if (res.status !== 401) {
                    const err = await res.json().catch(() => ({}));
                    showToast(err.error || 'Failed to send emails', true);
                }
            } catch(e) {
                showToast('Error sending emails', true);
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });

        // Custom Email Modal Handlers
        const customMailModal = document.getElementById('customMailModal');
        
        document.getElementById('cancelCustomMailBtn').addEventListener('click', () => {
            customMailModal.style.display = 'none';
            emailModalOverlay.style.display = 'none';
        });

        document.getElementById('sendCustomMailConfirmBtn').addEventListener('click', async () => {
            const email = document.getElementById('customMailToEmail').value;
            const subject = document.getElementById('customMailSubject').value.trim();
            const body = document.getElementById('customMailBody').value.trim();

            if (!email || !subject || !body) {
                return showToast('Please fill out all fields.', true);
            }

            const btn = document.getElementById('sendCustomMailConfirmBtn');
            const originalText = btn.innerText;
            btn.innerText = 'Sending...';
            btn.disabled = true;

            try {
                const res = await adminFetch('/api/send-custom-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, subject, body })
                });

                if (res.ok) {
                    showToast('Custom mail sent successfully!');
                    customMailModal.style.display = 'none';
                    emailModalOverlay.style.display = 'none';
                } else if (res.status !== 401) {
                    const err = await res.json().catch(() => ({}));
                    showToast(err.error || 'Failed to send email', true);
                }
            } catch(e) {
                showToast('Error sending email', true);
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });

        // Template buttons
        document.querySelectorAll('.template-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tmpl = e.target.dataset.template;
                const subjectInput = document.getElementById('customMailSubject');
                const bodyInput = document.getElementById('customMailBody');
                
                if (tmpl === 'where') {
                    subjectInput.value = 'Clarification: Current Location';
                    bodyInput.value = 'Dear Candidate,\n\nThank you for your application to 3H Group.\n\nCould you please clarify your current city of residence, as it was not fully detailed in your application?\n\nBest regards,\n3H Group HR';
                } else if (tmpl === 'missing') {
                    subjectInput.value = 'Action Required: Missing Documents';
                    bodyInput.value = 'Dear Candidate,\n\nWe are reviewing your application and noticed some documents are missing.\n\nPlease reply to this email with your updated CV and any relevant certificates.\n\nBest regards,\n3H Group HR';
                } else if (tmpl === 'experience') {
                    subjectInput.value = 'Clarification: Past Experience';
                    bodyInput.value = 'Dear Candidate,\n\nThank you for applying.\n\nCould you please provide more details regarding your past experience and the specific projects you worked on?\n\nBest regards,\n3H Group HR';
                }
            });
        });

        document.getElementById('appJobFilter').addEventListener('change', () => {
            renderAdminApplications();
        });
        
        const scoreFilter = document.getElementById('appScoreFilter');
        if(scoreFilter) {
            scoreFilter.addEventListener('change', () => {
                renderAdminApplications();
            });
        }

        const starredFilter = document.getElementById('appStarredFilter');
        if(starredFilter) {
            starredFilter.addEventListener('change', () => {
                renderAdminApplications();
            });
        }

        const dateFilter = document.getElementById('appDateFilter');
        if(dateFilter) {
            dateFilter.addEventListener('change', () => {
                renderAdminApplications();
            });
        }

        const searchFilter = document.getElementById('appSearchFilter');
        if(searchFilter) {
            searchFilter.addEventListener('input', () => {
                renderAdminApplications();
            });
        }

        // AI Chatbot Handlers
        const chatInput = document.getElementById('aiChatInput');
        const chatSendBtn = document.getElementById('aiChatSendBtn');
        const chatToggleBtn = document.getElementById('aiChatToggleBtn');
        const chatCloseBtn = document.getElementById('aiChatCloseBtn');
        const chatExpandBtn = document.getElementById('aiChatExpandBtn');
        const chatContainer = document.getElementById('aiChatContainer');
        const chatWindow = document.getElementById('ai-chat-window');

        if (chatToggleBtn && chatContainer) {
            chatToggleBtn.addEventListener('click', () => {
                chatContainer.style.display = chatContainer.style.display === 'none' || chatContainer.style.display === '' ? 'flex' : 'none';
                if (chatContainer.style.display === 'flex') chatInput.focus();
            });
        }
        if (chatCloseBtn && chatContainer) {
            chatCloseBtn.addEventListener('click', () => {
                chatContainer.style.display = 'none';
            });
        }
        if (chatExpandBtn && chatContainer && chatWindow) {
            let isExpanded = false;
            chatExpandBtn.addEventListener('click', () => {
                isExpanded = !isExpanded;
                if (isExpanded) {
                    chatContainer.style.width = '600px';
                    chatWindow.style.height = '600px';
                    chatExpandBtn.textContent = '🗗'; 
                    chatExpandBtn.title = "Shrink Chat";
                } else {
                    chatContainer.style.width = '350px';
                    chatWindow.style.height = '350px';
                    chatExpandBtn.textContent = '⛶';
                    chatExpandBtn.title = "Expand Chat";
                }
            });
        }

        
        async function handleAIChat() {
            const query = chatInput.value.trim();
            if (!query) return;
            
            const chatWindow = document.getElementById('ai-chat-window');
            
            // Append user message
            const userMsg = document.createElement('div');
            userMsg.style.cssText = 'color: white; background: rgba(255, 255, 255, 0.1); padding: 10px; border-radius: 8px; align-self: flex-end; max-width: 80%;';
            userMsg.textContent = query;
            chatWindow.appendChild(userMsg);
            
            chatInput.value = '';
            
            // Append loading indicator
            const loadingMsg = document.createElement('div');
            loadingMsg.style.cssText = 'color: #4ade80; font-style: italic; align-self: flex-start; padding: 10px;';
            loadingMsg.textContent = 'Thinking...';
            chatWindow.appendChild(loadingMsg);
            chatWindow.scrollTop = chatWindow.scrollHeight;
            
            const jobId = document.getElementById('appJobFilter').value;
            
            try {
                const res = await adminFetch('/api/admin/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query, jobId })
                });
                const data = await res.json().catch(() => ({}));
                
                chatWindow.removeChild(loadingMsg);
                
                // Append AI response
                const aiMsg = document.createElement('div');
                aiMsg.style.cssText = 'color: #4ade80; background: rgba(74, 222, 128, 0.1); padding: 10px; border-radius: 8px; align-self: flex-start; max-width: 80%; white-space: pre-wrap;';
                if (res.ok) {
                    aiMsg.textContent = data.reply;
                } else {
                    aiMsg.textContent = 'Error: ' + (data.error || 'Failed to get response');
                    aiMsg.style.color = '#ff6b6b';
                    aiMsg.style.background = 'rgba(255, 107, 107, 0.1)';
                }
                chatWindow.appendChild(aiMsg);
                chatWindow.scrollTop = chatWindow.scrollHeight;
                
            } catch(e) {
                chatWindow.removeChild(loadingMsg);
                showToast('Failed to connect to AI', true);
            }
        }

        if(chatSendBtn) chatSendBtn.addEventListener('click', handleAIChat);
        if(chatInput) {
            chatInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') handleAIChat();
            });
        }

        document.getElementById('adminSave').addEventListener('click', saveAllChanges);

        // Home page file upload
        const homeUpload = document.getElementById('homeFileUploadArea');
        const homeInput = document.getElementById('homeProjectImageInput');
        homeUpload.addEventListener('click', () => homeInput.click());
        homeInput.addEventListener('change', (e) => handleImageUpload(e, 'home'));

        // All projects file upload
        const allUpload = document.getElementById('allFileUploadArea');
        const allInput = document.getElementById('allProjectImageInput');
        allUpload.addEventListener('click', () => allInput.click());
        allInput.addEventListener('change', (e) => handleImageUpload(e, 'all'));

        // Add project buttons
        document.getElementById('homeAddProjectBtn').addEventListener('click', () => addNewProject('home'));
        document.getElementById('allAddProjectBtn').addEventListener('click', () => addNewProject('all'));

        // Change password
        document.getElementById('changePasswordBtn').addEventListener('click', changePassword);

        // Reset all
        document.getElementById('resetAllBtn').addEventListener('click', () => {
            if (confirm('Are you sure? This will delete ALL your customizations.')) {
                Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
                showToast('All changes reset. Reloading...');
                setTimeout(() => location.reload(), 1500);
            }
        });
    }

    // ============================================
    // OPEN ADMIN PANEL — POPULATE FIELDS
    // ============================================
    function openAdminPanel() {
        const panel = document.getElementById('adminPanel');
        panel.classList.add('active');

        // Hero
        const heroTitle = document.querySelector('.hero-title');
        const heroSubtitle = document.querySelector('.hero-subtitle');
        document.getElementById('admin-hero-title').value = heroTitle ? heroTitle.textContent : (localStorage.getItem(STORAGE_KEYS.HERO_TITLE) || '');
        document.getElementById('admin-hero-subtitle').value = heroSubtitle ? heroSubtitle.textContent : (localStorage.getItem(STORAGE_KEYS.HERO_SUBTITLE) || '');

        // Services
        const servicesContainer = document.getElementById('admin-services-container');
        servicesContainer.innerHTML = '';
        const serviceCards = document.querySelectorAll('.service-card');
        const savedServices = JSON.parse(localStorage.getItem(STORAGE_KEYS.SERVICES) || 'null');
        if (serviceCards.length > 0) {
            serviceCards.forEach((card, i) => {
                const h3 = card.querySelector('h3');
                const p = card.querySelector('p');
                servicesContainer.innerHTML += buildFieldRow(`Service ${i + 1} Title`, 'svc-title', h3 ? h3.textContent : '', 'Description', 'svc-desc', p ? p.textContent : '');
            });
        } else if (savedServices) {
            savedServices.forEach((svc, i) => {
                servicesContainer.innerHTML += buildFieldRow(`Service ${i + 1} Title`, 'svc-title', svc.title, 'Description', 'svc-desc', svc.desc);
            });
        }

        // About
        const aboutPs = document.querySelectorAll('.about-text > p');
        document.getElementById('admin-about-p1').value = aboutPs[0] ? aboutPs[0].textContent : (localStorage.getItem(STORAGE_KEYS.ABOUT_P1) || '');
        document.getElementById('admin-about-p2').value = aboutPs[1] ? aboutPs[1].textContent : (localStorage.getItem(STORAGE_KEYS.ABOUT_P2) || '');

        // Stats
        const statsContainer = document.getElementById('admin-stats-container');
        statsContainer.innerHTML = '';
        const statItems = document.querySelectorAll('.stat-item');
        const savedStats = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS) || 'null');
        if (statItems.length > 0) {
            statItems.forEach((item, i) => {
                const num = item.querySelector('.stat-number');
                const label = item.querySelector('.stat-label');
                statsContainer.innerHTML += buildFieldRow(`Stat ${i + 1} Value`, 'stat-value', num ? num.getAttribute('data-target') : '', 'Label', 'stat-label-input', label ? label.textContent : '', 'number');
            });
        } else if (savedStats) {
            savedStats.forEach((s, i) => {
                statsContainer.innerHTML += buildFieldRow(`Stat ${i + 1} Value`, 'stat-value', s.value, 'Label', 'stat-label-input', s.label, 'number');
            });
        }

        // Contact
        const contactItems = document.querySelectorAll('.contact-item');
        document.getElementById('admin-contact-address').value = contactItems[0] ? contactItems[0].querySelector('p').textContent : (localStorage.getItem(STORAGE_KEYS.CONTACT_ADDRESS) || '');
        document.getElementById('admin-contact-phone').value = contactItems[1] ? contactItems[1].querySelector('p').textContent : (localStorage.getItem(STORAGE_KEYS.CONTACT_PHONE) || '');
        document.getElementById('admin-contact-email').value = contactItems[2] ? contactItems[2].querySelector('p').textContent : (localStorage.getItem(STORAGE_KEYS.CONTACT_EMAIL) || '');

        // Populate both project grids
        populateProjectsGrid('home');
        populateProjectsGrid('all');
    }

    function buildFieldRow(label1, class1, value1, label2, class2, value2, type1 = 'text') {
        return `
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:0.8rem; margin-bottom:0.8rem;">
                <div class="admin-field" style="margin:0">
                    <label>${label1}</label>
                    <input type="${type1}" class="${class1}" value="${(value1 || '').replace(/"/g, '&quot;')}">
                </div>
                <div class="admin-field" style="margin:0">
                    <label>${label2}</label>
                    <input type="text" class="${class2}" value="${(value2 || '').replace(/"/g, '&quot;')}">
                </div>
            </div>
        `;
    }

    // ============================================
    // POPULATE PROJECTS GRID IN ADMIN
    // ============================================
    function populateProjectsGrid(section) {
        // section = 'home' or 'all'
        const gridId = section === 'home' ? 'homeProjectsGrid' : 'allProjectsGrid';
        const deletedKey = section === 'home' ? STORAGE_KEYS.HOME_DELETED_PROJECTS : STORAGE_KEYS.ALL_DELETED_PROJECTS;
        const editedKey = section === 'home' ? STORAGE_KEYS.HOME_EDITED_PROJECTS : STORAGE_KEYS.ALL_EDITED_PROJECTS;
        const customKey = section === 'home' ? STORAGE_KEYS.HOME_CUSTOM_PROJECTS : STORAGE_KEYS.ALL_CUSTOM_PROJECTS;
        const gridSelector = section === 'home' ? '.projects-grid' : '.all-projects-grid';

        const grid = document.getElementById(gridId);
        grid.innerHTML = '';
        const deletedProjects = JSON.parse(localStorage.getItem(deletedKey) || '[]');
        const editedProjects = JSON.parse(localStorage.getItem(editedKey) || '{}');
        const customProjects = JSON.parse(localStorage.getItem(customKey) || '[]');

        // Get original project cards from the page (if on that page)
        const pageCards = document.querySelectorAll(gridSelector + ' .project-card');
        const originalCount = pageCards.length - customProjects.length;

        // If we're on the right page, read projects from DOM
        if (pageCards.length > 0) {
            let idx = 0;
            pageCards.forEach((card) => {
                if (idx >= originalCount) return;
                const overlay = card.querySelector('.project-overlay');
                const title = overlay ? overlay.querySelector('h3').textContent : 'Project';
                const desc = overlay ? overlay.querySelector('p').textContent : '';
                const bgImage = card.querySelector('.project-image');
                const bgStyle = bgImage ? bgImage.style.backgroundImage : '';
                const imgUrl = bgStyle.replace(/url\(['"]?/, '').replace(/['"]?\)/, '');
                const isDeleted = deletedProjects.includes(idx);

                appendProjectCard(grid, imgUrl, title, desc, isDeleted, 'default', idx, section);
                idx++;
            });
        } else {
            // We're on the other page — show a message but still allow managing via localStorage
            // We can show the edited/deleted state info
            const editedKeys = Object.keys(editedProjects);
            if (editedKeys.length > 0 || deletedProjects.length > 0) {
                const infoDiv = document.createElement('p');
                infoDiv.style.cssText = 'color:rgba(255,255,255,0.4); font-size:0.85rem; font-style:italic;';
                infoDiv.textContent = `${section === 'home' ? 'Open the home page' : 'Open the projects page'} to see and manage the default projects here.`;
                grid.appendChild(infoDiv);
            } else {
                const infoDiv = document.createElement('p');
                infoDiv.style.cssText = 'color:rgba(255,255,255,0.4); font-size:0.85rem; font-style:italic;';
                infoDiv.textContent = `${section === 'home' ? 'Open the home page' : 'Open the projects page'} to see and manage the default projects here.`;
                grid.appendChild(infoDiv);
            }
        }

        // Show custom projects (always accessible via localStorage)
        customProjects.forEach((proj, i) => {
            appendProjectCard(grid, proj.image, proj.title, proj.desc, false, 'custom', i, section);
        });

        // Bind all buttons
        bindProjectButtons(grid, section);
    }

    function appendProjectCard(grid, imgUrl, title, desc, isDeleted, type, index, section) {
        const card = document.createElement('div');
        card.className = 'admin-project-card';
        if (isDeleted) card.style.opacity = '0.3';
        const fallbackImg = "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22140%22><rect fill=%22%231E3A8A%22 width=%22200%22 height=%22140%22/><text fill=%22white%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22>No Image</text></svg>";
        card.innerHTML = `
            <img src="${imgUrl || fallbackImg}" alt="${title}">
            <div class="card-info">
                <h4>${title}</h4>
                <p>${desc}</p>
            </div>
            <button class="edit-btn" data-type="${type}" data-index="${index}" data-section="${section}" title="Edit">✏️</button>
            <button class="delete-btn" data-type="${type}" data-index="${index}" data-section="${section}" title="${isDeleted ? 'Restore' : 'Delete'}">${isDeleted ? '↩' : '✕'}</button>
        `;
        grid.appendChild(card);
    }

    function bindProjectButtons(grid, section) {
        const deletedKey = section === 'home' ? STORAGE_KEYS.HOME_DELETED_PROJECTS : STORAGE_KEYS.ALL_DELETED_PROJECTS;
        const customKey = section === 'home' ? STORAGE_KEYS.HOME_CUSTOM_PROJECTS : STORAGE_KEYS.ALL_CUSTOM_PROJECTS;

        grid.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                openEditProjectModal(btn.dataset.type, parseInt(btn.dataset.index), btn.dataset.section);
            });
        });

        grid.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const type = btn.dataset.type;
                const index = parseInt(btn.dataset.index);
                if (type === 'default') {
                    let deleted = JSON.parse(localStorage.getItem(deletedKey) || '[]');
                    if (deleted.includes(index)) {
                        deleted = deleted.filter(d => d !== index);
                        showToast('Project restored');
                    } else {
                        deleted.push(index);
                        showToast('Project hidden');
                    }
                    localStorage.setItem(deletedKey, JSON.stringify(deleted));
                } else {
                    let customs = JSON.parse(localStorage.getItem(customKey) || '[]');
                    customs.splice(index, 1);
                    localStorage.setItem(customKey, JSON.stringify(customs));
                    showToast('Custom project deleted');
                }
                populateProjectsGrid(section);
            });
        });
    }

    // ============================================
    // EDIT PROJECT MODAL
    // ============================================
    function openEditProjectModal(type, index, section) {
        const editedKey = section === 'home' ? STORAGE_KEYS.HOME_EDITED_PROJECTS : STORAGE_KEYS.ALL_EDITED_PROJECTS;
        const customKey = section === 'home' ? STORAGE_KEYS.HOME_CUSTOM_PROJECTS : STORAGE_KEYS.ALL_CUSTOM_PROJECTS;
        const gridSelector = section === 'home' ? '.projects-grid' : '.all-projects-grid';

        let title = '', desc = '', category = '';

        if (type === 'default') {
            const editedProjects = JSON.parse(localStorage.getItem(editedKey) || '{}');
            const projectCards = document.querySelectorAll(gridSelector + ' .project-card');
            const card = projectCards[index];
            if (card) {
                const overlay = card.querySelector('.project-overlay');
                title = overlay ? overlay.querySelector('h3').textContent : '';
                desc = overlay ? overlay.querySelector('p').textContent : '';
                const catEl = card.querySelector('.project-category');
                category = catEl ? catEl.textContent.toLowerCase() : '';
            }
            if (editedProjects[index]) {
                title = editedProjects[index].title || title;
                desc = editedProjects[index].desc || desc;
                category = editedProjects[index].category || category;
            }
        } else {
            const customs = JSON.parse(localStorage.getItem(customKey) || '[]');
            if (customs[index]) {
                title = customs[index].title;
                desc = customs[index].desc;
                category = customs[index].category || '';
            }
        }

        // Remove existing edit modal
        const existing = document.getElementById('editProjectModal');
        if (existing) existing.remove();

        const showCategory = section === 'all';
        const modal = document.createElement('div');
        modal.className = 'admin-modal-overlay active';
        modal.id = 'editProjectModal';
        modal.style.zIndex = '10002';
        modal.innerHTML = `
            <div class="password-modal" style="max-width:500px;">
                <h2>✏️ Edit Project</h2>
                <p class="modal-subtitle">Update project details (${section === 'home' ? 'Home Page' : 'Projects Page'})</p>
                <div class="admin-field">
                    <label style="color:rgba(255,255,255,0.6)">Title</label>
                    <input type="text" id="editProjTitle" value="${title.replace(/"/g, '&quot;')}" style="width:100%; padding:0.75rem 1rem; border:1px solid rgba(255,255,255,0.1); border-radius:8px; background:rgba(255,255,255,0.05); color:#fff; font-size:0.95rem; font-family:'Inter',sans-serif;">
                </div>
                <div class="admin-field">
                    <label style="color:rgba(255,255,255,0.6)">Description</label>
                    <input type="text" id="editProjDesc" value="${desc.replace(/"/g, '&quot;')}" style="width:100%; padding:0.75rem 1rem; border:1px solid rgba(255,255,255,0.1); border-radius:8px; background:rgba(255,255,255,0.05); color:#fff; font-size:0.95rem; font-family:'Inter',sans-serif;">
                </div>
                ${showCategory ? `
                <div class="admin-field">
                    <label style="color:rgba(255,255,255,0.6)">Category</label>
                    <select id="editProjCategory" style="width:100%; padding:0.75rem 1rem; border:1px solid rgba(255,255,255,0.1); border-radius:8px; background:rgba(255,255,255,0.05); color:#fff; font-size:0.95rem; font-family:'Inter',sans-serif;">
                        <option value="residential" ${category === 'residential' ? 'selected' : ''}>Residential</option>
                        <option value="commercial" ${category === 'commercial' ? 'selected' : ''}>Commercial</option>
                        <option value="development" ${category === 'development' ? 'selected' : ''}>Development</option>
                    </select>
                </div>` : ''}
                <div class="modal-actions">
                    <button class="btn-modal-cancel" id="editProjCancel">Cancel</button>
                    <button class="btn-modal-submit" id="editProjSave">Save Changes</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('editProjCancel').addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

        document.getElementById('editProjSave').addEventListener('click', () => {
            const newTitle = document.getElementById('editProjTitle').value.trim();
            const newDesc = document.getElementById('editProjDesc').value.trim();
            const catSelect = document.getElementById('editProjCategory');
            const newCategory = catSelect ? catSelect.value : category;

            if (!newTitle) { showToast('Title cannot be empty', true); return; }

            if (type === 'default') {
                const edited = JSON.parse(localStorage.getItem(editedKey) || '{}');
                edited[index] = { title: newTitle, desc: newDesc, category: newCategory };
                localStorage.setItem(editedKey, JSON.stringify(edited));
            } else {
                const customs = JSON.parse(localStorage.getItem(customKey) || '[]');
                if (customs[index]) {
                    customs[index].title = newTitle;
                    customs[index].desc = newDesc;
                    customs[index].category = newCategory;
                    localStorage.setItem(customKey, JSON.stringify(customs));
                }
            }

            modal.remove();
            showToast('Project updated! Reload to see changes.');
            populateProjectsGrid(section);
        });
    }

    // ============================================
    // IMAGE UPLOAD HANDLER
    // ============================================
    let uploadedHomeImage = null;
    let uploadedAllImage = null;

    function handleImageUpload(e, section) {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            showToast('Image too large. Max 2MB.', true);
            return;
        }

        const reader = new FileReader();
        reader.onload = function (ev) {
            const data = ev.target.result;
            if (section === 'home') {
                uploadedHomeImage = data;
                const area = document.getElementById('homeFileUploadArea');
                area.innerHTML = `<img src="${data}" alt="Preview"><p style="color:rgba(255,255,255,0.5); margin-top:0.5rem; font-size:0.8rem;">Click to change image</p>`;
            } else {
                uploadedAllImage = data;
                const area = document.getElementById('allFileUploadArea');
                area.innerHTML = `<img src="${data}" alt="Preview"><p style="color:rgba(255,255,255,0.5); margin-top:0.5rem; font-size:0.8rem;">Click to change image</p>`;
            }
        };
        reader.readAsDataURL(file);
    }

    // ============================================
    // ADD NEW PROJECT
    // ============================================
    function addNewProject(section) {
        const prefix = section === 'home' ? 'home' : 'all';
        const customKey = section === 'home' ? STORAGE_KEYS.HOME_CUSTOM_PROJECTS : STORAGE_KEYS.ALL_CUSTOM_PROJECTS;
        const uploadedImage = section === 'home' ? uploadedHomeImage : uploadedAllImage;

        const title = document.getElementById(prefix + 'NewProjectTitle').value.trim();
        const desc = document.getElementById(prefix + 'NewProjectDesc').value.trim();
        const catSelect = document.getElementById(prefix + 'NewProjectCategory');
        const category = catSelect ? catSelect.value : '';

        if (!title) { showToast('Please enter a project title', true); return; }
        if (!uploadedImage) { showToast('Please upload an image', true); return; }

        const customs = JSON.parse(localStorage.getItem(customKey) || '[]');
        customs.push({ title, desc, category, image: uploadedImage });

        try {
            localStorage.setItem(customKey, JSON.stringify(customs));
        } catch (e) {
            showToast('Storage full! Try a smaller image.', true);
            customs.pop();
            return;
        }

        // Reset form
        document.getElementById(prefix + 'NewProjectTitle').value = '';
        document.getElementById(prefix + 'NewProjectDesc').value = '';

        if (section === 'home') {
            uploadedHomeImage = null;
            resetUploadArea('homeFileUploadArea', 'homeProjectImageInput', 'home');
        } else {
            uploadedAllImage = null;
            resetUploadArea('allFileUploadArea', 'allProjectImageInput', 'all');
        }

        showToast('Project added!');
        populateProjectsGrid(section);
    }

    function resetUploadArea(areaId, inputId, section) {
        const area = document.getElementById(areaId);
        area.innerHTML = `<div class="upload-icon">📤</div><p>Click to upload project image</p><input type="file" id="${inputId}" accept="image/*" style="display:none">`;
        const newInput = document.getElementById(inputId);
        area.addEventListener('click', () => newInput.click());
        newInput.addEventListener('change', (e) => handleImageUpload(e, section));
    }

    // ============================================
    // SAVE ALL TEXT CHANGES
    // ============================================
    function saveAllChanges() {
        // Hero
        localStorage.setItem(STORAGE_KEYS.HERO_TITLE, document.getElementById('admin-hero-title').value);
        localStorage.setItem(STORAGE_KEYS.HERO_SUBTITLE, document.getElementById('admin-hero-subtitle').value);

        // Services
        const svcTitles = document.querySelectorAll('.svc-title');
        const svcDescs = document.querySelectorAll('.svc-desc');
        const services = [];
        svcTitles.forEach((t, i) => {
            services.push({ title: t.value, desc: svcDescs[i] ? svcDescs[i].value : '' });
        });
        if (services.length > 0) localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));

        // About
        localStorage.setItem(STORAGE_KEYS.ABOUT_P1, document.getElementById('admin-about-p1').value);
        localStorage.setItem(STORAGE_KEYS.ABOUT_P2, document.getElementById('admin-about-p2').value);

        // Stats
        const statValues = document.querySelectorAll('.stat-value');
        const statLabels = document.querySelectorAll('.stat-label-input');
        const stats = [];
        statValues.forEach((v, i) => {
            stats.push({ value: v.value, label: statLabels[i] ? statLabels[i].value : '' });
        });
        if (stats.length > 0) localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));

        // Contact
        localStorage.setItem(STORAGE_KEYS.CONTACT_ADDRESS, document.getElementById('admin-contact-address').value);
        localStorage.setItem(STORAGE_KEYS.CONTACT_PHONE, document.getElementById('admin-contact-phone').value);
        localStorage.setItem(STORAGE_KEYS.CONTACT_EMAIL, document.getElementById('admin-contact-email').value);

        showToast('All changes saved! Reload to see updates.');
    }

    // ============================================
    // CHANGE PASSWORD
    // ============================================
    async function changePassword() {
        const currentPw = document.getElementById('currentAdminPassword').value;
        const newPw = document.getElementById('newAdminPassword').value;
        const confirmPw = document.getElementById('confirmAdminPassword').value;

        if (!currentPw) { showToast('Enter your current password', true); return; }
        if (!newPw) { showToast('Enter a new password', true); return; }
        if (newPw !== confirmPw) { showToast('Passwords do not match', true); return; }
        if (newPw.length < 6) { showToast('Password too short (min 6 chars)', true); return; }

        try {
            const res = await adminFetch('/api/admin/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                document.getElementById('currentAdminPassword').value = '';
                document.getElementById('newAdminPassword').value = '';
                document.getElementById('confirmAdminPassword').value = '';
                showToast('Password updated!');
            } else if (res.status !== 401) {
                showToast(data.error || 'Failed to update password', true);
            }
        } catch (err) {
            showToast('Error updating password', true);
        }
    }

    // ============================================
    // SETUP SECRET TRIGGER
    // ============================================
    function setupSecretTrigger() {
        const trigger = document.getElementById('secret-trigger');
        if (!trigger) return;

        trigger.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                const res = await fetch('/api/admin/session', { credentials: 'same-origin' });
                if (res.ok) {
                    openAdminPanel();
                    return;
                }
            } catch (err) {
                // Fall back to password modal
            }
            promptAdminLogin('');
        });
    }

    // ============================================
    // INITIALIZE
    // ============================================
    // API FETCH FUNCTIONS
    // ============================================
    async function fetchAdminJobs() {
        const container = document.getElementById('admin-jobs-list');
        try {
            const res = await fetch('/api/jobs');
            const jobs = await res.json();
            
            if (jobs.length === 0) {
                container.innerHTML = '<p style="color:var(--text-secondary);">No active jobs.</p>';
                return;
            }
            
            container.innerHTML = jobs.map(j => `
                <div style="background:var(--bg-primary); padding:15px; border-radius:8px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <h4 style="color:white; margin-bottom:5px;">${escapeHtml(j.title)}</h4>
                        <p style="color:var(--text-secondary); font-size:0.85rem;">${new Date(j.createdAt).toLocaleDateString()}</p>
                    </div>
                    <button class="btn-admin btn-admin-close delete-job-btn" data-id="${escapeHtml(j._id)}">🗑️ Delete</button>
                </div>
            `).join('');

            container.querySelectorAll('.delete-job-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.dataset.id;
                    if(confirm('Delete this job?')) {
                        const delRes = await adminFetch('/api/jobs/' + encodeURIComponent(id), { method: 'DELETE' });
                        if (delRes.ok) {
                            showToast('Job deleted');
                            fetchAdminJobs();
                        } else if (delRes.status !== 401) {
                            showToast('Failed to delete job', true);
                        }
                    }
                });
            });
        } catch(e) {
            container.innerHTML = '<p style="color:#ff6b6b;">Error loading jobs.</p>';
        }
    }

    let currentApplications = [];
    let currentJobs = [];

    async function fetchAdminApplications() {
        const container = document.getElementById('admin-applications-list');
        const filterSelect = document.getElementById('appJobFilter');
        
        container.innerHTML = '<p style="color:var(--text-secondary);">Loading applications...</p>';
        try {
            // Fetch apps and jobs in parallel
            const [appsRes, jobsRes] = await Promise.all([
                adminFetch('/api/applications'),
                fetch('/api/jobs')
            ]);

            if (!appsRes.ok) {
                container.innerHTML = '<p style="color:#ff6b6b;">Please log in as admin to view applications.</p>';
                return;
            }
            
            currentApplications = await appsRes.json();
            currentJobs = jobsRes.ok ? await jobsRes.json() : [];
            
            // Populate filter dropdown
            const currentFilter = filterSelect.value;
            filterSelect.innerHTML = '<option value="all">All Jobs</option>';
            currentJobs.forEach(job => {
                const option = document.createElement('option');
                option.value = job._id;
                option.textContent = job.title;
                filterSelect.appendChild(option);
            });
            filterSelect.value = currentFilter || "all";
            
            renderAdminApplications();
        } catch(e) {
            container.innerHTML = '<p style="color:#ff6b6b;">Error loading applications.</p>';
        }
    }

    function renderAdminApplications() {
        const container = document.getElementById('admin-applications-list');
        const filterSelect = document.getElementById('appJobFilter');
        const scoreFilterSelect = document.getElementById('appScoreFilter');
        
        const starredFilterSelect = document.getElementById('appStarredFilter');
        const dateFilterSelect = document.getElementById('appDateFilter');
        const searchInput = document.getElementById('appSearchFilter');
        
        const selectedJobId = filterSelect ? filterSelect.value : 'all';
        const selectedScoreFilter = scoreFilterSelect ? scoreFilterSelect.value : 'all';
        const selectedStarredFilter = starredFilterSelect ? starredFilterSelect.value : 'all';
        const selectedDateFilter = dateFilterSelect ? dateFilterSelect.value : 'all';
        const searchQuery = searchInput ? searchInput.value.toLowerCase() : '';
        
        const starredApps = JSON.parse(localStorage.getItem('3h_starred_apps') || '[]');

        let appsToRender = currentApplications;
        
        if (selectedStarredFilter === 'starred') {
            appsToRender = appsToRender.filter(app => starredApps.includes(app._id));
        }
        
        // 1. Filter by Job
        if (selectedJobId !== 'all') {
            appsToRender = appsToRender.filter(app => app.jobId && app.jobId._id === selectedJobId);
        }

        // 2. Filter/Sort by AI Score
        if (selectedScoreFilter === 'high') {
            appsToRender = appsToRender.filter(app => app.aiScore >= 80);
        } else if (selectedScoreFilter === 'medium') {
            appsToRender = appsToRender.filter(app => app.aiScore >= 50 && app.aiScore < 80);
        } else if (selectedScoreFilter === 'low') {
            appsToRender = appsToRender.filter(app => app.aiScore < 50 && app.aiScore > 0);
        } else if (selectedScoreFilter === 'zero') {
            appsToRender = appsToRender.filter(app => app.aiScore === 0);
        } else if (selectedScoreFilter === 'sort-desc') {
            // Sort highest to lowest
            appsToRender = appsToRender.slice().sort((a, b) => b.aiScore - a.aiScore);
        } else if (selectedScoreFilter === 'sort-asc') {
            // Sort lowest to highest
            appsToRender = appsToRender.slice().sort((a, b) => a.aiScore - b.aiScore);
        }

        // 3. Filter by Date
        if (selectedDateFilter !== 'all') {
            const now = new Date();
            let limitDate = new Date();
            if (selectedDateFilter === 'today') {
                limitDate.setHours(0, 0, 0, 0);
            } else if (selectedDateFilter === 'last24') {
                limitDate.setHours(now.getHours() - 24);
            } else if (selectedDateFilter === 'last3') {
                limitDate.setDate(now.getDate() - 3);
            } else if (selectedDateFilter === 'last7') {
                limitDate.setDate(now.getDate() - 7);
            }
            appsToRender = appsToRender.filter(app => app.createdAt && new Date(app.createdAt) >= limitDate);
        }

        // 4. Filter by Search (Name, Email, Phone)
        if (searchQuery) {
            appsToRender = appsToRender.filter(app => {
                return (app.name && app.name.toLowerCase().includes(searchQuery)) ||
                       (app.email && app.email.toLowerCase().includes(searchQuery)) ||
                       (app.phone && app.phone.toLowerCase().includes(searchQuery));
            });
        }

        if (appsToRender.length === 0) {
            container.innerHTML = '<p style="color:var(--text-secondary);">No applications match the current filter.</p>';
            return;
        }
        
        const summaryHtml = `
            <div style="margin-bottom: 15px; background: var(--bg-primary); padding: 10px 20px; border-radius: 8px; border: 1px solid #333; display: flex; justify-content: space-between; align-items: center;">
                <span style="color: var(--text-secondary);">Showing <strong>${appsToRender.length}</strong> application(s)</span>
                <span style="color: var(--text-secondary);">Total Received: <strong>${currentApplications.length}</strong></span>
            </div>
        `;

        const listHtml = appsToRender.map((app, index) => {
            const isStarred = starredApps.includes(app._id);
            const safeId = escapeHtml(app._id);
            const safeName = escapeHtml(app.name);
            const safeEmail = escapeHtml(app.email);
            const safeJobTitle = escapeHtml(app.jobId ? app.jobId.title : 'Deleted Job');
            const safePhone = escapeHtml(app.phone || 'N/A');
            const safeAddress = escapeHtml(app.address || 'N/A');
            const safeRationale = escapeHtml(app.aiRationale);
            const safeAnswers = escapeHtml(app.answers);
            return `
            <div style="background:var(--bg-primary); padding:20px; border-radius:12px; border:1px solid #333; display: flex; gap: 15px;">
                <div style="display: flex; flex-direction: column; align-items: center;">
                    <input type="checkbox" class="app-checkbox" value="${safeId}" style="margin-top: 5px; transform: scale(1.5); cursor: pointer;" />
                    <span style="margin-top: 15px; color: var(--text-secondary); font-weight: bold; font-size: 0.9rem;" title="Serial Number">#${index + 1}</span>
                </div>
                <div style="flex: 1;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                        <div>
                            <div style="display:flex; align-items:center; gap: 10px; margin-bottom:5px;">
                                <h3 style="color:var(--primary-color); margin:0;">${safeName}</h3>
                                <button class="btn custom-mail-btn" data-email="${safeEmail}" data-name="${safeName}" style="background:transparent; color:#3b82f6; border:1px solid #3b82f6; padding:2px 8px; border-radius:4px; font-size:0.8rem; cursor:pointer;" title="Mail ${safeName}">📧 Mail</button>
                                <button class="star-btn" data-id="${safeId}" style="background:transparent; border:none; cursor:pointer; font-size:1.4rem; padding:0; color:${isStarred ? '#fbbf24' : '#4b5563'}; line-height: 1;" title="${isStarred ? 'Remove from favorites' : 'Mark as favorite'}">${isStarred ? '★' : '☆'}</button>
                            </div>
                            <p style="color:sandybrown; font-size:0.9rem; margin-bottom:5px;">${safeEmail} | Applied for: <strong>${safeJobTitle}</strong></p>
                            <p style="color:sandybrown; font-size:0.85rem; margin-bottom:10px;">📞 ${safePhone} | 📍 ${safeAddress} | 🕒 ${app.createdAt ? new Date(app.createdAt).toLocaleDateString() + ' ' + new Date(app.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'N/A'}</p>
                            <a href="/api/applications/${encodeURIComponent(app._id)}/resume" target="_blank" class="btn" style="background:#3b82f6; color:white; padding:5px 12px; border-radius:6px; font-size:0.85rem; text-decoration:none; display:inline-block;">📄 View CV</a>
                            ${(app.aiRationale && (app.aiRationale.startsWith('AI evaluation failed') || app.aiRationale.startsWith('AI evaluation paused'))) ? 
                                `<button class="retry-ai-btn btn" data-id="${safeId}" style="background:#8b5cf6; color:white; padding:5px 12px; border-radius:6px; font-size:0.85rem; border:none; cursor:pointer; margin-left:10px;">🔄 Retry AI</button>` : ''}
                        </div>
                        <div style="background:${app.aiScore >= 80 ? '#4ade8020' : (app.aiScore >= 50 ? '#facc1520' : '#f8717120')}; 
                                    color:${app.aiScore >= 80 ? '#4ade80' : (app.aiScore >= 50 ? '#facc15' : '#f87171')};
                                    padding: 8px 15px; border-radius: 20px; font-weight:bold; font-size: 1.2rem;">
                            AI Score: ${Number(app.aiScore) || 0}/100
                        </div>
                    </div>
                    
                    <div style="margin-top: 15px; background:var(--bg-tertiary); padding:15px; border-radius:8px;">
                        <h4 style="color:white; margin-bottom:10px; font-size:0.9rem;">AI Rationale</h4>
                        <p style="color:sandybrown; line-height:1.5;">${safeRationale}</p>
                    </div>

                    <div style="margin-top: 15px; background:var(--bg-tertiary); padding:15px; border-radius:8px;">
                        <h4 style="color:white; margin-bottom:10px; font-size:0.9rem;">Custom Answers</h4>
                        <p style="color:sandybrown; line-height:1.5; white-space:pre-wrap;">${safeAnswers}</p>
                    </div>
                </div>
            </div>
        `;
        }).join('');

        container.innerHTML = summaryHtml + listHtml;

        // Attach event listeners for Custom Mail buttons
        container.querySelectorAll('.custom-mail-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const email = e.currentTarget.dataset.email;
                const name = e.currentTarget.dataset.name;
                document.getElementById('customMailToEmail').value = email;
                document.getElementById('customMailToDisplay').value = `${name} (${email})`;
                document.getElementById('customMailSubject').value = '';
                document.getElementById('customMailBody').value = '';
                document.getElementById('customMailModal').style.display = 'block';
                document.getElementById('emailModalOverlay').style.display = 'block';
            });
        });

        // Attach event listeners for Star buttons
        container.querySelectorAll('.star-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const appId = e.currentTarget.dataset.id;
                let starred = JSON.parse(localStorage.getItem('3h_starred_apps') || '[]');
                if (starred.includes(appId)) {
                    starred = starred.filter(id => id !== appId);
                } else {
                    starred.push(appId);
                }
                localStorage.setItem('3h_starred_apps', JSON.stringify(starred));
                renderAdminApplications();
            });
        });

        // Attach event listeners for Retry buttons
        container.querySelectorAll('.retry-ai-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const appId = e.target.dataset.id;
                const originalText = e.target.innerHTML;
                e.target.innerHTML = '🔄 Retrying...';
                e.target.disabled = true;
                
                try {
                    const res = await adminFetch(`/api/applications/${encodeURIComponent(appId)}/evaluate`, { method: 'POST' });
                    if (res.ok) {
                        showToast('AI Evaluation completed successfully!');
                        fetchAdminApplications(); // Refetch to update UI
                    } else if (res.status !== 401) {
                        const err = await res.json().catch(() => ({}));
                        showToast(err.error || 'AI Evaluation failed', true);
                        e.target.innerHTML = originalText;
                        e.target.disabled = false;
                    } else {
                        e.target.innerHTML = originalText;
                        e.target.disabled = false;
                    }
                } catch (err) {
                    showToast('Error connecting to server', true);
                    e.target.innerHTML = originalText;
                    e.target.disabled = false;
                }
            });
        });
    }

    // ============================================
    // INITIALIZATION
    // ============================================
    function init() {
        applySavedChanges();
        createPasswordModal();
        createAdminPanel();
        setupSecretTrigger();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
