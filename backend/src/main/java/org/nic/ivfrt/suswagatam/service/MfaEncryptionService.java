package org.nic.ivfrt.suswagatam.service;

import org.nic.ivfrt.suswagatam.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * AES-256-GCM encryption service for TOTP secrets at rest.
 * <p>
 * Encrypted format: Base64( IV[12] || ciphertext || authTag[16] )
 * Key source: app.mfa.encryption-key (Base64-encoded 32 bytes)
 * Generate: {@code openssl rand -base64 32}
 */
@Slf4j
@Service
public class MfaEncryptionService {

    private static final String ALGORITHM      = "AES/GCM/NoPadding";
    private static final int    GCM_IV_LENGTH  = 12;  // 96-bit IV — optimal for GCM
    private static final int    GCM_TAG_LENGTH = 128; // 128-bit auth tag

    private final SecretKey    secretKey;
    private final SecureRandom secureRandom = new SecureRandom();

    public MfaEncryptionService(AppProperties properties) {
        String base64Key = properties.getMfa().getEncryptionKey();
        if (base64Key == null || base64Key.isBlank()) {
            throw new IllegalStateException(
                "MFA encryption key is not configured. " +
                "Set MFA_ENCRYPTION_KEY env var or app.mfa.encryption-key in application.yml. " +
                "Generate with: openssl rand -base64 32");
        }
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(base64Key.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException(
                "MFA encryption key is not valid Base64: " + e.getMessage());
        }
        if (keyBytes.length != 32) {
            throw new IllegalStateException(
                "MFA encryption key must be exactly 32 bytes (256-bit) when decoded. " +
                "Got " + keyBytes.length + " bytes. Generate with: openssl rand -base64 32");
        }
        this.secretKey = new SecretKeySpec(keyBytes, "AES");
        log.info("MFA encryption service initialized (AES-256-GCM)");
    }

    /**
     * Encrypt a TOTP secret. Returns Base64-encoded (IV || ciphertext || GCM-tag).
     */
    public String encrypt(String plaintext) {
        if (plaintext == null) return null;
        try {
            byte[] iv = new byte[GCM_IV_LENGTH];
            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey,
                    new GCMParameterSpec(GCM_TAG_LENGTH, iv));

            byte[] ciphertext = cipher.doFinal(
                    plaintext.getBytes(StandardCharsets.UTF_8));

            // Combined: [iv(12)] + [ciphertext+tag]
            byte[] combined = new byte[iv.length + ciphertext.length];
            System.arraycopy(iv, 0, combined, 0, iv.length);
            System.arraycopy(ciphertext, 0, combined, iv.length, ciphertext.length);

            return Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new RuntimeException("Failed to encrypt MFA secret", e);
        }
    }

    /**
     * Decrypt a TOTP secret previously produced by {@link #encrypt}.
     */
    public String decrypt(String ciphertextBase64) {
        if (ciphertextBase64 == null) return null;
        try {
            byte[] combined   = Base64.getDecoder().decode(ciphertextBase64);
            byte[] iv         = new byte[GCM_IV_LENGTH];
            byte[] ciphertext = new byte[combined.length - GCM_IV_LENGTH];
            System.arraycopy(combined, 0, iv, 0, iv.length);
            System.arraycopy(combined, iv.length, ciphertext, 0, ciphertext.length);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, secretKey,
                    new GCMParameterSpec(GCM_TAG_LENGTH, iv));

            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new RuntimeException(
                "Failed to decrypt MFA secret — key mismatch or corrupted data", e);
        }
    }

    /**
     * One-way SHA-256 hash of a backup code for storage.
     * Input is normalized to uppercase/trimmed before hashing.
     */
    public String hashBackupCode(String rawCode) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(
                    rawCode.trim().toUpperCase().getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }
}
