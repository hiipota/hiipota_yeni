import { prisma } from "./prisma";
import { addDays, differenceInCalendarDays, isSaturday, isSunday, getMonth, getDate } from "date-fns";

export async function calculateRequiredDays(
  startDate: Date,
  endDate: Date,
  tenantId: string,
  leaveTypeId: string
): Promise<number> {
  if (endDate < startDate) {
    throw new Error("Bitiş tarihi başlangıç tarihinden önce olamaz.");
  }

  const config = await prisma.leaveConfig.findUnique({ where: { tenantId } });
  const type = await prisma.leaveType.findUnique({ where: { id: leaveTypeId } });
  if (!type) throw new Error("İzin türü bulunamadı.");

  const holidays = await prisma.publicHoliday.findMany({ where: { tenantId } });

  const workOnSaturday = config?.workOnSaturday ?? false;
  const countsWeekends = type.countsWeekends ?? false;
  
  let totalDays = 0;
  let currentDate = new Date(startDate);
  const totalDuration = differenceInCalendarDays(endDate, startDate);

  for (let i = 0; i <= totalDuration; i++) {
    const isSun = isSunday(currentDate);
    const isSat = isSaturday(currentDate);

    // Tatil kontrolü
    let holidayMatch = null;
    for (const h of holidays) {
      if (h.isRecurring) {
        if (getMonth(h.date) === getMonth(currentDate) && getDate(h.date) === getDate(currentDate)) {
          holidayMatch = h;
          break;
        }
      } else {
        if (h.date.toDateString() === currentDate.toDateString()) {
          holidayMatch = h;
          break;
        }
      }
    }

    if (isSun) {
      totalDays += countsWeekends ? 1 : 0;
    } else if (isSat) {
      if (countsWeekends) {
        totalDays += 1;
      } else {
        totalDays += workOnSaturday ? 1 : 0;
      }
    } else {
      // Hafta içi
      if (holidayMatch) {
        totalDays += 0; // Tam gün tatil (isHalfDay schema'da yok)
      } else {
        totalDays += 1;
      }
    }

    currentDate = addDays(currentDate, 1);
  }

  return totalDays;
}
