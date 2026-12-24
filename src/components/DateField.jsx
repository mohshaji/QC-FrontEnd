import { parseDate } from "@internationalized/date";
import {
  Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Group, Heading, Label, Popover,
} from "react-aria-components";
import { Icon } from "./ui.jsx";

/** Accessible date picker. Value is "YYYY-MM-DD" or "". */
export function DateField({ label, value, onChange, clearable = true }) {
  return (
    <DatePicker value={value ? parseDate(value) : null} onChange={(date) => onChange(date ? date.toString() : "")} className="flex min-w-0 flex-col gap-1 text-sm font-medium">
      <Label>{label}</Label>
      <Group className="input flex items-center gap-1">
        <DateInput className="flex flex-1 tabular-nums">
          {(segment) => <DateSegment segment={segment} className="rounded px-0.5 outline-none data-focused:bg-primary data-focused:text-on-primary" />}
        </DateInput>
        {clearable && value && (
          <button type="button" className="text-xs underline" onClick={() => onChange("")}>Clear</button>
        )}
        <Button aria-label="Open calendar" className="rounded p-1"><Icon name="schedule" /></Button>
      </Group>
      <Popover className="rounded-2xl border border-border bg-card p-3 text-primary shadow-xl">
        <Dialog className="outline-none">
          <Calendar>
            <header className="mb-2 flex items-center justify-between">
              <Button slot="previous" aria-label="Previous month" className="p-2"><Icon name="angle-left" /></Button>
              <Heading className="font-semibold" />
              <Button slot="next" aria-label="Next month" className="p-2"><Icon name="angle-right" /></Button>
            </header>
            <CalendarGrid className="text-center tabular-nums">
              {(date) => <CalendarCell date={date} className="flex size-9 cursor-pointer items-center justify-center rounded-full outline-none data-focus-visible:ring-2 data-focus-visible:ring-muted data-outside-month:hidden data-selected:bg-primary data-selected:text-on-primary" />}
            </CalendarGrid>
          </Calendar>
        </Dialog>
      </Popover>
    </DatePicker>
  );
}

