package com.nubb.classroom.config;

import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AuthInterceptor authInterceptor;

    public WebConfig(AuthInterceptor authInterceptor) {
        this.authInterceptor = authInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns("/login", "/logout", "/css/**", "/js/**", "/images/**", "/icons/**", "/manifest.json", "/sw.js", "/favicon.ico", "/uploads/**", "/docs/**", "/download/**", "/guide", "/teacher-guide", "/error", "/api/pdf/**");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        java.io.File uploadsDir = new java.io.File("uploads").getAbsoluteFile();
        String absoluteUploads = uploadsDir.toURI().toString();

        registry.addResourceHandler("/images/**")
                .addResourceLocations("classpath:/static/images/")
                .setCacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic());

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(
                        absoluteUploads,
                        "file:./uploads/",
                        "file:uploads/",
                        "file:/app/uploads/",
                        "classpath:/static/uploads/"
                );
    }
}
