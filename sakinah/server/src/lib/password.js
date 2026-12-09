import bcrypt from 'bcryptjs';

const ROUNDS = 12;
export const MIN_LENGTH = 8;

/** Returns a list of problems; empty means the password is acceptable. */
export function passwordProblems(password) {
  const problems = [];
  if (typeof password !== 'string' || password.length < MIN_LENGTH) problems.push(`at least ${MIN_LENGTH} characters`);
  if (!/[A-Za-z]/.test(password ?? '')) problems.push('at least one letter');
  if (!/[0-9]/.test(password ?? '')) problems.push('at least one number');
  return problems;
}

export const hashPassword = (password) => bcrypt.hash(password, ROUNDS);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);
