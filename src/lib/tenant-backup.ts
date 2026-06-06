import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(process.env.BACKUP_ENCRYPTION_KEY || 'default-antigravity-secret-key-12345').digest();

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

export function decrypt(text: string): string {
  const parts = text.split(':');
  const iv = Buffer.from(parts.shift() || '', 'hex');
  const encryptedText = Buffer.from(parts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString('utf8');
}

export async function backupTenant(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId }
  });
  if (!tenant) throw new Error("Şirket bulunamadı");

  const backupData: Record<string, any> = {
    tenant,
    tables: {}
  };

  const models = Prisma.dmmf.datamodel.models;
  for (const model of models) {
    const hasTenantId = model.fields.some(f => f.name === 'tenantId');
    if (hasTenantId && model.name !== 'Tenant' && model.name !== 'TenantBackup') {
      const prismaModelName = model.name.charAt(0).toLowerCase() + model.name.slice(1);
      const dbModel = (prisma as any)[prismaModelName];
      if (dbModel && typeof dbModel.findMany === 'function') {
        const records = await dbModel.findMany({
          where: { tenantId }
        });
        if (records.length > 0) {
          backupData.tables[model.name] = records;
        }
      }
    }
  }

  const backupDir = path.join(process.cwd(), 'storage', 'backups', 'tenants');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${tenant.slug}-${timestamp}.json.enc`;
  const backupPath = path.join(backupDir, filename);

  const encryptedData = encrypt(JSON.stringify(backupData));
  fs.writeFileSync(backupPath, encryptedData, 'utf8');

  const stats = fs.statSync(backupPath);

  return {
    backupPath,
    filename,
    size: stats.size
  };
}

export async function deleteTenantData(tenantId: string) {
  const models = Prisma.dmmf.datamodel.models;
  
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('PRAGMA foreign_keys = OFF;');

    for (const model of models) {
      const hasTenantId = model.fields.some(f => f.name === 'tenantId');
      if (hasTenantId && model.name !== 'Tenant' && model.name !== 'TenantBackup') {
        const prismaModelName = model.name.charAt(0).toLowerCase() + model.name.slice(1);
        const dbModel = (tx as any)[prismaModelName];
        if (dbModel && typeof dbModel.deleteMany === 'function') {
          await dbModel.deleteMany({
            where: { tenantId }
          });
        }
      }
    }

    await tx.tenant.delete({
      where: { id: tenantId }
    });

    await tx.$executeRawUnsafe('PRAGMA foreign_keys = ON;');
  });
}

export async function restoreTenant(backupPath: string) {
  if (!fs.existsSync(backupPath)) {
    throw new Error("Yedek dosyası bulunamadı veya süresi geçmiş");
  }

  const encryptedData = fs.readFileSync(backupPath, 'utf8');
  const decryptedData = decrypt(encryptedData);
  const backupData = JSON.parse(decryptedData);

  const { tenant, tables } = backupData;

  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('PRAGMA foreign_keys = OFF;');

    const existingTenant = await tx.tenant.findUnique({ where: { id: tenant.id } });
    if (existingTenant) {
      await tx.tenant.update({
        where: { id: tenant.id },
        data: tenant
      });
    } else {
      await tx.tenant.create({
        data: tenant
      });
    }

    for (const [modelName, records] of Object.entries(tables)) {
      const prismaModelName = modelName.charAt(0).toLowerCase() + modelName.slice(1);
      const dbModel = (tx as any)[prismaModelName];
      if (dbModel && Array.isArray(records) && records.length > 0) {
        if (typeof dbModel.deleteMany === 'function') {
          await dbModel.deleteMany({
            where: { tenantId: tenant.id }
          });
        }

        for (const record of records) {
          const formattedRecord = { ...record };
          for (const [key, value] of Object.entries(formattedRecord)) {
            if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
              formattedRecord[key] = new Date(value);
            }
          }
          await dbModel.create({
            data: formattedRecord
          });
        }
      }
    }

    await tx.$executeRawUnsafe('PRAGMA foreign_keys = ON;');
  });

  return tenant;
}

export async function purgeBackup(backupPath: string) {
  if (fs.existsSync(backupPath)) {
    fs.unlinkSync(backupPath);
  }
}

export async function runAutoPurge() {
  const expiredBackups = await prisma.tenantBackup.findMany({
    where: {
      expiresAt: { lt: new Date() },
      isPurged: false
    }
  });

  for (const backup of expiredBackups) {
    try {
      await purgeBackup(backup.backupPath);
      await prisma.tenantBackup.update({
        where: { id: backup.id },
        data: {
          isPurged: true,
          purgedAt: new Date()
        }
      });
    } catch (error) {
      console.error(`Failed to purge backup ${backup.id}:`, error);
    }
  }
}