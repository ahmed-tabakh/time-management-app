// src/components/dashboard/TaskCalendarView.jsx
import React, { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  format,
  startOfWeek,
  endOfWeek,
  addDays,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  parseISO,
} from 'date-fns';
import { AlertTriangle, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const PRIORITY_CHIP = {
  HIGH: 'bg-rose-50/90 text-rose-800 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30',
  MEDIUM:
    'bg-amber-50/90 text-amber-900 border-amber-200/80 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:border-[#efe6cf]/30',
  LOW: 'bg-sky-50/90 text-sky-800 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
};
const COMPLETED_CHIP =
  'bg-emerald-50/80 text-emerald-800 border-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30 line-through opacity-70';

const PRIORITY_LABEL = {
  HIGH: 'task.priorityHigh',
  MEDIUM: 'task.priorityMedium',
  LOW: 'task.priorityLow',
};

const chipTone = (st) =>
  st.is_completed ? COMPLETED_CHIP : PRIORITY_CHIP[st.task_priority] || PRIORITY_CHIP.MEDIUM;

const isTaskOverdue = (st, dateStr, todayStr) =>
  !st.is_completed && dateStr < todayStr;

function TaskCheckbox({ st, onToggle }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => onToggle(st, event)}
      aria-label={t(st.is_completed ? 'calendar.markIncomplete' : 'calendar.markComplete')}
      aria-pressed={st.is_completed}
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
        st.is_completed
          ? 'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-emerald-950'
          : 'border-black/25 hover:border-black/40 dark:border-white/30 dark:hover:border-white/50'
      }`}
    >
      {st.is_completed && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
    </button>
  );
}

function TaskCalendarView({ scheduledTasks, onEditTask, onUpdateScheduledTask }) {
  const { t, isRTL, dateLocale } = useLanguage();
  const [viewType, setViewType] = useState('Week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [calendarDays, setCalendarDays] = useState([]);
  const [tasksByDay, setTasksByDay] = useState({});

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    let start, end;
    if (viewType === 'Month') {
      start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
      end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    } else {
      start = startOfWeek(currentDate, { weekStartsOn: 1 });
      end = addDays(start, 6);
    }
    setCalendarDays(eachDayOfInterval({ start, end }));
  }, [viewType, currentDate]);

  useEffect(() => {
    const grouped = {};
    (scheduledTasks || []).forEach((st) => {
      if (!st.scheduled_date || !st.task) return;
      try {
        const dateStr = format(parseISO(st.scheduled_date), 'yyyy-MM-dd');
        if (!grouped[dateStr]) grouped[dateStr] = [];
        if (!grouped[dateStr].some((existing) => existing.id === st.id)) {
          grouped[dateStr].push(st);
        }
      } catch {
        // Ignore malformed dates; the task simply won't appear on the calendar.
      }
    });
    setTasksByDay(grouped);
  }, [scheduledTasks]);

  const changeView = (next) => {
    setViewType(next);
    setSelectedDate(null);
  };

  const handlePrev = () => {
    setCurrentDate((prev) =>
      viewType === 'Month' ? addDays(startOfMonth(prev), -1) : addDays(prev, -7)
    );
    if (viewType === 'Month') setSelectedDate(null);
  };

  const handleNext = () => {
    setCurrentDate((prev) =>
      viewType === 'Month' ? addDays(endOfMonth(prev), 1) : addDays(prev, 7)
    );
    if (viewType === 'Month') setSelectedDate(null);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(null);
  };

  const moveTask = (scheduledTaskId, destDateStr) => {
    const task = scheduledTasks.find((st) => st.id === scheduledTaskId);
    if (!task) return;

    onUpdateScheduledTask(scheduledTaskId, { scheduled_date: destDateStr });

    setTasksByDay((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((date) => {
        next[date] = next[date].filter((st) => st.id !== scheduledTaskId);
      });
      next[destDateStr] = [
        ...(next[destDateStr] || []),
        { ...task, scheduled_date: destDateStr },
      ];
      return next;
    });
  };

  const toggleComplete = (st, event) => {
    event?.stopPropagation();
    const nextCompleted = !st.is_completed;
    onUpdateScheduledTask(st.id, { is_completed: nextCompleted });

    setTasksByDay((prev) => {
      const next = {};
      Object.keys(prev).forEach((date) => {
        next[date] = prev[date].map((item) =>
          item.id === st.id ? { ...item, is_completed: nextCompleted } : item
        );
      });
      return next;
    });
  };

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination || destination.droppableId === source.droppableId) return;

    const scheduledTaskId = parseInt(draggableId, 10);
    if (Number.isNaN(scheduledTaskId)) return;

    let destDateStr = null;
    if (destination.droppableId.startsWith('day-')) {
      destDateStr = destination.droppableId.slice(4);
    } else if (destination.droppableId.startsWith('month-')) {
      destDateStr = destination.droppableId.slice(6);
    }
    if (!destDateStr) return;

    moveTask(scheduledTaskId, destDateStr);
  };

  const formatAgendaDate = (dateStr) => {
    const label = new Intl.DateTimeFormat(dateLocale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(parseISO(dateStr));
    return dateStr === todayStr ? t('calendar.todayAgenda', { date: label }) : label;
  };

  const monthYearLabel = new Intl.DateTimeFormat(dateLocale, {
    month: 'long',
    year: 'numeric',
  }).format(currentDate);

  const fullDayLabel = (day) =>
    new Intl.DateTimeFormat(dateLocale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(day);

  const weekdayShort = (day) =>
    new Intl.DateTimeFormat(dateLocale, { weekday: 'short' }).format(day);

  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    weekdayShort(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), index))
  );

  const renderWeek = () => (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="grid grid-cols-7 divide-x divide-border/50">
        {calendarDays.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const dayTasks = tasksByDay[dateStr] || [];
          const isToday = isSameDay(day, new Date());

          return (
            <div key={dateStr} className="flex min-w-0 flex-col">
              <div className="border-b border-border/40 bg-muted/20 py-2 text-center text-xs font-medium text-muted-foreground">
                {weekdayShort(day)}
              </div>

              <Droppable droppableId={`day-${dateStr}`}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex min-h-[300px] flex-col gap-2 p-2.5 transition-colors ${
                      snapshot.isDraggingOver
                        ? 'bg-amber-100/50 dark:bg-[#efe6cf]/10'
                        : isToday
                          ? 'bg-amber-50/40 dark:bg-[#efe6cf]/[0.04]'
                          : ''
                    }`}
                  >
                    <div className="flex justify-center">
                      <span
                        className={
                          isToday
                            ? 'flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-xs font-semibold text-white dark:bg-[#efe6cf] dark:text-[#0c1322]'
                            : 'text-sm font-medium text-foreground/80'
                        }
                      >
                        {format(day, 'd')}
                      </span>
                    </div>

                    {dayTasks.map((st, index) =>
                      st.task ? (
                        <Draggable key={st.id} draggableId={String(st.id)} index={index}>
                          {(draggable, dragSnapshot) => (
                            <div
                              ref={draggable.innerRef}
                              {...draggable.draggableProps}
                              {...draggable.dragHandleProps}
                              onClick={() => onEditTask(st)}
                              title={isTaskOverdue(st, dateStr, todayStr) ? t('calendar.overdueDrag') : undefined}
                              className={`flex cursor-grab items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-all active:cursor-grabbing ${chipTone(st)} ${
                                dragSnapshot.isDragging ? 'opacity-80 shadow-md' : ''
                              } ${
                                isTaskOverdue(st, dateStr, todayStr)
                                  ? 'border-rose-300 dark:border-rose-400/60'
                                  : ''
                              }`}
                            >
                              <TaskCheckbox st={st} onToggle={toggleComplete} />
                              {isTaskOverdue(st, dateStr, todayStr) && (
                                <AlertTriangle className="h-3 w-3 shrink-0 text-rose-500 dark:text-rose-300" />
                              )}
                              <span className="truncate">{st.task_title || t('calendar.taskFallback')}</span>
                            </div>
                          )}
                        </Draggable>
                      ) : null
                    )}

                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );

  const renderMonth = () => {
    const monthDays = eachDayOfInterval({
      start: startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }),
      end: endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 }),
    });
    const monthStartStr = format(startOfMonth(currentDate), 'yyyy-MM-dd');
    const monthEndStr = format(endOfMonth(currentDate), 'yyyy-MM-dd');

    const agendaDays = (
      selectedDate
        ? [selectedDate]
        : Object.keys(tasksByDay)
            .filter((date) => date >= monthStartStr && date <= monthEndStr)
            .sort()
    ).map((date) => [date, tasksByDay[date] || []]);
    const hasAgendaTasks = agendaDays.some(([, dayTasks]) => dayTasks.length > 0);

    // One continuous index across all groups: every row lives in the same Droppable.
    let runningIndex = 0;
    const indexedAgenda = agendaDays.map(([date, dayTasks]) => [
      date,
      dayTasks.map((st) => ({ st, index: runningIndex++ })),
    ]);

    return (
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid min-h-[380px] grid-cols-1 divide-y divide-border/50 md:grid-cols-[290px_1fr] md:divide-x md:divide-y-0">
          {/* Left: compact mini month grid */}
          <div className="p-4">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
              {weekdayLabels.map((label, index) => (
                <div key={`${label}-${index}`}>{label}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthDays.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const isCurrentMonth = isSameDay(startOfMonth(day), startOfMonth(currentDate));
                const dayTasks = tasksByDay[dateStr] || [];
                const isToday = isSameDay(day, new Date());
                const isSelected = selectedDate === dateStr;
                const hasOverdue = dayTasks.some((st) => isTaskOverdue(st, dateStr, todayStr));
                const dotCount = Math.min(dayTasks.length, 3);

                return (
                  <Droppable key={dateStr} droppableId={`month-${dateStr}`}>
                    {(provided, snapshot) => (
                      <div ref={provided.innerRef} {...provided.droppableProps} className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                          aria-label={t('calendar.showTasksFor', { date: fullDayLabel(day) })}
                          className={`relative flex h-9 w-9 flex-col items-center justify-center rounded-lg text-xs transition-colors ${
                            isToday
                              ? 'bg-amber-500 font-semibold text-white dark:bg-[#efe6cf] dark:text-[#0c1322]'
                              : isSelected
                                ? 'bg-amber-500/10 font-semibold ring-2 ring-amber-400/70 dark:bg-[#efe6cf]/15 dark:ring-[#efe6cf]/60'
                                : isCurrentMonth
                                  ? 'text-foreground hover:bg-muted/70'
                                  : 'text-muted-foreground/40 hover:bg-muted/40'
                          } ${
                            snapshot.isDraggingOver
                              ? 'ring-2 ring-amber-400/70 dark:ring-[#efe6cf]/60'
                              : ''
                          }`}
                        >
                          {format(day, 'd')}
                          {dotCount > 0 && (
                            <span className="absolute bottom-1 flex gap-0.5">
                              {Array.from({ length: dotCount }).map((_, index) => (
                                <span
                                  key={index}
                                  className={`h-1 w-1 rounded-full ${
                                    hasOverdue
                                      ? 'bg-rose-500 dark:bg-rose-400'
                                      : isToday
                                        ? 'bg-white dark:bg-[#0c1322]'
                                        : 'bg-amber-500 dark:bg-[#efe6cf]'
                                  }`}
                                />
                              ))}
                            </span>
                          )}
                        </button>
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                );
              })}
            </div>
          </div>

          {/* Right: chronological agenda */}
          <div className="max-h-[460px] overflow-y-auto p-5">
            <Droppable droppableId="agenda">
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-5">
                  {!hasAgendaTasks && (
                    <p className="text-sm text-muted-foreground">
                      {t('calendar.noTasks')}
                    </p>
                  )}

                  {indexedAgenda.map(([dateStr, entries]) => (
                    <div key={dateStr}>
                      <h4 className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                        <span>{formatAgendaDate(dateStr)}</span>
                        {selectedDate && (
                          <button
                            type="button"
                            onClick={() => setSelectedDate(null)}
                            className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {t('calendar.showFullMonth')}
                          </button>
                        )}
                      </h4>
                      <div className="space-y-1.5">
                        {entries.map(({ st, index }) =>
                          st.task ? (
                            <Draggable key={st.id} draggableId={String(st.id)} index={index}>
                              {(draggable, dragSnapshot) => (
                                <div
                                  ref={draggable.innerRef}
                                  {...draggable.draggableProps}
                                  {...draggable.dragHandleProps}
                                  onClick={() => onEditTask(st)}
                                  className={`flex cursor-grab items-center gap-2 rounded-lg border border-border/50 bg-background/50 px-2.5 py-1.5 text-xs transition-all active:cursor-grabbing hover:bg-muted/50 ${
                                    dragSnapshot.isDragging ? 'opacity-90 shadow-md' : ''
                                  }`}
                                >
                                  <TaskCheckbox st={st} onToggle={toggleComplete} />
                                  <span
                                    className={`min-w-0 flex-1 truncate ${
                                      st.is_completed ? 'text-muted-foreground line-through' : 'text-foreground'
                                    }`}
                                  >
                                    {st.task_title || t('calendar.taskFallback')}
                                  </span>
                                  {isTaskOverdue(st, dateStr, todayStr) && (
                                    <AlertTriangle className="h-3 w-3 shrink-0 text-rose-500 dark:text-rose-300" />
                                  )}
                                  <span
                                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${chipTone(st)}`}
                                  >
                                    {t(PRIORITY_LABEL[st.task_priority] || 'task.priorityMedium')}
                                  </span>
                                </div>
                              )}
                            </Draggable>
                          ) : null
                        )}
                      </div>
                    </div>
                  ))}

                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>
        </div>
      </DragDropContext>
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 shadow-sm backdrop-blur-md dark:bg-card/80">
      {/* Unified header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-5 py-3.5">
        <h3 className="text-base font-semibold text-foreground">
          {monthYearLabel}
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToday}
            className="rounded-lg border border-border/60 bg-background/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/70"
          >
            {t('calendar.today')}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={t('calendar.prev')}
              className="rounded-lg border border-border/60 bg-background/60 p-1.5 text-foreground transition-colors hover:bg-muted/70"
            >
              {isRTL ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={t('calendar.next')}
              className="rounded-lg border border-border/60 bg-background/60 p-1.5 text-foreground transition-colors hover:bg-muted/70"
            >
              {isRTL ? (
                <ChevronLeft className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="flex rounded-lg border border-border/50 bg-muted/60 p-0.5">
            {[
              { value: 'Week', label: t('calendar.week') },
              { value: 'Month', label: t('calendar.month') },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => changeView(option.value)}
                aria-pressed={viewType === option.value}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  viewType === option.value
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewType === 'Week' ? renderWeek() : renderMonth()}
    </div>
  );
}

export default TaskCalendarView;
