// ============================================================
// HOMEROOM TEACHER MANAGEMENT SUITE (ស្តង់ដារក្រសួងអប់រំ យុវជន និងកីឡា)
// 100% isolated data layer - zero modification to existing teacher data
// ============================================================

const PERIOD_LABELS = {
    SEC: 'តេស្តដើមឆ្នាំ (SEC)',
    M1: 'ខែវិច្ឆិកា', M2: 'ខែធ្នូ', M3: 'ខែមករា', M4: 'ខែកុម្ភៈ', M5: 'ខែមីនា',
    EXAM_S1: 'ប្រឡងឆមាសលើកទី១',
    M6: 'ខែមេសា', M7: 'ខែឧសភា', M8: 'ខែមិថុនា', M9: 'ខែកក្កដា', M10: 'ខែសីហា',
    EXAM_S2: 'ប្រឡងឆមាសលើកទី២',
    S1: 'ប្រចាំឆមាសទី១', S2: 'ប្រចាំឆមាសទី២', YEAR: 'ប្រចាំឆ្នាំសិក្សា'
};

const S1_MONTHS = ['M1', 'M2', 'M3', 'M4', 'M5'];
const S2_MONTHS = ['M6', 'M7', 'M8', 'M9', 'M10'];

let HR = {
    className: '',
    academicYear: '',
    teacher: {},
    students: [],
    subjects: [],
    scores: [],      // raw list from DB
    scoreMap: {},    // key: `${period}_${studentId}_${subjectId}` -> number
    dailyAbsences: [],
    admin: {
        cleaning: null,
        seating: null,
        youth: null,
        inventory: null,
        books: null,
        geip: null,
        studentDraftPlans: {},
        geip3yPlan: {},
        meetings: null,
        monthlyAtt: {},
        studentProfiles: {},
        config: {}
    }
};

function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function toggleSidebar(open) {
    document.getElementById('sidebar').classList.toggle('open', open);
    document.getElementById('sidebarOverlay').classList.toggle('show', open);
}

function switchTab(tabId, btn) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.hr-tab').forEach(b => b.classList.remove('active'));
    const pane = document.getElementById(tabId);
    if (pane) pane.classList.add('active');
    if (btn) {
        btn.classList.add('active');
        try { btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
    }

    if (tabId === 'tab-scores') renderScoreEntryTable();
    else if (tabId === 'tab-student-profiles') renderStudentProfilesTab();
    else if (tabId === 'tab-sec-report') renderSecReportTab();
    else if (tabId === 'tab-class-schedule') renderClassScheduleTab();
    else if (tabId === 'tab-monthly-att') renderMonthlyAttendance();
    else if (tabId === 'tab-ranks') renderRankingsView();
    else if (tabId === 'tab-honor') renderHonorAndCert();
    else if (tabId === 'tab-reports') renderReportDocs();
    else if (tabId === 'tab-cards') renderCardsTab();
    else if (tabId === 'tab-admin') renderAdminSubTab();
    else if (tabId === 'tab-assets') renderAssetSubTab();
    else if (tabId === 'tab-geip') renderGeipSubTab();
}

function parseJsonSafe(raw, fallback) {
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
}

function showContactAdminHomeroomClassModal() {
    const assigned = (document.getElementById('hrAssignedClass')?.value || HR.className || '').trim();
    Swal.fire({
        icon: 'info',
        title: '🔒 ថ្នាក់កាន់បន្ទុកត្រូវបានកំណត់រួចហើយ',
        html: `
            <div style="text-align:left;line-height:1.75;font-size:0.95rem;color:#1e293b;">
                <div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:10px;padding:10px 14px;margin-bottom:12px;text-align:center;">
                    ថ្នាក់កាន់បន្ទុកបច្ចុប្បន្នរបស់លោក/អ្នកគ្រូ៖ <strong style="color:#1d4ed8;font-size:1.08rem;">${esc(assigned || '—')}</strong>
                </div>
                <p style="margin:0 0 10px;">
                    ប្រព័ន្ធបានបិទថ្នាក់ដទៃទៀត និងបង្ហាញតែថ្នាក់បន្ទុកនេះតែ <b>១ គត់</b> ដើម្បីឱ្យលោក/អ្នកគ្រូងាយស្រួលចូលប្រើប្រាស់ ដោយមិនពិបាកជ្រើសរើសថ្នាក់រាល់ពេល។
                </p>
                <p style="margin:0 0 14px;">
                    ប្រសិនបើលោក/អ្នកគ្រូចង់ <b>ផ្លាស់ប្តូរ</b> ឬ <b>បន្ថែមថ្នាក់កាន់បន្ទុកផ្សេងទៀត</b> សូមទាក់ទងទៅកាន់ Telegram របស់ Admin ដើម្បីដោះសោ ឬបើកសិទ្ធិថ្នាក់បន្ថែម (ទិន្នន័យចាស់ទាំងអស់មិនបាត់បង់ ១០០%)។
                </p>
                <div style="text-align:center;">
                    <a href="https://t.me/Kimchheng12" target="_blank" rel="noopener noreferrer"
                       style="display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#0284c7,#1d4ed8);color:#fff;padding:11px 22px;border-radius:10px;text-decoration:none;font-weight:800;font-size:0.96rem;box-shadow:0 6px 16px rgba(2,132,199,0.32);">
                        ✈️ ទាក់ទង Telegram របស់ Admin (@Kimchheng12)
                    </a>
                </div>
            </div>
        `,
        confirmButtonText: 'យល់ព្រម / បិទ',
        confirmButtonColor: '#334155'
    });
}

function renderHomeroomClassSelectionPrompt() {
    const clsSel = document.getElementById('hrClassSelect');
    const options = clsSel ? Array.from(clsSel.options).filter(o => o.value && o.value.trim() !== '') : [];
    const kpiGrid = document.getElementById('hrKpiGrid');
    if (!kpiGrid) return;

    if (options.length === 0) {
        kpiGrid.innerHTML =
            '<div class="panel" style="grid-column:1/-1;text-align:center;">សូមបង្កើតថ្នាក់រៀននៅក្នុងម៉ឺនុយ «បញ្ជីថ្នាក់រៀនខ្ញុំ» ជាមុនសិន។</div>';
        return;
    }

    const buttonsHtml = options.map(o => `
        <button type="button" class="btn btn-primary"
                style="padding:11px 22px;font-size:1rem;border-radius:12px;box-shadow:0 4px 12px rgba(37,99,235,0.22);"
                onclick="confirmAndLockHomeroomClass('${esc(o.value).replace(/'/g, "\\'")}')">
            🏫 ជ្រើសរើសថ្នាក់ ${esc(o.text)}
        </button>
    `).join('');

    kpiGrid.innerHTML = `
        <div class="panel" style="grid-column:1/-1;border:2px solid #93c5fd;background:linear-gradient(135deg,#eff6ff 0%,#ffffff 55%,#fffbeb 100%);text-align:center;padding:24px 20px;">
            <div style="font-size:1.22rem;font-weight:800;color:#1e3a8a;margin-bottom:8px;">
                🎓 សូមជ្រើសរើសថ្នាក់ដែលលោក/អ្នកគ្រូកាន់បន្ទុកតែ១គត់
            </div>
            <p style="margin:0 auto 16px;max-width:760px;font-size:0.92rem;color:#334155;line-height:1.65;">
                បន្ទាប់ពីជ្រើសរើសរួច ប្រព័ន្ធនឹងបិទមិនបង្ហាញថ្នាក់ដទៃទៀតឡើយ គឺបង្ហាញតែថ្នាក់បន្ទុករបស់លោក/អ្នកគ្រូ <b>តែ ១ គត់</b> ដើម្បីងាយស្រួលប្រើប្រាស់ មិនពិបាកជ្រើសរើសរាល់ពេល។
                <br><span style="color:#0369a1;font-weight:700;">💡 បើចង់ផ្លាស់ប្តូរ ឬបន្ថែមថ្នាក់កាន់បន្ទុកផ្សេងទៀត ត្រូវទាក់ទងទៅកាន់ Telegram របស់ Admin (@Kimchheng12)។</span>
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                ${buttonsHtml}
            </div>
        </div>
    `;
}

async function confirmAndLockHomeroomClass(className) {
    const clsSel = document.getElementById('hrClassSelect');
    const chosen = (className || '').trim();
    if (!chosen) return;

    const confirmRes = await Swal.fire({
        icon: 'question',
        title: `🔒 បញ្ជាក់ជ្រើសរើសថ្នាក់ «${chosen}»`,
        html: `
            <div style="text-align:left;line-height:1.75;font-size:0.94rem;color:#1e293b;">
                <p style="margin:0 0 10px;">
                    តើលោក/អ្នកគ្រូពិតជាជ្រើសរើសថ្នាក់ <strong style="color:#1d4ed8;font-size:1.05rem;">${esc(chosen)}</strong> ជាថ្នាក់កាន់បន្ទុកតែ <b>១ គត់</b> មែនទេ?
                </p>
                <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:10px 12px;font-size:0.88rem;color:#92400e;">
                    ⚠️ បន្ទាប់ពីចុចបញ្ជាក់ ប្រព័ន្ធនឹង <b>បិទថ្នាក់ដទៃទៀត</b> ហើយបង្ហាញតែថ្នាក់ <b>${esc(chosen)}</b> តែមួយគត់ (រាល់ពេលចូលមកមិនពិបាកជ្រើសរើសទៀតទេ)។
                    ប្រសិនបើចង់ប្តូរ ឬបន្ថែមថ្នាក់កាន់បន្ទុកផ្សេងទៀត សូមទាក់ទង Telegram Admin (<b>@Kimchheng12</b>)។
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: `✅ បញ្ជាក់យកថ្នាក់ «${chosen}»`,
        cancelButtonText: 'បោះបង់ (ជ្រើសរើសម្តងទៀត)',
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#64748b'
    });

    if (!confirmRes.isConfirmed) {
        if (clsSel) clsSel.value = '';
        return;
    }

    try {
        const res = await fetch('/api/homeroom/select-homeroom-class', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ className: chosen })
        });
        const data = await res.json();
        if (!res.ok) {
            if (res.status === 403 && data.adminTelegram) {
                showContactAdminHomeroomClassModal();
            } else {
                Swal.fire('កំហុស', data.error || 'មិនអាចកំណត់ថ្នាក់កាន់បន្ទុកបានទេ', 'error');
            }
            if (clsSel) clsSel.value = '';
            return;
        }

        const lockedClass = data.assignedClass || chosen;
        if (clsSel) {
            clsSel.innerHTML = `<option value="${esc(lockedClass)}" selected>${esc(lockedClass)}</option>`;
            clsSel.value = lockedClass;
        }
        const needsInp = document.getElementById('hrNeedsClassLock');
        const lockedInp = document.getElementById('hrIsClassLocked');
        const assignedInp = document.getElementById('hrAssignedClass');
        const lbl = document.getElementById('hrClassBarLabel');
        const tgBtn = document.getElementById('btnContactAdminHomeroomClass');
        if (needsInp) needsInp.value = 'false';
        if (lockedInp) lockedInp.value = 'true';
        if (assignedInp) assignedInp.value = lockedClass;
        if (lbl) lbl.textContent = '🔒 ថ្នាក់កាន់បន្ទុក៖';
        if (tgBtn) tgBtn.style.display = 'inline-flex';

        Swal.fire({
            icon: 'success',
            title: `✅ បានកំណត់ថ្នាក់កាន់បន្ទុក «${lockedClass}» រួចរាល់!`,
            text: 'រាល់ពេលចូលប្រើ ប្រព័ន្ធនឹងបើកថ្នាក់នេះដោយស្វ័យប្រវត្តិ។ ទិន្នន័យចាស់ទាំងអស់រក្សាសុវត្ថិភាព ១០០%។',
            timer: 2600,
            showConfirmButton: false
        });
        await loadHomeroomData();
    } catch (err) {
        console.error(err);
        Swal.fire('កំហុស', 'មានបញ្ហាក្នុងការភ្ជាប់ទៅប្រព័ន្ធ សូមព្យាយាមម្តងទៀត', 'error');
    }
}

function onHomeroomClassSelectChange() {
    const clsSel = document.getElementById('hrClassSelect');
    const needsLock = (document.getElementById('hrNeedsClassLock')?.value === 'true');
    if (needsLock) {
        if (clsSel && clsSel.value) {
            confirmAndLockHomeroomClass(clsSel.value);
        }
        return;
    }
    loadHomeroomData();
}

async function loadHomeroomData() {
    const clsSel = document.getElementById('hrClassSelect');
    const needsLock = (document.getElementById('hrNeedsClassLock')?.value === 'true');
    if (!clsSel || !clsSel.value) {
        if (needsLock) {
            renderHomeroomClassSelectionPrompt();
        } else {
            document.getElementById('hrKpiGrid').innerHTML =
                '<div class="panel" style="grid-column:1/-1;text-align:center;">សូមបង្កើតថ្នាក់រៀននៅក្នុងម៉ឺនុយ «បញ្ជីថ្នាក់រៀនខ្ញុំ» ជាមុនសិន។</div>';
        }
        return;
    }
    HR.className = clsSel.value;
    HR.academicYear = document.getElementById('hrAcademicYear').value || '២០២៦-២០២៧';

    try {
        const res = await fetch(`/api/homeroom/bootstrap?className=${encodeURIComponent(HR.className)}&academicYear=${encodeURIComponent(HR.academicYear)}`);
        if (res.status === 403) {
            const errData = await res.json().catch(() => ({}));
            if (errData.adminTelegram) {
                showContactAdminHomeroomClassModal();
                return;
            }
        }
        if (!res.ok) throw new Error('Failed to load homeroom data');
        const data = await res.json();
        HR.teacher = data.teacher || {};
        HR.students = data.students || [];
        HR.subjects = data.subjects || [];
        HR.scores = data.scores || [];
        HR.dailyAbsences = data.dailyAbsences || [];
        rebuildScoreMap();

        const adm = data.admin || {};
        HR.admin.config = parseJsonSafe(adm.configJson, {});
        HR.admin.monthlyAtt = parseJsonSafe(adm.monthlyAttendanceJson, {});
        HR.admin.studentProfiles = parseJsonSafe(adm.studentProfilesJson, {});
        if (!HR.admin.studentProfiles || typeof HR.admin.studentProfiles !== 'object' || Array.isArray(HR.admin.studentProfiles)) {
            HR.admin.studentProfiles = {};
        }
        HR.admin.monitorStudentId = adm.monitorStudentId || null;
        HR.admin.cleaning = parseJsonSafe(adm.cleaningScheduleJson, null);
        HR.admin.seating = parseJsonSafe(adm.seatingLayoutJson, null);
        HR.admin.youth = parseJsonSafe(adm.youthCouncilJson, null);
        HR.admin.inventory = parseJsonSafe(adm.inventoryJson, null);
        HR.admin.books = parseJsonSafe(adm.textbookLoansJson, null);
        HR.admin.geip = parseJsonSafe(adm.geipPlanJson, null);
        HR.admin.studentDraftPlans = parseJsonSafe(adm.studentDraftPlansJson, {});
        if (!HR.admin.studentDraftPlans || typeof HR.admin.studentDraftPlans !== 'object' || Array.isArray(HR.admin.studentDraftPlans)) {
            HR.admin.studentDraftPlans = {};
        }
        HR.admin.geip3yPlan = parseJsonSafe(adm.geip3yPlanJson, {});
        if (!HR.admin.geip3yPlan || typeof HR.admin.geip3yPlan !== 'object' || Array.isArray(HR.admin.geip3yPlan)) {
            HR.admin.geip3yPlan = {};
        }
        HR.admin.meetings = parseJsonSafe(adm.meetingLogsJson, null);

        populateConfigInputs();
        renderHeroTeacherPhoto();
        populateStudentSelectors();
        renderDashboardAndSubjects();

        const activeTab = document.querySelector('.tab-pane.active');
        if (activeTab && activeTab.id !== 'tab-setup') {
            switchTab(activeTab.id, document.querySelector(`.hr-tab[data-tab="${activeTab.id}"]`));
        }
    } catch (err) {
        console.error(err);
        Swal.fire('កំហុស', 'មិនអាចទាញយកទិន្នន័យគ្រូបន្ទុកថ្នាក់បានទេ', 'error');
    }
}

function rebuildScoreMap() {
    HR.scoreMap = {};
    for (const sc of HR.scores) {
        if (sc.score !== null && sc.score !== undefined) {
            HR.scoreMap[`${sc.period}_${sc.studentId}_${sc.subjectId}`] = Number(sc.score);
        }
    }
}

function renderHeroTeacherPhoto() {
    const box = document.getElementById('hrHeroTeacherPhotoBox');
    const delBtn = document.getElementById('hrHeroTeacherPhotoRemoveBtn');
    if (!box) return;
    const photo = (HR.admin && HR.admin.config && typeof HR.admin.config.teacherPhoto === 'string')
        ? HR.admin.config.teacherPhoto.trim()
        : '';
    if (photo) {
        box.innerHTML = `<img src="${esc(photo)}" alt="រូបថតគ្រូ 4x6"><div class="hr-hero-photo-overlay">📷 ប្ដូរ 4×6</div>`;
        if (delBtn) delBtn.style.display = 'flex';
    } else {
        box.innerHTML = `<div class="hr-hero-photo-placeholder"><span style="font-size:22px;line-height:1;">📷</span><span>រូបថតគ្រូ<br><b>4×6</b></span></div>`;
        if (delBtn) delBtn.style.display = 'none';
    }
}

function compressImageTo4x6DataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('File read failed'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid image'));
            img.onload = () => {
                // Wider portrait crop matching 112x146 frame — top-biased so teacher's head/face is always framed nicely
                const targetW = 280;
                const targetH = 365;
                const targetRatio = targetW / targetH;
                const srcRatio = img.width / img.height;

                let sx = 0, sy = 0, sw = img.width, sh = img.height;
                if (srcRatio > targetRatio) {
                    sw = img.height * targetRatio;
                    sx = (img.width - sw) / 2;
                } else {
                    sh = img.width / targetRatio;
                    sy = Math.min((img.height - sh) * 0.2, img.height - sh);
                }

                const canvas = document.createElement('canvas');
                canvas.width = targetW;
                canvas.height = targetH;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, targetW, targetH);
                ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
                resolve(canvas.toDataURL('image/jpeg', 0.88));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleHeroTeacherPhotoUpload(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const box = document.getElementById('hrHeroTeacherPhotoBox');
    const prevHtml = box ? box.innerHTML : '';
    if (box) {
        box.innerHTML = '<div class="hr-hero-photo-placeholder"><span style="font-size:20px;">⏳</span><span>កំពុងរក្សាទុក...</span></div>';
    }
    try {
        const dataUrl = await compressImageTo4x6DataUrl(file);
        if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
        HR.admin.config.teacherPhoto = dataUrl;
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
        renderHeroTeacherPhoto();
        Swal.fire({
            icon: 'success',
            title: 'បានរក្សាទុករូបថត 4×6 ជោគជ័យ!',
            timer: 1300,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    } catch (err) {
        console.error('Hero teacher 4x6 photo upload error:', err);
        if (box) box.innerHTML = prevHtml;
        Swal.fire('បរាជ័យ', 'មិនអាចបញ្ចូលរូបថតបានទេ សូមជ្រើសរើសឯកសាររូបភាព (.jpg, .png)!', 'error');
    } finally {
        input.value = '';
    }
}

async function removeHeroTeacherPhoto(ev) {
    if (ev) ev.stopPropagation();
    const res = await Swal.fire({
        icon: 'question',
        title: 'ដករូបថត 4×6 ចេញ?',
        text: 'តើលោកគ្រូពិតជាចង់ដករូបថតចេញពីផ្ទាំងខាងលើមែនទេ?',
        showCancelButton: true,
        confirmButtonText: 'ដកចេញ',
        cancelButtonText: 'បោះបង់',
        confirmButtonColor: '#dc2626'
    });
    if (!res.isConfirmed) return;
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    delete HR.admin.config.teacherPhoto;
    await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    renderHeroTeacherPhoto();
}

function extractDefaultDocLocation(cfg) {
    if (cfg && typeof cfg.docLocation === 'string' && cfg.docLocation.trim()) {
        return cfg.docLocation.trim();
    }
    if (cfg && typeof cfg.solarDate === 'string' && cfg.solarDate.includes(',')) {
        const beforeComma = cfg.solarDate.split(',')[0].trim();
        if (beforeComma && !beforeComma.includes('...') && !beforeComma.includes('ថ្ងៃទី')) {
            return beforeComma;
        }
    }
    const rawProv = (cfg && cfg.ministry) || (HR.teacher && HR.teacher.province) || '';
    const cleaned = String(rawProv)
        .replace(/មន្ទីរអប់រំ\s*យុវជន\s*និងកីឡា/g, '')
        .replace(/រាជធានី/g, '')
        .replace(/ខេត្ត/g, '')
        .trim();
    return cleaned || '';
}

function populateConfigInputs() {
    const cfg = HR.admin.config || {};
    document.getElementById('cfgMinistry').value = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំ យុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំ យុវជន និងកីឡា');
    document.getElementById('cfgSchool').value = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    document.getElementById('cfgPrincipal').value = cfg.principal || HR.teacher.principalName || '';
    document.getElementById('cfgLunarDate').value = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
    document.getElementById('cfgSolarDate').value = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';

    const datePicker = document.getElementById('cfgDocDatePicker');
    const locInput = document.getElementById('cfgDocLocation');
    const statusEl = document.getElementById('cfgDocDateStatus');
    const stampCb = document.getElementById('cfgShowSchoolStamp');
    const pSigCb = document.getElementById('cfgShowPrincipalSig');
    const tSigCb = document.getElementById('cfgShowTeacherSig');
    if (datePicker) datePicker.value = cfg.docDate || '';
    if (locInput) locInput.value = extractDefaultDocLocation(cfg);
    if (stampCb) stampCb.checked = (cfg.showSchoolStamp !== false);
    if (pSigCb) pSigCb.checked = (cfg.showPrincipalSig !== false);
    if (tSigCb) tSigCb.checked = (cfg.showTeacherSig !== false);
    syncDocSignaturePrefsToStorage();
    if (statusEl) {
        statusEl.style.color = '#334155';
        statusEl.innerHTML = '✨ គ្រាន់តែជ្រើសរើសថ្ងៃខែឆ្នាំ ប្រព័ន្ធនឹងគណនា <b>ចន្ទគតិខ្មែរ (កើត/រោច ឆ្នាំ ស័ក ព.ស.)</b> និង <b>សុរិយគតិ</b> ត្រឹមត្រូវ ១០០% ដោយស្វ័យប្រវត្តិ។';
    }
}

function flashConfigDateInputs() {
    ['cfgLunarDate', 'cfgSolarDate'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.style.transition = 'background-color 0.35s ease, border-color 0.35s ease';
        el.style.backgroundColor = '#dcfce7';
        el.style.borderColor = '#16a34a';
        setTimeout(() => {
            el.style.backgroundColor = '';
            el.style.borderColor = '';
        }, 1200);
    });
}

function applyAutoDocDates(isoStr, showFlash = true) {
    if (!isoStr || !window.KhmerLunar) return;
    const locInput = document.getElementById('cfgDocLocation');
    const location = locInput ? locInput.value.trim() : '';
    const formatted = window.KhmerLunar.formatFromIso(isoStr, location);
    if (!formatted) return;

    const lunarEl = document.getElementById('cfgLunarDate');
    const solarEl = document.getElementById('cfgSolarDate');
    if (lunarEl) lunarEl.value = formatted.lunarDate;
    if (solarEl) solarEl.value = formatted.solarDate;

    if (showFlash) flashConfigDateInputs();

    const statusEl = document.getElementById('cfgDocDateStatus');
    if (statusEl) {
        statusEl.style.color = '#15803d';
        statusEl.innerHTML = '✅ បានបង្ហាញ<b>ចន្ទគតិ</b> និង<b>សុរិយគតិ</b>ដោយស្វ័យប្រវត្តិរួចរាល់ — សូមចុច <b>💾 រក្សាទុកការកំណត់</b> ដើម្បីប្រើលើគ្រប់ឯកសារ!';
    }
}

function onDocDatePickerChanged() {
    const datePicker = document.getElementById('cfgDocDatePicker');
    if (!datePicker || !datePicker.value) return;
    applyAutoDocDates(datePicker.value, true);
}

function setDocDateToToday() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const todayIso = `${yyyy}-${mm}-${dd}`;
    const datePicker = document.getElementById('cfgDocDatePicker');
    if (datePicker) datePicker.value = todayIso;
    applyAutoDocDates(todayIso, true);
}

function onDocLocationChanged() {
    const datePicker = document.getElementById('cfgDocDatePicker');
    const locInput = document.getElementById('cfgDocLocation');
    const loc = locInput ? locInput.value.trim().replace(/[,،]+\s*$/, '').trim() : '';

    if (datePicker && datePicker.value && window.KhmerLunar) {
        const formatted = window.KhmerLunar.formatFromIso(datePicker.value, loc);
        if (formatted) {
            const solarEl = document.getElementById('cfgSolarDate');
            if (solarEl) solarEl.value = formatted.solarDate;
        }
        return;
    }

    const solarEl = document.getElementById('cfgSolarDate');
    if (solarEl && solarEl.value && solarEl.value.includes('ថ្ងៃទី')) {
        const idx = solarEl.value.indexOf('ថ្ងៃទី');
        const dateCore = solarEl.value.slice(idx).trim();
        solarEl.value = loc ? `${loc}, ${dateCore}` : dateCore;
    }
}

function populateStudentSelectors() {
    const opts = HR.students.map((s, i) => `<option value="${s.id}">${i + 1}. ${esc(s.name)} (${esc(s.gender)})</option>`).join('');
    ['certStudentSelect', 'reportStudentSelect', 'salakabatStudentSelect', 'geipPlanStudentSelect'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = opts || '<option value="">គ្មានសិស្ស</option>';
    });
    populateMonitorSelector();
}

function populateMonitorSelector() {
    const sel = document.getElementById('hrMonitorSelect');
    const statusEl = document.getElementById('hrMonitorStatus');
    if (!sel) return;
    const curId = HR.admin.monitorStudentId ? String(HR.admin.monitorStudentId) : '';
    sel.innerHTML = `<option value="">-- មិនទាន់ផ្តល់សិទ្ធិ (មានតែគ្រូបន្ទុក) --</option>` +
        HR.students.map((s, i) => `<option value="${s.id}" ${String(s.id) === curId ? 'selected' : ''}>${i + 1}. ${esc(s.name)} (${esc(s.studentCode)})</option>`).join('');
    if (statusEl) {
        const mon = HR.students.find(s => String(s.id) === curId);
        statusEl.innerHTML = mon
            ? `✅ កំពុងផ្តល់សិទ្ធិជូន៖ <b>${esc(mon.name)}</b> (លេខកូដចូលសិស្ស៖ <b>${esc(mon.studentCode)}</b>)`
            : 'ℹ️ មិនទាន់មានប្រធានថ្នាក់ត្រូវបានផ្តល់សិទ្ធិនៅឡើយទេ';
    }
}

async function saveClassMonitorPermission() {
    const sel = document.getElementById('hrMonitorSelect');
    if (!sel) return;
    const val = sel.value ? Number(sel.value) : null;
    const res = await fetch('/api/homeroom/admin/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className: HR.className, academicYear: HR.academicYear, monitorStudentId: val })
    });
    const data = await res.json();
    if (data.success) {
        HR.admin.monitorStudentId = val;
        populateMonitorSelector();
        const mon = HR.students.find(s => s.id === val);
        Swal.fire({
            icon: 'success',
            title: val ? 'បានផ្តល់សិទ្ធិប្រធានថ្នាក់ជោគជ័យ!' : 'បានដកសិទ្ធិប្រធានថ្នាក់រួចរាល់!',
            text: mon ? `សិស្ស ${mon.name} អាចចូលគណនីសិស្ស (កូដ ${mon.studentCode}) ហើយចុចប៊ូតុង «👑 ស្រង់អវត្តមានតាមខែ» ដើម្បីជួយស្រង់អវត្តមានថ្នាក់ ${HR.className} បានភ្លាមៗ!` : '',
            confirmButtonText: 'យល់ព្រម'
        });
    } else {
        Swal.fire('បរាជ័យ', data.error || 'មិនអាចរក្សាទុកបានទេ', 'error');
    }
}

function getMoeysLogoHtml(heightPx = 46) {
    const h = Math.max(20, Math.round(Number(heightPx) || 46));
    if (typeof window !== 'undefined' && typeof window.buildMoeysLogoImgHtml === 'function') {
        return window.buildMoeysLogoImgHtml(h);
    }
    const w = Math.max(18, Math.round(h * 193 / 261));
    const src = (typeof window !== 'undefined' && window.MOEYS_LOGO_URL) ? window.MOEYS_LOGO_URL : '/images/moeys-logo.png?v=20261209';
    return `<img src="${src}" alt="ឡូហ្គូក្រសួងអប់រំ" class="moeys-emblem-img" width="${w}" height="${h}" decoding="sync" loading="eager" style="height:${h}px;width:${w}px;min-width:${w}px;flex-shrink:0;display:block;margin:0 auto 2px;object-fit:contain;" onerror="if(!this.dataset.moeysFb){this.dataset.moeysFb=1;this.src='/images/moeys-logo.png?v=20261209';}">`;
}

async function ensurePdfImagesReady(root) {
    if (typeof window !== 'undefined' && typeof window.waitForImagesReady === 'function') {
        try { await window.waitForImagesReady(root, 2500); return; } catch (_) {}
    }
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    const imgs = Array.from(scope.querySelectorAll('img'));
    await Promise.all(imgs.map(img => new Promise(resolve => {
        if (img.complete && img.naturalWidth > 0) { resolve(); return; }
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 2000);
    })));
}

function getOfficialHeader(docTitle, subtitle = '') {
    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ១០មករា បឹងកន្ទួត';
    return `
        <div style="margin-bottom:14px;color:#000;">
            <div style="text-align:center;line-height:1.75;">
                <div class="moul" style="font-size:14px;color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                <div class="moul" style="font-size:14px;color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                <div style="font-size:12px;letter-spacing:3px;color:#000;margin-top:-2px;">~❖~</div>
            </div>
            <div style="text-align:left;margin-top:-42px;line-height:1.7;">
                <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                    ${getMoeysLogoHtml(46)}
                    <div class="moul" style="font-size:14px;color:#000;">${esc(ministry)}</div>
                    <div class="moul" style="font-size:14px;color:#000;">${esc(school)}</div>
                </div>
            </div>
            <div style="text-align:center;margin-top:8px;line-height:1.75;">
                <div class="moul" style="font-size:14px;color:#000;">${esc(docTitle)}</div>
                ${subtitle ? `<div class="moul" style="color:#1e293b;margin-top:3px;font-size:14px;">${esc(subtitle)} &nbsp; ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>` : ''}
            </div>
        </div>
    `;
}

function getDocSignatureSettings() {
    const cfg = (HR.admin && HR.admin.config && typeof HR.admin.config === 'object') ? HR.admin.config : {};
    return {
        showStamp: (cfg.showSchoolStamp !== false),
        showPrincipalSig: (cfg.showPrincipalSig !== false),
        showTeacherSig: (cfg.showTeacherSig !== false)
    };
}

function syncDocSignaturePrefsToStorage() {
    try {
        const s = getDocSignatureSettings();
        localStorage.setItem('hr_doc_sig_prefs', JSON.stringify({
            showSchoolStamp: s.showStamp,
            showPrincipalSig: s.showPrincipalSig,
            showTeacherSig: s.showTeacherSig
        }));
    } catch (_) {}
}

function onDocSignatureToggleChanged() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const stampCb = document.getElementById('cfgShowSchoolStamp');
    const pSigCb = document.getElementById('cfgShowPrincipalSig');
    const tSigCb = document.getElementById('cfgShowTeacherSig');
    if (stampCb) HR.admin.config.showSchoolStamp = stampCb.checked;
    if (pSigCb) HR.admin.config.showPrincipalSig = pSigCb.checked;
    if (tSigCb) HR.admin.config.showTeacherSig = tSigCb.checked;
    syncDocSignaturePrefsToStorage();
}

function renderPrincipalStampAndSigHtml(opts = {}) {
    const { showStamp, showPrincipalSig } = getDocSignatureSettings();
    const hasStamp = showStamp && Boolean(HR.teacher && HR.teacher.schoolStamp);
    const hasPSig = showPrincipalSig && Boolean(HR.teacher && HR.teacher.principalSignature);
    const h = opts.height || 68;
    const stampSize = opts.stampSize || 112;
    const sigHeight = opts.sigHeight || 56;
    const sigMaxW = opts.sigMaxW || 152;
    const boxW = opts.width || 245;
    const stampLeft = (opts.stampLeft !== undefined) ? opts.stampLeft : 14;
    const stampTop = (opts.stampTop !== undefined) ? opts.stampTop : Math.round((h - stampSize) / 2 - 6);
    const sigMarginLeft = hasStamp ? ((opts.sigMarginLeft !== undefined) ? opts.sigMarginLeft : 52) : 0;

    const stampHtml = hasStamp
        ? `<img src="${esc(HR.teacher.schoolStamp)}" alt="ត្រាសាលា" class="official-stamp-img" style="left:${stampLeft}px;top:${stampTop}px;width:${stampSize}px;height:${stampSize}px;">`
        : '';
    const pSigHtml = hasPSig
        ? `<img src="${esc(HR.teacher.principalSignature)}" alt="ហត្ថលេខានាយក" class="official-principal-sig-img ${hasStamp ? '' : 'no-stamp'}" style="max-height:${sigHeight}px;max-width:${sigMaxW}px;margin-left:${sigMarginLeft}px;mix-blend-mode:multiply;">`
        : '';

    return `<div style="position:relative;width:${boxW}px;max-width:100%;height:${h}px;margin:2px auto;display:flex;align-items:center;justify-content:center;overflow:visible;">${stampHtml}${pSigHtml}</div>`;
}

function renderTeacherSigHtml(opts = {}) {
    const { showTeacherSig } = getDocSignatureSettings();
    const hasTSig = showTeacherSig && Boolean(HR.teacher && HR.teacher.signature);
    const h = opts.height || 64;
    const sigHeight = opts.sigHeight || 54;
    const sigMaxW = opts.sigMaxW || 160;
    const tSigHtml = hasTSig
        ? `<img src="${esc(HR.teacher.signature)}" alt="ហត្ថលេខាគ្រូ" class="official-teacher-sig-img" style="max-height:${sigHeight}px;max-width:${sigMaxW}px;object-fit:contain;mix-blend-mode:multiply;">`
        : '';
    return `<div style="height:${h}px;display:flex;align-items:center;justify-content:center;overflow:visible;">${tSigHtml}</div>`;
}

function getOfficialFooter() {
    const cfg = HR.admin.config || {};
    const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
    const solar = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';
    const principal = cfg.principal || HR.teacher.principalName || '.........................';
    const teacherName = HR.teacher.fullName || '.........................';
    const { showStamp } = getDocSignatureSettings();
    const hasStamp = showStamp && Boolean(HR.teacher && HR.teacher.schoolStamp);

    return `
        <div style="display:grid;grid-template-columns:minmax(240px,auto) minmax(255px,auto);justify-content:space-between;align-items:start;column-gap:20px;row-gap:4px;margin-top:20px;font-size:0.86rem;position:relative;z-index:2;">
            <div></div>
            <div style="text-align:center;">
                <div>${esc(lunar)}</div>
                <div>${esc(solar)}</div>
            </div>
            <div style="text-align:center;">
                <div>បានឃើញ និងឯកភាព</div>
                <div class="moul" style="font-size:0.86rem;margin-top:2px;">នាយកសាលា</div>
                ${renderPrincipalStampAndSigHtml({ height: 88, stampSize: 118, sigHeight: 62, sigMaxW: 155, width: 255, stampLeft: 14, stampTop: -14, sigMarginLeft: 56 })}
            </div>
            <div style="text-align:center;">
                <div class="moul" style="font-size:0.86rem;">គ្រូបន្ទុកថ្នាក់</div>
                ${renderTeacherSigHtml({ height: 82, sigHeight: 58, sigMaxW: 165 })}
                <div class="moul" style="font-size:0.88rem;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
            </div>
        </div>
    `;
}

async function toggleOfficialStampFromBar() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const cur = (HR.admin.config.showSchoolStamp !== false);
    HR.admin.config.showSchoolStamp = !cur;
    const cb = document.getElementById('cfgShowSchoolStamp');
    if (cb) cb.checked = HR.admin.config.showSchoolStamp;
    syncDocSignaturePrefsToStorage();
    renderAdminSubTab();
    if (document.getElementById('tab-class-schedule')?.classList.contains('active')) renderClassScheduleTab();
    try {
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    } catch (_) {}
}

async function togglePrincipalSigFromBar() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const cur = (HR.admin.config.showPrincipalSig !== false);
    HR.admin.config.showPrincipalSig = !cur;
    const cb = document.getElementById('cfgShowPrincipalSig');
    if (cb) cb.checked = HR.admin.config.showPrincipalSig;
    syncDocSignaturePrefsToStorage();
    renderAdminSubTab();
    if (document.getElementById('tab-class-schedule')?.classList.contains('active')) renderClassScheduleTab();
    try {
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    } catch (_) {}
}

async function toggleTeacherSigFromBar() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const cur = (HR.admin.config.showTeacherSig !== false);
    HR.admin.config.showTeacherSig = !cur;
    const cb = document.getElementById('cfgShowTeacherSig');
    if (cb) cb.checked = HR.admin.config.showTeacherSig;
    syncDocSignaturePrefsToStorage();
    renderAdminSubTab();
    if (document.getElementById('tab-sec-report')?.classList.contains('active')) renderSecReportTab();
    try {
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    } catch (_) {}
}

// ==================== GRADING & RANKING ENGINE ====================
function formatCoeffDisplay(val) {
    const rounded = Math.round(Number(val || 0) * 10000) / 10000;
    return String(rounded);
}

function getSubjectCoeffValue(sub) {
    if (!sub) return 1;
    const n = Number(sub.coefficient);
    return (sub.coefficient !== null && sub.coefficient !== undefined && !isNaN(n) && n >= 0) ? n : 1;
}

function getTotalMaxCoeff() {
    let totalMax = 0, totalCoeff = 0;
    for (const s of HR.subjects) {
        totalMax += Number(s.maxScore || 50);
        totalCoeff += getSubjectCoeffValue(s);
    }
    totalCoeff = Math.round(totalCoeff * 10000) / 10000;
    return { totalMax, totalCoeff: totalCoeff > 0 ? totalCoeff : 1 };
}

function getPeriodActiveCoeffInfo(period) {
    const { totalMax, totalCoeff } = getTotalMaxCoeff();
    const activeSubjectIds = new Set();
    const excludedSubjects = [];
    let activeMax = 0;
    let activeCoeff = 0;
    let hasAnyScoredSubject = false;

    for (const sub of HR.subjects) {
        let subHasScore = false;
        for (const st of HR.students) {
            const val = HR.scoreMap[`${period}_${st.id}_${sub.id}`];
            if (val !== undefined && val !== null && !isNaN(Number(val)) && Number(val) > 0) {
                subHasScore = true;
                break;
            }
        }
        const coeff = getSubjectCoeffValue(sub);
        if (subHasScore) {
            hasAnyScoredSubject = true;
            activeSubjectIds.add(String(sub.id));
            activeMax += Number(sub.maxScore || 50);
            activeCoeff += coeff;
        } else {
            excludedSubjects.push({
                id: sub.id,
                subjectName: sub.subjectName || '',
                coefficient: coeff
            });
        }
    }

    activeCoeff = Math.round(activeCoeff * 10000) / 10000;
    const divisorCoeff = (hasAnyScoredSubject && activeCoeff > 0) ? activeCoeff : totalCoeff;
    return {
        totalMax,
        totalCoeff,
        activeMax,
        activeCoeff: divisorCoeff,
        hasAnyScoredSubject,
        activeSubjectCount: activeSubjectIds.size,
        totalSubjectCount: HR.subjects.length,
        activeSubjectIds,
        excludedSubjects
    };
}

function getMentionByAvg50(avg) {
    // Official Cambodian MoEYS Secondary School 50-point average scale (Grades 7-12):
    // >=45 (90%): A ល្អប្រសើរ | >=40 (80%): B ល្អណាស់ | >=35 (70%): C ល្អ | >=30 (60%): D ល្អបង្គួរ | >=25 (50%): E មធ្យម (ជាប់) | <25 (<50%): F ធ្លាក់
    if (avg === null || avg === undefined || isNaN(avg)) return { code: '-', kh: '-', pass: false };
    if (avg >= 45) return { code: 'A', kh: 'ល្អប្រសើរ', pass: true };
    if (avg >= 40) return { code: 'B', kh: 'ល្អណាស់', pass: true };
    if (avg >= 35) return { code: 'C', kh: 'ល្អ', pass: true };
    if (avg >= 30) return { code: 'D', kh: 'ល្អបង្គួរ', pass: true };
    if (avg >= 25) return { code: 'E', kh: 'មធ្យម', pass: true };
    return { code: 'F', kh: 'ធ្លាក់', pass: false };
}

function getSubjectMention(score, maxScore) {
    if (score === null || score === undefined || !maxScore) return '-';
    const pct = (score / maxScore) * 100;
    if (pct >= 90) return 'A';
    if (pct >= 80) return 'B';
    if (pct >= 70) return 'C';
    if (pct >= 60) return 'D';
    if (pct >= 50) return 'E';
    return 'F';
}

function computeSinglePeriod(period) {
    const coeffInfo = getPeriodActiveCoeffInfo(period);
    const divisorCoeff = coeffInfo.activeCoeff;
    const rows = HR.students.map(st => {
        let total = 0;
        let hasAny = false;
        const subScores = {};
        for (const sub of HR.subjects) {
            const val = HR.scoreMap[`${period}_${st.id}_${sub.id}`];
            if (val !== undefined) {
                subScores[sub.id] = val;
                total += val;
                hasAny = true;
            } else {
                subScores[sub.id] = null;
            }
        }
        const avg = hasAny ? (total / divisorCoeff) : null;
        const mention = getMentionByAvg50(avg);
        return { student: st, subScores, total: hasAny ? total : null, avg, mention, rank: null };
    });
    assignRanks(rows);
    return rows;
}

function computeSemester(semesterNum) {
    const months = semesterNum === 1 ? S1_MONTHS : S2_MONTHS;
    const examPeriod = semesterNum === 1 ? 'EXAM_S1' : 'EXAM_S2';
    const monthResults = months.map(m => computeSinglePeriod(m));
    const examResults = computeSinglePeriod(examPeriod);
    const examMap = {};
    examResults.forEach(r => { examMap[r.student.id] = r; });

    const rows = HR.students.map((st, idx) => {
        let mSum = 0, mCnt = 0;
        monthResults.forEach(mr => {
            if (mr[idx] && mr[idx].avg !== null) {
                mSum += mr[idx].avg;
                mCnt++;
            }
        });
        const avgMonths = mCnt > 0 ? (mSum / mCnt) : null;
        const examAvg = examMap[st.id] ? examMap[st.id].avg : null;
        let semAvg = null;
        if (avgMonths !== null && examAvg !== null) semAvg = (avgMonths + examAvg) / 2.0;
        else if (avgMonths !== null) semAvg = avgMonths;
        else if (examAvg !== null) semAvg = examAvg;

        const mention = getMentionByAvg50(semAvg);
        return {
            student: st,
            avgMonths,
            examAvg,
            avg: semAvg,
            total: examMap[st.id] ? examMap[st.id].total : null,
            subScores: examMap[st.id] ? examMap[st.id].subScores : {},
            mention,
            rank: null
        };
    });
    assignRanks(rows);
    return rows;
}

function computeAnnual() {
    const s1 = computeSemester(1);
    const s2 = computeSemester(2);
    const s1Map = {}, s2Map = {};
    s1.forEach(r => { s1Map[r.student.id] = r; });
    s2.forEach(r => { s2Map[r.student.id] = r; });

    const rows = HR.students.map(st => {
        const a1 = s1Map[st.id] ? s1Map[st.id].avg : null;
        const a2 = s2Map[st.id] ? s2Map[st.id].avg : null;
        let yrAvg = null;
        if (a1 !== null && a2 !== null) yrAvg = (a1 + a2) / 2.0;
        else if (a1 !== null) yrAvg = a1;
        else if (a2 !== null) yrAvg = a2;
        const mention = getMentionByAvg50(yrAvg);
        return {
            student: st, s1Avg: a1, s2Avg: a2, avg: yrAvg,
            mention, promoted: yrAvg !== null ? yrAvg >= 25 : null, rank: null
        };
    });
    assignRanks(rows);
    return rows;
}

function computeResultsForPeriod(period) {
    if (period === 'S1') return computeSemester(1);
    if (period === 'S2') return computeSemester(2);
    if (period === 'YEAR') return computeAnnual();
    return computeSinglePeriod(period);
}

function assignRanks(rows) {
    const valid = rows.filter(r => r.avg !== null).sort((a, b) => b.avg - a.avg);
    let lastAvg = null, lastRank = 0;
    valid.forEach((r, idx) => {
        const rounded = Math.round(r.avg * 1000);
        if (lastAvg !== null && rounded === lastAvg) {
            r.rank = lastRank;
        } else {
            r.rank = idx + 1;
            lastRank = r.rank;
            lastAvg = rounded;
        }
    });
}

function fmtNum(n) {
    if (n === null || n === undefined || isNaN(n)) return '-';
    return Number(n).toFixed(2);
}

// ==================== TAB 1: DASHBOARD & SUBJECTS ====================
function renderDashboardAndSubjects() {
    const total = HR.students.length;
    const female = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'Female' || s.gender === 'F').length;
    const totalAbsent = HR.students.reduce((acc, s) => acc + (s.absentTotal || 0), 0);
    const s1 = computeSemester(1);
    const validS1 = s1.filter(r => r.avg !== null);
    const passS1 = validS1.filter(r => r.avg >= 25).length;
    const passPct = validS1.length > 0 ? ((passS1 / validS1.length) * 100).toFixed(1) + '%' : '-';

    document.getElementById('hrKpiGrid').innerHTML = `
        <div class="kpi-card">
            <div class="kpi-icon" style="background:#dbeafe;color:#1d4ed8;">👥</div>
            <div><div class="kpi-val">${total} <span style="font-size:0.85rem;color:#64748b;">(ស្រី ${female})</span></div><div class="kpi-lbl">សិស្សសរុបក្នុងថ្នាក់</div></div>
        </div>
        <div class="kpi-card">
            <div class="kpi-icon" style="background:#e0e7ff;color:#4338ca;">📚</div>
            <div><div class="kpi-val">${HR.subjects.length}</div><div class="kpi-lbl">មុខវិជ្ជាសរុប</div></div>
        </div>
        <div class="kpi-card">
            <div class="kpi-icon" style="background:#dcfce7;color:#15803d;">🏆</div>
            <div><div class="kpi-val">${passPct}</div><div class="kpi-lbl">អត្រាជាប់ (ឆមាសទី១)</div></div>
        </div>
        <div class="kpi-card">
            <div class="kpi-icon" style="background:#fee2e2;color:#b91c1c;">📅</div>
            <div><div class="kpi-val">${totalAbsent}</div><div class="kpi-lbl">អវត្តមានសរុប (ទាញស្វ័យប្រវត្តិ)</div></div>
        </div>
    `;

    const tbody = document.getElementById('subjectsTableBody');
    if (HR.subjects.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="padding:20px;color:#64748b;">មិនទាន់មានមុខវិជ្ជាទេ — សូមចុចប៊ូតុង <b>⚡ ថ្នាក់ទី៧-៩ / ១០ / ១១-១២</b> ខាងលើដើម្បីបង្កើតមុខវិជ្ជាស្តង់ដារក្រសួងអប់រំក្នុង ១ ចុច!</td></tr>`;
        return;
    }
    tbody.innerHTML = HR.subjects.map((sub, i) => `
        <tr>
            <td>${i + 1}</td>
            <td class="text-left" style="font-weight:700;">${esc(sub.subjectName)}</td>
            <td class="text-left">${esc(sub.teacherName || '-')}</td>
            <td>${sub.maxScore}</td>
            <td>${sub.coefficient}</td>
            <td class="no-print" style="white-space:nowrap;">
                <div style="display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-wrap:nowrap;">
                    <button class="btn btn-outline btn-sm" style="white-space:nowrap;" onclick="openEditSubjectModal(${sub.id})">✏️ កែ</button>
                    <button class="btn btn-danger btn-sm" style="white-space:nowrap;" onclick="deleteSubject(${sub.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function applyPreset(preset) {
    const res = await fetch('/api/homeroom/subjects/preset', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className: HR.className, academicYear: HR.academicYear, preset })
    });
    const data = await res.json();
    if (data.success) {
        HR.subjects = data.subjects || [];
        renderDashboardAndSubjects();
        Swal.fire({ icon: 'success', title: 'បានបង្កើតមុខវិជ្ជាស្តង់ដារជោគជ័យ!', timer: 1400, showConfirmButton: false });
    }
}

async function openAddSubjectModal(existing = null) {
    const { value: formValues } = await Swal.fire({
        title: existing ? 'កែប្រែមុខវិជ្ជា' : 'បន្ថែមមុខវិជ្ជាថ្មី',
        html: `
            <div style="text-align:left;display:flex;flex-direction:column;gap:8px;">
                <label style="font-weight:700;font-size:0.85rem;">ឈ្មោះមុខវិជ្ជា៖</label>
                <input id="swSubName" class="swal2-input" style="margin:0;width:100%;" value="${esc(existing ? existing.subjectName : '')}" placeholder="ឧ. គណិតវិទ្យា">
                <label style="font-weight:700;font-size:0.85rem;">ឈ្មោះគ្រូបង្រៀនតាមមុខវិជ្ជា៖</label>
                <input id="swSubTeacher" class="swal2-input" style="margin:0;width:100%;" value="${esc(existing ? existing.teacherName : '')}" placeholder="ឧ. លោកគ្រូ សុខ ដារ៉ា">
                <div style="display:flex;gap:10px;">
                    <div style="flex:1;">
                        <label style="font-weight:700;font-size:0.85rem;">ពិន្ទុពេញ៖</label>
                        <input id="swSubMax" type="number" class="swal2-input" style="margin:0;width:100%;" value="${existing ? existing.maxScore : 100}">
                    </div>
                    <div style="flex:1;">
                        <label style="font-weight:700;font-size:0.85rem;">មេគុណ៖</label>
                        <input id="swSubCoeff" type="number" step="0.5" class="swal2-input" style="margin:0;width:100%;" value="${existing ? existing.coefficient : 2}">
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true, confirmButtonText: 'រក្សាទុក', cancelButtonText: 'បោះបង់',
        preConfirm: () => ({
            id: existing ? existing.id : null,
            subjectName: document.getElementById('swSubName').value.trim(),
            teacherName: document.getElementById('swSubTeacher').value.trim(),
            maxScore: parseFloat(document.getElementById('swSubMax').value) || 50,
            coefficient: parseFloat(document.getElementById('swSubCoeff').value) || 1
        })
    });
    if (!formValues || !formValues.subjectName) return;

    const res = await fetch('/api/homeroom/subjects/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formValues, className: HR.className, academicYear: HR.academicYear })
    });
    const data = await res.json();
    if (data.success) {
        HR.subjects = data.subjects || [];
        renderDashboardAndSubjects();
        Swal.fire({ icon: 'success', title: 'រក្សាទុកជោគជ័យ!', timer: 1200, showConfirmButton: false });
    }
}

function openEditSubjectModal(id) {
    const sub = HR.subjects.find(s => s.id === id);
    if (sub) openAddSubjectModal(sub);
}

async function deleteSubject(id) {
    const c = await Swal.fire({ title: 'លុបមុខវិជ្ជានេះ?', text: 'ពិន្ទុរបស់មុខវិជ្ជានេះក្នុងផ្នែកគ្រូបន្ទុកនឹងត្រូវលុប។', icon: 'warning', showCancelButton: true, confirmButtonText: 'លុប', cancelButtonText: 'ទេ' });
    if (!c.isConfirmed) return;
    const res = await fetch(`/api/homeroom/subjects/${id}`, { method: 'DELETE' });
    if (res.ok) {
        HR.subjects = HR.subjects.filter(s => s.id !== id);
        renderDashboardAndSubjects();
    }
}

async function saveClassConfig() {
    const prevCfg = (HR.admin && HR.admin.config && typeof HR.admin.config === 'object') ? HR.admin.config : {};
    const datePicker = document.getElementById('cfgDocDatePicker');
    const locInput = document.getElementById('cfgDocLocation');
    const stampCb = document.getElementById('cfgShowSchoolStamp');
    const pSigCb = document.getElementById('cfgShowPrincipalSig');
    const tSigCb = document.getElementById('cfgShowTeacherSig');
    HR.admin.config = {
        ...prevCfg,
        ministry: document.getElementById('cfgMinistry').value.trim(),
        school: document.getElementById('cfgSchool').value.trim(),
        principal: document.getElementById('cfgPrincipal').value.trim(),
        lunarDate: document.getElementById('cfgLunarDate').value.trim(),
        solarDate: document.getElementById('cfgSolarDate').value.trim(),
        docDate: datePicker ? datePicker.value.trim() : (prevCfg.docDate || ''),
        docLocation: locInput ? locInput.value.trim() : (prevCfg.docLocation || ''),
        showSchoolStamp: stampCb ? stampCb.checked : (prevCfg.showSchoolStamp !== false),
        showPrincipalSig: pSigCb ? pSigCb.checked : (prevCfg.showPrincipalSig !== false),
        showTeacherSig: tSigCb ? tSigCb.checked : (prevCfg.showTeacherSig !== false)
    };
    syncDocSignaturePrefsToStorage();
    await saveAdminField('configJson', JSON.stringify(HR.admin.config));
    const statusEl = document.getElementById('cfgDocDateStatus');
    if (statusEl) {
        statusEl.style.color = '#15803d';
        statusEl.innerHTML = '💾 បានរក្សាទុកការកំណត់ឯកសារផ្លូវការរួចរាល់ — គ្រប់ប័ណ្ណសរសើរ ព្រឹត្តិបត្រ និងផែនការនឹងប្រើកាលបរិច្ឆេទថ្មីនេះ!';
    }
}

// ==================== TAB 2: SCORE ENTRY (EXACT MOEYS SCHOOL PDF FORMAT) ====================
function getScorePeriodKhmerLabel(period) {
    const map = {
        SEC: 'តេស្តដើមឆ្នាំ',
        M1: 'ខែវិច្ឆិកា', M2: 'ខែធ្នូ', M3: 'ខែមករា', M4: 'ខែកុម្ភៈ', M5: 'ខែមីនា',
        EXAM_S1: 'ប្រឡងឆមាសលើកទី១', S1: 'ឆមាសទី១',
        M6: 'ខែមេសា', M7: 'ខែឧសភា', M8: 'ខែមិថុនា', M9: 'ខែកក្កដា', M10: 'ខែសីហា',
        EXAM_S2: 'ប្រឡងឆមាសលើកទី២', S2: 'ឆមាសទី២',
        YEAR: 'ប្រចាំឆ្នាំសិក្សា'
    };
    return map[period] || period;
}

function buildMoeysGradeSummaryHtml(results, opts = {}) {
    const total = results.length;
    const female = results.filter(r => getShortGender(r.student.gender) === 'ស').length;
    const counts = {
        A: { t: 0, f: 0 }, B: { t: 0, f: 0 }, C: { t: 0, f: 0 },
        D: { t: 0, f: 0 }, E: { t: 0, f: 0 }, F: { t: 0, f: 0 },
        NONE: { t: 0, f: 0 }
    };
    results.forEach(r => {
        const isF = getShortGender(r.student.gender) === 'ស';
        const code = (r.avg !== null && r.avg !== undefined && r.mention && r.mention.code && r.mention.code !== '-') ? r.mention.code : 'NONE';
        if (counts[code]) {
            counts[code].t++;
            if (isF) counts[code].f++;
        }
    });
    const pct = n => total > 0 ? Number(((n / total) * 100).toFixed(2)) : 0;
    const cfg = HR.admin.config || {};
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ខែ............ឆ្នាំ............ ព.ស. ២៥......';
    const solarDate = cfg.solarDate || '............, ថ្ងៃទី...... ខែ............ ឆ្នាំ២០២......';
    const teacherName = HR.teacher.fullName || '';

    const fsStyle = opts.fontSizePx ? `font-size:${opts.fontSizePx}px;line-height:${opts.lineHeight || 1.9};` : '';
    const sigFsStyle = opts.fontSizePx ? `font-size:${opts.fontSizePx}px;line-height:${opts.sigLineHeight || 1.75};` : '';
    const moulFsStyle = opts.fontSizePx ? `font-size:${opts.fontSizePx}px;` : 'font-size:0.92rem;';
    const pStampOpts = {
        height: opts.sigBoxHeight || 64,
        stampSize: opts.stampSize || 112,
        sigHeight: opts.sigHeight || 54,
        sigMaxW: opts.sigMaxW || 150,
        width: opts.boxWidth || 240,
        stampLeft: opts.stampLeft != null ? opts.stampLeft : 12,
        stampTop: opts.stampTop != null ? opts.stampTop : -22,
        sigMarginLeft: opts.sigMarginLeft != null ? opts.sigMarginLeft : 50
    };
    const tSigOpts = {
        height: opts.teacherSigBoxHeight || 56,
        sigHeight: opts.teacherSigHeight || 52,
        sigMaxW: opts.teacherSigMaxW || 160
    };

    return `
        <div class="moeys-summary-grid" style="${fsStyle}font-variant-numeric:tabular-nums;">
            <div>
                <div>-បញ្ឈប់បញ្ជីត្រឹមចំនួនសិស្ស <b>${total}នាក់</b> ស្រី <b>${female}នាក់</b></div>
                <div>-សិស្សនិទ្ទេស A &nbsp;&nbsp; សរុប៖ <b>${counts.A.t}នាក់</b> ស្រី <b>${counts.A.f}នាក់</b> ស្មើនឹង <b>${pct(counts.A.t)}%</b></div>
                <div>-សិស្សនិទ្ទេស B &nbsp;&nbsp; សរុប៖ <b>${counts.B.t}នាក់</b> ស្រី <b>${counts.B.f}នាក់</b> ស្មើនឹង <b>${pct(counts.B.t)}%</b></div>
                <div>-សិស្សនិទ្ទេស C &nbsp;&nbsp; សរុប៖ <b>${counts.C.t}នាក់</b> ស្រី <b>${counts.C.f}នាក់</b> ស្មើនឹង <b>${pct(counts.C.t)}%</b></div>
            </div>
            <div>
                <div>-សិស្សនិទ្ទេស D &nbsp;&nbsp; សរុប៖ <b>${counts.D.t}នាក់</b> ស្រី <b>${counts.D.f}នាក់</b> ស្មើនឹង <b>${pct(counts.D.t)}%</b></div>
                <div>-សិស្សនិទ្ទេស E &nbsp;&nbsp; សរុប៖ <b>${counts.E.t}នាក់</b> ស្រី <b>${counts.E.f}នាក់</b> ស្មើនឹង <b>${pct(counts.E.t)}%</b></div>
                <div>-សិស្សនិទ្ទេស F &nbsp;&nbsp; សរុប៖ <b>${counts.F.t}នាក់</b> ស្រី <b>${counts.F.f}នាក់</b> ស្មើនឹង <b>${pct(counts.F.t)}%</b></div>
                <div>-គ្មានចំណាត់ថ្នាក់ &nbsp; សរុប៖ <b>${counts.NONE.t}នាក់</b> ស្រី <b>${counts.NONE.f}នាក់</b> ស្មើនឹង <b>${pct(counts.NONE.t)}%</b></div>
            </div>
        </div>
        <div class="moeys-sig-row" style="${sigFsStyle}display:grid;grid-template-columns:minmax(${opts.sigColMinW || 240}px,auto) minmax(${opts.sigColMinW || 260}px,auto);justify-content:space-between;align-items:start;column-gap:24px;row-gap:6px;">
            <div></div>
            <div style="text-align:center;">
                <div>${esc(lunarDate)}</div>
                <div style="margin-top:3px;">${esc(solarDate)}</div>
            </div>
            <div style="text-align:center;">
                <div>បានឃើញ និងឯកភាព</div>
                <div style="margin-top:4px;font-weight:700;">នាយកសាលា</div>
                ${renderPrincipalStampAndSigHtml(pStampOpts)}
            </div>
            <div style="text-align:center;">
                <div style="font-weight:700;">គ្រូបន្ទុកថ្នាក់</div>
                ${renderTeacherSigHtml(tSigOpts)}
                <div class="moul" style="${moulFsStyle}text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
            </div>
        </div>`;
}

function updateScoreSheetCoeffUi(period) {
    const p = period || document.getElementById('scorePeriodSelect')?.value || 'M1';
    const infoBar = document.getElementById('scoreSheetCoeffInfo');
    if (HR.subjects.length === 0) {
        if (infoBar) {
            infoBar.innerHTML = '';
            infoBar.className = 'score-coeff-info-bar no-print';
            infoBar.style.display = 'none';
        }
        return;
    }

    const coeffInfo = getPeriodActiveCoeffInfo(p);
    const periodKh = getScorePeriodKhmerLabel(p);

    document.querySelectorAll('#scoreEntryHead th[data-subid]').forEach(th => {
        const subId = th.getAttribute('data-subid');
        const isUnscored = coeffInfo.hasAnyScoredSubject && !coeffInfo.activeSubjectIds.has(String(subId));
        th.classList.toggle('ms-sub-unscored', isUnscored);
        th.title = isUnscored
            ? 'មុខវិជ្ជានេះគ្មានពិន្ទុក្នុងខែនេះ — បានដកមេគុណចេញមិនយកមកចែកទេ'
            : '';
    });

    if (!infoBar) return;
    infoBar.style.display = 'flex';
    const actTxt = formatCoeffDisplay(coeffInfo.activeCoeff);
    const totTxt = formatCoeffDisplay(coeffInfo.totalCoeff);

    if (!coeffInfo.hasAnyScoredSubject) {
        infoBar.className = 'score-coeff-info-bar is-empty no-print';
        infoBar.innerHTML = `
            <span>📐 <b>មេគុណសរុបតាមការកំណត់ (${esc(periodKh)})៖</b> <b>${totTxt}</b> (${coeffInfo.totalSubjectCount} មុខវិជ្ជា) — មិនទាន់មានពិន្ទុបញ្ចូលនៅឡើយទេ (មុខវិជ្ជាគ្មានពិន្ទុនឹងត្រូវដកមេគុណចេញដោយស្វ័យប្រវត្តិ)</span>
        `;
    } else if (coeffInfo.excludedSubjects.length > 0) {
        const excludedList = coeffInfo.excludedSubjects
            .map(s => `<span class="coeff-excl-chip">${esc(s.subjectName)} <b>(-${formatCoeffDisplay(s.coefficient)})</b></span>`)
            .join(' ');
        infoBar.className = 'score-coeff-info-bar is-adjusted no-print';
        infoBar.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                <span>📐 <b>មេគុណចែក${esc(periodKh)}៖</b> <span class="coeff-active-badge">${actTxt}</span> <span style="color:#78350f;">(ដើម ${totTxt} • គិតតែ <b>${coeffInfo.activeSubjectCount}/${coeffInfo.totalSubjectCount}</b> មុខវិជ្ជាដែលមានពិន្ទុ)</span></span>
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:0.79rem;">
                <span style="font-weight:700;color:#92400e;">បានដកមេគុណមុខវិជ្ជាគ្មានពិន្ទុ៖</span> ${excludedList}
            </div>
        `;
    } else {
        infoBar.className = 'score-coeff-info-bar is-full no-print';
        infoBar.innerHTML = `
            <span>✅ <b>មេគុណចែក${esc(periodKh)}៖</b> <span class="coeff-active-badge is-full">${actTxt}</span> (គិតគ្រប់ទាំង <b>${coeffInfo.activeSubjectCount}/${coeffInfo.totalSubjectCount}</b> មុខវិជ្ជាដែលមានពិន្ទុ)</span>
        `;
    }
}

function renderScoreEntryTable() {
    const period = document.getElementById('scorePeriodSelect').value;
    const periodKh = getScorePeriodKhmerLabel(period);
    const banner = document.getElementById('scoreSheetTopBanner');
    const thead = document.getElementById('scoreEntryHead');
    const tbody = document.getElementById('scoreEntryBody');
    const footer = document.getElementById('scoreSheetFooter');

    if (HR.subjects.length === 0) {
        if (banner) banner.innerHTML = '';
        thead.innerHTML = '';
        tbody.innerHTML = `<tr><td style="padding:24px;color:#64748b;">សូមចូល Tab <b>«១. រៀបចំថ្នាក់ &amp; មុខវិជ្ជា»</b> ដើម្បីបង្កើតមុខវិជ្ជាជាមុនសិន។</td></tr>`;
        if (footer) footer.innerHTML = '';
        updateScoreSheetCoeffUi(period);
        return;
    }

    const results = computeSinglePeriod(period);
    const totalCount = results.length;
    const femaleCount = results.filter(r => getShortGender(r.student.gender) === 'ស').length;

    if (banner) {
        banner.innerHTML = `
            <div class="moeys-top-banner">
                <span>តារាងស្រង់ពិន្ទុសម្រាប់${esc(periodKh)}</span>
                <span>ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</span>
                <span>-បញ្ឈប់បញ្ជីត្រឹមចំនួនសិស្ស ${totalCount}នាក់ ស្រី ${femaleCount}នាក់</span>
            </div>`;
    }

    thead.innerHTML = `
        <tr>
            <th rowspan="3" class="ms-shade ms-sticky-1">ល.រ</th>
            <th rowspan="3" class="ms-shade ms-sticky-2" style="min-width:190px;">គោត្តនាម-នាម</th>
            <th rowspan="3" class="ms-shade" style="width:44px;">ភេទ</th>
            <th colspan="${HR.subjects.length}" style="font-weight:700;font-size:14px;background:#fff;padding:6px;">តារាងស្រង់ពិន្ទុសម្រាប់${esc(periodKh)}</th>
            <th rowspan="3" class="ms-shade" style="width:52px;"><div class="ms-vsum">ពិន្ទុសរុប</div></th>
            <th rowspan="3" class="ms-shade" style="width:58px;"><div class="ms-vsum">មធ្យមភាគ</div></th>
            <th rowspan="3" class="ms-shade" style="width:48px;"><div class="ms-vsum">ចំណាត់ថ្នាក់</div></th>
            <th rowspan="3" class="ms-shade" style="width:48px;"><div class="ms-vsum">និទ្ទេស</div></th>
        </tr>
        <tr>
            ${HR.subjects.map(s => `<th class="ms-sub-col" data-subid="${s.id}" style="font-size:13.5px;font-weight:600;background:#fff;padding:3px 2px;">${s.maxScore != null ? s.maxScore : 0}</th>`).join('')}
        </tr>
        <tr>
            ${HR.subjects.map(s => `<th class="ms-sub-col" data-subid="${s.id}" style="background:#fff;padding:2px;"><div class="ms-vsub">${esc(s.subjectName)}</div></th>`).join('')}
        </tr>
    `;

    const statusBar = document.getElementById('scorePasteStatusBar');
    if (statusBar && (!HR_LAST_SCORE_PASTE_UNDO || HR_LAST_SCORE_PASTE_UNDO.period !== period || HR_LAST_SCORE_PASTE_UNDO.className !== HR.className)) {
        statusBar.classList.remove('show');
        statusBar.innerHTML = '';
    }

    tbody.innerHTML = results.map((r, i) => {
        const hasScore = (r.total !== null && r.total !== undefined);
        const totalTxt = hasScore ? (Number.isInteger(r.total) ? String(r.total) : r.total.toFixed(2)) : '0';
        const avgTxt = (r.avg !== null && r.avg !== undefined) ? r.avg.toFixed(2) : '0.00';
        const rankTxt = r.rank ? String(r.rank) : '-';
        const mentionTxt = (r.avg !== null && r.avg !== undefined && r.mention) ? r.mention.code : '-';
        return `
        <tr data-student-id="${r.student.id}" data-row="${i}">
            <td class="ms-sticky-1">${i + 1}</td>
            <td class="ms-name ms-sticky-2">${esc(r.student.name)}</td>
            <td>${getShortGender(r.student.gender)}</td>
            ${HR.subjects.map((sub, ci) => {
                const v = r.subScores[sub.id];
                return `<td class="ms-sub-col"><input type="number" step="0.25" min="0" max="${sub.maxScore}" class="score-input moeys-score-inp" data-sid="${r.student.id}" data-subid="${sub.id}" data-row="${i}" data-col="${ci}" value="${v !== null && v !== undefined ? v : ''}" onfocus="HR_LAST_FOCUSED_SCORE_SUBID='${sub.id}'" oninput="onScoreInputLive(this)" onpaste="onScoreCellPaste(event, this)" onkeydown="onScoreCellKeyDown(event, this)"></td>`;
            }).join('')}
            <td class="cell-total ms-total">${totalTxt}</td>
            <td class="cell-avg ms-avg">${avgTxt}</td>
            <td class="cell-rank ms-rank">${rankTxt}</td>
            <td class="cell-mention ms-mention">${mentionTxt}</td>
        </tr>`;
    }).join('');

    if (footer) {
        footer.innerHTML = buildMoeysGradeSummaryHtml(results);
    }
    updateScoreSheetCoeffUi(period);
}

let HR_LAST_SCORE_PASTE_UNDO = null;
let HR_LAST_FOCUSED_SCORE_SUBID = null;

function recalcCurrentScoreSheetLive(period) {
    const p = period || document.getElementById('scorePeriodSelect')?.value || 'M1';
    const results = computeSinglePeriod(p);
    const byId = {};
    results.forEach(r => { byId[String(r.student.id)] = r; });
    document.querySelectorAll('#scoreEntryBody tr[data-student-id]').forEach(tr => {
        const r = byId[tr.getAttribute('data-student-id')];
        if (!r) return;
        const hasScore = (r.total !== null && r.total !== undefined);
        tr.querySelector('.cell-total').textContent = hasScore ? (Number.isInteger(r.total) ? String(r.total) : r.total.toFixed(2)) : '0';
        tr.querySelector('.cell-avg').textContent = (r.avg !== null && r.avg !== undefined) ? r.avg.toFixed(2) : '0.00';
        tr.querySelector('.cell-rank').textContent = r.rank ? String(r.rank) : '-';
        tr.querySelector('.cell-mention').textContent = (r.avg !== null && r.avg !== undefined && r.mention) ? r.mention.code : '-';
    });
    const footer = document.getElementById('scoreSheetFooter');
    if (footer) footer.innerHTML = buildMoeysGradeSummaryHtml(results);
    updateScoreSheetCoeffUi(p);
}

function onScoreInputLive(input) {
    const period = document.getElementById('scorePeriodSelect').value;
    const sid = input.getAttribute('data-sid');
    const subid = input.getAttribute('data-subid');
    const maxVal = parseFloat(input.getAttribute('max')) || 100;
    let val = input.value === '' ? null : parseFloat(input.value);
    if (val !== null && val < 0) {
        val = 0;
        input.value = 0;
    }
    if (val !== null && val > maxVal) {
        val = maxVal;
        input.value = maxVal;
    }
    input.classList.remove('ms-cell-pasted', 'ms-cell-clamped');
    const key = `${period}_${sid}_${subid}`;
    if (val === null || isNaN(val)) delete HR.scoreMap[key];
    else HR.scoreMap[key] = val;

    recalcCurrentScoreSheetLive(period);
}

function parseExcelPastedScoreToken(raw) {
    if (raw === null || raw === undefined) return { kind: 'empty' };
    let s = String(raw).replace(/^"+|"+$/g, '').replace(/\u00A0/g, ' ').trim();
    if (!s || /^[-–—]+$/.test(s) || /^(n\/a|na|null|absent|អ|អវត្តមាន|អត់ប្រឡង)$/i.test(s)) {
        return { kind: 'empty' };
    }
    // Convert Khmer numerals ០-៩ to ASCII 0-9
    const khDigits = '០១២៣៤៥៦៧៨៩';
    s = s.replace(/[០-៩]/g, ch => String(khDigits.indexOf(ch)));
    s = s.replace(/\s+/g, '');
    if (s.includes(',') && !s.includes('.')) {
        s = s.replace(',', '.');
    }
    if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
        const num = parseFloat(s);
        if (Number.isFinite(num)) return { kind: 'number', value: num };
    }
    return { kind: 'text', raw: String(raw).replace(/^"+|"+$/g, '').trim() };
}

function parseExcelClipboardMatrix(rawText) {
    const norm = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    // Remove ONLY the single trailing newline Excel appends when copying a range
    const cleaned = norm.endsWith('\n') ? norm.slice(0, -1) : norm;
    if (cleaned === '') return [];
    return cleaned.split('\n').map(line => line.split('\t').map(cell => cell.replace(/^"+|"+$/g, '')));
}

function showScorePasteStatusBar(info) {
    const bar = document.getElementById('scorePasteStatusBar');
    if (!bar) return;
    const warnParts = [];
    if (info.skippedHeader) warnParts.push('បានរំលងក្បាលតារាង ១ ជួរ');
    if (info.clampedCount > 0) warnParts.push(`<span style="color:#b45309;font-weight:800;">⚠️ មាន ${info.clampedCount} ប្រឡោះលើសពិន្ទុពេញ (បានកំណត់ត្រឹមពិន្ទុពេញ)</span>`);
    if (info.skippedInvalid > 0) warnParts.push(`រំលងអក្សរ/មិនមែនលេខ ${info.skippedInvalid} ប្រឡោះ`);
    if (info.unmatchedNames > 0) warnParts.push(`<span style="color:#b91c1c;">រកឈ្មោះមិនឃើញ ${info.unmatchedNames} នាក់</span>`);
    const extraHtml = warnParts.length > 0 ? `<div style="font-size:0.78rem;margin-top:2px;color:#334155;">${warnParts.join(' • ')}</div>` : '';

    bar.innerHTML = `
        <div style="flex:1;min-width:220px;">
            <div>✅ <b>បានបិទភ្ជាប់ពិន្ទុ ${info.appliedCount} ប្រឡោះ</b> (${esc(info.summaryLabel)}) — <span style="color:#b45309;font-weight:700;">កុំភ្លេចចុច «រក្សាទុក» ដើម្បីរក្សាទុកជាអចិន្ត្រៃយ៍!</span></div>
            ${extraHtml}
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-outline btn-sm" onclick="undoLastScorePaste()" style="border-color:#f59e0b;color:#92400e;background:#fffbeb;">↩️ ត្រឡប់ក្រោយ (Undo)</button>
            <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentPeriodScores()">💾 រក្សាទុកពិន្ទុឥឡូវនេះ</button>
        </div>
    `;
    bar.classList.add('show');
}

function undoLastScorePaste() {
    if (!HR_LAST_SCORE_PASTE_UNDO) return;
    const snap = HR_LAST_SCORE_PASTE_UNDO;
    const curPeriod = document.getElementById('scorePeriodSelect')?.value || 'M1';
    if (snap.period !== curPeriod || snap.className !== HR.className) {
        HR_LAST_SCORE_PASTE_UNDO = null;
        return;
    }
    snap.changes.forEach(ch => {
        const key = `${snap.period}_${ch.sid}_${ch.subid}`;
        if (ch.hadPrev) HR.scoreMap[key] = ch.prevVal;
        else delete HR.scoreMap[key];
        const inp = document.querySelector(`#scoreEntryBody input.moeys-score-inp[data-sid="${ch.sid}"][data-subid="${ch.subid}"]`);
        if (inp) {
            inp.value = ch.hadPrev ? ch.prevVal : '';
            inp.classList.remove('ms-cell-pasted', 'ms-cell-clamped');
        }
    });
    HR_LAST_SCORE_PASTE_UNDO = null;
    recalcCurrentScoreSheetLive(curPeriod);
    const bar = document.getElementById('scorePasteStatusBar');
    if (bar) {
        bar.classList.remove('show');
        bar.innerHTML = '';
    }
    Swal.fire({ icon: 'info', title: 'បានត្រឡប់ពិន្ទុដើមវិញ ១០០%!', timer: 1300, showConfirmButton: false });
}

function applyScorePasteOperations(period, ops, summaryLabel, meta = {}) {
    const changes = [];
    let appliedCount = 0;
    let clampedCount = 0;
    let firstUpdatedInput = null;

    // Clear previous paste highlights on screen
    document.querySelectorAll('#scoreEntryBody input.moeys-score-inp').forEach(el => {
        el.classList.remove('ms-cell-pasted', 'ms-cell-clamped');
    });

    const seenKeys = new Set();
    ops.forEach(op => {
        const inp = document.querySelector(`#scoreEntryBody input.moeys-score-inp[data-sid="${op.sid}"][data-subid="${op.subid}"]`);
        if (!inp) return;
        const maxVal = parseFloat(inp.getAttribute('max')) || 100;
        const key = `${period}_${op.sid}_${op.subid}`;
        if (!seenKeys.has(key)) {
            seenKeys.add(key);
            const hadPrev = Object.prototype.hasOwnProperty.call(HR.scoreMap, key);
            changes.push({ sid: String(op.sid), subid: String(op.subid), hadPrev, prevVal: hadPrev ? HR.scoreMap[key] : null });
        }
        if (op.clear) {
            delete HR.scoreMap[key];
            inp.value = '';
            inp.classList.add('ms-cell-pasted');
            appliedCount++;
        } else {
            let val = op.value;
            let wasClamped = false;
            if (val < 0) { val = 0; wasClamped = true; }
            if (val > maxVal) { val = maxVal; wasClamped = true; }
            val = Math.round(val * 100) / 100;
            HR.scoreMap[key] = val;
            inp.value = val;
            inp.classList.add(wasClamped ? 'ms-cell-clamped' : 'ms-cell-pasted');
            if (wasClamped) clampedCount++;
            appliedCount++;
        }
        if (!firstUpdatedInput) firstUpdatedInput = inp;
    });

    if (changes.length > 0) {
        HR_LAST_SCORE_PASTE_UNDO = {
            period,
            className: HR.className,
            academicYear: HR.academicYear,
            changes
        };
    }

    recalcCurrentScoreSheetLive(period);
    showScorePasteStatusBar({
        appliedCount,
        clampedCount,
        summaryLabel,
        skippedHeader: Boolean(meta.skippedHeader),
        skippedInvalid: meta.skippedInvalid || 0,
        unmatchedNames: meta.unmatchedNames || 0
    });
    if (firstUpdatedInput) {
        try { firstUpdatedInput.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
    }
    return { appliedCount, clampedCount };
}

function onScoreCellPaste(event, inputEl) {
    const clip = (event.clipboardData || window.clipboardData);
    if (!clip) return;
    const rawText = clip.getData('text/plain') || clip.getData('text') || '';
    if (!rawText) return;

    const matrix = parseExcelClipboardMatrix(rawText);
    if (matrix.length === 0) return;

    const isMultiCell = matrix.length > 1 || (matrix[0] && matrix[0].length > 1);
    const singleToken = (!isMultiCell && matrix[0]) ? parseExcelPastedScoreToken(matrix[0][0]) : null;

    // Even for a 1-cell paste, convert Khmer digits / comma decimals smoothly
    if (!isMultiCell) {
        if (singleToken && singleToken.kind === 'number') {
            event.preventDefault();
            inputEl.value = singleToken.value;
            onScoreInputLive(inputEl);
        }
        return;
    }

    event.preventDefault();

    const period = document.getElementById('scorePeriodSelect').value;
    const startRow = parseInt(inputEl.getAttribute('data-row'), 10) || 0;
    const startCol = parseInt(inputEl.getAttribute('data-col'), 10) || 0;
    const tbodyRows = Array.from(document.querySelectorAll('#scoreEntryBody tr[data-student-id]'));
    if (tbodyRows.length === 0 || HR.subjects.length === 0) return;

    // Auto-skip accidental header row (e.g. row 0 is "គណិតវិទ្យា" / "ពិន្ទុ" and row 1 has numbers)
    let dataRows = matrix;
    let skippedHeader = false;
    if (dataRows.length >= 2) {
        const r0Parsed = dataRows[0].map(parseExcelPastedScoreToken);
        const r1Parsed = dataRows[1].map(parseExcelPastedScoreToken);
        const r0HasText = r0Parsed.some(t => t.kind === 'text');
        const r0HasNum = r0Parsed.some(t => t.kind === 'number');
        const r1HasNum = r1Parsed.some(t => t.kind === 'number');
        if (r0HasText && !r0HasNum && r1HasNum) {
            dataRows = dataRows.slice(1);
            skippedHeader = true;
        }
    }

    // Detect [Name | Score] (2 cols) or [No | Name | Score] (3 cols) pasted accidentally into one subject column
    const colCount = Math.max(...dataRows.map(r => r.length));
    const parsedMatrix = dataRows.map(r => r.map(parseExcelPastedScoreToken));
    const isTwoColNameScore = (colCount === 2)
        && parsedMatrix.every(r => !r[0] || r[0].kind !== 'number')
        && parsedMatrix.some(r => r[0] && r[0].kind === 'text')
        && parsedMatrix.some(r => r[1] && r[1].kind === 'number');
    const isThreeColNoNameScore = (colCount === 3)
        && parsedMatrix.every(r => !r[1] || r[1].kind !== 'number')
        && parsedMatrix.some(r => r[1] && r[1].kind === 'text')
        && parsedMatrix.some(r => r[2] && r[2].kind === 'number');

    const ops = [];
    let skippedInvalid = 0;
    let unmatchedNames = 0;

    if (isTwoColNameScore || isThreeColNoNameScore) {
        const nameIdx = isTwoColNameScore ? 0 : 1;
        const scoreIdx = isTwoColNameScore ? 1 : 2;
        const targetSub = HR.subjects[startCol];
        if (!targetSub) return;

        const studentKeyMap = {};
        HR.students.forEach(st => {
            const k = normalizeKhmerMatchKey(st.name);
            if (k && !studentKeyMap[k]) studentKeyMap[k] = st;
        });

        parsedMatrix.forEach(row => {
            const nameTok = row[nameIdx];
            const scoreTok = row[scoreIdx];
            if (!nameTok || nameTok.kind !== 'text') return;
            const matched = studentKeyMap[normalizeKhmerMatchKey(nameTok.raw)];
            if (!matched) {
                unmatchedNames++;
                return;
            }
            if (scoreTok && scoreTok.kind === 'number') {
                ops.push({ sid: matched.id, subid: targetSub.id, value: scoreTok.value });
            } else if (scoreTok && scoreTok.kind === 'text') {
                skippedInvalid++;
            }
        });

        if (ops.length === 0) {
            Swal.fire('រកមិនឃើញពិន្ទុត្រឹមត្រូវ', 'សូមពិនិត្យថាទិន្នន័យដែលបាន Copy ពី Excel មានពិន្ទុជាលេខត្រឹមត្រូវ។', 'warning');
            return;
        }
        applyScorePasteOperations(period, ops, `ផ្គូផ្គងតាមឈ្មោះ • មុខវិជ្ជា៖ ${targetSub.subjectName}`, { skippedHeader, skippedInvalid, unmatchedNames });
        return;
    }

    // Standard Excel grid paste: down rows (startRow + r) and across subject columns (startCol + c)
    const touchedSubNames = new Set();
    let maxRowTouched = startRow;
    parsedMatrix.forEach((row, rOffset) => {
        const targetRowIdx = startRow + rOffset;
        if (targetRowIdx >= tbodyRows.length) return;
        const sid = tbodyRows[targetRowIdx].getAttribute('data-student-id');
        row.forEach((tok, cOffset) => {
            const targetColIdx = startCol + cOffset;
            if (targetColIdx >= HR.subjects.length) return;
            const sub = HR.subjects[targetColIdx];
            if (tok.kind === 'number') {
                ops.push({ sid, subid: sub.id, value: tok.value });
                touchedSubNames.add(sub.subjectName);
                if (targetRowIdx > maxRowTouched) maxRowTouched = targetRowIdx;
            } else if (tok.kind === 'text') {
                skippedInvalid++;
            }
            // tok.kind === 'empty': keep exact row alignment without shifting later students
        });
    });

    if (ops.length === 0) {
        Swal.fire('រកមិនឃើញពិន្ទុជាលេខ', 'សូម Copy ជួរឈរពិន្ទុជាលេខពី Excel រួចចុច Ctrl+V ម្តងទៀត។', 'warning');
        return;
    }

    const subLabel = touchedSubNames.size === 1
        ? `មុខវិជ្ជា៖ ${Array.from(touchedSubNames)[0]}`
        : `${touchedSubNames.size} មុខវិជ្ជា`;
    applyScorePasteOperations(
        period,
        ops,
        `${subLabel} • សិស្សទី ${startRow + 1} → ${maxRowTouched + 1}`,
        { skippedHeader, skippedInvalid }
    );
}

function onScoreCellKeyDown(event, inputEl) {
    const key = event.key;
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'z' && HR_LAST_SCORE_PASTE_UNDO) {
        event.preventDefault();
        undoLastScorePaste();
        return;
    }
    const row = parseInt(inputEl.getAttribute('data-row'), 10);
    const col = parseInt(inputEl.getAttribute('data-col'), 10);
    if (isNaN(row) || isNaN(col)) return;

    let nextRow = row;
    let nextCol = col;
    if (key === 'Enter' || key === 'ArrowDown') {
        event.preventDefault();
        nextRow = row + 1;
    } else if (key === 'ArrowUp') {
        event.preventDefault();
        nextRow = Math.max(0, row - 1);
    } else if (key === 'ArrowRight') {
        event.preventDefault();
        nextCol = col + 1;
    } else if (key === 'ArrowLeft') {
        event.preventDefault();
        nextCol = Math.max(0, col - 1);
    } else {
        return;
    }

    const target = document.querySelector(`#scoreEntryBody input.moeys-score-inp[data-row="${nextRow}"][data-col="${nextCol}"]`);
    if (target) {
        target.focus();
        target.select();
    }
}

async function openPasteSubjectScoresModal() {
    if (!HR.students.length || !HR.subjects.length) {
        Swal.fire('គ្មានទិន្នន័យ', 'សូមពិនិត្យបញ្ជីសិស្ស និងបញ្ជីមុខវិជ្ជានៅ Tab ១ ជាមុនសិន!', 'info');
        return;
    }
    const period = document.getElementById('scorePeriodSelect').value;
    const periodLabel = PERIOD_LABELS[period] || period;

    const subOpts = HR.subjects.map(s => `<option value="${s.id}" ${String(s.id) === String(HR_LAST_FOCUSED_SCORE_SUBID) ? 'selected' : ''}>${esc(s.subjectName)} (ពិន្ទុពេញ ${s.maxScore})</option>`).join('');
    const stuOpts = HR.students.map((st, idx) => `<option value="${idx}">${idx + 1}. ${esc(st.name)}</option>`).join('');

    const buildPreview = () => {
        const subId = document.getElementById('hrPasteSubSelect')?.value;
        const mode = document.getElementById('hrPasteModeSelect')?.value || 'ROW_ORDER';
        const startIdx = parseInt(document.getElementById('hrPasteStartRowSelect')?.value || '0', 10) || 0;
        const clearBlanks = Boolean(document.getElementById('hrPasteClearBlanks')?.checked);
        const raw = document.getElementById('hrPasteTextarea')?.value || '';
        const previewEl = document.getElementById('hrPastePreviewBox');
        const startWrap = document.getElementById('hrPasteStartRowWrap');
        if (startWrap) startWrap.style.display = (mode === 'ROW_ORDER') ? 'block' : 'none';
        if (!previewEl) return { ops: [], skippedHeader: false, skippedInvalid: 0, unmatchedNames: 0 };

        const sub = HR.subjects.find(s => String(s.id) === String(subId)) || HR.subjects[0];
        const matrix = parseExcelClipboardMatrix(raw);
        if (matrix.length === 0) {
            previewEl.innerHTML = '<div style="color:#64748b;text-align:center;padding:12px;font-size:0.82rem;">សូម Copy ពិន្ទុពី Excel រួច Paste (Ctrl+V) ក្នុងប្រអប់ខាងលើ ដើម្បីមើលលទ្ធផលជាមុន...</div>';
            return { ops: [], sub, skippedHeader: false, skippedInvalid: 0, unmatchedNames: 0 };
        }

        let dataRows = matrix;
        let skippedHeader = false;
        if (dataRows.length >= 2) {
            const r0 = dataRows[0].map(parseExcelPastedScoreToken);
            const r1 = dataRows[1].map(parseExcelPastedScoreToken);
            if (r0.some(t => t.kind === 'text') && !r0.some(t => t.kind === 'number') && r1.some(t => t.kind === 'number')) {
                dataRows = dataRows.slice(1);
                skippedHeader = true;
            }
        }

        const ops = [];
        const rowsHtml = [];
        let skippedInvalid = 0;
        let unmatchedNames = 0;
        let clampedPreview = 0;

        if (mode === 'BY_NAME') {
            const studentKeyMap = {};
            HR.students.forEach((st, idx) => {
                const k = normalizeKhmerMatchKey(st.name);
                if (k && !studentKeyMap[k]) studentKeyMap[k] = { st, idx };
            });
            dataRows.forEach(cols => {
                const parsed = cols.map(parseExcelPastedScoreToken);
                // Support [Name, Score] or [No, Name, Score]
                let nameTok = parsed[0];
                let scoreTok = parsed[1];
                if (parsed.length >= 3 && parsed[1].kind === 'text' && parsed[2].kind === 'number') {
                    nameTok = parsed[1];
                    scoreTok = parsed[2];
                }
                if (!nameTok || nameTok.kind !== 'text') return;
                const hit = studentKeyMap[normalizeKhmerMatchKey(nameTok.raw)];
                if (!hit) {
                    unmatchedNames++;
                    rowsHtml.push(`<tr style="background:#fef2f2;"><td>-</td><td style="text-align:left;">${esc(nameTok.raw)}</td><td>-</td><td style="color:#dc2626;font-weight:700;">រកឈ្មោះមិនឃើញ</td></tr>`);
                    return;
                }
                const oldVal = HR.scoreMap[`${period}_${hit.st.id}_${sub.id}`];
                if (scoreTok && scoreTok.kind === 'number') {
                    const clamped = scoreTok.value > sub.maxScore || scoreTok.value < 0;
                    const finalV = Math.max(0, Math.min(sub.maxScore, Math.round(scoreTok.value * 100) / 100));
                    if (clamped) clampedPreview++;
                    ops.push({ sid: hit.st.id, subid: sub.id, value: finalV });
                    rowsHtml.push(`<tr style="${clamped ? 'background:#fffbeb;' : ''}"><td>${hit.idx + 1}</td><td style="text-align:left;">${esc(hit.st.name)}</td><td>${oldVal !== undefined ? oldVal : '-'}</td><td style="font-weight:800;color:${clamped ? '#b45309' : '#15803d'};">${finalV}${clamped ? ' ⚠️' : ''}</td></tr>`);
                } else if (scoreTok && scoreTok.kind === 'empty' && clearBlanks) {
                    ops.push({ sid: hit.st.id, subid: sub.id, clear: true });
                    rowsHtml.push(`<tr><td>${hit.idx + 1}</td><td style="text-align:left;">${esc(hit.st.name)}</td><td>${oldVal !== undefined ? oldVal : '-'}</td><td style="color:#64748b;">(សម្អាត)</td></tr>`);
                } else if (scoreTok && scoreTok.kind === 'text') {
                    skippedInvalid++;
                }
            });
        } else {
            dataRows.forEach((cols, rOffset) => {
                const targetIdx = startIdx + rOffset;
                if (targetIdx >= HR.students.length) return;
                const st = HR.students[targetIdx];
                // Take the first numeric cell in the row (or col 0 if empty)
                const parsed = cols.map(parseExcelPastedScoreToken);
                const tok = parsed.length === 1 ? parsed[0] : (parsed.find(t => t.kind === 'number') || parsed[0]);
                const oldVal = HR.scoreMap[`${period}_${st.id}_${sub.id}`];
                if (tok.kind === 'number') {
                    const clamped = tok.value > sub.maxScore || tok.value < 0;
                    const finalV = Math.max(0, Math.min(sub.maxScore, Math.round(tok.value * 100) / 100));
                    if (clamped) clampedPreview++;
                    ops.push({ sid: st.id, subid: sub.id, value: finalV });
                    rowsHtml.push(`<tr style="${clamped ? 'background:#fffbeb;' : ''}"><td>${targetIdx + 1}</td><td style="text-align:left;">${esc(st.name)}</td><td>${oldVal !== undefined ? oldVal : '-'}</td><td style="font-weight:800;color:${clamped ? '#b45309' : '#15803d'};">${finalV}${clamped ? ' ⚠️' : ''}</td></tr>`);
                } else if (tok.kind === 'empty') {
                    if (clearBlanks) {
                        ops.push({ sid: st.id, subid: sub.id, clear: true });
                        rowsHtml.push(`<tr><td>${targetIdx + 1}</td><td style="text-align:left;">${esc(st.name)}</td><td>${oldVal !== undefined ? oldVal : '-'}</td><td style="color:#64748b;">(សម្អាត)</td></tr>`);
                    } else {
                        rowsHtml.push(`<tr style="color:#94a3b8;"><td>${targetIdx + 1}</td><td style="text-align:left;">${esc(st.name)}</td><td>${oldVal !== undefined ? oldVal : '-'}</td><td>រក្សាដើម</td></tr>`);
                    }
                } else {
                    skippedInvalid++;
                }
            });
        }

        const badgeLine = `
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:6px;font-size:0.8rem;font-weight:700;">
                <span style="color:#15803d;">✅ រួចរាល់សម្រាប់បញ្ចូល៖ ${ops.length} សិស្ស</span>
                ${clampedPreview > 0 ? `<span style="color:#b45309;">⚠️ លើសពិន្ទុពេញ (${sub.maxScore})៖ ${clampedPreview}</span>` : ''}
                ${unmatchedNames > 0 ? `<span style="color:#dc2626;">❌ រកឈ្មោះមិនឃើញ៖ ${unmatchedNames}</span>` : ''}
            </div>`;
        previewEl.innerHTML = badgeLine + `
            <div style="max-height:190px;overflow-y:auto;border:1px solid #cbd5e1;border-radius:6px;">
                <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
                    <thead>
                        <tr style="background:#f1f5f9;position:sticky;top:0;">
                            <th style="padding:4px;border-bottom:1px solid #cbd5e1;width:36px;">ល.រ</th>
                            <th style="padding:4px;border-bottom:1px solid #cbd5e1;text-align:left;">គោត្តនាម-នាម</th>
                            <th style="padding:4px;border-bottom:1px solid #cbd5e1;width:62px;">ពិន្ទុចាស់</th>
                            <th style="padding:4px;border-bottom:1px solid #cbd5e1;width:78px;">ពិន្ទុថ្មី</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml.join('') || '<tr><td colspan="4" style="padding:10px;color:#94a3b8;">គ្មានទិន្នន័យ</td></tr>'}</tbody>
                </table>
            </div>`;
        return { ops, sub, skippedHeader, skippedInvalid, unmatchedNames };
    };

    const res = await Swal.fire({
        title: '📋 Paste ពិន្ទុពី Excel តាមមុខវិជ្ជា',
        width: 640,
        html: `
            <div style="text-align:left;font-size:0.88rem;line-height:1.55;">
                <div style="background:#ecfdf5;border:1px solid #86efac;border-radius:8px;padding:8px 12px;margin-bottom:10px;color:#065f46;">
                    🎯 <b>ខែ/សម័យកាល៖</b> ${esc(periodLabel)} • ថ្នាក់ <b>${esc(HR.className)}</b> (${HR.students.length} នាក់)<br>
                    💡 Copy ជួរឈរពិន្ទុពី Excel រួច <b>Paste (Ctrl+V)</b> ខាងក្រោម ឬ <b>Ctrl+V ផ្ទាល់លើប្រឡោះក្នុងតារាង</b> ក៏បាន!
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                    <div>
                        <label style="font-weight:700;font-size:0.82rem;display:block;margin-bottom:3px;">📚 ជ្រើសរើសមុខវិជ្ជា៖</label>
                        <select id="hrPasteSubSelect" class="form-control" style="font-weight:700;">${subOpts}</select>
                    </div>
                    <div>
                        <label style="font-weight:700;font-size:0.82rem;display:block;margin-bottom:3px;">⚙️ របៀបបញ្ចូល៖</label>
                        <select id="hrPasteModeSelect" class="form-control" style="font-weight:600;">
                            <option value="ROW_ORDER">តាមលំដាប់សិស្ស (Copy ១ ជួរឈរពិន្ទុ)</option>
                            <option value="BY_NAME">ផ្គូផ្គងតាមឈ្មោះ (Copy ឈ្មោះ + ពិន្ទុ)</option>
                        </select>
                    </div>
                </div>
                <div id="hrPasteStartRowWrap" style="margin-bottom:8px;">
                    <label style="font-weight:700;font-size:0.82rem;display:block;margin-bottom:3px;">🔢 ចាប់ផ្តើមពីសិស្សលេខទី៖</label>
                    <select id="hrPasteStartRowSelect" class="form-control">${stuOpts}</select>
                </div>
                <label style="font-weight:700;font-size:0.82rem;display:block;margin-bottom:4px;">📋 បិទភ្ជាប់ទិន្នន័យពី Excel ទីនេះ (Ctrl+V)៖</label>
                <textarea id="hrPasteTextarea" class="form-control" rows="5" placeholder="ឧទាហរណ៍៖\n45\n38.5\n50\n42" style="font-family:monospace;font-size:0.85rem;resize:vertical;"></textarea>
                <label style="display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:0.8rem;color:#475569;cursor:pointer;">
                    <input type="checkbox" id="hrPasteClearBlanks" style="width:15px;height:15px;">
                    <span>សម្អាតពិន្ទុចាស់សម្រាប់ជួរដែលទទេក្នុង Excel (បើមិនធីក = រក្សាពិន្ទុដើមសុវត្ថិភាព)</span>
                </label>
                <div id="hrPastePreviewBox" style="margin-top:10px;"></div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '✅ បញ្ចូលពិន្ទុចូលតារាង',
        cancelButtonText: 'បោះបង់',
        confirmButtonColor: '#059669',
        didOpen: () => {
            ['hrPasteSubSelect', 'hrPasteModeSelect', 'hrPasteStartRowSelect', 'hrPasteClearBlanks'].forEach(id => {
                document.getElementById(id)?.addEventListener('change', buildPreview);
            });
            const ta = document.getElementById('hrPasteTextarea');
            ta?.addEventListener('input', buildPreview);
            buildPreview();
            setTimeout(() => ta?.focus(), 60);
        },
        preConfirm: () => {
            const parsed = buildPreview();
            if (!parsed.ops || parsed.ops.length === 0) {
                Swal.showValidationMessage('សូម Paste ពិន្ទុជាលេខពី Excel យ៉ាងតិច ១ សិស្ស!');
                return false;
            }
            return parsed;
        }
    });

    if (res.isConfirmed && res.value) {
        const { ops, sub, skippedHeader, skippedInvalid, unmatchedNames } = res.value;
        applyScorePasteOperations(
            period,
            ops,
            `មុខវិជ្ជា៖ ${sub.subjectName}`,
            { skippedHeader, skippedInvalid, unmatchedNames }
        );
    }
}

function makeVerticalKhmerHeaderImg(text, isBold = false, heightPx = 118, widthPx = 30, fontSizePx = 14) {
    const scale = 3; // 3x HiDPI for razor-sharp Khmer text in A3 PDF
    const c = document.createElement('canvas');
    c.width = widthPx * scale;
    c.height = heightPx * scale;
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#000000';
    ctx.font = `${isBold ? '700' : '500'} ${fontSizePx}px "Battambang", "Khmer OS Siemreap", "Kantumruy Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(widthPx / 2, heightPx / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(String(text || ''), 0, 0, heightPx - 6);
    return `<img src="${c.toDataURL('image/png')}" alt="${esc(text)}" style="width:${widthPx}px;height:${heightPx}px;display:block;margin:0 auto;">`;
}

async function downloadMoeysScoreSheetPdf() {
    if (HR.subjects.length === 0) return;
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) { printA4LandscapeDocument(); return; }

    // Ensure Khmer web fonts are fully loaded before drawing vertical canvas headers
    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
    }

    const period = document.getElementById('scorePeriodSelect').value;
    const periodKh = getScorePeriodKhmerLabel(period);
    const results = computeSinglePeriod(period);
    const totalCount = results.length;
    const femaleCount = results.filter(r => getShortGender(r.student.gender) === 'ស').length;

    // Exact A3 Landscape (415mm x 292mm => aspect 0.7036) sizing:
    // Calibrate stageW to match true rendered height/0.7036 so ALL students fit on Page 1 edge-to-edge
    // with LARGE student names (21-22px), crisp numbers (18.5-19.5px), bold rank/grade, and ZERO squishing!
    const includeFooterOnPage1 = (totalCount <= 28);
    const rowH = includeFooterOnPage1
        ? Math.max(27, Math.min(34, Math.floor(720 / Math.max(totalCount, 1))))
        : Math.max(24, Math.min(30, Math.floor(1140 / Math.max(totalCount, 1))));
    const trueRowH = Math.max(rowH, 26); // actual rendered height with borders & 21px Khmer glyph box
    const headerEstH = 205;
    const footerEstH = includeFooterOnPage1 ? 245 : 0;
    const estTotalH = headerEstH + (totalCount * trueRowH) + footerEstH + 16;
    const stageW = Math.max(1620, Math.min(2040, Math.round(estTotalH / 0.7036)));

    // Publication-grade large Khmer student names & crisp tabular numerals
    const nameFont = rowH >= 28 ? 22 : 21;
    const numFont = rowH >= 28 ? 19.5 : 18.5;
    const hdrFont = rowH >= 28 ? 18.5 : 18;
    const vHdrFont = rowH >= 28 ? 19 : 18.5;
    const nameColW = Math.max(265, Math.min(305, Math.round(stageW * 0.145)));
    const noColW = 50;
    const genColW = 52;
    const totColW = 86;
    const avgColW = 90;
    const rnkColW = 68;
    const mntColW = 68;
    const cellPad = '1px 3px';

    // 3x HiDPI canvas-rendered vertical Khmer labels (large crisp Battambang typography)
    const vTotalImg = makeVerticalKhmerHeaderImg('ពិន្ទុសរុប', true, 122, 42, vHdrFont);
    const vAvgImg = makeVerticalKhmerHeaderImg('មធ្យមភាគ', true, 122, 42, vHdrFont);
    const vRankImg = makeVerticalKhmerHeaderImg('ចំណាត់ថ្នាក់', true, 122, 42, vHdrFont);
    const vMentionImg = makeVerticalKhmerHeaderImg('និទ្ទេស', true, 122, 42, vHdrFont);
    const subImgs = HR.subjects.map(s => makeVerticalKhmerHeaderImg(s.subjectName, false, 118, 40, vHdrFont));

    const theadHtml = `
        <thead>
            <tr>
                <th rowspan="3" class="ms-shade" style="width:${noColW}px;font-size:${hdrFont}px;font-weight:700;">ល.រ</th>
                <th rowspan="3" class="ms-shade" style="width:${nameColW}px;font-size:${hdrFont + 1}px;font-weight:700;">គោត្តនាម-នាម</th>
                <th rowspan="3" class="ms-shade" style="width:${genColW}px;font-size:${hdrFont}px;font-weight:700;">ភេទ</th>
                <th colspan="${HR.subjects.length}" style="font-weight:700;font-size:${hdrFont + 1}px;background:#fff;padding:5px;">តារាងស្រង់ពិន្ទុសម្រាប់${esc(periodKh)}</th>
                <th rowspan="3" class="ms-shade" style="width:${totColW}px;padding:2px;">${vTotalImg}</th>
                <th rowspan="3" class="ms-shade" style="width:${avgColW}px;padding:2px;">${vAvgImg}</th>
                <th rowspan="3" class="ms-shade" style="width:${rnkColW}px;padding:2px;">${vRankImg}</th>
                <th rowspan="3" class="ms-shade" style="width:${mntColW}px;padding:2px;">${vMentionImg}</th>
            </tr>
            <tr>
                ${HR.subjects.map(s => `<th style="font-size:${hdrFont}px;background:#fff;padding:3px 2px;font-weight:700;">${s.maxScore != null ? s.maxScore : 0}</th>`).join('')}
            </tr>
            <tr>
                ${subImgs.map(img => `<th style="background:#fff;padding:2px 1px;">${img}</th>`).join('')}
            </tr>
        </thead>`;

    const bannerHtml = `
        <div class="moeys-top-banner" style="font-size:${hdrFont + 2}px;padding:7px 16px;margin-bottom:5px;">
            <span>តារាងស្រង់ពិន្ទុសម្រាប់${esc(periodKh)}</span>
            <span>ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</span>
            <span>-បញ្ឈប់បញ្ជីត្រឹមចំនួនសិស្ស ${totalCount}នាក់ ស្រី ${femaleCount}នាក់</span>
        </div>`;

    const colgroupHtml = `<colgroup>
        <col style="width:${noColW}px;">
        <col style="width:${nameColW}px;">
        <col style="width:${genColW}px;">
        ${HR.subjects.map(() => `<col>`).join('')}
        <col style="width:${totColW}px;">
        <col style="width:${avgColW}px;">
        <col style="width:${rnkColW}px;">
        <col style="width:${mntColW}px;">
    </colgroup>`;

    const allBodyRows = results.map((r, ri) => {
        const hasScore = (r.total !== null && r.total !== undefined);
        const totalTxt = hasScore ? (Number.isInteger(r.total) ? String(r.total) : r.total.toFixed(2)) : '0';
        const avgTxt = (r.avg !== null && r.avg !== undefined) ? r.avg.toFixed(2) : '0.00';
        const rankTxt = r.rank ? String(r.rank) : '-';
        const mentionTxt = (r.avg !== null && r.avg !== undefined && r.mention) ? r.mention.code : '-';
        return `
            <tr style="height:${rowH}px;">
                <td style="padding:${cellPad};line-height:1.18;font-size:${numFont}px;font-weight:600;">${ri + 1}</td>
                <td class="ms-name" style="position:static;box-shadow:none;font-size:${nameFont}px;font-weight:500;padding:1px 8px 1px 10px;line-height:1.18;">${esc(r.student.name)}</td>
                <td style="padding:${cellPad};line-height:1.18;font-size:${numFont}px;">${getShortGender(r.student.gender)}</td>
                ${HR.subjects.map(sub => {
                    const v = r.subScores[sub.id];
                    return `<td style="padding:${cellPad};line-height:1.18;font-size:${numFont}px;font-weight:500;">${v !== null && v !== undefined ? v : ''}</td>`;
                }).join('')}
                <td class="ms-total" style="padding:${cellPad};line-height:1.18;font-size:${numFont}px;font-weight:600;">${totalTxt}</td>
                <td class="ms-avg" style="padding:${cellPad};line-height:1.18;font-size:${numFont}px;font-weight:700;">${avgTxt}</td>
                <td class="ms-rank" style="padding:${cellPad};line-height:1.18;font-size:${numFont + 0.5}px;font-weight:700;">${rankTxt}</td>
                <td class="ms-mention" style="padding:${cellPad};line-height:1.18;font-size:${numFont + 0.5}px;font-weight:700;">${mentionTxt}</td>
            </tr>`;
    }).join('');

    const stage = document.getElementById('moeysPdfStage');
    stage.style.width = stageW + 'px';
    const page1FooterHtml = buildMoeysGradeSummaryHtml(results, {
        fontSizePx: 20,
        lineHeight: 1.85,
        sigLineHeight: 1.7,
        sigBoxHeight: 74,
        stampSize: 130,
        sigHeight: 62,
        sigMaxW: 175,
        boxWidth: 270,
        sigColMinW: 290,
        teacherSigBoxHeight: 64,
        teacherSigHeight: 60,
        teacherSigMaxW: 185
    });
    // Dedicated Page 2 (when >28 students) uses a true readable A3/A4 standard width (1360px) with large 20px text & numbers
    const page2W = 1360;
    const page2FooterHtml = buildMoeysGradeSummaryHtml(results, {
        fontSizePx: 20,
        lineHeight: 2.0,
        sigLineHeight: 1.8,
        sigBoxHeight: 82,
        stampSize: 142,
        sigHeight: 68,
        sigMaxW: 190,
        boxWidth: 300,
        sigColMinW: 320,
        teacherSigBoxHeight: 72,
        teacherSigHeight: 66,
        teacherSigMaxW: 200
    });
    let stageHtml = `
        <div class="moeys-pdf-page pdf-export-clone" data-page-width="${stageW}" style="width:${stageW}px;background:#fff;padding:4px 4px 6px 4px;box-sizing:border-box;">
            ${bannerHtml}
            <table class="moeys-score-table" style="width:100%;min-width:100%;border-collapse:collapse;table-layout:fixed;font-size:${numFont}px;">
                ${colgroupHtml}
                ${theadHtml}
                <tbody>${allBodyRows}</tbody>
            </table>
            ${includeFooterOnPage1 ? page1FooterHtml : ''}
        </div>`;
    if (!includeFooterOnPage1) {
        stageHtml += `
            <div class="moeys-pdf-page moeys-pdf-page-summary pdf-export-clone" data-page-width="${page2W}" style="width:${page2W}px;background:#fff;padding:24px 36px 28px;box-sizing:border-box;">
                <div class="moeys-top-banner" style="font-size:21px;padding:10px 18px;margin-bottom:18px;border:1.5px solid #c7d2fe;">
                    <span>សង្ខេបលទ្ធផល និងស្ថិតិនិទ្ទេស (${esc(periodKh)})</span>
                    <span>ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</span>
                    <span>សិស្សសរុប ${totalCount}នាក់ ស្រី ${femaleCount}នាក់</span>
                </div>
                <div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:16px 26px 24px;background:#ffffff;">
                    ${page2FooterHtml}
                </div>
            </div>`;
    }
    stage.innerHTML = stageHtml;

    const pages = Array.from(stage.querySelectorAll('.moeys-pdf-page'));
    // Measure actual DOM height of Page 1 and snap Page 1's captureW to exact A3 Landscape ratio (415:292 = 0.7036)
    // while keeping dedicated Page 2 at its crisp large-typography width (1360px)!
    let page1CaptureW = stageW;
    if (pages[0]) {
        const actualH = Math.ceil(pages[0].scrollHeight || 0);
        const exactW = Math.ceil(actualH / 0.7036);
        if (exactW > page1CaptureW) {
            page1CaptureW = exactW;
            stage.style.width = page1CaptureW + 'px';
            pages[0].style.width = page1CaptureW + 'px';
            pages[0].setAttribute('data-page-width', String(page1CaptureW));
        }
    }

    Swal.fire({
        title: 'កំពុងបង្កើតឯកសារ PDF (ក្រដាស A3 ផ្តេក)...',
        html: `<div id="moeysPdfProg">ទំព័រទី <b>1</b> / <b>${pages.length}</b></div>`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a3' });
        const pageW = pdf.internal.pageSize.getWidth();  // 420mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const marginX = 2.5;
        const marginY = 2.5;
        const maxW = pageW - marginX * 2; // 415mm
        const maxH = pageH - marginY * 2; // 292mm

        const canvases = [];
        for (let i = 0; i < pages.length; i++) {
            const prog = document.getElementById('moeysPdfProg');
            if (prog) prog.innerHTML = `ទំព័រទី <b>${i + 1}</b> / <b>${pages.length}</b>`;
            const pw = Number(pages[i].getAttribute('data-page-width')) || page1CaptureW;
            await ensurePdfImagesReady(pages[i]);
            const canvas = await html2canvas(pages[i], {
                scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: pw, windowWidth: pw + 40
            });
            canvases.push(canvas);
            await new Promise(r => setTimeout(r, 15));
        }

        for (let i = 0; i < canvases.length; i++) {
            const cv = canvases[i];
            const imgData = cv.toDataURL('image/jpeg', 0.96);
            // Uniform aspect-ratio fit (never vertically squish Khmer glyphs!) centered cleanly on A3 Landscape
            const ratio = Math.min(maxW / cv.width, maxH / cv.height);
            const drawW = cv.width * ratio;
            const drawH = cv.height * ratio;
            const offsetX = marginX + (maxW - drawW) / 2;
            const topY = (i === 0) ? marginY : 6;

            if (i > 0) pdf.addPage('a3', 'landscape');
            pdf.addImage(imgData, 'JPEG', offsetX, topY, drawW, drawH, undefined, 'FAST');
        }

        pdf.save(`ScoreSheet_A3_Landscape_${HR.className}_${periodKh}_${HR.academicYear}.pdf`);
        Swal.close();
    } catch (e) {
        console.error(e);
        Swal.close();
        printA4LandscapeDocument();
    } finally {
        stage.innerHTML = '';
    }
}

async function saveCurrentPeriodScores() {
    const period = document.getElementById('scorePeriodSelect').value;
    const entries = [];
    document.querySelectorAll('#scoreEntryBody .score-input').forEach(inp => {
        entries.push({
            studentId: Number(inp.getAttribute('data-sid')),
            subjectId: Number(inp.getAttribute('data-subid')),
            score: inp.value === '' ? null : parseFloat(inp.value)
        });
    });

    const res = await fetch('/api/homeroom/scores/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ className: HR.className, academicYear: HR.academicYear, period, entries })
    });
    const data = await res.json();
    if (data.success) {
        HR_LAST_SCORE_PASTE_UNDO = null;
        HR.scores = data.scores || [];
        rebuildScoreMap();
        renderScoreEntryTable();
        renderDashboardAndSubjects();
        Swal.fire({ icon: 'success', title: 'រក្សាទុកពិន្ទុជោគជ័យ!', text: `បានរក្សាទុក ${data.savedCount} ប្រឡោះពិន្ទុ`, timer: 1400, showConfirmButton: false });
    } else {
        Swal.fire('បរាជ័យ', data.error || 'មានបញ្ហាក្នុងការរក្សាទុក', 'error');
    }
}

async function openCopyHomeroomPeriodScoresModal() {
    const periodSel = document.getElementById('scorePeriodSelect');
    if (!periodSel) return;
    const targetPeriod = periodSel.value;
    const targetLabel = PERIOD_LABELS[targetPeriod] || targetPeriod;

    if (!HR.students.length || !HR.subjects.length) {
        Swal.fire('គ្មានទិន្នន័យ', 'សូមពិនិត្យបញ្ជីសិស្ស និងបញ្ជីមុខវិជ្ជានៅ Tab ១ ជាមុនសិន!', 'info');
        return;
    }

    const allPeriods = Array.from(periodSel.options)
        .map(o => ({ value: o.value, label: o.textContent.trim() }))
        .filter(p => p.value !== targetPeriod);

    // Smart default: prefer SEC (តេស្តដើមឆ្នាំ) when on M1 (ខែវិច្ឆិកា), else previous period
    const curIdx = Array.from(periodSel.options).findIndex(o => o.value === targetPeriod);
    const prevPeriod = (curIdx > 0) ? periodSel.options[curIdx - 1].value : 'SEC';
    const defaultSrc = (targetPeriod === 'M1') ? 'SEC' : (allPeriods.some(p => p.value === prevPeriod) ? prevPeriod : allPeriods[0].value);

    const periodOptsHtml = allPeriods.map(p =>
        `<option value="${esc(p.value)}" ${p.value === defaultSrc ? 'selected' : ''}>${esc(p.label)}</option>`
    ).join('');
    const subOptsHtml = `<option value="ALL">📚 គ្រប់មុខវិជ្ជាទាំងអស់ (${HR.subjects.length} មុខវិជ្ជា)</option>` +
        HR.subjects.map(s => `<option value="${s.id}">${esc(s.subjectName)} (ពេញ ${s.maxScore})</option>`).join('');

    const countSourceCells = (srcPeriod, subFilter) => {
        let count = 0;
        const subjects = (subFilter === 'ALL') ? HR.subjects : HR.subjects.filter(s => String(s.id) === String(subFilter));
        for (const st of HR.students) {
            for (const sub of subjects) {
                const v = HR.scoreMap[`${srcPeriod}_${st.id}_${sub.id}`];
                if (v !== undefined && v !== null && !Number.isNaN(v)) count++;
            }
        }
        return count;
    };

    const updateStatus = () => {
        const srcP = document.getElementById('hrCopySourcePeriod')?.value || defaultSrc;
        const subF = document.getElementById('hrCopySubjectFilter')?.value || 'ALL';
        const statusEl = document.getElementById('hrCopySourceStatus');
        const cnt = countSourceCells(srcP, subF);
        const srcLbl = PERIOD_LABELS[srcP] || srcP;
        if (statusEl) {
            if (cnt > 0) {
                statusEl.style.background = '#ecfdf5';
                statusEl.style.color = '#065f46';
                statusEl.style.borderColor = '#86efac';
                statusEl.innerHTML = `✅ រកឃើញពិន្ទុ <b>${cnt} ប្រឡោះ</b> នៅក្នុង «<b>${esc(srcLbl)}</b>» — រួចរាល់សម្រាប់ទាញចូលក្នុង ១ ឃ្លីក!`;
            } else {
                statusEl.style.background = '#fef2f2';
                statusEl.style.color = '#991b1b';
                statusEl.style.borderColor = '#fecaca';
                statusEl.innerHTML = `⚠️ មិនទាន់មានពិន្ទុដែលបានរក្សាទុកក្នុង «<b>${esc(srcLbl)}</b>» ទេ។`;
            }
        }
    };

    const result = await Swal.fire({
        title: '📋 ទាញពិន្ទុពីខែផ្សេង (១ ឃ្លីក)',
        width: 560,
        html: `
            <div style="text-align:left;font-size:0.93rem;line-height:1.6;">
                <div style="background:#eff6ff;border:1.5px solid #bfdbfe;border-radius:10px;padding:10px 14px;margin-bottom:12px;">
                    <div><b>🎯 ដាក់ចូលខែបច្ចុប្បន្ន៖</b> <span style="color:#1d4ed8;font-weight:800;">${esc(targetLabel)}</span> (ថ្នាក់ ${esc(HR.className)})</div>
                </div>

                <label for="hrCopySourcePeriod" style="display:block;font-weight:800;color:#0f172a;margin-bottom:5px;">
                    📥 ជ្រើសរើសប្រភពពិន្ទុ (ឧ. តេស្តដើមឆ្នាំ ឬខែណាមួយ)៖
                </label>
                <select id="hrCopySourcePeriod" class="form-control" style="width:100%;margin-bottom:10px;font-weight:700;">
                    ${periodOptsHtml}
                </select>

                <label for="hrCopySubjectFilter" style="display:block;font-weight:800;color:#0f172a;margin-bottom:5px;">
                    📚 មុខវិជ្ជាដែលត្រូវទាញយក៖
                </label>
                <select id="hrCopySubjectFilter" class="form-control" style="width:100%;margin-bottom:10px;font-weight:700;">
                    ${subOptsHtml}
                </select>

                <div id="hrCopySourceStatus" style="padding:9px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:0.86rem;font-weight:600;margin-bottom:12px;"></div>

                <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:9px;padding:10px 12px;margin-bottom:10px;font-size:0.86rem;">
                    <div style="font-weight:800;color:#92400e;margin-bottom:6px;">🛡️ ការពារទិន្នន័យចាស់ ១០០% (ប្រភពដើមមិនបាត់បង់ទេ)៖</div>
                    <label style="display:flex;align-items:center;gap:8px;margin-bottom:5px;cursor:pointer;">
                        <input type="radio" name="hrCopyMode" value="fill_empty" checked style="accent-color:#16a34a;width:16px;height:16px;">
                        <span><b>បំពេញតែប្រឡោះទំនេរ</b> (រក្សាពិន្ទុចាស់ដែលវាយរួចក្នុងខែនេះ)</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                        <input type="radio" name="hrCopyMode" value="overwrite" style="accent-color:#2563eb;width:16px;height:16px;">
                        <span><b>ចម្លងជំនួសទាំងអស់</b> (យកពិន្ទុពីប្រភពដាក់ជំនួសគ្រប់ប្រឡោះ)</span>
                    </label>
                </div>

                <label style="display:flex;align-items:center;gap:8px;font-weight:700;color:#065f46;font-size:0.88rem;cursor:pointer;">
                    <input type="checkbox" id="hrCopyAutoSave" checked style="accent-color:#059669;width:17px;height:17px;">
                    <span>💾 រក្សាទុកចូល Database ដោយស្វ័យប្រវត្តិភ្លាមៗ (១ ឃ្លីកចប់!)</span>
                </label>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '📋 ទាញពិន្ទុភ្លាម (១ ឃ្លីក)',
        cancelButtonText: 'បោះបង់',
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#64748b',
        didOpen: () => {
            updateStatus();
            document.getElementById('hrCopySourcePeriod')?.addEventListener('change', updateStatus);
            document.getElementById('hrCopySubjectFilter')?.addEventListener('change', updateStatus);
        },
        preConfirm: () => {
            const srcPeriod = document.getElementById('hrCopySourcePeriod')?.value || '';
            const subFilter = document.getElementById('hrCopySubjectFilter')?.value || 'ALL';
            const mode = document.querySelector('input[name="hrCopyMode"]:checked')?.value || 'fill_empty';
            const autoSave = document.getElementById('hrCopyAutoSave')?.checked ?? true;
            if (countSourceCells(srcPeriod, subFilter) === 0) {
                Swal.showValidationMessage('មិនមានពិន្ទុនៅក្នុងប្រភពនេះទេ សូមជ្រើសរើសខែផ្សេង!');
                return false;
            }
            return { srcPeriod, subFilter, mode, autoSave };
        }
    });

    if (!result.isConfirmed || !result.value) return;

    const { srcPeriod, subFilter, mode, autoSave } = result.value;
    let copied = 0;
    let skipped = 0;

    document.querySelectorAll('#scoreEntryBody .score-input').forEach(inp => {
        const sid = inp.getAttribute('data-sid');
        const subId = inp.getAttribute('data-subid');
        if (subFilter !== 'ALL' && String(subId) !== String(subFilter)) return;

        const srcVal = HR.scoreMap[`${srcPeriod}_${sid}_${subId}`];
        if (srcVal === undefined || srcVal === null || Number.isNaN(srcVal)) return;

        if (mode === 'fill_empty' && inp.value.trim() !== '') {
            skipped++;
            return;
        }
        inp.value = srcVal;
        HR.scoreMap[`${targetPeriod}_${sid}_${subId}`] = Number(srcVal);
        copied++;
    });

    if (copied === 0) {
        Swal.fire({
            icon: 'info',
            title: 'ប្រឡោះទាំងអស់មានពិន្ទុរួចហើយ!',
            text: `បានរក្សាពិន្ទុចាស់ទាំង ${skipped} ប្រឡោះដដែល។ បើចង់ចម្លងជំនួស សូមជ្រើសរើស «ចម្លងជំនួសទាំងអស់»។`
        });
        return;
    }

    if (autoSave) {
        await saveCurrentPeriodScores();
    } else {
        renderScoreEntryTable();
        Swal.fire({
            icon: 'success',
            title: `✅ បានទាញពិន្ទុ ${copied} ប្រឡោះ!`,
            text: 'សូមពិនិត្យ រួចចុច «💾 រក្សាទុកពិន្ទុទាំងអស់» ដើម្បីរក្សាទុកចូល Database។',
            timer: 2600,
            showConfirmButton: false
        });
    }
}

function exportScoresExcel() {
    const period = document.getElementById('scorePeriodSelect').value;
    const results = computeSinglePeriod(period);
    const rows = results.map((r, i) => {
        const obj = { 'ល.រ': i + 1, 'គោត្តនាម និងនាម': r.student.name, 'ភេទ': r.student.gender };
        HR.subjects.forEach(s => { obj[s.subjectName] = r.subScores[s.id] !== null ? r.subScores[s.id] : ''; });
        obj['ពិន្ទុសរុប'] = r.total !== null ? Number(r.total.toFixed(2)) : '';
        obj['មធ្យមភាគ'] = r.avg !== null ? Number(r.avg.toFixed(2)) : '';
        obj['និទ្ទេស'] = r.mention.code;
        obj['ចំណាត់ថ្នាក់'] = r.rank || '';
        return obj;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, period);
    XLSX.writeFile(wb, `Scores_${HR.className}_${period}.xlsx`);
}

function getMonthlyAttCountsForPeriod(view, student) {
    const mMap = { M1: 11, M2: 12, M3: 1, M4: 2, M5: 3, M6: 4, M7: 5, M8: 6, M9: 7, M10: 8 };
    const monthNum = mMap[view];
    if (monthNum && HR.admin && HR.admin.monthlyAtt) {
        // Parse academic year start/end to find matching YYYY-MM key in monthlyAtt
        const ayAscii = String(HR.academicYear || '').replace(/[០-៩]/g, c => '០១២៣៤៥៦៧៨៩'.indexOf(c));
        const yrs = ayAscii.match(/\d{4}/g);
        const startY = yrs && yrs.length >= 1 ? parseInt(yrs[0], 10) : new Date().getFullYear();
        const endY = yrs && yrs.length >= 2 ? parseInt(yrs[1], 10) : startY + 1;
        const targetY = (monthNum >= 11) ? startY : endY;
        const key = `${targetY}-${String(monthNum).padStart(2, '0')}`;
        const mData = HR.admin.monthlyAtt[key];
        if (mData && mData.marks) {
            let perm = 0, unex = 0;
            const prefix = `${student.id}_`;
            Object.keys(mData.marks).forEach(k => {
                if (k.startsWith(prefix)) {
                    const mk = mData.marks[k];
                    if (mk === 'ច') perm++;
                    else if (mk === 'អ') unex++;
                }
            });
            return { perm, unex, tot: perm + unex };
        }
    }
    const perm = student.absentPermission || 0;
    const unex = student.absentUnexcused || 0;
    return { perm, unex, tot: student.absentTotal != null ? student.absentTotal : (perm + unex) };
}

let HR_RANKS_VIEW_MODE = 'AUTO';
let HR_RANKS_MOBILE_SEARCH = '';
let HR_RANKS_MOBILE_FILTER = 'ALL';

function getEffectiveRankingsViewMode() {
    if (HR_RANKS_VIEW_MODE === 'CARD' || HR_RANKS_VIEW_MODE === 'SHEET') return HR_RANKS_VIEW_MODE;
    return (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'CARD' : 'SHEET';
}

function setRankingsViewMode(mode) {
    HR_RANKS_VIEW_MODE = (mode === 'CARD' || mode === 'SHEET') ? mode : 'AUTO';
    renderRankingsView();
}

function setRankingsMobileFilter(filterKey) {
    HR_RANKS_MOBILE_FILTER = filterKey || 'ALL';
    document.querySelectorAll('#rankingsMobileFilters .hm-pill-tab').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-filter') === HR_RANKS_MOBILE_FILTER);
    });
    renderRankingsMobileListOnly();
}

function onRankingsMobileSearchInput(val) {
    HR_RANKS_MOBILE_SEARCH = String(val || '');
    renderRankingsMobileListOnly();
}

function buildRankingsMobileCardsListHtml(view) {
    const q = (HR_RANKS_MOBILE_SEARCH || '').trim().toLowerCase();
    const flt = HR_RANKS_MOBILE_FILTER || 'ALL';

    if (view === 'PROMOTION') {
        const ann = computeAnnual();
        const up = ann.filter(r => r.promoted === true).sort((a, b) => (a.rank || 999) - (b.rank || 999));
        const down = ann.filter(r => r.promoted === false);
        let list = flt === 'UP' ? up : (flt === 'DOWN' ? down : [...up, ...down]);
        if (q) list = list.filter(r => String(r.student.name || '').toLowerCase().includes(q) || String(r.student.studentCode || '').toLowerCase().includes(q));
        if (!list.length) return `<div class="hm-card" style="text-align:center;color:#64748b;padding:20px;">មិនមានទិន្នន័យសិស្សត្រូវនឹងការស្វែងរកទេ</div>`;
        return list.map(r => {
            const isUp = r.promoted === true;
            const rankCls = isUp && r.rank === 1 ? 'is-top1' : (isUp && r.rank === 2 ? 'is-top2' : (isUp && r.rank === 3 ? 'is-top3' : (!isUp ? 'is-fail' : '')));
            const medal = isUp && r.rank === 1 ? '🥇' : (isUp && r.rank === 2 ? '🥈' : (isUp && r.rank === 3 ? '🥉' : (r.rank ? `#${r.rank}` : '—')));
            return `
                <div class="hm-card ${rankCls}">
                    <div class="hm-card-head">
                        <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                            <div class="hm-rank-badge">${medal}</div>
                            <div style="min-width:0;">
                                <div class="hm-card-title">${esc(r.student.name)}</div>
                                <div class="hm-card-sub">${esc(r.student.gender || '-')} ${r.student.studentCode ? '• ' + esc(r.student.studentCode) : ''}</div>
                            </div>
                        </div>
                        <span class="badge ${isUp ? 'badge-A' : 'badge-F'}" style="flex-shrink:0;">${isUp ? '✅ ឡើងថ្នាក់' : '⚠️ ត្រួតថ្នាក់'}</span>
                    </div>
                    <div class="hm-metric-grid">
                        <div class="hm-metric-box"><div class="hm-metric-lbl">មធ្យម.ឆ១</div><div class="hm-metric-val">${fmtNum(r.s1Avg)}</div></div>
                        <div class="hm-metric-box"><div class="hm-metric-lbl">មធ្យម.ឆ២</div><div class="hm-metric-val">${fmtNum(r.s2Avg)}</div></div>
                        <div class="hm-metric-box"><div class="hm-metric-lbl">ប្រចាំឆ្នាំ</div><div class="hm-metric-val ${isUp ? 'is-green' : 'is-red'}">${fmtNum(r.avg)} (${r.mention ? r.mention.code : '-'})</div></div>
                    </div>
                </div>`;
        }).join('');
    }

    if (view === 'TEACHER_RANKS') {
        const period = document.getElementById('scorePeriodSelect')?.value || 'M1';
        let stats = HR.subjects.map(sub => {
            const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
            let sumPct = 0, cnt = 0, pass = 0;
            HR.students.forEach(st => {
                const sc = HR.scoreMap[`${period}_${st.id}_${sub.id}`];
                if (sc !== undefined) {
                    const m = getSubjectMention(sc, sub.maxScore);
                    if (counts[m] !== undefined) counts[m]++;
                    const pct = (sc / sub.maxScore) * 100;
                    sumPct += pct; cnt++;
                    if (pct >= 50) pass++;
                }
            });
            return { sub, counts, cnt, pass, passPct: cnt ? (pass / cnt) * 100 : 0 };
        }).sort((a, b) => b.passPct - a.passPct);
        if (q) {
            stats = stats.filter(s => String(s.sub.subjectName || '').toLowerCase().includes(q) || String(s.sub.teacherName || '').toLowerCase().includes(q));
        }
        if (!stats.length) return `<div class="hm-card" style="text-align:center;color:#64748b;padding:20px;">មិនទាន់មានមុខវិជ្ជាត្រូវនឹងការស្វែងរកទេ</div>`;
        return stats.map((st, i) => {
            const topCls = i === 0 ? 'is-top1' : (i === 1 ? 'is-top2' : (i === 2 ? 'is-top3' : ''));
            const pct = Math.max(0, Math.min(100, st.passPct));
            return `
                <div class="hm-card ${topCls}">
                    <div class="hm-card-head">
                        <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                            <div class="hm-rank-badge">#${i + 1}</div>
                            <div style="min-width:0;">
                                <div class="hm-card-title">${esc(st.sub.subjectName)}</div>
                                <div class="hm-card-sub">👩‍🏫 ${esc(st.sub.teacherName || 'មិនទាន់កំណត់គ្រូ')}</div>
                            </div>
                        </div>
                        <div style="text-align:right;flex-shrink:0;">
                            <div style="font-size:1rem;font-weight:800;color:#1d4ed8;">${pct.toFixed(1)}%</div>
                            <div style="font-size:0.72rem;color:#64748b;font-weight:700;">ជាប់ ${st.pass}/${st.cnt}</div>
                        </div>
                    </div>
                    <div style="height:7px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                        <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#2563eb,#10b981);border-radius:999px;"></div>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;text-align:center;">
                        ${['A','B','C','D','E','F'].map(g => `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:4px 2px;"><div style="font-size:0.68rem;font-weight:800;color:#475569;">${g}</div><div style="font-size:0.84rem;font-weight:800;color:#0f172a;">${st.counts[g]}</div></div>`).join('')}
                    </div>
                </div>`;
        }).join('');
    }

    const rawResults = computeResultsForPeriod(view);
    let results = rawResults.slice().sort((a, b) => (a.rank || 9999) - (b.rank || 9999));
    const isSem = (view === 'S1' || view === 'S2');
    const isYear = (view === 'YEAR');

    if (flt === 'TOP5') results = results.filter(r => r.rank && r.rank <= 5);
    else if (flt === 'PASS') results = results.filter(r => r.avg !== null && r.avg >= 25);
    else if (flt === 'FAIL') results = results.filter(r => r.avg === null || r.avg < 25);
    if (q) results = results.filter(r => String(r.student.name || '').toLowerCase().includes(q) || String(r.student.studentCode || '').toLowerCase().includes(q));

    if (!results.length) return `<div class="hm-card" style="text-align:center;color:#64748b;padding:20px;">មិនមានសិស្សត្រូវនឹងតម្រងនេះទេ</div>`;

    return results.map(r => {
        const rankCls = r.rank === 1 ? 'is-top1' : (r.rank === 2 ? 'is-top2' : (r.rank === 3 ? 'is-top3' : ((r.avg !== null && r.avg < 25) ? 'is-fail' : '')));
        const medal = r.rank === 1 ? '🥇 ១' : (r.rank === 2 ? '🥈 ២' : (r.rank === 3 ? '🥉 ៣' : (r.rank ? `#${r.rank}` : '—')));
        const mentionCode = r.mention ? r.mention.code : '-';
        const mentionKh = r.mention ? r.mention.kh : '';
        const colsMode = document.getElementById('rankColsMode')?.value || '2';
        const isNoAttMode = (colsMode === '2_NO_ATT' || colsMode === '1_NO_ATT');
        const att = getMonthlyAttCountsForPeriod(view, r.student);
        let m1Lbl, m1Val, m2Lbl, m2Val, m3Lbl, m3Val;
        if (isYear) {
            m1Lbl = 'មធ្យម.ឆ១'; m1Val = fmtNum(r.s1Avg);
            m2Lbl = 'មធ្យម.ឆ២'; m2Val = fmtNum(r.s2Avg);
            m3Lbl = 'មធ្យម.ប្រចាំឆ្នាំ'; m3Val = fmtNum(r.avg);
        } else if (isSem) {
            m1Lbl = 'មធ្យម.ខែ'; m1Val = fmtNum(r.avgMonths);
            m2Lbl = 'ប្រឡងឆមាស'; m2Val = fmtNum(r.examAvg);
            m3Lbl = view === 'S1' ? 'មធ្យម.ឆ១' : 'មធ្យម.ឆ២'; m3Val = fmtNum(r.avg);
        } else if (isNoAttMode) {
            m1Lbl = 'ពិន្ទុសរុប'; m1Val = fmtNum(r.total);
            m2Lbl = 'ម.ភាគ'; m2Val = fmtNum(r.avg);
            m3Lbl = 'និទ្ទេស'; m3Val = mentionCode;
        } else {
            m1Lbl = 'ពិន្ទុសរុប'; m1Val = fmtNum(r.total);
            m2Lbl = 'មធ្យមភាគ'; m2Val = fmtNum(r.avg);
            m3Lbl = 'អវត្តមាន'; m3Val = `${att.tot} (ច្ប${att.perm}/អ${att.unex})`;
        }
        return `
            <div class="hm-card ${rankCls}">
                <div class="hm-card-head">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                        <div class="hm-rank-badge">${medal}</div>
                        <div style="min-width:0;">
                            <div class="hm-card-title">${esc(r.student.name)}</div>
                            <div class="hm-card-sub">ភេទ៖ ${esc(r.student.gender || '-')}</div>
                        </div>
                    </div>
                    <span class="badge badge-${mentionCode}" style="flex-shrink:0;">${mentionCode}${mentionKh ? ' • ' + mentionKh : ''}</span>
                </div>
                <div class="hm-metric-grid">
                    <div class="hm-metric-box"><div class="hm-metric-lbl">${m1Lbl}</div><div class="hm-metric-val">${m1Val}</div></div>
                    <div class="hm-metric-box"><div class="hm-metric-lbl">${m2Lbl}</div><div class="hm-metric-val ${!isSem && !isYear ? 'is-primary' : ''}">${m2Val}</div></div>
                    <div class="hm-metric-box"><div class="hm-metric-lbl">${m3Lbl}</div><div class="hm-metric-val ${(isSem || isYear) ? 'is-primary' : ''}">${m3Val}</div></div>
                </div>
            </div>`;
    }).join('');
}

function renderRankingsMobileListOnly() {
    const listEl = document.getElementById('rankingsMobileCardsList');
    if (!listEl) return;
    const view = document.getElementById('rankViewSelect')?.value || 'M1';
    listEl.innerHTML = buildRankingsMobileCardsListHtml(view);
}

function buildRankingsMobileViewHtml(view) {
    let kpiHtml = '';
    let filtersHtml = '';
    if (view === 'PROMOTION') {
        const ann = computeAnnual();
        const up = ann.filter(r => r.promoted === true);
        const down = ann.filter(r => r.promoted === false);
        kpiHtml = `
            <span class="hm-kpi-pill">👥 សរុប៖ ${ann.length} នាក់</span>
            <span class="hm-kpi-pill is-green">✅ ឡើងថ្នាក់៖ ${up.length}</span>
            <span class="hm-kpi-pill is-red">⚠️ ត្រួតថ្នាក់៖ ${down.length}</span>`;
        if (!['ALL', 'UP', 'DOWN'].includes(HR_RANKS_MOBILE_FILTER)) HR_RANKS_MOBILE_FILTER = 'ALL';
        filtersHtml = `
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'ALL' ? 'active' : ''}" data-filter="ALL" onclick="setRankingsMobileFilter('ALL')">ទាំងអស់ <span class="hm-pill-cnt">${ann.length}</span></button>
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'UP' ? 'active' : ''}" data-filter="UP" onclick="setRankingsMobileFilter('UP')">✅ ឡើងថ្នាក់ <span class="hm-pill-cnt">${up.length}</span></button>
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'DOWN' ? 'active' : ''}" data-filter="DOWN" onclick="setRankingsMobileFilter('DOWN')">⚠️ ត្រួតថ្នាក់ <span class="hm-pill-cnt">${down.length}</span></button>`;
    } else if (view === 'TEACHER_RANKS') {
        kpiHtml = `<span class="hm-kpi-pill is-blue">📚 មុខវិជ្ជាសរុប៖ ${HR.subjects.length}</span><span class="hm-kpi-pill">👥 សិស្ស៖ ${HR.students.length} នាក់</span>`;
    } else {
        const results = computeResultsForPeriod(view);
        const valid = results.filter(r => r.avg !== null);
        const passCnt = valid.filter(r => r.avg >= 25).length;
        const failCnt = results.length - passCnt;
        const passPct = valid.length ? ((passCnt / valid.length) * 100).toFixed(1) : '0.0';
        const gradeCounts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
        results.forEach(r => { if (r.mention && gradeCounts[r.mention.code] !== undefined) gradeCounts[r.mention.code]++; });
        kpiHtml = `
            <span class="hm-kpi-pill">👥 សរុប ${results.length}</span>
            <span class="hm-kpi-pill is-green">✅ ជាប់ ${passCnt} (${passPct}%)</span>
            <span class="hm-kpi-pill is-red">⚠️ ធ្លាក់ ${failCnt}</span>
            ${['A','B','C','D','E','F'].map(g => `<span class="hm-kpi-pill is-blue">${g}: ${gradeCounts[g]}</span>`).join('')}`;
        if (!['ALL', 'TOP5', 'PASS', 'FAIL'].includes(HR_RANKS_MOBILE_FILTER)) HR_RANKS_MOBILE_FILTER = 'ALL';
        filtersHtml = `
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'ALL' ? 'active' : ''}" data-filter="ALL" onclick="setRankingsMobileFilter('ALL')">ទាំងអស់ <span class="hm-pill-cnt">${results.length}</span></button>
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'TOP5' ? 'active' : ''}" data-filter="TOP5" onclick="setRankingsMobileFilter('TOP5')">🏆 Top 5</button>
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'PASS' ? 'active' : ''}" data-filter="PASS" onclick="setRankingsMobileFilter('PASS')">✅ ជាប់ <span class="hm-pill-cnt">${passCnt}</span></button>
            <button type="button" class="hm-pill-tab ${HR_RANKS_MOBILE_FILTER === 'FAIL' ? 'active' : ''}" data-filter="FAIL" onclick="setRankingsMobileFilter('FAIL')">⚠️ ធ្លាក់ <span class="hm-pill-cnt">${failCnt}</span></button>`;
    }

    return `
        <div id="rankingsMobileView" class="hm-mobile-wrap no-print">
            <div class="hm-kpi-strip">${kpiHtml}</div>
            <div class="hm-search-row">
                <input type="search" id="rankMobileSearch" class="hm-search-inp" value="${esc(HR_RANKS_MOBILE_SEARCH)}" placeholder="${view === 'TEACHER_RANKS' ? '🔍 ស្វែងរកមុខវិជ្ជា ឬឈ្មោះគ្រូ...' : '🔍 ស្វែងរកឈ្មោះសិស្ស ឬអត្តលេខ...'}" oninput="onRankingsMobileSearchInput(this.value)">
                ${filtersHtml ? `<div id="rankingsMobileFilters" class="hm-pill-tabs">${filtersHtml}</div>` : ''}
            </div>
            <div id="rankingsMobileCardsList" style="display:flex;flex-direction:column;gap:8px;">
                ${buildRankingsMobileCardsListHtml(view)}
            </div>
        </div>`;
}

async function downloadRankingA4PortraitPdf() {
    const rankSheet = document.getElementById('rankingA4Sheet');
    const detailSheet = !rankSheet ? document.querySelector('#rankingsPrintArea .rank-detail-sheet, #rankingsPrintArea .print-sheet') : null;
    const el = rankSheet || detailSheet;
    if (!el) return;
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) { printA4PortraitDocument(); return; }

    const view = document.getElementById('rankViewSelect').value;
    const viewLabel = getScorePeriodKhmerLabel(view);

    // Detailed 1-column / Promotion / Teacher-Ranks sheets use row-aware multi-page A4 Portrait pagination so text never shrinks!
    if (!rankSheet && detailSheet) {
        await downloadA4PortraitSheetPdf(detailSheet, {
            singlePage: false,
            filename: `Ranking_A4_${HR.className}_${viewLabel}_${HR.academicYear}.pdf`
        });
        return;
    }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
    }

    Swal.fire({
        title: 'កំពុងបង្កើតឯកសារ PDF (A4 បញ្ឈរ ១សន្លឹក)...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    // Capture at true A4 Portrait width (824px) instead of oversized 960px so printed letters & numbers are large, sharp, and MoEYS-standard
    const captureW = 824;
    const host = document.createElement('div');
    host.style.cssText = `position:fixed;left:-10000px;top:0;width:${captureW}px;z-index:-1;background:#ffffff;`;
    document.body.appendChild(host);

    try {
        const clone = el.cloneNode(true);
        clone.removeAttribute('id');
        clone.classList.add('pdf-export-clone');
        clone.classList.remove('hm-sheet-hidden-screen');
        clone.style.setProperty('display', 'block', 'important');
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('width', `${captureW}px`, 'important');
        clone.style.setProperty('min-width', `${captureW}px`, 'important');
        clone.style.setProperty('max-width', `${captureW}px`, 'important');
        clone.style.setProperty('padding', '12px 10px 10px', 'important');
        clone.style.setProperty('margin', '0', 'important');
        clone.style.setProperty('background-color', '#ffffff', 'important');
        clone.querySelectorAll('.no-print').forEach(n => n.remove());
        clone.querySelectorAll('.moul, .rank-hdr-moul, .rank-title-moul').forEach(n => { n.style.letterSpacing = '0px'; });
        if (typeof window.applyMoeysLogoDataUri === 'function') window.applyMoeysLogoDataUri(clone);
        host.appendChild(clone);
        await ensurePdfImagesReady(clone);

        const canvas = await html2canvas(clone, {
            scale: 2.5, useCORS: true, backgroundColor: '#ffffff', logging: false, width: captureW, windowWidth: captureW + 40
        });

        const pdf = new JsPdfCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 210mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const margin = 3.5;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        const imgData = canvas.toDataURL('image/jpeg', 0.96);
        const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const offsetX = margin + (maxW - drawW) / 2;

        pdf.addImage(imgData, 'JPEG', offsetX, margin, drawW, drawH, undefined, 'FAST');
        pdf.save(`Ranking_A4_${HR.className}_${viewLabel}_${HR.academicYear}.pdf`);
        Swal.close();
    } catch (e) {
        console.error(e);
        Swal.close();
        printA4PortraitDocument();
    } finally {
        host.remove();
    }
}

// ==================== TAB 3: RANKINGS, SEMESTERS, PROMOTION & TEACHER RANKS ====================
function renderRankingsView() {
    const view = document.getElementById('rankViewSelect').value;
    const colsMode = document.getElementById('rankColsMode').value;
    const area = document.getElementById('rankingsPrintArea');
    const mode = getEffectiveRankingsViewMode();
    const btnCard = document.getElementById('rankBtnViewCard');
    const btnSheet = document.getElementById('rankBtnViewSheet');
    if (btnCard) btnCard.classList.toggle('active', mode === 'CARD');
    if (btnSheet) btnSheet.classList.toggle('active', mode === 'SHEET');

    const officialSheetHtml = buildRankingsOfficialSheetHtml(view, colsMode);
    if (mode === 'CARD') {
        area.innerHTML = `
            ${buildRankingsMobileViewHtml(view)}
            <div id="rankingsSheetWrap" class="hm-sheet-scroll-wrap hm-sheet-hidden-screen">
                ${officialSheetHtml}
            </div>`;
    } else {
        area.innerHTML = `
            <div class="hm-swipe-hint no-print">
                <span>👆 អូសទៅឆ្វេង-ស្តាំ ដើម្បីមើលតារាង A4 ពេញ ឬចុច «📱 ទម្រង់ទូរស័ព្ទ» ដើម្បីមើលងាយស្រួលលើទូរស័ព្ទ</span>
            </div>
            <div id="rankingsSheetWrap" class="hm-sheet-scroll-wrap">
                ${officialSheetHtml}
            </div>`;
    }
}

function buildRankingsOfficialSheetHtml(view, colsMode) {

    if (view === 'PROMOTION') {
        const ann = computeAnnual();
        const up = ann.filter(r => r.promoted === true).sort((a, b) => (a.rank || 999) - (b.rank || 999));
        const down = ann.filter(r => r.promoted === false);
        return `
            <div class="print-sheet rank-detail-sheet">
                ${getOfficialHeader('បញ្ជីឈ្មោះសិស្សឡើងថ្នាក់ និងត្រួតថ្នាក់ប្រចាំឆ្នាំសិក្សា', `សិស្សឡើងថ្នាក់៖ ${up.length} នាក់ | សិស្សត្រួតថ្នាក់៖ ${down.length} នាក់`)}
                <h4 style="color:#15803d;margin:10px 0 6px;">✅ ១. បញ្ជីឈ្មោះសិស្សត្រូវឡើងថ្នាក់ (${up.length} នាក់)</h4>
                <table class="hr-table">
                    <thead><tr><th>ល.រ</th><th>អត្តលេខ</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th><th>មធ្យម.ឆ១</th><th>មធ្យម.ឆ២</th><th>មធ្យម.ប្រចាំឆ្នាំ</th><th>និទ្ទេស</th><th>ចំណាត់ថ្នាក់</th></tr></thead>
                    <tbody>
                        ${up.length ? up.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.student.studentCode)}</td><td class="text-left" style="font-weight:700;">${esc(r.student.name)}</td><td>${esc(r.student.gender)}</td><td>${fmtNum(r.s1Avg)}</td><td>${fmtNum(r.s2Avg)}</td><td style="font-weight:800;color:#15803d;">${fmtNum(r.avg)}</td><td><span class="badge badge-${r.mention.code}">${r.mention.code} (${r.mention.kh})</span></td><td style="font-weight:800;">${r.rank}</td></tr>`).join('') : '<tr><td colspan="9">មិនទាន់មានទិន្នន័យ</td></tr>'}
                    </tbody>
                </table>
                <h4 style="color:#b91c1c;margin:18px 0 6px;">⚠️ ២. បញ្ជីឈ្មោះសិស្សត្រួតថ្នាក់ (${down.length} នាក់)</h4>
                <table class="hr-table">
                    <thead><tr><th>ល.រ</th><th>អត្តលេខ</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th><th>មធ្យម.ឆ១</th><th>មធ្យម.ឆ២</th><th>មធ្យម.ប្រចាំឆ្នាំ</th><th>និទ្ទេស</th><th>ផ្សេងៗ</th></tr></thead>
                    <tbody>
                        ${down.length ? down.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.student.studentCode)}</td><td class="text-left" style="font-weight:700;">${esc(r.student.name)}</td><td>${esc(r.student.gender)}</td><td>${fmtNum(r.s1Avg)}</td><td>${fmtNum(r.s2Avg)}</td><td style="font-weight:800;color:#b91c1c;">${fmtNum(r.avg)}</td><td><span class="badge badge-${r.mention.code}">${r.mention.code}</span></td><td>ត្រួតថ្នាក់</td></tr>`).join('') : '<tr><td colspan="9">គ្មានសិស្សត្រួតថ្នាក់</td></tr>'}
                    </tbody>
                </table>
                ${getOfficialFooter()}
            </div>`;
    }

    if (view === 'TEACHER_RANKS') {
        const period = document.getElementById('scorePeriodSelect').value || 'M1';
        const stats = HR.subjects.map(sub => {
            const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
            let sumPct = 0, cnt = 0, pass = 0;
            HR.students.forEach(st => {
                const sc = HR.scoreMap[`${period}_${st.id}_${sub.id}`];
                if (sc !== undefined) {
                    const m = getSubjectMention(sc, sub.maxScore);
                    if (counts[m] !== undefined) counts[m]++;
                    const pct = (sc / sub.maxScore) * 100;
                    sumPct += pct; cnt++;
                    if (pct >= 50) pass++;
                }
            });
            return { sub, counts, cnt, pass, passPct: cnt ? (pass / cnt) * 100 : 0, avgPct: cnt ? (sumPct / cnt) : 0 };
        }).sort((a, b) => b.passPct - a.passPct);

        return `
            <div class="print-sheet rank-detail-sheet">
                ${getOfficialHeader('តារាងរាប់និទ្ទេសតាមមុខវិជ្ជា និងចំណាត់ថ្នាក់គ្រូមុខវិជ្ជា', `ប្រចាំ ${PERIOD_LABELS[period] || period}`)}
                <table class="hr-table">
                    <thead>
                        <tr><th>ចំណាត់ថ្នាក់</th><th>មុខវិជ្ជា</th><th>គ្រូបង្រៀន</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>សិស្សជាប់</th><th>ភាគរយជាប់ (%)</th></tr>
                    </thead>
                    <tbody>
                        ${stats.map((st, i) => `
                            <tr>
                                <td style="font-weight:800;">${i + 1}</td>
                                <td class="text-left" style="font-weight:700;">${esc(st.sub.subjectName)}</td>
                                <td class="text-left">${esc(st.sub.teacherName || '-')}</td>
                                <td>${st.counts.A}</td><td>${st.counts.B}</td><td>${st.counts.C}</td><td>${st.counts.D}</td><td>${st.counts.E}</td><td>${st.counts.F}</td>
                                <td>${st.pass}/${st.cnt}</td>
                                <td style="font-weight:800;color:#1d4ed8;">${st.passPct.toFixed(1)}%</td>
                            </tr>`).join('')}
                    </tbody>
                </table>
                ${getOfficialFooter()}
            </div>`;
    }

    const rawResults = computeResultsForPeriod(view);
    const results = rawResults.slice().sort((a, b) => (a.rank || 9999) - (b.rank || 9999));
    const periodKh = getScorePeriodKhmerLabel(view);
    const title = `តារាងចំណាត់ថ្នាក់សិស្ស ${PERIOD_LABELS[view] || view}`;
    const valid = results.filter(r => r.avg !== null);
    const passCount = valid.filter(r => r.avg >= 25).length;
    const subtitle = `សិស្សសរុប៖ ${results.length} នាក់ | ជាប់មធ្យមភាគ៖ ${passCount} នាក់ (${valid.length ? ((passCount / valid.length) * 100).toFixed(1) : 0}%)`;

    const isTwoCol = (colsMode === '2' || colsMode === '2_NO_ATT');
    const isNoAttMode = (colsMode === '2_NO_ATT' || colsMode === '1_NO_ATT');

    if (isTwoCol) {
        const isSem1 = (view === 'S1');
        const isSem2 = (view === 'S2');
        const isYear = (view === 'YEAR');
        const isSemOrYear = (isSem1 || isSem2 || isYear);

        // Always sort by Rank ascending (1, 2, 3...) for Monthly, Semester 1/2, and Annual rankings
        const list = results;
        const half = Math.ceil(list.length / 2);
        const leftList = list.slice(0, half);
        const rightList = list.slice(half);
        const cfg = HR.admin.config || {};
        const ministry = cfg.ministry || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        // Calibrated for true A4 Portrait aspect (824x1165) so 1 full sheet fills A4 edge-to-edge with zero downscaling
        const rkRowH = Math.max(24, Math.min(34, Math.floor(645 / Math.max(half, 1))));

        const headingPeriod = isSem1 ? 'ប្រចាំឆមាសទី១'
            : isSem2 ? 'ប្រចាំឆមាសទី២'
            : isYear ? 'ប្រចាំឆ្នាំសិក្សា'
            : periodKh;

        if (isSemOrYear) {
            const col4Label = isYear ? 'ម.ឆ១' : 'ម.ខែ';
            const col5Label = isYear ? 'ម.ឆ២' : (isSem1 ? 'ម.ឆ១' : 'ម.ឆ២');
            const col6Label = isYear ? 'ម.ប្រឆ្នាំ' : (isSem1 ? 'ម.ប្រឆ១' : 'ម.ប្រឆ២');

            const renderSemCells = (r, no, isRightStart) => {
                const midCls = isRightStart ? 'rk-mid-border' : '';
                if (!r) {
                    return `<td class="${midCls}"></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>`;
                }
                const c4 = isYear ? r.s1Avg : r.avgMonths;
                const c5 = isYear ? r.s2Avg : r.examAvg;
                const c6 = r.avg;
                const fmt2 = v => (v !== null && v !== undefined) ? Number(v).toFixed(2) : '0.00';
                const rankTxt = r.rank ? String(r.rank) : '-';
                const mentionTxt = (c6 !== null && c6 !== undefined && r.mention) ? r.mention.code : '-';
                const tailCols = isNoAttMode
                    ? `<td class="rk-mention">${mentionTxt}</td><td class="rk-rank">${rankTxt}</td>`
                    : `<td class="rk-rank">${rankTxt}</td><td class="rk-mention">${mentionTxt}</td>`;
                return `
                    <td class="rk-no ${midCls}">${no}</td>
                    <td class="rk-name">${esc(r.student.name)}</td>
                    <td class="rk-num">${getShortGender(r.student.gender)}</td>
                    <td class="rk-num">${fmt2(c4)}</td>
                    <td class="rk-num">${fmt2(c5)}</td>
                    <td class="rk-avg">${fmt2(c6)}</td>
                    ${tailCols}`;
            };

            let rowsHtml = '';
            for (let i = 0; i < half; i++) {
                rowsHtml += `<tr style="height:${rkRowH}px;">${renderSemCells(leftList[i], i + 1, false)}${renderSemCells(rightList[i] || null, half + i + 1, true)}</tr>`;
            }

            const semTailColWidths = isNoAttMode
                ? '<col style="width:4.875%;"><col style="width:5.125%;">'
                : '<col style="width:5.125%;"><col style="width:4.875%;">';
            const semColgroup = `<colgroup>
                <col style="width:3.25%;"><col style="width:17.0%;"><col style="width:3.25%;"><col style="width:5.25%;"><col style="width:5.25%;"><col style="width:6.0%;">${semTailColWidths}
                <col style="width:3.25%;"><col style="width:17.0%;"><col style="width:3.25%;"><col style="width:5.25%;"><col style="width:5.25%;"><col style="width:6.0%;">${semTailColWidths}
            </colgroup>`;
            const semTailHeads = isNoAttMode
                ? '<th>និទ្ទេស</th><th>ចំ.ថ្នាក់</th>'
                : '<th>ចំ.ថ្នាក់</th><th>និទ្ទេស</th>';

            return `
                <div id="rankingA4Sheet" class="rank-a4-sheet">
                    <div style="text-align:center;color:#000;line-height:1.6;">
                        <div class="moul rank-hdr-moul">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul rank-hdr-moul">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                        <div style="font-size:12px;letter-spacing:3px;margin-top:-2px;">~❖~</div>
                    </div>
                    <div style="text-align:left;color:#000;margin-top:-44px;margin-bottom:6px;line-height:1.65;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(46)}
                            <div class="moul rank-hdr-moul">${esc(ministry)}</div>
                            <div class="moul rank-hdr-moul">${esc(school)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;color:#000;margin:4px 0 9px;line-height:1.65;">
                        <div class="moul rank-title-moul">ចំណាត់ថ្នាក់សម្រាប់ ${esc(headingPeriod)}</div>
                        <div class="moul rank-title-moul">ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                    </div>
                    <table class="rank-a4-table">
                        ${semColgroup}
                        <thead>
                            <tr style="height:36px;">
                                <th>ល.រ</th>
                                <th>គោត្តនាម-នាម</th>
                                <th>ភេទ</th>
                                <th>${col4Label}</th>
                                <th>${col5Label}</th>
                                <th>${col6Label}</th>
                                ${semTailHeads}
                                <th class="rk-mid-border">ល.រ</th>
                                <th>គោត្តនាម-នាម</th>
                                <th>ភេទ</th>
                                <th>${col4Label}</th>
                                <th>${col5Label}</th>
                                <th>${col6Label}</th>
                                ${semTailHeads}
                            </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                    ${buildMoeysGradeSummaryHtml(list)}
                </div>`;
        }

        // NEW Format: 2-Column A4 Portrait Monthly Ranking Sheet WITHOUT Absence (ច្ប/អច្ប/សរុប), WITH និទ្ទេស between ម.ភាគ and ចំ.ថ្នាក់
        if (isNoAttMode) {
            const renderNoAttCells = (r, no, isRightStart) => {
                const midCls = isRightStart ? 'rk-mid-border' : '';
                if (!r) {
                    return `<td class="${midCls}"></td><td></td><td></td><td></td><td></td><td></td><td></td>`;
                }
                const hasScore = (r.total !== null && r.total !== undefined);
                const totalTxt = hasScore ? (Number.isInteger(r.total) ? String(r.total) : r.total.toFixed(1)) : '0';
                const avgTxt = (r.avg !== null && r.avg !== undefined) ? r.avg.toFixed(2) : '0.00';
                const mentionTxt = (r.avg !== null && r.avg !== undefined && r.mention) ? r.mention.code : '-';
                const rankTxt = r.rank ? String(r.rank) : '-';
                return `
                    <td class="rk-no ${midCls}">${no}</td>
                    <td class="rk-name">${esc(r.student.name)}</td>
                    <td class="rk-num">${getShortGender(r.student.gender)}</td>
                    <td class="rk-num">${totalTxt}</td>
                    <td class="rk-avg">${avgTxt}</td>
                    <td class="rk-mention">${mentionTxt}</td>
                    <td class="rk-rank">${rankTxt}</td>`;
            };

            let rowsHtml = '';
            for (let i = 0; i < half; i++) {
                const lItem = leftList[i];
                const rItem = rightList[i] || null;
                rowsHtml += `<tr style="height:${rkRowH}px;">${renderNoAttCells(lItem, i + 1, false)}${renderNoAttCells(rItem, half + i + 1, true)}</tr>`;
            }

            const noAttColgroup = `<colgroup>
                <col style="width:3.5%;"><col style="width:20.5%;"><col style="width:3.5%;"><col style="width:6.5%;"><col style="width:6.0%;"><col style="width:5.0%;"><col style="width:5.0%;">
                <col style="width:3.5%;"><col style="width:20.5%;"><col style="width:3.5%;"><col style="width:6.5%;"><col style="width:6.0%;"><col style="width:5.0%;"><col style="width:5.0%;">
            </colgroup>`;

            return `
                <div id="rankingA4Sheet" class="rank-a4-sheet">
                    <div style="text-align:center;color:#000;line-height:1.6;">
                        <div class="moul rank-hdr-moul">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul rank-hdr-moul">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                        <div style="font-size:12px;letter-spacing:3px;margin-top:-2px;">~❖~</div>
                    </div>
                    <div style="text-align:left;color:#000;margin-top:-44px;margin-bottom:6px;line-height:1.65;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(46)}
                            <div class="moul rank-hdr-moul">${esc(ministry)}</div>
                            <div class="moul rank-hdr-moul">${esc(school)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;color:#000;margin:4px 0 9px;line-height:1.65;">
                        <div class="moul rank-title-moul">ចំណាត់ថ្នាក់សម្រាប់ ${esc(periodKh)}</div>
                        <div class="moul rank-title-moul">ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                    </div>
                    <table class="rank-a4-table is-monthly-noatt">
                        ${noAttColgroup}
                        <thead>
                            <tr style="height:36px;">
                                <th>ល.រ</th>
                                <th>គោត្តនាម-នាម</th>
                                <th>ភេទ</th>
                                <th>ពិន្ទុសរុប</th>
                                <th>ម.ភាគ</th>
                                <th>និទ្ទេស</th>
                                <th>ចំ.ថ្នាក់</th>
                                <th class="rk-mid-border">ល.រ</th>
                                <th>គោត្តនាម-នាម</th>
                                <th>ភេទ</th>
                                <th>ពិន្ទុសរុប</th>
                                <th>ម.ភាគ</th>
                                <th>និទ្ទេស</th>
                                <th>ចំ.ថ្នាក់</th>
                            </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                    ${buildMoeysGradeSummaryHtml(list)}
                </div>`;
        }

        // Official MoEYS 1-Page A4 Portrait 2-Column Side-by-Side Monthly Ranking Sheet (Exact PDF Format)
        const renderCells = (r, no, isRightStart) => {
            const midCls = isRightStart ? 'rk-mid-border' : '';
            if (!r) {
                return `<td class="${midCls}"></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>`;
            }
            const hasScore = (r.total !== null && r.total !== undefined);
            const totalTxt = hasScore ? (Number.isInteger(r.total) ? String(r.total) : r.total.toFixed(1)) : '0';
            const avgTxt = (r.avg !== null && r.avg !== undefined) ? r.avg.toFixed(2) : '0.00';
            const rankTxt = r.rank ? String(r.rank) : '-';
            const att = getMonthlyAttCountsForPeriod(view, r.student);
            return `
                <td class="rk-no ${midCls}">${no}</td>
                <td class="rk-name">${esc(r.student.name)}</td>
                <td class="rk-num">${getShortGender(r.student.gender)}</td>
                <td class="rk-num">${totalTxt}</td>
                <td class="rk-avg">${avgTxt}</td>
                <td class="rk-rank">${rankTxt}</td>
                <td class="rk-num">${att.perm}</td>
                <td class="rk-num">${att.unex}</td>
                <td class="rk-num">${att.tot}</td>`;
        };

        let rowsHtml = '';
        for (let i = 0; i < half; i++) {
            const lItem = leftList[i];
            const rItem = rightList[i] || null;
            rowsHtml += `<tr style="height:${rkRowH}px;">${renderCells(lItem, i + 1, false)}${renderCells(rItem, half + i + 1, true)}</tr>`;
        }

        const colgroup = `<colgroup>
            <col style="width:3.125%;"><col style="width:16.0%;"><col style="width:3.125%;"><col style="width:5.75%;"><col style="width:5.625%;"><col style="width:5.125%;"><col style="width:3.625%;"><col style="width:3.875%;"><col style="width:3.75%;">
            <col style="width:3.125%;"><col style="width:16.0%;"><col style="width:3.125%;"><col style="width:5.75%;"><col style="width:5.625%;"><col style="width:5.125%;"><col style="width:3.625%;"><col style="width:3.875%;"><col style="width:3.75%;">
        </colgroup>`;

        return `
            <div id="rankingA4Sheet" class="rank-a4-sheet">
                <div style="text-align:center;color:#000;line-height:1.6;">
                    <div class="moul rank-hdr-moul">ព្រះរាជាណាចក្រកម្ពុជា</div>
                    <div class="moul rank-hdr-moul">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    <div style="font-size:12px;letter-spacing:3px;margin-top:-2px;">~❖~</div>
                </div>
                <div style="text-align:left;color:#000;margin-top:-44px;margin-bottom:6px;line-height:1.65;">
                    <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                        ${getMoeysLogoHtml(46)}
                        <div class="moul rank-hdr-moul">${esc(ministry)}</div>
                        <div class="moul rank-hdr-moul">${esc(school)}</div>
                    </div>
                </div>
                <div style="text-align:center;color:#000;margin:4px 0 9px;line-height:1.65;">
                    <div class="moul rank-title-moul">ចំណាត់ថ្នាក់សម្រាប់ ${esc(periodKh)}</div>
                    <div class="moul rank-title-moul">ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                </div>
                <table class="rank-a4-table is-monthly">
                    ${colgroup}
                    <thead>
                        <tr>
                            <th rowspan="2">ល.រ</th>
                            <th rowspan="2">គោត្តនាម-នាម</th>
                            <th rowspan="2">ភេទ</th>
                            <th rowspan="2">ពិន្ទុសរុប</th>
                            <th rowspan="2">ម.ភាគ</th>
                            <th rowspan="2">ចំ.ថ្នាក់</th>
                            <th colspan="3">អវត្តមាន</th>
                            <th rowspan="2" class="rk-mid-border">ល.រ</th>
                            <th rowspan="2">គោត្តនាម-នាម</th>
                            <th rowspan="2">ភេទ</th>
                            <th rowspan="2">ពិន្ទុសរុប</th>
                            <th rowspan="2">ម.ភាគ</th>
                            <th rowspan="2">ចំ.ថ្នាក់</th>
                            <th colspan="3">អវត្តមាន</th>
                        </tr>
                        <tr>
                            <th>ច្ប</th><th>អច្ប</th><th>សរុប</th>
                            <th>ច្ប</th><th>អច្ប</th><th>សរុប</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
                ${buildMoeysGradeSummaryHtml(list)}
            </div>`;
    }

    const extraColsHead = view === 'S1' || view === 'S2'
        ? '<th>មធ្យម.ខែ</th><th>ប្រឡងឆមាស</th>'
        : view === 'YEAR' ? '<th>មធ្យម.ឆ១</th><th>មធ្យម.ឆ២</th>' : '<th>ពិន្ទុសរុប</th>';

    if (isNoAttMode) {
        return `
            <div class="print-sheet rank-detail-sheet">
                ${getOfficialHeader(title, subtitle)}
                <table class="hr-table">
                    <thead>
                        <tr><th>ល.រ</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th>${extraColsHead}<th>ម.ភាគ</th><th>និទ្ទេស</th><th>ចំ.ថ្នាក់</th></tr>
                    </thead>
                    <tbody>
                        ${results.map((r, i) => {
                            const extraCols = view === 'S1' || view === 'S2'
                                ? `<td>${fmtNum(r.avgMonths)}</td><td>${fmtNum(r.examAvg)}</td>`
                                : view === 'YEAR' ? `<td>${fmtNum(r.s1Avg)}</td><td>${fmtNum(r.s2Avg)}</td>`
                                : `<td>${fmtNum(r.total)}</td>`;
                            return `<tr>
                                <td>${i + 1}</td>
                                <td class="text-left" style="font-weight:700;">${esc(r.student.name)}</td>
                                <td>${esc(r.student.gender)}</td>
                                ${extraCols}
                                <td style="font-weight:700;color:#1d4ed8;">${fmtNum(r.avg)}</td>
                                <td><span class="badge badge-${r.mention.code}">${r.mention.code} (${r.mention.kh})</span></td>
                                <td style="font-weight:700;color:#dc2626;">${r.rank || '-'}</td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
                ${getOfficialFooter()}
            </div>`;
    }

    return `
        <div class="print-sheet rank-detail-sheet">
            ${getOfficialHeader(title, subtitle)}
            <table class="hr-table">
                <thead>
                    <tr><th>ចំណាត់ថ្នាក់</th><th>គោត្តនាម និងនាម</th><th>ភេទ</th>${extraColsHead}<th>មធ្យមភាគ</th><th>និទ្ទេស</th><th>ច្បាប់</th><th>អត់ច្បាប់</th><th>អវត្ត.សរុប</th></tr>
                </thead>
                <tbody>
                    ${results.map(r => {
                        const extraCols = view === 'S1' || view === 'S2'
                            ? `<td>${fmtNum(r.avgMonths)}</td><td>${fmtNum(r.examAvg)}</td>`
                            : view === 'YEAR' ? `<td>${fmtNum(r.s1Avg)}</td><td>${fmtNum(r.s2Avg)}</td>`
                            : `<td>${fmtNum(r.total)}</td>`;
                        return `<tr>
                            <td style="font-weight:700;color:#dc2626;">${r.rank || '-'}</td>
                            <td class="text-left" style="font-weight:700;">${esc(r.student.name)}</td>
                            <td>${esc(r.student.gender)}</td>
                            ${extraCols}
                            <td style="font-weight:700;color:#1d4ed8;">${fmtNum(r.avg)}</td>
                            <td><span class="badge badge-${r.mention.code}">${r.mention.code} (${r.mention.kh})</span></td>
                            <td>${r.student.absentPermission || 0}</td>
                            <td>${r.student.absentUnexcused || 0}</td>
                            <td style="font-weight:700;">${r.student.absentTotal || 0}</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
            ${getOfficialFooter()}
        </div>`;
}

function exportRankingsExcel() {
    const view = document.getElementById('rankViewSelect').value;
    const colsMode = document.getElementById('rankColsMode')?.value || '2';
    const isNoAttMode = (colsMode === '2_NO_ATT' || colsMode === '1_NO_ATT');
    const results = computeResultsForPeriod(view === 'PROMOTION' || view === 'TEACHER_RANKS' ? 'YEAR' : view)
        .sort((a, b) => (a.rank || 9999) - (b.rank || 9999));
    const rows = results.map((r, i) => {
        if (isNoAttMode) {
            const base = {
                'ល.រ': i + 1,
                'អត្តលេខ': r.student.studentCode,
                'គោត្តនាម និងនាម': r.student.name,
                'ភេទ': r.student.gender
            };
            if (view === 'S1' || view === 'S2') {
                base['ម.ខែ'] = r.avgMonths !== null && r.avgMonths !== undefined ? Number(r.avgMonths.toFixed(2)) : '';
                base[view === 'S1' ? 'ម.ឆ១' : 'ម.ឆ២'] = r.examAvg !== null && r.examAvg !== undefined ? Number(r.examAvg.toFixed(2)) : '';
            } else if (view === 'YEAR') {
                base['ម.ឆ១'] = r.s1Avg !== null && r.s1Avg !== undefined ? Number(r.s1Avg.toFixed(2)) : '';
                base['ម.ឆ២'] = r.s2Avg !== null && r.s2Avg !== undefined ? Number(r.s2Avg.toFixed(2)) : '';
            } else {
                base['ពិន្ទុសរុប'] = r.total !== null && r.total !== undefined ? Number(r.total.toFixed(2)) : '';
            }
            base['ម.ភាគ'] = r.avg !== null && r.avg !== undefined ? Number(r.avg.toFixed(2)) : '';
            base['និទ្ទេស'] = r.mention ? r.mention.code : '';
            base['ចំ.ថ្នាក់'] = r.rank || '';
            base['ផ្សេងៗ'] = r.mention ? r.mention.kh : '';
            return base;
        }
        return {
            'ចំណាត់ថ្នាក់': r.rank || '',
            'អត្តលេខ': r.student.studentCode,
            'គោត្តនាម និងនាម': r.student.name,
            'ភេទ': r.student.gender,
            'មធ្យមភាគ': r.avg !== null ? Number(r.avg.toFixed(2)) : '',
            'និទ្ទេស': r.mention.code,
            'ផ្សេងៗ': r.mention.kh,
            'អវត្តមានមានច្បាប់': r.student.absentPermission || 0,
            'អវត្តមានគ្មានច្បាប់': r.student.absentUnexcused || 0,
            'អវត្តមានសរុប': r.student.absentTotal || 0
        };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rankings');
    XLSX.writeFile(wb, `Rankings_${HR.className}_${view}${isNoAttMode ? '_NoAtt' : ''}.xlsx`);
}

// ==================== TAB 4: HONOR ROLL (3 OFFICIAL PDF TEMPLATES) & CERTIFICATES ====================
function buildHonorKbachClassicBorderSvg() {
    const stamps = [];
    // Top & bottom floral edge rows (every 18px)
    for (let x = 18; x <= 822; x += 18) {
        stamps.push(`<use href="#khBorderFlorets" x="${x}" y="15"/>`);
        stamps.push(`<use href="#khBorderFlorets" x="${x}" y="1155"/>`);
    }
    // Left & right floral edge columns (every 18px, skipping corners already placed)
    for (let y = 33; y <= 1137; y += 18) {
        stamps.push(`<use href="#khBorderFlorets" x="18" y="${y}"/>`);
        stamps.push(`<use href="#khBorderFlorets" x="822" y="${y}"/>`);
    }
    return `
        <svg class="honor-kbach-border-svg" viewBox="0 0 840 1170" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <g id="khBorderFlorets">
                    <path d="M-8,-4 C-5,-7 -2,-5 0,0 C-5,-2 -7,-1 -8,-4 Z" fill="#65a30d"/>
                    <path d="M8,4 C5,7 2,5 0,0 C5,2 7,1 8,4 Z" fill="#65a30d"/>
                    <path d="M-8,4 C-5,7 -2,5 0,0 C-5,2 -7,1 -8,4 Z" fill="#4d7c0f"/>
                    <path d="M8,-4 C5,-7 2,-5 0,0 C5,-2 7,-1 8,-4 Z" fill="#4d7c0f"/>
                    <ellipse cx="0" cy="-5.2" rx="2.4" ry="4.2" fill="#dc2626"/>
                    <ellipse cx="0" cy="5.2" rx="2.4" ry="4.2" fill="#dc2626"/>
                    <ellipse cx="-5.2" cy="0" rx="4.2" ry="2.4" fill="#b91c1c"/>
                    <ellipse cx="5.2" cy="0" rx="4.2" ry="2.4" fill="#b91c1c"/>
                    <ellipse cx="-3.6" cy="-3.6" rx="2.1" ry="3.4" transform="rotate(-45 -3.6 -3.6)" fill="#ef4444"/>
                    <ellipse cx="3.6" cy="-3.6" rx="2.1" ry="3.4" transform="rotate(45 3.6 -3.6)" fill="#ef4444"/>
                    <ellipse cx="-3.6" cy="3.6" rx="2.1" ry="3.4" transform="rotate(45 -3.6 3.6)" fill="#ef4444"/>
                    <ellipse cx="3.6" cy="3.6" rx="2.1" ry="3.4" transform="rotate(-45 3.6 3.6)" fill="#ef4444"/>
                    <circle cx="0" cy="0" r="2.7" fill="#fde047" stroke="#b45309" stroke-width="0.7"/>
                </g>
            </defs>
            ${stamps.join('')}
        </svg>`;
}

function buildHonorKbachClassicSlot(item, rankNum) {
    const khRank = toKhmerNum(rankNum);
    const nameText = item && item.student ? item.student.name : '..........................';
    const gradId = `kbGold_${rankNum}`;
    const numGradId = `kbNum_${rankNum}`;

    // Left ornate Khmer kbach floral scroll bracket (mirrored cleanly for right edge)
    const leftKbachBracket = `
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
            <!-- Outer main sweeping C-scroll -->
            <path d="M56,12 C34,10 20,16 20,27 C20,35 28,38 33,34 C37,30 34,24 29,25" stroke="#155e75" stroke-width="3.2"/>
            <path d="M56,84 C34,86 20,80 20,69 C20,61 28,58 33,62 C37,66 34,72 29,71" stroke="#155e75" stroke-width="3.2"/>
            <!-- Center blooming Khmer kbach rosette & outer flames -->
            <path d="M22,29 C10,33 6,41 11,48 C6,55 10,63 22,67" stroke="#0e7490" stroke-width="3"/>
            <path d="M26,37 C17,40 15,45 19,48 C15,51 17,56 26,59" stroke="#164e63" stroke-width="2.6"/>
            <path d="M36,24 C45,30 47,40 40,48 C47,56 45,66 36,72" stroke="#0e7490" stroke-width="2.2"/>
            <!-- Decorative Khmer teardrop kbach petals -->
            <path d="M51,14 C46,6 37,5 32,10 C39,10 43,14 44,18 Z" fill="#0e7490"/>
            <path d="M51,82 C46,90 37,91 32,86 C39,86 43,82 44,78 Z" fill="#0e7490"/>
            <path d="M18,22 C11,17 6,21 8,28 C12,24 15,25 19,27 Z" fill="#155e75"/>
            <path d="M18,74 C11,79 6,75 8,68 C12,72 15,71 19,69 Z" fill="#155e75"/>
            <path d="M11,48 C4,45 3,48 4,51 C7,50 9,49 11,48 Z" fill="#0891b2"/>
            <path d="M24,48 C30,42 36,44 37,48 C36,52 30,54 24,48 Z" fill="#0e7490"/>
            <circle cx="31" cy="48" r="2.2" fill="#ffffff"/>
            <!-- Inner fine scroll tendrils -->
            <path d="M48,18 C38,20 35,28 40,34" stroke="#0891b2" stroke-width="1.8"/>
            <path d="M48,78 C38,76 35,68 40,62" stroke="#0891b2" stroke-width="1.8"/>
            <circle cx="28" cy="28" r="2" fill="#0891b2"/>
            <circle cx="28" cy="68" r="2" fill="#0891b2"/>
            <circle cx="15" cy="39" r="1.9" fill="#155e75"/>
            <circle cx="15" cy="57" r="1.9" fill="#155e75"/>
        </g>`;

    const crestSvg = `
        <svg viewBox="0 0 160 72" width="158" height="70" style="display:block;">
            <defs>
                <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#92400e"/>
                    <stop offset="28%" stop-color="#f59e0b"/>
                    <stop offset="52%" stop-color="#fef08a"/>
                    <stop offset="76%" stop-color="#d97706"/>
                    <stop offset="100%" stop-color="#78350f"/>
                </linearGradient>
                <linearGradient id="${numGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#ea580c"/>
                    <stop offset="55%" stop-color="#dc2626"/>
                    <stop offset="100%" stop-color="#991b1b"/>
                </linearGradient>
            </defs>
            <!-- Left & right sweeping golden Khmer wings -->
            <path d="M52,55 C34,58 18,52 8,43 C20,46 32,45 46,43 C34,50 22,52 14,49 C26,56 42,60 58,59 Z" fill="url(#${gradId})" stroke="#78350f" stroke-width="0.9"/>
            <path d="M108,55 C126,58 142,52 152,43 C140,46 128,45 114,43 C126,50 138,52 146,49 C134,56 118,60 102,59 Z" fill="url(#${gradId})" stroke="#78350f" stroke-width="0.9"/>
            <!-- Secondary wing curls -->
            <path d="M48,47 C36,41 32,33 38,27 C39,35 45,39 54,42 Z" fill="url(#${gradId})" stroke="#78350f" stroke-width="0.8"/>
            <path d="M112,47 C124,41 128,33 122,27 C121,35 115,39 106,42 Z" fill="url(#${gradId})" stroke="#78350f" stroke-width="0.8"/>
            <!-- Top pointed Khmer crown spire -->
            <path d="M80,2 C76,9 72,13 65,15 C73,16 76,18 80,21 C84,18 87,16 95,15 C88,13 84,9 80,2 Z" fill="url(#${gradId})" stroke="#78350f" stroke-width="0.9"/>
            <!-- Ornate circular golden wreath ring -->
            <circle cx="80" cy="39" r="24.5" fill="url(#${gradId})" stroke="#78350f" stroke-width="1.1"/>
            <circle cx="80" cy="39" r="19.5" fill="#ffffff" stroke="#b45309" stroke-width="1.2"/>
            <!-- Decorative beaded wreath dots around gold ring -->
            <circle cx="58" cy="35" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <circle cx="62" cy="24" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <circle cx="102" cy="35" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <circle cx="98" cy="24" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <circle cx="63" cy="54" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <circle cx="97" cy="54" r="2.2" fill="#fef08a" stroke="#92400e" stroke-width="0.6"/>
            <!-- Small teal floral clasp joining medallion to kbach frame -->
            <path d="M72,66 Q80,60 88,66 Q80,71 72,66 Z" fill="#0e7490"/>
            <circle cx="80" cy="66" r="2" fill="#fde047"/>
        </svg>`;

    const frameSvg = `
        <svg viewBox="0 0 356 96" width="356" height="96" style="position:absolute;inset:0;z-index:1;">
            <!-- Crisp white interior background -->
            <rect x="44" y="12" width="268" height="72" rx="8" fill="#ffffff"/>
            <!-- Top & bottom teal lines -->
            <line x1="54" y1="12" x2="164" y2="12" stroke="#155e75" stroke-width="1.7"/>
            <line x1="192" y1="12" x2="302" y2="12" stroke="#155e75" stroke-width="1.7"/>
            <line x1="54" y1="84" x2="164" y2="84" stroke="#155e75" stroke-width="1.7"/>
            <line x1="192" y1="84" x2="302" y2="84" stroke="#155e75" stroke-width="1.7"/>
            <!-- Center top & bottom diamond-floral ornaments -->
            <path d="M166,12 Q178,5 190,12 Q178,19 166,12 Z" fill="#0e7490"/>
            <circle cx="178" cy="12" r="2.1" fill="#ffffff"/>
            <path d="M166,84 Q178,77 190,84 Q178,91 166,84 Z" fill="#0e7490"/>
            <circle cx="178" cy="84" r="2.1" fill="#ffffff"/>
            <!-- Left kbach scroll bracket -->
            ${leftKbachBracket}
            <!-- Right mirrored kbach scroll bracket -->
            <g transform="translate(356, 0) scale(-1, 1)">
                ${leftKbachBracket}
            </g>
        </svg>`;

    return `
        <div class="honor-kbach-slot">
            <div class="honor-kbach-crest">
                ${crestSvg}
                <div class="honor-kbach-rank-num">${khRank}</div>
            </div>
            <div class="honor-kbach-frame">
                ${frameSvg}
                <div class="honor-kbach-name">${esc(nameText)}</div>
            </div>
        </div>`;
}

function buildHonorRoyalCornerSvg(posClass) {
    return `
        <svg class="honor-royal-corner ${posClass}" viewBox="0 0 100 100" aria-hidden="true">
            <g fill="none" stroke="#b91c1c" stroke-linecap="round" stroke-linejoin="round">
                <!-- Outer L-spine & sweeping Khmer kbach corner tendrils -->
                <path d="M6,6 C28,5 52,6 92,8 C72,14 58,13 42,16" stroke-width="2.6"/>
                <path d="M6,6 C5,28 6,52 8,92 C14,72 13,58 16,42" stroke-width="2.6"/>
                <path d="M12,12 C28,12 40,22 36,34 C33,43 22,42 22,34 C22,28 28,26 31,30" stroke-width="2.4"/>
                <path d="M12,12 C12,28 22,40 34,36" stroke-width="2.2"/>
                <path d="M40,14 C50,24 64,20 74,12" stroke-width="2"/>
                <path d="M14,40 C24,50 20,64 12,74" stroke-width="2"/>
                <path d="M34,34 C46,34 52,26 56,16" stroke-width="1.8"/>
                <path d="M34,34 C34,46 26,52 16,56" stroke-width="1.8"/>
            </g>
            <!-- Solid crimson Khmer flame leaves & rosette -->
            <path d="M7,7 C18,7 24,13 21,21 C13,24 7,18 7,7 Z" fill="#dc2626"/>
            <circle cx="14" cy="14" r="2.8" fill="#ffffff"/>
            <path d="M46,8 C56,4 66,5 72,10 C62,11 54,14 46,8 Z" fill="#b91c1c"/>
            <path d="M8,46 C4,56 5,66 10,72 C11,62 14,54 8,46 Z" fill="#b91c1c"/>
            <path d="M26,26 C34,20 40,22 41,28 C35,30 30,30 26,26 Z" fill="#dc2626"/>
            <path d="M26,26 C20,34 22,40 28,41 C30,35 30,30 26,26 Z" fill="#dc2626"/>
            <path d="M74,8 C82,5 89,6 95,9 C87,11 81,12 74,8 Z" fill="#dc2626"/>
            <path d="M8,74 C5,82 6,89 9,95 C11,87 12,81 8,74 Z" fill="#dc2626"/>
            <circle cx="48" cy="22" r="2" fill="#b91c1c"/>
            <circle cx="22" cy="48" r="2" fill="#b91c1c"/>
            <circle cx="62" cy="16" r="1.8" fill="#dc2626"/>
            <circle cx="16" cy="62" r="1.8" fill="#dc2626"/>
        </svg>`;
}

function buildHonorRoyalPhotoSlot(item, rankNum) {
    const khRank = toKhmerNum(rankNum);
    const nameText = item && item.student ? item.student.name : '..........................';
    const photoUrl = item && item.student && item.student.photoUrl ? item.student.photoUrl : '';
    const stuId = item && item.student && item.student.id ? item.student.id : null;
    const clickAttrs = stuId
        ? `onclick="triggerHonorPhotoUpload(${stuId})" title="ចុចដើម្បីបញ្ចូល ឬប្ដូររូបថតសិស្ស ${esc(nameText)}"`
        : '';
    const boxContent = photoUrl
        ? `<img src="${esc(photoUrl)}" alt="Photo">${stuId ? '<div class="honor-photo-overlay no-print">📷 ប្ដូររូបថត</div>' : ''}`
        : (stuId ? '<div class="honor-photo-hint no-print"><span style="font-size:22px;line-height:1;">📷</span><span>ចុចបញ្ចូល<br>រូបថតសិស្ស</span></div>' : '');

    const ribGradId = `hrGoldRib_${rankNum}`;
    const ribbonSvg = `
        <svg viewBox="0 0 214 42" width="214" height="42" style="position:absolute;inset:0;z-index:1;">
            <defs>
                <linearGradient id="${ribGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#fde047"/>
                    <stop offset="50%" stop-color="#f59e0b"/>
                    <stop offset="100%" stop-color="#d97706"/>
                </linearGradient>
            </defs>
            <!-- Left folded tail -->
            <polygon points="2,13 30,13 30,39 2,39 14,26" fill="#eab308" stroke="#b45309" stroke-width="0.9" stroke-linejoin="round"/>
            <polygon points="22,33 30,33 30,39" fill="#92400e"/>
            <!-- Right folded tail -->
            <polygon points="212,13 184,13 184,39 212,39 200,26" fill="#eab308" stroke="#b45309" stroke-width="0.9" stroke-linejoin="round"/>
            <polygon points="192,33 184,33 184,39" fill="#92400e"/>
            <!-- Center golden ribbon body -->
            <rect x="22" y="4" width="170" height="29" rx="3" fill="url(#${ribGradId})" stroke="#b45309" stroke-width="1"/>
        </svg>`;

    return `
        <div class="honor-royal-slot">
            <div class="honor-royal-rank-lbl">លេខ ${khRank}</div>
            <div class="honor-royal-photo-frame">
                <div id="${stuId ? `honorPhotoBox_${stuId}` : ''}" class="honor-royal-photo-inner ${stuId ? 'is-clickable' : ''}" ${clickAttrs}>
                    ${boxContent}
                </div>
            </div>
            <div class="honor-royal-ribbon-wrap">
                ${ribbonSvg}
                <div class="honor-royal-ribbon-name">${esc(nameText)}</div>
            </div>
        </div>`;
}

function buildHonorKbachPhotoPillSlot(item, rankNum) {
    const khRank = toKhmerNum(rankNum);
    const nameText = item && item.student ? item.student.name : '..........................';
    const photoUrl = item && item.student && item.student.photoUrl ? item.student.photoUrl : '';
    const stuId = item && item.student && item.student.id ? item.student.id : null;
    const clickAttrs = stuId
        ? `onclick="triggerHonorPhotoUpload(${stuId})" title="ចុចដើម្បីបញ្ចូល ឬប្ដូររូបថតសិស្ស ${esc(nameText)}"`
        : '';
    const boxContent = photoUrl
        ? `<img src="${esc(photoUrl)}" alt="Photo">${stuId ? '<div class="honor-photo-overlay no-print">📷 ប្ដូររូបថត</div>' : ''}`
        : (stuId ? '<div class="honor-photo-hint no-print"><span style="font-size:22px;line-height:1;">📷</span><span>ចុចបញ្ចូល<br>រូបថតសិស្ស</span></div>' : '');

    // Exact 5-color chevron scheme & inward direction matching the classic school Honor Roll:
    // 1=Blue (left), 2=Pink (right), 3=Green (left), 4=Red (right), 5=Orange (left)
    const styles = {
        1: { side: 'left',  c1: '#38bdf8', c2: '#0284c7', stroke: '#0369a1', numFill: '#dc2626', numStroke: '#ffffff' },
        2: { side: 'right', c1: '#f472b6', c2: '#db2777', stroke: '#be185d', numFill: '#dc2626', numStroke: '#ffffff' },
        3: { side: 'left',  c1: '#4ade80', c2: '#16a34a', stroke: '#15803d', numFill: '#dc2626', numStroke: '#ffffff' },
        4: { side: 'right', c1: '#f87171', c2: '#dc2626', stroke: '#991b1b', numFill: '#fef08a', numStroke: '#991b1b' },
        5: { side: 'left',  c1: '#fbbf24', c2: '#f59e0b', stroke: '#b45309', numFill: '#dc2626', numStroke: '#ffffff' }
    };
    const st = styles[rankNum] || styles[1];
    const gPill = `hpPillBg_${rankNum}`;
    const gChev = `hpChevBg_${rankNum}`;
    const isRight = (st.side === 'right');

    const chevronPath = isRight
        ? 'M 216,2 L 260,2 Q 272,2 272,14 L 272,34 Q 272,46 260,46 L 216,46 L 200,24 Z'
        : 'M 14,2 L 58,2 L 74,24 L 58,46 L 14,46 Q 2,46 2,34 L 2,14 Q 2,2 14,2 Z';
    const numX = isRight ? 242 : 32;
    const namePad = isRight ? 'padding-right: 68px; padding-left: 12px;' : 'padding-left: 68px; padding-right: 12px;';

    const pillSvg = `
        <svg viewBox="0 0 274 48" width="274" height="48" style="position:absolute;inset:0;z-index:1;">
            <defs>
                <linearGradient id="${gPill}" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="65%" stop-color="#f1f5f9"/>
                    <stop offset="100%" stop-color="#cbd5e1"/>
                </linearGradient>
                <linearGradient id="${gChev}" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="${st.c1}"/>
                    <stop offset="100%" stop-color="${st.c2}"/>
                </linearGradient>
            </defs>
            <!-- Glossy silver-white rounded pill body -->
            <rect x="2" y="2" width="270" height="44" rx="12" fill="url(#${gPill})" stroke="${st.stroke}" stroke-width="1.5"/>
            <!-- Colored directional chevron badge -->
            <path d="${chevronPath}" fill="url(#${gChev})" stroke="${st.stroke}" stroke-width="1.3" stroke-linejoin="round"/>
            <!-- Top glossy highlight sheen -->
            <rect x="8" y="4" width="258" height="10" rx="5" fill="rgba(255,255,255,0.34)"/>
        </svg>`;

    const rankTextShadow = `0 0 3px ${st.numStroke}, 1px 1px 0 ${st.numStroke}, -1px -1px 0 ${st.numStroke}, 1px -1px 0 ${st.numStroke}, -1px 1px 0 ${st.numStroke}`;
    const rankPosStyle = isRight ? 'right:6px;' : 'left:6px;';

    return `
        <div class="honor-pill-slot">
            <div class="honor-blue-photo-frame">
                <div id="${stuId ? `honorPhotoBox_${stuId}` : ''}" class="honor-blue-photo-inner ${stuId ? 'is-clickable' : ''}" ${clickAttrs}>
                    ${boxContent}
                </div>
            </div>
            <div class="honor-chevron-pill">
                ${pillSvg}
                <div class="honor-chevron-rank" style="${rankPosStyle}color:${st.numFill};text-shadow:${rankTextShadow};">${khRank}</div>
                <div class="honor-chevron-name" style="${namePad}">${esc(nameText)}</div>
            </div>
        </div>`;
}

function buildHonorRibbonSlot(item, rankNum, withPhoto) {
    const khRank = toKhmerNum(rankNum);
    const nameText = item && item.student ? item.student.name : '..........................';
    const photoUrl = item && item.student && item.student.photoUrl ? item.student.photoUrl : '';

    // Exact Khmer ribbon banner SVG (soft pastel green #e2edd8, dark navy stroke #1e3a5f, folded tails + stars)
    const ribbonSvg = `
        <svg viewBox="0 0 360 86" width="356" height="84" style="position:absolute;inset:0;z-index:1;">
            <!-- Left ribbon tail -->
            <polygon points="8,24 58,24 58,78 8,78 30,51" fill="#e2edd8" stroke="#1e3a5f" stroke-width="1.4" stroke-linejoin="round"/>
            <polygon points="44,68 58,68 58,78" fill="#bdd3ab" stroke="#1e3a5f" stroke-width="1.2" stroke-linejoin="round"/>
            <!-- Right ribbon tail -->
            <polygon points="352,24 302,24 302,78 352,78 330,51" fill="#e2edd8" stroke="#1e3a5f" stroke-width="1.4" stroke-linejoin="round"/>
            <polygon points="316,68 302,68 302,78" fill="#bdd3ab" stroke="#1e3a5f" stroke-width="1.2" stroke-linejoin="round"/>
            <!-- Main center ribbon -->
            <rect x="44" y="12" width="272" height="56" fill="#e2edd8" stroke="#1e3a5f" stroke-width="1.5"/>
            <!-- Left star -->
            <polygon points="44,1 47,9 55,9 49,14 51,22 44,17 37,22 39,14 33,9 41,9" fill="#ffffff" stroke="#1e3a5f" stroke-width="1.3" stroke-linejoin="round"/>
            ${!withPhoto ? '<polygon points="316,1 319,9 327,9 321,14 323,22 316,17 309,22 311,14 305,9 313,9" fill="#ffffff" stroke="#1e3a5f" stroke-width="1.3" stroke-linejoin="round"/>' : ''}
        </svg>`;

    if (withPhoto) {
        const stuId = item && item.student && item.student.id ? item.student.id : null;
        const clickAttrs = stuId
            ? `onclick="triggerHonorPhotoUpload(${stuId})" title="ចុចដើម្បីបញ្ចូល ឬប្ដូររូបថតសិស្ស ${esc(nameText)}"`
            : '';
        const boxContent = photoUrl
            ? `<img src="${esc(photoUrl)}" alt="Photo">${stuId ? '<div class="honor-photo-overlay no-print">📷 ប្ដូររូបថត</div>' : ''}`
            : (stuId ? '<div class="honor-photo-hint no-print"><span style="font-size:20px;line-height:1;">📷</span><span>ចុចបញ្ចូល<br>រូបថតសិស្ស</span></div>' : '');
        return `
            <div class="honor-slot">
                <div id="${stuId ? `honorPhotoBox_${stuId}` : ''}" class="honor-photo-box ${stuId ? 'is-clickable' : ''}" ${clickAttrs}>
                    ${boxContent}
                </div>
                <div class="honor-ribbon-wrap">
                    ${ribbonSvg}
                    <div class="honor-rank-circle" style="position:absolute;top:-22px;right:14px;">${khRank}</div>
                    <div class="honor-ribbon-name">${esc(nameText)}</div>
                </div>
            </div>`;
    } else {
        return `
            <div class="honor-slot">
                <div class="honor-rank-circle" style="margin-bottom:4px;">${khRank}</div>
                <div class="honor-ribbon-wrap">
                    ${ribbonSvg}
                    <div class="honor-ribbon-name">${esc(nameText)}</div>
                </div>
            </div>`;
    }
}

let PENDING_HONOR_PHOTO_STUDENT_ID = null;

function triggerHonorPhotoUpload(studentId) {
    if (!studentId) return;
    PENDING_HONOR_PHOTO_STUDENT_ID = studentId;
    let input = document.getElementById('honorDirectPhotoInput');
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.id = 'honorDirectPhotoInput';
        input.accept = 'image/*';
        input.style.display = 'none';
        input.addEventListener('change', () => handleHonorPhotoFileChange(input));
        document.body.appendChild(input);
    }
    input.value = '';
    input.click();
}

async function handleHonorPhotoFileChange(input) {
    const file = input && input.files && input.files[0];
    const studentId = PENDING_HONOR_PHOTO_STUDENT_ID;
    if (!file || !studentId) return;

    const box = document.getElementById(`honorPhotoBox_${studentId}`);
    const origHtml = box ? box.innerHTML : '';
    if (box) {
        box.innerHTML = '<div class="honor-photo-hint no-print"><span style="font-size:18px;">⏳</span><span>កំពុងផ្ទុក...</span></div>';
    }

    try {
        const fd = new FormData();
        fd.append('studentId', studentId);
        fd.append('className', HR.className || '');
        fd.append('file', file);
        const res = await fetch('/api/homeroom/student-extra/upload-photo', { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok && data && data.success && data.photoUrl) {
            const stu = (HR.students || []).find(x => String(x.id) === String(studentId));
            if (stu) stu.photoUrl = data.photoUrl;
            const extraImg = document.getElementById(`extra-img-${studentId}`);
            if (extraImg) extraImg.src = data.photoUrl;
            renderHonorAndCert();
            Swal.fire({
                icon: 'success',
                title: 'បានបញ្ចូលរូបថតសិស្សជោគជ័យ!',
                timer: 1200,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        } else {
            if (box) box.innerHTML = origHtml;
            Swal.fire('បរាជ័យ', (data && data.error) || 'មិនអាចបញ្ចូលរូបថតបានទេ សូមព្យាយាមម្តងទៀត!', 'error');
        }
    } catch (err) {
        console.error('Honor photo upload error:', err);
        if (box) box.innerHTML = origHtml;
        Swal.fire('បរាជ័យ', 'មានបញ្ហាក្នុងការបញ្ចូលរូបថត សូមព្យាយាមម្តងទៀត!', 'error');
    } finally {
        input.value = '';
    }
}

function printHonorTab() {
    const mode = document.getElementById('honorModeSelect')?.value || 'HONOR_NO_PHOTO';
    const isCert = (mode === 'CERT_TOP5' || mode === 'CERT_ONE');
    const oldStyle = document.getElementById('hrDynamicHonorPrintStyle');
    if (oldStyle) oldStyle.remove();
    const st = document.createElement('style');
    st.id = 'hrDynamicHonorPrintStyle';
    st.textContent = isCert
        ? '@media print { @page { size: A4 landscape; margin: 4mm; } .cert-frame { width: 100% !important; min-height: 196mm !important; margin: 0 auto !important; box-shadow: none !important; } }'
        : '@media print { @page { size: A4 portrait; margin: 4mm; } .honor-a4-sheet { width: 100% !important; min-height: 280mm !important; margin: 0 auto !important; box-shadow: none !important; } .honor-a4-sheet.theme-white { border: none !important; } }';
    document.head.appendChild(st);
    const cleanup = () => {
        const el = document.getElementById('hrDynamicHonorPrintStyle');
        if (el) el.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
}

function renderHonorTitleCanvasDataUrl(variant) {
    const text = 'តារាងកិត្តិយស';
    const dpr = 3;
    const cfgMap = {
        rainbow_classic: { w: 620, h: 104, fontSize: 54, arch: 0, mode: 'rainbow' },
        rainbow_pill:    { w: 600, h: 96,  fontSize: 52, arch: 0, mode: 'rainbow' },
        royal_arch:      { w: 500, h: 84,  fontSize: 36, arch: 15, mode: 'crimson' }
    };
    const cfg = cfgMap[variant] || cfgMap.rainbow_classic;
    const outW = Math.round(cfg.w * dpr);
    const outH = Math.round(cfg.h * dpr);
    const fsPx = Math.round(cfg.fontSize * dpr);
    const fontSpec = `400 ${fsPx}px 'Moul', 'Khmer OS Muol Light', 'Kantumruy Pro', serif`;

    const srcW = Math.max(outW + 400, 2200);
    const srcH = Math.max(outH + 260, 520);
    const src = document.createElement('canvas');
    src.width = srcW;
    src.height = srcH;
    const sctx = src.getContext('2d');
    if (!sctx) return '';

    const baseX = Math.round(srcW / 2);
    const baseY = Math.round(srcH * 0.62);
    sctx.font = fontSpec;
    sctx.textAlign = 'center';
    sctx.textBaseline = 'alphabetic';

    const scanBounds = (canvasEl) => {
        try {
            const cw = canvasEl.width, ch = canvasEl.height;
            const data = canvasEl.getContext('2d').getImageData(0, 0, cw, ch).data;
            let minX = cw, maxX = -1, minY = ch, maxY = -1;
            for (let y = 0; y < ch; y += 2) {
                const rowOff = y * cw * 4;
                for (let x = 0; x < cw; x += 2) {
                    if (data[rowOff + x * 4 + 3] > 12) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX < minX) return null;
            return {
                minX: Math.max(0, minX - 4),
                maxX: Math.min(cw - 1, maxX + 4),
                minY: Math.max(0, minY - 4),
                maxY: Math.min(ch - 1, maxY + 4)
            };
        } catch (e) {
            return null;
        }
    };

    const probe = document.createElement('canvas');
    probe.width = srcW;
    probe.height = srcH;
    const pctx = probe.getContext('2d');
    pctx.font = fontSpec;
    pctx.textAlign = 'center';
    pctx.textBaseline = 'alphabetic';
    pctx.fillStyle = '#000000';
    pctx.fillText(text, baseX, baseY);

    const glyphBox = scanBounds(probe);
    const estHalfW = Math.round((sctx.measureText(text).width || fsPx * 8) / 2);
    const gradL = glyphBox ? glyphBox.minX : (baseX - estHalfW);
    const gradR = glyphBox ? glyphBox.maxX : (baseX + estHalfW);

    if (cfg.mode === 'rainbow') {
        sctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        sctx.fillText(text, baseX + 3 * dpr, baseY + 3 * dpr);
        sctx.lineWidth = 8 * dpr;
        sctx.lineJoin = 'round';
        sctx.miterLimit = 2;
        sctx.strokeStyle = '#ffffff';
        sctx.strokeText(text, baseX, baseY);
        const grad = sctx.createLinearGradient(gradL, 0, gradR, 0);
        grad.addColorStop(0.00, '#1e3a8a');
        grad.addColorStop(0.18, '#6d28d9');
        grad.addColorStop(0.36, '#dc2626');
        grad.addColorStop(0.52, '#ea580c');
        grad.addColorStop(0.70, '#dc2626');
        grad.addColorStop(0.86, '#4338ca');
        grad.addColorStop(1.00, '#1d4ed8');
        sctx.fillStyle = grad;
        sctx.fillText(text, baseX, baseY);
    } else {
        sctx.fillStyle = 'rgba(127, 29, 29, 0.22)';
        sctx.fillText(text, baseX + 1.5 * dpr, baseY + 2.5 * dpr);
        sctx.lineWidth = 1.6 * dpr;
        sctx.lineJoin = 'round';
        sctx.miterLimit = 2;
        sctx.strokeStyle = '#991b1b';
        sctx.strokeText(text, baseX, baseY);
        sctx.fillStyle = '#dc2626';
        sctx.fillText(text, baseX, baseY);
    }

    const styledBox = scanBounds(src) || glyphBox || {
        minX: Math.max(0, baseX - estHalfW - 12 * dpr),
        maxX: Math.min(srcW - 1, baseX + estHalfW + 12 * dpr),
        minY: Math.max(0, baseY - Math.round(fsPx * 1.15)),
        maxY: Math.min(srcH - 1, baseY + Math.round(fsPx * 0.45))
    };

    const inkW = styledBox.maxX - styledBox.minX + 1;
    const inkH = styledBox.maxY - styledBox.minY + 1;

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';

    const archPx = Math.round(cfg.arch * dpr);
    const padX = Math.round(10 * dpr);
    const padY = Math.round(4 * dpr);
    const availW = outW - padX * 2;
    const availH = outH - padY * 2 - archPx;
    const fitScale = Math.min(1, availW / inkW, availH / inkH);
    const destW = Math.round(inkW * fitScale);
    const destH = Math.round(inkH * fitScale);
    const startX = Math.round((outW - destW) / 2);

    if (archPx <= 0) {
        const startY = Math.round((outH - destH) / 2);
        octx.drawImage(src, styledBox.minX, styledBox.minY, inkW, inkH, startX, startY, destW, destH);
    } else {
        const baseTop = Math.round((outH - (destH + archPx)) / 2);
        const stripW = 2;
        for (let dx = 0; dx < destW; dx += stripW) {
            const segW = Math.min(stripW, destW - dx);
            const u = ((dx + segW * 0.5) / Math.max(1, destW)) * 2 - 1;
            const dy = archPx * (u * u);
            const sx = styledBox.minX + (dx / destW) * inkW;
            const sw = (segW / destW) * inkW;
            octx.drawImage(src, sx, styledBox.minY, sw, inkH, startX + dx, baseTop + dy, segW, destH);
        }
    }
    return out.toDataURL('image/png');
}

async function hydrateHonorTitleImages(root) {
    const scope = root || document.getElementById('honorCertArea') || document;
    const imgs = Array.from(scope.querySelectorAll('img.honor-title-canvas-img[data-title-variant]'));
    if (imgs.length === 0) return;

    const paintAll = () => {
        imgs.forEach(img => {
            const variant = img.getAttribute('data-title-variant');
            const dataUrl = renderHonorTitleCanvasDataUrl(variant);
            if (dataUrl) img.src = dataUrl;
        });
    };

    paintAll();

    try {
        if (document.fonts) {
            await Promise.all([
                document.fonts.load("400 54px 'Moul'").catch(() => null),
                document.fonts.load("400 36px 'Moul'").catch(() => null),
                document.fonts.ready.catch(() => null)
            ]);
        }
    } catch (e) {}

    paintAll();

    await Promise.all(imgs.map(img => (
        typeof img.decode === 'function' ? img.decode().catch(() => null) : Promise.resolve()
    )));
}

async function downloadHonorA4PortraitPdf() {
    const el = document.getElementById('honorA4Sheet') || document.querySelector('#honorCertArea .cert-frame');
    if (!el) return;
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) { printHonorTab(); return; }
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }

    const period = document.getElementById('honorPeriodSelect').value;
    const mode = document.getElementById('honorModeSelect').value;
    const periodLabel = getScorePeriodKhmerLabel(period);
    const isCert = (mode === 'CERT_TOP5' || mode === 'CERT_ONE');
    const orientation = isCert ? 'landscape' : 'portrait';
    const captureW = isCert ? 1122 : 840;

    Swal.fire({
        title: isCert
            ? 'កំពុងបង្កើត PDF ប័ណ្ណសរសើរ (A4 ផ្តេក)...'
            : 'កំពុងបង្កើត PDF តារាងកិត្តិយស (A4 បញ្ឈរ)...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const targets = document.getElementById('honorA4Sheet')
            ? [document.getElementById('honorA4Sheet')]
            : Array.from(document.querySelectorAll('#honorCertArea .cert-frame'));

        const pdf = new JsPdfCtor({ orientation, unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 297mm (landscape) or 210mm (portrait)
        const pageH = pdf.internal.pageSize.getHeight(); // 210mm (landscape) or 297mm (portrait)
        const margin = 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        for (let i = 0; i < targets.length; i++) {
            const node = targets[i];
            const prevShadow = node.style.boxShadow;
            const prevBorder = node.style.border;
            const parentScrollEl = node.parentElement;
            const prevScrollLeft = parentScrollEl ? parentScrollEl.scrollLeft : 0;
            if (parentScrollEl) parentScrollEl.scrollLeft = 0;
            node.style.boxShadow = 'none';
            if (node.classList.contains('honor-a4-sheet') && node.classList.contains('theme-white')) {
                node.style.border = 'none';
            }
            await hydrateHonorTitleImages(node);
            await ensurePdfImagesReady(node);

            const canvas = await html2canvas(node, {
                scale: 2.5,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                width: captureW,
                windowWidth: captureW + 40,
                scrollX: 0,
                scrollY: 0,
                ignoreElements: el => Boolean(el && el.classList && el.classList.contains('no-print'))
            });

            node.style.boxShadow = prevShadow;
            node.style.border = prevBorder;
            if (parentScrollEl) parentScrollEl.scrollLeft = prevScrollLeft;

            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = margin + (maxW - drawW) / 2;
            const offsetY = margin + (maxH - drawH) / 2;

            if (i > 0) pdf.addPage('a4', orientation);
            pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
            await new Promise(r => setTimeout(r, 15));
        }

        const filename = isCert
            ? `Certificate_${mode === 'CERT_TOP5' ? 'Top5' : 'Single'}_A4_Landscape_${HR.className}_${periodLabel}_${HR.academicYear}.pdf`
            : `HonorRoll_${mode === 'HONOR_WITH_PHOTO' ? 'WithPhoto' : (mode === 'HONOR_KBACH_CLASSIC' ? 'KbachClassic' : (mode === 'HONOR_ROYAL_PHOTO' ? 'RoyalPhoto' : (mode === 'HONOR_KBACH_PHOTO_PILL' ? 'KbachPhotoPill' : 'NoPhoto')))}_A4_${HR.className}_${periodLabel}_${HR.academicYear}.pdf`;
        pdf.save(filename);
        Swal.close();
    } catch (e) {
        console.error(e);
        Swal.close();
        printHonorTab();
    }
}

function renderHonorAndCert() {
    const period = document.getElementById('honorPeriodSelect').value;
    const mode = document.getElementById('honorModeSelect').value;
    const theme = document.getElementById('certThemeSelect').value;
    const stuSel = document.getElementById('certStudentSelect');
    const isCert = (mode === 'CERT_TOP5' || mode === 'CERT_ONE');
    stuSel.style.display = mode === 'CERT_ONE' ? 'inline-block' : 'none';
    const themeSel = document.getElementById('certThemeSelect');
    if (themeSel) themeSel.style.display = (mode === 'HONOR_KBACH_CLASSIC' || mode === 'HONOR_ROYAL_PHOTO' || mode === 'HONOR_KBACH_PHOTO_PILL') ? 'none' : 'inline-block';
    const pdfBtn = document.getElementById('btnHonorPdf');
    if (pdfBtn) {
        pdfBtn.innerHTML = isCert ? '📥 ដោនឡូត PDF (A4 ផ្តេក)' : '📥 ដោនឡូត PDF (A4 បញ្ឈរ)';
    }

    const results = computeResultsForPeriod(period).filter(r => r.rank !== null).sort((a, b) => a.rank - b.rank);
    const top5 = results.slice(0, 5);
    const area = document.getElementById('honorCertArea');
    const themeClass = theme === 'red' ? 'theme-red' : theme === 'gold' ? 'theme-gold' : theme === 'white' ? 'theme-white' : '';
    const accentColor = theme === 'red' ? '#b91c1c' : theme === 'gold' ? '#b45309' : theme === 'white' ? '#0f2a5c' : '#1d4ed8';

    if (mode === 'HONOR_KBACH_PHOTO_PILL') {
        const cfg = HR.admin.config || {};
        const ministry = cfg.ministry || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ខែ............ឆ្នាំ............ព.ស.២៥......';
        const solarDate = cfg.solarDate || '............ត្រូវនឹងថ្ងៃទី......ខែ............ឆ្នាំ២០......';
        const teacherName = HR.teacher.fullName || '';
        const periodTitle = period === 'S1' ? 'ប្រចាំឆមាសទី១'
            : period === 'S2' ? 'ប្រចាំឆមាសទី២'
            : period === 'YEAR' ? 'ប្រចាំឆ្នាំសិក្សា'
            : getScorePeriodKhmerLabel(period);

        area.innerHTML = `
            <div style="overflow-x:auto;">
                <div id="honorA4Sheet" class="honor-a4-sheet honor-kbach-classic theme-white">
                    ${buildHonorKbachClassicBorderSvg()}
                    <div style="position:relative;z-index:2;">
                        <div style="text-align:center;color:#000;line-height:1.58;">
                            <div class="moul" style="font-size:15.5px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:15.5px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                            <div style="display:flex;justify-content:center;margin-top:2px;">
                                <svg width="118" height="16" viewBox="0 0 118 16">
                                    <path d="M4,8 Q22,3 38,8 T52,8 M114,8 Q96,3 80,8 T66,8" fill="none" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>
                                    <path d="M49,8 C53,2 56,2 59,8 C62,2 65,2 69,8 C65,14 62,14 59,8 C56,14 53,14 49,8 Z" fill="#1e293b"/>
                                    <circle cx="59" cy="8" r="2.2" fill="#ffffff"/>
                                    <circle cx="34" cy="8" r="1.4" fill="#1e293b"/>
                                    <circle cx="84" cy="8" r="1.4" fill="#1e293b"/>
                                </svg>
                            </div>
                        </div>

                        <div style="text-align:left;color:#000;margin-top:-36px;margin-bottom:0;line-height:1.68;padding-left:6px;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(46)}
                                <div class="moul" style="font-size:13px;">${esc(ministry)}</div>
                                <div class="moul" style="font-size:13px;">${esc(school)}</div>
                                <div class="moul" style="font-size:13px;">ថ្នាក់ទី ${esc(HR.className)} &nbsp;•&nbsp; ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                            </div>
                        </div>

                        <div style="text-align:center;width:100%;margin:-6px 0 2px;">
                            <img class="honor-title-canvas-img" data-title-variant="rainbow_pill" alt="តារាងកិត្តិយស" style="width:600px;max-width:100%;height:96px;display:inline-block;vertical-align:middle;object-fit:contain;">
                            <div class="moul" style="font-size:18.5px;color:#1e3a8a;margin-top:-6px;">${esc(periodTitle)}</div>
                        </div>
                    </div>

                    <div class="honor-pill-pyramid">
                        <div class="honor-pill-row-top">
                            ${buildHonorKbachPhotoPillSlot(top5[0], 1)}
                        </div>
                        <div class="honor-pill-row-2">
                            ${buildHonorKbachPhotoPillSlot(top5[1], 2)}
                            ${buildHonorKbachPhotoPillSlot(top5[2], 3)}
                        </div>
                        <div class="honor-pill-row-2" style="margin-bottom:0;">
                            ${buildHonorKbachPhotoPillSlot(top5[3], 4)}
                            ${buildHonorKbachPhotoPillSlot(top5[4], 5)}
                        </div>
                    </div>

                    <div style="position:relative;z-index:2;display:grid;grid-template-columns:1fr 1fr;column-gap:16px;padding:0 18px;margin-top:4px;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:14px;color:#000;line-height:1.72;">
                        <div style="text-align:center;padding-top:22px;">
                            <div style="font-weight:700;">បានឃើញ និងឯកភាព</div>
                            <div>${esc(lunarDate)}</div>
                            <div>${esc(solarDate)}</div>
                            <div class="moul" style="font-size:14px;margin-top:3px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 56, stampSize: 106, sigHeight: 48, sigMaxW: 145, width: 230, stampLeft: 10, stampTop: -20, sigMarginLeft: 46 })}
                        </div>
                        <div style="text-align:center;">
                            <div>${esc(lunarDate)}</div>
                            <div>${esc(solarDate)}</div>
                            <div class="moul" style="font-size:14px;margin-top:3px;">គ្រូទទួលបន្ទុកថ្នាក់</div>
                            ${renderTeacherSigHtml({ height: 54, sigHeight: 48, sigMaxW: 155 })}
                            <div class="moul" style="font-size:14.5px;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                        </div>
                    </div>
                </div>
            </div>`;
        hydrateHonorTitleImages(area);
        return;
    }

    if (mode === 'HONOR_ROYAL_PHOTO') {
        const cfg = HR.admin.config || {};
        const ministry = cfg.ministry || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ខែ............ឆ្នាំ............ព.ស.២៥......';
        const solarDate = cfg.solarDate || '............, ថ្ងៃទី...... ខែ............ ឆ្នាំ២០២......';
        const principalName = cfg.principalName || cfg.principal || HR.teacher.principalName || '';
        const teacherName = HR.teacher.fullName || '';
        const periodTitle = period === 'S1' ? 'ប្រចាំឆមាសទី១'
            : period === 'S2' ? 'ប្រចាំឆមាសទី២'
            : period === 'YEAR' ? 'ប្រចាំឆ្នាំសិក្សា'
            : getScorePeriodKhmerLabel(period);

        area.innerHTML = `
            <div style="overflow-x:auto;">
                <div id="honorA4Sheet" class="honor-a4-sheet honor-royal-photo">
                    <div class="honor-royal-inner">
                        ${buildHonorRoyalCornerSvg('tl')}
                        ${buildHonorRoyalCornerSvg('tr')}
                        ${buildHonorRoyalCornerSvg('bl')}
                        ${buildHonorRoyalCornerSvg('br')}
                        <div class="honor-royal-watermark">
                            ${getMoeysLogoHtml(450)}
                        </div>

                        <div style="position:relative;z-index:3;">
                            <!-- National Motto -->
                            <div style="text-align:center;color:#1e3a5f;line-height:1.58;">
                                <div class="moul" style="font-size:16px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                                <div class="moul" style="font-size:14.5px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                                <div style="display:flex;justify-content:center;margin-top:2px;">
                                    <svg width="110" height="14" viewBox="0 0 110 14">
                                        <path d="M6,7 L40,7 M70,7 L104,7" stroke="#1e3a5f" stroke-width="1.2"/>
                                        <path d="M46,7 L55,2 L64,7 L55,12 Z" fill="#1e3a5f"/>
                                        <circle cx="55" cy="7" r="2" fill="#ffffff"/>
                                        <circle cx="42" cy="7" r="1.4" fill="#1e3a5f"/>
                                        <circle cx="68" cy="7" r="1.4" fill="#1e3a5f"/>
                                    </svg>
                                </div>
                            </div>

                            <!-- School Crest + Ministry (top, larger) + School Name (below, smaller) -->
                            <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0 6px;">
                                <div style="flex-shrink:0;">${getMoeysLogoHtml(64)}</div>
                                <div style="text-align:center;line-height:1.72;">
                                    <div class="moul" style="font-size:17px;color:#1e3a8a;">${esc(ministry)}</div>
                                    <div class="moul" style="font-size:14.5px;color:#1e3a8a;">${esc(school)}</div>
                                </div>
                            </div>

                            <!-- Arched Crimson Title + Class + Period/Year -->
                            <div style="text-align:center;width:100%;margin:0 0 2px;">
                                <img class="honor-title-canvas-img" data-title-variant="royal_arch" alt="តារាងកិត្តិយស" style="width:500px;max-width:100%;height:84px;display:inline-block;vertical-align:middle;object-fit:contain;">
                                <div class="moul" style="font-size:18.5px;color:#1e3a8a;margin-top:-6px;">ថ្នាក់ទី ${esc(HR.className)}</div>
                                <div class="moul" style="font-size:16.5px;color:#1e3a8a;margin-top:2px;">${esc(periodTitle)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                            </div>
                        </div>

                        <!-- Staggered Top 5 Golden Photo Pyramid -->
                        <div class="honor-royal-pyramid">
                            <div class="honor-royal-row-top">
                                ${buildHonorRoyalPhotoSlot(top5[0], 1)}
                            </div>
                            <div class="honor-royal-row-2">
                                ${buildHonorRoyalPhotoSlot(top5[1], 2)}
                                ${buildHonorRoyalPhotoSlot(top5[2], 3)}
                            </div>
                            <div class="honor-royal-row-2" style="margin-bottom:0;">
                                ${buildHonorRoyalPhotoSlot(top5[3], 4)}
                                ${buildHonorRoyalPhotoSlot(top5[4], 5)}
                            </div>
                        </div>

                        <!-- Bottom Signatures -->
                        <div style="position:relative;z-index:3;display:grid;grid-template-columns:1fr 1fr;column-gap:16px;padding:0 16px;margin-top:4px;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13.5px;color:#1e293b;line-height:1.7;">
                            <div style="text-align:center;padding-top:26px;">
                                <div class="moul" style="font-size:13.5px;color:#1e3a5f;">បានឃើញ និងឯកភាព</div>
                                <div class="moul" style="font-size:13.5px;color:#1e3a5f;margin-top:2px;">នាយកសាលា</div>
                                ${renderPrincipalStampAndSigHtml({ height: 58, stampSize: 108, sigHeight: 50, sigMaxW: 148, width: 230, stampLeft: 8, stampTop: -22, sigMarginLeft: 44 })}
                            </div>
                            <div style="text-align:center;">
                                <div style="font-weight:600;">${esc(lunarDate)}</div>
                                <div style="font-weight:600;">${esc(solarDate)}</div>
                                <div class="moul" style="font-size:13.5px;color:#1e3a5f;margin-top:2px;">គ្រូបន្ទុកថ្នាក់</div>
                                ${renderTeacherSigHtml({ height: 54, sigHeight: 48, sigMaxW: 155 })}
                                <div class="moul" style="font-size:14px;color:#1e3a5f;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
        hydrateHonorTitleImages(area);
        return;
    }

    if (mode === 'HONOR_KBACH_CLASSIC') {
        const cfg = HR.admin.config || {};
        const ministry = cfg.ministry || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ខែ............ឆ្នាំ............ព.ស.២៥......';
        const solarDate = cfg.solarDate || '............ត្រូវនឹងថ្ងៃទី......ខែ............ឆ្នាំ២០......';
        const teacherName = HR.teacher.fullName || '';
        const periodTitle = period === 'S1' ? 'ប្រចាំឆមាសទី១'
            : period === 'S2' ? 'ប្រចាំឆមាសទី២'
            : period === 'YEAR' ? 'ប្រចាំឆ្នាំសិក្សា'
            : getScorePeriodKhmerLabel(period);

        area.innerHTML = `
            <div style="overflow-x:auto;">
                <div id="honorA4Sheet" class="honor-a4-sheet honor-kbach-classic theme-white">
                    ${buildHonorKbachClassicBorderSvg()}
                    <div style="position:relative;z-index:2;">
                        <div style="text-align:center;color:#000;line-height:1.62;">
                            <div class="moul" style="font-size:15.5px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:15.5px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                            <div style="display:flex;justify-content:center;margin-top:2px;">
                                <svg width="118" height="16" viewBox="0 0 118 16">
                                    <path d="M4,8 Q22,3 38,8 T52,8 M114,8 Q96,3 80,8 T66,8" fill="none" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>
                                    <path d="M49,8 C53,2 56,2 59,8 C62,2 65,2 69,8 C65,14 62,14 59,8 C56,14 53,14 49,8 Z" fill="#1e293b"/>
                                    <circle cx="59" cy="8" r="2.2" fill="#ffffff"/>
                                    <circle cx="34" cy="8" r="1.4" fill="#1e293b"/>
                                    <circle cx="84" cy="8" r="1.4" fill="#1e293b"/>
                                </svg>
                            </div>
                        </div>

                        <div style="text-align:left;color:#000;margin-top:-36px;margin-bottom:2px;line-height:1.72;padding-left:6px;font-family:'Battambang','Kantumruy Pro',sans-serif;font-weight:700;font-size:14.5px;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(46)}
                                <div class="moul" style="font-size:13.5px;font-weight:400;">${esc(ministry)}</div>
                                <div class="moul" style="font-size:13.5px;font-weight:400;">${esc(school)}</div>
                                <div class="moul" style="font-size:13.5px;font-weight:400;">ថ្នាក់ទី ${esc(HR.className)} &nbsp;•&nbsp; ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                            </div>
                        </div>

                        <div style="text-align:center;width:100%;margin:-4px 0 2px;">
                            <img class="honor-title-canvas-img" data-title-variant="rainbow_classic" alt="តារាងកិត្តិយស" style="width:620px;max-width:100%;height:104px;display:inline-block;vertical-align:middle;object-fit:contain;">
                            <div class="moul" style="font-size:20px;color:#1e3a8a;margin-top:-6px;text-shadow:0 1px 0 #fff;">${esc(periodTitle)}</div>
                        </div>
                    </div>

                    <div class="honor-kbach-pyramid">
                        ${buildHonorKbachClassicSlot(top5[0], 1)}
                        <div class="honor-kbach-row-2">
                            ${buildHonorKbachClassicSlot(top5[1], 2)}
                            ${buildHonorKbachClassicSlot(top5[2], 3)}
                        </div>
                        <div class="honor-kbach-row-2">
                            ${buildHonorKbachClassicSlot(top5[3], 4)}
                            ${buildHonorKbachClassicSlot(top5[4], 5)}
                        </div>
                    </div>

                    <div style="position:relative;z-index:2;display:grid;grid-template-columns:1fr 1fr;column-gap:16px;padding:0 18px;margin-top:8px;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:14.5px;color:#000;line-height:1.78;">
                        <div style="text-align:center;padding-top:26px;">
                            <div style="font-weight:700;">បានឃើញ និងឯកភាព</div>
                            <div>${esc(lunarDate)}</div>
                            <div>${esc(solarDate)}</div>
                            <div class="moul" style="font-size:14.5px;margin-top:4px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 64, stampSize: 112, sigHeight: 54, sigMaxW: 150, width: 240, stampLeft: 10, stampTop: -22, sigMarginLeft: 48 })}
                        </div>
                        <div style="text-align:center;">
                            <div>${esc(lunarDate)}</div>
                            <div>${esc(solarDate)}</div>
                            <div class="moul" style="font-size:14.5px;margin-top:4px;">គ្រូទទួលបន្ទុកថ្នាក់</div>
                            ${renderTeacherSigHtml({ height: 62, sigHeight: 54, sigMaxW: 160 })}
                            <div class="moul" style="font-size:15px;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                        </div>
                    </div>
                </div>
            </div>`;
        hydrateHonorTitleImages(area);
        return;
    }

    if (mode === 'HONOR_NO_PHOTO' || mode === 'HONOR_WITH_PHOTO') {
        const withPhoto = (mode === 'HONOR_WITH_PHOTO');
        const cfg = HR.admin.config || {};
        const ministry = cfg.ministry || 'មន្ទីរអប់រំ យុវជន និងកីឡា';
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ខែ............ឆ្នាំ............ ព.ស. ២៥......';
        const solarDate = cfg.solarDate || '............, ថ្ងៃទី...... ខែ............ ឆ្នាំ២០២......';
        const principalName = cfg.principalName || cfg.principal || HR.teacher.principalName || '';
        const teacherName = HR.teacher.fullName || '';
        const periodTitle = period === 'S1' ? 'ប្រចាំឆមាសទី១'
            : period === 'S2' ? 'ប្រចាំឆមាសទី២'
            : period === 'YEAR' ? 'ប្រចាំឆ្នាំសិក្សា'
            : getScorePeriodKhmerLabel(period);

        area.innerHTML = `
            <div style="overflow-x:auto;">
                <div id="honorA4Sheet" class="honor-a4-sheet ${themeClass}">
                    <div style="position:relative;z-index:2;">
                        <div style="text-align:center;color:#000;line-height:1.65;">
                            <div class="moul" style="font-size:14px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:14px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                            <div style="font-size:12px;letter-spacing:3px;margin-top:-2px;">~❖~</div>
                        </div>
                        <div style="text-align:left;color:#000;margin-top:-42px;margin-bottom:8px;line-height:1.7;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(48)}
                                <div class="moul" style="font-size:14px;">${esc(ministry)}</div>
                                <div class="moul" style="font-size:14px;">${esc(school)}</div>
                            </div>
                        </div>
                        <div style="text-align:center;color:${accentColor};margin:${withPhoto ? '4px 0 8px' : '46px 0 18px'};line-height:1.7;">
                            <div class="moul" style="font-size:18px;">តារាងកិត្តិយសសម្រាប់ ${esc(periodTitle)}</div>
                            <div class="moul" style="font-size:14px;margin-top:4px;">ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                        </div>
                    </div>

                    <div class="honor-pyramid ${withPhoto ? 'with-photo' : ''}" style="position:relative;z-index:2;">
                        ${buildHonorRibbonSlot(top5[0], 1, withPhoto)}
                        <div class="honor-row-2">
                            ${buildHonorRibbonSlot(top5[1], 2, withPhoto)}
                            ${buildHonorRibbonSlot(top5[2], 3, withPhoto)}
                        </div>
                        <div class="honor-row-2">
                            ${buildHonorRibbonSlot(top5[3], 4, withPhoto)}
                            ${buildHonorRibbonSlot(top5[4], 5, withPhoto)}
                        </div>
                    </div>

                    <div style="position:relative;z-index:2;display:grid;grid-template-columns:minmax(240px,auto) minmax(280px,auto);justify-content:space-between;align-items:start;column-gap:16px;row-gap:4px;padding:0 28px;margin-top:${withPhoto ? '10px' : '24px'};font-size:15.5px;color:#000;line-height:1.8;">
                        <div></div>
                        <div style="text-align:center;">
                            <div>${esc(lunarDate)}</div>
                            <div>${esc(solarDate)}</div>
                        </div>
                        <div style="text-align:center;">
                            <div>បានឃើញ និងឯកភាព</div>
                            <div style="font-weight:700;margin-top:4px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 68, stampSize: 116, sigHeight: 58, sigMaxW: 155, width: 245, stampLeft: 12, stampTop: -22, sigMarginLeft: 52 })}
                        </div>
                        <div style="text-align:center;">
                            <div style="font-weight:700;">គ្រូបន្ទុកថ្នាក់</div>
                            ${renderTeacherSigHtml({ height: 64, sigHeight: 56, sigMaxW: 165 })}
                            <div class="moul" style="font-size:15.5px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                        </div>
                    </div>
                </div>
            </div>`;
        return;
    }

    const listToPrint = mode === 'CERT_TOP5'
        ? top5
        : results.filter(r => String(r.student.id) === String(stuSel.value));

    if (listToPrint.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:30px;">មិនទាន់មានពិន្ទុសម្រាប់សិស្សនេះទេ — សូមបញ្ចូលពិន្ទុជាមុនសិន។</div>';
        return;
    }

    area.innerHTML = `<div style="overflow-x:auto;">` + listToPrint.map((r, idx) => `
        <div class="cert-frame ${themeClass} ${idx < listToPrint.length - 1 ? 'page-break' : ''}">
            <div style="position:relative;z-index:2;">
                ${getOfficialHeader('ប័ណ្ណសរសើរ', '')}
            </div>
            <div style="position:relative;z-index:2;text-align:center;line-height:2.05;font-size:1.06rem;margin:6px 0 12px;">
                <div>សូមសរសើរចំពោះសិស្សឈ្មោះ <strong class="moul" style="font-size:1.32rem;color:${accentColor};">${esc(r.student.name)}</strong> &nbsp;&nbsp; ភេទ៖ <strong>${esc(r.student.gender)}</strong></div>
                <div>កើតនៅថ្ងៃទី៖ <strong>${esc(r.student.dob || '............................')}</strong> &nbsp;&nbsp; ជាសិស្សថ្នាក់ទី៖ <strong>${esc(HR.className)}</strong></div>
                <div>ដែលបានខិតខំប្រឹងប្រែងរៀនសូត្ររហូតទទួលបាន <strong style="color:${accentColor};font-size:1.2rem;">ចំណាត់ថ្នាក់លេខ ${r.rank}</strong> ក្នុងចំណោមសិស្សសរុប <strong>${HR.students.length} នាក់</strong></div>
                <div>មធ្យមភាគ៖ <strong>${fmtNum(r.avg)}</strong> &nbsp;&nbsp; និទ្ទេស៖ <strong style="color:${accentColor};">${r.mention.code} (${r.mention.kh})</strong> &nbsp;&nbsp; សម្រាប់លទ្ធផលសិក្សា <strong>${PERIOD_LABELS[period] || period}</strong> ឆ្នាំសិក្សា <strong>${esc(HR.academicYear)}</strong></div>
                <div style="font-size:0.94rem;color:#334155;margin-top:6px;">ប័ណ្ណសរសើរនេះចេញជូនសាមីខ្លួនយកទៅប្រើប្រាស់តាមការដែលអាចប្រើប្រាស់បាន។</div>
            </div>
            <div style="position:relative;z-index:2;">
                ${getOfficialFooter()}
            </div>
        </div>
    `).join('') + `</div>`;
}

// ==================== TAB 5: REPORT CARDS, TAMDAN & KEARIK ====================
function toKhmerNum(n) {
    const kh = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
    return String(n).replace(/\d/g, d => kh[Number(d)]);
}

const STANDARD_KEARIK_SUBJECTS = [
    { label: 'ភាសាខ្មែរ', keys: ['ភាសាខ្មែរ', 'ខ្មែរ', 'khmer'] },
    { label: 'គណិតវិទ្យា', keys: ['គណិតវិទ្យា', 'គណិត', 'math'] },
    { label: 'រូបវិទ្យា', keys: ['រូបវិទ្យា', 'រូប', 'physics'] },
    { label: 'គីមីវិទ្យា', keys: ['គីមីវិទ្យា', 'គីមី', 'chem'] },
    { label: 'ជីវវិទ្យា', keys: ['ជីវវិទ្យា', 'ជីវ', 'bio'] },
    { label: 'ប្រវត្តិវិទ្យា', keys: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
    { label: 'ព័ត៌មានវិទ្យា', keys: ['ព័ត៌មានវិទ្យា', 'ict', 'computer'] },
    { label: 'សីល-ពលរដ្ឋ', keys: ['សីល', 'ពលរដ្ឋ', 'civic', 'moral'] },
    { label: 'ផែនដីវិទ្យា', keys: ['ផែនដី', 'បរិស្ថាន', 'earth'] },
    { label: 'ភូមិវិទ្យា', keys: ['ភូមិវិទ្យា', 'ភូមិ', 'geo'] },
    { label: 'គេហវិទ្យា', keys: ['គេហវិទ្យា', 'គេហ', 'home'] },
    { label: 'អប់រំកាយ', keys: ['អប់រំកាយ', 'កីឡា', 'sport', 'pe'] },
    { label: 'បំណិនជីវិត', keys: ['បំណិនជីវិត', 'បំណិន', 'life'] },
    { label: 'សេដ្ឋកិច្ច', keys: ['សេដ្ឋកិច្ច', 'econ'] },
    { label: 'សិល្បៈ', keys: ['សិល្បៈ', 'art'] },
    { label: 'កសិកម្ម', keys: ['កសិកម្ម', 'agri'] },
    { label: 'ភាសាបរទេស', keys: ['ភាសាអង់គ្លេស', 'អង់គ្លេស', 'បារាំង', 'ភាសាបរទេស', 'english', 'french'] }
];

function findMatchingSubject(stdDef) {
    for (const sub of HR.subjects) {
        const lower = (sub.subjectName || '').toLowerCase();
        if (stdDef.keys.some(k => lower.includes(k))) return sub;
    }
    return null;
}

function computeSubjectRanksForPeriod(period, subjectId) {
    const arr = HR.students.map(st => ({
        sid: st.id,
        val: HR.scoreMap[`${period}_${st.id}_${subjectId}`]
    })).filter(x => x.val !== undefined).sort((a, b) => b.val - a.val);
    const rankMap = {};
    let lastV = null, lastR = 0;
    arr.forEach((x, idx) => {
        if (lastV !== null && Math.round(x.val * 100) === Math.round(lastV * 100)) {
            rankMap[x.sid] = lastR;
        } else {
            rankMap[x.sid] = idx + 1;
            lastR = idx + 1;
            lastV = x.val;
        }
    });
    return rankMap;
}

function getStudentSemesterAttendance(student) {
    // Combine monthlyAttendanceJson (Nov-Mar = S1, Apr-Oct = S2) or fallback to existing Attendance
    let s1P = 0, s1U = 0, s2P = 0, s2U = 0, hasMonthly = false;
    const mAtt = HR.admin.monthlyAtt || {};
    Object.keys(mAtt).forEach(k => {
        const parts = k.split('-');
        const mNum = parts.length === 2 ? parseInt(parts[1], 10) : 0;
        const marks = (mAtt[k] && mAtt[k].marks) ? mAtt[k].marks : {};
        Object.keys(marks).forEach(mkKey => {
            if (mkKey.startsWith(`${student.id}_`)) {
                hasMonthly = true;
                const val = marks[mkKey];
                const isS1 = (mNum === 11 || mNum === 12 || mNum === 1 || mNum === 2 || mNum === 3);
                if (val === 'ច') { if (isS1) s1P++; else s2P++; }
                else if (val === 'អ') { if (isS1) s1U++; else s2U++; }
            }
        });
    });
    if (!hasMonthly && student.absentByMonth) {
        Object.keys(student.absentByMonth).forEach(mStr => {
            const mNum = parseInt(mStr, 10);
            const arr = student.absentByMonth[mStr] || [0, 0, 0];
            const isS1 = (mNum === 11 || mNum === 12 || mNum === 1 || mNum === 2 || mNum === 3);
            if (isS1) { s1P += arr[0]; s1U += arr[1]; }
            else { s2P += arr[0]; s2U += arr[1]; }
        });
    }
    return { s1P, s1U, s2P, s2U, yrP: s1P + s2P, yrU: s1U + s2U };
}

function getStudentPeriodAttendance(student, period) {
    const periodToMonthNum = {
        M1: 11, M2: 12, M3: 1, M4: 2, M5: 3,
        M6: 4, M7: 5, M8: 6, M9: 7, M10: 8
    };
    if (period === 'S1' || period === 'S2' || period === 'YEAR') {
        const sem = getStudentSemesterAttendance(student);
        if (period === 'S1') return { p: sem.s1P, u: sem.s1U, t: sem.s1P + sem.s1U };
        if (period === 'S2') return { p: sem.s2P, u: sem.s2U, t: sem.s2P + sem.s2U };
        return { p: sem.yrP, u: sem.yrU, t: sem.yrP + sem.yrU };
    }
    const targetM = periodToMonthNum[period];
    if (targetM) {
        let p = 0, u = 0, found = false;
        const mAtt = HR.admin.monthlyAtt || {};
        Object.keys(mAtt).forEach(k => {
            const parts = k.split('-');
            const mNum = parts.length === 2 ? parseInt(parts[1], 10) : 0;
            if (mNum === targetM) {
                const marks = (mAtt[k] && mAtt[k].marks) ? mAtt[k].marks : {};
                Object.keys(marks).forEach(mkKey => {
                    if (mkKey.startsWith(`${student.id}_`)) {
                        found = true;
                        const val = marks[mkKey];
                        if (val === 'ច') p++;
                        else if (val === 'អ') u++;
                    }
                });
            }
        });
        if (!found && student.absentByMonth && student.absentByMonth[String(targetM)]) {
            const arr = student.absentByMonth[String(targetM)] || [0, 0, 0];
            p = arr[0] || 0;
            u = arr[1] || 0;
        }
        return { p, u, t: p + u };
    }
    const p = student.absentPermission || 0;
    const u = student.absentUnexcused || 0;
    return { p, u, t: p + u };
}

function getAutoTeacherComment(mentionCode, customComment) {
    if (customComment && customComment.trim()) return customComment.trim();
    switch (mentionCode) {
        case 'A': return 'សិស្សល្អប្រសើរ សូមបន្តខិតខំប្រឹងប្រែងរក្សាលទ្ធផលដ៏ល្អនេះជារៀងរហូត។';
        case 'B': return 'សិស្សល្អណាស់ សូមបន្តខិតខំប្រឹងប្រែងរៀនសូត្របន្ថែមទៀតដើម្បីទទួលបាននិទ្ទេស A។';
        case 'C': return 'សិស្សល្អ សូមបន្តខិតខំប្រឹងប្រែងរៀនសូត្រ និងយកចិត្តទុកដាក់បន្ថែមទៀត។';
        case 'D': return 'សិស្សល្អបង្គួរ សូមខិតខំប្រឹងប្រែងរៀនសូត្រ និងរំលឹកមេរៀនឱ្យបានទៀងទាត់។';
        case 'E': return 'សិស្សមធ្យម សូមខិតខំប្រឹងប្រែងរៀនសូត្របន្ថែមទៀត និងកាត់បន្ថយអវត្តមាន។';
        case 'F': return 'សិស្សខ្សោយ សូមអាណាព្យាបាលជួយជំរុញ និងតាមដានការសិក្សារបស់ប្អូនបន្ថែមទៀត។';
        default: return 'សូមបន្តខិតខំប្រឹងប្រែងរៀនសូត្រ និងគោរពវិន័យសាលាឱ្យបានល្អ។';
    }
}

function renderReportDocs() {
    const docType = document.getElementById('reportDocType').value;
    const period = document.getElementById('reportPeriodSelect').value;
    const stuId = document.getElementById('reportStudentSelect').value;

    const isSingleStu = (
        docType === 'TAMDAN_ONE' ||
        docType === 'PRITIBAT_MONTH_ONE' ||
        docType === 'PRITIBAT_YEAR_ONE' ||
        docType === 'KEARIK_ONE'
    );
    const needsPeriod = (
        docType === 'TAMDAN_ONE' || docType === 'TAMDAN_ALL' ||
        docType === 'PRITIBAT_MONTH_ONE' || docType === 'PRITIBAT_MONTH_ALL'
    );

    document.getElementById('reportStudentSelect').style.display = isSingleStu ? 'inline-block' : 'none';
    document.getElementById('reportPeriodSelect').style.display = needsPeriod ? 'inline-block' : 'none';
    syncKearikHideCodeToggleUi();

    if (docType === 'TAMDAN_ONE' || docType === 'TAMDAN_ALL') {
        renderTamdanPages(period, docType === 'TAMDAN_ONE' ? stuId : null);
        return;
    }

    if (docType === 'PRITIBAT_MONTH_ONE' || docType === 'PRITIBAT_MONTH_ALL') {
        renderPritibatMonthPages(period, docType === 'PRITIBAT_MONTH_ONE' ? stuId : null);
        return;
    }

    if (docType === 'PRITIBAT_YEAR_ONE' || docType === 'PRITIBAT_YEAR_ALL') {
        renderPritibatYearPages(docType === 'PRITIBAT_YEAR_ONE' ? stuId : null);
        return;
    }

    if (docType === 'KEARIK_ONE' || docType === 'KEARIK_ALL') {
        renderKearikPages(docType === 'KEARIK_ONE' ? stuId : null);
        return;
    }
}

// ==================== OFFICIAL STUDY TRACKING BOOK (សៀវភៅតាមដានការសិក្សា - A4 PORTRAIT PDF) ====================
function getMentionKhFromCode(code) {
    switch (code) {
        case 'A': return 'ល្អប្រសើរ';
        case 'B': return 'ល្អណាស់';
        case 'C': return 'ល្អ';
        case 'D': return 'ល្អបង្គួរ';
        case 'E': return 'មធ្យម';
        case 'F': return 'ខ្សោយ';
        default: return '-';
    }
}

function getReportDisplaySubjects() {
    if (HR.subjects && HR.subjects.length > 0) return HR.subjects;
    const defaultMax = {
        'ភាសាខ្មែរ': 100, 'គណិតវិទ្យា': 100, 'ភាសាបរទេស': 100
    };
    return STANDARD_KEARIK_SUBJECTS.map((s, idx) => ({
        id: `STD_${idx}`,
        subjectName: s.label,
        maxScore: defaultMax[s.label] || 50,
        teacherName: ''
    }));
}

function formatMentionDisplay(mention) {
    if (!mention || !mention.code || mention.code === '-') return '-';
    return (mention.kh && mention.kh !== '-')
        ? `${esc(mention.code)} (${esc(mention.kh)})`
        : esc(mention.code);
}

function renderTamdanPages(period, singleStudentId) {
    const area = document.getElementById('reportDocsArea');
    const results = computeResultsForPeriod(period);
    const list = singleStudentId
        ? results.filter(r => String(r.student.id) === String(singleStudentId))
        : results;

    if (list.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្ស</div>';
        return;
    }

    const displaySubjects = getReportDisplaySubjects();
    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const principal = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, school);

    const totalStuKh = toKhmerNum(HR.students.length);
    const femaleStuKh = toKhmerNum(HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length);
    const rawPeriodLabel = PERIOD_LABELS[period] || period;
    const periodShort = rawPeriodLabel.replace(/^ប្រចាំ/, '');

    // Determine score source & compute per-subject ranks
    const scorePeriodKey = (period === 'S1') ? 'EXAM_S1' : (period === 'S2' ? 'EXAM_S2' : period);
    const subRankMap = {};
    const subValMap = {};
    displaySubjects.forEach(sub => {
        if (String(sub.id).startsWith('STD_')) {
            subRankMap[sub.id] = {};
            subValMap[sub.id] = {};
            return;
        }
        if (period === 'YEAR') {
            const arr = [];
            subValMap[sub.id] = {};
            HR.students.forEach(st => {
                const v1 = HR.scoreMap[`EXAM_S1_${st.id}_${sub.id}`];
                const v2 = HR.scoreMap[`EXAM_S2_${st.id}_${sub.id}`];
                if (v1 !== undefined && v2 !== undefined) {
                    const av = (v1 + v2) / 2;
                    subValMap[sub.id][st.id] = av;
                    arr.push({ sid: st.id, val: av });
                } else if (v1 !== undefined) {
                    subValMap[sub.id][st.id] = v1;
                    arr.push({ sid: st.id, val: v1 });
                } else if (v2 !== undefined) {
                    subValMap[sub.id][st.id] = v2;
                    arr.push({ sid: st.id, val: v2 });
                }
            });
            arr.sort((a, b) => b.val - a.val);
            const rMap = {};
            let lastV = null, lastR = 0;
            arr.forEach((x, idx) => {
                if (lastV !== null && Math.round(x.val * 100) === Math.round(lastV * 100)) rMap[x.sid] = lastR;
                else { rMap[x.sid] = idx + 1; lastR = idx + 1; lastV = x.val; }
            });
            subRankMap[sub.id] = rMap;
        } else {
            subRankMap[sub.id] = computeSubjectRanksForPeriod(scorePeriodKey, sub.id);
        }
    });

    const subCount = displaySubjects.length || 1;
    const tableFont = subCount <= 13 ? '16px' : (subCount <= 16 ? '15px' : '14px');
    const hdrFont = subCount <= 13 ? '15px' : (subCount <= 16 ? '14.5px' : '13.5px');
    const rowH = Math.min(38, Math.max(24, Math.floor(415 / subCount)));
    const rowStyle = `height:${rowH}px;padding:3px 6px;`;

    area.innerHTML = list.map((r, idx) => {
        const st = r.student;
        const att = getStudentPeriodAttendance(st, period);

        let totalScoreSum = 0, hasAnyScore = false;
        const subjectRowsHtml = displaySubjects.map((sub, si) => {
            const val = String(sub.id).startsWith('STD_')
                ? undefined
                : ((period === 'YEAR')
                    ? (subValMap[sub.id] ? subValMap[sub.id][st.id] : undefined)
                    : HR.scoreMap[`${scorePeriodKey}_${st.id}_${sub.id}`]);
            if (val !== undefined) { totalScoreSum += val; hasAnyScore = true; }
            const rk = subRankMap[sub.id] ? subRankMap[sub.id][st.id] : null;
            const mCode = (val !== undefined && sub.maxScore > 0) ? getSubjectMention(val, sub.maxScore) : '-';
            let remarkHtml = '';
            if (val === undefined) {
                remarkHtml = '<span class="td-red">មិនបានប្រឡង</span>';
            } else {
                const khM = getMentionKhFromCode(mCode);
                remarkHtml = (mCode === 'F') ? `<span class="td-red">${khM}</span>` : `<span>${khM}</span>`;
            }
            return `
                <tr>
                    <td style="${rowStyle}">${si + 1}</td>
                    <td style="${rowStyle}text-align:center;">${esc(sub.subjectName)}</td>
                    <td style="${rowStyle}">${sub.maxScore}</td>
                    <td style="${rowStyle}font-weight:700;">${val !== undefined ? fmtNum(val) : '0'}</td>
                    <td class="td-red" style="${rowStyle}">${rk || '-'}</td>
                    <td class="td-red" style="${rowStyle}">${mCode}</td>
                    <td style="${rowStyle}">${remarkHtml}</td>
                </tr>
            `;
        }).join('');

        const totalScoreDisplay = (r.total !== undefined && r.total !== null)
            ? fmtNum(r.total)
            : (hasAnyScore ? fmtNum(totalScoreSum) : '-');
        const commentText = getAutoTeacherComment(r.mention?.code, st.teacherComment);

        return `
            <div class="pritibat-a4-page pritibat-year-page ${idx < list.length - 1 ? 'page-break' : ''}">
                <!-- TOP HEADER & MAIN TABLE -->
                <div>
                    <div style="text-align:center;line-height:1.55;">
                        <div class="moul" style="font-size:16.5px;color:#0f172a;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:16px;color:#0f172a;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                        <div style="font-size:13px;letter-spacing:3px;color:#0f172a;">~❖~</div>
                    </div>
                    <div style="margin-top:-44px;line-height:1.55;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(46)}
                            <div class="moul" style="font-size:15.5px;color:#0f172a;">${esc(school)}</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin-top:4px;line-height:1.75;">
                        <div class="moul" style="font-size:17.5px;color:#0f172a;line-height:1.75;">សៀវភៅតាមដានការសិក្សា</div>
                        <div class="moul" style="font-size:16px;color:#0f172a;margin-top:4px;line-height:1.7;">
                            លទ្ធផលសិក្សាសម្រាប់
                            <span class="moul" style="color:#dc2626;margin:0 12px;">${esc(periodShort)}</span>
                            ឆ្នាំសិក្សា
                            <span class="moul" style="color:#dc2626;margin-left:8px;">${esc(HR.academicYear)}</span>
                        </div>
                        <div style="font-size:16px;color:#000;margin-top:5px;display:flex;justify-content:center;gap:30px;">
                            <span>ថ្នាក់ទី <strong>"${esc(HR.className)}"</strong></span>
                            <span>ចំនួនសិស្សសរុប <strong>${totalStuKh} នាក់</strong></span>
                            <span>ស្រី <strong>${femaleStuKh} នាក់</strong></span>
                        </div>
                    </div>

                    <!-- 7-COLUMN BLACK TABLE MATCHING PDF -->
                    <table class="tamdan-a4-table" style="margin-top:8px;font-size:${tableFont};">
                        <thead>
                            <tr>
                                <th colspan="5" style="padding:7px 8px;border-right:none;text-align:right;padding-right:16px;font-size:15.5px;" class="moul">លទ្ធផលនៃការសិក្សា របស់សិស្សឈ្មោះ</th>
                                <th colspan="2" style="padding:7px 10px;border-left:none;text-align:left;color:#dc2626;font-size:16.5px;" class="moul">${esc(st.name)}</th>
                            </tr>
                            <tr style="font-size:${hdrFont};">
                                <th style="width:6%;padding:6px 4px;">ល.រ</th>
                                <th style="width:23%;padding:6px 5px;">មុខវិជ្ជា</th>
                                <th style="width:13%;padding:6px 4px;">ពិន្ទុអតិបរមា</th>
                                <th style="width:13%;padding:6px 4px;">ពិន្ទុទទួលបាន</th>
                                <th style="width:15%;padding:6px 4px;">ចំណាត់ថ្នាក់ពិន្ទុ</th>
                                <th style="width:10%;padding:6px 4px;">និទ្ទេស</th>
                                <th style="width:20%;padding:6px 4px;">ផ្សេងៗ</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectRowsHtml}
                            <!-- INTEGRATED SUMMARY ROW 1 -->
                            <tr>
                                <td colspan="7" style="padding:7px 12px;border-top:1.5px solid #000;font-size:15.5px;">
                                    <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;">
                                        <span>ពិន្ទុសរុប <span class="td-red" style="margin-left:8px;">${totalScoreDisplay}</span></span>
                                        <span>មធ្យមភាគ <span class="td-red" style="margin-left:8px;">${fmtNum(r.avg)}</span></span>
                                        <span>ចំណាត់ថ្នាក់ <span class="td-red" style="margin-left:8px;">${r.rank || '-'}</span></span>
                                        <span>និទ្ទេសរួម <span class="td-red" style="margin-left:8px;">${formatMentionDisplay(r.mention)}</span></span>
                                    </div>
                                </td>
                            </tr>
                            <!-- INTEGRATED SUMMARY ROW 2 -->
                            <tr>
                                <td colspan="7" style="padding:7px 12px;font-size:15.5px;">
                                    <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;">
                                        <span>អវត្តមានមានច្បាប់ <span class="td-red" style="margin-left:12px;">${att.p}</span></span>
                                        <span>អវត្តមានឥតច្បាប់ <span class="td-red" style="margin-left:12px;">${att.u}</span></span>
                                        <span>សរុប <span class="td-red" style="margin-left:12px;">${att.t}</span></span>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- TEACHER COMMENT -->
                    <div style="margin-top:8px;display:flex;align-items:flex-start;gap:12px;font-size:16px;line-height:1.65;">
                        <div style="white-space:nowrap;font-weight:700;color:#000;">មូលវិចារគ្រូបន្ទុកថ្នាក់៖</div>
                        <div style="color:#0369a1;flex:1;">${esc(commentText)}</div>
                    </div>
                </div>

                <!-- SIGNATURES & PARENT COMMENT -->
                <div>
                    <div style="display:grid;grid-template-columns:42% 54%;justify-content:space-between;align-items:start;row-gap:3px;margin-top:6px;padding:0 18px;">
                        <div></div>
                        <div style="text-align:center;">
                            <div style="font-size:15.5px;color:#000;line-height:1.5;">${esc(lunarDate)}</div>
                            <div style="font-size:15.5px;color:#000;line-height:1.5;">${esc(solarDate)}</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:15.5px;color:#000;">បានឃើញ និងឯកភាព</div>
                            <div class="moul" style="font-size:15.5px;color:#000;margin-top:3px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 46, stampSize: 102, sigHeight: 48, sigMaxW: 140, width: 230, stampLeft: 10, stampTop: -26, sigMarginLeft: 46 })}
                        </div>
                        <div style="text-align:center;">
                            <div style="font-size:15.5px;color:#000;font-weight:700;">គ្រូបន្ទុកថ្នាក់</div>
                            ${renderTeacherSigHtml({ height: 42, sigHeight: 44, sigMaxW: 150 })}
                            <div class="moul" style="font-size:16px;color:#000;text-align:left;padding-left:46%;white-space:nowrap;">${esc(teacherName)}</div>
                        </div>
                    </div>

                    <div style="margin-top:6px;">
                        <div style="text-align:center;font-size:16px;font-weight:700;color:#000;">មតិរបស់អាណាព្យាបាល</div>
                        <div class="tamdan-dotted-line"></div>
                        <div class="tamdan-dotted-line"></div>
                        <div class="tamdan-dotted-line"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== OFFICIAL MONTHLY / SEMESTER REPORT CARD (A4 PORTRAIT - BLUE/RED PDF) ====================
function renderPritibatMonthPages(period, singleStudentId) {
    const area = document.getElementById('reportDocsArea');
    const results = computeResultsForPeriod(period);
    const list = singleStudentId
        ? results.filter(r => String(r.student.id) === String(singleStudentId))
        : results;

    if (list.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្ស</div>';
        return;
    }

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || 'មន្ទីរអប់រំយុវជន និងកីឡា';
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const principal = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, school);

    const totalStu = HR.students.length;
    const femaleStu = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length;
    const rawPeriodLabel = PERIOD_LABELS[period] || period;
    const periodTitle = rawPeriodLabel.startsWith('ប្រចាំ') ? rawPeriodLabel : `ប្រចាំ${rawPeriodLabel}`;
    const attTitle = (period === 'S1' || period === 'S2') ? 'អវត្តមានប្រចាំឆមាស' : 'អវត្តមានប្រចាំខែ';

    // For S1/S2 display exam scores per subject; for monthly periods display that month's scores
    const scorePeriodKey = (period === 'S1') ? 'EXAM_S1' : (period === 'S2' ? 'EXAM_S2' : period);
    const displaySubjects = getReportDisplaySubjects();

    // Dynamically calculate exact row height so table fills A4 Portrait cleanly with crisp standard Khmer font
    const subCount = displaySubjects.length || 1;
    const tableFont = subCount <= 13 ? '15.5px' : (subCount <= 16 ? '14.5px' : '13.8px');
    const hdrFont = subCount <= 13 ? '14px' : (subCount <= 16 ? '13.5px' : '13px');
    const rowH = Math.min(35, Math.max(23, Math.floor(380 / subCount)));
    const rowStyle = `height:${rowH}px;padding:2.5px 5px;`;

    area.innerHTML = list.map((r, idx) => {
        const st = r.student;
        const att = getStudentPeriodAttendance(st, period);
        const totalScoreVal = (r.total !== undefined && r.total !== null)
            ? fmtNum(r.total)
            : (() => {
                let sum = 0, hasAny = false;
                displaySubjects.forEach(sub => {
                    if (String(sub.id).startsWith('STD_')) return;
                    const v = HR.scoreMap[`${scorePeriodKey}_${st.id}_${sub.id}`];
                    if (v !== undefined) { sum += v; hasAny = true; }
                });
                return hasAny ? fmtNum(sum) : '-';
            })();

        const subjectRowsHtml = displaySubjects.map(sub => {
            const val = String(sub.id).startsWith('STD_') ? undefined : HR.scoreMap[`${scorePeriodKey}_${st.id}_${sub.id}`];
            const m = getSubjectMention(val, sub.maxScore);
            const scoreDisplay = val !== undefined ? fmtNum(val) : '';
            return `
                <tr>
                    <td class="pm-sub" style="${rowStyle}">${esc(sub.subjectName)}</td>
                    <td style="${rowStyle}">${sub.maxScore}</td>
                    <td style="${rowStyle}font-weight:700;">${scoreDisplay}</td>
                    <td style="${rowStyle}font-weight:700;">${m === 'A' ? 'A' : ''}</td>
                    <td style="${rowStyle}font-weight:700;">${m === 'B' ? 'B' : ''}</td>
                    <td style="${rowStyle}font-weight:700;">${m === 'C' ? 'C' : ''}</td>
                    <td style="${rowStyle}font-weight:700;">${m === 'D' ? 'D' : ''}</td>
                    <td style="${rowStyle}font-weight:700;">${m === 'E' ? 'E' : ''}</td>
                    <td class="pm-red" style="${rowStyle}">${m === 'F' ? 'F' : ''}</td>
                </tr>
            `;
        }).join('');

        const commentText = getAutoTeacherComment(r.mention?.code, st.teacherComment);

        return `
            <div class="pritibat-a4-page pritibat-month-page ${idx < list.length - 1 ? 'page-break' : ''}">
                <!-- TOP HEADER -->
                <div>
                    <div style="text-align:center;line-height:1.7;">
                        <div class="moul" style="font-size:16.5px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:16px;color:#1d4ed8;margin-top:2px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    </div>
                    <div style="margin-top:-38px;line-height:1.65;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(45)}
                            <div class="moul" style="font-size:15px;color:#1d4ed8;">${esc(ministry)}</div>
                            <div class="moul" style="font-size:15px;color:#1d4ed8;margin-top:2px;">${esc(school)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;margin-top:4px;line-height:1.75;">
                        <div class="moul" style="font-size:17.5px;color:#dc2626;line-height:1.75;">ព្រឹត្តិបត្រពិន្ទុ ${esc(periodTitle)}</div>
                        <div class="moul" style="font-size:16px;color:#1d4ed8;margin-top:4px;line-height:1.7;">ថ្នាក់ទី ${esc(HR.className)} &nbsp; ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                    </div>

                    <!-- STUDENT INFO -->
                    <div style="margin-top:6px;font-size:15.5px;color:#1d4ed8;line-height:1.68;">
                        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
                            <div>ព្រឹត្តិបត្រពិន្ទុសិស្សឈ្មោះ <span class="moul" style="font-size:16px;margin-left:6px;">${esc(st.name)}</span></div>
                            <div>ភេទ <strong style="margin-left:5px;">${esc(st.gender || '-')}</strong></div>
                            <div>ថ្ងៃខែឆ្នាំកំណើត៖ <strong style="margin-left:4px;">${esc(st.dob || '-')}</strong></div>
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;">
                            <div><strong class="moul" style="font-size:15.5px;">ថ្នាក់ទី "${esc(HR.className)}"</strong> នៃ <span>${esc(school)}</span></div>
                            <div>សិស្សសរុប <strong>${totalStu}</strong> នាក់</div>
                            <div>ស្រី <strong>${femaleStu}</strong> នាក់</div>
                        </div>
                    </div>

                    <!-- SUBJECT SCORE TABLE -->
                    <table class="pritibat-month-table" style="margin-top:7px;font-size:${tableFont};">
                        <thead>
                            <tr style="font-size:${hdrFont};">
                                <th style="width:23%;padding:6px 5px;">មុខវិជ្ជា</th>
                                <th style="width:11.5%;padding:6px 3px;">ពិន្ទុអតិបរមា</th>
                                <th style="width:12.5%;padding:6px 3px;">ពិន្ទុទទួលបាន</th>
                                <th style="width:8.8%;padding:6px 2px;white-space:nowrap;">និទ្ទេសA</th>
                                <th style="width:8.8%;padding:6px 2px;white-space:nowrap;">និទ្ទេសB</th>
                                <th style="width:8.8%;padding:6px 2px;white-space:nowrap;">និទ្ទេសC</th>
                                <th style="width:8.8%;padding:6px 2px;white-space:nowrap;">និទ្ទេសD</th>
                                <th style="width:8.8%;padding:6px 2px;white-space:nowrap;">និទ្ទេសE</th>
                                <th class="pm-red" style="width:9%;padding:6px 2px;white-space:nowrap;">និទ្ទេសF</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectRowsHtml}
                        </tbody>
                    </table>

                    <!-- SUMMARY ROWS -->
                    <div style="margin-top:8px;padding:0 8px;font-size:16px;color:#1d4ed8;line-height:1.78;">
                        <div style="display:grid;grid-template-columns:1.05fr 1.05fr 1.05fr 1.15fr;gap:6px;">
                            <div>ពិន្ទុសរុប <strong style="margin-left:5px;">${totalScoreVal}</strong></div>
                            <div>មធ្យមភាគ <strong style="margin-left:5px;">${fmtNum(r.avg)}</strong></div>
                            <div>ចំណាត់ថ្នាក់ <strong style="margin-left:5px;color:#dc2626;font-size:17.5px;">${r.rank || '-'}</strong></div>
                            <div>និទ្ទេស <strong style="margin-left:5px;">${formatMentionDisplay(r.mention)}</strong></div>
                        </div>
                        <div style="display:grid;grid-template-columns:1.05fr 1.05fr 1.05fr 1.15fr;gap:6px;">
                            <div>${attTitle}</div>
                            <div>មានច្បាប់៖ <strong style="margin-left:5px;">${att.p}</strong></div>
                            <div>អត់ច្បាប់៖ <strong style="margin-left:5px;">${att.u}</strong></div>
                            <div>សរុប ៖ <strong style="margin-left:5px;">${att.t}</strong></div>
                        </div>
                        <div style="display:grid;grid-template-columns:1.05fr 3.25fr;gap:6px;">
                            <div>សីលធម៌ រស់នៅ</div>
                            <div><strong>ល្អ</strong></div>
                        </div>
                    </div>
                </div>

                <!-- MIDDLE & BOTTOM: COMMENT, SIGNATURES, PARENT COMMENT -->
                <div>
                    <div style="text-align:center;margin-top:5px;">
                        <div class="moul" style="font-size:15.5px;color:#1d4ed8;">មូលវិចាររបស់គ្រូទទួលបន្ទុកថ្នាក់</div>
                        <div style="margin-top:3px;font-size:16px;color:#1d4ed8;min-height:22px;">${esc(commentText)}</div>
                    </div>

                    <div style="display:grid;grid-template-columns:42% 54%;justify-content:space-between;align-items:start;row-gap:3px;margin-top:6px;padding:0 16px;">
                        <div></div>
                        <div style="text-align:center;">
                            <div style="font-size:15.5px;color:#1d4ed8;line-height:1.5;">${esc(lunarDate)}</div>
                            <div style="font-size:15.5px;color:#1d4ed8;line-height:1.5;">${esc(solarDate)}</div>
                        </div>
                        <div style="text-align:center;">
                            <div class="moul" style="font-size:15.5px;color:#1d4ed8;">បានឃើញ និងឯកភាព</div>
                            <div class="moul" style="font-size:15.5px;color:#1d4ed8;margin-top:2px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 40, stampSize: 98, sigHeight: 44, sigMaxW: 138, width: 230, stampLeft: 10, stampTop: -28, sigMarginLeft: 46 })}
                        </div>
                        <div style="text-align:center;">
                            <div class="moul" style="font-size:15.5px;color:#1d4ed8;">គ្រូទទួលបន្ទុកថ្នាក់</div>
                            ${renderTeacherSigHtml({ height: 36, sigHeight: 40, sigMaxW: 148 })}
                            <div class="moul" style="font-size:16px;color:#1d4ed8;text-align:left;padding-left:46%;white-space:nowrap;">${esc(teacherName)}</div>
                        </div>
                    </div>

                    <div style="margin-top:5px;">
                        <div class="moul" style="text-align:center;font-size:15.5px;color:#1d4ed8;">មតិរបស់អាណាព្យាបាលសិស្ស</div>
                        <div class="pritibat-dotted-line"></div>
                        <div class="pritibat-dotted-line"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== OFFICIAL ANNUAL REPORT CARD (A4 PORTRAIT - CLASSIC BLACK PDF) ====================
function renderPritibatYearPages(singleStudentId) {
    const area = document.getElementById('reportDocsArea');
    const s1List = computeSemester(1), s2List = computeSemester(2), yrList = computeAnnual();
    const ex1List = computeSinglePeriod('EXAM_S1'), ex2List = computeSinglePeriod('EXAM_S2');

    // Monthly average ranks for S1 & S2
    const s1MthRankRows = s1List.map(r => ({ student: r.student, avg: r.avgMonths, rank: null }));
    assignRanks(s1MthRankRows);
    const s2MthRankRows = s2List.map(r => ({ student: r.student, avg: r.avgMonths, rank: null }));
    assignRanks(s2MthRankRows);

    const mapBy = (arr) => { const m = {}; arr.forEach(x => m[x.student.id] = x); return m; };
    const s1M = mapBy(s1List), s2M = mapBy(s2List), yrM = mapBy(yrList);
    const ex1M = mapBy(ex1List), ex2M = mapBy(ex2List);
    const s1MthM = mapBy(s1MthRankRows), s2MthM = mapBy(s2MthRankRows);

    // Precompute per-subject ranks for S1, S2, and Annual
    const displaySubjects = getReportDisplaySubjects();
    const subRankS1 = {}, subRankS2 = {}, subRankYr = {}, subValYr = {};
    displaySubjects.forEach(sub => {
        if (String(sub.id).startsWith('STD_')) {
            subRankS1[sub.id] = {}; subRankS2[sub.id] = {}; subRankYr[sub.id] = {}; subValYr[sub.id] = {};
            return;
        }
        subRankS1[sub.id] = computeSubjectRanksForPeriod('EXAM_S1', sub.id);
        subRankS2[sub.id] = computeSubjectRanksForPeriod('EXAM_S2', sub.id);
        const yrArr = [];
        subValYr[sub.id] = {};
        HR.students.forEach(st => {
            const v1 = HR.scoreMap[`EXAM_S1_${st.id}_${sub.id}`];
            const v2 = HR.scoreMap[`EXAM_S2_${st.id}_${sub.id}`];
            if (v1 !== undefined && v2 !== undefined) {
                const av = (v1 + v2) / 2;
                subValYr[sub.id][st.id] = av;
                yrArr.push({ sid: st.id, val: av });
            } else if (v1 !== undefined) {
                subValYr[sub.id][st.id] = v1;
                yrArr.push({ sid: st.id, val: v1 });
            } else if (v2 !== undefined) {
                subValYr[sub.id][st.id] = v2;
                yrArr.push({ sid: st.id, val: v2 });
            }
        });
        yrArr.sort((a, b) => b.val - a.val);
        const rMap = {};
        let lastV = null, lastR = 0;
        yrArr.forEach((x, idx) => {
            if (lastV !== null && Math.round(x.val * 100) === Math.round(lastV * 100)) {
                rMap[x.sid] = lastR;
            } else {
                rMap[x.sid] = idx + 1;
                lastR = idx + 1;
                lastV = x.val;
            }
        });
        subRankYr[sub.id] = rMap;
    });

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || 'មន្ទីរអប់រំយុវជន និងកីឡា';
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const principal = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, school);
    const totalStu = HR.students.length;

    const targetStudents = singleStudentId
        ? HR.students.filter(s => String(s.id) === String(singleStudentId))
        : HR.students;

    if (targetStudents.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្ស</div>';
        return;
    }

    const subCount = displaySubjects.length || 1;
    const tableFont = subCount <= 13 ? '15px' : (subCount <= 15 ? '14.2px' : '13.5px');
    const hdrFont = subCount <= 13 ? '14.5px' : (subCount <= 15 ? '14px' : '13.5px');
    const teacherColFont = subCount <= 13 ? '14px' : '13.2px';
    const rowH = Math.min(34, Math.max(22, Math.floor(380 / subCount)));
    const cellPad = subCount >= 16 ? '2.5px 4px' : (subCount >= 14 ? '3px 4px' : '4px 5px');
    const rowStyle = `height:${rowH}px;padding:2px 4px;`;

    area.innerHTML = targetStudents.map((st, idx) => {
        const r1 = s1M[st.id] || {}, r2 = s2M[st.id] || {}, ry = yrM[st.id] || {};
        const e1 = ex1M[st.id] || {}, e2 = ex2M[st.id] || {};
        const m1 = s1MthM[st.id] || {}, m2 = s2MthM[st.id] || {};
        const att = getStudentSemesterAttendance(st);

        const yrTotalExam = (e1.total !== undefined && e2.total !== undefined)
            ? fmtNum((e1.total + e2.total) / 2)
            : (e1.total !== undefined ? fmtNum(e1.total) : (e2.total !== undefined ? fmtNum(e2.total) : '-'));

        const subjectRowsHtml = displaySubjects.map((sub, si) => {
            const v1 = String(sub.id).startsWith('STD_') ? undefined : HR.scoreMap[`EXAM_S1_${st.id}_${sub.id}`];
            const v2 = String(sub.id).startsWith('STD_') ? undefined : HR.scoreMap[`EXAM_S2_${st.id}_${sub.id}`];
            const vy = subValYr[sub.id] ? subValYr[sub.id][st.id] : undefined;
            const rk1 = subRankS1[sub.id] ? subRankS1[sub.id][st.id] : null;
            const rk2 = subRankS2[sub.id] ? subRankS2[sub.id][st.id] : null;
            const rky = subRankYr[sub.id] ? subRankYr[sub.id][st.id] : null;
            return `
                <tr>
                    <td style="${rowStyle}">${si + 1}</td>
                    <td class="py-left" style="${rowStyle}">${esc(sub.subjectName)}</td>
                    <td style="${rowStyle}">${v1 !== undefined ? fmtNum(v1) : '-'}</td>
                    <td class="py-rank" style="${rowStyle}">${rk1 || '-'}</td>
                    <td style="${rowStyle}">${v2 !== undefined ? fmtNum(v2) : '-'}</td>
                    <td class="py-rank" style="${rowStyle}">${rk2 || '-'}</td>
                    <td style="${rowStyle}">${vy !== undefined ? fmtNum(vy) : '-'}</td>
                    <td class="py-rank" style="${rowStyle}">${rky || '-'}</td>
                    <td class="py-left" style="${rowStyle}font-size:${teacherColFont};color:#1e293b;">${esc(sub.teacherName || '')}</td>
                </tr>
            `;
        }).join('');

        return `
            <div class="pritibat-a4-page pritibat-year-page ${idx < targetStudents.length - 1 ? 'page-break' : ''}">
                <!-- TOP HEADER & TABLE -->
                <div>
                    <div style="text-align:center;line-height:1.5;">
                        <div class="moul" style="font-size:16px;color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:15.5px;color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                        <div style="font-size:13px;letter-spacing:3px;color:#000;">~❖~</div>
                    </div>
                    <div style="margin-top:-44px;line-height:1.5;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(44)}
                            <div class="moul" style="font-size:14.5px;color:#000;">${esc(ministry)}</div>
                            <div class="moul" style="font-size:14.5px;color:#000;">${esc(school)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;margin-top:3px;">
                        <div class="moul" style="font-size:17px;color:#000;">ព្រឹត្តិបត្រពិន្ទុ ប្រចាំឆ្នាំសិក្សា</div>
                    </div>

                    <!-- STUDENT INFO -->
                    <div style="margin-top:5px;font-size:15px;color:#000;line-height:1.62;">
                        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;">
                            <div>ឈ្មោះសិស្ស <span class="moul" style="font-size:15.5px;margin-left:6px;">${esc(st.name)}</span></div>
                            <div>ភេទ <strong>${esc(st.gender || '-')}</strong></div>
                            <div>ថ្នាក់ទី <strong>${esc(HR.className)}</strong></div>
                            <div>ឆ្នាំសិក្សា <strong>${esc(HR.academicYear)}</strong></div>
                            <div>ចំនួនសិស្សសរុប <strong>${totalStu}</strong>នាក់</div>
                        </div>
                        <div style="text-align:center;">ជាសិស្សនៃ${esc(school)}</div>
                    </div>

                    <!-- ANNUAL 9-COLUMN BLACK TABLE -->
                    <table class="pritibat-year-table" style="margin-top:5px;font-size:${tableFont};">
                        <thead style="font-size:${hdrFont};">
                            <tr>
                                <th rowspan="2" style="width:5%;">ល.រ</th>
                                <th rowspan="2" style="width:21%;">មុខវិជ្ជា</th>
                                <th colspan="2" style="width:15%;">ឆមាសទី១</th>
                                <th colspan="2" style="width:15%;">ឆមាសទី២</th>
                                <th colspan="2" style="width:15%;">ប្រចាំឆ្នាំ</th>
                                <th rowspan="2" style="width:29%;">មូលវិចារ ហត្ថលេខា និងឈ្មោះគ្រូ</th>
                            </tr>
                            <tr>
                                <th style="width:7.5%;">ពិន្ទុ</th>
                                <th style="width:7.5%;">ចំ.ថ្នាក់</th>
                                <th style="width:7.5%;">ពិន្ទុ</th>
                                <th style="width:7.5%;">ចំ.ថ្នាក់</th>
                                <th style="width:7.5%;">ពិន្ទុ</th>
                                <th style="width:7.5%;">ចំ.ថ្នាក់</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjectRowsHtml}
                            <!-- SUMMARY ROWS -->
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};font-weight:700;white-space:nowrap;">ពិន្ទុប្រឡងឆមាស</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(e1.total)}</td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(e2.total)}</td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};font-weight:700;">${yrTotalExam}</td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};font-weight:700;white-space:nowrap;">ម.ពិន្ទុប្រឡងឆមាស</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(e1.avg)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${e1.rank || '-'}</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(e2.avg)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${e2.rank || '-'}</td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};font-weight:700;white-space:nowrap;">ម.ពិន្ទុខែប្រចាំឆមាស</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(r1.avgMonths)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${m1.rank || '-'}</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(r2.avgMonths)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${m2.rank || '-'}</td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};"></td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};font-weight:700;white-space:nowrap;">ម.ពិន្ទុប្រចាំឆមាស</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(r1.avg)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${r1.rank || '-'}</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(r2.avg)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${r2.rank || '-'}</td>
                                <td style="padding:${cellPad};font-weight:700;">${fmtNum(ry.avg)}</td>
                                <td class="py-rank" style="padding:${cellPad};">${ry.rank || '-'}</td>
                                <td style="padding:${cellPad};font-weight:700;">${(ry.mention?.code && ry.mention.code !== '-') ? `និទ្ទេស ${formatMentionDisplay(ry.mention)}` : ''}</td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};">សីលធម៌រស់នៅ</td>
                                <td colspan="7" class="py-left" style="padding:${cellPad};padding-left:14px;">ល្អ</td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};">ពលកម្ម-បង្កបង្កើនផល</td>
                                <td colspan="7" class="py-left" style="padding:${cellPad};padding-left:14px;">ល្អ</td>
                            </tr>
                            <tr>
                                <td style="padding:${cellPad};"></td>
                                <td class="py-left" style="padding:${cellPad};">សុខភាព-អនាម័យ</td>
                                <td colspan="7" class="py-left" style="padding:${cellPad};padding-left:14px;">ល្អ</td>
                            </tr>
                            <!-- ABSENCE SUB-TABLE -->
                            <tr>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">ចំនួនអវត្តមាន</td>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">ឆមាសទី១</td>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">ឆមាសទី២</td>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">ប្រចាំឆ្នាំ</td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                            <tr>
                                <td colspan="2" style="padding:${cellPad};">មានច្បាប់</td>
                                <td colspan="2" style="padding:${cellPad};">${att.s1P}</td>
                                <td colspan="2" style="padding:${cellPad};">${att.s2P}</td>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">${att.yrP}</td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                            <tr>
                                <td colspan="2" style="padding:${cellPad};">ឥតច្បាប់</td>
                                <td colspan="2" style="padding:${cellPad};">${att.s1U}</td>
                                <td colspan="2" style="padding:${cellPad};">${att.s2U}</td>
                                <td colspan="2" style="padding:${cellPad};font-weight:700;">${att.yrU}</td>
                                <td style="padding:${cellPad};"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- SIGNATURES (KEPT CLEANLY ON PAGE 1) -->
                <div style="display:grid;grid-template-columns:42% 54%;justify-content:space-between;align-items:start;row-gap:3px;margin-top:8px;padding:0 16px;">
                    <div></div>
                    <div style="text-align:center;">
                        <div style="font-size:15px;color:#000;line-height:1.5;">${esc(lunarDate)}</div>
                        <div style="font-size:15px;color:#000;line-height:1.5;">${esc(solarDate)}</div>
                    </div>
                    <div style="text-align:center;">
                        <div style="font-size:15.5px;color:#000;">បានឃើញ និងឯកភាព</div>
                        <div class="moul" style="font-size:15.5px;color:#000;margin-top:2px;">នាយកសាលា</div>
                        ${renderPrincipalStampAndSigHtml({ height: 44, stampSize: 100, sigHeight: 46, sigMaxW: 138, width: 230, stampLeft: 10, stampTop: -26, sigMarginLeft: 46 })}
                    </div>
                    <div style="text-align:center;">
                        <div style="font-size:15.5px;color:#000;font-weight:700;">គ្រូបន្ទុកថ្នាក់</div>
                        ${renderTeacherSigHtml({ height: 40, sigHeight: 42, sigMaxW: 148 })}
                        <div class="moul" style="font-size:16px;color:#000;text-align:left;padding-left:46%;white-space:nowrap;">${esc(teacherName)}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function stripTeacherHonorificForKearik(rawName) {
    if (!rawName) return '';
    let s = String(rawName).replace(/\u200B/g, '').trim();
    // Remove leading លោកគ្រូ / អ្នកគ្រូ / ល.គ. / អ.គ. / គ្រូ so teachers have room to sign in Kearik
    s = s.replace(/^(?:លោកគ្រូ|អ្នកគ្រូ|ល\.?គ\.?|អ\.?គ\.?)(?:\s*[:.\-]*\s*)/u, '').trim();
    s = s.replace(/^(?:គ្រូ)\s+/u, '').trim();
    s = s.replace(/^(?:Teacher|Mr\.?|Mrs\.?|Ms\.?|Miss)\s+/i, '').trim();
    return s || String(rawName).trim();
}

function isKearikStudentCodeHidden() {
    return Boolean(HR.admin && HR.admin.config && HR.admin.config.kearikHideStudentCode === true);
}

function syncKearikHideCodeToggleUi() {
    const wrap = document.getElementById('kearikHideCodeWrap');
    const chk = document.getElementById('kearikHideCodeChk');
    const docType = document.getElementById('reportDocType')?.value || '';
    const isKearik = (docType === 'KEARIK_ONE' || docType === 'KEARIK_ALL');
    const hidden = isKearikStudentCodeHidden();
    if (wrap) {
        wrap.style.display = isKearik ? 'inline-flex' : 'none';
        wrap.classList.toggle('is-active', hidden);
    }
    if (chk) chk.checked = hidden;
}

async function toggleKearikHideStudentCode(hide) {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    HR.admin.config.kearikHideStudentCode = Boolean(hide);
    syncKearikHideCodeToggleUi();
    renderReportDocs();
    try {
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    } catch (_) {}
}

function renderKearikPages(singleStudentId) {
    const area = document.getElementById('reportDocsArea');
    const s1List = computeSemester(1), s2List = computeSemester(2), yrList = computeAnnual();
    const ex1List = computeSinglePeriod('EXAM_S1'), ex2List = computeSinglePeriod('EXAM_S2');

    // Compute ranks for monthly averages in S1 & S2
    const s1MthRankRows = s1List.map(r => ({ student: r.student, avg: r.avgMonths, rank: null }));
    assignRanks(s1MthRankRows);
    const s2MthRankRows = s2List.map(r => ({ student: r.student, avg: r.avgMonths, rank: null }));
    assignRanks(s2MthRankRows);

    const mapBy = (arr) => { const m = {}; arr.forEach(x => m[x.student.id] = x); return m; };
    const s1M = mapBy(s1List), s2M = mapBy(s2List), yrM = mapBy(yrList);
    const ex1M = mapBy(ex1List), ex2M = mapBy(ex2List);
    const s1MthM = mapBy(s1MthRankRows), s2MthM = mapBy(s2MthRankRows);

    // Precompute subject rank maps for EXAM_S1 & EXAM_S2
    const subRankS1 = {}, subRankS2 = {};
    HR.subjects.forEach(sub => {
        subRankS1[sub.id] = computeSubjectRanksForPeriod('EXAM_S1', sub.id);
        subRankS2[sub.id] = computeSubjectRanksForPeriod('EXAM_S2', sub.id);
    });

    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const principal = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '';
    const totalStuKh = toKhmerNum(HR.students.length);

    const targetStudents = singleStudentId
        ? HR.students.map((s, idx) => ({ st: s, num: idx + 1 })).filter(x => String(x.st.id) === String(singleStudentId))
        : HR.students.map((s, idx) => ({ st: s, num: idx + 1 }));

    if (targetStudents.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្ស</div>';
        return;
    }

    const hideStudentCode = isKearikStudentCodeHidden();
    area.innerHTML = targetStudents.map((item, pageIdx) => {
        const st = item.st;
        const r1 = s1M[st.id] || {}, r2 = s2M[st.id] || {}, ry = yrM[st.id] || {};
        const e1 = ex1M[st.id] || {}, e2 = ex2M[st.id] || {};
        const m1 = s1MthM[st.id] || {}, m2 = s2MthM[st.id] || {};
        const att = getStudentSemesterAttendance(st);

        const m1Mention = getMentionByAvg50(r1.avgMonths);
        const m2Mention = getMentionByAvg50(r2.avgMonths);
        const e1Mention = getMentionByAvg50(e1.avg);
        const e2Mention = getMentionByAvg50(e2.avg);

        const subjectRowsHtml = STANDARD_KEARIK_SUBJECTS.map((std, i) => {
            const matched = findMatchingSubject(std);
            let sc1 = '-', rk1 = '-', mn1 = '-';
            let sc2 = '-', rk2 = '-', mn2 = '-';
            let scY = '-', rkY = '-', mnY = '-';
            let tName = '';
            if (matched) {
                tName = stripTeacherHonorificForKearik(matched.teacherName || '');
                const v1 = HR.scoreMap[`EXAM_S1_${st.id}_${matched.id}`];
                const v2 = HR.scoreMap[`EXAM_S2_${st.id}_${matched.id}`];
                if (v1 !== undefined) {
                    sc1 = fmtNum(v1); rk1 = subRankS1[matched.id][st.id] || '-'; mn1 = getSubjectMention(v1, matched.maxScore);
                }
                if (v2 !== undefined) {
                    sc2 = fmtNum(v2); rk2 = subRankS2[matched.id][st.id] || '-'; mn2 = getSubjectMention(v2, matched.maxScore);
                }
                if (v1 !== undefined && v2 !== undefined) {
                    const vy = (v1 + v2) / 2;
                    scY = fmtNum(vy); mnY = getSubjectMention(vy, matched.maxScore);
                } else if (v1 !== undefined) {
                    scY = fmtNum(v1); mnY = getSubjectMention(v1, matched.maxScore);
                } else if (v2 !== undefined) {
                    scY = fmtNum(v2); mnY = getSubjectMention(v2, matched.maxScore);
                }
            }
            return `
                <tr>
                    <td>${toKhmerNum(i + 1)}</td>
                    <td class="k-left">${esc(std.label)}</td>
                    <td>${sc1}</td><td>${rk1}</td><td class="k-blue">${mn1}</td>
                    <td>${sc2}</td><td>${rk2}</td><td class="k-blue">${mn2}</td>
                    <td>${scY}</td><td>${rkY}</td><td class="k-blue">${mnY}</td>
                    <td class="k-left" style="font-size:13px;">${esc(tName)}</td>
                </tr>`;
        }).join('');

        const certS1 = (r1.rank && r1.rank <= 5) ? '១' : '';
        const certS2 = (r2.rank && r2.rank <= 5) ? '១' : '';
        const certYr = (ry.rank && ry.rank <= 5) ? '១' : '';

        return `
            <div class="kearik-page ${pageIdx < targetStudents.length - 1 ? 'page-break' : ''}">
                <div class="kearik-grid">
                    <!-- LEFT COLUMN -->
                    <div class="kearik-left-box">
                        <table class="kearik-table">
                            <thead>
                                <tr>
                                    <th style="width:32px;">ល.រ</th>
                                    <th style="width:82px;">អត្តលេខ</th>
                                    <th>គោត្តនាម និងនាម</th>
                                    <th style="width:44px;">ភេទ</th>
                                    <th style="width:112px;">ថ្ងៃខែឆ្នាំកំណើត</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td style="font-weight:800;">${toKhmerNum(item.num)}</td>
                                    <td>${hideStudentCode ? '' : esc(st.studentCode || '-')}</td>
                                    <td class="k-teal moul">${esc(st.name)}</td>
                                    <td>${esc(st.gender)}</td>
                                    <td>${esc(st.dob || '-')}</td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="kearik-title-bar moul">លទ្ធផលនៃការសិក្សា</div>

                        <table class="kearik-table kearik-study-table" style="border-top:none;">
                            <thead>
                                <tr>
                                    <th rowspan="2" style="width:28px;">ល.រ</th>
                                    <th rowspan="2" style="min-width:96px;">មុខវិជ្ជា</th>
                                    <th colspan="3">ឆមាសទី ១</th>
                                    <th colspan="3">ឆមាសទី ២</th>
                                    <th colspan="3">ប្រចាំឆ្នាំ</th>
                                    <th rowspan="2" style="min-width:86px;font-size:12.5px;line-height:1.25;">មូលវិចារ ហត្ថលេខា<br>និងឈ្មោះគ្រូ</th>
                                </tr>
                                <tr>
                                    <th>ពិន្ទុ</th><th>ចំ.</th><th>និ.</th>
                                    <th>ពិន្ទុ</th><th>ចំ.</th><th>និ.</th>
                                    <th>ពិន្ទុ</th><th>ចំ.</th><th>និ.</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${subjectRowsHtml}
                                <tr>
                                    <td>១៨</td><td class="k-left" style="font-weight:700;white-space:nowrap;">ពិន្ទុប្រឡងឆមាស</td>
                                    <td style="font-weight:700;">${fmtNum(e1.total)}</td><td></td><td></td>
                                    <td style="font-weight:700;">${fmtNum(e2.total)}</td><td></td><td></td>
                                    <td></td><td></td><td></td><td></td>
                                </tr>
                                <tr>
                                    <td>១៩</td><td class="k-left" style="font-weight:700;white-space:nowrap;">ម.ពិន្ទុប្រឡងឆមាស</td>
                                    <td style="font-weight:700;">${fmtNum(e1.avg)}</td><td class="k-red">${e1.rank || '-'}</td><td class="k-blue">${e1Mention.code}</td>
                                    <td style="font-weight:700;">${fmtNum(e2.avg)}</td><td class="k-red">${e2.rank || '-'}</td><td class="k-blue">${e2Mention.code}</td>
                                    <td></td><td></td><td></td><td></td>
                                </tr>
                                <tr>
                                    <td>២០</td><td class="k-left" style="font-weight:700;white-space:nowrap;">ម.ពិន្ទុខែប្រចាំឆមាស</td>
                                    <td style="font-weight:700;">${fmtNum(r1.avgMonths)}</td><td class="k-red">${m1.rank || '-'}</td><td class="k-blue">${m1Mention.code}</td>
                                    <td style="font-weight:700;">${fmtNum(r2.avgMonths)}</td><td class="k-red">${m2.rank || '-'}</td><td class="k-blue">${m2Mention.code}</td>
                                    <td></td><td></td><td></td><td></td>
                                </tr>
                                <tr>
                                    <td>២១</td><td class="k-left" style="font-weight:800;white-space:nowrap;">ម.ពិន្ទុប្រចាំឆមាស</td>
                                    <td style="font-weight:800;">${fmtNum(r1.avg)}</td><td class="k-red">${r1.rank || '-'}</td><td class="k-blue">${r1.mention?.code || '-'}</td>
                                    <td style="font-weight:800;">${fmtNum(r2.avg)}</td><td class="k-red">${r2.rank || '-'}</td><td class="k-blue">${r2.mention?.code || '-'}</td>
                                    <td style="font-weight:800;">${fmtNum(ry.avg)}</td><td class="k-red">${ry.rank || '-'}</td><td class="k-blue">${ry.mention?.code || '-'}</td>
                                    <td></td>
                                </tr>
                            </tbody>
                        </table>

                        <div class="kearik-title-bar moul" style="font-size:15px;">ចំនួនអវត្តមានក្នុងឆ្នាំសិក្សា</div>
                        <table class="kearik-table" style="border-top:none;">
                            <thead>
                                <tr>
                                    <th style="width:28%;">អវត្តមាន</th>
                                    <th>ឆមាសទី ១</th>
                                    <th>ឆមាសទី ២</th>
                                    <th>ប្រចាំឆ្នាំ</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td class="k-left">- មានច្បាប់</td><td>${att.s1P}</td><td>${att.s2P}</td><td style="font-weight:700;">${att.yrP}</td></tr>
                                <tr><td class="k-left">- អត់ច្បាប់</td><td>${att.s1U}</td><td>${att.s2U}</td><td style="font-weight:700;">${att.yrU}</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <!-- RIGHT COLUMN -->
                    <div class="kearik-right-box">
                        <div>
                            <table class="kearik-table" style="border:none;">
                                <tbody>
                                    <tr>
                                        <td class="moul" style="border-top:none;border-left:none;font-size:14.5px;padding:5px 6px;white-space:nowrap;">${esc(school)}</td>
                                        <td style="border-top:none;border-right:none;font-weight:800;width:32%;font-size:14.5px;white-space:nowrap;">សិស្សសរុប ${totalStuKh} នាក់</td>
                                    </tr>
                                    <tr>
                                        <td colspan="2" class="moul" style="border-left:none;border-right:none;font-size:15px;padding:5px;">
                                            ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td colspan="2" class="moul" style="border-left:none;border-right:none;font-size:15px;padding:4px;">ការវាយតម្លៃ</td>
                                    </tr>
                                </tbody>
                            </table>

                            <table class="kearik-table" style="border-left:none;border-right:none;border-top:none;">
                                <thead>
                                    <tr>
                                        <th style="border-left:none;width:44%;">ផ្នែកទាំង ៤</th>
                                        <th>ឆមាសទី១</th>
                                        <th>ឆមាសទី២</th>
                                        <th style="border-right:none;">ប្រចាំឆ្នាំ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr><td class="k-left" style="border-left:none;">១- ការសិក្សា</td><td>${esc(r1.mention?.kh || '-')}</td><td>${esc(r2.mention?.kh || '-')}</td><td style="border-right:none;">${esc(ry.mention?.kh || '-')}</td></tr>
                                    <tr><td class="k-left" style="border-left:none;">២- សីលធម៌រស់នៅ</td><td>ល្អ</td><td>ល្អ</td><td style="border-right:none;">ល្អ</td></tr>
                                    <tr><td class="k-left" style="border-left:none;">៣- ពលកម្ម-បង្កបង្កើនផល</td><td>ល្អបង្គួរ</td><td>ល្អបង្គួរ</td><td style="border-right:none;">ល្អបង្គួរ</td></tr>
                                    <tr><td class="k-left" style="border-left:none;">៤- សុខភាព-អនាម័យ</td><td>ល្អ</td><td>ល្អ</td><td style="border-right:none;">ល្អ</td></tr>
                                </tbody>
                            </table>

                            <div style="text-align:center;font-weight:800;padding:4px;font-size:15px;border-bottom:1px solid #000;" class="moul">ការសរសើរ</div>
                            <table class="kearik-table" style="border-left:none;border-right:none;border-top:none;">
                                <tbody>
                                    <tr><td class="k-left" style="border-left:none;width:44%;font-weight:700;">បានទទួលការសរសើរ</td><td></td><td></td><td style="border-right:none;"></td></tr>
                                    <tr><td class="k-left" style="border-left:none;">- ប័ណ្ណសរសើរចំនួន៖.........</td><td>${certS1}</td><td>${certS2}</td><td style="border-right:none;">${certYr}</td></tr>
                                    <tr><td class="k-left" style="border-left:none;">- លិខិតសរសើរចំនួន៖.......</td><td></td><td></td><td style="border-right:none;"></td></tr>
                                    <tr><td class="k-left" style="border-left:none;">- សក្ខីប័ណ្ណលើកទឹកចិត្ត៖......</td><td></td><td></td><td style="border-right:none;"></td></tr>
                                </tbody>
                            </table>

                            <div style="padding:7px 8px;border-bottom:1px solid #000;font-size:14.5px;color:#000;font-weight:400;">
                                <div class="moul" style="text-align:center;margin-bottom:6px;font-size:15px;color:#000;">លទ្ធផលនៃការប្រឡងបញ្ចប់ភូមិសិក្សា ( ជាប់ ឬ ធ្លាក់ )</div>
                                <div style="white-space:nowrap;">មណ្ឌលប្រឡង.....................................ខេត្ត...............បន្ទប់.........លេខតុ.........</div>
                            </div>
                        </div>

                        <div style="padding:8px 10px 10px;display:flex;flex-direction:column;justify-content:space-between;flex:1;font-size:15px;color:#000;font-weight:400;">
                            <div style="text-align:center;">
                                <div class="moul" style="font-size:15px;color:#000;">មូលវិចារ គ្រូទទួលបន្ទុកថ្នាក់</div>
                                <div style="min-height:52px;padding:6px 4px;font-style:italic;color:#000;">${esc(st.teacherComment || '')}</div>
                                <div>ថ្ងៃទី........ខែ.............ឆ្នាំ........</div>
                                <div class="moul" style="margin-top:2px;font-size:15px;color:#000;">គ្រូបន្ទុកថ្នាក់</div>
                                ${renderTeacherSigHtml({ height: 42, sigHeight: 40, sigMaxW: 135 })}
                                <div class="moul" style="font-size:15px;color:#000;text-align:left;padding-left:46%;white-space:nowrap;">${esc(teacherName)}</div>
                            </div>

                            <div style="text-align:center;margin-top:14px;">
                                <div class="moul" style="font-size:15px;color:#000;">មូលវិចារ នាយកសាលា</div>
                                <div style="min-height:30px;"></div>
                                <div>ថ្ងៃទី........ខែ.............ឆ្នាំ........</div>
                                <div class="moul" style="margin-top:2px;font-size:15px;color:#000;">នាយកសាលា</div>
                                ${renderPrincipalStampAndSigHtml({ height: 46, stampSize: 92, sigHeight: 42, sigMaxW: 125, width: 210, stampLeft: 12, stampTop: -22, sigMarginLeft: 44 })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function printReportDocs() {
    const docType = document.getElementById('reportDocType')?.value || 'TAMDAN_ONE';
    const isLandscape = (docType === 'KEARIK_ONE' || docType === 'KEARIK_ALL');
    if (isLandscape && typeof printA4LandscapeDocument === 'function') {
        printA4LandscapeDocument();
    } else if (!isLandscape && typeof printA4PortraitDocument === 'function') {
        printA4PortraitDocument();
    } else {
        window.print();
    }
}

async function downloadAllStudentsReportPdf() {
    const docSel = document.getElementById('reportDocType');
    if (!docSel) return;
    const cur = docSel.value;
    if (cur === 'TAMDAN_ONE') {
        docSel.value = 'TAMDAN_ALL';
        renderReportDocs();
        await new Promise(r => setTimeout(r, 120));
    } else if (cur === 'PRITIBAT_MONTH_ONE') {
        docSel.value = 'PRITIBAT_MONTH_ALL';
        renderReportDocs();
        await new Promise(r => setTimeout(r, 120));
    } else if (cur === 'PRITIBAT_YEAR_ONE') {
        docSel.value = 'PRITIBAT_YEAR_ALL';
        renderReportDocs();
        await new Promise(r => setTimeout(r, 120));
    } else if (cur === 'KEARIK_ONE') {
        docSel.value = 'KEARIK_ALL';
        renderReportDocs();
        await new Promise(r => setTimeout(r, 120));
    }
    await downloadReportDocsPdf();
}

async function downloadReportDocsPdf() {
    const area = document.getElementById('reportDocsArea');
    if (!area || !area.innerHTML.trim()) return;
    const docType = document.getElementById('reportDocType').value;

    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printReportDocs();
        return;
    }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    const isPortraitReport = (
        docType === 'TAMDAN_ONE' || docType === 'TAMDAN_ALL' ||
        docType === 'PRITIBAT_MONTH_ONE' || docType === 'PRITIBAT_MONTH_ALL' ||
        docType === 'PRITIBAT_YEAR_ONE' || docType === 'PRITIBAT_YEAR_ALL'
    );

    // Select individual pages to render ONE-BY-ONE
    // Avoids browser max-canvas-height blank page bug AND guarantees 0 trailing blank pages!
    let pages = Array.from(area.querySelectorAll('.pritibat-a4-page, .kearik-page, .print-sheet'));
    if (pages.length === 0) pages = [area];

    Swal.fire({
        title: 'កំពុងបង្កើតឯកសារ PDF...',
        html: `<div id="pdfProgText">កំពុងដំណើរការទំព័រទី <b>1</b> / <b>${pages.length}</b> ...</div>`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const orientation = isPortraitReport ? 'portrait' : 'landscape';
        const pdf = new JsPdfCtor({ orientation, unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();   // 210mm (portrait) or 297mm (landscape)
        const pageH = pdf.internal.pageSize.getHeight();  // 297mm (portrait) or 210mm (landscape)
        const margin = isPortraitReport ? 4 : 3;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        for (let i = 0; i < pages.length; i++) {
            const progEl = document.getElementById('pdfProgText');
            if (progEl) {
                progEl.innerHTML = `កំពុងដំណើរការទំព័រទី <b>${i + 1}</b> / <b>${pages.length}</b> ...`;
            }

            const el = pages[i];
            const prevBorder = el.style.border;
            const prevRadius = el.style.borderRadius;
            const prevShadow = el.style.boxShadow;
            const prevMargin = el.style.marginBottom;
            const prevPadding = el.style.padding;
            const prevWidth = el.style.width;

            el.style.border = 'none';
            el.style.borderRadius = '0';
            el.style.boxShadow = 'none';
            el.style.marginBottom = '0';

            const renderW = isPortraitReport ? 840 : 1180;
            if (!isPortraitReport) {
                el.style.padding = '2px';
            }
            el.style.width = `${renderW}px`;
            await ensurePdfImagesReady(el);

            const canvas = await html2canvas(el, {
                scale: pages.length > 20 ? 1.5 : 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                width: renderW,
                windowWidth: renderW + 60
            });

            el.style.border = prevBorder;
            el.style.borderRadius = prevRadius;
            el.style.boxShadow = prevShadow;
            el.style.marginBottom = prevMargin;
            el.style.padding = prevPadding;
            el.style.width = prevWidth;

            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const imgW = canvas.width;
            const imgH = canvas.height;
            const ratio = Math.min(maxW / imgW, maxH / imgH);
            const drawW = imgW * ratio;
            const drawH = imgH * ratio;
            const offsetX = margin + (maxW - drawW) / 2;
            const offsetY = isPortraitReport ? margin : (margin + (maxH - drawH) / 2);

            if (i > 0) pdf.addPage('a4', orientation);
            pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');

            // Yield briefly so UI progress stays smooth on large classes
            await new Promise(r => setTimeout(r, 10));
        }

        const periodSuffix = (
            docType === 'TAMDAN_ONE' || docType === 'TAMDAN_ALL' ||
            docType === 'PRITIBAT_MONTH_ONE' || docType === 'PRITIBAT_MONTH_ALL'
        ) ? `_${document.getElementById('reportPeriodSelect').value}` : '';
        pdf.save(`${docType}${periodSuffix}_${HR.className}_${HR.academicYear}.pdf`);
        Swal.close();
    } catch (e) {
        console.error('PDF generation error:', e);
        Swal.close();
        Swal.fire({
            icon: 'warning',
            title: 'សូមប្រើប៊ូតុងព្រីន (Save as PDF)',
            text: 'មានបញ្ហាក្នុងការបង្កើត PDF ដោយផ្ទាល់។ សូមចុច «🖨️ ព្រីន» រួចជ្រើស Save as PDF។'
        });
    }
}

function getDefaultSolarDate(cfg, school) {
    if (cfg && cfg.solarDate && cfg.solarDate.trim()) return cfg.solarDate.trim();
    const loc = (school && school.includes('១០មករា'))
        ? '១០មករា'
        : (school || '').replace(/^វិទ្យាល័យ\s*/, '').trim() || '១០មករា';
    return `${loc}, ថ្ងៃទី ...... ខែ ............ ឆ្នាំ ២០២៦`;
}

// ==================== TAB 6: STUDENT EXTRA, ID CARDS & SALAKABAT ====================
function buildSingleSalakabatHalf(s, school, lunarDate, solarDate, isSecondCopy) {
    const latinName = s.latinName || s.englishName || '..............................';
    const address = [s.village, s.commune, s.district, s.province].filter(Boolean).join(', ') || '......................................................................';
    const photoHtml = (s.photoUrl && s.photoUrl.trim())
        ? `<img src="${esc(s.photoUrl)}" alt="Photo">`
        : '';
    const schoolCls = isSecondCopy ? '' : 'moul';
    return `
        <div class="salakabat-half">
            <!-- HEADER & PHOTO BOX -->
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div style="flex:1;">
                    <div style="text-align:center;padding-left:92px;line-height:1.65;">
                        <div class="moul" style="font-size:14px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:14px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    </div>
                    <div class="${schoolCls}" style="font-size:14px;margin-top:1px;line-height:1.55;">${esc(school)}</div>
                    <div class="moul" style="text-align:center;padding-left:92px;font-size:14px;margin-top:1px;line-height:1.65;">សលាកបត្រឯកត្តជន</div>
                </div>
                <div class="salakabat-photo-box">${photoHtml}</div>
            </div>

            <!-- STUDENT BIO LINES (EXACT PDF MATCH) -->
            <div style="font-size:16px;line-height:1.78;margin-top:2px;">
                <div style="display:flex;align-items:baseline;gap:28px;flex-wrap:nowrap;">
                    <div style="white-space:nowrap;">គោត្តនាម នាម៖ <span class="moul" style="font-size:16.5px;margin-left:10px;">${esc(s.name)}</span></div>
                    <div style="white-space:nowrap;">(អក្សរឡាតាំង) <strong style="margin-left:6px;">${esc(latinName)}</strong></div>
                </div>
                <div style="display:flex;align-items:baseline;gap:24px;flex-wrap:nowrap;">
                    <div style="white-space:nowrap;">ភេទ <strong style="margin-left:6px;">${esc(s.gender || '-')}</strong></div>
                    <div style="white-space:nowrap;">ជនជាតិ <strong style="margin-left:6px;">ខ្មែរ</strong></div>
                    <div style="white-space:nowrap;">សញ្ជាតិ <strong style="margin-left:6px;">ខ្មែរ</strong></div>
                    <div style="white-space:nowrap;">ថ្ងៃខែឆ្នាំកំណើត <strong style="margin-left:6px;">${esc(s.dob || '......................')}</strong></div>
                </div>
                <div>ទីកន្លែងកំណើត៖ <span style="margin-left:10px;">${esc(s.pob || '...........................................................................')}</span></div>
                <div>ជាសិស្ស &nbsp; ថ្នាក់ទី <strong>"${esc(HR.className)}"</strong> នៃសាលា &nbsp; <span class="moul" style="font-size:15px;">${esc(school)}</span></div>
                <div>ជ្រើសយកភាសា៖ <span style="margin-left:24px;">អង់គ្លេស</span> <span style="margin-left:32px;">សំរាប់មុខវិជ្ជាភាសាបរទេស</span></div>
                <div style="display:grid;grid-template-columns:1.05fr 1fr;gap:10px;padding-left:24px;">
                    <div>ឈ្មោះឪពុក៖ <strong style="margin-left:10px;">${esc(s.fatherName || '......................')}</strong></div>
                    <div>មុខរបរ <span style="margin-left:14px;">${esc(s.fatherOccupation || '......................')}</span></div>
                </div>
                <div style="display:grid;grid-template-columns:1.05fr 1fr;gap:10px;padding-left:24px;">
                    <div>ឈ្មោះម្ដាយ៖ <strong style="margin-left:10px;">${esc(s.motherName || '......................')}</strong></div>
                    <div>មុខរបរ <span style="margin-left:14px;">${esc(s.motherOccupation || '......................')}</span></div>
                </div>
                <div>អាសយដ្ឋានបច្ចុប្បន្នបេក្ខជន៖ <span style="margin-left:8px;">${esc(address)}</span></div>
            </div>

            <!-- DATE, SIGNATURE & PHONE LINES -->
            <div style="margin-top:2px;font-size:15.5px;line-height:1.6;">
                <div style="text-align:center;margin-left:44%;">
                    <div>${esc(lunarDate)}</div>
                    <div>${esc(solarDate)}</div>
                    <div style="margin-top:2px;">ហត្ថលេខា និងឈ្មោះ</div>
                </div>
                <div style="margin-top:-12px;line-height:1.78;">
                    <div>លេខទូរស័ព្ទផ្ទាល់ខ្លួន <span style="margin-left:6px;">${esc(s.phone || '.............................................')}</span></div>
                    <div>លេខទូរស័ព្ទអាណាព្យាបាល <span style="margin-left:6px;">${esc(s.parentPhone || '.......................................')}</span></div>
                </div>
            </div>
        </div>
    `;
}

function renderCardsTab() {
    const mode = document.getElementById('cardModeSelect').value;
    const salaSel = document.getElementById('salakabatStudentSelect');
    const btnPdf = document.getElementById('btnSalakabatPdf');
    const btnAllPdf = document.getElementById('btnSalakabatAllPdf');
    const isSalakabat = (mode === 'SALAKABAT' || mode === 'SALAKABAT_ALL');

    salaSel.style.display = mode === 'SALAKABAT' ? 'inline-block' : 'none';
    if (btnPdf) btnPdf.style.display = isSalakabat ? 'inline-flex' : 'none';
    if (btnAllPdf) btnAllPdf.style.display = isSalakabat ? 'inline-flex' : 'none';
    const area = document.getElementById('cardsTabArea');

    if (mode === 'EDIT_EXTRA') {
        area.innerHTML = `
            <div class="table-wrap">
                <table class="hr-table" style="font-size:0.82rem;">
                    <thead>
                        <tr><th>ល.រ</th><th>រូបថត</th><th>គោត្តនាម-នាម</th><th>ថ្ងៃខែឆ្នាំកំណើត</th><th>ទីកន្លែងកំណើត</th><th>លេខទូរស័ព្ទ</th><th>មតិគ្រូបន្ទុកថ្នាក់</th><th>រក្សាទុក</th></tr>
                    </thead>
                    <tbody>
                        ${HR.students.map((s, i) => `
                            <tr id="extra-row-${s.id}">
                                <td>${i + 1}</td>
                                <td>
                                    <img id="extra-img-${s.id}" src="${esc(s.photoUrl || 'https://ui-avatars.com/api/?background=e2e8f0&color=334155&name=' + encodeURIComponent(s.name))}" style="width:42px;height:52px;object-fit:cover;border-radius:6px;display:block;margin:0 auto 4px;">
                                    <input type="file" accept="image/*" style="width:85px;font-size:0.7rem;" onchange="uploadStuPhoto(${s.id}, this)">
                                </td>
                                <td class="text-left" style="font-weight:700;">${esc(s.name)}<br><small style="color:#64748b;">${esc(s.studentCode)}</small></td>
                                <td><input type="text" class="form-control ex-dob" value="${esc(s.dob)}" placeholder="ឧ. ១៧ មករា ២០១០"></td>
                                <td><input type="text" class="form-control ex-pob" value="${esc(s.pob)}" placeholder="ភូមិ-ឃុំ-ស្រុក-ខេត្ត"></td>
                                <td><input type="text" class="form-control ex-phone" value="${esc(s.phone)}" placeholder="012 345 678"></td>
                                <td><input type="text" class="form-control ex-comment" value="${esc(s.teacherComment)}" placeholder="មតិលើព្រឹត្តិបត្រ"></td>
                                <td><button class="btn btn-success btn-sm" onclick="saveStudentExtraRow(${s.id})">💾</button></td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
        return;
    }

    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const principal = cfg.principal || HR.teacher.principalName || '';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, school);

    if (mode === 'ID_CARDS') {
        area.innerHTML = `
            <div class="idcard-grid">
                ${HR.students.map(s => `
                    <div class="idcard">
                        <div class="idcard-head">
                            <div style="font-size:0.78rem;font-weight:700;">${esc(school)}</div>
                            <div class="moul" style="font-size:0.86rem;">ប័ណ្ណសម្គាល់ខ្លួនសិស្ស</div>
                            <div style="font-size:0.72rem;opacity:0.9;">ឆ្នាំសិក្សា៖ ${esc(HR.academicYear)}</div>
                        </div>
                        <div class="idcard-body">
                            <img class="idcard-photo" src="${esc(s.photoUrl || 'https://ui-avatars.com/api/?background=e0e7ff&color=1e3a8a&name=' + encodeURIComponent(s.name))}" alt="Photo">
                            <div style="flex:1;">
                                <div><strong>អត្តលេខ៖</strong> ${esc(s.studentCode)}</div>
                                <div><strong>ឈ្មោះ៖</strong> <strong class="moul" style="color:#1d4ed8;">${esc(s.name)}</strong></div>
                                <div><strong>ភេទ៖</strong> ${esc(s.gender)} &nbsp; <strong>ថ្នាក់៖</strong> ${esc(HR.className)}</div>
                                <div><strong>ថ្ងៃកំណើត៖</strong> ${esc(s.dob || '-')}</div>
                                <div><strong>ទូរស័ព្ទ៖</strong> ${esc(s.phone || '-')}</div>
                                <div style="margin-top:4px;text-align:right;font-size:0.72rem;font-weight:700;position:relative;">
                                    ${(getDocSignatureSettings().showStamp && HR.teacher && HR.teacher.schoolStamp) ? `<img src="${esc(HR.teacher.schoolStamp)}" alt="ត្រា" style="position:absolute;left:0;top:-16px;width:44px;height:44px;object-fit:contain;opacity:0.88;mix-blend-mode:multiply;pointer-events:none;">` : ''}
                                    <span>នាយកសាលា</span>
                                </div>
                            </div>
                        </div>
                    </div>`).join('')}
            </div>`;
        return;
    }

    // SALAKABAT (សលាកបត្រឯកត្តជន - Official 2-Copy A4 Portrait PDF)
    const targetList = (mode === 'SALAKABAT_ALL')
        ? HR.students
        : [HR.students.find(x => String(x.id) === String(salaSel.value)) || HR.students[0]].filter(Boolean);

    if (targetList.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្ស</div>';
        return;
    }

    area.innerHTML = targetList.map((s, idx) => `
        <div class="salakabat-a4-page ${idx < targetList.length - 1 ? 'page-break' : ''}">
            ${buildSingleSalakabatHalf(s, school, lunarDate, solarDate, false)}
            <div class="salakabat-cut-line"></div>
            ${buildSingleSalakabatHalf(s, school, lunarDate, solarDate, true)}
        </div>
    `).join('');
}

async function downloadSalakabatPdf(allStudents) {
    const modeSel = document.getElementById('cardModeSelect');
    if (allStudents && modeSel && modeSel.value !== 'SALAKABAT_ALL') {
        modeSel.value = 'SALAKABAT_ALL';
        renderCardsTab();
        await new Promise(r => setTimeout(r, 120));
    }

    const area = document.getElementById('cardsTabArea');
    const pages = Array.from(area.querySelectorAll('.salakabat-a4-page'));
    if (pages.length === 0) return;

    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printReportDocs();
        return;
    }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    Swal.fire({
        title: 'កំពុងបង្កើតឯកសារសលាកបត្រ PDF...',
        html: `<div id="salaPdfProg">កំពុងដំណើរការទំព័រទី <b>1</b> / <b>${pages.length}</b> ...</div>`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const pdf = new JsPdfCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();   // 210mm
        const pageH = pdf.internal.pageSize.getHeight();  // 297mm
        const margin = 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        for (let i = 0; i < pages.length; i++) {
            const prog = document.getElementById('salaPdfProg');
            if (prog) prog.innerHTML = `កំពុងដំណើរការទំព័រទី <b>${i + 1}</b> / <b>${pages.length}</b> ...`;

            const el = pages[i];
            const prevBorder = el.style.border;
            const prevRadius = el.style.borderRadius;
            const prevShadow = el.style.boxShadow;
            const prevMargin = el.style.marginBottom;

            el.style.border = 'none';
            el.style.borderRadius = '0';
            el.style.boxShadow = 'none';
            el.style.marginBottom = '0';

            const canvas = await html2canvas(el, {
                scale: pages.length > 20 ? 1.5 : 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                width: 840,
                windowWidth: 900
            });

            el.style.border = prevBorder;
            el.style.borderRadius = prevRadius;
            el.style.boxShadow = prevShadow;
            el.style.marginBottom = prevMargin;

            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = margin + (maxW - drawW) / 2;

            if (i > 0) pdf.addPage('a4', 'portrait');
            pdf.addImage(imgData, 'JPEG', offsetX, margin, drawW, drawH, undefined, 'FAST');
            await new Promise(r => setTimeout(r, 10));
        }

        const modeName = modeSel ? modeSel.value : 'SALAKABAT';
        pdf.save(`${modeName}_${HR.className}_${HR.academicYear}.pdf`);
        Swal.close();
    } catch (e) {
        console.error('Salakabat PDF error:', e);
        Swal.close();
        Swal.fire({
            icon: 'warning',
            title: 'សូមប្រើប៊ូតុងព្រីន (Save as PDF)',
            text: 'មានបញ្ហាក្នុងការបង្កើត PDF ដោយផ្ទាល់។ សូមចុច «🖨️ ព្រីន» រួចជ្រើស Save as PDF។'
        });
    }
}

async function saveStudentExtraRow(studentId) {
    const tr = document.getElementById(`extra-row-${studentId}`);
    const payload = {
        studentId, className: HR.className,
        dob: tr.querySelector('.ex-dob').value.trim(),
        pob: tr.querySelector('.ex-pob').value.trim(),
        phone: tr.querySelector('.ex-phone').value.trim(),
        teacherComment: tr.querySelector('.ex-comment').value.trim()
    };
    const res = await fetch('/api/homeroom/student-extra/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    if (res.ok) {
        const s = HR.students.find(x => x.id === studentId);
        if (s) Object.assign(s, payload);
        Swal.fire({ icon: 'success', title: 'រក្សាទុកជោគជ័យ', timer: 900, showConfirmButton: false });
    }
}

async function uploadStuPhoto(studentId, input) {
    if (!input.files || !input.files[0]) return;
    const fd = new FormData();
    fd.append('studentId', studentId);
    fd.append('className', HR.className);
    fd.append('file', input.files[0]);
    const res = await fetch('/api/homeroom/student-extra/upload-photo', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.success) {
        document.getElementById(`extra-img-${studentId}`).src = data.photoUrl;
        const s = HR.students.find(x => x.id === studentId);
        if (s) s.photoUrl = data.photoUrl;
        Swal.fire({ icon: 'success', title: 'បាន Upload រូបថតជោគជ័យ', timer: 900, showConfirmButton: false });
    }
}

// ==================== TAB 7: CLEANING, SEATING & YOUTH COUNCIL ====================
const CLN_DAY_LABELS = ['ថ្ងៃ ចន្ទ', 'ថ្ងៃ អង្គារ', 'ថ្ងៃ ពុធ', 'ថ្ងៃ ព្រហស្បតិ៍', 'ថ្ងៃ សុក្រ', 'ថ្ងៃ សៅរ៍'];

function ensureCleaningGridState() {
    const defaultRoleForRow = (idx) => (idx === 0 ? 'ប្រធាន' : idx === 1 ? 'អនុប្រធាន' : 'សមាជិក');

    // Helper to infer default class monitors from Youth Council if already filled
    const getYouthDefaultLeaders = () => {
        const y = Array.isArray(HR.admin.youth) ? HR.admin.youth : [];
        return [
            (y[0] && y[0].studentName) ? String(y[0].studentName).trim() : '',
            (y[1] && y[1].studentName) ? String(y[1].studentName).trim() : '',
            (y[2] && y[2].studentName) ? String(y[2].studentName).trim() : ''
        ];
    };

    const raw = HR.admin.cleaning;
    // Already in new structured grid format
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray(raw.days) && raw.days.length === 6) {
        if (!Array.isArray(raw.leaders) || raw.leaders.length < 3) {
            const dl = getYouthDefaultLeaders();
            raw.leaders = [
                (raw.leaders && raw.leaders[0]) || dl[0],
                (raw.leaders && raw.leaders[1]) || dl[1],
                (raw.leaders && raw.leaders[2]) || dl[2]
            ];
        }
        raw.topRows = Math.max(1, Math.min(15, Number(raw.topRows) || 6));
        raw.bottomRows = Math.max(1, Math.min(15, Number(raw.bottomRows) || 7));
        raw.days.forEach((d, di) => {
            d.label = CLN_DAY_LABELS[di];
            if (!Array.isArray(d.items)) d.items = [];
            const targetLen = di < 3 ? raw.topRows : raw.bottomRows;
            while (d.items.length < targetLen) {
                d.items.push({ name: '', role: defaultRoleForRow(d.items.length) });
            }
        });
        return raw;
    }

    // Lossless automatic migration from legacy 6-day array [{ day, leader, members }]
    const migratedDays = CLN_DAY_LABELS.map((label, di) => {
        const legacy = (Array.isArray(raw) && raw[di]) ? raw[di] : null;
        const items = [];
        if (legacy) {
            const ldr = String(legacy.leader || '').trim();
            if (ldr) items.push({ name: ldr, role: 'ប្រធាន' });
            const mems = String(legacy.members || '')
                .split(/[,;\n]+/)
                .map(s => s.trim())
                .filter(Boolean);
            mems.forEach(m => {
                items.push({ name: m, role: defaultRoleForRow(items.length) });
            });
        }
        return { label, items };
    });

    const maxTop = Math.max(6, ...migratedDays.slice(0, 3).map(d => d.items.length));
    const maxBot = Math.max(7, ...migratedDays.slice(3, 6).map(d => d.items.length));
    migratedDays.forEach((d, di) => {
        const target = di < 3 ? maxTop : maxBot;
        while (d.items.length < target) {
            d.items.push({ name: '', role: defaultRoleForRow(d.items.length) });
        }
    });

    HR.admin.cleaning = {
        leaders: getYouthDefaultLeaders(),
        topRows: Math.min(15, maxTop),
        bottomRows: Math.min(15, maxBot),
        days: migratedDays
    };
    return HR.admin.cleaning;
}

function updateCleaningLeader(idx, val) {
    const cln = ensureCleaningGridState();
    cln.leaders[idx] = val;
}

function updateCleaningCell(dayIdx, rowIdx, field, val) {
    const cln = ensureCleaningGridState();
    const d = cln.days[dayIdx];
    if (!d) return;
    while (d.items.length <= rowIdx) {
        d.items.push({ name: '', role: rowIdx === 0 ? 'ប្រធាន' : rowIdx === 1 ? 'អនុប្រធាន' : 'សមាជិក' });
    }
    d.items[rowIdx][field] = val;
}

function adjustCleaningHalfRows(half, delta) {
    const cln = ensureCleaningGridState();
    if (half === 'top') {
        cln.topRows = Math.max(1, Math.min(15, cln.topRows + delta));
    } else {
        cln.bottomRows = Math.max(1, Math.min(15, cln.bottomRows + delta));
    }
    renderAdminSubTab();
}

function ensureClassStructureState() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const defaultRoleForRow = (idx) => (idx === 0 ? 'ប្រធាន' : idx === 1 ? 'អនុប្រធាន' : 'សមាជិក');
    const branchTitles = ['អនុសាខាទី១', 'អនុសាខាទី២', 'អនុសាខាទី៣', 'អនុសាខាទី៤', 'អនុសាខាទី៥', 'អនុសាខាទី៦'];

    if (!HR.admin.config.classStructure || typeof HR.admin.config.classStructure !== 'object') {
        // Smart initial default: pull advisor from teacher name + leaders & 6 branches from Cleaning/Youth if present
        const cln = ensureCleaningGridState();
        const defaultAdvisor = (HR.teacher && HR.teacher.fullName) ? String(HR.teacher.fullName).trim() : '';
        const branches = branchTitles.map((title, bi) => {
            const srcItems = (cln.days && cln.days[bi] && Array.isArray(cln.days[bi].items))
                ? cln.days[bi].items.map(it => ({ name: it.name || '', role: it.role || '' }))
                : [];
            return { title, items: srcItems };
        });
        const maxRows = Math.max(6, ...branches.map(b => b.items.length));
        branches.forEach(b => {
            while (b.items.length < maxRows) {
                b.items.push({ name: '', role: defaultRoleForRow(b.items.length) });
            }
        });
        HR.admin.config.classStructure = {
            advisor: defaultAdvisor,
            president: (cln.leaders && cln.leaders[0]) || '',
            vice1: (cln.leaders && cln.leaders[1]) || '',
            vice2: (cln.leaders && cln.leaders[2]) || '',
            rows: Math.min(12, maxRows),
            branches
        };
    }

    const cs = HR.admin.config.classStructure;
    cs.rows = Math.max(1, Math.min(12, Number(cs.rows) || 7));
    if (!Array.isArray(cs.branches) || cs.branches.length !== 6) {
        cs.branches = branchTitles.map(title => ({ title, items: [] }));
    }
    cs.branches.forEach((b, bi) => {
        b.title = branchTitles[bi];
        if (!Array.isArray(b.items)) b.items = [];
        while (b.items.length < cs.rows) {
            b.items.push({ name: '', role: defaultRoleForRow(b.items.length) });
        }
    });
    return cs;
}

function updateClassStructureHeader(field, val) {
    const cs = ensureClassStructureState();
    cs[field] = val;
    if (field === 'advisor') {
        const el = document.getElementById('cstrFooterAdvisorName');
        if (el) el.textContent = val;
    } else if (field === 'president') {
        const el = document.getElementById('cstrFooterPresidentName');
        if (el) el.textContent = val;
    }
}

function updateClassStructureCell(branchIdx, rowIdx, field, val) {
    const cs = ensureClassStructureState();
    const b = cs.branches[branchIdx];
    if (!b) return;
    while (b.items.length <= rowIdx) {
        b.items.push({ name: '', role: rowIdx === 0 ? 'ប្រធាន' : rowIdx === 1 ? 'អនុប្រធាន' : 'សមាជិក' });
    }
    b.items[rowIdx][field] = val;
}

function adjustClassStructureRows(delta) {
    const cs = ensureClassStructureState();
    cs.rows = Math.max(1, Math.min(12, cs.rows + delta));
    renderAdminSubTab();
}

function syncClassStructureFromCleaning() {
    const cln = ensureCleaningGridState();
    const cs = ensureClassStructureState();
    if (cln.leaders) {
        if (cln.leaders[0]) cs.president = cln.leaders[0];
        if (cln.leaders[1]) cs.vice1 = cln.leaders[1];
        if (cln.leaders[2]) cs.vice2 = cln.leaders[2];
    }
    const maxLen = Math.max(1, ...cln.days.map(d => d.items.filter(it => (it.name || '').trim()).length));
    cs.rows = Math.min(12, Math.max(6, maxLen));
    cs.branches.forEach((b, bi) => {
        const src = (cln.days[bi] && Array.isArray(cln.days[bi].items)) ? cln.days[bi].items : [];
        b.items = [];
        for (let r = 0; r < cs.rows; r++) {
            const it = src[r];
            b.items.push({
                name: it ? (it.name || '') : '',
                role: (it && it.name) ? (it.role || (r === 0 ? 'ប្រធាន' : r === 1 ? 'អនុប្រធាន' : 'សមាជិក')) : ''
            });
        }
    });
    renderAdminSubTab();
    Swal.fire({ icon: 'success', title: 'បានទាញទិន្នន័យពី «វេនសម្អាត» ជោគជ័យ!', timer: 1400, showConfirmButton: false });
}

function autoDistributeClassStructure() {
    const cs = ensureClassStructureState();
    const leaderSet = new Set(
        [cs.president, cs.vice1, cs.vice2]
            .map(n => normalizeKhmerMatchKey(n))
            .filter(Boolean)
    );
    const pool = (HR.students || []).filter(s => !leaderSet.has(normalizeKhmerMatchKey(s.name)));
    const total = pool.length;
    const base = Math.floor(total / 6);
    const rem = total % 6;
    const counts = [0, 1, 2, 3, 4, 5].map(i => base + (i >= (6 - rem) ? 1 : 0));
    const maxRows = Math.max(1, ...counts);
    cs.rows = Math.min(12, maxRows);

    let cursor = 0;
    cs.branches.forEach((b, bi) => {
        const cnt = counts[bi];
        b.items = [];
        for (let r = 0; r < cs.rows; r++) {
            if (r < cnt) {
                const stu = pool[cursor++];
                const role = r === 0 ? 'ប្រធាន' : (r === 1 && cnt >= 3 ? 'អនុប្រធាន' : 'សមាជិក');
                b.items.push({ name: stu ? stu.name : '', role });
            } else {
                b.items.push({ name: '', role: '' });
            }
        }
    });
    renderAdminSubTab();
}

function ensureSeatingState() {
    if (!HR.admin.seating || typeof HR.admin.seating !== 'object') {
        const defaultCols = 4;
        const neededRows = Math.max(6, Math.ceil((HR.students.length || 48) / (defaultCols * 2)));
        HR.admin.seating = {
            rows: Math.min(15, neededRows),
            cols: defaultCols,
            colRows: Array(defaultCols).fill(Math.min(15, neededRows)),
            seats: {}
        };
    }
    const st = HR.admin.seating;
    st.cols = Math.max(2, Math.min(6, Number(st.cols) || 4));
    const fallbackRows = Math.max(1, Math.min(15, Number(st.rows) || 6));
    if (!Array.isArray(st.colRows) || st.colRows.length === 0) {
        st.colRows = Array(st.cols).fill(fallbackRows);
    } else {
        st.colRows = st.colRows.slice(0, st.cols).map(v => Math.max(1, Math.min(15, Number(v) || fallbackRows)));
        while (st.colRows.length < st.cols) st.colRows.push(fallbackRows);
    }
    st.rows = Math.max(...st.colRows);
    if (!st.seats || typeof st.seats !== 'object') st.seats = {};
    if (!st.bgTheme || !['kbach-gold', 'white-frame', 'pure-white'].includes(st.bgTheme)) {
        let savedTheme = '';
        try { savedTheme = localStorage.getItem('hr_seating_bg_theme') || ''; } catch (_) {}
        st.bgTheme = ['kbach-gold', 'white-frame', 'pure-white'].includes(savedTheme) ? savedTheme : 'kbach-gold';
    }
    return st;
}

function changeSeatingBgTheme(theme) {
    const st = ensureSeatingState();
    const valid = ['kbach-gold', 'white-frame', 'pure-white'].includes(theme) ? theme : 'kbach-gold';
    st.bgTheme = valid;
    try { localStorage.setItem('hr_seating_bg_theme', valid); } catch (_) {}
    renderAdminSubTab();
}

function addDeskToSeatingCol(colIndex1Based) {
    const st = ensureSeatingState();
    const idx = colIndex1Based - 1;
    if (idx < 0 || idx >= st.colRows.length) return;
    if (st.colRows[idx] >= 15) {
        Swal.fire({ icon: 'info', title: 'ដល់កម្រិតអតិបរមា (១៥ តុ/ជួរ)', timer: 1600, showConfirmButton: false });
        return;
    }
    st.colRows[idx] += 1;
    st.rows = Math.max(...st.colRows);
    renderAdminSubTab();
}

function removeDeskFromSeatingCol(colIndex1Based) {
    const st = ensureSeatingState();
    const idx = colIndex1Based - 1;
    if (idx < 0 || idx >= st.colRows.length) return;
    if (st.colRows[idx] <= 1) return;
    const removedRow = st.colRows[idx];
    delete st.seats[`${removedRow}_${colIndex1Based}_L`];
    delete st.seats[`${removedRow}_${colIndex1Based}_R`];
    delete st.seats[`${removedRow}_${colIndex1Based}`];
    st.colRows[idx] -= 1;
    st.rows = Math.max(...st.colRows);
    renderAdminSubTab();
}

function changeSeatingCols(delta) {
    const st = ensureSeatingState();
    const nextCols = Math.max(2, Math.min(6, st.cols + delta));
    if (nextCols === st.cols) return;
    const refRows = st.colRows[st.colRows.length - 1] || st.rows || 6;
    if (nextCols > st.cols) {
        while (st.colRows.length < nextCols) st.colRows.push(refRows);
    } else {
        st.colRows = st.colRows.slice(0, nextCols);
    }
    st.cols = nextCols;
    st.rows = Math.max(...st.colRows);
    renderAdminSubTab();
}

function adjustAllSeatingCols(delta) {
    const st = ensureSeatingState();
    st.colRows = st.colRows.map(r => Math.max(1, Math.min(15, r + delta)));
    st.rows = Math.max(...st.colRows);
    renderAdminSubTab();
}

let HR_ADMIN_VIEW_MODE = 'AUTO';
let HR_ADMIN_MOBILE_CLN_DAY = 0;
let HR_ADMIN_MOBILE_SEATING_COL = 1;
let HR_ADMIN_MOBILE_STRUCT_BRANCH = 0;
let HR_ADMIN_MOBILE_CCM_TAB = 'MEMBERS';

function getEffectiveAdminViewMode() {
    if (HR_ADMIN_VIEW_MODE === 'CARD' || HR_ADMIN_VIEW_MODE === 'SHEET') return HR_ADMIN_VIEW_MODE;
    return (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'CARD' : 'SHEET';
}

function setAdminViewMode(mode) {
    HR_ADMIN_VIEW_MODE = (mode === 'CARD' || mode === 'SHEET') ? mode : 'AUTO';
    renderAdminSubTab();
}

function selectCleaningMobileDay(dayIdx) {
    HR_ADMIN_MOBILE_CLN_DAY = Math.max(0, Math.min(5, Number(dayIdx) || 0));
    renderAdminSubTab();
}

function setCleaningMobileRole(dayIdx, rowIdx, roleVal, btnEl) {
    updateCleaningCell(dayIdx, rowIdx, 'role', roleVal);
    const wrap = btnEl ? btnEl.parentNode : null;
    if (wrap) {
        wrap.querySelectorAll('.hm-role-pill').forEach(b => b.classList.toggle('active', b.getAttribute('data-role') === roleVal));
    }
}

function selectSeatingMobileCol(colNum) {
    const st = ensureSeatingState();
    HR_ADMIN_MOBILE_SEATING_COL = Math.max(1, Math.min(st.cols, Number(colNum) || 1));
    renderAdminSubTab();
}

function selectStructureMobileBranch(branchIdx) {
    HR_ADMIN_MOBILE_STRUCT_BRANCH = Math.max(0, Math.min(5, Number(branchIdx) || 0));
    renderAdminSubTab();
}

function setStructureMobileRole(branchIdx, rowIdx, roleVal, btnEl) {
    updateClassStructureCell(branchIdx, rowIdx, 'role', roleVal);
    const wrap = btnEl ? btnEl.parentNode : null;
    if (wrap) {
        wrap.querySelectorAll('.hm-role-pill').forEach(b => b.classList.toggle('active', b.getAttribute('data-role') === roleVal));
    }
}

function selectCommitteeMobileTab(tabKey) {
    HR_ADMIN_MOBILE_CCM_TAB = tabKey || 'MEMBERS';
    renderAdminSubTab();
}

function buildAdminMobileViewHtml(sub) {
    const { showStamp, showPrincipalSig, showTeacherSig } = getDocSignatureSettings();

    if (sub === 'CLEANING') {
        const cln = ensureCleaningGridState();
        const dayIdx = Math.max(0, Math.min(5, HR_ADMIN_MOBILE_CLN_DAY));
        const dayNames = ['ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];
        const isTop = dayIdx < 3;
        const rowCount = isTop ? cln.topRows : cln.bottomRows;
        const dayObj = cln.days[dayIdx] || { items: [] };

        const dayPillsHtml = dayNames.map((dName, i) => {
            const cnt = ((cln.days[i] && cln.days[i].items) || []).filter(it => it && String(it.name || '').trim()).length;
            return `<button type="button" class="hm-pill-tab ${i === dayIdx ? 'active' : ''}" onclick="selectCleaningMobileDay(${i})">ថ្ងៃ${dName} <span class="hm-pill-cnt">${cnt}</span></button>`;
        }).join('');

        let slotsHtml = '';
        for (let r = 0; r < rowCount; r++) {
            const item = dayObj.items[r] || { name: '', role: '' };
            const curRole = String(item.role || '').trim();
            slotsHtml += `
                <div class="hm-card" style="padding:10px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span class="hm-rank-badge" style="min-width:30px;height:30px;font-size:0.82rem;">${toKhmerNum(r + 1)}</span>
                        <input type="text" class="hm-inp" style="flex:1;" list="hrCleaningStudentsList" value="${esc(item.name || '')}" placeholder="ឈ្មោះសិស្ស..." oninput="updateCleaningCell(${dayIdx},${r},'name',this.value)">
                    </div>
                    <div class="hm-role-pills">
                        ${['ប្រធាន', 'អនុប្រធាន', 'សមាជិក'].map(role => `
                            <button type="button" class="hm-role-pill ${curRole === role ? 'active' : ''}" data-role="${role}" onclick="setCleaningMobileRole(${dayIdx},${r},'${role}',this)">${role}</button>
                        `).join('')}
                    </div>
                </div>`;
        }

        return `
            <div id="adminMobileView" class="hm-mobile-wrap no-print">
                <div class="hm-card" style="background:linear-gradient(135deg,#eff6ff,#f8fafc);border-color:#bfdbfe;">
                    <button type="button" class="btn btn-primary btn-sm" style="width:100%;justify-content:center;min-height:42px;" onclick="autoDistributeCleaning()">⚡ ចែកវេនសម្អាតស្វ័យប្រវត្តិគ្រប់សិស្ស (${HR.students.length} នាក់)</button>
                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;">
                        <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#fff'};color:${showStamp ? '#991b1b' : '#334155'};">${showStamp ? '🔴 ត្រា' : '⬜ ត្រា'}</button>
                        <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#fff'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">${showPrincipalSig ? '✍️ នាយក' : '⬜ នាយក'}</button>
                        <button type="button" class="btn btn-sm" onclick="toggleTeacherSigFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showTeacherSig ? '#0f766e' : '#64748b'};background:${showTeacherSig ? '#f0fdfa' : '#fff'};color:${showTeacherSig ? '#0f766e' : '#334155'};">${showTeacherSig ? '🖋️ គ្រូ' : '⬜ គ្រូ'}</button>
                    </div>
                </div>

                <div class="hm-card">
                    <div class="hm-card-title" style="color:#1e40af;">👑 ប្រធាន និងអនុប្រធានថ្នាក់ (អ្នកត្រួតពិនិត្យ)</div>
                    <div>
                        <label class="hm-field-lbl">១. ប្រធានថ្នាក់</label>
                        <input type="text" class="hm-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[0] || '')}" placeholder="ឈ្មោះប្រធានថ្នាក់..." oninput="updateCleaningLeader(0,this.value)">
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label class="hm-field-lbl">២. អនុប្រធានទី១</label>
                            <input type="text" class="hm-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[1] || '')}" placeholder="ឈ្មោះអនុ.ទី១..." oninput="updateCleaningLeader(1,this.value)">
                        </div>
                        <div>
                            <label class="hm-field-lbl">៣. អនុប្រធានទី២</label>
                            <input type="text" class="hm-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[2] || '')}" placeholder="ឈ្មោះអនុ.ទី២..." oninput="updateCleaningLeader(2,this.value)">
                        </div>
                    </div>
                </div>

                <div class="hm-pill-tabs">${dayPillsHtml}</div>

                <div class="hm-card" style="background:#f8fafc;border-color:#cbd5e1;padding:10px;">
                    <div class="hm-card-head">
                        <div class="hm-card-title" style="color:#0f172a;">🧹 វេនថ្ងៃ${dayNames[dayIdx]} (${rowCount} ជួរ)</div>
                        <div style="display:inline-flex;gap:5px;">
                            <button type="button" class="btn btn-outline btn-sm" style="min-height:34px;padding:4px 10px;" onclick="adjustCleaningHalfRows('${isTop ? 'top' : 'bottom'}',-1)">➖</button>
                            <button type="button" class="btn btn-outline btn-sm" style="min-height:34px;padding:4px 10px;" onclick="adjustCleaningHalfRows('${isTop ? 'top' : 'bottom'}',1)">➕</button>
                        </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;">${slotsHtml}</div>
                </div>

                <div class="hm-foot-bar">
                    <button type="button" class="btn btn-outline btn-sm" ${dayIdx <= 0 ? 'disabled' : ''} onclick="selectCleaningMobileDay(${dayIdx - 1})">⬅️ ថ្ងៃមុន</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentAdminSubTab()">💾 រក្សាទុក</button>
                    <button type="button" class="btn btn-outline btn-sm" ${dayIdx >= 5 ? 'disabled' : ''} onclick="selectCleaningMobileDay(${dayIdx + 1})">ថ្ងៃបន្ទាប់ ➡️</button>
                </div>
            </div>`;
    }

    if (sub === 'SEATING') {
        const st = ensureSeatingState();
        const { cols, colRows, seats } = st;
        const bgTheme = st.bgTheme || 'kbach-gold';
        const colNum = Math.max(1, Math.min(cols, HR_ADMIN_MOBILE_SEATING_COL));
        HR_ADMIN_MOBILE_SEATING_COL = colNum;
        const totalDesks = colRows.reduce((sum, n) => sum + n, 0);
        const totalSeats = totalDesks * 2;
        const stuCount = HR.students.length;
        const cRows = colRows[colNum - 1] || 1;

        const colTabsHtml = Array.from({ length: cols }, (_, idx) => {
            const c = idx + 1;
            const rCnt = colRows[idx] || 1;
            let filled = 0;
            for (let r = 1; r <= rCnt; r++) {
                if (seats[`${r}_${c}_L`] || seats[`${r}_${c}`]) filled++;
                if (seats[`${r}_${c}_R`]) filled++;
            }
            return `<button type="button" class="hm-pill-tab ${c === colNum ? 'active' : ''}" onclick="selectSeatingMobileCol(${c})">ជួរទី ${toKhmerNum(c)} <span class="hm-pill-cnt">${filled}/${rCnt * 2}</span></button>`;
        }).join('');

        let desksHtml = '';
        for (let r = 1; r <= cRows; r++) {
            const keyL = `${r}_${colNum}_L`;
            const keyR = `${r}_${colNum}_R`;
            const valL = (seats[keyL] !== undefined) ? seats[keyL] : (seats[`${r}_${colNum}`] || '');
            const valR = seats[keyR] || '';
            const optsL = HR.students.map(s => `<option value="${esc(s.name)}" ${valL === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
            const optsR = HR.students.map(s => `<option value="${esc(s.name)}" ${valR === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
            desksHtml += `
                <div class="hm-card" style="padding:10px;">
                    <div class="hm-card-head">
                        <span class="hm-card-title" style="font-size:0.88rem;color:#1e40af;">🪑 តុទី ${toKhmerNum(r)} (ជួរទី ${toKhmerNum(colNum)})</span>
                        <span class="hm-kpi-pill" style="padding:2px 8px;font-size:0.72rem;">២ នាក់</span>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                        <div>
                            <label class="hm-field-lbl">⬅️ អង្គុយឆ្វេង</label>
                            <select class="hm-sel" onchange="HR.admin.seating.seats['${keyL}']=this.value">
                                <option value="">-- ទំនេរ --</option>
                                ${optsL}
                            </select>
                        </div>
                        <div>
                            <label class="hm-field-lbl">➡️ អង្គុយស្តាំ</label>
                            <select class="hm-sel" onchange="HR.admin.seating.seats['${keyR}']=this.value">
                                <option value="">-- ទំនេរ --</option>
                                ${optsR}
                            </select>
                        </div>
                    </div>
                </div>`;
        }

        return `
            <div id="adminMobileView" class="hm-mobile-wrap no-print">
                <div class="hm-kpi-strip">
                    <span class="hm-kpi-pill is-blue">👥 សិស្ស៖ ${stuCount} នាក់</span>
                    <span class="hm-kpi-pill ${totalSeats >= stuCount ? 'is-green' : 'is-amber'}">🪑 ${totalDesks} តុ (${totalSeats} កន្លែង)</span>
                    <span class="hm-kpi-pill">📊 ${cols} ជួរឈរ</span>
                </div>

                <div class="hm-card" style="background:linear-gradient(135deg,#eff6ff,#fffbeb);border-color:#cbd5e1;">
                    <button type="button" class="btn btn-primary btn-sm" style="width:100%;justify-content:center;min-height:42px;" onclick="autoFillSeating()">⚡ រៀបតុសិស្សស្វ័យប្រវត្តិ (២ នាក់/តុ)</button>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:center;">
                        <div style="display:flex;align-items:center;justify-content:space-between;background:#fff;border:1px solid #cbd5e1;border-radius:9px;padding:4px 8px;font-size:0.8rem;font-weight:700;">
                            <span>ជួរឈរ៖</span>
                            <div style="display:inline-flex;align-items:center;gap:6px;">
                                <button type="button" class="hm-step-btn" style="width:32px;height:32px;" onclick="changeSeatingCols(-1)" ${cols <= 2 ? 'disabled' : ''}>−</button>
                                <span>${cols}</span>
                                <button type="button" class="hm-step-btn" style="width:32px;height:32px;" onclick="changeSeatingCols(1)" ${cols >= 6 ? 'disabled' : ''}>+</button>
                            </div>
                        </div>
                        <select class="hm-sel" style="min-height:40px;" onchange="changeSeatingBgTheme(this.value)">
                            <option value="pure-white" ${bgTheme === 'pure-white' ? 'selected' : ''}>🤍 ផ្ទៃពណ៌សសុទ្ធ</option>
                            <option value="white-frame" ${bgTheme === 'white-frame' ? 'selected' : ''}>🖼️ ផ្ទៃស + ស៊ុមក្បាច់</option>
                            <option value="kbach-gold" ${bgTheme === 'kbach-gold' ? 'selected' : ''}>✨ ក្បាច់ខ្មែរពណ៌មាស</option>
                        </select>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;">
                        <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#fff'};color:${showStamp ? '#991b1b' : '#334155'};">${showStamp ? '🔴 ត្រា' : '⬜ ត្រា'}</button>
                        <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#fff'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">${showPrincipalSig ? '✍️ នាយក' : '⬜ នាយក'}</button>
                        <button type="button" class="btn btn-sm" onclick="toggleTeacherSigFromBar()" style="justify-content:center;font-size:0.74rem;border:1.5px solid ${showTeacherSig ? '#0f766e' : '#64748b'};background:${showTeacherSig ? '#f0fdfa' : '#fff'};color:${showTeacherSig ? '#0f766e' : '#334155'};">${showTeacherSig ? '🖋️ គ្រូ' : '⬜ គ្រូ'}</button>
                    </div>
                </div>

                <div class="hm-pill-tabs">${colTabsHtml}</div>

                <div style="text-align:center;background:#1e293b;color:#f8fafc;border-radius:10px;padding:8px 12px;font-weight:800;font-size:0.84rem;letter-spacing:0.3px;">
                    ✦ ក្ដារខៀន (មុខថ្នាក់ / តុគ្រូបង្រៀន) ✦
                </div>

                <div style="display:flex;flex-direction:column;gap:8px;">${desksHtml}</div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <button type="button" class="btn btn-outline btn-sm" style="min-height:42px;justify-content:center;" onclick="addDeskToSeatingCol(${colNum})">➕ បន្ថែម ១ តុ (ជួរទី ${toKhmerNum(colNum)})</button>
                    <button type="button" class="btn btn-outline btn-sm" style="min-height:42px;justify-content:center;color:#dc2626;border-color:#fca5a5;" onclick="removeDeskFromSeatingCol(${colNum})" ${cRows <= 1 ? 'disabled' : ''}>➖ លុប ១ តុចុងក្រោយ</button>
                </div>

                <div class="hm-foot-bar">
                    <button type="button" class="btn btn-outline btn-sm" ${colNum <= 1 ? 'disabled' : ''} onclick="selectSeatingMobileCol(${colNum - 1})">⬅️ ជួរមុន</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentAdminSubTab()">💾 រក្សាទុក</button>
                    <button type="button" class="btn btn-outline btn-sm" ${colNum >= cols ? 'disabled' : ''} onclick="selectSeatingMobileCol(${colNum + 1})">ជួរបន្ទាប់ ➡️</button>
                </div>
            </div>`;
    }

    if (sub === 'STRUCTURE') {
        const cs = ensureClassStructureState();
        const bIdx = Math.max(0, Math.min(5, HR_ADMIN_MOBILE_STRUCT_BRANCH));
        const brTabsHtml = [0, 1, 2, 3, 4, 5].map(i => {
            const cnt = ((cs.branches[i] && cs.branches[i].items) || []).filter(it => it && String(it.name || '').trim()).length;
            return `<button type="button" class="hm-pill-tab ${i === bIdx ? 'active' : ''}" onclick="selectStructureMobileBranch(${i})">អនុសាខាទី ${toKhmerNum(i + 1)} <span class="hm-pill-cnt">${cnt}</span></button>`;
        }).join('');

        let rowsHtml = '';
        for (let r = 0; r < cs.rows; r++) {
            const it = (cs.branches[bIdx] && cs.branches[bIdx].items[r]) ? cs.branches[bIdx].items[r] : { name: '', role: '' };
            const curRole = String(it.role || '').trim();
            rowsHtml += `
                <div class="hm-card" style="padding:10px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span class="hm-rank-badge" style="min-width:30px;height:30px;font-size:0.82rem;">${toKhmerNum(r + 1)}</span>
                        <input type="text" class="hm-inp" style="flex:1;" list="hrStructStudentsList" value="${esc(it.name || '')}" placeholder="ឈ្មោះសិស្ស..." oninput="updateClassStructureCell(${bIdx},${r},'name',this.value)">
                    </div>
                    <div class="hm-role-pills">
                        ${['ប្រធាន', 'អនុប្រធាន', 'សមាជិក'].map(role => `
                            <button type="button" class="hm-role-pill ${curRole === role ? 'active' : ''}" data-role="${role}" onclick="setStructureMobileRole(${bIdx},${r},'${role}',this)">${role}</button>
                        `).join('')}
                    </div>
                </div>`;
        }

        return `
            <div id="adminMobileView" class="hm-mobile-wrap no-print">
                <div class="hm-card" style="background:linear-gradient(135deg,#eff6ff,#f0fdfa);border-color:#bfdbfe;">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                        <button type="button" class="btn btn-primary btn-sm" style="justify-content:center;min-height:42px;" onclick="autoDistributeClassStructure()">⚡ ចែក ៦ អនុសាខាស្វ័យប្រវត្តិ</button>
                        <button type="button" class="btn btn-sm" style="background:#0f766e;color:#fff;justify-content:center;min-height:42px;" onclick="syncClassStructureFromCleaning()">🔄 ទាញពីវេនសម្អាត</button>
                    </div>
                </div>

                <div class="hm-card">
                    <div class="hm-card-title" style="color:#1e40af;">🏛️ ថ្នាក់ដឹកនាំថ្នាក់រៀន</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label class="hm-field-lbl">ទីប្រឹក្សា (គ្រូបន្ទុក)</label>
                            <input type="text" class="hm-inp" value="${esc(cs.advisor || '')}" placeholder="ឈ្មោះគ្រូបន្ទុក..." oninput="updateClassStructureHeader('advisor',this.value)">
                        </div>
                        <div>
                            <label class="hm-field-lbl">ប្រធានថ្នាក់</label>
                            <input type="text" class="hm-inp" list="hrStructStudentsList" value="${esc(cs.president || '')}" placeholder="ឈ្មោះប្រធាន..." oninput="updateClassStructureHeader('president',this.value)">
                        </div>
                        <div>
                            <label class="hm-field-lbl">អនុប្រធានទី១</label>
                            <input type="text" class="hm-inp" list="hrStructStudentsList" value="${esc(cs.vice1 || '')}" placeholder="ឈ្មោះអនុ.ទី១..." oninput="updateClassStructureHeader('vice1',this.value)">
                        </div>
                        <div>
                            <label class="hm-field-lbl">អនុប្រធានទី២</label>
                            <input type="text" class="hm-inp" list="hrStructStudentsList" value="${esc(cs.vice2 || '')}" placeholder="ឈ្មោះអនុ.ទី២..." oninput="updateClassStructureHeader('vice2',this.value)">
                        </div>
                    </div>
                </div>

                <div class="hm-pill-tabs">${brTabsHtml}</div>

                <div class="hm-card" style="background:#f8fafc;border-color:#cbd5e1;padding:10px;">
                    <div class="hm-card-head">
                        <div class="hm-card-title">📌 អនុសាខាទី ${toKhmerNum(bIdx + 1)} (${cs.rows} ជួរ)</div>
                        <div style="display:inline-flex;gap:5px;">
                            <button type="button" class="btn btn-outline btn-sm" style="min-height:34px;padding:4px 10px;" onclick="adjustClassStructureRows(-1)">➖</button>
                            <button type="button" class="btn btn-outline btn-sm" style="min-height:34px;padding:4px 10px;" onclick="adjustClassStructureRows(1)">➕</button>
                        </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;">${rowsHtml}</div>
                </div>

                <div class="hm-foot-bar">
                    <button type="button" class="btn btn-outline btn-sm" ${bIdx <= 0 ? 'disabled' : ''} onclick="selectStructureMobileBranch(${bIdx - 1})">⬅️ អនុសាខាមុន</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentAdminSubTab()">💾 រក្សាទុក</button>
                    <button type="button" class="btn btn-outline btn-sm" ${bIdx >= 5 ? 'disabled' : ''} onclick="selectStructureMobileBranch(${bIdx + 1})">អនុសាខាបន្ទាប់ ➡️</button>
                </div>
            </div>`;
    }

    if (sub === 'COMMITTEE') {
        const cm = ensureClassCommitteeState();
        const tab = HR_ADMIN_MOBILE_CCM_TAB || 'MEMBERS';
        const khNums = ['១', '២', '៣', '៤', '៥', '៦', '៧'];
        const khMonths10 = ['១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩', '១០'];

        let bodyHtml = '';
        if (tab === 'MEMBERS') {
            bodyHtml = cm.members.map((m, idx) => {
                const isStudentSlot = (idx >= 4);
                const listAttr = isStudentSlot ? ' list="hrCommitteeStudentsList"' : '';
                return `
                    <div class="hm-card">
                        <div class="hm-card-head">
                            <span class="hm-card-title" style="color:#4c1d95;">${khNums[idx]}. ${esc(m.groupLabel)}</span>
                            <span class="badge badge-B">${esc(m.roleShort)}</span>
                        </div>
                        <div class="hm-ccm-photo-row">
                            <div class="hm-ccm-photo-tap" onclick="triggerClassCommitteePhotoUpload(${idx})">
                                ${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.name || m.roleShort)}">` : `<span>📷<br>ដាក់រូបថត</span>`}
                                ${m.photo ? `<button type="button" onclick="event.stopPropagation();clearClassCommitteePhoto(${idx})" style="position:absolute;top:2px;right:2px;width:22px;height:22px;border-radius:50%;border:none;background:rgba(220,38,38,0.92);color:#fff;font-size:11px;font-weight:800;cursor:pointer;">✕</button>` : ''}
                            </div>
                            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
                                <div>
                                    <label class="hm-field-lbl">គោត្តនាម និងនាម</label>
                                    <input type="text" class="hm-inp"${listAttr} value="${esc(m.name || '')}" placeholder="ឈ្មោះ..." oninput="updateClassCommitteeMemberField(${idx},'name',this.value)">
                                </div>
                                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                                    <div>
                                        <label class="hm-field-lbl">ភេទ</label>
                                        <select class="hm-sel" onchange="updateClassCommitteeMemberField(${idx},'gender',this.value)">
                                            <option value="ប្រុស" ${m.gender === 'ប្រុស' ? 'selected' : ''}>ប្រុស</option>
                                            <option value="ស្រី" ${m.gender === 'ស្រី' ? 'selected' : ''}>ស្រី</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label class="hm-field-lbl">អាយុ (ឆ្នាំ)</label>
                                        <input type="text" inputmode="numeric" class="hm-inp" value="${esc(m.age || '')}" placeholder="អាយុ..." oninput="updateClassCommitteeMemberField(${idx},'age',this.value)">
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                            <div>
                                <label class="hm-field-lbl">លេខទូរសព្ទ</label>
                                <input type="tel" inputmode="tel" class="hm-inp" value="${esc(m.phone || '')}" placeholder="0..." oninput="updateClassCommitteeMemberField(${idx},'phone',this.value)">
                            </div>
                            <div>
                                <label class="hm-field-lbl">មុខងារបច្ចុប្បន្ន</label>
                                <input type="text" class="hm-inp" value="${esc(m.currentJob || '')}" placeholder="មុខងារ..." oninput="updateClassCommitteeMemberField(${idx},'currentJob',this.value)">
                            </div>
                        </div>
                        <div>
                            <label class="hm-field-lbl">តួនាទី និងភារកិច្ច</label>
                            <textarea class="hm-ta" rows="2" oninput="updateClassCommitteeMemberField(${idx},'duty',this.value)">${esc(m.duty || '')}</textarea>
                        </div>
                    </div>`;
            }).join('');
        } else if (tab === 'PLAN') {
            bodyHtml = `
                <button type="button" class="btn btn-outline btn-sm" style="width:100%;justify-content:center;min-height:42px;" onclick="addClassCommitteeActivityRow()">➕ បន្ថែមសកម្មភាពថ្មី (ទំព័រ ៣)</button>
                ${cm.activities.map((act, rIdx) => {
                    const mSet = new Set(Array.isArray(act.months) ? act.months.map(Number) : []);
                    return `
                        <div class="hm-card">
                            <div>
                                <label class="hm-field-lbl">សកម្មភាពទី ${toKhmerNum(rIdx + 1)}</label>
                                <input type="text" class="hm-inp" value="${esc(act.text || '')}" oninput="updateClassCommitteeActivityText(${rIdx}, this.value)">
                            </div>
                            <div>
                                <label class="hm-field-lbl">កាលវិភាគអនុវត្ត (ចុចជ្រើសរើសខែ ១–១០)</label>
                                <div class="hm-month-grid">
                                    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(mNum => `
                                        <button type="button" class="hm-month-btn ${mSet.has(mNum) ? 'active' : ''}" onclick="toggleClassCommitteeActivityMonth(${rIdx}, ${mNum}, this)">ខែ ${khMonths10[mNum - 1]}</button>
                                    `).join('')}
                                </div>
                            </div>
                        </div>`;
                }).join('')}`;
        } else {
            bodyHtml = `
                <div class="hm-card">
                    <div>
                        <label class="hm-field-lbl">ឈ្មោះមន្ទីរ / ការិយាល័យអប់រំ (ក្បាលទំព័រទី ១)</label>
                        <input type="text" class="hm-inp" value="${esc(cm.officeHeader || '')}" oninput="updateClassCommitteeMeta('officeHeader', this.value)">
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                        <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()" style="justify-content:center;min-height:42px;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#fff'};color:${showStamp ? '#991b1b' : '#334155'};">${showStamp ? '🔴 ត្រាសាលា៖ បង្ហាញ' : '⬜ ត្រា៖ ទំនេរ'}</button>
                        <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()" style="justify-content:center;min-height:42px;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#fff'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">${showPrincipalSig ? '✍️ នាយក៖ បង្ហាញ' : '⬜ នាយក៖ ទំនេរ'}</button>
                    </div>
                </div>`;
        }

        return `
            <div id="adminMobileView" class="hm-mobile-wrap no-print">
                <div class="hm-card" style="background:linear-gradient(135deg,#eff6ff,#f5f3ff);border-color:#c4b5fd;">
                    <button type="button" class="btn btn-primary btn-sm" style="width:100%;justify-content:center;min-height:42px;" onclick="syncClassCommitteeFromClassData()">🔄 ទាញឈ្មោះ &amp; រូបថតគ្រូ/សិស្សស្វ័យប្រវត្តិ</button>
                </div>
                <div class="hm-pill-tabs">
                    <button type="button" class="hm-pill-tab ${tab === 'MEMBERS' ? 'active' : ''}" onclick="selectCommitteeMobileTab('MEMBERS')">👤 សមាជិក ៧ រូប &amp; រូបថត</button>
                    <button type="button" class="hm-pill-tab ${tab === 'PLAN' ? 'active' : ''}" onclick="selectCommitteeMobileTab('PLAN')">📅 ផែនការសកម្មភាព (${cm.activities.length})</button>
                    <button type="button" class="hm-pill-tab ${tab === 'HEADER' ? 'active' : ''}" onclick="selectCommitteeMobileTab('HEADER')">🏛️ ក្បាលឯកសារ</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">${bodyHtml}</div>
                <button type="button" class="btn btn-success btn-sm" style="width:100%;justify-content:center;min-height:44px;font-weight:800;" onclick="saveCurrentAdminSubTab()">💾 រក្សាទុកគណៈកម្មការគ្រប់គ្រងថ្នាក់</button>
            </div>`;
    }

    // YOUTH COUNCIL (ក្រុមប្រឹក្សាយុវជន)
    if (!HR.admin.youth) {
        HR.admin.youth = [
            { role: 'ប្រធានថ្នាក់', studentName: '', phone: '', note: 'ដឹកនាំរួមក្នុងថ្នាក់' },
            { role: 'អនុប្រធានថ្នាក់ទី១', studentName: '', phone: '', note: 'ទទួលបន្ទុកការសិក្សា និងវត្តមាន' },
            { role: 'អនុប្រធានថ្នាក់ទី២', studentName: '', phone: '', note: 'ទទួលបន្ទុកអនាម័យ និងបរិស្ថាន' },
            { role: 'ប្រធានក្រុមទី១', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី១' },
            { role: 'ប្រធានក្រុមទី២', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី២' },
            { role: 'ប្រធានក្រុមទី៣', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី៣' },
            { role: 'ប្រធានក្រុមទី៤', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី៤' },
            { role: 'ទទួលបន្ទុកកីឡា និងសិល្បៈ', studentName: '', phone: '', note: '' },
            { role: 'ទទួលបន្ទុកបណ្ណាល័យ និងសៀវភៅ', studentName: '', phone: '', note: '' }
        ];
    }
    const assignedYouth = HR.admin.youth.filter(y => y && String(y.studentName || '').trim()).length;
    return `
        <div id="adminMobileView" class="hm-mobile-wrap no-print">
            <div class="hm-kpi-strip">
                <span class="hm-kpi-pill is-blue">🎖️ តួនាទីសរុប៖ ${HR.admin.youth.length}</span>
                <span class="hm-kpi-pill is-green">✅ បានជ្រើសរើស៖ ${assignedYouth}/${HR.admin.youth.length}</span>
            </div>
            ${HR.admin.youth.map((y, i) => `
                <div class="hm-card">
                    <div class="hm-card-head">
                        <span class="hm-card-title" style="color:#1e40af;">${toKhmerNum(i + 1)}. ${esc(y.role)}</span>
                        ${y.studentName ? `<span class="badge badge-A">✓ រួចរាល់</span>` : `<span class="badge badge-D">មិនទាន់ជ្រើស</span>`}
                    </div>
                    <div>
                        <label class="hm-field-lbl">គោត្តនាម និងនាមសិស្ស</label>
                        <select class="hm-sel" onchange="HR.admin.youth[${i}].studentName=this.value">
                            <option value="">-- ជ្រើសរើសសិស្ស --</option>
                            ${HR.students.map(s => `<option value="${esc(s.name)}" ${y.studentName === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                        </select>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label class="hm-field-lbl">លេខទូរស័ព្ទ</label>
                            <input type="tel" inputmode="tel" class="hm-inp" value="${esc(y.phone || '')}" placeholder="0..." oninput="HR.admin.youth[${i}].phone=this.value">
                        </div>
                        <div>
                            <label class="hm-field-lbl">ផ្សេងៗ</label>
                            <input type="text" class="hm-inp" value="${esc(y.note || '')}" placeholder="ភារកិច្ច..." oninput="HR.admin.youth[${i}].note=this.value">
                        </div>
                    </div>
                </div>`).join('')}
            <button type="button" class="btn btn-success btn-sm" style="width:100%;justify-content:center;min-height:44px;font-weight:800;" onclick="saveCurrentAdminSubTab()">💾 រក្សាទុកក្រុមប្រឹក្សាយុវជន</button>
        </div>`;
}

function syncAdminSheetFromState() {
    const wrap = document.getElementById('adminSheetWrap');
    const subEl = document.getElementById('adminSubTab');
    if (!wrap || !subEl) return;
    wrap.innerHTML = buildAdminOfficialSheetHtml(subEl.value);
    if (subEl.value === 'COMMITTEE') {
        document.querySelectorAll('#ccmPage2 textarea.ccm-duty-inp').forEach(autoGrowCcmTa);
    }
}

function renderAdminSubTab() {
    const sub = document.getElementById('adminSubTab').value;
    const area = document.getElementById('adminSubTabArea');
    const pdfBtn = document.getElementById('btnAdminSeatingPdf');
    const printBtn = document.getElementById('btnAdminPrint');
    const isLandscapeSub = (sub === 'STRUCTURE');
    const isCommitteeSub = (sub === 'COMMITTEE');
    if (pdfBtn) {
        pdfBtn.style.display = 'inline-flex';
        pdfBtn.innerHTML = isLandscapeSub
            ? '📥 ដោនឡូត PDF (A4 ផ្តេក)'
            : (isCommitteeSub ? '📥 ដោនឡូត PDF (៣ ទំព័រ A4)' : '📥 ដោនឡូត PDF (A4 បញ្ឈរ)');
    }
    if (printBtn) {
        printBtn.innerHTML = isLandscapeSub
            ? '🖨️ ព្រីនតារាង (A4 ផ្តេក)'
            : (isCommitteeSub ? '🖨️ ព្រីន (៣ ទំព័រ A4)' : '🖨️ ព្រីនតារាង (A4 បញ្ឈរ)');
    }

    const mode = getEffectiveAdminViewMode();
    const btnCard = document.getElementById('adminBtnViewCard');
    const btnSheet = document.getElementById('adminBtnViewSheet');
    if (btnCard) btnCard.classList.toggle('active', mode === 'CARD');
    if (btnSheet) btnSheet.classList.toggle('active', mode === 'SHEET');

    const officialHtml = buildAdminOfficialSheetHtml(sub);
    if (mode === 'CARD') {
        area.innerHTML = `
            ${buildAdminMobileViewHtml(sub)}
            <div id="adminSheetWrap" class="hm-sheet-scroll-wrap hm-sheet-hidden-screen">
                ${officialHtml}
            </div>`;
    } else {
        area.innerHTML = `
            <div class="hm-swipe-hint no-print">
                <span>👆 អូសទៅឆ្វេង-ស្តាំ ដើម្បីមើលទម្រង់ A4 ពេញ ឬចុច «📱 កែងាយស្រួលលើទូរស័ព្ទ» ដើម្បីបំពេញងាយស្រួលលើទូរស័ព្ទ</span>
            </div>
            <div id="adminSheetWrap" class="hm-sheet-scroll-wrap">
                ${officialHtml}
            </div>`;
    }
    if (sub === 'COMMITTEE') {
        setTimeout(() => {
            document.querySelectorAll('#ccmPage2 textarea.ccm-duty-inp').forEach(autoGrowCcmTa);
        }, 10);
    }
}

function buildAdminOfficialSheetHtml(sub) {

    if (sub === 'CLEANING') {
        const cln = ensureCleaningGridState();
        const cfg = HR.admin.config || {};
        const { showStamp, showPrincipalSig, showTeacherSig } = getDocSignatureSettings();
        const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');
        const classKhDisplay = toKhmerNum(HR.className || '');
        const stuDatalistOpts = (HR.students || []).map(s => `<option value="${esc(s.name)}"></option>`).join('');

        const buildHalfRows = (startDayIdx, rowCount) => {
            let html = '';
            for (let r = 0; r < rowCount; r++) {
                let cells = '';
                for (let offset = 0; offset < 3; offset++) {
                    const di = startDayIdx + offset;
                    const item = (cln.days[di] && cln.days[di].items[r]) ? cln.days[di].items[r] : { name: '', role: '' };
                    const sepCls = offset > 0 ? ' cln-day-sep' : '';
                    cells += `
                        <td class="${sepCls}" style="font-weight:600;">${toKhmerNum(r + 1)}</td>
                        <td><input type="text" class="cln-name-inp" list="hrCleaningStudentsList" value="${esc(item.name || '')}" oninput="updateCleaningCell(${di},${r},'name',this.value)"></td>
                        <td><input type="text" class="cln-role-inp" list="hrCleaningRoleList" value="${esc(item.role || '')}" oninput="updateCleaningCell(${di},${r},'role',this.value)"></td>
                    `;
                }
                html += `<tr>${cells}</tr>`;
            }
            return html;
        };

        return `
            <datalist id="hrCleaningStudentsList">${stuDatalistOpts}</datalist>
            <datalist id="hrCleaningRoleList">
                <option value="ប្រធាន"></option>
                <option value="អនុប្រធាន"></option>
                <option value="សមាជិក"></option>
            </datalist>
            <div class="no-print" style="max-width:210mm;margin:0 auto 10px;background:linear-gradient(135deg,#eff6ff,#f8fafc);border:1.5px solid #cbd5e1;border-radius:10px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="autoDistributeCleaning()">⚡ ចែកវេនសម្អាតស្វ័យប្រវត្តិគ្រប់សិស្ស</button>
                    <div style="display:inline-flex;align-items:center;gap:3px;background:#fff;border:1px solid #cbd5e1;border-radius:7px;padding:2px 6px;font-size:0.78rem;font-weight:700;">
                        <span>ចន្ទ-ពុធ៖</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustCleaningHalfRows('top',-1)">➖</button>
                        <span>${cln.topRows}</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustCleaningHalfRows('top',1)">➕</button>
                    </div>
                    <div style="display:inline-flex;align-items:center;gap:3px;background:#fff;border:1px solid #cbd5e1;border-radius:7px;padding:2px 6px;font-size:0.78rem;font-weight:700;">
                        <span>ព្រហ-សៅរ៍៖</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustCleaningHalfRows('bottom',-1)">➖</button>
                        <span>${cln.bottomRows}</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustCleaningHalfRows('bottom',1)">➕</button>
                    </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()"
                            style="font-weight:700;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#f8fafc'};color:${showStamp ? '#991b1b' : '#334155'};">
                        ${showStamp ? '🔴 ត្រាសាលា' : '⬜ ត្រា៖ ទំនេរ'}
                    </button>
                    <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#f8fafc'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">
                        ${showPrincipalSig ? '✍️ នាយក' : '⬜ នាយក៖ ទំនេរ'}
                    </button>
                    <button type="button" class="btn btn-sm" onclick="toggleTeacherSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showTeacherSig ? '#0f766e' : '#64748b'};background:${showTeacherSig ? '#f0fdfa' : '#f8fafc'};color:${showTeacherSig ? '#0f766e' : '#334155'};">
                        ${showTeacherSig ? '🖋️ គ្រូ' : '⬜ គ្រូ៖ ទំនេរ'}
                    </button>
                </div>
            </div>

            <div id="adminPrintSheet" class="print-sheet hr-a4-portrait-sheet cln-a4-sheet">
                <div style="margin-bottom:6px;color:#000;">
                    <div style="text-align:center;line-height:1.75;">
                        <div class="moul" style="font-size:14px;color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:14px;color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                        <div style="font-size:12px;color:#000;margin-top:-2px;">~❖~</div>
                    </div>
                    <div style="text-align:left;margin-top:-44px;line-height:1.7;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(46)}
                            <div class="moul" style="font-size:14px;color:#000;">${esc(ministry)}</div>
                            <div class="moul" style="font-size:14px;color:#000;">${esc(school)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;margin-top:4px;line-height:1.75;">
                        <div class="moul" style="font-size:14px;color:#000;">វេនសម្អាតថ្នាក់ប្រចាំសប្តាហ៍</div>
                        <div class="moul" style="font-size:14px;color:#000;">ថ្នាក់ទី ${esc(classKhDisplay)} ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                    </div>
                </div>

                <div class="cln-leaders-bar">
                    <div class="cln-leader-item">
                        <span style="font-weight:700;white-space:nowrap;">១.</span>
                        <input type="text" class="cln-leader-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[0] || '')}" placeholder="ឈ្មោះប្រធានថ្នាក់..." oninput="updateCleaningLeader(0,this.value)">
                        <span style="white-space:nowrap;">(ប្រធាន)</span>
                    </div>
                    <div class="cln-leader-item">
                        <span style="font-weight:700;white-space:nowrap;">២.</span>
                        <input type="text" class="cln-leader-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[1] || '')}" placeholder="ឈ្មោះអនុ.ទី១..." oninput="updateCleaningLeader(1,this.value)">
                        <span style="white-space:nowrap;">(អនុ.ទី១)</span>
                    </div>
                    <div class="cln-leader-item">
                        <span style="font-weight:700;white-space:nowrap;">៣.</span>
                        <input type="text" class="cln-leader-inp" list="hrCleaningStudentsList" value="${esc(cln.leaders[2] || '')}" placeholder="ឈ្មោះអនុ.ទី២..." oninput="updateCleaningLeader(2,this.value)">
                        <span style="white-space:nowrap;">(អនុ.ទី២)</span>
                    </div>
                </div>

                <table class="cln-grid-tbl">
                    <colgroup>
                        <col style="width:4.4%;"><col style="width:19.6%;"><col style="width:9.33%;">
                        <col style="width:4.4%;"><col style="width:19.6%;"><col style="width:9.33%;">
                        <col style="width:4.4%;"><col style="width:19.6%;"><col style="width:9.34%;">
                    </colgroup>
                    <tbody>
                        <tr class="cln-day-grp">
                            <th colspan="3">ថ្ងៃ ចន្ទ</th>
                            <th colspan="3" class="cln-day-sep">ថ្ងៃ អង្គារ</th>
                            <th colspan="3" class="cln-day-sep">ថ្ងៃ ពុធ</th>
                        </tr>
                        <tr class="cln-sub-hdr">
                            <th>ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                            <th class="cln-day-sep">ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                            <th class="cln-day-sep">ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                        </tr>
                        ${buildHalfRows(0, cln.topRows)}
                        <tr class="cln-day-grp">
                            <th colspan="3">ថ្ងៃ ព្រហស្បតិ៍</th>
                            <th colspan="3" class="cln-day-sep">ថ្ងៃ សុក្រ</th>
                            <th colspan="3" class="cln-day-sep">ថ្ងៃ សៅរ៍</th>
                        </tr>
                        <tr class="cln-sub-hdr">
                            <th>ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                            <th class="cln-day-sep">ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                            <th class="cln-day-sep">ល.រ</th><th>គោត្តនាម-នាម</th><th>តួនាទី</th>
                        </tr>
                        ${buildHalfRows(3, cln.bottomRows)}
                    </tbody>
                </table>

                ${getOfficialFooter()}
            </div>`;
    }

    if (sub === 'SEATING') {
        const st = ensureSeatingState();
        const { cols, colRows, seats } = st;
        const bgTheme = st.bgTheme || 'kbach-gold';
        const bgThemeClass = bgTheme === 'pure-white'
            ? 'seating-theme-pure-white'
            : bgTheme === 'white-frame'
                ? 'seating-theme-white-frame'
                : '';
        const totalDesks = colRows.reduce((sum, n) => sum + n, 0);
        const totalSeats = totalDesks * 2;
        const stuCount = HR.students.length;
        const enoughSeats = totalSeats >= stuCount;
        const cfg = HR.admin.config || {};
        const showStamp = (cfg.showSchoolStamp !== false);
        const showPrincipalSig = (cfg.showPrincipalSig !== false);
        const showTeacherSig = (cfg.showTeacherSig !== false);

        let columnsHtml = '';
        for (let c = 1; c <= cols; c++) {
            const cRows = colRows[c - 1];
            let desksHtml = '';
            for (let r = 1; r <= cRows; r++) {
                const keyL = `${r}_${c}_L`;
                const keyR = `${r}_${c}_R`;
                const valL = (seats[keyL] !== undefined) ? seats[keyL] : (seats[`${r}_${c}`] || '');
                const valR = seats[keyR] || '';
                const optsL = HR.students.map(s => `<option value="${esc(s.name)}" ${valL === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
                const optsR = HR.students.map(s => `<option value="${esc(s.name)}" ${valR === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
                desksHtml += `
                    <div class="seating-desk-card">
                        <div class="seating-desk-label">
                            <span>តុទី ${toKhmerNum(r)}</span>
                            <span style="font-size:0.66rem;color:#64748b;font-weight:600;">២ នាក់</span>
                        </div>
                        <div class="seating-desk-pair">
                            <div class="seating-desk-slot">
                                <select onchange="HR.admin.seating.seats['${keyL}']=this.value">
                                    <option value="">-- ឆ្វេង --</option>
                                    ${optsL}
                                </select>
                            </div>
                            <div class="seating-desk-slot">
                                <select onchange="HR.admin.seating.seats['${keyR}']=this.value">
                                    <option value="">-- ស្តាំ --</option>
                                    ${optsR}
                                </select>
                            </div>
                        </div>
                    </div>`;
            }
            columnsHtml += `
                <div class="seating-col-wrap">
                    <div class="seating-col-head">
                        <span>ជួរទី ${toKhmerNum(c)} (${toKhmerNum(cRows)} តុ • ${toKhmerNum(cRows * 2)} នាក់)</span>
                        <span class="seating-col-ctrl no-print">
                            <button type="button" class="seating-col-btn" onclick="addDeskToSeatingCol(${c})" title="បន្ថែម ១ តុ (+២ កន្លែង) ក្នុងជួរទី ${c}">➕</button>
                            <button type="button" class="seating-col-btn btn-del" onclick="removeDeskFromSeatingCol(${c})" title="លុប ១ តុចុងក្រោយក្នុងជួរទី ${c}" ${cRows <= 1 ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>➖</button>
                        </span>
                    </div>
                    ${desksHtml}
                    <div class="seating-col-foot no-print">
                        <button type="button" class="btn btn-outline btn-sm" style="padding:3px 8px;font-size:0.74rem;flex:1;" onclick="addDeskToSeatingCol(${c})">➕ បន្ថែមតុ</button>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:3px 8px;font-size:0.74rem;color:#dc2626;border-color:#fca5a5;" onclick="removeDeskFromSeatingCol(${c})" ${cRows <= 1 ? 'disabled' : ''}>➖ លុបតុ</button>
                    </div>
                </div>`;
        }

        return `
            <div class="no-print" style="background:linear-gradient(135deg,#eff6ff,#fffbeb);border:1.5px solid #cbd5e1;border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <span style="padding:4px 10px;border-radius:999px;font-size:0.82rem;font-weight:800;background:${enoughSeats ? '#dcfce7' : '#fef3c7'};color:${enoughSeats ? '#166534' : '#92400e'};border:1px solid ${enoughSeats ? '#86efac' : '#fcd34d'};">
                        👥 សិស្ស៖ ${stuCount} នាក់ | 🪑 តុសរុប៖ ${totalDesks} តុ (${totalSeats} កន្លែង)
                    </span>
                    <div style="display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:3px 8px;font-size:0.82rem;font-weight:700;">
                        <span>ជួរឈរ៖</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 7px;" onclick="changeSeatingCols(-1)" ${cols <= 2 ? 'disabled' : ''}>➖</button>
                        <span style="min-width:44px;text-align:center;">${cols} ជួរ</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 7px;" onclick="changeSeatingCols(1)" ${cols >= 6 ? 'disabled' : ''}>➕</button>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm" onclick="adjustAllSeatingCols(1)" title="បន្ថែម ១ តុគ្រប់ជួរទាំងអស់ (+${cols * 2} កន្លែង)">➕ បន្ថែម ១ ជួរដេក</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="adjustAllSeatingCols(-1)" title="លុប ១ តុគ្រប់ជួរទាំងអស់">➖ លុប ១ ជួរដេក</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="autoFillSeating()">⚡ រៀបតុសិស្សស្វ័យប្រវត្តិ (២ នាក់/តុ)</button>
                    <div style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid #94a3b8;border-radius:8px;padding:4px 9px;font-size:0.82rem;font-weight:700;">
                        <span>🎨 ផ្ទៃក្រោយ៖</span>
                        <select id="seatingBgThemeSelect" onchange="changeSeatingBgTheme(this.value)"
                                style="border:none;background:transparent;font-weight:700;font-size:0.82rem;color:#0f172a;outline:none;cursor:pointer;font-family:inherit;">
                            <option value="pure-white" ${bgTheme === 'pure-white' ? 'selected' : ''}>🤍 ពណ៌សសុទ្ធ (គ្មានក្បាច់)</option>
                            <option value="white-frame" ${bgTheme === 'white-frame' ? 'selected' : ''}>🖼️ ផ្ទៃសសុទ្ធ + ស៊ុមក្បាច់ខ្មែរ</option>
                            <option value="kbach-gold" ${bgTheme === 'kbach-gold' ? 'selected' : ''}>✨ ផ្ទៃក្បាច់ខ្មែរពណ៌មាស</option>
                        </select>
                    </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" id="btnToggleSeatingStamp" class="btn btn-sm" onclick="toggleOfficialStampFromBar()"
                            style="font-weight:700;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#f8fafc'};color:${showStamp ? '#991b1b' : '#334155'};"
                            title="ចុចដើម្បីដក ឬបង្ហាញត្រាសាលាឌីជីថល (ទុកកន្លែងឱ្យនាយកបោះត្រាផ្ទាល់)">
                        ${showStamp ? '🔴 ត្រាសាលា៖ បង្ហាញ (ចុចដកត្រា)' : '⬜ ត្រាសាលា៖ បានដកចេញ (នាយកបោះត្រាផ្ទាល់)'}
                    </button>
                    <button type="button" id="btnToggleSeatingPSig" class="btn btn-sm" onclick="togglePrincipalSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#f8fafc'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};"
                            title="ចុចដើម្បីលាក់ ឬបង្ហាញហត្ថលេខានាយកឌីជីថល">
                        ${showPrincipalSig ? '✍️ ហត្ថលេខានាយក៖ បង្ហាញ' : '⬜ ហត្ថលេខានាយក៖ ទំនេរ'}
                    </button>
                    <button type="button" id="btnToggleSeatingTSig" class="btn btn-sm" onclick="toggleTeacherSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showTeacherSig ? '#0f766e' : '#64748b'};background:${showTeacherSig ? '#f0fdfa' : '#f8fafc'};color:${showTeacherSig ? '#0f766e' : '#334155'};"
                            title="ចុចដើម្បីលាក់ ឬបង្ហាញហត្ថលេខាគ្រូផ្ទាល់ខ្លួន">
                        ${showTeacherSig ? '🖋️ ហត្ថលេខាគ្រូ៖ បង្ហាញ' : '⬜ ហត្ថលេខាគ្រូ៖ ទំនេរ'}
                    </button>
                </div>
            </div>
            <div id="seatingPrintSheet" class="print-sheet seating-kbach-sheet hr-a4-portrait-sheet ${bgThemeClass}">
                ${getOfficialHeader('ប្លង់តុអង្គុយរបស់សិស្សប្រចាំថ្នាក់', `ថ្នាក់ទី ${HR.className} (១ តុ អង្គុយ ២ នាក់ • សរុប ${toKhmerNum(totalDesks)} តុ)`)}
                <div class="seating-kbach-board">✦ ក្ដារខៀន (WHITEBOARD / តុគ្រូបង្រៀន) ✦</div>
                <div class="seating-columns-grid" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr));">${columnsHtml}</div>
                ${getOfficialFooter()}
            </div>`;
    }

    if (sub === 'STRUCTURE') {
        const cs = ensureClassStructureState();
        const cfg = HR.admin.config || {};
        const { showStamp, showPrincipalSig, showTeacherSig } = getDocSignatureSettings();
        const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
        const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
        const solar = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';
        const principal = cfg.principal || HR.teacher.principalName || '';
        const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');
        const classKhDisplay = toKhmerNum(HR.className || '');
        const hasStamp = showStamp && Boolean(HR.teacher && HR.teacher.schoolStamp);
        const stuDatalistOpts = (HR.students || []).map(s => `<option value="${esc(s.name)}"></option>`).join('');

        let tableRowsHtml = '';
        for (let r = 0; r < cs.rows; r++) {
            let tds = '';
            for (let b = 0; b < 6; b++) {
                const it = (cs.branches[b] && cs.branches[b].items[r]) ? cs.branches[b].items[r] : { name: '', role: '' };
                const sepCls = b > 0 ? ' class="cstr-br-sep"' : '';
                tds += `
                    <td${sepCls}><input type="text" class="cstr-name-inp" list="hrStructStudentsList" value="${esc(it.name || '')}" oninput="updateClassStructureCell(${b},${r},'name',this.value)"></td>
                    <td><input type="text" class="cstr-role-inp" list="hrStructRoleList" value="${esc(it.role || '')}" oninput="updateClassStructureCell(${b},${r},'role',this.value)"></td>
                `;
            }
            tableRowsHtml += `<tr>${tds}</tr>`;
        }

        return `
            <datalist id="hrStructStudentsList">${stuDatalistOpts}</datalist>
            <datalist id="hrStructRoleList">
                <option value="ប្រធាន"></option>
                <option value="អនុប្រធាន"></option>
                <option value="សមាជិក"></option>
            </datalist>
            <div class="no-print" style="max-width:297mm;margin:0 auto 10px;background:linear-gradient(135deg,#eff6ff,#f0fdfa);border:1.5px solid #cbd5e1;border-radius:10px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="autoDistributeClassStructure()">⚡ ចែកអនុសាខា ១–៦ ស្វ័យប្រវត្តិគ្រប់សិស្ស</button>
                    <button type="button" class="btn btn-sm" style="background:#0f766e;color:#fff;" onclick="syncClassStructureFromCleaning()">🔄 ទាញឈ្មោះពី «វេនសម្អាត»</button>
                    <div style="display:inline-flex;align-items:center;gap:3px;background:#fff;border:1px solid #cbd5e1;border-radius:7px;padding:2px 6px;font-size:0.78rem;font-weight:700;">
                        <span>ចំនួនជួរ៖</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustClassStructureRows(-1)">➖</button>
                        <span>${cs.rows}</span>
                        <button type="button" class="btn btn-outline btn-sm" style="padding:1px 6px;" onclick="adjustClassStructureRows(1)">➕</button>
                    </div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()"
                            style="font-weight:700;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#f8fafc'};color:${showStamp ? '#991b1b' : '#334155'};">
                        ${showStamp ? '🔴 ត្រាសាលា' : '⬜ ត្រា៖ ទំនេរ'}
                    </button>
                    <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#f8fafc'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">
                        ${showPrincipalSig ? '✍️ នាយក' : '⬜ នាយក៖ ទំនេរ'}
                    </button>
                    <button type="button" class="btn btn-sm" onclick="toggleTeacherSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showTeacherSig ? '#0f766e' : '#64748b'};background:${showTeacherSig ? '#f0fdfa' : '#f8fafc'};color:${showTeacherSig ? '#0f766e' : '#334155'};">
                        ${showTeacherSig ? '🖋️ គ្រូ' : '⬜ គ្រូ៖ ទំនេរ'}
                    </button>
                </div>
            </div>

            <div style="overflow-x:auto;">
                <div id="classStructureSheet" class="cstr-a4-land-sheet">
                    <div class="cstr-header-top">
                        <div style="text-align:left;line-height:1.65;padding-top:0;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(42)}
                                <div class="moul" style="font-size:14px;color:#000;">${esc(ministry)}</div>
                                <div class="moul" style="font-size:14px;color:#000;">${esc(school)}</div>
                            </div>
                        </div>
                        <div style="text-align:center;line-height:1.75;min-width:255px;">
                            <div class="moul" style="font-size:14px;color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:14px;color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                            <div style="font-size:12px;color:#000;margin-top:-3px;">~❖~</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin:0 0 6px;">
                        <div class="moul" style="font-size:14px;color:#000;">រចនាសម្ព័ន្ធថ្នាក់រៀន ថ្នាក់ទី ${esc(classKhDisplay)} ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                    </div>

                    <!-- Hierarchical Org-Chart Boxes & Vector Connectors -->
                    <div class="cstr-org-wrap">
                        <!-- Row 1: Advisor <-> President -->
                        <div style="display:grid;grid-template-columns:19% 21% 20% 40%;align-items:center;">
                            <div class="cstr-box">
                                <div class="cstr-box-title">ទីប្រឹក្សា</div>
                                <input type="text" class="cstr-box-inp" value="${esc(cs.advisor || '')}" placeholder="ឈ្មោះគ្រូបន្ទុក..." oninput="updateClassStructureHeader('advisor',this.value)">
                            </div>
                            <div style="padding:0 2px;">
                                <svg viewBox="0 0 200 20" style="width:100%;height:18px;display:block;">
                                    <line x1="10" y1="10" x2="190" y2="10" stroke="#000" stroke-width="1.8"/>
                                    <polygon points="0,10 12,5 12,15" fill="#000"/>
                                    <polygon points="200,10 188,5 188,15" fill="#000"/>
                                </svg>
                            </div>
                            <div class="cstr-box">
                                <div class="cstr-box-title">ប្រធាន</div>
                                <input type="text" class="cstr-box-inp" list="hrStructStudentsList" value="${esc(cs.president || '')}" placeholder="ឈ្មោះប្រធានថ្នាក់..." oninput="updateClassStructureHeader('president',this.value)">
                            </div>
                            <div></div>
                        </div>

                        <!-- Connector: President down to Vice 1 & Vice 2 -->
                        <svg viewBox="0 0 1000 24" preserveAspectRatio="none" style="width:100%;height:22px;display:block;">
                            <line x1="500" y1="0" x2="500" y2="12" stroke="#000" stroke-width="1.8"/>
                            <line x1="265" y1="12" x2="735" y2="12" stroke="#000" stroke-width="1.8"/>
                            <line x1="265" y1="12" x2="265" y2="24" stroke="#000" stroke-width="1.8"/>
                            <line x1="735" y1="12" x2="735" y2="24" stroke="#000" stroke-width="1.8"/>
                        </svg>

                        <!-- Row 2: Vice President 1 & Vice President 2 -->
                        <div style="display:grid;grid-template-columns:16.5% 20% 27% 20% 16.5%;align-items:center;">
                            <div></div>
                            <div class="cstr-box">
                                <div class="cstr-box-title">អនុប្រធានទី១</div>
                                <input type="text" class="cstr-box-inp" list="hrStructStudentsList" value="${esc(cs.vice1 || '')}" placeholder="ឈ្មោះអនុ.ទី១..." oninput="updateClassStructureHeader('vice1',this.value)">
                            </div>
                            <div></div>
                            <div class="cstr-box">
                                <div class="cstr-box-title">អនុប្រធានទី២</div>
                                <input type="text" class="cstr-box-inp" list="hrStructStudentsList" value="${esc(cs.vice2 || '')}" placeholder="ឈ្មោះអនុ.ទី២..." oninput="updateClassStructureHeader('vice2',this.value)">
                            </div>
                            <div></div>
                        </div>

                        <!-- Connector: Vice 1 & Vice 2 down to 6 Sub-Branches Table -->
                        <svg viewBox="0 0 1000 20" preserveAspectRatio="none" style="width:100%;height:18px;display:block;">
                            <line x1="265" y1="0" x2="265" y2="20" stroke="#000" stroke-width="1.8"/>
                            <line x1="735" y1="0" x2="735" y2="20" stroke="#000" stroke-width="1.8"/>
                        </svg>
                    </div>

                    <!-- 6 Sub-Branches Table (អនុសាខាទី១ -> អនុសាខាទី៦) -->
                    <table class="cstr-tbl">
                        <colgroup>
                            <col style="width:10.6%;"><col style="width:6.06%;">
                            <col style="width:10.6%;"><col style="width:6.06%;">
                            <col style="width:10.6%;"><col style="width:6.06%;">
                            <col style="width:10.6%;"><col style="width:6.06%;">
                            <col style="width:10.6%;"><col style="width:6.06%;">
                            <col style="width:10.6%;"><col style="width:6.1%;">
                        </colgroup>
                        <thead>
                            <tr>
                                <th colspan="2">អនុសាខាទី១</th>
                                <th colspan="2" class="cstr-br-sep">អនុសាខាទី២</th>
                                <th colspan="2" class="cstr-br-sep">អនុសាខាទី៣</th>
                                <th colspan="2" class="cstr-br-sep">អនុសាខាទី៤</th>
                                <th colspan="2" class="cstr-br-sep">អនុសាខាទី៥</th>
                                <th colspan="2" class="cstr-br-sep">អនុសាខាទី៦</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRowsHtml}
                        </tbody>
                    </table>

                    <!-- 3-Column Official Footer (Principal | Homeroom Teacher/Advisor | Class President) -->
                    <div class="cstr-footer-3" style="row-gap:3px;">
                        <div></div>
                        <div></div>
                        <div>
                            <div>${esc(lunar)}</div>
                            <div>${esc(solar)}</div>
                        </div>
                        <div>
                            <div>បានឃើញ និងឯកភាព</div>
                            <div class="moul" style="font-size:12px;margin-top:2px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 66, stampSize: 102, sigHeight: 50, sigMaxW: 138, width: 230, stampLeft: 12, stampTop: -12, sigMarginLeft: 48 })}
                        </div>
                        <div>
                            <div>បានឃើញ និងឯកភាព</div>
                            <div class="moul" style="font-size:12px;margin-top:2px;">គ្រូបន្ទុកថ្នាក់ហើយក៏ជាទីប្រឹក្សា</div>
                            ${renderTeacherSigHtml({ height: 62, sigHeight: 50, sigMaxW: 145 })}
                            <div id="cstrFooterAdvisorName" class="moul" style="font-size:12px;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(cs.advisor || '')}</div>
                        </div>
                        <div>
                            <div class="moul" style="font-size:12px;">ប្រធាន</div>
                            <div style="height:56px;"></div>
                            <div id="cstrFooterPresidentName" class="moul" style="font-size:12px;margin-top:2px;">${esc(cs.president || '')}</div>
                        </div>
                    </div>
                </div>
            </div>`;
    }

    if (sub === 'COMMITTEE') {
        const cm = ensureClassCommitteeState();
        const cfg = HR.admin.config || {};
        const { showStamp, showPrincipalSig } = getDocSignatureSettings();
        const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ១០មករា';
        const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
        const solar = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';
        const principal = cfg.principal || HR.teacher.principalName || '';
        const hasStamp = showStamp && Boolean(HR.teacher && HR.teacher.schoolStamp);
        const academicYearDisplay = String(HR.academicYear || '២០២៥-២០២៦').trim();
        const classDisplayParts = formatCommitteeClassDisplay(HR.className || '');
        const stuDatalistOpts = (HR.students || []).map(s => `<option value="${esc(s.name)}"></option>`).join('');

        const renderPhotoCard = (m, idx, isTopTier) => {
            const displayCardName = [m.honorific, m.name].filter(Boolean).join(' ').trim();
            const isStudentSlot = (idx >= 4);
            const listAttr = isStudentSlot ? ' list="hrCommitteeStudentsList"' : '';
            const photoInner = m.photo
                ? `<img src="${esc(m.photo)}" alt="${esc(m.name || m.roleShort)}">`
                : `<div class="ccm-photo-placeholder">👤<br><span class="no-print" style="font-size:10px;">ចុចដាក់រូបថត</span></div>`;
            const clearBtn = m.photo
                ? `<button type="button" class="no-print" onclick="event.stopPropagation();clearClassCommitteePhoto(${idx})" title="លុបរូបថត" style="position:absolute;top:2px;right:2px;z-index:4;width:18px;height:18px;border-radius:50%;border:none;background:rgba(220,38,38,0.9);color:#fff;font-size:10px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;">✕</button>`
                : '';
            return `
                <div class="ccm-card ${isTopTier ? 'ccm-card-top' : ''}">
                    <div class="ccm-card-grp">${esc(m.groupLabel)}</div>
                    <div class="ccm-photo-box" onclick="triggerClassCommitteePhotoUpload(${idx})" title="ចុចដើម្បីជ្រើសរើស ឬផ្លាស់ប្តូររូបថត">
                        ${photoInner}
                        ${clearBtn}
                        <div class="ccm-photo-overlay no-print">📷 ប្តូររូបថត</div>
                    </div>
                    <div class="ccm-card-role">${esc(m.roleShort)}</div>
                    <input type="text" id="ccmP1Name_${idx}" class="ccm-card-name-inp"${listAttr}
                           value="${esc(displayCardName)}"
                           placeholder="${esc(m.honorific ? m.honorific + ' ...' : 'ឈ្មោះសិស្ស...')}"
                           oninput="updateClassCommitteeCardName(${idx}, this.value)">
                </div>`;
        };

        const khNums = ['១', '២', '៣', '៤', '៥', '៦', '៧'];
        const membersP2Html = cm.members.map((m, idx) => {
            const isStudentSlot = (idx >= 4);
            const isBoldJob = (idx === 1 || idx >= 4);
            const listAttr = isStudentSlot ? ' list="hrCommitteeStudentsList"' : '';
            return `
                <div class="ccm-member-row">
                    <div style="font-weight:600;padding-top:1px;">${khNums[idx] || (idx + 1)}</div>
                    <div>
                        <div style="display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;">
                            <span>ឈ្មោះ</span>
                            <input type="text" id="ccmP2Name_${idx}" class="ccm-inline-inp ccm-moul"${listAttr} style="width:180px;" value="${esc(m.name || '')}" placeholder="......................" oninput="updateClassCommitteeMemberField(${idx},'name',this.value)">
                            <span>ភេទ</span>
                            <input type="text" id="ccmP2Gender_${idx}" class="ccm-inline-inp" style="width:66px;text-align:center;" value="${esc(m.gender || '')}" placeholder="ប្រុស/ស្រី" oninput="updateClassCommitteeMemberField(${idx},'gender',this.value)">
                            <span>អាយុ៖</span>
                            <input type="text" id="ccmP2Age_${idx}" class="ccm-inline-inp" style="width:46px;text-align:center;" value="${esc(m.age || '')}" placeholder="...." oninput="updateClassCommitteeMemberField(${idx},'age',this.value)">
                            <span>ឆ្នាំ</span>
                        </div>
                        <div style="display:flex;align-items:flex-start;gap:6px;">
                            <span class="moul" style="font-size:12.5px;white-space:nowrap;padding-top:1px;">${esc(m.roleP2)}</span>
                            <div style="flex:1;">
                                <textarea class="ccm-duty-inp" rows="${idx === 0 ? 2 : 1}" oninput="autoGrowCcmTa(this);updateClassCommitteeMemberField(${idx},'duty',this.value)">${esc('គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន ' + (m.duty || ''))}</textarea>
                            </div>
                        </div>
                        <div style="display:flex;align-items:baseline;gap:6px;">
                            <span style="white-space:nowrap;">មុខងារបច្ចុប្បន្នជា ៖</span>
                            <input type="text" class="ccm-inline-inp ${isBoldJob ? 'ccm-moul' : ''}" style="flex:1;min-width:160px;" value="${esc(m.currentJob || '')}" placeholder="...................................." oninput="updateClassCommitteeMemberField(${idx},'currentJob',this.value)">
                        </div>
                        <div style="display:flex;align-items:baseline;gap:6px;">
                            <span style="white-space:nowrap;">លេខទូរសព្ទ៖</span>
                            <input type="text" id="ccmP2Phone_${idx}" class="ccm-inline-inp" style="width:190px;" value="${esc(m.phone || '')}" placeholder="០........................." oninput="updateClassCommitteeMemberField(${idx},'phone',this.value)">
                        </div>
                    </div>
                </div>`;
        }).join('');

        const khMonths10 = ['១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩', '១០'];
        const planRowsHtml = cm.activities.map((act, rIdx) => {
            const mSet = new Set(Array.isArray(act.months) ? act.months.map(Number) : []);
            const monthCells = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(mNum => {
                const isOn = mSet.has(mNum);
                return `<td class="ccm-m-cell ${isOn ? 'active' : ''}" onclick="toggleClassCommitteeActivityMonth(${rIdx}, ${mNum}, this)" title="ចុចដើម្បីដាក់ ឬដកពណ៌ខែទី ${mNum}"></td>`;
            }).join('');
            return `
                <tr>
                    <td class="ccm-act-cell">
                        <input type="text" class="ccm-act-inp" value="${esc(act.text || '')}" oninput="updateClassCommitteeActivityText(${rIdx}, this.value)">
                    </td>
                    ${monthCells}
                </tr>`;
        }).join('');

        return `
            <datalist id="hrCommitteeStudentsList">${stuDatalistOpts}</datalist>
            <input type="file" id="ccmPhotoFileInput" accept="image/*" style="display:none;" onchange="handleClassCommitteePhotoSelected(this)">
            <div class="no-print" style="max-width:210mm;margin:0 auto 10px;background:linear-gradient(135deg,#eff6ff,#f5f3ff);border:1.5px solid #cbd5e1;border-radius:10px;padding:9px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-primary btn-sm" onclick="syncClassCommitteeFromClassData()">🔄 ទាញឈ្មោះ &amp; រូបថតគ្រូ/សិស្សស្វ័យប្រវត្តិ</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="addClassCommitteeActivityRow()">➕ បន្ថែមសកម្មភាព (ទំព័រ៣)</button>
                    <span style="font-size:0.78rem;color:#475569;font-weight:600;">💡 ចុចលើប្រអប់រូបថតដើម្បីប្តូររូប • ចុចលើប្រឡោះខែ ១–១០ ដើម្បីដាក់/ដកពណ៌</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()"
                            style="font-weight:700;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#f8fafc'};color:${showStamp ? '#991b1b' : '#334155'};">
                        ${showStamp ? '🔴 ត្រាសាលា' : '⬜ ត្រា៖ ទំនេរ'}
                    </button>
                    <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()"
                            style="font-weight:700;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#f8fafc'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">
                        ${showPrincipalSig ? '✍️ នាយក' : '⬜ នាយក៖ ទំនេរ'}
                    </button>
                </div>
            </div>

            <div id="classCommitteeContainer">
                <!-- ==================== PAGE 1: ORG CHART WITH PORTRAIT PHOTOS ==================== -->
                <div id="ccmPage1" class="ccm-a4-page">
                    <div class="ccm-header-top">
                        <div style="text-align:left;line-height:1.65;max-width:56%;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(44)}
                                <input type="text" class="ccm-inline-inp ccm-moul" style="font-size:14px;color:#15803d;text-align:center;width:330px;max-width:100%;" value="${esc(cm.officeHeader)}" oninput="updateClassCommitteeMeta('officeHeader', this.value)">
                                <div class="moul" style="font-size:14px;color:#15803d;">${esc(school)}</div>
                            </div>
                        </div>
                        <div style="text-align:center;line-height:1.68;min-width:225px;padding-top:10px;">
                            <div class="moul" style="font-size:14px;color:#15803d;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:14px;color:#15803d;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                            <div style="font-size:12px;color:#15803d;margin-top:-2px;">~❖~</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin:8px 0 10px;line-height:1.85;">
                        <div class="moul" style="font-size:16px;color:#b91c1c;">គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន</div>
                        <div class="moul" style="font-size:15px;color:#b91c1c;">${esc(classDisplayParts)}</div>
                        <div class="moul" style="font-size:14px;color:#b91c1c;">ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                        <div class="moul" style="font-size:14px;color:#2563eb;margin-top:2px;">រចនាសម្ព័ន្ធគណៈកម្មការថ្នាក់រៀន</div>
                    </div>

                    <!-- TIER 1: CHAIRPERSON (PARENT REP) -->
                    ${renderPhotoCard(cm.members[0], 0, true)}

                    <!-- BLUE ARROW DOWN TO TIER 2 -->
                    <svg viewBox="0 0 100 32" style="width:100%;height:30px;display:block;margin:2px 0;">
                        <line x1="50" y1="0" x2="50" y2="22" stroke="#4472c4" stroke-width="4"/>
                        <polygon points="50,31 43,20 57,20" fill="#4472c4"/>
                    </svg>

                    <!-- TIER 2: VICE CHAIRPERSON (HOMEROOM TEACHER) -->
                    ${renderPhotoCard(cm.members[1], 1, true)}

                    <!-- 5-WAY BLUE BRANCHING ARROWS TO TIER 3 -->
                    <svg viewBox="0 0 1000 42" preserveAspectRatio="none" style="width:100%;height:38px;display:block;margin:2px 0;">
                        <line x1="500" y1="0" x2="500" y2="17" stroke="#4472c4" stroke-width="5"/>
                        <line x1="98" y1="17" x2="902" y2="17" stroke="#4472c4" stroke-width="5"/>
                        <line x1="98" y1="15" x2="98" y2="33" stroke="#4472c4" stroke-width="5"/>
                        <polygon points="98,42 89,30 107,30" fill="#4472c4"/>
                        <line x1="299" y1="15" x2="299" y2="33" stroke="#4472c4" stroke-width="5"/>
                        <polygon points="299,42 290,30 308,30" fill="#4472c4"/>
                        <line x1="500" y1="15" x2="500" y2="33" stroke="#4472c4" stroke-width="5"/>
                        <polygon points="500,42 491,30 509,30" fill="#4472c4"/>
                        <line x1="701" y1="15" x2="701" y2="33" stroke="#4472c4" stroke-width="5"/>
                        <polygon points="701,42 692,30 710,30" fill="#4472c4"/>
                        <line x1="902" y1="15" x2="902" y2="33" stroke="#4472c4" stroke-width="5"/>
                        <polygon points="902,42 893,30 911,30" fill="#4472c4"/>
                    </svg>

                    <!-- TIER 3: 5 MEMBERS (2 PARENTS + 3 YOUTH COUNCIL) -->
                    <div class="ccm-bottom-grid">
                        ${renderPhotoCard(cm.members[2], 2, false)}
                        ${renderPhotoCard(cm.members[3], 3, false)}
                        ${renderPhotoCard(cm.members[4], 4, false)}
                        ${renderPhotoCard(cm.members[5], 5, false)}
                        ${renderPhotoCard(cm.members[6], 6, false)}
                    </div>
                </div>

                <!-- ==================== PAGE 2: 7 MEMBERS & DUTIES ROSTER ==================== -->
                <div id="ccmPage2" class="ccm-a4-page">
                    <div class="ccm-p2-intro">
                        គណៈកម្មការគ្រប់គ្រង <span class="moul" style="font-size:13.5px;">${esc(classDisplayParts)}</span> ${esc(school)} មានសមាសភាពចំនួន៧រូប ក្នុងនោះមានតំណាងមាតាបិតាចំនួន៣រូប ក្រុមប្រឹក្សាកុមារយុវជន៣នាក់ និងគ្រូបន្ទុកថ្នាក់១រូប។ គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន គឺជាតំណាងឱ្យមាតាបិតា និងអ្នកអាណាព្យាបាលសិស្សក្នុងថ្នាក់ទាំងអស់ ក្នុងការដឹកនាំ និងគ្រប់គ្រងសកម្មភាពរៀនរបស់សិស្ស ការបង្រៀនរបស់គ្រូ និងការកែលម្អបរិស្ថានថ្នាក់រៀន។
                    </div>

                    <div class="moul" style="font-size:14px;color:#3b1d6e;margin-bottom:10px;">សមាសភាពទាំង ៧ រូប មាន៖</div>

                    <div>
                        ${membersP2Html}
                    </div>
                </div>

                <!-- ==================== PAGE 3: ANNUAL ACTIVITY PLAN & SIGNATURES ==================== -->
                <div id="ccmPage3" class="ccm-a4-page">
                    <div style="text-align:center;margin:6px 0 12px;">
                        <div class="moul" style="font-size:14px;color:#3b1d6e;">តារាងផែនការសកម្មភាពប្រចាំឆ្នាំ</div>
                    </div>

                    <table class="ccm-plan-tbl">
                        <colgroup>
                            <col style="width:45%;">
                            <col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;">
                            <col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;"><col style="width:5.5%;">
                        </colgroup>
                        <thead>
                            <tr>
                                <th rowspan="2" class="moul" style="font-size:12px;">សកម្មភាព</th>
                                <th colspan="10" class="moul" style="font-size:12px;">កាលវិភាគ</th>
                            </tr>
                            <tr>
                                ${khMonths10.map(m => `<th style="font-size:12px;">${m}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${planRowsHtml}
                        </tbody>
                    </table>

                    <div class="ccm-p3-footer">
                        <div style="min-width:250px;padding-top:46px;">
                            <div class="moul" style="font-size:14px;color:#3b1d6e;">ឯកភាពដោយ</div>
                            <div class="moul" style="font-size:14px;color:#3b1d6e;margin-top:4px;">គណៈកម្មការគ្រប់គ្រងសាលារៀន</div>
                            <div class="moul" style="font-size:14px;color:#3b1d6e;margin-top:6px;">ហត្ថលេខា</div>
                        </div>
                        <div style="min-width:290px;">
                            <div>${esc(lunar)}</div>
                            <div>${esc(solar)}</div>
                            <div class="moul" style="font-size:14px;color:#3b1d6e;margin-top:4px;">នាយកសាលា</div>
                            ${renderPrincipalStampAndSigHtml({ height: 82, stampSize: 112, sigHeight: 56, sigMaxW: 150, width: 250, stampLeft: 14, stampTop: -12, sigMarginLeft: 54 })}
                        </div>
                    </div>
                </div>
            </div>`;
    }

    // YOUTH COUNCIL (ក្រុមប្រឹក្សាយុវជន)
    if (!HR.admin.youth) {
        HR.admin.youth = [
            { role: 'ប្រធានថ្នាក់', studentName: '', phone: '', note: 'ដឹកនាំរួមក្នុងថ្នាក់' },
            { role: 'អនុប្រធានថ្នាក់ទី១', studentName: '', phone: '', note: 'ទទួលបន្ទុកការសិក្សា និងវត្តមាន' },
            { role: 'អនុប្រធានថ្នាក់ទី២', studentName: '', phone: '', note: 'ទទួលបន្ទុកអនាម័យ និងបរិស្ថាន' },
            { role: 'ប្រធានក្រុមទី១', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី១' },
            { role: 'ប្រធានក្រុមទី២', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី២' },
            { role: 'ប្រធានក្រុមទី៣', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី៣' },
            { role: 'ប្រធានក្រុមទី៤', studentName: '', phone: '', note: 'គ្រប់គ្រងក្រុមទី៤' },
            { role: 'ទទួលបន្ទុកកីឡា និងសិល្បៈ', studentName: '', phone: '', note: '' },
            { role: 'ទទួលបន្ទុកបណ្ណាល័យ និងសៀវភៅ', studentName: '', phone: '', note: '' }
        ];
    }
    return `
        <div class="no-print" style="max-width:210mm;margin:0 auto 8px;display:flex;justify-content:flex-end;">
            <span style="font-size:0.82rem;color:#475569;font-weight:600;">📄 ទម្រង់ស្តង់ដា A4 បញ្ឈរ (២១០ × ២៩៧ ម.ម)</span>
        </div>
        <div id="adminPrintSheet" class="print-sheet hr-a4-portrait-sheet">
            ${getOfficialHeader('បញ្ជីរាយនាមក្រុមប្រឹក្សាយុវជន និងគណៈកម្មការប្រចាំថ្នាក់', `ថ្នាក់ទី ${HR.className}`)}
            <table class="hr-table" style="margin-top:8px;">
                <thead>
                    <tr>
                        <th style="width:7%;">ល.រ</th>
                        <th style="width:27%;">តួនាទី / ភារកិច្ច</th>
                        <th style="width:26%;">គោត្តនាម និងនាមសិស្ស</th>
                        <th style="width:17%;">លេខទូរស័ព្ទ</th>
                        <th style="width:23%;">ផ្សេងៗ</th>
                    </tr>
                </thead>
                <tbody>
                    ${HR.admin.youth.map((y, i) => `
                        <tr>
                            <td style="text-align:center;font-weight:700;">${i + 1}</td>
                            <td class="text-left" style="font-weight:700;">${esc(y.role)}</td>
                            <td>
                                <select class="form-control" onchange="HR.admin.youth[${i}].studentName=this.value">
                                    <option value="">-- ជ្រើសរើសសិស្ស --</option>
                                    ${HR.students.map(s => `<option value="${esc(s.name)}" ${y.studentName === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                                </select>
                            </td>
                            <td><input type="text" class="form-control" style="text-align:center;" value="${esc(y.phone)}" oninput="HR.admin.youth[${i}].phone=this.value"></td>
                            <td><input type="text" class="form-control" value="${esc(y.note)}" oninput="HR.admin.youth[${i}].note=this.value"></td>
                        </tr>`).join('')}
                </tbody>
            </table>
            ${getOfficialFooter()}
        </div>`;
}

function autoDistributeCleaning() {
    const cln = ensureCleaningGridState();
    const leaderSet = new Set(
        (cln.leaders || [])
            .map(n => normalizeKhmerMatchKey(n))
            .filter(Boolean)
    );
    // Exclude the 3 supervising class monitors (if entered) so they are not double-assigned
    const pool = (HR.students || []).filter(s => !leaderSet.has(normalizeKhmerMatchKey(s.name)));
    const total = pool.length;
    const base = Math.floor(total / 6);
    const rem = total % 6;
    // Place remainder on Thu-Sat (days 3, 4, 5) first so Mon-Wed get `base` and Thu-Sat get `base+1` (matching MoEYS PDF: 6,6,6 / 7,7,7 for 39 students!)
    const dayCounts = [0, 1, 2, 3, 4, 5].map(i => base + (i >= (6 - rem) ? 1 : 0));

    let cursor = 0;
    cln.days = CLN_DAY_LABELS.map((label, di) => {
        const cnt = dayCounts[di];
        const items = [];
        for (let k = 0; k < cnt; k++) {
            const stu = pool[cursor++];
            const role = k === 0 ? 'ប្រធាន' : (k === 1 && cnt >= 3 ? 'អនុប្រធាន' : 'សមាជិក');
            items.push({ name: stu ? stu.name : '', role });
        }
        return { label, items };
    });

    cln.topRows = Math.max(1, ...cln.days.slice(0, 3).map(d => d.items.length), 6);
    cln.bottomRows = Math.max(1, ...cln.days.slice(3, 6).map(d => d.items.length), 6);
    if (total > 0) {
        cln.topRows = Math.max(1, ...cln.days.slice(0, 3).map(d => d.items.length));
        cln.bottomRows = Math.max(1, ...cln.days.slice(3, 6).map(d => d.items.length));
    }
    renderAdminSubTab();
}

function autoFillSeating() {
    const st = ensureSeatingState();
    const { cols } = st;
    const totalDesksNeeded = Math.ceil(HR.students.length / 2);
    let totalSeats = st.colRows.reduce((s, n) => s + n, 0) * 2;
    if (totalSeats < HR.students.length) {
        const minRows = Math.min(15, Math.ceil(totalDesksNeeded / cols));
        st.colRows = st.colRows.map(r => Math.max(r, minRows));
        st.rows = Math.max(...st.colRows);
    }
    const maxR = Math.max(...st.colRows);
    const seats = {};
    let idx = 0;
    for (let r = 1; r <= maxR; r++) {
        for (let c = 1; c <= cols; c++) {
            if (r > st.colRows[c - 1]) continue;
            if (idx < HR.students.length) {
                seats[`${r}_${c}_L`] = HR.students[idx++].name;
            }
            if (idx < HR.students.length) {
                seats[`${r}_${c}_R`] = HR.students[idx++].name;
            }
        }
    }
    st.seats = seats;
    renderAdminSubTab();
}

function printA4PortraitDocument() {
    const oldStyle = document.getElementById('hrDynamicPortraitPrintStyle');
    if (oldStyle) oldStyle.remove();
    const st = document.createElement('style');
    st.id = 'hrDynamicPortraitPrintStyle';
    st.textContent = '@media print { @page { size: A4 portrait; margin: 6mm; } }';
    document.head.appendChild(st);
    const cleanup = () => {
        const el = document.getElementById('hrDynamicPortraitPrintStyle');
        if (el) el.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
}

function prepareSheetCloneForA4Pdf(sourceSheet) {
    const clone = sourceSheet.cloneNode(true);
    clone.removeAttribute('id');
    clone.classList.add('pdf-export-clone');
    clone.classList.remove('hsch-sheet-hidden-screen', 'hm-sheet-hidden-screen');
    clone.style.setProperty('display', 'block', 'important');
    clone.style.width = '794px';
    clone.style.maxWidth = '794px';
    clone.style.minWidth = '794px';
    clone.style.minHeight = '1123px';
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    clone.style.borderRadius = '0';
    if (clone.classList.contains('sec-a4-sheet')) {
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('padding', '32px 38px 26px', 'important');
    } else if (clone.classList.contains('cln-a4-sheet')) {
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('padding', '32px 30px 24px', 'important');
    } else if (clone.classList.contains('hsch-a4-sheet')) {
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('padding', '38px 28px 28px', 'important');
    } else if (!clone.classList.contains('seating-kbach-sheet') || clone.classList.contains('seating-theme-pure-white')) {
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('background-image', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('padding', '36px 38px 30px', 'important');
    } else {
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('padding', '42px 34px 30px', 'important');
    }
    clone.style.setProperty('background-color', '#ffffff', 'important');

    // Safeguard Khmer OpenType shaping in html2canvas: never allow letter-spacing on Khmer headers/banners
    clone.querySelectorAll('.seating-kbach-board, .seating-col-head, .seating-desk-label, .moul, .sec-a4-sheet *, .hsch-a4-sheet *, .cln-a4-sheet *').forEach(el => {
        el.style.letterSpacing = '0px';
    });

    // Remove .no-print elements cleanly
    clone.querySelectorAll('.no-print').forEach(el => el.remove());

    // Copy live form values from sourceSheet -> clone and convert to crisp text spans
    const srcInputs = sourceSheet.querySelectorAll('input, textarea, select');
    const clnInputs = clone.querySelectorAll('input, textarea, select');
    clnInputs.forEach((el, idx) => {
        const orig = srcInputs[idx] || el;
        const tag = el.tagName.toLowerCase();
        const div = document.createElement('div');
        let text = (orig.value || '').trim();
        div.textContent = text;

        const isSecDot = el.classList.contains('sec-dot-inp');
        const isSecCell = el.classList.contains('sec-cell-inp');
        const isSecMoul = el.classList.contains('sec-bold-moul');
        const isHschTime = el.classList.contains('hsch-time-inp');
        const isHschSubj = el.classList.contains('hsch-subj-inp');
        const isClnLeader = el.classList.contains('cln-leader-inp');
        const isClnName = el.classList.contains('cln-name-inp');
        const isClnRole = el.classList.contains('cln-role-inp');
        const isSeatingSelect = Boolean(el.closest('.seating-desk-slot'));
        const isNumberInput = (tag === 'input' && orig.type === 'number');
        if (isSecDot) {
            div.style.cssText = `flex:1;min-width:80px;border-bottom:1.2px dotted #000000;font-family:'Moul','Kantumruy Pro',serif;font-weight:400;font-size:14px;color:#000000;padding:0 6px 3px;min-height:19px;line-height:1.4;letter-spacing:0px;`;
        } else if (isSecCell) {
            const fam = isSecMoul ? "'Moul','Kantumruy Pro',serif" : "'Battambang','Kantumruy Pro',sans-serif";
            div.style.cssText = `font-family:${fam};font-size:12px;font-weight:400;color:#000000;text-align:center;padding:1px 3px;min-height:17px;line-height:1.3;letter-spacing:0px;`;
        } else if (isHschTime || isHschSubj) {
            div.style.cssText = `font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13.5px;font-weight:400;color:#000000;text-align:center;padding:3px 2px;min-height:20px;line-height:1.5;letter-spacing:0px;word-break:break-word;`;
        } else if (isClnLeader) {
            div.style.cssText = `flex:1;min-width:50px;font-family:'Moul','Kantumruy Pro',serif;font-weight:400;font-size:13px;color:#000000;text-align:center;padding:0 3px;min-height:18px;line-height:1.4;letter-spacing:0px;`;
        } else if (isClnName || isClnRole) {
            const align = isClnName ? 'left' : 'center';
            div.style.cssText = `font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:12px;font-weight:500;color:#000000;text-align:${align};padding:1px ${isClnName ? '3px' : '1px'};min-height:17px;line-height:1.32;letter-spacing:0px;word-break:break-word;`;
        } else {
            const origAlign = el.style.textAlign || (isSeatingSelect || isNumberInput ? 'center' : 'left');
            const origWeight = el.style.fontWeight || (isSeatingSelect || isNumberInput ? '700' : '500');
            const origFontSize = isSeatingSelect ? '11.5px' : (el.style.fontSize || '12px');
            div.style.cssText = `font-size:${origFontSize};font-weight:${origWeight};color:#000000;text-align:${origAlign};padding:${isSeatingSelect ? '2px 1px' : '2px 3px'};min-height:${isSeatingSelect ? '18px' : '19px'};line-height:1.45;white-space:${tag === 'textarea' ? 'pre-wrap' : 'normal'};word-break:break-word;`;
        }
        el.parentNode.replaceChild(div, el);
    });
    if (typeof window !== 'undefined' && typeof window.applyMoeysLogoDataUri === 'function') {
        window.applyMoeysLogoDataUri(clone);
    }
    return clone;
}

async function downloadA4PortraitSheetPdf(sheetEl, opts = {}) {
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (!sheetEl || typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printA4PortraitDocument();
        return;
    }
    const btn = opts.buttonId ? document.getElementById(opts.buttonId) : null;
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងបង្កើត PDF...'; }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;z-index:-1;background:#ffffff;';
    document.body.appendChild(host);

    try {
        const clone = prepareSheetCloneForA4Pdf(sheetEl);
        host.appendChild(clone);

        const pdf = new JsPdfCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 210mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const marginX = 5;
        const marginY = 5;
        const maxW = pageW - marginX * 2;
        const maxH = pageH - marginY * 2;

        const addCanvasFitPage = (canvas, isFirst) => {
            if (!isFirst) pdf.addPage('a4', 'portrait');
            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = marginX + (maxW - drawW) / 2;
            const offsetY = marginY;
            pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
        };

        const table = clone.querySelector('table.hr-table');
        const tbody = table ? table.querySelector('tbody') : null;
        const totalHeightPx = clone.scrollHeight;
        const canPaginateTable = !opts.singlePage && tbody && tbody.children.length > 16 && totalHeightPx > 1175;

        if (!canPaginateTable) {
            await ensurePdfImagesReady(clone);
            const canvas = await html2canvas(clone, {
                scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 794, windowWidth: 820
            });
            addCanvasFitPage(canvas, true);
        } else {
            // Row-aware A4 Portrait pagination: never slice a student/item row in half!
            const allRows = Array.from(tbody.children);
            const rowHeights = allRows.map(tr => Math.max(26, tr.getBoundingClientRect().height || 30));
            const theadEl = table.querySelector('thead');
            const tfootEl = table.querySelector('tfoot');
            const theadH = theadEl ? (theadEl.getBoundingClientRect().height || 36) : 36;
            const tfootH = tfootEl ? (tfootEl.getBoundingClientRect().height || 34) : 0;

            // Measure header (children before table) and footer (children after table)
            const children = Array.from(clone.children);
            const tableIdx = children.indexOf(table);
            const beforeEls = children.slice(0, tableIdx);
            const afterEls = children.slice(tableIdx + 1);
            const headerH = beforeEls.reduce((s, el) => s + (el.getBoundingClientRect().height || 0), 0);
            const footerH = afterEls.reduce((s, el) => s + (el.getBoundingClientRect().height || 0), 0);
            const pageBodyBudgetFirst = 1045 - headerH - theadH;
            const pageBodyBudgetNext = 1045 - theadH;

            const chunks = [];
            let cur = [];
            let accH = 0;
            let limit = Math.max(260, pageBodyBudgetFirst);
            allRows.forEach((tr, idx) => {
                const rh = rowHeights[idx];
                if (cur.length > 0 && (accH + rh) > limit) {
                    chunks.push(cur);
                    cur = [tr];
                    accH = rh;
                    limit = Math.max(360, pageBodyBudgetNext);
                } else {
                    cur.push(tr);
                    accH += rh;
                }
            });
            if (cur.length > 0) chunks.push(cur);

            // Check if footer fits comfortably on last chunk; if very tight, add a clean tail page
            const lastChunkH = chunks[chunks.length - 1].reduce((s, tr) => s + (rowHeights[allRows.indexOf(tr)] || 30), 0);
            const lastLimit = (chunks.length === 1) ? pageBodyBudgetFirst : pageBodyBudgetNext;
            const footerNeedsOwnPage = (lastChunkH + tfootH + footerH) > (lastLimit + 120);

            for (let p = 0; p < chunks.length; p++) {
                const pageNode = document.createElement('div');
                pageNode.className = clone.className;
                pageNode.style.cssText = 'width:794px;max-width:794px;min-width:794px;min-height:1123px;padding:34px 36px 28px;background:#ffffff;color:#000000;box-sizing:border-box;border:none;box-shadow:none;margin:0;position:relative;';
                if (p === 0) {
                    beforeEls.forEach(el => pageNode.appendChild(el.cloneNode(true)));
                } else {
                    const contNote = document.createElement('div');
                    contNote.style.cssText = 'text-align:right;font-size:12px;color:#475569;margin-bottom:6px;font-weight:700;';
                    contNote.textContent = `ទំព័រទី ${p + 1}`;
                    pageNode.appendChild(contNote);
                }
                const tblClone = document.createElement('table');
                tblClone.className = table.className;
                tblClone.style.cssText = table.style.cssText;
                if (theadEl) tblClone.appendChild(theadEl.cloneNode(true));
                const tb = document.createElement('tbody');
                chunks[p].forEach(tr => tb.appendChild(tr.cloneNode(true)));
                tblClone.appendChild(tb);
                if (p === chunks.length - 1 && tfootEl) {
                    tblClone.appendChild(tfootEl.cloneNode(true));
                }
                pageNode.appendChild(tblClone);
                if (p === chunks.length - 1 && !footerNeedsOwnPage) {
                    afterEls.forEach(el => pageNode.appendChild(el.cloneNode(true)));
                }
                host.innerHTML = '';
                host.appendChild(pageNode);
                await ensurePdfImagesReady(pageNode);
                const canvas = await html2canvas(pageNode, {
                    scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 794, windowWidth: 820
                });
                addCanvasFitPage(canvas, p === 0);
            }
            if (footerNeedsOwnPage) {
                const tailNode = document.createElement('div');
                tailNode.className = clone.className;
                tailNode.style.cssText = 'width:794px;max-width:794px;min-width:794px;min-height:1123px;padding:34px 36px 28px;background:#ffffff;color:#000000;box-sizing:border-box;border:none;box-shadow:none;margin:0;position:relative;';
                afterEls.forEach(el => tailNode.appendChild(el.cloneNode(true)));
                host.innerHTML = '';
                host.appendChild(tailNode);
                await ensurePdfImagesReady(tailNode);
                const canvas = await html2canvas(tailNode, {
                    scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 794, windowWidth: 820
                });
                addCanvasFitPage(canvas, false);
            }
        }

        pdf.save(opts.filename || `Document_A4_${HR.className || 'Class'}.pdf`);
    } catch (err) {
        console.error('A4 Portrait PDF export error:', err);
        printA4PortraitDocument();
    } finally {
        host.remove();
        if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml; }
    }
}

async function downloadSeatingPdf() {
    const sheet = document.getElementById('seatingPrintSheet');
    await downloadA4PortraitSheetPdf(sheet, {
        buttonId: 'btnAdminSeatingPdf',
        singlePage: true,
        filename: `Seating_Map_A4_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`
    });
}

function printA4LandscapeDocument() {
    const oldStyle = document.getElementById('hrDynamicPortraitPrintStyle');
    if (oldStyle) oldStyle.remove();
    const st = document.createElement('style');
    st.id = 'hrDynamicPortraitPrintStyle';
    st.textContent = '@media print { @page { size: A4 landscape; margin: 5mm; } }';
    document.head.appendChild(st);
    const cleanup = () => {
        const el = document.getElementById('hrDynamicPortraitPrintStyle');
        if (el) el.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
}

function printCurrentAdminSubTab() {
    syncAdminSheetFromState();
    const sub = document.getElementById('adminSubTab')?.value || 'CLEANING';
    if (sub === 'STRUCTURE') {
        printA4LandscapeDocument();
    } else {
        printA4PortraitDocument();
    }
}

async function downloadClassStructureA4LandscapePdf() {
    syncAdminSheetFromState();
    const sheet = document.getElementById('classStructureSheet');
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (!sheet || typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printA4LandscapeDocument();
        return;
    }
    const btn = document.getElementById('btnAdminSeatingPdf');
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងបង្កើត PDF...'; }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1122px;z-index:-1;background:#ffffff;';
    document.body.appendChild(host);

    try {
        const clone = sheet.cloneNode(true);
        clone.removeAttribute('id');
        clone.classList.add('pdf-export-clone');
        clone.classList.remove('hm-sheet-hidden-screen');
        clone.style.setProperty('display', 'block', 'important');
        clone.style.setProperty('width', '1122px', 'important');
        clone.style.setProperty('max-width', '1122px', 'important');
        clone.style.setProperty('min-width', '1122px', 'important');
        clone.style.setProperty('min-height', '793px', 'important');
        clone.style.setProperty('margin', '0', 'important');
        clone.style.setProperty('padding', '28px 34px 24px', 'important');
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('background-color', '#ffffff', 'important');
        clone.querySelectorAll('.no-print').forEach(el => el.remove());
        clone.querySelectorAll('*').forEach(el => { el.style.letterSpacing = '0px'; });

        const srcInputs = sheet.querySelectorAll('input');
        const clnInputs = clone.querySelectorAll('input');
        clnInputs.forEach((el, idx) => {
            const orig = srcInputs[idx] || el;
            const div = document.createElement('div');
            div.textContent = (orig.value || '').trim();
            if (el.classList.contains('cstr-box-inp')) {
                div.style.cssText = "font-family:'Moul','Kantumruy Pro',serif;font-weight:400;font-size:12.5px;color:#000000;text-align:center;padding:1px 4px;min-height:18px;line-height:1.4;letter-spacing:0px;";
            } else if (el.classList.contains('cstr-name-inp')) {
                div.style.cssText = "font-family:'Battambang','Kantumruy Pro',sans-serif;font-weight:500;font-size:12px;color:#000000;text-align:left;padding:1px 2px;min-height:16px;line-height:1.26;letter-spacing:0px;word-break:break-word;";
            } else {
                div.style.cssText = "font-family:'Battambang','Kantumruy Pro',sans-serif;font-weight:500;font-size:12px;color:#000000;text-align:center;padding:1px 1px;min-height:16px;line-height:1.26;letter-spacing:0px;";
            }
            el.parentNode.replaceChild(div, el);
        });

        host.appendChild(clone);
        await ensurePdfImagesReady(clone);
        const canvas = await html2canvas(clone, {
            scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 1122, windowWidth: 1160
        });
        const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 297mm
        const pageH = pdf.internal.pageSize.getHeight(); // 210mm
        const margin = 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const offsetX = margin + (maxW - drawW) / 2;
        const offsetY = margin + (maxH - drawH) / 2;
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
        pdf.save(`Class_Structure_A4_Landscape_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`);
    } catch (err) {
        console.error('Class Structure A4 Landscape PDF error:', err);
        printA4LandscapeDocument();
    } finally {
        host.remove();
        if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml; }
    }
}

async function downloadAdminSubTabPdf() {
    syncAdminSheetFromState();
    const sub = document.getElementById('adminSubTab')?.value || 'CLEANING';
    if (sub === 'SEATING') {
        await downloadSeatingPdf();
        return;
    }
    if (sub === 'STRUCTURE') {
        await downloadClassStructureA4LandscapePdf();
        return;
    }
    if (sub === 'COMMITTEE') {
        await downloadClassCommitteeA4Pdf();
        return;
    }
    const sheet = document.getElementById('adminPrintSheet') || document.querySelector('#adminSubTabArea .print-sheet');
    const prefix = (sub === 'CLEANING') ? 'Cleaning_Schedule_A4' : 'Youth_Council_A4';
    await downloadA4PortraitSheetPdf(sheet, {
        buttonId: 'btnAdminSeatingPdf',
        singlePage: (sub === 'CLEANING'),
        filename: `${prefix}_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`
    });
}

async function downloadAssetSubTabPdf() {
    syncAssetSheetFromState();
    const sub = document.getElementById('assetSubTab')?.value || 'INVENTORY';
    const sheet = document.getElementById('assetPrintSheet') || document.querySelector('#assetSubTabArea .print-sheet');
    const prefix = (sub === 'INVENTORY') ? 'Inventory_A4' : 'Textbook_Loans_A4';
    await downloadA4PortraitSheetPdf(sheet, {
        buttonId: 'btnAssetSubTabPdf',
        singlePage: false,
        filename: `${prefix}_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`
    });
}

async function saveCurrentAdminSubTab() {
    const sub = document.getElementById('adminSubTab').value;
    if (sub === 'CLEANING') await saveAdminField('cleaningScheduleJson', JSON.stringify(HR.admin.cleaning));
    else if (sub === 'SEATING') await saveAdminField('seatingLayoutJson', JSON.stringify(HR.admin.seating));
    else if (sub === 'STRUCTURE') {
        HR.admin.config.classStructure = ensureClassStructureState();
        await saveAdminField('configJson', JSON.stringify(HR.admin.config));
    }
    else if (sub === 'COMMITTEE') {
        HR.admin.config.classCommittee = ensureClassCommitteeState();
        await saveAdminField('configJson', JSON.stringify(HR.admin.config));
    }
    else if (sub === 'YOUTH') await saveAdminField('youthCouncilJson', JSON.stringify(HR.admin.youth));
}

// ==================== CLASS MANAGEMENT COMMITTEE (គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន - 3 PAGES A4 PORTRAIT) ====================
const DEFAULT_CCM_MEMBERS = [
    { groupLabel: 'តំណាងមាតាបិតាសិស្ស', roleShort: 'ប្រធាន', roleP2: 'ជាប្រធាន', honorific: 'លោក', name: '', gender: 'ប្រុស', age: '', duty: 'ទទួលបន្ទុកមើលការខុសត្រូវប្រតិបត្តិការរួម ក្នុងការធ្វើផែនការ និងអនុវត្តផែនការកែលម្អថ្នាក់រៀន ដើម្បីធានាបានសិស្សរៀនចេះ។', currentJob: '', phone: '', photo: '' },
    { groupLabel: 'គ្រូបន្ទុកថ្នាក់', roleShort: 'អនុប្រធាន', roleP2: 'ជាអនុប្រធាន', honorific: 'លោក', name: '', gender: 'ប្រុស', age: '', duty: 'ទទួលការងារផែនការ និងរបាយការណ៍កែលម្អថ្នាក់រៀន។', currentJob: 'គ្រូបន្ទុកថ្នាក់', phone: '', photo: '' },
    { groupLabel: 'តំណាងមាតាបិតា', roleShort: 'សមាជិក', roleP2: 'ជាសមាជិក', honorific: 'អ្នកស្រី', name: '', gender: 'ស្រី', age: '', duty: 'ទទួលការងារហិរញ្ញវត្ថុ និងធនធានសម្រាប់កែលម្អថ្នាក់រៀន។', currentJob: '', phone: '', photo: '' },
    { groupLabel: 'តំណាងមាតាបិតា', roleShort: 'សមាជិក', roleP2: 'ជាសមាជិក', honorific: 'លោក', name: '', gender: 'ប្រុស', age: '', duty: 'ទទួលការងារប្រជុំពិនិត្យតាមដានប្រចាំខែ។', currentJob: '', phone: '', photo: '' },
    { groupLabel: 'ក្រុមប្រឹក្សាកុមារយុវជន', roleShort: 'សមាជិក', roleP2: 'ជាសមាជិក', honorific: '', name: '', gender: 'ស្រី', age: '', duty: 'ទទួលទិន្នន័យរដ្ឋបាលថ្នាក់រៀន។', currentJob: 'ក្រុមប្រឹក្សាកុមារ/យុវជនថ្នាក់រៀន', phone: '', photo: '' },
    { groupLabel: 'ក្រុមប្រឹក្សាកុមារយុវជន', roleShort: 'សមាជិក', roleP2: 'ជាសមាជិក', honorific: '', name: '', gender: 'ស្រី', age: '', duty: 'ទទួលការជួយសិស្សមកពីគ្រួសារជួបការលំបាក និងមានអំពើហិង្សា។', currentJob: 'ក្រុមប្រឹក្សាកុមារ/យុវជនថ្នាក់រៀន', phone: '', photo: '' },
    { groupLabel: 'ក្រុមប្រឹក្សាកុមារយុវជន', roleShort: 'សមាជិក', roleP2: 'ជាសមាជិក', honorific: '', name: '', gender: 'ស្រី', age: '', duty: 'ទទួលការគ្រប់គ្រងបរិស្ថានថ្នាក់រៀន និងសាលារៀន។', currentJob: 'ក្រុមប្រឹក្សាកុមារ/យុវជនថ្នាក់រៀន', phone: '', photo: '' }
];

const DEFAULT_CCM_ACTIVITIES = [
    { text: '១. ចូលរួមក្នុងសកម្មភាពតេស្តដើមឆ្នាំ', months: [1] },
    { text: '២. ចូលរួមដឹងឮ និងគាំទ្រផែនការសិក្សាឆ្នាំរបស់សិស្ស', months: [1] },
    { text: '៣. ចូលរួមដឹងឮ និងគាំទ្រផែនការបង្រៀន៣ឆ្នាំរបស់គ្រូ', months: [1] },
    { text: '៤. ចូលរួមដឹងឮ និងគាំទ្រផែនការបង្រៀន៣ខែរបស់គ្រូ', months: [3, 6, 9] },
    { text: '៥. ចូលរួមសកម្មភាពកែលម្អថ្នាក់រៀន', months: [2, 7] },
    { text: '៦. ប្រជុំពិនិត្យតាមដានលទ្ធផលសិក្សាសិស្សប្រចាំខែ', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { text: '៧. មាតាបិតាមកសង្កេតកូនរៀនក្នុងថ្នាក់បាន២ដង១ឆ្នាំ', months: [] }
];

let CCM_UPLOAD_TARGET_IDX = -1;

function formatCommitteeClassDisplay(className) {
    const raw = String(className || '').trim();
    if (!raw) return 'ថ្នាក់ទី ........';
    const m = raw.match(/^([០-៩0-9]+)\s*([A-Za-zក-អ].*)$/);
    if (m) {
        return `ថ្នាក់ទី ${toKhmerNum(m[1])} “ ${m[2].trim()} ”`;
    }
    return `ថ្នាក់ទី ${toKhmerNum(raw)}`;
}

function estimateAgeFromDob(dobStr) {
    if (!dobStr) return '';
    const yr = (typeof extractBirthYearForSec === 'function') ? extractBirthYearForSec(dobStr) : null;
    if (!yr) return '';
    const refYr = (typeof getDefaultSecAgeRefYear === 'function') ? getDefaultSecAgeRefYear() : new Date().getFullYear();
    const age = refYr - yr;
    return (age >= 5 && age <= 99) ? toKhmerNum(age) : '';
}

function ensureClassCommitteeState() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    const cfg = HR.admin.config;
    const raw = cfg.classCommittee;
    const defaultOffice = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំ យុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំ យុវជន និងកីឡា');

    if (raw && typeof raw === 'object' && Array.isArray(raw.members) && raw.members.length === 7) {
        if (!raw.officeHeader) raw.officeHeader = defaultOffice;
        if (!Array.isArray(raw.activities) || raw.activities.length === 0) {
            raw.activities = DEFAULT_CCM_ACTIVITIES.map(a => ({ text: a.text, months: [...a.months] }));
        }
        return raw;
    }

    const members = DEFAULT_CCM_MEMBERS.map(m => ({ ...m }));
    // Pre-fill Homeroom Teacher (index 1) cleanly from current teacher profile + SEC/GEIP config
    const rawTGender = String((HR.teacher && HR.teacher.gender) || '').trim().toLowerCase();
    const isFemaleTeacher = (rawTGender === 'female' || rawTGender === 'f' || rawTGender === 'ស្រី' || rawTGender === 'ស');
    members[1].honorific = isFemaleTeacher ? 'អ្នកគ្រូ' : 'លោក';
    members[1].gender = isFemaleTeacher ? 'ស្រី' : 'ប្រុស';
    members[1].name = (HR.teacher && HR.teacher.fullName) ? HR.teacher.fullName.trim() : '';
    if (cfg.secReport && cfg.secReport.teacherAge) members[1].age = cfg.secReport.teacherAge;
    const geipMeta = (HR.admin.geip3yPlan && HR.admin.geip3yPlan.meta) || {};
    if (geipMeta.teacherPhone) members[1].phone = geipMeta.teacherPhone;
    if (geipMeta.committeeChair && !members[0].name) members[0].name = geipMeta.committeeChair;
    if (geipMeta.committeePhone && !members[0].phone) members[0].phone = geipMeta.committeePhone;

    // Pre-fill 3 Youth Council student slots (index 4, 5, 6) from Cleaning leaders or Youth Council if already filled
    const leaderNames = [];
    if (HR.admin.cleaning && !Array.isArray(HR.admin.cleaning) && Array.isArray(HR.admin.cleaning.leaders)) {
        HR.admin.cleaning.leaders.forEach(n => { if (n && String(n).trim()) leaderNames.push(String(n).trim()); });
    }
    if (leaderNames.length < 3 && Array.isArray(HR.admin.youth)) {
        HR.admin.youth.forEach(y => {
            if (y && y.studentName && !leaderNames.includes(y.studentName)) leaderNames.push(y.studentName);
        });
    }
    const stuByKey = {};
    (HR.students || []).forEach(s => {
        const k = normalizeKhmerMatchKey(s.name);
        if (k && !stuByKey[k]) stuByKey[k] = s;
    });
    for (let i = 0; i < 3; i++) {
        const nm = leaderNames[i] || '';
        if (!nm) continue;
        const mIdx = 4 + i;
        members[mIdx].name = nm;
        const st = stuByKey[normalizeKhmerMatchKey(nm)];
        if (st) {
            const gShort = getShortGender(st.gender);
            members[mIdx].gender = (gShort === 'ស') ? 'ស្រី' : (gShort === 'ប' ? 'ប្រុស' : (st.gender || ''));
            members[mIdx].age = estimateAgeFromDob(st.dob);
            members[mIdx].phone = st.phone || st.parentPhone || '';
            if (st.photoUrl && st.photoUrl.trim()) members[mIdx].photo = st.photoUrl.trim();
        }
    }

    const fresh = {
        officeHeader: defaultOffice,
        members,
        activities: DEFAULT_CCM_ACTIVITIES.map(a => ({ text: a.text, months: [...a.months] }))
    };
    cfg.classCommittee = fresh;
    return fresh;
}

function autoGrowCcmTa(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.max(22, ta.scrollHeight) + 'px';
}

function updateClassCommitteeMeta(field, val) {
    const cm = ensureClassCommitteeState();
    cm[field] = val;
}

function applyStudentLookupToCommitteeMember(idx, rawName) {
    if (idx < 4) return;
    const cm = ensureClassCommitteeState();
    const m = cm.members[idx];
    const key = normalizeKhmerMatchKey(rawName);
    if (!key) return;
    const st = (HR.students || []).find(s => normalizeKhmerMatchKey(s.name) === key);
    if (!st) return;
    const gShort = getShortGender(st.gender);
    if (gShort) {
        m.gender = (gShort === 'ស') ? 'ស្រី' : 'ប្រុស';
        const gEl = document.getElementById(`ccmP2Gender_${idx}`);
        if (gEl) gEl.value = m.gender;
    }
    const estAge = estimateAgeFromDob(st.dob);
    if (estAge && !m.age) {
        m.age = estAge;
        const aEl = document.getElementById(`ccmP2Age_${idx}`);
        if (aEl) aEl.value = m.age;
    }
    const stPhone = st.phone || st.parentPhone || '';
    if (stPhone && !m.phone) {
        m.phone = stPhone;
        const pEl = document.getElementById(`ccmP2Phone_${idx}`);
        if (pEl) pEl.value = m.phone;
    }
    if (st.photoUrl && st.photoUrl.trim() && !m.photo) {
        m.photo = st.photoUrl.trim();
        renderAdminSubTab();
    }
}

function updateClassCommitteeCardName(idx, fullVal) {
    const cm = ensureClassCommitteeState();
    const m = cm.members[idx];
    if (!m) return;
    const trimmed = String(fullVal || '').trim();
    if (idx < 4) {
        const matchHon = trimmed.match(/^(លោកស្រី|អ្នកស្រី|អ្នកគ្រូ|លោកគ្រូ|លោក|កញ្ញា)\s+(.*)$/);
        if (matchHon) {
            m.honorific = matchHon[1];
            m.name = matchHon[2].trim();
        } else {
            m.honorific = '';
            m.name = trimmed;
        }
    } else {
        m.honorific = '';
        m.name = trimmed;
    }
    const p2Name = document.getElementById(`ccmP2Name_${idx}`);
    if (p2Name && p2Name.value !== m.name) p2Name.value = m.name;
    applyStudentLookupToCommitteeMember(idx, m.name);
}

function updateClassCommitteeMemberField(idx, field, val) {
    const cm = ensureClassCommitteeState();
    const m = cm.members[idx];
    if (!m) return;
    if (field === 'duty') {
        m.duty = String(val || '').replace(/^គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន\s*/, '');
    } else {
        m[field] = val;
    }
    if (field === 'name') {
        const p1Name = document.getElementById(`ccmP1Name_${idx}`);
        if (p1Name) p1Name.value = [m.honorific, m.name].filter(Boolean).join(' ').trim();
        applyStudentLookupToCommitteeMember(idx, m.name);
    }
    if (field === 'gender' && idx < 4) {
        const g = String(val || '').trim();
        if (g === 'ស្រី') m.honorific = (idx === 1 ? 'អ្នកគ្រូ' : 'អ្នកស្រី');
        else if (g === 'ប្រុស') m.honorific = 'លោក';
        const p1Name = document.getElementById(`ccmP1Name_${idx}`);
        if (p1Name) p1Name.value = [m.honorific, m.name].filter(Boolean).join(' ').trim();
    }
}

function triggerClassCommitteePhotoUpload(idx) {
    CCM_UPLOAD_TARGET_IDX = idx;
    const inp = document.getElementById('ccmPhotoFileInput');
    if (inp) {
        inp.value = '';
        inp.click();
    }
}

function handleClassCommitteePhotoSelected(fileInput) {
    const file = fileInput && fileInput.files && fileInput.files[0];
    const idx = CCM_UPLOAD_TARGET_IDX;
    if (!file || idx < 0 || idx > 6) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
            // Resize cleanly to portrait thumbnail (max 240x288) so configJson stays ultra-fast & crisp in PDF
            const targetW = 240;
            const targetH = 288;
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);

            // Center-crop cover fit
            const scale = Math.max(targetW / img.width, targetH / img.height);
            const drawW = img.width * scale;
            const drawH = img.height * scale;
            const dx = (targetW - drawW) / 2;
            const dy = Math.min(0, (targetH - drawH) / 3); // slightly bias toward top so heads are never cut off
            ctx.drawImage(img, dx, dy, drawW, drawH);

            const cm = ensureClassCommitteeState();
            cm.members[idx].photo = canvas.toDataURL('image/jpeg', 0.82);
            renderAdminSubTab();
        };
        img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
}

function clearClassCommitteePhoto(idx) {
    const cm = ensureClassCommitteeState();
    if (!cm.members[idx]) return;
    cm.members[idx].photo = '';
    renderAdminSubTab();
}

function syncClassCommitteeFromClassData() {
    const cm = ensureClassCommitteeState();
    const cfg = HR.admin.config || {};
    const geipMeta = (HR.admin.geip3yPlan && HR.admin.geip3yPlan.meta) || {};

    // 1. Sync Chair from GEIP if empty
    if (geipMeta.committeeChair && !cm.members[0].name) cm.members[0].name = geipMeta.committeeChair;
    if (geipMeta.committeePhone && !cm.members[0].phone) cm.members[0].phone = geipMeta.committeePhone;

    // 2. Sync Homeroom Teacher into slot 1
    if (HR.teacher && HR.teacher.fullName) {
        const rawG = String(HR.teacher.gender || '').trim().toLowerCase();
        const isFem = (rawG === 'female' || rawG === 'f' || rawG === 'ស្រី' || rawG === 'ស');
        cm.members[1].name = HR.teacher.fullName.trim();
        cm.members[1].gender = isFem ? 'ស្រី' : 'ប្រុស';
        cm.members[1].honorific = isFem ? 'អ្នកគ្រូ' : 'លោក';
        if (cfg.secReport && cfg.secReport.teacherAge) cm.members[1].age = cfg.secReport.teacherAge;
        if (geipMeta.teacherPhone) cm.members[1].phone = geipMeta.teacherPhone;
    }

    // 3. Sync 3 Youth Council students into slots 4, 5, 6
    const poolNames = [];
    if (HR.admin.cleaning && !Array.isArray(HR.admin.cleaning) && Array.isArray(HR.admin.cleaning.leaders)) {
        HR.admin.cleaning.leaders.forEach(n => { if (n && String(n).trim()) poolNames.push(String(n).trim()); });
    }
    if (Array.isArray(HR.admin.youth)) {
        HR.admin.youth.forEach(y => {
            if (y && y.studentName && !poolNames.includes(y.studentName)) poolNames.push(y.studentName);
        });
    }
    (HR.students || []).forEach(s => {
        if (poolNames.length < 3 && s.name && !poolNames.includes(s.name)) poolNames.push(s.name);
    });

    const stuByKey = {};
    (HR.students || []).forEach(s => {
        const k = normalizeKhmerMatchKey(s.name);
        if (k && !stuByKey[k]) stuByKey[k] = s;
    });
    for (let i = 0; i < 3; i++) {
        const nm = poolNames[i];
        if (!nm) continue;
        const m = cm.members[4 + i];
        m.name = nm;
        const st = stuByKey[normalizeKhmerMatchKey(nm)];
        if (st) {
            const gShort = getShortGender(st.gender);
            m.gender = (gShort === 'ស') ? 'ស្រី' : (gShort === 'ប' ? 'ប្រុស' : (st.gender || ''));
            const est = estimateAgeFromDob(st.dob);
            if (est) m.age = est;
            if (st.phone || st.parentPhone) m.phone = st.phone || st.parentPhone;
            if (st.photoUrl && st.photoUrl.trim()) m.photo = st.photoUrl.trim();
        }
    }

    renderAdminSubTab();
    Swal.fire({ icon: 'success', title: 'ទាញឈ្មោះគ្រូ និងសិស្ស ៣ នាក់ជោគជ័យ!', text: 'កុំភ្លេចចុច «💾 រក្សាទុក» ដើម្បីរក្សាទុកជាអចិន្ត្រៃយ៍។', timer: 1600, showConfirmButton: false });
}

function toggleClassCommitteeActivityMonth(rowIdx, monthNum, tdEl) {
    const cm = ensureClassCommitteeState();
    const act = cm.activities[rowIdx];
    if (!act) return;
    if (!Array.isArray(act.months)) act.months = [];
    const pos = act.months.indexOf(monthNum);
    if (pos >= 0) {
        act.months.splice(pos, 1);
        if (tdEl) tdEl.classList.remove('active');
    } else {
        act.months.push(monthNum);
        act.months.sort((a, b) => a - b);
        if (tdEl) tdEl.classList.add('active');
    }
}

function updateClassCommitteeActivityText(rowIdx, val) {
    const cm = ensureClassCommitteeState();
    if (cm.activities[rowIdx]) cm.activities[rowIdx].text = val;
}

function addClassCommitteeActivityRow() {
    const cm = ensureClassCommitteeState();
    const nextNum = toKhmerNum(cm.activities.length + 1);
    cm.activities.push({ text: `${nextNum}. `, months: [] });
    renderAdminSubTab();
}

function prepareCcmPageCloneForPdf(srcPage) {
    const clone = srcPage.cloneNode(true);
    clone.removeAttribute('id');
    clone.classList.add('pdf-export-clone');
    clone.classList.remove('hm-sheet-hidden-screen');
    clone.style.setProperty('display', 'block', 'important');
    clone.style.setProperty('width', '794px', 'important');
    clone.style.setProperty('max-width', '794px', 'important');
    clone.style.setProperty('min-width', '794px', 'important');
    clone.style.setProperty('min-height', '1123px', 'important');
    clone.style.setProperty('margin', '0', 'important');
    clone.style.setProperty('padding', '36px 40px 32px', 'important');
    clone.style.setProperty('border', 'none', 'important');
    clone.style.setProperty('box-shadow', 'none', 'important');
    clone.style.setProperty('border-radius', '0', 'important');
    clone.style.setProperty('background-color', '#ffffff', 'important');
    clone.querySelectorAll('.no-print').forEach(el => el.remove());
    clone.querySelectorAll('*').forEach(el => { el.style.letterSpacing = '0px'; });

    const srcControls = srcPage.querySelectorAll('input, textarea');
    const clnControls = clone.querySelectorAll('input, textarea');
    clnControls.forEach((el, idx) => {
        const orig = srcControls[idx] || el;
        const val = (orig.value || '').trim();
        const isTa = el.tagName.toLowerCase() === 'textarea';
        const span = document.createElement(isTa ? 'div' : 'span');
        span.textContent = val;

        if (el.classList.contains('ccm-card-name-inp')) {
            const isBottom = Boolean(el.closest('.ccm-bottom-grid'));
            span.style.cssText = `display:block;width:100%;text-align:center;font-family:'Moul','Kantumruy Pro',serif;font-weight:400;font-size:${isBottom ? '10.2px' : '11px'};color:#ffffff;line-height:1.55;min-height:17px;letter-spacing:0px;`;
        } else if (el.classList.contains('ccm-act-inp')) {
            span.style.cssText = "display:block;width:100%;text-align:left;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:12px;color:#3b1d6e;line-height:1.4;letter-spacing:0px;";
        } else if (el.classList.contains('ccm-duty-inp')) {
            span.style.cssText = "display:block;width:100%;text-align:left;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13px;color:#3b1d6e;line-height:1.62;white-space:pre-wrap;letter-spacing:0px;";
        } else {
            const isMoul = el.classList.contains('ccm-moul');
            const color = el.style.color || '#3b1d6e';
            const fs = el.style.fontSize || (isMoul ? '12.5px' : '13px');
            const align = el.style.textAlign || 'left';
            const fam = isMoul ? "'Moul','Kantumruy Pro',serif" : "'Battambang','Kantumruy Pro',sans-serif";
            span.style.cssText = `display:inline-block;font-family:${fam};font-weight:400;font-size:${fs};color:${color};text-align:${align};padding:0 3px;min-width:20px;line-height:1.55;letter-spacing:0px;`;
        }
        el.parentNode.replaceChild(span, el);
    });
    if (typeof window !== 'undefined' && typeof window.applyMoeysLogoDataUri === 'function') {
        window.applyMoeysLogoDataUri(clone);
    }
    return clone;
}

async function downloadClassCommitteeA4Pdf() {
    const pages = [
        document.getElementById('ccmPage1'),
        document.getElementById('ccmPage2'),
        document.getElementById('ccmPage3')
    ].filter(Boolean);
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (pages.length === 0 || typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printA4PortraitDocument();
        return;
    }
    const btn = document.getElementById('btnAdminSeatingPdf');
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងបង្កើត PDF ៣ ទំព័រ...'; }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;z-index:-1;background:#ffffff;';
    document.body.appendChild(host);

    try {
        const pdf = new JsPdfCtor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 210mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const margin = 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        for (let i = 0; i < pages.length; i++) {
            const clone = prepareCcmPageCloneForPdf(pages[i]);
            host.innerHTML = '';
            host.appendChild(clone);
            await ensurePdfImagesReady(clone);
            const canvas = await html2canvas(clone, {
                scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 794, windowWidth: 820
            });
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = margin + (maxW - drawW) / 2;
            if (i > 0) pdf.addPage('a4', 'portrait');
            pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', offsetX, margin, drawW, drawH, undefined, 'FAST');
        }
        pdf.save(`Class_Committee_3Pages_A4_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`);
    } catch (err) {
        console.error('Class Committee PDF error:', err);
        printA4PortraitDocument();
    } finally {
        host.remove();
        if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml; }
    }
}

// ==================== TAB 8: INVENTORY & TEXTBOOK LOANS ====================
let HR_ASSET_VIEW_MODE = 'AUTO';
let HR_BOOKS_MOBILE_SEARCH = '';
let HR_BOOKS_MOBILE_STATUS = 'ALL';

function getEffectiveAssetViewMode() {
    if (HR_ASSET_VIEW_MODE === 'CARD' || HR_ASSET_VIEW_MODE === 'SHEET') return HR_ASSET_VIEW_MODE;
    return (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'CARD' : 'SHEET';
}

function setAssetViewMode(mode) {
    HR_ASSET_VIEW_MODE = (mode === 'CARD' || mode === 'SHEET') ? mode : 'AUTO';
    renderAssetSubTab();
}

function stepInventoryNumber(idx, field, delta) {
    if (!Array.isArray(HR.admin.inventory) || !HR.admin.inventory[idx]) return;
    const cur = Number(HR.admin.inventory[idx][field]) || 0;
    const next = Math.max(0, cur + delta);
    HR.admin.inventory[idx][field] = next;
    const inp = document.getElementById(`invM_${idx}_${field}`);
    if (inp) inp.value = next;
    updateAssetSummaryTotals();
}

function stepBookCountMobile(idx, delta) {
    if (!Array.isArray(HR.admin.books) || !HR.admin.books[idx]) return;
    const cur = Number(HR.admin.books[idx].bookCount) || 0;
    const next = Math.max(0, cur + delta);
    HR.admin.books[idx].bookCount = next;
    const inp = document.getElementById(`bookMCnt_${idx}`);
    if (inp) inp.value = next;
    updateAssetSummaryTotals();
}

function setBookStatusMobile(idx, statusVal, btnEl) {
    if (!Array.isArray(HR.admin.books) || !HR.admin.books[idx]) return;
    HR.admin.books[idx].status = statusVal;
    const wrap = btnEl ? btnEl.parentNode : null;
    if (wrap) {
        wrap.querySelectorAll('.hm-status-pill').forEach(b => b.classList.toggle('active', b.getAttribute('data-st') === statusVal));
    }
    const badge = document.getElementById(`bookMBadge_${idx}`);
    if (badge) {
        badge.className = 'badge ' + (statusVal === 'សងរួចរាល់' ? 'badge-A' : (statusVal === 'បាត់/ខូច' ? 'badge-F' : 'badge-B'));
        badge.textContent = statusVal;
    }
    updateAssetSummaryTotals();
}

function fillBookTodayDateMobile(idx) {
    if (!Array.isArray(HR.admin.books) || !HR.admin.books[idx]) return;
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const str = `${dd}/${mm}/${yyyy}`;
    HR.admin.books[idx].borrowDate = str;
    const inp = document.getElementById(`bookMDate_${idx}`);
    if (inp) inp.value = str;
}

function setBooksMobileStatusFilter(stKey) {
    HR_BOOKS_MOBILE_STATUS = stKey || 'ALL';
    document.querySelectorAll('#booksMobileFilters .hm-pill-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-st') === HR_BOOKS_MOBILE_STATUS);
    });
    renderBooksMobileListOnly();
}

function onBooksMobileSearchInput(val) {
    HR_BOOKS_MOBILE_SEARCH = String(val || '');
    renderBooksMobileListOnly();
}

function buildBooksMobileCardsListHtml() {
    const q = (HR_BOOKS_MOBILE_SEARCH || '').trim().toLowerCase();
    const stFilter = HR_BOOKS_MOBILE_STATUS || 'ALL';
    const items = (HR.admin.books || []).map((b, i) => ({ b, i })).filter(({ b }) => {
        if (stFilter !== 'ALL' && b.status !== stFilter) return false;
        if (q) {
            const hay = `${b.studentName || ''} ${b.bookList || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
    if (!items.length) {
        return `<div class="hm-card" style="text-align:center;color:#64748b;padding:20px;">មិនមានទិន្នន័យសិស្សត្រូវនឹងតម្រងនេះទេ</div>`;
    }
    return items.map(({ b, i }) => {
        const stCls = b.status === 'សងរួចរាល់' ? 'badge-A' : (b.status === 'បាត់/ខូច' ? 'badge-F' : 'badge-B');
        return `
            <div class="hm-card">
                <div class="hm-card-head">
                    <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
                        <span class="hm-rank-badge" style="min-width:30px;height:30px;font-size:0.82rem;">${i + 1}</span>
                        <input type="text" class="hm-inp" style="flex:1;font-weight:700;" value="${esc(b.studentName)}" placeholder="ឈ្មោះសិស្ស..." oninput="HR.admin.books[${i}].studentName=this.value">
                    </div>
                    <span id="bookMBadge_${i}" class="badge ${stCls}" style="flex-shrink:0;">${esc(b.status || 'កំពុងខ្ចី')}</span>
                </div>
                <div class="hm-status-pills">
                    <button type="button" class="hm-status-pill st-borrow ${b.status === 'កំពុងខ្ចី' ? 'active' : ''}" data-st="កំពុងខ្ចី" onclick="setBookStatusMobile(${i},'កំពុងខ្ចី',this)">📘 កំពុងខ្ចី</button>
                    <button type="button" class="hm-status-pill st-return ${b.status === 'សងរួចរាល់' ? 'active' : ''}" data-st="សងរួចរាល់" onclick="setBookStatusMobile(${i},'សងរួចរាល់',this)">✅ សងរួចរាល់</button>
                    <button type="button" class="hm-status-pill st-lost ${b.status === 'បាត់/ខូច' ? 'active' : ''}" data-st="បាត់/ខូច" onclick="setBookStatusMobile(${i},'បាត់/ខូច',this)">⚠️ បាត់/ខូច</button>
                </div>
                <div style="display:grid;grid-template-columns:136px 1fr;gap:8px;align-items:end;">
                    <div>
                        <label class="hm-field-lbl">ចំនួនក្បាល</label>
                        <div class="hm-stepper">
                            <button type="button" class="hm-step-btn" onclick="stepBookCountMobile(${i},-1)">−</button>
                            <input type="number" inputmode="numeric" id="bookMCnt_${i}" class="hm-step-inp" value="${b.bookCount}" oninput="HR.admin.books[${i}].bookCount=Math.max(0,Number(this.value)||0);updateAssetSummaryTotals()">
                            <button type="button" class="hm-step-btn" onclick="stepBookCountMobile(${i},1)">+</button>
                        </div>
                    </div>
                    <div>
                        <label class="hm-field-lbl">ថ្ងៃខ្ចី (dd/mm/yyyy)</label>
                        <div style="display:flex;gap:5px;">
                            <input type="text" id="bookMDate_${i}" class="hm-inp" style="flex:1;text-align:center;" value="${esc(b.borrowDate)}" placeholder="dd/mm/yyyy" oninput="HR.admin.books[${i}].borrowDate=this.value">
                            <button type="button" class="btn btn-outline btn-sm" style="min-height:42px;padding:4px 8px;flex-shrink:0;" onclick="fillBookTodayDateMobile(${i})" title="ដាក់ថ្ងៃនេះ">📅</button>
                        </div>
                    </div>
                </div>
                <div>
                    <label class="hm-field-lbl">មុខវិជ្ជា / ឈ្មោះសៀវភៅពុម្ព</label>
                    <input type="text" class="hm-inp" value="${esc(b.bookList)}" placeholder="ឧ. ខ្មែរ, គណិត, អង់គ្លេស..." oninput="HR.admin.books[${i}].bookList=this.value">
                </div>
            </div>`;
    }).join('');
}

function renderBooksMobileListOnly() {
    const el = document.getElementById('booksMobileCardsList');
    if (el) el.innerHTML = buildBooksMobileCardsListHtml();
}

function updateAssetSummaryTotals() {
    const sub = document.getElementById('assetSubTab')?.value;
    if (sub === 'INVENTORY' && Array.isArray(HR.admin.inventory)) {
        const t = HR.admin.inventory.reduce((s, it) => s + (Number(it.total) || 0), 0);
        const g = HR.admin.inventory.reduce((s, it) => s + (Number(it.good) || 0), 0);
        const b = HR.admin.inventory.reduce((s, it) => s + (Number(it.broken) || 0), 0);
        const elT = document.getElementById('invSumTotal');
        const elG = document.getElementById('invSumGood');
        const elB = document.getElementById('invSumBroken');
        if (elT) elT.textContent = t;
        if (elG) elG.textContent = g;
        if (elB) elB.textContent = b;
        const mT = document.getElementById('invMSumTotal');
        const mG = document.getElementById('invMSumGood');
        const mB = document.getElementById('invMSumBroken');
        if (mT) mT.textContent = t;
        if (mG) mG.textContent = g;
        if (mB) mB.textContent = b;
    } else if (sub === 'BOOKS' && Array.isArray(HR.admin.books)) {
        const c = HR.admin.books.reduce((s, b) => s + (Number(b.bookCount) || 0), 0);
        const cntBorrow = HR.admin.books.filter(b => b.status === 'កំពុងខ្ចី').length;
        const cntReturn = HR.admin.books.filter(b => b.status === 'សងរួចរាល់').length;
        const cntLost = HR.admin.books.filter(b => b.status === 'បាត់/ខូច').length;
        const elC = document.getElementById('booksSumCount');
        if (elC) elC.textContent = c;
        const mC = document.getElementById('booksMSumCount');
        const mB = document.getElementById('booksMCntBorrow');
        const mR = document.getElementById('booksMCntReturn');
        const mL = document.getElementById('booksMCntLost');
        if (mC) mC.textContent = c;
        if (mB) mB.textContent = cntBorrow;
        if (mR) mR.textContent = cntReturn;
        if (mL) mL.textContent = cntLost;
    }
}

function buildAssetMobileViewHtml(sub) {
    if (sub === 'INVENTORY') {
        const sumTotal = HR.admin.inventory.reduce((s, it) => s + (Number(it.total) || 0), 0);
        const sumGood = HR.admin.inventory.reduce((s, it) => s + (Number(it.good) || 0), 0);
        const sumBroken = HR.admin.inventory.reduce((s, it) => s + (Number(it.broken) || 0), 0);
        return `
            <div id="assetMobileView" class="hm-mobile-wrap no-print">
                <div class="hm-kpi-strip">
                    <span class="hm-kpi-pill">📋 មុខសម្ភារៈ៖ ${HR.admin.inventory.length}</span>
                    <span class="hm-kpi-pill is-blue">📦 សរុប៖ <span id="invMSumTotal">${sumTotal}</span></span>
                    <span class="hm-kpi-pill is-green">✅ ល្អ៖ <span id="invMSumGood">${sumGood}</span></span>
                    <span class="hm-kpi-pill is-red">⚠️ ខូច៖ <span id="invMSumBroken">${sumBroken}</span></span>
                </div>
                ${HR.admin.inventory.map((it, i) => `
                    <div class="hm-card">
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span class="hm-rank-badge" style="min-width:30px;height:30px;font-size:0.82rem;">${i + 1}</span>
                            <input type="text" class="hm-inp" style="flex:1;font-weight:700;" value="${esc(it.item)}" placeholder="ឈ្មោះសម្ភារៈ..." oninput="HR.admin.inventory[${i}].item=this.value">
                            <button type="button" class="btn btn-danger btn-sm" style="min-height:40px;padding:6px 10px;flex-shrink:0;" onclick="HR.admin.inventory.splice(${i},1);renderAssetSubTab()" title="លុបជួរនេះ">✕</button>
                        </div>
                        <div class="hm-inv-num-grid">
                            <div class="hm-inv-num-row">
                                <label class="hm-field-lbl">📦 ចំនួនសរុប</label>
                                <div class="hm-stepper">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'total',-1)">−</button>
                                    <input type="number" inputmode="numeric" id="invM_${i}_total" class="hm-step-inp" value="${it.total}" oninput="HR.admin.inventory[${i}].total=Math.max(0,Number(this.value)||0);updateAssetSummaryTotals()">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'total',1)">+</button>
                                </div>
                            </div>
                            <div class="hm-inv-num-row">
                                <label class="hm-field-lbl" style="color:#15803d;">✅ ល្អ</label>
                                <div class="hm-stepper">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'good',-1)">−</button>
                                    <input type="number" inputmode="numeric" id="invM_${i}_good" class="hm-step-inp" value="${it.good}" oninput="HR.admin.inventory[${i}].good=Math.max(0,Number(this.value)||0);updateAssetSummaryTotals()">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'good',1)">+</button>
                                </div>
                            </div>
                            <div class="hm-inv-num-row">
                                <label class="hm-field-lbl" style="color:#b91c1c;">⚠️ ខូច</label>
                                <div class="hm-stepper">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'broken',-1)">−</button>
                                    <input type="number" inputmode="numeric" id="invM_${i}_broken" class="hm-step-inp" value="${it.broken}" oninput="HR.admin.inventory[${i}].broken=Math.max(0,Number(this.value)||0);updateAssetSummaryTotals()">
                                    <button type="button" class="hm-step-btn" onclick="stepInventoryNumber(${i},'broken',1)">+</button>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label class="hm-field-lbl">កំណត់ចំណាំ</label>
                            <input type="text" class="hm-inp" value="${esc(it.note)}" placeholder="កំណត់ចំណាំបន្ថែម..." oninput="HR.admin.inventory[${i}].note=this.value">
                        </div>
                    </div>`).join('')}
                <div class="hm-foot-bar">
                    <button type="button" class="btn btn-outline btn-sm" onclick="addAssetRow()">➕ បន្ថែមសម្ភារៈ</button>
                    <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentAssetSubTab()">💾 រក្សាទុក</button>
                </div>
            </div>`;
    }

    const sumBooks = HR.admin.books.reduce((s, b) => s + (Number(b.bookCount) || 0), 0);
    const cntBorrow = HR.admin.books.filter(b => b.status === 'កំពុងខ្ចី').length;
    const cntReturn = HR.admin.books.filter(b => b.status === 'សងរួចរាល់').length;
    const cntLost = HR.admin.books.filter(b => b.status === 'បាត់/ខូច').length;
    return `
        <div id="assetMobileView" class="hm-mobile-wrap no-print">
            <div class="hm-kpi-strip">
                <span class="hm-kpi-pill">👥 សិស្ស៖ ${HR.admin.books.length}</span>
                <span class="hm-kpi-pill is-blue">📚 សរុប៖ <span id="booksMSumCount">${sumBooks}</span> ក្បាល</span>
                <span class="hm-kpi-pill is-amber">📘 កំពុងខ្ចី៖ <span id="booksMCntBorrow">${cntBorrow}</span></span>
                <span class="hm-kpi-pill is-green">✅ សងរួច៖ <span id="booksMCntReturn">${cntReturn}</span></span>
                <span class="hm-kpi-pill is-red">⚠️ បាត់/ខូច៖ <span id="booksMCntLost">${cntLost}</span></span>
            </div>
            <div class="hm-search-row">
                <input type="search" id="booksMobileSearch" class="hm-search-inp" value="${esc(HR_BOOKS_MOBILE_SEARCH)}" placeholder="🔍 ស្វែងរកឈ្មោះសិស្ស ឬមុខវិជ្ជា..." oninput="onBooksMobileSearchInput(this.value)">
                <div id="booksMobileFilters" class="hm-pill-tabs">
                    <button type="button" class="hm-pill-tab ${HR_BOOKS_MOBILE_STATUS === 'ALL' ? 'active' : ''}" data-st="ALL" onclick="setBooksMobileStatusFilter('ALL')">ទាំងអស់ <span class="hm-pill-cnt">${HR.admin.books.length}</span></button>
                    <button type="button" class="hm-pill-tab ${HR_BOOKS_MOBILE_STATUS === 'កំពុងខ្ចី' ? 'active' : ''}" data-st="កំពុងខ្ចី" onclick="setBooksMobileStatusFilter('កំពុងខ្ចី')">📘 កំពុងខ្ចី</button>
                    <button type="button" class="hm-pill-tab ${HR_BOOKS_MOBILE_STATUS === 'សងរួចរាល់' ? 'active' : ''}" data-st="សងរួចរាល់" onclick="setBooksMobileStatusFilter('សងរួចរាល់')">✅ សងរួចរាល់</button>
                    <button type="button" class="hm-pill-tab ${HR_BOOKS_MOBILE_STATUS === 'បាត់/ខូច' ? 'active' : ''}" data-st="បាត់/ខូច" onclick="setBooksMobileStatusFilter('បាត់/ខូច')">⚠️ បាត់/ខូច</button>
                </div>
            </div>
            <div id="booksMobileCardsList" style="display:flex;flex-direction:column;gap:8px;">
                ${buildBooksMobileCardsListHtml()}
            </div>
            <div class="hm-foot-bar">
                <button type="button" class="btn btn-outline btn-sm" onclick="addAssetRow()">➕ បន្ថែមជួរ</button>
                <button type="button" class="btn btn-success btn-sm" onclick="saveCurrentAssetSubTab()">💾 រក្សាទុក</button>
            </div>
        </div>`;
}

function syncAssetSheetFromState() {
    const wrap = document.getElementById('assetSheetWrap');
    const subEl = document.getElementById('assetSubTab');
    if (!wrap || !subEl) return;
    wrap.innerHTML = buildAssetOfficialSheetHtml(subEl.value);
}

function renderAssetSubTab() {
    const sub = document.getElementById('assetSubTab').value;
    const area = document.getElementById('assetSubTabArea');
    if (sub === 'INVENTORY' && !HR.admin.inventory) {
        HR.admin.inventory = [
            { item: 'តុសិស្ស', total: 22, good: 22, broken: 0, note: '' },
            { item: 'កៅអីសិស្ស', total: 44, good: 44, broken: 0, note: '' },
            { item: 'តុ និងកៅអីគ្រូ', total: 1, good: 1, broken: 0, note: '' },
            { item: 'ក្តារខៀន / Whiteboard', total: 1, good: 1, broken: 0, note: '' },
            { item: 'កង្ហារពិដាន / ជញ្ជាំង', total: 4, good: 4, broken: 0, note: '' },
            { item: 'អំពូលភ្លើង', total: 6, good: 6, broken: 0, note: '' },
            { item: 'កន្ត្រកសម្រាម និងអំបោស', total: 2, good: 2, broken: 0, note: '' }
        ];
    }
    if (sub === 'BOOKS' && !HR.admin.books) {
        HR.admin.books = HR.students.map(s => ({ studentName: s.name, bookCount: 0, bookList: '', borrowDate: '', status: 'កំពុងខ្ចី' }));
    }

    const mode = getEffectiveAssetViewMode();
    const btnCard = document.getElementById('assetBtnViewCard');
    const btnSheet = document.getElementById('assetBtnViewSheet');
    if (btnCard) btnCard.classList.toggle('active', mode === 'CARD');
    if (btnSheet) btnSheet.classList.toggle('active', mode === 'SHEET');

    const officialHtml = buildAssetOfficialSheetHtml(sub);
    if (mode === 'CARD') {
        area.innerHTML = `
            ${buildAssetMobileViewHtml(sub)}
            <div id="assetSheetWrap" class="hm-sheet-scroll-wrap hm-sheet-hidden-screen">
                ${officialHtml}
            </div>`;
    } else {
        area.innerHTML = `
            <div class="hm-swipe-hint no-print">
                <span>👆 អូសទៅឆ្វេង-ស្តាំ ដើម្បីមើលទម្រង់ A4 ពេញ ឬចុច «📱 កែងាយស្រួលលើទូរស័ព្ទ» ដើម្បីបំពេញងាយស្រួលលើទូរស័ព្ទ</span>
            </div>
            <div id="assetSheetWrap" class="hm-sheet-scroll-wrap">
                ${officialHtml}
            </div>`;
    }
}

function buildAssetOfficialSheetHtml(sub) {
    if (sub === 'INVENTORY') {
        const sumTotal = HR.admin.inventory.reduce((s, it) => s + (Number(it.total) || 0), 0);
        const sumGood = HR.admin.inventory.reduce((s, it) => s + (Number(it.good) || 0), 0);
        const sumBroken = HR.admin.inventory.reduce((s, it) => s + (Number(it.broken) || 0), 0);
        return `
            <div class="no-print" style="max-width:210mm;margin:0 auto 8px;display:flex;justify-content:flex-end;">
                <span style="font-size:0.82rem;color:#475569;font-weight:600;">📄 ទម្រង់ស្តង់ដា A4 បញ្ឈរ (២១០ × ២៩៧ ម.ម)</span>
            </div>
            <div id="assetPrintSheet" class="print-sheet hr-a4-portrait-sheet">
                ${getOfficialHeader('បញ្ជីសារពើភ័ណ្ឌសម្ភារៈក្នុងថ្នាក់រៀន', `ថ្នាក់ទី ${HR.className}`)}
                <table class="hr-table" style="margin-top:8px;">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:33%;">ឈ្មោះសម្ភារៈ</th>
                            <th style="width:12%;">ចំនួនសរុប</th>
                            <th style="width:10%;">ល្អ</th>
                            <th style="width:10%;">ខូច</th>
                            <th style="width:22%;">កំណត់ចំណាំ</th>
                            <th class="no-print" style="width:6%;">លុប</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${HR.admin.inventory.map((it, i) => `
                            <tr>
                                <td style="text-align:center;font-weight:700;">${i + 1}</td>
                                <td><input type="text" class="form-control" style="font-weight:600;" value="${esc(it.item)}" oninput="HR.admin.inventory[${i}].item=this.value"></td>
                                <td><input type="number" class="form-control" style="text-align:center;font-weight:700;" value="${it.total}" oninput="HR.admin.inventory[${i}].total=Number(this.value);updateAssetSummaryTotals()"></td>
                                <td><input type="number" class="form-control" style="text-align:center;font-weight:700;" value="${it.good}" oninput="HR.admin.inventory[${i}].good=Number(this.value);updateAssetSummaryTotals()"></td>
                                <td><input type="number" class="form-control" style="text-align:center;font-weight:700;" value="${it.broken}" oninput="HR.admin.inventory[${i}].broken=Number(this.value);updateAssetSummaryTotals()"></td>
                                <td><input type="text" class="form-control" value="${esc(it.note)}" oninput="HR.admin.inventory[${i}].note=this.value"></td>
                                <td class="no-print" style="text-align:center;"><button class="btn btn-danger btn-sm" onclick="HR.admin.inventory.splice(${i},1);renderAssetSubTab()">✕</button></td>
                            </tr>`).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="2" style="text-align:center;">សរុបរួម</td>
                            <td id="invSumTotal" style="text-align:center;">${sumTotal}</td>
                            <td id="invSumGood" style="text-align:center;">${sumGood}</td>
                            <td id="invSumBroken" style="text-align:center;">${sumBroken}</td>
                            <td></td>
                            <td class="no-print"></td>
                        </tr>
                    </tfoot>
                </table>
                ${getOfficialFooter()}
            </div>`;
    }

    // BOOKS (បញ្ជីខ្ចី-សងសៀវភៅពុម្ព)
    const sumBooks = HR.admin.books.reduce((s, b) => s + (Number(b.bookCount) || 0), 0);
    return `
        <div class="no-print" style="max-width:210mm;margin:0 auto 8px;display:flex;justify-content:flex-end;">
            <span style="font-size:0.82rem;color:#475569;font-weight:600;">📄 ទម្រង់ស្តង់ដា A4 បញ្ឈរ (២១០ × ២៩៧ ម.ម)</span>
        </div>
        <div id="assetPrintSheet" class="print-sheet hr-a4-portrait-sheet">
            ${getOfficialHeader('បញ្ជីខ្ចី-សងសៀវភៅពុម្ពសិស្ស', `ថ្នាក់ទី ${HR.className}`)}
            <table class="hr-table" style="margin-top:8px;">
                <thead>
                    <tr>
                        <th style="width:7%;">ល.រ</th>
                        <th style="width:23%;">គោត្តនាម-នាមសិស្ស</th>
                        <th style="width:11%;">ចំនួនក្បាល</th>
                        <th style="width:29%;">មុខវិជ្ជា / ឈ្មោះសៀវភៅ</th>
                        <th style="width:14%;">ថ្ងៃខ្ចី</th>
                        <th style="width:16%;">ស្ថានភាព</th>
                    </tr>
                </thead>
                <tbody>
                    ${HR.admin.books.map((b, i) => `
                        <tr>
                            <td style="text-align:center;font-weight:700;">${i + 1}</td>
                            <td><input type="text" class="form-control" style="font-weight:600;" value="${esc(b.studentName)}" oninput="HR.admin.books[${i}].studentName=this.value"></td>
                            <td><input type="number" class="form-control" style="text-align:center;font-weight:700;" value="${b.bookCount}" oninput="HR.admin.books[${i}].bookCount=Number(this.value);updateAssetSummaryTotals()"></td>
                            <td><input type="text" class="form-control" value="${esc(b.bookList)}" placeholder="ឧ. ខ្មែរ, គណិត, អង់គ្លេស..." oninput="HR.admin.books[${i}].bookList=this.value"></td>
                            <td><input type="text" class="form-control" style="text-align:center;" value="${esc(b.borrowDate)}" placeholder="dd/mm/yyyy" oninput="HR.admin.books[${i}].borrowDate=this.value"></td>
                            <td>
                                <select class="form-control" style="text-align:center;" onchange="HR.admin.books[${i}].status=this.value">
                                    <option value="កំពុងខ្ចី" ${b.status === 'កំពុងខ្ចី' ? 'selected' : ''}>កំពុងខ្ចី</option>
                                    <option value="សងរួចរាល់" ${b.status === 'សងរួចរាល់' ? 'selected' : ''}>សងរួចរាល់</option>
                                    <option value="បាត់/ខូច" ${b.status === 'បាត់/ខូច' ? 'selected' : ''}>បាត់/ខូច</option>
                                </select>
                            </td>
                        </tr>`).join('')}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="2" style="text-align:center;">សរុបសៀវភៅពុម្ព</td>
                        <td id="booksSumCount" style="text-align:center;">${sumBooks}</td>
                        <td colspan="3" style="text-align:left;padding-left:10px;">សិស្សសរុប៖ ${HR.admin.books.length} នាក់</td>
                    </tr>
                </tfoot>
            </table>
            ${getOfficialFooter()}
        </div>`;
}

if (typeof window !== 'undefined' && !window.__hrBeforePrintSyncBound) {
    window.__hrBeforePrintSyncBound = true;
    window.addEventListener('beforeprint', () => {
        try { syncAdminSheetFromState(); } catch (_) {}
        try { syncAssetSheetFromState(); } catch (_) {}
        try { if (typeof syncClassScheduleSheetFromState === 'function') syncClassScheduleSheetFromState(); } catch (_) {}
    });
}

function addAssetRow() {
    const sub = document.getElementById('assetSubTab').value;
    if (sub === 'INVENTORY') {
        HR.admin.inventory.push({ item: '', total: 1, good: 1, broken: 0, note: '' });
    } else {
        HR.admin.books.push({ studentName: '', bookCount: 1, bookList: '', borrowDate: '', status: 'កំពុងខ្ចី' });
    }
    renderAssetSubTab();
}

async function saveCurrentAssetSubTab() {
    const sub = document.getElementById('assetSubTab').value;
    if (sub === 'INVENTORY') await saveAdminField('inventoryJson', JSON.stringify(HR.admin.inventory));
    else await saveAdminField('textbookLoansJson', JSON.stringify(HR.admin.books));
}

// ==================== TAB 9: GEIP PLANS (ផែនការ GEIP/ជីព) ====================
const STANDARD_GEIP_PLAN_SUBJECTS = [
    { key: 'dictation', label: 'សរសេរតាមអាន', defaultMax: 50, keys: ['សរសេរតាមអាន', 'dictation'] },
    { key: 'essay', label: 'តែងសេចក្តី', defaultMax: 50, keys: ['តែងសេចក្តី', 'តែងសេចក្ដី', 'essay'] },
    { key: 'reading', label: 'ល្បឿនអំណាន', defaultMax: 50, keys: ['ល្បឿនអំណាន', 'អំណាន', 'reading'] },
    { key: 'khmer', label: 'ភាសាខ្មែរ', defaultMax: 100, keys: ['ភាសាខ្មែរ', 'ខ្មែរ', 'khmer'] },
    { key: 'math', label: 'គណិតវិទ្យា', defaultMax: 100, keys: ['គណិតវិទ្យា', 'គណិត', 'math'] },
    { key: 'physics', label: 'រូបវិទ្យា', defaultMax: 50, keys: ['រូបវិទ្យា', 'រូប', 'physics'] },
    { key: 'chemistry', label: 'គីមីវិទ្យា', defaultMax: 50, keys: ['គីមីវិទ្យា', 'គីមី', 'chem'] },
    { key: 'biology', label: 'ជីវវិទ្យា', defaultMax: 50, keys: ['ជីវវិទ្យា', 'ជីវ', 'bio'] },
    { key: 'history', label: 'ប្រវត្តិវិទ្យា', defaultMax: 50, keys: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
    { key: 'ict', label: 'ព័ត៌មានវិទ្យា', defaultMax: 50, keys: ['ព័ត៌មានវិទ្យា', 'ict', 'computer'] },
    { key: 'civics', label: 'សីល-ពលរដ្ឋ', defaultMax: 50, keys: ['សីល', 'ពលរដ្ឋ', 'civic', 'moral'] },
    { key: 'earth', label: 'ផែនដីវិទ្យា', defaultMax: 50, keys: ['ផែនដី', 'បរិស្ថាន', 'earth'] },
    { key: 'geography', label: 'ភូមិវិទ្យា', defaultMax: 50, keys: ['ភូមិវិទ្យា', 'ភូមិ', 'geo'] },
    { key: 'home_ec', label: 'គេហវិទ្យា', defaultMax: 50, keys: ['គេហវិទ្យា', 'គេហ', 'home'] },
    { key: 'pe', label: 'អប់រំកាយ', defaultMax: 50, keys: ['អប់រំកាយ', 'កីឡា', 'sport', 'pe'] },
    { key: 'life_skills', label: 'បំណិនជីវិត', defaultMax: 50, keys: ['បំណិនជីវិត', 'បំណិន', 'life'] },
    { key: 'economics', label: 'សេដ្ឋកិច្ច', defaultMax: 50, keys: ['សេដ្ឋកិច្ច', 'econ'] },
    { key: 'arts', label: 'សិល្បៈ', defaultMax: 50, keys: ['សិល្បៈ', 'art'] },
    { key: 'agriculture', label: 'កសិកម្ម', defaultMax: 50, keys: ['កសិកម្ម', 'agri'] },
    { key: 'foreign_lang', label: 'ភាសាបរទេស', defaultMax: 50, keys: ['ភាសាអង់គ្លេស', 'អង់គ្លេស', 'បារាំង', 'ភាសាបរទេស', 'english', 'french'] }
];

const GEIP_PLAN_COLUMNS = [
    { key: 'M1', label: 'ខែវិច្ឆិកា', isSem: false },
    { key: 'M2', label: 'ខែធ្នូ', isSem: false },
    { key: 'M3', label: 'ខែមករា', isSem: false },
    { key: 'M4', label: 'ខែកុម្ភៈ', isSem: false },
    { key: 'M5', label: 'ខែមីនា', isSem: false },
    { key: 'S1', label: 'ឆមាសទី១', isSem: true },
    { key: 'M6', label: 'ខែមេសា', isSem: false },
    { key: 'M7', label: 'ខែឧសភា', isSem: false },
    { key: 'M8', label: 'ខែមិថុនា', isSem: false },
    { key: 'M9', label: 'ខែកក្កដា', isSem: false },
    { key: 'M10', label: 'ខែសីហា', isSem: false },
    { key: 'S2', label: 'ឆមាសទី២', isSem: true }
];

function getGeipSubjectMention(score, maxScore) {
    if (score === null || score === undefined || score === '' || isNaN(Number(score))) return '';
    const max = Number(maxScore || 50);
    if (max <= 0) return '';
    const ratio = Number(score) / max;
    if (ratio >= 0.9) return 'A';
    if (ratio >= 0.8) return 'B';
    if (ratio >= 0.7) return 'C';
    if (ratio >= 0.6) return 'D';
    if (ratio >= 0.5) return 'E';
    return 'F';
}

function getGeipDraftSubjects(mode) {
    if (mode === 'CLASS' && HR.subjects && HR.subjects.length > 0) {
        return HR.subjects.map(sub => ({
            rowKey: `SUB_${sub.id}`,
            label: sub.subjectName,
            matchedSubject: sub,
            maxScore: Number(sub.maxScore || 50)
        }));
    }
    return STANDARD_GEIP_PLAN_SUBJECTS.map(std => {
        const matched = findMatchingSubject(std);
        return {
            rowKey: std.key,
            label: std.label,
            matchedSubject: matched,
            maxScore: matched ? Number(matched.maxScore || std.defaultMax) : std.defaultMax
        };
    });
}

function getGeipStudentDraftCell(studentId, rowKey, fieldKey) {
    const store = HR.admin.studentDraftPlans || {};
    const stuObj = store[String(studentId)];
    if (!stuObj || !stuObj[rowKey]) return undefined;
    return stuObj[rowKey][fieldKey];
}

function onGeipDraftCellInput(studentId, rowKey, fieldKey, value, maxScore, inputEl) {
    if (!HR.admin.studentDraftPlans || typeof HR.admin.studentDraftPlans !== 'object' || Array.isArray(HR.admin.studentDraftPlans)) {
        HR.admin.studentDraftPlans = {};
    }
    const sid = String(studentId);
    if (!HR.admin.studentDraftPlans[sid]) HR.admin.studentDraftPlans[sid] = {};
    if (!HR.admin.studentDraftPlans[sid][rowKey]) HR.admin.studentDraftPlans[sid][rowKey] = {};
    HR.admin.studentDraftPlans[sid][rowKey][fieldKey] = value;

    if (fieldKey === 'baseScore' && inputEl) {
        const trimmed = String(value || '').trim();
        const tr = inputEl.closest('tr');
        const gradeInp = tr ? tr.querySelector('input[data-gp-field="baseGrade"]') : null;
        if (trimmed === '') {
            HR.admin.studentDraftPlans[sid][rowKey].baseGrade = '';
            if (gradeInp) gradeInp.value = '';
        } else if (!isNaN(Number(trimmed))) {
            const autoGrade = getGeipSubjectMention(Number(trimmed), maxScore);
            HR.admin.studentDraftPlans[sid][rowKey].baseGrade = autoGrade;
            if (gradeInp) gradeInp.value = autoGrade;
        }
    }
}

function makeGeipVerticalHeaderImg(text, color = '#1d4ed8', isBold = true, heightPx = 76, widthPx = 28, fontSizePx = 13) {
    const scale = 3;
    const c = document.createElement('canvas');
    c.width = widthPx * scale;
    c.height = heightPx * scale;
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.font = `${isBold ? '700' : '500'} ${fontSizePx}px "Battambang", "Kantumruy Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(widthPx / 2, heightPx / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(String(text || ''), 0, 0, heightPx - 6);
    return `<img src="${c.toDataURL('image/png')}" alt="${esc(text)}" style="width:${widthPx}px;height:${heightPx}px;display:block;margin:0 auto;">`;
}

function renderGeipStudentDraftPlanPages(singleStudentId) {
    const area = document.getElementById('geipSubTabArea');
    const baselineSrc = (document.getElementById('geipPlanBaselineSource')?.value) || 'SEC';
    const subjectMode = (document.getElementById('geipPlanSubjectMode')?.value) || 'STD20';

    const targetStudents = singleStudentId
        ? HR.students.filter(s => String(s.id) === String(singleStudentId))
        : HR.students;

    if (targetStudents.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្សនៅក្នុងថ្នាក់នេះទេ</div>';
        return;
    }

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const schoolWithGeip = /geip/i.test(rawSchool) ? rawSchool : `${rawSchool} (GEIP)`;
    const teacherName = HR.teacher.fullName || '.........................';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');

    const rowsDef = getGeipDraftSubjects(subjectMode);
    const rowH = rowsDef.length >= 20 ? 31 : Math.min(40, Math.max(30, Math.floor(620 / Math.max(rowsDef.length, 1))));

    const colHeadersHtml = GEIP_PLAN_COLUMNS.map(col => `
        <th style="width:4.3%;padding:3px 1px;vertical-align:middle;" data-gp-vcol="1" data-gp-vtext="${esc(col.label)}" data-gp-vcolor="${col.isSem ? '#dc2626' : '#1d4ed8'}">
            <div class="geip-plan-vhead ${col.isSem ? 'gp-red' : ''}">${esc(col.label)}</div>
        </th>
    `).join('');

    area.innerHTML = targetStudents.map((st, idx) => {
        const bodyRowsHtml = rowsDef.map(rDef => {
            const savedScore = getGeipStudentDraftCell(st.id, rDef.rowKey, 'baseScore');
            const savedGrade = getGeipStudentDraftCell(st.id, rDef.rowKey, 'baseGrade');

            let baseScoreVal = '';
            let baseGradeVal = '';

            if (savedScore !== undefined && savedScore !== null && String(savedScore).trim() !== '') {
                baseScoreVal = String(savedScore);
                baseGradeVal = (savedGrade !== undefined && savedGrade !== null)
                    ? String(savedGrade)
                    : getGeipSubjectMention(baseScoreVal, rDef.maxScore);
            } else if (savedScore === undefined && baselineSrc !== 'EMPTY' && rDef.matchedSubject) {
                const autoVal = HR.scoreMap[`${baselineSrc}_${st.id}_${rDef.matchedSubject.id}`];
                if (autoVal !== undefined && autoVal !== null) {
                    const numV = Number(autoVal);
                    baseScoreVal = Number.isInteger(numV) ? String(numV) : String(Number(numV.toFixed(2)));
                    baseGradeVal = getGeipSubjectMention(autoVal, rDef.maxScore);
                }
            }
            if (savedGrade !== undefined && savedGrade !== null && String(savedGrade).trim() !== '') {
                baseGradeVal = String(savedGrade);
            }

            const planCellsHtml = GEIP_PLAN_COLUMNS.map(col => {
                const cellVal = getGeipStudentDraftCell(st.id, rDef.rowKey, col.key);
                const disp = (cellVal !== undefined && cellVal !== null) ? String(cellVal) : '';
                return `
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-plan-inp ${col.isSem ? 'gp-red' : ''}" data-gp-field="${col.key}" value="${esc(disp)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', '${col.key}', this.value, ${rDef.maxScore}, this)">
                    </td>
                `;
            }).join('');

            return `
                <tr style="height:${rowH}px;">
                    <td class="gp-sub" style="height:${rowH}px;">${esc(rDef.label)}</td>
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-plan-inp" data-gp-field="baseScore" value="${esc(baseScoreVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', 'baseScore', this.value, ${rDef.maxScore}, this)">
                    </td>
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-plan-inp gp-red" data-gp-field="baseGrade" value="${esc(baseGradeVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', 'baseGrade', this.value, ${rDef.maxScore}, this)">
                    </td>
                    ${planCellsHtml}
                    <td style="height:${rowH}px;"></td>
                </tr>
            `;
        }).join('');

        return `
            <div class="geip-plan-a4-page ${idx < targetStudents.length - 1 ? 'page-break' : ''}">
                <!-- TOP HEADER & TABLE -->
                <div>
                    <div style="text-align:center;line-height:1.7;">
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:14px;color:#1d4ed8;margin-top:2px;">ជាតិ &nbsp;&nbsp; សាសនា &nbsp;&nbsp; ព្រះមហាក្សត្រ</div>
                    </div>
                    <div style="text-align:left;margin-top:-38px;line-height:1.65;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(44)}
                            <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                            <div class="moul" style="font-size:14px;color:#1d4ed8;margin-top:1px;">${esc(schoolWithGeip)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;margin-top:6px;line-height:1.75;">
                        <div class="moul" style="font-size:14px;color:#dc2626;">ផែនការរៀនសូត្រប្រចាំឆ្នាំរបស់សិស្សម្នាក់ៗ (សម្រាប់សិស្សព្រៀង)</div>
                        <div class="moul" style="font-size:14px;color:#1d4ed8;margin-top:3px;">ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                    </div>

                    <!-- STUDENT INFO LINE -->
                    <div style="display:flex;justify-content:center;align-items:baseline;gap:38px;margin-top:8px;margin-bottom:10px;font-size:14px;color:#1d4ed8;flex-wrap:wrap;">
                        <div>ឈ្មោះសិស្ស៖ <span class="moul" style="color:#dc2626;font-size:14px;margin-left:12px;">${esc(st.name)}</span></div>
                        <div>រៀនថ្នាក់ទី៖ <span style="color:#dc2626;font-weight:700;font-size:14px;margin-left:10px;">${esc(HR.className)}</span></div>
                    </div>

                    <!-- MAIN 16-COLUMN GEIP PLAN TABLE -->
                    <table class="geip-plan-table">
                        <thead>
                            <tr>
                                <th rowspan="2" style="width:17%;font-size:12px;padding:6px 4px;">មុខវិជ្ជា</th>
                                <th colspan="2" style="width:12%;font-size:12px;padding:5px 2px;">ដើមឆ្នាំ</th>
                                <th colspan="12" style="width:52%;font-size:12px;padding:5px 2px;">ផែនការសម្រាប់១ឆ្នាំសិក្សា</th>
                                <th rowspan="2" style="width:19%;font-size:12px;padding:6px 4px;line-height:1.55;">ហត្ថលេខា<br>គ្រូមុខវិជ្ជា</th>
                            </tr>
                            <tr>
                                <th style="width:6%;font-size:12px;padding:4px 2px;">ពិន្ទុ</th>
                                <th style="width:6%;font-size:12px;padding:4px 2px;">និទ្ទេស</th>
                                ${colHeadersHtml}
                            </tr>
                        </thead>
                        <tbody>
                            ${bodyRowsHtml}
                        </tbody>
                    </table>
                </div>

                <!-- BOTTOM SIGNATURES (EXACT PDF LAYOUT) -->
                <div style="display:grid;grid-template-columns:44% 54%;justify-content:space-between;align-items:start;row-gap:4px;margin-top:16px;padding:0 14px;color:#1d4ed8;">
                    <div></div>
                    <div style="text-align:center;">
                        <div style="font-size:14.5px;color:#1d4ed8;line-height:1.6;">${esc(lunarDate)}</div>
                        <div style="font-size:14.5px;color:#1d4ed8;line-height:1.6;">${esc(solarDate)}</div>
                    </div>
                    <div style="text-align:center;">
                        <div style="font-size:15px;color:#1d4ed8;">បានឃើញ &nbsp; និង ឯកភាព</div>
                        <div class="moul" style="font-size:14.5px;color:#1d4ed8;margin-top:4px;">គ្រូទទួលបន្ទុកថ្នាក់</div>
                        ${renderTeacherSigHtml({ height: 64, sigHeight: 54, sigMaxW: 160 })}
                        <div class="moul" style="font-size:15px;color:#dc2626;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                    </div>
                    <div style="text-align:center;">
                        <div class="moul" style="font-size:14.5px;color:#1d4ed8;">ហត្ថលេខាសាម៉ីខ្លួន</div>
                        <div style="height:64px;"></div>
                        <div class="moul" style="font-size:15px;color:#1d4ed8;">${esc(st.name)}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function downloadGeipStudentPlanPdf(allStudents) {
    const subSel = document.getElementById('geipSubTab');
    const curSub = subSel ? subSel.value : 'PLAN_PRENG_ONE';
    const is3y = (curSub === 'PLAN_3Y');
    const isStudyPlan = (curSub === 'STUDY_PLAN_ONE' || curSub === 'STUDY_PLAN_ALL');

    if (allStudents && subSel) {
        if (curSub === 'PLAN_PRENG_ONE') {
            subSel.value = 'PLAN_PRENG_ALL';
            renderGeipSubTab();
            await new Promise(r => setTimeout(r, 120));
        } else if (curSub === 'STUDY_PLAN_ONE') {
            subSel.value = 'STUDY_PLAN_ALL';
            renderGeipSubTab();
            await new Promise(r => setTimeout(r, 120));
        }
    }

    const area = document.getElementById('geipSubTabArea');
    const pages = Array.from(area.querySelectorAll('.geip-plan-a4-page, .geip-3y-a4-page, .geip-study-a4-page, .geip-1y3m-a4-page, .geip-6y-a4-page, .geip-agr-a4-page'));
    if (pages.length === 0) return;

    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printGeipTab();
        return;
    }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
    }

    const activeSub = subSel ? subSel.value : curSub;
    const is1y3m = (activeSub === 'PLAN_1Y3M');
    const is6y = (activeSub === 'PLAN_6Y');
    const isAgr = (activeSub === 'AGREEMENT');
    const isLandscape = (activeSub === 'STUDY_PLAN_ONE' || activeSub === 'STUDY_PLAN_ALL' || is1y3m || is6y);
    const orientation = isLandscape ? 'landscape' : 'portrait';
    const renderW = isLandscape ? 1220 : 840;

    Swal.fire({
        title: isAgr ? 'កំពុងបង្កើតកិច្ចព្រមព្រៀងលទ្ធផលការងារ (៥ ទំព័រ PDF)...' : (is3y ? 'កំពុងបង្កើតឯកសារផែនការ ៣ឆ្នាំ (PDF)...' : (is6y ? 'កំពុងបង្កើតផែនការបង្រៀន ៦ឆ្នាំ (A4 ផ្តេក PDF)...' : (is1y3m ? 'កំពុងបង្កើតផែនការ ១ឆ្នាំ និង៣ខែ (A4 ផ្តេក PDF)...' : (isLandscape ? 'កំពុងបង្កើតផែនការសិក្សារបស់សិស្ស (A4 ផ្តេក PDF)...' : 'កំពុងបង្កើតឯកសារផែនការ (GEIP/ជីព) PDF...')))),
        html: `<div id="geipPdfProg">កំពុងដំណើរការទំព័រទី <b>1</b> / <b>${pages.length}</b> ...</div>`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const pdf = new JsPdfCtor({ orientation, unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const margin = isLandscape ? 3 : 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        // Pre-render 12 razor-sharp 3x HiDPI vertical header images once (only for PlanPreng)
        const vImgCache = {};
        if (!is3y && !isLandscape && !isAgr) {
            GEIP_PLAN_COLUMNS.forEach(col => {
                vImgCache[col.label] = makeGeipVerticalHeaderImg(col.label, col.isSem ? '#dc2626' : '#1d4ed8', true, 76, 28, 12);
            });
        }

        for (let i = 0; i < pages.length; i++) {
            const prog = document.getElementById('geipPdfProg');
            if (prog) prog.innerHTML = `កំពុងដំណើរការទំព័រទី <b>${i + 1}</b> / <b>${pages.length}</b> ...`;

            const el = pages[i];
            const prevBorder = el.style.border;
            const prevRadius = el.style.borderRadius;
            const prevShadow = el.style.boxShadow;
            const prevMargin = el.style.marginBottom;

            el.style.border = 'none';
            el.style.borderRadius = '0';
            el.style.boxShadow = 'none';
            el.style.marginBottom = '0';

            // Swap CSS vertical headers with HiDPI canvas images (html2canvas safe)
            const vCells = Array.from(el.querySelectorAll('th[data-gp-vcol="1"]'));
            const prevVHtml = vCells.map(th => th.innerHTML);
            vCells.forEach(th => {
                const txt = th.getAttribute('data-gp-vtext') || '';
                if (vImgCache[txt]) th.innerHTML = vImgCache[txt];
            });

            // Swap <input>/<textarea> elements with crisp <span> for pixel-perfect html2canvas rendering
            const inpRestores = [];
            Array.from(el.querySelectorAll('input.geip-plan-inp, input.geip-3y-pct-inp, input.geip-3y-note-inp, input.geip-3y-meta-inp, input.geip-study-inp, input.geip-study-meta-inp, input.geip-1y3m-inp, input.geip-1y3m-pct-inp, input.geip-6y-pct-inp, input.geip-6y-note-inp, input.geip-agr-inp, input.geip-agr-cell-inp, textarea.geip-agr-ta')).forEach(inp => {
                const span = document.createElement('span');
                const valText = (inp.value && inp.value.trim() !== '') ? inp.value : (inp.getAttribute('placeholder') || '');
                span.textContent = valText;
                if (inp.classList.contains('geip-plan-inp')) {
                    span.style.cssText = `display:inline-block;width:100%;text-align:center;font-size:12px;font-weight:${inp.classList.contains('gp-red') ? '700' : '600'};color:${inp.classList.contains('gp-red') ? '#dc2626' : '#1d4ed8'};`;
                } else if (inp.classList.contains('geip-study-inp')) {
                    const col = inp.classList.contains('g2-red') ? '#dc2626' : (inp.classList.contains('g2-blue') ? '#1d4ed8' : '#0f172a');
                    span.style.cssText = `display:inline-block;width:100%;text-align:center;font-size:12px;font-weight:700;color:${col};`;
                } else if (inp.classList.contains('geip-study-meta-inp')) {
                    span.style.cssText = 'display:inline-block;font-size:14px;font-weight:600;color:#1d4ed8;';
                } else if (inp.classList.contains('geip-1y3m-inp')) {
                    span.style.cssText = 'display:inline-block;width:100%;text-align:center;font-size:12px;font-weight:500;color:#000000;';
                } else if (inp.classList.contains('geip-1y3m-pct-inp')) {
                    span.style.cssText = 'display:inline;font-size:12px;font-weight:500;color:#000000;';
                } else if (inp.classList.contains('geip-6y-pct-inp')) {
                    span.style.cssText = 'display:inline;font-size:12px;font-weight:600;color:#1d4ed8;';
                } else if (inp.classList.contains('geip-6y-note-inp')) {
                    span.style.cssText = 'display:inline-block;width:100%;text-align:left;padding:0 5px;font-size:12px;color:#000000;';
                } else if (inp.classList.contains('geip-agr-inp')) {
                    span.style.cssText = 'display:inline;font-size:14px;color:#000000;';
                } else if (inp.classList.contains('geip-agr-cell-inp')) {
                    span.style.cssText = 'display:inline-block;width:100%;text-align:center;font-size:12px;color:#000000;';
                } else if (inp.classList.contains('geip-agr-ta')) {
                    span.style.cssText = 'display:block;width:100%;text-align:left;font-size:12px;color:#000000;white-space:pre-wrap;min-height:36px;';
                } else if (inp.classList.contains('geip-3y-pct-inp')) {
                    span.style.cssText = 'display:inline;font-size:12px;font-weight:500;color:#000000;';
                } else if (inp.classList.contains('geip-3y-note-inp')) {
                    span.style.cssText = 'display:inline-block;width:100%;text-align:left;padding:0 4px;font-size:12px;color:#000000;';
                } else {
                    span.style.cssText = `display:inline-block;font-size:14px;font-weight:600;color:#1d4ed8;${inp.classList.contains('moul') ? 'font-family:"Moul","Khmer OS Muol Light",serif;font-weight:400;' : ''}`;
                }
                const parent = inp.parentNode;
                parent.replaceChild(span, inp);
                inpRestores.push({ parent, span, inp });
            });

            await ensurePdfImagesReady(el);
            const canvas = await html2canvas(el, {
                scale: pages.length > 20 ? 1.5 : 2,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                width: renderW,
                windowWidth: renderW + 60
            });

            // Restore DOM immediately
            inpRestores.forEach(r => r.parent.replaceChild(r.inp, r.span));
            vCells.forEach((th, idx) => { th.innerHTML = prevVHtml[idx]; });
            el.style.border = prevBorder;
            el.style.borderRadius = prevRadius;
            el.style.boxShadow = prevShadow;
            el.style.marginBottom = prevMargin;

            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = margin + (maxW - drawW) / 2;
            const offsetY = isLandscape ? (margin + (maxH - drawH) / 2) : margin;

            if (i > 0) pdf.addPage('a4', orientation);
            pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
            await new Promise(r => setTimeout(r, 10));
        }

        if (isAgr) {
            pdf.save(`GEIP_Agreement_${HR.className}_${HR.academicYear}.pdf`);
        } else if (is3y) {
            pdf.save(`GEIP_3Year_Plan_${HR.className}_${HR.academicYear}.pdf`);
        } else if (is6y) {
            pdf.save(`GEIP_6Year_Plan_${HR.className}_${HR.academicYear}.pdf`);
        } else if (is1y3m) {
            pdf.save(`GEIP_1Year_3Month_Plan_${HR.className}_${HR.academicYear}.pdf`);
        } else if (isLandscape) {
            const isAll = (activeSub === 'STUDY_PLAN_ALL');
            pdf.save(`GEIP_Student_Study_Plan_${isAll ? 'ALL' : 'ONE'}_${HR.className}_${HR.academicYear}.pdf`);
        } else {
            const isAll = (activeSub === 'PLAN_PRENG_ALL');
            pdf.save(`GEIP_Plan_${isAll ? 'ALL' : 'ONE'}_${HR.className}_${HR.academicYear}.pdf`);
        }
        Swal.close();
    } catch (e) {
        console.error('GEIP Student Plan PDF error:', e);
        Swal.close();
        Swal.fire({
            icon: 'warning',
            title: 'សូមប្រើប៊ូតុងព្រីន (Save as PDF)',
            text: 'មានបញ្ហាក្នុងការបង្កើត PDF ដោយផ្ទាល់។ សូមចុច «🖨️ ព្រីន» រួចជ្រើស Save as PDF។'
        });
    }
}

// ==================== GEIP STUDENT STUDY PLAN (ផែនការសិក្សារបស់សិស្ស - A4 LANDSCAPE 27-COL) ====================
const GEIP_STUDY_PLAN_PERIODS = [
    { planKey: 'M1', actualPeriod: 'M1', label: 'ខែ 11' },
    { planKey: 'M2', actualPeriod: 'M2', label: 'ខែ 12' },
    { planKey: 'M3', actualPeriod: 'M3', label: 'ខែ 1' },
    { planKey: 'M4', actualPeriod: 'M4', label: 'ខែ 2' },
    { planKey: 'M5', actualPeriod: 'M5', label: 'ខែ 3' },
    { planKey: 'M6', actualPeriod: 'M6', label: 'ខែ 4' },
    { planKey: 'M7', actualPeriod: 'M7', label: 'ខែ 5' },
    { planKey: 'M8', actualPeriod: 'M8', label: 'ខែ 6' },
    { planKey: 'M9', actualPeriod: 'M9', label: 'ខែ 7' },
    { planKey: 'M10', actualPeriod: 'M10', label: 'ខែ 8' },
    { planKey: 'S1', actualPeriod: 'EXAM_S1', label: 'ឆ១' },
    { planKey: 'S2', actualPeriod: 'EXAM_S2', label: 'ឆ២' }
];

function onGeipStudyStudentMetaInput(studentId, fieldKey, value) {
    if (!HR.admin.studentDraftPlans || typeof HR.admin.studentDraftPlans !== 'object' || Array.isArray(HR.admin.studentDraftPlans)) {
        HR.admin.studentDraftPlans = {};
    }
    const sid = String(studentId);
    if (!HR.admin.studentDraftPlans[sid]) HR.admin.studentDraftPlans[sid] = {};
    if (!HR.admin.studentDraftPlans[sid]._meta) HR.admin.studentDraftPlans[sid]._meta = {};
    HR.admin.studentDraftPlans[sid]._meta[fieldKey] = value;
}

function onGeipStudyTeacherPhoneInput(value) {
    if (!HR.admin.studentDraftPlans || typeof HR.admin.studentDraftPlans !== 'object' || Array.isArray(HR.admin.studentDraftPlans)) {
        HR.admin.studentDraftPlans = {};
    }
    if (!HR.admin.studentDraftPlans._classMeta) HR.admin.studentDraftPlans._classMeta = {};
    HR.admin.studentDraftPlans._classMeta.teacherPhone = value;
}

function extractProvinceClean(ministryStr, fallbackProvince) {
    const raw = (fallbackProvince && fallbackProvince.trim()) ? fallbackProvince.trim() : String(ministryStr || '');
    if (raw.includes('រាជធានីភ្នំពេញ') || raw.includes('ភ្នំពេញ')) {
        return { label: 'រាជធានី៖', name: 'ភ្នំពេញ' };
    }
    const m = raw.match(/ខេត្ត\s*([^\s,]+)/);
    if (m && m[1]) return { label: 'ខេត្ត៖', name: m[1] };
    return { label: 'ខេត្ត៖', name: raw.replace(/^ខេត្ត/, '').trim() || '................' };
}

function renderGeipStudentStudyPlanPages(singleStudentId) {
    const area = document.getElementById('geipSubTabArea');
    const baselineSrc = (document.getElementById('geipPlanBaselineSource')?.value) || 'SEC';
    const subjectMode = (document.getElementById('geipPlanSubjectMode')?.value) || 'STD20';

    const targetStudents = singleStudentId
        ? HR.students.filter(s => String(s.id) === String(singleStudentId))
        : HR.students;

    if (targetStudents.length === 0) {
        area.innerHTML = '<div style="text-align:center;color:#64748b;padding:24px;">គ្មានទិន្នន័យសិស្សនៅក្នុងថ្នាក់នេះទេ</div>';
        return;
    }

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const provInfo = extractProvinceClean(ministry, HR.teacher.province);
    const teacherName = HR.teacher.fullName || '.........................';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');

    const classMeta = (HR.admin.studentDraftPlans && HR.admin.studentDraftPlans._classMeta) || {};
    const plan3yMeta = (HR.admin.geip3yPlan && HR.admin.geip3yPlan.meta) || {};
    const teacherPhoneVal = (classMeta.teacherPhone !== undefined) ? classMeta.teacherPhone : (plan3yMeta.teacherPhone || '');

    const rowsDef = getGeipDraftSubjects(subjectMode);
    const rowH = rowsDef.length >= 20 ? 23 : Math.min(30, Math.max(23, Math.floor(460 / Math.max(rowsDef.length, 1))));

    const periodSubHeadsHtml = GEIP_STUDY_PLAN_PERIODS.map(p => `
        <th class="g2-month" style="width:3.2%;">${esc(p.label)}</th>
        <th class="g2-actual" style="width:3.2%;">ជាក់<br>ស្ដែង</th>
    `).join('');

    area.innerHTML = targetStudents.map((st, idx) => {
        const stuStore = (HR.admin.studentDraftPlans && HR.admin.studentDraftPlans[String(st.id)]) || {};
        const stuMeta = stuStore._meta || {};
        const familyStatusVal = (stuMeta.familyStatus !== undefined) ? stuMeta.familyStatus : (st.scholarshipOrNote || '');
        const parentPhoneVal = (stuMeta.parentPhone !== undefined) ? stuMeta.parentPhone : (st.phone || '');
        const genderDisplay = (st.gender === 'ប' || st.gender === 'M') ? 'ប្រុស' : ((st.gender === 'ស' || st.gender === 'F') ? 'ស្រី' : (st.gender || ''));

        const bodyRowsHtml = rowsDef.map(rDef => {
            // 1. Start-of-year grade (នៅដើមឆ្នាំ)
            const savedBaseGrade = getGeipStudentDraftCell(st.id, rDef.rowKey, 'baseGrade');
            const savedBaseScore = getGeipStudentDraftCell(st.id, rDef.rowKey, 'baseScore');
            let startGradeVal = '';
            if (savedBaseGrade !== undefined && savedBaseGrade !== null && String(savedBaseGrade).trim() !== '') {
                startGradeVal = String(savedBaseGrade);
            } else if (savedBaseScore !== undefined && savedBaseScore !== null && String(savedBaseScore).trim() !== '') {
                startGradeVal = getGeipSubjectMention(savedBaseScore, rDef.maxScore);
            } else if (baselineSrc !== 'EMPTY' && rDef.matchedSubject) {
                const autoVal = HR.scoreMap[`${baselineSrc}_${st.id}_${rDef.matchedSubject.id}`];
                if (autoVal !== undefined && autoVal !== null) {
                    startGradeVal = getGeipSubjectMention(autoVal, rDef.maxScore);
                }
            }

            // 2. Monthly & Semester Plan + Actual cells
            const periodCellsHtml = GEIP_STUDY_PLAN_PERIODS.map(p => {
                const savedPlan = getGeipStudentDraftCell(st.id, rDef.rowKey, p.planKey);
                const planVal = (savedPlan !== undefined && savedPlan !== null) ? String(savedPlan) : '';

                const actKey = `act_${p.planKey}`;
                const savedAct = getGeipStudentDraftCell(st.id, rDef.rowKey, actKey);
                let actVal = '';
                if (savedAct !== undefined && savedAct !== null) {
                    actVal = String(savedAct);
                } else if (rDef.matchedSubject) {
                    const actualScore = HR.scoreMap[`${p.actualPeriod}_${st.id}_${rDef.matchedSubject.id}`];
                    if (actualScore !== undefined && actualScore !== null) {
                        actVal = getGeipSubjectMention(actualScore, rDef.maxScore);
                    }
                }

                return `
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-study-inp g2-blue" value="${esc(planVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', '${p.planKey}', this.value, ${rDef.maxScore}, this)">
                    </td>
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-study-inp" value="${esc(actVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', '${actKey}', this.value, ${rDef.maxScore}, this)">
                    </td>
                `;
            }).join('');

            // 3. End-of-year grade (នៅចុងឆ្នាំ)
            const savedEnd = getGeipStudentDraftCell(st.id, rDef.rowKey, 'endGrade');
            let endGradeVal = '';
            if (savedEnd !== undefined && savedEnd !== null) {
                endGradeVal = String(savedEnd);
            } else if (rDef.matchedSubject) {
                const v1 = HR.scoreMap[`EXAM_S1_${st.id}_${rDef.matchedSubject.id}`];
                const v2 = HR.scoreMap[`EXAM_S2_${st.id}_${rDef.matchedSubject.id}`];
                if (v1 !== undefined && v2 !== undefined) {
                    endGradeVal = getGeipSubjectMention((v1 + v2) / 2, rDef.maxScore);
                } else if (v2 !== undefined) {
                    endGradeVal = getGeipSubjectMention(v2, rDef.maxScore);
                } else if (v1 !== undefined) {
                    endGradeVal = getGeipSubjectMention(v1, rDef.maxScore);
                }
            }

            return `
                <tr style="height:${rowH}px;">
                    <td class="g2-sub" style="height:${rowH}px;">${esc(rDef.label)}</td>
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-study-inp g2-red" value="${esc(startGradeVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', 'baseGrade', this.value, ${rDef.maxScore}, this)">
                    </td>
                    ${periodCellsHtml}
                    <td style="height:${rowH}px;">
                        <input type="text" class="geip-study-inp g2-blue" value="${esc(endGradeVal)}"
                               oninput="onGeipDraftCellInput(${st.id}, '${esc(rDef.rowKey)}', 'endGrade', this.value, ${rDef.maxScore}, this)">
                    </td>
                </tr>
            `;
        }).join('');

        return `
            <div class="geip-study-a4-page ${idx < targetStudents.length - 1 ? 'page-break' : ''}">
                <!-- TOP HEADER & INFO -->
                <div>
                    <div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;align-items:start;">
                        <div style="text-align:left;line-height:1.6;">
                            <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                                ${getMoeysLogoHtml(44)}
                                <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                                <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(rawSchool)}</div>
                            </div>
                        </div>
                        <div style="text-align:center;line-height:1.55;">
                            <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                            <div class="moul" style="font-size:14px;color:#1d4ed8;">ជាតិ &nbsp; សាសនា &nbsp; ព្រះមហាក្សត្រ</div>
                            <div style="font-size:12px;letter-spacing:3px;color:#1d4ed8;margin-top:-2px;">~❖~</div>
                        </div>
                        <div></div>
                    </div>

                    <div style="text-align:center;margin-top:2px;">
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">ផែនការសិក្សារបស់សិស្ស ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                    </div>

                    <!-- STUDENT & FAMILY INFO GRID (4 LINES) -->
                    <div style="margin:6px auto 4px;max-width:94%;font-size:14px;color:#000000;line-height:1.68;">
                        <div style="display:grid;grid-template-columns:1.55fr 0.9fr 0.75fr 1.3fr;gap:8px;align-items:baseline;">
                            <div>ឈ្មោះសិស្ស៖ <span class="moul" style="color:#1d4ed8;font-size:14px;margin-left:16px;">${esc(st.name)}</span></div>
                            <div>ភេទ៖ <strong style="color:#1d4ed8;margin-left:6px;">${esc(genderDisplay)}</strong></div>
                            <div>ថ្នាក់ទី <strong style="color:#1d4ed8;margin-left:6px;">${esc(HR.className)}</strong></div>
                            <div>ស្ថានភាពគ្រួសារ ៖ <input type="text" class="geip-study-meta-inp" style="width:120px;" placeholder="................." value="${esc(familyStatusVal)}" oninput="onGeipStudyStudentMetaInput(${st.id},'familyStatus',this.value)"></div>
                        </div>
                        <div style="display:grid;grid-template-columns:2.45fr 2.05fr;gap:8px;align-items:baseline;">
                            <div>សាលារៀន ៖ <strong style="color:#1d4ed8;margin-left:12px;">${esc(rawSchool)}</strong></div>
                            <div>${esc(provInfo.label)} <strong style="color:#1d4ed8;margin-left:12px;">${esc(provInfo.name)}</strong></div>
                        </div>
                        <div style="display:grid;grid-template-columns:1.35fr 1.45fr 1.7fr;gap:8px;align-items:baseline;">
                            <div>ឈ្មោះឪពុក៖ <strong style="color:#1d4ed8;margin-left:12px;">${esc(st.fatherName || '........................')}</strong></div>
                            <div>ឈ្មោះម្ដាយ៖ <strong style="color:#1d4ed8;margin-left:12px;">${esc(st.motherName || '........................')}</strong></div>
                            <div>លេខទូរស័ព្ទ៖ <input type="text" class="geip-study-meta-inp" style="width:155px;margin-left:8px;" placeholder="........................" value="${esc(parentPhoneVal)}" oninput="onGeipStudyStudentMetaInput(${st.id},'parentPhone',this.value)"></div>
                        </div>
                        <div style="display:grid;grid-template-columns:2.8fr 1.7fr;gap:8px;align-items:baseline;">
                            <div>ឈ្មោះគ្រូបន្ទុកថ្នាក់៖ <strong style="color:#1d4ed8;margin-left:12px;">${esc(teacherName)}</strong></div>
                            <div>លេខទូរស័ព្ទ៖ <input type="text" class="geip-study-meta-inp" style="width:155px;margin-left:8px;" placeholder="........................" value="${esc(teacherPhoneVal)}" oninput="onGeipStudyTeacherPhoneInput(this.value)"></div>
                        </div>
                    </div>

                    <!-- GRADE SCALE LEGEND -->
                    <div style="text-align:center;font-size:12px;color:#000000;margin-bottom:5px;display:flex;justify-content:center;gap:18px;flex-wrap:wrap;">
                        <span><strong>កម្រិតពិន្ទុកំណត់និទ្ទេស៖</strong></span>
                        <span>F ក្រោម 50%</span>
                        <span>E ពី 50%-59.99%</span>
                        <span>D ពី 60%-69.99%</span>
                        <span>C ពី 70%-79.99%</span>
                        <span>B ពី 80%-89.99%</span>
                        <span>A ពី 90%-100%</span>
                    </div>

                    <!-- 27-COLUMN TABLE -->
                    <table class="geip-study-table">
                        <thead>
                            <tr>
                                <th rowspan="2" class="g2-green" style="width:11%;font-size:12px;">មុខវិជ្ជា</th>
                                <th class="g2-green" style="width:5.5%;font-size:12px;">កម្រិតពិន្ទុ</th>
                                <th colspan="24" class="g2-green" style="width:76.8%;font-size:12px;">លទ្ធផលពិន្ទុតាមខែ</th>
                                <th class="g2-green" style="width:6.7%;font-size:12px;">កម្រិតពិន្ទុ</th>
                            </tr>
                            <tr>
                                <th class="g2-green" style="font-size:11.5px;">នៅដើមឆ្នាំ</th>
                                ${periodSubHeadsHtml}
                                <th class="g2-green" style="font-size:11.5px;">នៅចុងឆ្នាំ</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${bodyRowsHtml}
                        </tbody>
                    </table>
                </div>

                <!-- 4-COLUMN SIGNATURE FOOTER (KEPT CLEANLY ON PAGE 1) -->
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.35fr;column-gap:8px;row-gap:2px;align-items:start;margin-top:8px;font-size:12.5px;color:#000000;text-align:center;line-height:1.55;">
                    <div></div>
                    <div></div>
                    <div></div>
                    <div>
                        <div style="font-size:12px;">${esc(lunarDate)}</div>
                        <div style="font-size:12px;">${esc(solarDate)}</div>
                    </div>
                    <div>
                        <div>បានឃើញ និងឯកភាព</div>
                        <div style="font-weight:700;">គ្រូទទួលបន្ទុកថ្នាក់</div>
                        ${renderTeacherSigHtml({ height: 34, sigHeight: 34, sigMaxW: 120 })}
                        <div class="moul" style="font-size:13px;color:#1d4ed8;text-align:left;padding-left:42%;white-space:nowrap;">${esc(teacherName)}</div>
                    </div>
                    <div>
                        <div>ហត្ថលេខាឬ</div>
                        <div>ស្នាមមេដៃមាតាបិតា</div>
                        <div>ដើមឆ្នាំ</div>
                    </div>
                    <div>
                        <div>ហត្ថលេខាឬ</div>
                        <div>ស្នាមមេដៃមាតាបិតា</div>
                        <div>ចុងឆ្នាំ</div>
                    </div>
                    <div>
                        <div style="font-weight:700;">ហត្ថលេខា/ឈ្មោះសិស្ស</div>
                        <div style="height:32px;"></div>
                        <div class="moul" style="font-size:13px;color:#1d4ed8;">${esc(st.name)}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== GEIP 3-YEAR TEACHING / CLASS PLAN (ផែនការបង្រៀន ៣ឆ្នាំ ឬ ផែនការថ្នាក់រៀន) ====================
const STANDARD_GEIP_3Y_SUBJECTS = [
    { key: 'khmer', label: 'ភាសាខ្មែរ', defaultMax: 100, keys: ['ភាសាខ្មែរ', 'ខ្មែរ', 'khmer'] },
    { key: 'math', label: 'គណិតវិទ្យា', defaultMax: 100, keys: ['គណិតវិទ្យា', 'គណិត', 'math'] },
    { key: 'physics', label: 'រូបវិទ្យា', defaultMax: 50, keys: ['រូបវិទ្យា', 'រូប', 'physics'] },
    { key: 'chemistry', label: 'គីមីវិទ្យា', defaultMax: 50, keys: ['គីមីវិទ្យា', 'គីមី', 'chem'] },
    { key: 'biology', label: 'ជីវវិទ្យា', defaultMax: 50, keys: ['ជីវវិទ្យា', 'ជីវ', 'bio'] },
    { key: 'history', label: 'ប្រវត្តិវិទ្យា', defaultMax: 50, keys: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
    { key: 'geography', label: 'ភូមិវិទ្យា', defaultMax: 50, keys: ['ភូមិវិទ្យា', 'ភូមិ', 'geo'] },
    { key: 'earth', label: 'ផែនដីវិទ្យា', defaultMax: 50, keys: ['ផែនដី', 'បរិស្ថាន', 'earth'] },
    { key: 'civics', label: 'សីលធម៌ពលរដ្ឋវិជ្ជា', defaultMax: 50, keys: ['សីល', 'ពលរដ្ឋ', 'civic', 'moral'] },
    { key: 'english', label: 'ភាសាអង់គ្លេស', defaultMax: 50, keys: ['ភាសាអង់គ្លេស', 'អង់គ្លេស', 'ភាសាបរទេស', 'english'] }
];

const GEIP_3Y_GRADES = ['A', 'B', 'C', 'D', 'E', 'F'];

const DEFAULT_GEIP_3Y_PCTS = {
    y1: { A: 2, B: 5, C: 10, D: 23, E: 50, F: 10 },
    y2: { A: 4, B: 6, C: 14, D: 20, E: 26, F: 30 },
    y3: { A: 8, B: 15, C: 17, D: 30, E: 20, F: 10 }
};

function getDefaultGeip3ySpan(academicYear) {
    const khMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const norm = String(academicYear || '២០២៦-២០២៧').replace(/[០-៩]/g, c => khMap[c] || c);
    const matches = norm.match(/\d{4}/g);
    if (matches && matches.length >= 2) {
        const yStart = parseInt(matches[0], 10);
        const yEnd = parseInt(matches[1], 10);
        return `${toKhmerNum(yEnd)} - ${toKhmerNum(yStart + 3)}`;
    }
    return '២០២៦ - ២០២៨';
}

function ensureGeip3yPlanStore() {
    if (!HR.admin.geip3yPlan || typeof HR.admin.geip3yPlan !== 'object' || Array.isArray(HR.admin.geip3yPlan)) {
        HR.admin.geip3yPlan = {};
    }
    if (!HR.admin.geip3yPlan.meta || typeof HR.admin.geip3yPlan.meta !== 'object') {
        HR.admin.geip3yPlan.meta = {};
    }
    if (!HR.admin.geip3yPlan.subjects || typeof HR.admin.geip3yPlan.subjects !== 'object') {
        HR.admin.geip3yPlan.subjects = {};
    }
    return HR.admin.geip3yPlan;
}

function getGeip3ySubjectData(subKey) {
    const store = ensureGeip3yPlanStore();
    if (!store.subjects[subKey]) {
        store.subjects[subKey] = {
            y1: { ...DEFAULT_GEIP_3Y_PCTS.y1 },
            y2: { ...DEFAULT_GEIP_3Y_PCTS.y2 },
            y3: { ...DEFAULT_GEIP_3Y_PCTS.y3 },
            notes: { A: '', B: '', C: '', D: '', E: '', F: '' }
        };
    }
    const sd = store.subjects[subKey];
    ['y1', 'y2', 'y3'].forEach(yk => {
        if (!sd[yk]) sd[yk] = { ...DEFAULT_GEIP_3Y_PCTS[yk] };
        GEIP_3Y_GRADES.forEach(g => {
            if (sd[yk][g] === undefined || sd[yk][g] === null || sd[yk][g] === '') {
                sd[yk][g] = DEFAULT_GEIP_3Y_PCTS[yk][g];
            }
        });
    });
    if (!sd.notes) sd.notes = { A: '', B: '', C: '', D: '', E: '', F: '' };
    return sd;
}

function onGeip3yMetaInput(field, value) {
    const store = ensureGeip3yPlanStore();
    store.meta[field] = value;
}

function onGeip3yNoteInput(subKey, grade, value) {
    const sd = getGeip3ySubjectData(subKey);
    sd.notes[grade] = value;
}

function onGeip3yPctInput(subKey, yearKey, grade, rawVal, totalStu, inputEl) {
    const sd = getGeip3ySubjectData(subKey);
    const num = (rawVal === '' || isNaN(Number(rawVal))) ? 0 : Math.max(0, Math.min(100, Number(rawVal)));
    sd[yearKey][grade] = num;

    const tbl = inputEl ? inputEl.closest('table') : null;
    if (!tbl) return;

    // Update this row's student count cell
    const rowCntCell = tbl.querySelector(`td[data-g3y-cnt="${yearKey}_${grade}"]`);
    if (rowCntCell) rowCntCell.textContent = `${Math.round((num / 100) * totalStu)}នាក់`;

    // Recompute ABC, DEF, Total % & Total student count for this year column
    const abcPct = Math.round((Number(sd[yearKey].A || 0) + Number(sd[yearKey].B || 0) + Number(sd[yearKey].C || 0)) * 10) / 10;
    const defPct = Math.round((Number(sd[yearKey].D || 0) + Number(sd[yearKey].E || 0) + Number(sd[yearKey].F || 0)) * 10) / 10;
    const sumPct = Math.round((abcPct + defPct) * 10) / 10;
    const sumCnt = Math.round((sumPct / 100) * totalStu);

    const abcEl = tbl.querySelector(`th[data-g3y-abc="${yearKey}"]`);
    const defEl = tbl.querySelector(`th[data-g3y-def="${yearKey}"]`);
    const totCntEl = tbl.querySelector(`td[data-g3y-totcnt="${yearKey}"]`);
    const totPctEl = tbl.querySelector(`td[data-g3y-totpct="${yearKey}"]`);

    if (abcEl) abcEl.textContent = `${abcPct}%`;
    if (defEl) defEl.textContent = `${defPct}%`;
    if (totCntEl) totCntEl.textContent = `${sumCnt}នាក់`;
    if (totPctEl) totPctEl.textContent = `${sumPct}%`;
}

function computeGeip3yBaselineCounts(subDef, baselineSrc) {
    const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    const total = HR.students.length;
    if (total === 0) return counts;

    HR.students.forEach(st => {
        let grade = '';
        if (baselineSrc !== 'EMPTY' && subDef.matchedSubject) {
            const val = HR.scoreMap[`${baselineSrc}_${st.id}_${subDef.matchedSubject.id}`];
            if (val !== undefined && val !== null) {
                grade = getGeipSubjectMention(val, subDef.maxScore);
            }
        }
        if (counts[grade] !== undefined) counts[grade]++;
        else counts.F++; // Matches official Plan3y Excel formula: COUNTIF(...,"F")+COUNTIF(...,"-")
    });
    return counts;
}

function buildGeip3ySubjectTableHtml(subDef, baselineSrc, totalStu) {
    const sd = getGeip3ySubjectData(subDef.rowKey);
    const baseCounts = computeGeip3yBaselineCounts(subDef, baselineSrc);

    const calcYearSummary = (yk) => {
        const abc = Math.round((Number(sd[yk].A || 0) + Number(sd[yk].B || 0) + Number(sd[yk].C || 0)) * 10) / 10;
        const def = Math.round((Number(sd[yk].D || 0) + Number(sd[yk].E || 0) + Number(sd[yk].F || 0)) * 10) / 10;
        const tot = Math.round((abc + def) * 10) / 10;
        return { abc, def, tot, totCnt: Math.round((tot / 100) * totalStu) };
    };
    const s1 = calcYearSummary('y1');
    const s2 = calcYearSummary('y2');
    const s3 = calcYearSummary('y3');

    const gradeRowsHtml = GEIP_3Y_GRADES.map(g => {
        const bCnt = baseCounts[g] || 0;
        const bPct = totalStu > 0 ? Math.round((bCnt / totalStu) * 100) : 0;

        const y1Pct = Number(sd.y1[g] || 0);
        const y2Pct = Number(sd.y2[g] || 0);
        const y3Pct = Number(sd.y3[g] || 0);

        const y1Cnt = Math.round((y1Pct / 100) * totalStu);
        const y2Cnt = Math.round((y2Pct / 100) * totalStu);
        const y3Cnt = Math.round((y3Pct / 100) * totalStu);

        const noteVal = (sd.notes && sd.notes[g] !== undefined) ? sd.notes[g] : '';

        return `
            <tr>
                <td style="font-weight:600;">${g}</td>
                <td>${bCnt}នាក់</td>
                <td>${bPct}%</td>
                <td data-g3y-cnt="y1_${g}">${y1Cnt}នាក់</td>
                <td><span class="geip-3y-pct-wrap"><input type="text" class="geip-3y-pct-inp" value="${y1Pct}" oninput="onGeip3yPctInput('${esc(subDef.rowKey)}','y1','${g}',this.value,${totalStu},this)"><span>%</span></span></td>
                <td data-g3y-cnt="y2_${g}">${y2Cnt}នាក់</td>
                <td><span class="geip-3y-pct-wrap"><input type="text" class="geip-3y-pct-inp" value="${y2Pct}" oninput="onGeip3yPctInput('${esc(subDef.rowKey)}','y2','${g}',this.value,${totalStu},this)"><span>%</span></span></td>
                <td data-g3y-cnt="y3_${g}">${y3Cnt}នាក់</td>
                <td><span class="geip-3y-pct-wrap"><input type="text" class="geip-3y-pct-inp" value="${y3Pct}" oninput="onGeip3yPctInput('${esc(subDef.rowKey)}','y3','${g}',this.value,${totalStu},this)"><span>%</span></span></td>
                <td><input type="text" class="geip-3y-note-inp" value="${esc(noteVal)}" oninput="onGeip3yNoteInput('${esc(subDef.rowKey)}','${g}',this.value)"></td>
            </tr>
        `;
    }).join('');

    const basePctTot = totalStu > 0 ? 100 : 0;

    return `
        <table class="geip-3y-table">
            <thead>
                <tr class="g3y-title-row">
                    <th colspan="10">ចំនួន និងភាគរយ ${esc(subDef.label)}</th>
                </tr>
                <tr>
                    <th rowspan="3" style="width:9%;">និទ្ទេស</th>
                    <th colspan="2" rowspan="2" style="width:18%;">ទិន្នន័យ មូលដ្ឋាន</th>
                    <th colspan="2" style="width:18%;">ឆ្នាំទី១</th>
                    <th colspan="2" style="width:18%;">ឆ្នាំទី២</th>
                    <th colspan="2" style="width:18%;">ឆ្នាំទី៣</th>
                    <th rowspan="2" style="width:19%;">សម្គាល់</th>
                </tr>
                <tr>
                    <th style="width:9.5%;">ABC</th>
                    <th style="width:8.5%;" data-g3y-abc="y1">${s1.abc}%</th>
                    <th style="width:9.5%;">ABC</th>
                    <th style="width:8.5%;" data-g3y-abc="y2">${s2.abc}%</th>
                    <th style="width:9.5%;">ABC</th>
                    <th style="width:8.5%;" data-g3y-abc="y3">${s3.abc}%</th>
                </tr>
                <tr>
                    <th style="width:9.5%;">ចំនួន</th>
                    <th style="width:8.5%;">%</th>
                    <th>DEF</th>
                    <th data-g3y-def="y1">${s1.def}%</th>
                    <th>DEF</th>
                    <th data-g3y-def="y2">${s2.def}%</th>
                    <th>DEF</th>
                    <th data-g3y-def="y3">${s3.def}%</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                ${gradeRowsHtml}
                <tr class="g3y-total-row">
                    <td>សរុប</td>
                    <td>${totalStu}នាក់</td>
                    <td>${basePctTot}%</td>
                    <td data-g3y-totcnt="y1">${s1.totCnt}នាក់</td>
                    <td data-g3y-totpct="y1">${s1.tot}%</td>
                    <td data-g3y-totcnt="y2">${s2.totCnt}នាក់</td>
                    <td data-g3y-totpct="y2">${s2.tot}%</td>
                    <td data-g3y-totcnt="y3">${s3.totCnt}នាក់</td>
                    <td data-g3y-totpct="y3">${s3.tot}%</td>
                    <td></td>
                </tr>
            </tbody>
        </table>
    `;
}

function renderGeip3YearPlanPages() {
    const area = document.getElementById('geipSubTabArea');
    const baselineSrc = (document.getElementById('geipPlanBaselineSource')?.value) || 'SEC';
    const subjectMode = (document.getElementById('geipPlanSubjectMode')?.value) || 'STD20';

    const store = ensureGeip3yPlanStore();
    const meta = store.meta || {};
    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const schoolWithGeip = /geip/i.test(rawSchool) ? rawSchool : `${rawSchool} (GEIP)`;
    const principalDefault = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '.........................';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');

    const yearSpanVal = (meta.yearSpan && meta.yearSpan.trim()) ? meta.yearSpan : getDefaultGeip3ySpan(HR.academicYear);
    const principalVal = (meta.principalName !== undefined) ? meta.principalName : principalDefault;
    const principalPhoneVal = meta.principalPhone || '';
    const chairVal = meta.committeeChair || '';
    const chairPhoneVal = meta.committeePhone || '';
    const teacherPhoneVal = meta.teacherPhone || '';

    const totalStu = HR.students.length;
    const femaleStu = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length;

    const subjectsList = (subjectMode === 'CLASS' && HR.subjects && HR.subjects.length > 0)
        ? HR.subjects.map(sub => ({
            rowKey: `SUB_${sub.id}`,
            label: sub.subjectName,
            matchedSubject: sub,
            maxScore: Number(sub.maxScore || 50)
        }))
        : STANDARD_GEIP_3Y_SUBJECTS.map(std => {
            const matched = findMatchingSubject(std);
            return {
                rowKey: std.key,
                label: std.label,
                matchedSubject: matched,
                maxScore: matched ? Number(matched.maxScore || std.defaultMax) : std.defaultMax
            };
        });

    // Chunk tables cleanly across A4 Portrait pages:
    // Page 1 = header + 2 tables, Middle pages = 3 tables each, Last page = max 2 tables + 3-party signature footer
    const pageChunks = [];
    let cursor = 0;
    if (subjectsList.length <= 2) {
        pageChunks.push({ items: subjectsList.slice(0), isFirst: true, hasFooter: true });
    } else {
        pageChunks.push({ items: subjectsList.slice(0, 2), isFirst: true, hasFooter: false });
        cursor = 2;
        while (cursor < subjectsList.length) {
            const remaining = subjectsList.length - cursor;
            if (remaining <= 2) {
                pageChunks.push({ items: subjectsList.slice(cursor), isFirst: false, hasFooter: true });
                cursor = subjectsList.length;
            } else if (remaining === 3) {
                // Keep 3 intact tables on this page and put signature footer cleanly on next page only if needed, OR 2 + (1 + footer)
                pageChunks.push({ items: subjectsList.slice(cursor, cursor + 2), isFirst: false, hasFooter: false });
                cursor += 2;
            } else {
                pageChunks.push({ items: subjectsList.slice(cursor, cursor + 3), isFirst: false, hasFooter: false });
                cursor += 3;
            }
        }
    }

    const page1HeaderHtml = `
        <div>
            <div style="text-align:center;line-height:1.65;">
                <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                <div class="moul" style="font-size:14px;color:#1d4ed8;margin-top:1px;">ជាតិ &nbsp; សាសនា &nbsp; ព្រះមហាក្សត្រ</div>
            </div>
            <div style="text-align:left;margin-top:-38px;line-height:1.65;">
                <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                    ${getMoeysLogoHtml(44)}
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(schoolWithGeip)}</div>
                </div>
            </div>
            <div style="text-align:center;margin-top:6px;line-height:1.7;">
                <div class="moul" style="font-size:14px;color:#1d4ed8;">
                    ផែនការបង្រៀន ៣ឆ្នាំ ឬ ផែនការថ្នាក់រៀន ឆ្នាំ<input type="text" class="geip-3y-meta-inp moul" style="width:142px;text-align:center;font-size:14px !important;" value="${esc(yearSpanVal)}" oninput="onGeip3yMetaInput('yearSpan', this.value)">
                </div>
            </div>

            <!-- CLASS & LEADERSHIP INFO BLOCK -->
            <div style="margin-top:8px;font-size:14px;color:#1d4ed8;line-height:1.8;">
                <div>ឈ្មោះសាលា៖ <span class="moul" style="margin-left:56px;font-size:14px;color:#1d4ed8;">${esc(rawSchool)}</span></div>
                <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;align-items:baseline;">
                    <div>ឈ្មោះនាយកសាលា៖ <input type="text" class="geip-3y-meta-inp" style="width:180px;margin-left:16px;" placeholder="................................" value="${esc(principalVal)}" oninput="onGeip3yMetaInput('principalName', this.value)"></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:170px;margin-left:8px;" placeholder="................................" value="${esc(principalPhoneVal)}" oninput="onGeip3yMetaInput('principalPhone', this.value)"></div>
                </div>
                <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;align-items:baseline;">
                    <div>ឈ្មោះប្រធានគគថ៖ <input type="text" class="geip-3y-meta-inp" style="width:180px;margin-left:18px;" placeholder="................................" value="${esc(chairVal)}" oninput="onGeip3yMetaInput('committeeChair', this.value)"></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:170px;margin-left:8px;" placeholder="................................" value="${esc(chairPhoneVal)}" oninput="onGeip3yMetaInput('committeePhone', this.value)"></div>
                </div>
                <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:8px;align-items:baseline;">
                    <div>ឈ្មោះគ្រូទទួលបន្ទុកថ្នាក់៖ <span class="moul" style="margin-left:12px;font-size:14.2px;color:#1d4ed8;">${esc(teacherName)}</span></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:170px;margin-left:8px;" placeholder="................................" value="${esc(teacherPhoneVal)}" oninput="onGeip3yMetaInput('teacherPhone', this.value)"></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:10px;margin-top:2px;">
                    <span>ថ្នាក់ទី៖ <strong style="margin-left:14px;">${esc(HR.className)}</strong></span>
                    <span>សិស្សសរុប <strong style="margin-left:8px;">${totalStu}នាក់</strong></span>
                    <span>ស្រី <strong style="margin-left:8px;">${femaleStu}នាក់</strong></span>
                    <span>ឆ្នាំសិក្សា <strong>${esc(academicYearDisplay)}</strong></span>
                </div>
            </div>
        </div>
    `;

    const footerHtml = `
        <div style="margin-top:12px;color:#000000;font-size:14.5px;line-height:1.65;">
            <div style="display:grid;grid-template-columns:44% 52%;justify-content:space-between;align-items:start;row-gap:2px;padding:0 16px;">
                <div></div>
                <div style="text-align:center;">
                    <div>${esc(lunarDate)}</div>
                    <div>${esc(solarDate)}</div>
                </div>
                <div style="text-align:center;">
                    <div>បានឃើញ និងឯកភាព</div>
                    <div class="moul" style="font-size:14.5px;margin-top:2px;">នាយកសាលា</div>
                    ${renderPrincipalStampAndSigHtml({ height: 52, stampSize: 106, sigHeight: 48, sigMaxW: 145, width: 235, stampLeft: 10, stampTop: -24, sigMarginLeft: 48 })}
                </div>
                <div style="text-align:center;">
                    <div>រៀបចំដោយគ្រូបន្ទុកថ្នាក់</div>
                    ${renderTeacherSigHtml({ height: 48, sigHeight: 46, sigMaxW: 155 })}
                    <div class="moul" style="font-size:15px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                </div>
            </div>
            <div style="text-align:center;margin-top:10px;">
                <div>បានឃើញ និងអនុម័ត</div>
                <div class="moul" style="font-size:14.5px;margin-top:2px;">គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន</div>
            </div>
        </div>
    `;

    area.innerHTML = pageChunks.map((chunk, pageIdx) => `
        <div class="geip-3y-a4-page ${pageIdx < pageChunks.length - 1 ? 'page-break' : ''}">
            ${chunk.isFirst ? page1HeaderHtml : ''}
            ${chunk.items.map(subDef => buildGeip3ySubjectTableHtml(subDef, baselineSrc, totalStu)).join('')}
            ${chunk.hasFooter ? footerHtml : ''}
        </div>
    `).join('');
}

// ==================== GEIP 1-YEAR & 3-MONTH PLAN (ផែនការបង្រៀន ១ឆ្នាំ និង៣ខែ ឬ ផែនការថ្នាក់រៀន - A4 LANDSCAPE) ====================
const GEIP_1Y3M_MONTHS = [
    { key: 'nov', scorePeriod: 'M1', label: 'ចុងខែ<br>វិច្ឆិកា', q: 1 },
    { key: 'dec', scorePeriod: 'M2', label: 'ចុងខែធ្នូ', q: 1 },
    { key: 'jan', scorePeriod: 'M3', label: 'ចុងខែ<br>មករា', q: 1 },
    { key: 'feb', scorePeriod: 'M4', label: 'ចុងខែ<br>កុម្ភៈ', q: 2 },
    { key: 'mar', scorePeriod: 'M5', label: 'ចុងខែ<br>មីនា', q: 2 },
    { key: 'apr', scorePeriod: 'M6', label: 'ចុងខែ<br>មេសា', q: 2 },
    { key: 'may', scorePeriod: 'M7', label: 'ចុងខែ<br>ឧសភា', q: 3 },
    { key: 'jun', scorePeriod: 'M8', label: 'ចុងខែ<br>មិថុនា', q: 3 },
    { key: 'jul', scorePeriod: 'M9', label: 'ចុងខែ<br>កក្កដា', q: 3 },
    { key: 'aug', scorePeriod: 'M10', label: 'ចុងខែ<br>សីហា', q: 4 },
    { key: 'sep', scorePeriod: null, label: 'ចុងខែ<br>កញ្ញា', q: 4 },
    { key: 'oct', scorePeriod: null, label: 'ចុងខែ<br>តុលា', q: 4 }
];

const DEFAULT_1Y3M_KHMER_PCTS = { A: 8, B: 15, C: 17, D: 30, E: 20, F: 10 };
const DEFAULT_1Y3M_OTHER_PCTS = { A: 2, B: 5, C: 10, D: 23, E: 50, F: 10 };

function getGeip1y3mSubjectData(subKey) {
    const store = ensureGeip3yPlanStore();
    if (!store.plan1y3m || typeof store.plan1y3m !== 'object') store.plan1y3m = {};
    const defPcts = (subKey === 'khmer') ? DEFAULT_1Y3M_KHMER_PCTS : DEFAULT_1Y3M_OTHER_PCTS;
    if (!store.plan1y3m[subKey]) {
        store.plan1y3m[subKey] = {
            q1: { ...defPcts },
            q2: { ...defPcts },
            q3: { ...defPcts },
            q4: { ...defPcts },
            months: {}
        };
    }
    const sd = store.plan1y3m[subKey];
    ['q1', 'q2', 'q3', 'q4'].forEach(qk => {
        if (!sd[qk]) sd[qk] = { ...defPcts };
        GEIP_3Y_GRADES.forEach(g => {
            if (sd[qk][g] === undefined || sd[qk][g] === null || sd[qk][g] === '') {
                sd[qk][g] = defPcts[g];
            }
        });
    });
    if (!sd.months || typeof sd.months !== 'object') sd.months = {};
    return sd;
}

function onGeip1y3mMonthInput(subKey, monthKey, grade, rawVal, inputEl) {
    const sd = getGeip1y3mSubjectData(subKey);
    if (!sd.months[monthKey]) sd.months[monthKey] = {};
    sd.months[monthKey][grade] = rawVal;

    const tbl = inputEl ? inputEl.closest('table') : null;
    if (!tbl) return;
    let sum = 0;
    GEIP_3Y_GRADES.forEach(g => {
        const inp = tbl.querySelector(`input[data-g1y-m="${monthKey}_${g}"]`);
        const v = inp ? String(inp.value || '').replace(/[^\d.-]/g, '') : '';
        if (v !== '' && !isNaN(Number(v))) sum += Number(v);
    });
    const totEl = tbl.querySelector(`td[data-g1y-mtot="${monthKey}"]`);
    if (totEl) totEl.textContent = `${Math.round(sum)}នាក់`;
}

function onGeip1y3mPctInput(subKey, qKey, grade, rawVal, totalStu, inputEl) {
    const sd = getGeip1y3mSubjectData(subKey);
    const num = (rawVal === '' || isNaN(Number(rawVal))) ? 0 : Math.max(0, Math.min(100, Number(rawVal)));
    sd[qKey][grade] = num;

    const tbl = inputEl ? inputEl.closest('table') : null;
    if (!tbl) return;

    // Update student count cell if this is Q2 or Q4
    if (qKey === 'q2' || qKey === 'q4') {
        const cntEl = tbl.querySelector(`td[data-g1y-qcnt="${qKey}_${grade}"]`);
        if (cntEl) cntEl.textContent = `${Math.round((num / 100) * totalStu)}នាក់`;
    }

    let pctSum = 0;
    GEIP_3Y_GRADES.forEach(g => { pctSum += Number(sd[qKey][g] || 0); });
    pctSum = Math.round(pctSum * 10) / 10;

    const totPctEl = tbl.querySelector(`td[data-g1y-qtotpct="${qKey}"]`);
    if (totPctEl) totPctEl.textContent = `${pctSum}%`;

    if (qKey === 'q2' || qKey === 'q4') {
        const totCntEl = tbl.querySelector(`td[data-g1y-qtotcnt="${qKey}"]`);
        if (totCntEl) totCntEl.textContent = `${Math.round((pctSum / 100) * totalStu)}នាក់`;
    }
}

function computeGeip1y3mMonthCounts(subDef, scorePeriod) {
    if (!scorePeriod || !subDef.matchedSubject) return null;
    const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    let hasAny = false;
    HR.students.forEach(st => {
        const val = HR.scoreMap[`${scorePeriod}_${st.id}_${subDef.matchedSubject.id}`];
        if (val !== undefined && val !== null) {
            hasAny = true;
            const g = getGeipSubjectMention(val, subDef.maxScore);
            if (counts[g] !== undefined) counts[g]++;
            else counts.F++;
        }
    });
    return hasAny ? counts : null;
}

function buildGeip1y3mSubjectTableHtml(subDef, baselineSrc, totalStu) {
    const sd = getGeip1y3mSubjectData(subDef.rowKey);
    const baseCounts = computeGeip3yBaselineCounts(subDef, baselineSrc);

    // Precompute month counts (from saved edits or auto-pulled from Tab 2 if scores exist)
    const monthDisplay = {};
    const monthTotals = {};
    GEIP_1Y3M_MONTHS.forEach(m => {
        const savedM = sd.months[m.key];
        const autoM = computeGeip1y3mMonthCounts(subDef, m.scorePeriod);
        monthDisplay[m.key] = {};
        let sum = 0;
        GEIP_3Y_GRADES.forEach(g => {
            if (savedM && savedM[g] !== undefined) {
                monthDisplay[m.key][g] = String(savedM[g]);
                const n = Number(String(savedM[g]).replace(/[^\d.-]/g, ''));
                if (!isNaN(n) && String(savedM[g]).trim() !== '') sum += n;
            } else if (autoM) {
                monthDisplay[m.key][g] = String(autoM[g]);
                sum += autoM[g];
            } else {
                monthDisplay[m.key][g] = '';
            }
        });
        monthTotals[m.key] = Math.round(sum);
    });

    const sumQ = (qk) => {
        let s = 0;
        GEIP_3Y_GRADES.forEach(g => { s += Number(sd[qk][g] || 0); });
        s = Math.round(s * 10) / 10;
        return { pct: s, cnt: Math.round((s / 100) * totalStu) };
    };
    const tq1 = sumQ('q1'), tq2 = sumQ('q2'), tq3 = sumQ('q3'), tq4 = sumQ('q4');

    const renderMonthInp = (mKey, g) => `
        <td><input type="text" class="geip-1y3m-inp" data-g1y-m="${mKey}_${g}" value="${esc(monthDisplay[mKey][g])}"
                   oninput="onGeip1y3mMonthInput('${esc(subDef.rowKey)}','${mKey}','${g}',this.value,this)"></td>`;

    const renderPctInp = (qKey, g) => `
        <td><span class="geip-1y3m-pct-wrap"><input type="text" class="geip-1y3m-pct-inp" value="${Number(sd[qKey][g] || 0)}"
                   oninput="onGeip1y3mPctInput('${esc(subDef.rowKey)}','${qKey}','${g}',this.value,${totalStu},this)"><span>%</span></span></td>`;

    const gradeRowsHtml = GEIP_3Y_GRADES.map(g => {
        const bCnt = baseCounts[g] || 0;
        const q2Cnt = Math.round((Number(sd.q2[g] || 0) / 100) * totalStu);
        const q4Cnt = Math.round((Number(sd.q4[g] || 0) / 100) * totalStu);
        return `
            <tr>
                <td style="font-weight:600;">${g}</td>
                <td>${bCnt}នាក់</td>
                ${renderMonthInp('nov', g)}
                ${renderMonthInp('dec', g)}
                ${renderMonthInp('jan', g)}
                ${renderPctInp('q1', g)}
                ${renderMonthInp('feb', g)}
                ${renderMonthInp('mar', g)}
                ${renderMonthInp('apr', g)}
                <td class="g1y-green" data-g1y-qcnt="q2_${g}">${q2Cnt}នាក់</td>
                ${renderPctInp('q2', g)}
                ${renderMonthInp('may', g)}
                ${renderMonthInp('jun', g)}
                ${renderMonthInp('jul', g)}
                ${renderPctInp('q3', g)}
                ${renderMonthInp('aug', g)}
                ${renderMonthInp('sep', g)}
                ${renderMonthInp('oct', g)}
                <td class="g1y-green" data-g1y-qcnt="q4_${g}">${q4Cnt}នាក់</td>
                ${renderPctInp('q4', g)}
            </tr>
        `;
    }).join('');

    return `
        <table class="geip-1y3m-table">
            <thead>
                <tr class="g1y-title-row">
                    <th colspan="20">មុខវិជ្ជា៖ ${esc(subDef.label)}</th>
                </tr>
                <tr>
                    <th style="width:4.5%;">និទ្ទេស</th>
                    <th style="width:5.5%;">ដើមឆ្នាំ</th>
                    <th style="width:4.6%;">ចុងខែ<br>វិច្ឆិកា</th>
                    <th style="width:4.6%;">ចុងខែធ្នូ</th>
                    <th style="width:4.6%;">ចុងខែ<br>មករា</th>
                    <th style="width:5.6%;">ចំនួននិង<br>ភាគរយ<br>ចុងឆ្នាំ</th>
                    <th style="width:4.6%;">ចុងខែ<br>កុម្ភៈ</th>
                    <th style="width:4.6%;">ចុងខែ<br>មីនា</th>
                    <th style="width:4.6%;">ចុងខែ<br>មេសា</th>
                    <th class="g1y-green-h" style="width:5.2%;">ចំនួន<br>សិស្ស</th>
                    <th style="width:5.6%;">ចំនួននិង<br>ភាគរយ<br>ចុងឆ្នាំ</th>
                    <th style="width:4.6%;">ចុងខែ<br>ឧសភា</th>
                    <th style="width:4.6%;">ចុងខែ<br>មិថុនា</th>
                    <th style="width:4.6%;">ចុងខែ<br>កក្កដា</th>
                    <th style="width:5.6%;">ចំនួននិង<br>ភាគរយ<br>ចុងឆ្នាំ</th>
                    <th style="width:4.6%;">ចុងខែ<br>សីហា</th>
                    <th style="width:4.6%;">ចុងខែ<br>កញ្ញា</th>
                    <th style="width:4.6%;">ចុងខែ<br>តុលា</th>
                    <th class="g1y-green-h" style="width:5.2%;">ចំនួន<br>សិស្ស</th>
                    <th style="width:5.6%;">ចំនួននិង<br>ភាគរយ<br>ចុងឆ្នាំ</th>
                </tr>
            </thead>
            <tbody>
                ${gradeRowsHtml}
                <tr class="g1y-total-row">
                    <td>សរុប</td>
                    <td>${totalStu}នាក់</td>
                    <td data-g1y-mtot="nov">${monthTotals.nov}នាក់</td>
                    <td data-g1y-mtot="dec">${monthTotals.dec}នាក់</td>
                    <td data-g1y-mtot="jan">${monthTotals.jan}នាក់</td>
                    <td data-g1y-qtotpct="q1">${tq1.pct}%</td>
                    <td data-g1y-mtot="feb">${monthTotals.feb}នាក់</td>
                    <td data-g1y-mtot="mar">${monthTotals.mar}នាក់</td>
                    <td data-g1y-mtot="apr">${monthTotals.apr}នាក់</td>
                    <td class="g1y-green" data-g1y-qtotcnt="q2">${tq2.cnt}នាក់</td>
                    <td data-g1y-qtotpct="q2">${tq2.pct}%</td>
                    <td data-g1y-mtot="may">${monthTotals.may}នាក់</td>
                    <td data-g1y-mtot="jun">${monthTotals.jun}នាក់</td>
                    <td data-g1y-mtot="jul">${monthTotals.jul}នាក់</td>
                    <td data-g1y-qtotpct="q3">${tq3.pct}%</td>
                    <td data-g1y-mtot="aug">${monthTotals.aug}នាក់</td>
                    <td data-g1y-mtot="sep">${monthTotals.sep}នាក់</td>
                    <td data-g1y-mtot="oct">${monthTotals.oct}នាក់</td>
                    <td class="g1y-green" data-g1y-qtotcnt="q4">${tq4.cnt}នាក់</td>
                    <td data-g1y-qtotpct="q4">${tq4.pct}%</td>
                </tr>
            </tbody>
        </table>
    `;
}

function renderGeip1Year3MonthPlanPages() {
    const area = document.getElementById('geipSubTabArea');
    const baselineSrc = (document.getElementById('geipPlanBaselineSource')?.value) || 'SEC';
    const subjectMode = (document.getElementById('geipPlanSubjectMode')?.value) || 'STD20';

    const store = ensureGeip3yPlanStore();
    const meta = store.meta || {};
    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const schoolWithGeip = /geip/i.test(rawSchool) ? rawSchool : `${rawSchool} (GEIP)`;
    const principalDefault = cfg.principal || HR.teacher.principalName || '';
    const teacherName = HR.teacher.fullName || '.........................';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');

    const principalVal = (meta.principalName !== undefined) ? meta.principalName : principalDefault;
    const principalPhoneVal = meta.principalPhone || '';
    const chairVal = meta.committeeChair || '';
    const chairPhoneVal = meta.committeePhone || '';
    const teacherPhoneVal = meta.teacherPhone || '';

    const totalStu = HR.students.length;
    const femaleStu = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length;

    const subjectsList = (subjectMode === 'CLASS' && HR.subjects && HR.subjects.length > 0)
        ? HR.subjects.map(sub => ({
            rowKey: `SUB_${sub.id}`,
            label: sub.subjectName,
            matchedSubject: sub,
            maxScore: Number(sub.maxScore || 50)
        }))
        : STANDARD_GEIP_3Y_SUBJECTS.map(std => {
            const matched = findMatchingSubject(std);
            return {
                rowKey: std.key,
                label: std.label,
                matchedSubject: matched,
                maxScore: matched ? Number(matched.maxScore || std.defaultMax) : std.defaultMax
            };
        });

    // Clean A4 Landscape pagination:
    // Page 1 = header + 1 table (Khmer), Middle pages = 2 intact tables each, Last page = 1 table + note + all 3 signatures (ZERO split tables, ZERO orphan Page 7!)
    const pageChunks = [];
    if (subjectsList.length <= 1) {
        pageChunks.push({ items: subjectsList.slice(0), isFirst: true, hasFooter: true });
    } else {
        pageChunks.push({ items: subjectsList.slice(0, 1), isFirst: true, hasFooter: false });
        let cursor = 1;
        while (cursor < subjectsList.length) {
            const rem = subjectsList.length - cursor;
            if (rem === 1) {
                pageChunks.push({ items: subjectsList.slice(cursor), isFirst: false, hasFooter: true });
                cursor = subjectsList.length;
            } else if (rem === 2) {
                // Keep 1 table + full footer on the final page cleanly
                pageChunks.push({ items: subjectsList.slice(cursor, cursor + 1), isFirst: false, hasFooter: false });
                cursor += 1;
            } else {
                pageChunks.push({ items: subjectsList.slice(cursor, cursor + 2), isFirst: false, hasFooter: false });
                cursor += 2;
            }
        }
    }

    const page1HeaderHtml = `
        <div>
            <div style="text-align:center;line-height:1.6;">
                <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                <div class="moul" style="font-size:14px;color:#1d4ed8;">ជាតិ &nbsp; សាសនា &nbsp; ព្រះមហាក្សត្រ</div>
            </div>
            <div style="text-align:left;margin-top:-42px;line-height:1.6;">
                <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                    ${getMoeysLogoHtml(44)}
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(schoolWithGeip)}</div>
                </div>
            </div>
            <div style="text-align:center;margin-top:2px;">
                <div class="moul" style="font-size:14px;color:#1d4ed8;">ផែនការបង្រៀន ១ឆ្នាំ និង៣ខែ ឬ ផែនការថ្នាក់រៀន</div>
            </div>

            <!-- METADATA BLOCK (SHARED WITH 3-YEAR PLAN) -->
            <div style="margin-top:6px;font-size:14px;color:#1d4ed8;line-height:1.75;">
                <div>ឈ្មោះសាលា៖ <span class="moul" style="margin-left:76px;font-size:14px;color:#1d4ed8;">${esc(rawSchool)}</span></div>
                <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;align-items:baseline;">
                    <div>ឈ្មោះនាយកសាលា៖ <input type="text" class="geip-3y-meta-inp" style="width:210px;margin-left:32px;" placeholder="..................................." value="${esc(principalVal)}" oninput="onGeip3yMetaInput('principalName', this.value)"></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:190px;margin-left:18px;" placeholder="................................." value="${esc(principalPhoneVal)}" oninput="onGeip3yMetaInput('principalPhone', this.value)"></div>
                </div>
                <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;align-items:baseline;">
                    <div>ឈ្មោះប្រធានគគថ៖ <input type="text" class="geip-3y-meta-inp" style="width:210px;margin-left:34px;" placeholder="..................................." value="${esc(chairVal)}" oninput="onGeip3yMetaInput('committeeChair', this.value)"></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:190px;margin-left:18px;" placeholder="................................." value="${esc(chairPhoneVal)}" oninput="onGeip3yMetaInput('committeePhone', this.value)"></div>
                </div>
                <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;align-items:baseline;">
                    <div>ឈ្មោះគ្រូទទួលបន្ទុកថ្នាក់៖ <span class="moul" style="margin-left:20px;font-size:14px;color:#1d4ed8;">${esc(teacherName)}</span></div>
                    <div>លេខទូរស័ព្ទ <input type="text" class="geip-3y-meta-inp" style="width:190px;margin-left:18px;" placeholder="................................." value="${esc(teacherPhoneVal)}" oninput="onGeip3yMetaInput('teacherPhone', this.value)"></div>
                </div>
                <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;align-items:baseline;">
                    <div style="display:flex;gap:34px;flex-wrap:wrap;">
                        <span>ថ្នាក់ទី៖ <strong style="margin-left:10px;">${esc(HR.className)}</strong></span>
                        <span>សិស្សសរុប <strong style="margin-left:12px;">${totalStu}នាក់</strong></span>
                        <span>ស្រី <strong style="margin-left:10px;">${femaleStu}នាក់</strong></span>
                    </div>
                    <div>ឆ្នាំសិក្សា <strong>${esc(academicYearDisplay)}</strong></div>
                </div>
            </div>
        </div>
    `;

    const footerHtml = `
        <div style="color:#000000;font-size:14px;line-height:1.6;">
            <div style="font-size:13.5px;margin-bottom:8px;">សម្គាល់៖ ចំនួននឹង%ចុងឆ្នាំ គឺប្រែប្រួលតាមទិន្នន័យមូលដ្ឋាន ឬតេស្ដដើមឆ្នាំ</div>
            <div style="display:grid;grid-template-columns:38% 44%;justify-content:space-between;align-items:start;row-gap:2px;padding:0 54px;">
                <div></div>
                <div style="text-align:center;">
                    <div>${esc(lunarDate)}</div>
                    <div>${esc(solarDate)}</div>
                </div>
                <div style="text-align:center;">
                    <div>បានឃើញ និងឯកភាព</div>
                    <div class="moul" style="font-size:14px;margin-top:2px;">នាយកសាលា</div>
                    ${renderPrincipalStampAndSigHtml({ height: 50, stampSize: 104, sigHeight: 46, sigMaxW: 145, width: 235, stampLeft: 10, stampTop: -24, sigMarginLeft: 48 })}
                </div>
                <div style="text-align:center;">
                    <div>រៀបចំដោយគ្រូបន្ទុកថ្នាក់</div>
                    ${renderTeacherSigHtml({ height: 46, sigHeight: 44, sigMaxW: 155 })}
                    <div class="moul" style="font-size:14.5px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                </div>
            </div>
            <div style="text-align:center;margin-top:6px;">
                <div>បានឃើញ និងអនុម័ត</div>
                <div class="moul" style="font-size:14px;margin-top:2px;">គណៈកម្មការគ្រប់គ្រងថ្នាក់រៀន</div>
            </div>
        </div>
    `;

    area.innerHTML = pageChunks.map((chunk, pageIdx) => `
        <div class="geip-1y3m-a4-page ${pageIdx < pageChunks.length - 1 ? 'page-break' : ''}">
            ${chunk.isFirst ? page1HeaderHtml : ''}
            ${chunk.items.map(subDef => buildGeip1y3mSubjectTableHtml(subDef, baselineSrc, totalStu)).join('')}
            ${chunk.hasFooter ? footerHtml : ''}
        </div>
    `).join('');
}

// ==================== GEIP 6-YEAR TEACHING PLAN (ផែនការបង្រៀន ៦ឆ្នាំ - A4 LANDSCAPE 1 PAGE) ====================
const DEFAULT_GEIP_6Y_PCTS = {
    y1: { A: 2,  B: 5,  C: 10, D: 10, E: 23, F: 50 },
    y2: { A: 4,  B: 6,  C: 14, D: 15, E: 25, F: 36 },
    y3: { A: 8,  B: 15, C: 17, D: 18, E: 24, F: 18 },
    y4: { A: 12, B: 20, C: 20, D: 20, E: 18, F: 10 },
    y5: { A: 16, B: 25, C: 25, D: 22, E: 7,  F: 5  },
    y6: { A: 20, B: 30, C: 30, D: 12, E: 8,  F: 0  }
};

function getGeip6yStartYear(academicYear) {
    const khMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const norm = String(academicYear || '២០២៦-២០២៧').replace(/[០-៩]/g, c => khMap[c] || c);
    const matches = norm.match(/\d{4}/g);
    if (matches && matches.length >= 2) return parseInt(matches[1], 10);
    if (matches && matches.length === 1) return parseInt(matches[0], 10) + 1;
    return 2026;
}

function getGeip6yPlanData() {
    const store = ensureGeip3yPlanStore();
    if (!store.plan6y || typeof store.plan6y !== 'object') {
        store.plan6y = {
            y1: { ...DEFAULT_GEIP_6Y_PCTS.y1 },
            y2: { ...DEFAULT_GEIP_6Y_PCTS.y2 },
            y3: { ...DEFAULT_GEIP_6Y_PCTS.y3 },
            y4: { ...DEFAULT_GEIP_6Y_PCTS.y4 },
            y5: { ...DEFAULT_GEIP_6Y_PCTS.y5 },
            y6: { ...DEFAULT_GEIP_6Y_PCTS.y6 },
            notes: { A: '', B: '', C: '', D: '', E: '', F: '' }
        };
    }
    const p6 = store.plan6y;
    ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'].forEach(yk => {
        if (!p6[yk]) p6[yk] = { ...DEFAULT_GEIP_6Y_PCTS[yk] };
        GEIP_3Y_GRADES.forEach(g => {
            if (p6[yk][g] === undefined || p6[yk][g] === null || p6[yk][g] === '') {
                p6[yk][g] = DEFAULT_GEIP_6Y_PCTS[yk][g];
            }
        });
    });
    if (!p6.notes) p6.notes = { A: '', B: '', C: '', D: '', E: '', F: '' };
    return p6;
}

function onGeip6yPctInput(yearKey, grade, rawVal, inputEl) {
    const p6 = getGeip6yPlanData();
    const num = (rawVal === '' || isNaN(Number(rawVal))) ? 0 : Math.max(0, Math.min(100, Number(rawVal)));
    p6[yearKey][grade] = num;

    const tbl = inputEl ? inputEl.closest('table') : null;
    if (!tbl) return;
    let sum = 0;
    GEIP_3Y_GRADES.forEach(g => { sum += Number(p6[yearKey][g] || 0); });
    sum = Math.round(sum * 10) / 10;
    const totEl = tbl.querySelector(`td[data-g6y-tot="${yearKey}"]`);
    if (totEl) totEl.textContent = `${sum}%`;
}

function onGeip6yNoteInput(grade, value) {
    const p6 = getGeip6yPlanData();
    p6.notes[grade] = value;
}

function renderGeip6YearPlanPage() {
    const area = document.getElementById('geipSubTabArea');
    const store = ensureGeip3yPlanStore();
    const meta = store.meta || {};
    const p6 = getGeip6yPlanData();

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const schoolWithGeip = /geip/i.test(rawSchool) ? rawSchool : `${rawSchool} (GEIP)`;
    const principalDefault = cfg.principal || HR.teacher.principalName || '';
    const principalVal = (meta.principalName !== undefined) ? meta.principalName : principalDefault;
    const teacherName = HR.teacher.fullName || '.........................';
    const teacherPhoneVal = meta.teacherPhone || '';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');

    const totalStu = HR.students.length;
    const femaleStu = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length;

    const startYr = getGeip6yStartYear(HR.academicYear);
    const yrs = [0, 1, 2, 3, 4, 5].map(offset => toKhmerNum(startYr + offset));
    const yKeys = ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'];
    const yLabels = ['ឆ្នាំទី១', 'ឆ្នាំទី២', 'ឆ្នាំទី៣', 'ឆ្នាំទី៤', 'ឆ្នាំទី៥', 'ឆ្នាំទី៦'];

    const totals = {};
    yKeys.forEach(yk => {
        let s = 0;
        GEIP_3Y_GRADES.forEach(g => { s += Number(p6[yk][g] || 0); });
        totals[yk] = Math.round(s * 10) / 10;
    });

    const gradeRowsHtml = GEIP_3Y_GRADES.map(g => `
        <tr>
            <td style="font-weight:500;">និទ្ទេស &nbsp; ${g}</td>
            ${yKeys.map(yk => `
                <td>
                    <span class="geip-6y-pct-wrap">
                        <input type="text" class="geip-6y-pct-inp" value="${Number(p6[yk][g] || 0)}"
                               oninput="onGeip6yPctInput('${yk}','${g}',this.value,this)"><span>%</span>
                    </span>
                </td>
            `).join('')}
            <td><input type="text" class="geip-6y-note-inp" value="${esc((p6.notes && p6.notes[g]) || '')}" oninput="onGeip6yNoteInput('${g}', this.value)"></td>
        </tr>
    `).join('');

    area.innerHTML = `
        <div class="geip-6y-a4-page">
            <!-- TOP HEADER & CLASS INFO -->
            <div>
                <div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;align-items:start;">
                    <div style="text-align:left;line-height:1.65;">
                        <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                            ${getMoeysLogoHtml(46)}
                            <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                            <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(schoolWithGeip)}</div>
                        </div>
                    </div>
                    <div style="text-align:center;line-height:1.7;">
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">ជាតិ &nbsp;&nbsp; សាសនា &nbsp;&nbsp; ព្រះមហាក្សត្រ</div>
                    </div>
                    <div></div>
                </div>

                <div style="text-align:center;margin-top:6px;line-height:1.75;">
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">ផែនការបង្រៀន ៦ឆ្នាំ</div>
                    <div class="moul" style="font-size:14px;color:#dc2626;margin-top:2px;">ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                </div>

                <!-- 2-ROW CLASS & TEACHER SUMMARY -->
                <div style="margin:8px auto 12px;max-width:78%;font-size:14px;color:#000000;line-height:1.85;">
                    <div style="display:grid;grid-template-columns:1.2fr 1.3fr 1fr;gap:12px;align-items:baseline;">
                        <div>ថ្នាក់ទី៖ <strong style="color:#dc2626;margin-left:24px;">${esc(HR.className)}</strong></div>
                        <div>សិស្សសរុប៖ <strong style="color:#dc2626;margin-left:18px;">${totalStu} នាក់</strong></div>
                        <div>ស្រី៖ <strong style="color:#dc2626;margin-left:24px;">${femaleStu} នាក់</strong></div>
                    </div>
                    <div style="display:grid;grid-template-columns:2.1fr 1.4fr;gap:12px;align-items:baseline;">
                        <div>ឈ្មោះគ្រូទទួលបន្ទុកថ្នាក់៖ <span class="moul" style="color:#1d4ed8;font-size:14px;margin-left:24px;">${esc(teacherName)}</span></div>
                        <div>លេខទូរស័ព្ទ៖ <input type="text" class="geip-3y-meta-inp" style="width:165px;margin-left:14px;font-size:14px !important;" placeholder="........................" value="${esc(teacherPhoneVal)}" oninput="onGeip3yMetaInput('teacherPhone', this.value)"></div>
                    </div>
                </div>

                <!-- 8-COLUMN 6-YEAR GEIP TABLE -->
                <table class="geip-6y-table">
                    <thead>
                        <tr class="g6y-banner">
                            <th colspan="8" class="moul">គម្រោង GEIP ${esc(yrs[0])} - ${esc(yrs[5])}</th>
                        </tr>
                        <tr>
                            <th rowspan="2" style="width:13%;color:#1d4ed8;">និទ្ទេស</th>
                            ${yLabels.map(lbl => `<th style="width:12%;">${lbl}</th>`).join('')}
                            <th style="width:15%;"></th>
                        </tr>
                        <tr>
                            ${yrs.map(yr => `<th>ចុងឆ្នាំ ${esc(yr)}</th>`).join('')}
                            <th>ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr class="g6y-total-row">
                            <td>Total</td>
                            ${yKeys.map(yk => `<td data-g6y-tot="${yk}">${totals[yk]}%</td>`).join('')}
                            <td></td>
                        </tr>
                        ${gradeRowsHtml}
                    </tbody>
                </table>
            </div>

            <!-- BOTTOM SIGNATURES -->
            <div style="display:grid;grid-template-columns:44% 48%;justify-content:space-between;align-items:start;row-gap:2px;margin-top:16px;padding:0 60px;color:#1d4ed8;font-size:15px;line-height:1.7;">
                <div></div>
                <div style="text-align:center;">
                    <div>${esc(lunarDate)}</div>
                    <div>${esc(solarDate)}</div>
                </div>
                <div style="text-align:center;">
                    <div>បានឃើញ និងឯកភាព</div>
                    <div class="moul" style="font-size:14.5px;margin-top:2px;">នាយកសាលា</div>
                    ${renderPrincipalStampAndSigHtml({ height: 60, stampSize: 112, sigHeight: 52, sigMaxW: 150, width: 245, stampLeft: 12, stampTop: -22, sigMarginLeft: 50 })}
                </div>
                <div style="text-align:center;">
                    <div>គ្រូទទួលបន្ទុកថ្នាក់</div>
                    ${renderTeacherSigHtml({ height: 56, sigHeight: 52, sigMaxW: 160 })}
                    <div class="moul" style="font-size:15.5px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                </div>
            </div>
        </div>
    `;
}

// ==================== GEIP ANNUAL PERFORMANCE AGREEMENT (កិច្ចព្រមព្រៀងលទ្ធផលការងារ - 5 PAGES A4 PORTRAIT) ====================
const GEIP_AGR_SUBJECTS = [
    { key: 'khmer', label: 'ភាសាខ្មែរ', baseLabel: 'តេស្ដដើមឆ្នាំ', defaultMax: 100, keys: ['ភាសាខ្មែរ', 'ខ្មែរ', 'khmer'] },
    { key: 'math', label: 'គណិត', baseLabel: 'ដើមឆ្នាំ', defaultMax: 100, keys: ['គណិតវិទ្យា', 'គណិត', 'math'] },
    { key: 'physics', label: 'រូប', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['រូបវិទ្យា', 'រូប', 'physics'] },
    { key: 'chemistry', label: 'គីមី', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['គីមីវិទ្យា', 'គីមី', 'chem'] },
    { key: 'biology', label: 'ជីវៈ', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['ជីវវិទ្យា', 'ជីវ', 'bio'] },
    { key: 'history', label: 'ប្រវត្តិ', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
    { key: 'geography', label: 'ភូមិ', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['ភូមិវិទ្យា', 'ភូមិ', 'geo'] },
    { key: 'earth', label: 'ផែនដី', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['ផែនដី', 'បរិស្ថាន', 'earth'] },
    { key: 'civics', label: 'សីលធម៌', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['សីល', 'ពលរដ្ឋ', 'civic', 'moral'] },
    { key: 'english', label: 'ភាសាបរទេស', baseLabel: 'ដើមឆ្នាំ', defaultMax: 50, keys: ['ភាសាអង់គ្លេស', 'អង់គ្លេស', 'ភាសាបរទេស', 'english'] }
];

function getGeipAgreementStore() {
    const store = ensureGeip3yPlanStore();
    if (!store.agreement || typeof store.agreement !== 'object') store.agreement = {};
    return store.agreement;
}

function onGeipAgrFieldInput(field, value) {
    const agr = getGeipAgreementStore();
    agr[field] = value;
}

function getAgreementYearsKh(academicYear) {
    const khMap = { '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4', '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9' };
    const norm = String(academicYear || '២០២៦-២០២៧').replace(/[០-៩]/g, c => khMap[c] || c);
    const matches = norm.match(/\d{4}/g);
    if (matches && matches.length >= 2) {
        return { y1: toKhmerNum(matches[0]), y2: toKhmerNum(matches[1]) };
    }
    return { y1: '២០២៦', y2: '២០២៧' };
}

function computeGeipAgreementEndCounts(subDef) {
    const counts = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    const total = HR.students.length;
    if (total === 0) return counts;

    HR.students.forEach(st => {
        let grade = '';
        if (subDef.matchedSubject) {
            const v1 = HR.scoreMap[`EXAM_S1_${st.id}_${subDef.matchedSubject.id}`];
            const v2 = HR.scoreMap[`EXAM_S2_${st.id}_${subDef.matchedSubject.id}`];
            if (v1 !== undefined && v2 !== undefined) grade = getGeipSubjectMention((v1 + v2) / 2, subDef.maxScore);
            else if (v2 !== undefined) grade = getGeipSubjectMention(v2, subDef.maxScore);
            else if (v1 !== undefined) grade = getGeipSubjectMention(v1, subDef.maxScore);
        }
        if (counts[grade] !== undefined) counts[grade]++;
        else counts.F++;
    });
    return counts;
}

function buildGeipAgrSubjectsTableHtml(subList, baselineSrc, totalStu, includeHeader) {
    const theadHtml = includeHeader ? `
        <thead>
            <tr>
                <th rowspan="2" style="width:12%;">មុខវិជ្ជា</th>
                ${GEIP_3Y_GRADES.map(g => `<th colspan="2" style="width:13.4%;">${g}</th>`).join('')}
                <th rowspan="2" style="width:7.6%;">ផ្សេងៗ</th>
            </tr>
            <tr>
                ${GEIP_3Y_GRADES.map(() => `<th style="width:6.8%;font-size:10.8px;">ចំនួន</th><th style="width:6.6%;font-size:10.8px;">ភាគរយ</th>`).join('')}
            </tr>
        </thead>
    ` : `
        <colgroup>
            <col style="width:12%;">
            ${GEIP_3Y_GRADES.map(() => `<col style="width:6.8%;"><col style="width:6.6%;">`).join('')}
            <col style="width:7.6%;">
        </colgroup>
    `;

    const bodyHtml = subList.map(subDef => {
        const baseCounts = computeGeip3yBaselineCounts(subDef, baselineSrc);
        const endCounts = computeGeipAgreementEndCounts(subDef);
        const p1 = getGeip1y3mSubjectData(subDef.rowKey);
        const planPcts = p1.q4 || ((subDef.rowKey === 'khmer') ? DEFAULT_1Y3M_KHMER_PCTS : DEFAULT_1Y3M_OTHER_PCTS);

        const renderCountRow = (rowLabel, countsObj) => `
            <tr>
                <td style="text-align:center;font-size:11px;">${esc(rowLabel)}</td>
                ${GEIP_3Y_GRADES.map(g => {
                    const cnt = countsObj[g] || 0;
                    const pct = totalStu > 0 ? Math.round((cnt / totalStu) * 100) : 0;
                    return `<td>${cnt}នាក់</td><td>${pct}%</td>`;
                }).join('')}
                <td>${totalStu}នាក់</td>
            </tr>
        `;

        const planRowHtml = `
            <tr>
                <td style="text-align:center;font-size:11px;">គ្រោងចុងឆ្នាំ</td>
                ${GEIP_3Y_GRADES.map(g => {
                    const pct = Number(planPcts[g] || 0);
                    const cnt = Math.round((pct / 100) * totalStu);
                    return `<td>${cnt}នាក់</td><td>${pct}%</td>`;
                }).join('')}
                <td>${totalStu}នាក់</td>
            </tr>
        `;

        return `
            <tr class="gagr-sub-row">
                <td colspan="14">${esc(subDef.label)}</td>
            </tr>
            ${renderCountRow(subDef.baseLabel || 'ដើមឆ្នាំ', baseCounts)}
            ${planRowHtml}
            ${renderCountRow('សម្រេចចុងឆ្នាំ', endCounts)}
        `;
    }).join('');

    return `<table class="geip-agr-table">${theadHtml}<tbody>${bodyHtml}</tbody></table>`;
}

function renderGeipAgreementPages() {
    const area = document.getElementById('geipSubTabArea');
    const baselineSrc = (document.getElementById('geipPlanBaselineSource')?.value) || 'SEC';
    const agr = getGeipAgreementStore();
    const store = ensureGeip3yPlanStore();
    const meta = store.meta || {};

    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const rawSchool = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const schoolWithGeip = /geip/i.test(rawSchool) ? rawSchool : `${rawSchool} (GEIP)`;
    const principalDefault = (meta.principalName !== undefined && meta.principalName !== '') ? meta.principalName : (cfg.principal || HR.teacher.principalName || '');
    const teacherName = HR.teacher.fullName || '.........................';
    const lunarDate = cfg.lunarDate || 'ថ្ងៃ............ ....កើត/រោច ខែ............ ឆ្នាំ............ ព.ស. ២៥៦៩';
    const solarDate = getDefaultSolarDate(cfg, rawSchool);
    const yrs = getAgreementYearsKh(HR.academicYear);

    const totalStu = HR.students.length;
    const femaleStu = HR.students.filter(s => s.gender === 'ស្រី' || s.gender === 'F').length;
    const provInfo = extractProvinceClean(ministry, HR.teacher.province);

    const fVal = (k, def = '') => (agr[k] !== undefined && agr[k] !== null) ? String(agr[k]) : def;

    const allSubjects = GEIP_AGR_SUBJECTS.map(std => {
        const matched = findMatchingSubject(std);
        return {
            rowKey: std.key,
            label: std.label,
            baseLabel: std.baseLabel,
            matchedSubject: matched,
            maxScore: matched ? Number(matched.maxScore || std.defaultMax) : std.defaultMax
        };
    });
    const page1Subs = allSubjects.slice(0, 6);
    const page2Subs = allSubjects.slice(6);

    const agrInp = (key, width, placeholder, defVal = '') =>
        `<input type="text" class="geip-agr-inp" style="width:${width};" placeholder="${esc(placeholder)}" value="${esc(fVal(key, defVal))}" oninput="onGeipAgrFieldInput('${key}', this.value)">`;
    const agrCell = (key, defVal = '') =>
        `<input type="text" class="geip-agr-cell-inp" value="${esc(fVal(key, defVal))}" oninput="onGeipAgrFieldInput('${key}', this.value)">`;
    const agrTa = (key, defVal = '') =>
        `<textarea class="geip-agr-ta" oninput="onGeipAgrFieldInput('${key}', this.value)">${esc(fVal(key, defVal))}</textarea>`;

    // PAGE 1: Header + Metadata + Standard 1 + First 6 Subjects
    const page1Html = `
        <div class="geip-agr-a4-page page-break">
            <div>
                <div style="text-align:center;line-height:1.55;">
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">ជាតិ &nbsp; សាសនា &nbsp; ព្រះមហាក្សត្រ</div>
                </div>
                <div style="text-align:left;margin-top:-38px;line-height:1.55;">
                    <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                        ${getMoeysLogoHtml(42)}
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(ministry)}</div>
                        <div class="moul" style="font-size:14px;color:#1d4ed8;">${esc(schoolWithGeip)}</div>
                    </div>
                </div>
                <div style="text-align:center;margin-top:2px;line-height:1.6;">
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">កិច្ចព្រមព្រៀងលទ្ធផលការងារ និងការអភិវឌ្ឍវិជ្ជាជីវៈប្រចាំឆ្នាំ</div>
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">របស់គ្រូទទួលបន្ទុកកម្រិតថ្នាក់</div>
                    <div class="moul" style="font-size:14px;color:#1d4ed8;">ពីខែវិច្ឆិកា ឆ្នាំ${esc(yrs.y1)} ដល់ ខែសីហា ឆ្នាំ${esc(yrs.y2)}</div>
                </div>

                <!-- METADATA LINES -->
                <div style="margin-top:6px;font-size:14px;line-height:1.72;color:#000000;">
                    <div>
                        សាលា <strong>${esc(rawSchool)}</strong>
                        នៅភូមិ ${agrInp('village', '92px', '................')}
                        ឃុំ ${agrInp('commune', '92px', '................')}
                        ស្រុក ${agrInp('district', '86px', '................')}
                        ${esc(provInfo.label)} <strong>${esc(provInfo.name)}</strong>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:baseline;">
                        <span>ឈ្មោះគ្រូទទួលបន្ទុក៖ <span class="moul" style="font-size:13px;margin-left:8px;">${esc(teacherName)}</span></span>
                        <span>ទទួលបន្ទុកថ្នាក់ទី៖ <strong>${esc(HR.className)}</strong></span>
                        <span>សិស្សសរុប <strong>${totalStu}នាក់</strong></span>
                        <span>ស្រី <strong>${femaleStu}នាក់</strong></span>
                    </div>
                    <div>ឋានៈមន្រ្តីរាជការ៖ ${agrInp('civilRank', '180px', '...........................')}</div>
                    <div>ឋានៈវិជ្ជាជីវៈ៖ ${agrInp('profRank', '180px', '...........................')}</div>
                    <div style="font-weight:600;">កិច្ចព្រមព្រៀងលទ្ធផលការងារ និងការអភិវឌ្ឍវិជ្ជាជីវៈប្រចាំឆ្នាំជាមួយ៖</div>
                    <div>
                        នាយករងបច្ចេកទេស/នាយកសាលា &nbsp; ឈ្មោះ ${agrInp('partnerPrincipal', '175px', '..................................', principalDefault)} &nbsp; ភេទ ${agrInp('partnerPrincipalGender', '65px', '............')}
                    </div>
                    <div>ថ្ងៃខែឆ្នាំឯកភាព៖ ${agrInp('agreeDate', '260px', '............................................................')}</div>
                    <div>
                        គណៈកម្មការគ្រប់គ្រងសាលារៀន &nbsp; ឈ្មោះ ${agrInp('partnerCommittee', '175px', '..................................', meta.committeeChair || '')} &nbsp; ភេទ ${agrInp('partnerCommitteeGender', '65px', '............')}
                    </div>
                    <div style="font-weight:700;margin-top:2px;">ស្តង់ដាទី១៖ លទ្ធផលសិក្សារបស់សិស្ស</div>
                    <div>លទ្ធផលរំពឹងទុកទី១៖ លទ្ធផលសិក្សារបស់សិស្សកើនឡើង</div>
                </div>
            </div>

            ${buildGeipAgrSubjectsTableHtml(page1Subs, baselineSrc, totalStu, true)}
        </div>
    `;

    // PAGE 2: Remaining 4 Subjects + Standard 1 Activity Box + Standard 1 Timeline
    const page2Html = `
        <div class="geip-agr-a4-page page-break">
            ${buildGeipAgrSubjectsTableHtml(page2Subs, baselineSrc, totalStu, false)}

            <div class="geip-agr-box" style="margin-top:4px;">
                <div style="font-weight:700;">សកម្មភាព៖</div>
                <div style="font-weight:600;">សិស្សមានកាលវិភាគរៀន និងជួយកិច្ចការផ្ទះពេញ១ថ្ងៃ</div>
                <div>១. ជួយសិស្សម្នាក់ៗក្នុងថ្នាក់ធ្វើកាលវិភាគរៀន និងជួយកិច្ចការផ្ទះពេញ១ថ្ងៃប្រចាំសប្តាហ៍ ដើម្បីធានាសម្រេចបានលទ្ធផលសិក្សាតាមការគ្រោងទុក</div>
                <div>២. គ្រូទទួលបន្ទុកថ្នាក់មានបញ្ជីឈ្មោះសិស្ស បានធ្វើកាលវិភាគរៀន និងជួយកិច្ចការផ្ទះពេញ១ថ្ងៃប្រចាំសប្តាហ៍ ដោយបានពិនិត្យឡើងវិញប្រចាំខែ</div>
            </div>

            <div>
                <div style="font-weight:700;font-size:13px;margin-bottom:4px;">តារាងពេលវេលាសម្រេចសកម្មភាព</div>
                <table class="geip-agr-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:55%;">សកម្មភាព</th>
                            <th style="width:15%;">ពីខែ</th>
                            <th style="width:14%;">ដល់ខែ</th>
                            <th style="width:9%;">ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>1</td>
                            <td class="gagr-left">ប្រជុំជាមួយគ្រូបន្ទុកថ្នាក់ ពិភាក្សាអំពីគំរូកាលវិភាគសិស្ស និងដំណើរការជួយសិស្សធ្វើកាលវិភាគ និងពិនិត្យឡើងវិញប្រចាំខែ</td>
                            <td>${agrCell('s1_t1_from', `ពីខែវិច្ឆិកា ឆ្នាំ${yrs.y1}`)}</td>
                            <td>${agrCell('s1_t1_to', `ខែសីហា ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s1_t1_note', '')}</td>
                        </tr>
                        <tr>
                            <td>2</td>
                            <td class="gagr-left">ពិនិត្យភ័ស្តុតាង<br>(ក)ដោយឱ្យសិស្សបង្ហាញកាលវិភាគរៀន និងជួយកិច្ចការក្នុងគ្រួសារ<br>(ខ)ពិនិត្យបញ្ជីឈ្មោះសិស្ស ដែលគ្រូបន្ទុកថ្នាក់បានឱ្យសិស្សពិនិត្យឡើងវិញតាមខែនីមួយៗ</td>
                            <td>${agrCell('s1_t2_from', `ពីខែធ្នូ ឆ្នាំ${yrs.y1}`)}</td>
                            <td>${agrCell('s1_t2_to', `ខែសីហា ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s1_t2_note', '')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // PAGE 3: Standard 2 Complete (Heading + Plan/Achieve Table + Activity Box + Timeline)
    const page3Html = `
        <div class="geip-agr-a4-page page-break">
            <div style="font-size:13px;line-height:1.65;">
                <div style="font-weight:700;">ស្តង់ដាទី២៖ ដំណើរការបង្រៀន និងរៀន</div>
                <div>លទ្ធផលរំពឹងទុកទី២៖ ប្រសិទ្ធភាពគ្រប់គ្រងលទ្ធផលបង្រៀនមានការប្រែប្រួល</div>
            </div>

            <table class="geip-agr-table">
                <thead>
                    <tr>
                        <th style="width:9%;"></th>
                        <th colspan="3" style="width:62%;">តេស្តស្តង់ដាម៉ត់ចត់</th>
                        <th style="width:21%;">ផែនការរៀនសូត្រឆ្នាំ<br>របស់សិស្ស</th>
                        <th style="width:8%;">ផ្សេងៗ</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="font-weight:700;">គ្រោង</td>
                        <td class="gagr-left">មានបញ្ជីនិទ្ទេសលទ្ធផលតេស្តស្តង់ដា (ABCDE និងF) និង (កម្រិតABC និងDEF) សិស្សម្នាក់ៗ តាមថ្នាក់</td>
                        <td class="gagr-left">មានតារាងកត់ត្រាលទ្ធផលសិក្សាសិស្សរៀនយឺត (សមត្ថភាព E និងF) ប្រៀបធៀបរវាងតេស្តដើមឆ្នាំ ជាមួយតេស្តតាមកាល រហូតចុងឆ្នាំ</td>
                        <td class="gagr-left">មានកត់ត្រាឈ្មោះសិស្ស និងអ្នកអាណាព្យាបាលសិស្សរៀនយឺត ដែលគ្រូបានពិគ្រោះជាមួយតាមខែនីមួយៗ</td>
                        <td class="gagr-left">មានផែនការរៀនសូត្រឆ្នាំ ដែលអាណាព្យាបាលសិស្សចុះហត្ថលេខា ឬស្នាមមេដៃដឹងឮ និងគាំទ្រ</td>
                        <td>${agrCell('s2_plan_note', '')}</td>
                    </tr>
                    <tr>
                        <td style="font-weight:700;">សម្រេច</td>
                        <td>${agrTa('s2_ach_1')}</td>
                        <td>${agrTa('s2_ach_2')}</td>
                        <td>${agrTa('s2_ach_3')}</td>
                        <td>${agrTa('s2_ach_4')}</td>
                        <td>${agrCell('s2_ach_note', '')}</td>
                    </tr>
                </tbody>
            </table>

            <div class="geip-agr-box">
                <div style="font-weight:700;">សកម្មភាព៖</div>
                <div style="font-weight:700;">តេស្តស្តង់ដាម៉ត់ចត់</div>
                <div>១. ជួយគ្រូបន្ទុកថ្នាក់ និងមុខវិជ្ជាអំពីការធ្វើបច្ចុប្បន្នភាព៖ បញ្ជីនិទ្ទេសលទ្ធផលតេស្តស្តង់ដា (ABCDE និងF) និង (កម្រិតABC និងDEF) សិស្សម្នាក់ៗ តាមថ្នាក់</div>
                <div>២. ជួយគ្រូបន្ទុកថ្នាក់ និងមុខវិជ្ជាអំពីការធ្វើបច្ចុប្បន្នភាព៖ តារាងកត់ត្រាលទ្ធផលសិក្សាសិស្សរៀនយឺត (សមត្ថភាព E និងF) ប្រៀបធៀបរវាងតេស្តដើមឆ្នាំ ជាមួយតេស្តតាមកាល រហូតចុងឆ្នាំ</div>
                <div>៣. ជួយគ្រូបន្ទុកថ្នាក់ និងមុខវិជ្ជាអំពីការធ្វើបច្ចុប្បន្នភាព៖ តារាងកត់ត្រាឈ្មោះសិស្ស និងអ្នកអាណាព្យាបាលសិស្សរៀនយឺត ដែលគ្រូបានពិគ្រោះជាមួយតាមខែនីមួយៗ</div>
                <div style="font-weight:700;margin-top:6px;">ផែនការរៀនសូត្រឆ្នាំរបស់សិស្ស</div>
            </div>

            <div>
                <div style="font-weight:700;font-size:13px;margin-bottom:4px;">តារាងពេលវេលាសម្រេចសកម្មភាព</div>
                <table class="geip-agr-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:55%;">សកម្មភាព</th>
                            <th style="width:15%;">ពីខែ</th>
                            <th style="width:14%;">ដល់ខែ</th>
                            <th style="width:9%;">ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>១</td>
                            <td class="gagr-left">ប្រជុំជាមួយគ្រូបន្ទុកថ្នាក់ និងគ្រូមុខវិជ្ជាទាំងអស់ ក្នុងកម្រិតថ្នាក់ជាមួយគ្នា អំពី៖<br>(ក) គោលបំណង និងខ្លឹមសាររបស់បញ្ជី និងតារាងទាំង៤ ខាងលើ<br>(ខ) ការប្រើប្រាស់បញ្ជី និងតារាងទាំង៤ខាងលើ</td>
                            <td>${agrCell('s2_t1_from', `ពីខែវិច្ឆិកា ឆ្នាំ${yrs.y1}`)}</td>
                            <td>${agrCell('s2_t1_to', `ខែសីហា ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s2_t1_note', '')}</td>
                        </tr>
                        <tr>
                            <td>២</td>
                            <td class="gagr-left">ប្រជុំប្រចាំខែ ឱ្យគ្រូម្នាក់ៗបង្ហាញពីការកត់ត្រា និងប្រើប្រាស់បញ្ជី និងតារាងទាំង៤ខាងលើ និងពិគ្រោះគ្នាបន្ថែមដើម្បីអនុវត្តកិច្ចការឱ្យមានប្រសិទ្ធភាពខ្ពស់<br>(ក) ដោយឱ្យសិស្សបង្ហាញកាលវិភាគរៀន និងជួយកិច្ចការក្នុងគ្រួសារ<br>(ខ) ពិនិត្យបញ្ជីឈ្មោះសិស្ស ដែលគ្រូបន្ទុកថ្នាក់បានឱ្យសិស្សពិនិត្យឡើងវិញតាមខែនីមួយៗ</td>
                            <td>${agrCell('s2_t2_from', `ពីខែធ្នូ ឆ្នាំ${yrs.y1}`)}</td>
                            <td>${agrCell('s2_t2_to', `ខែសីហា ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s2_t2_note', '')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // PAGE 4: Expected Result 3 Complete (Heading + Plan/Achieve Table + Activity Box + Timeline)
    const page4Html = `
        <div class="geip-agr-a4-page page-break">
            <div style="font-size:13px;font-weight:700;">លទ្ធផលរំពឹងទុកទី៣៖ ប្រសិទ្ធភាពគ្រប់គ្រងទិន្នន័យរដ្ឋបាលថ្នាក់រៀន</div>

            <table class="geip-agr-table">
                <thead>
                    <tr>
                        <th style="width:8%;"></th>
                        <th colspan="2" style="width:39%;">ការគ្រប់គ្រងទិន្នន័យរដ្ឋបាលថ្នាក់រៀន របស់ក្រុមប្រឹក្សាសិស្សថ្នាក់រៀន</th>
                        <th colspan="3" style="width:45%;">ការគ្រប់គ្រងទិន្នន័យរដ្ឋបាលសាលារៀន របស់ក្រុមប្រឹក្សាសិស្សសាលារៀន</th>
                        <th style="width:8%;">ផ្សេងៗ</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="font-weight:700;">គ្រោង</td>
                        <td class="gagr-left" style="width:24%;">សិស្សចាប់ឆ្នោតសម្រាប់ចងក្រងជាក្រុមតូចៗចំនួន (១៥បូក៥) ដើម្បី កត់ត្រាទិន្នន័យរដ្ឋបាលថ្នាក់រៀនជាប្រចាំ ផ្តល់ឱ្យក្រុមប្រឹក្សាសិស្សសាលារៀន រៀងរាល់ចុងខែ</td>
                        <td class="gagr-left" style="width:15%;">បោះឆ្នោតជ្រើសរើសក្រុមប្រឹក្សាសិស្សថ្នាក់រៀន</td>
                        <td class="gagr-left" style="width:14%;">បោះឆ្នោតជ្រើសរើសក្រុមប្រឹក្សាសិស្សសាលារៀន</td>
                        <td class="gagr-left" style="width:16%;">ក្រុមប្រឹក្សាសិស្សសាលារៀនប្រមូលទិន្នន័យគ្រប់គ្រងរដ្ឋបាលថ្នាក់រៀន ពីក្រុមប្រឹក្សាសិស្សថ្នាក់រៀននៅចុងខែ សម្រាប់សរុបបានទិន្នន័យគ្រប់គ្រងរដ្ឋបាលសាលារៀន</td>
                        <td class="gagr-left" style="width:15%;">ក្រុមប្រឹក្សាសិស្សសាលារៀនផ្តល់ទិន្នន័យគ្រប់គ្រងរដ្ឋបាលសាលារៀន ជូននាយករងរដ្ឋបាល ឬគ្រូដឹកនាំក្រុមប្រឹក្សាសិស្សសាលារៀន</td>
                        <td>${agrCell('s3_plan_note', '')}</td>
                    </tr>
                    <tr>
                        <td style="font-weight:700;">សម្រេច</td>
                        <td>${agrTa('s3_ach_1')}</td>
                        <td>${agrTa('s3_ach_2')}</td>
                        <td>${agrTa('s3_ach_3')}</td>
                        <td>${agrTa('s3_ach_4')}</td>
                        <td>${agrTa('s3_ach_5')}</td>
                        <td>${agrCell('s3_ach_note', '')}</td>
                    </tr>
                </tbody>
            </table>

            <div class="geip-agr-box">
                <div style="font-weight:700;">សកម្មភាព៖</div>
                <div style="font-weight:700;">ការគ្រប់គ្រងទិន្នន័យរដ្ឋបាលថ្នាក់រៀន របស់ក្រុមប្រឹក្សាសិស្សថ្នាក់រៀន</div>
                <div>១. ជួយគ្រូបន្ទុកថ្នាក់ឱ្យសិស្សចាប់ឆ្នោតចងក្រងក្រុមតូចៗចំនួន (១៥បូក៥) ដើម្បីទទួលបន្ទុកកត់ត្រាទិន្នន័យគ្រប់គ្រងរដ្ឋបាលថ្នាក់រៀនជាប្រចាំ សម្រាប់សរុបប្រចាំខែផ្ញើជូន គ្រូបន្ទុកថ្នាក់ គគថ និងក្រុមប្រឹក្សាសិស្សសាលារៀន</div>
                <div>២. ជួយគ្រូបន្ទុកថ្នាក់បោះឆ្នោតជ្រើសរើស ក្រុមប្រឹក្សាសិស្សថ្នាក់រៀន ផ្តោតជួយសិស្សរៀនយឺត និងសិស្សមកពីគ្រួសារជួបការលំបាក</div>
                <div style="font-weight:700;margin-top:4px;">ការគ្រប់គ្រងទិន្នន័យរដ្ឋបាលសាលារៀន របស់ក្រុមប្រឹក្សាសិស្សសាលារៀន</div>
                <div>៣. ចូលរួមជាមួយនាយករងរដ្ឋបាល បោះឆ្នោតជ្រើសរើសក្រុមប្រឹក្សាសិស្សសាលារៀន ផ្តោតជួយសិស្សមកពីគ្រួសារជួបការលំបាក</div>
                <div>៤. ចូលរួមជាមួយនាយករងរដ្ឋបាល ជួយក្រុមប្រឹក្សាសិស្សសាលារៀនប្រមូលទិន្នន័យរដ្ឋបាលពីថ្នាក់រៀននៅចុងខែ ដើម្បីសរុបទិន្នន័យរដ្ឋបាលគ្រប់គ្រងកម្រិតសាលារៀន</div>
                <div>៥. ចូលរួមជាមួយនាយករងរដ្ឋបាល ជួយក្រុមប្រឹក្សាសិស្សសាលារៀនរាយការណ៍ទិន្នន័យគ្រប់គ្រងរដ្ឋបាលសាលារៀន ទៅនាយកសាលាសម្រាប់ប្រើពេលប្រជុំពិនិត្យតាមដានប្រចាំខែ និងត្រីមាស</div>
                <div style="padding-left:22px;">(ក) ដើម្បីអន្តរាគមន៍ជួយដល់សិស្សរៀនយឺត (ដែលត្រូវការជួយជាបន្ទាន់ក្នុងខែ)</div>
                <div style="padding-left:22px;">(ខ) ដើម្បីអន្តរាគមន៍ជួយសិស្សមកពីគ្រួសារជួបការលំបាក (ដែលត្រូវការជួយជាបន្ទាន់ក្នុងខែ)</div>
                <div style="padding-left:22px;">(គ) ដើម្បីអន្តរាគមន៍ជួយដល់គ្រូជួបការលំបាក (ដែលត្រូវការជួយជាបន្ទាន់ក្នុងខែ)</div>
            </div>

            <div>
                <div style="font-weight:700;font-size:13px;margin-bottom:4px;">តារាងពេលវេលាសម្រេចសកម្មភាព</div>
                <table class="geip-agr-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:55%;">សកម្មភាព</th>
                            <th style="width:15%;">ពីខែ</th>
                            <th style="width:14%;">ដល់ខែ</th>
                            <th style="width:9%;">ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>១</td>
                            <td class="gagr-left">ប្រជុំជាមួយគ្រូបន្ទុកថ្នាក់ និងគ្រូមុខវិជ្ជាទាំងអស់ ក្នុងកម្រិតថ្នាក់ អំពីគោលបំណង សារៈប្រយោជន៍ និងសកម្មភាពសំខាន់ៗ របស់គ្រូបន្ទុកថ្នាក់ ក្នុងការជួយសិស្សឱ្យមានភាពម្ចាស់ការ ក្នុងការគ្រប់គ្រងទិន្នន័យរដ្ឋបាលថ្នាក់រៀន និងចូលរួមដោះស្រាយបញ្ហាបានទាន់ពេល</td>
                            <td>${agrCell('s3_t1_from', 'លើកទី១ នៅដើមឆ្នាំសិក្សា')}</td>
                            <td>${agrCell('s3_t1_to', 'លើកទី២ នៅពាក់កណ្តាលឆ្នាំសិក្សា')}</td>
                            <td>${agrCell('s3_t1_note', '')}</td>
                        </tr>
                        <tr>
                            <td>២</td>
                            <td class="gagr-left">ពិនិត្យលទ្ធផលតាមថ្នាក់រៀនដោយធ្វើសកម្មភាព៖<br>(ក) សំភាសន៍សិស្ស<br>(ខ) សង្កេតសកម្មភាពសិស្ស<br>(គ) ពិគ្រោះជាមួយគ្រូ និងផ្ទៀងផ្ទាត់ជាមួយភ័ស្តុតាង</td>
                            <td>${agrCell('s3_t2_from', `ពីខែកុម្ភៈ ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s3_t2_to', `ខែសីហា ឆ្នាំ${yrs.y2}`)}</td>
                            <td>${agrCell('s3_t2_note', '')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    // PAGE 5: Professional Development Objectives + 3-Party Official Signatures
    const page5Html = `
        <div class="geip-agr-a4-page">
            <div style="display:flex;flex-direction:column;gap:10px;">
                <div style="font-size:13.5px;font-weight:700;">វត្ថុបំណងអភិវឌ្ឍវិជ្ជាជីវៈគ្រូបង្រៀន / គណៈគ្រប់គ្រង</div>

                <div style="font-size:12.5px;line-height:1.65;">
                    <div style="font-weight:700;">លទ្ធផលរំពឹងទុកទី១៖ បរិញ្ញាបត្រ បង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន</div>
                    <div style="font-weight:600;">សកម្មភាព៖</div>
                    <div style="padding-left:18px;">១ &nbsp; ចូលរៀនកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន ឬរៀនជាអ្នកស្ម័គ្រចិត្ត (បរិញ្ញាបត្រ)</div>
                    <div style="padding-left:18px;">២ &nbsp; ពិគ្រោះយោបល់ជាមួយ អ្នករៀនក្នុងកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន សម្រាប់យកមកអនុវត្តសាកល្បងជាក់ស្តែងនៅតាមថ្នាក់រៀន</div>
                    <div style="padding-left:18px;">៣ &nbsp; ដឹកនាំប្រជុំបច្ចេកទេសប្រចាំខែ ជាមួយគ្រូមុខវិជ្ជា និងគ្រូបន្ទុកថ្នាក់ទាំងអស់ ក្នុងកម្រិតថ្នាក់ អំពីការអនុវត្ត «វិធីសាស្រ្តបង្រៀនថ្មី» ដើម្បីកែលម្អរបៀបធ្វើកិច្ចការឱ្យកាន់តែប្រសើរឡើង</div>
                </div>

                <table class="geip-agr-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:55%;">សកម្មភាព</th>
                            <th style="width:15%;">ពីខែ</th>
                            <th style="width:14%;">ដល់ខែ</th>
                            <th style="width:9%;">ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>១</td>
                            <td class="gagr-left">ចូលរៀនកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន</td>
                            <td>${agrCell('pd1_t1_from', '')}</td>
                            <td>${agrCell('pd1_t1_to', '')}</td>
                            <td>${agrCell('pd1_t1_note', '')}</td>
                        </tr>
                        <tr>
                            <td>២</td>
                            <td class="gagr-left">អនុវត្តវិធីសាស្រ្តបង្រៀនថ្មី ធានាថ្នាក់រៀនជាប់ពិន្ទុស្តង់ដាទី២</td>
                            <td>${agrCell('pd1_t2_from', '')}</td>
                            <td>${agrCell('pd1_t2_to', '')}</td>
                            <td>${agrCell('pd1_t2_note', '')}</td>
                        </tr>
                    </tbody>
                </table>

                <div style="font-size:12.5px;line-height:1.65;margin-top:4px;">
                    <div style="font-weight:700;">លទ្ធផលរំពឹងទុកទី២៖ បរិញ្ញាបត្រជាន់ខ្ពស់ បង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន</div>
                    <div style="font-weight:600;">សកម្មភាព៖</div>
                    <div style="padding-left:18px;">១ &nbsp; ចូលរៀនកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន ឬរៀនជាអ្នកស្ម័គ្រចិត្ត (បរិញ្ញាបត្រជាន់ខ្ពស់)</div>
                    <div style="padding-left:18px;">២ &nbsp; ពិគ្រោះយោបល់ជាមួយ អ្នករៀនក្នុងកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន សម្រាប់យកមកអនុវត្តសាកល្បងជាក់ស្តែងនៅតាមថ្នាក់រៀន</div>
                    <div style="padding-left:18px;">៣ &nbsp; ដឹកនាំប្រជុំបច្ចេកទេសប្រចាំខែ ជាមួយគ្រូមុខវិជ្ជា និងគ្រូបន្ទុកថ្នាក់ទាំងអស់ ក្នុងកម្រិតថ្នាក់ អំពីការអនុវត្ត «វិធីសាស្រ្តបង្រៀនថ្មី» ដើម្បីកែលម្អរបៀបធ្វើកិច្ចការឱ្យកាន់តែប្រសើរឡើង</div>
                </div>

                <table class="geip-agr-table">
                    <thead>
                        <tr>
                            <th style="width:7%;">ល.រ</th>
                            <th style="width:55%;">សកម្មភាព</th>
                            <th style="width:15%;">ពីខែ</th>
                            <th style="width:14%;">ដល់ខែ</th>
                            <th style="width:9%;">ផ្សេងៗ</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>១</td>
                            <td class="gagr-left">ចូលរៀនកម្មវិធីបង្កើនគុណវុឌ្ឍិគ្រូបង្រៀន</td>
                            <td>${agrCell('pd2_t1_from', '')}</td>
                            <td>${agrCell('pd2_t1_to', '')}</td>
                            <td>${agrCell('pd2_t1_note', '')}</td>
                        </tr>
                        <tr>
                            <td>២</td>
                            <td class="gagr-left">អនុវត្តវិធីសាស្រ្តបង្រៀនថ្មី ធានាថ្នាក់រៀនជាប់ពិន្ទុស្តង់ដាទី២</td>
                            <td>${agrCell('pd2_t2_from', '')}</td>
                            <td>${agrCell('pd2_t2_to', '')}</td>
                            <td>${agrCell('pd2_t2_note', '')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- BOTTOM 3-PARTY SIGNATURE FOOTER -->
            <div style="margin-top:26px;color:#000000;font-size:13.5px;line-height:1.65;">
                <div style="display:grid;grid-template-columns:44% 52%;justify-content:space-between;align-items:start;row-gap:2px;padding:0 24px;">
                    <div></div>
                    <div style="text-align:center;">
                        <div>${esc(lunarDate)}</div>
                        <div>${esc(solarDate)}</div>
                    </div>
                    <div style="text-align:center;">
                        <div>បានឃើញ និងឯកភាព</div>
                        <div class="moul" style="font-size:14px;margin-top:2px;">នាយកសាលា</div>
                        ${renderPrincipalStampAndSigHtml({ height: 54, stampSize: 108, sigHeight: 50, sigMaxW: 145, width: 235, stampLeft: 10, stampTop: -24, sigMarginLeft: 48 })}
                    </div>
                    <div style="text-align:center;">
                        <div>រៀបចំដោយគ្រូទទួលបន្ទុកថ្នាក់</div>
                        ${renderTeacherSigHtml({ height: 50, sigHeight: 48, sigMaxW: 155 })}
                        <div class="moul" style="font-size:14.5px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
                    </div>
                </div>
                <div style="text-align:center;margin-top:16px;">
                    <div>បានឃើញ និងអនុម័ត</div>
                    <div class="moul" style="font-size:14px;margin-top:2px;">គណៈកម្មការគ្រប់គ្រងសាលារៀន</div>
                </div>
            </div>
        </div>
    `;

    area.innerHTML = page1Html + page2Html + page3Html + page4Html + page5Html;
}

function printGeipTab() {
    const sub = document.getElementById('geipSubTab')?.value || 'PLAN_PRENG_ONE';
    const isPortrait = (sub === 'PLAN_PRENG_ONE' || sub === 'PLAN_PRENG_ALL' || sub === 'PLAN_3Y' || sub === 'AGREEMENT');
    const oldStyle = document.getElementById('geipDynamicPrintStyle');
    if (oldStyle) oldStyle.remove();
    if (isPortrait) {
        const st = document.createElement('style');
        st.id = 'geipDynamicPrintStyle';
        st.textContent = '@media print { @page { size: A4 portrait; margin: 5mm; } }';
        document.head.appendChild(st);
        const cleanup = () => {
            const el = document.getElementById('geipDynamicPrintStyle');
            if (el) el.remove();
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
    }
    window.print();
}

function renderGeipSubTab() {
    const sub = document.getElementById('geipSubTab').value;
    const area = document.getElementById('geipSubTabArea');

    const isPlanPreng = (sub === 'PLAN_PRENG_ONE' || sub === 'PLAN_PRENG_ALL');
    const isStudyPlan = (sub === 'STUDY_PLAN_ONE' || sub === 'STUDY_PLAN_ALL');
    const isPlan3y = (sub === 'PLAN_3Y');
    const isPlan1y3m = (sub === 'PLAN_1Y3M');
    const isPlan6y = (sub === 'PLAN_6Y');
    const isAgreement = (sub === 'AGREEMENT');
    const isA4GeipDoc = isPlanPreng || isStudyPlan || isPlan3y || isPlan1y3m || isPlan6y || isAgreement;
    const stuSel = document.getElementById('geipPlanStudentSelect');
    const baseSel = document.getElementById('geipPlanBaselineSource');
    const subModeSel = document.getElementById('geipPlanSubjectMode');
    const btnAdd = document.getElementById('btnGeipAddRow');
    const btnPdf = document.getElementById('btnGeipPlanPdf');
    const btnAllPdf = document.getElementById('btnGeipPlanAllPdf');

    if (stuSel) stuSel.style.display = (sub === 'PLAN_PRENG_ONE' || sub === 'STUDY_PLAN_ONE') ? 'inline-block' : 'none';
    if (baseSel) baseSel.style.display = (isA4GeipDoc && !isPlan6y) ? 'inline-block' : 'none';
    if (subModeSel) {
        subModeSel.style.display = (isA4GeipDoc && !isPlan6y && !isAgreement) ? 'inline-block' : 'none';
        const optStd = subModeSel.querySelector('option[value="STD20"]');
        if (optStd) optStd.textContent = (isPlan3y || isPlan1y3m) ? '១០ មុខវិជ្ជាស្តង់ដារ (GEIP)' : '២០ មុខវិជ្ជាស្តង់ដារ (GEIP)';
    }
    if (btnAdd) btnAdd.style.display = isA4GeipDoc ? 'none' : 'inline-flex';
    if (btnPdf) btnPdf.style.display = isA4GeipDoc ? 'inline-flex' : 'none';
    if (btnAllPdf) btnAllPdf.style.display = (isPlanPreng || isStudyPlan) ? 'inline-flex' : 'none';

    if (sub === 'PLAN_PRENG_ONE') {
        const selId = (stuSel && stuSel.value) ? stuSel.value : (HR.students[0] ? HR.students[0].id : null);
        renderGeipStudentDraftPlanPages(selId);
        return;
    }

    if (sub === 'PLAN_PRENG_ALL') {
        renderGeipStudentDraftPlanPages(null);
        return;
    }

    if (sub === 'STUDY_PLAN_ONE') {
        const selId = (stuSel && stuSel.value) ? stuSel.value : (HR.students[0] ? HR.students[0].id : null);
        renderGeipStudentStudyPlanPages(selId);
        return;
    }

    if (sub === 'STUDY_PLAN_ALL') {
        renderGeipStudentStudyPlanPages(null);
        return;
    }

    if (sub === 'PLAN_3Y') {
        renderGeip3YearPlanPages();
        return;
    }

    if (sub === 'PLAN_1Y3M') {
        renderGeip1Year3MonthPlanPages();
        return;
    }

    if (sub === 'PLAN_6Y') {
        renderGeip6YearPlanPage();
        return;
    }

    if (sub === 'AGREEMENT') {
        renderGeipAgreementPages();
        return;
    }

    if (sub === 'GEIP') {
        if (!HR.admin.geip) {
            HR.admin.geip = [
                { goal: 'កាត់បន្ថយអវត្តមានគ្មានច្បាប់ឱ្យនៅក្រោម ២%', horizon: '១ឆ្នាំ', t1: 'កំពុងអនុវត្ត', t2: '', t3: '', t4: '', responsible: 'គ្រូបន្ទុក + អាណាព្យាបាល' },
                { goal: 'បង្កើនអត្រាសិស្សជាប់មធ្យមភាគឱ្យបាន ៩៥% ឡើងទៅ', horizon: '១ឆ្នាំ', t1: 'កំពុងអនុវត្ត', t2: '', t3: '', t4: '', responsible: 'គ្រូបន្ទុក + គ្រូមុខវិជ្ជា' },
                { goal: 'បំប៉នសិស្សរៀនយឺតមុខវិជ្ជាគណិតវិទ្យា និងភាសាអង់គ្លេស', horizon: '៣ខែ', t1: 'កំពុងអនុវត្ត', t2: '', t3: '', t4: '', responsible: 'ក្រុមសិស្សពូកែជួយសិស្សខ្សោយ' }
            ];
        }
        area.innerHTML = `
            <div class="print-sheet">
                ${getOfficialHeader('ផែនការកែលម្អការសិក្សា GEIP (៣ឆ្នាំ / ១ឆ្នាំ / ត្រីមាស ១-៤) និងកិច្ចព្រមព្រៀង', `ថ្នាក់ទី ${HR.className}`)}
                <table class="hr-table" style="font-size:0.82rem;">
                    <thead><tr><th>ល.រ</th><th>គោលដៅ / សកម្មភាពផែនការ (GEIP)</th><th>រយៈពេល</th><th>ត្រីមាស១</th><th>ត្រីមាស២</th><th>ត្រីមាស៣</th><th>ត្រីមាស៤</th><th>អ្នកទទួលខុសត្រូវ</th><th class="no-print">លុប</th></tr></thead>
                    <tbody>
                        ${HR.admin.geip.map((g, i) => `
                            <tr>
                                <td>${i + 1}</td>
                                <td><input type="text" class="form-control" value="${esc(g.goal)}" oninput="HR.admin.geip[${i}].goal=this.value"></td>
                                <td><input type="text" class="form-control" style="width:76px;" value="${esc(g.horizon)}" oninput="HR.admin.geip[${i}].horizon=this.value"></td>
                                <td><input type="text" class="form-control" value="${esc(g.t1)}" oninput="HR.admin.geip[${i}].t1=this.value"></td>
                                <td><input type="text" class="form-control" value="${esc(g.t2)}" oninput="HR.admin.geip[${i}].t2=this.value"></td>
                                <td><input type="text" class="form-control" value="${esc(g.t3)}" oninput="HR.admin.geip[${i}].t3=this.value"></td>
                                <td><input type="text" class="form-control" value="${esc(g.t4)}" oninput="HR.admin.geip[${i}].t4=this.value"></td>
                                <td><input type="text" class="form-control" value="${esc(g.responsible)}" oninput="HR.admin.geip[${i}].responsible=this.value"></td>
                                <td class="no-print"><button class="btn btn-danger btn-sm" onclick="HR.admin.geip.splice(${i},1);renderGeipSubTab()">✕</button></td>
                            </tr>`).join('')}
                    </tbody>
                </table>
                ${getOfficialFooter()}
            </div>`;
        return;
    }

    // MEETING LOGS (កំណត់ហេតុប្រជុំជីវភាពថ្នាក់)
    if (!HR.admin.meetings) {
        HR.admin.meetings = [
            { date: '', topic: 'ប្រជុំជីវភាពថ្នាក់ប្រចាំខែ (វិន័យ អនាម័យ និងលទ្ធផលសិក្សា)', summary: '', attendees: `${HR.students.length} នាក់` }
        ];
    }
    area.innerHTML = `
        <div class="print-sheet">
            ${getOfficialHeader('សៀវភៅកំណត់ហេតុប្រជុំជីវភាពថ្នាក់រៀន', `ថ្នាក់ទី ${HR.className}`)}
            <table class="hr-table">
                <thead><tr><th>ល.រ</th><th style="width:14%;">កាលបរិច្ឆេទ</th><th style="width:26%;">ប្រធានបទប្រជុំ</th><th>ខ្លឹមសារសង្ខេប និងដំណោះស្រាយ</th><th style="width:12%;">អ្នកចូលរួម</th><th class="no-print">លុប</th></tr></thead>
                <tbody>
                    ${HR.admin.meetings.map((m, i) => `
                        <tr>
                            <td>${i + 1}</td>
                            <td><input type="text" class="form-control" value="${esc(m.date)}" placeholder="dd/mm/yyyy" oninput="HR.admin.meetings[${i}].date=this.value"></td>
                            <td><input type="text" class="form-control" value="${esc(m.topic)}" oninput="HR.admin.meetings[${i}].topic=this.value"></td>
                            <td><textarea class="form-control" rows="2" oninput="HR.admin.meetings[${i}].summary=this.value">${esc(m.summary)}</textarea></td>
                            <td><input type="text" class="form-control" value="${esc(m.attendees)}" oninput="HR.admin.meetings[${i}].attendees=this.value"></td>
                            <td class="no-print"><button class="btn btn-danger btn-sm" onclick="HR.admin.meetings.splice(${i},1);renderGeipSubTab()">✕</button></td>
                        </tr>`).join('')}
                </tbody>
            </table>
            ${getOfficialFooter()}
        </div>`;
}

function addGeipOrMeetingRow() {
    const sub = document.getElementById('geipSubTab').value;
    if (sub === 'GEIP') HR.admin.geip.push({ goal: '', horizon: '១ឆ្នាំ', t1: '', t2: '', t3: '', t4: '', responsible: '' });
    else if (sub === 'MEETINGS') HR.admin.meetings.push({ date: '', topic: '', summary: '', attendees: `${HR.students.length} នាក់` });
    renderGeipSubTab();
}

async function saveCurrentGeipSubTab() {
    const sub = document.getElementById('geipSubTab').value;
    if (sub === 'PLAN_PRENG_ONE' || sub === 'PLAN_PRENG_ALL' || sub === 'STUDY_PLAN_ONE' || sub === 'STUDY_PLAN_ALL') {
        await saveAdminField('studentDraftPlansJson', JSON.stringify(HR.admin.studentDraftPlans || {}));
    } else if (sub === 'PLAN_3Y' || sub === 'PLAN_1Y3M' || sub === 'PLAN_6Y' || sub === 'AGREEMENT') {
        await saveAdminField('geip3yPlanJson', JSON.stringify(HR.admin.geip3yPlan || {}));
    } else if (sub === 'GEIP') {
        await saveAdminField('geipPlanJson', JSON.stringify(HR.admin.geip));
    } else {
        await saveAdminField('meetingLogsJson', JSON.stringify(HR.admin.meetings));
    }
}

async function saveAdminField(fieldName, jsonStr, silent = false) {
    const payload = { className: HR.className, academicYear: HR.academicYear };
    payload[fieldName] = jsonStr;
    const res = await fetch('/api/homeroom/admin/save', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
        if (!silent) Swal.fire({ icon: 'success', title: 'រក្សាទុកជោគជ័យ!', timer: 1200, showConfirmButton: false });
    } else if (!silent) {
        Swal.fire('បរាជ័យ', data.error || 'មិនអាចរក្សាទុកបានទេ', 'error');
    }
}

function downloadJsonBackup() {
    const blob = new Blob([JSON.stringify(HR, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Homeroom_Backup_${HR.className}_${HR.academicYear}.json`;
    a.click();
}

// ==================== TAB: MONTHLY ATTENDANCE (EXACT MOEYS PDF LAYOUT) ====================
const KHMER_MONTHS = {
    1: 'មករា', 2: 'កុម្ភៈ', 3: 'មីនា', 4: 'មេសា', 5: 'ឧសភា', 6: 'មិថុនា',
    7: 'កក្កដា', 8: 'សីហា', 9: 'កញ្ញា', 10: 'តុលា', 11: 'វិច្ឆិកា', 12: 'ធ្នូ'
};
const KHMER_WEEKDAYS = ['អាទិ.', 'ច.', 'អ.', 'ពុ.', 'ព្រហ.', 'សុ.', 'ស.'];

function getMonthlyAttKey() {
    const m = Number(document.getElementById('attMonthSelect').value || 11);
    const y = Number(document.getElementById('attYearSelect').value || 2026);
    return { month: m, year: y, key: `${y}-${String(m).padStart(2, '0')}` };
}

function getOrCreateMonthAtt(key) {
    if (!HR.admin.monthlyAtt || typeof HR.admin.monthlyAtt !== 'object') {
        HR.admin.monthlyAtt = {};
    }
    if (!HR.admin.monthlyAtt[key]) {
        HR.admin.monthlyAtt[key] = { holidays: [], marks: {} };
    }
    if (!Array.isArray(HR.admin.monthlyAtt[key].holidays)) HR.admin.monthlyAtt[key].holidays = [];
    if (!HR.admin.monthlyAtt[key].marks) HR.admin.monthlyAtt[key].marks = {};
    return HR.admin.monthlyAtt[key];
}

function getShortGender(g) {
    if (!g) return '';
    const s = String(g).trim().toLowerCase();
    if (s === 'ស្រី' || s === 'ស' || s === 'female' || s === 'f') return 'ស';
    return 'ប';
}

function renderMonthlyAttendance(preserveScroll = false) {
    const area = document.getElementById('monthlyAttendanceArea');
    if (!area) return;
    const prevWrap = document.getElementById('attScrollWrap');
    const prevScrollLeft = (preserveScroll && prevWrap) ? prevWrap.scrollLeft : 0;
    const prevScrollTop = (preserveScroll && prevWrap) ? prevWrap.scrollTop : 0;

    const { month, year, key } = getMonthlyAttKey();
    const daysInMonth = new Date(year, month, 0).getDate();
    const mData = getOrCreateMonthAtt(key);
    const holidaySet = new Set(mData.holidays.map(Number));

    const now = new Date();
    const nowY = now.getFullYear();
    const nowM = now.getMonth() + 1;
    const nowD = now.getDate();

    // Build day metadata (Sunday = auto-holiday; highlight today in bright yellow)
    const days = [];
    let studyDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(year, month - 1, d).getDay(); // 0 = Sun
        const isSunday = dow === 0;
        const isHoliday = isSunday || holidaySet.has(d);
        const isToday = (year === nowY && month === nowM && d === nowD);
        if (!isHoliday) studyDays++;
        days.push({
            day: d,
            label: String(d).padStart(2, '0'),
            weekday: KHMER_WEEKDAYS[dow],
            isSunday,
            isHoliday,
            isToday
        });
    }

    let grandTotalAbsent = 0;
    const studentRowsHtml = HR.students.map((st, idx) => {
        let perm = 0, unex = 0;
        const cells = days.map(d => {
            if (d.isHoliday) {
                return `<td class="att-day-col att-holiday"></td>`;
            }
            const mk = mData.marks[`${st.id}_${d.day}`] || '';
            if (mk === 'ច') perm++;
            else if (mk === 'អ') unex++;
            const cls = (mk === 'ច' ? 'att-cell-p' : (mk === 'អ' ? 'att-cell-a' : '')) + (d.isToday ? ' att-today-cell' : '');
            return `<td class="att-day-col att-cell ${cls}" onclick="cycleAttMark(${st.id}, ${d.day})" title="${esc(st.name)} - ថ្ងៃទី ${d.label}${d.isToday ? ' (ថ្ងៃនេះ)' : ''}">${esc(mk)}</td>`;
        }).join('');
        const tot = perm + unex;
        grandTotalAbsent += tot;
        return `
            <tr>
                <td class="att-sticky-1">${idx + 1}</td>
                <td class="att-name att-sticky-2">${esc(st.name)}</td>
                <td>${getShortGender(st.gender)}</td>
                ${cells}
                <td style="font-weight:700;color:#1d4ed8;">${perm}</td>
                <td style="font-weight:700;color:#dc2626;">${unex}</td>
                <td style="font-weight:800;">${tot}</td>
            </tr>`;
    }).join('');

    const totalStudents = HR.students.length;
    const totalRequired = totalStudents * studyDays;
    const totalActualPresent = Math.max(0, totalRequired - grandTotalAbsent);
    const absentPercent = totalRequired > 0 ? ((grandTotalAbsent / totalRequired) * 100).toFixed(2) : '0.00';

    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const monthKh = KHMER_MONTHS[month] || month;

    area.innerHTML = `
        <div class="print-sheet" style="padding:14px 16px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">
                <div style="text-align:left;font-weight:800;font-size:15px;min-width:220px;">
                    <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                        ${getMoeysLogoHtml(48)}
                        <div class="moul" style="font-size:15px;">${esc(school)}</div>
                    </div>
                </div>
                <div style="text-align:center;flex:1;">
                    <div class="moul" style="font-size:15px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                    <div class="moul" style="font-size:15px;margin-top:2px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    <div style="letter-spacing:3px;font-size:13px;">~❖~</div>
                </div>
                <div style="min-width:220px;"></div>
            </div>
            <div style="text-align:center;margin:4px 0 10px;">
                <div class="moul" style="font-size:15px;">
                    បញ្ជីស្រង់អវត្តមានសម្រាប់ខែ${esc(monthKh)} ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}
                </div>
            </div>

            <div id="attScrollWrap" class="att-scroll-wrap">
                <div class="att-scroll-inner">
                <table class="att-pdf-table">
                    <thead>
                        <tr class="no-print">
                            <th colspan="2" class="att-sticky-12" style="text-align:left;padding:4px 8px;font-weight:800;font-size:0.84rem;">ជ្រើសរើសថ្ងៃឈប់សម្រាក</th>
                            <th></th>
                            ${days.map(d => `
                                <th class="att-day-col ${d.isToday && !d.isHoliday ? 'att-today-head' : ''}" style="padding:2px;">
                                    <input type="checkbox" class="att-holiday-toggle no-print" ${d.isHoliday ? 'checked' : ''} ${d.isSunday ? 'disabled title="ថ្ងៃអាទិត្យ"' : `onchange="toggleAttHoliday(${d.day})" title="ដាក់/ដកថ្ងៃឈប់សម្រាក ថ្ងៃទី ${d.label}"`}>
                                </th>`).join('')}
                            <th colspan="3"></th>
                        </tr>
                        <tr>
                            <th rowspan="2" class="att-col-fit att-sticky-1" style="padding:4px 6px;">ល.រ</th>
                            <th rowspan="2" class="att-col-fit att-sticky-2" style="padding:4px 10px;">គោត្តនាម និងនាម</th>
                            <th rowspan="2" class="att-col-fit" style="padding:4px 6px;">ភេទ</th>
                            ${days.map(d => `<th ${d.isToday ? 'id="attTodayCol"' : ''} class="att-day-col ${d.isHoliday ? 'att-holiday' : (d.isToday ? 'att-today-head' : '')}">${d.label}${d.isToday && !d.isHoliday ? '<span class="att-today-badge">ថ្ងៃនេះ</span>' : ''}</th>`).join('')}
                            <th rowspan="2" class="att-col-fit"><div class="att-vhead">មានច្បាប់</div></th>
                            <th rowspan="2" class="att-col-fit"><div class="att-vhead">ឥតច្បាប់</div></th>
                            <th rowspan="2" class="att-col-fit"><div class="att-vhead">សរុប</div></th>
                        </tr>
                        <tr>
                            ${days.map(d => `<th class="att-day-col att-day-wd ${d.isHoliday ? 'att-holiday' : (d.isToday ? 'att-today-head' : '')}">${d.weekday}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${studentRowsHtml || `<tr><td colspan="${daysInMonth + 6}" style="padding:18px;color:#64748b;">គ្មានសិស្សក្នុងថ្នាក់នេះ</td></tr>`}
                    </tbody>
                </table>
                <div class="att-scroll-spacer no-print"></div>
                </div>
            </div>

            <!-- Exact Bottom Summary Statistics matching PDF Page 2 -->
            <div class="att-summary-bar">
                <div>
                    <div class="att-summary-item">
                        <span>ចំនួនពេលសរុបដែលសិស្សត្រូវមករៀន</span>
                        <span style="font-style:normal;font-weight:800;padding:0 10px;">${totalRequired}</span>
                    </div>
                    <div class="att-summary-item" style="margin-top:4px;padding-left:20px;">
                        <span>ពេលដែលសិស្សត្រូវរៀនក្នុង១ខែ</span>
                        <span style="font-style:normal;font-weight:800;padding:0 14px;">${studyDays}</span>
                    </div>
                </div>
                <div class="att-summary-item">
                    <span>ចំនួនពេលអវត្តមាន</span>
                    <span class="att-summary-box">${grandTotalAbsent}</span>
                </div>
                <div class="att-summary-item">
                    <span>ចំនួនពេលដែលសិស្សបានមករៀនពិតប្រាកដ</span>
                    <span class="att-summary-box">${totalActualPresent}</span>
                </div>
                <div class="att-summary-item">
                    <span>ភាគរយនៃអវត្តមាន</span>
                    <span class="att-summary-box">${absentPercent}%</span>
                </div>
            </div>

            ${getOfficialFooter()}
        </div>
    `;

    // Restore scroll position on cell clicks, or smoothly center Today's yellow column on load/month switch
    const wrap = document.getElementById('attScrollWrap');
    if (wrap) {
        if (preserveScroll) {
            wrap.scrollLeft = prevScrollLeft;
            wrap.scrollTop = prevScrollTop;
        } else {
            scrollAttWrapToToday(wrap);
        }
    }
}

function scrollAttWrapToToday(wrap) {
    const todayEl = document.getElementById('attTodayCol');
    if (!wrap || !todayEl) return;
    // Align today's yellow column right next to the sticky No + Student Name columns
    const sticky1 = wrap.querySelector('thead .att-sticky-1');
    const sticky2 = wrap.querySelector('thead .att-sticky-2');
    const stickyW = (sticky1 ? sticky1.offsetWidth : 44) + (sticky2 ? sticky2.offsetWidth : 170) + 6;
    const targetLeft = Math.max(0, todayEl.offsetLeft - stickyW);
    wrap.scrollTo({ left: targetLeft, behavior: 'smooth' });
}

function jumpToAttToday() {
    const now = new Date();
    const mSel = document.getElementById('attMonthSelect');
    const ySel = document.getElementById('attYearSelect');
    if (mSel) mSel.value = String(now.getMonth() + 1);
    if (ySel) {
        const yVal = String(now.getFullYear());
        if (!Array.from(ySel.options).some(o => o.value === yVal)) {
            const opt = document.createElement('option');
            opt.value = yVal;
            opt.textContent = yVal;
            ySel.appendChild(opt);
        }
        ySel.value = yVal;
    }
    renderMonthlyAttendance(false);
}

function toggleAttHoliday(day) {
    const { key } = getMonthlyAttKey();
    const mData = getOrCreateMonthAtt(key);
    const idx = mData.holidays.indexOf(day);
    if (idx >= 0) mData.holidays.splice(idx, 1);
    else mData.holidays.push(day);
    renderMonthlyAttendance(true);
}

function cycleAttMark(studentId, day) {
    const { key } = getMonthlyAttKey();
    const mData = getOrCreateMonthAtt(key);
    const k = `${studentId}_${day}`;
    const cur = mData.marks[k] || '';
    if (cur === '') mData.marks[k] = 'ច';
    else if (cur === 'ច') mData.marks[k] = 'អ';
    else delete mData.marks[k];
    renderMonthlyAttendance(true);
}

function pullExistingAttendanceIntoMonth() {
    const { month, year, key } = getMonthlyAttKey();
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    const mData = getOrCreateMonthAtt(key);
    let pulled = 0;
    (HR.dailyAbsences || []).forEach(a => {
        if (a.date && a.date.startsWith(prefix)) {
            const d = parseInt(a.date.substring(8, 10), 10);
            if (!isNaN(d)) {
                mData.marks[`${a.studentId}_${d}`] = a.permission ? 'ច' : 'អ';
                pulled++;
            }
        }
    });
    renderMonthlyAttendance();
    Swal.fire({
        icon: 'info',
        title: pulled > 0 ? `ទាញបាន ${pulled} កំណត់ត្រាអវត្តមាន!` : 'មិនមានអវត្តមានក្នុងខែនេះទេ',
        text: pulled > 0 ? 'សូមចុច «រក្សាទុកអវត្តមានខែនេះ» ដើម្បីរក្សាទុក។' : 'មិនទាន់មានទិន្នន័យអវត្តមានសម្រាប់ខែ-ឆ្នាំដែលបានជ្រើសរើសនៅក្នុងបញ្ជីអវត្តមានចាស់ទេ។',
        timer: 2200,
        showConfirmButton: false
    });
}

async function saveMonthlyAttendance() {
    await saveAdminField('monthlyAttendanceJson', JSON.stringify(HR.admin.monthlyAtt || {}));
}

function exportMonthlyAttendanceExcel() {
    const { month, year, key } = getMonthlyAttKey();
    const daysInMonth = new Date(year, month, 0).getDate();
    const mData = getOrCreateMonthAtt(key);
    const holidaySet = new Set(mData.holidays.map(Number));

    const rows = HR.students.map((st, i) => {
        const obj = { 'ល.រ': i + 1, 'គោត្តនាម-នាម': st.name, 'ភេទ': getShortGender(st.gender) };
        let perm = 0, unex = 0;
        for (let d = 1; d <= daysInMonth; d++) {
            const dow = new Date(year, month - 1, d).getDay();
            const isHol = dow === 0 || holidaySet.has(d);
            const mk = isHol ? 'ឈប់' : (mData.marks[`${st.id}_${d}`] || '');
            if (mk === 'ច') perm++;
            else if (mk === 'អ') unex++;
            obj[String(d).padStart(2, '0')] = mk;
        }
        obj['មានច្បាប់'] = perm;
        obj['ឥតច្បាប់'] = unex;
        obj['សរុប'] = perm + unex;
        return obj;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Attendance_${key}`);
    XLSX.writeFile(wb, `Attendance_${HR.className}_${key}.xlsx`);
}

function buildMonthlyAttSummaryAndSigHtml(stats, opts = {}) {
    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || '';
    const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
    const solar = cfg.solarDate || getDefaultSolarDate(cfg, school);
    const teacherName = HR.teacher.fullName || '.........................';

    const textFs = opts.textFs || 18;
    const boxFs = opts.boxFs || 19.5;
    const sigFs = opts.sigFs || 18.5;
    const padX = opts.padX || 90;
    const mt = opts.mt || 14;

    return `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;margin-top:${mt}px;font-family:'Battambang','Khmer OS Siemreap','Kantumruy Pro',sans-serif;font-size:${textFs}px;color:#000;font-variant-numeric:tabular-nums;">
            <div>
                <div style="font-style:italic;font-weight:600;">ចំនួនពេលសរុបដែលសិស្សត្រូវមករៀន <span style="font-style:normal;font-weight:800;font-size:${boxFs}px;padding:0 12px;">${stats.totalRequired}</span></div>
                <div style="font-style:italic;font-weight:600;margin-top:4px;padding-left:24px;">ពេលដែលសិស្សត្រូវរៀនក្នុង១ខែ <span style="font-style:normal;font-weight:800;font-size:${boxFs}px;padding:0 16px;">${stats.studyDays}</span></div>
            </div>
            <div style="display:inline-flex;align-items:center;gap:8px;font-style:italic;font-weight:600;">
                <span>ចំនួនពេលអវត្តមាន</span>
                <span style="border:1.4px solid #000;padding:3px 16px;min-width:68px;text-align:center;font-style:normal;font-weight:800;font-size:${boxFs}px;background:#fff;">${stats.grandTotalAbsent}</span>
            </div>
            <div style="display:inline-flex;align-items:center;gap:8px;font-style:italic;font-weight:600;">
                <span>ចំនួនពេលដែលសិស្សបានមករៀនពិតប្រាកដ</span>
                <span style="border:1.4px solid #000;padding:3px 16px;min-width:68px;text-align:center;font-style:normal;font-weight:800;font-size:${boxFs}px;background:#fff;">${stats.totalActualPresent}</span>
            </div>
            <div style="display:inline-flex;align-items:center;gap:8px;font-style:italic;font-weight:600;">
                <span>ភាគរយនៃអវត្តមាន</span>
                <span style="border:1.4px solid #000;padding:3px 16px;min-width:78px;text-align:center;font-style:normal;font-weight:800;font-size:${boxFs}px;background:#fff;">${stats.absentPercent}%</span>
            </div>
        </div>
        <div style="display:grid;grid-template-columns:minmax(290px,auto) minmax(330px,auto);justify-content:space-between;align-items:start;column-gap:32px;row-gap:4px;margin-top:${opts.sigMt || 18}px;padding:0 ${padX}px;font-family:'Battambang','Khmer OS Siemreap','Kantumruy Pro',sans-serif;font-size:${sigFs}px;line-height:1.72;color:#000;position:relative;z-index:2;">
            <div></div>
            <div style="text-align:center;">
                <div>${esc(lunar)}</div>
                <div>${esc(solar)}</div>
            </div>
            <div style="text-align:center;">
                <div>បានឃើញ និងឯកភាព</div>
                <div class="moul" style="font-size:${sigFs}px;margin-top:2px;">នាយកសាលា</div>
                ${renderPrincipalStampAndSigHtml({
                    height: opts.pHeight || 96,
                    stampSize: opts.stampSize || 132,
                    sigHeight: opts.sigHeight || 64,
                    sigMaxW: opts.sigMaxW || 180,
                    width: opts.boxWidth || 285,
                    stampLeft: 16,
                    stampTop: -14,
                    sigMarginLeft: 60
                })}
            </div>
            <div style="text-align:center;">
                <div class="moul" style="font-size:${sigFs}px;">គ្រូបន្ទុកថ្នាក់</div>
                ${renderTeacherSigHtml({
                    height: opts.tHeight || 84,
                    sigHeight: opts.tSigHeight || 60,
                    sigMaxW: opts.tSigMaxW || 185
                })}
                <div class="moul" style="font-size:${sigFs}px;margin-top:2px;text-align:center;white-space:nowrap;">${esc(teacherName)}</div>
            </div>
        </div>
    `;
}

async function downloadMonthlyAttendanceA3Pdf() {
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) { window.print(); return; }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
    }

    const { month, year, key } = getMonthlyAttKey();
    const daysInMonth = new Date(year, month, 0).getDate();
    const mData = getOrCreateMonthAtt(key);
    const holidaySet = new Set(mData.holidays.map(Number));

    const days = [];
    let studyDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(year, month - 1, d).getDay();
        const isSunday = dow === 0;
        const isHoliday = isSunday || holidaySet.has(d);
        if (!isHoliday) studyDays++;
        days.push({ day: d, label: String(d).padStart(2, '0'), weekday: KHMER_WEEKDAYS[dow], isSunday, isHoliday });
    }

    const totalStudents = HR.students.length;
    const femaleCount = HR.students.filter(s => getShortGender(s.gender) === 'ស').length;
    const stageW = 1920;
    const page2W = 1360;
    const includeFooterOnPage1 = (totalStudents <= 28);
    const availRowsH = includeFooterOnPage1 ? 740 : 1120;
    const rowH = Math.max(24, Math.min(34, Math.floor(availRowsH / Math.max(totalStudents, 1))));
    const numFont = (totalStudents <= 40) ? 19 : 18;
    const nameFont = (totalStudents <= 40) ? 21 : 20;
    const cellPad = '1px 2px';

    // Crisp 3x HiDPI vertical Khmer headers for summary columns
    const vPermImg = makeVerticalKhmerHeaderImg('មានច្បាប់', true, 92, 36, 17);
    const vUnexImg = makeVerticalKhmerHeaderImg('ឥតច្បាប់', true, 92, 36, 17);
    const vTotImg = makeVerticalKhmerHeaderImg('សរុប', true, 92, 36, 17);

    let grandTotalAbsent = 0;
    const rowsHtml = HR.students.map((st, idx) => {
        let perm = 0, unex = 0;
        const rowBg = (idx % 2 === 1) ? '#f8fafc' : '#ffffff';
        const cells = days.map(d => {
            if (d.isHoliday) {
                return `<td style="background:#ff0000;border:1px solid #000;padding:${cellPad};"></td>`;
            }
            const mk = mData.marks[`${st.id}_${d.day}`] || '';
            if (mk === 'ច') perm++;
            else if (mk === 'អ') unex++;
            const color = mk === 'ច' ? '#1d4ed8' : (mk === 'អ' ? '#dc2626' : '#000');
            const bg = mk === 'ច' ? '#eff6ff' : (mk === 'អ' ? '#fef2f2' : rowBg);
            return `<td style="border:1px solid #000;padding:${cellPad};text-align:center;font-weight:800;font-size:${numFont}px;color:${color};background:${bg};line-height:1.15;">${esc(mk)}</td>`;
        }).join('');
        const tot = perm + unex;
        grandTotalAbsent += tot;
        return `
            <tr style="height:${rowH}px;background:${rowBg};">
                <td style="border:1px solid #000;text-align:center;padding:${cellPad};font-weight:700;font-size:${numFont}px;line-height:1.15;">${idx + 1}</td>
                <td style="border:1px solid #000;text-align:left;padding:1px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-size:${nameFont}px;line-height:1.15;">${esc(st.name)}</td>
                <td style="border:1px solid #000;text-align:center;padding:${cellPad};font-weight:600;font-size:${numFont}px;line-height:1.15;">${getShortGender(st.gender)}</td>
                ${cells}
                <td style="border:1px solid #000;text-align:center;padding:${cellPad};font-weight:700;font-size:${numFont}px;color:#1d4ed8;line-height:1.15;">${perm}</td>
                <td style="border:1px solid #000;text-align:center;padding:${cellPad};font-weight:700;font-size:${numFont}px;color:#dc2626;line-height:1.15;">${unex}</td>
                <td style="border:1px solid #000;text-align:center;padding:${cellPad};font-weight:800;font-size:${numFont}px;line-height:1.15;">${tot}</td>
            </tr>`;
    }).join('');

    const totalRequired = totalStudents * studyDays;
    const totalActualPresent = Math.max(0, totalRequired - grandTotalAbsent);
    const absentPercent = totalRequired > 0 ? ((grandTotalAbsent / totalRequired) * 100).toFixed(2) : '0.00';

    const cfg = HR.admin.config || {};
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const monthKh = KHMER_MONTHS[month] || month;

    const colgroupHtml = `<colgroup>
        <col style="width:50px;">
        <col style="width:278px;">
        <col style="width:48px;">
        ${days.map(() => `<col>`).join('')}
        <col style="width:52px;">
        <col style="width:52px;">
        <col style="width:54px;">
    </colgroup>`;

    const attStats = { totalRequired, studyDays, grandTotalAbsent, totalActualPresent, absentPercent };
    const page1FooterHtml = buildMonthlyAttSummaryAndSigHtml(attStats, {
        textFs: 18, boxFs: 19.5, sigFs: 18.5, padX: 90, mt: 12, sigMt: 16
    });
    const page2FooterHtml = buildMonthlyAttSummaryAndSigHtml(attStats, {
        textFs: 20, boxFs: 22, sigFs: 20, padX: 48, mt: 8, sigMt: 24,
        pHeight: 108, stampSize: 142, sigHeight: 68, sigMaxW: 190, boxWidth: 300,
        tHeight: 92, tSigHeight: 66, tSigMaxW: 200
    });

    const stage = document.getElementById('attA3PdfStage');
    stage.style.width = stageW + 'px';
    let stageHtml = `
        <div class="att-a3-page" data-page-width="${stageW}" style="width:${stageW}px;background:#fff;padding:6px 8px 8px;box-sizing:border-box;color:#000;font-family:'Battambang','Khmer OS Siemreap','Kantumruy Pro',sans-serif;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">
                <div style="text-align:left;min-width:300px;padding-top:2px;">
                    <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                        ${getMoeysLogoHtml(56)}
                        <div class="moul" style="font-size:18px;">${esc(school)}</div>
                    </div>
                </div>
                <div style="text-align:center;flex:1;line-height:1.52;">
                    <div class="moul" style="font-size:19px;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                    <div class="moul" style="font-size:19px;margin-top:2px;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    <div class="moul" style="font-size:19.5px;margin-top:4px;color:#0f172a;">
                        បញ្ជីស្រង់អវត្តមានសម្រាប់ខែ${esc(monthKh)} ថ្នាក់ទី ${esc(HR.className)} ឆ្នាំសិក្សា ${esc(HR.academicYear)}
                    </div>
                </div>
                <div style="min-width:300px;text-align:right;font-size:17px;font-weight:700;color:#0f172a;padding-top:12px;">
                    សិស្សសរុប ${totalStudents} នាក់ (ស្រី ${femaleCount} នាក់)
                </div>
            </div>
            <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-family:'Battambang','Khmer OS Siemreap','Kantumruy Pro',sans-serif;font-size:${numFont}px;font-variant-numeric:tabular-nums;color:#000;background:#fff;border:1.6px solid #000;">
                ${colgroupHtml}
                <thead>
                    <tr>
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;font-size:17px;font-weight:700;padding:4px;">ល.រ</th>
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;font-size:18px;font-weight:700;padding:4px;">គោត្តនាម និងនាម</th>
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;font-size:16.5px;font-weight:700;padding:4px;">ភេទ</th>
                        ${days.map(d => `<th style="border:1px solid #000;padding:3px 1px;font-size:17px;font-weight:700;background:${d.isHoliday ? '#ff0000' : '#e0f2fe'};color:${d.isHoliday ? '#fff' : '#000'};">${d.label}</th>`).join('')}
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;padding:2px;">${vPermImg}</th>
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;padding:2px;">${vUnexImg}</th>
                        <th rowspan="2" style="border:1px solid #000;background:#e0f2fe;padding:2px;">${vTotImg}</th>
                    </tr>
                    <tr>
                        ${days.map(d => `<th style="border:1px solid #000;padding:2px 1px;font-size:15px;font-weight:700;background:${d.isHoliday ? '#ff0000' : '#f1f5f9'};color:${d.isHoliday ? '#fff' : '#000'};">${d.weekday}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
            ${includeFooterOnPage1 ? page1FooterHtml : ''}
        </div>`;

    if (!includeFooterOnPage1) {
        stageHtml += `
            <div class="att-a3-page att-a3-page-summary" data-page-width="${page2W}" style="width:${page2W}px;background:#fff;padding:24px 36px 28px;box-sizing:border-box;color:#000;font-family:'Battambang','Khmer OS Siemreap','Kantumruy Pro',sans-serif;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 18px;margin-bottom:18px;background:#eff6ff;border:1.5px solid #93c5fd;border-radius:8px;font-size:20px;font-weight:700;color:#1e3a8a;">
                    <span>សង្ខេបអវត្តមានប្រចាំខែ${esc(monthKh)}</span>
                    <span>ថ្នាក់ទី ${esc(HR.className)} • ឆ្នាំសិក្សា ${esc(HR.academicYear)}</span>
                    <span>សិស្សសរុប ${totalStudents} នាក់ (ស្រី ${femaleCount} នាក់)</span>
                </div>
                <div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:18px 28px 26px;background:#ffffff;">
                    ${page2FooterHtml}
                </div>
            </div>`;
    }
    stage.innerHTML = stageHtml;

    const pages = Array.from(stage.querySelectorAll('.att-a3-page'));
    // Snap Page 1 captureW to exact A3 Landscape aspect ratio (415:292 = 0.7036) if tall class exceeds 1350px,
    // while keeping dedicated Page 2 at its crisp large-typography width (1360px)!
    let page1CaptureW = stageW;
    if (pages[0]) {
        const actualH = Math.ceil(pages[0].scrollHeight || 0);
        const exactW = Math.ceil(actualH / 0.7036);
        if (exactW > page1CaptureW) {
            page1CaptureW = exactW;
            stage.style.width = page1CaptureW + 'px';
            pages[0].style.width = page1CaptureW + 'px';
            pages[0].setAttribute('data-page-width', String(page1CaptureW));
        }
    }

    Swal.fire({
        title: 'កំពុងបង្កើត PDF អវត្តមាន (ក្រដាស A3 ផ្តេក)...',
        html: `<div id="attA3Prog">ទំព័រទី <b>1</b> / <b>${pages.length}</b></div>`,
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });

    try {
        const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a3' });
        const pageW = pdf.internal.pageSize.getWidth();  // 420mm
        const pageH = pdf.internal.pageSize.getHeight(); // 297mm
        const marginX = 2.5;
        const marginY = 2.5;
        const maxW = pageW - marginX * 2; // 415mm
        const maxH = pageH - marginY * 2; // 292mm

        for (let i = 0; i < pages.length; i++) {
            const prog = document.getElementById('attA3Prog');
            if (prog) prog.innerHTML = `ទំព័រទី <b>${i + 1}</b> / <b>${pages.length}</b>`;
            const pw = Number(pages[i].getAttribute('data-page-width')) || page1CaptureW;
            await ensurePdfImagesReady(pages[i]);
            const canvas = await html2canvas(pages[i], {
                scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: pw, windowWidth: pw + 40
            });
            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            // Uniform aspect-ratio fit (never vertically squish Khmer glyphs!) centered cleanly on A3 Landscape
            const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
            const drawW = canvas.width * ratio;
            const drawH = canvas.height * ratio;
            const offsetX = marginX + (maxW - drawW) / 2;
            const topY = (i === 0) ? marginY : 6;

            if (i > 0) pdf.addPage('a3', 'landscape');
            pdf.addImage(imgData, 'JPEG', offsetX, topY, drawW, drawH, undefined, 'FAST');
            await new Promise(r => setTimeout(r, 15));
        }

        pdf.save(`Attendance_A3_Landscape_${HR.className}_${monthKh}_${year}.pdf`);
        Swal.close();
    } catch (e) {
        console.error(e);
        Swal.close();
        window.print();
    } finally {
        stage.innerHTML = '';
    }
}

// ============================================================
// IMPORT SCORES FROM EXCEL (បញ្ចូលពិន្ទុពីExcel ដោយស្វ័យប្រវត្តិ)
// 100% additive/isolated per selected subject & month — ZERO risk to other subjects or teachers
// ============================================================

let EXCEL_IMP = {
    workbook: null,
    fileName: '',
    sheetName: '',
    rawRows: [],        // 2D array from active sheet
    headerRowIdx: -1,   // -1 means no header row
    colCount: 0,
    headers: [],        // display label for each column
    manualMap: {},      // rowIdx -> studentId (string) or '' (explicit skip)
    previewRows: [],    // computed matched/unmatched items
    multiSubjectCols: [] // [{ colIdx, subject }] when __ALL_SUBJECTS__ mode is active
};

function hrExcelToAsciiDigits(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[០-៩]/g, c => String('០១២៣៤៥៦៧៨៩'.indexOf(c)));
}

function hrExcelCleanText(str) {
    if (str === null || str === undefined) return '';
    let s = String(str);
    try { s = s.normalize('NFC'); } catch (_) {}
    return s.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ').replace(/\s+/g, ' ').trim();
}

function hrExcelNormalizeName(str) {
    let s = hrExcelCleanText(str).toLowerCase();
    s = s.replace(/^\d+\s*[.)\-:]\s*/, ''); // strip leading numbering e.g. "1. សុខ ដារ៉ា"
    return s.replace(/\s+/g, ' ').trim();
}

function hrExcelCompactName(str) {
    return hrExcelNormalizeName(str).replace(/[\s\-_.,'"’`()\[\]\/]+/g, '');
}

function hrExcelNormalizeCode(str) {
    let s = hrExcelToAsciiDigits(hrExcelCleanText(str)).toUpperCase();
    s = s.replace(/ថ្នាក់ទី|ថ្នាក់/g, '');
    return s.replace(/[\s\-_]+/g, '');
}

function hrExcelColLetter(idx) {
    let n = idx, out = '';
    while (n >= 0) {
        out = String.fromCharCode((n % 26) + 65) + out;
        n = Math.floor(n / 26) - 1;
    }
    return out;
}

function hrExcelParseScore(val) {
    if (val === null || val === undefined) return null;
    if (typeof val === 'number') {
        if (!Number.isFinite(val)) return null;
        return val < 0 ? 0 : Math.round(val * 100) / 100;
    }
    let s = hrExcelToAsciiDigits(hrExcelCleanText(val));
    if (!s) return null;
    if (/^[-—–]+$|^(abs|absent|n\/a|na|null|none|អវត្តមាន|ច្បាប់|គ្មាន)$/i.test(s)) return null;
    s = s.replace(/(ពិន្ទុ|pts?|points?)$/i, '').trim();
    if (/^\d+,\d+$/.test(s)) s = s.replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    const num = parseFloat(s);
    if (!Number.isFinite(num)) return null;
    return num < 0 ? 0 : Math.round(num * 100) / 100;
}

function hrExcelDiceSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return 0;
    const bigrams = new Map();
    for (let i = 0; i < a.length - 1; i++) {
        const bg = a.slice(i, i + 2);
        bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
    }
    let overlap = 0;
    for (let i = 0; i < b.length - 1; i++) {
        const bg = b.slice(i, i + 2);
        const cnt = bigrams.get(bg) || 0;
        if (cnt > 0) {
            overlap++;
            bigrams.set(bg, cnt - 1);
        }
    }
    return (2 * overlap) / ((a.length - 1) + (b.length - 1));
}

function hrExcelSubjectAliases(subjectName) {
    const base = hrExcelCompactName(subjectName);
    const aliases = new Set([base]);
    const table = [
        ['ភាសាខ្មែរ', ['ខ្មែរ', 'khmer', 'អក្សរសាស្ត្រខ្មែរ']],
        ['គណិតវិទ្យា', ['គណិត', 'math', 'mathematics']],
        ['ភាសាអង់គ្លេស', ['អង់គ្លេស', 'english', 'eng']],
        ['រូបវិទ្យា', ['រូប', 'physics', 'phy']],
        ['គីមីវិទ្យា', ['គីមី', 'chemistry', 'chem']],
        ['ជីវវិទ្យា', ['ជីវ', 'biology', 'bio']],
        ['ប្រវត្តិវិទ្យា', ['ប្រវត្តិ', 'history', 'hist']],
        ['ភូមិវិទ្យា', ['ភូមិ', 'geography', 'geo']],
        ['សីលធម៌', ['ពលរដ្ឋ', 'សីលធម៌ពលរដ្ឋ', 'សីលធម៌-ពលរដ្ឋ', 'morality', 'civic', 'civics']],
        ['ផែនដីវិទ្យា', ['ផែនដី', 'earth', 'ផែនដីនិងបរិស្ថាន']],
        ['កុំព្យូទ័រ', ['ព័ត៌មានវិទ្យា', 'ict', 'it', 'computer']],
        ['កីឡា', ['អប់រំកាយ', 'sport', 'pe']],
        ['សេដ្ឋកិច្ច', ['econ', 'economics']],
        ['កសិកម្ម', ['agri', 'agriculture']],
        ['គេហវិទ្យា', ['homeeconomics']]
    ];
    for (const [canon, list] of table) {
        const cNorm = hrExcelCompactName(canon);
        const allNorm = [cNorm, ...list.map(hrExcelCompactName)];
        if (allNorm.some(x => base.includes(x) || x.includes(base))) {
            allNorm.forEach(x => aliases.add(x));
        }
    }
    return Array.from(aliases).filter(Boolean);
}

function hrExcelHeaderMatchesSubject(headerText, subjectName) {
    const h = hrExcelCompactName(headerText);
    if (!h || h.length < 2) return false;
    // Never match summary/meta columns as subjects
    if (/^(លរ|no|id|ភេទ|gender|sex|គោត្តនាម|នាម|ឈ្មោះ|name|អត្តលេខ|code|ពិន្ទុសរុប|សរុប|total|មធ្យមភាគ|average|avg|ចំណាត់ថ្នាក់|rank|និទ្ទេស|grade|mention|អវត្តមាន|absent)$/i.test(h)) {
        return false;
    }
    const aliases = hrExcelSubjectAliases(subjectName);
    return aliases.some(a => h === a || (a.length >= 3 && h.includes(a)) || (h.length >= 3 && a.includes(h)));
}

function openExcelScoreImportModal() {
    if (typeof XLSX === 'undefined') {
        Swal.fire('កំហុស', 'មិនអាចផ្ទុកកម្មវិធីអាន Excel (XLSX) បានទេ! សូម Refresh ទំព័រម្តងទៀត។', 'error');
        return;
    }
    if (!HR.subjects || HR.subjects.length === 0) {
        Swal.fire('មិនទាន់មានមុខវិជ្ជា', 'សូមចូល Tab «១. រៀបចំថ្នាក់ & មុខវិជ្ជា» ដើម្បីបង្កើតមុខវិជ្ជាជាមុនសិន!', 'warning');
        return;
    }
    if (!HR.students || HR.students.length === 0) {
        Swal.fire('មិនទាន់មានសិស្ស', 'មិនទាន់មានបញ្ជីឈ្មោះសិស្សក្នុងថ្នាក់នេះនៅឡើយទេ!', 'warning');
        return;
    }

    const period = document.getElementById('scorePeriodSelect')?.value || 'M1';
    const periodKh = getScorePeriodKhmerLabel(period);
    const subEl = document.getElementById('excelImportModalSubtitle');
    if (subEl) {
        subEl.textContent = `ថ្នាក់ទី ${HR.className} • ឆ្នាំសិក្សា ${HR.academicYear} • ${periodKh} (${HR.students.length} នាក់)`;
    }

    // Populate target subject selector
    const subjSel = document.getElementById('excelImportSubjectSelect');
    const prevSelected = subjSel.value;
    let opts = HR.subjects.map(s => `<option value="${s.id}">📘 ${esc(s.subjectName)} (ពិន្ទុពេញ ${s.maxScore != null ? s.maxScore : 100})</option>`).join('');
    opts += `<option value="__ALL_SUBJECTS__">✨ បញ្ចូលគ្រប់មុខវិជ្ជាទាំងអស់ (បើ Excel មានច្រើនមុខវិជ្ជា)</option>`;
    subjSel.innerHTML = opts;
    if (prevSelected && Array.from(subjSel.options).some(o => o.value === prevSelected)) {
        subjSel.value = prevSelected;
    }

    // Reset modal upload state cleanly
    EXCEL_IMP = {
        workbook: null, fileName: '', sheetName: '', rawRows: [],
        headerRowIdx: -1, colCount: 0, headers: [],
        manualMap: {}, previewRows: [], multiSubjectCols: []
    };
    const fileInput = document.getElementById('excelImportFileInput');
    if (fileInput) fileInput.value = '';
    const statusEl = document.getElementById('excelImportFileStatus');
    if (statusEl) statusEl.textContent = 'គាំទ្រគ្រប់ទម្រង់ Excel (ឈ្មោះរួម ឬបំបែក គោត្តនាម | នាម, លេខខ្មែរ/អង់គ្លេស, ច្រើន Sheet ឬច្រើនមុខវិជ្ជា)';
    const scaleInput = document.getElementById('excelImportScaleMaxInput');
    if (scaleInput) scaleInput.value = '';
    document.getElementById('excelImportConfigSection').style.display = 'none';
    document.getElementById('excelImportPreviewSection').style.display = 'none';
    document.getElementById('excelImportOverMaxHint').style.display = 'none';
    document.getElementById('btnApplyExcelScoreImport').disabled = true;

    const modal = document.getElementById('excelScoreImportModal');
    if (modal) modal.style.display = 'flex';
}

function closeExcelScoreImportModal() {
    const modal = document.getElementById('excelScoreImportModal');
    if (modal) modal.style.display = 'none';
}

function downloadExcelImportTemplate() {
    if (typeof XLSX === 'undefined' || !HR.students || HR.students.length === 0) return;
    const subjVal = document.getElementById('excelImportSubjectSelect')?.value || '';
    const period = document.getElementById('scorePeriodSelect')?.value || 'M1';
    const isAll = subjVal === '__ALL_SUBJECTS__';
    const targetSub = isAll ? null : HR.subjects.find(s => String(s.id) === String(subjVal));

    const rows = HR.students.map((st, idx) => {
        const row = {
            'ល.រ': idx + 1,
            'អត្តលេខ': st.studentCode || '',
            'គោត្តនាម និងនាម': st.name || '',
            'ភេទ': getShortGender(st.gender)
        };
        if (isAll) {
            HR.subjects.forEach(s => { row[s.subjectName] = ''; });
        } else {
            const colTitle = targetSub ? `${targetSub.subjectName} (ពេញ ${targetSub.maxScore})` : 'ពិន្ទុ';
            row[colTitle] = '';
        }
        return row;
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 6 }, { wch: 14 }, { wch: 26 }, { wch: 8 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    const safeSheet = String(HR.className || 'Class').replace(/[\\/?*[\]:]/g, '').slice(0, 28) || 'Class';
    XLSX.utils.book_append_sheet(wb, ws, safeSheet);
    const subTag = isAll ? 'AllSubjects' : (targetSub ? targetSub.subjectName : 'Score');
    XLSX.writeFile(wb, `Template_${HR.className}_${subTag}_${period}.xlsx`);
}

function handleExcelScoreFileSelected(fileList) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    const reader = new FileReader();
    reader.onerror = () => {
        Swal.fire('កំហុស', 'មិនអាចអានឯកសារ Excel នេះបានទេ!', 'error');
    };
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data, { type: 'array' });
            if (!wb || !wb.SheetNames || wb.SheetNames.length === 0) {
                Swal.fire('កំហុស', 'ឯកសារ Excel នេះមិនមាន Sheet ទិន្នន័យទេ!', 'warning');
                return;
            }
            EXCEL_IMP.workbook = wb;
            EXCEL_IMP.fileName = file.name;
            EXCEL_IMP.manualMap = {};

            const statusEl = document.getElementById('excelImportFileStatus');
            if (statusEl) {
                statusEl.innerHTML = `<span style="color:#047857;font-weight:800;">✅ បានផ្ទុកឯកសារ៖ ${esc(file.name)} (${wb.SheetNames.length} Sheet)</span>`;
            }

            // Populate sheets dropdown & auto-select sheet matching current HR.className
            const sheetSel = document.getElementById('excelImportSheetSelect');
            sheetSel.innerHTML = wb.SheetNames.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
            const normCls = hrExcelNormalizeCode(HR.className);
            const matchedSheet = wb.SheetNames.find(sn => {
                const n = hrExcelNormalizeCode(sn);
                return normCls && (n === normCls || n.includes(normCls));
            });
            sheetSel.value = matchedSheet || wb.SheetNames[0];

            document.getElementById('excelImportConfigSection').style.display = 'block';
            onExcelImportSheetChanged();
        } catch (err) {
            console.error('Excel parse error:', err);
            Swal.fire('កំហុសអានឯកសារ', 'មិនអាចអានឯកសារនេះបានទេ! សូមប្រាកដថាជាឯកសារ .xlsx, .xls ឬ .csv ត្រឹមត្រូវ។', 'error');
        }
    };
    reader.readAsArrayBuffer(file);
}

function onExcelImportSheetChanged() {
    if (!EXCEL_IMP.workbook) return;
    const sheetName = document.getElementById('excelImportSheetSelect').value;
    EXCEL_IMP.sheetName = sheetName;
    EXCEL_IMP.manualMap = {};
    const ws = EXCEL_IMP.workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: false });
    EXCEL_IMP.rawRows = Array.isArray(rows) ? rows : [];

    // Compute max columns across sheet
    let maxCols = 0;
    EXCEL_IMP.rawRows.forEach(r => { if (Array.isArray(r) && r.length > maxCols) maxCols = r.length; });
    EXCEL_IMP.colCount = maxCols;

    // Auto-detect header row among top 15 rows
    let bestRow = -1, bestScore = 0;
    const scanLimit = Math.min(15, EXCEL_IMP.rawRows.length);
    for (let r = 0; r < scanLimit; r++) {
        const row = EXCEL_IMP.rawRows[r] || [];
        let sc = 0;
        row.forEach(cell => {
            const t = hrExcelCleanText(cell).toLowerCase();
            if (!t) return;
            if (/គោត្តនាម|ឈ្មោះ|full\s*name|student\s*name|\bname\b|សិស្ស/.test(t)) sc += 4;
            if (/ពិន្ទុ|score|mark|total|point/.test(t)) sc += 3;
            if (/^ល\.?រ\.?$|^no\.?$|ភេទ|gender|អត្តលេខ|code/.test(t)) sc += 2;
            if (HR.subjects.some(sub => hrExcelHeaderMatchesSubject(t, sub.subjectName))) sc += 2;
        });
        if (sc > bestScore) { bestScore = sc; bestRow = r; }
    }
    EXCEL_IMP.headerRowIdx = bestScore >= 3 ? bestRow : -1;

    // Populate header row selector
    const hdrSel = document.getElementById('excelImportHeaderRowSelect');
    let hdrOpts = `<option value="-1">គ្មានក្បាលតារាង (ទិន្នន័យចាប់ពីជួរទី ១)</option>`;
    for (let r = 0; r < scanLimit; r++) {
        const previewTxt = (EXCEL_IMP.rawRows[r] || [])
            .map(c => hrExcelCleanText(c)).filter(Boolean).slice(0, 4).join(' | ');
        hdrOpts += `<option value="${r}">ជួរទី ${r + 1}${previewTxt ? ' — ' + esc(previewTxt.slice(0, 55)) : ''}</option>`;
    }
    hdrSel.innerHTML = hdrOpts;
    hdrSel.value = String(EXCEL_IMP.headerRowIdx);

    populateExcelImportColumnSelectors();
    recomputeExcelImportPreview();
}

function onExcelImportHeaderRowChanged() {
    EXCEL_IMP.headerRowIdx = parseInt(document.getElementById('excelImportHeaderRowSelect').value, 10);
    EXCEL_IMP.manualMap = {};
    populateExcelImportColumnSelectors();
    recomputeExcelImportPreview();
}

function onExcelImportSubjectChanged() {
    if (!EXCEL_IMP.workbook) return;
    // Re-auto-pick best score column for newly selected subject
    autoSelectScoreColumn();
    recomputeExcelImportPreview();
}

function populateExcelImportColumnSelectors() {
    const hdrRow = (EXCEL_IMP.headerRowIdx >= 0 && EXCEL_IMP.rawRows[EXCEL_IMP.headerRowIdx])
        ? EXCEL_IMP.rawRows[EXCEL_IMP.headerRowIdx] : [];
    const dataStart = EXCEL_IMP.headerRowIdx >= 0 ? EXCEL_IMP.headerRowIdx + 1 : 0;

    EXCEL_IMP.headers = [];
    for (let c = 0; c < EXCEL_IMP.colCount; c++) {
        const letter = hrExcelColLetter(c);
        const hText = hrExcelCleanText(hdrRow[c]);
        // Grab first non-empty sample value from data rows
        let sample = '';
        for (let r = dataStart; r < Math.min(dataStart + 8, EXCEL_IMP.rawRows.length); r++) {
            const v = hrExcelCleanText((EXCEL_IMP.rawRows[r] || [])[c]);
            if (v) { sample = v; break; }
        }
        const label = hText
            ? `Col ${letter}: ${hText}${sample ? ' (ឧ. ' + sample.slice(0, 18) + ')' : ''}`
            : `Col ${letter}${sample ? ' (ឧ. ' + sample.slice(0, 22) + ')' : ''}`;
        EXCEL_IMP.headers.push({ idx: c, letter, header: hText, label });
    }

    const colOpts = EXCEL_IMP.headers.map(h => `<option value="${h.idx}">${esc(h.label)}</option>`).join('');
    const noneOpt = `<option value="-1">-- គ្មាន / មិនប្រើ --</option>`;

    const nameSel = document.getElementById('excelImportNameColSelect');
    const firstSel = document.getElementById('excelImportFirstNameColSelect');
    const codeSel = document.getElementById('excelImportCodeColSelect');
    const scoreSel = document.getElementById('excelImportScoreColSelect');

    nameSel.innerHTML = noneOpt + colOpts;
    firstSel.innerHTML = noneOpt + colOpts;
    codeSel.innerHTML = noneOpt + colOpts;
    scoreSel.innerHTML = colOpts;

    // 1. Auto-detect Code column
    let codeCol = -1;
    for (const h of EXCEL_IMP.headers) {
        const t = h.header.toLowerCase();
        if (/អត្តលេខ|លេខកូដ|student\s*code|\bcode\b|^id$|student\s*id/.test(t) && !/^ល\.?រ\.?$/.test(t)) {
            codeCol = h.idx; break;
        }
    }
    codeSel.value = String(codeCol);

    // 2. Auto-detect Name / Split (គោត្តនាម + នាម) columns
    let nameCol = -1, firstNameCol = -1;
    for (const h of EXCEL_IMP.headers) {
        const t = h.header.toLowerCase();
        if (/គោត្តនាម.*នាម|ឈ្មោះ|full\s*name|student\s*name/.test(t)) {
            nameCol = h.idx; break;
        }
    }
    if (nameCol === -1) {
        // Check split Surname (គោត្តនាម) + Given Name (នាម)
        for (const h of EXCEL_IMP.headers) {
            const t = h.header.toLowerCase();
            if (/^គោត្តនាម$|last\s*name|surname|family\s*name/.test(t)) { nameCol = h.idx; break; }
        }
        for (const h of EXCEL_IMP.headers) {
            const t = h.header.toLowerCase();
            if (h.idx !== nameCol && (/^នាម$|first\s*name|given\s*name/.test(t))) { firstNameCol = h.idx; break; }
        }
    }
    if (nameCol === -1) {
        // Fallback: column containing the most matches to HR.students names
        const studentCompactSet = new Set(HR.students.map(s => hrExcelCompactName(s.name)));
        let bestMatches = 0, bestTextCol = -1, bestTextCount = 0;
        for (let c = 0; c < EXCEL_IMP.colCount; c++) {
            if (c === codeCol) continue;
            let matches = 0, textCnt = 0;
            for (let r = dataStart; r < Math.min(dataStart + 40, EXCEL_IMP.rawRows.length); r++) {
                const raw = hrExcelCleanText((EXCEL_IMP.rawRows[r] || [])[c]);
                if (!raw || hrExcelParseScore(raw) !== null || /^(ប្រុស|ស្រី|ប|ស|m|f)$/i.test(raw)) continue;
                if (raw.length >= 3) textCnt++;
                if (studentCompactSet.has(hrExcelCompactName(raw))) matches++;
            }
            if (matches > bestMatches) { bestMatches = matches; nameCol = c; }
            if (textCnt > bestTextCount) { bestTextCount = textCnt; bestTextCol = c; }
        }
        if (nameCol === -1 && bestTextCol !== -1) nameCol = bestTextCol;
    }
    nameSel.value = String(nameCol);
    firstSel.value = String(firstNameCol);

    autoSelectScoreColumn();
}

function autoSelectScoreColumn() {
    const subjVal = document.getElementById('excelImportSubjectSelect').value;
    const scoreSel = document.getElementById('excelImportScoreColSelect');
    if (subjVal === '__ALL_SUBJECTS__' || EXCEL_IMP.headers.length === 0) return;

    const targetSub = HR.subjects.find(s => String(s.id) === String(subjVal));
    const nameCol = parseInt(document.getElementById('excelImportNameColSelect').value, 10);
    const firstCol = parseInt(document.getElementById('excelImportFirstNameColSelect').value, 10);
    const codeCol = parseInt(document.getElementById('excelImportCodeColSelect').value, 10);
    const dataStart = EXCEL_IMP.headerRowIdx >= 0 ? EXCEL_IMP.headerRowIdx + 1 : 0;

    let bestCol = -1;
    // Priority 1: Header matches chosen subject name
    if (targetSub) {
        const subMatch = EXCEL_IMP.headers.find(h => h.idx !== nameCol && h.idx !== firstCol && h.idx !== codeCol && hrExcelHeaderMatchesSubject(h.header, targetSub.subjectName));
        if (subMatch) bestCol = subMatch.idx;
    }
    // Priority 2: Header matches ពិន្ទុប្រចាំខែ / ពិន្ទុសរុប / ពិន្ទុ / Score / Total (avoiding rank/average/absent/roll)
    if (bestCol === -1) {
        const patterns = [
            /ពិន្ទុប្រចាំខែ|monthly\s*score/i,
            /ពិន្ទុសរុប|total\s*score|\btotal\b/i,
            /ពិន្ទុ|score|mark|point/i
        ];
        for (const pat of patterns) {
            const found = EXCEL_IMP.headers.find(h => {
                if (h.idx === nameCol || h.idx === firstCol || h.idx === codeCol) return false;
                const t = h.header;
                if (/ចំណាត់ថ្នាក់|rank|មធ្យមភាគ|avg|average|និទ្ទេស|grade|អវត្តមាន|absent|^ល\.?រ\.?$/i.test(t)) return false;
                return pat.test(t);
            });
            if (found) { bestCol = found.idx; break; }
        }
    }
    // Priority 3: Best non-index numeric column
    if (bestCol === -1) {
        let bestScore = -1;
        for (let c = 0; c < EXCEL_IMP.colCount; c++) {
            if (c === nameCol || c === firstCol || c === codeCol) continue;
            const hText = (EXCEL_IMP.headers[c]?.header || '').toLowerCase();
            if (/^ល\.?រ\.?$|^no\.?$|ចំណាត់ថ្នាក់|rank|ភេទ|gender|អវត្តមាន/.test(hText)) continue;
            const nums = [];
            for (let r = dataStart; r < Math.min(dataStart + 40, EXCEL_IMP.rawRows.length); r++) {
                const v = hrExcelParseScore((EXCEL_IMP.rawRows[r] || [])[c]);
                if (v !== null) nums.push(v);
            }
            if (nums.length === 0) continue;
            // Detect sequential 1, 2, 3, 4... roll number column and deprioritize it
            let isSequential = nums.length >= 3;
            for (let i = 0; i < Math.min(5, nums.length); i++) {
                if (nums[i] !== i + 1) { isSequential = false; break; }
            }
            const colRank = nums.length * (isSequential ? 0.1 : 1) + (c * 0.01);
            if (colRank > bestScore) { bestScore = colRank; bestCol = c; }
        }
    }
    if (bestCol >= 0) scoreSel.value = String(bestCol);
}

function onExcelImportConfigChanged() {
    recomputeExcelImportPreview();
}

function onExcelImportManualMap(rowIdx, studentIdVal) {
    EXCEL_IMP.manualMap[rowIdx] = studentIdVal;
    recomputeExcelImportPreview();
}

function applyExcelScaleSuggestion(scaleMax) {
    const inp = document.getElementById('excelImportScaleMaxInput');
    if (inp) {
        inp.value = String(scaleMax);
        recomputeExcelImportPreview();
    }
}

function hrExcelBuildStudentIndex() {
    const codeMap = new Map();
    const exactNameMap = new Map();
    const compactNameMap = new Map();
    const reversedCompactMap = new Map();
    const list = HR.students.map(s => {
        const normName = hrExcelNormalizeName(s.name);
        const compName = hrExcelCompactName(s.name);
        const normCode = hrExcelNormalizeCode(s.studentCode);
        const parts = normName.split(' ').filter(Boolean);
        const revComp = parts.length >= 2 ? hrExcelCompactName(parts.slice().reverse().join(' ')) : '';
        if (normCode) codeMap.set(normCode, s);
        if (normName) exactNameMap.set(normName, s);
        if (compName) compactNameMap.set(compName, s);
        if (revComp && !reversedCompactMap.has(revComp)) reversedCompactMap.set(revComp, s);
        return { student: s, normName, compName, normCode };
    });
    return { codeMap, exactNameMap, compactNameMap, reversedCompactMap, list };
}

function hrExcelMatchStudent(excelName, excelCode, dataRowOrderIdx, stuIndex, allowOrderFallback) {
    // 1. Exact student code match
    const normCode = hrExcelNormalizeCode(excelCode);
    if (normCode && stuIndex.codeMap.has(normCode)) {
        return { student: stuIndex.codeMap.get(normCode), method: 'code', confidence: 1.0 };
    }
    // 2. Exact normalized name
    const normName = hrExcelNormalizeName(excelName);
    if (normName && stuIndex.exactNameMap.has(normName)) {
        return { student: stuIndex.exactNameMap.get(normName), method: 'exact', confidence: 1.0 };
    }
    // 3. Space-stripped compact name (handles Khmer spacing differences e.g. សុខដារ៉ា == សុខ ដារ៉ា)
    const compName = hrExcelCompactName(excelName);
    if (compName && stuIndex.compactNameMap.has(compName)) {
        return { student: stuIndex.compactNameMap.get(compName), method: 'compact', confidence: 0.98 };
    }
    // 4. Reversed surname/given name order (e.g. ដារ៉ា សុខ == សុខ ដារ៉ា)
    if (compName && stuIndex.reversedCompactMap.has(compName)) {
        return { student: stuIndex.reversedCompactMap.get(compName), method: 'reversed', confidence: 0.94 };
    }
    // 5. Fuzzy bigram similarity >= 0.78
    if (compName && compName.length >= 3) {
        let bestStu = null, bestSim = 0;
        for (const item of stuIndex.list) {
            const sim = hrExcelDiceSimilarity(compName, item.compName);
            if (sim > bestSim) { bestSim = sim; bestStu = item.student; }
        }
        if (bestStu && bestSim >= 0.78) {
            return { student: bestStu, method: 'fuzzy', confidence: bestSim };
        }
    }
    // 6. Optional row-order fallback (only when explicitly ticked by teacher)
    if (allowOrderFallback && dataRowOrderIdx >= 0 && dataRowOrderIdx < HR.students.length) {
        return { student: HR.students[dataRowOrderIdx], method: 'order', confidence: 0.7 };
    }
    return { student: null, method: 'none', confidence: 0 };
}

function recomputeExcelImportPreview() {
    if (!EXCEL_IMP.workbook) return;

    const subjVal = document.getElementById('excelImportSubjectSelect').value;
    const isAllMode = subjVal === '__ALL_SUBJECTS__';
    const targetSub = isAllMode ? null : HR.subjects.find(s => String(s.id) === String(subjVal));
    const period = document.getElementById('scorePeriodSelect')?.value || 'M1';

    document.getElementById('excelImportScoreColWrap').style.display = isAllMode ? 'none' : 'block';
    document.getElementById('excelImportScaleWrap').style.display = isAllMode ? 'none' : 'inline-flex';
    const multiInfo = document.getElementById('excelImportMultiSubjectInfo');

    const nameCol = parseInt(document.getElementById('excelImportNameColSelect').value, 10);
    const firstCol = parseInt(document.getElementById('excelImportFirstNameColSelect').value, 10);
    const codeCol = parseInt(document.getElementById('excelImportCodeColSelect').value, 10);
    const scoreCol = parseInt(document.getElementById('excelImportScoreColSelect').value, 10);
    const overwriteExisting = document.getElementById('excelImportOverwriteExisting').checked;
    const fallbackOrder = document.getElementById('excelImportFallbackOrder').checked;
    const scaleMaxVal = parseFloat(document.getElementById('excelImportScaleMaxInput')?.value || '');
    const useScale = !isAllMode && targetSub && Number.isFinite(scaleMaxVal) && scaleMaxVal > 0;

    // Detect multi-subject columns when in __ALL_SUBJECTS__ mode
    EXCEL_IMP.multiSubjectCols = [];
    if (isAllMode) {
        const usedSubIds = new Set();
        EXCEL_IMP.headers.forEach(h => {
            if (h.idx === nameCol || h.idx === firstCol || h.idx === codeCol) return;
            const matchedSub = HR.subjects.find(s => !usedSubIds.has(s.id) && hrExcelHeaderMatchesSubject(h.header, s.subjectName));
            if (matchedSub) {
                usedSubIds.add(matchedSub.id);
                EXCEL_IMP.multiSubjectCols.push({ colIdx: h.idx, colLetter: h.letter, header: h.header, subject: matchedSub });
            }
        });
        multiInfo.style.display = 'block';
        if (EXCEL_IMP.multiSubjectCols.length > 0) {
            multiInfo.innerHTML = `<strong>✨ រកឃើញមុខវិជ្ជាត្រូវគ្នាក្នុង Excel ចំនួន ${EXCEL_IMP.multiSubjectCols.length} មុខវិជ្ជា៖</strong> `
                + EXCEL_IMP.multiSubjectCols.map(m => `<span style="display:inline-block;background:#fff;border:1px solid #a5b4fc;padding:2px 8px;border-radius:999px;margin:2px 3px;font-weight:700;">✅ ${esc(m.subject.subjectName)} (Col ${m.colLetter})</span>`).join('');
        } else {
            multiInfo.innerHTML = `<span style="color:#b91c1c;font-weight:700;">⚠️ រកមិនឃើញក្បាលជួរឈរដែលត្រូវនឹងឈ្មោះមុខវិជ្ជាទេ! សូមជ្រើសរើសមុខវិជ្ជាម្តង ១ នៅខាងលើវិញ។</span>`;
        }
    } else {
        multiInfo.style.display = 'none';
    }

    const stuIndex = hrExcelBuildStudentIndex();
    const stuById = {};
    HR.students.forEach(s => { stuById[String(s.id)] = s; });

    const dataStart = EXCEL_IMP.headerRowIdx >= 0 ? EXCEL_IMP.headerRowIdx + 1 : 0;
    const previewRows = [];
    let dataOrderIdx = 0;
    let overMaxCount = 0;
    let maxRawScoreSeen = 0;

    for (let r = dataStart; r < EXCEL_IMP.rawRows.length; r++) {
        const row = EXCEL_IMP.rawRows[r] || [];
        const p1 = nameCol >= 0 ? hrExcelCleanText(row[nameCol]) : '';
        const p2 = (firstCol >= 0 && firstCol !== nameCol) ? hrExcelCleanText(row[firstCol]) : '';
        const excelName = (p1 && p2) ? `${p1} ${p2}` : (p1 || p2);
        const excelCode = codeCol >= 0 ? hrExcelCleanText(row[codeCol]) : '';

        // Skip summary / footer rows at bottom of Excel (e.g., "សរុប", "មធ្យមភាគ", "បញ្ឈប់បញ្ជី")
        if (/^(សរុប|ពិន្ទុសរុប|មធ្យមភាគ|បញ្ឈប់បញ្ជី|សិស្សសរុប|total|average|summary)/i.test(excelName)) {
            continue;
        }

        if (isAllMode) {
            const subVals = [];
            EXCEL_IMP.multiSubjectCols.forEach(m => {
                const rawScore = hrExcelParseScore(row[m.colIdx]);
                if (rawScore !== null) {
                    const maxS = m.subject.maxScore != null ? Number(m.subject.maxScore) : 100;
                    const finalVal = rawScore > maxS ? maxS : rawScore;
                    if (rawScore > maxS) overMaxCount++;
                    subVals.push({ subject: m.subject, rawScore, finalScore: finalVal, overMax: rawScore > maxS });
                }
            });
            if (!excelName && !excelCode && subVals.length === 0) continue;
            if (subVals.length === 0) { dataOrderIdx++; continue; }

            let matched = null, method = 'none', confidence = 0;
            if (Object.prototype.hasOwnProperty.call(EXCEL_IMP.manualMap, r)) {
                const manualId = EXCEL_IMP.manualMap[r];
                matched = manualId ? (stuById[String(manualId)] || null) : null;
                method = manualId ? 'manual' : 'skipped';
                confidence = manualId ? 1 : 0;
            } else {
                const res = hrExcelMatchStudent(excelName, excelCode, dataOrderIdx, stuIndex, fallbackOrder);
                matched = res.student; method = res.method; confidence = res.confidence;
            }
            previewRows.push({ rowIdx: r, excelName, excelCode, student: matched, method, confidence, multiVals: subVals });
            dataOrderIdx++;
        } else {
            const rawScore = scoreCol >= 0 ? hrExcelParseScore(row[scoreCol]) : null;
            if (!excelName && !excelCode && rawScore === null) continue;
            if (rawScore === null) { dataOrderIdx++; continue; }

            if (rawScore > maxRawScoreSeen) maxRawScoreSeen = rawScore;
            const maxS = targetSub && targetSub.maxScore != null ? Number(targetSub.maxScore) : 100;
            let computed = rawScore;
            if (useScale) {
                computed = Math.round((rawScore * (maxS / scaleMaxVal)) * 100) / 100;
            }
            const isOverMax = computed > maxS;
            if (isOverMax) overMaxCount++;
            const clampedScore = isOverMax ? maxS : computed;

            let matched = null, method = 'none', confidence = 0;
            if (Object.prototype.hasOwnProperty.call(EXCEL_IMP.manualMap, r)) {
                const manualId = EXCEL_IMP.manualMap[r];
                matched = manualId ? (stuById[String(manualId)] || null) : null;
                method = manualId ? 'manual' : 'skipped';
                confidence = manualId ? 1 : 0;
            } else {
                const res = hrExcelMatchStudent(excelName, excelCode, dataOrderIdx, stuIndex, fallbackOrder);
                matched = res.student; method = res.method; confidence = res.confidence;
            }

            const existingScore = (matched && targetSub)
                ? HR.scoreMap[`${period}_${matched.id}_${targetSub.id}`]
                : undefined;
            const willSkipExisting = (!overwriteExisting && existingScore !== undefined);

            previewRows.push({
                rowIdx: r, excelName, excelCode, student: matched, method, confidence,
                rawScore, finalScore: clampedScore, existingScore, isOverMax, willSkipExisting,
                subject: targetSub
            });
            dataOrderIdx++;
        }
    }

    EXCEL_IMP.previewRows = previewRows;

    // Show over-max scaling suggestion banner if needed
    const hintBox = document.getElementById('excelImportOverMaxHint');
    if (!isAllMode && targetSub && overMaxCount > 0 && !useScale) {
        const subMax = Number(targetSub.maxScore || 100);
        const suggestedBase = maxRawScoreSeen > 50 ? 100 : (maxRawScoreSeen > 20 ? 50 : Math.ceil(maxRawScoreSeen));
        hintBox.style.display = 'block';
        hintBox.innerHTML = `
            <div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:8px;padding:9px 12px;font-size:0.83rem;color:#92400e;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <span>⚠️ រកឃើញពិន្ទុចំនួន <b>${overMaxCount}</b> លើសពិន្ទុពេញមុខវិជ្ជា (${subMax}) — ប្រហែលគ្រូមុខវិជ្ជាដាក់ពិន្ទុពេញ ${suggestedBase}!</span>
                <button type="button" onclick="applyExcelScaleSuggestion(${suggestedBase})" style="background:#f59e0b;color:#fff;border:none;padding:5px 11px;border-radius:6px;font-weight:700;cursor:pointer;font-size:0.82rem;">⚡ បំប្លែងពីពិន្ទុពេញ ${suggestedBase} → ${subMax} ស្វ័យប្រវត្តិ</button>
            </div>`;
    } else {
        hintBox.style.display = 'none';
    }

    // Count stats & render summary pills
    let matchedStudentsCount = 0, unmatchedCount = 0, readyCellCount = 0, skippedExistingCount = 0;
    previewRows.forEach(item => {
        if (item.student) {
            matchedStudentsCount++;
            if (isAllMode) {
                item.multiVals.forEach(mv => {
                    const ex = HR.scoreMap[`${period}_${item.student.id}_${mv.subject.id}`];
                    if (!overwriteExisting && ex !== undefined) skippedExistingCount++;
                    else readyCellCount++;
                });
            } else {
                if (item.willSkipExisting) skippedExistingCount++;
                else readyCellCount++;
            }
        } else {
            unmatchedCount++;
        }
    });

    const pills = document.getElementById('excelImportSummaryPills');
    pills.innerHTML = `
        <span style="background:#dcfce7;color:#166534;border:1px solid #86efac;padding:4px 11px;border-radius:999px;font-weight:800;font-size:0.82rem;">✅ ផ្គូផ្គងត្រូវ៖ ${matchedStudentsCount} / ${previewRows.length} ជួរ</span>
        <span style="background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;padding:4px 11px;border-radius:999px;font-weight:800;font-size:0.82rem;">📝 ប្រឡោះពិន្ទុត្រៀមបញ្ចូល៖ ${readyCellCount}</span>
        ${unmatchedCount > 0 ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:4px 11px;border-radius:999px;font-weight:800;font-size:0.82rem;">⚠️ មិនទាន់ផ្គូផ្គង៖ ${unmatchedCount} (អាចរើសសិស្សផ្ទាល់ខាងក្រោម)</span>` : ''}
        ${skippedExistingCount > 0 ? `<span style="background:#f1f5f9;color:#475569;border:1px solid #cbd5e1;padding:4px 11px;border-radius:999px;font-weight:700;font-size:0.82rem;">⏭️ រក្សាពិន្ទុចាស់ទុក៖ ${skippedExistingCount}</span>` : ''}
    `;

    // Render Preview Table
    const thead = document.getElementById('excelImportPreviewHead');
    const tbody = document.getElementById('excelImportPreviewBody');
    const studentSelectOptsHtml = `<option value="">-- មិនបញ្ចូល / រំលងជួរនេះ --</option>`
        + HR.students.map((st, idx) => `<option value="${st.id}">${idx + 1}. ${esc(st.name)}${st.studentCode ? ' (' + esc(st.studentCode) + ')' : ''}</option>`).join('');

    if (isAllMode) {
        thead.innerHTML = `<tr>
            <th style="width:45px;">ល.រ</th>
            <th>ឈ្មោះក្នុង Excel</th>
            <th>សិស្សក្នុងប្រព័ន្ធ (អាចកែផ្ទាល់)</th>
            <th>ពិន្ទុតាមមុខវិជ្ជា</th>
        </tr>`;
    } else {
        thead.innerHTML = `<tr>
            <th style="width:45px;">ល.រ</th>
            <th>ឈ្មោះក្នុង Excel</th>
            <th>សិស្សក្នុងប្រព័ន្ធ (អាចកែផ្ទាល់)</th>
            <th style="text-align:center;">ពិន្ទុចាស់</th>
            <th style="text-align:center;">ពិន្ទុថ្មីពី Excel</th>
        </tr>`;
    }

    if (previewRows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:#64748b;">រកមិនឃើញជួរទិន្នន័យពិន្ទុទេ — សូមពិនិត្យជួរក្បាលតារាង ឬជួរឈរ «ពិន្ទុ» ខាងលើ!</td></tr>`;
    } else {
        tbody.innerHTML = previewRows.map((item, idx) => {
            const rowBg = !item.student ? '#fffbeb' : (item.method === 'fuzzy' ? '#f5f3ff' : '#ffffff');
            const badgeHtml = item.method === 'code' ? '<span style="color:#047857;font-size:0.74rem;font-weight:700;">✔ តាមអត្តលេខ</span>'
                : item.method === 'exact' || item.method === 'compact' ? '<span style="color:#047857;font-size:0.74rem;font-weight:700;">✔ ត្រូវឈ្មោះ</span>'
                : item.method === 'reversed' ? '<span style="color:#0284c7;font-size:0.74rem;font-weight:700;">✔ ឈ្មោះបញ្ច្រាស</span>'
                : item.method === 'fuzzy' ? `<span style="color:#7c3aed;font-size:0.74rem;font-weight:700;">~ ស្រដៀង ${Math.round(item.confidence * 100)}%</span>`
                : item.method === 'order' ? '<span style="color:#d97706;font-size:0.74rem;font-weight:700;"># តាមលំដាប់ជួរ</span>'
                : item.method === 'manual' ? '<span style="color:#2563eb;font-size:0.74rem;font-weight:700;">✋ គ្រូរើសផ្ទាល់</span>'
                : '<span style="color:#b45309;font-size:0.74rem;font-weight:700;">⚠️ រកមិនឃើញឈ្មោះ</span>';

            const selectedId = item.student ? String(item.student.id) : '';
            const selectHtml = `<select onchange="onExcelImportManualMap(${item.rowIdx}, this.value)" style="width:100%;max-width:260px;padding:4px 7px;border-radius:6px;border:1.5px solid ${item.student ? '#86efac' : '#f59e0b'};font-size:0.82rem;font-family:inherit;background:#fff;">${studentSelectOptsHtml.replace(`value="${selectedId}"`, `value="${selectedId}" selected`)}</select><div>${badgeHtml}</div>`;

            if (isAllMode) {
                const scoresHtml = item.multiVals.map(mv => {
                    return `<span style="display:inline-block;background:${mv.overMax ? '#fee2e2' : '#ecfdf5'};color:${mv.overMax ? '#991b1b' : '#065f46'};border:1px solid ${mv.overMax ? '#fca5a5' : '#a7f3d0'};padding:2px 7px;border-radius:6px;margin:2px;font-size:0.78rem;font-weight:700;">${esc(mv.subject.subjectName)}: ${mv.finalScore}</span>`;
                }).join('');
                return `<tr style="background:${rowBg};">
                    <td style="color:#64748b;font-weight:700;">${idx + 1}</td>
                    <td><div style="font-weight:700;color:#0f172a;">${esc(item.excelName || '(គ្មានឈ្មោះ)')}</div>${item.excelCode ? `<div style="font-size:0.74rem;color:#64748b;">${esc(item.excelCode)}</div>` : ''}</td>
                    <td>${selectHtml}</td>
                    <td>${scoresHtml}</td>
                </tr>`;
            } else {
                const oldTxt = item.existingScore !== undefined ? `<span style="color:#64748b;font-weight:700;">${item.existingScore}</span>` : `<span style="color:#cbd5e1;">—</span>`;
                let newTxt = `<strong style="color:#047857;font-size:0.94rem;">${item.finalScore}</strong>`;
                if (useScale && item.rawScore !== item.finalScore) {
                    newTxt += `<div style="font-size:0.72rem;color:#4f46e5;">(ដើម ${item.rawScore})</div>`;
                } else if (item.isOverMax) {
                    newTxt = `<strong style="color:#dc2626;font-size:0.94rem;">${item.finalScore}</strong><div style="font-size:0.72rem;color:#dc2626;">(ដើម ${item.rawScore} > ពេញ)</div>`;
                }
                if (item.willSkipExisting) {
                    newTxt = `<span style="color:#94a3b8;text-decoration:line-through;">${item.finalScore}</span><div style="font-size:0.72rem;color:#64748b;">រក្សាពិន្ទុចាស់</div>`;
                }
                return `<tr style="background:${rowBg};">
                    <td style="color:#64748b;font-weight:700;">${idx + 1}</td>
                    <td><div style="font-weight:700;color:#0f172a;">${esc(item.excelName || '(គ្មានឈ្មោះ)')}</div>${item.excelCode ? `<div style="font-size:0.74rem;color:#64748b;">${esc(item.excelCode)}</div>` : ''}</td>
                    <td>${selectHtml}</td>
                    <td style="text-align:center;">${oldTxt}</td>
                    <td style="text-align:center;">${newTxt}</td>
                </tr>`;
            }
        }).join('');
    }

    document.getElementById('excelImportPreviewSection').style.display = 'block';
    const applyBtn = document.getElementById('btnApplyExcelScoreImport');
    applyBtn.disabled = readyCellCount === 0;
    applyBtn.textContent = readyCellCount > 0
        ? `✅ បញ្ចូលពិន្ទុ (${readyCellCount} ប្រឡោះ) & រក្សាទុក`
        : '✅ បញ្ចូលពិន្ទុទាំងអស់ & រក្សាទុក';
}

async function applyExcelScoreImport() {
    if (!EXCEL_IMP.workbook || !EXCEL_IMP.previewRows || EXCEL_IMP.previewRows.length === 0) return;
    const subjVal = document.getElementById('excelImportSubjectSelect').value;
    const isAllMode = subjVal === '__ALL_SUBJECTS__';
    const period = document.getElementById('scorePeriodSelect')?.value || 'M1';
    const periodKh = getScorePeriodKhmerLabel(period);
    const overwriteExisting = document.getElementById('excelImportOverwriteExisting').checked;

    // Deduplicate by studentId_subjectId and ONLY send valid non-null numeric scores!
    // Sending ONLY valid scores guarantees zero accidental deletion of other students or subjects.
    const entryMap = new Map();
    const touchedSubjects = new Set();

    EXCEL_IMP.previewRows.forEach(item => {
        if (!item.student) return;
        const sid = Number(item.student.id);
        if (!Number.isFinite(sid) || sid <= 0) return;

        if (isAllMode) {
            (item.multiVals || []).forEach(mv => {
                const subId = Number(mv.subject.id);
                const ex = HR.scoreMap[`${period}_${sid}_${subId}`];
                if (!overwriteExisting && ex !== undefined) return;
                if (typeof mv.finalScore === 'number' && Number.isFinite(mv.finalScore)) {
                    entryMap.set(`${sid}_${subId}`, { studentId: sid, subjectId: subId, score: mv.finalScore });
                    touchedSubjects.add(mv.subject.subjectName);
                }
            });
        } else {
            if (!item.subject || item.willSkipExisting) return;
            const subId = Number(item.subject.id);
            if (typeof item.finalScore === 'number' && Number.isFinite(item.finalScore)) {
                entryMap.set(`${sid}_${subId}`, { studentId: sid, subjectId: subId, score: item.finalScore });
                touchedSubjects.add(item.subject.subjectName);
            }
        }
    });

    const entries = Array.from(entryMap.values());
    if (entries.length === 0) {
        Swal.fire('គ្មានពិន្ទុត្រូវបញ្ចូល', 'មិនមានពិន្ទុដែលផ្គូផ្គងត្រឹមត្រូវសម្រាប់បញ្ចូលទេ!', 'warning');
        return;
    }

    const applyBtn = document.getElementById('btnApplyExcelScoreImport');
    const origText = applyBtn.textContent;
    applyBtn.disabled = true;
    applyBtn.textContent = '⏳ កំពុងបញ្ចូល និងរក្សាទុកពិន្ទុ...';

    try {
        const res = await fetch('/api/homeroom/scores/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                className: HR.className,
                academicYear: HR.academicYear,
                period: period,
                entries: entries
            })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.error || 'មិនអាចរក្សាទុកពិន្ទុបានទេ');
        }

        HR.scores = data.scores || [];
        rebuildScoreMap();
        renderScoreEntryTable();
        renderDashboardAndSubjects();
        closeExcelScoreImportModal();

        const subSummary = Array.from(touchedSubjects).join(', ');
        Swal.fire({
            icon: 'success',
            title: 'បញ្ចូលពិន្ទុពី Excel ជោគជ័យ!',
            html: `<div style="line-height:1.65;">បានបញ្ចូល និងរក្សាទុកពិន្ទុចំនួន <strong style="color:#047857;font-size:1.1rem;">${data.savedCount || entries.length}</strong> ប្រឡោះ<br>សម្រាប់មុខវិជ្ជា៖ <strong>${esc(subSummary)}</strong><br>សម័យប្រឡង៖ <strong>${esc(periodKh)}</strong> (ថ្នាក់ទី ${esc(HR.className)})</div>`,
            confirmButtonText: 'យល់ព្រម',
            confirmButtonColor: '#10b981'
        });
    } catch (err) {
        console.error('Excel score import save error:', err);
        Swal.fire('បរាជ័យ', err.message || 'មានបញ្ហាក្នុងការរក្សាទុកពិន្ទុ!', 'error');
        applyBtn.disabled = false;
        applyBtn.textContent = origText;
    }
}

function initExcelScoreDropzone() {
    const dz = document.getElementById('excelImportDropzone');
    if (!dz) return;
    ['dragenter', 'dragover'].forEach(evt => {
        dz.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(evt => {
        dz.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragover'); });
    });
    dz.addEventListener('drop', (e) => {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleExcelScoreFileSelected(e.dataTransfer.files);
        }
    });
}

// ============================================================
// HOMEROOM YOUTUBE VIDEO TUTORIAL GUIDE (10 EPISODES)
// Pure frontend UI modal — zero database or data modification
// ============================================================
const HOMEROOM_VIDEO_GUIDES = {
    1: {
        part: 1,
        videoId: 'NKM5R8PkFLs',
        url: 'https://youtu.be/NKM5R8PkFLs',
        shortLabel: 'ភាគ ១ • រៀបចំថ្នាក់',
        title: '▶️ ភាគទី ១៖ 🏠 រៀបចំថ្នាក់ & មុខវិជ្ជា (កំណែថ្មី ២០២៧)',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ១ (គំរូមុខវិជ្ជាក្រសួង ចន្ទគតិស្វ័យប្រវត្តិ & ធីកត្រាសាលា ៣៨mm ហត្ថលេខានាយក-គ្រូ)'
    },
    2: {
        part: 2,
        videoId: 'K6kRH6sUFAM',
        url: 'https://youtu.be/K6kRH6sUFAM',
        shortLabel: 'ភាគ ២ • ស្រង់ពិន្ទុ & Excel',
        title: '▶️ ភាគទី ២៖ 📝 ស្រង់ពិន្ទុគ្រប់មុខវិជ្ជា & បញ្ចូលពី Excel',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ២ (ស្រង់ពិន្ទុប្រចាំខែ/ឆមាស 📥 បញ្ចូលពិន្ទុពី Excel & PDF A3)'
    },
    3: {
        part: 3,
        videoId: 'p9Yr1iZ1kz4',
        url: 'https://youtu.be/p9Yr1iZ1kz4',
        shortLabel: 'ភាគ ៣ • ចំណាត់ថ្នាក់ & ប័ណ្ណ',
        title: '▶️ ភាគទី ៣៖ 🏆 ចំណាត់ថ្នាក់ ឆមាស & 🌟 តារាងកិត្តិយស ប័ណ្ណសរសើរ',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ៣ (ចំណាត់ថ្នាក់/ឡើងថ្នាក់/គ្រូមុខវិជ្ជា) & Tab ៤ (តារាងកិត្តិយស & ប័ណ្ណសរសើរ)'
    },
    4: {
        part: 4,
        videoId: 'BM9doOmQ-nk',
        url: 'https://youtu.be/BM9doOmQ-nk',
        shortLabel: 'ភាគ ៤ • ព្រឹត្តិបត្រ & កាតសិស្ស',
        title: '▶️ ភាគទី ៤៖ 📋 ព្រឹត្តិបត្រពិន្ទុ សៀវភៅតាមដាន & 🪪 កាតសិស្ស សលាកបត្រ',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ៥ (សៀវភៅតាមដាន ព្រឹត្តិបត្រ សិក្ខាគារិក) & Tab ៦ (រូបថត កាតសិស្ស សលាកបត្រ)'
    },
    5: {
        part: 5,
        videoId: 'hfAn8Pw9hj4',
        url: 'https://youtu.be/hfAn8Pw9hj4',
        shortLabel: 'ភាគ ៥ • អវត្តមាន & រដ្ឋបាលថ្នាក់',
        title: '▶️ ភាគទី ៥៖ 📅 ស្រង់អវត្តមានតាមខែ & 🧹 វេនសម្អាត ប្លង់តុ យុវជន',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ស្រង់អវត្តមានតាមខែ (សិទ្ធិប្រធានថ្នាក់ & PDF A3) & Tab ៧ (វេនសម្អាត ប្លង់តុ យុវជន)'
    },
    6: {
        part: 6,
        videoId: '7hs4mlz79Oc',
        url: 'https://youtu.be/7hs4mlz79Oc',
        shortLabel: 'ភាគ ៦ • សារពើភ័ណ្ឌ & សៀវភៅ',
        title: '▶️ ភាគទី ៦៖ 📦 សារពើភ័ណ្ឌសម្ភារៈថ្នាក់ & ខ្ចីសៀវភៅពុម្ព',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ៨ (សារពើភ័ណ្ឌសម្ភារៈថ្នាក់ & បញ្ជីខ្ចី-សងសៀវភៅពុម្ពសិស្ស)'
    },
    7: {
        part: 7,
        videoId: 'C4ySqGRZJSc',
        url: 'https://youtu.be/C4ySqGRZJSc',
        shortLabel: 'ភាគ ៧ • ផែនការ (GEIP/ជីព)',
        title: '▶️ ភាគទី ៧៖ 📈 ផែនការ (GEIP/ជីព) — គ្រប់ទម្រង់ផ្លូវការក្រសួងអប់រំ ៦ ទម្រង់',
        tabsDesc: 'គ្របដណ្តប់៖ Tab ៩ (ផែនការសិស្សព្រៀង, ផែនការសិក្សាសិស្ស, ៣ឆ្នាំ, ១ឆ្នាំ៣ខែ, ៦ឆ្នាំ, កិច្ចព្រមព្រៀង ៥ ទំព័រ & កំណត់ហេតុប្រជុំ)'
    },
    8: {
        part: 8,
        videoId: 'GkLPIM910Eg',
        url: 'https://youtu.be/GkLPIM910Eg',
        shortLabel: 'ភាគ ៨ • ប្រវត្តិរូបសិស្ស',
        title: '▶️ ភាគទី ៨៖ 📋 បំពេញប្រវត្តិរូបសិស្ស (EMIS ៤៧ ជួរឈរ & PDF A3 ១ សន្លឹក)',
        tabsDesc: 'គ្របដណ្តប់៖ 📋 បំពេញប្រវត្តិរូបសិស្ស (នាំចូល Excel, បំពេញរួម ១ ឃ្លីក, ដោះអត្តលេខ, ទូរស័ព្ទ Android/iOS & ដោនឡូត PDF/ព្រីន A3 ១ សន្លឹក ៦០ នាក់)'
    },
    9: {
        part: 9,
        videoId: 'K739rOncfAY',
        url: 'https://youtu.be/K739rOncfAY',
        shortLabel: 'ភាគ ៩ • តារាង SEC',
        title: '▶️ ភាគទី ៩៖ 📊 តារាង SEC ដើមឆ្នាំ (A4 បញ្ឈរ) & ចុងឆ្នាំ (A4 ផ្ដេក)',
        tabsDesc: 'គ្របដណ្តប់៖ 📊 តារាងSEC (គណនាស្វ័យប្រវត្តិពីប្រវត្តិរូបសិស្ស & ពិន្ទុឆមាស ១-២, កែតួលេខដោយដៃ, ទូរស័ព្ទ Android/iOS, Export Excel & PDF A4)'
    },
    10: {
        part: 10,
        videoId: 'WFbqtFhQItA',
        url: 'https://youtu.be/WFbqtFhQItA',
        shortLabel: 'ភាគ ១០ • កាលវិភាគ',
        title: '▶️ ភាគទី ១០៖ 🗓️ កាលវិភាគប្រចាំសប្តាហ៍ (A4 បញ្ឈរ & កែតាមថ្ងៃលើទូរស័ព្ទ)',
        tabsDesc: 'គ្របដណ្តប់៖ 🗓️ កាលវិភាគ (វេនព្រឹក/រសៀល, ឈ្មោះគ្រូមុខវិជ្ជាស្វ័យប្រវត្តិ, ត្រាសាលា & ហត្ថលេខា, ប៉ះដាក់ ១ ឃ្លីកលើទូរស័ព្ទ, Excel & PDF A4)'
    }
};

// ==================== TAB: STUDENT PROFILES (បំពេញប្រវត្តិរូបសិស្ស - 47 MOEYS EMIS EXCEL COLUMNS) ====================
const SP_CHECK_FIELDS = [
    // សិស្សពិការ (8)
    { key: 'disMove',            group: 'dis',    label: 'ពិបាកធ្វើចលនា' },
    { key: 'disHear',            group: 'dis',    label: 'ពិបាកក្នុងការស្ដាប់' },
    { key: 'disSpeak',           group: 'dis',    label: 'ពិបាកក្នុងការនិយាយ' },
    { key: 'disSee',             group: 'dis',    label: 'ពិបាកក្នុងការមើល' },
    { key: 'disOrgan',           group: 'dis',    label: 'ពិការសរីរាង្គខាងក្នុង' },
    { key: 'disIntellect',       group: 'dis',    label: 'ពិការសតិបញ្ញា' },
    { key: 'disMental',          group: 'dis',    label: 'ពិបាកខាងផ្លូវចិត្ត' },
    { key: 'disOther',           group: 'dis',    label: 'ពិការផ្សេងៗ(ក្រៅពីខាងលើ)' },
    // ផ្នែកសុខភាព (2)
    { key: 'healthMalnutrition', group: 'health', label: 'ខ្វះអាហារូបត្ថម្ភធ្ងន់ធ្ងរ' },
    { key: 'healthChronic',      group: 'health', label: 'សុខភាព/ជំងឺប្រចាំកាយ' },
    // សិស្សជួបការលំបាក (6)
    { key: 'vulnMigrant',        group: 'vuln',   label: 'មកពីគ្រួសារផ្លាស់ប្ដូរលំនៅ' },
    { key: 'vulnOrphan',         group: 'vuln',   label: 'កុមារកំព្រា' },
    { key: 'vulnHiv',            group: 'vuln',   label: 'កុមាររងគ្រោះដោយHIV/AIDS' },
    { key: 'vulnViolence',       group: 'vuln',   label: 'កុមាររងអំពើហឹង្សាក្នុងគ្រួសារ' },
    { key: 'vulnLabor',          group: 'vuln',   label: 'កុមាររងការកេងប្រវ័ញ្ចពលកម្ម' },
    { key: 'vulnPoor',           group: 'vuln',   label: 'កុមារដែលមកពីគ្រួសារក្រីក្រ' },
    // សម្រាប់ថ្នាក់ទី១ (5)
    { key: 'g1PublicPre',        group: 'g1',     label: 'មត្តេយ្យរដ្ឋ' },
    { key: 'g1PrivatePre',       group: 'g1',     label: 'មត្តេយ្យឯកជន' },
    { key: 'g1CommunityPre',     group: 'g1',     label: 'មត្តេយ្យសហគមន៍' },
    { key: 'g1HomeBased',        group: 'g1',     label: 'ការអប់រំតាមផ្ទះ/តាមខ្នងផ្ទះ' },
    { key: 'g1Readiness',        group: 'g1',     label: 'កម្មវិធីត្រៀមថ្នាក់ទី១' }
];

function ensureStudentProfilesMap() {
    if (!HR.admin.studentProfiles || typeof HR.admin.studentProfiles !== 'object' || Array.isArray(HR.admin.studentProfiles)) {
        HR.admin.studentProfiles = {};
    }
    return HR.admin.studentProfiles;
}

function normalizeSpDateString(val) {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'number' && val > 1000 && val < 80000) {
        // Excel serial date (days since 1899-12-30)
        const utc = new Date(Math.round((val - 25569) * 86400 * 1000));
        if (!isNaN(utc.getTime())) {
            const y = utc.getUTCFullYear();
            const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
            const d = String(utc.getUTCDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }
    }
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) {
        return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    }
    return s;
}

function getStudentProfileObj(stu) {
    const map = ensureStudentProfilesMap();
    const key = String(stu.id);
    const saved = (map[key] && typeof map[key] === 'object') ? map[key] : {};

    const defaultGender = getShortGender(stu.gender);
    const merged = {
        studentCode: saved.studentCode !== undefined ? saved.studentCode : (stu.studentCode || ''),
        name: saved.name !== undefined ? saved.name : (stu.name || ''),
        gender: saved.gender !== undefined ? saved.gender : defaultGender,
        dob: saved.dob !== undefined ? saved.dob : normalizeSpDateString(stu.dob || ''),
        otherNote: saved.otherNote !== undefined ? saved.otherNote : '',
        pobVillage: saved.pobVillage !== undefined ? saved.pobVillage : '',
        pobCommune: saved.pobCommune !== undefined ? saved.pobCommune : '',
        pobDistrict: saved.pobDistrict !== undefined ? saved.pobDistrict : '',
        pobProvince: saved.pobProvince !== undefined ? saved.pobProvince : '',
        fatherName: saved.fatherName !== undefined ? saved.fatherName : (stu.fatherName || ''),
        fatherJob: saved.fatherJob !== undefined ? saved.fatherJob : (stu.fatherOccupation || ''),
        motherName: saved.motherName !== undefined ? saved.motherName : (stu.motherName || ''),
        motherJob: saved.motherJob !== undefined ? saved.motherJob : (stu.motherOccupation || ''),
        addrVillage: saved.addrVillage !== undefined ? saved.addrVillage : (stu.village || ''),
        addrCommune: saved.addrCommune !== undefined ? saved.addrCommune : (stu.commune || ''),
        addrDistrict: saved.addrDistrict !== undefined ? saved.addrDistrict : (stu.district || ''),
        addrProvince: saved.addrProvince !== undefined ? saved.addrProvince : (stu.province || ''),
        newOrRepeat: saved.newOrRepeat !== undefined ? saved.newOrRepeat : '',
        repeatGrade: saved.repeatGrade !== undefined ? saved.repeatGrade : '',
        ethnicMinority: saved.ethnicMinority !== undefined ? saved.ethnicMinority : '',
        promotedFromGrade: saved.promotedFromGrade !== undefined ? saved.promotedFromGrade : '',
        promotedFromSchool: saved.promotedFromSchool !== undefined ? saved.promotedFromSchool : (stu.previousSchool || ''),
        transferredFrom: saved.transferredFrom !== undefined ? saved.transferredFrom : '',
        phone: saved.phone !== undefined ? saved.phone : (stu.phone || ''),
        familyStatus: saved.familyStatus !== undefined ? saved.familyStatus : (stu.scholarshipOrNote || '')
    };
    SP_CHECK_FIELDS.forEach(f => {
        merged[f.key] = Boolean(saved[f.key]);
    });
    return merged;
}

function setStudentProfileDirty(isDirty) {
    const b = document.getElementById('spDirtyBadge');
    if (b) b.style.display = isDirty ? 'inline-flex' : 'none';
}

function updateStudentProfileField(studentId, field, value) {
    const stu = HR.students.find(s => String(s.id) === String(studentId));
    if (!stu) return;
    const map = ensureStudentProfilesMap();
    const key = String(studentId);
    if (!map[key] || typeof map[key] !== 'object') {
        map[key] = getStudentProfileObj(stu);
    }
    map[key][field] = value;
    setStudentProfileDirty(true);
    if (field === 'gender' || field === 'dob' || field === 'pobVillage' || field === 'pobCommune' || field === 'fatherName' || field === 'motherName' || field === 'addrVillage' || field === 'phone' || field === 'name' || field === 'studentCode') {
        refreshStudentProfileSummary();
        refreshStudentProfileMobileCardHeader(studentId);
    }
}

function toggleStudentProfileCheck(studentId, field, cellEl) {
    const stu = HR.students.find(s => String(s.id) === String(studentId));
    if (!stu) return;
    const map = ensureStudentProfilesMap();
    const key = String(studentId);
    if (!map[key] || typeof map[key] !== 'object') {
        map[key] = getStudentProfileObj(stu);
    }
    const nextVal = !Boolean(map[key][field]);
    map[key][field] = nextVal;
    if (cellEl) {
        if (cellEl.classList.contains('sp-mchk-chip')) {
            cellEl.classList.toggle('is-checked', nextVal);
            const icon = cellEl.querySelector('.sp-mchk-ico');
            if (icon) icon.textContent = nextVal ? '✓' : '○';
        } else {
            cellEl.textContent = nextVal ? '✓' : '';
            cellEl.classList.toggle('is-checked', nextVal);
        }
    }
    setStudentProfileDirty(true);
    refreshStudentProfileSummary();
}

function computeStudentProfilesStats() {
    const total = HR.students.length;
    let female = 0;
    let male = 0;
    let filledDob = 0;
    let filledPob = 0;
    let filledParent = 0;
    let anyDis = 0;
    let anyHealth = 0;
    let anyVuln = 0;
    const checkCounts = {};
    SP_CHECK_FIELDS.forEach(f => { checkCounts[f.key] = 0; });

    HR.students.forEach(stu => {
        const p = getStudentProfileObj(stu);
        if (p.gender === 'ស') female++;
        else male++;
        if (String(p.dob || '').trim()) filledDob++;
        if (String(p.pobVillage || p.pobCommune || p.pobDistrict || p.pobProvince || '').trim()) filledPob++;
        if (String(p.fatherName || p.motherName || '').trim()) filledParent++;

        let hasD = false, hasH = false, hasV = false;
        SP_CHECK_FIELDS.forEach(f => {
            if (p[f.key]) {
                checkCounts[f.key]++;
                if (f.group === 'dis') hasD = true;
                else if (f.group === 'health') hasH = true;
                else if (f.group === 'vuln') hasV = true;
            }
        });
        if (hasD) anyDis++;
        if (hasH) anyHealth++;
        if (hasV) anyVuln++;
    });

    return { total, female, male, filledDob, filledPob, filledParent, anyDis, anyHealth, anyVuln, checkCounts };
}

function refreshStudentProfileSummary() {
    const st = computeStudentProfilesStats();
    const kpi = document.getElementById('spKpiStrip');
    if (kpi) {
        kpi.innerHTML = `
            <span class="sp-kpi-pill" style="background:#eff6ff;border-color:#bfdbfe;color:#1e3a8a;">👥 សិស្សសរុប៖ <b>${st.total}</b> នាក់</span>
            <span class="sp-kpi-pill" style="background:#fdf2f8;border-color:#fbcfe8;color:#9d174d;">👧 ស្រី (ស)៖ <b>${st.female}</b></span>
            <span class="sp-kpi-pill" style="background:#ecfeff;border-color:#a5f3fc;color:#155e75;">👦 ប្រុស (ប)៖ <b>${st.male}</b></span>
            <span class="sp-kpi-pill" style="background:#f0fdf4;border-color:#bbf7d0;color:#166534;">📅 មានថ្ងៃកំណើត៖ <b>${st.filledDob}/${st.total}</b></span>
            <span class="sp-kpi-pill" style="background:#f0fdf4;border-color:#bbf7d0;color:#166534;">👨‍👩‍👧 មានឪពុកម្ដាយ៖ <b>${st.filledParent}/${st.total}</b></span>
            <span class="sp-kpi-pill" style="background:#fff1f2;border-color:#fecdd3;color:#9f1239;">♿ សិស្សពិការ៖ <b>${st.anyDis}</b></span>
            <span class="sp-kpi-pill" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46;">🏥 សុខភាព៖ <b>${st.anyHealth}</b></span>
            <span class="sp-kpi-pill" style="background:#fffbeb;border-color:#fde68a;color:#92400e;">🤝 ជួបការលំបាក៖ <b>${st.anyVuln}</b></span>
        `;
    }
    const elTotal = document.getElementById('spFootTotal');
    const elFemale = document.getElementById('spFootFemale');
    const elDob = document.getElementById('spFootDob');
    const elPob = document.getElementById('spFootPob');
    if (elTotal) elTotal.textContent = st.total;
    if (elFemale) elFemale.textContent = `ស:${st.female}`;
    if (elDob) elDob.textContent = st.filledDob;
    if (elPob) elPob.textContent = st.filledPob;
    SP_CHECK_FIELDS.forEach(f => {
        const cell = document.getElementById(`spFootChk_${f.key}`);
        if (cell) cell.textContent = st.checkCounts[f.key] > 0 ? st.checkCounts[f.key] : '';
    });
}

let SP_VIEW_MODE_USER = null; // null = auto (CARDS on <=768px, TABLE on desktop)
let SP_MOBILE_FILTER = 'ALL'; // 'ALL' | 'INCOMPLETE' | 'COMPLETE'
let SP_EXPANDED_STUDENT_ID = null;

function getEffectiveStudentProfilesViewMode() {
    if (SP_VIEW_MODE_USER === 'CARDS' || SP_VIEW_MODE_USER === 'TABLE') return SP_VIEW_MODE_USER;
    return (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'CARDS' : 'TABLE';
}

function setStudentProfilesViewMode(mode) {
    SP_VIEW_MODE_USER = (mode === 'CARDS') ? 'CARDS' : 'TABLE';
    renderStudentProfilesTab();
}

function syncStudentProfilesViewChrome(mode) {
    const btnCards = document.getElementById('spBtnViewCards');
    const btnTable = document.getElementById('spBtnViewTable');
    const hintEl = document.getElementById('spTableHintText');
    const jumpEl = document.getElementById('spJumpGroup');
    if (btnCards) btnCards.classList.toggle('active', mode === 'CARDS');
    if (btnTable) btnTable.classList.toggle('active', mode === 'TABLE');
    if (hintEl) hintEl.style.display = (mode === 'TABLE') ? '' : 'none';
    if (jumpEl) jumpEl.style.display = (mode === 'TABLE') ? '' : 'none';
}

function computeStudentProfileCompletion(p) {
    let filled = 0;
    if (String(p.studentCode || '').trim()) filled++;
    if (String(p.dob || '').trim()) filled++;
    if (String(p.pobVillage || p.pobCommune || p.pobDistrict || p.pobProvince || '').trim()) filled++;
    if (String(p.fatherName || p.motherName || '').trim()) filled++;
    if (String(p.addrVillage || p.addrCommune || p.addrDistrict || p.addrProvince || '').trim()) filled++;
    if (String(p.phone || '').trim()) filled++;
    return { filled, total: 6, isComplete: filled >= 4 };
}

function refreshStudentProfileMobileCardHeader(studentId) {
    const card = document.querySelector(`.sp-mcard[data-sid="${studentId}"]`);
    if (!card) return;
    const stu = (HR.students || []).find(s => String(s.id) === String(studentId));
    if (!stu) return;
    const p = getStudentProfileObj(stu);
    const prog = computeStudentProfileCompletion(p);
    card.setAttribute('data-search', `${p.name || ''} ${p.studentCode || ''} ${p.fatherName || ''} ${p.motherName || ''}`.toLowerCase());
    card.setAttribute('data-complete', prog.isComplete ? '1' : '0');
    const nameEl = card.querySelector('.sp-mcard-name');
    if (nameEl) nameEl.textContent = p.name || '(គ្មានឈ្មោះ)';
    const metaEl = card.querySelector('.sp-mcard-meta');
    if (metaEl) {
        const isF = p.gender === 'ស';
        const dobTxt = normalizeSpDateString(p.dob);
        const showCode = !isSpStudentCodeHidden() && p.studentCode;
        metaEl.innerHTML = `
            <span class="sp-mgender-pill ${isF ? 'is-f' : 'is-m'}">${isF ? '👧 ស្រី' : '👦 ប្រុស'}</span>
            ${showCode ? `<span>អត្តលេខ៖ <b>${esc(p.studentCode)}</b></span>` : ''}
            ${dobTxt ? `<span>📅 ${esc(dobTxt)}</span>` : '<span style="color:#b45309;">⚠️ គ្មានថ្ងៃកំណើត</span>'}
        `;
    }
    const progEl = card.querySelector('.sp-mprog-pill');
    if (progEl) {
        progEl.className = `sp-mprog-pill ${prog.isComplete ? 'is-done' : 'is-part'}`;
        progEl.textContent = prog.isComplete ? `✓ ${prog.filled}/${prog.total}` : `${prog.filled}/${prog.total}`;
    }
}

function buildStudentProfileMobileCardBodyHtml(stu) {
    const p = getStudentProfileObj(stu);
    const sid = stu.id;
    const renderCheckGroup = (groupKey, title, colorHex) => {
        const items = SP_CHECK_FIELDS.filter(f => f.group === groupKey);
        return `
            <div class="sp-mchk-group">
                <div class="sp-mchk-title" style="color:${colorHex};">${esc(title)}</div>
                <div class="sp-mchk-grid">
                    ${items.map(f => {
                        const on = Boolean(p[f.key]);
                        return `<button type="button" class="sp-mchk-chip grp-${groupKey} ${on ? 'is-checked' : ''}" onclick="toggleStudentProfileCheck(${sid}, '${f.key}', this)">
                            <span class="sp-mchk-ico">${on ? '✓' : '○'}</span>
                            <span>${esc(f.label)}</span>
                        </button>`;
                    }).join('')}
                </div>
            </div>
        `;
    };

    return `
        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr"><span>👤 ព័ត៌មានទូទៅ</span></div>
            <div class="sp-mcard-grid">
                <div class="sp-mfield sp-mfield-full">
                    <label>គោត្តនាម-នាម (អក្សរខ្មែរ)</label>
                    <input type="text" value="${esc(p.name)}" oninput="updateStudentProfileField(${sid},'name',this.value)">
                </div>
                <div class="sp-mfield">
                    <label>អត្តលេខសិស្ស</label>
                    ${isSpStudentCodeHidden()
                        ? `<input type="text" class="sp-code-hidden" value="" placeholder="បានដោះចេញ (ទុកទទេបំពេញក្រៅ)" disabled>`
                        : `<input type="text" value="${esc(p.studentCode)}" oninput="updateStudentProfileField(${sid},'studentCode',this.value)">`}
                </div>
                <div class="sp-mfield">
                    <label>ភេទ</label>
                    <select onchange="updateStudentProfileField(${sid},'gender',this.value)">
                        <option value="ប" ${p.gender !== 'ស' ? 'selected' : ''}>ប (ប្រុស)</option>
                        <option value="ស" ${p.gender === 'ស' ? 'selected' : ''}>ស (ស្រី)</option>
                    </select>
                </div>
                <div class="sp-mfield">
                    <label>ថ្ងៃខែឆ្នាំកំណើត</label>
                    <input type="date" value="${esc(normalizeSpDateString(p.dob))}" oninput="updateStudentProfileField(${sid},'dob',this.value)">
                </div>
                <div class="sp-mfield">
                    <label>ផ្សេងៗ</label>
                    <input type="text" value="${esc(p.otherNote)}" oninput="updateStudentProfileField(${sid},'otherNote',this.value)">
                </div>
            </div>
        </div>

        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr">
                <span>📍 ទីកន្លែងកំណើត</span>
                <button type="button" class="btn btn-outline btn-sm" style="min-height:32px;padding:4px 8px;font-size:0.74rem;" onclick="copyBirthplaceToAddressForStudent(${sid})">📋 ចម្លង→ទីលំនៅ</button>
            </div>
            <div class="sp-mcard-grid">
                <div class="sp-mfield"><label>ភូមិ</label><input type="text" value="${esc(p.pobVillage)}" oninput="updateStudentProfileField(${sid},'pobVillage',this.value)"></div>
                <div class="sp-mfield"><label>ឃុំ/សង្កាត់</label><input type="text" value="${esc(p.pobCommune)}" oninput="updateStudentProfileField(${sid},'pobCommune',this.value)"></div>
                <div class="sp-mfield"><label>ស្រុក/ក្រុង</label><input type="text" value="${esc(p.pobDistrict)}" oninput="updateStudentProfileField(${sid},'pobDistrict',this.value)"></div>
                <div class="sp-mfield"><label>ខេត្ត/រាជធានី</label><input type="text" value="${esc(p.pobProvince)}" oninput="updateStudentProfileField(${sid},'pobProvince',this.value)"></div>
            </div>
        </div>

        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr"><span>👨‍👩‍👧 ព័ត៌មានឪពុកម្ដាយ</span></div>
            <div class="sp-mcard-grid">
                <div class="sp-mfield"><label>ឈ្មោះឪពុក</label><input type="text" value="${esc(p.fatherName)}" oninput="updateStudentProfileField(${sid},'fatherName',this.value)"></div>
                <div class="sp-mfield"><label>មុខរបរឪពុក</label><input type="text" list="spJobSuggestions" value="${esc(p.fatherJob)}" oninput="updateStudentProfileField(${sid},'fatherJob',this.value)"></div>
                <div class="sp-mfield"><label>ឈ្មោះម្ដាយ</label><input type="text" value="${esc(p.motherName)}" oninput="updateStudentProfileField(${sid},'motherName',this.value)"></div>
                <div class="sp-mfield"><label>មុខរបរម្ដាយ</label><input type="text" list="spJobSuggestions" value="${esc(p.motherJob)}" oninput="updateStudentProfileField(${sid},'motherJob',this.value)"></div>
            </div>
        </div>

        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr"><span>🏠 ទីលំនៅបច្ចុប្បន្ន</span></div>
            <div class="sp-mcard-grid">
                <div class="sp-mfield"><label>ភូមិ</label><input type="text" value="${esc(p.addrVillage)}" oninput="updateStudentProfileField(${sid},'addrVillage',this.value)"></div>
                <div class="sp-mfield"><label>ឃុំ/សង្កាត់</label><input type="text" value="${esc(p.addrCommune)}" oninput="updateStudentProfileField(${sid},'addrCommune',this.value)"></div>
                <div class="sp-mfield"><label>ស្រុក/ក្រុង</label><input type="text" value="${esc(p.addrDistrict)}" oninput="updateStudentProfileField(${sid},'addrDistrict',this.value)"></div>
                <div class="sp-mfield"><label>ខេត្ត/រាជធានី</label><input type="text" value="${esc(p.addrProvince)}" oninput="updateStudentProfileField(${sid},'addrProvince',this.value)"></div>
            </div>
        </div>

        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr"><span>🏫 ការសិក្សា &amp; ទំនាក់ទំនង</span></div>
            <div class="sp-mcard-grid">
                <div class="sp-mfield"><label>សិស្សថ្មី/ត្រួត</label><input type="text" list="spStatusSuggestions" value="${esc(p.newOrRepeat)}" oninput="updateStudentProfileField(${sid},'newOrRepeat',this.value)"></div>
                <div class="sp-mfield"><label>ត្រួតថ្នាក់ទី</label><input type="text" value="${esc(p.repeatGrade)}" oninput="updateStudentProfileField(${sid},'repeatGrade',this.value)"></div>
                <div class="sp-mfield"><label>ជនជាតិភាគតិច</label><input type="text" list="spEthnicSuggestions" value="${esc(p.ethnicMinority)}" oninput="updateStudentProfileField(${sid},'ethnicMinority',this.value)"></div>
                <div class="sp-mfield"><label>ឡើងមកពីថ្នាក់ទី</label><input type="text" value="${esc(p.promotedFromGrade)}" oninput="updateStudentProfileField(${sid},'promotedFromGrade',this.value)"></div>
                <div class="sp-mfield"><label>ឡើងមកពីសាលា</label><input type="text" value="${esc(p.promotedFromSchool)}" oninput="updateStudentProfileField(${sid},'promotedFromSchool',this.value)"></div>
                <div class="sp-mfield"><label>ផ្ទេរមកពី</label><input type="text" value="${esc(p.transferredFrom)}" oninput="updateStudentProfileField(${sid},'transferredFrom',this.value)"></div>
                <div class="sp-mfield"><label>លេខទូរសព្ទ</label><input type="tel" inputmode="tel" value="${esc(p.phone)}" oninput="updateStudentProfileField(${sid},'phone',this.value)"></div>
                <div class="sp-mfield"><label>ស្ថានភាពគ្រួសារ</label><input type="text" list="spFamilySuggestions" value="${esc(p.familyStatus)}" oninput="updateStudentProfileField(${sid},'familyStatus',this.value)"></div>
            </div>
        </div>

        <div class="sp-mcard-sec">
            <div class="sp-mcard-sec-hdr"><span>✅ ស្ថានភាពពិសេស (ចុចដើម្បីធីក ✓)</span></div>
            ${renderCheckGroup('dis', '♿ សិស្សពិការ', '#9f1239')}
            ${renderCheckGroup('health', '🏥 ផ្នែកសុខភាព', '#065f46')}
            ${renderCheckGroup('vuln', '🤝 សិស្សជួបការលំបាក', '#92400e')}
            ${renderCheckGroup('g1', '🎒 សម្រាប់ថ្នាក់ទី១', '#3730a3')}
        </div>

        <div class="sp-mcard-foot">
            <button type="button" class="btn btn-outline btn-sm" onclick="openAdjacentStudentProfileCard(${sid}, -1)">⬅️ សិស្សមុន</button>
            <button type="button" class="btn btn-success btn-sm" onclick="saveStudentProfiles()">💾 រក្សាទុក</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="openAdjacentStudentProfileCard(${sid}, 1)">សិស្សបន្ទាប់ ➡️</button>
        </div>
    `;
}

function toggleStudentProfileMobileCard(studentId, forceOpen) {
    const targetId = String(studentId);
    const cards = document.querySelectorAll('#spMobileCardsList .sp-mcard');
    const wasOpen = (String(SP_EXPANDED_STUDENT_ID || '') === targetId);
    const willOpen = (forceOpen === true) ? true : !wasOpen;
    SP_EXPANDED_STUDENT_ID = willOpen ? targetId : null;

    cards.forEach(card => {
        const cid = card.getAttribute('data-sid');
        const body = card.querySelector('.sp-mcard-body');
        if (cid === targetId && willOpen) {
            card.classList.add('is-open');
            if (body) {
                const stu = (HR.students || []).find(s => String(s.id) === targetId);
                if (stu) body.innerHTML = buildStudentProfileMobileCardBodyHtml(stu);
                body.style.display = 'flex';
            }
        } else {
            card.classList.remove('is-open');
            if (body) {
                body.style.display = 'none';
                body.innerHTML = '';
            }
        }
    });

    if (willOpen) {
        const opened = document.querySelector(`.sp-mcard[data-sid="${targetId}"]`);
        if (opened) {
            requestAnimationFrame(() => opened.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
        }
    }
}

function openAdjacentStudentProfileCard(currentId, delta) {
    const visibleCards = Array.from(document.querySelectorAll('#spMobileCardsList .sp-mcard'))
        .filter(c => c.style.display !== 'none');
    if (visibleCards.length === 0) return;
    const idx = visibleCards.findIndex(c => c.getAttribute('data-sid') === String(currentId));
    const nextIdx = Math.max(0, Math.min(visibleCards.length - 1, (idx < 0 ? 0 : idx) + delta));
    const nextSid = visibleCards[nextIdx].getAttribute('data-sid');
    toggleStudentProfileMobileCard(nextSid, true);
}

function copyBirthplaceToAddressForStudent(studentId) {
    const stu = (HR.students || []).find(s => String(s.id) === String(studentId));
    if (!stu) return;
    const map = ensureStudentProfilesMap();
    const p = getStudentProfileObj(stu);
    p.addrVillage = p.pobVillage || p.addrVillage;
    p.addrCommune = p.pobCommune || p.addrCommune;
    p.addrDistrict = p.pobDistrict || p.addrDistrict;
    p.addrProvince = p.pobProvince || p.addrProvince;
    map[String(studentId)] = p;
    setStudentProfileDirty(true);
    refreshStudentProfileSummary();
    refreshStudentProfileMobileCardHeader(studentId);
    toggleStudentProfileMobileCard(studentId, true);
}

function setStudentProfilesMobileFilter(filter) {
    SP_MOBILE_FILTER = filter || 'ALL';
    document.querySelectorAll('.sp-mfilter-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-filter') === SP_MOBILE_FILTER);
    });
    const q = document.getElementById('spSearchInput')?.value || '';
    filterStudentProfilesRows(q);
}

function renderStudentProfilesMobileCards(area) {
    let completeCount = 0;
    let incompleteCount = 0;
    const cardsHtml = HR.students.map((stu, idx) => {
        const p = getStudentProfileObj(stu);
        const prog = computeStudentProfileCompletion(p);
        if (prog.isComplete) completeCount++; else incompleteCount++;
        const isOpen = String(SP_EXPANDED_STUDENT_ID || '') === String(stu.id);
        const isF = p.gender === 'ស';
        const dobTxt = normalizeSpDateString(p.dob);
        const searchStr = `${p.name || ''} ${p.studentCode || ''} ${p.fatherName || ''} ${p.motherName || ''}`.toLowerCase();
        const showCode = !isSpStudentCodeHidden() && p.studentCode;
        return `
            <div class="sp-mcard ${isOpen ? 'is-open' : ''}" data-sid="${stu.id}" data-search="${esc(searchStr)}" data-complete="${prog.isComplete ? '1' : '0'}">
                <button type="button" class="sp-mcard-head" onclick="toggleStudentProfileMobileCard(${stu.id})">
                    <span class="sp-mcard-idx">${idx + 1}</span>
                    <span class="sp-mcard-info">
                        <span class="sp-mcard-name" style="display:block;">${esc(p.name || '(គ្មានឈ្មោះ)')}</span>
                        <span class="sp-mcard-meta">
                            <span class="sp-mgender-pill ${isF ? 'is-f' : 'is-m'}">${isF ? '👧 ស្រី' : '👦 ប្រុស'}</span>
                            ${showCode ? `<span>អត្តលេខ៖ <b>${esc(p.studentCode)}</b></span>` : ''}
                            ${dobTxt ? `<span>📅 ${esc(dobTxt)}</span>` : '<span style="color:#b45309;">⚠️ គ្មានថ្ងៃកំណើត</span>'}
                        </span>
                    </span>
                    <span class="sp-mprog-pill ${prog.isComplete ? 'is-done' : 'is-part'}">${prog.isComplete ? '✓ ' : ''}${prog.filled}/${prog.total}</span>
                    <span class="sp-mcard-chev">▾</span>
                </button>
                <div class="sp-mcard-body" style="display:${isOpen ? 'flex' : 'none'};">
                    ${isOpen ? buildStudentProfileMobileCardBodyHtml(stu) : ''}
                </div>
            </div>
        `;
    }).join('');

    area.innerHTML = `
        <div class="sp-mobile-cards-wrap no-print" id="spMobileCardsWrap">
            <div class="sp-mobile-filter-bar">
                <button type="button" class="sp-mfilter-pill ${SP_MOBILE_FILTER === 'ALL' ? 'active' : ''}" data-filter="ALL" onclick="setStudentProfilesMobileFilter('ALL')">👥 ទាំងអស់ (${HR.students.length})</button>
                <button type="button" class="sp-mfilter-pill ${SP_MOBILE_FILTER === 'INCOMPLETE' ? 'active' : ''}" data-filter="INCOMPLETE" onclick="setStudentProfilesMobileFilter('INCOMPLETE')">⚠️ មិនទាន់គ្រប់ (${incompleteCount})</button>
                <button type="button" class="sp-mfilter-pill ${SP_MOBILE_FILTER === 'COMPLETE' ? 'active' : ''}" data-filter="COMPLETE" onclick="setStudentProfilesMobileFilter('COMPLETE')">✅ បំពេញរួច (${completeCount})</button>
            </div>
            <div id="spMobileCardsList" style="display:flex;flex-direction:column;gap:8px;">
                ${cardsHtml}
            </div>
        </div>
    `;
}

function syncStudentProfileStickyCols() {
    const tbl = document.getElementById('spExcelTable');
    if (!tbl) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
    const c1 = tbl.querySelector('thead th.sp-sticky-1');
    const c2 = tbl.querySelector('thead th.sp-sticky-2');
    if (isMobile) {
        tbl.style.setProperty('--sp-col-2-left', '0px');
        tbl.style.setProperty('--sp-col-3-left', '0px');
    } else if (c1 && c2) {
        const w1 = c1.getBoundingClientRect().width;
        const w2 = c2.getBoundingClientRect().width;
        if (w1 > 0) {
            tbl.style.setProperty('--sp-col-2-left', w1 + 'px');
            if (w2 > 0) tbl.style.setProperty('--sp-col-3-left', (w1 + w2) + 'px');
        }
    }
    const r1 = tbl.querySelector('thead tr.sp-head-r1');
    const r2 = tbl.querySelector('thead tr.sp-head-r2');
    if (r1) {
        const h1 = r1.getBoundingClientRect().height;
        if (h1 > 0) {
            tbl.style.setProperty('--sp-head-r2-top', h1 + 'px');
            if (r2) {
                const h2 = r2.getBoundingClientRect().height;
                tbl.style.setProperty('--sp-head-r3-top', (h1 + h2) + 'px');
            }
        }
    }
}

function jumpToStudentProfileCol(thId) {
    const wrap = document.getElementById('spTableWrap');
    const th = document.getElementById(thId);
    if (!wrap || !th) return;
    const tbl = document.getElementById('spExcelTable');
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
    const c1 = tbl?.querySelector('thead th.sp-sticky-1');
    const c2 = tbl?.querySelector('thead th.sp-sticky-2');
    const c3 = tbl?.querySelector('thead th.sp-sticky-3');
    const stickyW = isMobile
        ? (c3?.offsetWidth || 124)
        : ((c1?.offsetWidth || 44) + (c2?.offsetWidth || 96) + (c3?.offsetWidth || 176));
    const targetLeft = Math.max(0, th.offsetLeft - stickyW);
    wrap.scrollTo({ left: targetLeft, behavior: 'smooth' });
}

function filterStudentProfilesRows(query) {
    const q = String(query || '').trim().toLowerCase();
    document.querySelectorAll('#spExcelBody tr.sp-row').forEach(tr => {
        const hay = (tr.getAttribute('data-search') || '').toLowerCase();
        tr.style.display = (!q || hay.includes(q)) ? '' : 'none';
    });
    document.querySelectorAll('#spMobileCardsList .sp-mcard').forEach(card => {
        const hay = (card.getAttribute('data-search') || '').toLowerCase();
        const isComp = card.getAttribute('data-complete') === '1';
        const matchText = !q || hay.includes(q);
        const matchFilter = SP_MOBILE_FILTER === 'ALL'
            || (SP_MOBILE_FILTER === 'COMPLETE' && isComp)
            || (SP_MOBILE_FILTER === 'INCOMPLETE' && !isComp);
        card.style.display = (matchText && matchFilter) ? '' : 'none';
    });
}

function isSpStudentCodeHidden() {
    return Boolean(HR.admin && HR.admin.config && HR.admin.config.spHideStudentCode === true);
}

function syncSpHideCodeToggleUi() {
    const wrap = document.getElementById('spHideCodeWrap');
    const chk = document.getElementById('spHideCodeChk');
    const hidden = isSpStudentCodeHidden();
    if (wrap) wrap.classList.toggle('is-active', hidden);
    if (chk) chk.checked = hidden;
}

async function toggleSpHideStudentCode(hide) {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    HR.admin.config.spHideStudentCode = Boolean(hide);
    syncSpHideCodeToggleUi();
    renderStudentProfilesTab();
    try {
        await saveAdminField('configJson', JSON.stringify(HR.admin.config), true);
    } catch (_) {}
}

function renderStudentProfilesTab(forceTableMode) {
    const area = document.getElementById('studentProfilesArea');
    if (!area) return;
    syncSpHideCodeToggleUi();

    const printHdr = document.getElementById('spPrintHeader');
    if (printHdr) {
        printHdr.innerHTML = getOfficialHeader('បញ្ជីប្រវត្តិរូបសិស្សប្រចាំថ្នាក់', `ថ្នាក់ទី ${HR.className}`);
    }

    const viewMode = forceTableMode ? 'TABLE' : getEffectiveStudentProfilesViewMode();
    syncStudentProfilesViewChrome(viewMode);

    if (!HR.students || HR.students.length === 0) {
        area.innerHTML = `<div style="text-align:center;padding:36px;color:#64748b;font-weight:700;">មិនទាន់មានឈ្មោះសិស្សក្នុងថ្នាក់ «${esc(HR.className)}» នៅឡើយទេ — សូមបន្ថែមឈ្មោះសិស្សក្នុងម៉ឺនុយ «សិស្សានុសិស្ស» ជាមុនសិន។</div>`;
        refreshStudentProfileSummary();
        return;
    }

    if (viewMode === 'CARDS') {
        renderStudentProfilesMobileCards(area);
        refreshStudentProfileSummary();
        const searchVal = document.getElementById('spSearchInput')?.value || '';
        filterStudentProfilesRows(searchVal);
        return;
    }

    const grp2Headers = SP_CHECK_FIELDS.map(f => {
        const cls = f.group === 'dis' ? 'sp-sub-dis' : f.group === 'health' ? 'sp-sub-health' : f.group === 'vuln' ? 'sp-sub-vuln' : 'sp-sub-g1';
        return `<th rowspan="2" class="${cls}">${esc(f.label)}</th>`;
    }).join('');

    const hideCode = isSpStudentCodeHidden();
    const rowsHtml = HR.students.map((stu, idx) => {
        const p = getStudentProfileObj(stu);
        const sid = stu.id;
        const chkTds = SP_CHECK_FIELDS.map(f => {
            const on = Boolean(p[f.key]);
            return `<td class="sp-chk-cell ${on ? 'is-checked' : ''}" title="${esc(f.label)}" onclick="toggleStudentProfileCheck(${sid}, '${f.key}', this)">${on ? '✓' : ''}</td>`;
        }).join('');

        return `<tr class="sp-row" data-search="${esc((p.name || '') + ' ' + (p.studentCode || '') + ' ' + (p.fatherName || '') + ' ' + (p.motherName || ''))}">
            <td class="sp-sticky-1" style="font-weight:400;color:#000000;">${idx + 1}</td>
            <td class="sp-sticky-2">${hideCode
                ? `<input type="text" size="1" class="sp-inp sp-inp-sm sp-code-hidden" style="text-align:center;font-weight:400;" value="" placeholder="ទុកទទេ" disabled title="បានដោះអត្តលេខចេញសម្រាប់បំពេញក្រៅ">`
                : `<input type="text" size="1" class="sp-inp sp-inp-sm" style="text-align:center;font-weight:400;" value="${esc(p.studentCode)}" oninput="updateStudentProfileField(${sid},'studentCode',this.value)">`}</td>
            <td class="sp-sticky-3"><input type="text" size="1" class="sp-inp sp-inp-lg" style="font-weight:400;color:#000000;" value="${esc(p.name)}" oninput="updateStudentProfileField(${sid},'name',this.value)"></td>
            <td>
                <select class="sp-sel sp-sel-gender" onchange="updateStudentProfileField(${sid},'gender',this.value)">
                    <option value="ប" ${p.gender !== 'ស' ? 'selected' : ''}>ប</option>
                    <option value="ស" ${p.gender === 'ស' ? 'selected' : ''}>ស</option>
                </select>
            </td>
            <td><input type="date" class="sp-inp sp-inp-date" value="${esc(normalizeSpDateString(p.dob))}" oninput="updateStudentProfileField(${sid},'dob',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" value="${esc(p.otherNote)}" oninput="updateStudentProfileField(${sid},'otherNote',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.pobVillage)}" oninput="updateStudentProfileField(${sid},'pobVillage',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.pobCommune)}" oninput="updateStudentProfileField(${sid},'pobCommune',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" value="${esc(p.pobDistrict)}" oninput="updateStudentProfileField(${sid},'pobDistrict',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.pobProvince)}" oninput="updateStudentProfileField(${sid},'pobProvince',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.fatherName)}" oninput="updateStudentProfileField(${sid},'fatherName',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" list="spJobSuggestions" value="${esc(p.fatherJob)}" oninput="updateStudentProfileField(${sid},'fatherJob',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.motherName)}" oninput="updateStudentProfileField(${sid},'motherName',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" list="spJobSuggestions" value="${esc(p.motherJob)}" oninput="updateStudentProfileField(${sid},'motherJob',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.addrVillage)}" oninput="updateStudentProfileField(${sid},'addrVillage',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.addrCommune)}" oninput="updateStudentProfileField(${sid},'addrCommune',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" value="${esc(p.addrDistrict)}" oninput="updateStudentProfileField(${sid},'addrDistrict',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.addrProvince)}" oninput="updateStudentProfileField(${sid},'addrProvince',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" list="spStatusSuggestions" value="${esc(p.newOrRepeat)}" oninput="updateStudentProfileField(${sid},'newOrRepeat',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" style="text-align:center;" value="${esc(p.repeatGrade)}" oninput="updateStudentProfileField(${sid},'repeatGrade',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" list="spEthnicSuggestions" style="text-align:center;" value="${esc(p.ethnicMinority)}" oninput="updateStudentProfileField(${sid},'ethnicMinority',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-sm" style="text-align:center;" value="${esc(p.promotedFromGrade)}" oninput="updateStudentProfileField(${sid},'promotedFromGrade',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.promotedFromSchool)}" oninput="updateStudentProfileField(${sid},'promotedFromSchool',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.transferredFrom)}" oninput="updateStudentProfileField(${sid},'transferredFrom',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" value="${esc(p.phone)}" oninput="updateStudentProfileField(${sid},'phone',this.value)"></td>
            <td><input type="text" size="1" class="sp-inp sp-inp-md" list="spFamilySuggestions" value="${esc(p.familyStatus)}" oninput="updateStudentProfileField(${sid},'familyStatus',this.value)"></td>
            ${chkTds}
        </tr>`;
    }).join('');

    const footChkTds = SP_CHECK_FIELDS.map(f => `<td id="spFootChk_${f.key}"></td>`).join('');

    area.innerHTML = `
        <div class="sp-table-wrap" id="spTableWrap">
            <table class="sp-excel-table" id="spExcelTable">
                <thead>
                    <tr class="sp-grp-row sp-head-r1">
                        <th rowspan="3" class="sp-sticky-1">ល-រ</th>
                        <th rowspan="3" class="sp-sticky-2">អត្តលេខ</th>
                        <th rowspan="2" class="sp-sticky-3">គោត្តនាម-នាម</th>
                        <th rowspan="3" class="sp-grp-basic">ភេទ</th>
                        <th rowspan="3" class="sp-grp-basic">ថ្ងៃខែឆ្នាំកំណើត</th>
                        <th rowspan="3" class="sp-grp-basic">ផ្សេងៗ</th>
                        <th colspan="4" rowspan="2" id="spColBirth" class="sp-grp-basic">ទីកន្លែងកំណើត</th>
                        <th rowspan="3" id="spColParents" class="sp-grp-basic">ឈ្មោះឪពុក</th>
                        <th rowspan="3" class="sp-grp-basic">មុខរបរ</th>
                        <th rowspan="3" class="sp-grp-basic">ឈ្មោះម្ដាយ</th>
                        <th rowspan="3" class="sp-grp-basic">មុខរបរ</th>
                        <th colspan="4" rowspan="2" class="sp-grp-basic">ទីលំនៅបច្ចុប្បន្ន</th>
                        <th rowspan="3" id="spColStudy" class="sp-grp-basic">សិស្សថ្មី/ត្រួត</th>
                        <th rowspan="3" class="sp-grp-basic">ត្រួតថ្នាក់ទី</th>
                        <th rowspan="3" class="sp-grp-basic">សិស្សជនជាតិ<br>ភាគតិច</th>
                        <th rowspan="3" class="sp-grp-basic">ឡើងមកពី<br>ថ្នាក់ទី</th>
                        <th rowspan="3" class="sp-grp-basic">ឡើងមកពី<br>សាលា</th>
                        <th rowspan="3" class="sp-grp-basic">ផ្ទេរមកពី</th>
                        <th rowspan="3" class="sp-grp-basic">លេខទូរសព្ទ</th>
                        <th rowspan="3" class="sp-grp-basic">ស្ថានភាពគ្រួសារ</th>
                        <th colspan="8" id="spColDis" class="sp-grp-dis">សិស្សពិការ</th>
                        <th colspan="2" id="spColHealth" class="sp-grp-health">ផ្នែកសុខភាព</th>
                        <th colspan="6" id="spColVuln" class="sp-grp-vuln">សិស្សជួបការលំបាក</th>
                        <th colspan="5" id="spColG1" class="sp-grp-g1">សម្រាប់ថ្នាក់ទី១</th>
                    </tr>
                    <tr class="sp-head-r2">
                        ${grp2Headers}
                    </tr>
                    <tr class="sp-head-r3">
                        <th class="sp-sticky-3" style="font-size:12px;color:#334155;">អក្សរខ្មែរ</th>
                        <th>ភូមិ</th>
                        <th>ឃុំ</th>
                        <th>ស្រុក</th>
                        <th>ខេត្ត</th>
                        <th>ភូមិ</th>
                        <th>ឃុំ</th>
                        <th>ស្រុក</th>
                        <th>ខេត្ត</th>
                    </tr>
                </thead>
                <tbody id="spExcelBody">${rowsHtml}</tbody>
                <tfoot>
                    <tr>
                        <td class="sp-sticky-1">សរុប</td>
                        <td class="sp-sticky-2"></td>
                        <td class="sp-sticky-3" id="spFootTotal">0</td>
                        <td id="spFootFemale">0</td>
                        <td id="spFootDob">0</td>
                        <td></td>
                        <td id="spFootPob">0</td>
                        <td></td><td></td><td></td>
                        <td></td><td></td><td></td><td></td>
                        <td></td><td></td><td></td><td></td>
                        <td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                        ${footChkTds}
                    </tr>
                </tfoot>
            </table>
        </div>
    `;

    refreshStudentProfileSummary();
    requestAnimationFrame(syncStudentProfileStickyCols);
    const searchVal = document.getElementById('spSearchInput')?.value || '';
    if (searchVal) filterStudentProfilesRows(searchVal);
}

async function saveStudentProfiles() {
    const map = ensureStudentProfilesMap();
    // Snapshot every student's current merged profile so nothing is ever lost
    HR.students.forEach(stu => {
        map[String(stu.id)] = getStudentProfileObj(stu);
    });
    const btn = document.getElementById('btnSaveStudentProfiles');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងរក្សាទុក...'; }
    try {
        await saveAdminField('studentProfilesJson', JSON.stringify(map));
        setStudentProfileDirty(false);
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
}

// ==================== STUDENT PROFILES SINGLE-PAGE A3 PRINT & PDF (26 COLS: ល-រ -> ស្ថានភាពគ្រួសារ, UP TO 60 STUDENTS ON 1 A3 SHEET) ====================
function formatSpPrintDate(rawDob) {
    const s = String(rawDob || '').trim();
    if (!s) return '';
    const norm = normalizeSpDateString(s);
    const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return s;
}

function getStudentProfilesA3DensityClass(studentCount) {
    if (studentCount <= 35) return 'sp-d-lg';
    if (studentCount <= 48) return 'sp-d-md';
    return 'sp-d-60';
}

function buildStudentProfilesA3ColgroupHtml() {
    // Strictly 26 columns from «ល-រ» (col 1) through «ស្ថានភាពគ្រួសារ» (col 26), exact sum = 100.0%
    const widths = [
        '1.6%', // 1. ល-រ
        '3.2%', // 2. អត្តលេខ
        '6.8%', // 3. គោត្តនាម-នាម
        '1.9%', // 4. ភេទ
        '4.2%', // 5. ថ្ងៃខែឆ្នាំកំណើត
        '3.0%', // 6. ផ្សេងៗ
        '4.4%', // 7. កំណើត-ភូមិ
        '3.9%', // 8. កំណើត-ឃុំ
        '3.3%', // 9. កំណើត-ស្រុក
        '3.8%', // 10. កំណើត-ខេត្ត
        '5.0%', // 11. ឈ្មោះឪពុក
        '3.9%', // 12. មុខរបរឪពុក
        '5.0%', // 13. ឈ្មោះម្ដាយ
        '3.9%', // 14. មុខរបរម្ដាយ
        '4.4%', // 15. ទីលំនៅ-ភូមិ
        '3.9%', // 16. ទីលំនៅ-ឃុំ
        '3.3%', // 17. ទីលំនៅ-ស្រុក
        '3.8%', // 18. ទីលំនៅ-ខេត្ត
        '2.4%', // 19. សិស្សថ្មី/ត្រួត
        '2.2%', // 20. ត្រួតថ្នាក់ទី
        '2.5%', // 21. សិស្សជនជាតិភាគតិច
        '2.3%', // 22. ឡើងមកពីថ្នាក់ទី
        '9.0%', // 23. ឡើងមកពីសាលា
        '3.8%', // 24. ផ្ទេរមកពី
        '4.4%', // 25. លេខទូរសព្ទ
        '4.1%'  // 26. ស្ថានភាពគ្រួសារ
    ];
    return `<colgroup>${widths.map(w => `<col style="width:${w};">`).join('')}</colgroup>`;
}

function buildStudentProfilesA3TheadHtml() {
    return `
        <thead>
            <tr>
                <th rowspan="2">ល-រ</th>
                <th rowspan="2">អត្តលេខ</th>
                <th rowspan="2">គោត្តនាម-នាម</th>
                <th rowspan="2">ភេទ</th>
                <th rowspan="2">ថ្ងៃខែឆ្នាំ<br>កំណើត</th>
                <th rowspan="2">ផ្សេងៗ</th>
                <th colspan="4">ទីកន្លែងកំណើត</th>
                <th rowspan="2">ឈ្មោះឪពុក</th>
                <th rowspan="2">មុខរបរ</th>
                <th rowspan="2">ឈ្មោះម្ដាយ</th>
                <th rowspan="2">មុខរបរ</th>
                <th colspan="4">ទីលំនៅបច្ចុប្បន្ន</th>
                <th rowspan="2">សិស្ស<br>ថ្មី/ត្រួត</th>
                <th rowspan="2">ត្រួត<br>ថ្នាក់ទី</th>
                <th rowspan="2">ជនជាតិ<br>ភាគតិច</th>
                <th rowspan="2">ឡើងពី<br>ថ្នាក់ទី</th>
                <th rowspan="2">ឡើងមកពីសាលា</th>
                <th rowspan="2">ផ្ទេរមកពី</th>
                <th rowspan="2">លេខទូរសព្ទ</th>
                <th rowspan="2">ស្ថានភាព<br>គ្រួសារ</th>
            </tr>
            <tr class="sp-a3-subhdr">
                <th>ភូមិ</th>
                <th>ឃុំ</th>
                <th>ស្រុក</th>
                <th>ខេត្ត</th>
                <th>ភូមិ</th>
                <th>ឃុំ</th>
                <th>ស្រុក</th>
                <th>ខេត្ត</th>
            </tr>
        </thead>
    `;
}

function buildStudentProfilesA3RowHtml(stu, idx) {
    const p = getStudentProfileObj(stu);
    const genderTxt = (p.gender === 'ស') ? 'ស' : 'ប';
    const dobTxt = formatSpPrintDate(p.dob);
    const codeTxt = isSpStudentCodeHidden() ? '' : (p.studentCode || '');
    return `
        <tr>
            <td class="sp-p-no">${idx + 1}</td>
            <td>${esc(codeTxt)}</td>
            <td class="sp-p-name">${esc(p.name || '')}</td>
            <td>${esc(genderTxt)}</td>
            <td>${esc(dobTxt)}</td>
            <td>${esc(p.otherNote || '')}</td>
            <td>${esc(p.pobVillage || '')}</td>
            <td>${esc(p.pobCommune || '')}</td>
            <td>${esc(p.pobDistrict || '')}</td>
            <td>${esc(p.pobProvince || '')}</td>
            <td class="sp-p-left">${esc(p.fatherName || '')}</td>
            <td>${esc(p.fatherJob || '')}</td>
            <td class="sp-p-left">${esc(p.motherName || '')}</td>
            <td>${esc(p.motherJob || '')}</td>
            <td>${esc(p.addrVillage || '')}</td>
            <td>${esc(p.addrCommune || '')}</td>
            <td>${esc(p.addrDistrict || '')}</td>
            <td>${esc(p.addrProvince || '')}</td>
            <td>${esc(p.newOrRepeat || '')}</td>
            <td>${esc(p.repeatGrade || '')}</td>
            <td>${esc(p.ethnicMinority || '')}</td>
            <td>${esc(p.promotedFromGrade || '')}</td>
            <td class="sp-p-left">${esc(p.promotedFromSchool || '')}</td>
            <td class="sp-p-left">${esc(p.transferredFrom || '')}</td>
            <td class="sp-p-phone">${esc(p.phone || '')}</td>
            <td>${esc(p.familyStatus || '')}</td>
        </tr>
    `;
}

function buildStudentProfilesA3FooterRowHtml(stats) {
    const st = stats || computeStudentProfilesStats();
    return `
        <tfoot>
            <tr>
                <td colspan="2">សរុប</td>
                <td colspan="2">${st.total} នាក់ (ស្រី ${st.female})</td>
                <td colspan="22" style="text-align:left;padding-left:12px;">
                    សិស្សប្រុស៖ ${st.male} នាក់ &nbsp;•&nbsp; សិស្សស្រី៖ ${st.female} នាក់ &nbsp;•&nbsp; មានថ្ងៃកំណើត៖ ${st.filledDob}/${st.total} &nbsp;•&nbsp; មានទីកន្លែងកំណើត៖ ${st.filledPob}/${st.total} &nbsp;•&nbsp; មានឈ្មោះអាណាព្យាបាល៖ ${st.filledParent}/${st.total}
                </td>
            </tr>
        </tfoot>
    `;
}

function buildStudentProfilesA3HeaderHtml(opts = {}) {
    const forPdf = Boolean(opts.forPdf);
    const isTight = (opts.density === 'sp-d-60');
    const st = opts.stats || computeStudentProfilesStats();
    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';

    const logoH = forPdf ? (isTight ? 48 : 54) : (isTight ? 34 : 38);
    const orgFs = forPdf ? (isTight ? '16px' : '17.5px') : (isTight ? '11px' : '12px');
    const mottoFs = forPdf ? (isTight ? '17.5px' : '19px') : (isTight ? '12px' : '13px');
    const titleFs = forPdf ? (isTight ? '18.5px' : '20px') : (isTight ? '12.5px' : '13.5px');
    const metaFs = forPdf ? (isTight ? '16.5px' : '18px') : (isTight ? '11px' : '12px');
    const mb = forPdf ? (isTight ? '6px' : '8px') : (isTight ? '4px' : '5px');

    return `
        <div class="sp-a3-header-bar" style="display:grid;grid-template-columns:1.05fr 1.15fr 0.85fr;align-items:center;gap:12px;margin-bottom:${mb};color:#000;flex-shrink:0;">
            <div style="display:flex;align-items:center;gap:10px;justify-content:flex-start;">
                <div style="flex-shrink:0;">${getMoeysLogoHtml(logoH)}</div>
                <div style="text-align:left;line-height:1.56;">
                    <div class="moul" style="font-size:${orgFs};color:#000;">${esc(ministry)}</div>
                    <div class="moul" style="font-size:${orgFs};color:#000;">${esc(school)}</div>
                </div>
            </div>
            <div style="text-align:center;line-height:1.45;">
                <div class="moul" style="font-size:${mottoFs};color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                <div class="moul" style="font-size:${mottoFs};color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                <div class="moul" style="font-size:${titleFs};color:#0f172a;margin-top:2px;">បញ្ជីប្រវត្តិរូបសិស្សប្រចាំថ្នាក់</div>
            </div>
            <div style="text-align:right;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:${metaFs};font-weight:700;color:#0f172a;line-height:1.52;">
                <div>ថ្នាក់ទី ${esc(HR.className)} &nbsp;•&nbsp; ឆ្នាំសិក្សា ${esc(HR.academicYear)}</div>
                <div>សិស្សសរុប ${st.total} នាក់ (ប្រុស ${st.male} • ស្រី ${st.female})</div>
            </div>
        </div>
    `;
}

function syncStudentProfilesPrintSheet() {
    const container = document.getElementById('spPrintSheetContainer');
    if (!container) return;
    if (!HR.students || HR.students.length === 0) {
        container.innerHTML = '';
        return;
    }
    const count = HR.students.length;
    const density = getStudentProfilesA3DensityClass(count);
    const stats = computeStudentProfilesStats();
    const rowsHtml = HR.students.map((stu, idx) => buildStudentProfilesA3RowHtml(stu, idx)).join('');
    // Compute per-row height so the student table fills the entire A3 Landscape sheet (289mm ≈ 1092px) down to the bottom
    const estPrintAvailBody = 968;
    const printRowH = Math.max(15.2, Math.min(46, estPrintAvailBody / count));
    const extraZoomStyle = (count > 60) ? `zoom:${Math.max(0.72, +(60 / count).toFixed(3))};` : '';
    container.innerHTML = `
        <div class="sp-a3-page ${density}" style="${extraZoomStyle}">
            ${buildStudentProfilesA3HeaderHtml({ forPdf: false, density, stats })}
            <table class="sp-a3-table">
                ${buildStudentProfilesA3ColgroupHtml()}
                ${buildStudentProfilesA3TheadHtml()}
                <tbody>${rowsHtml}</tbody>
            </table>
        </div>
    `;
    container.querySelectorAll('table.sp-a3-table tbody tr').forEach(tr => {
        tr.style.height = printRowH.toFixed(2) + 'px';
    });
}

function setSpA3PrintPageStyle(enabled) {
    const existing = document.getElementById('hrDynamicSpA3PrintStyle');
    if (!enabled) {
        if (existing) existing.remove();
        return;
    }
    if (!existing) {
        const st = document.createElement('style');
        st.id = 'hrDynamicSpA3PrintStyle';
        st.textContent = '@media print { @page { size: A3 landscape; margin: 3.5mm; } }';
        document.head.appendChild(st);
    }
}

function printStudentProfilesA3Landscape() {
    if (!HR.students || HR.students.length === 0) {
        Swal.fire({ icon: 'info', title: 'មិនទាន់មានឈ្មោះសិស្ស', text: 'សូមបន្ថែមឈ្មោះសិស្សជាមុនសិន។', confirmButtonText: 'យល់ព្រម' });
        return;
    }
    syncStudentProfilesPrintSheet();
    setSpA3PrintPageStyle(true);
    const cleanup = () => {
        setSpA3PrintPageStyle(false);
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
}

async function downloadStudentProfilesA3Pdf() {
    if (!HR.students || HR.students.length === 0) {
        Swal.fire({ icon: 'info', title: 'មិនទាន់មានឈ្មោះសិស្ស', text: 'សូមបន្ថែមឈ្មោះសិស្សជាមុនសិន។', confirmButtonText: 'យល់ព្រម' });
        return;
    }
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printStudentProfilesA3Landscape();
        return;
    }
    const stage = document.getElementById('spA3PdfStage');
    if (!stage) {
        printStudentProfilesA3Landscape();
        return;
    }

    const btn = document.getElementById('btnDownloadStudentProfilesA3Pdf');
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងបង្កើត PDF...'; }

    try {
        if (document.fonts && document.fonts.ready) {
            try { await document.fonts.ready; } catch (_) {}
        }

        const baseW = 2500;
        const marginX = 3; // mm
        const marginY = 3; // mm
        const maxW = 420 - marginX * 2; // 414mm (A3 Landscape)
        const maxH = 297 - marginY * 2; // 291mm
        const a3RatioHW = maxH / maxW;  // 0.7029
        const targetPageH = Math.floor(baseW * a3RatioHW); // 1757px (exact full A3 Landscape sheet height)

        const count = HR.students.length;
        const density = getStudentProfilesA3DensityClass(count);
        const stats = computeStudentProfilesStats();
        const rowsHtml = HR.students.map((stu, idx) => buildStudentProfilesA3RowHtml(stu, idx)).join('');

        // Render ALL students (up to 60+!) onto ONE SINGLE full-bleed A3 Landscape sheet (NO summary/signature footer below)
        stage.style.width = baseW + 'px';
        stage.innerHTML = `
            <div class="sp-a3-page sp-a3-pdf-page ${density} pdf-export-clone" style="width:${baseW}px;min-height:${targetPageH}px;background:#ffffff;padding:8px 12px 6px;box-sizing:border-box;">
                ${buildStudentProfilesA3HeaderHtml({ forPdf: true, density, stats })}
                <table class="sp-a3-table">
                    ${buildStudentProfilesA3ColgroupHtml()}
                    ${buildStudentProfilesA3TheadHtml()}
                    <tbody>${rowsHtml}</tbody>
                </table>
            </div>
        `;

        const pageEl = stage.querySelector('.sp-a3-pdf-page');
        await ensurePdfImagesReady(pageEl);

        // Stretch table rows evenly so the student table fills 100% of the A3 sheet all the way down to the bottom edge
        const hdrEl = pageEl.querySelector('.sp-a3-header-bar');
        const theadEl = pageEl.querySelector('table.sp-a3-table thead');
        const hdrH = hdrEl ? Math.ceil(hdrEl.getBoundingClientRect().height) + 8 : 112;
        const theadH = theadEl ? Math.ceil(theadEl.getBoundingClientRect().height) : 56;
        const padV = 16; // top 8 + bottom 6 + border buffer 2
        const availBodyH = Math.max(400, targetPageH - padV - hdrH - theadH);
        const exactRowH = Math.max(22, availBodyH / count);
        pageEl.querySelectorAll('table.sp-a3-table tbody tr').forEach(tr => {
            tr.style.height = exactRowH.toFixed(2) + 'px';
        });
        pageEl.querySelectorAll('table.sp-a3-table tbody td').forEach(td => {
            td.style.height = exactRowH.toFixed(2) + 'px';
        });

        // Safety guard: if N > 65 causes content taller than targetPageH, expand captureW to exact A3 ratio so it STILL fits 1 page
        let captureW = baseW;
        const actualH = Math.ceil(pageEl.scrollHeight || 0);
        const exactW = Math.ceil(actualH / a3RatioHW);
        if (exactW > captureW) {
            captureW = exactW;
            stage.style.width = captureW + 'px';
            pageEl.style.width = captureW + 'px';
        }

        Swal.fire({
            title: 'កំពុងបង្កើត PDF ប្រវត្តិរូបសិស្ស (A3 ផ្តេក • ១សន្លឹកពេញ)...',
            html: `<div id="spA3PdfProg">សិស្សសរុប <b>${count}</b> នាក់ • ក្រដាស A3 ១សន្លឹកពេញ</div>`,
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading()
        });

        const canvas = await html2canvas(pageEl, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            width: captureW,
            windowWidth: captureW + 40
        });

        const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a3' });
        const imgData = canvas.toDataURL('image/jpeg', 0.96);
        // Uniform aspect-ratio fit (never vertically squish Khmer glyphs!) filling ONE single A3 Landscape sheet edge-to-edge
        const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const offsetX = marginX + (maxW - drawW) / 2;
        const offsetY = marginY;

        pdf.addImage(imgData, 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');

        const safeClass = String(HR.className || 'Class').replace(/[\\/:*?"<>|]/g, '_');
        const safeYear = String(HR.academicYear || '').replace(/[\\/:*?"<>|]/g, '_');
        pdf.save(`Student_Profiles_A3_1Page_${safeClass}_${safeYear}.pdf`);
        Swal.close();
    } catch (err) {
        console.error('Student Profiles A3 PDF error:', err);
        Swal.close();
        Swal.fire({ icon: 'error', title: 'មិនអាចបង្កើត PDF បានទេ', text: 'កំពុងបើកផ្ទាំងព្រីន A3 ជំនួស...', timer: 1600, showConfirmButton: false });
        printStudentProfilesA3Landscape();
    } finally {
        stage.innerHTML = '';
        if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml; }
    }
}

function copyBirthplaceToAddressAll() {
    if (!HR.students || HR.students.length === 0) return;
    const map = ensureStudentProfilesMap();
    let updated = 0;
    HR.students.forEach(stu => {
        const p = getStudentProfileObj(stu);
        let changed = false;
        if (!p.addrVillage && p.pobVillage) { p.addrVillage = p.pobVillage; changed = true; }
        if (!p.addrCommune && p.pobCommune) { p.addrCommune = p.pobCommune; changed = true; }
        if (!p.addrDistrict && p.pobDistrict) { p.addrDistrict = p.pobDistrict; changed = true; }
        if (!p.addrProvince && p.pobProvince) { p.addrProvince = p.pobProvince; changed = true; }
        if (changed) {
            map[String(stu.id)] = p;
            updated++;
        }
    });
    if (updated > 0) {
        setStudentProfileDirty(true);
        renderStudentProfilesTab();
        Swal.fire({ icon: 'success', title: `បានចម្លងទីកន្លែងកំណើត → ទីលំនៅឱ្យសិស្ស ${updated} នាក់!`, text: 'សូមចុច «💾 រក្សាទុកប្រវត្តិរូបសិស្ស» ដើម្បីរក្សាទុកអចិន្ត្រៃយ៍។', confirmButtonText: 'យល់ព្រម' });
    } else {
        Swal.fire({ icon: 'info', title: 'មិនមានប្រឡោះទទេត្រូវចម្លងទេ', text: 'ទីលំនៅបច្ចុប្បន្នត្រូវបានបំពេញរួចហើយ ឬទីកន្លែងកំណើតនៅទទេ។', confirmButtonText: 'យល់ព្រម' });
    }
}

async function openBatchFillStudentProfilesModal() {
    if (!HR.students || HR.students.length === 0) return;
    const { value: form } = await Swal.fire({
        title: '⚡ បំពេញព័ត៌មានរួមឱ្យសិស្សទទេទាំងអស់ (១ ឃ្លីក)',
        html: `
            <div style="text-align:left;font-size:0.86rem;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div><label style="font-weight:700;">ឃុំ (កំណើត &amp; ទីលំនៅ)</label><input id="spBatchCommune" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឧ. ស្នាអន្សា"></div>
                <div><label style="font-weight:700;">ស្រុក (កំណើត &amp; ទីលំនៅ)</label><input id="spBatchDistrict" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឧ. ក្រគរ"></div>
                <div><label style="font-weight:700;">ខេត្ត (កំណើត &amp; ទីលំនៅ)</label><input id="spBatchProvince" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឧ. ពោធិ៍សាត់"></div>
                <div><label style="font-weight:700;">មុខរបរឪពុកម្ដាយ</label><input id="spBatchJob" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឧ. កសិករ"></div>
                <div><label style="font-weight:700;">ឡើងមកពីថ្នាក់ទី</label><input id="spBatchFromGrade" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឧ. 10A"></div>
                <div><label style="font-weight:700;">ឡើងមកពីសាលា</label><input id="spBatchFromSchool" class="swal2-input" style="margin:4px 0 0;width:100%;height:36px;font-size:0.86rem;" placeholder="ឈ្មោះសាលា"></div>
            </div>
            <div style="margin-top:10px;text-align:left;font-size:0.8rem;color:#0f766e;font-weight:600;">
                ✅ សុវត្ថិភាព ១០០%៖ បំពេញតែប្រឡោះដែលទទេប៉ុណ្ណោះ — មិនជាន់លុបទិន្នន័យដែលលោកគ្រូបានបំពេញរួចឡើយ!
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '⚡ បំពេញភ្លាម',
        cancelButtonText: 'បោះបង់',
        confirmButtonColor: '#0f766e',
        preConfirm: () => ({
            commune: document.getElementById('spBatchCommune').value.trim(),
            district: document.getElementById('spBatchDistrict').value.trim(),
            province: document.getElementById('spBatchProvince').value.trim(),
            job: document.getElementById('spBatchJob').value.trim(),
            fromGrade: document.getElementById('spBatchFromGrade').value.trim(),
            fromSchool: document.getElementById('spBatchFromSchool').value.trim()
        })
    });
    if (!form) return;
    const map = ensureStudentProfilesMap();
    let count = 0;
    HR.students.forEach(stu => {
        const p = getStudentProfileObj(stu);
        let ch = false;
        if (form.commune) {
            if (!p.pobCommune) { p.pobCommune = form.commune; ch = true; }
            if (!p.addrCommune) { p.addrCommune = form.commune; ch = true; }
        }
        if (form.district) {
            if (!p.pobDistrict) { p.pobDistrict = form.district; ch = true; }
            if (!p.addrDistrict) { p.addrDistrict = form.district; ch = true; }
        }
        if (form.province) {
            if (!p.pobProvince) { p.pobProvince = form.province; ch = true; }
            if (!p.addrProvince) { p.addrProvince = form.province; ch = true; }
        }
        if (form.job) {
            if (!p.fatherJob) { p.fatherJob = form.job; ch = true; }
            if (!p.motherJob) { p.motherJob = form.job; ch = true; }
        }
        if (form.fromGrade && !p.promotedFromGrade) { p.promotedFromGrade = form.fromGrade; ch = true; }
        if (form.fromSchool && !p.promotedFromSchool) { p.promotedFromSchool = form.fromSchool; ch = true; }
        if (ch) {
            map[String(stu.id)] = p;
            count++;
        }
    });
    if (count > 0) {
        setStudentProfileDirty(true);
        renderStudentProfilesTab();
        Swal.fire({ icon: 'success', title: `បានបំពេញឱ្យសិស្ស ${count} នាក់!`, text: 'សូមចុច «💾 រក្សាទុកប្រវត្តិរូបសិស្ស» ដើម្បីរក្សាទុក។', timer: 2000, showConfirmButton: false });
    }
}

function exportStudentProfilesExcel() {
    if (typeof XLSX === 'undefined') {
        Swal.fire('កំហុស', 'មិនអាចទាញយក Excel បានទេ (XLSX library មិនទាន់ផ្ទុក)', 'error');
        return;
    }
    const st = computeStudentProfilesStats();

    // Row 0: Top group headers (exact 47 cols, 0..46)
    const r0 = Array(47).fill('');
    r0[26] = 'សិស្សពិការ';
    r0[34] = 'ផ្នែកសុខភាព';
    r0[36] = 'សិស្សជួបការលំបាក';
    r0[42] = 'សម្រាប់ថ្នាក់ទី១';

    // Row 1: Summary counts + 21 checkbox sub-labels (matching exact MoEYS Excel row 2)
    const r1 = Array(47).fill('');
    r1[1] = 0;
    r1[2] = st.total;
    r1[3] = st.female;
    r1[4] = st.filledDob;
    r1[6] = st.filledPob;
    SP_CHECK_FIELDS.forEach((f, idx) => { r1[26 + idx] = f.label; });

    // Row 2: Exact main column titles
    const r2 = Array(47).fill('');
    r2[0] = 'ល-រ';
    r2[1] = 'អត្តលេខ';
    r2[2] = 'គោត្តនាម-នាម';
    r2[3] = 'ភេទ';
    r2[4] = 'ថ្ងៃខែឆ្នាំកំណើត';
    r2[5] = 'ផ្សេងៗ';
    r2[6] = 'ទីកន្លែងកំណើត';
    r2[10] = 'ឈ្មោះឪពុក';
    r2[11] = 'មុខរបរ';
    r2[12] = 'ឈ្មោះម្ដាយ';
    r2[13] = 'មុខរបរ';
    r2[14] = 'ទីលំនៅបច្ចុប្បន្ន';
    r2[18] = 'សិស្សថ្មី/ត្រួត';
    r2[19] = 'ត្រួតថ្នាក់ទី';
    r2[20] = 'សិស្សជនជាតិ\nភាគតិច';
    r2[21] = 'ឡើងមកពី\nថ្នាក់ទី';
    r2[22] = 'ឡើងមកពី\nសាលា';
    r2[23] = 'ផ្ទេរមកពី';
    r2[24] = 'លេខទូរសព្ទ';
    r2[25] = 'ស្ថានភាពគ្រួសារ';

    // Row 3: Sub-column labels
    const r3 = Array(47).fill('');
    r3[2] = 'អក្សរខ្មែរ';
    r3[6] = 'ភូមិ'; r3[7] = 'ឃុំ'; r3[8] = 'ស្រុក'; r3[9] = 'ខេត្ត';
    r3[14] = 'ភូមិ'; r3[15] = 'ឃុំ'; r3[16] = 'ស្រុក'; r3[17] = 'ខេត្ត';
    SP_CHECK_FIELDS.forEach((f, idx) => {
        if (st.checkCounts[f.key] > 0) r3[26 + idx] = st.checkCounts[f.key];
    });

    const aoa = [r0, r1, r2, r3];

    const hideCode = isSpStudentCodeHidden();
    HR.students.forEach((stu, idx) => {
        const p = getStudentProfileObj(stu);
        const row = [
            idx + 1,
            hideCode ? '' : (p.studentCode || ''),
            p.name || '',
            p.gender || '',
            p.dob || '',
            p.otherNote || '',
            p.pobVillage || '',
            p.pobCommune || '',
            p.pobDistrict || '',
            p.pobProvince || '',
            p.fatherName || '',
            p.fatherJob || '',
            p.motherName || '',
            p.motherJob || '',
            p.addrVillage || '',
            p.addrCommune || '',
            p.addrDistrict || '',
            p.addrProvince || '',
            p.newOrRepeat || '',
            p.repeatGrade || '',
            p.ethnicMinority || '',
            p.promotedFromGrade || '',
            p.promotedFromSchool || '',
            p.transferredFrom || '',
            p.phone || '',
            p.familyStatus || ''
        ];
        SP_CHECK_FIELDS.forEach(f => row.push(p[f.key] ? '✓' : ''));
        aoa.push(row);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [
        { s: { r: 2, c: 6 }, e: { r: 2, c: 9 } },   // ទីកន្លែងកំណើត
        { s: { r: 2, c: 14 }, e: { r: 2, c: 17 } }, // ទីលំនៅបច្ចុប្បន្ន
        { s: { r: 0, c: 26 }, e: { r: 0, c: 33 } }, // សិស្សពិការ
        { s: { r: 0, c: 34 }, e: { r: 0, c: 35 } }, // ផ្នែកសុខភាព
        { s: { r: 0, c: 36 }, e: { r: 0, c: 41 } }, // សិស្សជួបការលំបាក
        { s: { r: 0, c: 42 }, e: { r: 0, c: 46 } }  // សម្រាប់ថ្នាក់ទី១
    ];
    ws['!cols'] = [
        { wch: 6 }, { wch: 12 }, { wch: 22 }, { wch: 6 }, { wch: 13 }, { wch: 10 },
        { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 },
        { wch: 18 }, { wch: 12 }, { wch: 18 }, { wch: 12 },
        { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 },
        { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
        ...SP_CHECK_FIELDS.map(() => ({ wch: 14 }))
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `ប្រវត្តិរូប_${HR.className || 'Class'}`.slice(0, 31));
    XLSX.writeFile(wb, `Student_Profiles_${HR.className || 'Class'}_${HR.academicYear || ''}.xlsx`);
}

function normalizeKhmerMatchKey(str) {
    return String(str || '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function isTruthyCheckCell(val) {
    if (val === true || val === 1) return true;
    const s = String(val || '').trim().toLowerCase();
    return s === '✓' || s === '✔' || s === '☑' || s === 'x' || s === '1' || s === 'yes' || s === 'true' || s === 'បាទ' || s === 'ចាស';
}

function importStudentProfilesExcel(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') {
        Swal.fire('កំហុស', 'មិនអាចអាន Excel បានទេ', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

            // Locate data start row (first row after header row containing ល-រ / គោត្តនាម)
            let dataStart = 0;
            for (let i = 0; i < Math.min(rows.length, 15); i++) {
                const joined = (rows[i] || []).map(c => String(c || '')).join(' ');
                if (joined.includes('គោត្តនាម') || joined.includes('ទីកន្លែងកំណើត')) {
                    dataStart = i + 1;
                    // Skip sub-header row (អក្សរខ្មែរ / ភូមិ / ឃុំ)
                    const nextJoined = (rows[dataStart] || []).map(c => String(c || '')).join(' ');
                    if (nextJoined.includes('អក្សរខ្មែរ') || nextJoined.includes('ភូមិ')) {
                        dataStart++;
                    }
                    break;
                }
            }

            // Build lookup maps for current class students
            const byName = new Map();
            const byCode = new Map();
            HR.students.forEach(s => {
                byName.set(normalizeKhmerMatchKey(s.name), s);
                if (s.studentCode) byCode.set(normalizeKhmerMatchKey(s.studentCode), s);
            });

            const map = ensureStudentProfilesMap();
            let matched = 0;
            let unmatched = 0;

            for (let r = dataStart; r < rows.length; r++) {
                const row = rows[r] || [];
                const rawCode = String(row[1] || '').trim();
                const rawName = String(row[2] || '').trim();
                if (!rawName && !rawCode) continue;

                let stu = byName.get(normalizeKhmerMatchKey(rawName));
                if (!stu && rawCode) stu = byCode.get(normalizeKhmerMatchKey(rawCode));
                if (!stu) {
                    unmatched++;
                    continue;
                }

                const p = getStudentProfileObj(stu);
                if (rawCode) p.studentCode = rawCode;
                if (rawName) p.name = rawName;
                const rawG = String(row[3] || '').trim();
                if (rawG) p.gender = getShortGender(rawG);
                const dobVal = normalizeSpDateString(row[4]);
                if (dobVal) p.dob = dobVal;
                p.otherNote = String(row[5] || '').trim();
                p.pobVillage = String(row[6] || '').trim();
                p.pobCommune = String(row[7] || '').trim();
                p.pobDistrict = String(row[8] || '').trim();
                p.pobProvince = String(row[9] || '').trim();
                p.fatherName = String(row[10] || '').trim();
                p.fatherJob = String(row[11] || '').trim();
                p.motherName = String(row[12] || '').trim();
                p.motherJob = String(row[13] || '').trim();
                p.addrVillage = String(row[14] || '').trim();
                p.addrCommune = String(row[15] || '').trim();
                p.addrDistrict = String(row[16] || '').trim();
                p.addrProvince = String(row[17] || '').trim();
                p.newOrRepeat = String(row[18] || '').trim();
                p.repeatGrade = String(row[19] || '').trim();
                p.ethnicMinority = String(row[20] || '').trim();
                p.promotedFromGrade = String(row[21] || '').trim();
                p.promotedFromSchool = String(row[22] || '').trim();
                p.transferredFrom = String(row[23] || '').trim();
                p.phone = String(row[24] || '').trim();
                p.familyStatus = String(row[25] || '').trim();
                SP_CHECK_FIELDS.forEach((f, idx) => {
                    p[f.key] = isTruthyCheckCell(row[26 + idx]);
                });

                map[String(stu.id)] = p;
                matched++;
            }

            input.value = '';
            if (matched > 0) {
                setStudentProfileDirty(true);
                renderStudentProfilesTab();
                const res = await Swal.fire({
                    icon: 'success',
                    title: `នាំចូលប្រវត្តិរូបសិស្សបាន ${matched} នាក់!`,
                    text: unmatched > 0
                        ? `(មានឈ្មោះ ${unmatched} ជួរក្នុង Excel មិនត្រូវគ្នានឹងឈ្មោះសិស្សក្នុងថ្នាក់នេះ) — តើលោកគ្រូចង់រក្សាទុកភ្លាមៗទេ?`
                        : 'តើលោកគ្រូចង់រក្សាទុកទិន្នន័យនេះចូលប្រព័ន្ធភ្លាមៗទេ?',
                    showCancelButton: true,
                    confirmButtonText: '💾 រក្សាទុកឥឡូវ',
                    cancelButtonText: 'ពិនិត្យសិន',
                    confirmButtonColor: '#10b981'
                });
                if (res.isConfirmed) {
                    await saveStudentProfiles();
                }
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'មិនមានឈ្មោះសិស្សត្រូវគ្នាទេ',
                    text: 'សូមពិនិត្យជួរឈរទី ៣ (គោត្តនាម-នាម) ក្នុងឯកសារ Excel ឱ្យត្រូវនឹងឈ្មោះសិស្សក្នុងថ្នាក់បច្ចុប្បន្ន។',
                    confirmButtonText: 'យល់ព្រម'
                });
            }
        } catch (err) {
            console.error('Excel student profile import error:', err);
            input.value = '';
            Swal.fire('បរាជ័យ', 'មិនអាចអានឯកសារ Excel នេះបានទេ', 'error');
        }
    };
    reader.readAsArrayBuffer(file);
}

window.addEventListener('resize', () => {
    if (document.getElementById('tab-student-profiles')?.classList.contains('active')) {
        syncStudentProfileStickyCols();
    }
});

// ==================== TAB: SEC REPORTS (តារាងSECដើមឆ្នាំ A4 PORTRAIT & តារាងSECចុងឆ្នាំ A4 LANDSCAPE) ====================
let ACTIVE_SEC_SUBTAB = 'BEGINNING';

function switchSecSubTab(sub) {
    ACTIVE_SEC_SUBTAB = (sub === 'END') ? 'END' : 'BEGINNING';
    syncSecSubTabChrome();
    renderSecReportTab();
}

function syncSecSubTabChrome() {
    const isEnd = (ACTIVE_SEC_SUBTAB === 'END');
    const btnBeg = document.getElementById('secSubTabBtnBeginning');
    const btnEnd = document.getElementById('secSubTabBtnEnd');
    const titleEl = document.getElementById('secPanelTitle');
    const ageWrap = document.getElementById('secAgeRefYearWrap');
    const begActs = document.getElementById('secBeginningActions');
    const endActs = document.getElementById('secEndActions');
    const dirtyBadge = document.getElementById('secEndDirtyBadge');
    if (btnBeg) btnBeg.classList.toggle('active', !isEnd);
    if (btnEnd) btnEnd.classList.toggle('active', isEnd);
    if (titleEl) {
        titleEl.textContent = isEnd
            ? '📈 តារាង SEC ចុងឆ្នាំ (តារាងស្រង់ពិន្ទុតាមមុខវិជ្ជា — A4 ផ្ដេក)'
            : '📊 តារាង SEC ដើមឆ្នាំ (តារាងចំនួនសិស្សតាមថ្នាក់ — A4 បញ្ឈរ)';
    }
    if (ageWrap) ageWrap.style.display = isEnd ? 'none' : 'inline-flex';
    if (begActs) begActs.style.display = isEnd ? 'none' : 'flex';
    if (endActs) endActs.style.display = isEnd ? 'flex' : 'none';
    if (dirtyBadge && !isEnd) dirtyBadge.style.display = 'none';
}

function setSecEndDirty(dirty) {
    const b = document.getElementById('secEndDirtyBadge');
    if (b) b.style.display = (dirty && ACTIVE_SEC_SUBTAB === 'END') ? 'inline-flex' : 'none';
}

function secToAsciiDigits(str) {
    const kh = '០១២៣៤៥៦៧៨៩';
    return String(str || '').replace(/[០-៩]/g, ch => String(kh.indexOf(ch)));
}

function getDefaultSecAgeRefYear() {
    const asciiYear = secToAsciiDigits(HR.academicYear || '');
    const m = asciiYear.match(/(20\d{2})/);
    if (m) return parseInt(m[1], 10);
    return new Date().getFullYear();
}

function inferCommonStudentDistrict() {
    const counts = {};
    let best = '';
    let bestN = 0;
    (HR.students || []).forEach(stu => {
        const p = getStudentProfileObj(stu);
        const d = String(p.addrDistrict || p.pobDistrict || stu.district || '').trim();
        if (!d) return;
        counts[d] = (counts[d] || 0) + 1;
        if (counts[d] > bestN) { bestN = counts[d]; best = d; }
    });
    if (!best) return '';
    return /^(ស្រុក|ក្រុង|ខណ្ឌ)/.test(best) ? best : `ស្រុក${best}`;
}

function getSecReportConfig() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.secReport || typeof HR.admin.config.secReport !== 'object') {
        HR.admin.config.secReport = {};
    }
    const sec = HR.admin.config.secReport;
    const cfg = HR.admin.config;
    const rawProv = (HR.teacher && HR.teacher.province) || extractDefaultDocLocation(cfg) || '';
    const defaultProv = rawProv
        ? (/^(ខេត្ត|រាជធានី)/.test(rawProv.trim()) ? rawProv.trim() : `ខេត្ត${rawProv.trim()}`)
        : '';
    const defaultSchool = cfg.school || (HR.teacher && HR.teacher.schoolName) || '';
    const defaultTeacherName = (HR.teacher && HR.teacher.fullName) || '';
    const rawGender = String((HR.teacher && HR.teacher.gender) || '').trim().toLowerCase();
    const defaultGender = rawGender === 'female' || rawGender === 'f' || rawGender === 'ស្រី' || rawGender === 'ស'
        ? 'ស្រី'
        : (rawGender ? 'ប្រុស' : '');
    const defaultSubj = (HR.teacher && HR.teacher.subject) || '';

    return {
        province: sec.province !== undefined ? sec.province : defaultProv,
        district: sec.district !== undefined ? sec.district : inferCommonStudentDistrict(),
        school: sec.school !== undefined ? sec.school : defaultSchool,
        teacherName: sec.teacherName !== undefined ? sec.teacherName : defaultTeacherName,
        teacherGender: sec.teacherGender !== undefined ? sec.teacherGender : defaultGender,
        teacherAge: sec.teacherAge !== undefined ? sec.teacherAge : '',
        teacherEthnic: sec.teacherEthnic !== undefined ? sec.teacherEthnic : 'ទេ',
        teacherEdu: sec.teacherEdu !== undefined ? sec.teacherEdu : '',
        teacherExpYears: sec.teacherExpYears !== undefined ? sec.teacherExpYears : '',
        teacherSalaryRank: sec.teacherSalaryRank !== undefined ? sec.teacherSalaryRank : '',
        teacherMajor: sec.teacherMajor !== undefined ? sec.teacherMajor : defaultSubj,
        teacherSubject: sec.teacherSubject !== undefined ? sec.teacherSubject : defaultSubj,
        ageRefYear: Number(sec.ageRefYear) || getDefaultSecAgeRefYear()
    };
}

function updateSecConfigField(field, value) {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.secReport || typeof HR.admin.config.secReport !== 'object') {
        HR.admin.config.secReport = {};
    }
    HR.admin.config.secReport[field] = value;
    if (field === 'teacherName') {
        const sigName = document.getElementById('secFooterTeacherName');
        if (sigName) sigName.textContent = value;
    }
}

function onSecAgeRefYearChange(val) {
    const yr = parseInt(val, 10);
    if (!isNaN(yr) && yr >= 2020 && yr <= 2035) {
        updateSecConfigField('ageRefYear', yr);
        renderSecReportTab();
    }
}

function extractBirthYearForSec(dobStr) {
    if (!dobStr) return null;
    const s = secToAsciiDigits(String(dobStr).trim());
    const iso = s.match(/^(\d{4})[\/\-]\d{1,2}[\/\-]\d{1,2}/);
    if (iso) return parseInt(iso[1], 10);
    const dmy = s.match(/^\d{1,2}[\/\-]\d{1,2}[\/\-](\d{4})$/);
    if (dmy) return parseInt(dmy[1], 10);
    const yrOnly = s.match(/\b(19\d{2}|20\d{2})\b/);
    if (yrOnly) return parseInt(yrOnly[1], 10);
    return null;
}

function computeSecReportData(refYear) {
    const ageKeys = ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21+'];
    const ages = {};
    ageKeys.forEach(k => {
        ages[k] = { newTot: 0, newFem: 0, repTot: 0, repFem: 0, allTot: 0, allFem: 0 };
    });
    const ageTotals = { newTot: 0, newFem: 0, repTot: 0, repFem: 0, allTot: 0, allFem: 0 };

    const ethnic = {
        '12-14': { tot: 0, fem: 0 },
        '15-17': { tot: 0, fem: 0 },
        '18+':   { tot: 0, fem: 0 },
        total:   { tot: 0, fem: 0 }
    };

    const disItems = SP_CHECK_FIELDS.filter(f => f.group === 'dis');
    const healthItems = SP_CHECK_FIELDS.filter(f => f.group === 'health');
    const vulnItems = SP_CHECK_FIELDS.filter(f => f.group === 'vuln');

    const groupUnique = {
        dis: { tot: 0, fem: 0 },
        health: { tot: 0, fem: 0 },
        vuln: { tot: 0, fem: 0 }
    };
    const itemCounts = {};
    SP_CHECK_FIELDS.forEach(f => { itemCounts[f.key] = { tot: 0, fem: 0 }; });

    let missingDobCount = 0;

    (HR.students || []).forEach(stu => {
        const p = getStudentProfileObj(stu);
        const isFem = (p.gender === 'ស');
        const repStr = String(p.newOrRepeat || '').trim();
        const repGrade = String(p.repeatGrade || '').trim();
        const isRepeater = repStr.includes('ត្រួត') || (repGrade !== '' && repGrade !== '0' && repGrade !== '-' && repGrade !== 'ទេ');

        // Age & Section 2
        const birthYear = extractBirthYearForSec(p.dob);
        let age = null;
        if (birthYear && birthYear >= 1980 && birthYear <= refYear) {
            age = refYear - birthYear;
            const bucket = age <= 12 ? '12' : (age >= 21 ? '21+' : String(age));
            const row = ages[bucket];
            if (isRepeater) {
                row.repTot++;
                if (isFem) row.repFem++;
                ageTotals.repTot++;
                if (isFem) ageTotals.repFem++;
            } else {
                row.newTot++;
                if (isFem) row.newFem++;
                ageTotals.newTot++;
                if (isFem) ageTotals.newFem++;
            }
            row.allTot++;
            if (isFem) row.allFem++;
            ageTotals.allTot++;
            if (isFem) ageTotals.allFem++;
        } else {
            missingDobCount++;
        }

        // Section 4: Ethnic minority
        const ethRaw = String(p.ethnicMinority || '').trim().toLowerCase();
        const isEthnic = ethRaw !== '' && !['ទេ', 'គ្មាន', '0', '-', 'no', 'none'].includes(ethRaw);
        if (isEthnic) {
            ethnic.total.tot++;
            if (isFem) ethnic.total.fem++;
            if (age !== null) {
                const eg = age <= 14 ? '12-14' : (age <= 17 ? '15-17' : '18+');
                ethnic[eg].tot++;
                if (isFem) ethnic[eg].fem++;
            }
        }

        // Section 3: Disabilities, Health, Vulnerability
        let hasDis = false, hasHealth = false, hasVuln = false;
        disItems.forEach(f => {
            if (p[f.key]) {
                hasDis = true;
                itemCounts[f.key].tot++;
                if (isFem) itemCounts[f.key].fem++;
            }
        });
        healthItems.forEach(f => {
            if (p[f.key]) {
                hasHealth = true;
                itemCounts[f.key].tot++;
                if (isFem) itemCounts[f.key].fem++;
            }
        });
        vulnItems.forEach(f => {
            if (p[f.key]) {
                hasVuln = true;
                itemCounts[f.key].tot++;
                if (isFem) itemCounts[f.key].fem++;
            }
        });
        if (hasDis) { groupUnique.dis.tot++; if (isFem) groupUnique.dis.fem++; }
        if (hasHealth) { groupUnique.health.tot++; if (isFem) groupUnique.health.fem++; }
        if (hasVuln) { groupUnique.vuln.tot++; if (isFem) groupUnique.vuln.fem++; }
    });

    return { ageKeys, ages, ageTotals, ethnic, disItems, healthItems, vulnItems, groupUnique, itemCounts, missingDobCount };
}

function renderSecReportTab() {
    syncSecSubTabChrome();
    if (ACTIVE_SEC_SUBTAB === 'END') {
        renderSecEndReportTab();
        return;
    }
    renderSecBeginningReportTab();
}

function renderSecBeginningReportTab() {
    const area = document.getElementById('secReportArea');
    if (!area) return;

    const sec = getSecReportConfig();
    const refInput = document.getElementById('secAgeRefYearInput');
    if (refInput) refInput.value = sec.ageRefYear;

    const data = computeSecReportData(sec.ageRefYear);
    const cfg = HR.admin.config || {};
    const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
    const solar = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');
    const classKhDisplay = toKhmerNum(HR.className || '');

    // Notice banner (no-print)
    const noticeBar = document.getElementById('secAutoNoticeBar');
    if (noticeBar) {
        if (data.missingDobCount > 0) {
            noticeBar.innerHTML = `
                <div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:9px;padding:9px 14px;margin-bottom:12px;font-size:0.83rem;color:#92400e;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <span>⚠️ <b>សម្គាល់៖</b> មានសិស្ស <b>${data.missingDobCount} នាក់</b> (ក្នុងចំណោម ${HR.students.length} នាក់) មិនទាន់បានបំពេញ <b>«ថ្ងៃខែឆ្នាំកំណើត»</b> ក្នុងផ្ទាំង <b>«បំពេញប្រវត្តិរូបសិស្ស»</b> នៅឡើយទេ — សូមបំពេញដើម្បីឱ្យតារាងអាយុផ្នែកទី ២ រាប់ចំនួនសិស្សគ្រប់ ១០០%!</span>
                    <button type="button" class="btn btn-sm" style="background:#f59e0b;color:#fff;" onclick="switchTab('tab-student-profiles', document.querySelector('.hr-tab[data-tab=&quot;tab-student-profiles&quot;]'))">📋 ទៅបំពេញប្រវត្តិរូបសិស្ស</button>
                </div>`;
        } else {
            noticeBar.innerHTML = `
                <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:9px;padding:8px 14px;margin-bottom:12px;font-size:0.82rem;color:#166534;font-weight:600;">
                    ✅ តារាង SEC ត្រូវបានគណនាដោយស្វ័យប្រវត្តិ ១០០% ពីផ្ទាំង «បំពេញប្រវត្តិរូបសិស្ស» (${HR.students.length} នាក់ • ទម្រង់ A4 បញ្ឈរ) — លោកគ្រូអាចកែប្រែព័ត៌មានសាវតាគ្រូខាងក្រោម រួចចុច «💾 រក្សាទុកព័ត៌មានគ្រូ» ឬ «📥 ដោនឡូត PDF»។
                </div>`;
        }
    }

    // Build Section 2 age rows
    const ageRowsHtml = data.ageKeys.map(k => {
        const r = data.ages[k];
        return `<tr>
            <td style="font-weight:600;">${esc(k)}</td>
            <td>${r.newTot}</td>
            <td>${r.newFem}</td>
            <td>${r.repTot}</td>
            <td>${r.repFem}</td>
            <td style="font-weight:600;">${r.allTot}</td>
            <td style="font-weight:600;">${r.allFem}</td>
        </tr>`;
    }).join('');

    // Build Section 3 group rows helper
    const buildSec3GroupRows = (groupTitle, uniqueStat, items) => {
        const firstRow = `<tr>
            <td colspan="2" class="sec-subhdr">${esc(groupTitle)}</td>
            <td style="font-weight:700;">${uniqueStat.tot}</td>
            <td style="font-weight:700;">${uniqueStat.fem}</td>
        </tr>`;
        const detailRows = items.map((f, idx) => {
            const c = data.itemCounts[f.key] || { tot: 0, fem: 0 };
            const smCls = items.length <= 2 ? ' sec-vtext-sm' : '';
            const rowPad = items.length <= 2 ? ' style="padding:5px 4px 5px 6px;"' : '';
            const vCell = idx === 0
                ? `<td rowspan="${items.length}" class="sec-vcol"><span class="sec-vtext${smCls}">ប្រភេទ**</span></td>`
                : '';
            return `<tr>
                ${vCell}
                <td class="sec-lbl"${rowPad}>${esc(f.label)}</td>
                <td>${c.tot}</td>
                <td>${c.fem}</td>
            </tr>`;
        }).join('');
        return firstRow + detailRows;
    };

    area.innerHTML = `
        <div id="secReportSheet" class="sec-a4-sheet">
            <div class="sec-badge-circle">SEC</div>

            <div style="text-align:center;line-height:1.75;margin-bottom:6px;">
                <div class="moul" style="font-size:14px;color:#000;">តារាងចំនួនសិស្សតាមថ្នាក់(សម្រាប់គ្រូ)</div>
                <div class="moul" style="font-size:14px;color:#000;">ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
            </div>

            <div style="margin-top:6px;margin-bottom:8px;">
                <div class="sec-dot-row">
                    <span style="white-space:nowrap;">រាជធានី/ខេត្ត៖</span>
                    <input type="text" class="sec-dot-inp" value="${esc(sec.province)}" oninput="updateSecConfigField('province',this.value)" placeholder="ខេត្ត...">
                    <span style="white-space:nowrap;margin-left:10px;">ក្រុង/ស្រុក/ខណ្ឌ៖</span>
                    <input type="text" class="sec-dot-inp" value="${esc(sec.district)}" oninput="updateSecConfigField('district',this.value)" placeholder="ស្រុក...">
                </div>
                <div class="sec-dot-row">
                    <span style="white-space:nowrap;">សាលាមធ្យមសិក្សា៖</span>
                    <input type="text" class="sec-dot-inp" value="${esc(sec.school)}" oninput="updateSecConfigField('school',this.value)" placeholder="ឈ្មោះសាលា...">
                </div>
            </div>

            <div class="sec-section-title" style="display:flex;align-items:center;gap:28px;margin-bottom:5px;">
                <span>១. ព័ត៌មានសាវតាគ្រូបន្ទុកថ្នាក់ទី</span>
                <span style="font-weight:700;font-size:14px;">${esc(classKhDisplay)}</span>
            </div>

            <div class="sec-grid-2">
                <table class="sec-tbl">
                    <tbody>
                        <tr>
                            <td class="sec-lbl" style="width:46%;">ឈ្មោះជាអក្សរខ្មែរ</td>
                            <td><input type="text" class="sec-cell-inp sec-bold-moul" value="${esc(sec.teacherName)}" oninput="updateSecConfigField('teacherName',this.value)"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">ភេទ</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherGender)}" oninput="updateSecConfigField('teacherGender',this.value)" placeholder="ប្រុស / ស្រី"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">អាយុ</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherAge)}" oninput="updateSecConfigField('teacherAge',this.value)" placeholder="ឧ. ៣៤"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">ជនជាតិដើមភាគតិច</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherEthnic)}" oninput="updateSecConfigField('teacherEthnic',this.value)" placeholder="ទេ"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">កម្រិតវប្បធម៌</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherEdu)}" oninput="updateSecConfigField('teacherEdu',this.value)" placeholder="ឧ. បរិញ្ញាបត្រ"></td>
                        </tr>
                    </tbody>
                </table>

                <table class="sec-tbl">
                    <tbody>
                        <tr>
                            <td class="sec-lbl" style="width:52%;">ចំនួនឆ្នាំបម្រើការងារអប់រំ</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherExpYears)}" oninput="updateSecConfigField('teacherExpYears',this.value)" placeholder="ឧ. ១២ឆ្នាំ"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">កម្រិតកាំប្រាក់</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherSalaryRank)}" oninput="updateSecConfigField('teacherSalaryRank',this.value)" placeholder="ឧ. ក ៣.១"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">មុខជំនាញដើម</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherMajor)}" oninput="updateSecConfigField('teacherMajor',this.value)" placeholder="ឧ. អក្សរសាស្ត្រខ្មែរ"></td>
                        </tr>
                        <tr>
                            <td class="sec-lbl">មុខវិជ្ជាបង្រៀន</td>
                            <td><input type="text" class="sec-cell-inp" value="${esc(sec.teacherSubject)}" oninput="updateSecConfigField('teacherSubject',this.value)" placeholder="ឧ. អក្សរសាស្ត្រខ្មែរ"></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="sec-main-split">
                <!-- LEFT COLUMN: Section 2 + Section 4 + Teacher Signature -->
                <div>
                    <div class="sec-section-title" style="margin-top:4px;">
                        ២.(ខ)សិស្សថ្មី សិស្សឡើងថ្នាក់ និងសិស្សត្រួតថ្នាក់<br>
                        <span style="font-weight:700;">សម្រាប់ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</span>
                    </div>
                    <div class="sec-tbl-scroll">
                    <table class="sec-tbl">
                        <thead>
                            <tr>
                                <th rowspan="3" style="width:18%;">អាយុ(ឆ្នាំ)</th>
                                <th colspan="6">ចំនួនសិស្ស</th>
                            </tr>
                            <tr>
                                <th colspan="2">សិស្សថ្មី</th>
                                <th colspan="2">សិស្សត្រួតថ្នាក់</th>
                                <th colspan="2">សរុប</th>
                            </tr>
                            <tr>
                                <th>សរុប</th>
                                <th>ស្រី</th>
                                <th>សរុប</th>
                                <th>ស្រី</th>
                                <th>សរុប</th>
                                <th>ស្រី</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${ageRowsHtml}
                            <tr style="font-weight:700;">
                                <td>សរុប</td>
                                <td>${data.ageTotals.newTot}</td>
                                <td>${data.ageTotals.newFem}</td>
                                <td>${data.ageTotals.repTot}</td>
                                <td>${data.ageTotals.repFem}</td>
                                <td>${data.ageTotals.allTot}</td>
                                <td>${data.ageTotals.allFem}</td>
                            </tr>
                        </tbody>
                    </table>
                    </div>

                    <div class="sec-section-title" style="margin-top:10px;">៤.សិស្សតាមជនជាតិដើមភាគតិច</div>
                    <div class="sec-tbl-scroll">
                    <table class="sec-tbl">
                        <thead>
                            <tr>
                                <th rowspan="2" style="width:36%;">ក្រុមអាយុ</th>
                                <th colspan="2">សិស្សជនជាតិដើមភាគតិច</th>
                            </tr>
                            <tr>
                                <th>សរុប</th>
                                <th>ស្រី</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>12-14</td>
                                <td>${data.ethnic['12-14'].tot}</td>
                                <td>${data.ethnic['12-14'].fem}</td>
                            </tr>
                            <tr>
                                <td>15-17</td>
                                <td>${data.ethnic['15-17'].tot}</td>
                                <td>${data.ethnic['15-17'].fem}</td>
                            </tr>
                            <tr>
                                <td>18+</td>
                                <td>${data.ethnic['18+'].tot}</td>
                                <td>${data.ethnic['18+'].fem}</td>
                            </tr>
                            <tr style="font-weight:700;">
                                <td>សរុប</td>
                                <td>${data.ethnic.total.tot}</td>
                                <td>${data.ethnic.total.fem}</td>
                            </tr>
                        </tbody>
                    </table>
                    </div>

                    <div style="text-align:center;margin-top:14px;font-size:11.5px;line-height:1.6;color:#000;">
                        <div>${esc(lunar)}</div>
                        <div>${esc(solar)}</div>
                        <div style="margin-top:4px;font-weight:700;">គ្រូបន្ទុកថ្នាក់</div>
                        ${renderTeacherSigHtml({ height: 52, sigHeight: 46, sigMaxW: 145 })}
                        <div id="secFooterTeacherName" class="moul" style="font-size:12px;margin-top:2px;color:#000;text-align:left;padding-left:48%;white-space:nowrap;">${esc(sec.teacherName || '.........................')}</div>
                    </div>
                </div>

                <!-- RIGHT COLUMN: Section 3 + Footnotes -->
                <div>
                    <div class="sec-section-title" style="margin-top:4px;font-size:11.3px;line-height:1.45;">
                        ៣.ចំនួនសិស្សជួបការលំបាកតាមកម្រិតថ្នាក់(សិស្សម្នាក់អាចរាប់បានច្រើន<br>
                        តាមភាពជាក់ស្ដែងបើសិស្សនោះពិការ ឬមានប៉ះពាល់ចំណុចច្រើនក្នុងបរិយាយ
                    </div>
                    <div class="sec-tbl-scroll">
                    <table class="sec-tbl">
                        <thead>
                            <tr>
                                <th colspan="2" rowspan="2" style="width:68%;">បរិយាយ</th>
                                <th colspan="2">ចំនួនសិស្សជួបការលំបាក</th>
                            </tr>
                            <tr>
                                <th style="width:16%;">សរុប</th>
                                <th style="width:16%;">ស្រី</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${buildSec3GroupRows('សិស្សពិការ*', data.groupUnique.dis, data.disItems)}
                            ${buildSec3GroupRows('សិស្សជួបការលំបាកផ្នែកសុខភាព*', data.groupUnique.health, data.healthItems)}
                            ${buildSec3GroupRows('សិស្សជួបការលំបាក*', data.groupUnique.vuln, data.vulnItems)}
                        </tbody>
                    </table>
                    </div>

                    <div class="sec-footnote">
                        <div style="margin-bottom:6px;">*សំដៅលើចំនួនសិស្សសរុប(ដោយរាប់ចំនួនសិស្សតែម្ដងគត់ទោះបីសិស្សនោះមានពិការភាពច្រើនប្រភេទក៏ដោយ</div>
                        <div>**សំដៅលើចំនួនសិស្សសរុបតាមប្រភេទ(ដោយរាប់សិស្សម្នាក់បានច្រើនដងតាមប្រភេទពិការភាពជាក់ស្ដែងរបស់សិស្សនោះប្រសិនបើសិស្សនោះមានពិការភាពច្រើនប្រភេទ)</div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function saveSecTeacherInfo() {
    const btn = document.getElementById('btnSaveSecInfo');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងរក្សាទុក...'; }
    try {
        // Ensure defaults are materialized into HR.admin.config.secReport before saving
        HR.admin.config.secReport = getSecReportConfig();
        await saveAdminField('configJson', JSON.stringify(HR.admin.config));
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
}

async function downloadSecReportA4Pdf() {
    const sheet = document.getElementById('secReportSheet');
    if (!sheet) return;
    await downloadA4PortraitSheetPdf(sheet, {
        buttonId: 'btnDownloadSecPdf',
        singlePage: true,
        filename: `SEC_Report_Beginning_A4_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`
    });
}

// ==================== SEC END-OF-YEAR REPORT (តារាងSECចុងឆ្នាំ — A4 LANDSCAPE) ====================
const SEC_END_SUBJECTS = [
    { key: 'khmer',     label: 'ភាសាខ្មែរ',      defaultMax: 100, keywords: ['ភាសាខ្មែរ', 'អក្សរសាស្ត្រខ្មែរ', 'ខ្មែរ', 'khmer'] },
    { key: 'civics',    label: 'ពលរដ្ឋ',         defaultMax: 50,  keywords: ['ពលរដ្ឋ', 'សីលធម៌', 'civic', 'moral'] },
    { key: 'history',   label: 'ប្រវត្តិវិទ្យា',    defaultMax: 50,  keywords: ['ប្រវត្តិវិទ្យា', 'ប្រវត្តិ', 'history'] },
    { key: 'geography', label: 'ភូមិវិទ្យា',       defaultMax: 50,  keywords: ['ភូមិវិទ្យា', 'ភូមិ', 'geo'] },
    { key: 'math',      label: 'គណិតវិទ្យា',     defaultMax: 100, keywords: ['គណិតវិទ្យា', 'គណិត', 'math'] },
    { key: 'physics',   label: 'រូបវិទ្យា',        defaultMax: 50,  keywords: ['រូបវិទ្យា', 'រូប', 'phys'] },
    { key: 'chemistry', label: 'គីមីវិទ្យា',       defaultMax: 50,  keywords: ['គីមីវិទ្យា', 'គីមី', 'chem'] },
    { key: 'biology',   label: 'ជីវវិទ្យា',        defaultMax: 50,  keywords: ['ជីវវិទ្យា', 'ជីវ', 'bio'] },
    { key: 'earth',     label: 'ផែនដីវិទ្យា',     defaultMax: 50,  keywords: ['ផែនដីវិទ្យា', 'ផែនដី', 'earth'] },
    { key: 'foreign',   label: 'ភាសាបរទេស',     defaultMax: 50,  keywords: ['ភាសាបរទេស', 'អង់គ្លេស', 'បារាំង', 'english', 'french', 'foreign'] }
];

const SEC_END_BINS = [
    { key: 'b0',  label: '0' },
    { key: 'b1',  label: '1 - 10' },
    { key: 'b2',  label: '11 - 20' },
    { key: 'b3',  label: '21 - 30' },
    { key: 'b4',  label: '31 - 40' },
    { key: 'b5',  label: '41 - 50' },
    { key: 'b6',  label: '51 - 60' },
    { key: 'b7',  label: '61 - 70' },
    { key: 'b8',  label: '71 - 80' },
    { key: 'b9',  label: '81 - 90' },
    { key: 'b10', label: '91 - 100' },
    { key: 'b11', label: '101-110' },
    { key: 'b12', label: '111-120' },
    { key: 'b13', label: '121-130' },
    { key: 'b14', label: '131-140' },
    { key: 'b15', label: '141-150' }
];

function inferCommonStudentCommune() {
    const counts = {};
    let best = '';
    let bestN = 0;
    (HR.students || []).forEach(stu => {
        const p = getStudentProfileObj(stu);
        const c = String(p.addrCommune || p.pobCommune || stu.commune || '').trim();
        if (!c) return;
        counts[c] = (counts[c] || 0) + 1;
        if (counts[c] > bestN) { bestN = counts[c]; best = c; }
    });
    return best;
}

function getSecEndReportConfig() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.secEndReport || typeof HR.admin.config.secEndReport !== 'object') {
        HR.admin.config.secEndReport = {};
    }
    const se = HR.admin.config.secEndReport;
    const beg = getSecReportConfig();
    if (!se.manualCells || typeof se.manualCells !== 'object') se.manualCells = {};

    return {
        province: se.province !== undefined ? se.province : beg.province,
        district: se.district !== undefined ? se.district : beg.district,
        commune: se.commune !== undefined ? se.commune : inferCommonStudentCommune(),
        school: se.school !== undefined ? se.school : beg.school,
        schoolCode: se.schoolCode !== undefined ? se.schoolCode : '',
        fillerPhone: se.fillerPhone !== undefined ? se.fillerPhone : '',
        classType: se.classType !== undefined ? se.classType : 'គ្មានប្រភេទថ្នាក់',
        fillDay: se.fillDay !== undefined ? se.fillDay : '',
        fillMonth: se.fillMonth !== undefined ? se.fillMonth : '',
        fillYear: se.fillYear !== undefined ? se.fillYear : '',
        fillerName: se.fillerName !== undefined ? se.fillerName : (beg.teacherName || (HR.teacher && HR.teacher.fullName) || ''),
        manualCells: se.manualCells
    };
}

function updateSecEndField(field, value) {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.secEndReport || typeof HR.admin.config.secEndReport !== 'object') {
        HR.admin.config.secEndReport = {};
    }
    HR.admin.config.secEndReport[field] = value;
    setSecEndDirty(true);
}

function matchClassSubjectForSecEnd(spec) {
    if (!Array.isArray(HR.subjects) || HR.subjects.length === 0) return null;
    const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
    for (const kw of spec.keywords) {
        const k = norm(kw);
        const hit = HR.subjects.find(sub => norm(sub.subjectName).includes(k));
        if (hit) return hit;
    }
    return null;
}

function getSecEndBinIndex(score) {
    if (!isFinite(score) || score <= 0) return 0;
    const idx = Math.ceil(score / 10);
    return Math.max(1, Math.min(15, idx));
}

function computeSecEndAutoData() {
    const rows = {};
    let matchedSubjectsCount = 0;
    let totalScoredEntries = 0;

    const students = HR.students || [];
    const femaleStudents = students.filter(s => getShortGender(s.gender) === 'ស');
    const maleStudents = students.filter(s => getShortGender(s.gender) !== 'ស');

    SEC_END_SUBJECTS.forEach(spec => {
        const matchedSub = matchClassSubjectForSecEnd(spec);
        if (matchedSub) matchedSubjectsCount++;
        const maxScore = (matchedSub && Number(matchedSub.maxScore) > 0) ? Number(matchedSub.maxScore) : spec.defaultMax;
        const passThreshold = maxScore / 2;

        const calcGender = (list) => {
            const bins = {};
            SEC_END_BINS.forEach(b => { bins[b.key] = 0; });
            let passed = 0;
            list.forEach(stu => {
                let avg = 0;
                let hasAny = false;
                if (matchedSub) {
                    const raw1 = HR.scoreMap[`EXAM_S1_${stu.id}_${matchedSub.id}`];
                    const raw2 = HR.scoreMap[`EXAM_S2_${stu.id}_${matchedSub.id}`];
                    const has1 = raw1 !== undefined && raw1 !== null && raw1 !== '' && !isNaN(Number(raw1));
                    const has2 = raw2 !== undefined && raw2 !== null && raw2 !== '' && !isNaN(Number(raw2));
                    if (has1 || has2) {
                        hasAny = true;
                        totalScoredEntries++;
                        const v1 = has1 ? Number(raw1) : 0;
                        const v2 = has2 ? Number(raw2) : 0;
                        avg = (v1 + v2) / 2;
                    }
                }
                const binIdx = getSecEndBinIndex(avg);
                bins[SEC_END_BINS[binIdx].key]++;
                if (hasAny && avg >= passThreshold) passed++;
            });
            return { bins, total: list.length, passed };
        };

        rows[spec.key] = {
            spec,
            matchedSub,
            maxScore,
            passThreshold,
            F: calcGender(femaleStudents),
            M: calcGender(maleStudents)
        };
    });

    return {
        rows,
        matchedSubjectsCount,
        totalScoredEntries,
        totalStudents: students.length,
        femaleCount: femaleStudents.length,
        maleCount: maleStudents.length
    };
}

function getSecEndEffectiveCellVal(autoData, manualCells, subjKey, genKey, cellKey) {
    const mKey = `${subjKey}_${genKey}_${cellKey}`;
    if (manualCells && manualCells[mKey] !== undefined && manualCells[mKey] !== '') {
        const parsed = parseInt(secToAsciiDigits(manualCells[mKey]), 10);
        return isNaN(parsed) ? 0 : Math.max(0, parsed);
    }
    const r = autoData.rows[subjKey]?.[genKey];
    if (!r) return 0;
    if (cellKey === 'pass') return r.passed || 0;
    return r.bins[cellKey] || 0;
}

function updateSecEndCell(subjKey, genKey, cellKey, inputEl) {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.secEndReport || typeof HR.admin.config.secEndReport !== 'object') {
        HR.admin.config.secEndReport = {};
    }
    if (!HR.admin.config.secEndReport.manualCells || typeof HR.admin.config.secEndReport.manualCells !== 'object') {
        HR.admin.config.secEndReport.manualCells = {};
    }
    const raw = secToAsciiDigits(String(inputEl.value || '').trim());
    const num = raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0);
    HR.admin.config.secEndReport.manualCells[`${subjKey}_${genKey}_${cellKey}`] = num;
    inputEl.classList.toggle('is-zero', num === 0);
    setSecEndDirty(true);

    if (cellKey !== 'pass') {
        // Recompute row total live from all 16 bin inputs
        let sum = 0;
        SEC_END_BINS.forEach(b => {
            const el = document.getElementById(`secEndCell_${subjKey}_${genKey}_${b.key}`);
            if (el) {
                const v = parseInt(secToAsciiDigits(el.value || '0'), 10);
                if (!isNaN(v) && v > 0) sum += v;
            }
        });
        const totEl = document.getElementById(`secEndTot_${subjKey}_${genKey}`);
        if (totEl) {
            totEl.textContent = String(sum);
            totEl.classList.toggle('is-zero', sum === 0);
        }
    }
}

async function recomputeSecEndReportFromScores() {
    const se = getSecEndReportConfig();
    const overrideCount = Object.keys(se.manualCells || {}).length;
    if (overrideCount > 0) {
        const res = await Swal.fire({
            icon: 'question',
            title: 'គណនាតារាង SEC ចុងឆ្នាំឡើងវិញ?',
            text: `មានទិន្នន័យកែប្រែដោយដៃ ${overrideCount} ប្រឡោះ។ តើលោកគ្រូចង់ជំនួសដោយការគណនាស្វ័យប្រវត្តិពីពិន្ទុប្រឡងឆមាសទី១ + ឆមាសទី២ ទាំងអស់ទេ?`,
            showCancelButton: true,
            confirmButtonText: '🔄 គណនាស្វ័យប្រវត្តិឡើងវិញ',
            cancelButtonText: 'បោះបង់',
            confirmButtonColor: '#6d28d9'
        });
        if (!res.isConfirmed) return;
        HR.admin.config.secEndReport.manualCells = {};
        setSecEndDirty(true);
    }
    renderSecEndReportTab();
    Swal.fire({
        icon: 'success',
        title: 'បានគណនាតារាង SEC ចុងឆ្នាំរួចរាល់!',
        text: 'ប្រព័ន្ធបានស្រង់ពិន្ទុមធ្យម (ប្រឡងឆមាសទី១ + ប្រឡងឆមាសទី២) ÷ ២ តាមមុខវិជ្ជាទាំង ១០ ដោយស្វ័យប្រវត្តិ។',
        timer: 2000,
        showConfirmButton: false
    });
}

function renderSecEndReportTab() {
    const area = document.getElementById('secReportArea');
    if (!area) return;

    const se = getSecEndReportConfig();
    const auto = computeSecEndAutoData();
    const academicYearKh = toKhmerNum(String(HR.academicYear || '2025 - 2026').replace(/\s*-\s*/g, ' - '));
    const classKhDisplay = toKhmerNum(HR.className || '');
    const manualCount = Object.keys(se.manualCells || {}).length;

    const noticeBar = document.getElementById('secAutoNoticeBar');
    if (noticeBar) {
        if (auto.totalStudents === 0) {
            noticeBar.innerHTML = `
                <div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:9px;padding:9px 14px;margin-bottom:12px;font-size:0.83rem;color:#92400e;">
                    ⚠️ មិនទាន់មានឈ្មោះសិស្សក្នុងថ្នាក់ «${esc(HR.className)}» នៅឡើយទេ — លោកគ្រូអាចបញ្ចូលទិន្នន័យដោយផ្ទាល់ក្នុងតារាង ឬបន្ថែមឈ្មោះសិស្ស និងពិន្ទុឆមាសជាមុនសិន។
                </div>`;
        } else if (auto.totalScoredEntries === 0) {
            noticeBar.innerHTML = `
                <div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:9px;padding:9px 14px;margin-bottom:12px;font-size:0.83rem;color:#92400e;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <span>ℹ️ មិនទាន់មានពិន្ទុ <b>«ប្រឡងឆមាសទី១»</b> ឬ <b>«ប្រឡងឆមាសទី២»</b> ក្នុងផ្ទាំងស្រង់ពិន្ទុនៅឡើយទេ (ផ្គូផ្គងមុខវិជ្ជាបាន ${auto.matchedSubjectsCount}/10 • សិស្ស ${auto.totalStudents} នាក់ ស្រី ${auto.femaleCount} ប្រុស ${auto.maleCount}) — លោកគ្រូអាចបំពេញពិន្ទុឆមាស ឬចុចកែតួលេខផ្ទាល់ក្នុងតារាងខាងក្រោមបាន។</span>
                    <button type="button" class="btn btn-sm" style="background:#f59e0b;color:#fff;" onclick="switchTab('tab-scores', document.querySelector('.hr-tab[data-tab=&quot;tab-scores&quot;]'))">📝 ទៅបញ្ចូលពិន្ទុឆមាស</button>
                </div>`;
        } else {
            noticeBar.innerHTML = `
                <div style="background:#f0fdf4;border:1.5px solid #86efac;border-radius:9px;padding:8px 14px;margin-bottom:12px;font-size:0.82rem;color:#166534;font-weight:600;">
                    ✅ តារាង SEC ចុងឆ្នាំត្រូវបានគណនាស្វ័យប្រវត្តិពី <b>(ប្រឡងឆមាសទី១ + ប្រឡងឆមាសទី២) ÷ ២</b> (ផ្គូផ្គងមុខវិជ្ជា ${auto.matchedSubjectsCount}/10 • សិស្សសរុប ${auto.totalStudents} នាក់៖ ស្រី ${auto.femaleCount}, ប្រុស ${auto.maleCount}${manualCount > 0 ? ` • មានការកែដោយដៃ ${manualCount} ប្រឡោះ` : ''}) — ចុចលើប្រឡោះណាមួយដើម្បីកែសម្រួលដោយផ្ទាល់ រួចចុច «💾 រក្សាទុក» ឬ «📥 ដោនឡូត PDF»។
                </div>`;
        }
    }

    const binHeadersHtml = SEC_END_BINS.map(b => `<th>${esc(b.label)}</th>`).join('');

    const tbodyHtml = SEC_END_SUBJECTS.map(spec => {
        const buildGenderRow = (genKey, genLabel, isFirstRow) => {
            let rowSum = 0;
            const binTds = SEC_END_BINS.map(b => {
                const val = getSecEndEffectiveCellVal(auto, se.manualCells, spec.key, genKey, b.key);
                rowSum += val;
                return `<td><input type="text" size="1" inputmode="numeric" id="secEndCell_${spec.key}_${genKey}_${b.key}" class="sec-end-num-inp ${val === 0 ? 'is-zero' : ''}" value="${val}" oninput="updateSecEndCell('${spec.key}','${genKey}','${b.key}',this)"></td>`;
            }).join('');
            const passVal = getSecEndEffectiveCellVal(auto, se.manualCells, spec.key, genKey, 'pass');
            const subjTd = isFirstRow
                ? `<td rowspan="2" class="sec-end-subj sec-end-sticky-subj">${esc(spec.label)}</td>`
                : '';
            return `<tr class="${isFirstRow ? 'sec-end-row-f' : 'sec-end-row-m'}">
                ${subjTd}
                <td class="sec-end-gen sec-end-sticky-gen">${genLabel}</td>
                ${binTds}
                <td id="secEndTot_${spec.key}_${genKey}" class="sec-end-tot-cell ${rowSum === 0 ? 'is-zero' : ''}">${rowSum}</td>
                <td><input type="text" size="1" inputmode="numeric" id="secEndCell_${spec.key}_${genKey}_pass" class="sec-end-num-inp ${passVal === 0 ? 'is-zero' : ''}" value="${passVal}" oninput="updateSecEndCell('${spec.key}','${genKey}','pass',this)"></td>
            </tr>`;
        };
        return buildGenderRow('F', 'ស្រី', true) + buildGenderRow('M', 'ប្រុស', false);
    }).join('');

    area.innerHTML = `
        <div class="sec-end-scroll-wrap">
            <div id="secEndReportSheet" class="sec-end-a4-sheet">
                <div style="text-align:center;line-height:1.8;margin-bottom:4px;">
                    <div class="moul" style="font-size:15px;color:#000;">តារាងស្រង់ពិន្ទុតាមមុខវិជ្ជាសម្រាប់សាលាមធ្យមសិក្សាឆ្នាំ ${esc(academicYearKh)}</div>
                    <div class="moul" style="font-size:14px;color:#000;">( សម្រាប់គ្រូ )</div>
                </div>

                <div class="sec-end-meta-grid">
                    <table class="sec-end-meta-tbl">
                        <colgroup>
                            <col style="width:15%;">
                            <col style="width:24%;">
                            <col style="width:3.5%;">
                            <col style="width:57.5%;">
                        </colgroup>
                        <tbody>
                            <tr>
                                <td>អាសយដ្ឋាន៖</td>
                                <td>ឈ្មោះរាជធានី ខេត្ត</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp" value="${esc(se.province)}" oninput="updateSecEndField('province',this.value)" placeholder="ខេត្ត..."></td>
                            </tr>
                            <tr>
                                <td></td>
                                <td>ឈ្មោះក្រុង ស្រុក ខណ្ឌ</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp" value="${esc(se.district)}" oninput="updateSecEndField('district',this.value)" placeholder="ស្រុក/ក្រុង..."></td>
                            </tr>
                            <tr>
                                <td></td>
                                <td>ឈ្មោះឃុំ សង្កាត់</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp" value="${esc(se.commune)}" oninput="updateSecEndField('commune',this.value)" placeholder="ឃុំ/សង្កាត់..."></td>
                            </tr>
                            <tr>
                                <td></td>
                                <td>ឈ្មោះសាលារៀន</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp" value="${esc(se.school)}" oninput="updateSecEndField('school',this.value)" placeholder="ឈ្មោះសាលា..."></td>
                            </tr>
                        </tbody>
                    </table>

                    <table class="sec-end-meta-tbl">
                        <colgroup>
                            <col style="width:37%;">
                            <col style="width:5%;">
                            <col style="width:58%;">
                        </colgroup>
                        <tbody>
                            <tr>
                                <td>&nbsp;</td>
                                <td></td>
                                <td></td>
                            </tr>
                            <tr>
                                <td>លេខកូតសាលា</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp is-regular" value="${esc(se.schoolCode)}" oninput="updateSecEndField('schoolCode',this.value)" placeholder=""></td>
                            </tr>
                            <tr>
                                <td>លេខទូរស័ព្ទអ្នកបំពេញ</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp is-regular" value="${esc(se.fillerPhone)}" oninput="updateSecEndField('fillerPhone',this.value)" placeholder="012..."></td>
                            </tr>
                            <tr>
                                <td>ប្រភេទថ្នាក់</td>
                                <td style="text-align:center;">៖</td>
                                <td><input type="text" class="sec-end-meta-inp" list="secEndClassTypeSuggestions" value="${esc(se.classType)}" oninput="updateSecEndField('classType',this.value)" placeholder="គ្មានប្រភេទថ្នាក់"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div style="text-align:center;margin:2px 0 4px;">
                    <div class="moul" style="font-size:13.5px;color:#000;">លទ្ធផលសិក្សារបស់សិស្ស ថ្នាក់ទី ${esc(classKhDisplay)} ឆ្នាំសិក្សា ${esc(academicYearKh)}</div>
                </div>

                <div class="sec-end-mobile-hint no-print">
                    <span>👆 អូសតារាងទៅឆ្វេង-ស្តាំ ដើម្បីមើល និងកែប្រែចន្លោះពិន្ទុទាំង ១៦ (ជួរ «មុខវិជ្ជា • ភេទ» ចាក់សោខាងឆ្វេង)</span>
                </div>

                <div class="sec-end-tbl-scroll">
                <table class="sec-end-tbl">
                    <colgroup>
                        <col style="width:9.6%;">
                        <col style="width:4.4%;">
                        <col style="width:3.8%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:4.55%;">
                        <col style="width:5.0%;">
                        <col style="width:5.15%;">
                        <col style="width:5.15%;">
                        <col style="width:5.15%;">
                        <col style="width:5.15%;">
                        <col style="width:5.15%;">
                        <col style="width:5.15%;">
                        <col style="width:4.6%;">
                        <col style="width:5.3%;">
                    </colgroup>
                    <thead>
                        <tr>
                            <th rowspan="2" class="sec-end-sticky-subj">មុខវិជ្ជា</th>
                            <th rowspan="2" class="sec-end-sticky-gen">ភេទ</th>
                            <th colspan="16">ពិន្ទុមធ្យម(ប្រឡងឆមាសទី១+ប្រឡងឆមាសទី២) ចែកនឹង ២</th>
                            <th rowspan="2">សរុប</th>
                            <th rowspan="2" style="line-height:1.35;">សរុប<br>សិស្សជាប់</th>
                        </tr>
                        <tr class="sec-end-bin-row">
                            ${binHeadersHtml}
                        </tr>
                    </thead>
                    <tbody>
                        ${tbodyHtml}
                    </tbody>
                </table>
                </div>

                <div class="sec-end-footer">
                    <div class="sec-end-footer-box">
                        <div style="display:flex;align-items:baseline;gap:2px;white-space:nowrap;">
                            <span>បំពេញនៅថ្ងៃទី៖</span>
                            <input type="text" class="sec-end-dot-sm" value="${esc(se.fillDay)}" oninput="updateSecEndField('fillDay',this.value)" placeholder="">
                            <span>/</span>
                            <input type="text" class="sec-end-dot-sm" value="${esc(se.fillMonth)}" oninput="updateSecEndField('fillMonth',this.value)" placeholder="">
                            <span>/20</span>
                            <input type="text" class="sec-end-dot-sm" style="width:46px;" value="${esc(se.fillYear)}" oninput="updateSecEndField('fillYear',this.value)" placeholder="">
                        </div>
                        <div style="display:flex;align-items:baseline;gap:6px;white-space:nowrap;margin-top:5px;">
                            <span>បំពេញដោយ៖</span>
                            <input type="text" class="sec-end-filler-inp" value="${esc(se.fillerName)}" oninput="updateSecEndField('fillerName',this.value)" placeholder="ឈ្មោះគ្រូ...">
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;position:relative;min-height:34px;margin-top:3px;">
                            <span>ហត្ថលេខា ៖</span>
                            <span style="display:inline-block;width:190px;border-bottom:1.2px dotted #000;position:relative;height:22px;">
                                ${(() => {
                                    const { showTeacherSig } = getDocSignatureSettings();
                                    const hasSig = showTeacherSig && Boolean(HR.teacher && HR.teacher.signature);
                                    return hasSig
                                        ? `<img src="${HR.teacher.signature}" alt="ហត្ថលេខាគ្រូ" style="position:absolute;left:50%;bottom:2px;transform:translateX(-50%);max-height:42px;max-width:140px;object-fit:contain;mix-blend-mode:multiply;pointer-events:none;">`
                                        : '';
                                })()}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function saveSecEndReport() {
    const btn = document.getElementById('btnSaveSecEndInfo');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងរក្សាទុក...'; }
    try {
        HR.admin.config.secEndReport = getSecEndReportConfig();
        await saveAdminField('configJson', JSON.stringify(HR.admin.config));
        setSecEndDirty(false);
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
}

async function downloadSecEndReportA4LandscapePdf() {
    const sheet = document.getElementById('secEndReportSheet');
    const JsPdfCtor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : window.jsPDF;
    if (!sheet || typeof html2canvas === 'undefined' || !JsPdfCtor) {
        printA4LandscapeDocument();
        return;
    }
    const btn = document.getElementById('btnDownloadSecEndPdf');
    const origBtnHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងបង្កើត PDF...'; }

    if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (_) {}
    }

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1122px;z-index:-1;background:#ffffff;';
    document.body.appendChild(host);

    try {
        const clone = sheet.cloneNode(true);
        clone.removeAttribute('id');
        clone.classList.add('pdf-export-clone');
        clone.classList.remove('hm-sheet-hidden-screen');
        clone.style.setProperty('display', 'block', 'important');
        clone.style.setProperty('width', '1122px', 'important');
        clone.style.setProperty('max-width', '1122px', 'important');
        clone.style.setProperty('min-width', '1122px', 'important');
        clone.style.setProperty('min-height', '793px', 'important');
        clone.style.setProperty('margin', '0', 'important');
        clone.style.setProperty('padding', '22px 30px 18px', 'important');
        clone.style.setProperty('border', 'none', 'important');
        clone.style.setProperty('box-shadow', 'none', 'important');
        clone.style.setProperty('border-radius', '0', 'important');
        clone.style.setProperty('background-color', '#ffffff', 'important');
        clone.querySelectorAll('.no-print').forEach(el => el.remove());
        clone.querySelectorAll('*').forEach(el => { el.style.letterSpacing = '0px'; });

        const srcInputs = sheet.querySelectorAll('input');
        const clnInputs = clone.querySelectorAll('input');
        clnInputs.forEach((el, idx) => {
            const orig = srcInputs[idx] || el;
            const val = (orig.value || '').trim();
            const span = document.createElement('div');
            span.textContent = val;
            if (el.classList.contains('sec-end-num-inp')) {
                const isZero = el.classList.contains('is-zero') || val === '0';
                span.style.cssText = `font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13px;font-weight:400;line-height:1.38;text-align:center;color:${isZero ? '#d1d5db' : '#000000'};padding:1px 0;min-height:18px;letter-spacing:0px;`;
            } else if (el.classList.contains('sec-end-meta-inp')) {
                const fw = el.classList.contains('is-regular') ? '400' : '700';
                span.style.cssText = `font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13.5px;font-weight:${fw};line-height:1.55;text-align:left;color:#000000;padding:1px 4px;min-height:20px;letter-spacing:0px;`;
            } else if (el.classList.contains('sec-end-filler-inp')) {
                span.style.cssText = `display:inline-block;font-family:'Moul','Khmer OS Muol Light','Kantumruy Pro',serif;font-size:13.5px;font-weight:400;line-height:1.6;color:#000000;padding:0 6px;min-width:160px;letter-spacing:0px;`;
            } else if (el.classList.contains('sec-end-dot-sm')) {
                const w = el.style.width || '56px';
                span.style.cssText = `display:inline-block;width:${w};border-bottom:1.1px dotted #000000;text-align:center;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13.5px;font-weight:400;color:#000000;min-height:18px;line-height:1.4;letter-spacing:0px;`;
            } else {
                span.style.cssText = `font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:13px;color:#000000;letter-spacing:0px;`;
            }
            el.parentNode.replaceChild(span, el);
        });

        host.appendChild(clone);
        await ensurePdfImagesReady(clone);
        const canvas = await html2canvas(clone, {
            scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false, width: 1122, windowWidth: 1160
        });
        const pdf = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const pageW = pdf.internal.pageSize.getWidth();  // 297mm
        const pageH = pdf.internal.pageSize.getHeight(); // 210mm
        const margin = 4;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;
        const offsetX = margin + (maxW - drawW) / 2;
        const offsetY = margin + (maxH - drawH) / 2;
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
        pdf.save(`SEC_Report_EndOfYear_A4_Landscape_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`);
    } catch (err) {
        console.error('SEC End-of-Year A4 Landscape PDF error:', err);
        printA4LandscapeDocument();
    } finally {
        host.remove();
        if (btn) { btn.disabled = false; btn.innerHTML = origBtnHtml; }
    }
}

function exportSecEndReportExcel() {
    if (typeof XLSX === 'undefined') {
        Swal.fire('កំហុស', 'មិនអាចទាញយក Excel បានទេ', 'error');
        return;
    }
    const se = getSecEndReportConfig();
    const auto = computeSecEndAutoData();
    const academicYearKh = toKhmerNum(String(HR.academicYear || '2025 - 2026').replace(/\s*-\s*/g, ' - '));
    const classKhDisplay = toKhmerNum(HR.className || '');

    const aoa = [
        [`តារាងស្រង់ពិន្ទុតាមមុខវិជ្ជាសម្រាប់សាលាមធ្យមសិក្សាឆ្នាំ ${academicYearKh}`],
        ['( សម្រាប់គ្រូ )'],
        ['អាសយដ្ឋាន៖', 'ឈ្មោះរាជធានី ខេត្ត ៖', se.province || '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''],
        ['', 'ឈ្មោះក្រុង ស្រុក ខណ្ឌ ៖', se.district || '', '', '', '', '', '', '', '', '', 'លេខកូតសាលា ៖', se.schoolCode || '', '', '', '', '', '', '', ''],
        ['', 'ឈ្មោះឃុំ សង្កាត់ ៖', se.commune || '', '', '', '', '', '', '', '', '', 'លេខទូរស័ព្ទអ្នកបំពេញ ៖', se.fillerPhone || '', '', '', '', '', '', '', ''],
        ['', 'ឈ្មោះសាលារៀន ៖', se.school || '', '', '', '', '', '', '', '', '', 'ប្រភេទថ្នាក់ ៖', se.classType || '', '', '', '', '', '', '', ''],
        [`លទ្ធផលសិក្សារបស់សិស្ស ថ្នាក់ទី ${classKhDisplay} ឆ្នាំសិក្សា ${academicYearKh}`],
        ['មុខវិជ្ជា', 'ភេទ', 'ពិន្ទុមធ្យម(ប្រឡងឆមាសទី១+ប្រឡងឆមាសទី២) ចែកនឹង ២', ...Array(15).fill(''), 'សរុប', 'សរុប សិស្សជាប់'],
        ['', '', ...SEC_END_BINS.map(b => b.label), '', '']
    ];

    SEC_END_SUBJECTS.forEach(spec => {
        ['F', 'M'].forEach((genKey, gIdx) => {
            let sum = 0;
            const binVals = SEC_END_BINS.map(b => {
                const v = getSecEndEffectiveCellVal(auto, se.manualCells, spec.key, genKey, b.key);
                sum += v;
                return v;
            });
            const passVal = getSecEndEffectiveCellVal(auto, se.manualCells, spec.key, genKey, 'pass');
            aoa.push([gIdx === 0 ? spec.label : '', genKey === 'F' ? 'ស្រី' : 'ប្រុស', ...binVals, sum, passVal]);
        });
    });

    aoa.push([]);
    aoa.push([...Array(12).fill(''), `បំពេញនៅថ្ងៃទី៖ ${se.fillDay || '.....'}/${se.fillMonth || '.....'}/20${se.fillYear || '....'}`]);
    aoa.push([...Array(12).fill(''), `បំពេញដោយ៖ ${se.fillerName || ''}`]);
    aoa.push([...Array(12).fill(''), 'ហត្ថលេខា ៖ ...................................']);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 19 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 19 } },
        { s: { r: 6, c: 0 }, e: { r: 6, c: 19 } },
        { s: { r: 7, c: 0 }, e: { r: 8, c: 0 } },
        { s: { r: 7, c: 1 }, e: { r: 8, c: 1 } },
        { s: { r: 7, c: 2 }, e: { r: 7, c: 17 } },
        { s: { r: 7, c: 18 }, e: { r: 8, c: 18 } },
        { s: { r: 7, c: 19 }, e: { r: 8, c: 19 } }
    ];
    SEC_END_SUBJECTS.forEach((_, idx) => {
        const r = 9 + idx * 2;
        ws['!merges'].push({ s: { r, c: 0 }, e: { r: r + 1, c: 0 } });
    });
    ws['!cols'] = [
        { wch: 15 }, { wch: 7 },
        ...SEC_END_BINS.map((_, idx) => ({ wch: idx >= 10 ? 9 : 7 })),
        { wch: 8 }, { wch: 11 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `SEC_ចុងឆ្នាំ_${HR.className || 'Class'}`.slice(0, 31));
    XLSX.writeFile(wb, `SEC_EndOfYear_${HR.className || 'Class'}_${HR.academicYear || ''}.xlsx`);
}

// ==================== TAB: CLASS WEEKLY SCHEDULE (កាលវិភាគប្រចាំសប្តាហ៍ — A4 PORTRAIT) ====================
const HSCH_DAYS = ['ចន្ទ', 'អង្គារ៍', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];

function getClassScheduleState() {
    if (!HR.admin.config || typeof HR.admin.config !== 'object') HR.admin.config = {};
    if (!HR.admin.config.classSchedule || typeof HR.admin.config.classSchedule !== 'object') {
        HR.admin.config.classSchedule = {
            morning: [
                { time: '7 - 8',   days: ['', '', '', '', '', ''] },
                { time: '8 - 9',   days: ['', '', '', '', '', ''] },
                { time: '9 - 10',  days: ['', '', '', '', '', ''] },
                { time: '10 - 11', days: ['', '', '', '', '', ''] },
                { time: '',        days: ['', '', '', '', '', ''] }
            ],
            afternoon: [
                { time: '1 - 2', days: ['', '', '', '', '', ''] },
                { time: '2 - 3', days: ['', '', '', '', '', ''] },
                { time: '3 - 4', days: ['', '', '', '', '', ''] },
                { time: '4 - 5', days: ['', '', '', '', '', ''] }
            ],
            showTeacherNames: false,
            showLeftHomeroomSig: false
        };
    }
    const cs = HR.admin.config.classSchedule;
    if (!Array.isArray(cs.morning) || cs.morning.length === 0) {
        cs.morning = [
            { time: '7 - 8', days: ['', '', '', '', '', ''] },
            { time: '8 - 9', days: ['', '', '', '', '', ''] },
            { time: '9 - 10', days: ['', '', '', '', '', ''] },
            { time: '10 - 11', days: ['', '', '', '', '', ''] },
            { time: '', days: ['', '', '', '', '', ''] }
        ];
    }
    if (!Array.isArray(cs.afternoon) || cs.afternoon.length === 0) {
        cs.afternoon = [
            { time: '1 - 2', days: ['', '', '', '', '', ''] },
            { time: '2 - 3', days: ['', '', '', '', '', ''] },
            { time: '3 - 4', days: ['', '', '', '', '', ''] },
            { time: '4 - 5', days: ['', '', '', '', '', ''] }
        ];
    }
    ['morning', 'afternoon'].forEach(sec => {
        cs[sec].forEach(r => {
            if (!Array.isArray(r.days)) r.days = ['', '', '', '', '', ''];
            while (r.days.length < 6) r.days.push('');
        });
    });
    return cs;
}

function setClassScheduleDirty(dirty) {
    const b = document.getElementById('hschDirtyBadge');
    if (b) b.style.display = dirty ? 'inline-flex' : 'none';
}

function lookupSubjectTeacherName(subjectName) {
    const q = String(subjectName || '').trim().toLowerCase();
    if (!q || !Array.isArray(HR.subjects)) return '';
    const found = HR.subjects.find(s => String(s.subjectName || '').trim().toLowerCase() === q);
    return found && found.teacherName ? String(found.teacherName).trim() : '';
}

function populateScheduleSubjectSuggestions() {
    const dl = document.getElementById('hrScheduleSubjectSuggestions');
    if (!dl) return;
    const defaults = [
        'អក្សរសាស្ត្រខ្មែរ', 'គណិតវិទ្យា', 'រូបវិទ្យា', 'គីមីវិទ្យា', 'ជីវវិទ្យា',
        'ផែនដីវិទ្យា', 'ប្រវត្តិវិទ្យា', 'ភូមិវិទ្យា', 'សីលធម៌-ពលរដ្ឋ', 'ភាសាអង់គ្លេស',
        'ព័ត៌មានវិទ្យា', 'អប់រំកាយ និងកីឡា', 'គេហវិទ្យា', 'កសិកម្ម', 'បំណិនជីវិត'
    ];
    const seen = new Set();
    const list = [];
    (HR.subjects || []).forEach(s => {
        const n = String(s.subjectName || '').trim();
        if (n && !seen.has(n)) { seen.add(n); list.push(n); }
    });
    defaults.forEach(n => {
        if (!seen.has(n)) { seen.add(n); list.push(n); }
    });
    dl.innerHTML = list.map(n => `<option value="${esc(n)}"></option>`).join('');
}

function updateClassScheduleTime(session, rowIdx, val) {
    const cs = getClassScheduleState();
    if (cs[session] && cs[session][rowIdx]) {
        cs[session][rowIdx].time = val;
        setClassScheduleDirty(true);
    }
}

function updateClassScheduleCell(session, rowIdx, dayIdx, val) {
    const cs = getClassScheduleState();
    if (cs[session] && cs[session][rowIdx]) {
        cs[session][rowIdx].days[dayIdx] = val;
        setClassScheduleDirty(true);
        if (cs.showTeacherNames) {
            const subEl = document.getElementById(`hschTchr_${session}_${rowIdx}_${dayIdx}`);
            if (subEl) subEl.textContent = lookupSubjectTeacherName(val);
        }
    }
}

function addHomeroomScheduleRow(session) {
    const cs = getClassScheduleState();
    const arr = cs[session];
    if (!Array.isArray(arr) || arr.length >= 8) return;
    arr.push({ time: '', days: ['', '', '', '', '', ''] });
    setClassScheduleDirty(true);
    renderClassScheduleTab();
}

function removeHomeroomScheduleRow(session, rowIdx) {
    const cs = getClassScheduleState();
    const arr = cs[session];
    if (!Array.isArray(arr) || arr.length <= 1) return;
    arr.splice(rowIdx, 1);
    setClassScheduleDirty(true);
    renderClassScheduleTab();
}

function toggleScheduleOption(optKey, checked) {
    const cs = getClassScheduleState();
    cs[optKey] = Boolean(checked);
    setClassScheduleDirty(true);
    renderClassScheduleTab();
}

let HSCH_VIEW_MODE_USER = null; // null = auto (DAY on <=768px, SHEET on desktop)
let HSCH_MOBILE_DAY_IDX = (() => {
    const dow = new Date().getDay();
    return (dow >= 1 && dow <= 6) ? (dow - 1) : 0;
})();
let HSCH_MOBILE_STAMP_SUBJ = null; // null = typing mode, '__CLEAR__' = clear, else subject name

function getEffectiveClassScheduleViewMode() {
    if (HSCH_VIEW_MODE_USER === 'DAY' || HSCH_VIEW_MODE_USER === 'SHEET') return HSCH_VIEW_MODE_USER;
    return (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'DAY' : 'SHEET';
}

function setClassScheduleViewMode(mode) {
    HSCH_VIEW_MODE_USER = (mode === 'DAY') ? 'DAY' : 'SHEET';
    renderClassScheduleTab();
}

function selectClassScheduleMobileDay(dayIdx) {
    HSCH_MOBILE_DAY_IDX = Math.max(0, Math.min(HSCH_DAYS.length - 1, Number(dayIdx) || 0));
    renderClassScheduleTab();
}

function selectClassScheduleMobileStamp(val) {
    if (HSCH_MOBILE_STAMP_SUBJ === val) {
        HSCH_MOBILE_STAMP_SUBJ = null;
    } else {
        HSCH_MOBILE_STAMP_SUBJ = val;
    }
    renderClassScheduleTab();
}

function getClassScheduleSubjectChipList() {
    const defaults = [
        'អក្សរសាស្ត្រខ្មែរ', 'គណិតវិទ្យា', 'រូបវិទ្យា', 'គីមីវិទ្យា', 'ជីវវិទ្យា',
        'ផែនដីវិទ្យា', 'ប្រវត្តិវិទ្យា', 'ភូមិវិទ្យា', 'សីលធម៌-ពលរដ្ឋ', 'ភាសាអង់គ្លេស',
        'ព័ត៌មានវិទ្យា', 'អប់រំកាយ និងកីឡា', 'គេហវិទ្យា'
    ];
    const seen = new Set();
    const list = [];
    (HR.subjects || []).forEach(s => {
        const n = String(s.subjectName || '').trim();
        if (n && !seen.has(n)) { seen.add(n); list.push(n); }
    });
    if (list.length < 4) {
        defaults.forEach(n => {
            if (!seen.has(n)) { seen.add(n); list.push(n); }
        });
    }
    return list;
}

function applyClassScheduleMobileStamp(session, rowIdx, event) {
    if (HSCH_MOBILE_STAMP_SUBJ === null) return;
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const val = HSCH_MOBILE_STAMP_SUBJ === '__CLEAR__' ? '' : HSCH_MOBILE_STAMP_SUBJ;
    updateClassScheduleCell(session, rowIdx, HSCH_MOBILE_DAY_IDX, val);
    const inp = document.getElementById(`hschMobSubj_${session}_${rowIdx}`);
    if (inp) inp.value = val;
    const rowEl = document.getElementById(`hschMobRow_${session}_${rowIdx}`);
    if (rowEl) rowEl.classList.toggle('has-val', Boolean(val));
    const subEl = document.getElementById(`hschMobTchr_${session}_${rowIdx}`);
    if (subEl) subEl.textContent = lookupSubjectTeacherName(val);
    refreshClassScheduleMobileDayBadges();
}

function refreshClassScheduleMobileDayBadges() {
    const cs = getClassScheduleState();
    HSCH_DAYS.forEach((_, dIdx) => {
        let cnt = 0;
        (cs.morning || []).forEach(r => { if (String(r.days[dIdx] || '').trim()) cnt++; });
        (cs.afternoon || []).forEach(r => { if (String(r.days[dIdx] || '').trim()) cnt++; });
        const badge = document.getElementById(`hschMDayCnt_${dIdx}`);
        if (badge) badge.textContent = cnt;
    });
}

function buildClassScheduleSheetHtml() {
    const cs = getClassScheduleState();
    const cfg = HR.admin.config || {};
    const ministry = cfg.ministry || (HR.teacher.province ? `មន្ទីរអប់រំយុវជន និងកីឡា ${HR.teacher.province}` : 'មន្ទីរអប់រំយុវជន និងកីឡា');
    const school = cfg.school || HR.teacher.schoolName || 'វិទ្យាល័យ';
    const lunar = cfg.lunarDate || 'ថ្ងៃ............ ទី...... ខែ............ ឆ្នាំ............ ព.ស. ២៥......';
    const solar = cfg.solarDate || 'ថ្ងៃទី...... ខែ............ ឆ្នាំ ២០២៦';
    const teacherName = HR.teacher.fullName || '';
    const academicYearDisplay = String(HR.academicYear || '២០២៦-២០២៧').replace(/\s*-\s*/g, ' - ');
    const classKhDisplay = toKhmerNum(HR.className || '');

    const buildSessionRows = (sessionKey, rows) => {
        return rows.map((row, rIdx) => {
            const canDel = rows.length > 1 && ((sessionKey === 'morning' && rows.length > 5) || (sessionKey === 'afternoon' && rows.length > 4));
            const dayCells = HSCH_DAYS.map((_, dIdx) => {
                const val = row.days[dIdx] || '';
                const tchrHtml = cs.showTeacherNames
                    ? `<div id="hschTchr_${sessionKey}_${rIdx}_${dIdx}" class="hsch-teacher-sub">${esc(lookupSubjectTeacherName(val))}</div>`
                    : '';
                return `<td>
                    <input type="text" class="hsch-subj-inp" list="hrScheduleSubjectSuggestions" value="${esc(val)}"
                           oninput="updateClassScheduleCell('${sessionKey}',${rIdx},${dIdx},this.value)">
                    ${tchrHtml}
                </td>`;
            }).join('');
            return `<tr class="hsch-slot-row">
                <td style="position:relative;">
                    <input type="text" class="hsch-time-inp" value="${esc(row.time || '')}"
                           oninput="updateClassScheduleTime('${sessionKey}',${rIdx},this.value)">
                    ${canDel ? `<button type="button" class="no-print" onclick="removeHomeroomScheduleRow('${sessionKey}',${rIdx})" title="លុបជួរម៉ោងនេះ" style="position:absolute;left:2px;top:2px;border:none;background:#fee2e2;color:#b91c1c;border-radius:4px;font-size:10px;padding:0 4px;cursor:pointer;line-height:1.4;">✕</button>` : ''}
                </td>
                ${dayCells}
            </tr>`;
        }).join('');
    };

    const leftSigHtml = cs.showLeftHomeroomSig ? `
        <div style="text-align:center;min-width:230px;padding-top:24px;">
            <div class="moul" style="font-size:13px;color:#000;">គ្រូបន្ទុកថ្នាក់</div>
            ${renderTeacherSigHtml({ height: 68, sigHeight: 54, sigMaxW: 155 })}
            <div class="moul" style="font-size:13px;color:#000;margin-top:2px;text-align:left;padding-left:48%;white-space:nowrap;">${esc(teacherName)}</div>
        </div>
    ` : '<div></div>';

    return `
        <div id="classScheduleSheet" class="hsch-a4-sheet">
            <div style="margin-bottom:10px;color:#000;">
                <div style="text-align:center;line-height:1.85;">
                    <div class="moul" style="font-size:14px;color:#000;">ព្រះរាជាណាចក្រកម្ពុជា</div>
                    <div class="moul" style="font-size:14px;color:#000;">ជាតិ សាសនា ព្រះមហាក្សត្រ</div>
                    <div style="font-size:12px;color:#000;margin-top:-2px;">~❖~</div>
                </div>
                <div style="text-align:left;margin-top:-44px;line-height:1.75;">
                    <div style="display:inline-flex;flex-direction:column;align-items:center;text-align:center;">
                        ${getMoeysLogoHtml(46)}
                        <div class="moul" style="font-size:14px;color:#000;">${esc(ministry)}</div>
                        <div class="moul" style="font-size:14px;color:#000;">${esc(school)}</div>
                    </div>
                </div>
                <div style="text-align:center;margin-top:8px;line-height:1.85;">
                    <div class="moul" style="font-size:14px;color:#000;">កាលវិភាគប្រចាំសប្តាហ៍</div>
                    <div class="moul" style="font-size:14px;color:#000;">ថ្នាក់ទី ${esc(classKhDisplay)} ឆ្នាំសិក្សា ${esc(academicYearDisplay)}</div>
                </div>
            </div>

            <table class="hsch-tbl">
                <colgroup>
                    <col style="width:8.5%;">
                    <col style="width:15.25%;">
                    <col style="width:15.25%;">
                    <col style="width:15.25%;">
                    <col style="width:15.25%;">
                    <col style="width:15.25%;">
                    <col style="width:15.25%;">
                </colgroup>
                <tbody>
                    <tr class="hsch-session-row">
                        <td colspan="7">ព្រឹក</td>
                    </tr>
                    <tr class="hsch-day-row">
                        <th>ម៉ោង</th>
                        ${HSCH_DAYS.map(d => `<th>${esc(d)}</th>`).join('')}
                    </tr>
                    ${buildSessionRows('morning', cs.morning)}
                    <tr class="hsch-session-row">
                        <td colspan="7">រសៀល</td>
                    </tr>
                    ${buildSessionRows('afternoon', cs.afternoon)}
                </tbody>
            </table>

            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:20px;font-family:'Battambang','Kantumruy Pro',sans-serif;font-size:14px;font-weight:400;color:#000;gap:16px;">
                ${leftSigHtml}
                <div style="text-align:center;min-width:300px;line-height:1.85;">
                    <div style="font-size:14px;">${esc(lunar)}</div>
                    <div style="font-size:14px;">${esc(solar)}</div>
                    <div class="moul" style="font-size:14px;margin-top:4px;color:#000;">នាយកសាលា</div>
                    ${renderPrincipalStampAndSigHtml({ height: 84, stampSize: 116, sigHeight: 58, sigMaxW: 155, width: 255, stampLeft: 14, stampTop: -12, sigMarginLeft: 56 })}
                </div>
            </div>
        </div>
    `;
}

function buildClassScheduleMobileDayHtml() {
    const cs = getClassScheduleState();
    const dayIdx = HSCH_MOBILE_DAY_IDX;
    const chips = getClassScheduleSubjectChipList();
    const isStampActive = HSCH_MOBILE_STAMP_SUBJ !== null;

    const dayPillsHtml = HSCH_DAYS.map((d, idx) => {
        let cnt = 0;
        (cs.morning || []).forEach(r => { if (String(r.days[idx] || '').trim()) cnt++; });
        (cs.afternoon || []).forEach(r => { if (String(r.days[idx] || '').trim()) cnt++; });
        return `<button type="button" class="hsch-mday-pill ${idx === dayIdx ? 'active' : ''}" onclick="selectClassScheduleMobileDay(${idx})">
            <span>${esc(d)}</span>
            <span class="hsch-mday-cnt" id="hschMDayCnt_${idx}">${cnt}</span>
        </button>`;
    }).join('');

    const buildMobileSessionCard = (sessionKey, title, colorHex, rows) => {
        const rowsHtml = rows.map((row, rIdx) => {
            const val = row.days[dayIdx] || '';
            const canDel = rows.length > 1 && ((sessionKey === 'morning' && rows.length > 5) || (sessionKey === 'afternoon' && rows.length > 4));
            const tchr = cs.showTeacherNames ? lookupSubjectTeacherName(val) : '';
            return `
                <div id="hschMobRow_${sessionKey}_${rIdx}" class="hsch-mslot-row ${val ? 'has-val' : ''} ${isStampActive ? 'stamp-ready' : ''}"
                     onclick="applyClassScheduleMobileStamp('${sessionKey}', ${rIdx}, event)">
                    <span class="hsch-mslot-num">${rIdx + 1}</span>
                    <input type="text" class="hsch-mslot-time" value="${esc(row.time || '')}" placeholder="ម៉ោង"
                           onclick="event.stopPropagation()"
                           oninput="updateClassScheduleTime('${sessionKey}', ${rIdx}, this.value)">
                    <div class="hsch-mslot-subj-wrap">
                        <input type="text" id="hschMobSubj_${sessionKey}_${rIdx}" class="hsch-mslot-subj"
                               list="hrScheduleSubjectSuggestions" value="${esc(val)}"
                               placeholder="${isStampActive ? '👆 ចុចដើម្បីដាក់មុខវិជ្ជា' : 'វាយ ឬជ្រើសមុខវិជ្ជា...'}"
                               ${isStampActive ? 'readonly' : ''}
                               onclick="${isStampActive ? `applyClassScheduleMobileStamp('${sessionKey}', ${rIdx}, event)` : 'event.stopPropagation()'}"
                               oninput="updateClassScheduleCell('${sessionKey}', ${rIdx}, ${dayIdx}, this.value); this.closest('.hsch-mslot-row').classList.toggle('has-val', Boolean(this.value.trim())); const te=document.getElementById('hschMobTchr_${sessionKey}_${rIdx}'); if(te) te.textContent=lookupSubjectTeacherName(this.value); refreshClassScheduleMobileDayBadges();">
                        ${cs.showTeacherNames ? `<div id="hschMobTchr_${sessionKey}_${rIdx}" class="hsch-teacher-sub" style="text-align:left;padding-left:4px;">${esc(tchr)}</div>` : ''}
                    </div>
                    ${canDel ? `<button type="button" class="hsch-mslot-del" onclick="event.stopPropagation(); removeHomeroomScheduleRow('${sessionKey}', ${rIdx})" title="លុបជួរម៉ោងនេះ">✕</button>` : ''}
                </div>
            `;
        }).join('');

        return `
            <div class="hsch-msession-card">
                <div class="hsch-msession-title" style="color:${colorHex};">
                    <span>${title} — ថ្ងៃ${esc(HSCH_DAYS[dayIdx])}</span>
                    <button type="button" class="btn btn-outline btn-sm" style="min-height:32px;padding:4px 9px;font-size:0.75rem;" onclick="addHomeroomScheduleRow('${sessionKey}')">➕ បន្ថែមម៉ោង</button>
                </div>
                ${rowsHtml}
            </div>
        `;
    };

    return `
        <div class="hsch-mobile-day-wrap no-print" id="hschMobileDayWrap">
            <div class="hsch-mday-tabs">${dayPillsHtml}</div>

            <div class="hsch-mstamp-bar">
                <div class="hsch-mstamp-head">
                    <span>⚡ បំពេញរហ័ស (១ ឃ្លីក)៖ ${isStampActive ? `កំពុងជ្រើស «<b>${HSCH_MOBILE_STAMP_SUBJ === '__CLEAR__' ? 'សម្អាត' : esc(HSCH_MOBILE_STAMP_SUBJ)}</b>» — ចុចលើម៉ោងខាងក្រោម` : 'ចុចជ្រើសមុខវិជ្ជា ឬវាយផ្ទាល់ក្នុងប្រឡោះ'}</span>
                    ${isStampActive ? `<button type="button" class="btn btn-outline btn-sm" style="min-height:28px;padding:2px 8px;font-size:0.74rem;" onclick="selectClassScheduleMobileStamp(null)">✕ ឈប់</button>` : ''}
                </div>
                <div class="hsch-mstamp-chips">
                    ${chips.map(sub => `
                        <button type="button" class="hsch-mstamp-chip ${HSCH_MOBILE_STAMP_SUBJ === sub ? 'active' : ''}" data-subj="${esc(sub)}" onclick="selectClassScheduleMobileStamp(this.getAttribute('data-subj'))">${esc(sub)}</button>
                    `).join('')}
                    <button type="button" class="hsch-mstamp-chip is-clear ${HSCH_MOBILE_STAMP_SUBJ === '__CLEAR__' ? 'active' : ''}" onclick="selectClassScheduleMobileStamp('__CLEAR__')">🧹 សម្អាត</button>
                </div>
            </div>

            ${buildMobileSessionCard('morning', '☀️ វេនព្រឹក', '#166534', cs.morning)}
            ${buildMobileSessionCard('afternoon', '⛅ វេនរសៀល', '#1d4ed8', cs.afternoon)}

            <div class="hsch-mday-foot">
                <button type="button" class="btn btn-outline btn-sm" ${dayIdx <= 0 ? 'disabled' : ''} onclick="selectClassScheduleMobileDay(${dayIdx - 1})">⬅️ ថ្ងៃមុន</button>
                <button type="button" class="btn btn-success btn-sm" onclick="saveClassSchedule()">💾 រក្សាទុក</button>
                <button type="button" class="btn btn-outline btn-sm" ${dayIdx >= HSCH_DAYS.length - 1 ? 'disabled' : ''} onclick="selectClassScheduleMobileDay(${dayIdx + 1})">ថ្ងៃបន្ទាប់ ➡️</button>
            </div>
        </div>
    `;
}

function syncClassScheduleSheetFromState() {
    const wrap = document.getElementById('classScheduleSheetWrap');
    if (wrap) {
        wrap.innerHTML = buildClassScheduleSheetHtml();
    }
}

function renderClassScheduleTab() {
    const area = document.getElementById('classScheduleArea');
    if (!area) return;
    populateScheduleSubjectSuggestions();

    const cs = getClassScheduleState();
    const { showStamp, showPrincipalSig } = getDocSignatureSettings();
    const viewMode = getEffectiveClassScheduleViewMode();

    const btnDay = document.getElementById('hschBtnViewDay');
    const btnSheet = document.getElementById('hschBtnViewSheet');
    if (btnDay) btnDay.classList.toggle('active', viewMode === 'DAY');
    if (btnSheet) btnSheet.classList.toggle('active', viewMode === 'SHEET');

    const toolbar = document.getElementById('hschToolbar');
    if (toolbar) {
        toolbar.innerHTML = `
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:0.82rem;font-weight:700;color:#0f172a;">
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                    <input type="checkbox" ${cs.showTeacherNames ? 'checked' : ''} onchange="toggleScheduleOption('showTeacherNames', this.checked)" style="width:15px;height:15px;accent-color:#0284c7;cursor:pointer;">
                    <span>👩‍🏫 បង្ហាញឈ្មោះគ្រូមុខវិជ្ជាក្នុងប្រឡោះ</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
                    <input type="checkbox" ${cs.showLeftHomeroomSig ? 'checked' : ''} onchange="toggleScheduleOption('showLeftHomeroomSig', this.checked)" style="width:15px;height:15px;accent-color:#0f766e;cursor:pointer;">
                    <span>✍️ បន្ថែមហត្ថលេខាគ្រូបន្ទុកថ្នាក់ខាងឆ្វេង</span>
                </label>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <button type="button" class="btn btn-sm" onclick="toggleOfficialStampFromBar()"
                        style="font-weight:700;border:1.5px solid ${showStamp ? '#dc2626' : '#64748b'};background:${showStamp ? '#fef2f2' : '#f8fafc'};color:${showStamp ? '#991b1b' : '#334155'};">
                    ${showStamp ? '🔴 ត្រាសាលា៖ បង្ហាញ' : '⬜ ត្រាសាលា៖ ទំនេរ'}
                </button>
                <button type="button" class="btn btn-sm" onclick="togglePrincipalSigFromBar()"
                        style="font-weight:700;border:1.5px solid ${showPrincipalSig ? '#1d4ed8' : '#64748b'};background:${showPrincipalSig ? '#eff6ff' : '#f8fafc'};color:${showPrincipalSig ? '#1e3a8a' : '#334155'};">
                    ${showPrincipalSig ? '✍️ ហត្ថលេខានាយក៖ បង្ហាញ' : '⬜ ហត្ថលេខានាយក៖ ទំនេរ'}
                </button>
            </div>
        `;
    }

    const sheetHtml = buildClassScheduleSheetHtml();
    if (viewMode === 'DAY') {
        area.innerHTML = `
            ${buildClassScheduleMobileDayHtml()}
            <div id="classScheduleSheetWrap" class="hsch-sheet-scroll-wrap hsch-sheet-hidden-screen">
                ${sheetHtml}
            </div>
        `;
    } else {
        area.innerHTML = `
            <div class="hsch-mobile-swipe-hint no-print">
                <span>👆 អូសទៅឆ្វេង-ស្តាំ ដើម្បីមើលកាលវិភាគពេញ A4 ឬចុច «📱 កែតាមថ្ងៃ» ដើម្បីបំពេញងាយស្រួលលើទូរស័ព្ទ</span>
            </div>
            <div id="classScheduleSheetWrap" class="hsch-sheet-scroll-wrap">
                ${sheetHtml}
            </div>
        `;
    }
}

async function saveClassSchedule() {
    const btn = document.getElementById('btnSaveClassSchedule');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ កំពុងរក្សាទុក...'; }
    try {
        HR.admin.config.classSchedule = getClassScheduleState();
        await saveAdminField('configJson', JSON.stringify(HR.admin.config));
        setClassScheduleDirty(false);
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
}

async function downloadClassScheduleA4Pdf() {
    syncClassScheduleSheetFromState();
    const sheet = document.getElementById('classScheduleSheet');
    if (!sheet) return;
    await downloadA4PortraitSheetPdf(sheet, {
        buttonId: 'btnDownloadClassSchedulePdf',
        singlePage: true,
        filename: `Weekly_Schedule_A4_${HR.className || 'Class'}_${HR.academicYear || ''}.pdf`
    });
}

window.addEventListener('beforeprint', () => {
    const spPane = document.getElementById('tab-student-profiles');
    if (spPane && spPane.classList.contains('active')) {
        syncStudentProfilesPrintSheet();
        setSpA3PrintPageStyle(true);
    }
    const csPane = document.getElementById('tab-class-schedule');
    if (csPane && csPane.classList.contains('active')) {
        syncClassScheduleSheetFromState();
    }
});

window.addEventListener('afterprint', () => {
    setSpA3PrintPageStyle(false);
});

function exportClassScheduleExcel() {
    if (typeof XLSX === 'undefined') {
        Swal.fire('កំហុស', 'មិនអាចទាញយក Excel បានទេ', 'error');
        return;
    }
    const cs = getClassScheduleState();
    const aoa = [
        [`កាលវិភាគប្រចាំសប្តាហ៍ — ថ្នាក់ទី ${HR.className || ''} ឆ្នាំសិក្សា ${HR.academicYear || ''}`],
        ['ព្រឹក'],
        ['ម៉ោង', ...HSCH_DAYS],
        ...cs.morning.map(r => [r.time || '', ...r.days.slice(0, 6)]),
        ['រសៀល'],
        ...cs.afternoon.map(r => [r.time || '', ...r.days.slice(0, 6)])
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
        { s: { r: 3 + cs.morning.length, c: 0 }, e: { r: 3 + cs.morning.length, c: 6 } }
    ];
    ws['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `កាលវិភាគ_${HR.className || 'Class'}`.slice(0, 31));
    XLSX.writeFile(wb, `Weekly_Schedule_${HR.className || 'Class'}_${HR.academicYear || ''}.xlsx`);
}

const HOMEROOM_TAB_TO_VIDEO_PART = {
    'tab-setup': 1,
    'tab-student-profiles': 8,
    'tab-sec-report': 9,
    'tab-class-schedule': 10,
    'tab-monthly-att': 5,
    'tab-scores': 2,
    'tab-ranks': 3,
    'tab-honor': 3,
    'tab-reports': 4,
    'tab-cards': 4,
    'tab-admin': 5,
    'tab-assets': 6,
    'tab-geip': 7
};

function openCurrentTabVideoGuide() {
    const activeTab = document.querySelector('.hr-tab.active');
    const tabId = activeTab ? activeTab.getAttribute('data-tab') : 'tab-setup';
    const part = HOMEROOM_TAB_TO_VIDEO_PART[tabId] || 1;
    openHomeroomVideoGuide(part);
}

function openHomeroomVideoGuide(partNum) {
    const ep = HOMEROOM_VIDEO_GUIDES[Number(partNum)] || HOMEROOM_VIDEO_GUIDES[1];
    const modal = document.getElementById('hrVideoGuideModal');
    if (!modal) {
        window.open(ep.url, '_blank', 'noopener,noreferrer');
        return;
    }

    const titleEl = document.getElementById('hrVideoGuideTitle');
    const subEl = document.getElementById('hrVideoGuideSub');
    const descEl = document.getElementById('hrVideoGuideDesc');
    const extLink = document.getElementById('hrVideoGuideExtLink');
    const frame = document.getElementById('hrVideoGuideFrame');
    const epBar = document.getElementById('hrVideoGuideEpBar');

    if (titleEl) titleEl.textContent = ep.title;
    if (subEl) subEl.textContent = ep.tabsDesc;
    if (descEl) descEl.textContent = `🎬 វីដេអូផ្លូវការ YouTube៖ ${ep.url}`;
    if (extLink) extLink.href = ep.url;
    if (frame) {
        frame.src = `https://www.youtube.com/embed/${ep.videoId}?rel=0&modestbranding=1`;
    }
    if (epBar) {
        epBar.innerHTML = Object.values(HOMEROOM_VIDEO_GUIDES).map(item => `
            <button type="button" class="yt-ep-pill ${item.part === ep.part ? 'active' : ''}" onclick="openHomeroomVideoGuide(${item.part})">${esc(item.shortLabel)}</button>
        `).join('');
    }

    modal.style.display = 'flex';
}

function closeHomeroomVideoGuide() {
    const modal = document.getElementById('hrVideoGuideModal');
    const frame = document.getElementById('hrVideoGuideFrame');
    if (frame) frame.src = 'about:blank';
    if (modal) modal.style.display = 'none';
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('hrVideoGuideModal');
        if (modal && modal.style.display === 'flex') {
            closeHomeroomVideoGuide();
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    initExcelScoreDropzone();
    loadHomeroomData();
});
