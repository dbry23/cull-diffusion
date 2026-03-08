import fs from "fs";

export interface StableDiffusionMetadata {
  parameters: string | null;
  model: string | null;
  modelHash: string | null;
}

function readUint32(buffer: Uint8Array, offset: number): number {
  return (
    (buffer[offset] << 24) |
    (buffer[offset + 1] << 16) |
    (buffer[offset + 2] << 8) |
    buffer[offset + 3]
  ) >>> 0;
}

function extractPngTextChunks(buffer: Uint8Array): Record<string, string> {
  const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
  const chunks: Record<string, string> = {};

  // Validate PNG signature
  for (let i = 0; i < 8; i++) {
    if (buffer[i] !== PNG_SIGNATURE[i]) {
      throw new Error("Not a valid PNG file");
    }
  }

  let offset = 8;
  const decoder = new TextDecoder("latin1");

  while (offset < buffer.length) {
    const length = readUint32(buffer, offset);
    const type = decoder.decode(buffer.slice(offset + 4, offset + 8));
    const data = buffer.slice(offset + 8, offset + 8 + length);

    if (type === "tEXt") {
      // tEXt format: keyword \0 text
      const nullIndex = data.indexOf(0);
      const key = decoder.decode(data.slice(0, nullIndex));
      const value = decoder.decode(data.slice(nullIndex + 1));
      chunks[key] = value;
    }

    // Move to next chunk (length + type + data + CRC)
    offset += 12 + length;
  }

  return chunks;
}

function parseModel(parameters: string): { model: string | null; modelHash: string | null } {
  // A1111 format: "Model: name, Model hash: abc123"
  const modelMatch = parameters.match(/Model:\s*([^,\n]+)/);
  const hashMatch = parameters.match(/Model hash:\s*([^,\n]+)/);

  return {
    model: modelMatch?.[1]?.trim() ?? null,
    modelHash: hashMatch?.[1]?.trim() ?? null,
  };
}

export function extractSDMetadata(filePath: string): StableDiffusionMetadata {
  try {
    const buffer = new Uint8Array(fs.readFileSync(filePath));
    const chunks = extractPngTextChunks(buffer);
    const parameters = chunks["parameters"] ?? null;

    if (!parameters) {
      return { parameters: null, model: null, modelHash: null };
    }

    const { model, modelHash } = parseModel(parameters);
    return { parameters, model, modelHash };
  } catch {
    return { parameters: null, model: null, modelHash: null };
  }
}
