package com.bloodflow.donor;

import java.util.Arrays;
import java.util.List;

public final class BloodTypeCompatibility {

    private BloodTypeCompatibility() {
    }

    public static boolean canDonate(BloodType donor, BloodType recipient) {
        String donorAbo = donor.name().split("_", 2)[0];
        String recipientAbo = recipient.name().split("_", 2)[0];
        boolean aboCompatible = donorAbo.equals("O")
                || donorAbo.equals(recipientAbo)
                || (donorAbo.equals("A") && recipientAbo.equals("AB"))
                || (donorAbo.equals("B") && recipientAbo.equals("AB"));
        boolean rhCompatible = donor.name().endsWith("NEGATIVE")
                || recipient.name().endsWith("POSITIVE");
        return aboCompatible && rhCompatible;
    }

    public static List<BloodType> compatibleDonorTypes(BloodType recipient) {
        return Arrays.stream(BloodType.values())
                .filter(donor -> canDonate(donor, recipient))
                .toList();
    }
}
