import { getLlama, LlamaModel, LlamaContext, LlamaChatSession } from "node-llama-cpp";
import fs from "fs";

let modelInstance: LlamaModel | null = null;
let contextInstance: LlamaContext | null = null;
let currentModelPath: string | null = null;

export interface LlamaConfig {
  modelPath: string;
  gpuLayers?: number;
  threads?: number;
}

export async function getLlamaInstance(config: LlamaConfig) {
  if (modelInstance && contextInstance && currentModelPath === config.modelPath) {
    return { model: modelInstance, context: contextInstance };
  }

  if (!fs.existsSync(config.modelPath)) {
    throw new Error(`Model not found at: ${config.modelPath}`);
  }

  // Clear previous instances if path changed
  if (contextInstance) {
    await contextInstance.dispose();
    contextInstance = null;
  }
  if (modelInstance) {
    await modelInstance.dispose();
    modelInstance = null;
  }

  const llama = await getLlama();
  modelInstance = await llama.loadModel({
    modelPath: config.modelPath,
    gpuLayers: config.gpuLayers ?? 0,
  });

  contextInstance = await modelInstance.createContext({
    threads: config.threads ?? 4,
  });
  currentModelPath = config.modelPath;

  return { model: modelInstance, context: contextInstance };
}

export async function runLocalInference(prompt: string, config: LlamaConfig, systemPrompt: string) {
  const { context } = await getLlamaInstance(config);
  
  if (!context) throw new Error("Failed to initialize Llama context");

  const session = new LlamaChatSession({
    contextSequence: context.getSequence(),
    systemPrompt,
    autoDisposeSequence: true,
  });

  const response = await session.prompt(prompt);
  return response;
}
