export async function request() {
  const res = await fetch('/api');
  if (!res.ok) throw new Error('failed');
}
