type Gpu = { requestAdapter(): Promise<{ features: { has(name: string): boolean } } | null> };

export type GpuKind = "f16" | "f32";

/**
 * Can this browser run AI on the device? Having navigator.gpu is not enough: requestAdapter can still
 * find nothing. Models come in a 16-bit build that needs "shader-f16", and a 32-bit build for the rest.
 */
export async function gpuKind(): Promise<GpuKind | null> {
  try {
    const adapter = await (navigator as unknown as { gpu?: Gpu }).gpu?.requestAdapter();
    return adapter ? (adapter.features.has("shader-f16") ? "f16" : "f32") : null;
  } catch {
    return null;
  }
}
