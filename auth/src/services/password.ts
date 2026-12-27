import { scrypt, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

export class Password {
  static async toHash(password: string) {
    const salt = randomBytes(16).toString('hex');
    const buf = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${buf.toString('hex')}.${salt}`;
  }

  static async compare(storedPassword: string, suppliedPassword: string) {
    const [hashedPassword, salt] = storedPassword.split('.');
    if (!hashedPassword || !salt || !/^[a-f0-9]{128}$/i.test(hashedPassword) || !/^(?:[a-f0-9]{16}|[a-f0-9]{32})$/i.test(salt)) return false;
    const expected = Buffer.from(hashedPassword, 'hex');
    const actual = (await scryptAsync(suppliedPassword, salt, 64)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
