package com.bloodflow.request;

import java.time.Instant;
import java.time.LocalDate;

import com.bloodflow.donor.BloodType;
import com.bloodflow.identity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import com.bloodflow.request.BloodRequestStatus;
@Entity
@Table(name = "blood_requests")
public class BloodRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_id", nullable = false)
    private User requester;

    @Enumerated(EnumType.STRING)
    @Column(name = "blood_type", nullable = false, length = 12)
    private BloodType bloodType;

    @Column(name = "units_needed", nullable = false)
    private int unitsNeeded;

    @Column(name = "hospital_name", nullable = false, length = 120)
    private String hospitalName;

    @Column(nullable = false, length = 60)
    private String city;

    @Column(nullable = false, length = 60)
    private String state;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private RequestUrgency urgency;

    @Column(name = "needed_by")
    private LocalDate neededBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private BloodRequestStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BloodRequest() {
    }

    public BloodRequest(
            User requester,
            BloodType bloodType,
            int unitsNeeded,
            String hospitalName,
            String city,
            String state,
            RequestUrgency urgency,
            LocalDate neededBy) {
        this.requester = requester;
        this.bloodType = bloodType;
        this.unitsNeeded = unitsNeeded;
        this.hospitalName = hospitalName;
        this.city = city;
        this.state = state;
        this.urgency = urgency;
        this.neededBy = neededBy;
        this.status = BloodRequestStatus.OPEN;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getRequester() { return requester; }
    public BloodType getBloodType() { return bloodType; }
    public int getUnitsNeeded() { return unitsNeeded; }
    public String getHospitalName() { return hospitalName; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public RequestUrgency getUrgency() { return urgency; }
    public LocalDate getNeededBy() { return neededBy; }
    public BloodRequestStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void cancel() {
        this.status = BloodRequestStatus.CANCELLED;
    }

    public void markMatched() {
        this.status = BloodRequestStatus.MATCHED;
    }

    public void markFulfilled() {
        this.status = BloodRequestStatus.FULFILLED;
    }
}
