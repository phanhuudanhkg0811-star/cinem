package com.example.cinem.common.config;

import com.example.cinem.common.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Value("${cinem.cors.allowed-origins:http://localhost:5173,http://localhost:3000}")
    private String allowedOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/v1/auth/me",
                                "/api/v1/auth/me",
                                "/v1/bookings/my-orders",
                                "/api/v1/bookings/my-orders",
                                "/v1/fnb/my-orders",
                                "/api/v1/fnb/my-orders",
                                "/v1/tickets/**",
                                "/api/v1/tickets/**",
                                "/v1/loyalty/**",
                                "/api/v1/loyalty/**",
                                // Stored CinemBot history is per account; /bot/chat stays public.
                                "/bot/history",
                                "/api/bot/history",
                                "/v1/bot/history",
                                "/api/v1/bot/history"
                        ).authenticated()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/v1/movies/*/reviews",
                                "/api/v1/movies/*/reviews"
                        ).authenticated()
                        .requestMatchers(
                                "/v1/auth/**",
                                "/api/v1/auth/**",
                                "/v1/fnb/**",
                                "/api/v1/fnb/**",
                                "/v1/showtimes/**",
                                "/api/v1/showtimes/**",
                                "/v1/bookings/**",
                                "/api/v1/bookings/**",
                                "/v1/payments/**",
                                "/api/v1/payments/**",
                                "/v1/movies/**",
                                "/api/v1/movies/**",
                                "/v1/promotions/landing",
                                "/api/v1/promotions/landing",
                                "/v1/landing/hero-slides",
                                "/api/v1/landing/hero-slides",
                                "/bot/**",
                                "/api/bot/**",
                                "/v1/bot/**",
                                "/api/v1/bot/**",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html"
                        ).permitAll()
                        .requestMatchers(HttpMethod.POST, "/v1/public/pricing/quote", "/api/v1/public/pricing/quote")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/v1/movies/**", "/v1/showtimes/**", "/v1/rooms/**").permitAll()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            response.setCharacterEncoding("UTF-8");
                            String json = "{\"success\":false,\"message\":\"Yêu cầu cần xác thực (Token không hợp lệ hoặc đã hết hạn).\",\"data\":null,\"timestamp\":\"" + Instant.now() + "\"}";
                            response.getWriter().write(json);
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            response.setCharacterEncoding("UTF-8");
                            String json = "{\"success\":false,\"message\":\"Bạn không có quyền truy cập tài nguyên này.\",\"data\":null,\"timestamp\":\"" + Instant.now() + "\"}";
                            response.getWriter().write(json);
                        })
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();

        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept", "X-Requested-With", "Origin", "Idempotency-Key"));
        configuration.setExposedHeaders(List.of("Authorization", "Set-Cookie"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
