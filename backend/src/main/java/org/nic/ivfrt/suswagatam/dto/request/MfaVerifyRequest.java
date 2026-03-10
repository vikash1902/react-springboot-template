package org.nic.ivfrt.suswagatam.dto.request;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class MfaVerifyRequest {
    @NotBlank(message = "MFA token is required")
    private String mfaToken;
    @NotBlank @Size(min=6,max=6,message="OTP must be 6 digits")
    private String otpCode;
}
