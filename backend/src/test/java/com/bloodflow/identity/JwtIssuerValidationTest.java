package com.bloodflow.identity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.util.Base64;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;

class JwtIssuerValidationTest {

    private final SecurityConfiguration configuration = new SecurityConfiguration();
    private final String secret = Base64.getEncoder().encodeToString(new byte[32]);

    @Test
    void acceptsTokensFromBloodflowIssuer() {
        var key = configuration.jwtSecretKey(secret);
        JwtEncoder encoder = configuration.jwtEncoder(key);
        var decoder = configuration.jwtDecoder(key);

        String token = createToken(encoder, "bloodflow");

        assertEquals("user@example.com", decoder.decode(token).getSubject());
    }

    @Test
    void rejectsTokensFromAnotherIssuer() {
        var key = configuration.jwtSecretKey(secret);
        JwtEncoder encoder = configuration.jwtEncoder(key);
        var decoder = configuration.jwtDecoder(key);

        String token = createToken(encoder, "another-service");

        assertThrows(JwtException.class, () -> decoder.decode(token));
    }

    private String createToken(JwtEncoder encoder, String issuer) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(60))
                .subject("user@example.com")
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
