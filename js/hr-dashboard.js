/* ============================================================
   HR DASHBOARD — JavaScript
   Prefix: hr | Persists jobs in localStorage → career portal syncs
   ============================================================ */
"use strict";

/* ── STORAGE KEY (shared with career portal) ───────────────── */
const HR_JOBS_KEY = "hr_custom_jobs";  // read by career.js too
const HR_AUTH_KEY = "hr_authed";

/* ── DOM HELPERS ────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

/* ── NAV ELEMENTS ───────────────────────────────────────────── */
const navJobs     = $("navJobs");
const navCreate   = $("navCreate");
const navProfiles = $("navProfiles");
const viewJobs    = $("viewJobs");
const viewProfiles= $("viewProfiles");
const hrLogout    = $("hrLogout");
const sbJobCount  = $("sbJobCount");

/* ── JOB LIST / STATS ───────────────────────────────────────── */
const hrJobList   = $("hrJobList");
const hrEmpty     = $("hrEmpty");
const statTotal   = $("statTotal");
const statHot     = $("statHot");
const statLive    = $("statLive");

/* ── CREATE / EDIT MODAL ────────────────────────────────────── */
const jobModalOverlay = $("jobModalOverlay");
const jobModalClose   = $("jobModalClose");
const jmTitle         = $("jmTitle");
const jmIcon          = $("jmIcon");
const jmSave          = $("jmSave");
const jmSaveText      = $("jmSaveText");
const jmCancel        = $("jmCancel");
const jobPostForm     = $("jobPostForm");

const jfTitle   = $("jfTitle");
const jfDept    = $("jfDept");
const jfCity    = $("jfCity");
const jfType    = $("jfType");
const jfIconEl  = $("jfIcon");
const jfIconGrid= $("jfIconGrid");
const jfHot     = $("jfHot");
const hotLabel  = $("hotLabel");
const jfTags    = $("jfTags");
const jfDesc    = $("jfDesc");
const jfResp    = $("jfResp");
const jfReqts   = $("jfReqts");
const jfLive    = $("jfLive");

/* ── DELETE MODAL ───────────────────────────────────────────── */
const deleteOverlay    = $("deleteOverlay");
const deleteCancelBtn  = $("deleteCancelBtn");
const deleteConfirmBtn = $("deleteConfirmBtn");

/* ── SHARE MODAL ────────────────────────────────────────────── */
const shareOverlay   = $("shareOverlay");
const shareModalClose= $("shareModalClose");
const shareJobName   = $("shareJobName");
const shareLI        = $("shareLI");
const shareX         = $("shareX");
const shareFB        = $("shareFB");
const shareWA        = $("shareWA");
const shareLinkInput = $("shareLinkInput");
const shareCopyBtn   = $("shareCopyBtn");
const shareCopied    = $("shareCopied");

/* ── MISC ───────────────────────────────────────────────────── */
const hrToast         = $("hrToast");
const openCreateModal = $("openCreateModal");
const emptyCreateBtn  = $("emptyCreateBtn");

/* ── STATE ──────────────────────────────────────────────────── */
let editingJobId  = null;  // null = create mode, number = edit mode
let deletingJobId = null;
let sharingJobId  = null;

/* ══════════════════════════════════════════
   JOB DATA — localStorage persistence
══════════════════════════════════════════ */
function loadJobs() {
    try {
        return JSON.parse(localStorage.getItem(HR_JOBS_KEY)) || [];
    } catch { return []; }
}

function saveJobs(jobs) {
    localStorage.setItem(HR_JOBS_KEY, JSON.stringify(jobs));
    // Dispatch event so career portal can react if open in same tab
    window.dispatchEvent(new CustomEvent("hr_jobs_updated"));
}

function nextId(jobs) {
    // Use IDs starting at 1000 so they don't collide with built-in IDs 1-8
    const max = jobs.reduce((m, j) => Math.max(m, j.id), 999);
    return max + 1;
}

/* ══════════════════════════════════════════
   RENDER
══════════════════════════════════════════ */
function renderDashboard() {
    const jobs = loadJobs();

    // Stats
    statTotal.textContent = jobs.length;
    statHot.textContent   = jobs.filter(j => j.hot).length;
    statLive.textContent  = jobs.filter(j => j.live).length;
    sbJobCount.textContent = jobs.length;

    // List
    if (!jobs.length) {
        hrJobList.innerHTML = "";
        hrEmpty.style.display = "block";
        return;
    }

    hrEmpty.style.display = "none";
    hrJobList.innerHTML = jobs.map(job => buildJobCard(job)).join("");

    // Wire action buttons
    hrJobList.querySelectorAll(".hr-action-btn--share").forEach(btn => {
        btn.addEventListener("click", () => openShareModal(Number(btn.dataset.id)));
    });
    hrJobList.querySelectorAll(".hr-action-btn--edit").forEach(btn => {
        btn.addEventListener("click", () => openEditModal(Number(btn.dataset.id)));
    });
    hrJobList.querySelectorAll(".hr-action-btn--delete").forEach(btn => {
        btn.addEventListener("click", () => openDeleteModal(Number(btn.dataset.id)));
    });
}

function buildJobCard(job) {
    const cityLabel = job.city ? (job.city.charAt(0).toUpperCase() + job.city.slice(1)) : "";
    const tagsHtml  = (job.tags || []).slice(0, 3).map(t => `<span class="hr-job-tag">${t}</span>`).join("");
    const badgeHtml = job.hot ? `<span class="hr-job-badge hr-job-badge--hot">🔥 Hot</span>` : (job.live ? `<span class="hr-job-badge hr-job-badge--live">✅ Live</span>` : `<span class="hr-job-badge">Draft</span>`);

    return `
        <div class="hr-job-card" data-id="${job.id}">
            <div class="hr-job-card-top">
                <div class="hr-job-card-icon">${job.icon || "💼"}</div>
                ${badgeHtml}
            </div>
            <h3 class="hr-job-title">${esc(job.title)}</h3>
            <p class="hr-job-dept">${esc(job.department)} · 📍 ${esc(cityLabel)}</p>
            <div class="hr-job-tags">
                ${tagsHtml}
            </div>
            <div class="hr-job-footer">
                <div class="hr-job-actions">
                    <button class="hr-action-btn hr-action-btn--share" data-id="${job.id}" title="Share on social media">
                        <svg viewBox="0 0 20 20" fill="none"><circle cx="15" cy="5" r="2" stroke="currentColor" stroke-width="1.5"/><circle cx="5" cy="10" r="2" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="15" r="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 9l6-3M7 11l6 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                    </button>
                    <button class="hr-action-btn hr-action-btn--edit" data-id="${job.id}" title="Edit">
                        <svg viewBox="0 0 20 20" fill="none"><path d="M14.5 3.5l2 2L7 15H5v-2L14.5 3.5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
                    </button>
                    <button class="hr-action-btn hr-action-btn--delete" data-id="${job.id}" title="Delete">
                        <svg viewBox="0 0 20 20" fill="none"><path d="M4 6h12M8 6V4h4v2M7 9v6M13 9v6M5 6l.75 10.5a1 1 0 001 .9h6.5a1 1 0 001-.9L15 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </button>
                </div>
            </div>
        </div>
    `;
}

/* ── HTML escape helper ─────────────────────────────────────── */
function esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ══════════════════════════════════════════
   VIEW SWITCHING
══════════════════════════════════════════ */
function switchView(view) {
    [navJobs, navCreate, navProfiles].forEach(btn => btn.classList.remove("hr-sb-item--active"));
    viewJobs.style.display     = "none";
    viewProfiles.style.display = "none";

    if (view === "jobs") {
        navJobs.classList.add("hr-sb-item--active");
        viewJobs.style.display = "block";
        renderDashboard();
    } else if (view === "create") {
        navJobs.classList.add("hr-sb-item--active");
        viewJobs.style.display = "block";
        renderDashboard();
        openCreateModalFn();
    } else if (view === "profiles") {
        navProfiles.classList.add("hr-sb-item--active");
        viewProfiles.style.display = "block";
    }
}

/* ══════════════════════════════════════════
   CREATE / EDIT MODAL
══════════════════════════════════════════ */
function openCreateModalFn() {
    editingJobId = null;
    jmTitle.textContent = "Create Job Post";
    jmIcon.textContent  = "✏️";
    jmSaveText.textContent = "Publish Job";
    resetJobForm();
    jobModalOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function openEditModal(id) {
    const job = loadJobs().find(j => j.id === id);
    if (!job) return;

    editingJobId = id;
    jmTitle.textContent = "Edit Job Post";
    jmIcon.textContent  = "✏️";
    jmSaveText.textContent = "Save Changes";

    resetJobForm();
    fillJobForm(job);
    jobModalOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeJobModal() {
    jobModalOverlay.classList.remove("open");
    document.body.style.overflow = "";
    editingJobId = null;
    resetJobForm();
}

function resetJobForm() {
    jobPostForm.reset();
    jfIconEl.value = "";
    jfIconGrid.querySelectorAll(".hr-icon-btn").forEach(b => b.classList.remove("selected"));
    hotLabel.textContent = "Off";
    document.querySelectorAll(".hr-fe").forEach(el => el.textContent = "");
    document.querySelectorAll(".hr-fi").forEach(el => el.classList.remove("invalid"));
    jfLive.checked = true;
}

function fillJobForm(job) {
    jfTitle.value = job.title   || "";
    jfDept.value  = job.department || "";
    jfCity.value  = job.city    || "";
    jfType.value  = job.type    || "";
    jfIconEl.value= job.icon    || "";
    jfHot.checked = !!job.hot;
    hotLabel.textContent = job.hot ? "On 🔥" : "Off";
    jfTags.value  = (job.tags   || []).join(", ");
    jfDesc.value  = job.description || "";
    jfResp.value  = (job.responsibilities || []).join("\n");
    jfReqts.value = (job.requirements     || []).join("\n");
    jfLive.checked= job.live !== false;

    // Select icon button
    if (job.icon) {
        const iconBtn = jfIconGrid.querySelector(`[data-icon="${job.icon}"]`);
        if (iconBtn) iconBtn.classList.add("selected");
    }
}

/* ── Form validation ─────────────────────────────────────────── */
function validateJobForm() {
    let valid = true;
    const checks = [
        [jfTitle,  $("jfTitleErr"),  jfTitle.value.trim().length >= 2,  "Job title is required (min 2 chars)."],
        [jfDept,   $("jfDeptErr"),   !!jfDept.value,                    "Please select a department."],
        [jfCity,   $("jfCityErr"),   !!jfCity.value,                    "Please select a location."],
        [jfType,   $("jfTypeErr"),   !!jfType.value,                    "Please select a job type."],
        [null,     $("jfIconErr"),   !!jfIconEl.value,                  "Please pick a role icon."],
        [jfTags,   $("jfTagsErr"),   jfTags.value.trim().length >= 2,   "Add at least one skill tag."],
        [jfDesc,   $("jfDescErr"),   jfDesc.value.trim().length >= 20,  "Description too short (min 20 chars)."],
        [jfResp,   $("jfRespErr"),   jfResp.value.trim().length >= 5,   "Add at least one responsibility."],
        [jfReqts,  $("jfReqtsErr"),  jfReqts.value.trim().length >= 5,  "Add at least one requirement."],
    ];

    checks.forEach(([input, errEl, ok, msg]) => {
        if (!ok) {
            valid = false;
            errEl.textContent = msg;
            if (input) { input.classList.add("invalid"); }
        } else {
            errEl.textContent = "";
            if (input) { input.classList.remove("invalid"); }
        }
    });
    return valid;
}

function buildJobFromForm() {
    return {
        id:               editingJobId || nextId(loadJobs()),
        title:            jfTitle.value.trim(),
        department:       jfDept.value,
        city:             jfCity.value,
        type:             jfType.value,
        icon:             jfIconEl.value || "💼",
        hot:              jfHot.checked,
        tags:             jfTags.value.split(",").map(t => t.trim()).filter(Boolean),
        description:      jfDesc.value.trim(),
        responsibilities: jfResp.value.split("\n").map(r => r.trim()).filter(Boolean),
        requirements:     jfReqts.value.split("\n").map(r => r.trim()).filter(Boolean),
        live:             jfLive.checked,
        createdAt:        editingJobId
                            ? (loadJobs().find(j => j.id === editingJobId)?.createdAt || Date.now())
                            : Date.now(),
    };
}

function saveJobPost() {
    if (!validateJobForm()) {
        const firstInvalid = jobPostForm.querySelector(".hr-fi.invalid");
        if (firstInvalid) firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
    }

    const jobs = loadJobs();
    const job  = buildJobFromForm();

    if (editingJobId) {
        const idx = jobs.findIndex(j => j.id === editingJobId);
        if (idx !== -1) jobs[idx] = job;
        showToast("✅ Job updated successfully!");
    } else {
        jobs.unshift(job);   // newest first
        showToast("🎉 Job published to Career Portal!");
    }

    saveJobs(jobs);
    closeJobModal();
    renderDashboard();
}

/* ══════════════════════════════════════════
   DELETE MODAL
══════════════════════════════════════════ */
function openDeleteModal(id) {
    deletingJobId = id;
    deleteOverlay.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closeDeleteModal() {
    deleteOverlay.style.display = "none";
    document.body.style.overflow = "";
    deletingJobId = null;
}

function confirmDelete() {
    if (!deletingJobId) return;
    const jobs = loadJobs().filter(j => j.id !== deletingJobId);
    saveJobs(jobs);
    closeDeleteModal();
    renderDashboard();
    showToast("🗑️ Job post deleted.");
}

/* ══════════════════════════════════════════
   SHARE MODAL
══════════════════════════════════════════ */
const CAREER_URL = window.location.origin + window.location.pathname.replace("hr-dashboard.html", "career.html");
const SITE_URL   = window.location.origin + window.location.pathname.replace("hr-dashboard.html", "career.html");

function openShareModal(id) {
    const job = loadJobs().find(j => j.id === id);
    if (!job) return;
    sharingJobId = id;

    const title    = `${job.icon || ""} ${job.title}`;
    const loc      = job.city ? (job.city.charAt(0).toUpperCase() + job.city.slice(1)) : "";
    const shareUrl = SITE_URL;
    const text     = `🚀 We're hiring! ${job.title} — ${job.department} in ${loc}.\n\nApply here: ${shareUrl}`;
    const hashtags = (job.tags || []).slice(0, 3).map(t => t.replace(/\s+/g, "")).join(",");

    shareJobName.textContent = `${title} · ${loc}`;
    shareLinkInput.value     = shareUrl;

    // Build platform URLs
    shareLI.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(`Hiring: ${job.title}`)}&summary=${encodeURIComponent(`Join us as ${job.title}! Apply at ${shareUrl}`)}`;
    shareX.href  = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&hashtags=${encodeURIComponent(hashtags + ",Hiring,Jobs")}`;
    shareFB.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(`We're hiring a ${job.title}!`)}`;
    shareWA.href = `https://wa.me/?text=${encodeURIComponent(text)}`;

    shareCopied.style.display = "none";
    shareOverlay.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closeShareModal() {
    shareOverlay.style.display = "none";
    document.body.style.overflow = "";
    sharingJobId = null;
}

/* ── Copy link ─────────────────────────────────────────────── */
shareCopyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(shareLinkInput.value).then(() => {
        shareCopied.style.display = "block";
        setTimeout(() => { shareCopied.style.display = "none"; }, 2500);
    });
});

/* ══════════════════════════════════════════
   TOAST
══════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg) {
    hrToast.textContent = msg;
    hrToast.style.display = "block";
    hrToast.style.animation = "none";
    requestAnimationFrame(() => { hrToast.style.animation = ""; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        hrToast.style.opacity = "0";
        hrToast.style.transition = "opacity 0.4s ease";
        setTimeout(() => {
            hrToast.style.display = "none";
            hrToast.style.opacity = "";
            hrToast.style.transition = "";
        }, 400);
    }, 3000);
}

/* ══════════════════════════════════════════
   EVENT WIRING
══════════════════════════════════════════ */

// Sidebar nav
navJobs.addEventListener("click",     () => switchView("jobs"));
navCreate.addEventListener("click",   () => switchView("create"));
navProfiles.addEventListener("click", () => switchView("profiles"));

// Coming soon additional sidebar items
document.querySelectorAll(".item-coming-soon").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".hr-view").forEach(el => el.style.display = "none");
        document.querySelectorAll(".hr-sb-item").forEach(el => el.classList.remove("hr-sb-item--active"));
        $("viewProfiles").style.display = "block";
        btn.classList.add("hr-sb-item--active");
    });
});

// Create buttons
openCreateModal.addEventListener("click", openCreateModalFn);
emptyCreateBtn.addEventListener("click",  openCreateModalFn);

// Job modal save/close
jmSave.addEventListener("click",   saveJobPost);
jmCancel.addEventListener("click", closeJobModal);
jobModalClose.addEventListener("click", closeJobModal);
jobModalOverlay.addEventListener("click", (e) => { if (e.target === jobModalOverlay) closeJobModal(); });

// Delete modal
deleteCancelBtn.addEventListener("click",  closeDeleteModal);
deleteConfirmBtn.addEventListener("click", confirmDelete);
deleteOverlay.addEventListener("click", (e) => { if (e.target === deleteOverlay) closeDeleteModal(); });

// Share modal
shareModalClose.addEventListener("click", closeShareModal);
shareOverlay.addEventListener("click", (e) => { if (e.target === shareOverlay) closeShareModal(); });

// Hot toggle label
jfHot.addEventListener("change", () => {
    hotLabel.textContent = jfHot.checked ? "On 🔥" : "Off";
});

// Icon picker
jfIconGrid.querySelectorAll(".hr-icon-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        jfIconGrid.querySelectorAll(".hr-icon-btn").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        jfIconEl.value = btn.dataset.icon;
        $("jfIconErr").textContent = "";
    });
});

// Real-time clear invalid on input
jfTitle.addEventListener("input",  () => { jfTitle.classList.remove("invalid");  $("jfTitleErr").textContent = ""; });
jfTags.addEventListener("input",   () => { jfTags.classList.remove("invalid");   $("jfTagsErr").textContent  = ""; });
jfDesc.addEventListener("input",   () => { jfDesc.classList.remove("invalid");   $("jfDescErr").textContent  = ""; });
jfResp.addEventListener("input",   () => { jfResp.classList.remove("invalid");   $("jfRespErr").textContent  = ""; });
jfReqts.addEventListener("input",  () => { jfReqts.classList.remove("invalid");  $("jfReqtsErr").textContent = ""; });

// Logout
hrLogout.addEventListener("click", () => {
    sessionStorage.removeItem(HR_AUTH_KEY);
    window.location.href = "career.html";
});

// ESC closes any open modal
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        closeJobModal();
        closeDeleteModal();
        closeShareModal();
    }
});

/* ── Initial render ─────────────────────────────────────────── */
renderDashboard();
