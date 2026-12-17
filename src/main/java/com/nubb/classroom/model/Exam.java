package com.nubb.classroom.model;

import jakarta.persistence.*;

@Entity
public class Exam {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

        private Long accountId;
    @Column(name = "exam_month")
    private String month;
    @Column(length = 1000)
    private String className;
    private String subjectName;

    @Column(length = 2000)
    private String openClasses; // Comma-separated list of classes currently open for taking exam

    private Integer durationMinutes; // Nullable custom exam duration in minutes (safe for existing exams)

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getMonth() {
        return month;
    }

    public void setMonth(String month) {
        this.month = month;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public String getSubjectName() {
        return subjectName;
    }

    public void setSubjectName(String subjectName) {
        this.subjectName = subjectName;
    }

    public Long getAccountId() { return accountId; }
    public void setAccountId(Long accountId) { this.accountId = accountId; }

    @Column(columnDefinition = "TEXT")
    private String readingPassage;

    @Column(columnDefinition = "TEXT")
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
    @Column(columnDefinition = "TEXT")
    private String writingPrompt;
    private Integer writingMaxPoints;

    @Column(columnDefinition = "TEXT")
    private String examImagesJson;

    public String getExamImagesJson() { return examImagesJson; }
    public void setExamImagesJson(String examImagesJson) { this.examImagesJson = examImagesJson; }

    public String getSection4Title() { return section4Title; }
    public void setSection4Title(String section4Title) { this.section4Title = section4Title; }

    public String getSection4Instruction() { return section4Instruction; }
    public void setSection4Instruction(String section4Instruction) { this.section4Instruction = section4Instruction; }

    public String getWritingPrompt() { return writingPrompt; }
    public void setWritingPrompt(String writingPrompt) { this.writingPrompt = writingPrompt; }

    public Integer getWritingMaxPoints() { return writingMaxPoints; }
    public void setWritingMaxPoints(Integer writingMaxPoints) { this.writingMaxPoints = writingMaxPoints; }

    public String getOpenClasses() { return openClasses; }
    public void setOpenClasses(String openClasses) { this.openClasses = openClasses; }

    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }

    public boolean isOpenForClass(String targetClass) {
        if (targetClass == null || targetClass.trim().isEmpty()) return false;
        if (this.openClasses == null || this.openClasses.trim().isEmpty()) return false;
        String[] parts = this.openClasses.split("[,;]+");
        for (String p : parts) {
            if (com.nubb.classroom.controller.LessonController.isClassMatching(p.trim(), targetClass.trim())) {
                return true;
            }
        }
        return false;
    }
}
