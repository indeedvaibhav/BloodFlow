package com.bloodflow;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "BLOODFLOW_DB_PASSWORD", matches = ".+")
class BloodflowScaffoldApplicationTests {

	@Test
	void contextLoads() {
	}

}
