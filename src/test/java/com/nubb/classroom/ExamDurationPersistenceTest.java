package com.nubb.classroom;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.Exam;
import com.nubb.classroom.model.Question;
import com.nubb.classroom.model.Student;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.ExamRepository;
import com.nubb.classroom.repository.QuestionRepository;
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
}
