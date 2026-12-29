export function hashPassword(password: string): Promise<string>;
export function checkPassword(password: string, stored: string): Promise<boolean>;
