'use client';

import { Close } from '@mui/icons-material';
import IconButton from '@mui/material/IconButton';
import { AnimatePresence, motion } from 'framer-motion';
import style from './modal.module.scss';

export const Modal = ({
  children,
  isShowModal,
  setIsShowModal,
}: {
  children: React.ReactNode;
  isShowModal: boolean;
  setIsShowModal: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  return (
    <div className={`${style.modalBack} ${isShowModal ? style['modalBack--show'] : ''}`}>
      <div className={style['modalBack__backClick']} onClick={() => setIsShowModal(false)} />
      <AnimatePresence>
        {isShowModal && (
          <motion.div
            initial={{
              scale: 0,
            }}
            animate={{
              scale: 1,
            }}
            exit={{
              scale: 0,
            }}
            className={style.modal}>
            <div className={style.modal__header}>
              <IconButton aria-label="fingerprint" color="default" onClick={() => setIsShowModal(false)}>
                <Close />
              </IconButton>
            </div>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
