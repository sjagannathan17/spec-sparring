import { redirect } from "next/navigation";

type Context = { params: Promise<{ id: string; roundId: string }> };

export default async function OldRoundPage({ params }: Context) {
  const { id } = await params;
  redirect(`/specs/${id}`);
}
