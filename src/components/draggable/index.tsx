import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import DragHandleIcn from '@material-symbols/svg-300/rounded/drag_handle-fill.svg';

export const Draggable = ({
  id,
  music,
  className,
}: {
  id: string;
  music: string;
  className: string;
}) => {
  const { attributes, listeners, setNodeRef, transition, transform } = useSortable({
    id,
    animateLayoutChanges: () => false,
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={className}
      style={{
        transition,
        transform: CSS.Transform.toString(transform),
      }}>
      <DragHandleIcn />
      <span>{music}</span>
    </div>
  );
};
