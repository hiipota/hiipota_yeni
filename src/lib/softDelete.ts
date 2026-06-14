export function applySoftDelete(model: any, id: string, userId: string) {
  // Prisma extension mantigi simulasyonu (isDeleted kullanimi).
  // Schema'ya `isDeleted` ve `deletedAt` eklendiginde aktiflesir.
  return model.update({
    where: { id },
    data: { 
      isDeleted: true,
      deletedAt: new Date(),
      updatedAt: new Date()
    }
  });
}