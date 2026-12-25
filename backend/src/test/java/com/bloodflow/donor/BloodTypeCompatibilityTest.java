package com.bloodflow.donor;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

class BloodTypeCompatibilityTest {

    @Test
    void returnsCompatibleDonorTypesForEveryRecipientType() {
        Map<BloodType, Set<BloodType>> expected = Map.of(
                BloodType.O_NEGATIVE, Set.of(BloodType.O_NEGATIVE),
                BloodType.O_POSITIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.O_POSITIVE),
                BloodType.A_NEGATIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.A_NEGATIVE),
                BloodType.A_POSITIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.O_POSITIVE,
                        BloodType.A_NEGATIVE,
                        BloodType.A_POSITIVE),
                BloodType.B_NEGATIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.B_NEGATIVE),
                BloodType.B_POSITIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.O_POSITIVE,
                        BloodType.B_NEGATIVE,
                        BloodType.B_POSITIVE),
                BloodType.AB_NEGATIVE, Set.of(
                        BloodType.O_NEGATIVE,
                        BloodType.A_NEGATIVE,
                        BloodType.B_NEGATIVE,
                        BloodType.AB_NEGATIVE),
                BloodType.AB_POSITIVE, Set.of(BloodType.values())
        );

        expected.forEach((recipient, compatibleDonors) ->
                assertEquals(
                        compatibleDonors,
                        Set.copyOf(BloodTypeCompatibility.compatibleDonorTypes(recipient)),
                        "Unexpected compatible donors for " + recipient));
    }
}
