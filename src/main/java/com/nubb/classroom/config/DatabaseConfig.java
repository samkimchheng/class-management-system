package com.nubb.classroom.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.net.URI;

@Configuration
public class DatabaseConfig {

    @Bean
    @Primary
    public DataSource dataSource() {
        String dbUrl = System.getenv("DATABASE_URL");
        if (dbUrl == null || dbUrl.trim().isEmpty()) {
            dbUrl = System.getenv("SPRING_DATASOURCE_URL");
        }

        // Check if PostgreSQL URL is provided via environment variables (e.g., on Render or Supabase)
        if (dbUrl != null && !dbUrl.trim().isEmpty() && (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://") || dbUrl.startsWith("jdbc:postgresql://"))) {
            int maxAttempts = 5;
            for (int attempt = 1; attempt <= maxAttempts; attempt++) {
                HikariDataSource pgDs = tryConnectPostgres(dbUrl);
                if (pgDs != null) {
                    return pgDs;
                }
                if (attempt < maxAttempts) {
                    long backoffMs = attempt * 2000L;
                    System.err.println(">>> [DatabaseConfig] PostgreSQL attempt " + attempt + "/" + maxAttempts + " failed. Retrying in " + (backoffMs / 1000) + "s...");
                    try { Thread.sleep(backoffMs); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                }
            }
            if (!"true".equalsIgnoreCase(System.getenv("ALLOW_H2_FALLBACK"))) {
                throw new IllegalStateException("CRITICAL: Cloud PostgreSQL (DATABASE_URL) is configured but unreachable after " + maxAttempts
                        + " attempts. Refusing to silently fall back to ephemeral local H2 so teacher accounts and data are NEVER lost!");
            }
            System.err.println(">>> [DatabaseConfig] WARNING: ALLOW_H2_FALLBACK=true set. Falling back to local H2 database.");
        }

        // Local development or fallback: H2 embedded file database
        System.out.println(">>> [DatabaseConfig] Using local H2 file database (./data/classroomDB)...");
        HikariConfig h2Config = new HikariConfig();
        h2Config.setDriverClassName("org.h2.Driver");
        h2Config.setJdbcUrl("jdbc:h2:file:./data/classroomDB;DB_CLOSE_ON_EXIT=FALSE;AUTO_RECONNECT=TRUE");
        h2Config.setUsername("sa");
        h2Config.setPassword("");
        h2Config.setMaximumPoolSize(10);
        return new HikariDataSource(h2Config);
    }

    private HikariDataSource tryConnectPostgres(String dbUrl) {
        try {
            String jdbcUrl;
            String username = "";
            String password = "";

            if (dbUrl.startsWith("jdbc:postgresql://")) {
                jdbcUrl = dbUrl;
                username = System.getenv("SPRING_DATASOURCE_USERNAME") != null ? System.getenv("SPRING_DATASOURCE_USERNAME") : "postgres";
                password = System.getenv("SPRING_DATASOURCE_PASSWORD") != null ? System.getenv("SPRING_DATASOURCE_PASSWORD") : "";
            } else {
                URI uri = new URI(dbUrl.replace("postgresql://", "postgres://"));
                String host = uri.getHost();
                int port = uri.getPort() > 0 ? uri.getPort() : 5432;
                String path = uri.getPath();
                String dbName = (path != null && path.length() > 1) ? path.substring(1) : "classroom";

                if (uri.getUserInfo() != null) {
                    String[] userParts = uri.getUserInfo().split(":", 2);
                    username = userParts[0];
                    if (userParts.length > 1) {
                        password = userParts[1];
                    }
                }

                jdbcUrl = "jdbc:postgresql://" + host + ":" + port + "/" + dbName;
                if (uri.getQuery() != null && !uri.getQuery().isEmpty()) {
                    jdbcUrl += "?" + uri.getQuery();
                }
            }

            // Remote databases (e.g. Render, Supabase, Neon) require SSL
            if (!jdbcUrl.contains("sslmode=") && !jdbcUrl.contains("localhost") && !jdbcUrl.contains("127.0.0.1")) {
                jdbcUrl += (jdbcUrl.contains("?") ? "&" : "?") + "sslmode=require";
            }

            HikariConfig config = new HikariConfig();
            config.setDriverClassName("org.postgresql.Driver");
            config.setJdbcUrl(jdbcUrl);
            config.setUsername(username);
            config.setPassword(password);
            // Serverless PostgreSQL (Neon / Supabase) optimization:
            // minimumIdle=0 + keepaliveTime=0 lets Neon auto-suspend to 0 CU when idle, saving ~80-90% of monthly compute quota!
            config.setMaximumPoolSize(6);
            config.setMinimumIdle(0);
            config.setIdleTimeout(30000);
            config.setKeepaliveTime(0);
            config.setConnectionTimeout(20000); // 20 seconds to allow serverless Postgres cold-start wake-up
            config.setInitializationFailTimeout(20000);
            config.setMaxLifetime(240000); // 4 minutes (< Neon 5-min auto-suspend) to avoid stale closed sockets

            HikariDataSource ds = new HikariDataSource(config);

            // Validate connection immediately
            try (java.sql.Connection conn = ds.getConnection();
                 java.sql.Statement stmt = conn.createStatement()) {
                stmt.execute("SELECT 1");
                System.out.println(">>> [DatabaseConfig] SUCCESS: Connected and validated PostgreSQL database at " + jdbcUrl);
                return ds;
            } catch (Exception ex) {
                System.err.println(">>> [DatabaseConfig] Failed to validate PostgreSQL connection: " + ex.getMessage());
                try { ds.close(); } catch (Exception ignored) {}

                // If failed with sslmode=require, try once with sslmode=prefer
                if (jdbcUrl.contains("sslmode=require")) {
                    try {
                        String fallbackUrl = jdbcUrl.replace("sslmode=require", "sslmode=prefer");
                        config.setJdbcUrl(fallbackUrl);
                        HikariDataSource ds2 = new HikariDataSource(config);
                        try (java.sql.Connection conn2 = ds2.getConnection();
                             java.sql.Statement stmt2 = conn2.createStatement()) {
                            stmt2.execute("SELECT 1");
                            System.out.println(">>> [DatabaseConfig] SUCCESS with fallback sslmode=prefer!");
                            return ds2;
                        } catch (Exception ex2) {
                            try { ds2.close(); } catch (Exception ignored) {}
                        }
                    } catch (Exception ignored) {}
                }
                return null;
            }
        } catch (Exception e) {
            System.err.println(">>> [DatabaseConfig] Error configuring PostgreSQL: " + e.getMessage());
            return null;
        }
    }
}
