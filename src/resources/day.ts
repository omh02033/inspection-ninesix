import dayjs from 'dayjs';
import 'dayjs/locale/ko';

dayjs.locale('ko');

export const getNextTime = () => dayjs().clone().add(1, 'minute').format('HHmm');
