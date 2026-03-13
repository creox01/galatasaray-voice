import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import RoomClient from "./RoomClient";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;

  if (!session?.user) {
    redirect("/");
  }

  const room = await prisma.room.findUnique({
    where: { id },
    include: { host: { select: { name: true, image: true } } },
  });

  if (!room) {
    redirect("/");
  }

  return (
    <RoomClient
      roomId={room.id}
      roomName={room.name}
      matchInfo={room.matchInfo}
      user={{
        id: session.user.id!,
        name: session.user.name || "User",
        image: session.user.image || "",
      }}
    />
  );
}
