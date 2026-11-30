import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { CmsSection } from "@/services/cms";

type Props = {
  sections: CmsSection[];
  selectedKey: string | null;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (key: string) => void;
  onReorder: (next: CmsSection[]) => void;
  onMoveStep: (section: CmsSection, dir: -1 | 1) => void;
  onAdd: () => void;
  onDuplicate: (section: CmsSection) => void;
  onDelete: (section: CmsSection) => void;
  onToggleEnabled: (section: CmsSection) => void;
  canManage: boolean;
};

function SortableRow({
  section,
  selected,
  canManage,
  isFirst,
  isLast,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  onToggleEnabled,
}: {
  section: CmsSection;
  selected: boolean;
  canManage: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleEnabled: () => void;
}) {
  const id = String(section.id ?? section.key);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: !canManage,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-md border px-2 py-2 ${
        selected ? "border-[var(--color-ai-violet)] bg-[var(--color-surface-muted)]" : "border-[var(--color-border)]"
      } ${isDragging ? "opacity-70 shadow-md" : ""}`}
    >
      <div className="flex items-start gap-2">
        {canManage ? (
          <button
            type="button"
            className="mt-0.5 cursor-grab px-1 text-xs text-[var(--color-ink-muted)] active:cursor-grabbing"
            aria-label={`Drag to reorder ${section.key}`}
            {...attributes}
            {...listeners}
          >
            ⋮⋮
          </button>
        ) : null}
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onSelect}>
          <div className="truncate text-sm font-medium">{section.key}</div>
          <div className="truncate text-[11px] text-[var(--color-ink-muted)]">
            {section.type}
            {section.is_enabled === false ? " · hidden" : ""}
            {section.global_section_id ? " · global" : ""}
          </div>
        </button>
      </div>
      {canManage ? (
        <div className="mt-2 flex flex-wrap gap-1">
          <Button
            variant="ghost"
            className="!px-1.5 !py-0.5 text-[11px]"
            disabled={isFirst}
            onClick={onMoveUp}
            aria-label={`Move ${section.key} up`}
          >
            ↑
          </Button>
          <Button
            variant="ghost"
            className="!px-1.5 !py-0.5 text-[11px]"
            disabled={isLast}
            onClick={onMoveDown}
            aria-label={`Move ${section.key} down`}
          >
            ↓
          </Button>
          <Button variant="ghost" className="!px-2 !py-0.5 text-[11px]" onClick={onToggleEnabled}>
            {section.is_enabled === false ? "Show" : "Hide"}
          </Button>
          <Button variant="ghost" className="!px-2 !py-0.5 text-[11px]" onClick={onDuplicate}>
            Dup
          </Button>
          <Button variant="ghost" className="!px-2 !py-0.5 text-[11px]" onClick={onDelete}>
            Del
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function BuilderOutline({
  sections,
  selectedKey,
  query,
  onQueryChange,
  onSelect,
  onReorder,
  onMoveStep,
  onAdd,
  onDuplicate,
  onDelete,
  onToggleEnabled,
  canManage,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ordered = [...sections].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const filtered = ordered.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return s.key.toLowerCase().includes(q) || s.type.toLowerCase().includes(q);
  });

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = ordered.findIndex((s) => String(s.id ?? s.key) === String(active.id));
    const newIndex = ordered.findIndex((s) => String(s.id ?? s.key) === String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove(ordered, oldIndex, newIndex).map((s, i) => ({ ...s, sort_order: i })));
  }

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="space-y-2 border-b border-[var(--color-border)] p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
          Page structure ({sections.length})
        </div>
        <Input
          placeholder="Search sections"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Search sections"
        />
        {canManage ? (
          <Button className="w-full" onClick={onAdd}>
            + Add section
          </Button>
        ) : null}
      </div>
      <div className="flex-1 space-y-2 overflow-auto p-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext
            items={filtered.map((s) => String(s.id ?? s.key))}
            strategy={verticalListSortingStrategy}
          >
            {filtered.map((section, idx) => (
              <SortableRow
                key={String(section.id ?? section.key)}
                section={section}
                selected={selectedKey === section.key}
                canManage={canManage}
                isFirst={idx === 0}
                isLast={idx === filtered.length - 1}
                onSelect={() => onSelect(section.key)}
                onMoveUp={() => onMoveStep(section, -1)}
                onMoveDown={() => onMoveStep(section, 1)}
                onDuplicate={() => onDuplicate(section)}
                onDelete={() => onDelete(section)}
                onToggleEnabled={() => onToggleEnabled(section)}
              />
            ))}
          </SortableContext>
        </DndContext>
        {filtered.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)]">No sections match.</p>
        ) : null}
      </div>
      {canManage && selectedKey ? (
        <div className="border-t border-[var(--color-border)] p-3 text-[11px] text-[var(--color-ink-muted)]">
          Drag ⋮⋮ or use ↑ / ↓ arrows to reorder. Hidden sections will not render on storefront.
        </div>
      ) : null}
    </aside>
  );
}
