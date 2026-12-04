export async function deleteUnattachedPracticeFigures(fileKeys: string[]) {
  const uniqueFileKeys = [...new Set(fileKeys.filter(Boolean))];
  if (uniqueFileKeys.length === 0) return;

  const response = await fetch("/api/practice/figures", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileKeys: uniqueFileKeys }),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(result?.error ?? "Couldn't remove the unused practice images.");
  }
}
