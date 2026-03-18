/* ============================================================
   CAREER PORTAL - JavaScript
   Prefix: cp | All logic self-contained, no global pollution
   ============================================================ */

(function () {
    "use strict";

    /* ── JOB DATA ──────────────────────────────────────────── */
    const JOBS = [];

    /* ── STATE ─────────────────────────────────────────────── */
    const state = {
        activeCity: "bangalore",
        searchQuery: "",
        chatStep: 0,
        chatData: {},
        resumeFile: null,
        chatOpen: false,
        selectedJob: null   // job chosen inside chatbot
    };

    /* ── CHATBOT STEPS DEFINITION ──────────────────────────── */
    const CHAT_STEPS = [
        {
            key: "firstName",
            ask: "👋 Hi! I'm Aria, your application assistant. Let's get started!\n\nWhat's your **first name**?",
            inputType: "text",
            placeholder: "Enter your first name...",
            validate(v) {
                if (!v.trim()) return "First name cannot be empty.";
                if (!/^[a-zA-Z\s''-]{2,50}$/.test(v.trim())) return "Please enter a valid first name (letters only, 2–50 chars).";
                return null;
            }
        },
        {
            key: "lastName",
            ask: (d) => `Nice to meet you, **${d.firstName}**! 😊\n\nWhat's your **last name**?`,
            inputType: "text",
            placeholder: "Enter your last name...",
            validate(v) {
                if (!v.trim()) return "Last name cannot be empty.";
                if (!/^[a-zA-Z\s''-]{2,50}$/.test(v.trim())) return "Please enter a valid last name (letters only, 2–50 chars).";
                return null;
            }
        },
        {
            key: "email",
            ask: "Great! What's your **email address**? 📧",
            inputType: "email",
            placeholder: "you@example.com",
            validate(v) {
                if (!v.trim()) return "Email cannot be empty.";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return "Please enter a valid email like name@domain.com.";
                return null;
            }
        },
        {
            key: "phone",
            ask: "What's your **phone number**? 📞\n_(Include country code, e.g. +91 9876543210)_",
            inputType: "tel",
            placeholder: "+91 9876543210",
            validate(v) {
                const clean = v.replace(/\s+/g, "");
                if (!clean) return "Phone number cannot be empty.";
                if (!/^\+?[1-9]\d{6,14}$/.test(clean)) return "Please enter a valid international number, e.g. +91 9876543210.";
                return null;
            }
        },
        {
            key: "resume",
            ask: "Almost done! 🎉 Please **upload your resume**. (PDF, DOC, DOCX — max 5 MB)",
            inputType: "file",
            placeholder: "",
            validate() { return null; } // Handled by file panel
        }
    ];

    /* ── DOM REFS ───────────────────────────────────────────── */
    const $ = (id) => document.getElementById(id);

    const sidebar         = $("cpSidebar");
    const overlay         = $("cpOverlay");
    const hamburger       = $("cpHamburger");
    const navBangalore    = $("navBangalore");
    const navHyderabad    = $("navHyderabad");
    const jobsGrid        = $("jobsGrid");
    const emptyState      = $("emptyState");
    const cityTitle       = $("cityTitle");
    const statTotal       = $("statTotal");
    const jobSearch       = $("jobSearch");
    const badgeBangalore  = $("badgeBangalore");
    const badgeHyderabad  = $("badgeHyderabad");

    const chatbotModal    = $("chatbotModal");
    const chatBody        = $("chatBody");
    const chatInput       = $("chatInput");
    const chatSend        = $("chatSend");
    const chatInputArea   = $("chatInputArea");
    const closeChatbot    = $("closeChatbot");
    const filePanel       = $("filePanel");
    const fileDropZone    = $("fileDropZone");
    const resumeInput     = $("resumeInput");
    const fileError       = $("fileError");
    const filePreview     = $("filePreview");
    const fileNameEl      = $("fileName");
    const fileRemove      = $("fileRemove");
    const fileSubmitBtn   = $("fileSubmitBtn");

    const hrLoginBtn      = $("hrLoginBtn");
    const hrModal         = $("hrModal");
    const hrClose         = $("hrClose");
    const hrForm          = $("hrForm");
    const hrEmail         = $("hrEmail");
    const hrPassword      = $("hrPassword");
    const hrEmailErr      = $("hrEmailErr");
    const hrPwErr         = $("hrPwErr");
    const pwToggle        = $("pwToggle");

    const jobModal        = $("jobModal");
    const jobModalClose   = $("jobModalClose");
    const jobModalContent = $("jobModalContent");
    const jobApplyBtn     = $("jobApplyBtn");

    const openChatbot     = $("openChatbot");
    const cpFab           = $("cpFab");

    /* ── HELPERS ───────────────────────────────────────────── */
    function md(text) {
        // Minimal markdown: **bold** and _italic_ and newlines
        return text
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/_(.*?)_/g, "<em>$1</em>")
            .replace(/\n/g, "<br>");
    }

    function scrollChatBottom() {
        requestAnimationFrame(() => { chatBody.scrollTop = chatBody.scrollHeight; });
    }

    /* ── DYNAMIC JOBS DATA ─────────────────────────────────── */
    function getAllActiveJobs() {
        let customJobs = [];
        try {
            const storedRaw = localStorage.getItem("hr_custom_jobs");
            console.log("Raw localStorage data:", storedRaw);
            const stored = JSON.parse(storedRaw) || [];
            customJobs = stored.filter(j => j.live !== false);
            // Normalize city to lowercase so filtering always works
            customJobs.forEach(j => {
                j.city = (j.city || "bangalore").toLowerCase().trim();
            });
        } catch (err) { 
            console.error("Error parsing custom jobs:", err);
            customJobs = []; 
        }
        const all = [...JOBS, ...customJobs];
        console.log("All active jobs found:", all);
        return all;
    }

    /* ── INIT BADGES ───────────────────────────────────────── */
    function initBadges() {
        const activeJobs = getAllActiveJobs();
        badgeBangalore.textContent = activeJobs.filter(j => j.city === "bangalore").length;
        badgeHyderabad.textContent = activeJobs.filter(j => j.city === "hyderabad").length;
    }

    /* ── RENDER JOBS ───────────────────────────────────────── */
    function renderJobs() {
        const ALL_JOBS = getAllActiveJobs();

        // Always refresh sidebar badges
        badgeBangalore.textContent = ALL_JOBS.filter(j => j.city === "bangalore").length;
        badgeHyderabad.textContent = ALL_JOBS.filter(j => j.city === "hyderabad").length;

        const q = state.searchQuery.toLowerCase();
        const activeCity = state.activeCity.toLowerCase();
        const filtered = ALL_JOBS.filter(j =>
            j.city === activeCity &&
            (!q || j.title.toLowerCase().includes(q) || (j.tags||[]).join(" ").toLowerCase().includes(q) || j.department.toLowerCase().includes(q))
        );

        if (statTotal) statTotal.textContent = filtered.length;

        console.log("Rendering jobs for city:", activeCity, "Filtered count:", filtered.length);

        if (!filtered.length) {
            jobsGrid.innerHTML = "";
            emptyState.style.display = "block";
            // Diagnostic: if we have jobs in other cities, show a hint?
            const otherCityJobs = ALL_JOBS.filter(j => j.city !== activeCity).length;
            if (otherCityJobs > 0) {
                console.log(`Note: found ${otherCityJobs} jobs in other locations.`);
            }
            return;
        }

        emptyState.style.display = "none";
        jobsGrid.innerHTML = filtered.map(job => `
            <div class="cp-job-card" data-id="${job.id}" role="button" tabindex="0" aria-label="View ${job.title}">

                <div class="cp-job-card-top">
                    <div class="cp-job-dept-icon">${job.icon}</div>
                    <span class="cp-job-badge ${job.hot ? 'cp-job-badge--hot' : ''}">${job.hot ? '🔥 Hot' : job.type}</span>
                </div>
                <h3 class="cp-job-title">${job.title}</h3>
                <p class="cp-job-dept">${job.department} · ${job.city.charAt(0).toUpperCase() + job.city.slice(1)}</p>
                <div class="cp-job-tags">
                    ${(job.tags||[]).map(t => `<span class="cp-job-tag">${t}</span>`).join("")}
                </div>
                <div class="cp-job-footer">
                    <span class="cp-job-location">📍 ${job.city.charAt(0).toUpperCase() + job.city.slice(1)}</span>
                    <button class="cp-job-apply-link" data-id="${job.id}">View & Apply →</button>
                </div>
            </div>
        `).join("");

        // Animate cards with GSAP if available
        if (window.gsap) {
            gsap.fromTo(".cp-job-card",
                { opacity: 0, y: 20 },
                { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: "power3.out" }
            );
        }
    }

    /* ── CITY SWITCH ───────────────────────────────────────── */
    function switchCity(city) {
        state.activeCity = city;
        cityTitle.textContent = city.charAt(0).toUpperCase() + city.slice(1) + " Openings";
        navBangalore.classList.toggle("cp-nav-item--active", city === "bangalore");
        navHyderabad.classList.toggle("cp-nav-item--active", city === "hyderabad");
        renderJobs();
    }

    /* ── SIDEBAR MOBILE ────────────────────────────────────── */
    function openSidebar() {
        sidebar.classList.add("open");
        overlay.classList.add("active");
        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("active");
        document.body.style.overflow = "";
    }

    /* ── JOB DETAIL MODAL ──────────────────────────────────── */
    function openJobModal(id) {
        const job = getAllActiveJobs().find(j => j.id === id);

        if (!job) return;
        const city = job.city || "bangalore";
        jobModalContent.innerHTML = `
            <div class="cp-jm-header">
                <div class="cp-jm-icon">${job.icon || "💼"}</div>
                <div>
                    <div class="cp-jm-title">${job.title}</div>
                    <div class="cp-jm-dept">${job.department} · ${city.charAt(0).toUpperCase() + city.slice(1)}</div>
                </div>
            </div>
            <div class="cp-jm-tags">
                ${(job.tags||[]).map(t => `<span class="cp-jm-tag">${t}</span>`).join("")}
                <span class="cp-jm-tag">${job.type}</span>
                ${job.hot ? '<span class="cp-jm-tag">🔥 High Demand</span>' : ""}
            </div>
            <div class="cp-jm-section">
                <h4>About the Role</h4>
                <p style="font-size:0.9rem;color:#444;line-height:1.7">${job.description}</p>
            </div>
            <div class="cp-jm-section">
                <h4>Responsibilities</h4>
                <ul>${(job.responsibilities||[]).map(r => `<li>${r}</li>`).join("")}</ul>
            </div>
            <div class="cp-jm-section">
                <h4>Requirements</h4>
                <ul>${(job.requirements||[]).map(r => `<li>${r}</li>`).join("")}</ul>
            </div>
        `;
        // Store job id on Apply button so chatbot pre-selects it
        jobApplyBtn.dataset.jobId = id;
        jobModal.classList.add("open");
        document.body.style.overflow = "hidden";
    }

    function closeJobModal() {
        jobModal.classList.remove("open");
        document.body.style.overflow = "";
    }

    /* ── CHATBOT ───────────────────────────────────────────── */
    function openChat(preSelectedJobId) {
        chatbotModal.classList.add("open");
        state.chatOpen = true;
        document.body.style.overflow = "hidden";
        if (chatBody.children.length === 0) startChat(preSelectedJobId);
    }

    function closeChat() {
        chatbotModal.classList.remove("open");
        state.chatOpen = false;
        document.body.style.overflow = "";
        // Reset so next open starts fresh
        state.chatStep = 0;
        state.chatData = {};
        state.resumeFile = null;
        state.selectedJob = null;
        chatBody.innerHTML = "";
        chatInputArea.style.display = "none";
        filePanel.style.display = "none";
    }

    function startChat(preSelectedJobId) {
        state.chatStep = 0;
        state.chatData = {};
        state.resumeFile = null;
        state.selectedJob = null;
        chatBody.innerHTML = "";
        chatInputArea.style.display = "none";
        filePanel.style.display = "none";

        // Step 1 – greeting message
        const typing = showTyping();
        setTimeout(() => {
            typing.remove();
            addMsg("👋 Hi! I'm **Aria**, your application assistant.\n\nPlease choose the role you'd like to apply for:", "bot");

            // If a job was pre-selected (from modal Apply button), skip picker
            if (preSelectedJobId) {
                const job = getAllActiveJobs().find(j => j.id === preSelectedJobId);
                if (job) { selectJobInChat(job); return; }
            }

            // Render inline job picker cards
            showJobPicker();
        }, 900);
    }

    function showJobPicker() {
        // Show ALL jobs (both cities) so user can pick any
        const pickerWrap = document.createElement("div");
        pickerWrap.className = "cp-chat-job-picker";
        pickerWrap.id = "chatJobPicker";

        // Group by city
        ["bangalore", "hyderabad"].forEach(city => {
            const cityJobs = getAllActiveJobs().filter(j => j.city === city);
            const cityLabel = document.createElement("p");
            cityLabel.className = "cp-chat-city-label";
            cityLabel.textContent = `📍 ${city.charAt(0).toUpperCase() + city.slice(1)}`;
            pickerWrap.appendChild(cityLabel);

            cityJobs.forEach(job => {
                const card = document.createElement("button");
                card.className = "cp-chat-job-card";
                card.dataset.id = job.id;
                card.innerHTML = `
                    <div class="cp-chat-job-icon">${job.icon}</div>
                    <span class="cp-chat-job-info">
                        <strong>${job.title}</strong>
                        <span>${job.department}${job.hot ? ' · 🔥 Hot' : ''}</span>
                    </span>
                    <span class="cp-chat-job-arrow">→</span>
                `;
                card.addEventListener("click", () => selectJobInChat(job));
                pickerWrap.appendChild(card);
            });
        });

        chatBody.appendChild(pickerWrap);
        scrollChatBottom();
    }

    function selectJobInChat(job) {
        state.selectedJob = job;

        // Remove the job picker
        const picker = document.getElementById("chatJobPicker");
        if (picker) picker.remove();

        // Show user selection bubble
        addMsg(`${job.icon} ${job.title}`, "user");

        // Bot confirms then starts Q&A
        const typing = showTyping();
        setTimeout(() => {
            typing.remove();
            addMsg(`Great choice! 🙌 Let's apply for **${job.title}** (${job.department}).\n\nFirst, what's your **first name**?`, "bot");
            // Overwrite step 0 ask to skip the greeting (already done)
            chatInputArea.style.display = "flex";
            filePanel.style.display = "none";
            chatInput.type = "text";
            chatInput.placeholder = "Enter your first name...";
            chatInput.value = "";
            state.chatStep = 0;
            setTimeout(() => chatInput.focus(), 100);
        }, 900);
    }

    function addMsg(text, type = "bot", isError = false) {
        const wrap = document.createElement("div");
        wrap.className = `cp-msg cp-msg--${type}${isError ? " cp-msg-error" : ""}`;

        if (type === "bot") {
            wrap.innerHTML = `
                <div class="cp-msg-avatar">A</div>
                <div class="cp-msg-bubble">${md(text)}</div>
            `;
        } else {
            wrap.innerHTML = `<div class="cp-msg-bubble">${text}</div>`;
        }
        chatBody.appendChild(wrap);
        scrollChatBottom();
        return wrap;
    }

    function showTyping() {
        const t = document.createElement("div");
        t.className = "cp-msg cp-msg--bot cp-typing";
        t.innerHTML = `
            <div class="cp-msg-avatar">A</div>
            <div class="cp-msg-bubble">
                <span class="cp-typing-dot"></span>
                <span class="cp-typing-dot"></span>
                <span class="cp-typing-dot"></span>
            </div>
        `;
        chatBody.appendChild(t);
        scrollChatBottom();
        return t;
    }

    function askStep(index) {
        if (index >= CHAT_STEPS.length) return finishChat();
        const step = CHAT_STEPS[index];
        // Skip step 0 question text (already asked in selectJobInChat)
        const question = typeof step.ask === "function" ? step.ask(state.chatData) : step.ask;

        // For step 0 the question was already asked inline in selectJobInChat,
        // so we only need to ask from step 1 onward
        const needsQuestion = index > 0;

        function showInput() {
            if (step.inputType === "file") {
                chatInputArea.style.display = "none";
                filePanel.style.display = "block";
            } else {
                chatInputArea.style.display = "flex";
                filePanel.style.display = "none";
                chatInput.type = step.inputType || "text";
                chatInput.placeholder = step.placeholder || "Type here...";
                chatInput.value = "";
                setTimeout(() => chatInput.focus(), 100);
            }
        }

        if (needsQuestion) {
            const typing = showTyping();
            setTimeout(() => {
                typing.remove();
                addMsg(question, "bot");
                showInput();
            }, 900);
        } else {
            showInput();
        }
    }

    function handleSend() {
        const step = CHAT_STEPS[state.chatStep];
        const raw = chatInput.value.trim();
        const error = step.validate(raw);

        if (error) {
            const errMsg = addMsg(error, "bot", true);
            setTimeout(() => { if (errMsg.parentNode) errMsg.remove(); }, 3000);
            chatInput.focus();
            return;
        }

        // Record answer and show user bubble
        state.chatData[step.key] = raw;
        addMsg(raw, "user");
        chatInput.value = "";

        state.chatStep++;
        setTimeout(() => askStep(state.chatStep), 400);
    }

    function finishChat() {
        chatInputArea.style.display = "none";
        filePanel.style.display = "none";
        const role = state.selectedJob ? state.selectedJob.title : "the role";
        const msg = `🎉 **All done, ${state.chatData.firstName}!**\n\nYour application for **${role}** has been submitted successfully. Our HR team will review your profile and reach out to **${state.chatData.email}** within 2–3 business days.\n\nThank you for your interest — we're excited to learn more about you! 🚀`;
        setTimeout(() => addMsg(msg, "bot"), 600);
    }

    /* ── FILE UPLOAD ───────────────────────────────────────── */
    const ALLOWED_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    const ALLOWED_EXTS  = [".pdf", ".doc", ".docx"];
    const MAX_SIZE_MB   = 5;

    function validateFile(file) {
        const ext = "." + file.name.split(".").pop().toLowerCase();
        if (!ALLOWED_EXTS.includes(ext) || !ALLOWED_TYPES.includes(file.type)) {
            return "Only PDF, DOC, and DOCX files are allowed.";
        }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
            return `File size must be under ${MAX_SIZE_MB} MB. Your file is ${(file.size / 1024 / 1024).toFixed(1)} MB.`;
        }
        return null;
    }

    function setFile(file) {
        const err = validateFile(file);
        if (err) {
            fileError.textContent = err;
            fileError.style.display = "block";
            filePreview.style.display = "none";
            fileSubmitBtn.style.display = "none";
            state.resumeFile = null;
            return;
        }
        state.resumeFile = file;
        fileError.style.display = "none";
        fileNameEl.textContent = file.name;
        filePreview.style.display = "flex";
        fileSubmitBtn.style.display = "block";
    }

    function clearFile() {
        state.resumeFile = null;
        resumeInput.value = "";
        filePreview.style.display = "none";
        fileSubmitBtn.style.display = "none";
        fileError.style.display = "none";
    }

    /* ── HR LOGIN VALIDATION ───────────────────────────────── */
    const HR_CREDENTIALS = { email: "hr@v4company.com", password: "V4Hr@2024!" };

    function validateHrForm(e) {
        e.preventDefault();
        let valid = true;

        // Email
        const email = hrEmail.value.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            hrEmailErr.textContent = "Please enter a valid email address.";
            hrEmail.classList.add("invalid");
            valid = false;
        } else {
            hrEmailErr.textContent = "";
            hrEmail.classList.remove("invalid");
        }

        // Password
        const pw = hrPassword.value;
        if (!pw || pw.length < 8) {
            hrPwErr.textContent = "Password must be at least 8 characters.";
            hrPassword.classList.add("invalid");
            valid = false;
        } else {
            hrPwErr.textContent = "";
            hrPassword.classList.remove("invalid");
        }

        if (!valid) return;

        // Credential check (demo only)
        if (email !== HR_CREDENTIALS.email || pw !== HR_CREDENTIALS.password) {
            hrEmailErr.textContent = "Invalid credentials. Access denied.";
            hrEmail.classList.add("invalid");
            hrPassword.classList.add("invalid");
            return;
        }

        // ✅ Logged in — set session flag and redirect to dashboard
        sessionStorage.setItem("hr_authed", "1");
        hrModal.classList.remove("open");
        document.body.style.overflow = "";
        window.location.href = "hr-dashboard.html";
    }

    /* ── EVENT WIRING ──────────────────────────────────────── */
    // City nav
    navBangalore.addEventListener("click", () => { switchCity("bangalore"); closeSidebar(); });
    navHyderabad.addEventListener("click", () => { switchCity("hyderabad"); closeSidebar(); });

    // Search
    jobSearch.addEventListener("input", () => {
        state.searchQuery = jobSearch.value;
        renderJobs();
    });

    // Mobile sidebar
    hamburger.addEventListener("click", () => {
        sidebar.classList.contains("open") ? closeSidebar() : openSidebar();
    });
    overlay.addEventListener("click", closeSidebar);

    // Job cards (event delegation)
    jobsGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".cp-job-card");
        if (card) openJobModal(Number(card.dataset.id));
    });

    jobsGrid.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            const card = e.target.closest(".cp-job-card");
            if (card) openJobModal(Number(card.dataset.id));
        }
    });

    // Job modal close
    jobModalClose.addEventListener("click", closeJobModal);
    jobModal.addEventListener("click", (e) => { if (e.target === jobModal) closeJobModal(); });
    jobApplyBtn.addEventListener("click", () => {
        const jobId = Number(jobApplyBtn.dataset.jobId);
        closeJobModal();
        openChat(jobId);
    });

    // Chatbot open/close
    [openChatbot, cpFab].forEach(btn => btn.addEventListener("click", openChat));
    closeChatbot.addEventListener("click", closeChat);
    chatbotModal.addEventListener("click", (e) => { if (e.target === chatbotModal) closeChat(); });

    // Chat send
    chatSend.addEventListener("click", handleSend);
    chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSend(); });

    // File upload panel
    resumeInput.addEventListener("change", () => { if (resumeInput.files[0]) setFile(resumeInput.files[0]); });
    fileRemove.addEventListener("click", clearFile);

    // Drag & drop
    fileDropZone.addEventListener("dragover", (e) => { e.preventDefault(); fileDropZone.classList.add("drag-over"); });
    fileDropZone.addEventListener("dragleave", () => fileDropZone.classList.remove("drag-over"));
    fileDropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        fileDropZone.classList.remove("drag-over");
        if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
    });

    fileSubmitBtn.addEventListener("click", () => {
        if (!state.resumeFile) return;
        addMsg(`📎 ${state.resumeFile.name}`, "user");
        filePanel.style.display = "none";
        chatInputArea.style.display = "none";
        state.chatData.resume = state.resumeFile.name;
        state.chatStep++;
        setTimeout(() => askStep(state.chatStep), 400);
    });

    // HR Login
    hrLoginBtn.addEventListener("click", () => { hrModal.classList.add("open"); document.body.style.overflow = "hidden"; });
    hrClose.addEventListener("click", () => { hrModal.classList.remove("open"); document.body.style.overflow = ""; });
    hrModal.addEventListener("click", (e) => { if (e.target === hrModal) { hrModal.classList.remove("open"); document.body.style.overflow = ""; } });
    hrForm.addEventListener("submit", validateHrForm);

    // Password toggle
    pwToggle.addEventListener("click", () => {
        hrPassword.type = hrPassword.type === "password" ? "text" : "password";
        pwToggle.textContent = hrPassword.type === "password" ? "👁" : "🙈";
    });

    // Keyboard trap closing
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeChat(); closeJobModal();
            hrModal.classList.remove("open");
            closeSidebar();
            document.body.style.overflow = "";
        }
    });

    /* ── INIT ──────────────────────────────────────────────── */
    function init() {
        initBadges();
        renderJobs();

        // Subtle stat counter animation
        if (window.gsap) {
            gsap.registerPlugin(ScrollTrigger);
            gsap.from(".cp-stat", { opacity: 0, y: 20, stagger: 0.1, duration: 0.6, ease: "power3.out", delay: 0.3 });
            gsap.from(".cp-page-header", { opacity: 0, y: -16, duration: 0.6, ease: "power3.out", delay: 0.1 });
        }
    }

    // Run on load + re-run after delay (ensures localStorage is ready and GSAP scripts have loaded)
    init();
    setTimeout(init, 500);

    // DEBUG PANEL INJECTION
    (function injectDebug() {
        const debugDiv = document.createElement('div');
        debugDiv.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:9999;background:rgba(0,0,0,0.8);color:white;padding:10px;border-radius:8px;font-size:10px;max-width:300px;pointer-events:none;display:none;';
        debugDiv.id = 'cpDebugPanel';
        document.body.appendChild(debugDiv);
        
        window.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'D') {
                debugDiv.style.display = debugDiv.style.display === 'none' ? 'block' : 'none';
            }
        });

        setInterval(() => {
            const jobs = getAllActiveJobs();
            debugDiv.innerHTML = `
                <b>DEBUG PANEL (Ctrl+Shift+D)</b><br>
                Active City: ${state.activeCity}<br>
                Total Jobs: ${jobs.length}<br>
                Cities: ${[...new Set(jobs.map(j => j.city))].join(', ')}<br>
                Storage Keys: ${Object.keys(localStorage).join(', ')}
            `;
        }, 1000);
    })();

    // Live-sync: re-render when HR publishes a new job from dashboard
    window.addEventListener("storage", (e) => {
        if (e.key === "hr_custom_jobs") { initBadges(); renderJobs(); }
    });
    window.addEventListener("hr_jobs_updated", () => { initBadges(); renderJobs(); });

})();


/* ============================================================
   APPLY MANUALLY MODULE
   Prefix: am | Self-contained, no global pollution
   ============================================================ */
(function () {
    "use strict";

    /* ── JOB DATA (mirror — kept in sync with main module) ── */
    const AM_JOBS = [];
    
    function getAMActiveJobs() {
        let customJobs = [];
        try {
            const stored = JSON.parse(localStorage.getItem("hr_custom_jobs")) || [];
            customJobs = stored.filter(j => j.live !== false);
            customJobs.forEach(j => { if (!j.city) j.city = "bangalore"; });
        } catch { customJobs = []; }
        return customJobs;
    }

    /* ── DOM REFS ─────────────────────────────────────────── */
    const $ = (id) => document.getElementById(id);

    const applyOverlay    = $("applyOverlay");
    const applyModal      = $("applyModal");
    const applyClose      = $("applyClose");
    const applyJobTitle   = $("applyJobTitle");
    const applyJobIcon    = $("applyJobIcon");
    const applyToast      = $("applyToast");
    const autofillBadge   = $("autofillBadge");

    // Form
    const applyForm       = $("applyForm");
    const afFirstName     = $("afFirstName");
    const afLastName      = $("afLastName");
    const afEmail         = $("afEmail");
    const afPhone         = $("afPhone");
    const afCountryCode   = $("afCountryCode");
    const afPosition      = $("afPosition");
    const afExperience    = $("afExperience");
    const afLinkedin      = $("afLinkedin");
    const afPortfolio     = $("afPortfolio");
    const afAbout         = $("afAbout");
    const afConsent       = $("afConsent");
    const afSubmit        = $("afSubmit");
    const afSubmitText    = $("afSubmitText");
    const afLoader        = $("afLoader");
    const afWordCount     = $("afWordCount");
    const afWordCountWrap = afWordCount ? afWordCount.parentElement : null;

    // File
    const afDropZone      = $("afDropZone");
    const afResumeInput   = $("afResumeInput");
    const afFilePreview   = $("afFilePreview");
    const afFileName      = $("afFileName");
    const afFileRemove    = $("afFileRemove");
    const afFileErr       = $("afFileErr");

    // Trigger button on the job detail modal
    const jobApplyManualBtn = $("jobApplyManualBtn");
    // Original AI apply button (we keep it, this is in addition)
    const jobApplyBtn       = $("jobApplyBtn");

    /* ── STATE ────────────────────────────────────────────── */
    let amResumeFile    = null;
    let amPreJobId      = null;   // pre-selected job id

    /* ── CONSTANTS ────────────────────────────────────────── */
    const AF_ALLOWED_EXTS  = [".pdf", ".doc", ".docx"];
    const AF_ALLOWED_TYPES = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    const AF_MAX_MB        = 5;
    const MAX_WORDS        = 350;
    const NEAR_LIMIT       = 280;

    /* ── POPULATE POSITION DROPDOWN ───────────────────────── */
    function populatePositions(preSelectId) {
        afPosition.innerHTML = `<option value="">— Select a role —</option>`;
        getAMActiveJobs().forEach(j => {
            const opt = document.createElement("option");
            opt.value = j.id;
            opt.textContent = `${j.icon || "💻"} ${j.title} (${j.city.charAt(0).toUpperCase() + j.city.slice(1)})`;
            afPosition.appendChild(opt);
        });
        if (preSelectId) afPosition.value = preSelectId;
    }

    /* ── OPEN / CLOSE ─────────────────────────────────────── */
    function openApplyModal(jobId) {
        amPreJobId = jobId || null;
        const job  = getAMActiveJobs().find(j => j.id === jobId);

        // Set header
        applyJobIcon.textContent = job ? (job.icon || "💼") : "💼";
        applyJobTitle.textContent = job ? `${job.title} · ${job.department}` : "Open Application";

        populatePositions(jobId);
        resetForm();

        applyOverlay.classList.add("open");
        document.body.style.overflow = "hidden";

        // Focus first interactive field after render
        setTimeout(() => afResumeInput && afDropZone.focus?.(), 300);
    }

    function closeApplyModal() {
        applyOverlay.classList.remove("open");
        document.body.style.overflow = "";
        resetForm();
    }

    function resetForm() {
        applyForm && applyForm.reset();
        amResumeFile = null;

        // Reset file UI
        if (afFilePreview) afFilePreview.style.display = "none";
        if (afFileErr)     { afFileErr.textContent = ""; }
        if (autofillBadge) autofillBadge.style.display = "none";

        // Reset word count
        updateWordCount("");

        // Clear all error / valid states
        document.querySelectorAll(".cp-af-input").forEach(el => {
            el.classList.remove("invalid", "valid");
        });
        document.querySelectorAll(".cp-af-err").forEach(el => el.textContent = "");

        // Reset submit button
        setSubmitting(false);
    }

    /* ── FILE VALIDATION ──────────────────────────────────── */
    function validateResumeFile(file) {
        const ext = "." + file.name.split(".").pop().toLowerCase();
        const typeOk = AF_ALLOWED_EXTS.includes(ext) || AF_ALLOWED_TYPES.includes(file.type);
        if (!typeOk) return "Only PDF, DOC, and DOCX files are allowed.";
        if (file.size > AF_MAX_MB * 1024 * 1024)
            return `File too large. Max ${AF_MAX_MB} MB (yours: ${(file.size / 1024 / 1024).toFixed(1)} MB).`;
        return null;
    }

    /* ── SMART AUTO-FILL FROM FILENAME ────────────────────── */
    /*
      Strategy: parse the resume filename to extract likely name parts and
      possibly an email-like pattern. Works on common conventions:
        "John_Doe_Resume.pdf"  → First: John  Last: Doe
        "JohnDoe-CV.pdf"       → First: John  Last: Doe  (CamelCase split)
        "john.doe@gmail.com-resume.pdf" → First: john  Last: doe  Email: john.doe@gmail.com
    */
    function autoFillFromFilename(filename) {
        // Strip extension
        let base = filename.replace(/\.[^/.]+$/, "");

        let filledAny = false;

        // 1. Try to extract email if present in filename
        const emailMatch = base.match(/([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/);
        if (emailMatch && !afEmail.value.trim()) {
            afEmail.value = emailMatch[1];
            setFieldValid(afEmail);
            filledAny = true;
            base = base.replace(emailMatch[1], " ");
        }

        // 2. Clean separators — replace _, -, . with spaces; split CamelCase
        let cleaned = base
            .replace(/[_\-\.]+/g, " ")
            // Insert space before uppercase letters that follow lowercase (CamelCase)
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .toLowerCase()
            .trim();

        // 3. Remove common resume keywords
        const stopWords = ["resume", "cv", "curriculum", "vitae", "portfolio", "application", "2024", "2025", "2026", "final", "updated", "new"];
        const parts = cleaned
            .split(/\s+/)
            .map(p => p.trim())
            .filter(p => p.length > 0 && !stopWords.includes(p));

        // 4. Fill first / last name if fields are empty
        if (parts.length >= 1 && !afFirstName.value.trim()) {
            afFirstName.value = capitalize(parts[0]);
            setFieldValid(afFirstName);
            filledAny = true;
        }
        if (parts.length >= 2 && !afLastName.value.trim()) {
            afLastName.value = capitalize(parts[1]);
            setFieldValid(afLastName);
            filledAny = true;
        }

        // 5. Show autofill badge if anything was filled
        if (filledAny && autofillBadge) {
            autofillBadge.style.display = "inline-flex";
        }
    }

    function capitalize(str) {
        if (!str) return "";
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    /* ── SMART RESUME PARSER (CONTENT-BASED) ────────────────── */
    const SmartResumeParser = {
        async parse(file) {
            const ext = "." + file.name.split(".").pop().toLowerCase();
            let text = "";

            try {
                if (ext === ".pdf") {
                    text = await this.parsePDF(file);
                } else if (ext === ".docx") {
                    text = await this.parseDOCX(file);
                } else {
                    return null; // Fallback to filename parsing
                }
                return this.extractInfo(text);
            } catch (err) {
                console.warn("Smart parse failed, falling back to filename:", err);
                return null;
            }
        },

        async parsePDF(file) {
            if (!window.pdfjsLib) return "";
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = "";
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                fullText += content.items.map(item => item.str).join(" ") + "\n";
            }
            return fullText;
        },

        async parseDOCX(file) {
            if (!window.mammoth) return "";
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            return result.value || "";
        },

        extractInfo(text) {
            const info = { 
                email: null, 
                phone: null, 
                firstName: null, 
                lastName: null,
                linkedin: null,
                github: null
            };
            if (!text) return info;

            // 1. Email Regex (Improved)
            const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            if (emailMatch) info.email = emailMatch[0];

            // 2. Phone Regex (Basic international + local)
            const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{4,9}/);
            if (phoneMatch) info.phone = phoneMatch[0].trim();

            // 3. LinkedIn Regex
            const liMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+\/?/i);
            if (liMatch) info.linkedin = liMatch[0];

            // 4. GitHub Regex
            const ghMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+\/?/i);
            if (ghMatch) info.github = ghMatch[0];

            // 5. Name Heuristics (First non-empty line with 2+ words, no digits, no common labels)
            const stopWords = ["resume", "cv", "curriculum vitae", "profile", "summary", "contact"];
            const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 2);
            for (let line of lines) {
                const lower = line.toLowerCase();
                // Skip if it's a known label, contains email-like char, or has digits
                if (stopWords.some(sw => lower === sw) || lower.includes("@") || /\d/.test(line)) continue;
                
                // Remove prefixes like "Name:" or "Full Name:"
                let namePart = line.replace(/^(name|full\s+name):\s*/i, "");
                const words = namePart.split(/\s+/).filter(w => w.length > 1);
                
                if (words.length >= 2) {
                    info.firstName = words[0];
                    info.lastName = words[words.length - 1];
                    break;
                }
            }

            return info;
        }
    };

    /* ── SET FILE ─────────────────────────────────────────── */
    async function setResumeFile(file) {
        const err = validateResumeFile(file);
        if (err) {
            afFileErr.textContent = err;
            afFilePreview.style.display = "none";
            amResumeFile = null;
            return;
        }
        afFileErr.textContent = "";
        amResumeFile = file;
        afFileName.textContent = file.name;
        afFilePreview.style.display = "flex";

        // Show parsing status
        if (autofillBadge) {
            autofillBadge.innerHTML = `<span style="display:flex;align-items:center;gap:4px">
                <svg class="cp-spin" style="width:12px;height:12px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" stroke-linecap="round"/></svg>
                Parsing...</span>`;
            autofillBadge.style.display = "inline-flex";
        }

        // 1. Try smart parsing (content)
        const info = await SmartResumeParser.parse(file);
        let filledAny = false;

        if (info && (info.email || info.firstName || info.linkedin || info.github)) {
            if (info.email && !afEmail.value.trim()) {
                afEmail.value = info.email;
                setFieldValid(afEmail);
                filledAny = true;
            }
            if (info.phone && !afPhone.value.trim()) {
                afPhone.value = info.phone;
                setFieldValid(afPhone);
                filledAny = true;
            }
            if (info.firstName && !afFirstName.value.trim()) {
                afFirstName.value = capitalize(info.firstName);
                setFieldValid(afFirstName);
                filledAny = true;
            }
            if (info.lastName && !afLastName.value.trim()) {
                afLastName.value = capitalize(info.lastName);
                setFieldValid(afLastName);
                filledAny = true;
            }
            if (info.linkedin && !afLinkedin.value.trim()) {
                afLinkedin.value = info.linkedin;
                setFieldValid(afLinkedin);
                filledAny = true;
            }
            if (info.github && !afPortfolio.value.trim()) {
                afPortfolio.value = info.github;
                setFieldValid(afPortfolio);
                filledAny = true;
            }
        } else {
            // Fallback: Fill from filename
            autoFillFromFilename(file.name);
            filledAny = autofillBadge && autofillBadge.style.display !== "none";
        }

        // Update badge
        if (autofillBadge) {
            if (filledAny) {
                autofillBadge.innerHTML = "✨ Auto-filled";
                autofillBadge.style.display = "inline-flex";
            } else {
                autofillBadge.style.display = "none";
            }
        }
    }


    function clearResumeFile() {
        amResumeFile = null;
        afResumeInput.value = "";
        afFilePreview.style.display = "none";
        afFileErr.textContent = "";
        autofillBadge.style.display = "none";
        // Remove valid classes from auto-filled fields
        [afFirstName, afLastName, afEmail, afPhone, afLinkedin, afPortfolio].forEach(el => {
            el.classList.remove("valid", "invalid");
        });
    }

    /* ── WORD COUNT ───────────────────────────────────────── */
    function countWords(text) {
        return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
    }

    function updateWordCount(text) {
        const count = countWords(text);
        const countEl = $("afWordCount");
        if (!countEl) return count;

        countEl.textContent = count;
        const wrap = countEl.parentElement;
        wrap.classList.remove("over-limit", "near-limit");

        if (count > MAX_WORDS) {
            wrap.classList.add("over-limit");
        } else if (count >= NEAR_LIMIT) {
            wrap.classList.add("near-limit");
        }
        return count;
    }

    /* ── FIELD VALIDATION HELPERS ─────────────────────────── */
    function setFieldValid(el) {
        el.classList.remove("invalid");
        el.classList.add("valid");
    }

    function setFieldInvalid(el) {
        el.classList.remove("valid");
        el.classList.add("invalid");
    }

    function clearFieldState(el) {
        el.classList.remove("valid", "invalid");
    }

    function showErr(errEl, msg) {
        errEl.textContent = msg || "";
    }

    /* ── INLINE VALIDATION PER FIELD (on blur) ────────────── */
    function validateFirstName() {
        const v = afFirstName.value.trim();
        if (!v) { setFieldInvalid(afFirstName); showErr($("afFirstNameErr"), "First name is required."); return false; }
        if (!/^[a-zA-Z\s''À-ÿ-]{2,50}$/.test(v)) { setFieldInvalid(afFirstName); showErr($("afFirstNameErr"), "Use letters only, 2–50 characters."); return false; }
        setFieldValid(afFirstName); showErr($("afFirstNameErr"), ""); return true;
    }

    function validateLastName() {
        const v = afLastName.value.trim();
        if (!v) { setFieldInvalid(afLastName); showErr($("afLastNameErr"), "Last name is required."); return false; }
        if (!/^[a-zA-Z\s''À-ÿ-]{2,50}$/.test(v)) { setFieldInvalid(afLastName); showErr($("afLastNameErr"), "Use letters only, 2–50 characters."); return false; }
        setFieldValid(afLastName); showErr($("afLastNameErr"), ""); return true;
    }

    function validateEmail() {
        const v = afEmail.value.trim();
        if (!v) { setFieldInvalid(afEmail); showErr($("afEmailErr"), "Email address is required."); return false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { setFieldInvalid(afEmail); showErr($("afEmailErr"), "Enter a valid email, e.g. name@domain.com."); return false; }
        setFieldValid(afEmail); showErr($("afEmailErr"), ""); return true;
    }

    function validatePhone() {
        const raw = afPhone.value.trim();
        // Phone is optional — only validate if filled
        if (!raw) { clearFieldState(afPhone); showErr($("afPhoneErr"), ""); return true; }
        // Remove spaces, dashes, parens, dots
        const clean = raw.replace(/[\s\-().+]/g, "");
        if (!/^\d{5,15}$/.test(clean)) {
            setFieldInvalid(afPhone);
            showErr($("afPhoneErr"), "Enter a valid phone number (5–15 digits).");
            return false;
        }
        setFieldValid(afPhone); showErr($("afPhoneErr"), ""); return true;
    }

    function validatePosition() {
        if (!afPosition.value) { afPosition.classList.add("invalid"); showErr($("afPositionErr"), "Please select a position."); return false; }
        afPosition.classList.remove("invalid"); afPosition.classList.add("valid"); showErr($("afPositionErr"), ""); return true;
    }

    function validateExperience() {
        if (!afExperience.value) { afExperience.classList.add("invalid"); showErr($("afExperienceErr"), "Please select your experience level."); return false; }
        afExperience.classList.remove("invalid"); afExperience.classList.add("valid"); showErr($("afExperienceErr"), ""); return true;
    }

    function validateLinkedin() {
        const v = afLinkedin.value.trim();
        if (!v) { clearFieldState(afLinkedin); showErr($("afLinkedinErr"), ""); return true; }
        try { const u = new URL(v); if (!u.hostname.includes("linkedin")) throw new Error(); }
        catch { setFieldInvalid(afLinkedin); showErr($("afLinkedinErr"), "Enter a valid LinkedIn URL."); return false; }
        setFieldValid(afLinkedin); showErr($("afLinkedinErr"), ""); return true;
    }

    function validatePortfolio() {
        const v = afPortfolio.value.trim();
        if (!v) { clearFieldState(afPortfolio); showErr($("afPortfolioErr"), ""); return true; }
        try { new URL(v); }
        catch { setFieldInvalid(afPortfolio); showErr($("afPortfolioErr"), "Enter a valid URL (include https://)."); return false; }
        setFieldValid(afPortfolio); showErr($("afPortfolioErr"), ""); return true;
    }

    function validateAbout() {
        const v = afAbout.value.trim();
        if (!v) { setFieldInvalid(afAbout); showErr($("afAboutErr"), "Please tell us about yourself."); return false; }
        const wc = countWords(v);
        if (wc < 10) { setFieldInvalid(afAbout); showErr($("afAboutErr"), "Please write at least 10 words."); return false; }
        if (wc > MAX_WORDS) { setFieldInvalid(afAbout); showErr($("afAboutErr"), `Exceeds ${MAX_WORDS}-word limit. Currently ${wc} words.`); return false; }
        setFieldValid(afAbout); showErr($("afAboutErr"), ""); return true;
    }

    function validateConsent() {
        if (!afConsent.checked) { showErr($("afConsentErr"), "You must agree to the privacy policy to continue."); return false; }
        showErr($("afConsentErr"), ""); return true;
    }

    function validateAll() {
        const results = [
            validateFirstName(),
            validateLastName(),
            validateEmail(),
            validatePhone(),
            validatePosition(),
            validateExperience(),
            validateLinkedin(),
            validatePortfolio(),
            validateAbout(),
            validateConsent()
        ];
        return results.every(Boolean);
    }

    /* ── SUBMIT STATE ─────────────────────────────────────── */
    function setSubmitting(loading) {
        afSubmit.disabled = loading;
        afSubmitText.style.display = loading ? "none" : "inline";
        afLoader.style.display = loading ? "inline-block" : "none";
    }

    /* ── SHOW TOAST ───────────────────────────────────────── */
    function showSuccessToast() {
        applyToast.style.display = "flex";
        // Remove then re-add to restart animation
        applyToast.style.animation = "none";
        requestAnimationFrame(() => {
            applyToast.style.animation = "";
        });
        setTimeout(() => {
            applyToast.style.opacity = "0";
            applyToast.style.transition = "opacity 0.5s ease";
            setTimeout(() => {
                applyToast.style.display = "none";
                applyToast.style.opacity = "";
                applyToast.style.transition = "";
            }, 500);
        }, 4500);
    }

    /* ── FORM SUBMIT ──────────────────────────────────────── */
    function handleApplySubmit(e) {
        e.preventDefault();

        if (!validateAll()) {
            // Scroll to first invalid field
            const firstErr = applyModal.querySelector(".cp-af-input.invalid, .cp-af-checkbox.invalid");
            if (firstErr) firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        setSubmitting(true);

        // Simulate async submission (replace with real API call)
        setTimeout(() => {
            setSubmitting(false);
            closeApplyModal();
            showSuccessToast();
        }, 1800);
    }

    /* ── WIRE EVENTS ──────────────────────────────────────── */

    // "Apply Manually" button on job detail modal
    if (jobApplyManualBtn) {
        jobApplyManualBtn.addEventListener("click", () => {
            const jobId = Number($("jobApplyBtn")?.dataset.jobId || 0);
            // Close job detail modal first
            const jobModal = document.getElementById("jobModal");
            if (jobModal) {
                jobModal.classList.remove("open");
                document.body.style.overflow = "";
            }
            openApplyModal(jobId || null);
        });
    }

    // Close modal
    if (applyClose) applyClose.addEventListener("click", closeApplyModal);
    if (applyOverlay) {
        applyOverlay.addEventListener("click", (e) => {
            if (e.target === applyOverlay) closeApplyModal();
        });
    }

    // ESC key (supplement existing handler)
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && applyOverlay.classList.contains("open")) closeApplyModal();
    });

    // File input change
    if (afResumeInput) {
        afResumeInput.addEventListener("change", () => {
            if (afResumeInput.files[0]) setResumeFile(afResumeInput.files[0]);
        });
    }

    // Click on upload zone (not on the label itself — label already handles it)
    if (afDropZone) {
        afDropZone.addEventListener("click", (e) => {
            if (e.target.tagName !== "LABEL" && e.target.tagName !== "INPUT") {
                afResumeInput.click();
            }
        });

        // Drag & Drop
        afDropZone.addEventListener("dragover", (e) => {
            e.preventDefault();
            afDropZone.classList.add("drag-over");
        });
        afDropZone.addEventListener("dragleave", () => afDropZone.classList.remove("drag-over"));
        afDropZone.addEventListener("drop", (e) => {
            e.preventDefault();
            afDropZone.classList.remove("drag-over");
            if (e.dataTransfer.files[0]) setResumeFile(e.dataTransfer.files[0]);
        });
    }

    // Remove file
    if (afFileRemove) afFileRemove.addEventListener("click", clearResumeFile);

    // Word count live update
    if (afAbout) {
        afAbout.addEventListener("input", () => {
            const wc = updateWordCount(afAbout.value);
            // Hard-stop at word limit: trim extra words
            if (wc > MAX_WORDS) {
                const words = afAbout.value.trim().split(/\s+/).slice(0, MAX_WORDS);
                // Only trim if user is still typing (not pasting then editing back)
                // Preserve trailing space/punctuation style
                afAbout.value = words.join(" ");
                updateWordCount(afAbout.value);
                showErr($("afAboutErr"), `Word limit reached (${MAX_WORDS} words max).`);
            } else {
                showErr($("afAboutErr"), "");
            }
        });
        afAbout.addEventListener("blur", validateAbout);
    }

    // Real-time / blur validation for each field
    if (afFirstName)   { afFirstName.addEventListener("blur",  validateFirstName);  afFirstName.addEventListener("input",  () => { if (afFirstName.classList.contains("invalid"))  validateFirstName(); }); }
    if (afLastName)    { afLastName.addEventListener("blur",   validateLastName);   afLastName.addEventListener("input",   () => { if (afLastName.classList.contains("invalid"))   validateLastName(); }); }
    if (afEmail)       { afEmail.addEventListener("blur",      validateEmail);       afEmail.addEventListener("input",     () => { if (afEmail.classList.contains("invalid"))       validateEmail(); }); }
    if (afPhone)       { afPhone.addEventListener("blur",      validatePhone);       afPhone.addEventListener("input",     () => { if (afPhone.classList.contains("invalid"))       validatePhone(); }); }
    if (afPosition)    { afPosition.addEventListener("change", validatePosition); }
    if (afExperience)  { afExperience.addEventListener("change", validateExperience); }
    if (afLinkedin)    { afLinkedin.addEventListener("blur",   validateLinkedin);   afLinkedin.addEventListener("input",   () => { if (afLinkedin.classList.contains("invalid"))   validateLinkedin(); }); }
    if (afPortfolio)   { afPortfolio.addEventListener("blur",  validatePortfolio);  afPortfolio.addEventListener("input",  () => { if (afPortfolio.classList.contains("invalid"))  validatePortfolio(); }); }
    if (afConsent)     { afConsent.addEventListener("change",  validateConsent); }

    // Form submit
    if (applyForm) applyForm.addEventListener("submit", handleApplySubmit);

    /* ── Also wire the "Apply Manually" action on every job card ──
       Job cards open the job detail modal, which always shows both Apply buttons.
       The user asked that EVERY job card click always makes "Apply Manually" visible.
       We re-render job cards to also add a direct "Apply Manually" quick-action, 
       but job cards already open the job detail modal where the button lives.
       Nothing extra to do — job modal always shows both buttons. */

})();

