import { jsPDF } from "jspdf";
import "jspdf-autotable";

export async function generateAssetDeliveryForm(asset: any, employee: any, tenant: any) {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(20);
  doc.setTextColor(63, 102, 241); // Indigo-500
  doc.text("ZİMMET TESLİM FORMU", 105, 20, { align: "center" });
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(tenant.name || "Şirket Bilgisi Yok", 105, 28, { align: "center" });
  
  doc.setDrawColor(200);
  doc.line(20, 35, 190, 35);

  // Employee Info
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.text("PERSONEL BİLGİLERİ", 20, 45);
  
  (doc as any).autoTable({
    startY: 50,
    head: [["Ad Soyad", "E-Posta", "Departman", "Tarih"]],
    body: [[
      `${employee.firstName} ${employee.lastName}`,
      employee.email,
      employee.department || "—",
      new Date().toLocaleDateString('tr-TR')
    ]],
    theme: "striped",
    headStyles: { fillStyle: "indigo", fillColor: [63, 102, 241] }
  });

  // Asset Info
  doc.text("VARLIK BİLGİLERİ", 20, (doc as any).lastAutoTable.finalY + 15);
  
  (doc as any).autoTable({
    startY: (doc as any).lastAutoTable.finalY + 20,
    head: [["Varlık Adı", "Marka / Model", "Seri No", "Kondisyon"]],
    body: [[
      asset.name,
      `${asset.brand || ""} ${asset.model || ""}`,
      asset.serialNumber || "—",
      asset.condition || "Sıfır"
    ]],
    theme: "striped",
    headStyles: { fillStyle: "indigo", fillColor: [63, 102, 241] }
  });

  // Terms
  doc.setFontSize(10);
  const termsY = (doc as any).lastAutoTable.finalY + 20;
  doc.text("TESLİM ŞARTLARI VE TAAHHÜTNAME", 20, termsY);
  doc.setFontSize(8);
  const termsText = [
    "1. İşbu form ile tarafıma teslim edilen yukarıdaki demirbaşı/cihazı, iş amaçlı kullanacağımı beyan ederim.",
    "2. Cihazın korunması ve muhafazasından şahsen sorumlu olduğumu kabul ederim.",
    "3. Cihazda meydana gelebilecek kullanıcı hatası kaynaklı hasarları karşılamayı taahhüt ederim.",
    "4. İşten ayrılma durumunda cihazı eksiksiz ve çalışır durumda iade edeceğimi kabul ederim."
  ];
  doc.text(termsText, 20, termsY + 8);

  // Signatures
  const signY = termsY + 40;
  doc.setFontSize(10);
  doc.text("Teslim Eden (Şirket)", 40, signY);
  doc.text("Teslim Alan (Personel)", 130, signY);
  
  doc.setDrawColor(150);
  doc.line(30, signY + 20, 80, signY + 20);
  doc.line(120, signY + 20, 170, signY + 20);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text("Bu belge dijital olarak Hidden Event platformu üzerinden oluşturulmuştur.", 105, 285, { align: "center" });

  return doc;
}
