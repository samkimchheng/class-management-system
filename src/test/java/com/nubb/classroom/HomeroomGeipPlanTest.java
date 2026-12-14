package com.nubb.classroom;

import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.Classroom;
import com.nubb.classroom.model.HomeroomClassAdmin;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.ClassroomRepository;
import com.nubb.classroom.repository.HomeroomClassAdminRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class HomeroomGeipPlanTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private HomeroomClassAdminRepository homeroomClassAdminRepository;

    @Test
    void testTab9LabelAndStudentDraftPlansZeroDataLoss() throws Exception {
        long accountsBefore = accountRepository.count();
        Account teacher = accountRepository.findAll().stream()
                .filter(a -> Boolean.TRUE.equals(a.getHomeroomPermission()) || "ADMIN".equalsIgnoreCase(a.getRole()))
                .findFirst()
                .orElse(null);
        assertNotNull(teacher, "Expected at least one ADMIN or Homeroom-permitted account to exist");

        // 1. Verify /homeroom renders renamed Tab 9 label & student draft plan selector
        mockMvc.perform(get("/homeroom")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("📈 ផែនការ (GEIP/ជីព)")))
                .andExpect(content().string(not(containsString("៩. ផែនការ (GEIP/ជីព)"))))
                .andExpect(content().string(containsString("spViewSwitchBar")))
                .andExpect(content().string(containsString("hschViewSwitchBar")))
                .andExpect(content().string(containsString("PLAN_PRENG_ONE")))
                .andExpect(content().string(containsString("PLAN_PRENG_ALL")))
                .andExpect(content().string(containsString("STUDY_PLAN_ONE")))
                .andExpect(content().string(containsString("STUDY_PLAN_ALL")))
                .andExpect(content().string(containsString("ផែនការសិក្សារបស់សិស្ស")))
                .andExpect(content().string(containsString("PLAN_3Y")))
                .andExpect(content().string(containsString("PLAN_1Y3M")))
                .andExpect(content().string(containsString("PLAN_6Y")))
                .andExpect(content().string(containsString("AGREEMENT")))
                .andExpect(content().string(containsString("កិច្ចព្រមព្រៀងលទ្ធផលការងារ")))
                .andExpect(content().string(containsString("ផែនការបង្រៀន ៦ឆ្នាំ")))
                .andExpect(content().string(containsString("ផែនការបង្រៀន ១ឆ្នាំ និង៣ខែ")))
                .andExpect(content().string(containsString("ផែនការបង្រៀន ៣ឆ្នាំ ឬ ផែនការថ្នាក់រៀន")))
                .andExpect(content().string(containsString("ផែនការរៀនសូត្រប្រចាំឆ្នាំសិស្សម្នាក់ៗ")))
                .andExpect(content().string(containsString("cfgDocDatePicker")))
                .andExpect(content().string(containsString("cfgDocLocation")))
                .andExpect(content().string(containsString("cfgShowSchoolStamp")))
                .andExpect(content().string(containsString("cfgShowPrincipalSig")))
                .andExpect(content().string(containsString("cfgShowTeacherSig")))
                .andExpect(content().string(containsString("btnHonorPdf")))
                .andExpect(content().string(containsString("printHonorTab")))
                .andExpect(content().string(containsString("ផ្ទៃសទូទៅធម្មតា")))
                .andExpect(content().string(containsString("btnHrCopyPeriodScores")))
                .andExpect(content().string(containsString("btnAdminSeatingPdf")))
                .andExpect(content().string(containsString("រចនាសម្ព័ន្ធថ្នាក់រៀន")))
                .andExpect(content().string(containsString("btnAssetSubTabPdf")))
                .andExpect(content().string(containsString("downloadAdminSubTabPdf")))
                .andExpect(content().string(containsString("downloadAssetSubTabPdf")))
                .andExpect(content().string(containsString("hr-a4-portrait-sheet")))
                .andExpect(content().string(containsString("tab-student-profiles")))
                .andExpect(content().string(containsString("បំពេញប្រវត្តិរូបសិស្ស")))
                .andExpect(content().string(containsString("tab-sec-report")))
                .andExpect(content().string(containsString("តារាងSECដើមឆ្នាំ")))
                .andExpect(content().string(containsString("tab-class-schedule")))
                .andExpect(content().string(containsString("កាលវិភាគ")))
                .andExpect(content().string(containsString("/js/khmer-lunar.js")));

        // Verify tab-student-profiles, tab-sec-report, and tab-class-schedule buttons appear to the LEFT of tab-monthly-att button
        String hrHtml = mockMvc.perform(get("/homeroom")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        int idxProfilesBtn = hrHtml.indexOf("data-tab=\"tab-student-profiles\"");
        int idxSecBtn = hrHtml.indexOf("data-tab=\"tab-sec-report\"");
        int idxSchedBtn = hrHtml.indexOf("data-tab=\"tab-class-schedule\"");
        int idxMonthlyAttBtn = hrHtml.indexOf("data-tab=\"tab-monthly-att\"");
        assertTrue(idxProfilesBtn > 0 && idxSecBtn > 0 && idxSchedBtn > 0 && idxMonthlyAttBtn > 0
                        && idxProfilesBtn < idxSecBtn && idxSecBtn < idxSchedBtn && idxSchedBtn < idxMonthlyAttBtn,
                "Expected បំពេញប្រវត្តិរូបសិស្ស, តារាងSECដើមឆ្នាំ & កាលវិភាគ tab buttons to appear to the LEFT of ស្រង់អវត្តមានតាមខែ");

        // Verify standalone Khmer lunar calendar script and Khmer Kbach heritage CSS serve cleanly
        mockMvc.perform(get("/js/khmer-lunar.js"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("formatOfficialLunarDate")));

        mockMvc.perform(get("/css/khmer-kbach.css"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("--kbach-phka-chan-gold")))
                .andExpect(content().string(containsString("seating-theme-pure-white")))
                .andExpect(content().string(containsString("seating-theme-white-frame")));

        String homeroomJsBody = mockMvc.perform(get("/js/homeroom.js"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        assertTrue(homeroomJsBody.contains("seatingBgThemeSelect"));
        assertTrue(homeroomJsBody.contains("changeSeatingBgTheme"));
        assertTrue(homeroomJsBody.contains("ensureCleaningGridState"));
        assertTrue(homeroomJsBody.contains("cln-grid-tbl"));
        assertTrue(homeroomJsBody.contains("ensureClassStructureState"));
        assertTrue(homeroomJsBody.contains("downloadClassStructureA4LandscapePdf"));
        assertTrue(homeroomJsBody.contains("ក្ដារខៀន (WHITEBOARD / តុគ្រូបង្រៀន)"));

        // Verify Schedule, Daily Plan, and Exams templates render cleanly with official stamp/signature hooks
        mockMvc.perform(get("/schedule")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("applyDocSignaturePrefs")))
                .andExpect(content().string(containsString("day-slot-edit-input")));

        mockMvc.perform(get("/daily-plan")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("applyDailyPlanDocSigPrefs")));

        mockMvc.perform(get("/exams")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("buildExamOfficialFooter")));

        mockMvc.perform(get("/scores")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("btnCopyScoresFromMonth")))
                .andExpect(content().string(containsString("copyScoresFromAnotherMonth")));

        // 2. Verify saving studentDraftPlansJson preserves existing geipPlanJson & meetingLogsJson 100%
        String testClass = "__GEIP_TEST_CLASS__";
        String testYear = "២០២៦-២០២៧";
        homeroomClassAdminRepository.findByAccountIdAndClassNameAndAcademicYear(teacher.getId(), testClass, testYear)
                .ifPresent(homeroomClassAdminRepository::delete);

        try {
            // Seed existing GEIP + meetings data
            String seedPayload = "{\"className\":\"" + testClass + "\",\"academicYear\":\"" + testYear + "\","
                    + "\"geipPlanJson\":\"[{\\\"goal\\\":\\\"Existing GEIP Goal\\\"}]\","
                    + "\"meetingLogsJson\":\"[{\\\"topic\\\":\\\"Existing Meeting\\\"}]\"}";

            mockMvc.perform(post("/api/homeroom/admin/save")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(seedPayload)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            // Save ONLY studentDraftPlansJson (like clicking Save on new sub-tab)
            String draftPayload = "{\"className\":\"" + testClass + "\",\"academicYear\":\"" + testYear + "\","
                    + "\"studentDraftPlansJson\":\"{\\\"101\\\":{\\\"khmer\\\":{\\\"baseScore\\\":\\\"85\\\",\\\"baseGrade\\\":\\\"B\\\",\\\"M1\\\":\\\"A\\\"}}}\"}";

            mockMvc.perform(post("/api/homeroom/admin/save")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(draftPayload)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            // Save ONLY geip3yPlanJson (like clicking Save on the 3-Year Plan sub-tab)
            String plan3yPayload = "{\"className\":\"" + testClass + "\",\"academicYear\":\"" + testYear + "\","
                    + "\"geip3yPlanJson\":\"{\\\"meta\\\":{\\\"yearSpan\\\":\\\"២០២៦ - ២០២៨\\\"},\\\"subjects\\\":{\\\"khmer\\\":{\\\"y1\\\":{\\\"A\\\":2}}}}\"}";

            mockMvc.perform(post("/api/homeroom/admin/save")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(plan3yPayload)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            // Save ONLY studentProfilesJson (like clicking Save on the new Student Profiles tab)
            String profilesPayload = "{\"className\":\"" + testClass + "\",\"academicYear\":\"" + testYear + "\","
                    + "\"studentProfilesJson\":\"{\\\"101\\\":{\\\"name\\\":\\\"ឆែម ឈីក\\\",\\\"gender\\\":\\\"ប\\\",\\\"pobVillage\\\":\\\"អន្សក្តាម\\\",\\\"disSpeak\\\":true,\\\"g1Readiness\\\":true}}\"}";

            mockMvc.perform(post("/api/homeroom/admin/save")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(profilesPayload)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            // Verify bootstrap returns ALL 5 fields intact without overwriting any existing data
            mockMvc.perform(get("/api/homeroom/bootstrap")
                            .param("className", testClass)
                            .param("academicYear", testYear)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.admin.geipPlanJson").value("[{\"goal\":\"Existing GEIP Goal\"}]"))
                    .andExpect(jsonPath("$.admin.meetingLogsJson").value("[{\"topic\":\"Existing Meeting\"}]"))
                    .andExpect(jsonPath("$.admin.studentDraftPlansJson").value("{\"101\":{\"khmer\":{\"baseScore\":\"85\",\"baseGrade\":\"B\",\"M1\":\"A\"}}}"))
                    .andExpect(jsonPath("$.admin.geip3yPlanJson").value("{\"meta\":{\"yearSpan\":\"២០២៦ - ២០២៨\"},\"subjects\":{\"khmer\":{\"y1\":{\"A\":2}}}}"))
                    .andExpect(jsonPath("$.admin.studentProfilesJson").value("{\"101\":{\"name\":\"ឆែម ឈីក\",\"gender\":\"ប\",\"pobVillage\":\"អន្សក្តាម\",\"disSpeak\":true,\"g1Readiness\":true}}"));

            // Double-check DB account count unchanged
            assertEquals(accountsBefore, accountRepository.count(), "Account count must remain 100% unchanged");
        } finally {
            // Clean up isolated test row so local DB remains completely pristine
            homeroomClassAdminRepository.findByAccountIdAndClassNameAndAcademicYear(teacher.getId(), testClass, testYear)
                    .ifPresent(homeroomClassAdminRepository::delete);
        }
    }

    @Test
    void testHomeroomSingleClassLockAndAdminResetZeroDataLoss() throws Exception {
        long accountsBefore = accountRepository.count();
        long classroomsBefore = classroomRepository.count();

        Account admin = accountRepository.findAll().stream()
                .filter(a -> "ADMIN".equalsIgnoreCase(a.getRole()))
                .findFirst()
                .orElse(null);
        assertNotNull(admin, "Expected an ADMIN account to exist");

        Account tempTeacher = new Account("__hr_lock_test_teacher__", "testpass123", "TEACHER", "គ្រូតេស្តចាក់សោថ្នាក់");
        tempTeacher.setHomeroomPermission(true);
        tempTeacher.setActive(true);
        tempTeacher.setCurrentAcademicYear("២០២៦-២០២៧");
        tempTeacher = accountRepository.save(tempTeacher);

        Classroom clsA = new Classroom();
        clsA.setClassName("__LOCK_CLS_A__");
        clsA.setAccountId(tempTeacher.getId());
        clsA.setAcademicYear("២០២៦-២០២៧");
        clsA = classroomRepository.save(clsA);

        Classroom clsB = new Classroom();
        clsB.setClassName("__LOCK_CLS_B__");
        clsB.setAccountId(tempTeacher.getId());
        clsB.setAcademicYear("២០២៦-២០២៧");
        clsB = classroomRepository.save(clsB);

        try {
            // 1. Before choosing: teacher sees prompt label + BOTH classes
            mockMvc.perform(get("/homeroom")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("ACCOUNT_NAME", tempTeacher.getFullName())
                            .sessionAttr("HOMEROOM_PERMISSION", true)
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("សូមជ្រើសរើសថ្នាក់ដែលលោក/អ្នកគ្រូកាន់បន្ទុកតែ១គត់")))
                    .andExpect(content().string(containsString("__LOCK_CLS_A__")))
                    .andExpect(content().string(containsString("__LOCK_CLS_B__")));

            // 2. Teacher chooses __LOCK_CLS_A__ -> locks to 1 class
            mockMvc.perform(post("/api/homeroom/select-homeroom-class")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"className\":\"__LOCK_CLS_A__\"}")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("HOMEROOM_PERMISSION", true))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.assignedClass").value("__LOCK_CLS_A__"))
                    .andExpect(jsonPath("$.locked").value(true));

            // 3. After locking: /homeroom shows ONLY __LOCK_CLS_A__, hides __LOCK_CLS_B__ completely
            mockMvc.perform(get("/homeroom")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("ACCOUNT_NAME", tempTeacher.getFullName())
                            .sessionAttr("HOMEROOM_PERMISSION", true)
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("__LOCK_CLS_A__")))
                    .andExpect(content().string(not(containsString("__LOCK_CLS_B__"))))
                    .andExpect(content().string(containsString("btnContactAdminHomeroomClass")));

            // 4. Attempting to pick another class or fetch another class bootstrap is blocked (403 + Admin Telegram)
            mockMvc.perform(post("/api/homeroom/select-homeroom-class")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"className\":\"__LOCK_CLS_B__\"}")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("HOMEROOM_PERMISSION", true))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.adminTelegram").value("https://t.me/Kimchheng12"));

            mockMvc.perform(get("/api/homeroom/bootstrap")
                            .param("className", "__LOCK_CLS_B__")
                            .param("academicYear", "២០២៦-២០២៧")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("HOMEROOM_PERMISSION", true))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.adminTelegram").value("https://t.me/Kimchheng12"));

            // 5. Locked teacher CAN still load their own assigned class cleanly
            mockMvc.perform(get("/api/homeroom/bootstrap")
                            .param("className", "__LOCK_CLS_A__")
                            .param("academicYear", "២០២៦-២០២៧")
                            .sessionAttr("ACCOUNT_ID", tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", "TEACHER")
                            .sessionAttr("HOMEROOM_PERMISSION", true))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.className").value("__LOCK_CLS_A__"));

            // 6. Admin sees locked class and sticky 3-column accounts table on /admin/accounts, then unlocks in 1 click
            mockMvc.perform(get("/admin/accounts")
                            .sessionAttr("ACCOUNT_ID", admin.getId())
                            .sessionAttr("ACCOUNT_ROLE", "ADMIN")
                            .sessionAttr("ACCOUNT_NAME", admin.getFullName()))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("__LOCK_CLS_A__")))
                    .andExpect(content().string(containsString("reset-homeroom-class")))
                    .andExpect(content().string(containsString("acc-sticky-col-1")))
                    .andExpect(content().string(containsString("acc-sticky-col-2")))
                    .andExpect(content().string(containsString("acc-sticky-col-3")))
                    .andExpect(content().string(containsString("syncStickyAccountCols")));

            mockMvc.perform(post("/admin/accounts/reset-homeroom-class/" + tempTeacher.getId())
                            .sessionAttr("ACCOUNT_ID", admin.getId())
                            .sessionAttr("ACCOUNT_ROLE", "ADMIN"))
                    .andExpect(status().is3xxRedirection());

            Account afterReset = accountRepository.findById(tempTeacher.getId()).orElseThrow();
            assertNull(afterReset.getHomeroomAssignedClass(), "Admin reset must unlock homeroomAssignedClass cleanly");
        } finally {
            classroomRepository.deleteById(clsA.getId());
            classroomRepository.deleteById(clsB.getId());
            accountRepository.deleteById(tempTeacher.getId());
            assertEquals(accountsBefore, accountRepository.count(), "Original account count must be 100% preserved");
            assertEquals(classroomsBefore, classroomRepository.count(), "Original classroom count must be 100% preserved");
        }
    }

    @Test
    void testLoginWelcomeGreetingAndWidenedHeroPhoto() throws Exception {
        // 1. Unit checks for លោកគ្រូ / អ្នកគ្រូ resolution (no duplicate prefix, fallback when unknown)
        Account maleAcc = new Account("m_test", "p", "TEACHER", "សំ គឹមឆេង");
        maleAcc.setGender("ប្រុស");
        var gMale = com.nubb.classroom.controller.AuthController.resolveTeacherGreeting(maleAcc, null);
        assertEquals("លោកគ្រូ", gMale.title);
        assertEquals("សំ គឹមឆេង", gMale.cleanName);
        assertEquals("លោកគ្រូ សំ គឹមឆេង", gMale.displayName);
        assertTrue(gMale.genderKnown);

        Account femaleAcc = new Account("f_test", "p", "TEACHER", "កែវ ស្រីនាង");
        femaleAcc.setGender("ស្រី");
        var gFemale = com.nubb.classroom.controller.AuthController.resolveTeacherGreeting(femaleAcc, null);
        assertEquals("អ្នកគ្រូ", gFemale.title);
        assertEquals("កែវ ស្រីនាង", gFemale.cleanName);
        assertTrue(gFemale.genderKnown);

        Account prefixedAcc = new Account("p_test", "p", "TEACHER", "អ្នកគ្រូ សុខ ស្រីពៅ");
        var gPrefixed = com.nubb.classroom.controller.AuthController.resolveTeacherGreeting(prefixedAcc, null);
        assertEquals("អ្នកគ្រូ", gPrefixed.title);
        assertEquals("សុខ ស្រីពៅ", gPrefixed.cleanName);
        assertFalse(gPrefixed.displayName.contains("អ្នកគ្រូ អ្នកគ្រូ"));
        assertTrue(gPrefixed.genderKnown);

        Account unknownAcc = new Account("u_test", "p", "TEACHER", "ចាន់ ដារ៉ា");
        var gUnknown = com.nubb.classroom.controller.AuthController.resolveTeacherGreeting(unknownAcc, null);
        assertEquals("លោកគ្រូ / អ្នកគ្រូ", gUnknown.title);
        assertFalse(gUnknown.genderKnown);
        assertEquals("", gUnknown.teacherPhoto);

        // Safety checks for teacher photo URLs
        assertTrue(com.nubb.classroom.controller.AuthController.isSafeTeacherPhotoSrc("data:image/jpeg;base64,/9j/4AAQ"));
        assertTrue(com.nubb.classroom.controller.AuthController.isSafeTeacherPhotoSrc("data:image/png;base64,iVBORw0K"));
        assertTrue(com.nubb.classroom.controller.AuthController.isSafeTeacherPhotoSrc("/uploads/images/teacher.jpg"));
        assertFalse(com.nubb.classroom.controller.AuthController.isSafeTeacherPhotoSrc("javascript:alert(1)"));
        assertFalse(com.nubb.classroom.controller.AuthController.isSafeTeacherPhotoSrc(""));

        // 2. End-to-end login -> immediate one-time welcome modal + persistent banner on / WITH Homeroom 4x6 teacher photo
        long accountsBefore = accountRepository.count();
        long hrAdminBefore = homeroomClassAdminRepository.count();
        Account temp = new Account("__welcome_test_f__", "WelcomePass#123", "TEACHER", "កែវ ស្រីនាង");
        temp.setGender("ស្រី");
        temp.setHomeroomPermission(true);
        temp.setActive(true);
        temp = accountRepository.save(temp);

        String sampleTeacherPhoto = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";
        HomeroomClassAdmin tempHrAdmin = new HomeroomClassAdmin();
        tempHrAdmin.setAccountId(temp.getId());
        tempHrAdmin.setClassName("11F");
        tempHrAdmin.setAcademicYear("២០២៦-២០២៧");
        tempHrAdmin.setConfigJson("{\"teacherPhoto\":\"" + sampleTeacherPhoto + "\"}");
        tempHrAdmin = homeroomClassAdminRepository.save(tempHrAdmin);

        try {
            var loginRes = mockMvc.perform(post("/login")
                            .param("username", "__welcome_test_f__")
                            .param("password", "WelcomePass#123"))
                    .andExpect(status().is3xxRedirection())
                    .andExpect(redirectedUrl("/"))
                    .andReturn();

            org.springframework.mock.web.MockHttpSession loggedInSession =
                    (org.springframework.mock.web.MockHttpSession) loginRes.getRequest().getSession(false);
            assertNotNull(loggedInSession);
            assertEquals(Boolean.TRUE, loggedInSession.getAttribute("LOGIN_WELCOME_SHOW"));

            // First landing on / shows BOTH immediate welcome modal & banner with exact អ្នកគ្រូ + name + Homeroom 4x6 photo!
            mockMvc.perform(get("/").session(loggedInSession))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("id=\"cmsLoginWelcomeModal\"")))
                    .andExpect(content().string(containsString("id=\"cmsWelcomeBanner\"")))
                    .andExpect(content().string(containsString("id=\"cmsWelcomeModalPhoto\"")))
                    .andExpect(content().string(containsString("id=\"cmsWelcomeBannerPhoto\"")))
                    .andExpect(content().string(containsString(sampleTeacherPhoto)))
                    .andExpect(content().string(containsString("អ្នកគ្រូ")))
                    .andExpect(content().string(containsString("កែវ ស្រីនាង")))
                    .andExpect(content().string(containsString("ដែលបានចូលប្រើប្រាស់ប្រព័ន្ធគ្រប់គ្រងថ្នាក់រៀន")));

            // Second load of / does NOT re-pop the modal (one-time per login), while keeping the welcome banner + photo
            mockMvc.perform(get("/").session(loggedInSession))
                    .andExpect(status().isOk())
                    .andExpect(content().string(not(containsString("id=\"cmsLoginWelcomeModal\""))))
                    .andExpect(content().string(containsString("id=\"cmsWelcomeBanner\"")))
                    .andExpect(content().string(containsString("id=\"cmsWelcomeBannerPhoto\"")));

            // 1-tap gender update API updates ONLY the logged-in account's gender safely
            mockMvc.perform(post("/api/account/welcome-gender")
                            .session(loggedInSession)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"gender\":\"ប្រុស\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.title").value("លោកគ្រូ"));
            assertEquals("ប្រុស", accountRepository.findById(temp.getId()).orElseThrow().getGender());

            // Verify widened teacher hero portrait frame in /homeroom
            mockMvc.perform(get("/homeroom").session(loggedInSession))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("width: 112px;")))
                    .andExpect(content().string(containsString("height: 146px;")))
                    .andExpect(content().string(containsString("/js/moeys-logo.js")));
        } finally {
            homeroomClassAdminRepository.deleteById(tempHrAdmin.getId());
            accountRepository.deleteById(temp.getId());
            assertEquals(hrAdminBefore, homeroomClassAdminRepository.count(), "Original HomeroomClassAdmin count must be 100% preserved");
            assertEquals(accountsBefore, accountRepository.count(), "Original account count must be 100% preserved");
        }
    }

    @Test
    void testMoeysLogoInlineAssetAndStaticServing() throws Exception {
        // 1. Inline Base64 Data URI module served without auth so print/PDF/mobile never miss the emblem
        mockMvc.perform(get("/js/moeys-logo.js"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("MOEYS_LOGO_URL")))
                .andExpect(content().string(containsString("data:image/png;base64,")))
                .andExpect(content().string(containsString("buildMoeysLogoImgHtml")))
                .andExpect(content().string(containsString("waitForImagesReady")));

        // 2. Fallback PNG static asset served cleanly with public Cache-Control
        mockMvc.perform(get("/images/moeys-logo.png"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("Cache-Control", containsString("max-age=")));
    }
}
