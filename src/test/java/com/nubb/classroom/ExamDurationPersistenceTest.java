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
import java.util.Arrays;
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
                    .andExpect(content().string(containsString("តែងសេចក្តីសុទ្ធ")))
                    // Verify Grade 11-12 Science & Social Track MoEYS presets for all 8 subjects
                    .andExpect(content().string(containsString("applyMathStandardSample('g11_science')")))
                    .andExpect(content().string(containsString("applyMathStandardSample('g12_science')")))
                    .andExpect(content().string(containsString("applyMathStandardSample('g11_social')")))
                    .andExpect(content().string(containsString("applyMathStandardSample('g12_social')")))
                    .andExpect(content().string(containsString("applyPhysicsStandardSample('g11_science')")))
                    .andExpect(content().string(containsString("applyPhysicsStandardSample('g12_science')")))
                    .andExpect(content().string(containsString("applyPhysicsStandardSample('g11_social')")))
                    .andExpect(content().string(containsString("applyPhysicsStandardSample('g12_social')")))
                    .andExpect(content().string(containsString("STANDARD_SUBJECT_TRACK_PRESETS")))
                    .andExpect(content().string(containsString("applyStdSample('g11_science')")))
                    .andExpect(content().string(containsString("applyStdSample('g12_science')")))
                    .andExpect(content().string(containsString("applyStdSample('g11_social')")))
                    .andExpect(content().string(containsString("applyStdSample('g12_social')")))
                    .andExpect(content().string(containsString("គីមីវិទ្យា ថ្នាក់ទី ១២ វិទ្យាសាស្ត្រ បាក់ឌុប (៧៥ ពិន្ទុ / ៩០ នាទី)")))
                    .andExpect(content().string(containsString("ជីវវិទ្យា ថ្នាក់ទី ១២ វិទ្យាសាស្ត្រ បាក់ឌុប (៧៥ ពិន្ទុ / ៩០ នាទី)")))
                    .andExpect(content().string(containsString("ប្រវត្តិវិទ្យា ថ្នាក់ទី ១២ សង្គម បាក់ឌុប (៧៥ ពិន្ទុ / ៩០ នាទី)")))
                    .andExpect(content().string(containsString("ភូមិវិទ្យា ថ្នាក់ទី ១២ សង្គម បាក់ឌុប (៧៥ ពិន្ទុ / ៩០ នាទី)")))
                    .andExpect(content().string(containsString("សីលធម៌-ពលរដ្ឋវិជ្ជា ថ្នាក់ទី ១២ សង្គម បាក់ឌុប (៧៥ ពិន្ទុ / ៩០ នាទី)")))
                    .andExpect(content().string(containsString("ផែនដីវិទ្យា ថ្នាក់ទី ១២ សង្គម បាក់ឌុប (៥០ ពិន្ទុ / ៦០ នាទី)")));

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
                    .andExpect(content().string(containsString("honor-title-canvas-img")))
                    .andExpect(content().string(containsString("honor-kbach-rank-num")))
                    .andExpect(content().string(containsString("honor-chevron-rank")))
                    .andExpect(content().string(containsString("homeroom.js?v=20261218kbach8")));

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

    @Test
    void multiTeacherSubjectExamsVisibleAndSubmittableByStudentAcrossAccounts() throws Exception {
        long accountsBefore = accountRepository.count();
        long examsBefore = examRepository.count();
        long questionsBefore = questionRepository.count();
        long studentsBefore = studentRepository.count();
        long scoresBefore = scoreRepository.count();

        Long accEnglishId = null;
        Long accKhmerId = null;
        Long accPhysicsId = null;
        Long accOtherSchoolId = null;
        Long stuEnglishId = null;
        Long stuKhmerId = null;
        Long examKhmerId = null;
        Long examPhysicsId = null;
        Long examOtherSchoolId = null;
        String testMonth = "__TEST_MULTI_TEACHER_DEC_2026__";

        try {
            // Teacher A (English): owns the student's primary login record
            Account accEng = new Account("__test_eng_mt__", "p1", "TEACHER", "គ្រូអង់គ្លេស តេស្ត");
            accEng.setSchoolName("វិទ្យាល័យ ហ៊ុន សែន ១០មករា បឹងកន្ទួត");
            accEng.setProvince("ខេត្តពោធិ៍សាត់");
            accEng.setPrincipalName("លី ប៊ុនថេង");
            accEng = accountRepository.save(accEng);
            accEnglishId = accEng.getId();

            // Teacher B (Khmer): DIFFERENT account, blank schoolName, has same student with slightly different class/code format
            Account accKh = new Account("__test_kh_mt__", "p2", "TEACHER", "គ្រូភាសាខ្មែរ តេស្ត");
            accKh.setSchoolName("");
            accKh.setProvince("ខេត្តពោធិ៍សាត់");
            accKh.setPrincipalName("លី ប៊ុនថេង");
            accKh = accountRepository.save(accKh);
            accKhmerId = accKh.getId();

            // Teacher C (Physics): DIFFERENT account, same school (without spaces), has NOT imported this student row yet
            Account accPhy = new Account("__test_phy_mt__", "p3", "TEACHER", "គ្រូរូបវិទ្យា តេស្ត");
            accPhy.setSchoolName("វិទ្យាល័យហ៊ុនសែន១០មករាបឹងកន្ទួត");
            accPhy.setProvince("ខេត្តពោធិ៍សាត់");
            accPhy.setPrincipalName("លី ប៊ុនថេង");
            accPhy = accountRepository.save(accPhy);
            accPhysicsId = accPhy.getId();

            // Teacher D (Chemistry): DIFFERENT SCHOOL -> MUST stay strictly isolated!
            Account accOther = new Account("__test_other_school_mt__", "p4", "TEACHER", "គ្រូសាលាផ្សេង តេស្ត");
            accOther.setSchoolName("វិទ្យាល័យ បាត់ដំបង សាកល្បង");
            accOther.setProvince("ខេត្តបាត់ដំបង");
            accOther.setPrincipalName("នាយកសាលាផ្សេង");
            accOther = accountRepository.save(accOther);
            accOtherSchoolId = accOther.getId();

            // Student primary login row under Teacher A (English)
            Student stuEng = new Student("សិស្ស ពហុមុខវិជ្ជា", "ស្រី", "១១ F", "__MT_11F_01__");
            stuEng.setAccountId(accEnglishId);
            stuEng.setAcademicYear("២០២៦-២០២៧");
            stuEng.setStatus("កំពុងសិក្សា");
            stuEng = studentRepository.save(stuEng);
            stuEnglishId = stuEng.getId();

            // Same student imported by Teacher B (Khmer) with different code & hyphenated class format ("11-F") & no space in name
            Student stuKh = new Student("សិស្សពហុមុខវិជ្ជា", "ស្រី", "11-F", "__KH_CODE_99__");
            stuKh.setAccountId(accKhmerId);
            stuKh.setAcademicYear("២០២៦-២០២៧");
            stuKh.setStatus("កំពុងសិក្សា");
            stuKh = studentRepository.save(stuKh);
            stuKhmerId = stuKh.getId();

            // Teacher B saves & opens a Khmer Essay-Only Science Track exam (75 pts / 90 min) for "11-F"
            String khPayload = """
                    {
                      "month": "__TEST_MULTI_TEACHER_DEC_2026__",
                      "classes": ["11-F"],
                      "subjectName": "ភាសាខ្មែរ",
                      "durationMinutes": 90,
                      "readingPassage": "",
                      "section1MaxPoints": 0,
                      "section2MaxPoints": 0,
                      "section3MaxPoints": 0,
                      "section4Title": "ប្រធានតែងសេចក្តី (ប្រភេទពន្យល់)៖",
                      "section4Instruction": "ចូរពន្យល់៖",
                      "writingPrompt": "ប្រធាន៖ វិទ្យាសាស្ត្រ និងសីលធម៌។ ចូរពន្យល់។",
                      "writingMaxPoints": 75,
                      "questions": []
                    }
                    """;
            MvcResult khSave = mockMvc.perform(post("/api/exams/save")
                            .sessionAttr("ACCOUNT_ID", accKhmerId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(khPayload))
                    .andExpect(status().isOk())
                    .andReturn();
            examKhmerId = objectMapper.readTree(khSave.getResponse().getContentAsString(StandardCharsets.UTF_8))
                    .get("examId").asLong();
            mockMvc.perform(post("/api/exams/toggle-class-access")
                            .param("examId", String.valueOf(examKhmerId))
                            .param("className", "11-F")
                            .param("open", "true")
                            .sessionAttr("ACCOUNT_ID", accKhmerId))
                    .andExpect(status().isOk());

            // Teacher C (Physics, same school, no student row imported) saves & opens a Physics exam for "11F"
            String phyPayload = """
                    {
                      "month": "__TEST_MULTI_TEACHER_DEC_2026__",
                      "classes": ["11F"],
                      "subjectName": "រូបវិទ្យា",
                      "durationMinutes": 90,
                      "section1MaxPoints": 50,
                      "questions": [
                        {
                          "skillType": "phys_mechanics",
                          "questionText": "1. F = ?",
                          "optionA": "m*a",
                          "optionB": "m/a",
                          "optionC": "m+a",
                          "optionD": "a/m",
                          "correctOption": "A"
                        }
                      ]
                    }
                    """;
            MvcResult phySave = mockMvc.perform(post("/api/exams/save")
                            .sessionAttr("ACCOUNT_ID", accPhysicsId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(phyPayload))
                    .andExpect(status().isOk())
                    .andReturn();
            examPhysicsId = objectMapper.readTree(phySave.getResponse().getContentAsString(StandardCharsets.UTF_8))
                    .get("examId").asLong();
            mockMvc.perform(post("/api/exams/toggle-class-access")
                            .param("examId", String.valueOf(examPhysicsId))
                            .param("className", "11F")
                            .param("open", "true")
                            .sessionAttr("ACCOUNT_ID", accPhysicsId))
                    .andExpect(status().isOk());

            // Teacher D (Different school) saves & opens a Chemistry exam for "11F" -> MUST NOT be visible!
            String chemPayload = """
                    {
                      "month": "__TEST_MULTI_TEACHER_DEC_2026__",
                      "classes": ["11F"],
                      "subjectName": "គីមីវិទ្យា",
                      "durationMinutes": 90,
                      "section1MaxPoints": 50,
                      "questions": [
                        {
                          "skillType": "general",
                          "questionText": "1. H2O = ?",
                          "optionA": "Water",
                          "optionB": "Salt",
                          "optionC": "Acid",
                          "optionD": "Gas",
                          "correctOption": "A"
                        }
                      ]
                    }
                    """;
            MvcResult chemSave = mockMvc.perform(post("/api/exams/save")
                            .sessionAttr("ACCOUNT_ID", accOtherSchoolId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(chemPayload))
                    .andExpect(status().isOk())
                    .andReturn();
            examOtherSchoolId = objectMapper.readTree(chemSave.getResponse().getContentAsString(StandardCharsets.UTF_8))
                    .get("examId").asLong();
            mockMvc.perform(post("/api/exams/toggle-class-access")
                            .param("examId", String.valueOf(examOtherSchoolId))
                            .param("className", "11F")
                            .param("open", "true")
                            .sessionAttr("ACCOUNT_ID", accOtherSchoolId))
                    .andExpect(status().isOk());

            // 1. Student logged in via English teacher's Student record queries /api/student-portal/subjects
            MvcResult subjRes = mockMvc.perform(get("/api/student-portal/subjects")
                            .param("month", testMonth)
                            .sessionAttr("loggedInStudent", stuEng))
                    .andExpect(status().isOk())
                    .andReturn();
            String subjJson = subjRes.getResponse().getContentAsString(StandardCharsets.UTF_8);
            assertTrue(subjJson.contains("ភាសាខ្មែរ"), "Must include Khmer exam from Teacher B, got: " + subjJson);
            assertTrue(subjJson.contains("រូបវិទ្យា"), "Must include Physics exam from same-school Teacher C, got: " + subjJson);
            assertFalse(subjJson.contains("គីមីវិទ្យា"), "Must NOT leak Chemistry exam from different school Teacher D, got: " + subjJson);

            // 2. Student loads & submits Teacher B's Khmer exam -> saved under Teacher B's accountId & Student ID
            mockMvc.perform(get("/api/student-portal/exam")
                            .param("month", testMonth)
                            .param("subjectName", "ភាសាខ្មែរ")
                            .sessionAttr("loggedInStudent", stuEng))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.exam.id").value(examKhmerId))
                    .andExpect(jsonPath("$.exam.writingMaxPoints").value(75));

            String khSubmit = """
                    {
                      "month": "__TEST_MULTI_TEACHER_DEC_2026__",
                      "subjectName": "ភាសាខ្មែរ",
                      "totalScore": 0,
                      "objectivePoints": 0,
                      "maxPossiblePoints": 75,
                      "writingMaxPoints": 75,
                      "studentWriting": "សេចក្តីផ្តើម វិទ្យាសាស្ត្រ និងសីលធម៌មានសារៈសំខាន់ណាស់ក្នុងសង្គមជាតិ។ តួសេចក្តី បច្ចេកវិទ្យាជួយអភិវឌ្ឍប្រទេស រីឯសីលធម៌ជួយថែរក្សាសន្តិភាព។ សេចក្តីបញ្ចប់ យុវជនត្រូវមានទាំងចំណេះដឹង និងគុណធម៌។"
                    }
                    """;
            mockMvc.perform(post("/api/student-portal/submit")
                            .sessionAttr("loggedInStudent", stuEng)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(khSubmit))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            // Teacher B sees the submission immediately on /api/exams/submissions!
            mockMvc.perform(get("/api/exams/submissions")
                            .param("examId", String.valueOf(examKhmerId))
                            .sessionAttr("ACCOUNT_ID", accKhmerId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.students.length()").value(1))
                    .andExpect(jsonPath("$.students[0].studentId").value(stuKhmerId))
                    .andExpect(jsonPath("$.students[0].submitted").value(true));

            // 3. Student loads & submits Teacher C's Physics exam -> Teacher C also sees submission immediately!
            mockMvc.perform(get("/api/student-portal/exam")
                            .param("month", testMonth)
                            .param("subjectName", "រូបវិទ្យា")
                            .sessionAttr("loggedInStudent", stuEng))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.exam.id").value(examPhysicsId));

            String phySubmit = """
                    {
                      "month": "__TEST_MULTI_TEACHER_DEC_2026__",
                      "subjectName": "រូបវិទ្យា",
                      "totalScore": 50,
                      "objectivePoints": 50,
                      "maxPossiblePoints": 50
                    }
                    """;
            mockMvc.perform(post("/api/student-portal/submit")
                            .sessionAttr("loggedInStudent", stuEng)
                            .contentType(MediaType.APPLICATION_JSON)
                            .characterEncoding(StandardCharsets.UTF_8)
                            .content(phySubmit))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            mockMvc.perform(get("/api/exams/submissions")
                            .param("examId", String.valueOf(examPhysicsId))
                            .sessionAttr("ACCOUNT_ID", accPhysicsId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.students.length()").value(1))
                    .andExpect(jsonPath("$.students[0].submitted").value(true))
                    .andExpect(jsonPath("$.students[0].monthlyScore").value(50.0));

            // 4. Student views /api/student-portal/scores -> sees BOTH Khmer & Physics scores together!
            MvcResult scoresRes = mockMvc.perform(get("/api/student-portal/scores")
                            .param("month", testMonth)
                            .sessionAttr("loggedInStudent", stuEng))
                    .andExpect(status().isOk())
                    .andReturn();
            String scoresJson = scoresRes.getResponse().getContentAsString(StandardCharsets.UTF_8);
            assertTrue(scoresJson.contains("ភាសាខ្មែរ"), "Student scores should include Khmer from Teacher B");
            assertTrue(scoresJson.contains("រូបវិទ្យា"), "Student scores should include Physics from Teacher C");
        } finally {
            for (Long accId : Arrays.asList(accEnglishId, accKhmerId, accPhysicsId, accOtherSchoolId)) {
                if (accId != null) {
                    scoreRepository.deleteAll(scoreRepository.findByAccountId(accId));
                }
            }
            for (Long exId : Arrays.asList(examKhmerId, examPhysicsId, examOtherSchoolId)) {
                if (exId != null) {
                    questionRepository.deleteAll(questionRepository.findAll().stream()
                            .filter(q -> exId.equals(q.getExamId())).toList());
                    examRepository.deleteById(exId);
                }
            }
            for (Long sId : Arrays.asList(stuEnglishId, stuKhmerId)) {
                if (sId != null) studentRepository.deleteById(sId);
            }
            for (Long accId : Arrays.asList(accEnglishId, accKhmerId, accPhysicsId, accOtherSchoolId)) {
                if (accId != null) accountRepository.deleteById(accId);
            }
        }

        // Strict 100% Zero Data Loss check on all existing records
        assertEquals(accountsBefore, accountRepository.count(), "Accounts count must be 100% unchanged");
        assertEquals(examsBefore, examRepository.count(), "Existing exams count must be 100% unchanged");
        assertEquals(questionsBefore, questionRepository.count(), "Existing questions count must be 100% unchanged");
        assertEquals(studentsBefore, studentRepository.count(), "Existing students count must be 100% unchanged");
        assertEquals(scoresBefore, scoreRepository.count(), "Existing scores count must be 100% unchanged");
    }
}
