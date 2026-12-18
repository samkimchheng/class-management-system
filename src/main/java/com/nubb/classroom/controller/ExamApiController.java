package com.nubb.classroom.controller;

import com.nubb.classroom.model.Exam;
import com.nubb.classroom.model.Question;
import com.nubb.classroom.model.Score;
import com.nubb.classroom.model.Student;
import com.nubb.classroom.repository.AttendanceRepository;
import com.nubb.classroom.repository.ExamRepository;
import com.nubb.classroom.repository.QuestionRepository;
import com.nubb.classroom.repository.ScoreRepository;
import com.nubb.classroom.repository.StudentRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/exams")
public class ExamApiController {

    @Autowired
    private HttpSession session;

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private ScoreRepository scoreRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private com.nubb.classroom.service.WritingAiGradingService writingAiGradingService;

    public static boolean classMatches(String examClassName, String targetClass) {
        return LessonController.isClassMatching(examClassName, targetClass);
    }

    public static boolean hasCommonClass(String classStr1, String classStr2) {
        if (classStr1 == null || classStr2 == null) return false;
        String[] parts1 = classStr1.split("[,;]+");
        String[] parts2 = classStr2.split("[,;]+");
        for (String p1 : parts1) {
            String t1 = p1.trim();
            if (t1.isEmpty()) continue;
            for (String p2 : parts2) {
                String t2 = p2.trim();
                if (t2.isEmpty()) continue;
                if (t1.equalsIgnoreCase(t2)) {
                    return true;
                }
            }
        }
        return false;
    }

    public static int resolveDefaultDurationMinutes(String subjectName) {
        if ("ភាសាអង់គ្លេស".equals(subjectName)) {
            return 60;
        }
        return 90;
    }

    public static Integer sanitizeDurationMinutes(Integer raw) {
        if (raw == null || raw <= 0) return null;
        return Math.max(5, Math.min(300, raw));
    }

    @PostMapping("/save")
    public ResponseEntity<?> saveExam(@RequestBody ExamPayload payload) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) {
            return ResponseEntity.status(401).body(Map.of("success", false, "message", "សូមចូលប្រើប្រាស់ជាមុនសិន"));
        }

        String targetClass = "";
        if (payload.getClasses() != null && !payload.getClasses().isEmpty()) {
            targetClass = String.join(", ", payload.getClasses());
        } else if (payload.getClassName() != null && !payload.getClassName().trim().isEmpty()) {
            targetClass = payload.getClassName().trim();
        }

        if (targetClass.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "សូមជ្រើសរើសថ្នាក់រៀនយ៉ាងហោចណាស់មួយ"));
        }

        Exam exam = null;
        if (payload.getId() != null) {
            exam = examRepository.findByIdAndAccountId(payload.getId(), accountId).orElse(null);
        }

        if (exam == null) {
            // Find existing exam for same month, subject, and matching class
            List<Exam> existingList = examRepository.findByMonthAndSubjectNameAndAccountId(payload.getMonth(), payload.getSubjectName(), accountId);
            for (Exam e : existingList) {
                if (e.getClassName() != null && (e.getClassName().equalsIgnoreCase(targetClass) || hasCommonClass(e.getClassName(), targetClass))) {
                    exam = e;
                    break;
                }
            }
        }

        if (exam == null) {
            exam = new Exam();
        }

        exam.setMonth(payload.getMonth());
        exam.setClassName(targetClass);
        exam.setSubjectName(payload.getSubjectName());
        exam.setAccountId(accountId);
        exam.setReadingPassage(payload.getReadingPassage());
        exam.setWordBank(payload.getWordBank());
        exam.setSection1Title(payload.getSection1Title());
        exam.setSection1Instruction(payload.getSection1Instruction());
        exam.setSection1MaxPoints(payload.getSection1MaxPoints() != null ? payload.getSection1MaxPoints() : 20);
        exam.setSection2Title(payload.getSection2Title());
        exam.setSection2Instruction(payload.getSection2Instruction());
        exam.setSection2MaxPoints(payload.getSection2MaxPoints() != null ? payload.getSection2MaxPoints() : 15);
        exam.setSection3Title(payload.getSection3Title());
        exam.setSection3Instruction(payload.getSection3Instruction());
        exam.setSection3MaxPoints(payload.getSection3MaxPoints() != null ? payload.getSection3MaxPoints() : 15);
        exam.setSection4Title(payload.getSection4Title());
        exam.setSection4Instruction(payload.getSection4Instruction());
        exam.setWritingPrompt(payload.getWritingPrompt());
        exam.setWritingMaxPoints(payload.getWritingMaxPoints());
        exam.setExamImagesJson(payload.getExamImagesJson());
        Integer sanitizedDuration = sanitizeDurationMinutes(payload.getDurationMinutes());
        if (sanitizedDuration != null) {
            exam.setDurationMinutes(sanitizedDuration);
        }
        if (payload.getOpenClasses() != null) {
            exam.setOpenClasses(payload.getOpenClasses());
        } else if (exam.getOpenClasses() == null) {
            exam.setOpenClasses("");
        }
        examRepository.save(exam);

        // Delete old questions for this exam
        List<Question> oldQuestions = questionRepository.findByExamIdAndAccountId(exam.getId(), accountId);
        questionRepository.deleteAll(oldQuestions);

        // Save new questions
        if (payload.getQuestions() != null) {
            for (Question q : payload.getQuestions()) {
                q.setExamId(exam.getId());
                q.setAccountId(accountId);
                questionRepository.save(q);
            }
        }

        int effectiveDuration = exam.getDurationMinutes() != null
                ? exam.getDurationMinutes()
                : resolveDefaultDurationMinutes(exam.getSubjectName());
        return ResponseEntity.ok().body(Map.of(
                "success", true,
                "message", "វិញ្ញាសាត្រូវបានរក្សាទុកដោយជោគជ័យ!",
                "examId", exam.getId(),
                "className", exam.getClassName(),
                "durationMinutes", effectiveDuration
        ));
    }

    @GetMapping("/get")
    public ResponseEntity<?> getExam(
            @RequestParam(required = false) Long id,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String className,
            @RequestParam(required = false) String subjectName) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).build();

        Optional<Exam> examOpt = Optional.empty();
        if (id != null) {
            examOpt = examRepository.findByIdAndAccountId(id, accountId);
        } else if (month != null && subjectName != null) {
            List<Exam> exams = examRepository.findByMonthAndSubjectNameAndAccountId(month, subjectName, accountId);
            if (className != null && !className.trim().isEmpty() && !className.trim().equals("ថ្នាក់រៀនទាំងអស់")) {
                examOpt = exams.stream().filter(e -> classMatches(e.getClassName(), className)).findFirst();
            } else if (!exams.isEmpty()) {
                examOpt = Optional.of(exams.get(0));
            }
        }

        if (examOpt.isPresent()) {
            List<Question> questions = questionRepository.findByExamIdAndAccountId(examOpt.get().getId(), accountId);
            return ResponseEntity.ok(Map.of("exam", examOpt.get(), "questions", questions));
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/list")
    public ResponseEntity<?> listExams() {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).build();

        List<Exam> exams = examRepository.findByAccountId(accountId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Exam e : exams) {
            int qCount = questionRepository.findByExamIdAndAccountId(e.getId(), accountId).size();
            Map<String, Object> map = new HashMap<>();
            map.put("id", e.getId());
            map.put("month", e.getMonth() != null ? e.getMonth() : "");
            map.put("className", e.getClassName() != null ? e.getClassName() : "");
            map.put("subjectName", e.getSubjectName() != null ? e.getSubjectName() : "");
            map.put("openClasses", e.getOpenClasses() != null ? e.getOpenClasses() : "");
            map.put("questionCount", qCount);
            boolean hasWriting = (e.getWritingPrompt() != null && !e.getWritingPrompt().trim().isEmpty())
                    || (e.getWritingMaxPoints() != null && e.getWritingMaxPoints() > 0);
            map.put("hasWriting", hasWriting);
            map.put("writingMaxPoints", e.getWritingMaxPoints());
            map.put("isEssayOnly", qCount == 0 && hasWriting);
            map.put("durationMinutes", e.getDurationMinutes() != null
                    ? e.getDurationMinutes()
                    : resolveDefaultDurationMinutes(e.getSubjectName()));
            map.put("isCustomDuration", e.getDurationMinutes() != null);
            result.add(map);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/update-duration")
    public ResponseEntity<?> updateExamDuration(
            @RequestParam Long examId,
            @RequestParam Integer durationMinutes) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) {
            return ResponseEntity.status(401).body(Map.of("success", false, "message", "សូមចូលប្រើប្រាស់ជាមុនសិន"));
        }

        Integer sanitized = sanitizeDurationMinutes(durationMinutes);
        if (sanitized == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "សូមបញ្ចូលរយៈពេលប្រឡងត្រឹមត្រូវ (៥ ដល់ ៣០០ នាទី)"));
        }

        Optional<Exam> examOpt = examRepository.findByIdAndAccountId(examId, accountId);
        if (examOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "រកមិនឃើញវិញ្ញាសា"));
        }

        Exam exam = examOpt.get();
        exam.setDurationMinutes(sanitized);
        examRepository.save(exam);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "examId", exam.getId(),
                "durationMinutes", sanitized,
                "message", "បានកែប្រែរយៈពេលប្រឡងជា " + sanitized + " នាទីដោយជោគជ័យ!"
        ));
    }

    @PostMapping("/toggle-class-access")
    public ResponseEntity<?> toggleClassAccess(
            @RequestParam Long examId,
            @RequestParam(required = false) String className,
            @RequestParam(required = false) Boolean open,
            @RequestParam(required = false) Boolean openAll) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).body(Map.of("success", false, "message", "សូមចូលប្រើប្រាស់ជាមុនសិន"));

        Optional<Exam> examOpt = examRepository.findByIdAndAccountId(examId, accountId);
        if (examOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "រកមិនឃើញវិញ្ញាសា"));
        }
        Exam exam = examOpt.get();

        Set<String> openSet = new LinkedHashSet<>();
        if (exam.getOpenClasses() != null && !exam.getOpenClasses().trim().isEmpty()) {
            for (String c : exam.getOpenClasses().split("[,;]+")) {
                if (!c.trim().isEmpty()) openSet.add(c.trim());
            }
        }

        if (Boolean.TRUE.equals(openAll)) {
            if (exam.getClassName() != null) {
                for (String c : exam.getClassName().split("[,;]+")) {
                    if (!c.trim().isEmpty()) openSet.add(c.trim());
                }
            }
        } else if (Boolean.FALSE.equals(openAll)) {
            openSet.clear();
        } else if (className != null) {
            String trimmed = className.trim();
            if (Boolean.TRUE.equals(open)) {
                openSet.add(trimmed);
            } else {
                openSet.removeIf(c -> c.equalsIgnoreCase(trimmed));
            }
        }

        exam.setOpenClasses(String.join(", ", openSet));
        examRepository.save(exam);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "examId", exam.getId(),
                "openClasses", exam.getOpenClasses() != null ? exam.getOpenClasses() : "",
                "className", className != null ? className : "",
                "isOpen", className != null && exam.isOpenForClass(className),
                "message", "បានកែប្រែស្ថានភាពម៉ោងប្រឡងដោយជោគជ័យ"
        ));
    }

    @PostMapping("/allow-retake")
    public ResponseEntity<?> allowRetake(
            @RequestParam(required = false) Long scoreId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String subjectName) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).body(Map.of("success", false, "message", "សូមចូលប្រើប្រាស់ជាមុនសិន"));

        Optional<Score> scoreOpt = Optional.empty();
        if (scoreId != null) {
            scoreOpt = scoreRepository.findById(scoreId).filter(s -> Objects.equals(s.getAccountId(), accountId));
        } else if (studentId != null && month != null && subjectName != null) {
            scoreOpt = scoreRepository.findAll().stream()
                    .filter(s -> Objects.equals(s.getAccountId(), accountId)
                            && Objects.equals(s.getStudentId(), studentId)
                            && Objects.equals(s.getMonth(), month)
                            && Objects.equals(s.getSubjectName(), subjectName))
                    .findFirst();
        }

        if (scoreOpt.isPresent()) {
            Score sc = scoreOpt.get();
            sc.setRetakeAllowed(true);
            sc.setExamSubmitted(false);
            scoreRepository.save(sc);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "studentId", sc.getStudentId(),
                    "message", "បានអនុញ្ញាតឱ្យសិស្សប្រឡងឡើងវិញដោយជោគជ័យ!"
            ));
        }
        return ResponseEntity.status(404).body(Map.of("success", false, "message", "រកមិនឃើញកំណត់ត្រាពិន្ទុរបស់សិស្សឡើយ"));
    }

    @GetMapping("/submissions")
    public ResponseEntity<?> getExamSubmissions(
            @RequestParam Long examId,
            @RequestParam(required = false) String className) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).build();

        Optional<Exam> examOpt = examRepository.findByIdAndAccountId(examId, accountId);
        if (examOpt.isEmpty()) return ResponseEntity.notFound().build();
        Exam exam = examOpt.get();

        List<String> assignedClasses = new ArrayList<>();
        if (exam.getClassName() != null) {
            for (String c : exam.getClassName().split("[,;]+")) {
                if (!c.trim().isEmpty()) assignedClasses.add(c.trim());
            }
        }

        List<String> targetClasses = new ArrayList<>();
        if (className != null && !className.trim().isEmpty() && !className.equals("ថ្នាក់ទាំងអស់")) {
            targetClasses.add(className.trim());
        } else {
            targetClasses.addAll(assignedClasses);
        }

        List<Student> ownStudents = studentRepository.findAll().stream()
                .filter(s -> Objects.equals(s.getAccountId(), accountId))
                .filter(s -> targetClasses.stream().anyMatch(c -> classMatches(c, s.getClassName())))
                .sorted(Comparator.comparing(Student::getClassName).thenComparing(Student::getName))
                .toList();

        // Also index all scores saved under this teacher's account for this exam's month & subject
        // so both class-format differences (e.g. "11F" vs "១១ F") and same-school cross-account submissions appear seamlessly!
        List<Score> examScoresForAccount = scoreRepository.findByAccountId(accountId).stream()
                .filter(sc -> sc != null
                        && StudentPortalApiController.monthMatches(sc.getMonth(), exam.getMonth())
                        && StudentPortalApiController.subjectMatches(sc.getSubjectName(), exam.getSubjectName()))
                .toList();

        Map<Long, Score> scoreByStudentId = new LinkedHashMap<>();
        for (Score sc : examScoresForAccount) {
            if (sc.getStudentId() != null) {
                scoreByStudentId.putIfAbsent(sc.getStudentId(), sc);
            }
        }

        List<Student> students = new ArrayList<>(ownStudents);
        Set<Long> includedStudentIds = new HashSet<>();
        for (Student s : ownStudents) {
            if (s.getId() != null) includedStudentIds.add(s.getId());
        }
        for (Score sc : examScoresForAccount) {
            if (sc.getStudentId() == null || includedStudentIds.contains(sc.getStudentId())) continue;
            Optional<Student> extStuOpt = studentRepository.findById(sc.getStudentId());
            if (extStuOpt.isPresent()) {
                Student extStu = extStuOpt.get();
                boolean clsOk = targetClasses.stream().anyMatch(c -> classMatches(c, extStu.getClassName()) || classMatches(c, sc.getClassName()));
                if (clsOk) {
                    students.add(extStu);
                    includedStudentIds.add(extStu.getId());
                }
            }
        }
        students.sort(Comparator.comparing((Student s) -> s.getClassName() != null ? s.getClassName() : "")
                .thenComparing(s -> s.getName() != null ? s.getName() : ""));

        LocalDate today = LocalDate.now();
        List<Map<String, Object>> result = new ArrayList<>();

        for (Student s : students) {
            boolean isAbsentToday = attendanceRepository.findByStudentId(s.getId()).stream()
                    .anyMatch(a -> today.equals(a.getDate()) && !a.isPresent());

            Optional<Score> scoreOpt = scoreRepository.findByStudentIdAndMonthAndClassNameAndSubjectNameAndAccountId(
                    s.getId(), exam.getMonth(), s.getClassName(), exam.getSubjectName(), accountId);
            if (scoreOpt.isEmpty() && scoreByStudentId.containsKey(s.getId())) {
                scoreOpt = Optional.of(scoreByStudentId.get(s.getId()));
            }

            Map<String, Object> item = new HashMap<>();
            item.put("studentId", s.getId());
            item.put("studentName", s.getName());
            item.put("studentIdCard", s.getStudentCode() != null ? s.getStudentCode() : "");
            item.put("gender", s.getGender() != null ? s.getGender() : "");
            item.put("className", s.getClassName());
            item.put("isAbsentToday", isAbsentToday);
            item.put("attendanceToday", isAbsentToday ? "អវត្តមាន" : "វត្តមាន");

            if (scoreOpt.isPresent()) {
                Score sc = scoreOpt.get();
                item.put("scoreId", sc.getId());
                item.put("monthlyScore", sc.getMonthlyScore());
                item.put("studentWriting", sc.getStudentWriting() != null ? sc.getStudentWriting() : "");
                item.put("writingScore", sc.getWritingScore());
                item.put("writingMaxPoints", exam.getWritingMaxPoints());
                item.put("writingAiFeedback", sc.getWritingAiFeedback() != null ? sc.getWritingAiFeedback() : "");
                item.put("writingAiEngine", sc.getWritingAiEngine() != null ? sc.getWritingAiEngine() : "");
                item.put("writingAiTranscript", sc.getWritingAiTranscript() != null ? sc.getWritingAiTranscript() : "");
                int attCount = writingAiGradingService.countAttachments(sc.getStudentWritingAttachmentsJson());
                item.put("writingAttachmentCount", attCount);
                item.put("hasAttachments", attCount > 0);
                item.put("writingPendingManualReview", "Paper Upload".equalsIgnoreCase(sc.getWritingAiEngine()));
                boolean hasSubmitted = Boolean.TRUE.equals(sc.getExamSubmitted()) || (sc.getMonthlyScore() > 0 && !Boolean.TRUE.equals(sc.getRetakeAllowed()));
                item.put("submitted", hasSubmitted);
                item.put("retakeAllowed", Boolean.TRUE.equals(sc.getRetakeAllowed()));
            } else {
                item.put("scoreId", null);
                item.put("monthlyScore", null);
                item.put("writingScore", null);
                item.put("writingMaxPoints", exam.getWritingMaxPoints());
                item.put("writingAiFeedback", "");
                item.put("writingAiEngine", "");
                item.put("writingAiTranscript", "");
                item.put("writingAttachmentCount", 0);
                item.put("hasAttachments", false);
                item.put("writingPendingManualReview", false);
                item.put("submitted", false);
                item.put("retakeAllowed", false);
            }
            result.add(item);
        }

        return ResponseEntity.ok(Map.of(
                "exam", exam,
                "classes", assignedClasses,
                "openClasses", exam.getOpenClasses() != null ? exam.getOpenClasses() : "",
                "students", result
        ));
    }

    @PostMapping("/update-writing-score")
    public ResponseEntity<?> updateWritingScore(
            @RequestParam Long scoreId,
            @RequestParam Double writingScore,
            @RequestParam(required = false) Long examId) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).body(Map.of("success", false, "message", "Unauthorized"));

        Score sc = scoreRepository.findById(scoreId).orElse(null);
        if (sc == null || !Objects.equals(sc.getAccountId(), accountId)) {
            return ResponseEntity.status(403).body(Map.of("success", false, "message", "រកមិនឃើញពិន្ទុសិស្សក្នុងគណនីរបស់អ្នកទេ!"));
        }

        double maxW = 30.0;
        if (examId != null) {
            Exam ex = examRepository.findByIdAndAccountId(examId, accountId).orElse(null);
            if (ex != null && ex.getWritingMaxPoints() != null && ex.getWritingMaxPoints() > 0) {
                maxW = ex.getWritingMaxPoints();
            }
        }
        double clampedNew = Math.max(0.0, Math.min(maxW, Math.round(writingScore * 10.0) / 10.0));
        double oldW = sc.getWritingScore() != null ? sc.getWritingScore() : 0.0;
        double delta = clampedNew - oldW;
        double updatedMonthly = Math.max(0.0, Math.round((sc.getMonthlyScore() + delta) * 10.0) / 10.0);

        sc.setWritingScore(clampedNew);
        sc.setMonthlyScore(updatedMonthly);
        sc.setTotal(updatedMonthly + sc.getAttendanceScore() + sc.getAssignmentScore());
        String baseEngine = (sc.getWritingAiEngine() != null && !sc.getWritingAiEngine().isEmpty())
                ? sc.getWritingAiEngine().replace(" (កែសម្រួលដោយគ្រូ)", "")
                : "CMS Smart AI";
        sc.setWritingAiEngine(baseEngine + " (កែសម្រួលដោយគ្រូ)");
        scoreRepository.save(sc);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "writingScore", clampedNew,
                "monthlyScore", updatedMonthly,
                "message", "✅ បានកែសម្រួលពិន្ទុសំណេរជា " + clampedNew + " ពិន្ទុ (ពិន្ទុសរុបថ្មី៖ " + updatedMonthly + ")!"
        ));
    }

    @GetMapping("/writing-submission")
    public ResponseEntity<?> getWritingSubmissionDetails(
            @RequestParam Long scoreId,
            @RequestParam(required = false) Long examId) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).body(Map.of("success", false, "message", "Unauthorized"));

        Score sc = scoreRepository.findById(scoreId).orElse(null);
        if (sc == null || !Objects.equals(sc.getAccountId(), accountId)) {
            return ResponseEntity.status(403).body(Map.of("success", false, "message", "រកមិនឃើញឯកសារសិស្សក្នុងគណនីរបស់អ្នកទេ!"));
        }

        double maxW = 30.0;
        if (examId != null) {
            Exam ex = examRepository.findByIdAndAccountId(examId, accountId).orElse(null);
            if (ex != null && ex.getWritingMaxPoints() != null && ex.getWritingMaxPoints() > 0) {
                maxW = ex.getWritingMaxPoints();
            }
        }

        List<Map<String, String>> attachments = new ArrayList<>();
        for (var att : writingAiGradingService.parseAttachments(sc.getStudentWritingAttachmentsJson())) {
            Map<String, String> m = new LinkedHashMap<>();
            m.put("name", att.name);
            m.put("mimeType", att.mimeType);
            m.put("dataUrl", att.dataUrl);
            attachments.add(m);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("scoreId", sc.getId());
        res.put("studentId", sc.getStudentId());
        res.put("monthlyScore", sc.getMonthlyScore());
        res.put("studentWriting", sc.getStudentWriting() != null ? sc.getStudentWriting() : "");
        res.put("writingScore", sc.getWritingScore());
        res.put("writingMaxPoints", maxW);
        res.put("writingAiFeedback", sc.getWritingAiFeedback() != null ? sc.getWritingAiFeedback() : "");
        res.put("writingAiEngine", sc.getWritingAiEngine() != null ? sc.getWritingAiEngine() : "");
        res.put("writingAiTranscript", sc.getWritingAiTranscript() != null ? sc.getWritingAiTranscript() : "");
        res.put("attachments", attachments);
        res.put("visionAiConfigured", writingAiGradingService.isVisionAiConfigured());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/regrade-writing-ai")
    public ResponseEntity<?> regradeWritingWithAi(
            @RequestParam Long scoreId,
            @RequestParam Long examId) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).body(Map.of("success", false, "message", "Unauthorized"));

        Score sc = scoreRepository.findById(scoreId).orElse(null);
        if (sc == null || !Objects.equals(sc.getAccountId(), accountId)) {
            return ResponseEntity.status(403).body(Map.of("success", false, "message", "រកមិនឃើញពិន្ទុសិស្សក្នុងគណនីរបស់អ្នកទេ!"));
        }
        Exam exam = examRepository.findByIdAndAccountId(examId, accountId).orElse(null);
        if (exam == null) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "រកមិនឃើញវិញ្ញាសាប្រឡងឡើយ!"));
        }

        var aiRes = writingAiGradingService.grade(exam, sc.getStudentWriting(), sc.getStudentWritingAttachmentsJson());
        double oldW = sc.getWritingScore() != null ? sc.getWritingScore() : 0.0;
        double delta = aiRes.getScore() - oldW;
        double updatedMonthly = Math.max(0.0, Math.round((sc.getMonthlyScore() + delta) * 10.0) / 10.0);

        sc.setWritingScore(aiRes.getScore());
        sc.setWritingAiFeedback(aiRes.getFeedbackKhmer());
        sc.setWritingAiEngine(aiRes.getEngine());
        sc.setWritingAiTranscript(aiRes.getTranscript());
        sc.setMonthlyScore(updatedMonthly);
        sc.setTotal(updatedMonthly + sc.getAttendanceScore() + sc.getAssignmentScore());
        scoreRepository.save(sc);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("success", true);
        res.put("writingScore", aiRes.getScore());
        res.put("writingMaxPoints", aiRes.getMaxPoints());
        res.put("monthlyScore", updatedMonthly);
        res.put("writingAiEngine", aiRes.getEngine());
        res.put("writingAiFeedback", aiRes.getFeedbackKhmer());
        res.put("writingAiTranscript", aiRes.getTranscript() != null ? aiRes.getTranscript() : "");
        res.put("pendingManualReview", aiRes.isPendingManualReview());
        res.put("visionAiConfigured", writingAiGradingService.isVisionAiConfigured());
        res.put("message", aiRes.isPendingManualReview()
                ? "📸 រូបក្រដាសត្រូវបានរក្សាទុក — សូមភ្ជាប់ GEMINI_API_KEY លើ Render ដើម្បីឱ្យ AI អានអក្សរសរសេរដៃលើក្រដាសដោយស្វ័យប្រវត្តិ!"
                : "🤖 AI (" + aiRes.getEngine() + ") បានកែឡើងវិញ៖ " + aiRes.getScore() + " / " + aiRes.getMaxPoints() + " ពិន្ទុ (ពិន្ទុសរុបថ្មី៖ " + updatedMonthly + ")!");
        return ResponseEntity.ok(res);
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<?> deleteExam(@PathVariable Long id) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) return ResponseEntity.status(401).build();

        Optional<Exam> examOpt = examRepository.findByIdAndAccountId(id, accountId);
        if (examOpt.isPresent()) {
            List<Question> questions = questionRepository.findByExamIdAndAccountId(id, accountId);
            questionRepository.deleteAll(questions);
            examRepository.delete(examOpt.get());
            return ResponseEntity.ok(Map.of("success", true, "message", "បានលុបវិញ្ញាសាដោយជោគជ័យ"));
        }
        return ResponseEntity.notFound().build();
    }

    public static class ExamPayload {
        private Long id;
        private String month;
        private String className;
        private List<String> classes;
        private String openClasses;
        private String subjectName;
        private List<Question> questions;
        private String readingPassage;
        private String wordBank;
        private String section1Title;
        private String section1Instruction;
        private Integer section1MaxPoints;
        private String section2Title;
        private String section2Instruction;
        private Integer section2MaxPoints;
        private String section3Title;
        private String section3Instruction;
        private Integer section3MaxPoints;

        public String getReadingPassage() { return readingPassage; }
        public void setReadingPassage(String readingPassage) { this.readingPassage = readingPassage; }
        public String getWordBank() { return wordBank; }
        public void setWordBank(String wordBank) { this.wordBank = wordBank; }
        public String getSection1Title() { return section1Title; }
        public void setSection1Title(String section1Title) { this.section1Title = section1Title; }
        public String getSection1Instruction() { return section1Instruction; }
        public void setSection1Instruction(String section1Instruction) { this.section1Instruction = section1Instruction; }
        public Integer getSection1MaxPoints() { return section1MaxPoints; }
        public void setSection1MaxPoints(Integer section1MaxPoints) { this.section1MaxPoints = section1MaxPoints; }
        public String getSection2Title() { return section2Title; }
        public void setSection2Title(String section2Title) { this.section2Title = section2Title; }
        public String getSection2Instruction() { return section2Instruction; }
        public void setSection2Instruction(String section2Instruction) { this.section2Instruction = section2Instruction; }
        public Integer getSection2MaxPoints() { return section2MaxPoints; }
        public void setSection2MaxPoints(Integer section2MaxPoints) { this.section2MaxPoints = section2MaxPoints; }
        public String getSection3Title() { return section3Title; }
        public void setSection3Title(String section3Title) { this.section3Title = section3Title; }
        public String getSection3Instruction() { return section3Instruction; }
        public void setSection3Instruction(String section3Instruction) { this.section3Instruction = section3Instruction; }
        public Integer getSection3MaxPoints() { return section3MaxPoints; }
        public void setSection3MaxPoints(Integer section3MaxPoints) { this.section3MaxPoints = section3MaxPoints; }

        private String section4Title;
        private String section4Instruction;
        private String writingPrompt;
        private Integer writingMaxPoints;
        private String examImagesJson;
        private Integer durationMinutes;

        public String getExamImagesJson() { return examImagesJson; }
        public void setExamImagesJson(String examImagesJson) { this.examImagesJson = examImagesJson; }
        public Integer getDurationMinutes() { return durationMinutes; }
        public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }

        public String getSection4Title() { return section4Title; }
        public void setSection4Title(String section4Title) { this.section4Title = section4Title; }
        public String getSection4Instruction() { return section4Instruction; }
        public void setSection4Instruction(String section4Instruction) { this.section4Instruction = section4Instruction; }
        public String getWritingPrompt() { return writingPrompt; }
        public void setWritingPrompt(String writingPrompt) { this.writingPrompt = writingPrompt; }
        public Integer getWritingMaxPoints() { return writingMaxPoints; }
        public void setWritingMaxPoints(Integer writingMaxPoints) { this.writingMaxPoints = writingMaxPoints; }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getMonth() { return month; }
        public void setMonth(String month) { this.month = month; }
        public String getClassName() { return className; }
        public void setClassName(String className) { this.className = className; }
        public List<String> getClasses() { return classes; }
        public void setClasses(List<String> classes) { this.classes = classes; }
        public String getOpenClasses() { return openClasses; }
        public void setOpenClasses(String openClasses) { this.openClasses = openClasses; }
        public String getSubjectName() { return subjectName; }
        public void setSubjectName(String subjectName) { this.subjectName = subjectName; }
        public List<Question> getQuestions() { return questions; }
        public void setQuestions(List<Question> questions) { this.questions = questions; }
    }
}
