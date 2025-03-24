import { getNextTime, prisma } from '@/resources';

const selectMuscis = async () => {
  const musics = await prisma.music.findMany({
    select: {
      id: true,
      title: true,
      Users: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  });

  return musics;
};

export const GET = async () => {
  const musics = await selectMuscis();
  return Response.json({ musics });
};

export const POST = async (req: Request) => {
  const {
    music,
    users,
    pass,
  }: {
    music: string;
    users: Array<string>;
    pass: string;
  } = await req.json();
  if (pass !== getNextTime()) return Response.json({ success: false });
  const musicData = await prisma.music.create({
    data: {
      title: music,
    },
    select: {
      id: true,
    },
  });
  await prisma.user.createMany({
    data: users.map((e) => ({
      music: musicData.id,
      name: e,
    })),
  });

  const musics = await selectMuscis();
  return Response.json({ musics, success: true });
};

export const DELETE = async (req: Request) => {
  const { musicId, pass } = await req.json();
  if (pass !== getNextTime()) return Response.json({ success: false });

  await prisma.music.update({
    where: { id: musicId },
    data: {
      Users: { deleteMany: { music: musicId } },
    },
  });
  await prisma.music.delete({
    where: {
      id: musicId,
    },
  });

  const musics = await selectMuscis();
  return Response.json({ musics, success: true });
};

export const PUT = async (req: Request) => {
  const {
    musicId,
    music,
    users,
    pass,
  }: {
    musicId: string;
    music: string;
    users: Array<string>;
    pass: string;
  } = await req.json();
  if (pass !== getNextTime()) return Response.json({ success: false });

  await prisma.music.update({
    where: {
      id: musicId,
    },
    data: {
      title: music,
    },
  });
  await prisma.user.deleteMany({
    where: {
      music: musicId,
    },
  });
  await prisma.user.createMany({
    data: users.map((e) => ({ music: musicId, name: e })),
  });

  const musics = await selectMuscis();
  return Response.json({ musics, success: true });
};
