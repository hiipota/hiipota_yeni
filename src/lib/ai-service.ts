import { getActiveAIConfig } from "./ai-resolver";

export async function callAI(tenantId: string, prompt: string) {
  const config = await getActiveAIConfig(tenantId);
  
  if (!config.enabled || !config.apiKey) {
    throw new Error("AI is not enabled or API key is missing for this tenant.");
  }

  // Simplified AI call - in a real app, this would use OpenAI/Gemini SDK
  // Here we simulate the response using the configured provider
  console.log(`Calling AI with provider: ${config.provider}, model: ${config.model}, source: ${config.source}`);
  
  // For demo/prototype purposes, we'll return a structured response
  // In production, this would be a fetch call to OpenAI/Google API
  return {
    success: true,
    provider: config.provider,
    model: config.model,
    source: config.source,
    // The actual response would come from the AI
    text: "AI Response based on " + config.provider
  };
}
