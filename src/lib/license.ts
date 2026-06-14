import { NextResponse } from "next/server";

const DEV_MODE = process.env.NODE_ENV === "development";
const VALID_LICENSE_KEY = process.env.LICENSE_KEY || "HIIPOTA-LOCAL-DEV-KEY";

export function checkLicense(requestKey?: string) {
  if (DEV_MODE) return { valid: true };
  
  if (requestKey && requestKey === VALID_LICENSE_KEY) {
    return { valid: true };
  }
  
  return { 
    valid: false, 
    error: "Gecersiz Lisans: Bu sistem yetkisiz kullanilmaktadir." 
  };
}

export function withLicenseCheck(handler: Function) {
  return async (req: Request, ...args: any[]) => {
    const check = checkLicense();
    if (!check.valid && !DEV_MODE) {
      return NextResponse.json({ error: check.error }, { status: 403 });
    }
    return handler(req, ...args);
  };
}