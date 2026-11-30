package com.nubb.classroom.controller;

import com.nubb.classroom.model.Score;
import com.nubb.classroom.model.ScoreRule;
import com.nubb.classroom.model.Student;
import com.nubb.classroom.repository.ScoreRepository;
import com.nubb.classroom.repository.ScoreRuleRepository;
import com.nubb.classroom.repository.StudentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/scores")
public class ScoreApiController {

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @jakarta.annotation.PostConstruct
    public void fixDbSchema() {
        String[] cols = {"listening", "speaking", "reading", "writing", "dictation", "grammar", "vocabulary"};
        for (String col : cols) {
            try {
                jdbcTemplate.execute("ALTER TABLE score ALTER COLUMN " + col + " DROP NOT NULL");
            } catch (Exception e) {
                // Ignore if column doesn't exist
            }
        }
    }
    @org.springframework.beans.factory.annotation.Autowired
    private jakarta.servlet.http.HttpSession session;

    @Autowired
    private ScoreRepository scoreRepository;
    
    @Autowired
    private ScoreRuleRepository scoreRuleRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private com.nubb.classroom.repository.ClassroomRepository classroomRepository;

    @GetMapping("/get")
    public ResponseEntity<List<Score>> getScores(@RequestParam String month, @RequestParam String className, @RequestParam String subjectName) {
        String academicYear = (String) session.getAttribute("CURRENT_ACADEMIC_YEAR");
        if (academicYear == null || academicYear.trim().isEmpty()) {
            academicYear = "២០២៦-២០២៧";
        }
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) {
            return ResponseEntity.status(401).build();
        }
        if (className == null || className.isEmpty() || "ថ្នាក់រៀនទាំងអស់".equals(className)) {
            return ResponseEntity.ok(scoreRepository.findByMonthAndSubjectNameAndAccountIdAndAcademicYear(
                month, subjectName, accountId, academicYear));
        }
        return ResponseEntity.ok(scoreRepository.findByMonthAndClassNameAndSubjectNameAndAccountIdAndAcademicYear(
            month, className, subjectName, accountId, academicYear));
    }

    @PostMapping("/save")
    public ResponseEntity<?> saveScores(@RequestBody SavePayload payload) {
        String academicYear = (String) session.getAttribute("CURRENT_ACADEMIC_YEAR");
        if (academicYear == null || academicYear.trim().isEmpty()) {
            academicYear = "២០២៦-២០២៧";
        }
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) { return ResponseEntity.status(401).build(); }
        for (Score s : payload.getScores()) {
            Optional<Student> ownerCheck = (s.getStudentId() != null) ? studentRepository.findById(s.getStudentId()) : Optional.empty();
            if (ownerCheck.isPresent() && ownerCheck.get().getAccountId() != null && !java.util.Objects.equals(ownerCheck.get().getAccountId(), accountId)) {
                continue;
            }
            String actualClassName = payload.getClassName();
            if (actualClassName == null || actualClassName.isEmpty() || "ថ្នាក់រៀនទាំងអស់".equals(actualClassName)) {
                if (s.getClassName() != null && !s.getClassName().isEmpty() && !"ថ្នាក់រៀនទាំងអស់".equals(s.getClassName())) {
                    actualClassName = s.getClassName();
                } else if (ownerCheck.isPresent() && ownerCheck.get().getClassName() != null) {
                    actualClassName = ownerCheck.get().getClassName();
                }
            }

            List<Score> existingScores = scoreRepository.findByStudentIdAndMonthAndSubjectNameAndAccountIdAndAcademicYear(
                    s.getStudentId(), payload.getMonth(), payload.getSubjectName(), accountId, academicYear);
            
            double maxTotal = computeDefaultMaxScore(actualClassName, payload.getSubjectName(), accountId);
            Optional<ScoreRule> ruleOpt = scoreRuleRepository.findByAccountIdAndClassNameAndSubjectName(accountId, actualClassName, payload.getSubjectName());
            if (ruleOpt.isPresent()) {
                ScoreRule r = ruleOpt.get();
                double ruleTotal = r.getMaxMonthlyScore() + r.getMaxAttendanceScore() + r.getMaxAssignmentScore();
                if (ruleTotal > 0) maxTotal = ruleTotal;
            }

            double m = s.getMonthlyScore();
            double att = s.getAttendanceScore();
            double asg = s.getAssignmentScore();
            double tot = m + att + asg;

            if (tot > maxTotal) {
                if (m > maxTotal) {
                    m = Math.round((m / 100.0) * maxTotal * 100.0) / 100.0;
                    tot = Math.min(maxTotal, m + att + asg);
                } else {
                    tot = maxTotal;
                }
            } else if (m > maxTotal) {
                m = Math.round((m / 100.0) * maxTotal * 100.0) / 100.0;
                tot = Math.min(maxTotal, m + att + asg);
            }

            Score score = (!existingScores.isEmpty()) ? existingScores.get(0) : new Score();
            score.setStudentId(s.getStudentId());
            score.setMonth(payload.getMonth());
            score.setClassName(actualClassName);
            score.setSubjectName(payload.getSubjectName());
            score.setMonthlyScore(m);
            score.setAttendanceScore(att);
            score.setAssignmentScore(asg);
            score.setAcademicYear(academicYear);
            score.setTotal(tot);
            
            score.setAccountId(accountId); 
            scoreRepository.save(score);
        }
        return ResponseEntity.ok(Map.of("success", true));
    }
    
    @GetMapping("/rules")
    public ResponseEntity<ScoreRule> getScoreRule(@RequestParam String className, @RequestParam String subjectName) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) {
            return ResponseEntity.status(401).build();
        }
        Optional<ScoreRule> rule = scoreRuleRepository.findByAccountIdAndClassNameAndSubjectName(accountId, className, subjectName);
        if (rule.isPresent()) {
            return ResponseEntity.ok(rule.get());
        }
        
        // If Science or Social track, default to track rules first!
        double defaultMax = computeDefaultMaxScore(className, subjectName, accountId);
        if (defaultMax != 100.0) {
            ScoreRule trackRule = new ScoreRule();
            trackRule.setAccountId(accountId);
            trackRule.setClassName(className);
            trackRule.setSubjectName(subjectName);
            trackRule.setMaxMonthlyScore(defaultMax);
            trackRule.setMaxAttendanceScore(0);
            trackRule.setMaxAssignmentScore(0);
            return ResponseEntity.ok(trackRule);
        }

        String khmerAllClassrooms = "ថ្នាក់រៀនទាំងអស់";
        if (!khmerAllClassrooms.equals(className)) {
            Optional<ScoreRule> globalRule = scoreRuleRepository.findByAccountIdAndClassNameAndSubjectName(accountId, khmerAllClassrooms, subjectName);
            if (globalRule.isPresent()) {
                return ResponseEntity.ok(globalRule.get());
            }
        }

        ScoreRule defaultRule = new ScoreRule();
        defaultRule.setAccountId(accountId);
        defaultRule.setClassName(className);
        defaultRule.setSubjectName(subjectName);
        defaultRule.setMaxMonthlyScore(defaultMax);
        defaultRule.setMaxAttendanceScore(0);
        defaultRule.setMaxAssignmentScore(0);
        return ResponseEntity.ok(defaultRule);
    }
    
        private double computeDefaultMaxScore(String className, String subjectName, Long accountId) {
        String sub = (subjectName != null) ? subjectName.trim() : "";
        if (com.nubb.classroom.WebController.isSameSubject("ភាសាអង់គ្លេស", sub) || com.nubb.classroom.WebController.isSameSubject("ភាសាបារាំង", sub)) {
            return 50.0;
        }

        if (className == null || className.trim().isEmpty() || "ថ្នាក់រៀនទាំងអស់".equals(className)) {
            return 100.0;
        }
        String academicYear = (String) session.getAttribute("CURRENT_ACADEMIC_YEAR");
        if (academicYear == null || academicYear.trim().isEmpty()) {
            academicYear = "២០២៦-២០២៧";
        }

        String track = "ទូទៅ";
        List<com.nubb.classroom.model.Classroom> found = classroomRepository.findByClassNameAndAccountIdAndAcademicYear(className, accountId, academicYear);
        if (found != null && !found.isEmpty()) {
            track = found.get(0).getTrack();
        } else {
            com.nubb.classroom.model.Classroom dummy = new com.nubb.classroom.model.Classroom();
            dummy.setClassName(className);
            track = dummy.getTrack();
        }

        if ("វិទ្យាសាស្ត្រ".equals(track)) {
            if ("គណិតវិទ្យា".equals(sub)) {
                return 125.0;
            } else if ("រូបវិទ្យា".equals(sub) || "គីមីវិទ្យា".equals(sub) || "ជីវវិទ្យា".equals(sub) || "ជីវៈវិទ្យា".equals(sub) || "ភាសាខ្មែរ".equals(sub)) {
                return 75.0;
            } else if ("ភាសាអង់គ្លេស".equals(sub) || "ភាសាបារាំង".equals(sub) || "ប្រវត្តិវិទ្យា".equals(sub)) {
                return 50.0;
            }
            return 100.0;
        } else if ("វិទ្យាសាស្ត្រសង្គម".equals(track)) {
            if ("ភាសាខ្មែរ".equals(sub) || "អក្សរសិល្ប៍".equals(sub)) {
                return 125.0;
            } else if ("គណិតវិទ្យា".equals(sub) || "ប្រវត្តិវិទ្យា".equals(sub) || "ភូមិវិទ្យា".equals(sub) || 
                       "សីលធម៌".equals(sub) || "សីលធម៌-ពលរដ្ឋ".equals(sub) || "ពលរដ្ឋវិទ្យា".equals(sub) || 
                       "ផែនដីវិទ្យា".equals(sub) || "ផែនដី".equals(sub)) {
                return 75.0;
            } else if ("ភាសាអង់គ្លេស".equals(sub) || "ភាសាបារាំង".equals(sub)) {
                return 50.0;
            }
            return 100.0;
        }

        return 100.0;
    }

    @PostMapping("/rules")
    public ResponseEntity<?> saveScoreRule(@RequestBody ScoreRule payload) {
        Long accountId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accountId == null) { return ResponseEntity.status(401).build(); }
        Optional<ScoreRule> existingOpt = scoreRuleRepository.findByAccountIdAndClassNameAndSubjectName(accountId, payload.getClassName(), payload.getSubjectName());
        
        ScoreRule rule = existingOpt.orElse(new ScoreRule());
        rule.setAccountId(accountId);
        rule.setClassName(payload.getClassName());
        rule.setSubjectName(payload.getSubjectName());
        rule.setMaxMonthlyScore(payload.getMaxMonthlyScore());
        rule.setMaxAttendanceScore(payload.getMaxAttendanceScore());
        rule.setMaxAssignmentScore(payload.getMaxAssignmentScore());
        
        scoreRuleRepository.save(rule);
        
        return ResponseEntity.ok(Map.of("success", true));
    }

    public static class SavePayload {
        private String month;
        private String className;
        private String subjectName;
        private List<Score> scores;

        public String getMonth() { return month; }
        public void setMonth(String month) { this.month = month; }
        public String getClassName() { return className; }
        public void setClassName(String className) { this.className = className; }
        public String getSubjectName() { return subjectName; }
        public void setSubjectName(String subjectName) { this.subjectName = subjectName; }

        public List<Score> getScores() { return scores; }
        public void setScores(List<Score> scores) { this.scores = scores; }
    }
}
