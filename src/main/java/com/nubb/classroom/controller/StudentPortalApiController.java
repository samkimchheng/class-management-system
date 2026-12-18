package com.nubb.classroom.controller;

import com.nubb.classroom.model.*;
import com.nubb.classroom.repository.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/student-portal")
public class StudentPortalApiController {

    @Autowired
    private ExamRepository examRepository;
    @Autowired
    private QuestionRepository questionRepository;
    @Autowired
    private ScoreRepository scoreRepository;
    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private AccountRepository accountRepository;
    @Autowired
    private LeaveRequestRepository leaveRequestRepository;
    @Autowired
    private AttendanceRepository attendanceRepository;
    @Autowired
    private com.nubb.classroom.service.WritingAiGradingService writingAiGradingService;
    @Autowired(required = false)
    private com.nubb.classroom.WebController webController;

    @GetMapping("/scores")
    public ResponseEntity<?> getScores(@RequestParam(value = "month", required = false) String requestedMonth, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        if (student.getId() != null) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }

        String academicYear = (student.getAcademicYear() != null && !student.getAcademicYear().trim().isEmpty())
                ? student.getAcademicYear().trim() : (webController != null ? webController.getCurrentAcademicYear() : "២០២៦-២០២៧");
        if (academicYear == null || academicYear.trim().isEmpty()) {
            academicYear = "២០២៦-២០២៧";
        }

        List<String> monthsList = new ArrayList<>(com.nubb.classroom.WebController.getMonthsForAcademicYear(academicYear));
        List<Score> allStudentScores = collectAllScoresForStudent(student, academicYear, studentRepository, accountRepository, scoreRepository);

        for (Score sc : allStudentScores) {
            if (sc.getMonth() != null && !sc.getMonth().trim().isEmpty() && !monthsList.contains(sc.getMonth().trim())) {
                monthsList.add(sc.getMonth().trim());
            }
        }

        String selectedMonth = (requestedMonth != null && !requestedMonth.trim().isEmpty()) ? requestedMonth.trim() : null;
        if (selectedMonth == null) {
            if (!allStudentScores.isEmpty()) {
                selectedMonth = allStudentScores.get(allStudentScores.size() - 1).getMonth();
            } else {
                int[] years = com.nubb.classroom.WebController.parseAcademicYearNumbers(academicYear);
                selectedMonth = "ខែវិច្ឆិកា " + com.nubb.classroom.WebController.toKhmerNumber(years[0]);
            }
        }

        final String currentSelMonth = selectedMonth;
        List<Score> currentMonthScores = allStudentScores.stream()
                .filter(s -> currentSelMonth.equals(s.getMonth()))
                .toList();

        List<com.nubb.classroom.WebController.StudentSubjectScoreView> subjectScoresList = new ArrayList<>();
        double totalScoreSum = 0.0;
        double maxTotalSum = 0.0;

        for (Score s : currentMonthScores) {
            String subj = (s.getSubjectName() != null) ? s.getSubjectName().trim() : "មុខវិជ្ជា";
            Long scoreAccId = s.getAccountId() != null ? s.getAccountId() : student.getAccountId();
            double maxTotal = (webController != null)
                    ? webController.resolveMaxTotalForSubject(student.getClassName(), subj, scoreAccId, academicYear)
                    : 100.0;
            double rawTotal = s.getTotal();
            double cappedTotal = (maxTotal > 0) ? Math.min(rawTotal, maxTotal) : rawTotal;
            if (cappedTotal < 0) cappedTotal = 0.0;

            double pct = (maxTotal > 0) ? (cappedTotal / maxTotal) * 100.0 : 0.0;
            if (pct > 100.0) pct = 100.0;

            String grade;
            if (pct >= 90.0) grade = "A";
            else if (pct >= 80.0) grade = "B";
            else if (pct >= 70.0) grade = "C";
            else if (pct >= 60.0) grade = "D";
            else if (pct >= 50.0) grade = "E";
            else grade = "F";

            boolean pass = pct >= 50.0;

            subjectScoresList.add(new com.nubb.classroom.WebController.StudentSubjectScoreView(
                    subj, s.getMonthlyScore(), s.getAttendanceScore(), s.getAssignmentScore(),
                    cappedTotal, maxTotal, pct, grade, pass
            ));

            totalScoreSum += cappedTotal;
            maxTotalSum += maxTotal;
        }

        subjectScoresList.sort(Comparator.comparing(com.nubb.classroom.WebController.StudentSubjectScoreView::getSubjectName));

        int subjectCount = subjectScoresList.size();
        double averagePercentage = (maxTotalSum > 0) ? (totalScoreSum / maxTotalSum) * 100.0 : 0.0;
        if (averagePercentage > 100.0) averagePercentage = 100.0;
        double averageScore = (subjectCount > 0) ? totalScoreSum / subjectCount : 0.0;

        String overallGrade = "-";
        if (subjectCount > 0) {
            if (averagePercentage >= 90.0) overallGrade = "A (ល្អប្រសើរ)";
            else if (averagePercentage >= 80.0) overallGrade = "B (ល្អណាស់)";
            else if (averagePercentage >= 70.0) overallGrade = "C (ល្អ)";
            else if (averagePercentage >= 60.0) overallGrade = "D (ល្អបង្គួរ)";
            else if (averagePercentage >= 50.0) overallGrade = "E (មធ្យម)";
            else overallGrade = "F (ខ្សោយ)";
        }

        Map<String, Object> resp = new HashMap<>();
        resp.put("studentName", student.getName());
        resp.put("className", student.getClassName());
        resp.put("studentCode", student.getStudentCode());
        resp.put("academicYear", academicYear);
        resp.put("selectedMonth", selectedMonth);
        resp.put("monthsList", monthsList);
        resp.put("subjectCount", subjectCount);
        resp.put("totalScore", totalScoreSum);
        resp.put("maxTotal", maxTotalSum);
        resp.put("averagePercentage", Math.round(averagePercentage * 10.0) / 10.0);
        resp.put("averageScore", Math.round(averageScore * 10.0) / 10.0);
        resp.put("overallGrade", overallGrade);
        resp.put("subjectScores", subjectScoresList);

        return ResponseEntity.ok(resp);
    }

    // ==================== MULTI-TEACHER STUDENT EXAM RESOLUTION ====================

    public static class StudentExamContext {
        public final Student primaryStudent;
        public final Map<Long, Student> matchedStudentByAccount;
        public final Set<Long> visibleAccountIds;

        public StudentExamContext(Student primaryStudent, Map<Long, Student> matchedStudentByAccount, Set<Long> visibleAccountIds) {
            this.primaryStudent = primaryStudent;
            this.matchedStudentByAccount = matchedStudentByAccount;
            this.visibleAccountIds = visibleAccountIds;
        }

        public Student resolveStudentForAccount(Long accountId) {
            if (accountId != null && matchedStudentByAccount.containsKey(accountId)) {
                return matchedStudentByAccount.get(accountId);
            }
            return primaryStudent;
        }

        public boolean isExamVisibleToStudent(Exam exam) {
            if (exam == null || exam.getAccountId() == null) return false;
            if (!visibleAccountIds.contains(exam.getAccountId())) return false;
            Student matchedStu = matchedStudentByAccount.get(exam.getAccountId());
            if (matchedStu != null && ExamApiController.classMatches(exam.getClassName(), matchedStu.getClassName())) {
                return true;
            }
            return primaryStudent != null && ExamApiController.classMatches(exam.getClassName(), primaryStudent.getClassName());
        }

        public boolean isExamOpenForStudent(Exam exam) {
            if (exam == null) return false;
            Student matchedStu = matchedStudentByAccount.get(exam.getAccountId());
            if (matchedStu != null && exam.isOpenForClass(matchedStu.getClassName())) {
                return true;
            }
            return primaryStudent != null && exam.isOpenForClass(primaryStudent.getClassName());
        }
    }

    public static String normalizeKhmerDigits(String s) {
        if (s == null) return "";
        return s.replace('០', '0').replace('១', '1').replace('២', '2').replace('៣', '3').replace('៤', '4')
                .replace('៥', '5').replace('៦', '6').replace('៧', '7').replace('៨', '8').replace('៩', '9');
    }

    public static String normalizeCompactText(String s) {
        if (s == null) return "";
        return normalizeKhmerDigits(s)
                .replaceAll("[\\u200B-\\u200D\\uFEFF\\u00A0\\s]+", "")
                .trim()
                .toLowerCase();
    }

    public static String normalizeSchoolKey(String school) {
        String norm = normalizeCompactText(school).replaceAll("[\\-_.,/()]+", "");
        if (norm.isEmpty() || norm.equals("សាលារៀន") || norm.equals("វិទ្យាល័យអនុវិទ្យាល័យ") || norm.equals("វិទ្យាល័យ")) {
            return "";
        }
        return norm;
    }

    public static boolean areAccountsSchoolCompatible(Account a, Account b) {
        if (a == null || b == null) return true;
        String sa = normalizeSchoolKey(a.getSchoolName());
        String sb = normalizeSchoolKey(b.getSchoolName());
        if (!sa.isEmpty() && !sb.isEmpty()) {
            return sa.equals(sb);
        }
        return true;
    }

    public static boolean isDemoAccount(Account acc) {
        return acc != null && acc.getUsername() != null && "demo".equalsIgnoreCase(acc.getUsername().trim());
    }

    public static boolean monthMatches(String examMonth, String requestedMonth) {
        if (examMonth == null || requestedMonth == null) return false;
        if (examMonth.trim().equals(requestedMonth.trim())) return true;
        return normalizeCompactText(examMonth).equals(normalizeCompactText(requestedMonth));
    }

    public static boolean subjectMatches(String examSubject, String requestedSubject) {
        if (examSubject == null || requestedSubject == null) return false;
        if (examSubject.trim().equals(requestedSubject.trim())) return true;
        return normalizeCompactText(examSubject).equals(normalizeCompactText(requestedSubject));
    }

    public static boolean studentCodesMatch(String codeA, String codeB) {
        if (codeA == null || codeB == null) return false;
        String normA = com.nubb.classroom.WebController.normalizeStudentCode(codeA);
        String normB = com.nubb.classroom.WebController.normalizeStudentCode(codeB);
        if (normA.isEmpty() || normB.isEmpty()) return false;
        if (normA.equalsIgnoreCase(normB)) return true;
        String stripA = normA.replace("-", "").replace("_", "");
        String stripB = normB.replace("-", "").replace("_", "");
        if (stripA.equalsIgnoreCase(stripB)) return true;
        java.util.regex.Pattern p = java.util.regex.Pattern.compile("^([0-9]{1,2}[A-Z]+)[-_]?([0-9]+)$");
        java.util.regex.Matcher mA = p.matcher(normA);
        java.util.regex.Matcher mB = p.matcher(normB);
        if (mA.matches() && mB.matches()) {
            try {
                return mA.group(1).equalsIgnoreCase(mB.group(1))
                        && Integer.parseInt(mA.group(2)) == Integer.parseInt(mB.group(2));
            } catch (Exception ignored) {}
        }
        return false;
    }

    public static StudentExamContext resolveStudentExamContext(
            Student primaryStudent,
            StudentRepository studentRepo,
            AccountRepository accountRepo) {
        Map<Long, Student> matchedByAcc = new LinkedHashMap<>();
        Set<Long> visibleAccIds = new LinkedHashSet<>();
        if (primaryStudent == null) {
            return new StudentExamContext(null, matchedByAcc, visibleAccIds);
        }

        Long primaryAccId = primaryStudent.getAccountId();
        if (primaryAccId != null) {
            matchedByAcc.put(primaryAccId, primaryStudent);
            visibleAccIds.add(primaryAccId);
        }

        Map<Long, Account> accountById = new HashMap<>();
        if (accountRepo != null) {
            for (Account acc : accountRepo.findAll()) {
                if (acc != null && acc.getId() != null) {
                    accountById.put(acc.getId(), acc);
                }
            }
        }

        Account primaryAcc = primaryAccId != null ? accountById.get(primaryAccId) : null;
        boolean primaryIsDemo = isDemoAccount(primaryAcc);
        String primaryNameKey = normalizeCompactText(primaryStudent.getName());
        String primaryYear = primaryStudent.getAcademicYear() != null ? primaryStudent.getAcademicYear().trim() : "";

        // Layer 1: Match the SAME student across all school-compatible teacher accounts (by studentCode or name + class)
        if (studentRepo != null) {
            Map<Long, List<Student>> candidatesByAcc = new LinkedHashMap<>();
            for (Student other : studentRepo.findAll()) {
                if (other == null || other.getId() == null || other.getAccountId() == null) continue;
                if (Objects.equals(other.getAccountId(), primaryAccId)) continue;

                Account otherAcc = accountById.get(other.getAccountId());
                if (otherAcc != null && Boolean.FALSE.equals(otherAcc.getActive())) continue;
                if (!primaryIsDemo && isDemoAccount(otherAcc)) continue;
                if (!areAccountsSchoolCompatible(primaryAcc, otherAcc)) continue;

                boolean classOk = ExamApiController.classMatches(other.getClassName(), primaryStudent.getClassName());
                boolean nameOk = !primaryNameKey.isEmpty() && primaryNameKey.equals(normalizeCompactText(other.getName()));
                boolean codeOk = studentCodesMatch(primaryStudent.getStudentCode(), other.getStudentCode());

                if ((codeOk && (nameOk || classOk)) || (nameOk && classOk)) {
                    candidatesByAcc.computeIfAbsent(other.getAccountId(), k -> new ArrayList<>()).add(other);
                }
            }

            Comparator<Student> bestStuCmp = Comparator
                    .comparing((Student s) -> !primaryYear.isEmpty() && primaryYear.equals(s.getAcademicYear() != null ? s.getAcademicYear().trim() : "") ? 1 : 0)
                    .thenComparing((Student s) -> s.isStudying() ? 1 : 0)
                    .thenComparing((Student s) -> studentCodesMatch(primaryStudent.getStudentCode(), s.getStudentCode()) ? 1 : 0)
                    .thenComparing(Student::getId, Comparator.nullsFirst(Comparator.naturalOrder()));

            for (Map.Entry<Long, List<Student>> entry : candidatesByAcc.entrySet()) {
                entry.getValue().stream().max(bestStuCmp).ifPresent(best -> {
                    matchedByAcc.put(entry.getKey(), best);
                    visibleAccIds.add(entry.getKey());
                });
            }
        }

        // Layer 2: Include active same-school teachers (same normalized schoolName, OR same principal+province when schoolName is blank)
        if (primaryAcc != null) {
            String primarySchool = normalizeSchoolKey(primaryAcc.getSchoolName());
            String primaryPrincipal = normalizeCompactText(primaryAcc.getPrincipalName());
            String primaryProvince = normalizeCompactText(primaryAcc.getProvince());

            for (Account acc : accountById.values()) {
                if (acc == null || acc.getId() == null || visibleAccIds.contains(acc.getId())) continue;
                if (Boolean.FALSE.equals(acc.getActive())) continue;
                if (!primaryIsDemo && isDemoAccount(acc)) continue;
                if (!areAccountsSchoolCompatible(primaryAcc, acc)) continue;

                String accSchool = normalizeSchoolKey(acc.getSchoolName());
                boolean sameSchool = !primarySchool.isEmpty() && primarySchool.equals(accSchool);
                if (!sameSchool && (primarySchool.isEmpty() || accSchool.isEmpty())) {
                    String accPrincipal = normalizeCompactText(acc.getPrincipalName());
                    String accProvince = normalizeCompactText(acc.getProvince());
                    boolean principalOk = !primaryPrincipal.isEmpty() && primaryPrincipal.equals(accPrincipal);
                    boolean provinceOk = primaryProvince.isEmpty() || accProvince.isEmpty() || primaryProvince.equals(accProvince);
                    sameSchool = principalOk && provinceOk;
                }
                if (sameSchool) {
                    visibleAccIds.add(acc.getId());
                }
            }
        }

        return new StudentExamContext(primaryStudent, matchedByAcc, visibleAccIds);
    }

    public static List<Score> collectAllScoresForStudent(
            Student primaryStudent,
            String academicYear,
            StudentRepository studentRepo,
            AccountRepository accountRepo,
            ScoreRepository scoreRepo) {
        if (primaryStudent == null || primaryStudent.getId() == null || scoreRepo == null) {
            return new ArrayList<>();
        }
        StudentExamContext ctx = resolveStudentExamContext(primaryStudent, studentRepo, accountRepo);
        Set<Long> studentIds = new LinkedHashSet<>();
        studentIds.add(primaryStudent.getId());
        for (Student s : ctx.matchedStudentByAccount.values()) {
            if (s != null && s.getId() != null) {
                studentIds.add(s.getId());
            }
        }

        Map<String, Score> dedupByMonthSubject = new LinkedHashMap<>();
        for (Long sid : studentIds) {
            List<Score> rows = scoreRepo.findByStudentIdAndAcademicYear(sid, academicYear);
            if (rows == null) continue;
            for (Score sc : rows) {
                if (sc == null) continue;
                String mKey = normalizeCompactText(sc.getMonth());
                String sKey = normalizeCompactText(sc.getSubjectName());
                String key = mKey + "::" + sKey;
                Score existing = dedupByMonthSubject.get(key);
                if (existing == null || (sc.getTotal() > existing.getTotal())
                        || (Boolean.TRUE.equals(sc.getExamSubmitted()) && !Boolean.TRUE.equals(existing.getExamSubmitted()))) {
                    dedupByMonthSubject.put(key, sc);
                }
            }
        }
        return new ArrayList<>(dedupByMonthSubject.values());
    }

    private Optional<Exam> resolveExamForStudent(StudentExamContext ctx, String month, String subjectName) {
        if (ctx == null || ctx.primaryStudent == null || month == null || subjectName == null) {
            return Optional.empty();
        }
        Long primaryAccId = ctx.primaryStudent.getAccountId();
        Comparator<Exam> examPriority = Comparator
                .comparing((Exam e) -> ctx.isExamOpenForStudent(e) ? 1 : 0)
                .thenComparing((Exam e) -> ctx.matchedStudentByAccount.containsKey(e.getAccountId()) ? 1 : 0)
                .thenComparing((Exam e) -> Objects.equals(primaryAccId, e.getAccountId()) ? 1 : 0)
                .thenComparing(Exam::getId, Comparator.nullsFirst(Comparator.naturalOrder()));

        return examRepository.findAll().stream()
                .filter(e -> monthMatches(e.getMonth(), month) && subjectMatches(e.getSubjectName(), subjectName))
                .filter(ctx::isExamVisibleToStudent)
                .max(examPriority);
    }

    private boolean isStudentAbsentTodayAcrossAccounts(StudentExamContext ctx, LocalDate today) {
        Set<Long> checkedIds = new HashSet<>();
        if (ctx.primaryStudent != null && ctx.primaryStudent.getId() != null) {
            checkedIds.add(ctx.primaryStudent.getId());
        }
        for (Student s : ctx.matchedStudentByAccount.values()) {
            if (s != null && s.getId() != null) checkedIds.add(s.getId());
        }
        for (Long sid : checkedIds) {
            boolean absent = attendanceRepository.findByStudentId(sid).stream()
                    .anyMatch(a -> today.equals(a.getDate()) && !a.isPresent());
            if (absent) return true;
        }
        return false;
    }

    private Optional<Score> findExistingExamScore(Student targetStudent, Student primaryStudent, String month, String subjectName, Long targetAccId) {
        Optional<Score> direct = scoreRepository.findByStudentIdAndMonthAndClassNameAndSubjectNameAndAccountId(
                targetStudent.getId(), month, targetStudent.getClassName(), subjectName, targetAccId);
        if (direct.isPresent()) return direct;

        // Fallback when className or month formatting differs slightly across teachers
        List<Score> byAcc = scoreRepository.findByAccountId(targetAccId);
        if (byAcc != null) {
            for (Score sc : byAcc) {
                if (sc == null) continue;
                boolean sameStu = Objects.equals(sc.getStudentId(), targetStudent.getId())
                        || (primaryStudent != null && Objects.equals(sc.getStudentId(), primaryStudent.getId()));
                if (sameStu && monthMatches(sc.getMonth(), month) && subjectMatches(sc.getSubjectName(), subjectName)) {
                    return Optional.of(sc);
                }
            }
        }
        return Optional.empty();
    }

    @GetMapping("/subjects")
    public ResponseEntity<?> getSubjects(@RequestParam String month, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();
        if (student.getId() != null && student.getId() > 0) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }

        StudentExamContext ctx = resolveStudentExamContext(student, studentRepository, accountRepository);
        if (ctx.visibleAccountIds.isEmpty()) return ResponseEntity.ok(Collections.emptyList());

        List<Exam> exams = examRepository.findAll().stream()
                .filter(e -> monthMatches(e.getMonth(), month))
                .filter(ctx::isExamVisibleToStudent)
                .sorted(Comparator
                        .comparing((Exam e) -> ctx.isExamOpenForStudent(e) ? 0 : 1)
                        .thenComparing(e -> e.getSubjectName() != null ? e.getSubjectName().trim() : ""))
                .toList();

        List<String> subjects = exams.stream()
                .map(Exam::getSubjectName)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .toList();
        return ResponseEntity.ok(subjects);
    }

    @GetMapping("/exam")
    public ResponseEntity<?> getExam(@RequestParam String month, @RequestParam String subjectName, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();
        if (student.getId() != null && student.getId() > 0) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }

        StudentExamContext ctx = resolveStudentExamContext(student, studentRepository, accountRepository);
        if (ctx.visibleAccountIds.isEmpty()) return ResponseEntity.notFound().build();

        // Rule 1: Check if student is absent today (across homeroom / subject teacher accounts)
        LocalDate today = LocalDate.now();
        if (isStudentAbsentTodayAcrossAccounts(ctx, today)) {
            return ResponseEntity.status(403).body(Map.of(
                    "blocked", true,
                    "reason", "ABSENT",
                    "message", "🚫 ប្អូនត្រូវបានកត់ត្រាថា «អវត្តមាន» នៅថ្ងៃនេះ (" + today + ")! មិនមានសិទ្ធិចូលប្រឡងតាមប្រព័ន្ធពីផ្ទះបានឡើយ។ សូមទាក់ទងលោកគ្រូ-អ្នកគ្រូបន្ទុកថ្នាក់!"
            ));
        }

        // Rule 2: Find exam for this month, subject, and student's class across all the student's teachers
        Optional<Exam> examOpt = resolveExamForStudent(ctx, month, subjectName);

        if (examOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of(
                    "blocked", true,
                    "reason", "NOT_FOUND",
                    "message", "រកមិនឃើញវិញ្ញាសាសម្រាប់ថ្នាក់របស់ប្អូនទេ!"
            ));
        }
        Exam exam = examOpt.get();

        // Rule 2b: Check if teacher has opened exam hours for this class
        if (!ctx.isExamOpenForStudent(exam)) {
            return ResponseEntity.status(403).body(Map.of(
                    "blocked", true,
                    "reason", "CLASS_CLOSED",
                    "message", "🔒 ម៉ោងប្រឡងសម្រាប់ថ្នាក់ «" + student.getClassName() + "» មិនទាន់បើក ឬត្រូវបានបិទរួចរាល់ហើយ! សូមរង់ចាំលោកគ្រូ-អ្នកគ្រូបើកដំណើរការ។"
            ));
        }

        // Rule 3: Check if already submitted and retake not allowed (checked under the exam owner teacher's account)
        Long examOwnerAccId = exam.getAccountId() != null ? exam.getAccountId() : student.getAccountId();
        Student targetStudent = ctx.resolveStudentForAccount(examOwnerAccId);
        String effectiveMonth = exam.getMonth() != null ? exam.getMonth() : month;
        Optional<Score> existingOpt = findExistingExamScore(targetStudent, student, effectiveMonth, exam.getSubjectName(), examOwnerAccId);
        if (existingOpt.isPresent()) {
            Score sc = existingOpt.get();
            boolean submitted = Boolean.TRUE.equals(sc.getExamSubmitted()) || (sc.getMonthlyScore() > 0 && !Boolean.TRUE.equals(sc.getRetakeAllowed()));
            if (submitted && !Boolean.TRUE.equals(sc.getRetakeAllowed())) {
                return ResponseEntity.status(403).body(Map.of(
                        "blocked", true,
                        "reason", "ALREADY_SUBMITTED",
                        "score", sc.getMonthlyScore(),
                        "message", "⚠️ ប្អូនបានប្រឡងវិញ្ញាសានេះរួចរាល់ហើយ (ពិន្ទុទទួលបាន៖ " + sc.getMonthlyScore() + " ពិន្ទុ)! មិនមានសិទ្ធិចូលប្រឡងម្តងទៀតឡើយ លើកលែងតែមានការអនុញ្ញាតពីលោកគ្រូ-អ្នកគ្រូ។"
                ));
            }
        }

        List<Question> questions = questionRepository.findByExamIdAndAccountId(exam.getId(), exam.getAccountId());
        if (questions.isEmpty()) {
            questions = questionRepository.findAll().stream().filter(q -> exam.getId().equals(q.getExamId())).toList();
        }
        return ResponseEntity.ok(Map.of("exam", exam, "questions", questions));
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitExam(@RequestBody SubmitPayload payload, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();
        if (student.getId() != null && student.getId() > 0) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }

        StudentExamContext ctx = resolveStudentExamContext(student, studentRepository, accountRepository);

        // Rule 1: Verify not absent today
        LocalDate today = LocalDate.now();
        if (isStudentAbsentTodayAcrossAccounts(ctx, today)) {
            return ResponseEntity.status(403).body(Map.of(
                    "success", false,
                    "blocked", true,
                    "reason", "ABSENT",
                    "message", "🚫 ប្អូនត្រូវបានកត់ត្រាថា «អវត្តមាន» នៅថ្ងៃនេះ មិនអាចបញ្ជូនចម្លើយប្រឡងបានឡើយ!"
            ));
        }

        // Rule 2: Resolve exam across all the student's teachers & verify class access is currently open
        Optional<Exam> examOpt = resolveExamForStudent(ctx, payload.getMonth(), payload.getSubjectName());

        if (examOpt.isPresent() && !ctx.isExamOpenForStudent(examOpt.get())) {
            return ResponseEntity.status(403).body(Map.of(
                    "success", false,
                    "blocked", true,
                    "reason", "CLASS_CLOSED",
                    "message", "🔒 ម៉ោងប្រឡងត្រូវបានបិទរួចរាល់ហើយ មិនអាចបញ្ជូនចម្លើយបានទៀតទេ!"
            ));
        }

        // Resolve the subject teacher's accountId and corresponding Student record so the teacher immediately sees the submission & score!
        Exam matchedExam = examOpt.orElse(null);
        Long targetAccId = (matchedExam != null && matchedExam.getAccountId() != null)
                ? matchedExam.getAccountId()
                : student.getAccountId();
        Student targetStudent = ctx.resolveStudentForAccount(targetAccId);
        String effectiveMonth = (matchedExam != null && matchedExam.getMonth() != null && !matchedExam.getMonth().trim().isEmpty())
                ? matchedExam.getMonth()
                : payload.getMonth();
        String effectiveSubject = (matchedExam != null && matchedExam.getSubjectName() != null && !matchedExam.getSubjectName().trim().isEmpty())
                ? matchedExam.getSubjectName()
                : payload.getSubjectName();

        // Rule 3: Verify not already submitted without retake permission
        Optional<Score> existingOpt = findExistingExamScore(targetStudent, student, effectiveMonth, effectiveSubject, targetAccId);
        if (existingOpt.isPresent()) {
            Score sc = existingOpt.get();
            boolean submitted = Boolean.TRUE.equals(sc.getExamSubmitted()) || (sc.getMonthlyScore() > 0 && !Boolean.TRUE.equals(sc.getRetakeAllowed()));
            if (submitted && !Boolean.TRUE.equals(sc.getRetakeAllowed())) {
                return ResponseEntity.status(403).body(Map.of(
                        "success", false,
                        "blocked", true,
                        "reason", "ALREADY_SUBMITTED",
                        "message", "⚠️ ប្អូនបានប្រឡងរួចរាល់ហើយ មិនអាចបញ្ជូនម្តងទៀតបានទេ លើកលែងតែមានការអនុញ្ញាតពីគ្រូ!"
                ));
            }
        }

        Score score = existingOpt.orElse(new Score());
        score.setStudentId(targetStudent.getId());
        score.setMonth(effectiveMonth);
        score.setClassName(targetStudent.getClassName());
        score.setSubjectName(effectiveSubject);
        score.setAccountId(targetAccId);
        if (targetStudent.getAcademicYear() != null && !targetStudent.getAcademicYear().trim().isEmpty()) {
            score.setAcademicYear(targetStudent.getAcademicYear().trim());
        } else if (student.getAcademicYear() != null && !student.getAcademicYear().trim().isEmpty()) {
            score.setAcademicYear(student.getAcademicYear().trim());
        }

        String cleanWriting = payload.getStudentWriting() != null ? payload.getStudentWriting().trim() : "";
        if (!cleanWriting.isEmpty()) {
            score.setStudentWriting(cleanWriting);
        } else {
            score.setStudentWriting(null);
        }

        String cleanAttachmentsJson = writingAiGradingService.sanitizeAttachmentsJson(payload.getStudentWritingAttachmentsJson());
        score.setStudentWritingAttachmentsJson(cleanAttachmentsJson);

        // Automatic AI Grading for Section IV (Writing / Essay / Paper Photo / PDF Solution)
        Map<String, Object> responseMap = new LinkedHashMap<>();
        responseMap.put("success", true);

        boolean examHasWriting = matchedExam != null
                && ((matchedExam.getWritingMaxPoints() != null && matchedExam.getWritingMaxPoints() > 0)
                || (matchedExam.getWritingPrompt() != null && !matchedExam.getWritingPrompt().trim().isEmpty()));

        double finalStoredScore = payload.getTotalScore();
        if (examHasWriting && (payload.getObjectivePoints() != null || !cleanWriting.isEmpty() || cleanAttachmentsJson != null)) {
            com.nubb.classroom.service.WritingAiGradingService.GradeResult aiRes =
                    writingAiGradingService.grade(matchedExam, cleanWriting, cleanAttachmentsJson);

            score.setWritingScore(aiRes.getScore());
            score.setWritingAiFeedback(aiRes.getFeedbackKhmer());
            score.setWritingAiEngine(aiRes.getEngine());
            score.setWritingAiTranscript(aiRes.getTranscript());

            double finalRawPoints;
            double maxPossible;
            double finalPercent;
            if (payload.getObjectivePoints() != null && payload.getMaxPossiblePoints() != null && payload.getMaxPossiblePoints() > 0) {
                maxPossible = payload.getMaxPossiblePoints();
                double objPts = Math.max(0.0, Math.min(maxPossible, payload.getObjectivePoints()));
                finalRawPoints = Math.min(maxPossible, Math.round((objPts + aiRes.getScore()) * 10.0) / 10.0);
                finalPercent = Math.round((finalRawPoints / maxPossible) * 100.0);
                finalStoredScore = finalRawPoints;
            } else {
                maxPossible = (matchedExam.getSection1MaxPoints() != null ? matchedExam.getSection1MaxPoints() : 0)
                        + (matchedExam.getSection2MaxPoints() != null ? matchedExam.getSection2MaxPoints() : 0)
                        + (matchedExam.getSection3MaxPoints() != null ? matchedExam.getSection3MaxPoints() : 0)
                        + aiRes.getMaxPoints();
                finalRawPoints = Math.min(maxPossible > 0 ? maxPossible : 100.0,
                        Math.round((payload.getTotalScore() + aiRes.getScore()) * 10.0) / 10.0);
                finalPercent = maxPossible > 0 ? Math.round((finalRawPoints / maxPossible) * 100.0) : payload.getTotalScore();
                // Preserve direct payload.totalScore behavior when legacy caller omits objectivePoints
                finalStoredScore = payload.getTotalScore();
            }

            responseMap.put("aiGraded", true);
            responseMap.put("writingScore", aiRes.getScore());
            responseMap.put("writingMaxPoints", aiRes.getMaxPoints());
            responseMap.put("writingWordCount", aiRes.getWordCount());
            responseMap.put("writingTargetWords", aiRes.getTargetWords());
            responseMap.put("writingGradeLabel", aiRes.getGradeLabel());
            responseMap.put("writingAiEngine", aiRes.getEngine());
            responseMap.put("writingAiFeedback", aiRes.getFeedbackKhmer());
            responseMap.put("writingAiTranscript", aiRes.getTranscript() != null ? aiRes.getTranscript() : "");
            responseMap.put("writingPendingManualReview", aiRes.isPendingManualReview());
            responseMap.put("writingAttachmentCount", aiRes.getAttachmentCount());
            responseMap.put("visionAiConfigured", writingAiGradingService.isVisionAiConfigured());
            responseMap.put("breakdown", aiRes.toMap().get("breakdown"));
            responseMap.put("finalRawPoints", finalRawPoints);
            responseMap.put("finalPercent", finalPercent);
            responseMap.put("maxPossiblePoints", maxPossible);
        } else {
            if (payload.getObjectivePoints() != null && payload.getMaxPossiblePoints() != null && payload.getMaxPossiblePoints() > 0) {
                finalStoredScore = Math.min(payload.getMaxPossiblePoints(), Math.round(payload.getObjectivePoints() * 10.0) / 10.0);
                responseMap.put("finalRawPoints", finalStoredScore);
                responseMap.put("finalPercent", Math.round((finalStoredScore / payload.getMaxPossiblePoints()) * 100.0));
                responseMap.put("maxPossiblePoints", payload.getMaxPossiblePoints());
            }
            responseMap.put("aiGraded", false);
        }

        score.setMonthlyScore(finalStoredScore);
        score.setTotal(score.getMonthlyScore() + score.getAttendanceScore() + score.getAssignmentScore());
        score.setExamSubmitted(true);
        score.setRetakeAllowed(false); // Retake used up upon submission

        scoreRepository.save(score);

        responseMap.put("totalScore", finalStoredScore);
        return ResponseEntity.ok(responseMap);
    }

    @GetMapping("/check-status")
    public ResponseEntity<?> checkStatus(HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();

        LocalDate today = LocalDate.now();
        boolean isAbsentToday = attendanceRepository.findByStudentId(student.getId()).stream()
                .anyMatch(a -> today.equals(a.getDate()) && !a.isPresent());

        return ResponseEntity.ok(Map.of(
                "isAbsentToday", isAbsentToday,
                "studentName", student.getName(),
                "className", student.getClassName(),
                "date", today.toString()
        ));
    }

    @GetMapping("/attendance-summary")
    public ResponseEntity<?> getAttendanceSummary(HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();
        if (student.getId() != null) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }
        return ResponseEntity.ok(calculateAttendanceSummary(student, attendanceRepository));
    }

    public static Map<String, Object> calculateAttendanceSummary(Student student, AttendanceRepository attendanceRepository) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (student == null || student.getId() == null) {
            res.put("totalAbsences", 0L);
            res.put("permissionCount", 0L);
            res.put("unexcusedCount", 0L);
            res.put("permissionPercent", 0.0);
            res.put("unexcusedPercent", 0.0);
            res.put("attendanceRate", 100.0);
            res.put("absenceRate", 0.0);
            res.put("recordedDays", 0L);
            res.put("presentDays", 0L);
            return res;
        }

        List<Attendance> list = attendanceRepository.findByStudentId(student.getId());
        if (list == null) list = Collections.emptyList();

        List<Attendance> absences = list.stream().filter(a -> !a.isPresent()).toList();

        Set<LocalDate> allDates = new HashSet<>();
        Set<LocalDate> permDates = new HashSet<>();
        Set<LocalDate> unexcusedDates = new HashSet<>();

        for (Attendance a : absences) {
            LocalDate d = a.getDate();
            if (d != null) {
                allDates.add(d);
                if (a.isPermission()) {
                    permDates.add(d);
                } else {
                    unexcusedDates.add(d);
                }
            }
        }

        long totalAbsences = allDates.size();
        long permCount = permDates.size();
        long unexcusedCount = Math.max(0, totalAbsences - permCount);

        double permPercent = totalAbsences > 0 ? Math.round((permCount * 1000.0) / totalAbsences) / 10.0 : 0.0;
        double unexcusedPercent = totalAbsences > 0 ? Math.round((unexcusedCount * 1000.0) / totalAbsences) / 10.0 : 0.0;

        Long accountId = student.getAccountId();
        long recordedDays = 0;
        try {
            if (accountId != null) {
                recordedDays = attendanceRepository.findAll().stream()
                        .filter(a -> Objects.equals(a.getAccountId(), accountId))
                        .map(Attendance::getDate)
                        .filter(Objects::nonNull)
                        .distinct()
                        .count();
            }
        } catch (Exception ignored) {}

        if (recordedDays < totalAbsences) {
            recordedDays = Math.max(totalAbsences, 1);
        }
        long presentDays = Math.max(0, recordedDays - totalAbsences);
        double attendanceRate = recordedDays > 0 ? Math.round((presentDays * 1000.0) / recordedDays) / 10.0 : 100.0;
        double absenceRate = recordedDays > 0 ? Math.round((totalAbsences * 1000.0) / recordedDays) / 10.0 : 0.0;

        res.put("totalAbsences", totalAbsences);
        res.put("permissionCount", permCount);
        res.put("unexcusedCount", unexcusedCount);
        res.put("permissionPercent", permPercent);
        res.put("unexcusedPercent", unexcusedPercent);
        res.put("attendanceRate", attendanceRate);
        res.put("absenceRate", absenceRate);
        res.put("recordedDays", recordedDays);
        res.put("presentDays", presentDays);
        return res;
    }

    @GetMapping("/leave-requests")
    public ResponseEntity<?> getMyLeaveRequests(HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();

        List<LeaveRequest> list = leaveRequestRepository.findByStudentIdOrderByCreatedAtDesc(student.getId());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/leave-request")
    public ResponseEntity<?> submitLeaveRequest(@RequestBody LeaveRequestPayload payload, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();

        if (student.getId() != null) {
            student = studentRepository.findById(student.getId()).orElse(student);
            session.setAttribute("loggedInStudent", student);
        }

        LocalDate start;
        LocalDate end;
        try {
            start = (payload.getStartDate() != null && !payload.getStartDate().trim().isEmpty())
                    ? LocalDate.parse(payload.getStartDate().trim())
                    : LocalDate.now();
        } catch (Exception e) {
            start = LocalDate.now();
        }
        try {
            end = (payload.getEndDate() != null && !payload.getEndDate().trim().isEmpty())
                    ? LocalDate.parse(payload.getEndDate().trim())
                    : start;
        } catch (Exception e) {
            end = start;
        }
        if (end.isBefore(start)) {
            end = start;
        }
        if (end.isAfter(start.plusDays(30))) {
            end = start.plusDays(30);
        }

        String reason = payload.getReason() != null ? payload.getReason().trim() : "";
        if (reason.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "សូមបញ្ចូលមូលហេតុនៃការសុំច្បាប់!"));
        }

        Long stuAccId = student.getAccountId();

        LeaveRequest lr = new LeaveRequest();
        lr.setStudent(student);
        lr.setAccountId(stuAccId);
        lr.setClassName(student.getClassName());
        lr.setAcademicYear(student.getAcademicYear() != null && !student.getAcademicYear().trim().isEmpty()
                ? student.getAcademicYear().trim() : "២០២៦-២០២៧");
        lr.setStartDate(start);
        lr.setEndDate(end);
        lr.setLeaveType(payload.getLeaveType() != null && !payload.getLeaveType().trim().isEmpty()
                ? payload.getLeaveType().trim() : "ឈឺ");
        lr.setLeaveSession(payload.getLeaveSession() != null && !payload.getLeaveSession().trim().isEmpty()
                ? payload.getLeaveSession().trim() : "ពេញមួយថ្ងៃ");
        lr.setReason(reason);
        lr.setParentPhone(payload.getParentPhone() != null ? payload.getParentPhone().trim() : "");
        lr.setStatus("PENDING");
        lr.setCreatedAt(LocalDateTime.now());

        LeaveRequest saved = leaveRequestRepository.save(lr);
        syncAttendanceForLeave(student, start, end, stuAccId, true);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "បានបញ្ជូនពាក្យសុំច្បាប់ទៅលោកគ្រូ/អ្នកគ្រូដោយជោគជ័យ!",
                "leaveRequestId", saved.getId()
        ));
    }

    @DeleteMapping("/leave-request/{id}")
    public ResponseEntity<?> cancelLeaveRequest(@PathVariable Long id, HttpSession session) {
        Student student = (Student) session.getAttribute("loggedInStudent");
        if (student == null) return ResponseEntity.status(401).build();

        Optional<LeaveRequest> lrOpt = leaveRequestRepository.findById(id);
        if (lrOpt.isEmpty() || lrOpt.get().getStudent() == null || !lrOpt.get().getStudent().getId().equals(student.getId())) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "រកមិនឃើញសំណើសុំច្បាប់នេះទេ!"));
        }

        LeaveRequest lr = lrOpt.get();
        if (!lr.isPending()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "មិនអាចលុបសំណើដែលគ្រូបានពិនិត្យរួចហើយនោះទេ!"));
        }

        Long stuAccId = student.getAccountId();
        leaveRequestRepository.delete(lr);
        syncAttendanceForLeave(student, lr.getStartDate(), lr.getEndDate(), stuAccId, false);

        return ResponseEntity.ok(Map.of("success", true, "message", "បានបោះបង់សំណើសុំច្បាប់ដោយជោគជ័យ!"));
    }

    private void syncAttendanceForLeave(Student student, LocalDate start, LocalDate end, Long accountId, boolean markPermission) {
        if (student == null || student.getId() == null || start == null || end == null) return;
        try {
            List<Attendance> existing = attendanceRepository.findByStudentIdAndDateBetween(student.getId(), start, end);
            if (markPermission) {
                List<Attendance> toSave = new ArrayList<>();
                LocalDate d = start;
                int guard = 0;
                while (!d.isAfter(end) && guard < 35) {
                    final LocalDate curr = d;
                    Optional<Attendance> found = existing.stream().filter(a -> curr.equals(a.getDate())).findFirst();
                    if (found.isPresent()) {
                        Attendance att = found.get();
                        att.setPresent(false);
                        att.setAbsenceType("PERMISSION");
                        if (att.getAccountId() == null) att.setAccountId(accountId);
                        toSave.add(att);
                    } else {
                        Attendance att = new Attendance(student, curr, false, "PERMISSION");
                        att.setAccountId(accountId);
                        toSave.add(att);
                    }
                    d = d.plusDays(1);
                    guard++;
                }
                if (!toSave.isEmpty()) {
                    attendanceRepository.saveAll(toSave);
                }
            } else {
                for (Attendance att : existing) {
                    if (att.isPermission()) {
                        attendanceRepository.delete(att);
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    public static class SubmitPayload {
        private String month;
        private String subjectName;
        private double totalScore;

        public String getMonth() { return month; }
        public void setMonth(String month) { this.month = month; }
        public String getSubjectName() { return subjectName; }
        public void setSubjectName(String subjectName) { this.subjectName = subjectName; }
        public double getTotalScore() { return totalScore; }
        public void setTotalScore(double totalScore) { this.totalScore = totalScore; }

        private String studentWriting;
        private String studentWritingAttachmentsJson;
        private Double objectivePoints;
        private Double maxPossiblePoints;
        private Double writingMaxPoints;

        public String getStudentWriting() { return studentWriting; }
        public void setStudentWriting(String studentWriting) { this.studentWriting = studentWriting; }
        public String getStudentWritingAttachmentsJson() { return studentWritingAttachmentsJson; }
        public void setStudentWritingAttachmentsJson(String studentWritingAttachmentsJson) { this.studentWritingAttachmentsJson = studentWritingAttachmentsJson; }
        public Double getObjectivePoints() { return objectivePoints; }
        public void setObjectivePoints(Double objectivePoints) { this.objectivePoints = objectivePoints; }
        public Double getMaxPossiblePoints() { return maxPossiblePoints; }
        public void setMaxPossiblePoints(Double maxPossiblePoints) { this.maxPossiblePoints = maxPossiblePoints; }
        public Double getWritingMaxPoints() { return writingMaxPoints; }
        public void setWritingMaxPoints(Double writingMaxPoints) { this.writingMaxPoints = writingMaxPoints; }
    }

    public static class LeaveRequestPayload {
        private String startDate;
        private String endDate;
        private String leaveType;
        private String leaveSession;
        private String reason;
        private String parentPhone;

        public String getStartDate() { return startDate; }
        public void setStartDate(String startDate) { this.startDate = startDate; }
        public String getEndDate() { return endDate; }
        public void setEndDate(String endDate) { this.endDate = endDate; }
        public String getLeaveType() { return leaveType; }
        public void setLeaveType(String leaveType) { this.leaveType = leaveType; }
        public String getLeaveSession() { return leaveSession; }
        public void setLeaveSession(String leaveSession) { this.leaveSession = leaveSession; }
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
        public String getParentPhone() { return parentPhone; }
        public void setParentPhone(String parentPhone) { this.parentPhone = parentPhone; }
    }
}
