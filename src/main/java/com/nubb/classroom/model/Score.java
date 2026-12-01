package com.nubb.classroom.model;

import jakarta.persistence.*;

@Entity
public class Score {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

        private Long accountId;
private Long studentId;
    
    @Column(name = "score_month")
    private String month;
    private String className;

    private String subjectName;
    private double monthlyScore;
    private double attendanceScore;
    private double assignmentScore;
    
    private double total;
    @Column(name = "academic_year", length = 50)
    private String academicYear;


    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getMonth() { return month; }
    public void setMonth(String month) { this.month = month; }

    public String getClassName() { return className; }
    public void setClassName(String className) { this.className = className; }

    public String getSubjectName() { return subjectName; }
    public void setSubjectName(String subjectName) { this.subjectName = subjectName; }

    public double getMonthlyScore() { return monthlyScore; }
    public void setMonthlyScore(double monthlyScore) { this.monthlyScore = monthlyScore; }

    public double getAttendanceScore() { return attendanceScore; }
    public void setAttendanceScore(double attendanceScore) { this.attendanceScore = attendanceScore; }

    public double getAssignmentScore() { return assignmentScore; }
    public void setAssignmentScore(double assignmentScore) { this.assignmentScore = assignmentScore; }

    

    public double getTotal() { return total; }
    public void setTotal(double total) { this.total = total; }
    public Long getAccountId() { return accountId; }
    public void setAccountId(Long accountId) { this.accountId = accountId; }


    public String getAcademicYear() { return academicYear; }
    public void setAcademicYear(String academicYear) { this.academicYear = academicYear; }

    @Column(columnDefinition = "TEXT")
    private String studentWriting;

    private Double writingScore;

    @Column(name = "writing_ai_feedback", columnDefinition = "TEXT")
    private String writingAiFeedback;

    @Column(name = "writing_ai_engine", length = 60)
    private String writingAiEngine;

    @Column(name = "student_writing_attachments_json", columnDefinition = "TEXT")
    private String studentWritingAttachmentsJson;

    @Column(name = "writing_ai_transcript", columnDefinition = "TEXT")
    private String writingAiTranscript;

    public String getStudentWriting() { return studentWriting; }
    public void setStudentWriting(String studentWriting) { this.studentWriting = studentWriting; }

    public Double getWritingScore() { return writingScore; }
    public void setWritingScore(Double writingScore) { this.writingScore = writingScore; }

    public String getWritingAiFeedback() { return writingAiFeedback; }
    public void setWritingAiFeedback(String writingAiFeedback) { this.writingAiFeedback = writingAiFeedback; }

    public String getWritingAiEngine() { return writingAiEngine; }
    public void setWritingAiEngine(String writingAiEngine) { this.writingAiEngine = writingAiEngine; }

    public String getStudentWritingAttachmentsJson() { return studentWritingAttachmentsJson; }
    public void setStudentWritingAttachmentsJson(String studentWritingAttachmentsJson) { this.studentWritingAttachmentsJson = studentWritingAttachmentsJson; }

    public String getWritingAiTranscript() { return writingAiTranscript; }
    public void setWritingAiTranscript(String writingAiTranscript) { this.writingAiTranscript = writingAiTranscript; }

    @Column(name = "exam_submitted")
    private Boolean examSubmitted = false;

    @Column(name = "retake_allowed")
    private Boolean retakeAllowed = false;

    public Boolean getExamSubmitted() { return examSubmitted; }
    public void setExamSubmitted(Boolean examSubmitted) { this.examSubmitted = examSubmitted; }

    public Boolean getRetakeAllowed() { return retakeAllowed; }
    public void setRetakeAllowed(Boolean retakeAllowed) { this.retakeAllowed = retakeAllowed; }
}