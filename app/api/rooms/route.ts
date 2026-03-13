import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const rooms = await prisma.room.findMany({
    where: { isLive: true },
    include: {
      host: { select: { name: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rooms);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, matchInfo } = await req.json();

  const room = await prisma.room.create({
    data: {
      name,
      matchInfo,
      hostId: session.user.id,
    },
    include: {
      host: { select: { name: true, image: true } },
    },
  });

  return NextResponse.json(room);
}
