'use client';

import { AntSwitch, Draggable, Modal } from '@/components';
import { DndContext, type DragEndEvent, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { restrictToVerticalAxis, restrictToWindowEdges } from '@dnd-kit/modifiers';
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Add, PushPin, PushPinOutlined } from '@mui/icons-material';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { musics as Musics, members } from './mock';
import style from './page.module.scss';

export default () => {
  const [disableMember, setDisableMember] = useState<Array<string>>([]);
  const [isSelected, setIsSelected] = useState<boolean>(true);
  const [isShowModal, setIsShowModal] = useState<boolean>(false);
  const [isShowOrderModal, setIsShowOrderModal] = useState<boolean>(false);
  const [lateMember, setLateMember] = useState<Array<string>>([]);
  const [scheMember, setScheMember] = useState<Array<string>>([]);
  const [resultMusic, setResultMusic] = useState<typeof Musics>([]);
  const [isActiveMusic, setIsActiveMusic] = useState<string>('');
  const [fixedMusic, setFixedMusic] = useState<Array<string>>(['b0']);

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
    setResultMusic(Musics);
  }, []);

  const setSequence = () => {
    const musicSequenceBasic: {
      [key: string]: number;
    } = {};
    for (const i of resultMusic) {
      musicSequenceBasic[i.title] = 0;
      let isFirst = false;
      let isLate = false;
      for (const j of i.members) {
        if (scheMember.includes(j)) {
          musicSequenceBasic[i.title] += 1;
          isFirst = true;
        }
        if (lateMember.includes(j)) {
          musicSequenceBasic[i.title] -= 1;
          isLate = true;
        }
      }
      if (isFirst && isLate) musicSequenceBasic[i.title] = 0;

      const ableUsers = i.members.filter((member) => !disableMember.includes(member));
      if (ableUsers.length <= 1) musicSequenceBasic[i.title] -= members.length;
    }

    function shuffleArray(array: typeof Musics): typeof Musics {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        if (fixedMusic.includes(array[i].id) || fixedMusic.includes(array[j].id)) continue;
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    function countOverlappingMembers(musics: typeof Musics): number {
      let overlapCount = 0;
      for (let i = 0; i < musics.length - 1; i++) {
        const currentMembers = Array.from(new Set(musics[i].members));
        const nextMembers = new Set(musics[i + 1].members);
        overlapCount += [...currentMembers].filter((member) => nextMembers.has(member)).length;
      }
      return overlapCount;
    }

    function findOptimalOrder(musics: typeof Musics, attempts = 1000): typeof Musics {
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
    const shuffledMusics = findOptimalOrder(middleMusics.map((e) => Musics[Musics.findIndex((m) => m.title === e)]));

    setResultMusic([
      ...processFM.filter((m) => musicSequenceBasic[m] > 0).map((e) => Musics[Musics.findIndex((m) => m.title === e)]),
      ...shuffledMusics,
      ...processFM.filter((m) => musicSequenceBasic[m] < 0).map((e) => Musics[Musics.findIndex((m) => m.title === e)]),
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

  return (
    <div className={style.container} ref={containerRef}>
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
              {music.members.map((member, i) => (
                <span
                  key={`music${idx}member${i}`}
                  className={`${style.container__content__musicBox__memberBox__member} ${disableMember.includes(member) ? style['container__content__musicBox__memberBox__member--disabled'] : lateMember.includes(member) ? style['container__content__musicBox__memberBox__member--late'] : scheMember.includes(member) ? style['container__content__musicBox__memberBox__member--sche'] : (idx !== resultMusic.length - 1 && resultMusic[idx + 1].members.includes(member)) || (idx !== 0 && resultMusic[idx - 1].members.includes(member)) ? style['container__content__musicBox__memberBox__member--overlap'] : ''}`}
                  onClick={() => setDisable(member)}>
                  {member}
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
    </div>
  );
};
