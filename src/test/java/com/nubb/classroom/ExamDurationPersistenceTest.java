package com.nubb.classroom;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.Exam;
import com.nubb.classroom.model.Question;
import com.nubb.classroom.model.Score;
import com.nubb.classroom.model.Student;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.ExamRepository;
import com.nubb.classroom.repository.QuestionRepository;
import com.nubb.classroom.repository.ScoreRepository;
import com.nubb.classroom.repository.StudentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ExamDurationPersistenceTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private ScoreRepository scoreRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testCustomExamDurationSaveQuickUpdateStudentSyncAndZeroDataLoss() throws Exception {
        long accountsBefore = accountRepository.count();
        long examsBefore = examRepository.count();
        long questionsBefore = questionRepository.count();
        long studentsBefore = studentRepository.count();

        Account teacher = accountRepository.findAll().stream().findFirst().orElse(null);
        assertNotNull(teacher, "Expected at least one teacher/admin account");

        Long createdExamId = null;
        Long legacyExamId = null;
        Long tempStudentId = null;

        try {
            // 1. Verify /exams renders custom duration UI and has no hardcoded 60/90 print strings
            mockMvc.perform(get("/exams")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("examDurationMinutes")))
                    .andExpect(content().string(containsString("selectDurationPreset(45)")))
                    .andExpect(content().string(containsString("quickEditExamDuration")))
                    .andExpect(content().string(containsString("toKhmerDigits(getExamDurationMinutes())")))
                    .andExpect(content().string(not(containsString("<div>រយៈពេល៖ ៦០ នាទី</div>"))))
                    .andExpect(content().string(not(containsString("<div>រយៈពេល៖ ៩០ នាទី</div>"))));

            // 2. Save a brand-new exam with custom durationMinutes = 45
            String uniqueMonth = "__TEST_DUR_MONTH_2027__";
            String uniqueClass = "TEST_DUR_11Z";
            String savePayload = """
                    {
                      "month": "__TEST_DUR_MONTH_2027__",
                      "classes": ["TEST_DUR_11Z"],
                      "subjectName": "គណិតវិទ្យា",
                      "durationMinutes": 45,
                      "section1Title": "I. ពីជគណិត",
                      "section1MaxPoints": 15,
                      "questions": [
                        {
                          "skillType": "math_algebra",
                          "questionText": "2 + 2 = ?",
                          "optionA": "3",
                          "optionB": "4",
                          "optionC": "5",
                          "optionD": "6",
                          "correctOption": "B"
                        }
                      ]
                    }
                    """;

            MvcResult saveRes = mockMvc.perform(post("/api/exams/save")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(savePayload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.durationMinutes").value(45))
                    .andReturn();

            JsonNode saveJson = objectMapper.readTree(saveRes.getResponse().getContentAsString(StandardCharsets.UTF_8));
            createdExamId = saveJson.get("examId").asLong();

            // 3. Verify GET /api/exams/get returns durationMinutes = 45
            mockMvc.perform(get("/api/exams/get")
                            .param("id", String.valueOf(createdExamId))
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.exam.durationMinutes").value(45))
                    .andExpect(jsonPath("$.questions.length()").value(1));

            // 4. Open class for student access, then quick-update duration ONLY to 120 mins
            mockMvc.perform(post("/api/exams/toggle-class-access")
                            .param("examId", String.valueOf(createdExamId))
                            .param("className", uniqueClass)
                            .param("open", "true")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.isOpen").value(true));

            mockMvc.perform(post("/api/exams/update-duration")
                            .param("examId", String.valueOf(createdExamId))
                            .param("durationMinutes", "120")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.durationMinutes").value(120));

            // Verify invalid duration is rejected cleanly without altering saved duration
            mockMvc.perform(post("/api/exams/update-duration")
                            .param("examId", String.valueOf(createdExamId))
                            .param("durationMinutes", "0")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isBadRequest());

            // Verify questions and openClasses are 100% intact after quick duration update
            Exam reloaded = examRepository.findById(createdExamId).orElseThrow();
            assertEquals(120, reloaded.getDurationMinutes());
            assertTrue(reloaded.isOpenForClass(uniqueClass));
            List<Question> qsAfterUpdate = questionRepository.findByExamIdAndAccountId(createdExamId, teacher.getId());
            assertEquals(1, qsAfterUpdate.size());
            assertEquals("2 + 2 = ?", qsAfterUpdate.get(0).getQuestionText());

            // 5. Verify student portal (/test & /api/student-portal/exam) receives custom 120 minutes
            Student stu = new Student();
            stu.setName("សិស្សតេស្ត រយៈពេល");
            stu.setGender("ប្រុស");
            stu.setClassName(uniqueClass);
            stu.setStudentCode("__TEST_DUR_STU_999__");
            stu.setAccountId(teacher.getId());
            stu.setAcademicYear("២០២៦-២០២៧");
            stu = studentRepository.save(stu);
            tempStudentId = stu.getId();

            mockMvc.perform(get("/test/take")
                            .sessionAttr("loggedInStudent", stu))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("getEffectiveExamDurationMinutes")))
                    .andExpect(content().string(containsString("resumeTimer")))
                    .andExpect(content().string(not(containsString("រយៈពេល៖ <strong>៦០ នាទី</strong>"))))
                    .andExpect(content().string(not(containsString("រយៈពេល៖ <strong>៩០ នាទី</strong>"))));

            mockMvc.perform(get("/api/student-portal/exam")
                            .param("month", uniqueMonth)
                            .param("subjectName", "គណិតវិទ្យា")
                            .sessionAttr("loggedInStudent", stu))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.exam.durationMinutes").value(120))
                    .andExpect(jsonPath("$.questions.length()").value(1));

            // 6. Verify legacy exam with NULL durationMinutes works safely with zero errors & defaults
            Exam legacy = new Exam();
            legacy.setAccountId(teacher.getId());
            legacy.setMonth("__TEST_LEGACY_NULL_DUR__");
            legacy.setClassName(uniqueClass);
            legacy.setSubjectName("ភាសាអង់គ្លេស");
            legacy.setDurationMinutes(null);
            legacy = examRepository.save(legacy);
            legacyExamId = legacy.getId();

            MvcResult listRes = mockMvc.perform(get("/api/exams/list")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andReturn();
            JsonNode listArr = objectMapper.readTree(listRes.getResponse().getContentAsString(StandardCharsets.UTF_8));
            boolean foundCreated = false;
            boolean foundLegacy = false;
            for (JsonNode item : listArr) {
                long id = item.get("id").asLong();
                if (id == createdExamId) {
                    assertEquals(120, item.get("durationMinutes").asInt());
                    assertTrue(item.get("isCustomDuration").asBoolean());
                    foundCreated = true;
                } else if (id == legacyExamId) {
                    assertEquals(60, item.get("durationMinutes").asInt());
                    assertFalse(item.get("isCustomDuration").asBoolean());
                    foundLegacy = true;
                }
            }
            assertTrue(foundCreated, "Created exam should appear in /api/exams/list");
            assertTrue(foundLegacy, "Legacy null-duration exam should appear cleanly with default 60 mins");
        } finally {
            if (createdExamId != null) {
                List<Question> qs = questionRepository.findByExamIdAndAccountId(createdExamId, teacher.getId());
                questionRepository.deleteAll(qs);
                examRepository.deleteById(createdExamId);
            }
            if (legacyExamId != null) {
                examRepository.deleteById(legacyExamId);
            }
            if (tempStudentId != null) {
                studentRepository.deleteById(tempStudentId);
            }
        }

        // 7. Strict 100% Zero Data Loss check on all existing records
        assertEquals(accountsBefore, accountRepository.count(), "Accounts count must be 100% unchanged");
        assertEquals(examsBefore, examRepository.count(), "Existing exams count must be 100% unchanged");
        assertEquals(questionsBefore, questionRepository.count(), "Existing questions count must be 100% unchanged");
        assertEquals(studentsBefore, studentRepository.count(), "Existing students count must be 100% unchanged");
    }

    @Test
    void testKhmerSocialScienceEssayOnlyStandardZeroDataLoss() throws Exception {
        long accountsBefore = accountRepository.count();
        long examsBefore = examRepository.count();
        long questionsBefore = questionRepository.count();
        long studentsBefore = studentRepository.count();
        long scoresBefore = scoreRepository.count();

        Account teacher = accountRepository.findAll().stream().findFirst().orElse(null);
        assertNotNull(teacher, "Expected at least one teacher/admin account");

        Long createdExamId = null;
        Long tempStudentId = null;

        try {
            // 1. Verify /exams renders Grade 11-12 Science & Social Essay-Only mode switcher & MoEYS presets
            mockMvc.perform(get("/exams")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnExamVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/X72GBFZ8GcA")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/X72GBFZ8GcA")))
                    .andExpect(content().string(containsString("btnKhModeEssayScience")))
                    .andExpect(content().string(containsString("btnKhModeEssayOnly")))
                    .andExpect(content().string(containsString("g11_science_explain")))
                    .andExpect(content().string(containsString("g12_science_discuss")))
                    .andExpect(content().string(containsString("g12_science_compare")))
                    .andExpect(content().string(containsString("g11_social_explain")))
                    .andExpect(content().string(containsString("g12_social_discuss")))
                    .andExpect(content().string(containsString("g12_social_compare")))
                    .andExpect(content().string(containsString("តែងសេចក្តីសុទ្ធ")));

            // Verify /profile renders Profile YouTube tutorial video guide button & embedded modal
            mockMvc.perform(get("/profile")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnProfileVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/fGAOML1CcxM")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/fGAOML1CcxM")));

            // Verify /classrooms renders Classrooms YouTube tutorial video guide button & embedded modal
            mockMvc.perform(get("/classrooms")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnClassroomsVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/F8XjpgVxVQw")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/F8XjpgVxVQw")));

            // Verify /students renders Students YouTube tutorial video guide button & embedded modal
            mockMvc.perform(get("/students")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnStudentsVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/-5Vkejw4RuU")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/-5Vkejw4RuU")));

            // Verify /attendance renders Attendance YouTube tutorial video guide button & embedded modal
            mockMvc.perform(get("/attendance")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnAttendanceVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/mSO5VKm1RmI")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/mSO5VKm1RmI")));

            // Verify /wheel renders Spin Wheel YouTube tutorial video guide button & embedded modal
            mockMvc.perform(get("/wheel")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("btnWheelVideoGuide")))
                    .andExpect(content().string(containsString("https://youtu.be/1u7GitJrVO0")))
                    .andExpect(content().string(containsString("https://www.youtube.com/embed/1u7GitJrVO0")));

            // Verify /homeroom includes the new no-absence ranking format options (with និទ្ទេស between ម.ភាគ and ចំ.ថ្នាក់)
            mockMvc.perform(get("/homeroom")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .sessionAttr("ACCOUNT_ROLE", teacher.getRole())
                            .sessionAttr("ACCOUNT_NAME", teacher.getFullName())
                            .sessionAttr("HOMEROOM_PERMISSION", true)
                            .sessionAttr("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧"))
                    .andExpect(status().isOk())
                    .andExpect(content().string(containsString("value=\"2_NO_ATT\"")))
                    .andExpect(content().string(containsString("value=\"1_NO_ATT\"")))
                    .andExpect(content().string(containsString("value=\"HONOR_KBACH_CLASSIC\"")))
                    .andExpect(content().string(containsString("value=\"HONOR_ROYAL_PHOTO\"")))
                    .andExpect(content().string(containsString("value=\"HONOR_KBACH_PHOTO_PILL\"")))
                    .andExpect(content().string(containsString("homeroom.js?v=20261218kbach7")));

            // 2. Save Grade 12 Social Science Essay-Only Khmer Exam (0 MCQ questions, 125 pts, 150 mins)
            String uniqueMonth = "__TEST_KH_SOCIAL_ESSAY_2027__";
            String uniqueClass = "12S_TEST_ESSAY";
            String payload = """
                    {
                      "month": "__TEST_KH_SOCIAL_ESSAY_2027__",
                      "classes": ["12S_TEST_ESSAY"],
                      "subjectName": "ភាសាខ្មែរ",
                      "durationMinutes": 150,
                      "readingPassage": "",
                      "section1MaxPoints": 0,
                      "section2MaxPoints": 0,
                      "section3MaxPoints": 0,
                      "section4Title": "ប្រធានតែងសេចក្តី (ប្រភេទពិភាក្សា)៖",
                      "section4Instruction": "ចូរពិភាក្សាទស្សនៈខាងក្រោមតាមក្បួនខ្នាតតែងសេចក្តីពិភាក្សាស្តង់ដាក្រសួងអប់រំ៖",
                      "writingPrompt": "ប្រធាន៖ មានទស្សនៈមួយពោលថា៖ «សន្តិភាព និងការអប់រំ គឺជាគ្រឹះដ៏រឹងមាំសម្រាប់កសាងវឌ្ឍនភាពសង្គមជាតិ»។ ចូរពិភាក្សា។",
                      "writingMaxPoints": 125,
                      "questions": []
                    }
                    """;

            MvcResult saveRes = mockMvc.perform(post("/api/exams/save")
                            .sessionAttr("ACCOUNT_ID", teacher.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(payload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.durationMinutes").value(150))
                    .andReturn();

            createdExamId = objectMapper.readTree(saveRes.getResponse().getContentAsString(StandardCharsets.UTF_8))
                    .get("examId").asLong();

            // 3. Verify /api/exams/list marks it as isEssayOnly=true with writingMaxPoints=125 & durationMinutes=150
            MvcResult listRes = mockMvc.perform(get("/api/exams/list")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andReturn();
            JsonNode listArr = objectMapper.readTree(listRes.getResponse().getContentAsString(StandardCharsets.UTF_8));
            boolean foundEssay = false;
            for (JsonNode item : listArr) {
                if (item.get("id").asLong() == createdExamId) {
                    assertEquals(0, item.get("questionCount").asInt());
                    assertTrue(item.get("isEssayOnly").asBoolean());
                    assertTrue(item.get("hasWriting").asBoolean());
                    assertEquals(125, item.get("writingMaxPoints").asInt());
                    assertEquals(150, item.get("durationMinutes").asInt());
                    foundEssay = true;
                }
            }
            assertTrue(foundEssay, "Saved Essay-Only Khmer exam must appear in /api/exams/list");

            // 4. Open class & verify student portal loads 0-MCQ Essay-Only exam & grades out of 125 pts!
            mockMvc.perform(post("/api/exams/toggle-class-access")
                            .param("examId", String.valueOf(createdExamId))
                            .param("className", uniqueClass)
                            .param("open", "true")
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk());

            Student stu = new Student();
            stu.setName("សិស្សសង្គម តេស្ត");
            stu.setGender("ស្រី");
            stu.setClassName(uniqueClass);
            stu.setStudentCode("__TEST_KH_SOC_STU_12__");
            stu.setAccountId(teacher.getId());
            stu.setAcademicYear("២០២៦-២០២៧");
            stu = studentRepository.save(stu);
            tempStudentId = stu.getId();

            mockMvc.perform(get("/api/student-portal/exam")
                            .param("month", uniqueMonth)
                            .param("subjectName", "ភាសាខ្មែរ")
                            .sessionAttr("loggedInStudent", stu))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.exam.writingMaxPoints").value(125))
                    .andExpect(jsonPath("$.exam.durationMinutes").value(150))
                    .andExpect(jsonPath("$.questions.length()").value(0));

            String submitPayload = """
                    {
                      "month": "__TEST_KH_SOCIAL_ESSAY_2027__",
                      "subjectName": "ភាសាខ្មែរ",
                      "totalScore": 0,
                      "objectivePoints": 0,
                      "maxPossiblePoints": 125,
                      "writingMaxPoints": 125,
                      "studentWriting": "សេចក្តីផ្តើម នៅក្នុងសង្គមជាតិនីមួយៗ សន្តិភាព និងការអប់រំ មានតួនាទីសំខាន់ក្រៃលែង។ ដំបូង យើងឃើញថា សន្តិភាពជួយឱ្យប្រជាពលរដ្ឋរស់នៅប្រកបដោយសុវត្ថិភាព និងមានឱកាសសិក្សារៀនសូត្រ។ ម្យ៉ាងទៀត ការអប់រំជួយបណ្តុះធនធានមនុស្ស ប្រកបដោយចំណេះដឹង សីលធម៌ និងសមត្ថភាព ដូចដែលអក្សរសិល្ប៍ខ្មែរ និងប្រវត្តិសាស្ត្របានបង្ហាញ។ ទោះបីជា សេដ្ឋកិច្ច និងធនធានធម្មជាតិក៏សំខាន់ដែរ ប៉ុន្តែបើគ្មានសន្តិភាព និងធនធានមនុស្សទេ នោះមិនអាចអភិវឌ្ឍប្រទេសជាតិបានឡើយ។ សរុបមក ទាំងសន្តិភាព ការអប់រំ និងសេដ្ឋកិច្ចត្រូវតែដើរទន្ទឹមគ្នា ដើម្បីកសាងវឌ្ឍនភាពសង្គមជាតិប្រកបដោយចីរភាព។"
                    }
                    """;

            MvcResult subRes = mockMvc.perform(post("/api/student-portal/submit")
                            .sessionAttr("loggedInStudent", stu)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(submitPayload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.aiGraded").value(true))
                    .andExpect(jsonPath("$.writingMaxPoints").value(125.0))
                    .andExpect(jsonPath("$.maxPossiblePoints").value(125.0))
                    .andReturn();

            JsonNode subJson = objectMapper.readTree(subRes.getResponse().getContentAsString(StandardCharsets.UTF_8));
            double finalRaw = subJson.get("finalRawPoints").asDouble();
            assertTrue(finalRaw > 0.0 && finalRaw <= 125.0, "AI essay score should be in (0, 125], got: " + finalRaw);

            // 5. Verify teacher manual score override supports up to 125 pts (e.g. 112.5)
            Score savedScore = scoreRepository.findByStudentIdAndMonthAndClassNameAndSubjectNameAndAccountId(
                    stu.getId(), uniqueMonth, uniqueClass, "ភាសាខ្មែរ", teacher.getId()).orElseThrow();
            mockMvc.perform(post("/api/exams/update-writing-score")
                            .param("scoreId", String.valueOf(savedScore.getId()))
                            .param("writingScore", "112.5")
                            .param("examId", String.valueOf(createdExamId))
                            .sessionAttr("ACCOUNT_ID", teacher.getId()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.writingScore").value(112.5))
                    .andExpect(jsonPath("$.monthlyScore").value(112.5));
        } finally {
            if (tempStudentId != null) {
                scoreRepository.findByStudentIdAndMonthAndClassNameAndSubjectNameAndAccountId(
                        tempStudentId, "__TEST_KH_SOCIAL_ESSAY_2027__", "12S_TEST_ESSAY", "ភាសាខ្មែរ", teacher.getId())
                        .ifPresent(scoreRepository::delete);
                studentRepository.deleteById(tempStudentId);
            }
            if (createdExamId != null) {
                List<Question> qs = questionRepository.findByExamIdAndAccountId(createdExamId, teacher.getId());
                questionRepository.deleteAll(qs);
                examRepository.deleteById(createdExamId);
            }
        }

        // 6. Strict 100% Zero Data Loss check on all existing records
        assertEquals(accountsBefore, accountRepository.count(), "Accounts count must be 100% unchanged");
        assertEquals(examsBefore, examRepository.count(), "Existing exams count must be 100% unchanged");
        assertEquals(questionsBefore, questionRepository.count(), "Existing questions count must be 100% unchanged");
        assertEquals(studentsBefore, studentRepository.count(), "Existing students count must be 100% unchanged");
        assertEquals(scoresBefore, scoreRepository.count(), "Existing scores count must be 100% unchanged");
    }
}
