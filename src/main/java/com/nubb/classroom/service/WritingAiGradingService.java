package com.nubb.classroom.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nubb.classroom.model.Exam;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hybrid Dual-Engine AI Writing Grader for Section IV (Writing / Essay / Solutions).
 *
 * Engine 1 (Optional Cloud LLM): Uses Google Gemini API automatically when GEMINI_API_KEY
 * is configured as an environment variable (e.g., on Render).
 *
 * Engine 2 (Built-in CMS Smart Rubric AI): Always-on, zero-cost, fast (<5ms) deterministic
 * linguistic & rubric evaluator with anti-gibberish, anti-spam, and prompt-copy protection.
 * Works seamlessly offline and online for both English and Khmer writing tasks.
 */
@Service
public class WritingAiGradingService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .build();

    private static final Set<String> EN_STOPWORDS = Set.of(
            "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by", "from",
            "is", "are", "was", "were", "be", "been", "being", "am", "have", "has", "had", "do", "does", "did",
            "will", "would", "can", "could", "should", "must", "may", "might", "that", "this", "these", "those",
            "it", "its", "they", "them", "their", "we", "us", "our", "you", "your", "he", "him", "his", "she", "her",
            "my", "me", "i", "as", "not", "no", "so", "if", "than", "then", "there", "here", "what", "which", "who",
            "when", "where", "why", "how", "about", "into", "very", "just", "more", "most", "some", "any", "all",
            "write", "paragraph", "essay", "least", "around", "words", "word", "describe", "include", "such", "use"
    );

    private static final Set<String> EN_CONNECTORS = Set.of(
            "first", "firstly", "second", "secondly", "third", "thirdly", "next", "then", "after", "finally",
            "lastly", "also", "moreover", "furthermore", "besides", "however", "although", "though", "because",
            "since", "therefore", "thus", "consequently", "example", "instance", "addition", "conclusion",
            "overall", "summary", "whenever", "while", "before", "when", "if", "so", "but"
    );

    private static final List<String> KH_CONNECTORS = List.of(
            "ដំបូង", "ទី១", "ទី២", "ទី៣", "បន្ទាប់មក", "ម្យ៉ាងទៀត", "លើសពីនេះ", "ពីព្រោះ", "ដោយសារ",
            "ទោះបីជា", "ប៉ុន្តែ", "ដូច្នេះ", "ជាលទ្ធផល", "ឧទាហរណ៍", "ចុងក្រោយ", "សរុបមក", "ជារួម"
    );

    // Rich MoEYS Grade 10-12 topic keyword families for strong semantic relevance matching
    private static final Map<String, List<String>> TOPIC_FAMILIES = buildTopicFamilies();

    private static Map<String, List<String>> buildTopicFamilies() {
        Map<String, List<String>> m = new LinkedHashMap<>();
        m.put("house", List.of("house", "home", "bedroom", "bedrooms", "living", "kitchen", "bathroom", "garden", "window", "family", "cozy", "comfortable", "clean", "yard", "floor", "wall", "roof", "blue", "small", "big", "happy", "peaceful"));
        m.put("room", List.of("room", "bedroom", "bed", "desk", "chair", "table", "bookshelf", "lamp", "window", "wardrobe", "mirror", "fan", "poster", "computer", "books", "clean", "tidy", "wall", "next", "near", "under", "on"));
        m.put("routine", List.of("routine", "morning", "wake", "get", "brush", "teeth", "shower", "breakfast", "school", "uniform", "bicycle", "study", "class", "classes", "lunch", "afternoon", "homework", "dinner", "evening", "watch", "sleep", "bed", "usually", "always", "often", "every", "clock"));
        m.put("family", List.of("family", "mother", "father", "mom", "dad", "sister", "brother", "grandmother", "grandfather", "uncle", "aunt", "parents", "kind", "caring", "hardworking", "helpful", "love", "respect", "support", "cook", "work", "advice", "like", "most"));
        m.put("country", List.of("country", "cambodia", "khmer", "phnom", "penh", "angkor", "wat", "temple", "temples", "culture", "tradition", "festival", "water", "new", "year", "food", "amok", "rice", "people", "friendly", "beautiful", "tourist", "southeast", "asia", "proud", "capital", "nature"));
        m.put("favorite", List.of("favorite", "favourite", "thing", "things", "object", "item", "bicycle", "bike", "book", "guitar", "phone", "watch", "bag", "shoes", "clothes", "music", "love", "enjoy", "useful", "special", "gift", "color", "wooden", "small", "new", "beautiful"));
        m.put("climate", List.of("climate", "change", "global", "warming", "earth", "planet", "environment", "tree", "trees", "plant", "rainforest", "forest", "forests", "oxygen", "carbon", "plastic", "recycle", "reuse", "reduce", "waste", "trash", "electricity", "energy", "water", "pollution", "bicycle", "public", "transport", "protect", "save", "clean", "green", "future"));
        m.put("traffic", List.of("traffic", "accident", "accidents", "road", "roads", "safety", "law", "laws", "helmet", "helmets", "motorbike", "motorcycle", "car", "driver", "drivers", "drive", "driving", "speed", "fast", "slow", "light", "lights", "alcohol", "drink", "drunk", "phone", "mobile", "careful", "carefully", "police", "cambodia", "protect", "lives", "reduce", "obey", "respect"));
        m.put("sport", List.of("sport", "sports", "football", "soccer", "volleyball", "swimming", "jogging", "running", "hiking", "exercise", "healthy", "strong", "active", "team", "friends", "weekend", "leisure", "hobby", "relax", "fun", "play"));
        return m;
    }

    public static class GradeResult {
        private double score;
        private double maxPoints;
        private int wordCount;
        private int targetWords;
        private double contentScore;
        private double contentMax;
        private double lengthScore;
        private double lengthMax;
        private double grammarScore;
        private double grammarMax;
        private double vocabularyScore;
        private double vocabularyMax;
        private String gradeLabel;
        private String engine;
        private String feedbackKhmer;
        private String transcript;
        private boolean pendingManualReview;
        private int attachmentCount;

        public double getScore() { return score; }
        public void setScore(double score) { this.score = score; }
        public double getMaxPoints() { return maxPoints; }
        public void setMaxPoints(double maxPoints) { this.maxPoints = maxPoints; }
        public int getWordCount() { return wordCount; }
        public void setWordCount(int wordCount) { this.wordCount = wordCount; }
        public int getTargetWords() { return targetWords; }
        public void setTargetWords(int targetWords) { this.targetWords = targetWords; }
        public double getContentScore() { return contentScore; }
        public void setContentScore(double contentScore) { this.contentScore = contentScore; }
        public double getContentMax() { return contentMax; }
        public void setContentMax(double contentMax) { this.contentMax = contentMax; }
        public double getLengthScore() { return lengthScore; }
        public void setLengthScore(double lengthScore) { this.lengthScore = lengthScore; }
        public double getLengthMax() { return lengthMax; }
        public void setLengthMax(double lengthMax) { this.lengthMax = lengthMax; }
        public double getGrammarScore() { return grammarScore; }
        public void setGrammarScore(double grammarScore) { this.grammarScore = grammarScore; }
        public double getGrammarMax() { return grammarMax; }
        public void setGrammarMax(double grammarMax) { this.grammarMax = grammarMax; }
        public double getVocabularyScore() { return vocabularyScore; }
        public void setVocabularyScore(double vocabularyScore) { this.vocabularyScore = vocabularyScore; }
        public double getVocabularyMax() { return vocabularyMax; }
        public void setVocabularyMax(double vocabularyMax) { this.vocabularyMax = vocabularyMax; }
        public String getGradeLabel() { return gradeLabel; }
        public void setGradeLabel(String gradeLabel) { this.gradeLabel = gradeLabel; }
        public String getEngine() { return engine; }
        public void setEngine(String engine) { this.engine = engine; }
        public String getFeedbackKhmer() { return feedbackKhmer; }
        public void setFeedbackKhmer(String feedbackKhmer) { this.feedbackKhmer = feedbackKhmer; }
        public String getTranscript() { return transcript; }
        public void setTranscript(String transcript) { this.transcript = transcript; }
        public boolean isPendingManualReview() { return pendingManualReview; }
        public void setPendingManualReview(boolean pendingManualReview) { this.pendingManualReview = pendingManualReview; }
        public int getAttachmentCount() { return attachmentCount; }
        public void setAttachmentCount(int attachmentCount) { this.attachmentCount = attachmentCount; }

        public Map<String, Object> toMap() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("score", score);
            m.put("maxPoints", maxPoints);
            m.put("wordCount", wordCount);
            m.put("targetWords", targetWords);
            m.put("gradeLabel", gradeLabel);
            m.put("engine", engine);
            m.put("feedbackKhmer", feedbackKhmer);
            m.put("transcript", transcript);
            m.put("pendingManualReview", pendingManualReview);
            m.put("attachmentCount", attachmentCount);
            Map<String, Object> bd = new LinkedHashMap<>();
            bd.put("content", contentScore);
            bd.put("contentMax", contentMax);
            bd.put("length", lengthScore);
            bd.put("lengthMax", lengthMax);
            bd.put("grammar", grammarScore);
            bd.put("grammarMax", grammarMax);
            bd.put("vocabulary", vocabularyScore);
            bd.put("vocabularyMax", vocabularyMax);
            m.put("breakdown", bd);
            return m;
        }
    }

    public static class AttachmentItem {
        public final String name;
        public final String mimeType;
        public final String base64Data;
        public final String dataUrl;

        public AttachmentItem(String name, String mimeType, String base64Data, String dataUrl) {
            this.name = name;
            this.mimeType = mimeType;
            this.base64Data = base64Data;
            this.dataUrl = dataUrl;
        }
    }

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"
    );
    private static final int MAX_ATTACHMENTS = 3;
    private static final int MAX_BASE64_CHARS_PER_FILE = 4_500_000; // ~3.2 MB binary

    public boolean isVisionAiConfigured() {
        String key = System.getenv("GEMINI_API_KEY");
        return key != null && !key.trim().isEmpty();
    }

    public List<AttachmentItem> parseAttachments(String attachmentsJson) {
        List<AttachmentItem> items = new ArrayList<>();
        if (attachmentsJson == null || attachmentsJson.trim().isEmpty()) {
            return items;
        }
        try {
            JsonNode arr = objectMapper.readTree(attachmentsJson);
            if (!arr.isArray()) return items;
            for (JsonNode n : arr) {
                if (items.size() >= MAX_ATTACHMENTS) break;
                String dataUrl = n.path("dataUrl").asText("").trim();
                if (dataUrl.isEmpty()) continue;
                String mime = n.path("mimeType").asText("").trim().toLowerCase();
                String b64 = dataUrl;
                if (dataUrl.startsWith("data:") && dataUrl.contains(";base64,")) {
                    int commaIdx = dataUrl.indexOf(";base64,");
                    String headerMime = dataUrl.substring(5, commaIdx).trim().toLowerCase();
                    if (!headerMime.isEmpty()) mime = headerMime;
                    b64 = dataUrl.substring(commaIdx + 8).replaceAll("\\s+", "");
                } else {
                    b64 = dataUrl.replaceAll("\\s+", "");
                }
                if ("image/jpg".equals(mime)) mime = "image/jpeg";
                if (!ALLOWED_MIME_TYPES.contains(mime)) continue;
                if (b64.isEmpty() || b64.length() > MAX_BASE64_CHARS_PER_FILE) continue;
                String name = n.path("name").asText("paper_" + (items.size() + 1)).trim();
                if (name.length() > 120) name = name.substring(0, 120);
                String normalizedDataUrl = "data:" + mime + ";base64," + b64;
                items.add(new AttachmentItem(name, mime, b64, normalizedDataUrl));
            }
        } catch (Exception ignored) {}
        return items;
    }

    public String sanitizeAttachmentsJson(String rawJson) {
        List<AttachmentItem> items = parseAttachments(rawJson);
        if (items.isEmpty()) return null;
        try {
            List<Map<String, String>> out = new ArrayList<>();
            for (AttachmentItem it : items) {
                Map<String, String> m = new LinkedHashMap<>();
                m.put("name", it.name);
                m.put("mimeType", it.mimeType);
                m.put("dataUrl", it.dataUrl);
                out.add(m);
            }
            return objectMapper.writeValueAsString(out);
        } catch (Exception e) {
            return null;
        }
    }

    public int countAttachments(String attachmentsJson) {
        return parseAttachments(attachmentsJson).size();
    }

    public GradeResult grade(Exam exam, String studentWriting) {
        return grade(exam, studentWriting, null);
    }

    public GradeResult grade(Exam exam, String studentWriting, String attachmentsJson) {
        double maxPts = (exam != null && exam.getWritingMaxPoints() != null && exam.getWritingMaxPoints() > 0)
                ? exam.getWritingMaxPoints().doubleValue()
                : 15.0;
        String subject = (exam != null && exam.getSubjectName() != null) ? exam.getSubjectName() : "ភាសាអង់គ្លេស";
        String prompt = (exam != null && exam.getWritingPrompt() != null) ? exam.getWritingPrompt() : "";
        String instruction = (exam != null && exam.getSection4Instruction() != null) ? exam.getSection4Instruction() : "";
        return grade(subject, prompt, instruction, maxPts, studentWriting, attachmentsJson);
    }

    public GradeResult grade(String subjectName, String writingPrompt, String section4Instruction, double maxPoints, String studentWriting) {
        return grade(subjectName, writingPrompt, section4Instruction, maxPoints, studentWriting, null);
    }

    public GradeResult grade(String subjectName, String writingPrompt, String section4Instruction, double maxPoints, String studentWriting, String attachmentsJson) {
        double safeMax = Math.max(1.0, maxPoints);
        String cleanText = studentWriting != null ? studentWriting.trim() : "";
        List<AttachmentItem> attachments = parseAttachments(attachmentsJson);
        boolean hasAttachments = !attachments.isEmpty();

        boolean isKhmerSubject = isKhmerText(cleanText) || (subjectName != null && !subjectName.contains("អង់គ្លេស") && !subjectName.toLowerCase().contains("english"));
        int targetWords = extractTargetWords(writingPrompt + " " + section4Instruction, isKhmerSubject);

        double contentMax = round1(safeMax * 0.30);
        double lengthMax = round1(safeMax * 0.25);
        double grammarMax = round1(safeMax * 0.25);
        double vocabMax = round1(safeMax - contentMax - lengthMax - grammarMax);

        // 0. Empty / Not written AND no paper attachment uploaded
        int wordCount = countWordsSmart(cleanText);
        if (!hasAttachments && (cleanText.isEmpty() || wordCount < 4)) {
            GradeResult empty = new GradeResult();
            empty.setScore(0.0);
            empty.setMaxPoints(safeMax);
            empty.setWordCount(wordCount);
            empty.setTargetWords(targetWords);
            empty.setContentScore(0.0); empty.setContentMax(contentMax);
            empty.setLengthScore(0.0); empty.setLengthMax(lengthMax);
            empty.setGrammarScore(0.0); empty.setGrammarMax(grammarMax);
            empty.setVocabularyScore(0.0); empty.setVocabularyMax(vocabMax);
            empty.setGradeLabel("មិនទាន់សរសេរ");
            empty.setEngine("CMS Smart AI");
            empty.setFeedbackKhmer("សិស្សមិនទាន់បានសរសេរអត្ថបទ ឬផ្ញើរូបក្រដាសចម្លើយទេ — ពិន្ទុផ្នែកសំណេរ 0 / " + fmt(safeMax) + " ពិន្ទុ។");
            return empty;
        }

        // 1. Try Cloud Gemini AI (supports BOTH text AND multimodal handwritten paper photos/PDFs!) if GEMINI_API_KEY is configured
        String geminiKey = System.getenv("GEMINI_API_KEY");
        if (geminiKey != null && !geminiKey.trim().isEmpty()) {
            try {
                GradeResult llmResult = gradeWithGeminiApi(geminiKey.trim(), subjectName, writingPrompt, section4Instruction, safeMax, targetWords, wordCount, cleanText, attachments, contentMax, lengthMax, grammarMax, vocabMax);
                if (llmResult != null) {
                    llmResult.setAttachmentCount(attachments.size());
                    return llmResult;
                }
            } catch (Exception e) {
                System.err.println(">>> [WritingAiGradingService] Gemini API fallback: " + e.getMessage());
            }
        }

        // 2. If student uploaded handwritten paper photo(s)/PDF(s) WITHOUT Gemini Vision key configured:
        if (hasAttachments && wordCount < 4) {
            GradeResult paperPending = new GradeResult();
            paperPending.setScore(0.0);
            paperPending.setMaxPoints(safeMax);
            paperPending.setWordCount(0);
            paperPending.setTargetWords(targetWords);
            paperPending.setContentScore(0.0); paperPending.setContentMax(contentMax);
            paperPending.setLengthScore(0.0); paperPending.setLengthMax(lengthMax);
            paperPending.setGrammarScore(0.0); paperPending.setGrammarMax(grammarMax);
            paperPending.setVocabularyScore(0.0); paperPending.setVocabularyMax(vocabMax);
            paperPending.setGradeLabel("បានផ្ញើក្រដាស (" + attachments.size() + " ឯកសារ)");
            paperPending.setEngine("Paper Upload");
            paperPending.setPendingManualReview(true);
            paperPending.setAttachmentCount(attachments.size());
            paperPending.setFeedbackKhmer("📸 ប្រព័ន្ធបានរក្សាទុករូបក្រដាស/ឯកសារចម្លើយរបស់សិស្សចំនួន " + attachments.size()
                    + " សន្លឹកដោយសុវត្ថិភាពរួចរាល់! ដើម្បីឱ្យ AI អានអក្សរសរសេរដៃលើក្រដាស និងដាក់ពិន្ទុស្វ័យប្រវត្តិ សូមភ្ជាប់ GEMINI_API_KEY លើ Render (ឬលោកគ្រូអាចបើកមើលរូបក្រដាស និងដាក់ពិន្ទុផ្ទាល់ក្នុង «🤖 អានសំណេរ & AI»)។");
            return paperPending;
        }

        // 3. Built-in CMS Smart Rubric AI (always-on deterministic grader for typed text)
        GradeResult smartRes = gradeWithSmartRubric(subjectName, writingPrompt, section4Instruction, safeMax, targetWords, wordCount, cleanText, contentMax, lengthMax, grammarMax, vocabMax);
        smartRes.setAttachmentCount(attachments.size());
        if (hasAttachments) {
            smartRes.setFeedbackKhmer(smartRes.getFeedbackKhmer()
                    + " (📸 រូបក្រដាស/ឯកសារចំនួន " + attachments.size() + " សន្លឹកក៏ត្រូវបានរក្សាទុកក្នុងប្រព័ន្ធជូនលោកគ្រូពិនិត្យផងដែរ។)");
        }
        return smartRes;
    }

    private GradeResult gradeWithGeminiApi(
            String apiKey, String subjectName, String prompt, String instruction,
            double maxPoints, int targetWords, int wordCount, String studentWriting,
            List<AttachmentItem> attachments,
            double contentMax, double lengthMax, double grammarMax, double vocabMax) throws Exception {

        String model = System.getenv("GEMINI_MODEL");
        if (model == null || model.trim().isEmpty()) {
            model = "gemini-2.0-flash";
        }
        String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + model.trim() + ":generateContent?key=" + apiKey;

        boolean hasAttachments = attachments != null && !attachments.isEmpty();
        StringBuilder promptBuilder = new StringBuilder();
        promptBuilder.append("You are a fair, accurate Cambodian high-school MoEYS teacher grading Section IV (Writing / Essay / Problem Solving / Handwritten Paper Solution). ");
        promptBuilder.append("Subject: ").append(subjectName).append(". ");
        promptBuilder.append("Task Prompt: ").append(prompt.isEmpty() ? instruction : prompt).append(". ");
        promptBuilder.append("Maximum Points: ").append(fmt(maxPoints))
                .append(" (Content/Accuracy ").append(fmt(contentMax))
                .append(", Completeness/Length ").append(fmt(lengthMax))
                .append(", Grammar/Steps/Method ").append(fmt(grammarMax))
                .append(", Vocabulary/Presentation ").append(fmt(vocabMax)).append("). ");
        if (hasAttachments) {
            promptBuilder.append("The student wrote their answer on paper and uploaded ").append(attachments.size())
                    .append(" image/PDF page(s). Carefully read ALL handwritten text, Khmer or English paragraphs, mathematical equations, formulas, diagrams, and final answers across all attached page(s). ")
                    .append("If the image is blank, unreadable, unrelated to the exam question, or clearly not an exam answer, score strictly (0-20%) and explain why in Khmer. ")
                    .append("For valid relevant student work (essay or step-by-step math/science solution), grade fairly according to MoEYS high-school standards. ");
        } else {
            promptBuilder.append("Target length: ~").append(targetWords).append(" words. Student wrote ").append(wordCount).append(" words. ")
                    .append("Detect gibberish, off-topic writing, or copied prompts and score strictly (0-20% if gibberish/off-topic/copied). ")
                    .append("For good relevant high-school student writing meeting length and grammar criteria, award fair high marks (75%-95%). ");
        }
        promptBuilder.append("Return ONLY valid JSON with keys: ")
                .append("score (number 0 to ").append(fmt(maxPoints)).append(" rounded to 0.5), ")
                .append("contentScore (0 to ").append(fmt(contentMax)).append("), ")
                .append("lengthScore (0 to ").append(fmt(lengthMax)).append("), ")
                .append("grammarScore (0 to ").append(fmt(grammarMax)).append("), ")
                .append("vocabularyScore (0 to ").append(fmt(vocabMax)).append("), ")
                .append("transcript (concise transcription/summary of what the student wrote on paper, max 600 chars; empty string if typed-only), ")
                .append("feedbackKhmer (2-3 clear encouraging & specific sentences in Khmer explaining strengths, mistakes if any, and how to improve).");

        if (studentWriting != null && !studentWriting.isEmpty()) {
            promptBuilder.append("\n\nTyped Student Answer / Notes:\n").append(studentWriting);
        }

        List<Map<String, Object>> parts = new ArrayList<>();
        parts.add(Map.of("text", promptBuilder.toString()));
        if (hasAttachments) {
            for (AttachmentItem att : attachments) {
                Map<String, Object> inlineData = new LinkedHashMap<>();
                inlineData.put("mime_type", att.mimeType);
                inlineData.put("data", att.base64Data);
                parts.add(Map.of("inline_data", inlineData));
            }
        }

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", Map.of("temperature", 0.2, "responseMimeType", "application/json")
        );

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(hasAttachments ? 28 : 12))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            return null;
        }

        JsonNode root = objectMapper.readTree(resp.body());
        JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (textNode.isMissingNode() || textNode.asText().trim().isEmpty()) {
            return null;
        }

        String rawJson = textNode.asText().trim();
        if (rawJson.startsWith("```")) {
            rawJson = rawJson.replaceAll("^```(?:json)?\\s*", "").replaceAll("\\s*```$", "");
        }
        JsonNode parsed = objectMapper.readTree(rawJson);
        if (!parsed.has("score")) return null;

        double total = clampHalf(parsed.path("score").asDouble(0.0), 0.0, maxPoints);
        double cScore = clampOneDecimal(parsed.path("contentScore").asDouble(total * 0.30 / maxPoints * maxPoints), 0.0, contentMax);
        double lScore = clampOneDecimal(parsed.path("lengthScore").asDouble(total * 0.25 / maxPoints * maxPoints), 0.0, lengthMax);
        double gScore = clampOneDecimal(parsed.path("grammarScore").asDouble(total * 0.25 / maxPoints * maxPoints), 0.0, grammarMax);
        double vScore = clampOneDecimal(parsed.path("vocabularyScore").asDouble(total * 0.20 / maxPoints * maxPoints), 0.0, vocabMax);
        String transcript = parsed.path("transcript").asText("").trim();
        String fb = parsed.path("feedbackKhmer").asText("").trim();
        if (fb.isEmpty()) {
            fb = "AI បានវាយតម្លៃចម្លើយផ្នែក IV ទទួលបាន " + fmt(total) + " / " + fmt(maxPoints) + " ពិន្ទុ។";
        }

        int finalWordCount = wordCount;
        if (finalWordCount == 0 && !transcript.isEmpty()) {
            finalWordCount = countWordsSmart(transcript);
        }

        GradeResult res = new GradeResult();
        res.setScore(total);
        res.setMaxPoints(maxPoints);
        res.setWordCount(finalWordCount);
        res.setTargetWords(targetWords);
        res.setContentScore(cScore); res.setContentMax(contentMax);
        res.setLengthScore(lScore); res.setLengthMax(lengthMax);
        res.setGrammarScore(gScore); res.setGrammarMax(grammarMax);
        res.setVocabularyScore(vScore); res.setVocabularyMax(vocabMax);
        res.setGradeLabel(labelForRatio(total / maxPoints));
        res.setEngine(hasAttachments ? "Gemini Vision AI" : "Gemini AI");
        res.setTranscript(transcript.isEmpty() ? null : transcript);
        res.setFeedbackKhmer(fb);
        res.setAttachmentCount(hasAttachments ? attachments.size() : 0);
        return res;
    }

    private GradeResult gradeWithSmartRubric(
            String subjectName, String prompt, String instruction,
            double maxPoints, int targetWords, int wordCount, String text,
            double contentMax, double lengthMax, double grammarMax, double vocabMax) {

        boolean khmerDominant = isKhmerText(text);
        List<String> enTokens = extractEnglishWords(text);
        Set<String> uniqueEnTokens = new HashSet<>(enTokens);

        // --- Anti-Cheat Checks ---
        double spamPenalty = 1.0;
        List<String> issues = new ArrayList<>();
        List<String> strengths = new ArrayList<>();

        // 1. Gibberish detection (for English essays)
        if (!khmerDominant && !enTokens.isEmpty()) {
            int gibberishCount = 0;
            for (String w : enTokens) {
                boolean hasVowel = w.matches(".*[aeiouy].*");
                boolean tooLong = w.length() > 22;
                boolean repeatedChars = w.matches(".*([a-z])\\1\\1\\1.*");
                if ((!hasVowel && w.length() >= 3) || tooLong || repeatedChars) {
                    gibberishCount++;
                }
            }
            double gibRatio = (double) gibberishCount / enTokens.size();
            if (gibRatio > 0.35) {
                spamPenalty = Math.min(spamPenalty, 0.15);
                issues.add("រកឃើញពាក្យមិនត្រឹមត្រូវ ឬវាយអក្សរច្របូកច្របល់ច្រើន");
            } else if (gibRatio > 0.15) {
                spamPenalty = Math.min(spamPenalty, 0.65);
                issues.add("មានពាក្យប្រកបខុសមួយចំនួន");
            }
        }

        // 2. Repetition / spam detection
        if (!khmerDominant && enTokens.size() >= 15) {
            double uniqueRatio = (double) uniqueEnTokens.size() / enTokens.size();
            if (uniqueRatio < 0.25) {
                spamPenalty = Math.min(spamPenalty, 0.20);
                issues.add("ប្រើពាក្យដដែលៗច្រើនពេក");
            } else if (uniqueRatio < 0.36) {
                spamPenalty = Math.min(spamPenalty, 0.65);
                issues.add("គួរបន្ថែមវាក្យសព្ទចម្រុះ កុំប្រើពាក្យដដែលៗច្រើន");
            }
        } else if (khmerDominant) {
            // Check repeated substring spam in Khmer
            String compact = text.replaceAll("\\s+", "");
            if (compact.length() >= 40) {
                Set<String> chunks = new HashSet<>();
                int totalChunks = 0;
                for (int i = 0; i <= compact.length() - 6; i += 3) {
                    chunks.add(compact.substring(i, i + 6));
                    totalChunks++;
                }
                if (totalChunks > 0 && ((double) chunks.size() / totalChunks) < 0.30) {
                    spamPenalty = Math.min(spamPenalty, 0.20);
                    issues.add("សរសេរឃ្លាដដែលៗច្រើនពេក");
                }
            }
        }

        // 3. Prompt copy-paste detection
        String fullPrompt = (prompt + " " + instruction).trim();
        if (!khmerDominant && enTokens.size() >= 12 && !fullPrompt.isEmpty()) {
            List<String> promptTokens = extractEnglishWords(fullPrompt);
            if (promptTokens.size() >= 6) {
                Set<String> prompt4Grams = buildNGrams(promptTokens, 4);
                List<String> student4Grams = buildNGramsList(enTokens, 4);
                if (!student4Grams.isEmpty()) {
                    long copied = student4Grams.stream().filter(prompt4Grams::contains).count();
                    double copyRatio = (double) copied / student4Grams.size();
                    if (copyRatio > 0.60) {
                        spamPenalty = Math.min(spamPenalty, 0.25);
                        issues.add("ចម្លងប្រធានបទមកដាក់ស្ទើរតែទាំងស្រុង មិនទាន់បានសរសេរគំនិតខ្លួនឯង");
                    } else if (copyRatio > 0.35) {
                        spamPenalty = Math.min(spamPenalty, 0.70);
                        issues.add("គួរពង្រីកគំនិតផ្ទាល់ខ្លួនបន្ថែម ជាជាងចម្លងប្រធានបទ");
                    }
                }
            }
        }

        // --- Criterion 1: Length & Completeness (25%) ---
        double lenRatio = (double) wordCount / Math.max(20, targetWords);
        double lengthFactor;
        if (lenRatio >= 0.90) {
            lengthFactor = 1.0;
            strengths.add("ប្រវែងអត្ថបទគ្រប់តាមស្តង់ដា (" + wordCount + " ពាក្យ)");
        } else if (lenRatio >= 0.75) {
            lengthFactor = 0.86;
            issues.add("ប្រវែងអត្ថបទជិតគ្រប់ (" + wordCount + "/" + targetWords + " ពាក្យ) គួរសរសេរបន្ថែមបន្តិច");
        } else if (lenRatio >= 0.50) {
            lengthFactor = 0.68;
            issues.add("អត្ថបទខ្លីជាងតម្រូវការ (" + wordCount + "/" + targetWords + " ពាក្យ)");
        } else if (lenRatio >= 0.25) {
            lengthFactor = 0.42;
            issues.add("អត្ថបទខ្លីពេក (" + wordCount + "/" + targetWords + " ពាក្យ)");
        } else {
            lengthFactor = Math.max(0.15, lenRatio);
            issues.add("អត្ថបទខ្លីខ្លាំង (" + wordCount + "/" + targetWords + " ពាក្យ)");
        }
        double lengthScore = round1(lengthMax * lengthFactor * spamPenalty);

        // --- Criterion 2: Content & Topic Relevance (30%) ---
        double contentFactor;
        if (!khmerDominant) {
            Set<String> expectedKeywords = resolveExpectedKeywords(fullPrompt);
            if (!expectedKeywords.isEmpty()) {
                long matched = expectedKeywords.stream().filter(uniqueEnTokens::contains).count();
                // 6+ distinct topical keywords => strong on-topic coverage
                double topicHitRatio = Math.min(1.0, matched / 6.0);
                if (matched >= 5) {
                    contentFactor = 0.88 + Math.min(0.12, (matched - 5) * 0.03);
                    strengths.add("ខ្លឹមសារត្រឹមត្រូវ និងចំប្រធានបទ");
                } else if (matched >= 3) {
                    contentFactor = 0.72 + (matched - 3) * 0.07;
                    strengths.add("ខ្លឹមសារទាក់ទងនឹងប្រធានបទ");
                } else if (matched >= 1) {
                    contentFactor = 0.45 + matched * 0.10;
                    issues.add("ខ្លឹមសារមិនទាន់គ្របដណ្តប់ប្រធានបទបានច្បាស់លាស់");
                } else {
                    contentFactor = 0.22;
                    issues.add("ខ្លឹមសារហាក់ខុសពីប្រធានបទដែលបានកំណត់");
                }
                // Slight cap if essay is very short
                contentFactor = Math.min(contentFactor, Math.max(0.40, lenRatio + 0.15));
            } else {
                contentFactor = Math.min(0.92, 0.55 + 0.37 * Math.min(1.0, lenRatio));
            }
        } else {
            // Khmer / Math solution relevance check
            List<String> promptWords = extractKhmerFragments(fullPrompt);
            long khMatched = promptWords.stream().filter(text::contains).count();
            double base = (khMatched >= 2) ? 0.88 : (khMatched >= 1 ? 0.76 : 0.65);
            contentFactor = Math.min(0.95, base * Math.min(1.0, lenRatio + 0.15));
            if (khMatched >= 2) strengths.add("ខ្លឹមសារស្របតាមប្រធានបទ");
        }
        double contentScore = round1(contentMax * contentFactor * spamPenalty);

        // --- Criterion 3: Grammar, Sentence Structure & Organization (25%) ---
        double grammarFactor = 0.55;
        String[] rawSentences = text.split("[.!?។]+");
        List<String> sentences = new ArrayList<>();
        for (String s : rawSentences) {
            if (!s.trim().isEmpty()) sentences.add(s.trim());
        }
        int sentenceCount = sentences.size();

        if (!khmerDominant) {
            // Sentence structure & punctuation
            boolean hasEndPunct = text.endsWith(".") || text.endsWith("!") || text.endsWith("?");
            double avgWordsPerSent = sentenceCount > 0 ? (double) wordCount / sentenceCount : wordCount;
            double structPts = 0.0;
            if (sentenceCount >= 4 && avgWordsPerSent >= 6 && avgWordsPerSent <= 28) {
                structPts += 0.40;
                strengths.add("រៀបចំប្រយោគ និងវណ្ណយុត្តិបានល្អ (" + sentenceCount + " ប្រយោគ)");
            } else if (sentenceCount >= 2 && avgWordsPerSent >= 5 && avgWordsPerSent <= 35) {
                structPts += 0.28;
            } else {
                structPts += 0.12;
                issues.add("គួរបំបែកប្រយោគឱ្យច្បាស់ និងប្រើសញ្ញាខណ្ឌ (.) នៅចុងប្រយោគ");
            }

            // Capitalization check
            int capGood = 0;
            for (String s : sentences) {
                char first = s.charAt(0);
                if (Character.isUpperCase(first) || !Character.isLetter(first)) capGood++;
            }
            double capRatio = sentenceCount > 0 ? (double) capGood / sentenceCount : 0.0;
            structPts += (capRatio >= 0.80) ? 0.20 : (capRatio * 0.18);
            if (capRatio < 0.70 && sentenceCount >= 2) {
                issues.add("ត្រូវប្រើអក្សរធំ (Capital letter) នៅដើមប្រយោគនីមួយៗ");
            }

            // Connectors / organization
            long connectorHits = uniqueEnTokens.stream().filter(EN_CONNECTORS::contains).count();
            if (connectorHits >= 3) {
                structPts += 0.25;
                strengths.add("ប្រើពាក្យភ្ជាប់អត្ថបទ (First, Second, Finally...) បានល្អ");
            } else if (connectorHits >= 1) {
                structPts += 0.16;
            } else {
                structPts += 0.06;
                issues.add("គួរប្រើពាក្យភ្ជាប់ដូចជា First, Second, Also, Because, Finally");
            }

            // Mechanics & basic grammar hygiene
            double mechPts = hasEndPunct ? 0.15 : 0.08;
            if (Pattern.compile("\\bi\\b").matcher(text).find()) {
                mechPts -= 0.05;
                issues.add("សព្វនាម 'I' ត្រូវសរសេរជាអក្សរធំជានិច្ច");
            }
            if (Pattern.compile("\\b([a-zA-Z]+)\\s+\\1\\b", Pattern.CASE_INSENSITIVE).matcher(text).find()) {
                mechPts -= 0.04;
            }
            grammarFactor = Math.max(0.15, Math.min(1.0, structPts + Math.max(0.0, mechPts)));
        } else {
            // Khmer / Math structure & connectors
            long khConnHits = KH_CONNECTORS.stream().filter(text::contains).count();
            boolean hasStructure = sentenceCount >= 3 || text.contains("\n");
            grammarFactor = 0.55 + (hasStructure ? 0.22 : 0.08) + Math.min(0.23, khConnHits * 0.08);
            if (khConnHits >= 2) strengths.add("មានការប្រើពាក្យភ្ជាប់សេចក្តីបានល្អ");
        }
        double grammarScore = round1(grammarMax * grammarFactor * spamPenalty);

        // --- Criterion 4: Vocabulary Richness (20%) ---
        double vocabFactor;
        if (!khmerDominant && !enTokens.isEmpty()) {
            long contentUnique = uniqueEnTokens.stream()
                    .filter(w -> w.length() >= 4 && !EN_STOPWORDS.contains(w))
                    .count();
            long richLongWords = uniqueEnTokens.stream()
                    .filter(w -> w.length() >= 6 && !EN_STOPWORDS.contains(w))
                    .count();
            double richRatio = Math.min(1.0, (contentUnique / 22.0) * 0.70 + (richLongWords / 10.0) * 0.30);
            vocabFactor = Math.max(0.25, Math.min(1.0, 0.25 + 0.75 * richRatio));
            if (richRatio >= 0.75) {
                strengths.add("ប្រើប្រាស់វាក្យសព្ទសម្បូរបែប");
            }
        } else {
            vocabFactor = Math.max(0.40, Math.min(0.95, 0.45 + 0.50 * Math.min(1.0, lenRatio)));
        }
        double vocabScore = round1(vocabMax * vocabFactor * spamPenalty);

        // Combine & round to nearest 0.5 point
        double rawSum = contentScore + lengthScore + grammarScore + vocabScore;
        double finalScore = clampHalf(rawSum, 0.0, maxPoints);
        // Keep breakdown sum nicely consistent with finalScore
        if (finalScore == 0.0 && rawSum > 0) {
            finalScore = 0.5;
        }
        String gradeLabel = labelForRatio(finalScore / maxPoints);

        StringBuilder fb = new StringBuilder();
        fb.append("🤖 AI វាយតម្លៃស្វ័យប្រវត្តិ៖ ").append(fmt(finalScore)).append(" / ").append(fmt(maxPoints))
                .append(" ពិន្ទុ (").append(gradeLabel).append(") • សរសេរបាន ").append(wordCount)
                .append(" ពាក្យ (ស្តង់ដា ≥ ").append(targetWords).append(" ពាក្យ)។ ");
        if (!strengths.isEmpty()) {
            fb.append("ចំណុចល្អ៖ ").append(String.join(", ", strengths.subList(0, Math.min(2, strengths.size())))).append("។ ");
        }
        if (!issues.isEmpty()) {
            fb.append("គួរកែលម្អ៖ ").append(String.join("; ", issues.subList(0, Math.min(2, issues.size())))).append("។");
        } else {
            fb.append("អត្ថបទមានគុណភាពល្អប្រសើរ បន្តខិតខំប្រឹងប្រែងបន្ថែមទៀត!");
        }

        GradeResult res = new GradeResult();
        res.setScore(finalScore);
        res.setMaxPoints(maxPoints);
        res.setWordCount(wordCount);
        res.setTargetWords(targetWords);
        res.setContentScore(contentScore); res.setContentMax(contentMax);
        res.setLengthScore(lengthScore); res.setLengthMax(lengthMax);
        res.setGrammarScore(grammarScore); res.setGrammarMax(grammarMax);
        res.setVocabularyScore(vocabScore); res.setVocabularyMax(vocabMax);
        res.setGradeLabel(gradeLabel);
        res.setEngine("CMS Smart AI");
        res.setFeedbackKhmer(fb.toString());
        return res;
    }

    private Set<String> resolveExpectedKeywords(String promptText) {
        Set<String> kw = new HashSet<>();
        if (promptText == null || promptText.trim().isEmpty()) return kw;
        String lower = promptText.toLowerCase();
        for (String w : extractEnglishWords(lower)) {
            if (w.length() >= 3 && !EN_STOPWORDS.contains(w)) {
                kw.add(w);
            }
        }
        // Enrich with topic family vocabulary whenever prompt mentions a topic cue
        for (Map.Entry<String, List<String>> entry : TOPIC_FAMILIES.entrySet()) {
            String topicKey = entry.getKey();
            if (lower.contains(topicKey) || entry.getValue().stream().limit(4).anyMatch(lower::contains)) {
                kw.addAll(entry.getValue());
            }
        }
        return kw;
    }

    private int extractTargetWords(String promptAndInstr, boolean isKhmer) {
        int defaultTarget = isKhmer ? 60 : 80;
        if (promptAndInstr == null || promptAndInstr.isEmpty()) return defaultTarget;
        // Normalize Khmer digits ០-៩ to 0-9
        StringBuilder sb = new StringBuilder();
        for (char c : promptAndInstr.toCharArray()) {
            if (c >= '\u17E0' && c <= '\u17E9') {
                sb.append((char) ('0' + (c - '\u17E0')));
            } else {
                sb.append(c);
            }
        }
        String norm = sb.toString();
        Matcher m = Pattern.compile("(\\d{2,3})\\s*\\+?\\s*(?:words|word|ពាក្យ)", Pattern.CASE_INSENSITIVE).matcher(norm);
        if (m.find()) {
            try {
                int val = Integer.parseInt(m.group(1));
                if (val >= 30 && val <= 500) return val;
            } catch (Exception ignored) {}
        }
        return defaultTarget;
    }

    public static int countWordsSmart(String text) {
        if (text == null || text.trim().isEmpty()) return 0;
        if (isKhmerText(text)) {
            // Khmer has no spaces between most words; combine space tokens + Khmer character estimate
            String khOnly = text.replaceAll("[^\\u1780-\\u17FF]", "");
            String nonKh = text.replaceAll("[\\u1780-\\u17FF]+", " ").trim();
            int nonKhWords = nonKh.isEmpty() ? 0 : nonKh.split("\\s+").length;
            int khEst = (int) Math.round(khOnly.length() / 4.2);
            return Math.max(text.trim().split("\\s+").length, khEst + nonKhWords);
        }
        List<String> en = extractEnglishWords(text);
        if (!en.isEmpty()) return en.size();
        return text.trim().split("\\s+").length;
    }

    private static boolean isKhmerText(String text) {
        if (text == null || text.isEmpty()) return false;
        int kh = 0, totalLetters = 0;
        for (char c : text.toCharArray()) {
            if (c >= '\u1780' && c <= '\u17FF') {
                kh++;
                totalLetters++;
            } else if (Character.isLetter(c)) {
                totalLetters++;
            }
        }
        return totalLetters > 0 && ((double) kh / totalLetters) >= 0.30;
    }

    private static List<String> extractEnglishWords(String text) {
        List<String> out = new ArrayList<>();
        if (text == null) return out;
        Matcher m = Pattern.compile("[A-Za-z]+(?:'[A-Za-z]+)?").matcher(text.toLowerCase());
        while (m.find()) {
            out.add(m.group());
        }
        return out;
    }

    private static List<String> extractKhmerFragments(String text) {
        List<String> out = new ArrayList<>();
        if (text == null) return out;
        for (String tok : text.split("[\\s,.;:!?()«»\"'\\-]+")) {
            String t = tok.trim();
            if (t.length() >= 4 && isKhmerText(t)) {
                out.add(t);
            }
        }
        return out;
    }

    private static Set<String> buildNGrams(List<String> tokens, int n) {
        return new HashSet<>(buildNGramsList(tokens, n));
    }

    private static List<String> buildNGramsList(List<String> tokens, int n) {
        List<String> out = new ArrayList<>();
        if (tokens.size() < n) return out;
        for (int i = 0; i <= tokens.size() - n; i++) {
            StringBuilder sb = new StringBuilder();
            for (int j = 0; j < n; j++) {
                if (j > 0) sb.append(' ');
                sb.append(tokens.get(i + j));
            }
            out.add(sb.toString());
        }
        return out;
    }

    private static String labelForRatio(double r) {
        if (r >= 0.85) return "ល្អប្រសើរ";
        if (r >= 0.70) return "ល្អ";
        if (r >= 0.50) return "មធ្យម";
        if (r > 0.0) return "ត្រូវព្យាយាមបន្ថែម";
        return "មិនទាន់សរសេរ";
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static double clampOneDecimal(double v, double min, double max) {
        double c = Math.max(min, Math.min(max, v));
        return Math.round(c * 10.0) / 10.0;
    }

    private static double clampHalf(double v, double min, double max) {
        double c = Math.max(min, Math.min(max, v));
        return Math.round(c * 2.0) / 2.0;
    }

    private static String fmt(double v) {
        return (Math.abs(v - Math.rint(v)) < 1e-6) ? String.valueOf((long) Math.rint(v)) : String.format(Locale.US, "%.1f", v);
    }
}
