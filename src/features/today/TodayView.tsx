import type { Block } from '../../store/types';
import { useBurrowStore } from '../../store/useBurrowStore';
import { DailyCheckStrip } from './DailyCheckStrip';
import { HeroCard } from './HeroCard';
import { LittleRitualsCard } from './LittleRitualsCard';
import { LookingForwardCard } from './LookingForwardCard';
import { RightNowCard } from './RightNowCard';
import { ThisWeekCard } from './ThisWeekCard';
import { TimelineCard } from './TimelineCard';
import { TipCard } from './TipCard';
import { YourThreeCard } from './YourThreeCard';

interface TodayViewProps {
  now: Date;
  onOpenAdd: (prefill?: {
    start?: string;
    end?: string;
    title?: string;
    priorityId?: string;
  }) => void;
  onOpenEdit: (block: Block) => void;
}

export function TodayView({ now, onOpenAdd, onOpenEdit }: TodayViewProps) {
  const blocks = useBurrowStore((s) => s.blocks);
  const selectedDate = useBurrowStore((s) => s.selectedDate);
  const settings = useBurrowStore((s) => s.settings);

  const dayBlocks = blocks.filter((b) => b.date === selectedDate);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Row 1 Left (8 cols): Hero banner */}
      <div className="order-1 lg:col-span-8">
        <HeroCard
          now={now}
          selectedDate={selectedDate}
          dayBlocks={dayBlocks}
          dayStart={settings.dayStart}
          dayEnd={settings.dayEnd}
        />
      </div>

      {/* Row 1 Right (4 cols): Right now + Looking forward to */}
      <div className="order-2 flex flex-col gap-5 lg:col-span-4">
        <RightNowCard now={now} />
        <LookingForwardCard dayBlocks={dayBlocks} />
      </div>

      {/* Row 2 Left (4 cols): Daily check + This week + Little tip */}
      <div className="order-3 flex flex-col gap-5 lg:order-3 lg:col-span-4">
        <DailyCheckStrip
          now={now}
          selectedDate={selectedDate}
          dayBlocks={dayBlocks}
          dayStart={settings.dayStart}
          dayEnd={settings.dayEnd}
        />
        <div className="hidden flex-col gap-5 lg:flex">
          <ThisWeekCard selectedDate={selectedDate} />
          <TipCard selectedDate={selectedDate} />
        </div>
      </div>

      {/* Row 2 Center (4 cols): Your day timeline */}
      <div className="order-4 lg:order-4 lg:col-span-4">
        <TimelineCard
          now={now}
          selectedDate={selectedDate}
          dayBlocks={dayBlocks}
          dayStart={settings.dayStart}
          dayEnd={settings.dayEnd}
          onOpenAdd={onOpenAdd}
          onOpenEdit={onOpenEdit}
        />
      </div>

      {/* Row 2 Right (4 cols): Your three + Little rituals */}
      <div className="order-5 flex flex-col gap-5 lg:order-5 lg:col-span-4">
        <YourThreeCard
          selectedDate={selectedDate}
          dayBlocks={dayBlocks}
          onSchedulePriority={(title, priorityId) =>
            onOpenAdd({ title, priorityId })
          }
        />
        <LittleRitualsCard selectedDate={selectedDate} />
      </div>

      {/* Mobile-only Week + Tip placement at bottom (5th & 6th logical sections on mobile) */}
      <div className="order-6 flex flex-col gap-5 lg:hidden">
        <ThisWeekCard selectedDate={selectedDate} />
        <TipCard selectedDate={selectedDate} />
      </div>
    </div>
  );
}
