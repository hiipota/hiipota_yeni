export function generateHRActivityPrompt(activityType: string, context: Record<string, any>) {
  // Eger sirketin kendi API key'i yoksa, bu hazir prompt ureticisi kullanilir.
  const basePrompt = `Sen uzman bir IK danismanisin. ${activityType} konusunda asagidaki verilere dayanarak profesyonel bir metin hazirla:\n`;
  const contextStr = Object.entries(context).map(([k, v]) => `- ${k}: ${v}`).join("\n");
  
  return basePrompt + contextStr + "\n\nMetin acik, anlasilir ve kurumsal bir dille yazilmalidir.";
}