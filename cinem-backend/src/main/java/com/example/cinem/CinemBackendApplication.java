package com.example.cinem;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class CinemBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(CinemBackendApplication.class, args);
	}

}
