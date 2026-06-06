const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function assignPhotos() {
  const employees = await prisma.employee.findMany({
    include: { user: true }
  });

  let count = 0;
  for (const emp of employees) {
    if (emp.user && emp.user.role === "SUPER_ADMIN") continue;

    // Cinsiyet belirleme
    let genderStr = "men";
    if (emp.gender === "FEMALE") genderStr = "women";
    else if (emp.gender === "MALE") genderStr = "men";
    else {
      // Cinsiyet boşsa ilk ismine göre tahmin
      if (emp.firstName && /[aeıioöuüAEIİOÖUÜ]$/.test(emp.firstName)) genderStr = "women";
      else genderStr = "men";
    }

    // Doğum tarihi
    let age = 30;
    if (emp.birthDate) {
      const birthYear = new Date(emp.birthDate).getFullYear();
      age = new Date().getFullYear() - birthYear;
    }
    
    // Fotoğraf ID'sini kişinin ID'sinden ve yaşından yararlanarak üretelim (hep aynı kişi aynı fotoyu alsın diye)
    // randomuser.me'de men ve women için 0-99 arası resimler var
    let charSum = 0;
    for(let i=0; i<emp.id.length; i++) charSum += emp.id.charCodeAt(i);
    let photoId = (charSum + age) % 99;
    
    const photoUrl = `https://randomuser.me/api/portraits/${genderStr}/${photoId}.jpg`;

    // Sadece Employee ve User update, başka hiçbir şeye dokunmuyoruz.
    await prisma.employee.update({
      where: { id: emp.id },
      data: { photoUrl }
    });

    if (emp.userId) {
      await prisma.user.update({
        where: { id: emp.userId },
        data: { photoUrl }
      });
    }
    count++;
  }
  console.log(`${count} personelin fotoğrafı güncellendi.`);
}

assignPhotos().catch(e => console.error(e)).finally(() => prisma.$disconnect());
