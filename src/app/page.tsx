import { listSubdirs } from "@/lib/fs";
import { getSourceDir } from "@/lib/env";
import SubdirCard from "@/components/SubdirCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let dirs: string[] = [];
  let error: string | null = null;

  try {
    const sourceDir = getSourceDir();
    dirs = listSubdirs(sourceDir);
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load directories";
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Cull Diffusion</h1>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
          {error}
        </div>
      ) : dirs.length === 0 ? (
        <p className="text-gray-500">No subdirectories found in source directory.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dirs.map((name) => (
            <SubdirCard key={name} name={name} />
          ))}
        </div>
      )}
    </main>
  );
}
