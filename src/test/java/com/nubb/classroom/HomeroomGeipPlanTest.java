package com.nubb.classroom;

import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.HomeroomClassAdmin;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.HomeroomClassAdminRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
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
                .andExpect(content().string(containsString("៩. ផែនការ (GEIP/ជីព)")))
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
                .andExpect(content().string(containsString("btnAdminSeatingPdf")))
                .andExpect(content().string(containsString("btnAssetSubTabPdf")))
                .andExpect(content().string(containsString("downloadAdminSubTabPdf")))
                .andExpect(content().string(containsString("downloadAssetSubTabPdf")))
                .andExpect(content().string(containsString("hr-a4-portrait-sheet")))
                .andExpect(content().string(containsString("/js/khmer-lunar.js")));

        // Verify standalone Khmer lunar calendar script and Khmer Kbach heritage CSS serve cleanly
        mockMvc.perform(get("/js/khmer-lunar.js"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("formatOfficialLunarDate")));

        mockMvc.perform(get("/css/khmer-kbach.css"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("--kbach-phka-chan-gold")));

        // Verify Schedule, Daily Plan, and Exams templates render cleanly with official stamp/signature hooks
        mockMvc.perform(get("/schedule")
                        .sessionAttr("ACCOUNT_ID", teacher.getId())
                        .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                        .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                        .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("applyDocSignaturePrefs")));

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

            // Verify bootstrap returns ALL 4 fields intact without overwriting any existing data
            mockMvc.perform(get("/api/homeroom/bootstrap")
                            .param("className", testClass)
                            .param("academicYear", testYear)
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.admin.geipPlanJson").value("[{\"goal\":\"Existing GEIP Goal\"}]"))
                    .andExpect(jsonPath("$.admin.meetingLogsJson").value("[{\"topic\":\"Existing Meeting\"}]"))
                    .andExpect(jsonPath("$.admin.studentDraftPlansJson").value("{\"101\":{\"khmer\":{\"baseScore\":\"85\",\"baseGrade\":\"B\",\"M1\":\"A\"}}}"))
                    .andExpect(jsonPath("$.admin.geip3yPlanJson").value("{\"meta\":{\"yearSpan\":\"២០២៦ - ២០២៨\"},\"subjects\":{\"khmer\":{\"y1\":{\"A\":2}}}}"));

            // Double-check DB account count unchanged
            assertEquals(accountsBefore, accountRepository.count(), "Account count must remain 100% unchanged");
        } finally {
            // Clean up isolated test row so local DB remains completely pristine
            homeroomClassAdminRepository.findByAccountIdAndClassNameAndAcademicYear(teacher.getId(), testClass, testYear)
                    .ifPresent(homeroomClassAdminRepository::delete);
        }
    }
}
