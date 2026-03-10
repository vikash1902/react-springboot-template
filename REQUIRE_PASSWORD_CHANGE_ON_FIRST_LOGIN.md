# Require Password Change on First Login

## Feature Overview

This feature enforces users to change their password on their first login. It's useful for:
- **Admin-created users**: When admins create users for other team members
- **Password reset scenarios**: Forcing users to set their own password after an admin-initiated reset
- **Security compliance**: Meeting security requirements that mandate initial password changes

## How It Works

### Backend

1. **User Entity**: A `mustChangePassword` boolean flag (default: `false`) tracks whether a user needs to change their password.

2. **Temporary Password Generation**: The `PasswordGenerator` utility creates secure random passwords that meet all requirements:
   - Minimum 14 characters
   - Contains uppercase letters
   - Contains digits
   - Contains special characters

3. **API Endpoints**:
   - **POST `/api/users`**: Create a user with `mustChangePassword: true`
   - **POST `/api/users/generate-temp-password`**: Generate a secure temporary password
   - **POST `/api/auth/change-password`**: Change password (sets `mustChangePassword: false` after success)

### Frontend

1. **Create User Page** (`CreateUserPage.tsx`):
   - New checkbox: "Require password change on first login"
   - Button to generate a temporary password automatically
   - Dialog displays the generated password for sharing with the user

2. **Protected Route** (`ProtectedRoute.tsx`):
   - Checks the `mustChangePassword` flag after login
   - Redirects to `/change-password` if true

3. **Force Password Change Page** (`ForcePasswordChangePage.tsx`):
   - Modal dialog that cannot be dismissed
   - Prevents navigation until password is changed
   - Same password requirements as the profile password change section
   - Redirects to dashboard after successful change

## Usage Flow

### Admin Creates User

1. Navigate to **Users** → **Add User**
2. Fill in user details (name, email, username, roles)
3. Check "Require password change on first login"
4. Click "Generate Temporary Password"
5. Copy the generated password and share with the user securely
6. Create the user

### User First Login

1. User logs in with provided temporary password
2. System detects `mustChangePassword: true`
3. User is immediately redirected to password change dialog
4. User must:
   - Enter temporary password (from email/admin)
   - Enter new password (must meet requirements: 12+ chars, uppercase, digit, special char)
   - Confirm new password
5. After successful change, user is redirected to dashboard
6. `mustChangePassword` is set to false in database

## API Details

### Generate Temporary Password

```bash
POST /api/users/generate-temp-password
Authorization: Bearer {token}
```

**Response**:
```json
{
  "password": "xK8@pL9mN2$qR4"
}
```

### Create User with First-Login Requirement

```bash
POST /api/users
Authorization: Bearer {token}
Content-Type: application/json

{
  "username": "john.doe",
  "email": "john@example.com",
  "password": "xK8@pL9mN2$qR4",        // Generated temporary password
  "firstName": "John",
  "lastName": "Doe",
  "roles": ["user"],
  "mustChangePassword": true            // Force password change on first login
}
```

### Change Password (First Login)

```bash
POST /api/auth/change-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "currentPassword": "xK8@pL9mN2$qR4",  // Temporary password
  "newPassword": "MySecure@Pass123"    // New permanent password
}
```

Backend automatically sets `mustChangePassword: false` after successful change.

## Database Schema

The `user` table includes the `must_change_password` column (default: `false`):

```sql
ALTER TABLE users ADD COLUMN must_change_password boolean DEFAULT false;
```

This column is populated when:
- User is created with `mustChangePassword: true`
- User successfully changes password (set to `false`)

## Security Considerations

1. **Temporary Passwords**:
   - Generated using `SecureRandom`
   - Meet all password complexity requirements
   - Should be transmitted securely (encrypted email, secure link)
   - Expire after first login

2. **Session Handling**:
   - `mustChangePassword` flag is returned in login response
   - Even valid JWT cannot access other endpoints until password is changed
   - Redirect happens immediately on any protected route

3. **Audit Logging**:
   - Password changes are logged to audit table
   - User creation is audited
   - IP addresses and timestamps are recorded

## Customization Notes

### Temporary Password Length

Edit `PasswordGenerator.generateTemporaryPassword()`:
```java
return generatePassword(14);  // Change 14 to desired length
```

### Password Requirements

Requirements are defined in:
- Backend: `ChangePasswordRequest` validation rules in `AuthRequests.java`
- Frontend: `pwSchema` in `ForcePasswordChangePage.tsx` and `ProfilePage.tsx`

### First-Login User Experience

To customize the first-login dialog appearance, edit `ForcePasswordChangePage.tsx`.

## Troubleshooting

**Issue**: User sees password change dialog repeatedly
- **Cause**: Password change failed silently
- **Solution**: Check browser console for errors, verify user permissions, check JWT expiration

**Issue**: Cannot generate temporary password
- **Cause**: User not admin
- **Solution**: Only admin users can use the generate-temp-password endpoint

**Issue**: Temp password doesn't work
- **Cause**: Password was changed between generation and sharing
- **Solution**: Generate a new temporary password

## Testing

### Manual Testing Checklist

- [ ] Create user with `mustChangePassword: true`
- [ ] Verify temporary password generation works
- [ ] Copy password and verify clipboard works
- [ ] Log in with temporary password
- [ ] Verify redirect to password change page
- [ ] Attempt to navigate to other pages (should redirect back)
- [ ] Try invalid password (should show error)
- [ ] Enter valid new password passing strength requirements
- [ ] Verify redirect to dashboard after change
- [ ] Log out and log in again with new password
- [ ] Verify normal access (not forced to password change)

### Automated Testing

API tests should verify:
```
POST /api/users/generate-temp-password → 200: { password: string }
POST /api/users → 201: User created with mustChangePassword=true
POST /auth/change-password → 200, mustChangePassword set to false
GET /auth/me → 200, mustChangePassword=false after change
```

Frontend tests should verify:
- ProtectedRoute redirects to /change-password when mustChangePassword=true
- ForcePasswordChangePage blocks navigation
- Password change form validation works
- Success redirects to /dashboard
