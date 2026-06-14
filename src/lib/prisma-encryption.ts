import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || '12345678901234567890123456789012'; // 32 bytes
const IV_LENGTH = 16;

function encrypt(text) {
  if (!text) return text;
  if (text.includes(':')) return text; 
  
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
  if (!text) return text;
  if (!text.includes(':')) return text;

  try {
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (e) {
    return text;
  }
}

export const encryptionExtension = Prisma.defineExtension({
  query: {
    employee: {
      async create({ args, query }) {
        if (args.data.nationalId) args.data.nationalId = encrypt(args.data.nationalId);
        return query(args);
      },
      async update({ args, query }) {
        if (args.data.nationalId && typeof args.data.nationalId === 'string') {
           args.data.nationalId = encrypt(args.data.nationalId);
        }
        return query(args);
      },
    },
    bankAccount: {
      async create({ args, query }) {
        if (args.data.iban) args.data.iban = encrypt(args.data.iban);
        return query(args);
      },
      async update({ args, query }) {
        if (args.data.iban && typeof args.data.iban === 'string') {
           args.data.iban = encrypt(args.data.iban);
        }
        return query(args);
      }
    }
  },
  result: {
    employee: {
      nationalId: {
        needs: { nationalId: true },
        compute(employee) {
          return employee.nationalId ? decrypt(employee.nationalId) : null;
        },
      },
    },
    bankAccount: {
      iban: {
        needs: { iban: true },
        compute(bankAccount) {
          return bankAccount.iban ? decrypt(bankAccount.iban) : null;
        },
      },
    }
  }
});