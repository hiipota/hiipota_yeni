import { prisma } from "@/lib/prisma";

type ExamResultWithLink = Awaited<ReturnType<typeof loadExamResult>>;

async function loadExamResult(resultId: string) {
  return prisma.examResult.findUnique({
    where: { id: resultId },
    include: {
      link: { select: { token: true } },
      exam: { include: { questions: true } },
      tenant: { select: { activeModules: true } },
    },
  });
}

export async function validateExamSession(
  resultId: string,
  token?: string | null
): Promise<
  | { ok: true; result: NonNullable<ExamResultWithLink> }
  | { ok: false; status: number; error: string }
> {
  if (!resultId) {
    return { ok: false, status: 400, error: "Sınav oturum ID'si eksik" };
  }

  if (!token) {
    return { ok: false, status: 403, error: "Geçersiz sınav oturumu" };
  }

  const result = await loadExamResult(resultId);

  if (!result) {
    return { ok: false, status: 404, error: "Sınav oturumu bulunamadı" };
  }

  if (!result.link || result.link.token !== token) {
    return { ok: false, status: 403, error: "Geçersiz sınav oturumu" };
  }

  if (result.isSubmitted) {
    return { ok: false, status: 400, error: "Bu sınav oturumu zaten tamamlanmış" };
  }

  const activeModules = JSON.parse(result.tenant?.activeModules || "[]");
  if (!activeModules.includes("exams")) {
    return { ok: false, status: 403, error: "Sınav modülü bu şirket için aktif değil." };
  }

  return { ok: true, result };
}
