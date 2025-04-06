'use client';

import { AntSwitch, Draggable, Modal } from '@/components';
import { DndContext, type DragEndEvent, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToVerticalAxis, restrictToWindowEdges } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Add, PushPin, PushPinOutlined } from '@mui/icons-material';
import { Close, DeleteOutline, Edit } from '@mui/icons-material';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import style from './page.module.scss';

interface Music {
  id: string;
  title: string;
  Users: Array<{
    name: string;
  }>;
}
type Musics = Array<Music>;

export default () => {
  const [members, setMembers] = useState<Array<string>>([]);
  const [disableMember, setDisableMember] = useState<Array<string>>([]);
  const [isSelected, setIsSelected] = useState<boolean>(true);
  const [isShowModal, setIsShowModal] = useState<boolean>(false);
  const [isShowOrderModal, setIsShowOrderModal] = useState<boolean>(false);
  const [isShowSetupModal, setIsShowSetupModal] = useState<boolean>(false);
  const [isShowPasteModal, setIsShowPasteModal] = useState<boolean>(false);
  const [lateMember, setLateMember] = useState<Array<string>>([]);
  const [scheMember, setScheMember] = useState<Array<string>>([]);
  const [resultMusic, setResultMusic] = useState<Array<Music>>([]);
  const [isActiveMusic, setIsActiveMusic] = useState<string>('');
  const [fixedMusic, setFixedMusic] = useState<Array<string>>([]);
  const [editingMusic, setEditingMusic] = useState<{
    [key: string]: Music;
  }>({});
  const [addingMusic, setAddingMusic] = useState<{
    title: string;
    users: string;
  }>();
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
  );

  const containerRef = useRef<HTMLDivElement>(null);

  const setDisable = (member: string) => {
    if (disableMember.includes(member)) {
      setDisableMember((prev) => [
        ...prev.slice(0, prev.indexOf(member)),
        ...prev.slice(prev.indexOf(member) + 1, prev.length),
      ]);
    } else {
      if (lateMember.includes(member))
        setLateMember((prev) => [
          ...prev.slice(0, prev.indexOf(member)),
          ...prev.slice(prev.indexOf(member) + 1, prev.length),
        ]);
      if (scheMember.includes(member))
        setScheMember((prev) => [
          ...prev.slice(0, prev.indexOf(member)),
          ...prev.slice(prev.indexOf(member) + 1, prev.length),
        ]);
      setDisableMember((prev) => [...prev, member]);
    }
  };
  const setLater = (member: string) => {
    if (disableMember.includes(member)) return;
    if (lateMember.includes(member)) {
      setLateMember((prev) => [
        ...prev.slice(0, prev.indexOf(member)),
        ...prev.slice(prev.indexOf(member) + 1, prev.length),
      ]);
    } else {
      if (scheMember.includes(member))
        setScheMember((prev) => [
          ...prev.slice(0, prev.indexOf(member)),
          ...prev.slice(prev.indexOf(member) + 1, prev.length),
        ]);
      setLateMember((prev) => [...prev, member]);
    }
  };
  const setScheduler = (member: string) => {
    if (disableMember.includes(member)) return;
    if (scheMember.includes(member)) {
      setScheMember((prev) => [
        ...prev.slice(0, prev.indexOf(member)),
        ...prev.slice(prev.indexOf(member) + 1, prev.length),
      ]);
    } else {
      if (lateMember.includes(member))
        setLateMember((prev) => [
          ...prev.slice(0, prev.indexOf(member)),
          ...prev.slice(prev.indexOf(member) + 1, prev.length),
        ]);
      setScheMember((prev) => [...prev, member]);
    }
  };

  useEffect(() => {
    if (isSelected) setDisableMember([]);
    else {
      setDisableMember(members);
      setLateMember([]);
      setScheMember([]);
    }
  }, [isSelected]);

  useEffect(() => {
    (async () => {
      const res = await fetch('/music').then((data) => data.json());
      setResultMusic(res.musics);
      const users = [];
      for (const music of res.musics) {
        for (const user of music.Users) {
          users.push(user.name);
        }
      }
      setMembers(Array.from(new Set(users)));
      setIsLoading(false);
    })();
  }, []);

  const setSequence = () => {
    const musicSequenceBasic: {
      [key: string]: number;
    } = {};
    for (const i of resultMusic) {
      musicSequenceBasic[i.title] = 0;
      let isFirst = false;
      let isLate = false;
      for (const j of i.Users) {
        if (scheMember.includes(j.name)) {
          musicSequenceBasic[i.title] += 1;
          isFirst = true;
        }
        if (lateMember.includes(j.name)) {
          musicSequenceBasic[i.title] -= 1;
          isLate = true;
        }
      }
      if (isFirst && isLate) musicSequenceBasic[i.title] = 0;

      const ableUsers = i.Users.filter((member) => !disableMember.includes(member.name));
      if (ableUsers.length <= 1) musicSequenceBasic[i.title] -= members.length;
    }

    function shuffleArray(array: Musics): Musics {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        if (fixedMusic.includes(array[i].id) || fixedMusic.includes(array[j].id)) continue;
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    function countOverlappingMembers(musics: Musics): number {
      let overlapCount = 0;
      for (let i = 0; i < musics.length - 1; i++) {
        const currentMembers = Array.from(new Set(musics[i].Users.map((e) => e.name)));
        const nextMembers = new Set(musics[i + 1].Users.map((e) => e.name));
        overlapCount += [...currentMembers].filter((member) => nextMembers.has(member)).length;
      }
      return overlapCount;
    }

    function findOptimalOrder(musics: Musics, attempts = 1000): Musics {
      let bestOrder = musics.slice();
      let bestOverlap = countOverlappingMembers(bestOrder);

      for (let i = 0; i < attempts; i++) {
        const shuffledMusics = shuffleArray(musics.slice());
        const currentOverlap = countOverlappingMembers(shuffledMusics);

        if (currentOverlap <= bestOverlap) {
          bestOrder = shuffledMusics;
          bestOverlap = currentOverlap;
        }
      }

      return bestOrder;
    }

    const processFM = Object.keys(musicSequenceBasic).sort((a, b) => musicSequenceBasic[b] - musicSequenceBasic[a]);

    const middleMusics = processFM.filter((m) => musicSequenceBasic[m] === 0);
    const shuffledMusics = findOptimalOrder(
      middleMusics.map((e) => resultMusic[resultMusic.findIndex((m) => m.title === e)]),
    );

    setResultMusic([
      ...processFM
        .filter((m) => musicSequenceBasic[m] > 0)
        .map((e) => resultMusic[resultMusic.findIndex((m) => m.title === e)]),
      ...shuffledMusics,
      ...processFM
        .filter((m) => musicSequenceBasic[m] < 0)
        .map((e) => resultMusic[resultMusic.findIndex((m) => m.title === e)]),
    ]);

    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setMusicOrder = (e: DragEndEvent) => {
    setIsActiveMusic('');
    const { active, over } = e;
    if (over && active.id !== over.id) {
      setResultMusic((prev) => {
        const oldIndex = prev.findIndex((music) => music.id === active.id);
        const newIndex = prev.findIndex((music) => music.id === over.id);
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const saveMusic = async (musicId: string) => {
    const passw = prompt('비밀번호');
    if (!passw) return;
    setIsLoading(true);
    const res = await fetch('/music', {
      method: 'PUT',
      body: JSON.stringify({
        musicId,
        music: editingMusic[musicId].title,
        users: editingMusic[musicId].Users.map((e) => e.name),
        pass: passw,
      }),
    }).then((data) => data.json());
    if (!res.success) {
      setIsLoading(false);
      toast.error('비밀번호가 일치하지 않습니다');
      return;
    }
    setResultMusic(res.musics);
    setEditingMusic((prev) => {
      const p: typeof prev = {};
      for (const pr of Object.keys(prev)) {
        if (pr === musicId) continue;
        p[pr] = prev[pr];
      }
      return p;
    });
    setIsLoading(false);
  };
  const delMusic = async (musicId: string) => {
    const passw = prompt('비밀번호');
    if (!passw) return;
    setIsLoading(true);
    const res = await fetch('/music', {
      method: 'DELETE',
      body: JSON.stringify({
        musicId,
        pass: passw,
      }),
    }).then((data) => data.json());
    if (!res.success) {
      setIsLoading(false);
      toast.error('비밀번호가 일치하지 않습니다');
      return;
    }
    setResultMusic(res.musics);
    setIsLoading(false);
  };
  const addMusic = async () => {
    if (!addingMusic || !addingMusic.title) return;
    const passw = prompt('비밀번호');
    if (!passw) return;
    setIsLoading(true);
    const res = await fetch('/music', {
      method: 'POST',
      body: JSON.stringify({
        music: addingMusic.title,
        users: addingMusic.users.split(' '),
        pass: passw,
      }),
    }).then((data) => data.json());
    if (!res.success) {
      setIsLoading(false);
      toast.error('비밀번호가 일치하지 않습니다');
      return;
    }
    setResultMusic(res.musics);
    setAddingMusic(undefined);
    setIsLoading(false);
  };

  return (
    <div className={style.container} ref={containerRef}>
      <ToastContainer />
      <Modal isShowModal={isShowPasteModal} setIsShowModal={setIsShowPasteModal}>
        <div
          className={style.modal__content}
          style={{
            height: '100%',
          }}>
          <div className={style.modal__content__box}>
            <span className={style.modal__content__box__title}>복사하기</span>
            <textarea value={resultMusic.map((m, idx) => `${idx + 1}. ${m.title}`).join('\n')} autoFocus />
            <Button
              onClick={() =>
                navigator.clipboard
                  .writeText(resultMusic.map((m, idx) => `${idx + 1}. ${m.title}`).join('\n'))
                  .then(() => {
                    toast.success('복사되었습니다');
                  })
              }>
              복사하기
            </Button>
          </div>
        </div>
      </Modal>
      <Modal isShowModal={isShowSetupModal} setIsShowModal={setIsShowSetupModal}>
        <div className={style.modal__content}>
          <span className={style.modal__content__box__title}>곡 및 인원 변경</span>
          {resultMusic.map((music, idx) => (
            <div className={style.modal__content__box} key={`ms${idx}`}>
              <div className={style.modal__content__setupBox}>
                <div className={style.modal__content__setupBox__header}>
                  {Object.keys(editingMusic).includes(music.id) ? (
                    <input
                      type="text"
                      value={editingMusic[music.id].title}
                      onChange={({ target: { value } }) =>
                        setEditingMusic((prev) => ({
                          ...prev,
                          [music.id]: {
                            ...prev[music.id],
                            title: value,
                          },
                        }))
                      }
                      style={{
                        fontSize: '1.3rem',
                        width: 'calc(100% - 6rem)',
                      }}
                    />
                  ) : (
                    <span>{music.title}</span>
                  )}
                  <div className={style.modal__content__setupBox__header__iconBox}>
                    {Object.keys(editingMusic).includes(music.id) ? (
                      <>
                        <Close
                          onClick={() =>
                            setEditingMusic((prev) => {
                              const p: typeof prev = {};
                              for (const pr of Object.keys(prev)) {
                                if (pr === music.id) continue;
                                p[pr] = prev[pr];
                              }
                              return p;
                            })
                          }
                        />
                        <Button variant="contained" color="inherit" onClick={() => saveMusic(music.id)}>
                          저장
                        </Button>
                      </>
                    ) : (
                      <>
                        <Edit
                          onClick={() =>
                            setEditingMusic((prev) => ({
                              ...prev,
                              [music.id]: music,
                            }))
                          }
                        />
                        <DeleteOutline
                          className={style.modal__content__setupBox__header__delete}
                          onClick={() => delMusic(music.id)}
                        />
                      </>
                    )}
                  </div>
                </div>
                {Object.keys(editingMusic).includes(music.id) ? (
                  <input
                    type="text"
                    value={editingMusic[music.id].Users.map((e) => e.name).join(' ')}
                    onChange={({ target: { value } }) =>
                      setEditingMusic((prev) => ({
                        ...prev,
                        [music.id]: {
                          ...prev[music.id],
                          Users: value.split(' ').map((e) => ({ name: e })),
                        },
                      }))
                    }
                    placeholder="띄어쓰기 기준으로 나눕니다"
                  />
                ) : (
                  <span className={style.modal__content__setupBox__users}>
                    {music.Users.map(({ name }) => name).join(' ')}
                  </span>
                )}
              </div>
            </div>
          ))}
          {!!addingMusic && Object.keys(addingMusic).length > 0 && (
            <div className={style.modal__content__setupBox}>
              <div className={style.modal__content__setupBox__header}>
                <input
                  type="text"
                  value={addingMusic.title}
                  onChange={({ target: { value } }) =>
                    setAddingMusic((prev) => ({
                      title: value,
                      users: prev!.users,
                    }))
                  }
                  placeholder="곡 제목"
                  style={{
                    fontSize: '1.3rem',
                    width: 'calc(100% - 6rem)',
                  }}
                />
                <div className={style.modal__content__setupBox__header__iconBox}>
                  <Close onClick={() => setAddingMusic(undefined)} />
                  <Button variant="contained" color="inherit" onClick={addMusic}>
                    저장
                  </Button>
                </div>
              </div>
              <input
                type="text"
                value={addingMusic.users}
                onChange={({ target: { value } }) =>
                  setAddingMusic((prev) => ({
                    title: prev!.title,
                    users: value,
                  }))
                }
                placeholder="인원 (띄어쓰기로 구분합니다)"
              />
            </div>
          )}
          <Button
            variant="outlined"
            color="primary"
            onClick={() =>
              setAddingMusic({
                title: '',
                users: '',
              })
            }>
            곡 추가
          </Button>
        </div>
      </Modal>
      <Modal isShowModal={isShowModal} setIsShowModal={setIsShowModal}>
        <div className={style.modal__content}>
          <div className={style.modal__content__box}>
            <span className={style.modal__content__box__title}>늦참 (후순위)</span>
            <div className={style.modal__content__box__members}>
              {members.map((member, idx) => (
                <span
                  key={`latem${idx}`}
                  className={`${style.modal__content__box__members__member} ${disableMember.includes(member) ? style['container__content__musicBox__memberBox__member--disabled'] : lateMember.includes(member) ? style['container__content__musicBox__memberBox__member--late'] : scheMember.includes(member) ? style['container__content__musicBox__memberBox__member--sche'] : ''}`}
                  onClick={() => setLater(member)}>
                  {member}
                </span>
              ))}
            </div>
          </div>
          <div className={style.modal__content__box}>
            <span className={style.modal__content__box__title}>일정있음 (선순위)</span>
            <div className={style.modal__content__box__members}>
              {members.map((member, idx) => (
                <span
                  key={`schem${idx}`}
                  className={`${style.modal__content__box__members__member} ${disableMember.includes(member) ? style['container__content__musicBox__memberBox__member--disabled'] : lateMember.includes(member) ? style['container__content__musicBox__memberBox__member--late'] : scheMember.includes(member) ? style['container__content__musicBox__memberBox__member--sche'] : ''}`}
                  onClick={() => setScheduler(member)}>
                  {member}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Modal>
      <Modal isShowModal={isShowOrderModal} setIsShowModal={setIsShowOrderModal}>
        <div className={style.modal__content}>
          <div className={style.modal__content__box}>
            <div className={style.modal__content__box__header}>
              <span className={style.modal__content__box__title}>순서 변경</span>
              <span className={style.modal__content__box__desc}>길게 눌러 순서 변경</span>
            </div>
            <DndContext
              modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
              sensors={sensors}
              autoScroll={{ layoutShiftCompensation: false }}
              onDragStart={(e) => {
                setIsActiveMusic(e.active.id as string);
              }}
              onDragEnd={setMusicOrder}>
              <div className={style.modal__content__orderBox}>
                <div className={style.modal__content__orderBox__container}>
                  {resultMusic.map((_, idx) => (
                    <div className={style.modal__content__orderBox__music} key={`on${idx}`}>
                      {idx + 1}
                    </div>
                  ))}
                </div>
                <div className={style.modal__content__orderBox__container}>
                  {resultMusic.map((music, idx) => (
                    <div
                      className={style.modal__content__orderBox__music}
                      key={`pin${idx}`}
                      onClick={() => {
                        if (!fixedMusic.includes(music.id)) setFixedMusic((prev) => [...prev, music.id]);
                        else
                          setFixedMusic((prev) => [
                            ...prev.splice(0, prev.indexOf(music.id)),
                            ...prev.splice(prev.indexOf(music.id) + 1, prev.length),
                          ]);
                      }}>
                      {fixedMusic.includes(music.id) ? <PushPin /> : <PushPinOutlined />}
                    </div>
                  ))}
                </div>
                <div className={style.modal__content__orderBox__container}>
                  <SortableContext items={resultMusic} strategy={verticalListSortingStrategy}>
                    {resultMusic.map((music, idx) => (
                      <Draggable
                        className={`${style.modal__content__orderBox__music} ${isActiveMusic === music.id ? style['modal__content__orderBox__music--active'] : ''}`}
                        id={music.id}
                        music={music.title}
                        key={`mo${idx}`}
                      />
                    ))}
                  </SortableContext>
                </div>
              </div>
            </DndContext>
          </div>
        </div>
      </Modal>
      <div className={style.container__header}>
        <span className={style.container__title}>NinesiX 점검</span>
        <div className={style.container__header__desc}>
          <span className={style['container__header__desc--sche']}>빨간색 : 일정</span>
          <span className={style['container__header__desc--late']}>파란색 : 늦참</span>
          <span className={style['container__header__desc--overlap']}>보라색 : 연속됨</span>
        </div>
      </div>
      <div className={style.container__controller}>
        <Stack direction="row" spacing={1} alignItems="center">
          <AntSwitch
            checked={isSelected}
            onChange={() => setIsSelected(!isSelected)}
            inputProps={{ 'aria-label': 'ant design' }}
          />
          <Typography>모든 멤버 활성화</Typography>
        </Stack>
        <Button onClick={() => setIsShowModal(true)} color="primary" variant="outlined" startIcon={<Add />}>
          조건 추가
        </Button>
      </div>
      {isLoading && (
        <div className={style.loading}>
          <div className={style.loading__loader} />
          <span>
            불러오는 중..
            <br />
            <span className={style.container__call}>
              로딩이 길어지거나 문제가 반복되면 연락주세요 :<br />
              <a href="tel:+821040389960">010. 4038. 9960 (전 NX 27기 오명훈)</a>
            </span>
          </span>
        </div>
      )}
      <div className={style.container__content}>
        {resultMusic.map((music, idx) => (
          <div
            key={`music${idx}`}
            className={`${style.container__content__musicBox} ${fixedMusic.includes(music.id) ? style['container__content__musicBox--fixed'] : ''}`}>
            <div className={style.container__content__musicBox__pinBox}>
              {fixedMusic.includes(music.id) && <PushPin />}
              <span className={style.container__content__musicBox__title}>{music.title}</span>
            </div>
            <div className={style.container__content__musicBox__memberBox}>
              {music.Users.map(({ name }, i) => (
                <span
                  key={`music${idx}member${i}`}
                  className={`${style.container__content__musicBox__memberBox__member} ${disableMember.includes(name) ? style['container__content__musicBox__memberBox__member--disabled'] : lateMember.includes(name) ? style['container__content__musicBox__memberBox__member--late'] : scheMember.includes(name) ? style['container__content__musicBox__memberBox__member--sche'] : (idx !== resultMusic.length - 1 && resultMusic[idx + 1].Users.map((e) => e.name).includes(name)) || (idx !== 0 && resultMusic[idx - 1].Users.map((e) => e.name).includes(name)) ? style['container__content__musicBox__memberBox__member--overlap'] : ''}`}
                  onClick={() => setDisable(name)}>
                  {name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Button variant="contained" color="inherit" onClick={setSequence}>
        순서 생성
      </Button>
      <Button variant="outlined" color="primary" onClick={() => setIsShowOrderModal(true)}>
        순서 직접 변경
      </Button>
      <Button variant="outlined" color="primary" onClick={() => setIsShowSetupModal(true)}>
        곡 및 인원 수정
      </Button>
      <Button onClick={() => setIsShowPasteModal(true)}>복사하기</Button>
      <span className={style.container__call}>
        문제 발생 시 연락주세요 : <a href="tel:+821040389960">010. 4038. 9960 (전 NX 27기 오명훈)</a>
      </span>
    </div>
  );
};
