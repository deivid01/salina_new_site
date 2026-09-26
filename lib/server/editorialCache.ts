import 'server-only';

const publicPaths = {
  newspaper: ['/ofertas', '/jornal'],
  promotions: ['/'],
  campaign: ['/campanha', '/campanhas'],
} as const;

// Call only after the mutation has committed. Schedules also require dynamic rendering.
export async function revalidateEditorial(kind: keyof typeof publicPaths) {
  const { revalidatePath } = await import('next/cache');
  for (const path of publicPaths[kind]) revalidatePath(path);
}
