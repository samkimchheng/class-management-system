package com.nubb.classroom.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nubb.classroom.config.LoginRateLimiter;
import com.nubb.classroom.config.TokenSecurityService;
import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.HomeroomClassAdmin;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.HomeroomClassAdminRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Controller
public class AuthController {

    private final AccountRepository accountRepository;
    private final TokenSecurityService tokenSecurityService;
    private final LoginRateLimiter loginRateLimiter;

    @Autowired(required = false)
    private HomeroomClassAdminRepository homeroomClassAdminRepository;

    private static final ObjectMapper WELCOME_JSON_MAPPER = new ObjectMapper();

    public static class TeacherGreeting {
        public final String title;
        public final String cleanName;
        public final String displayName;
        public final String welcomeText;
        public final boolean genderKnown;
        public final String teacherPhoto;

        public TeacherGreeting(String title, String cleanName, boolean genderKnown) {
            this(title, cleanName, genderKnown, "");
        }

        public TeacherGreeting(String title, String cleanName, boolean genderKnown, String teacherPhoto) {
            this.title = title;
            this.cleanName = cleanName;
            this.displayName = cleanName.isEmpty() ? title : (title + " " + cleanName);
            this.welcomeText = "សូមស្វាគមន៍ " + this.displayName + " ដែលបានចូលប្រើប្រាស់ប្រព័ន្ធគ្រប់គ្រងថ្នាក់រៀន!";
            this.genderKnown = genderKnown;
            this.teacherPhoto = (teacherPhoto != null) ? teacherPhoto : "";
        }
    }

    public static boolean isSafeTeacherPhotoSrc(String raw) {
        if (raw == null) return false;
        String s = raw.trim();
        if (s.isEmpty()) return false;
        String lower = s.toLowerCase();
        return lower.startsWith("data:image/jpeg;base64,")
                || lower.startsWith("data:image/jpg;base64,")
                || lower.startsWith("data:image/png;base64,")
                || lower.startsWith("data:image/webp;base64,")
                || lower.startsWith("data:image/gif;base64,")
                || s.startsWith("/uploads/")
                || s.startsWith("/images/")
                || lower.startsWith("https://")
                || lower.startsWith("http://");
    }

    public static String detectTitleFromGender(String rawGender) {
        if (rawGender == null) return null;
        String g = cleanCredential(rawGender).toLowerCase();
        if (g.isEmpty()) return null;
        if (g.contains("ស្រី") || g.equals("ស") || g.equals("f") || g.equals("female") || g.contains("អ្នកគ្រូ")) {
            return "អ្នកគ្រូ";
        }
        if (g.contains("ប្រុស") || g.equals("ប") || g.equals("m") || g.equals("male") || g.contains("លោកគ្រូ")) {
            return "លោកគ្រូ";
        }
        return null;
    }

    public static TeacherGreeting resolveTeacherGreeting(Account acc, HomeroomClassAdminRepository hrRepo) {
        String rawName = "";
        if (acc != null) {
            if (acc.getFullName() != null && !cleanCredential(acc.getFullName()).isEmpty()) {
                rawName = cleanCredential(acc.getFullName());
            } else if (acc.getUsername() != null && !cleanCredential(acc.getUsername()).isEmpty()) {
                rawName = cleanCredential(acc.getUsername());
            }
        }
        if (rawName.isEmpty()) {
            rawName = "គ្រូបង្រៀន";
        }

        String nameTitle = null;
        String cleanName = rawName;
        if (cleanName.startsWith("អ្នកគ្រូ")) {
            nameTitle = "អ្នកគ្រូ";
            cleanName = cleanName.substring("អ្នកគ្រូ".length()).replaceFirst("^[\\s.:៖-]+", "").trim();
        } else if (cleanName.startsWith("លោកគ្រូ")) {
            nameTitle = "លោកគ្រូ";
            cleanName = cleanName.substring("លោកគ្រូ".length()).replaceFirst("^[\\s.:៖-]+", "").trim();
        }
        if (cleanName.isEmpty()) {
            cleanName = rawName;
        }

        String resolvedTitle = (acc != null) ? detectTitleFromGender(acc.getGender()) : null;
        if (resolvedTitle == null && nameTitle != null) {
            resolvedTitle = nameTitle;
        }

        // Read-only scan of the teacher's HomeroomClassAdmin configJson:
        // 1) Resolve Homeroom Hero 4x6 photo (configJson.teacherPhoto) for the login welcome popup & banner
        // 2) Fallback teacher gender from SEC report if Account.gender is still blank
        String resolvedPhoto = "";
        if (acc != null && acc.getId() != null && hrRepo != null) {
            try {
                List<HomeroomClassAdmin> rows = hrRepo.findByAccountId(acc.getId());
                if (rows != null && !rows.isEmpty()) {
                    String assignedClass = acc.getHomeroomAssignedClass() != null ? acc.getHomeroomAssignedClass().trim() : "";
                    String currentYear = acc.getCurrentAcademicYear() != null ? acc.getCurrentAcademicYear().trim() : "";
                    List<HomeroomClassAdmin> sorted = new java.util.ArrayList<>(rows);
                    sorted.sort((a, b) -> {
                        boolean aCls = !assignedClass.isEmpty() && !"ALL".equalsIgnoreCase(assignedClass)
                                && a != null && a.getClassName() != null && assignedClass.equalsIgnoreCase(a.getClassName().trim());
                        boolean bCls = !assignedClass.isEmpty() && !"ALL".equalsIgnoreCase(assignedClass)
                                && b != null && b.getClassName() != null && assignedClass.equalsIgnoreCase(b.getClassName().trim());
                        if (aCls != bCls) return aCls ? -1 : 1;

                        boolean aYr = !currentYear.isEmpty()
                                && a != null && a.getAcademicYear() != null && currentYear.equalsIgnoreCase(a.getAcademicYear().trim());
                        boolean bYr = !currentYear.isEmpty()
                                && b != null && b.getAcademicYear() != null && currentYear.equalsIgnoreCase(b.getAcademicYear().trim());
                        if (aYr != bYr) return aYr ? -1 : 1;

                        java.time.LocalDateTime aUpd = (a != null) ? a.getUpdatedAt() : null;
                        java.time.LocalDateTime bUpd = (b != null) ? b.getUpdatedAt() : null;
                        if (aUpd != null && bUpd != null) {
                            int cmp = bUpd.compareTo(aUpd);
                            if (cmp != 0) return cmp;
                        } else if (aUpd != null || bUpd != null) {
                            return aUpd != null ? -1 : 1;
                        }
                        Long aId = (a != null && a.getId() != null) ? a.getId() : 0L;
                        Long bId = (b != null && b.getId() != null) ? b.getId() : 0L;
                        return Long.compare(bId, aId);
                    });

                    for (HomeroomClassAdmin row : sorted) {
                        if (row != null && row.getConfigJson() != null && !row.getConfigJson().isBlank()) {
                            try {
                                JsonNode root = WELCOME_JSON_MAPPER.readTree(row.getConfigJson());
                                if (resolvedPhoto.isEmpty()) {
                                    JsonNode photoNode = root.path("teacherPhoto");
                                    if (photoNode.isTextual()) {
                                        String cand = photoNode.asText().trim();
                                        if (isSafeTeacherPhotoSrc(cand)) {
                                            resolvedPhoto = cand;
                                        }
                                    }
                                }
                                if (resolvedTitle == null) {
                                    JsonNode secGender = root.path("secReport").path("teacherGender");
                                    if (secGender.isTextual()) {
                                        String t = detectTitleFromGender(secGender.asText());
                                        if (t != null) {
                                            resolvedTitle = t;
                                        }
                                    }
                                }
                                if (!resolvedPhoto.isEmpty() && resolvedTitle != null) {
                                    break;
                                }
                            } catch (Exception ignored) {}
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        boolean genderKnown = (resolvedTitle != null);
        if (resolvedTitle == null) {
            resolvedTitle = "លោកគ្រូ / អ្នកគ្រូ";
        }
        return new TeacherGreeting(resolvedTitle, cleanName, genderKnown, resolvedPhoto);
    }

    public AuthController(AccountRepository accountRepository,
                          TokenSecurityService tokenSecurityService,
                          LoginRateLimiter loginRateLimiter) {
        this.accountRepository = accountRepository;
        this.tokenSecurityService = tokenSecurityService;
        this.loginRateLimiter = loginRateLimiter;
    }

    private static String cleanCredential(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\u200B-\\u200D\\uFEFF\\u00A0]", "").trim();
    }

    @GetMapping("/login")
    public String loginPage(HttpSession session, HttpServletRequest request, HttpServletResponse response) {
        Long accId = (Long) session.getAttribute("ACCOUNT_ID");
        String role = (String) session.getAttribute("ACCOUNT_ROLE");
        if (accId != null && role != null) {
            Optional<Account> accOpt = accountRepository.findById(accId);
            if (accOpt.isPresent() && !Boolean.FALSE.equals(accOpt.get().getActive())) {
                if ("ADMIN".equalsIgnoreCase(role)) return "redirect:/admin";
                return "redirect:/";
            }
            // Stale or disabled session: clear cleanly so teacher can log in normally
            session.invalidate();
            ResponseCookie clr = ResponseCookie.from("REMEMBER_ACCOUNT_ID", "")
                    .httpOnly(true).path("/").maxAge(0).sameSite("Lax").build();
            response.addHeader(HttpHeaders.SET_COOKIE, clr.toString());
        }
        return "login";
    }

    @PostMapping("/login")
    public String doLogin(
            @RequestParam("username") String username,
            @RequestParam("password") String password,
            HttpServletRequest request,
            HttpServletResponse response,
            HttpSession session,
            Model model) {

        String cleanUsername = cleanCredential(username);
        String cleanPassword = cleanCredential(password);
        String rateKey = loginRateLimiter.buildKey(request, cleanUsername);

        // 1. Check if this IP+account pair is temporarily locked due to repeated failed attempts
        if (loginRateLimiter.isBlocked(rateKey)) {
            long remainingMins = loginRateLimiter.getRemainingLockoutMinutes(rateKey);
            model.addAttribute("error", "អ្នកបានព្យាយាមវាយលេខសម្ងាត់ខុសច្រើនដងពេក! ដើម្បីសុវត្ថិភាព សូមរង់ចាំប្រហែល " + remainingMins + " នាទីសិន ទើបអាចព្យាយាមម្តងទៀត។");
            return "login";
        }

        // 2. Collect ALL candidate accounts safely (never throws IncorrectResultSizeDataAccessException on duplicates!)
        java.util.List<Account> allAccounts = accountRepository.findAll();
        String strippedInput = cleanUsername.replaceAll("[\\s-]+", "");
        java.util.List<Account> primaryMatches = new java.util.ArrayList<>();
        java.util.List<Account> fallbackMatches = new java.util.ArrayList<>();

        for (Account a : allAccounts) {
            if (a == null) continue;
            String u = cleanCredential(a.getUsername());
            if (!cleanUsername.isEmpty() && !u.isEmpty() && (u.equalsIgnoreCase(cleanUsername)
                    || (!strippedInput.isEmpty() && u.replaceAll("[\\s]+", "").equalsIgnoreCase(strippedInput)))) {
                primaryMatches.add(a);
                continue;
            }
            String em = cleanCredential(a.getEmail());
            String emPrefix = em.contains("@") ? em.substring(0, em.indexOf('@')) : "";
            String ph = cleanCredential(a.getPhone()).replaceAll("[\\s-]+", "");
            String fn = cleanCredential(a.getFullName());
            if (!cleanUsername.isEmpty() && (
                    (!em.isEmpty() && em.equalsIgnoreCase(cleanUsername))
                    || (!emPrefix.isEmpty() && emPrefix.equalsIgnoreCase(cleanUsername))
                    || (!ph.isEmpty() && !strippedInput.isEmpty() && ph.equalsIgnoreCase(strippedInput))
                    || (!fn.isEmpty() && fn.equalsIgnoreCase(cleanUsername)))) {
                fallbackMatches.add(a);
            }
        }

        java.util.List<Account> candidates = new java.util.ArrayList<>(primaryMatches);
        candidates.addAll(fallbackMatches);

        // 3. Match password safely across all candidates (prefer active accounts if duplicates exist)
        Account matchedAccount = null;
        Account matchedInactive = null;
        for (Account cand : candidates) {
            String storedRaw = cand.getPassword();
            if (storedRaw == null) continue;
            String storedClean = cleanCredential(storedRaw);
            boolean pwdMatches = storedRaw.equals(password)
                    || storedRaw.equals(cleanPassword)
                    || (!storedClean.isEmpty() && storedClean.equals(cleanPassword));
            if (pwdMatches) {
                if (Boolean.FALSE.equals(cand.getActive())) {
                    if (matchedInactive == null) matchedInactive = cand;
                } else {
                    matchedAccount = cand;
                    break;
                }
            }
        }

        if (matchedAccount == null && matchedInactive != null) {
            model.addAttribute("error", "គណនីនេះត្រូវបានផ្អាក ឬបិទសិទ្ធិជាបណ្តោះអាសន្ន! សូមទាក់ទង Admin។");
            return "login";
        }

        if (matchedAccount != null) {
            Account acc = matchedAccount;

            // Successful login: reset rate limiter
            loginRateLimiter.recordSuccess(rateKey);

            // Clear any previous student, external learner, or impersonation state/cookies on the same browser
            session.removeAttribute("loggedInStudent");
            session.removeAttribute("IS_EXTERNAL_LEARNER");
            session.removeAttribute("loggedInExternalLearner");
            session.removeAttribute("EXT_ALLOW_PHONICS");
            session.removeAttribute("EXT_ALLOW_VOCAB");
            session.removeAttribute("IMPERSONATOR_ADMIN_ID");
            session.removeAttribute("IMPERSONATOR_ADMIN_NAME");
            session.removeAttribute("IMPERSONATOR_ADMIN_USERNAME");
            session.removeAttribute("IMPERSONATOR_RETURN_URL");
            session.removeAttribute("LAST_SELECTED_CLASS");
            session.removeAttribute("STUDENT_SORT_MODE");
            session.setAttribute("ACTIVE_USER_MODE", "TEACHER");
            ResponseCookie clearInspectCookie = ResponseCookie.from("CMS_ADMIN_INSPECT", "")
                    .httpOnly(false)
                    .path("/")
                    .maxAge(0)
                    .sameSite("Lax")
                    .build();
            response.addHeader(HttpHeaders.SET_COOKIE, clearInspectCookie.toString());
            ResponseCookie clearStudentCookie = ResponseCookie.from("REMEMBER_STUDENT_ID", "")
                    .httpOnly(true)
                    .path("/")
                    .maxAge(0)
                    .sameSite("Lax")
                    .build();
            response.addHeader(HttpHeaders.SET_COOKIE, clearStudentCookie.toString());
            ResponseCookie clearExtCookie = ResponseCookie.from("REMEMBER_EXTERNAL_LEARNER", "")
                    .httpOnly(true)
                    .path("/")
                    .maxAge(0)
                    .sameSite("Lax")
                    .build();
            response.addHeader(HttpHeaders.SET_COOKIE, clearExtCookie.toString());

            String normalizedRole = (acc.getRole() != null && !acc.getRole().trim().isEmpty())
                    ? acc.getRole().trim().toUpperCase()
                    : "TEACHER";

            session.setAttribute("ACCOUNT_ID", acc.getId());
            session.setAttribute("ACCOUNT_ROLE", normalizedRole);
            session.setAttribute("ACCOUNT_NAME", acc.getFullName() != null ? acc.getFullName() : acc.getUsername());
            session.setAttribute("ACCOUNT_USERNAME", acc.getUsername());
            TeacherGreeting greeting = resolveTeacherGreeting(acc, homeroomClassAdminRepository);
            session.setAttribute("ACCOUNT_TITLE", greeting.title);
            session.setAttribute("LOGIN_WELCOME_SHOW", Boolean.TRUE);
            boolean canAccessVocab = PhonicsController.isAuthorizedForPhonics(acc);
            session.setAttribute("VOCABULARY_PERMISSION", canAccessVocab);
            boolean canAccessHomeroom = Boolean.TRUE.equals(acc.getHomeroomPermission())
                    || "ADMIN".equalsIgnoreCase(normalizedRole);
            session.setAttribute("HOMEROOM_PERMISSION", canAccessHomeroom);
            if (acc.getCurrentAcademicYear() != null && !acc.getCurrentAcademicYear().trim().isEmpty()) {
                session.setAttribute("CURRENT_ACADEMIC_YEAR", acc.getCurrentAcademicYear().trim());
            } else {
                session.setAttribute("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧");
            }

            // Generate tamper-proof cryptographic token
            String secureToken = tokenSecurityService.generateAccountToken(acc);

            boolean isHttps = request.isSecure() || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
            ResponseCookie cookie = ResponseCookie.from("REMEMBER_ACCOUNT_ID", secureToken)
                    .httpOnly(true)
                    .secure(isHttps)
                    .path("/")
                    .maxAge(30L * 24 * 60 * 60) // 30 days
                    .sameSite("Lax")
                    .build();
            response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

            if ("ADMIN".equalsIgnoreCase(normalizedRole)) {
                return "redirect:/admin";
            } else {
                return "redirect:/";
            }
        }

        // Failed login: record attempt for this IP+username pair
        loginRateLimiter.recordFailedAttempt(rateKey);
        model.addAttribute("error", "បញ្ចូលឈ្មោះ ឬលេខសម្ងាត់មិនត្រឹមត្រូវ!");
        return "login";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session, HttpServletResponse response) {
        // Clear persistent cookies
        ResponseCookie cookie = ResponseCookie.from("REMEMBER_ACCOUNT_ID", "")
                .httpOnly(true)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        ResponseCookie studentCookie = ResponseCookie.from("REMEMBER_STUDENT_ID", "")
                .httpOnly(true)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, studentCookie.toString());

        ResponseCookie inspectCookie = ResponseCookie.from("CMS_ADMIN_INSPECT", "")
                .httpOnly(false)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, inspectCookie.toString());

        session.invalidate();
        return "redirect:/login";
    }

    @PostMapping("/api/account/welcome-gender")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> saveWelcomeGender(
            @RequestBody Map<String, String> payload,
            HttpSession session) {
        Map<String, Object> res = new HashMap<>();
        Long accId = (Long) session.getAttribute("ACCOUNT_ID");
        if (accId == null) {
            res.put("success", false);
            res.put("error", "Not authenticated");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(res);
        }
        String rawGender = payload != null ? cleanCredential(payload.get("gender")) : "";
        String normalizedGender;
        if ("ស្រី".equals(rawGender) || "អ្នកគ្រូ".equals(rawGender) || "F".equalsIgnoreCase(rawGender)) {
            normalizedGender = "ស្រី";
        } else if ("ប្រុស".equals(rawGender) || "លោកគ្រូ".equals(rawGender) || "M".equalsIgnoreCase(rawGender)) {
            normalizedGender = "ប្រុស";
        } else {
            res.put("success", false);
            res.put("error", "Invalid gender");
            return ResponseEntity.badRequest().body(res);
        }
        Optional<Account> accOpt = accountRepository.findById(accId);
        if (accOpt.isEmpty()) {
            res.put("success", false);
            res.put("error", "Account not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(res);
        }
        Account acc = accOpt.get();
        acc.setGender(normalizedGender);
        accountRepository.save(acc);

        TeacherGreeting greeting = resolveTeacherGreeting(acc, homeroomClassAdminRepository);
        session.setAttribute("ACCOUNT_TITLE", greeting.title);
        res.put("success", true);
        res.put("gender", normalizedGender);
        res.put("title", greeting.title);
        res.put("cleanName", greeting.cleanName);
        res.put("displayName", greeting.displayName);
        res.put("welcomeText", greeting.welcomeText);
        return ResponseEntity.ok(res);
    }
}
