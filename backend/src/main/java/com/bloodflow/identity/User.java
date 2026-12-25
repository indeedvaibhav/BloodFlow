package com.bloodflow.identity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name="users")

public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable= false, length= 100)
	private String name;

	@Column(nullable = false, unique = true, length = 254)
	private String email;

	@Column(name = "password_hash", nullable = false, length = 255)
	private String passwordHash;


	@Column(length = 30)
	private String phone;

	@Column(name = "created_at",nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at",nullable = false)
	private Instant updatedAt;

	protected User() {

	}
	public User(String name, String email, String passwordHash, String phone)
	{
		this.name = name;
		this.email=email;
		this.passwordHash = passwordHash;
		this.phone = phone;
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

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getEmail() {
		return email;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public String getPhone() {
		return phone;
	}

	public Instant getCreatedAt() {
		return createdAt;

	}

	public void updateProfile(String name, String phone) {
		this.name = name;
		this.phone = phone;
	}

	public void updatePasswordHash(String passwordHash) {
		this.passwordHash = passwordHash;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
