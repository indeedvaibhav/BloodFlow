package com.bloodflow.request;

import java.time.Instant;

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
import jakarta.persistence.Table;

@Entity
@Table(name = "blood_request_offers")
public class DonationOffer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "blood_request_id", nullable = false)
    private BloodRequest bloodRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_user_id", nullable = false)
    private User donor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private DonationOfferStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected DonationOffer() {
    }

    public DonationOffer(BloodRequest bloodRequest, User donor) {
        this.bloodRequest = bloodRequest;
        this.donor = donor;
        this.status = DonationOfferStatus.PENDING;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public BloodRequest getBloodRequest() {
        return bloodRequest;
    }

    public User getDonor() {
        return donor;
    }

    public DonationOfferStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void accept() {
        this.status = DonationOfferStatus.ACCEPTED;
    }

    public void decline() {
        this.status = DonationOfferStatus.DECLINED;
    }

    public void cancel() {
        this.status = DonationOfferStatus.CANCELLED;
    }

    public void reopen() {
        this.status = DonationOfferStatus.PENDING;
    }
}
