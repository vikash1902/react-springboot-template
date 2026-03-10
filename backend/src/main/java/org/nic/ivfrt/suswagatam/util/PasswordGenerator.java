package org.nic.ivfrt.suswagatam.util;

import lombok.experimental.UtilityClass;

import java.security.SecureRandom;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * Utility for generating secure temporary passwords.
 * Temporary passwords are used for first-login scenarios and password resets.
 * Users are required to change the temporary password on their next login.
 */
@UtilityClass
public class PasswordGenerator {

    private static final String UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private static final String LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
    private static final String DIGITS = "0123456789";
    private static final String SPECIAL_CHARS = "!@#$%^&*()-_+=";
    private static final String ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SPECIAL_CHARS;
    private static final SecureRandom RANDOM = new SecureRandom();

    /**
     * Generate a secure temporary password (14 characters).
     * Format: Mix of uppercase, lowercase, digits, and special characters.
     * Meets requirements: uppercase, digit, special character.
     *
     * @return A 14-character temporary password
     */
    public String generateTemporaryPassword() {
        return generatePassword(14);
    }

    /**
     * Generate a secure password with specified length.
     * Guarantees at least one uppercase, one digit, and one special character.
     *
     * @param length The desired password length (minimum 12)
     * @return A secure password of specified length
     * @throws IllegalArgumentException if length < 12
     */
    public String generatePassword(int length) {
        if (length < 12) {
            throw new IllegalArgumentException("Password length must be at least 12 characters");
        }

        // Ensure at least one of each required type
        String upper = String.valueOf(UPPERCASE.charAt(RANDOM.nextInt(UPPERCASE.length())));
        String digit = String.valueOf(DIGITS.charAt(RANDOM.nextInt(DIGITS.length())));
        String special = String.valueOf(SPECIAL_CHARS.charAt(RANDOM.nextInt(SPECIAL_CHARS.length())));
        String required = upper + digit + special;

        // Fill remaining with random characters
        String remaining = IntStream.range(0, length - required.length())
                .mapToObj(i -> String.valueOf(ALL_CHARS.charAt(RANDOM.nextInt(ALL_CHARS.length()))))
                .collect(Collectors.joining());

        // Combine and shuffle
        String password = (required + remaining);
        char[] chars = password.toCharArray();
        for (int i = chars.length - 1; i > 0; i--) {
            int j = RANDOM.nextInt(i + 1);
            char temp = chars[i];
            chars[i] = chars[j];
            chars[j] = temp;
        }

        return new String(chars);
    }
}
