package org.nic.ivfrt.suswagatam.exception;

public class DuplicateResourceException extends RuntimeException {
    public DuplicateResourceException(String message) { super(message); }
    public DuplicateResourceException(String field, String value) {
        super(field + " already exists: " + value);
    }
}
