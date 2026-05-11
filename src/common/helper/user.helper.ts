import { User } from '../../modules/users/entities/user.entity';

export type safeData = Omit<
  User,
  | 'password'
  | 'refreshToken'
  | 'passwordResetToken'
  | 'passwordResetTokenExpiry'
>;

/**
 * Removes sensitive data from user object
 * @param user - The user entity to sanitize
 * @returns User object without sensitive fields
 */

export const removeSensitiveData = (user: User): safeData => {
  const {
    password,
    refreshToken,
    passwordResetToken,
    passwordResetTokenExpiry,
    ...safeData
  } = user;
  void password;
  void refreshToken;
  void passwordResetToken;
  void passwordResetTokenExpiry;
  return safeData;
};

/**
 * Sanitizes an array of users
 * @param users - Array of user entities
 * @returns Array of sanitized user objects
 */

export const sanitizeUsers = (users: User[]): safeData[] => {
  return users.map((user) => removeSensitiveData(user));
};
