import { NextResponse } from 'next/server';
import { anonymizeEmployee } from '@/lib/kvkk';

export async function POST(req: Request) {
  try {
    const { employeeId, performedBy } = await req.json();
    if (!employeeId || !performedBy) {
      return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
    }

    const result = await anonymizeEmployee(employeeId, performedBy);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
