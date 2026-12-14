package com.nubb.classroom.controller;

import com.nubb.classroom.model.Account;
import com.nubb.classroom.model.ExternalLearner;
import com.nubb.classroom.model.Feedback;
import com.nubb.classroom.model.LeaveRequest;
import com.nubb.classroom.model.Student;
import com.nubb.classroom.model.StudentPhonicsProgress;
import com.nubb.classroom.model.StudentVocabularyProgress;
import com.nubb.classroom.repository.AccountRepository;
import com.nubb.classroom.repository.ExternalLearnerRepository;
import com.nubb.classroom.repository.FeedbackRepository;
import com.nubb.classroom.repository.LeaveRequestRepository;
import com.nubb.classroom.repository.PhonicsItemRepository;
import com.nubb.classroom.repository.StudentPhonicsProgressRepository;
import com.nubb.classroom.repository.StudentRepository;
import com.nubb.classroom.repository.StudentVocabularyProgressRepository;
import com.nubb.classroom.repository.VocabularyWordRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import com.nubb.classroom.service.BackupRestoreService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeFormatter;

@Controller
@RequestMapping("/admin")
public class AdminController {

    private final AccountRepository accountRepository;
    private final StudentRepository studentRepository;
    private final FeedbackRepository feedbackRepository;

    @Autowired(required = false)
    private LeaveRequestRepository leaveRequestRepository;

    @Autowired(required = false)
    private ExternalLearnerRepository externalLearnerRepository;

    @Autowired(required = false)
    private PhonicsItemRepository phonicsItemRepository;

    @Autowired(required = false)
    private StudentPhonicsProgressRepository studentPhonicsProgressRepository;

    @Autowired(required = false)
    private VocabularyWordRepository vocabularyWordRepository;

    @Autowired(required = false)
    private StudentVocabularyProgressRepository studentVocabularyProgressRepository;

    @Autowired
    private BackupRestoreService backupRestoreService;

    @Autowired(required = false)
    private com.nubb.classroom.repository.HomeroomClassAdminRepository homeroomClassAdminRepository;

    @Autowired(required = false)
    private javax.sql.DataSource dataSource;

    private static String cleanStr(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\u200B-\\u200D\\uFEFF\\u00A0]", "").trim();
    }

    private void populateDbStatus(Model model) {
        String dbProduct = "Unknown";
        boolean isPostgres = false;
        if (dataSource != null) {
            try (java.sql.Connection conn = dataSource.getConnection()) {
                String p = conn.getMetaData().getDatabaseProductName();
                if (p != null && !p.isEmpty()) {
                    dbProduct = p;
                    isPostgres = p.toLowerCase().contains("postgres");
                }
            } catch (Exception ignored) {}
        }
        model.addAttribute("dbProductName", dbProduct);
        model.addAttribute("isCloudPostgres", isPostgres);
    }

    public AdminController(AccountRepository accountRepository, 
                           StudentRepository studentRepository,
                           FeedbackRepository feedbackRepository) {
        this.accountRepository = accountRepository;
        this.studentRepository = studentRepository;
        this.feedbackRepository = feedbackRepository;
    }

    @GetMapping
    public String dashboard(Model model, HttpSession session) {
        Long myId = (Long) session.getAttribute("ACCOUNT_ID");
        Account currentAcc = (myId != null) ? accountRepository.findById(myId).orElse(null) : null;
        AuthController.TeacherGreeting welcomeGreeting =
                AuthController.resolveTeacherGreeting(currentAcc, homeroomClassAdminRepository);
        boolean showLoginWelcome = Boolean.TRUE.equals(session.getAttribute("LOGIN_WELCOME_SHOW"));
        if (showLoginWelcome) {
            session.removeAttribute("LOGIN_WELCOME_SHOW");
        }
        model.addAttribute("welcomeTitle", welcomeGreeting.title);
        model.addAttribute("welcomeName", welcomeGreeting.cleanName);
        model.addAttribute("welcomeDisplayName", welcomeGreeting.displayName);
        model.addAttribute("welcomeFullText", welcomeGreeting.welcomeText);
        model.addAttribute("welcomeGenderKnown", welcomeGreeting.genderKnown);
        model.addAttribute("welcomeTeacherPhoto", welcomeGreeting.teacherPhoto);
        model.addAttribute("showLoginWelcome", showLoginWelcome);
        model.addAttribute("teacherAccount", currentAcc);

        model.addAttribute("totalStudents", studentRepository.count());
        model.addAttribute("totalAccounts", accountRepository.count());
        long totalFb = 0, pendingFb = 0;
        List<Feedback> recentFb = List.of();
        try {
            totalFb = feedbackRepository.count();
            pendingFb = feedbackRepository.countByStatus("PENDING");
            recentFb = feedbackRepository.findAllByOrderByCreatedAtDesc().stream().limit(5).toList();
        } catch (Exception ignored) {}
        model.addAttribute("totalFeedbacks", totalFb);
        model.addAttribute("pendingFeedbacks", pendingFb);
        model.addAttribute("recentFeedbacks", recentFb);

        List<LeaveRequest> leaveReqs = List.of();
        long pendingLeaves = 0;
        Map<Long, String> teacherNames = new HashMap<>();
        List<Account> teacherAccounts = new java.util.ArrayList<>();
        try {
            for (Account acc : accountRepository.findAll()) {
                if (acc.getId() != null && acc.getFullName() != null) {
                    teacherNames.put(acc.getId(), acc.getFullName());
                }
                if (acc.getId() != null && !"ADMIN".equalsIgnoreCase(acc.getRole())) {
                    teacherAccounts.add(acc);
                }
            }
            teacherAccounts.sort((a, b) -> {
                String na = a.getFullName() != null ? a.getFullName() : (a.getUsername() != null ? a.getUsername() : "");
                String nb = b.getFullName() != null ? b.getFullName() : (b.getUsername() != null ? b.getUsername() : "");
                return na.compareToIgnoreCase(nb);
            });
            if (leaveRequestRepository != null) {
                leaveReqs = leaveRequestRepository.findAllByOrderByCreatedAtDesc();
                pendingLeaves = leaveReqs.stream().filter(LeaveRequest::isPending).count();
            }
        } catch (Exception ignored) {}
        model.addAttribute("leaveRequests", leaveReqs);
        model.addAttribute("totalLeaveRequests", leaveReqs.size());
        model.addAttribute("pendingLeaveRequests", pendingLeaves);
        model.addAttribute("teacherNames", teacherNames);
        model.addAttribute("teacherAccounts", teacherAccounts);
        populateDbStatus(model);
        return "admin/dashboard";
    }

    @GetMapping("/accounts")
    public String accounts(Model model) {
        List<Account> accounts = new java.util.ArrayList<>(accountRepository.findAll());
        accounts.sort((a, b) -> {
            boolean aAdmin = "ADMIN".equalsIgnoreCase(a.getRole());
            boolean bAdmin = "ADMIN".equalsIgnoreCase(b.getRole());
            if (aAdmin != bAdmin) return aAdmin ? -1 : 1;
            long ida = a.getId() != null ? a.getId() : Long.MAX_VALUE;
            long idb = b.getId() != null ? b.getId() : Long.MAX_VALUE;
            return Long.compare(ida, idb);
        });
        model.addAttribute("accounts", accounts);

        long totalTeachers = accounts.stream()
                .filter(a -> !"ADMIN".equalsIgnoreCase(a.getRole()))
                .count();
        long activeTeachers = accounts.stream()
                .filter(a -> !"ADMIN".equalsIgnoreCase(a.getRole()) && (a.getActive() == null || a.getActive()))
                .count();
        model.addAttribute("totalTeachers", totalTeachers);
        model.addAttribute("activeTeachers", activeTeachers);

        long pendingFb = 0;
        try {
            pendingFb = feedbackRepository.countByStatus("PENDING");
        } catch (Exception ignored) {}
        model.addAttribute("pendingFeedbacks", pendingFb);
        populateDbStatus(model);
        return "admin/accounts";
    }

    @PostMapping("/accounts/add")
    public String addAccount(@ModelAttribute Account account, RedirectAttributes redirectAttributes) {
        String cleanUser = cleanStr(account.getUsername());
        String cleanPass = cleanStr(account.getPassword());
        String cleanName = cleanStr(account.getFullName());

        if (cleanUser.isEmpty() || cleanPass.isEmpty() || cleanName.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "សូមបំពេញ ឈ្មោះពេញ ឈ្មោះចូលប្រើ និងលេខសម្ងាត់ឱ្យបានត្រឹមត្រូវ!");
            return "redirect:/admin/accounts";
        }

        boolean duplicateExists = accountRepository.findAll().stream()
                .anyMatch(a -> a.getUsername() != null && cleanStr(a.getUsername()).equalsIgnoreCase(cleanUser));
        if (duplicateExists) {
            redirectAttributes.addFlashAttribute("error", "ឈ្មោះចូលប្រើ «" + cleanUser + "» មានរួចហើយក្នុងប្រព័ន្ធ! សូមប្រើឈ្មោះចូលប្រើផ្សេង ដើម្បីកុំឱ្យជាន់គ្នា។");
            return "redirect:/admin/accounts";
        }

        account.setId(null);
        account.setFullName(cleanName);
        account.setUsername(cleanUser);
        account.setPassword(cleanPass);
        account.setRole((account.getRole() != null && !account.getRole().trim().isEmpty())
                ? account.getRole().trim().toUpperCase() : "TEACHER");
        if (account.getGender() != null) account.setGender(cleanStr(account.getGender()));
        if (account.getSubject() != null) account.setSubject(cleanStr(account.getSubject()));
        if (account.getTeachingClasses() != null) account.setTeachingClasses(cleanStr(account.getTeachingClasses()));
        if (account.getPhone() != null) account.setPhone(cleanStr(account.getPhone()));
        if (account.getTelegram() != null) account.setTelegram(cleanStr(account.getTelegram()));
        if (account.getEmail() != null) account.setEmail(cleanStr(account.getEmail()));
        if (account.getActive() == null) {
            account.setActive(true);
        }
        if (account.getCurrentAcademicYear() == null || account.getCurrentAcademicYear().trim().isEmpty()) {
            account.setCurrentAcademicYear("២០២៦-២០២៧");
        }
        if (account.getProvince() == null || account.getProvince().trim().isEmpty()) {
            account.setProvince("ខេត្តពោធិ៍សាត់");
        }
        if (account.getPrincipalName() == null || account.getPrincipalName().trim().isEmpty()) {
            account.setPrincipalName("លី ប៊ុនថេង");
        }

        try {
            accountRepository.save(account);
        } catch (Exception ex) {
            // Auto-heal sequence mismatch if PostgreSQL/H2 sequence lagged behind MAX(id)
            try {
                if (dataSource != null) {
                    try (java.sql.Connection conn = dataSource.getConnection()) {
                        com.nubb.classroom.config.DataInitializer.alignTableSequence(conn, "account", "id");
                    }
                }
                account.setId(null);
                accountRepository.save(account);
            } catch (Exception retryEx) {
                redirectAttributes.addFlashAttribute("error", "មិនអាចបង្កើតគណនីបានទេ៖ " + retryEx.getMessage());
                return "redirect:/admin/accounts";
            }
        }
        redirectAttributes.addFlashAttribute("successMessage", "បានបង្កើតគណនី «" + account.getFullName() + "» (@" + cleanUser + ") ដោយជោគជ័យ!");
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/update")
    public String updateAccount(
            @RequestParam("id") Long id,
            @RequestParam("fullName") String fullName,
            @RequestParam("username") String username,
            @RequestParam("password") String password,
            @RequestParam(value = "gender", required = false) String gender,
            @RequestParam(value = "role", required = false) String role,
            @RequestParam(value = "subject", required = false) String subject,
            @RequestParam(value = "teachingClasses", required = false) String teachingClasses,
            @RequestParam(value = "phone", required = false) String phone,
            @RequestParam(value = "telegram", required = false) String telegram,
            @RequestParam(value = "vocabularyPermission", required = false) Boolean vocabularyPermission,
            @RequestParam(value = "homeroomPermission", required = false) Boolean homeroomPermission,
            @RequestParam(value = "homeroomAssignedClass", required = false) String homeroomAssignedClass,
            HttpSession session,
            RedirectAttributes redirectAttributes) {

        Optional<Account> accOpt = accountRepository.findById(id);
        if (accOpt.isPresent()) {
            String cleanName = cleanStr(fullName);
            String cleanUser = cleanStr(username);
            String cleanPass = cleanStr(password);

            if (cleanUser.isEmpty() || cleanName.isEmpty()) {
                redirectAttributes.addFlashAttribute("error", "ឈ្មោះពេញ និងឈ្មោះចូលប្រើ មិនអាចទទេបានទេ!");
                return "redirect:/admin/accounts";
            }

            boolean duplicateOther = accountRepository.findAll().stream()
                    .anyMatch(a -> a.getId() != null && !a.getId().equals(id)
                            && a.getUsername() != null && cleanStr(a.getUsername()).equalsIgnoreCase(cleanUser));
            if (duplicateOther) {
                redirectAttributes.addFlashAttribute("error", "ឈ្មោះចូលប្រើ «" + cleanUser + "» ត្រូវបានប្រើដោយគណនីផ្សេងរួចហើយ! សូមជ្រើសរើសឈ្មោះផ្សេង។");
                return "redirect:/admin/accounts";
            }

            Account acc = accOpt.get();
            acc.setFullName(cleanName);
            acc.setUsername(cleanUser);
            if (!cleanPass.isEmpty()) {
                acc.setPassword(cleanPass);
            }
            if (role != null && !role.trim().isEmpty()) {
                acc.setRole(role.trim().toUpperCase());
            }
            if (gender != null && !cleanStr(gender).isEmpty()) {
                acc.setGender(cleanStr(gender));
            }
            if (subject != null) acc.setSubject(cleanStr(subject));
            if (teachingClasses != null) acc.setTeachingClasses(cleanStr(teachingClasses));
            if (phone != null) acc.setPhone(cleanStr(phone));
            if (telegram != null) acc.setTelegram(cleanStr(telegram));
            acc.setVocabularyPermission(Boolean.TRUE.equals(vocabularyPermission));
            acc.setHomeroomPermission(Boolean.TRUE.equals(homeroomPermission));
            if (homeroomAssignedClass != null) {
                String cleanedHrClass = cleanStr(homeroomAssignedClass);
                acc.setHomeroomAssignedClass(cleanedHrClass.isEmpty() ? null : cleanedHrClass);
            }
            if (acc.getActive() == null) acc.setActive(true);
            accountRepository.save(acc);

            // Update session name if Admin edited their own account
            Long myId = (Long) session.getAttribute("ACCOUNT_ID");
            if (id.equals(myId)) {
                session.setAttribute("ACCOUNT_NAME", acc.getFullName());
            }

            redirectAttributes.addFlashAttribute("successMessage", "បានកែប្រែព័ត៌មានគណនី «" + cleanName + "» ដោយជោគជ័យ!");
        } else {
            redirectAttributes.addFlashAttribute("error", "រកមិនឃើញគណនីដែលត្រូវកែប្រែទេ!");
        }
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/toggle-status/{id}")
    public String toggleAccountStatus(
            @PathVariable Long id,
            HttpSession session,
            RedirectAttributes redirectAttributes) {
        Long myId = (Long) session.getAttribute("ACCOUNT_ID");
        if (id.equals(myId)) {
            redirectAttributes.addFlashAttribute("error", "មិនអាចបិទដំណើរការគណនីផ្ទាល់ខ្លួនបានទេ!");
            return "redirect:/admin/accounts";
        }

        Optional<Account> accOpt = accountRepository.findById(id);
        if (accOpt.isPresent()) {
            Account acc = accOpt.get();
            boolean currentStatus = acc.getActive() != null ? acc.getActive() : true;
            acc.setActive(!currentStatus);
            accountRepository.save(acc);

            String statusText = acc.getActive() ? "បើកដំណើរការ" : "បិទដំណើរការ";
            redirectAttributes.addFlashAttribute("successMessage", "បាន" + statusText + "គណនី «" + acc.getFullName() + "» ដោយជោគជ័យ!");
        }
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/toggle-all")
    public String toggleAllTeachers(
            @RequestParam(value = "active", required = false) Boolean active,
            HttpSession session,
            RedirectAttributes redirectAttributes) {
        Long myId = (Long) session.getAttribute("ACCOUNT_ID");
        List<Account> allAccounts = accountRepository.findAll();

        if (active == null) {
            boolean anyActive = allAccounts.stream()
                    .filter(a -> !"ADMIN".equalsIgnoreCase(a.getRole()) && (myId == null || !myId.equals(a.getId())))
                    .anyMatch(a -> a.getActive() == null || a.getActive());
            active = !anyActive;
        }

        int affectedCount = 0;
        for (Account acc : allAccounts) {
            // Never disable Admin accounts or current user
            if ("ADMIN".equalsIgnoreCase(acc.getRole()) || (myId != null && myId.equals(acc.getId()))) {
                continue;
            }
            acc.setActive(active);
            accountRepository.save(acc);
            affectedCount++;
        }

        String actionText = active ? "បើកដំណើរការ" : "បិទដំណើរការ";
        redirectAttributes.addFlashAttribute("successMessage", 
                "បាន" + actionText + "គណនីគ្រូបង្រៀនទាំងអស់ (ចំនួន " + affectedCount + " គណនី) ដោយជោគជ័យ!");
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/delete/{id}")
    public String deleteAccount(@PathVariable Long id, HttpSession session, RedirectAttributes redirectAttributes) {
        Long myId = (Long) session.getAttribute("ACCOUNT_ID");
        if (id.equals(myId)) {
            redirectAttributes.addFlashAttribute("error", "មិនអាចលុបគណនីផ្ទាល់ខ្លួនបានទេ!");
            return "redirect:/admin/accounts";
        }
        accountRepository.deleteById(id);
        redirectAttributes.addFlashAttribute("successMessage", "បានលុបគណនីដោយជោគជ័យ!");
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/toggle-vocabulary/{id}")
    public String toggleVocabularyPermission(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        Optional<Account> accOpt = accountRepository.findById(id);
        if (accOpt.isPresent()) {
            Account acc = accOpt.get();
            boolean current = Boolean.TRUE.equals(acc.getVocabularyPermission());
            acc.setVocabularyPermission(!current);
            accountRepository.save(acc);
            String state = !current ? "បានបើកសិទ្ធិប្រើប្រាស់វាក្យសព្ទ" : "បានបិទសិទ្ធិប្រើប្រាស់វាក្យសព្ទ";
            redirectAttributes.addFlashAttribute("successMessage", state + " សម្រាប់ «" + acc.getFullName() + "» ដោយជោគជ័យ!");
        }
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/toggle-homeroom/{id}")
    public String toggleHomeroomPermission(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        Optional<Account> accOpt = accountRepository.findById(id);
        if (accOpt.isPresent()) {
            Account acc = accOpt.get();
            boolean current = Boolean.TRUE.equals(acc.getHomeroomPermission());
            acc.setHomeroomPermission(!current);
            accountRepository.save(acc);
            String state = !current ? "បានបើកសិទ្ធិគ្រូបន្ទុកថ្នាក់" : "បានបិទសិទ្ធិគ្រូបន្ទុកថ្នាក់";
            redirectAttributes.addFlashAttribute("successMessage", state + " សម្រាប់ «" + acc.getFullName() + "» ដោយជោគជ័យ!");
        }
        return "redirect:/admin/accounts";
    }

    @PostMapping("/accounts/reset-homeroom-class/{id}")
    public String resetHomeroomAssignedClass(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        Optional<Account> accOpt = accountRepository.findById(id);
        if (accOpt.isPresent()) {
            Account acc = accOpt.get();
            acc.setHomeroomAssignedClass(null);
            accountRepository.save(acc);
            redirectAttributes.addFlashAttribute("successMessage",
                    "🔓 បានដោះសោថ្នាក់កាន់បន្ទុកសម្រាប់ «" + acc.getFullName() + "» រួចរាល់ — គ្រូអាចចូលជ្រើសរើសថ្នាក់កាន់បន្ទុកថ្មីបានហើយ!");
        }
        return "redirect:/admin/accounts";
    }

    // ================= Admin Direct Teacher Account Inspection (Impersonation) =================

    private String sanitizeAdminReturnUrl(String url) {
        if (url == null) return "/admin/accounts";
        String clean = url.trim();
        if (clean.startsWith("/admin") && !clean.startsWith("//") && !clean.contains("\n") && !clean.contains("\r")) {
            return clean;
        }
        return "/admin/accounts";
    }

    private String sanitizeTeacherTargetPath(String targetPath) {
        if (targetPath == null || targetPath.trim().isEmpty()) return "/";
        String clean = targetPath.trim();
        if (clean.startsWith("/") && !clean.startsWith("//") && !clean.startsWith("/admin")
                && !clean.contains("\n") && !clean.contains("\r")) {
            return clean;
        }
        return "/";
    }

    private Account resolveVerifiedAdmin(HttpSession session) {
        Long adminId = (Long) session.getAttribute("IMPERSONATOR_ADMIN_ID");
        if (adminId == null && "ADMIN".equalsIgnoreCase((String) session.getAttribute("ACCOUNT_ROLE"))) {
            adminId = (Long) session.getAttribute("ACCOUNT_ID");
        }
        if (adminId == null) return null;
        Optional<Account> opt = accountRepository.findById(adminId);
        if (opt.isEmpty()) return null;
        Account admin = opt.get();
        if (!"ADMIN".equalsIgnoreCase(admin.getRole()) || Boolean.FALSE.equals(admin.getActive())) {
            return null;
        }
        return admin;
    }

    @PostMapping("/accounts/impersonate/{id}")
    public String impersonateTeacher(
            @PathVariable("id") Long id,
            @RequestParam(value = "returnUrl", required = false) String returnUrl,
            @RequestParam(value = "targetPath", required = false) String targetPath,
            HttpServletRequest request,
            HttpServletResponse response,
            HttpSession session,
            RedirectAttributes redirectAttributes) {

        Account admin = resolveVerifiedAdmin(session);
        if (admin == null) {
            return "redirect:/login";
        }

        if (id == null || id.equals(admin.getId())) {
            redirectAttributes.addFlashAttribute("error", "អ្នកកំពុងស្ថិតក្នុងគណនី Admin ផ្ទាល់ខ្លួនស្រាប់ហើយ!");
            return "redirect:/admin/accounts";
        }

        Optional<Account> targetOpt = accountRepository.findById(id);
        if (targetOpt.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "រកមិនឃើញគណនីគ្រូដែលត្រូវចូលត្រួតពិនិត្យទេ!");
            return "redirect:/admin/accounts";
        }
        Account target = targetOpt.get();

        // Preserve original Admin info & return URL even when quick-switching from Teacher A to Teacher B
        if (session.getAttribute("IMPERSONATOR_ADMIN_ID") == null) {
            session.setAttribute("IMPERSONATOR_ADMIN_ID", admin.getId());
            session.setAttribute("IMPERSONATOR_ADMIN_NAME", admin.getFullName());
            session.setAttribute("IMPERSONATOR_ADMIN_USERNAME", admin.getUsername());
            session.setAttribute("IMPERSONATOR_RETURN_URL", sanitizeAdminReturnUrl(returnUrl));
        } else if (returnUrl != null && !returnUrl.trim().isEmpty()) {
            session.setAttribute("IMPERSONATOR_RETURN_URL", sanitizeAdminReturnUrl(returnUrl));
        }

        // Switch active session to target teacher (keep REMEMBER_ACCOUNT_ID cookie belonging to Admin!)
        session.removeAttribute("loggedInStudent");
        session.removeAttribute("IS_EXTERNAL_LEARNER");
        session.removeAttribute("loggedInExternalLearner");
        session.removeAttribute("LAST_SELECTED_CLASS");
        session.removeAttribute("STUDENT_SORT_MODE");

        session.setAttribute("ACTIVE_USER_MODE", "TEACHER");
        session.setAttribute("ACCOUNT_ID", target.getId());
        session.setAttribute("ACCOUNT_ROLE", target.getRole() != null ? target.getRole() : "TEACHER");
        session.setAttribute("ACCOUNT_NAME", target.getFullName() != null ? target.getFullName() : target.getUsername());
        session.setAttribute("ACCOUNT_USERNAME", target.getUsername());
        boolean canAccessVocab = PhonicsController.isAuthorizedForPhonics(target);
        session.setAttribute("VOCABULARY_PERMISSION", canAccessVocab);
        boolean canAccessHomeroom = Boolean.TRUE.equals(target.getHomeroomPermission())
                || "ADMIN".equalsIgnoreCase(target.getRole());
        session.setAttribute("HOMEROOM_PERMISSION", canAccessHomeroom);
        if (target.getCurrentAcademicYear() != null && !target.getCurrentAcademicYear().trim().isEmpty()) {
            session.setAttribute("CURRENT_ACADEMIC_YEAR", target.getCurrentAcademicYear().trim());
        } else {
            session.setAttribute("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧");
        }

        boolean isHttps = request.isSecure() || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
        ResponseCookie inspectCookie = ResponseCookie.from("CMS_ADMIN_INSPECT", "1")
                .httpOnly(false)
                .secure(isHttps)
                .path("/")
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, inspectCookie.toString());

        String safeTarget = sanitizeTeacherTargetPath(targetPath);
        if ("/homeroom".equals(safeTarget) && !canAccessHomeroom) {
            safeTarget = "/";
        }
        return "redirect:" + safeTarget;
    }

    @RequestMapping(value = "/impersonate/exit", method = {RequestMethod.GET, RequestMethod.POST})
    public String exitImpersonation(
            @RequestParam(value = "returnUrl", required = false) String returnUrl,
            HttpServletResponse response,
            HttpSession session,
            RedirectAttributes redirectAttributes) {

        Long adminId = (Long) session.getAttribute("IMPERSONATOR_ADMIN_ID");
        String savedReturn = (String) session.getAttribute("IMPERSONATOR_RETURN_URL");
        String finalReturn = sanitizeAdminReturnUrl(
                (returnUrl != null && !returnUrl.trim().isEmpty()) ? returnUrl : savedReturn
        );

        ResponseCookie clearInspect = ResponseCookie.from("CMS_ADMIN_INSPECT", "")
                .httpOnly(false)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, clearInspect.toString());

        if (adminId == null) {
            if ("ADMIN".equalsIgnoreCase((String) session.getAttribute("ACCOUNT_ROLE"))) {
                return "redirect:" + finalReturn;
            }
            return "redirect:/login";
        }

        Optional<Account> adminOpt = accountRepository.findById(adminId);
        if (adminOpt.isEmpty() || !"ADMIN".equalsIgnoreCase(adminOpt.get().getRole())
                || Boolean.FALSE.equals(adminOpt.get().getActive())) {
            session.invalidate();
            return "redirect:/login";
        }

        Account admin = adminOpt.get();
        session.setAttribute("ACCOUNT_ID", admin.getId());
        session.setAttribute("ACCOUNT_ROLE", "ADMIN");
        session.setAttribute("ACCOUNT_NAME", admin.getFullName());
        session.setAttribute("ACCOUNT_USERNAME", admin.getUsername());
        session.setAttribute("VOCABULARY_PERMISSION", true);
        session.setAttribute("HOMEROOM_PERMISSION", true);
        if (admin.getCurrentAcademicYear() != null && !admin.getCurrentAcademicYear().trim().isEmpty()) {
            session.setAttribute("CURRENT_ACADEMIC_YEAR", admin.getCurrentAcademicYear().trim());
        } else {
            session.setAttribute("CURRENT_ACADEMIC_YEAR", "២០២៦-២០២៧");
        }
        session.removeAttribute("IMPERSONATOR_ADMIN_ID");
        session.removeAttribute("IMPERSONATOR_ADMIN_NAME");
        session.removeAttribute("IMPERSONATOR_ADMIN_USERNAME");
        session.removeAttribute("IMPERSONATOR_RETURN_URL");
        session.removeAttribute("LAST_SELECTED_CLASS");
        session.removeAttribute("STUDENT_SORT_MODE");

        redirectAttributes.addFlashAttribute("successMessage", "✅ បានត្រឡប់មកផ្ទាំងអ្នកគ្រប់គ្រង (Admin) វិញដោយជោគជ័យ!");
        return "redirect:" + finalReturn;
    }

    @GetMapping("/api/impersonation-status")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> getImpersonationStatus(HttpSession session) {
        Long impAdminId = (Long) session.getAttribute("IMPERSONATOR_ADMIN_ID");
        if (impAdminId == null) {
            return ResponseEntity.ok(Map.of("impersonating", false));
        }

        Optional<Account> adminOpt = accountRepository.findById(impAdminId);
        if (adminOpt.isEmpty() || !"ADMIN".equalsIgnoreCase(adminOpt.get().getRole())
                || Boolean.FALSE.equals(adminOpt.get().getActive())) {
            return ResponseEntity.ok(Map.of("impersonating", false));
        }

        Long teacherId = (Long) session.getAttribute("ACCOUNT_ID");
        Account teacher = teacherId != null ? accountRepository.findById(teacherId).orElse(null) : null;

        List<Map<String, Object>> teachers = new java.util.ArrayList<>();
        try {
            List<Account> all = accountRepository.findAll();
            all.sort((a, b) -> {
                String na = a.getFullName() != null ? a.getFullName() : (a.getUsername() != null ? a.getUsername() : "");
                String nb = b.getFullName() != null ? b.getFullName() : (b.getUsername() != null ? b.getUsername() : "");
                return na.compareToIgnoreCase(nb);
            });
            for (Account acc : all) {
                if (acc.getId() == null || acc.getId().equals(impAdminId)) continue;
                if ("ADMIN".equalsIgnoreCase(acc.getRole())) continue;
                Map<String, Object> item = new java.util.LinkedHashMap<>();
                item.put("id", acc.getId());
                item.put("fullName", acc.getFullName() != null ? acc.getFullName() : acc.getUsername());
                item.put("username", acc.getUsername() != null ? acc.getUsername() : "");
                item.put("subject", acc.getSubject() != null ? acc.getSubject() : "");
                item.put("homeroom", Boolean.TRUE.equals(acc.getHomeroomPermission()));
                item.put("active", !Boolean.FALSE.equals(acc.getActive()));
                teachers.add(item);
            }
        } catch (Exception ignored) {}

        Map<String, Object> res = new java.util.LinkedHashMap<>();
        res.put("impersonating", true);
        res.put("adminName", adminOpt.get().getFullName());
        res.put("teacherId", teacherId);
        res.put("teacherName", teacher != null && teacher.getFullName() != null ? teacher.getFullName() : session.getAttribute("ACCOUNT_NAME"));
        res.put("teacherUsername", teacher != null ? teacher.getUsername() : session.getAttribute("ACCOUNT_USERNAME"));
        res.put("teacherSubject", teacher != null && teacher.getSubject() != null ? teacher.getSubject() : "");
        res.put("hasHomeroom", teacher != null && (Boolean.TRUE.equals(teacher.getHomeroomPermission()) || "ADMIN".equalsIgnoreCase(teacher.getRole())));
        res.put("isActive", teacher == null || !Boolean.FALSE.equals(teacher.getActive()));
        res.put("returnUrl", sanitizeAdminReturnUrl((String) session.getAttribute("IMPERSONATOR_RETURN_URL")));
        res.put("teachers", teachers);
        return ResponseEntity.ok(res);
    }

    // ================= Feedback Management (មតិកែលម្អប្រព័ន្ធ) =================

    @GetMapping("/feedbacks")
    public String feedbacks(@RequestParam(value = "status", required = false) String status, Model model) {
        List<Feedback> list = List.of();
        long total = 0, pending = 0, inProgress = 0, resolved = 0;
        try {
            if (status != null && !status.trim().isEmpty() && !status.equalsIgnoreCase("ALL")) {
                list = feedbackRepository.findByStatusOrderByCreatedAtDesc(status.trim());
            } else {
                list = feedbackRepository.findAllByOrderByCreatedAtDesc();
                status = "ALL";
            }
            total = feedbackRepository.count();
            pending = feedbackRepository.countByStatus("PENDING");
            inProgress = feedbackRepository.countByStatus("IN_PROGRESS");
            resolved = feedbackRepository.countByStatus("RESOLVED");
        } catch (Exception ignored) {}

        model.addAttribute("feedbacks", list);
        model.addAttribute("selectedStatus", status != null ? status : "ALL");
        model.addAttribute("totalCount", total);
        model.addAttribute("pendingCount", pending);
        model.addAttribute("inProgressCount", inProgress);
        model.addAttribute("resolvedCount", resolved);

        return "admin/feedbacks";
    }

    @PostMapping("/feedbacks/{id}/status")
    public String updateFeedbackStatus(@PathVariable("id") Long id,
                                       @RequestParam("status") String newStatus,
                                       RedirectAttributes redirectAttributes) {
        Optional<Feedback> fbOpt = feedbackRepository.findById(id);
        if (fbOpt.isPresent()) {
            Feedback fb = fbOpt.get();
            fb.setStatus(newStatus);
            fb.setUpdatedAt(LocalDateTime.now());
            feedbackRepository.save(fb);
            redirectAttributes.addFlashAttribute("successMessage", "បានធ្វើបច្ចុប្បន្នភាពស្ថានភាពទៅជា «" + fb.getStatusKhmer() + "» ដោយជោគជ័យ!");
        }
        return "redirect:/admin/feedbacks";
    }

    @PostMapping("/feedbacks/{id}/reply")
    public String replyFeedback(@PathVariable("id") Long id,
                                @RequestParam("adminReply") String adminReply,
                                @RequestParam(value = "status", required = false) String status,
                                HttpSession session,
                                RedirectAttributes redirectAttributes) {
        Optional<Feedback> fbOpt = feedbackRepository.findById(id);
        if (fbOpt.isPresent()) {
            Feedback fb = fbOpt.get();
            fb.setAdminReply(adminReply != null ? adminReply.trim() : "");
            fb.setAdminReplyBy((String) session.getAttribute("ACCOUNT_NAME"));
            fb.setRepliedAt(LocalDateTime.now());
            fb.setUpdatedAt(LocalDateTime.now());
            if (status != null && !status.trim().isEmpty()) {
                fb.setStatus(status.trim());
            }
            feedbackRepository.save(fb);
            redirectAttributes.addFlashAttribute("successMessage", "បានឆ្លើយតបមតិកែលម្អដោយជោគជ័យ!");
        }
        return "redirect:/admin/feedbacks";
    }

    @PostMapping("/feedbacks/{id}/delete")
    public String deleteFeedback(@PathVariable("id") Long id, RedirectAttributes redirectAttributes) {
        if (feedbackRepository.existsById(id)) {
            feedbackRepository.deleteById(id);
            redirectAttributes.addFlashAttribute("successMessage", "បានលុបមតិកែលម្អដោយជោគជ័យ!");
        }
        return "redirect:/admin/feedbacks";
    }

    // ================= Database Backup & Restore =================

    @GetMapping("/backup/download")
    public ResponseEntity<byte[]> downloadBackup() {
        try {
            String sql = backupRestoreService.generateSqlBackup();
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
            String filename = "classroom_backup_" + timestamp + ".sql";

            byte[] bytes = sql.getBytes(StandardCharsets.UTF_8);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
            headers.add(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"");
            headers.setContentLength(bytes.length);

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(bytes);
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(("/* Backup Error: " + e.getMessage() + " */").getBytes(StandardCharsets.UTF_8));
        }
    }

    @PostMapping("/backup/restore")
    public String restoreBackup(
            @RequestParam("sqlFile") MultipartFile sqlFile,
            RedirectAttributes redirectAttributes) {
        if (sqlFile == null || sqlFile.isEmpty()) {
            redirectAttributes.addFlashAttribute("errorMessage", "សូមជ្រើសរើសឯកសារ Backup SQL ជាមុនសិន!");
            return "redirect:/admin";
        }

        try {
            String sqlContent = new String(sqlFile.getBytes(), StandardCharsets.UTF_8);
            BackupRestoreService.RestoreResult result = backupRestoreService.restoreFromSql(sqlContent);
            if (result.errorCount > 0) {
                redirectAttributes.addFlashAttribute("successMessage",
                        "បានបញ្ចូលទិន្នន័យ Restore រួចរាល់! (" + result.executedCount + " statements ជោគជ័យ, " + result.errorCount + " warnings)");
            } else {
                redirectAttributes.addFlashAttribute("successMessage",
                        "🎉 បានបញ្ចូលទិន្នន័យ Restore ជោគជ័យ ១០០%! (សរុប " + result.executedCount + " statements)");
            }
        } catch (Exception e) {
            redirectAttributes.addFlashAttribute("errorMessage", "កំហុសក្នុងការ Restore ទិន្នន័យ៖ " + e.getMessage());
        }
        return "redirect:/admin";
    }

    // ================= External English Learners (Admin-Only) =================

    @GetMapping("/english-learners")
    public String englishLearnersPage(Model model) {
        List<ExternalLearner> learners = externalLearnerRepository != null
                ? externalLearnerRepository.findAllByOrderByIdDesc()
                : List.of();

        long totalPhonicsItems = 209;
        try {
            if (phonicsItemRepository != null) {
                long c = phonicsItemRepository.findByActiveTrueOrderByPhonicsLevelAscItemNumberAsc().size();
                if (c > 0) totalPhonicsItems = c;
            }
        } catch (Exception ignored) {}

        long totalVocabWords = 1057;
        try {
            if (vocabularyWordRepository != null) {
                long g10 = vocabularyWordRepository.countByGradeLevelAndActiveTrue(10);
                long g11 = vocabularyWordRepository.countByGradeLevelAndActiveTrue(11);
                long g12 = vocabularyWordRepository.countByGradeLevelAndActiveTrue(12);
                if (g10 + g11 + g12 > 0) totalVocabWords = g10 + g11 + g12;
            }
        } catch (Exception ignored) {}

        List<Map<String, Object>> learnerRows = new java.util.ArrayList<>();
        long activeCount = 0;

        for (ExternalLearner ext : learners) {
            if (!Boolean.FALSE.equals(ext.getActive())) {
                activeCount++;
            }
            Long virtualId = ext.getVirtualStudentId();

            List<StudentPhonicsProgress> phonicsProg = (studentPhonicsProgressRepository != null)
                    ? studentPhonicsProgressRepository.findByStudentId(virtualId)
                    : List.of();
            long phonicsMastered = phonicsProg.stream().filter(p -> Boolean.TRUE.equals(p.getMastered())).count();
            long phonicsListen = phonicsProg.stream().filter(p -> Boolean.TRUE.equals(p.getListeningCompleted())).count();
            long phonicsRead = phonicsProg.stream().filter(p -> Boolean.TRUE.equals(p.getReadingCompleted())).count();
            long phonicsSpeak = phonicsProg.stream().filter(p -> Boolean.TRUE.equals(p.getSpeakingCompleted())).count();
            long phonicsWrite = phonicsProg.stream().filter(p -> Boolean.TRUE.equals(p.getWritingCompleted())).count();
            int phonicsPercent = (int) Math.round(((double) phonicsMastered / Math.max(1, totalPhonicsItems)) * 100.0);

            List<StudentVocabularyProgress> vocabProg = (studentVocabularyProgressRepository != null)
                    ? studentVocabularyProgressRepository.findByStudentId(virtualId)
                    : List.of();
            long vocabMastered = vocabProg.stream().filter(p -> Boolean.TRUE.equals(p.getMastered())).count();
            int vocabPercent = (int) Math.round(((double) vocabMastered / Math.max(1, totalVocabWords)) * 100.0);

            Map<String, Object> row = new java.util.LinkedHashMap<>();
            row.put("learner", ext);
            row.put("phonicsMastered", phonicsMastered);
            row.put("phonicsTotal", totalPhonicsItems);
            row.put("phonicsPercent", phonicsPercent);
            row.put("phonicsListen", phonicsListen);
            row.put("phonicsRead", phonicsRead);
            row.put("phonicsSpeak", phonicsSpeak);
            row.put("phonicsWrite", phonicsWrite);
            row.put("vocabMastered", vocabMastered);
            row.put("vocabTotal", totalVocabWords);
            row.put("vocabPercent", vocabPercent);
            learnerRows.add(row);
        }

        long pendingFb = 0;
        try {
            pendingFb = feedbackRepository.countByStatus("PENDING");
        } catch (Exception ignored) {}

        model.addAttribute("learners", learners);
        model.addAttribute("learnerRows", learnerRows);
        model.addAttribute("totalLearners", learners.size());
        model.addAttribute("activeLearners", activeCount);
        model.addAttribute("pendingFeedbacks", pendingFb);
        return "admin/english-learners";
    }

    @PostMapping("/english-learners/add")
    public String addExternalLearner(
            @RequestParam("fullName") String fullName,
            @RequestParam(value = "gender", defaultValue = "ប្រុស") String gender,
            @RequestParam("learnerCode") String learnerCode,
            @RequestParam(value = "phone", required = false) String phone,
            @RequestParam(value = "note", required = false) String note,
            @RequestParam(value = "allowPhonics", defaultValue = "false") boolean allowPhonics,
            @RequestParam(value = "allowVocabulary", defaultValue = "false") boolean allowVocabulary,
            RedirectAttributes redirectAttributes) {

        if (externalLearnerRepository == null) {
            return "redirect:/admin/english-learners";
        }

        String cleanName = fullName != null ? fullName.trim() : "";
        String cleanCode = learnerCode != null ? learnerCode.trim() : "";

        if (cleanName.isEmpty() || cleanCode.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "សូមបំពេញឈ្មោះ និងលេខកូដចូលរៀនឱ្យបានត្រឹមត្រូវ!");
            return "redirect:/admin/english-learners";
        }

        if (externalLearnerRepository.findByLearnerCodeIgnoreCase(cleanCode).isPresent()
                || studentRepository.findAll().stream().anyMatch(s -> s.getStudentCode() != null && s.getStudentCode().trim().equalsIgnoreCase(cleanCode))) {
            redirectAttributes.addFlashAttribute("error", "លេខកូដ «" + cleanCode + "» មានរួចហើយ សូមជ្រើសរើសលេខកូដផ្សេង!");
            return "redirect:/admin/english-learners";
        }

        ExternalLearner ext = new ExternalLearner();
        ext.setFullName(cleanName);
        ext.setGender(gender);
        ext.setLearnerCode(cleanCode);
        ext.setPhone(phone != null ? phone.trim() : "");
        ext.setNote(note != null ? note.trim() : "");
        ext.setAllowPhonics(allowPhonics);
        ext.setAllowVocabulary(allowVocabulary);
        ext.setActive(true);
        ext.setCreatedAt(LocalDateTime.now());
        externalLearnerRepository.save(ext);

        redirectAttributes.addFlashAttribute("successMessage", "✅ បានបញ្ចូលអ្នករៀនក្រៅថ្នាក់ «" + cleanName + "» (កូដ៖ " + cleanCode + ") ដោយជោគជ័យ!");
        return "redirect:/admin/english-learners";
    }

    @PostMapping("/english-learners/edit")
    public String editExternalLearner(
            @RequestParam("id") Long id,
            @RequestParam("fullName") String fullName,
            @RequestParam(value = "gender", defaultValue = "ប្រុស") String gender,
            @RequestParam("learnerCode") String learnerCode,
            @RequestParam(value = "phone", required = false) String phone,
            @RequestParam(value = "note", required = false) String note,
            @RequestParam(value = "allowPhonics", defaultValue = "false") boolean allowPhonics,
            @RequestParam(value = "allowVocabulary", defaultValue = "false") boolean allowVocabulary,
            RedirectAttributes redirectAttributes) {

        if (externalLearnerRepository == null) {
            return "redirect:/admin/english-learners";
        }

        Optional<ExternalLearner> opt = externalLearnerRepository.findById(id);
        if (opt.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "រកមិនឃើញគណនីអ្នករៀននេះទេ!");
            return "redirect:/admin/english-learners";
        }

        String cleanName = fullName != null ? fullName.trim() : "";
        String cleanCode = learnerCode != null ? learnerCode.trim() : "";

        Optional<ExternalLearner> existingCode = externalLearnerRepository.findByLearnerCodeIgnoreCase(cleanCode);
        if (existingCode.isPresent() && !existingCode.get().getId().equals(id)) {
            redirectAttributes.addFlashAttribute("error", "លេខកូដ «" + cleanCode + "» ត្រូវបានប្រើប្រាស់រួចហើយ!");
            return "redirect:/admin/english-learners";
        }

        ExternalLearner ext = opt.get();
        ext.setFullName(cleanName);
        ext.setGender(gender);
        ext.setLearnerCode(cleanCode);
        ext.setPhone(phone != null ? phone.trim() : "");
        ext.setNote(note != null ? note.trim() : "");
        ext.setAllowPhonics(allowPhonics);
        ext.setAllowVocabulary(allowVocabulary);
        externalLearnerRepository.save(ext);

        redirectAttributes.addFlashAttribute("successMessage", "✅ បានកែប្រែព័ត៌មានអ្នករៀន «" + cleanName + "» ដោយជោគជ័យ!");
        return "redirect:/admin/english-learners";
    }

    @PostMapping("/english-learners/toggle-status/{id}")
    public String toggleExternalLearnerStatus(@PathVariable("id") Long id, RedirectAttributes redirectAttributes) {
        if (externalLearnerRepository != null) {
            externalLearnerRepository.findById(id).ifPresent(ext -> {
                boolean next = Boolean.FALSE.equals(ext.getActive());
                ext.setActive(next);
                externalLearnerRepository.save(ext);
                redirectAttributes.addFlashAttribute("successMessage",
                        (next ? "🔓 បានបើកដំណើរការគណនី «" : "🔒 បានផ្អាកដំណើរការគណនី «") + ext.getFullName() + "» រួចរាល់!");
            });
        }
        return "redirect:/admin/english-learners";
    }

    @PostMapping("/english-learners/toggle-phonics/{id}")
    public String toggleExternalLearnerPhonics(@PathVariable("id") Long id, RedirectAttributes redirectAttributes) {
        if (externalLearnerRepository != null) {
            externalLearnerRepository.findById(id).ifPresent(ext -> {
                boolean next = Boolean.FALSE.equals(ext.getAllowPhonics());
                ext.setAllowPhonics(next);
                externalLearnerRepository.save(ext);
                redirectAttributes.addFlashAttribute("successMessage",
                        "បានកែប្រែសិទ្ធិរៀនប្រកបអង់គ្លេស (Phonics L1–L5) សម្រាប់ «" + ext.getFullName() + "»!");
            });
        }
        return "redirect:/admin/english-learners";
    }

    @PostMapping("/english-learners/toggle-vocab/{id}")
    public String toggleExternalLearnerVocab(@PathVariable("id") Long id, RedirectAttributes redirectAttributes) {
        if (externalLearnerRepository != null) {
            externalLearnerRepository.findById(id).ifPresent(ext -> {
                boolean next = Boolean.FALSE.equals(ext.getAllowVocabulary());
                ext.setAllowVocabulary(next);
                externalLearnerRepository.save(ext);
                redirectAttributes.addFlashAttribute("successMessage",
                        "បានកែប្រែសិទ្ធិរៀនវាក្យសព្ទ (Vocab ថ្នាក់ទី១០-១២) សម្រាប់ «" + ext.getFullName() + "»!");
            });
        }
        return "redirect:/admin/english-learners";
    }

    @PostMapping("/english-learners/delete/{id}")
    public String deleteExternalLearner(@PathVariable("id") Long id, RedirectAttributes redirectAttributes) {
        if (externalLearnerRepository != null) {
            externalLearnerRepository.findById(id).ifPresent(ext -> {
                Long virtualId = ext.getVirtualStudentId();
                try {
                    if (studentPhonicsProgressRepository != null) {
                        studentPhonicsProgressRepository.deleteByStudentId(virtualId);
                    }
                    if (studentVocabularyProgressRepository != null) {
                        studentVocabularyProgressRepository.deleteByStudentId(virtualId);
                    }
                } catch (Exception ignored) {}
                externalLearnerRepository.deleteById(id);
                redirectAttributes.addFlashAttribute("successMessage", "🗑️ បានលុបគណនីអ្នករៀនក្រៅថ្នាក់ «" + ext.getFullName() + "» រួចរាល់!");
            });
        }
        return "redirect:/admin/english-learners";
    }
}
